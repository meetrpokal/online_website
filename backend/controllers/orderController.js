import crypto from 'node:crypto';
import mongoose from 'mongoose';
import Address from '../models/Address.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { STORE_POLICY, checkServiceability } from '../config/storePolicy.js';

const generateOrderNumber = () => {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `AJ-${datePart}-${rand}`;
};

const isTransactionUnsupportedError = (err) => {
  const msg = String(err?.message || '');
  return (
    err?.code === 20 ||
    err?.codeName === 'IllegalOperation' ||
    /transaction numbers are only allowed on a replica set/i.test(msg) ||
    /does not support transactions/i.test(msg)
  );
};

/**
 * Validates cart items against live MongoDB Product documents.
 * Recalculates prices, discounts, shipping, and grand total strictly on the server.
 */
const buildTrustedOrderDraft = async (rawItems, couponCode, session = null) => {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    return {
      ok: false,
      status: 400,
      message: 'Your cart is empty. Add at least one product before checkout.',
    };
  }

  const deduped = new Map();
  for (const entry of rawItems) {
    const productId = typeof entry?.productId === 'string' ? entry.productId.trim() : '';
    const quantity = Math.floor(Number(entry?.quantity) || 0);
    if (!productId || !mongoose.isValidObjectId(productId) || quantity < 1) {
      return {
        ok: false,
        status: 400,
        message: 'One or more cart items have invalid product ID or quantity.',
      };
    }
    deduped.set(productId, (deduped.get(productId) || 0) + quantity);
  }

  const ids = Array.from(deduped.keys());
  const query = Product.find({ _id: { $in: ids }, isActive: true });
  if (session) query.session(session);
  const docs = await query;
  const productMap = new Map(docs.map((p) => [p._id.toString(), p]));

  const items = [];
  let subtotal = 0;

  for (const [productId, quantity] of deduped.entries()) {
    const product = productMap.get(productId);
    if (!product) {
      return {
        ok: false,
        status: 400,
        message: 'One or more products in your cart are unavailable or inactive.',
      };
    }
    if (product.stock <= 0) {
      return {
        ok: false,
        status: 400,
        message: `"${product.name}" is currently out of stock.`,
      };
    }
    if (quantity > product.stock) {
      return {
        ok: false,
        status: 400,
        message: `Only ${product.stock} unit(s) available for "${product.name}".`,
      };
    }

    const lineTotal = product.price * quantity;
    subtotal += lineTotal;
    items.push({
      productId: product._id.toString(),
      product: product._id,
      sku: product.sku,
      name: product.name,
      image: Array.isArray(product.images) ? product.images[0] || '' : '',
      quantity,
      unitPrice: product.price,
      lineTotal,
    });
  }

  let discount = 0;
  let appliedCoupon = null;
  const cleanCode = typeof couponCode === 'string' ? couponCode.trim().toUpperCase() : '';
  if (cleanCode) {
    const rule = STORE_POLICY.coupons[cleanCode];
    if (rule && rule.active && subtotal >= (rule.minOrder || 0)) {
      discount =
        rule.type === 'percent' ? Math.round((subtotal * rule.value) / 100) : rule.value;
      discount = Math.min(subtotal, Math.max(0, discount));
      appliedCoupon = rule.code;
    } else {
      return {
        ok: false,
        status: 400,
        message: `Coupon code "${cleanCode}" is not valid for this order.`,
      };
    }
  }

  const { freeShippingThreshold, flatShippingFee } = STORE_POLICY.shipping;
  const shippingCharge = subtotal >= freeShippingThreshold ? 0 : flatShippingFee;
  const grandTotal = Math.max(0, subtotal - discount + shippingCharge);

  return {
    ok: true,
    items,
    pricing: {
      subtotal,
      discount,
      couponCode: appliedCoupon,
      shippingCharge,
      grandTotal,
      currency: STORE_POLICY.currency,
    },
  };
};

/**
 * Atomically deducts stock for all items using conditional `$gte` guards.
 * Uses compensating rollback if any item fails during non-transaction fallback.
 */
const deductStockAtomically = async (items, session = null) => {
  const deducted = [];
  for (const item of items) {
    const opts = { new: true };
    if (session) opts.session = session;

    const updated = await Product.findOneAndUpdate(
      { _id: item.product, isActive: true, stock: { $gte: item.quantity } },
      { $inc: { stock: -item.quantity } },
      opts
    );

    if (!updated) {
      // Roll back earlier deductions when running outside a transaction
      if (!session && deducted.length > 0) {
        await Promise.all(
          deducted.map((d) =>
            Product.updateOne({ _id: d.product }, { $inc: { stock: d.quantity } })
          )
        );
      }
      return {
        ok: false,
        message: `Insufficient stock for "${item.name}". Please review your bag.`,
      };
    }
    deducted.push({ product: item.product, quantity: item.quantity });
  }
  return { ok: true, deducted };
};

