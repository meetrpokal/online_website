import { Plus, Tag } from 'lucide-react';
import { ADMIN_COUPONS, formatINR } from '../../data/catalog.js';

function AdminCouponsPage() {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-muted">Manage festive discount codes and bridal cart offers.</p>
        <button
          type="button"
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-charcoal px-5 py-2.5 text-xs font-semibold tracking-wider text-ivory uppercase hover:bg-gold-dark"
        >
          <Plus className="h-3.5 w-3.5" /> Create Coupon
        </button>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-white">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead className="bg-ivory text-[11px] font-semibold tracking-wider text-muted uppercase">
              <tr>
                <th className="px-5 py-3.5">Code</th>
                <th className="px-5 py-3.5">Discount</th>
                <th className="px-5 py-3.5">Min. Order</th>
                <th className="px-5 py-3.5">Redemptions</th>
                <th className="px-5 py-3.5">Expiry</th>
                <th className="px-5 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {ADMIN_COUPONS.map((c) => (
                <tr key={c.code} className="hover:bg-ivory/50">
                  <td className="px-5 py-3.5">
                    <span className="inline-flex items-center gap-1.5 rounded-lg border border-gold/40 bg-blush/50 px-2.5 py-1 font-mono text-xs font-semibold text-charcoal">
                      <Tag className="h-3 w-3 text-gold-dark" /> {c.code}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 font-semibold text-charcoal">{c.value}</td>
                  <td className="px-5 py-3.5 text-muted">{formatINR(c.minOrder)}</td>
                  <td className="px-5 py-3.5 text-muted">{c.used}</td>
                  <td className="px-5 py-3.5 text-muted">{c.expiry}</td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        c.status === 'Active'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-stone-100 text-muted'
                      }`}
                    >
                      {c.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default AdminCouponsPage;
