import { Link, Navigate, useLocation } from 'react-router-dom';
import { Loader2, ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-[55vh] flex-col items-center justify-center gap-3 text-sm text-muted">
        <Loader2 className="h-6 w-6 animate-spin text-gold-dark" />
        Checking your account session...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}

const AccessDeniedScreen = () => (
  <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2] px-4">
    <div className="max-w-md rounded-3xl border border-border bg-white p-8 text-center shadow-sm">
      <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
        <ShieldAlert className="h-6 w-6" />
      </span>
      <h1 className="font-serif text-2xl font-medium text-charcoal">Access Restricted</h1>
      <p className="mt-2 text-sm text-muted">
        Your signed-in customer account does not have permission to access the Admin Portal.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          to="/profile"
          className="rounded-full bg-charcoal px-6 py-2.5 text-xs font-semibold tracking-wider text-ivory uppercase hover:bg-gold-dark"
        >
          Go to Profile
        </Link>
        <Link
          to="/"
          className="rounded-full border border-border px-6 py-2.5 text-xs font-semibold tracking-wider text-charcoal uppercase hover:border-gold"
        >
          Home
        </Link>
      </div>
    </div>
  </div>
);

export function AdminProtectedRoute({ children }) {
  const { user, isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F4F2EE] text-sm text-muted">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-gold-dark" />
        Verifying admin session...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  if (user?.role !== 'admin') {
    return <AccessDeniedScreen />;
  }

  return children;
}

export function BlockCustomerFromAdmin({ children }) {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF7F2] text-sm text-muted">
        <Loader2 className="mr-2 h-5 w-5 animate-spin text-gold-dark" />
        Loading...
      </div>
    );
  }

  if (user && user.role !== 'admin') {
    return <AccessDeniedScreen />;
  }

  return children;
}
