import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import User from '../models/User.js';
import StockMovement from '../models/StockMovement.js';
import {
  isCloudinaryConfigured,
  uploadBufferToCloudinary,
} from '../config/cloudinary.js';

const LOW_STOCK_THRESHOLD = 10;

const escapeRegex = (str) => String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const ORDER_TRANSITIONS = {
  placed: ['confirmed', 'processing', 'cancelled'],
  confirmed: ['processing', 'packed', 'shipped', 'cancelled'],
  processing: ['packed', 'shipped', 'cancelled'],
  packed: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

// ---------------- Dashboard ----------------
export const getDashboardStats = async (req, res, next) => {
  try {
    const [
      totalProducts,
      activeProducts,
      lowStockProducts,
      outOfStockProducts,
      totalOrders,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      totalCustomers,
      revenueAgg,
      recentOrdersDocs,
      lowStockDocs,
    ] = await Promise.all([
      Product.countDocuments({}),
      Product.countDocuments({ isActive: true }),
      Product.countDocuments({ isActive: true, stock: { $gt: 0, $lte: LOW_STOCK_THRESHOLD } }),
      Product.countDocuments({ isActive: true, stock: 0 }),
      Order.countDocuments({}),
      Order.countDocuments({ orderStatus: { $in: ['placed', 'confirmed', 'processing', 'packed'] } }),
      Order.countDocuments({ orderStatus: 'delivered' }),
      Order.countDocuments({ orderStatus: 'cancelled' }),
      User.countDocuments({ role: 'customer' }),
      // Strictly sum revenue from eligible PAID, non-cancelled orders only
      Order.aggregate([
        { $match: { paymentStatus: 'paid', orderStatus: { $ne: 'cancelled' } } },
        { $group: { _id: null, total: { $sum: '$pricing.grandTotal' }, count: { $sum: 1 } } },
      ]),
      Order.find({}).sort({ createdAt: -1 }).limit(6).populate('user', 'fullName email mobile'),
      Product.find({ isActive: true, stock: { $lte: LOW_STOCK_THRESHOLD } })
        .sort({ stock: 1 })
        .limit(6),
    ]);

    const paidRevenue = revenueAgg[0]?.total || 0;
    const paidOrderCount = revenueAgg[0]?.count || 0;

    return res.status(200).json({
      success: true,
      stats: {
        totalProducts,
        activeProducts,
        lowStockProducts,
        outOfStockProducts,
        totalOrders,
        pendingOrders,
        completedOrders,
        cancelledOrders,
        totalCustomers,
        eligiblePaidRevenue: paidRevenue,
        paidOrderCount,
      },
      recentOrders: recentOrdersDocs.map((o) => ({
        ...o.toSafeObject(),
        customer: o.user
          ? { id: o.user._id.toString(), fullName: o.user.fullName, email: o.user.email, mobile: o.user.mobile }
          : null,
      })),
      lowStockItems: lowStockDocs.map((p) => p.toSafeObject()),
      cloudinaryConfigured: isCloudinaryConfigured(),
    });
  } catch (error) {
    return next(error);
  }
};

// ---------------- Products CRUD ----------------
export const listAdminProducts = async (req, res, next) => {
  try {
    const { q = '', category = 'all', status = 'all', page = '1', limit = '10' } = req.query;
    const filter = {};

    if (category && category !== 'all') {
      filter.category = String(category).trim().toLowerCase();
    }
    if (status === 'active') filter.isActive = true;
    if (status === 'inactive') filter.isActive = false;
    if (status === 'low') {
      filter.stock = { $gt: 0, $lte: LOW_STOCK_THRESHOLD };
      filter.isActive = true;
    }
    if (status === 'out') {
      filter.stock = 0;
      filter.isActive = true;
    }

    const rawQ = String(q).trim();
    if (rawQ) {
      const rx = new RegExp(escapeRegex(rawQ), 'i');
      filter.$or = [{ name: rx }, { sku: rx }, { slug: rx }, { category: rx }];
    }

    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));

    const [items, total] = await Promise.all([
      Product.find(filter).sort({ createdAt: -1 }).skip((safePage - 1) * safeLimit).limit(safeLimit),
      Product.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      items: items.map((p) => p.toSafeObject()),
      total,
      page: safePage,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    });
  } catch (error) {
    return next(error);
  }
};

export const getAdminProduct = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID.' });
    }
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }
    return res.status(200).json({ success: true, product: product.toSafeObject() });
  } catch (error) {
    return next(error);
  }
};

