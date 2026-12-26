import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Heart, LogOut, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import Logo from './Logo.jsx';
import CategoryNavigation from './CategoryNavigation.jsx';
import SearchBar from './SearchBar.jsx';
import { useStore } from '../context/StoreContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';

function Navbar() {
  const { cartCount, wishlistCount } = useStore();
  const { isAuthenticated, user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);

  const initials = (user?.fullName || '')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-ivory/95 backdrop-blur-md">
      <div className="mx-auto flex h-18 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            className="cursor-pointer rounded-full p-2 text-charcoal transition hover:bg-blush lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <Logo size="md" />
        </div>

        <CategoryNavigation />

        <div className="flex items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            aria-label="Toggle search"
            className="cursor-pointer rounded-full p-2 text-charcoal transition hover:bg-blush hover:text-gold-dark"
          >
            {searchOpen ? (
              <X className="h-[19px] w-[19px]" />
            ) : (
              <Search className="h-[19px] w-[19px]" />
            )}
          </button>

          <Link
            to={isAuthenticated ? '/profile' : '/login'}
            aria-label={isAuthenticated ? 'Account profile' : 'Sign in'}
            title={isAuthenticated ? user?.fullName : 'Sign in'}
            className="hidden items-center justify-center rounded-full p-2 text-charcoal transition hover:bg-blush hover:text-gold-dark sm:inline-flex"
          >
            {isAuthenticated && initials ? (
              <span className="flex h-7 w-7 items-center justify-center rounded-full border border-gold bg-blush text-[11px] font-semibold text-charcoal">
                {initials}
              </span>
            ) : (
              <User className="h-[19px] w-[19px]" />
            )}
          </Link>

          <Link
            to="/wishlist"
            aria-label="Wishlist"
            className="relative rounded-full p-2 text-charcoal transition hover:bg-blush hover:text-gold-dark"
          >
            <Heart className="h-[19px] w-[19px]" />
            {wishlistCount > 0 && (
              <span className="absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-blush-deep px-1 text-[10px] font-semibold text-charcoal">
                {wishlistCount}
              </span>
            )}
          </Link>

          <Link
            to="/cart"
            aria-label="Shopping bag"
            className="relative rounded-full p-2 text-charcoal transition hover:bg-blush hover:text-gold-dark"
          >
            <ShoppingBag className="h-[19px] w-[19px]" />
            <span className="absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gold px-1 text-[10px] font-semibold text-ivory">
              {cartCount}
            </span>
          </Link>
        </div>
      </div>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="border-t border-border bg-white px-4 py-3 sm:px-6">
          <div className="mx-auto max-w-2xl">
            <SearchBar autoFocus onSubmitComplete={() => setSearchOpen(false)} />
          </div>
        </div>
      )}

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="fixed inset-0 bg-charcoal/40 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="fixed inset-y-0 left-0 flex w-80 max-w-[85vw] flex-col bg-ivory shadow-2xl">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <Logo size="sm" />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close menu"
                className="cursor-pointer rounded-full p-2 text-charcoal hover:bg-blush"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="border-b border-border px-5 py-4">
              <SearchBar onSubmitComplete={() => setMobileOpen(false)} />
            </div>

            <div className="flex-1 overflow-y-auto px-5 py-2">
              <CategoryNavigation orientation="vertical" onNavigate={() => setMobileOpen(false)} />

              <div className="mt-6 space-y-2 border-t border-border pt-5 text-sm">
                {isAuthenticated ? (
                  <>
                    <Link
                      to="/profile"
                      onClick={() => setMobileOpen(false)}
                      className="flex items-center gap-2.5 py-2 font-medium text-charcoal hover:text-gold-dark"
                    >
                      <User className="h-4 w-4 text-gold-dark" /> {user?.fullName || 'My Profile'}
                    </Link>
                    <Link
                      to="/orders"
                      onClick={() => setMobileOpen(false)}
                      className="block py-2 text-muted hover:text-charcoal"
                    >
                      My Orders
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        logout();
                        setMobileOpen(false);
                      }}
                      className="flex cursor-pointer items-center gap-2 py-2 text-rose-700"
                    >
                      <LogOut className="h-4 w-4" /> Logout
                    </button>
                  </>
                ) : (
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2.5 py-2 text-charcoal hover:text-gold-dark"
                  >
                    <User className="h-4 w-4 text-gold-dark" /> Sign In / Register
                  </Link>
                )}
                <Link
                  to="/about"
                  onClick={() => setMobileOpen(false)}
                  className="block py-2 text-muted hover:text-charcoal"
                >
                  About Us
                </Link>
                <Link
                  to="/contact"
                  onClick={() => setMobileOpen(false)}
                  className="block py-2 text-muted hover:text-charcoal"
                >
                  Contact Us
                </Link>
                {user?.role !== 'customer' && (
                  <Link
                    to="/admin/login"
                    onClick={() => setMobileOpen(false)}
                    className="block py-2 text-xs font-medium tracking-wider text-gold-dark uppercase"
                  >
                    Admin Portal →
                  </Link>
                )}
              </div>
            </div>
          </aside>
        </div>
      )}
    </header>
  );
}

export default Navbar;
