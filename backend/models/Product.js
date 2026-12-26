import mongoose from 'mongoose';

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: 140,
    },
    slug: {
      type: String,
      required: [true, 'Product slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    sku: {
      type: String,
      required: [true, 'SKU is required'],
      unique: true,
      uppercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
      maxlength: 2000,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      lowercase: true,
      trim: true,
    },
    collectionName: {
      type: String,
      trim: true,
      default: '',
    },
    price: {
      type: Number,
      required: [true, 'Selling price is required'],
      min: [0, 'Price cannot be negative'],
    },
    mrp: {
      type: Number,
      default: null,
      min: [0, 'MRP cannot be negative'],
    },
    images: {
      type: [String],
      default: [],
    },
    stock: {
      type: Number,
      required: [true, 'Stock quantity is required'],
      min: [0, 'Stock cannot be negative'],
      default: 0,
    },
    color: { type: String, trim: true, default: '' },
    material: { type: String, trim: true, default: '' },
    finish: { type: String, trim: true, default: '' },
    weight: { type: String, trim: true, default: '' },
    occasion: { type: String, trim: true, default: '' },
    keywords: { type: [String], default: [] },
    badge: { type: String, trim: true, default: '' },
    isBestSeller: { type: Boolean, default: false },
    isNewArrival: { type: Boolean, default: false },
    isTrending: { type: Boolean, default: false },
    isRecommended: { type: Boolean, default: false },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

// Query & uniqueness indexes
productSchema.index({ isActive: 1, category: 1, price: 1 });
productSchema.index({ isActive: 1, createdAt: -1 });
productSchema.index({ name: 'text', description: 'text', keywords: 'text' });

productSchema.methods.toSafeObject = function toSafeObject() {
  const images = Array.isArray(this.images) ? this.images : [];
  return {
    id: this._id.toString(),
    sku: this.sku,
    slug: this.slug,
    name: this.name,
    category: this.category,
    collection: this.collectionName || '',
    description: this.description,
    price: this.price,
    mrp: this.mrp,
    originalPrice: this.mrp,
    images,
    image: images[0] || '',
    gallery: images,
    stock: this.stock,
    color: this.color,
    material: this.material,
    finish: this.finish,
    weight: this.weight,
    occasion: this.occasion,
    keywords: this.keywords || [],
    badge: this.badge,
    isBestSeller: Boolean(this.isBestSeller),
    isNewArrival: Boolean(this.isNewArrival),
    isTrending: Boolean(this.isTrending),
    isRecommended: Boolean(this.isRecommended),
    isActive: Boolean(this.isActive),
    createdAt: this.createdAt,
    updatedAt: this.updatedAt,
  };
};

const Product = mongoose.model('Product', productSchema);

export default Product;