export const createAdminProduct = async (req, res, next) => {
  try {
    const body = req.body || {};
    const name = String(body.name || '').trim();
    const slug = String(body.slug || name)
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
    const sku = String(body.sku || '').trim().toUpperCase();
    const description = String(body.description || '').trim();
    const category = String(body.category || '').trim().toLowerCase();
    const price = Number(body.price);
    const mrp =
      body.mrp !== undefined && body.mrp !== null && body.mrp !== '' ? Number(body.mrp) : null;
    const stock = Math.max(0, Math.floor(Number(body.stock) || 0));

    if (!name || !slug || !sku || !description || !category || Number.isNaN(price) || price < 0) {
      return res.status(400).json({
        success: false,
        message: 'Name, slug, SKU, description, category, and non-negative price are required.',
      });
    }
    if (mrp !== null && (Number.isNaN(mrp) || mrp < 0)) {
      return res.status(400).json({ success: false, message: 'MRP must be a non-negative number.' });
    }

    const duplicate = await Product.findOne({ $or: [{ slug }, { sku }] });
    if (duplicate) {
      const field = duplicate.sku === sku ? 'SKU' : 'slug';
      return res.status(409).json({
        success: false,
        message: `A product with this ${field} already exists.`,
      });
    }

    const images = Array.isArray(body.images)
      ? body.images.map((u) => String(u).trim()).filter(Boolean)
      : [];

    const keywords = Array.isArray(body.keywords)
      ? body.keywords.map((k) => String(k).trim()).filter(Boolean)
      : String(body.keywords || '')
          .split(',')
          .map((k) => k.trim())
          .filter(Boolean);

    const product = await Product.create({
      name,
      slug,
      sku,
      description,
      category,
      collectionName: String(body.collection || body.collectionName || '').trim(),
      price,
      mrp,
      images,
      stock,
      color: String(body.color || '').trim(),
      material: String(body.material || '').trim(),
      finish: String(body.finish || '').trim(),
      weight: String(body.weight || '').trim(),
      occasion: String(body.occasion || '').trim(),
      badge: String(body.badge || '').trim(),
      keywords,
      isBestSeller: Boolean(body.isBestSeller),
      isNewArrival: Boolean(body.isNewArrival),
      isTrending: Boolean(body.isTrending),
      isRecommended: Boolean(body.isRecommended),
      isActive: body.isActive !== false,
    });

    if (stock > 0) {
      await StockMovement.create({
        product: product._id,
        productName: product.name,
        sku: product.sku,
        change: stock,
        previousStock: 0,
        newStock: stock,
        type: 'initial',
        reason: 'Initial opening stock',
        performedBy: req.user._id,
      });
    }

    return res.status(201).json({
      success: true,
      message: 'Product created successfully.',
      product: product.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
};

export const updateAdminProduct = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID.' });
    }
    const existing = await Product.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    const body = req.body || {};
    const nextSlug =
      body.slug !== undefined
        ? String(body.slug).trim().toLowerCase().replace(/[^a-z0-9-]+/g, '-')
        : existing.slug;
    const nextSku = body.sku !== undefined ? String(body.sku).trim().toUpperCase() : existing.sku;

    if (nextSlug !== existing.slug || nextSku !== existing.sku) {
      const conflict = await Product.findOne({
        _id: { $ne: existing._id },
        $or: [{ slug: nextSlug }, { sku: nextSku }],
      });
      if (conflict) {
        return res.status(409).json({
          success: false,
          message: conflict.sku === nextSku ? 'SKU is already in use.' : 'Slug is already in use.',
        });
      }
    }

    const update = {
      slug: nextSlug,
      sku: nextSku,
    };
    const textFields = [
      'name',
      'description',
      'category',
      'color',
      'material',
      'finish',
      'weight',
      'occasion',
      'badge',
    ];
    for (const f of textFields) {
      if (body[f] !== undefined) update[f] = String(body[f]).trim();
    }
    if (body.collection !== undefined || body.collectionName !== undefined) {
      update.collectionName = String(body.collectionName ?? body.collection ?? '').trim();
    }
    if (body.price !== undefined) {
      const p = Number(body.price);
      if (Number.isNaN(p) || p < 0) {
        return res.status(400).json({ success: false, message: 'Price must be non-negative.' });
      }
      update.price = p;
    }
    if (body.mrp !== undefined) {
      update.mrp = body.mrp === '' || body.mrp === null ? null : Number(body.mrp);
    }
    if (Array.isArray(body.images)) {
      update.images = body.images.map((u) => String(u).trim()).filter(Boolean);
    }
    if (body.keywords !== undefined) {
      update.keywords = Array.isArray(body.keywords)
        ? body.keywords.map((k) => String(k).trim()).filter(Boolean)
        : String(body.keywords)
            .split(',')
            .map((k) => k.trim())
            .filter(Boolean);
    }
    for (const flag of ['isBestSeller', 'isNewArrival', 'isTrending', 'isRecommended', 'isActive']) {
      if (body[flag] !== undefined) update[flag] = Boolean(body[flag]);
    }

    const updated = await Product.findByIdAndUpdate(existing._id, update, {
      new: true,
      runValidators: true,
    });

    return res.status(200).json({
      success: true,
      message: 'Product updated successfully.',
      product: updated.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
};

export const toggleAdminProductStatus = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID.' });
    }
    const existing = await Product.findById(req.params.id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }
    existing.isActive = req.body?.isActive !== undefined ? Boolean(req.body.isActive) : !existing.isActive;
    await existing.save();

    return res.status(200).json({
      success: true,
      message: existing.isActive ? 'Product activated.' : 'Product deactivated.',
      product: existing.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteAdminProduct = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID.' });
    }
    // Safe soft-delete preserves historical order references & snapshots
    const product = await Product.findByIdAndUpdate(
      req.params.id,
      { isActive: false },
      { new: true }
    );
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Product safely deactivated and removed from storefront.',
      product: product.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
};

// ---------------- Cloudinary Image Uploads ----------------
export const getUploadStatus = (req, res) => {
  const configured = isCloudinaryConfigured();
  return res.status(200).json({
    success: true,
    configured,
    provider: 'cloudinary',
    message: configured
      ? 'Cloudinary uploads are ready.'
      : 'Cloudinary credentials are not configured in backend/.env. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET to enable live uploads.',
  });
};

export const uploadProductImages = async (req, res, next) => {
  try {
    if (!isCloudinaryConfigured()) {
      return res.status(503).json({
        success: false,
        message:
          'Cloudinary is not configured. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in backend/.env.',
      });
    }

    const files = req.files || [];
    if (!Array.isArray(files) || files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Please select at least one image file (JPG, PNG, or WEBP).',
      });
    }

    const uploaded = [];
    for (const file of files) {
      const result = await uploadBufferToCloudinary(file.buffer);
      uploaded.push(result);
    }

    return res.status(201).json({
      success: true,
      message: `Uploaded ${uploaded.length} image(s) successfully.`,
      images: uploaded,
    });
  } catch (error) {
    return next(error);
  }
};

