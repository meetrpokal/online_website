import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Heart,
  Loader2,
  LogOut,
  Package,
  Save,
  ShoppingBag,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useStore } from '../context/StoreContext.jsx';

function ProfilePage() {
  const { user, updateProfile, logout } = useAuth();
  const { cartCount, wishlistCount } = useStore();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: user?.fullName || '',
    email: user?.email || '',
    mobile: user?.mobile || '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [status, setStatus] = useState({ type: '', message: '' });
  const [saving, setSaving] = useState(false);

  const initials = (user?.fullName || 'AJ')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFieldErrors({});
    setStatus({ type: '', message: '' });

    try {
      const res = await updateProfile({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        mobile: form.mobile.trim(),
      });
      if (res?.user) {
        setForm({
          fullName: res.user.fullName,
          email: res.user.email,
          mobile: res.user.mobile,
        });
      }
      setStatus({ type: 'success', message: res?.message || 'Profile updated successfully.' });
    } catch (err) {
      const data = err.response?.data;
      if (data?.errors) setFieldErrors(data.errors);
      setStatus({
        type: 'error',
        message: data?.message || 'Could not update profile. Please check your details.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/', { replace: true });
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-border bg-blush/50 p-6 sm:p-8">
        <div className="flex items-center gap-4">
          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-gold bg-ivory font-serif text-xl font-semibold text-charcoal">
            {initials}
          </span>
          <div>
            <p className="text-[11px] font-semibold tracking-[0.2em] text-gold-dark uppercase">
              Customer Account
            </p>
            <h1 className="font-serif text-2xl font-medium text-charcoal sm:text-3xl">
              {user?.fullName}
            </h1>
            <p className="text-xs text-muted">
              {user?.email} &middot; {user?.mobile}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-charcoal/20 bg-ivory px-5 py-2.5 text-xs font-semibold tracking-[0.12em] text-charcoal uppercase transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
        >
          <LogOut className="h-3.5 w-3.5" /> Logout
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Quick Links */}
        <aside className="space-y-3 lg:col-span-4">
          <Link
            to="/orders"
            className="flex items-center justify-between rounded-2xl border border-border bg-white p-4 transition hover:border-gold"
          >
            <span className="flex items-center gap-3 text-sm font-medium text-charcoal">
              <Package className="h-4 w-4 text-gold-dark" /> My Orders
            </span>
            <span className="text-xs text-muted">View →</span>
          </Link>

          <Link
            to="/wishlist"
            className="flex items-center justify-between rounded-2xl border border-border bg-white p-4 transition hover:border-gold"
          >
            <span className="flex items-center gap-3 text-sm font-medium text-charcoal">
              <Heart className="h-4 w-4 text-gold-dark" /> Wishlist
            </span>
            <span className="rounded-full bg-blush px-2.5 py-0.5 text-xs font-semibold text-charcoal">
              {wishlistCount}
            </span>
          </Link>

          <Link
            to="/cart"
            className="flex items-center justify-between rounded-2xl border border-border bg-white p-4 transition hover:border-gold"
          >
            <span className="flex items-center gap-3 text-sm font-medium text-charcoal">
              <ShoppingBag className="h-4 w-4 text-gold-dark" /> Shopping Bag
            </span>
            <span className="rounded-full bg-gold/20 px-2.5 py-0.5 text-xs font-semibold text-charcoal">
              {cartCount}
            </span>
          </Link>

          {user?.createdAt && (
            <div className="rounded-2xl border border-border bg-ivory p-4 text-xs text-muted">
              <p className="flex items-center gap-1.5 font-medium text-charcoal">
                <User className="h-3.5 w-3.5 text-gold-dark" /> Member Since
              </p>
              <p className="mt-1">
                {new Date(user.createdAt).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'long',
                  year: 'numeric',
                })}
              </p>
            </div>
          )}
        </aside>

        {/* Edit Profile Form */}
        <section className="rounded-3xl border border-border bg-white p-6 sm:p-8 lg:col-span-8">
          <h2 className="font-serif text-2xl font-medium text-charcoal">Profile Details</h2>
          <p className="mt-1 text-sm text-muted">
            Update your name, email address, or mobile number.
          </p>

          {status.message && (
            <div
              className={`mt-5 flex items-start gap-2 rounded-xl border px-4 py-3 text-xs ${
                status.type === 'success'
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                  : 'border-rose-200 bg-rose-50 text-rose-700'
              }`}
            >
              {status.type === 'success' ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              ) : (
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              )}
              <span>{status.message}</span>
            </div>
          )}

          <form onSubmit={handleSave} className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold tracking-wider text-charcoal uppercase">
                Full Name
              </label>
              <input
                type="text"
                required
                value={form.fullName}
                onChange={(e) => setForm((p) => ({ ...p, fullName: e.target.value }))}
                className="w-full rounded-xl border border-border bg-ivory px-4 py-3 text-sm focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none"
              />
              {fieldErrors.fullName && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.fullName}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold tracking-wider text-charcoal uppercase">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                  className="w-full rounded-xl border border-border bg-ivory px-4 py-3 text-sm focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none"
                />
                {fieldErrors.email && (
                  <p className="mt-1 text-xs text-rose-600">{fieldErrors.email}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold tracking-wider text-charcoal uppercase">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  required
                  value={form.mobile}
                  onChange={(e) => setForm((p) => ({ ...p, mobile: e.target.value }))}
                  className="w-full rounded-xl border border-border bg-ivory px-4 py-3 text-sm focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none"
                />
                {fieldErrors.mobile && (
                  <p className="mt-1 text-xs text-rose-600">{fieldErrors.mobile}</p>
                )}
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-charcoal px-7 py-3 text-xs font-semibold tracking-[0.14em] text-ivory uppercase transition hover:bg-gold-dark disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" /> Save Changes
                  </>
                )}
              </button>
            </div>
          </form>
        </section>
      </div>
    </div>
  );
}

export default ProfilePage;
