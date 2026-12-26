import { useState } from 'react';
import { AlertCircle, Briefcase, Home, Loader2 } from 'lucide-react';

const MOBILE_RE = /^[6-9]\d{9}$/;

const EMPTY_FORM = {
  fullName: '',
  mobile: '',
  houseNo: '',
  street: '',
  landmark: '',
  city: '',
  district: '',
  state: 'Gujarat',
  pincode: '',
  addressType: 'Home',
  isDefault: false,
};

function AddressForm({ initialValues, onSubmit, onCancel, saving = false, serverErrors = {}, serverMessage = '' }) {
  const [form, setForm] = useState(() => ({ ...EMPTY_FORM, ...initialValues }));
  const [errors, setErrors] = useState({});

  const update = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: '' }));
  };

  const mergedErrors = { ...serverErrors, ...errors };

  const handleSubmit = (e) => {
    e.preventDefault();
    const next = {};
    const digits = String(form.mobile || '').replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');
    const pin = String(form.pincode || '').replace(/\D/g, '');

    if (form.fullName.trim().length < 2) next.fullName = 'Please enter recipient full name.';
    if (!MOBILE_RE.test(digits)) next.mobile = 'Enter a valid 10-digit Indian mobile number.';
    if (!form.houseNo.trim()) next.houseNo = 'Enter house / flat / building number.';
    if (form.street.trim().length < 3) next.street = 'Enter street, society, or area.';
    if (form.city.trim().length < 2) next.city = 'Enter city name.';
    if (!form.state.trim()) next.state = 'State is required.';
    if (!/^\d{6}$/.test(pin)) next.pincode = 'Enter a valid 6-digit PIN code.';

    if (Object.keys(next).length > 0) {
      setErrors(next);
      return;
    }

    onSubmit({
      ...form,
      mobile: digits,
      pincode: pin,
    });
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      <div className="rounded-xl border border-gold/35 bg-blush/35 px-4 py-2.5 text-xs text-charcoal/85">
        Delivery is currently limited to selected serviceable PIN codes in{' '}
        <strong>Gujarat</strong>. Serviceability is verified on save.
      </div>

      {serverMessage && (
        <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{serverMessage}</span>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="mb-1 block text-xs font-semibold tracking-wider text-charcoal uppercase">
            Full Name *
          </label>
          <input
            type="text"
            value={form.fullName}
            onChange={(e) => update('fullName', e.target.value)}
            placeholder="Recipient full name"
            className="w-full rounded-xl border border-border bg-ivory px-3.5 py-2.5 text-sm focus:border-gold focus:outline-none"
          />
          {mergedErrors.fullName && (
            <p className="mt-1 text-xs text-rose-600">{mergedErrors.fullName}</p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold tracking-wider text-charcoal uppercase">
            Mobile Number *
          </label>
          <input
            type="tel"
            value={form.mobile}
            onChange={(e) => update('mobile', e.target.value)}
            placeholder="10-digit mobile number"
            className="w-full rounded-xl border border-border bg-ivory px-3.5 py-2.5 text-sm focus:border-gold focus:outline-none"
          />
          {mergedErrors.mobile && (
            <p className="mt-1 text-xs text-rose-600">{mergedErrors.mobile}</p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold tracking-wider text-charcoal uppercase">
            House / Flat No. *
          </label>
          <input
            type="text"
            value={form.houseNo}
            onChange={(e) => update('houseNo', e.target.value)}
            placeholder="Flat 302, Sunrise Heights"
            className="w-full rounded-xl border border-border bg-ivory px-3.5 py-2.5 text-sm focus:border-gold focus:outline-none"
          />
          {mergedErrors.houseNo && (
            <p className="mt-1 text-xs text-rose-600">{mergedErrors.houseNo}</p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold tracking-wider text-charcoal uppercase">
            Street / Area *
          </label>
          <input
            type="text"
            value={form.street}
            onChange={(e) => update('street', e.target.value)}
            placeholder="CG Road, Navrangpura"
            className="w-full rounded-xl border border-border bg-ivory px-3.5 py-2.5 text-sm focus:border-gold focus:outline-none"
          />
          {mergedErrors.street && (
            <p className="mt-1 text-xs text-rose-600">{mergedErrors.street}</p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold tracking-wider text-charcoal uppercase">
            Landmark (Optional)
          </label>
          <input
            type="text"
            value={form.landmark}
            onChange={(e) => update('landmark', e.target.value)}
            placeholder="Near Municipal Market"
            className="w-full rounded-xl border border-border bg-ivory px-3.5 py-2.5 text-sm focus:border-gold focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold tracking-wider text-charcoal uppercase">
            City *
          </label>
          <input
            type="text"
            value={form.city}
            onChange={(e) => update('city', e.target.value)}
            placeholder="Ahmedabad"
            className="w-full rounded-xl border border-border bg-ivory px-3.5 py-2.5 text-sm focus:border-gold focus:outline-none"
          />
          {mergedErrors.city && (
            <p className="mt-1 text-xs text-rose-600">{mergedErrors.city}</p>
          )}
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold tracking-wider text-charcoal uppercase">
            District (Optional)
          </label>
          <input
            type="text"
            value={form.district}
            onChange={(e) => update('district', e.target.value)}
            placeholder="Ahmedabad"
            className="w-full rounded-xl border border-border bg-ivory px-3.5 py-2.5 text-sm focus:border-gold focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-semibold tracking-wider text-charcoal uppercase">
              State *
            </label>
            <input
              type="text"
              value={form.state}
              onChange={(e) => update('state', e.target.value)}
              placeholder="Gujarat"
              className="w-full rounded-xl border border-border bg-ivory px-3.5 py-2.5 text-sm focus:border-gold focus:outline-none"
            />
            {mergedErrors.state && (
              <p className="mt-1 text-xs text-rose-600">{mergedErrors.state}</p>
            )}
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold tracking-wider text-charcoal uppercase">
              PIN Code *
            </label>
            <input
              type="text"
              maxLength={6}
              value={form.pincode}
              onChange={(e) => update('pincode', e.target.value.replace(/\D/g, ''))}
              placeholder="380009"
              className="w-full rounded-xl border border-border bg-ivory px-3.5 py-2.5 text-sm focus:border-gold focus:outline-none"
            />
            {mergedErrors.pincode && (
              <p className="mt-1 text-xs text-rose-600">{mergedErrors.pincode}</p>
            )}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
        <div className="flex items-center gap-2">
          {[
            { id: 'Home', icon: Home },
            { id: 'Work', icon: Briefcase },
          ].map(({ id, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => update('addressType', id)}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-medium transition ${
                form.addressType === id
                  ? 'border-gold bg-blush text-charcoal'
                  : 'border-border bg-white text-muted hover:border-gold'
              }`}
            >
              <Icon className="h-3.5 w-3.5" /> {id}
            </button>
          ))}
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-xs text-charcoal">
          <input
            type="checkbox"
            checked={form.isDefault}
            onChange={(e) => update('isDefault', e.target.checked)}
            className="h-4 w-4 rounded accent-[#C5A46D]"
          />
          Set as default address
        </label>
      </div>

      <div className="flex justify-end gap-3 border-t border-border pt-4">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="cursor-pointer rounded-full border border-border px-5 py-2.5 text-xs font-semibold tracking-wider text-charcoal uppercase hover:border-gold"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={saving}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-charcoal px-6 py-2.5 text-xs font-semibold tracking-wider text-ivory uppercase transition hover:bg-gold-dark disabled:opacity-60"
        >
          {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          Save Address
        </button>
      </div>
    </form>
  );
}

export default AddressForm;
