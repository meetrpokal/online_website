import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Loader2, Power, Search, X } from 'lucide-react';
import {
  fetchAdminCustomerDetail,
  fetchAdminCustomers,
  toggleAdminCustomerStatus,
} from '../../services/adminService.js';
import { formatINR } from '../../data/catalog.js';

function AdminCustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [feedback, setFeedback] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchAdminCustomers({ q: query, page, limit: 10 });
      setCustomers(res.customers || []);
      setTotal(res.total || 0);
      setTotalPages(res.totalPages || 1);
    } catch {
      setFeedback('Unable to load customers.');
    } finally {
      setLoading(false);
    }
  }, [query, page]);

  useEffect(() => {
    const t = setTimeout(load, 180);
    return () => clearTimeout(t);
  }, [load]);

  const openCustomer = async (id) => {
    setLoadingDetail(true);
    try {
      const res = await fetchAdminCustomerDetail(id);
      setDetail(res);
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleToggle = async (customer) => {
    const res = await toggleAdminCustomerStatus(customer.id, !customer.isActive);
    setFeedback(res.message);
    if (detail?.customer?.id === customer.id) {
      setDetail((prev) => ({ ...prev, customer: res.customer }));
    }
    load();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="relative w-72">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="Search name, email, mobile..."
            className="w-full rounded-full border border-stone-300 bg-white py-2 pr-4 pl-10 text-sm focus:border-gold focus:outline-none"
          />
        </div>
        <span className="text-xs text-stone-500">{total} registered customers</span>
      </div>

      {feedback && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-700">
          {feedback}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
        {loading ? (
          <div className="flex items-center gap-2 p-8 text-sm text-stone-500">
            <Loader2 className="h-4 w-4 animate-spin text-gold-dark" /> Loading customers...
          </div>
        ) : customers.length === 0 ? (
          <p className="p-10 text-center text-sm text-stone-500">No customers found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-stone-50 text-[11px] font-semibold tracking-wider text-stone-500 uppercase">
                <tr>
                  <th className="px-5 py-3.5">Customer</th>
                  <th className="px-5 py-3.5">Mobile</th>
                  <th className="px-5 py-3.5">Orders</th>
                  <th className="px-5 py-3.5">Paid Spend</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {customers.map((c) => (
                  <tr key={c.id} className="hover:bg-stone-50/70">
                    <td className="px-5 py-3">
                      <button
                        type="button"
                        onClick={() => openCustomer(c.id)}
                        className="cursor-pointer text-left hover:text-gold-dark"
                      >
                        <p className="font-medium text-stone-900">{c.fullName}</p>
                        <p className="text-xs text-stone-500">{c.email}</p>
                      </button>
                    </td>
                    <td className="px-5 py-3 text-xs text-stone-600">{c.mobile}</td>
                    <td className="px-5 py-3 text-xs font-medium text-stone-800">{c.orderCount}</td>
                    <td className="px-5 py-3 font-semibold text-stone-900">
                      {formatINR(c.paidSpend)}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                          c.isActive
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-stone-200 text-stone-600'
                        }`}
                      >
                        {c.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggle(c)}
                        title={c.isActive ? 'Deactivate account' : 'Activate account'}
                        className="cursor-pointer rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-900"
                      >
                        <Power className="h-4 w-4" />
                      </button>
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

      {(detail || loadingDetail) && (
        <div className="fixed inset-0 z-50 flex justify-end bg-stone-950/50">
          <div className="flex h-full w-full max-w-md flex-col overflow-y-auto bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-200 pb-4">
              <h2 className="font-semibold text-stone-900">Customer Profile</h2>
              <button
                type="button"
                onClick={() => setDetail(null)}
                className="cursor-pointer rounded-full p-1.5 hover:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {loadingDetail ? (
              <div className="flex items-center gap-2 py-10 text-sm text-stone-500">
                <Loader2 className="h-4 w-4 animate-spin" /> Loading...
              </div>
            ) : (
              detail && (
                <div className="mt-5 space-y-5 text-sm">
                  <div className="rounded-xl border border-stone-200 bg-stone-50 p-4">
                    <p className="text-base font-semibold text-stone-900">
                      {detail.customer.fullName}
                    </p>
                    <p className="text-xs text-stone-600">{detail.customer.email}</p>
                    <p className="text-xs text-stone-600">Mobile: {detail.customer.mobile}</p>
                    <p className="mt-2 text-[11px] text-stone-500">
                      Joined {new Date(detail.customer.createdAt).toLocaleDateString('en-IN')}
                    </p>
                  </div>

                  <div>
                    <h3 className="mb-2 text-xs font-semibold tracking-wider text-stone-500 uppercase">
                      Order History ({detail.orders.length})
                    </h3>
                    {detail.orders.length === 0 ? (
                      <p className="text-xs text-stone-500">No orders placed yet.</p>
                    ) : (
                      <ul className="space-y-2.5">
                        {detail.orders.map((o) => (
                          <li key={o.id} className="rounded-xl border border-stone-200 p-3 text-xs">
                            <div className="flex justify-between font-semibold">
                              <span className="font-mono">{o.orderNumber}</span>
                              <span>{formatINR(o.pricing.grandTotal)}</span>
                            </div>
                            <div className="mt-1 flex justify-between text-stone-500 uppercase">
                              <span>{o.orderStatus}</span>
                              <span>Payment: {o.paymentStatus}</span>
                            </div>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminCustomersPage;
