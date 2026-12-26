import { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';

function AdminSettingsPage() {
  const [saved, setSaved] = useState(false);

  const handleSave = (e) => {
    e.preventDefault();
    setSaved(true);
  };

  return (
    <form onSubmit={handleSave} className="mx-auto max-w-3xl space-y-6">
      {saved && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          Storefront settings preview updated (no backend persistence yet).
        </div>
      )}

      <div className="rounded-2xl border border-border bg-white p-6">
        <h2 className="mb-4 font-serif text-xl font-medium text-charcoal">Store Identity</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-semibold text-charcoal uppercase">
              Brand Name
            </label>
            <input
              type="text"
              defaultValue="Aarohi Jewels"
              className="w-full rounded-xl border border-border bg-ivory px-4 py-2.5 text-sm focus:border-gold focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-charcoal uppercase">
              Support Email
            </label>
            <input
              type="email"
              defaultValue="care@aarohijewels.in"
              className="w-full rounded-xl border border-border bg-ivory px-4 py-2.5 text-sm focus:border-gold focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-charcoal uppercase">
              Free Shipping Threshold (₹)
            </label>
            <input
              type="number"
              defaultValue="1499"
              className="w-full rounded-xl border border-border bg-ivory px-4 py-2.5 text-sm focus:border-gold focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-charcoal uppercase">
              Flat Shipping Fee (₹)
            </label>
            <input
              type="number"
              defaultValue="99"
              className="w-full rounded-xl border border-border bg-ivory px-4 py-2.5 text-sm focus:border-gold focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-white p-6">
        <h2 className="mb-2 font-serif text-xl font-medium text-charcoal">
          Planned Integrations
        </h2>
        <p className="mb-4 text-xs text-muted">
          Status of third-party services (keys will be configured via environment variables in later
          steps).
        </p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {[
            { name: 'Cloudinary', note: 'Image Hosting' },
            { name: 'Razorpay', note: 'Online Payments' },
            { name: 'Shiprocket', note: 'Courier & Tracking' },
          ].map((svc) => (
            <div key={svc.name} className="rounded-xl border border-border bg-ivory p-4">
              <p className="font-semibold text-charcoal">{svc.name}</p>
              <p className="text-xs text-muted">{svc.note}</p>
              <span className="mt-2 inline-block rounded-full bg-blush px-2.5 py-0.5 text-[10px] font-semibold text-charcoal uppercase">
                Pending Step
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          className="cursor-pointer rounded-full bg-charcoal px-7 py-3 text-xs font-semibold tracking-[0.14em] text-ivory uppercase hover:bg-gold-dark"
        >
          Save Settings (Preview)
        </button>
      </div>
    </form>
  );
}

export default AdminSettingsPage;
