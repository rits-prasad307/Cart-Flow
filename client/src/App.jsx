import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { PageLoader } from './components/common/Spinner';
import { StoreSettingsProvider } from './context/StoreSettingsContext';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import { StoreLayout } from './components/layout/StoreLayout';
import { AdminLayout } from './components/layout/AdminLayout';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { AdminRoute } from './components/auth/AdminRoute';

// Customer-facing pages (lazy-loaded for optimal bundle splitting)
const HomePage = lazy(() => import('./pages/HomePage'));
const ShopPage = lazy(() => import('./pages/ShopPage'));
const CategoryPage = lazy(() => import('./pages/CategoryPage'));
const ProductDetailPage = lazy(() => import('./pages/ProductDetailPage'));
const SearchPage = lazy(() => import('./pages/SearchPage'));
const WishlistPage = lazy(() => import('./pages/WishlistPage'));
const CartPage = lazy(() => import('./pages/CartPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'));
const AccountPage = lazy(() => import('./pages/AccountPage'));
const AddressesPage = lazy(() => import('./pages/AddressesPage'));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'));
const CheckoutSuccessPage = lazy(() => import('./pages/CheckoutSuccessPage'));
const CheckoutCancelledPage = lazy(() => import('./pages/CheckoutCancelledPage'));
const OrderDetailPage = lazy(() => import('./pages/OrderDetailPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const InfoPage = lazy(() => import('./pages/InfoPage'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

// Admin Dashboard pages
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const AdminProductsPage = lazy(() => import('./pages/admin/AdminProductsPage'));
const AdminProductFormPage = lazy(() => import('./pages/admin/AdminProductFormPage'));
const AdminCategoriesPage = lazy(() => import('./pages/admin/AdminCategoriesPage'));
const AdminOrdersPage = lazy(() => import('./pages/admin/AdminOrdersPage'));
const AdminOrderDetailPage = lazy(() => import('./pages/admin/AdminOrderDetailPage'));
const AdminUsersPage = lazy(() => import('./pages/admin/AdminUsersPage'));
const AdminCouponsPage = lazy(() => import('./pages/admin/AdminCouponsPage'));
const AdminReviewsPage = lazy(() => import('./pages/admin/AdminReviewsPage'));
const AdminSettingsPage = lazy(() => import('./pages/admin/AdminSettingsPage'));

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <StoreSettingsProvider>
          <AuthProvider>
            <CartProvider>
              <WishlistProvider>
                <Toaster
                  position="bottom-right"
                  toastOptions={{
                    duration: 3200,
                    style: {
                      background: '#1A1715',
                      color: '#FAF7F2',
                      borderRadius: '0px',
                      fontSize: '12px',
                      letterSpacing: '0.02em',
                      border: '1px solid #A68652',
                    },
                  }}
                />
                <Suspense fallback={<PageLoader />}>
                  <Routes>
                    {/* Storefront Routes */}
                    <Route element={<StoreLayout />}>
                      <Route path="/" element={<HomePage />} />
                      <Route path="/shop" element={<ShopPage />} />
                      <Route path="/category/:slug" element={<CategoryPage />} />
                      <Route path="/product/:slug" element={<ProductDetailPage />} />
                      <Route path="/search" element={<SearchPage />} />
                      <Route path="/wishlist" element={<WishlistPage />} />
                      <Route path="/cart" element={<CartPage />} />

                      <Route path="/login" element={<LoginPage />} />
                      <Route path="/register" element={<RegisterPage />} />
                      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                      <Route path="/reset-password" element={<ResetPasswordPage />} />

                      {/* Protected Customer Routes */}
                      <Route
                        path="/account"
                        element={<ProtectedRoute><AccountPage /></ProtectedRoute>}
                      />
                      <Route
                        path="/account/addresses"
                        element={<ProtectedRoute><AddressesPage /></ProtectedRoute>}
                      />
                      <Route
                        path="/account/orders/:id"
                        element={<ProtectedRoute><OrderDetailPage /></ProtectedRoute>}
                      />
                      <Route
                        path="/checkout/address"
                        element={<ProtectedRoute><AddressesPage /></ProtectedRoute>}
                      />
                      <Route
                        path="/checkout"
                        element={<ProtectedRoute><CheckoutPage /></ProtectedRoute>}
                      />
                      <Route
                        path="/checkout/success"
                        element={<ProtectedRoute><CheckoutSuccessPage /></ProtectedRoute>}
                      />
                      <Route
                        path="/checkout/cancelled"
                        element={<ProtectedRoute><CheckoutCancelledPage /></ProtectedRoute>}
                      />

                      {/* Informational Pages */}
                      <Route path="/about" element={<InfoPage pageKey="about" />} />
                      <Route path="/contact" element={<ContactPage />} />
                      <Route path="/faq" element={<InfoPage pageKey="faq" />} />
                      <Route path="/shipping-policy" element={<InfoPage pageKey="shipping" />} />
                      <Route path="/return-policy" element={<InfoPage pageKey="returns" />} />
                      <Route path="/privacy-policy" element={<InfoPage pageKey="privacy" />} />
                      <Route path="/terms" element={<InfoPage pageKey="terms" />} />

                      <Route path="*" element={<NotFoundPage />} />
                    </Route>

                    {/* Admin Dashboard Routes */}
                    <Route
                      path="/admin"
                      element={<AdminRoute><AdminLayout /></AdminRoute>}
                    >
                      <Route index element={<AdminDashboardPage />} />
                      <Route path="products" element={<AdminProductsPage />} />
                      <Route path="products/new" element={<AdminProductFormPage />} />
                      <Route path="products/:id/edit" element={<AdminProductFormPage />} />
                      <Route path="categories" element={<AdminCategoriesPage />} />
                      <Route path="orders" element={<AdminOrdersPage />} />
                      <Route path="orders/:id" element={<AdminOrderDetailPage />} />
                      <Route path="users" element={<AdminUsersPage />} />
                      <Route path="coupons" element={<AdminCouponsPage />} />
                      <Route path="reviews" element={<AdminReviewsPage />} />
                      <Route path="settings" element={<AdminSettingsPage />} />
                      <Route path="*" element={<Navigate to="/admin" replace />} />
                    </Route>
                  </Routes>
                </Suspense>
              </WishlistProvider>
            </CartProvider>
          </AuthProvider>
        </StoreSettingsProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
