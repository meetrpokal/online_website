import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react';
import Logo from '../../components/Logo.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

function AdminLoginPage() {
  const { login, logout, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = location.state?.from?.pathname?.startsWith('/admin')
    ? location.state.from.pathname
    : '/admin';

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPwd, setShowPwd] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (isAuthenticated && user?.role === 'admin') {
    return <Navigate to={fromPath} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!identifier.trim() || !password) {
      setError('Please enter your admin email and password.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await login({ identifier: identifier.trim(), password, rememberMe: true });
      if (res?.user?.role !== 'admin') {
        await logout();
        setError('This account does not have administrator privileges.');
        return;
      }
      navigate(fromPath, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid administrator credentials.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-stone-950 px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-stone-800 bg-white p-8 shadow-2xl sm:p-10">
        <div className="mb-6 flex items-center justify-between">
          <Logo size="sm" />
          <span className="inline-flex items-center gap-1 rounded-full bg-stone-900 px-3 py-1 text-[10px] font-semibold tracking-wider text-gold uppercase">
            <ShieldCheck className="h-3 w-3" /> Admin Only
          </span>
        </div>

        <h1 className="font-sans text-2xl font-semibold tracking-tight text-stone-900">
          Administrator Sign In
        </h1>
        <p className="mt-1.5 text-sm text-stone-500">
          Authorized store administrators only. Public admin registration is disabled.
        </p>

        {error && (
          <div className="mt-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold tracking-wider text-stone-700 uppercase">
              Admin Email or Mobile
            </label>
            <input
              type="text"
              value={identifier}
              onChange={(e) => {
                setIdentifier(e.target.value);
                setError('');
              }}
              placeholder="admin@aarohijewels.in"
              autoComplete="username"
              className="w-full rounded-xl border border-stone-300 bg-stone-50 px-4 py-3 text-sm focus:border-gold focus:outline-none"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold tracking-wider text-stone-700 uppercase">
              Password
            </label>
            <div className="relative">
              <input
                type={showPwd ? 'text' : 'password'}
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError('');
                }}
                placeholder="Enter admin password"
                autoComplete="current-password"
                className="w-full rounded-xl border border-stone-300 bg-stone-50 px-4 py-3 pr-11 text-sm focus:border-gold focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                aria-label="Toggle password visibility"
                className="absolute top-1/2 right-3 -translate-y-1/2 cursor-pointer text-stone-400 hover:text-stone-700"
              >
                {showPwd ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="mt-2 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-stone-900 py-3.5 text-xs font-semibold tracking-[0.14em] text-gold uppercase transition hover:bg-stone-800 disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Sign In to Console
          </button>
        </form>

        <button
          type="button"
          onClick={() => navigate('/')}
          className="mt-6 flex w-full cursor-pointer items-center justify-center gap-1.5 text-xs text-stone-500 hover:text-stone-900"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Return to Storefront
        </button>
      </div>
    </div>
  );
}

export default AdminLoginPage;
