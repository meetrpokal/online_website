import mongoose from 'mongoose';
import Product from '../models/Product.js';

const CATEGORY_META = {
  earrings: { name: 'Earrings', subtitle: 'Jhumkas, Chandbalis & Studs', image: 'https://images.unsplash.com/photo-1617038260897-41a1f14a8ca0?auto=format&fit=crop&w=900&q=82' },
  'necklace-sets': { name: 'Necklace Sets', subtitle: 'Chokers, Bridal & Temple Sets', image: 'https://images.unsplash.com/photo-1601121141461-9d6647bca1ed?auto=format&fit=crop&w=900&q=82' },
  bangles: { name: 'Bangles', subtitle: 'Kadas & Festive Bangle Stacks', image: 'https://images.unsplash.com/photo-1758995116383-f51775896add?auto=format&fit=crop&w=900&q=82' },
  rings: { name: 'Rings', subtitle: 'Adjustable Kundan & Statement', image: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=900&q=82' },
  bracelets: { name: 'Bracelets', subtitle: 'Charm Links & Openable Cuffs', image: 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&w=900&q=82' },
  'pendant-sets': { name: 'Pendant Sets', subtitle: 'Delicate Chains & Matching Studs', image: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=900&q=82' },
};

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const listProducts = async (req, res, next) => {
  try {
    const {
      category,
      q,
      search,
      minPrice,
      maxPrice,
      color,
      inStock,
      sort = 'featured',
      page = '1',
      limit,
      pageSize,
    } = req.query;

    const filter = { isActive: true };

    if (category && category !== 'all') {
      filter.category = String(category).trim().toLowerCase();
    }

    const rawQuery = String(q || search || '').trim();
    if (rawQuery) {
      const rx = new RegExp(escapeRegex(rawQuery), 'i');
      filter.$or = [
        { name: rx },
        { description: rx },
        { category: rx },
        { collectionName: rx },
        { sku: rx },
        { color: rx },
        { keywords: rx },
      ];
    }

    if (minPrice !== undefined && minPrice !== '') {
      const min = Number(minPrice);
      if (Number.isNaN(min) || min < 0) {
        return res.status(400).json({ success: false, message: 'Invalid minPrice parameter.' });
      }
      filter.price = { ...(filter.price || {}), $gte: min };
    }

    if (maxPrice !== undefined && maxPrice !== '') {
      const max = Number(maxPrice);
      if (Number.isNaN(max) || max < 0) {
        return res.status(400).json({ success: false, message: 'Invalid maxPrice parameter.' });
      }
      filter.price = { ...(filter.price || {}), $lte: max };
    }

    if (inStock === 'true' || inStock === '1') {
      filter.stock = { $gt: 0 };
    }

    if (color && String(color).trim()) {
      const colors = String(color)
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);
      if (colors.length > 0) {
        filter.color = { $in: colors.map((c) => new RegExp(`^${escapeRegex(c)}$`, 'i')) };
      }
    }

    let sortObj = { isBestSeller: -1, isTrending: -1, createdAt: -1 };
    if (sort === 'price-asc') sortObj = { price: 1, createdAt: -1 };
    if (sort === 'price-desc') sortObj = { price: -1, createdAt: -1 };
    if (sort === 'newest') sortObj = { createdAt: -1 };
    if (sort === 'name-asc') sortObj = { name: 1 };

    const safePage = Math.max(1, parseInt(page, 10) || 1);
    const safeLimit = Math.min(100, Math.max(1, parseInt(limit || pageSize || '8', 10) || 8));
    const skip = (safePage - 1) * safeLimit;

    const [items, total, facets] = await Promise.all([
      Product.find(filter).sort(sortObj).skip(skip).limit(safeLimit),
      Product.countDocuments(filter),
      Product.aggregate([
        { $match: { isActive: true } },
        {
          $group: {
            _id: null,
            colors: { $addToSet: '$color' },
            minPrice: { $min: '$price' },
            maxPrice: { $max: '$price' },
          },
        },
      ]),
    ]);

    const facet = facets[0] || { colors: [], minPrice: 0, maxPrice: 0 };
    const availableColors = (facet.colors || [])
      .filter(Boolean)
      .sort((a, b) => a.localeCompare(b));

    return res.status(200).json({
      success: true,
      items: items.map((p) => p.toSafeObject()),
      total,
      page: safePage,
      pageSize: safeLimit,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
      availableColors,
      priceRange: { min: facet.minPrice || 0, max: facet.maxPrice || 0 },
    });
  } catch (error) {
    return next(error);
  }
};

export const getCategories = async (req, res, next) => {
  try {
    const rows = await Product.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 },
          sampleImage: { $first: { $arrayElemAt: ['$images', 0] } },
        },
      },
      { $sort: { _id: 1 } },
    ]);

    const order = Object.keys(CATEGORY_META);
    const categories = rows
      .map((r) => {
        const meta = CATEGORY_META[r._id] || {};
        return {
          slug: r._id,
          name: meta.name || r._id.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
          subtitle: meta.subtitle || '',
          count: r.count,
          image: meta.image || r.sampleImage || '',
        };
      })
      .sort((a, b) => {
        const ia = order.indexOf(a.slug);
        const ib = order.indexOf(b.slug);
        if (ia === -1 && ib === -1) return a.name.localeCompare(b.name);
        if (ia === -1) return 1;
        if (ib === -1) return -1;
        return ia - ib;
      });

    return res.status(200).json({ success: true, categories });
  } catch (error) {
    return next(error);
  }
};