// ---------------- Orders Management ----------------
export const listAdminOrders = async (req, res, next) => {
  try {
    const { q = '', status = 'all', paymentStatus = 'all', page = '1', limit = '10' } = req.query;
    const filter = {};
    if (status && status !== 'all') filter.orderStatus = String(status).trim().toLowerCase();
    if (paymentStatus && paymentStatus !== 'all') {
      filter.paymentStatus = String(paymentStatus).trim().toLowerCase();
    }

    const rawQ = String(q).trim();
    if (rawQ) {
      const rx = new RegExp(escapeRegex(rawQ), 'i');
      filter.$or = [{ orderNumber: rx }, { 'shippingAddress.fullName': rx }, { 'shippingAddress.city': rx }];
    }

    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .sort({ createdAt: -1 })
        .skip((safePage - 1) * safeLimit)
        .limit(safeLimit)
        .populate('user', 'fullName email mobile'),
      Order.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      orders: orders.map((o) => ({
        ...o.toSafeObject(),
        allowedNextStatuses: ORDER_TRANSITIONS[o.orderStatus] || [],
        customer: o.user
          ? { id: o.user._id.toString(), fullName: o.user.fullName, email: o.user.email, mobile: o.user.mobile }
          : null,
      })),
      total,
      page: safePage,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    });
  } catch (error) {
    return next(error);
  }
};

