import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react';
import Logo from '../components/Logo.jsx';
import { MEDIA } from '../data/catalog.js';
import { useAuth } from '../context/AuthContext.jsx';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MOBILE_RE = /^[6-9]\d{9}$/;

function RegisterPage() {
  const { register, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || '/profile';

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    mobile: '',
    password: '',
    confirmPassword: '',
    agree: false,
  });
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});
  const [serverError, setServerError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated && !successMsg) {
    return <Navigate to={redirectTo} replace />;
  }

  const update = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setFieldErrors((prev) => ({ ...prev, [key]: '' }));
    setServerError('');
  };

  const validate = () => {
    const errors = {};
    const name = form.fullName.trim();
    const email = form.email.trim().toLowerCase();
    const digits = form.mobile.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '');

    if (name.length < 2) errors.fullName = 'Please enter your full name.';
    if (!EMAIL_RE.test(email)) errors.email = 'Please enter a valid email address.';
    if (!MOBILE_RE.test(digits)) errors.mobile = 'Enter a valid 10-digit Indian mobile number.';
    if (form.password.length < 8 || !/[A-Za-z]/.test(form.password) || !/\d/.test(form.password)) {
      errors.password = 'Use at least 8 characters with a letter and a number.';
    }
    if (form.password !== form.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }
    if (!form.agree) {
      errors.agree = 'Please accept the Terms & Conditions and Privacy Policy.';
    }
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setServerError('');
    try {
      await register({
        fullName: form.fullName.trim(),
        email: form.email.trim().toLowerCase(),
        mobile: form.mobile.trim(),
        password: form.password,
        confirmPassword: form.confirmPassword,
      });
      setSuccessMsg('Account created successfully. Redirecting to your profile...');
      setTimeout(() => navigate(redirectTo, { replace: true }), 600);
    } catch (err) {
      const data = err.response?.data;
      if (data?.errors) setFieldErrors((prev) => ({ ...prev, ...data.errors }));
      setServerError(data?.message || 'Unable to create your account right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:py-18">
      <div className="grid grid-cols-1 overflow-hidden rounded-3xl border border-border bg-white shadow-sm md:grid-cols-12">
        <div className="relative hidden md:col-span-5 md:block">
          <img src={MEDIA.necklaces} alt="Aarohi Jewels" className="h-full w-full object-cover" />
          <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-charcoal/80 via-charcoal/20 to-transparent p-8 text-ivory">
            <p className="text-[10px] font-semibold tracking-[0.2em] text-gold uppercase">
              Join The Circle
            </p>
            <h2 className="mt-1 font-serif text-2xl font-medium">Create Your Account</h2>
            <p className="mt-2 text-xs leading-relaxed text-ivory/80">
              Manage your profile details, save favourite pieces, and prepare for faster checkout.
            </p>
          </div>
        </div>

        <div className="p-8 sm:p-10 md:col-span-7">
          <div className="mb-6">
            <Logo size="sm" />
          </div>
          <h1 className="font-serif text-3xl font-medium text-charcoal">Register</h1>
          <p className="mt-1.5 text-sm text-muted">
            Create your customer account to access your profile and future order history.
          </p>

          {serverError && (
            <div className="mt-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{serverError}</span>
            </div>
          )}

          {successMsg && (
            <div className="mt-5 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-700">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold tracking-wider text-charcoal uppercase">
                  Full Name
                </label>
                <input
                  type="text"
                  value={form.fullName}
                  onChange={(e) => update('fullName', e.target.value)}
                  placeholder="Ananya Sharma"
                  autoComplete="name"
                  className="w-full rounded-xl border border-border bg-ivory px-4 py-3 text-sm focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none"
                />
                {fieldErrors.fullName && (
                  <p className="mt-1 text-xs text-rose-600">{fieldErrors.fullName}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold tracking-wider text-charcoal uppercase">
                  Mobile Number
                </label>
                <input
                  type="tel"
                  value={form.mobile}
                  onChange={(e) => update('mobile', e.target.value)}
                  placeholder="9876543210"
                  autoComplete="tel"
                  className="w-full rounded-xl border border-border bg-ivory px-4 py-3 text-sm focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none"
                />
                {fieldErrors.mobile && (
                  <p className="mt-1 text-xs text-rose-600">{fieldErrors.mobile}</p>
                )}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold tracking-wider text-charcoal uppercase">
                Email Address
              </label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => update('email', e.target.value)}
                placeholder="you@example.com"
                autoComplete="email"
                className="w-full rounded-xl border border-border bg-ivory px-4 py-3 text-sm focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none"
              />
              {fieldErrors.email && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.email}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-semibold tracking-wider text-charcoal uppercase">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPwd ? 'text' : 'password'}
                    value={form.password}
                    onChange={(e) => update('password', e.target.value)}
                    placeholder="Min. 8 chars + number"
                    autoComplete="new-password"
                    className="w-full rounded-xl border border-border bg-ivory px-4 py-3 pr-11 text-sm focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((v) => !v)}
                    aria-label={showPwd ? 'Hide password' : 'Show password'}
                    className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-muted hover:text-charcoal"
                  >
                    {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p className="mt-1 text-xs text-rose-600">{fieldErrors.password}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold tracking-wider text-charcoal uppercase">
                  Confirm Password
                </label>
                <div className="relative">
                  <input
                    type={showConfirm ? 'text' : 'password'}
                    value={form.confirmPassword}
                    onChange={(e) => update('confirmPassword', e.target.value)}
                    placeholder="Repeat password"
                    autoComplete="new-password"
                    className="w-full rounded-xl border border-border bg-ivory px-4 py-3 pr-11 text-sm focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirm((v) => !v)}
                    aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                    className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-muted hover:text-charcoal"
                  >
                    {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                {fieldErrors.confirmPassword && (
                  <p className="mt-1 text-xs text-rose-600">{fieldErrors.confirmPassword}</p>
                )}
              </div>
            </div>

            <div>
              <label className="flex items-start gap-2 pt-1 text-xs text-muted">
                <input
                  type="checkbox"
                  checked={form.agree}
                  onChange={(e) => update('agree', e.target.checked)}
                  className="mt-0.5 accent-[#C5A46D]"
                />
                <span>
                  I agree to the{' '}
                  <Link to="/terms-and-conditions" className="text-gold-dark underline">
                    Terms &amp; Conditions
                  </Link>{' '}
                  and{' '}
                  <Link to="/privacy-policy" className="text-gold-dark underline">
                    Privacy Policy
                  </Link>
                  .
                </span>
              </label>
              {fieldErrors.agree && (
                <p className="mt-1 text-xs text-rose-600">{fieldErrors.agree}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-charcoal px-6 py-3.5 text-xs font-semibold tracking-[0.14em] text-ivory uppercase transition hover:bg-gold-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Creating Account...
                </>
              ) : (
                <>
                  Create Account <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-muted">
            Already have an account?{' '}
            <Link to="/login" className="font-semibold text-gold-dark hover:underline">
              Sign In
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default RegisterPage;
