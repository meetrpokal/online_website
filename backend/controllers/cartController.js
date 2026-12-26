import mongoose from 'mongoose';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';

const formatPopulatedCart = (cartDoc) => {
  const items = [];
  let itemCount = 0;
  let subtotal = 0;

  for (const entry of cartDoc?.items || []) {
    const product = entry.product;
    if (!product || !product.isActive || product.stock <= 0) continue;
    const qty = Math.min(product.stock, Math.max(1, entry.quantity));
    const safe = product.toSafeObject();
    itemCount += qty;
    subtotal += safe.price * qty;
    items.push({
      ...safe,
      productId: safe.id,
      quantity: qty,
      lineTotal: safe.price * qty,
    });
  }

  return {
    items,
    entries: items.map((i) => ({ productId: i.id, quantity: i.quantity })),
    itemCount,
    subtotal,
  };
};

const getOrCreateCart = async (userId) => {
  let cart = await Cart.findOne({ user: userId });
  if (!cart) {
    cart = await Cart.create({ user: userId, items: [] });
  }
  return cart;
};

const loadAndCleanCart = async (userId) => {
  const cart = await getOrCreateCart(userId);
  await cart.populate('items.product');

  const cleaned = [];
  let changed = false;
  const seen = new Set();

  for (const entry of cart.items) {
    const p = entry.product;
    if (!p || !p.isActive || p.stock <= 0) {
      changed = true;
      continue;
    }
    const idStr = p._id.toString();
    if (seen.has(idStr)) {
      changed = true;
      continue;
    }
    seen.add(idStr);
    const clampedQty = Math.min(p.stock, Math.max(1, entry.quantity));
    if (clampedQty !== entry.quantity) changed = true;
    cleaned.push({ product: p._id, quantity: clampedQty });
  }

  if (changed) {
    cart.items = cleaned;
    await cart.save();
    await cart.populate('items.product');
  }

  return formatPopulatedCart(cart);
};

export const getCart = async (req, res, next) => {
  try {
    const data = await loadAndCleanCart(req.user._id);
    return res.status(200).json({ success: true, cart: data });
  } catch (error) {
    return next(error);
  }
};

export const addCartItem = async (req, res, next) => {
  try {
    const { productId, quantity = 1 } = req.body || {};
    if (!productId || !mongoose.isValidObjectId(productId)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID.' });
    }

    const product = await Product.findOne({ _id: productId, isActive: true });
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }
    if (product.stock <= 0) {
      return res.status(400).json({ success: false, message: `"${product.name}" is out of stock.` });
    }

    const addQty = Math.max(1, Math.floor(Number(quantity) || 1));
    const cart = await getOrCreateCart(req.user._id);
    const idx = cart.items.findIndex((i) => i.product.toString() === product._id.toString());

    let capped = false;
    if (idx >= 0) {
      if (cart.items[idx].quantity >= product.stock) {
        return res.status(400).json({
          success: false,
          message: `Only ${product.stock} available for "${product.name}".`,
        });
      }
      const nextQty = Math.min(product.stock, cart.items[idx].quantity + addQty);
      if (cart.items[idx].quantity + addQty > product.stock) capped = true;
      cart.items[idx].quantity = nextQty;
    } else {
      const nextQty = Math.min(product.stock, addQty);
      if (addQty > product.stock) capped = true;
      cart.items.push({ product: product._id, quantity: nextQty });
    }

    await cart.save();
    const data = await loadAndCleanCart(req.user._id);

    return res.status(200).json({
      success: true,
      capped,
      message: capped
        ? `Quantity adjusted to available stock (${product.stock}).`
        : `Added "${product.name}" to your bag.`,
      cart: data,
    });
  } catch (error) {
    return next(error);
  }
};

export const updateCartItem = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const quantity = Math.floor(Number(req.body?.quantity));
    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID.' });
    }

    const cart = await getOrCreateCart(req.user._id);
    if (!quantity || quantity <= 0) {
      cart.items = cart.items.filter((i) => i.product.toString() !== productId);
      await cart.save();
      const data = await loadAndCleanCart(req.user._id);
      return res.status(200).json({ success: true, message: 'Item removed from bag.', cart: data });
    }

    const product = await Product.findOne({ _id: productId, isActive: true });
    if (!product || product.stock <= 0) {
      cart.items = cart.items.filter((i) => i.product.toString() !== productId);
      await cart.save();
      const data = await loadAndCleanCart(req.user._id);
      return res.status(400).json({
        success: false,
        message: 'Product is currently unavailable and was removed.',
        cart: data,
      });
    }

    const clamped = Math.min(product.stock, quantity);
    const idx = cart.items.findIndex((i) => i.product.toString() === productId);
    if (idx >= 0) {
      cart.items[idx].quantity = clamped;
    } else {
      cart.items.push({ product: product._id, quantity: clamped });
    }

    await cart.save();
    const data = await loadAndCleanCart(req.user._id);
    return res.status(200).json({
      success: true,
      capped: quantity > product.stock,
      message: quantity > product.stock ? `Only ${product.stock} unit(s) available.` : 'Quantity updated.',
      cart: data,
    });
  } catch (error) {
    return next(error);
  }
};

export const removeCartItem = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const cart = await getOrCreateCart(req.user._id);
    cart.items = cart.items.filter((i) => i.product.toString() !== productId);
    await cart.save();
    const data = await loadAndCleanCart(req.user._id);
    return res.status(200).json({ success: true, message: 'Item removed.', cart: data });
  } catch (error) {
    return next(error);
  }
};

export const clearCart = async (req, res, next) => {
  try {
    const cart = await getOrCreateCart(req.user._id);
    cart.items = [];
    await cart.save();
    return res.status(200).json({
      success: true,
      message: 'Cart cleared.',
      cart: { items: [], entries: [], itemCount: 0, subtotal: 0 },
    });
  } catch (error) {
    return next(error);
  }
};

export const mergeGuestCart = async (req, res, next) => {
  try {
    const incoming = Array.isArray(req.body?.items) ? req.body.items : [];
    const cart = await getOrCreateCart(req.user._id);
    const qtyMap = new Map();

    for (const existing of cart.items) {
      qtyMap.set(existing.product.toString(), existing.quantity);
    }

    for (const entry of incoming) {
      const id = typeof entry?.productId === 'string' ? entry.productId.trim() : '';
      const qty = Math.max(1, Math.floor(Number(entry?.quantity) || 1));
      if (!mongoose.isValidObjectId(id)) continue;
      qtyMap.set(id, (qtyMap.get(id) || 0) + qty);
    }

    const ids = Array.from(qtyMap.keys());
    const products = ids.length
      ? await Product.find({ _id: { $in: ids }, isActive: true, stock: { $gt: 0 } })
      : [];

    const merged = [];
    for (const p of products) {
      const requested = qtyMap.get(p._id.toString()) || 1;
      merged.push({ product: p._id, quantity: Math.min(p.stock, requested) });
    }

    cart.items = merged;
    await cart.save();

    const data = await loadAndCleanCart(req.user._id);
    return res.status(200).json({
      success: true,
      message: 'Cart synchronized.',
      cart: data,
    });
  } catch (error) {
    return next(error);
  }
};