export const previewOrder = async (req, res, next) => {
  try {
    const { items: rawItems, addressId, couponCode } = req.body || {};
    const draft = await buildTrustedOrderDraft(rawItems, couponCode);
    if (!draft.ok) {
      return res.status(draft.status).json({ success: false, message: draft.message });
    }

    let address = null;
    let serviceability = { serviceable: true, reason: null };

    if (addressId) {
      if (!mongoose.isValidObjectId(addressId)) {
        return res.status(400).json({ success: false, message: 'Invalid delivery address ID.' });
      }
      const found = await Address.findOne({ _id: addressId, user: req.user._id });
      if (!found) {
        return res.status(404).json({ success: false, message: 'Selected address not found.' });
      }
      address = found.toSafeObject();
      serviceability = checkServiceability(address.state, address.pincode);
    }

    return res.status(200).json({
      success: true,
      preview: {
        items: draft.items,
        pricing: draft.pricing,
        address,
        serviceability,
        estimatedDeliveryMessage: STORE_POLICY.shipping.estimatedDeliveryMessage,
        freeShippingThreshold: STORE_POLICY.shipping.freeShippingThreshold,
        paymentMethods: STORE_POLICY.paymentMethods.filter((m) => m.enabled),
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const createOrder = async (req, res, next) => {
  const { items: rawItems, addressId, paymentMethod, couponCode, idempotencyKey } =
    req.body || {};

  const cleanKey =
    typeof idempotencyKey === 'string' && idempotencyKey.trim().length >= 8
      ? idempotencyKey.trim().slice(0, 120)
      : undefined;

  try {
    if (cleanKey) {
      const existingOrder = await Order.findOne({
        user: req.user._id,
        idempotencyKey: cleanKey,
      });
      if (existingOrder) {
        return res.status(200).json({
          success: true,
          duplicate: true,
          message: 'Order already placed.',
          order: existingOrder.toSafeObject(),
        });
      }
    }

    if (!addressId || !mongoose.isValidObjectId(addressId)) {
      return res.status(400).json({ success: false, message: 'Please select a valid delivery address.' });
    }

    const address = await Address.findOne({ _id: addressId, user: req.user._id });
    if (!address) {
      return res.status(404).json({
        success: false,
        message: 'Selected delivery address was not found for your account.',
      });
    }

    const serviceCheck = checkServiceability(address.state, address.pincode);
    if (!serviceCheck.serviceable) {
      return res.status(400).json({ success: false, message: serviceCheck.reason });
    }

    const enabledMethods = STORE_POLICY.paymentMethods.filter((m) => m.enabled).map((m) => m.id);
    if (!paymentMethod || !enabledMethods.includes(paymentMethod)) {
      return res.status(400).json({
        success: false,
        message: 'Please select a valid available payment method.',
      });
    }

    const addressSnapshot = {
      fullName: address.fullName,
      mobile: address.mobile,
      houseNo: address.houseNo,
      street: address.street,
      landmark: address.landmark,
      city: address.city,
      district: address.district,
      state: address.state,
      pincode: address.pincode,
      addressType: address.addressType,
    };

    // Attempt MongoDB transaction first; fall back cleanly to conditional atomic updates + rollback
    let orderDoc = null;
    let usedTransaction = false;
    let session = null;

    try {
      session = await mongoose.startSession();
      session.startTransaction();

      const draft = await buildTrustedOrderDraft(rawItems, couponCode, session);
      if (!draft.ok) {
        await session.abortTransaction();
        return res.status(draft.status).json({ success: false, message: draft.message });
      }

      const deduct = await deductStockAtomically(draft.items, session);
      if (!deduct.ok) {
        await session.abortTransaction();
        return res.status(409).json({ success: false, message: deduct.message });
      }

      const paymentExpiresAt =
        paymentMethod === 'online' ? new Date(Date.now() + 30 * 60 * 1000) : null;

      const [created] = await Order.create(
        [
          {
            orderNumber: generateOrderNumber(),
            user: req.user._id,
            idempotencyKey: cleanKey,
            items: draft.items,
            shippingAddress: addressSnapshot,
            pricing: draft.pricing,
            paymentMethod,
            paymentStatus: 'pending',
            paymentExpiresAt,
            orderStatus: 'placed',
            stockDeducted: true,
            stockRestored: false,
          },
        ],
        { session }
      );

      await session.commitTransaction();
      orderDoc = created;
      usedTransaction = true;
    } catch (txErr) {
      if (session && session.inTransaction()) {
        await session.abortTransaction().catch(() => {});
      }
      if (isTransactionUnsupportedError(txErr)) {
        // Safe non-transaction fallback using conditional atomic `$gte` updates + compensating rollback
        const draft = await buildTrustedOrderDraft(rawItems, couponCode);
        if (!draft.ok) {
          return res.status(draft.status).json({ success: false, message: draft.message });
        }

        const deduct = await deductStockAtomically(draft.items);
        if (!deduct.ok) {
          return res.status(409).json({ success: false, message: deduct.message });
        }

        try {
          orderDoc = await Order.create({
            orderNumber: generateOrderNumber(),
            user: req.user._id,
            idempotencyKey: cleanKey,
            items: draft.items,
            shippingAddress: addressSnapshot,
            pricing: draft.pricing,
            paymentMethod,
            paymentStatus: 'pending',
            paymentExpiresAt:
              paymentMethod === 'online' ? new Date(Date.now() + 30 * 60 * 1000) : null,
            orderStatus: 'placed',
            stockDeducted: true,
            stockRestored: false,
          });
        } catch (createErr) {
          await Promise.all(
            deduct.deducted.map((d) =>
              Product.updateOne({ _id: d.product }, { $inc: { stock: d.quantity } })
            )
          );
          throw createErr;
        }
      } else if (
        txErr?.code === 112 ||
        txErr?.codeName === 'WriteConflict' ||
        (typeof txErr?.hasErrorLabel === 'function' && txErr.hasErrorLabel('TransientTransactionError'))
      ) {
        return res.status(409).json({
          success: false,
          message: 'Stock changed while placing your order due to concurrent demand. Please review your bag and try again.',
        });
      } else {
        throw txErr;
      }
    } finally {
      if (session) await session.endSession();
    }

    return res.status(201).json({
      success: true,
      message: 'Order placed successfully.',
      usedTransaction,
      order: orderDoc.toSafeObject(),
    });
  } catch (error) {
    if (error?.code === 11000 && error?.keyPattern?.idempotencyKey && cleanKey) {
      const existing = await Order.findOne({
        user: req.user._id,
        idempotencyKey: cleanKey,
      });
      if (existing) {
        return res.status(200).json({
          success: true,
          duplicate: true,
          message: 'Order already placed.',
          order: existing.toSafeObject(),
        });
      }
    }
    return next(error);
  }
};

export const listMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      orders: orders.map((o) => o.toSafeObject()),
    });
  } catch (error) {
    return next(error);
  }
};

export const getMyOrderById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const query = mongoose.isValidObjectId(id)
      ? { _id: id, user: req.user._id }
      : { orderNumber: String(id).trim(), user: req.user._id };

    const order = await Order.findOne(query);
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }
    return res.status(200).json({
      success: true,
      order: order.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * Cancels an eligible customer order and restores product stock ONCE.
 * Atomic `stockRestored: false` guard prevents duplicate restoration under concurrent calls.
 */
export const cancelOrder = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid order ID.' });
    }

    const existing = await Order.findOne({ _id: id, user: req.user._id });
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }
    if (existing.orderStatus === 'cancelled') {
      return res.status(409).json({
        success: false,
        message: 'Order is already cancelled.',
      });
    }
    if (!['placed', 'confirmed'].includes(existing.orderStatus)) {
      return res.status(400).json({
        success: false,
        message: 'This order can no longer be cancelled.',
      });
    }

    const claimed = await Order.findOneAndUpdate(
      {
        _id: existing._id,
        user: req.user._id,
        orderStatus: { $in: ['placed', 'confirmed'] },
        stockRestored: false,
      },
      {
        $set: {
          orderStatus: 'cancelled',
          stockRestored: true,
          cancelledAt: new Date(),
        },
      },
      { new: true }
    );

    if (!claimed) {
      return res.status(409).json({
        success: false,
        message: 'Order cancellation was already processed.',
      });
    }

    if (claimed.stockDeducted) {
      for (const item of claimed.items) {
        const targetId = item.product || (mongoose.isValidObjectId(item.productId) ? item.productId : null);
        if (targetId) {
          await Product.updateOne({ _id: targetId }, { $inc: { stock: item.quantity } });
        }
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Order cancelled and stock restored.',
      order: claimed.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
};
