import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Package } from 'lucide-react';
import { formatINR } from '../data/catalog.js';

function OrderConfirmationPage() {
  const { orderNumber } = useParams();
  const { state } = useLocation();
  const order = state?.order || null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="rounded-3xl border border-border bg-white p-8 shadow-xs sm:p-10">
        <div className="text-center">
          <span className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
            <CheckCircle2 className="h-8 w-8" />
          </span>
          <p className="text-[11px] font-semibold tracking-[0.22em] text-gold-dark uppercase">
            Order Created
          </p>
          <h1 className="mt-2 font-serif text-3xl font-medium text-charcoal sm:text-4xl">
            Thank You for Your Order
          </h1>
          <p className="mt-3 text-sm text-muted">
            Reference Number:{' '}
            <span className="rounded bg-blush px-2.5 py-1 font-mono text-sm font-semibold text-charcoal">
              {order?.orderNumber || orderNumber}
            </span>
          </p>
          <p className="mt-2 text-xs text-muted">
            Payment Status:{' '}
            <span
              className={`rounded-full px-2.5 py-0.5 font-semibold uppercase ${
                order?.paymentStatus === 'paid'
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-700'
              }`}
            >
              {order?.paymentStatus || 'pending'}
            </span>
          </p>
          {order?.paymentDetails?.gatewayPaymentId && (
            <p className="mt-1 font-mono text-[11px] text-muted">
              Payment Ref: {order.paymentDetails.gatewayPaymentId}
            </p>
          )}
        </div>

        {order && (
          <div className="mt-8 space-y-6 border-t border-border pt-6 text-sm">
            <div>
              <h2 className="text-xs font-semibold tracking-wider text-gold-dark uppercase">
                Delivery Address
              </h2>
              <p className="mt-1 font-medium text-charcoal">{order.shippingAddress.fullName}</p>
              <p className="text-xs text-muted">
                {order.shippingAddress.houseNo}, {order.shippingAddress.street}
                {order.shippingAddress.landmark ? `, ${order.shippingAddress.landmark}` : ''},{' '}
                {order.shippingAddress.city}, {order.shippingAddress.state} –{' '}
                {order.shippingAddress.pincode} · {order.shippingAddress.mobile}
              </p>
            </div>

            <div>
              <h2 className="mb-2 text-xs font-semibold tracking-wider text-gold-dark uppercase">
                Items Ordered
              </h2>
              <ul className="divide-y divide-border rounded-2xl border border-border bg-ivory/60">
                {order.items.map((item) => (
                  <li key={item.productId} className="flex justify-between gap-4 px-4 py-3 text-xs">
                    <span>
                      <strong>{item.name}</strong> × {item.quantity}
                    </span>
                    <span className="font-semibold text-charcoal">
                      {formatINR(item.lineTotal)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <dl className="space-y-2 border-t border-border pt-4 text-sm">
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
                <dt>Payable Amount</dt>
                <dd>{formatINR(order.pricing.grandTotal)}</dd>
              </div>
            </dl>
          </div>
        )}

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {order?.id && (
            <Link
              to={`/orders/${order.id}`}
              className="inline-flex items-center gap-2 rounded-full bg-charcoal px-7 py-3 text-xs font-semibold tracking-[0.14em] text-ivory uppercase hover:bg-gold-dark"
            >
              <Package className="h-4 w-4" /> View Receipt &amp; Details
            </Link>
          )}
          <Link
            to="/orders"
            className="inline-flex items-center gap-2 rounded-full border border-gold px-7 py-3 text-xs font-semibold tracking-[0.14em] text-charcoal uppercase hover:bg-blush/50"
          >
            My Orders
          </Link>
          <Link
            to="/shop"
            className="inline-flex items-center gap-2 rounded-full border border-border px-7 py-3 text-xs font-semibold tracking-[0.14em] text-charcoal uppercase hover:border-gold"
          >
            Continue Shopping <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export default OrderConfirmationPage;
