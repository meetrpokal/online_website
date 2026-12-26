import { useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  Boxes,
  ExternalLink,
  FolderTree,
  Gem,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  Package,
  PlusSquare,
  Settings,
  ShoppingBag,
  Tag,
  Users,
  X,
} from 'lucide-react';
import Logo from '../components/Logo.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const ADMIN_NAV = [
  { label: 'Dashboard', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Products', to: '/admin/products', icon: Package },
  { label: 'Add Product', to: '/admin/products/add', icon: PlusSquare },
  { label: 'Categories', to: '/admin/categories', icon: FolderTree },
  { label: 'Orders', to: '/admin/orders', icon: ShoppingBag },
  { label: 'Customers', to: '/admin/customers', icon: Users },
  { label: 'Inventory', to: '/admin/inventory', icon: Boxes },
  { label: 'Coupons', to: '/admin/coupons', icon: Tag },
  { label: 'Banners', to: '/admin/banners', icon: ImageIcon },
  { label: 'Settings', to: '/admin/settings', icon: Settings },
];

function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const { pathname } = useLocation();
  const activeItem =
    ADMIN_NAV.find((item) => (item.end ? pathname === item.to : pathname.startsWith(item.to))) ||
    ADMIN_NAV[0];

  const handleSignOut = async () => {
    await logout();
    navigate('/admin/login', { replace: true });
  };

  const renderLinks = (onNavigate) => (
    <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
      {ADMIN_NAV.map(({ label, to, icon: Icon, end }) => (
        <NavLink
          key={to}
          to={to}
          end={end}
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
              isActive
                ? 'bg-gold text-stone-950 shadow-xs'
                : 'text-stone-300 hover:bg-stone-800 hover:text-white'
            }`
          }
        >
          {({ isActive }) => (
            <>
              <Icon className={`h-4 w-4 shrink-0 ${isActive ? 'text-stone-950' : 'text-gold'}`} />
              {label}
            </>
          )}
        </NavLink>
      ))}
    </nav>
  );

  return (
    <div className="flex min-h-screen bg-[#F3F1ED] text-stone-900">
      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col bg-stone-950 text-stone-100 lg:flex">
        <div className="flex h-18 items-center justify-between border-b border-stone-800 px-5">
          <Logo size="sm" light />
          <span className="rounded bg-gold/20 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-gold uppercase">
            Admin
          </span>
        </div>

        {renderLinks()}

        <div className="space-y-2 border-t border-stone-800 p-4 text-xs">
          <Link
            to="/"
            className="flex items-center justify-between rounded-xl border border-stone-700 px-3.5 py-2.5 text-stone-200 transition hover:border-gold hover:text-gold"
          >
            <span className="flex items-center gap-2">
              <Gem className="h-3.5 w-3.5" /> View Storefront
            </span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-stone-400 transition hover:bg-stone-800 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-stone-950/60 backdrop-blur-[2px]"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 flex w-68 max-w-[82vw] flex-col bg-stone-950 text-stone-100 shadow-2xl">
            <div className="flex h-16 items-center justify-between border-b border-stone-800 px-5">
              <Logo size="sm" light />
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                className="cursor-pointer rounded-full p-1.5 text-stone-300 hover:bg-stone-800"
                aria-label="Close sidebar"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            {renderLinks(() => setSidebarOpen(false))}
            <div className="border-t border-stone-800 p-4">
              <button
                type="button"
                onClick={handleSignOut}
                className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3.5 py-2 text-xs text-stone-300 hover:bg-stone-800"
              >
                <LogOut className="h-3.5 w-3.5" /> Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-stone-200 bg-white/95 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="cursor-pointer rounded-lg p-2 text-stone-800 hover:bg-stone-100 lg:hidden"
              aria-label="Open sidebar"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="font-sans text-lg font-semibold tracking-tight text-stone-900">
                {activeItem.label}
              </h1>
              <p className="hidden text-[11px] text-stone-500 sm:block">
                Aarohi Jewels Operations Console
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2.5 rounded-full border border-stone-200 bg-stone-50 py-1 pr-3 pl-1">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-stone-900 text-xs font-semibold text-gold">
                {(user?.fullName || 'A').slice(0, 1).toUpperCase()}
              </span>
              <div className="hidden text-left leading-tight sm:block">
                <p className="text-xs font-semibold text-stone-900">{user?.fullName || 'Admin'}</p>
                <p className="text-[10px] text-stone-500">{user?.email}</p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
