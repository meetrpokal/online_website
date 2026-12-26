import { useCallback, useEffect, useState } from 'react';
import { Loader2, Search, SlidersHorizontal, X } from 'lucide-react';
import { adjustAdminStock, fetchAdminInventory } from '../../services/adminService.js';

function AdminInventoryPage() {
  const [data, setData] = useState({
    items: [],
    summary: { totalActive: 0, lowCount: 0, outCount: 0 },
    movements: [],
  });
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [adjustTarget, setAdjustTarget] = useState(null);
  const [delta, setDelta] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', message: '' });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchAdminInventory({ filter, q: query });
      setData(res);
    } catch {
      setFeedback({ type: 'error', message: 'Failed to load inventory.' });
    } finally {
      setLoading(false);
    }
  }, [filter, query]);

  useEffect(() => {
    const t = setTimeout(load, 180);
    return () => clearTimeout(t);
  }, [load]);

  const handleAdjust = async (e) => {
    e.preventDefault();
    if (!adjustTarget) return;
    setSaving(true);
    setFeedback({ type: '', message: '' });
    try {
      const res = await adjustAdminStock(adjustTarget.id, Number(delta), reason);
      setFeedback({ type: 'success', message: res.message });
      setAdjustTarget(null);
      setDelta('');
      setReason('');
      load();
    } catch (err) {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Adjustment failed.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <p className="text-xs text-stone-500">Active Products</p>
          <p className="mt-1 text-3xl font-semibold text-stone-900">{data.summary.totalActive}</p>
        </div>
        <div className="rounded-2xl border border-amber-200 bg-amber-50/60 p-5">
          <p className="text-xs text-amber-800">Low Stock (≤10)</p>
          <p className="mt-1 text-3xl font-semibold text-amber-800">{data.summary.lowCount}</p>
        </div>
        <div className="rounded-2xl border border-rose-200 bg-rose-50/60 p-5">
          <p className="text-xs text-rose-700">Out of Stock</p>
          <p className="mt-1 text-3xl font-semibold text-rose-700">{data.summary.outCount}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-64">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search name or SKU..."
            className="w-full rounded-full border border-stone-300 bg-white py-2 pr-4 pl-10 text-sm focus:border-gold focus:outline-none"
          />
        </div>
        <div className="flex gap-2">
          {['all', 'low', 'out'].map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-medium capitalize ${
                filter === f
                  ? 'bg-stone-900 text-gold'
                  : 'border border-stone-300 bg-white text-stone-700'
              }`}
            >
              {f === 'all' ? 'All Items' : f === 'low' ? 'Low Stock' : 'Out of Stock'}
            </button>
          ))}
        </div>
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
            <Loader2 className="h-4 w-4 animate-spin" /> Loading inventory...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-stone-50 text-[11px] font-semibold tracking-wider text-stone-500 uppercase">
                <tr>
                  <th className="px-5 py-3.5">SKU</th>
                  <th className="px-5 py-3.5">Product</th>
                  <th className="px-5 py-3.5">Current Stock</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Adjust</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {data.items.map((p) => (
                  <tr key={p.id} className="hover:bg-stone-50/70">
                    <td className="px-5 py-3 font-mono text-xs text-stone-500">{p.sku}</td>
                    <td className="px-5 py-3 font-medium text-stone-900">{p.name}</td>
                    <td className="px-5 py-3 font-semibold text-stone-900">{p.stock}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                          p.stock === 0
                            ? 'bg-rose-50 text-rose-700'
                            : p.stock <= 10
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {p.stock === 0 ? 'Out of Stock' : p.stock <= 10 ? 'Low Stock' : 'Healthy'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setAdjustTarget(p);
                          setDelta('');
                          setReason('');
                        }}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-stone-300 px-3 py-1 text-xs font-medium text-stone-800 hover:border-gold"
                      >
                        <SlidersHorizontal className="h-3 w-3" /> Adjust
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Stock Movement Audit History */}
      <section className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
        <div className="border-b border-stone-200 px-6 py-4">
          <h2 className="font-semibold text-stone-900">Stock Movement History</h2>
          <p className="text-xs text-stone-500">Recent manual adjustments and cancellation restorations.</p>
        </div>
        {data.movements.length === 0 ? (
          <p className="p-8 text-center text-xs text-stone-500">No stock movements recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-xs">
              <thead className="bg-stone-50 text-[10px] font-semibold tracking-wider text-stone-500 uppercase">
                <tr>
                  <th className="px-5 py-3">Date</th>
                  <th className="px-5 py-3">Product</th>
                  <th className="px-5 py-3">Change</th>
                  <th className="px-5 py-3">Before → After</th>
                  <th className="px-5 py-3">Reason</th>
                  <th className="px-5 py-3">By</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {data.movements.map((m) => (
                  <tr key={m.id}>
                    <td className="px-5 py-2.5 text-stone-500">
                      {new Date(m.createdAt).toLocaleString('en-IN')}
                    </td>
                    <td className="px-5 py-2.5 font-medium text-stone-900">
                      {m.productName} <span className="font-mono text-stone-400">({m.sku})</span>
                    </td>
                    <td
                      className={`px-5 py-2.5 font-semibold ${
                        m.change > 0 ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {m.change > 0 ? `+${m.change}` : m.change}
                    </td>
                    <td className="px-5 py-2.5 text-stone-600">
                      {m.previousStock} → {m.newStock}
                    </td>
                    <td className="px-5 py-2.5 text-stone-600">{m.reason}</td>
                    <td className="px-5 py-2.5 text-stone-500">
                      {m.performedBy?.fullName || 'System'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Adjust Stock Modal */}
      {adjustTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 px-4">
          <form
            onSubmit={handleAdjust}
            className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-semibold text-stone-900">Adjust Stock</h3>
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="cursor-pointer rounded-full p-1 hover:bg-stone-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-xs text-stone-600">
              <strong>{adjustTarget.name}</strong> (Current: {adjustTarget.stock})
            </p>
            <div className="mt-4 space-y-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-700 uppercase">
                  Change (+add / -reduce) *
                </label>
                <input
                  type="number"
                  required
                  value={delta}
                  onChange={(e) => setDelta(e.target.value)}
                  placeholder="e.g., 10 or -2"
                  className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm focus:border-gold focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-stone-700 uppercase">
                  Reason
                </label>
                <input
                  type="text"
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Restock shipment / damage correction"
                  className="w-full rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm focus:border-gold focus:outline-none"
                />
              </div>
            </div>
            <p className="mt-3 text-[11px] text-stone-500">
              Uses atomic <code>$inc</code> so concurrent customer orders are never overwritten.
            </p>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="flex-1 cursor-pointer rounded-full border border-stone-300 py-2 text-xs font-semibold text-stone-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 cursor-pointer rounded-full bg-stone-900 py-2 text-xs font-semibold text-gold hover:bg-stone-800 disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Apply'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default AdminInventoryPage;