export const updateAdminOrderStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const nextStatus = String(req.body?.orderStatus || '').trim().toLowerCase();

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({ success: false, message: 'Invalid order ID.' });
    }
    if (req.body?.paymentStatus !== undefined) {
      return res.status(400).json({
        success: false,
        message: 'Payment status cannot be manually modified via order status update.',
      });
    }

    const existing = await Order.findById(id);
    if (!existing) {
      return res.status(404).json({ success: false, message: 'Order not found.' });
    }

    const allowed = ORDER_TRANSITIONS[existing.orderStatus] || [];
    if (!allowed.includes(nextStatus)) {
      return res.status(400).json({
        success: false,
        message: `Cannot transition order from "${existing.orderStatus}" to "${nextStatus}". Allowed: ${
          allowed.length ? allowed.join(', ') : 'none'
        }.`,
      });
    }

    if (nextStatus === 'cancelled') {
      const claimed = await Order.findOneAndUpdate(
        {
          _id: existing._id,
          orderStatus: existing.orderStatus,
          stockRestored: false,
        },
        {
          $set: { orderStatus: 'cancelled', stockRestored: true, cancelledAt: new Date() },
        },
        { new: true }
      );
      if (!claimed) {
        return res.status(409).json({ success: false, message: 'Order status already updated.' });
      }
      if (claimed.stockDeducted) {
        for (const item of claimed.items) {
          const targetId =
            item.product || (mongoose.isValidObjectId(item.productId) ? item.productId : null);
          if (!targetId) continue;
          const updatedProd = await Product.findOneAndUpdate(
            { _id: targetId },
            { $inc: { stock: item.quantity } },
            { new: true }
          );
          if (updatedProd) {
            await StockMovement.create({
              product: updatedProd._id,
              productName: updatedProd.name,
              sku: updatedProd.sku,
              change: item.quantity,
              previousStock: updatedProd.stock - item.quantity,
              newStock: updatedProd.stock,
              type: 'order_cancelled',
              reason: `Admin cancelled order ${claimed.orderNumber}`,
              orderNumber: claimed.orderNumber,
              performedBy: req.user._id,
            });
          }
        }
      }
      return res.status(200).json({
        success: true,
        message: 'Order cancelled and stock restored.',
        order: {
          ...claimed.toSafeObject(),
          allowedNextStatuses: ORDER_TRANSITIONS[claimed.orderStatus] || [],
        },
      });
    }

    existing.orderStatus = nextStatus;
    await existing.save();

    return res.status(200).json({
      success: true,
      message: `Order status updated to "${nextStatus}".`,
      order: {
        ...existing.toSafeObject(),
        allowedNextStatuses: ORDER_TRANSITIONS[existing.orderStatus] || [],
      },
    });
  } catch (error) {
    return next(error);
  }
};

// ---------------- Customers Management ----------------
export const listAdminCustomers = async (req, res, next) => {
  try {
    const { q = '', page = '1', limit = '10' } = req.query;
    const filter = { role: 'customer' };
    const rawQ = String(q).trim();
    if (rawQ) {
      const rx = new RegExp(escapeRegex(rawQ), 'i');
      filter.$or = [{ fullName: rx }, { email: rx }, { mobile: rx }];
    }

    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(50, Math.max(1, parseInt(limit, 10) || 10));

    const [users, total] = await Promise.all([
      User.find(filter)
        .select('fullName email mobile role isActive createdAt')
        .sort({ createdAt: -1 })
        .skip((safePage - 1) * safeLimit)
        .limit(safeLimit),
      User.countDocuments(filter),
    ]);

    const userIds = users.map((u) => u._id);
    const orderStats = userIds.length
      ? await Order.aggregate([
          { $match: { user: { $in: userIds } } },
          {
            $group: {
              _id: '$user',
              orderCount: { $sum: 1 },
              paidSpend: {
                $sum: {
                  $cond: [
                    { $and: [{ $eq: ['$paymentStatus', 'paid'] }, { $ne: ['$orderStatus', 'cancelled'] }] },
                    '$pricing.grandTotal',
                    0,
                  ],
                },
              },
            },
          },
        ])
      : [];

    const statMap = new Map(orderStats.map((s) => [s._id.toString(), s]));

    return res.status(200).json({
      success: true,
      customers: users.map((u) => {
        const st = statMap.get(u._id.toString()) || { orderCount: 0, paidSpend: 0 };
        return {
          ...u.toSafeObject(),
          orderCount: st.orderCount,
          paidSpend: st.paidSpend,
        };
      }),
      total,
      page: safePage,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    });
  } catch (error) {
    return next(error);
  }
};

export const getAdminCustomerDetail = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid customer ID.' });
    }
    const customer = await User.findOne({ _id: req.params.id, role: 'customer' }).select(
      'fullName email mobile role isActive createdAt updatedAt'
    );
    if (!customer) {
      return res.status(404).json({ success: false, message: 'Customer not found.' });
    }
    const orders = await Order.find({ user: customer._id }).sort({ createdAt: -1 });
    return res.status(200).json({
      success: true,
      customer: customer.toSafeObject(),
      orders: orders.map((o) => o.toSafeObject()),
    });
  } catch (error) {
    return next(error);
  }
};