export const getFeaturedProducts = async (req, res, next) => {
  try {
    const [bestSellers, newArrivals, trending, recommended] = await Promise.all([
      Product.find({ isActive: true, isBestSeller: true }).sort({ createdAt: -1 }).limit(4),
      Product.find({ isActive: true, isNewArrival: true }).sort({ createdAt: -1 }).limit(4),
      Product.find({ isActive: true, isTrending: true }).sort({ createdAt: -1 }).limit(4),
      Product.find({ isActive: true, isRecommended: true }).sort({ createdAt: -1 }).limit(4),
    ]);

    return res.status(200).json({
      success: true,
      bestSellers: bestSellers.map((p) => p.toSafeObject()),
      newArrivals: newArrivals.map((p) => p.toSafeObject()),
      trending: trending.map((p) => p.toSafeObject()),
      recommended: recommended.map((p) => p.toSafeObject()),
    });
  } catch (error) {
    return next(error);
  }
};

export const getProductBySlug = async (req, res, next) => {
  try {
    const raw = String(req.params.slug || '').trim();
    if (!raw) {
      return res.status(400).json({ success: false, message: 'Product identifier is required.' });
    }

    const query = mongoose.isValidObjectId(raw)
      ? { $or: [{ _id: raw }, { slug: raw.toLowerCase() }], isActive: true }
      : { slug: raw.toLowerCase(), isActive: true };

    const product = await Product.findOne(query);
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    const relatedDocs = await Product.find({
      isActive: true,
      _id: { $ne: product._id },
    })
      .sort({ createdAt: -1 })
      .limit(20);

    const sameCat = relatedDocs.filter((p) => p.category === product.category);
    const sameCol = relatedDocs.filter(
      (p) => p.category !== product.category && p.collectionName === product.collectionName
    );
    const rest = relatedDocs.filter(
      (p) => p.category !== product.category && p.collectionName !== product.collectionName
    );

    const related = [...sameCat, ...sameCol, ...rest].slice(0, 4).map((p) => p.toSafeObject());

    return res.status(200).json({
      success: true,
      product: product.toSafeObject(),
      related,
    });
  } catch (error) {
    return next(error);
  }
};

// Admin-ready write endpoints (protected by requireRole('admin'))
export const createProduct = async (req, res, next) => {
  try {
    const {
      name,
      slug,
      sku,
      description,
      category,
      collection,
      collectionName,
      price,
      mrp,
      images,
      stock,
      color,
      material,
      finish,
      weight,
      occasion,
      keywords,
      badge,
      isBestSeller,
      isNewArrival,
      isTrending,
      isRecommended,
      isActive,
    } = req.body || {};

    if (!name || !slug || !sku || !description || !category || price === undefined) {
      return res.status(400).json({
        success: false,
        message: 'name, slug, sku, description, category, and price are required.',
      });
    }

    const product = await Product.create({
      name,
      slug,
      sku,
      description,
      category,
      collectionName: collectionName ?? collection ?? '',
      price: Number(price),
      mrp: mrp !== undefined && mrp !== null && mrp !== '' ? Number(mrp) : null,
      images: Array.isArray(images) ? images : [],
      stock: Math.max(0, Math.floor(Number(stock) || 0)),
      color: color || '',
      material: material || '',
      finish: finish || '',
      weight: weight || '',
      occasion: occasion || '',
      keywords: Array.isArray(keywords) ? keywords : [],
      badge: badge || '',
      isBestSeller: Boolean(isBestSeller),
      isNewArrival: Boolean(isNewArrival),
      isTrending: Boolean(isTrending),
      isRecommended: Boolean(isRecommended),
      isActive: isActive !== false,
    });

    return res.status(201).json({
      success: true,
      message: 'Product created successfully.',
      product: product.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
};

export const updateProduct = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID.' });
    }
    const allowed = [
      'name',
      'slug',
      'sku',
      'description',
      'category',
      'collectionName',
      'price',
      'mrp',
      'images',
      'stock',
      'color',
      'material',
      'finish',
      'weight',
      'occasion',
      'keywords',
      'badge',
      'isBestSeller',
      'isNewArrival',
      'isTrending',
      'isRecommended',
      'isActive',
    ];
    const update = {};
    for (const key of allowed) {
      if (req.body && req.body[key] !== undefined) {
        update[key] = req.body[key];
      }
    }
    const product = await Product.findByIdAndUpdate(req.params.id, update, {
      new: true,
      runValidators: true,
    });
    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }
    return res.status(200).json({
      success: true,
      message: 'Product updated successfully.',
      product: product.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteProduct = async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'Invalid product ID.' });
    }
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
      message: 'Product deactivated successfully.',
      product: product.toSafeObject(),
    });
  } catch (error) {
    return next(error);
  }
};
