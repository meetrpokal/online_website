import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Edit3,
  Eye,
  Loader2,
  Plus,
  Power,
  Search,
  Trash2,
} from 'lucide-react';
import {
  deleteAdminProduct,
  fetchAdminProducts,
  toggleAdminProductStatus,
} from '../../services/adminService.js';
import { formatINR } from '../../data/catalog.js';

function AdminProductsPage() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: '', message: '' });
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchAdminProducts({ q: query, status, page, limit: 10 });
      setItems(res.items || []);
      setTotal(res.total || 0);
      setTotalPages(res.totalPages || 1);
    } catch (err) {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Failed to load products.' });
    } finally {
      setLoading(false);
    }
  }, [query, status, page]);

  useEffect(() => {
    const t = setTimeout(load, 180);
    return () => clearTimeout(t);
  }, [load]);

  const handleToggleStatus = async (product) => {
    try {
      const res = await toggleAdminProductStatus(product.id, !product.isActive);
      setFeedback({ type: 'success', message: res.message });
      load();
    } catch (err) {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Status update failed.' });
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await deleteAdminProduct(deleteTarget.id);
      setFeedback({ type: 'success', message: res.message });
      setDeleteTarget(null);
      load();
    } catch (err) {
      setFeedback({ type: 'error', message: err.response?.data?.message || 'Deactivate failed.' });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, SKU, slug..."
              className="w-full rounded-full border border-stone-300 bg-white py-2 pr-4 pl-10 text-sm focus:border-gold focus:outline-none"
            />
          </div>

          <select
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            className="rounded-full border border-stone-300 bg-white px-4 py-2 text-xs font-medium text-stone-700 focus:border-gold focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active</option>
            <option value="inactive">Inactive</option>
            <option value="low">Low Stock (≤10)</option>
            <option value="out">Out of Stock</option>
          </select>
          <span className="text-xs text-stone-500">{total} total</span>
        </div>

        <Link
          to="/admin/products/add"
          className="inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-5 py-2.5 text-xs font-semibold tracking-wider text-gold uppercase hover:bg-stone-800"
        >
          <Plus className="h-3.5 w-3.5" /> Add Product
        </Link>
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
            <Loader2 className="h-4 w-4 animate-spin text-gold-dark" /> Loading products...
          </div>
        ) : items.length === 0 ? (
          <p className="p-10 text-center text-sm text-stone-500">No matching products found.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[840px] text-left text-sm">
              <thead className="bg-stone-50 text-[11px] font-semibold tracking-wider text-stone-500 uppercase">
                <tr>
                  <th className="px-5 py-3.5">Product</th>
                  <th className="px-5 py-3.5">SKU</th>
                  <th className="px-5 py-3.5">Category</th>
                  <th className="px-5 py-3.5">Price / MRP</th>
                  <th className="px-5 py-3.5">Stock</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {items.map((p) => (
                  <tr key={p.id} className="hover:bg-stone-50/70">
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        {p.image ? (
                          <img
                            src={p.image}
                            alt={p.name}
                            className="h-11 w-11 shrink-0 rounded-lg border border-stone-200 object-cover"
                          />
                        ) : (
                          <div className="h-11 w-11 shrink-0 rounded-lg bg-stone-100" />
                        )}
                        <div className="min-w-0">
                          <p className="truncate font-medium text-stone-900">{p.name}</p>
                          <p className="text-[11px] text-stone-500">{p.color || p.collection}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-3 font-mono text-xs text-stone-600">{p.sku}</td>
                    <td className="px-5 py-3 capitalize text-stone-600">
                      {p.category.replace('-', ' ')}
                    </td>
                    <td className="px-5 py-3">
                      <p className="font-semibold text-stone-900">{formatINR(p.price)}</p>
                      {p.mrp > p.price && (
                        <p className="text-[11px] text-stone-400 line-through">
                          {formatINR(p.mrp)}
                        </p>
                      )}
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`font-semibold ${
                          p.stock === 0
                            ? 'text-rose-700'
                            : p.stock <= 10
                              ? 'text-amber-700'
                              : 'text-stone-900'
                        }`}
                      >
                        {p.stock}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                          p.isActive
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-stone-200 text-stone-600'
                        }`}
                      >
                        {p.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      <div className="inline-flex items-center gap-1">
                        <Link
                          to={`/product/${p.slug}`}
                          target="_blank"
                          title="Preview on storefront"
                          className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-900"
                        >
                          <Eye className="h-4 w-4" />
                        </Link>
                        <Link
                          to={`/admin/products/edit/${p.id}`}
                          title="Edit product"
                          className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100 hover:text-stone-900"
                        >
                          <Edit3 className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => handleToggleStatus(p)}
                          title={p.isActive ? 'Deactivate' : 'Activate'}
                          className="cursor-pointer rounded-lg p-1.5 text-stone-500 hover:bg-amber-50 hover:text-amber-700"
                        >
                          <Power className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(p)}
                          title="Safe delete (deactivate)"
                          className="cursor-pointer rounded-lg p-1.5 text-stone-500 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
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

      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 px-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl">
            <span className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-rose-50 text-rose-600">
              <AlertTriangle className="h-5 w-5" />
            </span>
            <h2 className="text-lg font-semibold text-stone-900">Deactivate product?</h2>
            <p className="mt-2 text-xs text-stone-500">
              <strong>{deleteTarget.name}</strong> will be hidden from the storefront. Historical
              order snapshots remain safely preserved.
            </p>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="flex-1 cursor-pointer rounded-full border border-stone-300 py-2 text-xs font-semibold text-stone-700"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                className="flex-1 cursor-pointer rounded-full bg-rose-600 py-2 text-xs font-semibold text-white hover:bg-rose-700"
              >
                Deactivate
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminProductsPage;
