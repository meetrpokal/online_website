import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Loader2, Package } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { fetchMyOrders, cancelMyOrder } from '../services/orderService.js';
import { formatINR } from '../data/catalog.js';

function OrdersPage() {
  const { user } = useAuth();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState('');

  const handleCancelOrder = async (orderId) => {
    setCancellingId(orderId);
    setError('');
    try {
      const res = await cancelMyOrder(orderId);
      if (res?.order) {
        setOrders((prev) => prev.map((o) => (o.id === orderId ? res.order : o)));
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to cancel order.');
    } finally {
      setCancellingId('');
    }
  };

  useEffect(() => {
    let cancelled = false;
    fetchMyOrders()
      .then((res) => {
        if (!cancelled) setOrders(res?.orders || []);
      })
      .catch((err) => {
        if (!cancelled) setError(err.response?.data?.message || 'Unable to load orders.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:py-14">
      <Link
        to="/profile"
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-charcoal"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Profile
      </Link>

      <div className="mb-8 border-b border-border pb-5">
        <p className="text-[11px] font-semibold tracking-[0.22em] text-gold-dark uppercase">
          Order History
        </p>
        <h1 className="mt-1 font-serif text-3xl font-medium text-charcoal">My Orders</h1>
        <p className="mt-1 text-xs text-muted">Signed in as {user?.email}</p>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 py-12 text-sm text-muted">
          <Loader2 className="h-4 w-4 animate-spin text-gold-dark" /> Loading your orders...
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">
          {error}
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-3xl border border-border bg-white p-12 text-center">
          <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-blush text-gold-dark">
            <Package className="h-6 w-6" />
          </span>
          <h2 className="font-serif text-2xl font-medium text-charcoal">No orders yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-muted">
            When you place an order through checkout, it will appear here with its status and
            reference number.
          </p>
          <Link
            to="/shop"
            className="mt-6 inline-flex rounded-full bg-charcoal px-7 py-3 text-xs font-semibold tracking-[0.14em] text-ivory uppercase hover:bg-gold-dark"
          >
            Browse Jewellery
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => (
            <article key={order.id} className="rounded-2xl border border-border bg-white p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
                <div>
                  <Link
                    to={`/orders/${order.id}`}
                    className="font-mono text-sm font-semibold text-charcoal hover:text-gold-dark hover:underline"
                  >
                    {order.orderNumber}
                  </Link>
                  <p className="mt-0.5 text-xs text-muted">
                    Placed on{' '}
                    {new Date(order.createdAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}{' '}
                    · Payment:{' '}
                    <span className="uppercase">{order.paymentMethod}</span>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold uppercase ${
                      order.paymentStatus === 'paid'
                        ? 'bg-emerald-50 text-emerald-700'
                        : order.paymentStatus === 'failed'
                          ? 'bg-rose-50 text-rose-700'
                          : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    Payment: {order.paymentStatus.replace('_', ' ')}
                  </span>
                  <span className="rounded-full bg-blush px-3 py-1 text-[11px] font-semibold text-charcoal uppercase">
                    {order.orderStatus}
                  </span>
                </div>
              </div>

              <ul className="divide-y divide-border/70 py-2 text-sm">
                {order.items.map((item) => (
                  <li key={item.productId} className="flex justify-between gap-3 py-2 text-xs">
                    <span className="text-charcoal">
                      {item.name} × {item.quantity}
                    </span>
                    <span className="font-medium text-charcoal">
                      {formatINR(item.lineTotal)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3 text-xs">
                <span className="text-muted">
                  Deliver to: {order.shippingAddress.city}, {order.shippingAddress.state} –{' '}
                  {order.shippingAddress.pincode}
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  <Link
                    to={`/orders/${order.id}`}
                    className="rounded-full border border-gold px-3.5 py-1 text-[11px] font-semibold text-charcoal hover:bg-blush/50"
                  >
                    {order.paymentMethod === 'online' &&
                    ['pending', 'failed'].includes(order.paymentStatus) &&
                    order.orderStatus !== 'cancelled'
                      ? 'Details / Pay'
                      : 'View Details'}
                  </Link>
                  {['placed', 'confirmed'].includes(order.orderStatus) && (
                    <button
                      type="button"
                      disabled={cancellingId === order.id}
                      onClick={() => handleCancelOrder(order.id)}
                      className="cursor-pointer rounded-full border border-rose-200 px-3.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                    >
                      {cancellingId === order.id ? 'Cancelling...' : 'Cancel Order'}
                    </button>
                  )}
                  <span className="text-sm font-semibold text-charcoal">
                    Total: {formatINR(order.pricing.grandTotal)}
                  </span>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default OrdersPage;
