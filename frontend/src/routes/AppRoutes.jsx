import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import ScrollToTop from '../components/ScrollToTop.jsx';
import MainLayout from '../layouts/MainLayout.jsx';
import {
  AdminProtectedRoute,
  BlockCustomerFromAdmin,
  ProtectedRoute,
} from './ProtectedRoute.jsx';

// Eager load critical storefront landing page
import HomePage from '../pages/HomePage.jsx';

// Route-level code splitting for faster initial bundle load
const ShopPage = lazy(() => import('../pages/ShopPage.jsx'));
const CategoryPage = lazy(() => import('../pages/CategoryPage.jsx'));
const ProductDetailsPage = lazy(() => import('../pages/ProductDetailsPage.jsx'));
const CartPage = lazy(() => import('../pages/CartPage.jsx'));
const WishlistPage = lazy(() => import('../pages/WishlistPage.jsx'));
const CheckoutPage = lazy(() => import('../pages/CheckoutPage.jsx'));
const OrderConfirmationPage = lazy(() => import('../pages/OrderConfirmationPage.jsx'));
const LoginPage = lazy(() => import('../pages/LoginPage.jsx'));
const RegisterPage = lazy(() => import('../pages/RegisterPage.jsx'));
const ProfilePage = lazy(() => import('../pages/ProfilePage.jsx'));
const OrdersPage = lazy(() => import('../pages/OrdersPage.jsx'));
const OrderDetailsPage = lazy(() => import('../pages/OrderDetailsPage.jsx'));
const ContactPage = lazy(() => import('../pages/ContactPage.jsx'));
const AboutPage = lazy(() => import('../pages/AboutPage.jsx'));
const PolicyPage = lazy(() => import('../pages/PolicyPage.jsx'));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage.jsx'));

const AdminLayout = lazy(() => import('../layouts/AdminLayout.jsx'));
const AdminLoginPage = lazy(() => import('../pages/admin/AdminLoginPage.jsx'));
const AdminDashboardPage = lazy(() => import('../pages/admin/AdminDashboardPage.jsx'));
const AdminProductsPage = lazy(() => import('../pages/admin/AdminProductsPage.jsx'));
const AdminAddProductPage = lazy(() => import('../pages/admin/AdminAddProductPage.jsx'));
const AdminCategoriesPage = lazy(() => import('../pages/admin/AdminCategoriesPage.jsx'));
const AdminOrdersPage = lazy(() => import('../pages/admin/AdminOrdersPage.jsx'));
const AdminCustomersPage = lazy(() => import('../pages/admin/AdminCustomersPage.jsx'));
const AdminInventoryPage = lazy(() => import('../pages/admin/AdminInventoryPage.jsx'));
const AdminCouponsPage = lazy(() => import('../pages/admin/AdminCouponsPage.jsx'));
const AdminBannersPage = lazy(() => import('../pages/admin/AdminBannersPage.jsx'));
const AdminSettingsPage = lazy(() => import('../pages/admin/AdminSettingsPage.jsx'));

const PageLoader = () => (
  <div className="flex min-h-[55vh] items-center justify-center gap-2 text-sm text-muted">
    <Loader2 className="h-5 w-5 animate-spin text-gold-dark" />
    Loading...
  </div>
);

function AppRoutes() {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<PageLoader />}>
        <Routes>
          {/* Customer Storefront */}
          <Route element={<MainLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/shop" element={<ShopPage />} />
            <Route path="/category/:slug" element={<CategoryPage />} />
            <Route path="/collections" element={<CategoryPage mode="collections" />} />
            <Route path="/product/:id" element={<ProductDetailsPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/wishlist" element={<WishlistPage />} />
            <Route
              path="/checkout"
              element={
                <ProtectedRoute>
                  <CheckoutPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/order-confirmation/:orderNumber"
              element={
                <ProtectedRoute>
                  <OrderConfirmationPage />
                </ProtectedRoute>
              }
            />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <ProfilePage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/orders"
              element={
                <ProtectedRoute>
                  <OrdersPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/orders/:id"
              element={
                <ProtectedRoute>
                  <OrderDetailsPage />
                </ProtectedRoute>
              }
            />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/privacy-policy" element={<PolicyPage type="privacy" />} />
            <Route path="/terms-and-conditions" element={<PolicyPage type="terms" />} />
            <Route path="/shipping-and-returns" element={<PolicyPage type="shipping" />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>

          {/* Admin Auth (Blocked if signed in as customer) */}
          <Route
            path="/admin/login"
            element={
              <BlockCustomerFromAdmin>
                <AdminLoginPage />
              </BlockCustomerFromAdmin>
            }
          />

          {/* Admin Dashboard (Strictly requires authenticated admin role) */}
          <Route
            path="/admin"
            element={
              <AdminProtectedRoute>
                <AdminLayout />
              </AdminProtectedRoute>
            }
          >
            <Route index element={<AdminDashboardPage />} />
            <Route path="products" element={<AdminProductsPage />} />
            <Route path="products/add" element={<AdminAddProductPage />} />
            <Route path="products/edit/:id" element={<AdminAddProductPage />} />
            <Route path="categories" element={<AdminCategoriesPage />} />
            <Route path="orders" element={<AdminOrdersPage />} />
            <Route path="customers" element={<AdminCustomersPage />} />
            <Route path="inventory" element={<AdminInventoryPage />} />
            <Route path="coupons" element={<AdminCouponsPage />} />
            <Route path="banners" element={<AdminBannersPage />} />
            <Route path="settings" element={<AdminSettingsPage />} />
          </Route>
        </Routes>
      </Suspense>
    </>
  );
}

export default AppRoutes;
