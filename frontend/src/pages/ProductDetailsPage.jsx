import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  ChevronRight,
  Heart,
  Minus,
  PackageCheck,
  Plus,
  RotateCcw,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { formatINR } from '../data/catalog.js';
import { STORE_CONFIG } from '../data/storeConfig.js';
import {
  fetchProductByIdOrSlug,
} from '../services/productService.js';
import { useStore } from '../context/StoreContext.jsx';
import ProductCard from '../components/ProductCard.jsx';
import SectionHeading from '../components/SectionHeading.jsx';
import { getProductImage, handleImageError } from '../utils/productImage.js';

function ProductDetailsPage() {
  const { id } = useParams();
  const { addToCart, toggleWishlist, wishlist } = useStore();

  const [product, setProduct] = useState(null);
  const [related, setRelated] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(0);
  const [qty, setQty] = useState(1);
  const [pincode, setPincode] = useState('');
  const [deliveryMsg, setDeliveryMsg] = useState('');

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setSelectedImage(0);
    setQty(1);
    setDeliveryMsg('');

    fetchProductByIdOrSlug(id)
      .then(({ product: found, related: rel }) => {
        if (cancelled) return;
        setProduct(found);
        setRelated(rel || []);
      })
      .catch(() => {
        if (!cancelled) {
          setProduct(null);
          setRelated([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="aspect-[4/5] animate-pulse rounded-3xl bg-cream lg:col-span-6" />
          <div className="space-y-4 lg:col-span-6">
            <div className="h-8 w-2/3 animate-pulse rounded bg-cream" />
            <div className="h-6 w-1/3 animate-pulse rounded bg-cream" />
            <div className="h-28 w-full animate-pulse rounded-xl bg-cream" />
          </div>
        </div>
      </div>
    );
  }

  if (!product) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-24 text-center">
        <p className="text-xs font-semibold tracking-[0.2em] text-gold-dark uppercase">
          Not Found
        </p>
        <h1 className="mt-2 font-serif text-3xl font-medium text-charcoal">Product Not Found</h1>
        <p className="mt-2 text-sm text-muted">
          This jewellery item may be unavailable or the link may have changed.
        </p>
        <Link
          to="/shop"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-charcoal px-7 py-3 text-xs font-semibold tracking-[0.14em] text-ivory uppercase hover:bg-gold-dark"
        >
          <ArrowLeft className="h-4 w-4" /> Browse All Jewellery
        </Link>
      </div>
    );
  }

  const isWishlisted = wishlist.includes(product.id);
  const isOutOfStock = product.stock <= 0;
  const isLowStock = product.stock > 0 && product.stock <= 5;
  const gallery = product.gallery?.length ? product.gallery : [product.image];
  const originalPrice = product.originalPrice ?? product.mrp;
  const discount =
    originalPrice && originalPrice > product.price
      ? Math.round(((originalPrice - product.price) / originalPrice) * 100)
      : 0;

  const checkPincode = (e) => {
    e.preventDefault();
    if (/^\d{6}$/.test(pincode)) {
      setDeliveryMsg(
        `Sample check: Delivery availability for ${pincode} will connect via courier API in a later step.`
      );
    } else {
      setDeliveryMsg('Please enter a valid 6-digit Indian pincode.');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      {/* Breadcrumb */}
      <nav className="mb-6 flex flex-wrap items-center gap-1.5 text-xs text-muted">
        <Link to="/" className="hover:text-charcoal">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link to="/shop" className="hover:text-charcoal">
          Shop
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link to={`/category/${product.category}`} className="capitalize hover:text-charcoal">
          {product.category.replace('-', ' ')}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="truncate font-medium text-charcoal">{product.name}</span>
      </nav>

      <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Gallery */}
        <div className="lg:col-span-6">
          <div className="overflow-hidden rounded-3xl border border-border bg-blush/35">
            <img
              src={gallery[selectedImage] || getProductImage(product)}
              onError={handleImageError(product.category)}
              alt={product.name}
              className="aspect-[4/5] w-full object-cover"
            />
          </div>
          {gallery.length > 1 && (
            <div className="mt-4 grid grid-cols-4 gap-3">
              {gallery.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setSelectedImage(i)}
                  aria-label={`Select image ${i + 1}`}
                  aria-pressed={selectedImage === i}
                  className={`cursor-pointer overflow-hidden rounded-xl border-2 transition ${
                    selectedImage === i
                      ? 'border-gold shadow-sm'
                      : 'border-border opacity-75 hover:opacity-100'
                  }`}
                >
                  <img
                    src={img}
                    onError={handleImageError(product.category)}
                    alt={`${product.name} thumbnail ${i + 1}`}
                    loading="lazy"
                    className="aspect-square w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex flex-col lg:col-span-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="rounded-full bg-blush px-3 py-1 text-[10px] font-semibold tracking-[0.14em] text-charcoal uppercase">
              {product.collection}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-[10px] font-semibold tracking-[0.12em] uppercase ${
                isOutOfStock
                  ? 'bg-rose-50 text-rose-700'
                  : isLowStock
                    ? 'bg-amber-50 text-amber-700'
                    : 'bg-emerald-50 text-emerald-700'
              }`}
            >
              {isOutOfStock
                ? 'Out of Stock'
                : isLowStock
                  ? `Only ${product.stock} Left`
                  : `In Stock (${product.stock} available)`}
            </span>
          </div>

          <h1 className="mt-3 font-serif text-3xl font-medium text-charcoal sm:text-4xl">
            {product.name}
          </h1>
          <p className="mt-1 font-mono text-xs text-muted">SKU: {product.sku}</p>

          <div className="mt-5 flex items-baseline gap-3">
            <span className="text-2xl font-semibold text-charcoal">
              {formatINR(product.price)}
            </span>
            {originalPrice > product.price && (
              <span className="text-base text-muted line-through">
                {formatINR(originalPrice)}
              </span>
            )}
            {discount > 0 && (
              <span className="rounded-full bg-gold/15 px-2.5 py-0.5 text-xs font-semibold text-gold-dark">
                Save {discount}%
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-muted">Sample INR price</p>

          <p className="mt-5 text-sm leading-relaxed text-charcoal/85">{product.description}</p>

          {/* Quantity & Actions */}
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center rounded-full border border-border bg-white">
              <button
                type="button"
                disabled={isOutOfStock || qty <= 1}
                onClick={() => setQty((q) => Math.max(1, q - 1))}
                className="cursor-pointer p-3 text-charcoal hover:text-gold-dark disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Decrease quantity"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="min-w-8 text-center text-sm font-semibold">
                {isOutOfStock ? 0 : qty}
              </span>
              <button
                type="button"
                disabled={isOutOfStock || qty >= product.stock}
                onClick={() => setQty((q) => Math.min(product.stock, q + 1))}
                className="cursor-pointer p-3 text-charcoal hover:text-gold-dark disabled:cursor-not-allowed disabled:opacity-40"
                aria-label="Increase quantity"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              disabled={isOutOfStock}
              onClick={() => addToCart(product.id, qty, product)}
              className={`flex flex-1 items-center justify-center gap-2 rounded-full px-7 py-3.5 text-xs font-semibold tracking-[0.14em] uppercase transition ${
                isOutOfStock
                  ? 'cursor-not-allowed bg-stone-200 text-muted'
                  : 'cursor-pointer bg-charcoal text-ivory hover:bg-gold-dark'
              }`}
            >
              <ShoppingBag className="h-4 w-4" />
              {isOutOfStock ? 'Out of Stock' : 'Add to Cart'}
            </button>

            <button
              type="button"
              onClick={() => toggleWishlist(product.id, product)}
              aria-pressed={isWishlisted}
              aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
              className={`flex h-12 w-12 cursor-pointer items-center justify-center rounded-full border transition ${
                isWishlisted
                  ? 'border-gold bg-gold text-ivory'
                  : 'border-border bg-white text-charcoal hover:border-gold'
              }`}
            >
              <Heart className={`h-5 w-5 ${isWishlisted ? 'fill-current' : ''}`} />
            </button>
          </div>

          {/* Pincode Check (UI Only) */}
          <form onSubmit={checkPincode} className="mt-7 rounded-2xl border border-border bg-cream/60 p-4">
            <label className="mb-2 block text-xs font-semibold tracking-wider text-charcoal uppercase">
              Check Delivery Availability (Preview)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                maxLength={6}
                value={pincode}
                onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                placeholder="Enter 6-digit pincode"
                className="flex-1 rounded-full border border-border bg-white px-4 py-2 text-sm focus:border-gold focus:outline-none"
              />
              <button
                type="submit"
                className="cursor-pointer rounded-full border border-gold bg-white px-5 py-2 text-xs font-semibold tracking-wider text-gold-dark uppercase hover:bg-blush/50"
              >
                Check
              </button>
            </div>
            {deliveryMsg && (
              <p className="mt-2 flex items-center gap-1.5 text-xs text-charcoal/80">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-gold-dark" />
                {deliveryMsg}
              </p>
            )}
          </form>

          {/* Specs */}
          <dl className="mt-7 divide-y divide-border rounded-2xl border border-border bg-white text-sm">
            {[
              ['Category', product.category.replace('-', ' ')],
              ['Colour Tone', product.color],
              ['Finish (Sample)', product.finish],
              ['Materials (Sample)', product.material],
              ['Approx. Weight', product.weight],
              ['Suggested Occasion', product.occasion],
            ]
              .filter(([, val]) => Boolean(val))
              .map(([label, val]) => (
                <div key={label} className="flex items-center justify-between gap-4 px-5 py-3.5">
                  <dt className="text-muted">{label}</dt>
                  <dd className="text-right font-medium capitalize text-charcoal">{val}</dd>
                </div>
              ))}
          </dl>

          {/* Store Notes */}
          <div className="mt-6 grid grid-cols-3 gap-3 text-center text-[11px] text-muted">
            <div className="rounded-xl bg-blush/40 p-3">
              <PackageCheck className="mx-auto mb-1 h-4 w-4 text-gold-dark" />
              Box Packaging
            </div>
            <div className="rounded-xl bg-blush/40 p-3">
              <Truck className="mx-auto mb-1 h-4 w-4 text-gold-dark" />
              Free above {formatINR(STORE_CONFIG.freeShippingThreshold)}
            </div>
            <div className="rounded-xl bg-blush/40 p-3">
              <RotateCcw className="mx-auto mb-1 h-4 w-4 text-gold-dark" />
              See Return Policy
            </div>
          </div>
        </div>
      </div>

      {/* Related Products */}
      {related.length > 0 && (
        <div className="mt-20 border-t border-border pt-14">
          <SectionHeading eyebrow="Pair With" title="Related Products" />
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default ProductDetailsPage;
