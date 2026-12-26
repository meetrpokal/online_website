import { Edit3, Plus } from 'lucide-react';
import { ADMIN_BANNERS } from '../../data/catalog.js';

function AdminBannersPage() {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-muted">Curate hero banners, festive strips, and promotional blocks.</p>
        <button
          type="button"
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-charcoal px-5 py-2.5 text-xs font-semibold tracking-wider text-ivory uppercase hover:bg-gold-dark"
        >
          <Plus className="h-3.5 w-3.5" /> Upload Banner
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {ADMIN_BANNERS.map((b) => (
          <div key={b.id} className="overflow-hidden rounded-2xl border border-border bg-white">
            <img src={b.image} alt={b.title} className="aspect-[16/10] w-full object-cover" />
            <div className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold tracking-wider text-gold-dark uppercase">
                  {b.slot}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                    b.status === 'Live'
                      ? 'bg-emerald-50 text-emerald-700'
                      : 'bg-amber-50 text-amber-700'
                  }`}
                >
                  {b.status}
                </span>
              </div>
              <h2 className="mt-1.5 font-serif text-lg font-medium text-charcoal">{b.title}</h2>
              <button
                type="button"
                className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border px-4 py-1.5 text-xs font-medium text-charcoal hover:border-gold"
              >
                <Edit3 className="h-3.5 w-3.5" /> Edit Slot
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default AdminBannersPage;
