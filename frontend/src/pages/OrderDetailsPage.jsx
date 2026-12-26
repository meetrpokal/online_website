import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import { cancelMyOrder, fetchOrderById } from '../services/orderService.js';
import {
  createRazorpayOrder,
  fetchPaymentStatus,
  reportPaymentFailure,
  verifyRazorpayPayment,
} from '../services/paymentService.js';
import { loadRazorpayScript } from '../utils/loadRazorpay.js';
import { formatINR } from '../data/catalog.js';
import { STORE_CONFIG } from '../data/storeConfig.js';

const TRACK_STEPS = ['placed', 'confirmed', 'processing', 'packed', 'shipped', 'delivered'];

const PAYMENT_BADGE = {
  paid: 'bg-emerald-50 text-emerald-700',
  pending: 'bg-amber-50 text-amber-700',
  failed: 'bg-rose-50 text-rose-700',
  refunded: 'bg-sky-50 text-sky-700',
  review_required: 'bg-purple-50 text-purple-700',
};

function OrderDetailsPage() {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [payStatus, setPayStatus] = useState({ configured: false, mode: 'unconfigured' });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ordRes, stRes] = await Promise.all([
        fetchOrderById(id),
        fetchPaymentStatus().catch(() => ({ configured: false, mode: 'unconfigured' })),
      ]);
      setOrder(ordRes.order);
      setPayStatus(stRes);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load order details.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handlePayNow = async () => {
    if (!order || busy) return;
    setBusy(true);
    setError('');
    setMessage('');

    try {
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        setError('Could not load Razorpay Checkout script. Please check your connection.');
        setBusy(false);
        return;
      }

      const init = await createRazorpayOrder(order.id);
      const p = init.payment;

      const rzp = new window.Razorpay({
        key: p.keyId,
        amount: p.amount,
        currency: p.currency,
        name: STORE_CONFIG.brandName,
        description: `Order ${p.orderNumber}`,
        order_id: p.razorpayOrderId,
        prefill: p.prefill,
        theme: { color: '#C5A46D' },
        handler: async (response) => {
          try {
            const verified = await verifyRazorpayPayment({
              orderId: order.id,
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              amount: p.amount,
              currency: p.currency,
            });
            setOrder(verified.order);
            setMessage('Payment verified successfully.');
          } catch (vErr) {
            setError(vErr.response?.data?.message || 'Payment verification failed.');
          } finally {
            setBusy(false);
          }
        },
        modal: {
          ondismiss: async () => {
            try {
              const failRes = await reportPaymentFailure({
                orderId: order.id,
                code: 'CHECKOUT_DISMISSED',
                description: 'Checkout window was closed before completing payment.',
              });
              if (failRes?.order) setOrder(failRes.order);
            } catch {
              // Ignore
            }
            setError('Payment was cancelled before completion. You can retry anytime.');
            setBusy(false);
          },
        },
      });

      rzp.on('payment.failed', async (resp) => {
        try {
          const failRes = await reportPaymentFailure({
            orderId: order.id,
            code: resp.error?.code,
            description: resp.error?.description,
          });
          if (failRes?.order) setOrder(failRes.order);
        } catch {
          // Ignore
        }
        setError(resp.error?.description || 'Payment failed. You can retry payment.');
        setBusy(false);
      });

      rzp.open();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to start payment.');
      setBusy(false);
    }
  };

  const handleCancel = async () => {
    if (!order || busy) return;
    setBusy(true);
    setError('');
    try {
      const res = await cancelMyOrder(order.id);
      if (res?.order) setOrder(res.order);
      setMessage('Order cancelled and stock restored.');
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to cancel order.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto flex max-w-4xl items-center gap-2 px-4 py-16 text-sm text-muted">
        <Loader2 className="h-5 w-5 animate-spin text-gold-dark" /> Loading order details...
      </div>
    );
  }

  if (!order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-serif text-3xl text-charcoal">Order Not Found</h1>
        <p className="mt-2 text-sm text-muted">{error || 'This order could not be found.'}</p>
        <Link
          to="/orders"
          className="mt-6 inline-flex rounded-full bg-charcoal px-7 py-3 text-xs font-semibold tracking-wider text-ivory uppercase"
        >
          Back to My Orders
        </Link>
      </div>
    );
  }

  const canRetryPayment =
    order.paymentMethod === 'online' &&
    ['pending', 'failed'].includes(order.paymentStatus) &&
    order.orderStatus !== 'cancelled';

  const currentIdx = TRACK_STEPS.indexOf(order.orderStatus);

  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:py-14">
      <Link
        to="/orders"
        className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-muted hover:text-charcoal"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back to My Orders
      </Link>

      <div className="rounded-3xl border border-border bg-white p-6 shadow-xs sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] text-gold-dark uppercase">
              Order Receipt &amp; Tracking
            </p>
            <h1 className="mt-1 font-mono text-2xl font-semibold text-charcoal">
              {order.orderNumber}
            </h1>
            <p className="mt-1 text-xs text-muted">
              Placed on {new Date(order.createdAt).toLocaleString('en-IN')} · Method:{' '}
              <span className="uppercase">{order.paymentMethod}</span>
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <span
              className={`rounded-full px-3 py-1 text-[11px] font-semibold uppercase ${
                PAYMENT_BADGE[order.paymentStatus] || PAYMENT_BADGE.pending
              }`}
            >
              Payment: {order.paymentStatus.replace('_', ' ')}
            </span>
            <span className="rounded-full bg-blush px-3 py-1 text-[11px] font-semibold text-charcoal uppercase">
              {order.orderStatus}
            </span>
          </div>
        </div>

        {message && (
          <div className="mt-5 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700">
            <CheckCircle2 className="h-4 w-4 shrink-0" /> {message}
          </div>
        )}
        {error && (
          <div className="mt-5 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" /> {error}
          </div>
        )}

        {/* Order Tracking Bar */}
        {order.orderStatus !== 'cancelled' && (
          <div className="mt-6 rounded-2xl bg-ivory p-5">
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
              {TRACK_STEPS.map((st, idx) => {
                const done = currentIdx >= idx;
                return (
                  <div key={st} className="text-center">
                    <div
                      className={`mx-auto mb-1.5 flex h-7 w-7 items-center justify-center rounded-full text-[11px] font-semibold ${
                        done ? 'bg-gold text-ivory' : 'bg-cream text-muted'
                      }`}
                    >
                      {idx + 1}
                    </div>
                    <p
                      className={`text-[10px] font-semibold uppercase ${
                        done ? 'text-charcoal' : 'text-muted'
                      }`}
                    >
                      {st}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Payment Reference & Retry */}
        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
          <div className="rounded-2xl border border-border bg-ivory/60 p-4 text-xs">
            <p className="font-semibold tracking-wider text-gold-dark uppercase">
              Payment Reference
            </p>
            <p className="mt-2 text-charcoal">
              Gateway: <span className="uppercase">{order.paymentDetails?.gateway || order.paymentMethod}</span>
            </p>
            {order.paymentDetails?.gatewayOrderId && (
              <p className="mt-1 font-mono text-[11px] text-muted">
                Order Ref: {order.paymentDetails.gatewayOrderId}
              </p>
            )}
            {order.paymentDetails?.gatewayPaymentId && (
              <p className="mt-1 font-mono text-[11px] text-emerald-700">
                Payment ID: {order.paymentDetails.gatewayPaymentId}
              </p>
            )}
            {order.paymentDetails?.failureDescription && (
              <p className="mt-2 text-rose-700">{order.paymentDetails.failureDescription}</p>
            )}
            {order.paymentDetails?.refundId && (
              <p className="mt-1 font-mono text-[11px] text-sky-700">
                Refund ID: {order.paymentDetails.refundId}
              </p>
            )}
          </div>

          <div className="rounded-2xl border border-border bg-ivory/60 p-4 text-xs">
            <p className="font-semibold tracking-wider text-gold-dark uppercase">
              Shipping Address
            </p>
            <p className="mt-2 font-medium text-charcoal">{order.shippingAddress.fullName}</p>
            <p className="mt-1 leading-relaxed text-muted">
              {order.shippingAddress.houseNo}, {order.shippingAddress.street}
              {order.shippingAddress.landmark ? `, ${order.shippingAddress.landmark}` : ''},{' '}
              {order.shippingAddress.city}, {order.shippingAddress.state} –{' '}
              {order.shippingAddress.pincode}
            </p>
            <p className="mt-1 text-muted">Mobile: {order.shippingAddress.mobile}</p>
          </div>
        </div>

        {/* Shipping & Tracking */}
        <div className="mt-6 rounded-2xl border border-border bg-ivory/50 p-5 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="font-semibold tracking-wider text-gold-dark uppercase">
              Shipping &amp; Tracking
            </p>
            <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-charcoal uppercase">
              {(order.shipping?.status || 'not_created').replace(/_/g, ' ')}
            </span>
          </div>

          {order.shipping?.courierName || order.shipping?.awbCode ? (
            <div className="mt-3 space-y-1 text-charcoal">
              {order.shipping.courierName && (
                <p>
                  Courier: <strong>{order.shipping.courierName}</strong>
                </p>
              )}
              {order.shipping.awbCode && (
                <p className="font-mono text-[11px]">AWB: {order.shipping.awbCode}</p>
              )}
              {order.shipping.latestUpdate && (
                <p className="text-muted">Latest Update: {order.shipping.latestUpdate}</p>
              )}
              {order.shipping.trackingUrl && (
                <a
                  href={order.shipping.trackingUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-1 inline-block font-semibold text-gold-dark underline"
                >
                  Track Shipment on Shiprocket →
                </a>
              )}
            </div>
          ) : (
            <p className="mt-2 text-muted">
              No live courier tracking has been generated for this order yet.
            </p>
          )}

          {order.shipping?.events?.length > 0 && (
            <ul className="mt-4 space-y-2 border-t border-border pt-3">
              {order.shipping.events.map((ev, idx) => (
                <li key={idx} className="flex justify-between gap-3 text-[11px]">
                  <span className="text-charcoal">
                    <strong>{ev.status || 'Update'}:</strong> {ev.activity}
                    {ev.location ? ` (${ev.location})` : ''}
                  </span>
                  <span className="shrink-0 text-muted">{ev.date}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Items & Totals */}
        <div className="mt-6">
          <h2 className="mb-3 font-serif text-xl font-medium text-charcoal">Items</h2>
          <ul className="divide-y divide-border rounded-2xl border border-border">
            {order.items.map((item) => (
              <li key={item.productId} className="flex items-center justify-between gap-4 p-4 text-sm">
                <div className="flex items-center gap-3">
                  {item.image && (
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-14 w-12 shrink-0 rounded-lg border border-border object-cover"
                    />
                  )}
                  <div>
                    <p className="font-serif text-base font-medium text-charcoal">{item.name}</p>
                    <p className="text-xs text-muted">
                      Qty: {item.quantity} × {formatINR(item.unitPrice)}
                    </p>
                  </div>
                </div>
                <span className="font-semibold text-charcoal">{formatINR(item.lineTotal)}</span>
              </li>
            ))}
          </ul>

          <dl className="mt-5 space-y-2 text-sm">
            <div className="flex justify-between text-muted">
              <dt>Subtotal</dt>
              <dd>{formatINR(order.pricing.subtotal)}</dd>
            </div>
            {order.pricing.discount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <dt>Discount ({order.pricing.couponCode})</dt>
                <dd>-{formatINR(order.pricing.discount)}</dd>
              </div>
            )}
            <div className="flex justify-between text-muted">
              <dt>Shipping</dt>
              <dd>
                {order.pricing.shippingCharge === 0
                  ? 'Free'
                  : formatINR(order.pricing.shippingCharge)}
              </dd>
            </div>
            <div className="flex justify-between border-t border-border pt-3 text-base font-semibold text-charcoal">
              <dt>Total Payable</dt>
              <dd>{formatINR(order.pricing.grandTotal)}</dd>
            </div>
          </dl>
        </div>

        {/* Actions */}
        <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
          {canRetryPayment ? (
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={busy || !payStatus.configured}
                onClick={handlePayNow}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-charcoal px-6 py-3 text-xs font-semibold tracking-[0.12em] text-ivory uppercase transition hover:bg-gold-dark disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : order.paymentStatus === 'failed' ? <RefreshCw className="h-4 w-4" /> : <CreditCard className="h-4 w-4" />}
                {order.paymentStatus === 'failed' ? 'Retry Payment' : 'Pay Now'} ({formatINR(order.pricing.grandTotal)})
              </button>
              {!payStatus.configured && (
                <span className="text-[11px] text-amber-800">
                  Razorpay test keys not configured on server yet.
                </span>
              )}
            </div>
          ) : (
            <div />
          )}

          {['placed', 'confirmed'].includes(order.orderStatus) && (
            <button
              type="button"
              disabled={busy}
              onClick={handleCancel}
              className="cursor-pointer rounded-full border border-rose-200 px-5 py-2.5 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
            >
              Cancel Order
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default OrderDetailsPage;
