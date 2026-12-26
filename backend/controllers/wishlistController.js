import mongoose from 'mongoose';
import Wishlist from '../models/Wishlist.js';
import Product from '../models/Product.js';

const getOrCreateWishlist = async (userId) => {
  let doc = await Wishlist.findOne({ user: userId });
  if (!doc) {
    doc = await Wishlist.create({ user: userId, products: [] });
  }
  return doc;
};

const loadWishlist = async (userId) => {
  const doc = await getOrCreateWishlist(userId);
  await doc.populate('products');

  const seen = new Set();
  const validProducts = [];
  let changed = false;

  for (const p of doc.products) {
    if (!p || !p.isActive) {
      changed = true;
      continue;
    }
    const idStr = p._id.toString();
    if (seen.has(idStr)) {
      changed = true;
      continue;
    }
    seen.add(idStr);
    validProducts.push(p);
  }

  if (changed) {
    doc.products = validProducts.map((p) => p._id);
    await doc.save();
  }

  const items = validProducts.map((p) => p.toSafeObject());
  return {
    ids: items.map((p) => p.id),
    items,
    count: items.length,
  };
};

export const getWishlist = async (req, res, next) => {
  try {
    const wishlist = await loadWishlist(req.user._id);
    return res.status(200).json({ success: true, wishlist });
  } catch (error) {
    return next(error);
  }
};

export const toggleWishlistItem = async (req, res, next) => {
  try {
    const { productId } = req.body || {};
    if (!productId || !mongoose.isValidObjectId(productId)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID.' });
    }

    const product = await Product.findOne({ _id: productId, isActive: true });
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    const doc = await getOrCreateWishlist(req.user._id);
    const exists = doc.products.some((id) => id.toString() === product._id.toString());

    if (exists) {
      doc.products = doc.products.filter((id) => id.toString() !== product._id.toString());
    } else {
      doc.products.push(product._id);
    }
    await doc.save();

    const wishlist = await loadWishlist(req.user._id);
    return res.status(200).json({
      success: true,
      wishlisted: !exists,
      message: !exists
        ? `Saved "${product.name}" to your wishlist.`
        : `Removed "${product.name}" from your wishlist.`,
      wishlist,
    });
  } catch (error) {
    return next(error);
  }
};

export const removeWishlistItem = async (req, res, next) => {
  try {
    const { productId } = req.params;
    const doc = await getOrCreateWishlist(req.user._id);
    doc.products = doc.products.filter((id) => id.toString() !== productId);
    await doc.save();
    const wishlist = await loadWishlist(req.user._id);
    return res.status(200).json({ success: true, message: 'Removed from wishlist.', wishlist });
  } catch (error) {
    return next(error);
  }
};

export const mergeGuestWishlist = async (req, res, next) => {
  try {
    const incoming = Array.isArray(req.body?.productIds) ? req.body.productIds : [];
    const doc = await getOrCreateWishlist(req.user._id);
    const combined = [
      ...doc.products.map((id) => id.toString()),
      ...incoming.filter((id) => typeof id === 'string' && mongoose.isValidObjectId(id)),
    ];
    const uniqueIds = Array.from(new Set(combined));
    const valid = uniqueIds.length
      ? await Product.find({ _id: { $in: uniqueIds }, isActive: true }).select('_id')
      : [];
    const validSet = new Set(valid.map((p) => p._id.toString()));

    doc.products = uniqueIds.filter((id) => validSet.has(id));
    await doc.save();

    const wishlist = await loadWishlist(req.user._id);
    return res.status(200).json({ success: true, message: 'Wishlist synchronized.', wishlist });
  } catch (error) {
    return next(error);
  }
};
