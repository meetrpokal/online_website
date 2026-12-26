import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Loader2, Search, X } from 'lucide-react';
import { fetchAdminOrders, updateAdminOrderStatus } from '../../services/adminService.js';
import {
  adminAssignAwb,
  adminCancelShipment,
  adminCreateShipment,
  adminRequestPickup,
  adminSyncTracking,
} from '../../services/shippingService.js';
import { formatINR } from '../../data/catalog.js';

const STATUS_TABS = ['all', 'placed', 'confirmed', 'processing', 'packed', 'shipped', 'delivered', 'cancelled'];

const BADGE = {
  placed: 'bg-stone-100 text-stone-700',
  confirmed: 'bg-sky-50 text-sky-700',
  processing: 'bg-amber-50 text-amber-700',
  packed: 'bg-indigo-50 text-indigo-700',
  shipped: 'bg-cyan-50 text-cyan-700',
  delivered: 'bg-emerald-50 text-emerald-700',
  cancelled: 'bg-rose-50 text-rose-700',
};

function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [status, setStatus] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [shipBusy, setShipBusy] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const runShippingAction = async (fn, orderId) => {
    setShipBusy(true);
    setFeedback({ type: '', message: '' });
    try {
      const res = await fn(orderId);
      setFeedback({ type: 'success', message: res.message });
      if (res.order) {
        setSelected((prev) => (prev ? { ...prev, ...res.order } : prev));
      }
      load();
    } catch (err) {
      setFeedback({
        type: 'error',
        message: err.response?.data?.message || 'Shipping action failed.',
      });
      if (err.response?.data?.order) {
        setSelected((prev) => (prev ? { ...prev, ...err.response.data.order } : prev));
      }
    } finally {
      setShipBusy(false);
    }
  };

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchAdminOrders({
        q: query,
        status,
        paymentStatus: paymentFilter,
        page,
        limit: 10,
      });
      setOrders(res.orders || []);
      setTotal(res.total || 0);
      setTotalPages(res.totalPages || 1);
    } catch (err) {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to load orders.' });
    } finally {
      setLoading(false);
    }
  }, [query, status, paymentFilter, page]);

  useEffect(() => {
    const t = setTimeout(load, 180);
    return () => clearTimeout(t);
  }, [load]);

  const handleStatusChange = async (orderId, nextStatus) => {
    setFeedback({ type: '', message: '' });
    try {
      const res = await updateAdminOrderStatus(orderId, nextStatus);
      setFeedback({ type: 'success', message: res.message });
      if (selected?.id === orderId) {
        setSelected((prev) => ({ ...prev, ...res.order }));
      }
      load();
    } catch (err) {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Status update failed.' });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="relative w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Order #, customer, city..."
            className="w-full rounded-full border border-stone-300 bg-white py-2 pr-4 pl-10 text-sm focus:border-gold focus:outline-none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={paymentFilter}
            onChange={(e) => {
              setPaymentFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-full border border-stone-300 bg-white px-4 py-2 text-xs font-medium text-stone-700 focus:border-gold focus:outline-none"
          >
            <option value="all">All Payments</option>
            <option value="paid">Paid</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
            <option value="review_required">Review Required</option>
          </select>
          <span className="text-xs text-stone-500">{total} orders</span>
        </div>
      </div>

      <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar">
        {STATUS_TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => {
              setStatus(tab);
              setPage(1);
            }}
            className={`shrink-0 cursor-pointer rounded-full px-4 py-1.5 text-xs font-medium capitalize transition ${
              status === tab
                ? 'bg-stone-900 text-gold'
                : 'border border-stone-300 bg-white text-stone-700 hover:border-gold'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {feedback.message && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-xs ${
            feedback.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          {feedback.message}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
        {loading ? (
          <div className="flex items-center gap-2 p-8 text-sm text-stone-500">
            <Loader2 className="h-4 w-4 animate-spin text-gold-dark" /> Loading orders...
          </div>
        ) : orders.length === 0 ? (
          <p className="p-10 text-center text-sm text-stone-500">No orders match this filter.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left text-sm">
              <thead className="bg-stone-50 text-[11px] font-semibold tracking-wider text-stone-500 uppercase">
                <tr>
                  <th className="px-5 py-3.5">Order #</th>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Items</th>
                  <th className="px-5 py-3.5">Amount</th>
                  <th className="px-5 py-3.5">Payment</th>
                  <th className="px-5 py-3.5">Order Status</th>
                  <th className="px-5 py-3.5">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {orders.map((o) => (
                  <tr
                    key={o.id}
                    onClick={() => setSelected(o)}
                    className="cursor-pointer hover:bg-stone-50"
                  >
                    <td className="px-5 py-3 font-mono text-xs font-semibold text-stone-900">
                      {o.orderNumber}
                    </td>
                    <td className="px-5 py-3">
                      <p className="font-medium text-stone-900">
                        {o.customer?.fullName || o.shippingAddress.fullName}
                      </p>
                      <p className="text-[11px] text-stone-500">
                        {o.shippingAddress.city}, {o.shippingAddress.pincode}
                      </p>
                    </td>
                    <td className="px-5 py-3 text-xs text-stone-600">{o.items.length}</td>
                    <td className="px-5 py-3 font-semibold text-stone-900">
                      {formatINR(o.pricing.grandTotal)}
                    </td>
                    <td className="px-5 py-3 text-xs uppercase text-stone-600">
                      {o.paymentMethod} ·{' '}
                      <span className="font-semibold text-amber-700">{o.paymentStatus}</span>
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                          BADGE[o.orderStatus] || BADGE.placed
                        }`}
                      >
                        {o.orderStatus}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-xs text-stone-500">
                      {new Date(o.createdAt).toLocaleDateString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-stone-300 bg-white px-3.5 py-1.5 text-xs disabled:opacity-40"
          >
            <ChevronLeft className="h-3.5 w-3.5" /> Prev
          </button>
          <span className="text-xs text-stone-600">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-stone-300 bg-white px-3.5 py-1.5 text-xs disabled:opacity-40"
          >
            Next <ChevronRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Order Detail Drawer */}
      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end bg-stone-950/50">
          <div className="flex h-full w-full max-w-md flex-col overflow-y-auto bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-200 pb-4">
              <div>
                <p className="font-mono text-sm font-semibold text-stone-900">
                  {selected.orderNumber}
                </p>
                <p className="text-xs text-stone-500">
                  Payment: <strong className="uppercase">{selected.paymentStatus}</strong> (read-only)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="cursor-pointer rounded-full p-1.5 hover:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-5 space-y-5 text-sm">
              <div>
                <p className="text-[11px] font-semibold text-stone-500 uppercase">Customer</p>
                <p className="mt-1 font-medium text-stone-900">
                  {selected.customer?.fullName || selected.shippingAddress.fullName}
                </p>
                <p className="text-xs text-stone-500">
                  {selected.customer?.email || '—'} · {selected.shippingAddress.mobile}
                </p>
              </div>

              <div>
                <p className="text-[11px] font-semibold text-stone-500 uppercase">
                  Payment Details
                </p>
                <p className="mt-1 text-xs text-stone-700">
                  Method: <strong className="uppercase">{selected.paymentMethod}</strong> · Status:{' '}
                  <strong className="uppercase">{selected.paymentStatus.replace('_', ' ')}</strong>
                </p>
                {selected.paymentDetails?.gatewayOrderId && (
                  <p className="mt-1 font-mono text-[11px] text-stone-500">
                    RZP Order: {selected.paymentDetails.gatewayOrderId}
                  </p>
                )}
                {selected.paymentDetails?.gatewayPaymentId && (
                  <p className="mt-0.5 font-mono text-[11px] text-emerald-700">
                    RZP Payment: {selected.paymentDetails.gatewayPaymentId}
                  </p>
                )}
                {selected.paymentDetails?.failureDescription && (
                  <p className="mt-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] text-rose-700">
                    {selected.paymentDetails.failureCode}: {selected.paymentDetails.failureDescription}
                  </p>
                )}
                {selected.paymentDetails?.refundId && (
                  <p className="mt-1 font-mono text-[11px] text-sky-700">
                    Refund: {selected.paymentDetails.refundId}
                  </p>
                )}
              </div>

              <div>
                <p className="text-[11px] font-semibold text-stone-500 uppercase">
                  Shipping Address
                </p>
                <p className="mt-1 text-xs leading-relaxed text-stone-700">
                  {selected.shippingAddress.houseNo}, {selected.shippingAddress.street},{' '}
                  {selected.shippingAddress.city}, {selected.shippingAddress.state} –{' '}
                  {selected.shippingAddress.pincode}
                </p>
              </div>

              <div>
                <p className="mb-2 text-[11px] font-semibold text-stone-500 uppercase">Items</p>
                <ul className="divide-y divide-stone-100 rounded-xl border border-stone-200">
                  {selected.items.map((item) => (
                    <li key={item.productId} className="flex justify-between gap-3 p-3 text-xs">
                      <span>
                        <strong>{item.name}</strong> × {item.quantity}
                      </span>
                      <span className="font-semibold">{formatINR(item.lineTotal)}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 flex justify-between text-sm font-semibold">
                  <span>Grand Total</span>
                  <span>{formatINR(selected.pricing.grandTotal)}</span>
                </div>
              </div>

              <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5 text-xs">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-semibold text-stone-600 uppercase">
                    Shiprocket Shipping
                  </p>
                  <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-stone-800 uppercase">
                    {(selected.shipping?.status || 'not_created').replace(/_/g, ' ')}
                  </span>
                </div>
                {selected.shipping?.shiprocketOrderId && (
                  <p className="mt-1 font-mono text-[11px] text-stone-500">
                    SR Order: {selected.shipping.shiprocketOrderId} · Shipment:{' '}
                    {selected.shipping.shipmentId || '—'}
                  </p>
                )}
                {selected.shipping?.awbCode && (
                  <p className="mt-0.5 font-mono text-[11px] text-stone-700">
                    AWB: {selected.shipping.awbCode}{' '}
                    {selected.shipping.courierName ? `(${selected.shipping.courierName})` : ''}
                  </p>
                )}
                {selected.shipping?.lastError && (
                  <p className="mt-1.5 rounded bg-rose-50 px-2 py-1 text-[11px] text-rose-700">
                    {selected.shipping.lastError}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  {(!selected.shipping?.shipmentId ||
                    selected.shipping?.status === 'creation_failed') && (
                    <button
                      type="button"
                      disabled={shipBusy}
                      onClick={() => runShippingAction(adminCreateShipment, selected.id)}
                      className="cursor-pointer rounded-full bg-stone-900 px-3 py-1.5 text-[11px] font-semibold text-gold hover:bg-stone-800 disabled:opacity-50"
                    >
                      {selected.shipping?.status === 'creation_failed'
                        ? 'Retry Shipment'
                        : 'Create Shipment'}
                    </button>
                  )}
                  {selected.shipping?.shipmentId && !selected.shipping?.awbCode && (
                    <button
                      type="button"
                      disabled={shipBusy}
                      onClick={() => runShippingAction(adminAssignAwb, selected.id)}
                      className="cursor-pointer rounded-full border border-stone-300 bg-white px-3 py-1.5 text-[11px] font-semibold text-stone-800 hover:border-gold disabled:opacity-50"
                    >
                      Assign AWB
                    </button>
                  )}
                  {selected.shipping?.status === 'awb_assigned' && (
                    <button
                      type="button"
                      disabled={shipBusy}
                      onClick={() => runShippingAction(adminRequestPickup, selected.id)}
                      className="cursor-pointer rounded-full border border-stone-300 bg-white px-3 py-1.5 text-[11px] font-semibold text-stone-800 hover:border-gold disabled:opacity-50"
                    >
                      Request Pickup
                    </button>
                  )}
                  {selected.shipping?.awbCode && (
                    <button
                      type="button"
                      disabled={shipBusy}
                      onClick={() => runShippingAction(adminSyncTracking, selected.id)}
                      className="cursor-pointer rounded-full border border-gold bg-white px-3 py-1.5 text-[11px] font-semibold text-stone-800 hover:bg-stone-100 disabled:opacity-50"
                    >
                      Sync Tracking
                    </button>
                  )}
                  {selected.shipping?.shiprocketOrderId &&
                    ['created', 'awb_assigned', 'pickup_requested'].includes(
                      selected.shipping?.status
                    ) && (
                      <button
                        type="button"
                        disabled={shipBusy}
                        onClick={() => runShippingAction(adminCancelShipment, selected.id)}
                        className="cursor-pointer rounded-full border border-rose-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                      >
                        Cancel Shipment
                      </button>
                    )}
                </div>
              </div>

              <div className="border-t border-stone-200 pt-4">
                <p className="mb-2 text-[11px] font-semibold text-stone-500 uppercase">
                  Current Status:{' '}
                  <span className="text-stone-900">{selected.orderStatus}</span>
                </p>
                {selected.allowedNextStatuses?.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {selected.allowedNextStatuses.map((next) => (
                      <button
                        key={next}
                        type="button"
                        onClick={() => handleStatusChange(selected.id, next)}
                        className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold capitalize ${
                          next === 'cancelled'
                            ? 'border border-rose-300 text-rose-700 hover:bg-rose-50'
                            : 'bg-stone-900 text-gold hover:bg-stone-800'
                        }`}
                      >
                        Mark {next}
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-stone-500">No further transitions available.</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminOrdersPage;
