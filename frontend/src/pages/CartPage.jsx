import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  ChevronRight,
  Heart,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Trash2,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.jsx';
import { formatINR } from '../data/catalog.js';
import { STORE_CONFIG } from '../data/storeConfig.js';
import { calculateCartSummary } from '../utils/cartStorage.js';
import { getProductImage, handleImageError } from '../utils/productImage.js';

function CartPage() {
  const {
    cartItems,
    cartCount,
    wishlistCount,
    updateQuantity,
    removeFromCart,
    clearCart,
    isSwitchingAccount,
  } = useStore();
  const navigate = useNavigate();
  const [coupon, setCoupon] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState('');
  const [couponError, setCouponError] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const summary = calculateCartSummary(cartItems, {
    freeShippingThreshold: STORE_CONFIG.freeShippingThreshold,
    flatShippingFee: STORE_CONFIG.flatShippingFee,
    discountRate: appliedCoupon === STORE_CONFIG.offerCode ? 0.15 : 0,
  });

  const handleCoupon = (e) => {
    e.preventDefault();
    const code = coupon.trim().toUpperCase();
    if (!code) {
      setCouponError('Please enter a coupon code.');
      return;
    }
    if (code === STORE_CONFIG.offerCode) {
      setAppliedCoupon(code);
      setCouponError('');
    } else {
      setAppliedCoupon('');
      setCouponError(`"${code}" is not valid in this sample preview. Try ${STORE_CONFIG.offerCode}.`);
    }
  };

  const handleConfirmClear = () => {
    clearCart();
    setAppliedCoupon('');
    setConfirmClear(false);
  };

  if (isSwitchingAccount) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-muted">
        Updating your shopping bag...
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      {/* Breadcrumb */}
      <nav className="mb-5 flex items-center gap-1.5 text-xs text-muted">
        <Link to="/" className="hover:text-charcoal">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="font-medium text-charcoal">Shopping Bag</span>
      </nav>

      <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.22em] text-gold-dark uppercase">
            Your Selection
          </p>
          <h1 className="mt-1 font-serif text-3xl font-medium text-charcoal sm:text-4xl">
            Shopping Bag{' '}
            <span className="font-sans text-base font-normal text-muted">
              ({cartCount} {cartCount === 1 ? 'item' : 'items'})
            </span>
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          {cartItems.length > 0 && (
            <button
              type="button"
              onClick={() => setConfirmClear(true)}
              className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-muted transition hover:text-rose-600"
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear Bag
            </button>
          )}
          <Link
            to="/shop"
            className="text-xs font-semibold tracking-[0.12em] text-gold-dark uppercase hover:underline"
          >
            Continue Shopping →
          </Link>
        </div>
      </div>

      {cartItems.length === 0 ? (
        <div className="rounded-3xl border border-border bg-white px-6 py-20 text-center">
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-blush text-gold-dark">
            <ShoppingBag className="h-6 w-6" />
          </span>
          <h2 className="font-serif text-2xl text-charcoal">Your shopping bag is empty</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            Browse our curated earrings, necklace sets, bangles, rings, bracelets, and pendant sets
            to add items to your bag.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 rounded-full bg-charcoal px-7 py-3 text-xs font-semibold tracking-[0.14em] text-ivory uppercase transition hover:bg-gold-dark"
            >
              Continue Shopping <ArrowRight className="h-4 w-4" />
            </Link>
            {wishlistCount > 0 && (
              <Link
                to="/wishlist"
                className="inline-flex items-center gap-2 rounded-full border border-gold bg-ivory px-6 py-3 text-xs font-semibold tracking-[0.12em] text-charcoal uppercase transition hover:bg-blush/60"
              >
                <Heart className="h-4 w-4 text-gold-dark" /> View Wishlist ({wishlistCount})
              </Link>
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Cart Items */}
          <div className="space-y-4 lg:col-span-8">
            {cartItems.map((item) => {
              const atMaxStock = item.quantity >= item.stock;
              const productUrl = `/product/${item.slug || item.id}`;
              return (
                <article
                  key={item.id}
                  className="flex flex-col gap-4 rounded-2xl border border-border bg-white p-4 sm:flex-row sm:items-center sm:p-5"
                >
                  <Link
                    to={productUrl}
                    className="h-28 w-24 shrink-0 overflow-hidden rounded-xl bg-blush/35"
                  >
                    <img
                      src={getProductImage(item)}
                      onError={handleImageError(item.category)}
                      alt={item.name}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  </Link>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="text-[10px] font-semibold tracking-[0.14em] text-gold-dark uppercase">
                          {item.collection}
                        </p>
                        <Link
                          to={productUrl}
                          className="mt-0.5 block font-serif text-lg font-medium text-charcoal hover:text-gold-dark"
                        >
                          {item.name}
                        </Link>
                        <p className="mt-0.5 text-xs text-muted">
                          Unit price: {formatINR(item.price)}
                          {item.color ? ` · ${item.color}` : ''}
                        </p>
                      </div>
                      <span className="rounded-full bg-ivory px-2.5 py-1 text-[11px] font-medium text-muted">
                        {item.stock} in stock
                      </span>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="inline-flex items-center rounded-full border border-border bg-ivory">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.id, -1)}
                            className="cursor-pointer p-2 text-charcoal hover:text-gold-dark"
                            aria-label={`Decrease quantity for ${item.name}`}
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-8 text-center text-xs font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            disabled={atMaxStock}
                            onClick={() => updateQuantity(item.id, 1)}
                            className="cursor-pointer p-2 text-charcoal hover:text-gold-dark disabled:cursor-not-allowed disabled:opacity-40"
                            aria-label={`Increase quantity for ${item.name}`}
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                        {atMaxStock && (
                          <span className="text-[11px] text-amber-700">Max stock</span>
                        )}
                      </div>

                      <div className="flex items-center gap-4">
                        <div className="text-right">
                          <p className="text-[10px] tracking-wider text-muted uppercase">Subtotal</p>
                          <p className="text-sm font-semibold text-charcoal">
                            {formatINR(item.price * item.quantity)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => removeFromCart(item.id)}
                          className="cursor-pointer rounded-full p-2 text-muted transition hover:bg-rose-50 hover:text-rose-600"
                          aria-label={`Remove ${item.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Order Summary */}
          <aside className="lg:col-span-4">
            <div className="sticky top-24 rounded-3xl border border-border bg-white p-6 shadow-xs">
              <h2 className="font-serif text-xl font-medium text-charcoal">Order Summary</h2>

              <form onSubmit={handleCoupon} className="mt-5 flex gap-2">
                <div className="relative flex-1">
                  <Tag className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-gold-dark" />
                  <input
                    type="text"
                    value={coupon}
                    onChange={(e) => {
                      setCoupon(e.target.value);
                      setCouponError('');
                    }}
                    placeholder={`Code: ${STORE_CONFIG.offerCode}`}
                    className="w-full rounded-full border border-border bg-ivory py-2 pr-3 pl-9 text-xs uppercase focus:border-gold focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  className="cursor-pointer rounded-full border border-gold px-4 py-2 text-xs font-semibold text-gold-dark uppercase hover:bg-blush/50"
                >
                  Apply
                </button>
              </form>
              {couponError && <p className="mt-2 text-xs text-rose-600">{couponError}</p>}
              {appliedCoupon && (
                <div className="mt-2 flex items-center justify-between text-xs text-emerald-700">
                  <span>Sample coupon {appliedCoupon} applied (15% off).</span>
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedCoupon('');
                      setCoupon('');
                    }}
                    className="cursor-pointer underline"
                  >
                    Remove
                  </button>
                </div>
              )}

              <dl className="mt-6 space-y-3 border-t border-border pt-5 text-sm">
                <div className="flex justify-between text-muted">
                  <dt>Total Items</dt>
                  <dd className="font-medium text-charcoal">{summary.itemCount}</dd>
                </div>
                <div className="flex justify-between text-muted">
                  <dt>Subtotal</dt>
                  <dd className="font-medium text-charcoal">{formatINR(summary.subtotal)}</dd>
                </div>
                {summary.discount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <dt>Discount ({appliedCoupon})</dt>
                    <dd>-{formatINR(summary.discount)}</dd>
                  </div>
                )}
                <div className="flex justify-between text-muted">
                  <dt>Shipping (Sample)</dt>
                  <dd className="font-medium text-charcoal">
                    {summary.shipping === 0 ? 'Free' : formatINR(summary.shipping)}
                  </dd>
                </div>
                <div className="flex justify-between border-t border-border pt-4 text-base font-semibold text-charcoal">
                  <dt>Grand Total</dt>
                  <dd>{formatINR(summary.grandTotal)}</dd>
                </div>
              </dl>

              <p className="mt-2 text-[11px] text-muted">
                Free shipping applies above the configured threshold of{' '}
                {formatINR(STORE_CONFIG.freeShippingThreshold)}.
              </p>

              <button
                type="button"
                onClick={() => navigate('/checkout')}
                className="mt-6 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-charcoal px-6 py-3.5 text-xs font-semibold tracking-[0.14em] text-ivory uppercase transition hover:bg-gold-dark"
              >
                Proceed to Checkout <ArrowRight className="h-4 w-4" />
              </button>

              <Link
                to="/shop"
                className="mt-3 flex w-full items-center justify-center rounded-full border border-border py-2.5 text-xs font-semibold tracking-[0.12em] text-charcoal uppercase transition hover:border-gold"
              >
                Continue Shopping
              </Link>

              <p className="mt-4 flex items-center justify-center gap-1.5 text-[11px] text-muted">
                <ShieldCheck className="h-3.5 w-3.5 text-gold-dark" />
                Saved locally per session/account.
              </p>
            </div>
          </aside>
        </div>
      )}

      {/* Clear Cart Confirmation Modal */}
      {confirmClear && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/45 px-4 backdrop-blur-[2px]">
          <div className="w-full max-w-sm rounded-3xl border border-border bg-white p-6 text-center shadow-2xl">
            <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <AlertTriangle className="h-5 w-5" />
            </span>
            <h2 className="font-serif text-xl font-medium text-charcoal">Clear entire bag?</h2>
            <p className="mt-2 text-sm text-muted">
              This will remove all {cartCount} {cartCount === 1 ? 'item' : 'items'} from your
              shopping bag.
            </p>
            <div className="mt-6 flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmClear(false)}
                className="flex-1 cursor-pointer rounded-full border border-border py-2.5 text-xs font-semibold tracking-wider text-charcoal uppercase hover:border-gold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmClear}
                className="flex-1 cursor-pointer rounded-full bg-rose-600 py-2.5 text-xs font-semibold tracking-wider text-white uppercase hover:bg-rose-700"
              >
                Clear Bag
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default CartPage;
