import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  CloudOff,
  Loader2,
  Package,
  Plus,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { fetchAdminDashboard } from '../../services/adminService.js';
import { formatINR } from '../../data/catalog.js';

const ORDER_BADGE = {
  placed: 'bg-stone-100 text-stone-700',
  confirmed: 'bg-sky-50 text-sky-700',
  processing: 'bg-amber-50 text-amber-700',
  packed: 'bg-indigo-50 text-indigo-700',
  shipped: 'bg-cyan-50 text-cyan-700',
  delivered: 'bg-emerald-50 text-emerald-700',
  cancelled: 'bg-rose-50 text-rose-700',
};

function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    fetchAdminDashboard()
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err.response?.data?.message || 'Unable to load dashboard metrics.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="flex items-center gap-2 py-16 text-sm text-stone-500">
        <Loader2 className="h-5 w-5 animate-spin text-gold-dark" /> Loading live store metrics...
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-700">
        <AlertCircle className="h-4 w-4 shrink-0" /> {error}
      </div>
    );
  }

  const s = data.stats;
  const kpis = [
    { label: 'Total Products', value: s.totalProducts, sub: `${s.activeProducts} active`, icon: Package },
    { label: 'Active Products', value: s.activeProducts, sub: `${s.totalProducts - s.activeProducts} inactive`, icon: CheckCircle2 },
    { label: 'Total Orders', value: s.totalOrders, sub: `${s.cancelledOrders} cancelled`, icon: ShoppingBag },
    { label: 'Pending Orders', value: s.pendingOrders, sub: 'Awaiting fulfillment', icon: AlertTriangle },
    { label: 'Completed Orders', value: s.completedOrders, sub: 'Delivered', icon: CheckCircle2 },
    { label: 'Total Customers', value: s.totalCustomers, sub: 'Registered accounts', icon: Users },
    { label: 'Low-Stock Products', value: s.lowStockProducts, sub: `${s.outOfStockProducts} out of stock`, icon: AlertTriangle },
    {
      label: 'Paid Revenue',
      value: formatINR(s.eligiblePaidRevenue),
      sub: `From ${s.paidOrderCount} paid order(s) only`,
      highlight: true,
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-semibold text-stone-900">Store Overview</h2>
          <p className="text-xs text-stone-500">Live metrics aggregated directly from MongoDB.</p>
        </div>
        <div className="flex items-center gap-3">
          {!data.cloudinaryConfigured && (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-medium text-amber-800">
              <CloudOff className="h-3.5 w-3.5" /> Cloudinary not configured
            </span>
          )}
          <Link
            to="/admin/products/add"
            className="inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-5 py-2.5 text-xs font-semibold tracking-wider text-gold uppercase hover:bg-stone-800"
          >
            <Plus className="h-3.5 w-3.5" /> Add Product
          </Link>
        </div>
      </div>

      {/* 8 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <div
            key={kpi.label}
            className={`rounded-2xl border p-5 shadow-xs ${
              kpi.highlight
                ? 'border-gold/50 bg-stone-900 text-white'
                : 'border-stone-200 bg-white text-stone-900'
            }`}
          >
            <p className={`text-xs font-medium ${kpi.highlight ? 'text-stone-300' : 'text-stone-500'}`}>
              {kpi.label}
            </p>
            <p className={`mt-2 text-3xl font-semibold ${kpi.highlight ? 'text-gold' : 'text-stone-900'}`}>
              {kpi.value}
            </p>
            <p className={`mt-1.5 text-[11px] ${kpi.highlight ? 'text-stone-400' : 'text-stone-500'}`}>
              {kpi.sub}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Recent Orders */}
        <section className="rounded-2xl border border-stone-200 bg-white xl:col-span-7">
          <div className="flex items-center justify-between border-b border-stone-200 px-6 py-4">
            <h3 className="font-semibold text-stone-900">Recent Orders</h3>
            <Link
              to="/admin/orders"
              className="inline-flex items-center gap-0.5 text-xs font-semibold text-gold-dark hover:underline"
            >
              Manage <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {data.recentOrders.length === 0 ? (
            <p className="px-6 py-10 text-center text-sm text-stone-500">No orders placed yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-sm">
                <thead className="bg-stone-50 text-[11px] font-semibold tracking-wider text-stone-500 uppercase">
                  <tr>
                    <th className="px-5 py-3">Order</th>
                    <th className="px-5 py-3">Customer</th>
                    <th className="px-5 py-3">Amount</th>
                    <th className="px-5 py-3">Payment</th>
                    <th className="px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100">
                  {data.recentOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-stone-50/70">
                      <td className="px-5 py-3 font-mono text-xs font-semibold text-stone-900">
                        {order.orderNumber}
                      </td>
                      <td className="px-5 py-3 text-xs text-stone-700">
                        {order.customer?.fullName || order.shippingAddress.fullName}
                      </td>
                      <td className="px-5 py-3 font-semibold text-stone-900">
                        {formatINR(order.pricing.grandTotal)}
                      </td>
                      <td className="px-5 py-3 text-xs uppercase text-stone-500">
                        {order.paymentStatus}
                      </td>
                      <td className="px-5 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
                            ORDER_BADGE[order.orderStatus] || ORDER_BADGE.placed
                          }`}
                        >
                          {order.orderStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Low Stock Items */}
        <section className="rounded-2xl border border-stone-200 bg-white xl:col-span-5">
          <div className="flex items-center justify-between border-b border-stone-200 px-6 py-4">
            <h3 className="font-semibold text-stone-900">Low / Out-of-Stock Alerts</h3>
            <Link
              to="/admin/inventory"
              className="inline-flex items-center gap-0.5 text-xs font-semibold text-gold-dark hover:underline"
            >
              Inventory <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          {data.lowStockItems.length === 0 ? (
            <p className="px-6 py-10 text-center text-sm text-stone-500">
              All active products are well stocked.
            </p>
          ) : (
            <ul className="divide-y divide-stone-100 px-5">
              {data.lowStockItems.map((item) => (
                <li key={item.id} className="flex items-center gap-3 py-3.5">
                  {item.image && (
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-11 w-11 shrink-0 rounded-lg border border-stone-200 object-cover"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-stone-900">{item.name}</p>
                    <p className="font-mono text-[11px] text-stone-500">{item.sku}</p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      item.stock === 0
                        ? 'bg-rose-50 text-rose-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {item.stock === 0 ? 'Out of stock' : `${item.stock} left`}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}

export default AdminDashboardPage;
