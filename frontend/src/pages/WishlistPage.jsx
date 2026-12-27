import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight, Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { formatINR } from '../data/catalog.js';
import { getProductImage, handleImageError } from '../utils/productImage.js';

function WishlistPage() {
  const { wishlistItems, wishlistCount, removeFromWishlist, moveWishlistToCart } = useStore();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      {/* Breadcrumb */}
      <nav className="mb-5 flex items-center gap-1.5 text-xs text-muted">
        <Link to="/" className="hover:text-charcoal">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-medium text-charcoal">Wishlist</span>
      </nav>

      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.22em] text-gold-dark uppercase">
            Saved Favourites
          </p>
          <h1 className="mt-1 font-serif text-3xl font-medium text-charcoal sm:text-4xl">
            My Wishlist{' '}
            <span className="font-sans text-base font-normal text-muted">
              ({wishlistCount} {wishlistCount === 1 ? 'item' : 'items'})
            </span>
          </h1>
        </div>
        <Link
          to="/shop"
          className="text-xs font-semibold tracking-[0.12em] text-gold-dark uppercase hover:underline"
        >
          Continue Shopping →
        </Link>
      </div>

      {wishlistItems.length === 0 ? (
        <div className="rounded-3xl border border-border bg-white px-6 py-20 text-center">
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-blush text-gold-dark">
            <Heart className="h-6 w-6" />
          </span>
          <h2 className="font-serif text-2xl text-charcoal">Your wishlist is empty</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Tap the heart icon on any earrings, necklace set, bangle, or ring to save it here for
            later.
          </p>
          <Link
            to="/shop"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-charcoal px-7 py-3 text-xs font-semibold tracking-[0.14em] text-ivory uppercase transition hover:bg-gold-dark"
          >
            Explore Jewellery <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {wishlistItems.map((product) => {
            const isOutOfStock = product.stock <= 0;
            const productUrl = `/product/${product.slug || product.id}`;
            return (
              <article
                key={product.id}
                className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-white transition hover:border-gold/60 hover:shadow-md"
              >
                <div className="relative aspect-[4/5] shrink-0 overflow-hidden bg-blush/40">
                  <Link to={productUrl} className="block h-full w-full">
                    <img
                      src={getProductImage(product)}
                      onError={handleImageError(product.category)}
                      alt={product.name}
                      loading="lazy"
                      className={`h-full w-full object-cover ${
                        isOutOfStock ? 'opacity-70 grayscale-[20%]' : ''
                      }`}
                    />
                  </Link>
                  <button
                    type="button"
                    onClick={() => removeFromWishlist(product.id)}
                    aria-label={`Remove ${product.name} from wishlist`}
                    className="absolute top-3 right-3 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-ivory/95 text-muted shadow-sm transition hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  {isOutOfStock && (
                    <span className="absolute top-3 left-3 rounded-full bg-charcoal px-2.5 py-1 text-[10px] font-semibold tracking-[0.1em] text-ivory uppercase">
                      Out of Stock
                    </span>
                  )}
                </div>

                <div className="flex flex-1 flex-col p-4">
                  <p className="text-[10px] font-semibold tracking-[0.12em] text-muted uppercase">
                    {product.collection}
                  </p>
                  <Link
                    to={productUrl}
                    className="mt-1 line-clamp-2 min-h-[2.6rem] font-serif text-[16px] leading-snug font-medium text-charcoal hover:text-gold-dark"
                  >
                    {product.name}
                  </Link>
                  <p className="mt-2 text-[15px] font-semibold text-charcoal">
                    {formatINR(product.price)}
                  </p>

                  <div className="mt-auto space-y-2 pt-3.5">
                    <button
                      type="button"
                      disabled={isOutOfStock}
                      onClick={() => moveWishlistToCart(product.id)}
                      className={`flex w-full items-center justify-center gap-1.5 rounded-full px-4 py-2.5 text-[11px] font-semibold tracking-[0.1em] uppercase transition ${
                        isOutOfStock
                          ? 'cursor-not-allowed bg-stone-200 text-muted'
                          : 'cursor-pointer bg-charcoal text-ivory hover:bg-gold-dark'
                      }`}
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      {isOutOfStock ? 'Out of Stock' : 'Move to Cart'}
                    </button>
                    <button
                      type="button"
                      onClick={() => removeFromWishlist(product.id)}
                      className="w-full cursor-pointer rounded-full border border-border py-2 text-[11px] font-medium text-muted transition hover:border-rose-300 hover:text-rose-600"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default WishlistPage;