export const toggleCustomerStatus = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid customer ID.' });
    }
    const customer = await User.findOne({ _id: req.params.id, role: 'customer' });
    if (!customer) {
      return res.status(404).json({ success: false, message: 'Customer not found.' });
    }
    customer.isActive =
      req.body?.isActive !== undefined ? Boolean(req.body.isActive) : !customer.isActive;
    await customer.save();

    return res.status(200).json({
      success: true,
      message: customer.isActive ? 'Customer account activated.' : 'Customer account deactivated.',
      customer: customer.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
};

// ---------------- Inventory & Audit Movements ----------------
export const listInventory = async (req, res, next) => {
  try {
    const { filter = 'all', q = '' } = req.query;
    const query = {};
    if (filter === 'low') query.stock = { $gt: 0, $lte: LOW_STOCK_THRESHOLD };
    if (filter === 'out') query.stock = 0;

    const rawQ = String(q).trim();
    if (rawQ) {
      const rx = new RegExp(escapeRegex(rawQ), 'i');
      query.$or = [{ name: rx }, { sku: rx }];
    }

    const [items, totalActive, lowCount, outCount, movements] = await Promise.all([
      Product.find(query).sort({ stock: 1, name: 1 }),
      Product.countDocuments({ isActive: true }),
      Product.countDocuments({ isActive: true, stock: { $gt: 0, $lte: LOW_STOCK_THRESHOLD } }),
      Product.countDocuments({ isActive: true, stock: 0 }),
      StockMovement.find({})
        .sort({ createdAt: -1 })
        .limit(25)
        .populate('performedBy', 'fullName email'),
    ]);

    return res.status(200).json({
      success: true,
      items: items.map((p) => p.toSafeObject()),
      summary: { totalActive, lowCount, outCount, lowStockThreshold: LOW_STOCK_THRESHOLD },
      movements: movements.map((m) => ({
        id: m._id.toString(),
        productName: m.productName,
        sku: m.sku,
        change: m.change,
        previousStock: m.previousStock,
        newStock: m.newStock,
        type: m.type,
        reason: m.reason,
        orderNumber: m.orderNumber,
        performedBy: m.performedBy
          ? { fullName: m.performedBy.fullName, email: m.performedBy.email }
          : null,
        createdAt: m.createdAt,
      })),
    });
  } catch (error) {
    return next(error);
  }
};

export const adjustInventoryStock = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const delta = Math.trunc(Number(req.body?.delta));
    const reason = String(req.body?.reason || '').trim().slice(0, 240);

    if (!mongoose.isValidObjectId(productId)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID.' });
    }
    if (!Number.isFinite(delta) || delta === 0) {
      return res.status(400).json({
        success: false,
        message: 'Adjustment delta must be a non-zero integer (e.g. +5 or -2).',
      });
    }

    // Atomic conditional $inc ensures manual adjustments NEVER overwrite concurrent order changes
    const condition =
      delta < 0 ? { _id: productId, stock: { $gte: Math.abs(delta) } } : { _id: productId };

    const updated = await Product.findOneAndUpdate(
      condition,
      { $inc: { stock: delta } },
      { new: true }
    );

    if (!updated) {
      const exists = await Product.findById(productId);
      if (!exists) {
        return res.status(404).json({ success: false, message: 'Product not found.' });
      }
      return res.status(409).json({
        success: false,
        message: `Cannot reduce stock by ${Math.abs(delta)}. Current available stock is ${exists.stock}.`,
      });
    }

    const previousStock = updated.stock - delta;
    const movement = await StockMovement.create({
      product: updated._id,
      productName: updated.name,
      sku: updated.sku,
      change: delta,
      previousStock,
      newStock: updated.stock,
      type: 'manual_adjustment',
      reason: reason || (delta > 0 ? 'Manual restock' : 'Manual stock correction'),
      performedBy: req.user._id,
    });

    return res.status(200).json({
      success: true,
      message: `Stock updated: ${previousStock} → ${updated.stock}`,
      product: updated.toSafeObject(),
      movement: {
        id: movement._id.toString(),
        change: movement.change,
        previousStock: movement.previousStock,
        newStock: movement.newStock,
        reason: movement.reason,
        createdAt: movement.createdAt,
      },
    });
  } catch (error) {
    return next(error);
  }
};
