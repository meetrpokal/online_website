import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Eye, EyeOff, Info, Loader2 } from 'lucide-react';
import Logo from '../components/Logo.jsx';
import { MEDIA } from '../data/catalog.js';
import { STORE_CONFIG } from '../data/storeConfig.js';
import { useAuth } from '../context/AuthContext.jsx';

function LoginPage() {
  const { login, isAuthenticated, sessionMessage, clearSessionMessage } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = location.state?.from?.pathname
    ? `${location.state.from.pathname}${location.state.from.search || ''}`
    : '/profile';

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPwd, setShowPwd] = useState(false);
  const [showForgot, setShowForgot] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated) {
    return <Navigate to={fromPath} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    clearSessionMessage();

    if (!identifier.trim()) {
      setError('Please enter your email address or mobile number.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      await login({
        identifier: identifier.trim(),
        password,
        rememberMe,
      });
      navigate(fromPath, { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message || 'Unable to sign in. Please check your credentials.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:py-18">
      <div className="grid grid-cols-1 overflow-hidden rounded-3xl border border-border bg-white shadow-sm md:grid-cols-12">
        <div className="relative hidden md:col-span-5 md:block">
          <img src={MEDIA.earrings} alt="Aarohi Jewels" className="h-full w-full object-cover" />
          <div className="absolute inset-0 flex flex-col justify-end bg-gradient-to-t from-charcoal/80 via-charcoal/20 to-transparent p-8 text-ivory">
            <p className="text-[10px] font-semibold tracking-[0.2em] text-gold uppercase">
              Member Lounge
            </p>
            <h2 className="mt-1 font-serif text-2xl font-medium">Welcome Back</h2>
            <p className="mt-2 text-xs leading-relaxed text-ivory/80">
              Sign in with your email or registered mobile number to manage your profile and saved
              preferences.
            </p>
          </div>
        </div>

        <div className="p-8 sm:p-10 md:col-span-7">
          <div className="mb-6">
            <Logo size="sm" />
          </div>
          <h1 className="font-serif text-3xl font-medium text-charcoal">Sign In</h1>
          <p className="mt-1.5 text-sm text-muted">
            Access your customer profile, saved bag, and future order history.
          </p>

          {sessionMessage && !error && (
            <div className="mt-5 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{sessionMessage}</span>
            </div>
          )}

          {error && (
            <div className="mt-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold tracking-wider text-charcoal uppercase">
                Email or Mobile Number
              </label>
              <input
                type="text"
                value={identifier}
                onChange={(e) => {
                  setIdentifier(e.target.value);
                  setError('');
                }}
                placeholder="you@example.com or 9876543210"
                autoComplete="username"
                className="w-full rounded-xl border border-border bg-ivory px-4 py-3 text-sm focus:border-gold focus:ring-2 focus:ring-gold/20 focus:outline-none"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-semibold tracking-wider text-charcoal uppercase">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => setShowForgot((v) => !v)}
                  className="cursor-pointer text-xs text-gold-dark hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPwd ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setError('');
                  }}
                  placeholder="Enter your password"
                  autoComplete="current-password"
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
            </div>

            {showForgot && (
              <div className="rounded-xl border border-gold/40 bg-blush/40 px-4 py-3 text-xs leading-relaxed text-charcoal/85">
                Automated password-reset email delivery is not configured in this step. For
                assistance resetting your account password, please reach out to{' '}
                <span className="font-semibold">{STORE_CONFIG.supportEmail}</span> or visit{' '}
                <Link to="/contact" className="font-semibold text-gold-dark underline">
                  Contact Us
                </Link>
                .
              </div>
            )}

            <label className="flex cursor-pointer items-center gap-2 pt-1 text-xs text-muted">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded accent-[#C5A46D]"
              />
              Remember me on this device
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-charcoal px-6 py-3.5 text-xs font-semibold tracking-[0.14em] text-ivory uppercase transition hover:bg-gold-dark disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" /> Signing In...
                </>
              ) : (
                <>
                  Sign In <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-muted">
            New to Aarohi Jewels?{' '}
            <Link
              to="/register"
              state={{ from: location.state?.from }}
              className="font-semibold text-gold-dark hover:underline"
            >
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

export default LoginPage;
