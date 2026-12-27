import { Link } from 'react-router-dom';
import { Heart, ShoppingBag } from 'lucide-react';
import { formatINR } from '../data/catalog.js';
import { useStore } from '../context/StoreContext.jsx';
import { getProductImage, handleImageError } from '../utils/productImage.js';

function ProductCard({ product }) {
  const { addToCart, toggleWishlist, wishlist } = useStore();
  const isWishlisted = wishlist.includes(product.id);
  const isOutOfStock = product.stock <= 0;
  const originalPrice = product.originalPrice ?? product.mrp;
  const discount =
    originalPrice && originalPrice > product.price
      ? Math.round(((originalPrice - product.price) / originalPrice) * 100)
      : 0;
  const productUrl = `/product/${product.slug || product.id}`;

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-white transition-all duration-300 hover:-translate-y-0.5 hover:border-gold/50 hover:shadow-[0_14px_34px_-16px_rgba(41,37,36,0.18)]">
      <div className="relative aspect-[4/5] shrink-0 overflow-hidden bg-blush/40">
        <Link to={productUrl} className="block h-full w-full">
          <img
            src={getProductImage(product)}
            onError={handleImageError(product.category)}
            alt={product.name}
            loading="lazy"
            decoding="async"
            className={`h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105 ${
              isOutOfStock ? 'opacity-70 grayscale-[20%]' : ''
            }`}
          />
        </Link>

        <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap gap-1.5">
          {isOutOfStock ? (
            <span className="rounded-full bg-charcoal px-2.5 py-1 text-[10px] font-semibold tracking-[0.12em] text-ivory uppercase">
              Out of Stock
            </span>
          ) : (
            <>
              {product.badge && (
                <span className="rounded-full bg-ivory/95 px-2.5 py-1 text-[10px] font-semibold tracking-[0.12em] text-charcoal uppercase shadow-sm backdrop-blur-sm">
                  {product.badge}
                </span>
              )}
              {discount > 0 && (
                <span className="rounded-full bg-charcoal/90 px-2.5 py-1 text-[10px] font-semibold text-gold uppercase">
                  {discount}% Off
                </span>
              )}
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => toggleWishlist(product.id, product)}
          aria-pressed={isWishlisted}
          aria-label={
            isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`
          }
          className={`absolute top-3 right-3 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full shadow-sm backdrop-blur-sm transition ${
            isWishlisted
              ? 'bg-gold text-ivory'
              : 'bg-ivory/92 text-charcoal hover:bg-blush hover:text-gold-dark'
          }`}
        >
          <Heart className={`h-4 w-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1 flex items-center justify-between gap-2 text-[11px] font-medium text-muted">
          <span className="truncate tracking-[0.08em] uppercase">{product.collection}</span>
          {product.color && <span className="shrink-0 text-[10px]">{product.color}</span>}
        </div>

        <Link
          to={productUrl}
          className="line-clamp-2 min-h-[2.6rem] font-serif text-[16px] leading-snug font-medium text-charcoal transition hover:text-gold-dark"
        >
          {product.name}
        </Link>

        <div className="mt-2 flex flex-wrap items-baseline gap-2">
          <span className="text-[15px] font-semibold text-charcoal">
            {formatINR(product.price)}
          </span>
          {originalPrice > product.price && (
            <span className="text-xs text-muted line-through">{formatINR(originalPrice)}</span>
          )}
        </div>

        <div className="mt-auto flex items-center gap-2 pt-3.5">
          <button
            type="button"
            disabled={isOutOfStock}
            onClick={() => addToCart(product.id, 1, product)}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-[11px] font-semibold tracking-[0.1em] uppercase transition ${
              isOutOfStock
                ? 'cursor-not-allowed bg-stone-200 text-muted'
                : 'cursor-pointer bg-charcoal text-ivory hover:bg-gold-dark'
            }`}
          >
            <ShoppingBag className="h-3.5 w-3.5" />
            {isOutOfStock ? 'Sold Out' : 'Add to Cart'}
          </button>
          <Link
            to={productUrl}
            className="shrink-0 rounded-full border border-border px-3.5 py-2.5 text-[11px] font-medium text-charcoal transition hover:border-gold hover:text-gold-dark"
          >
            View
          </Link>
        </div>
      </div>
    </article>
  );
}

export default ProductCard;
