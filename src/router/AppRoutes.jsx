import React, { lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoadingView from '../components/LoadingView';
import LoadError from '../components/LoadError';
import EmptyState from '../components/EmptyState';
import Button from '../components/Button';
import MainLayout from '../components/MainLayout';
import CustomerLayout from '../components/customer/CustomerLayout';

import RoleSelectScreen from '../screens/auth/RoleSelectScreen';
import PhoneEntryScreen from '../screens/auth/PhoneEntryScreen';
import OtpVerifyScreen from '../screens/auth/OtpVerifyScreen';
import ShopSetupScreen from '../screens/auth/ShopSetupScreen';
import BannerScanScreen from '../screens/auth/BannerScanScreen';
import BannerReviewScreen from '../screens/auth/BannerReviewScreen';
import StoreOnboardingScreen from '../screens/auth/StoreOnboardingScreen';

// Seller side
// After a new version is deployed, a tab opened earlier may ask for page
// files that no longer exist. Reload once to pick up the new version
// (the flag stops a reload loop if the server is really down).
function lazyPage(load) {
  return lazy(() =>
    load()
      .then((mod) => {
        sessionStorage.removeItem('page_reload_attempted');
        return mod;
      })
      .catch((err) => {
        if (!sessionStorage.getItem('page_reload_attempted')) {
          sessionStorage.setItem('page_reload_attempted', '1');
          window.location.reload();
          return new Promise(() => {}); // wait for the reload
        }
        throw err;
      })
  );
}

const OrdersListScreen = lazyPage(() => import('../screens/orders/OrdersListScreen'));
const OrderDetailScreen = lazyPage(() => import('../screens/orders/OrderDetailScreen'));
const CatalogListScreen = lazyPage(() => import('../screens/catalog/CatalogListScreen'));
const AddProductScreen = lazyPage(() => import('../screens/catalog/AddProductScreen'));
const SalesTrackScreen = lazyPage(() => import('../screens/sales/SalesTrackScreen'));
const LogSaleScreen = lazyPage(() => import('../screens/sales/LogSaleScreen'));
const ProfileScreen = lazyPage(() => import('../screens/profile/ProfileScreen'));
const EditShopScreen = lazyPage(() => import('../screens/profile/EditShopScreen'));

// Customer side
const CustomerHomeScreen = lazyPage(() => import('../screens/customer/home/HomeScreen'));
const CustomerShopScreen = lazyPage(() => import('../screens/customer/shop/ShopScreen'));
const CustomerCartScreen = lazyPage(() => import('../screens/customer/cart/CartScreen'));
const CustomerOrdersListScreen = lazyPage(() => import('../screens/customer/orders/OrdersListScreen'));
const CustomerOrderStatusScreen = lazyPage(() => import('../screens/customer/orders/OrderStatusScreen'));
const CustomerExpensesScreen = lazyPage(() => import('../screens/customer/expenses/ExpensesScreen'));
const CustomerProfileScreen = lazyPage(() => import('../screens/customer/profile/ProfileScreen'));

// Admin dashboard (only downloaded by admins)
const AdminLayout = lazyPage(() => import('../screens/admin/AdminLayout'));
const AdminOverviewScreen = lazyPage(() => import('../screens/admin/AdminOverviewScreen'));
const AdminShopsScreen = lazyPage(() => import('../screens/admin/AdminShopsScreen'));
const AdminShopDetailScreen = lazyPage(() => import('../screens/admin/AdminShopDetailScreen'));
const AdminUsersScreen = lazyPage(() => import('../screens/admin/AdminUsersScreen'));
const AdminOrdersScreen = lazyPage(() => import('../screens/admin/AdminOrdersScreen'));
const AdminOrderDetailScreen = lazyPage(() => import('../screens/admin/AdminOrderDetailScreen'));

/**
 * One web app, two sides. Which pages exist depends on who is logged in:
 *   - nobody:   the welcome page (choose seller or customer) and login;
 *   - customer: scan a shop, cart, orders, spending, profile;
 *   - seller:   orders, catalog, sales, shop profile.
 * Customer and seller pages share some paths (/orders, /profile); only
 * one set is mounted at a time, so there's no clash.
 */

// A shop QR link (or the cart) opened while logged out: log in as a
// customer, then come straight back to the same page.
function CustomerLoginFirst() {
  const location = useLocation();
  return (
    <Navigate
      to="/phone-entry?as=customer"
      replace
      state={{ role: 'buyer', returnTo: `${location.pathname}${location.search}` }}
    />
  );
}

// /admin opened while logged out: the admin login, then back to that page.
function AdminLoginFirst() {
  const location = useLocation();
  return (
    <Navigate
      to="/phone-entry?as=admin"
      replace
      state={{ role: 'admin', returnTo: `${location.pathname}${location.search}` }}
    />
  );
}

// A shop owner opened a customer page (e.g. scanned a shop QR).
function SellerOnCustomerPage() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  return (
    <div style={{ padding: 16 }}>
      <EmptyState
        title="You're logged in as a shop owner"
        subtitle="To order as a customer, log out and log in with your personal (customer) number."
      />
      <Button title="Back to my shop" onClick={() => navigate('/orders')} />
      <div style={{ height: 12 }} />
      <Button title="Log out" variant="outline" onClick={logout} />
    </div>
  );
}

// Each side's pages are downloaded only when that side is used, so
// customers don't load the seller screens (and vice versa).
const SELLER_PAGES = (
  <Route element={<MainLayout />}>
    <Route path="/orders" element={<OrdersListScreen />} />
    <Route path="/orders/:orderId" element={<OrderDetailScreen />} />
    <Route path="/catalog" element={<CatalogListScreen />} />
    <Route path="/catalog/add" element={<AddProductScreen />} />
    <Route path="/sales" element={<SalesTrackScreen />} />
    <Route path="/sales/log" element={<LogSaleScreen />} />
    <Route path="/profile" element={<ProfileScreen />} />
    <Route path="/profile/edit-shop" element={<EditShopScreen />} />
  </Route>
);

export default function AppRoutes() {
  const { isLoading, connectionError, retry, user, shop, isPreview } = useAuth();

  if (isLoading) {
    return <LoadingView />;
  }

  // Logged in, but the server couldn't be reached: offer a retry instead
  // of dropping the user on the login screen.
  if (connectionError) {
    return <LoadError message={connectionError} onRetry={retry} />;
  }

  // Seller trying the app before verifying (draft store preview).
  if (isPreview && !user) {
    return (
      <Suspense fallback={<LoadingView />}>
        <Routes>
        <Route path="/shop/:qrToken" element={<CustomerLoginFirst />} />
        <Route path="/cart" element={<CustomerLoginFirst />} />
        <Route path="/login" element={<PhoneEntryScreen />} />
        <Route path="/phone-entry" element={<PhoneEntryScreen />} />
        <Route path="/verify-otp" element={<OtpVerifyScreen />} />
        {SELLER_PAGES}
        <Route path="*" element={<Navigate to="/catalog" replace />} />
      </Routes>
      </Suspense>
    );
  }

  // Logged out: the welcome page lets people choose their side.
  if (!user) {
    return (
      <Suspense fallback={<LoadingView />}>
        <Routes>
        <Route path="/" element={<RoleSelectScreen />} />
        <Route path="/seller-onboarding" element={<StoreOnboardingScreen />} />
        <Route path="/shop/:qrToken" element={<CustomerLoginFirst />} />
        <Route path="/cart" element={<CustomerLoginFirst />} />
        <Route path="/verify-otp" element={<OtpVerifyScreen />} />
        <Route path="/login" element={<PhoneEntryScreen />} />
        <Route path="/phone-entry" element={<PhoneEntryScreen />} />
        <Route path="/scan-banner" element={<BannerScanScreen />} />
        <Route path="/review-banner/:id" element={<BannerReviewScreen />} />
        <Route path="/admin/*" element={<AdminLoginFirst />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      </Suspense>
    );
  }

  // Admin dashboard
  if (user.role === 'admin') {
    return (
      <Suspense fallback={<LoadingView />}>
        <Routes>
          <Route element={<AdminLayout />}>
            <Route path="/admin" element={<AdminOverviewScreen />} />
            <Route path="/admin/shops" element={<AdminShopsScreen />} />
            <Route path="/admin/shops/:shopId" element={<AdminShopDetailScreen />} />
            <Route path="/admin/users" element={<AdminUsersScreen />} />
            <Route path="/admin/orders" element={<AdminOrdersScreen />} />
            <Route path="/admin/orders/:orderId" element={<AdminOrderDetailScreen />} />
          </Route>
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </Suspense>
    );
  }

  // Customer side
  if (user.role === 'buyer') {
    return (
      <Suspense fallback={<LoadingView />}>
        <Routes>
        <Route element={<CustomerLayout />}>
          <Route path="/" element={<CustomerHomeScreen />} />
          <Route path="/shop/:qrToken" element={<CustomerShopScreen />} />
          <Route path="/cart" element={<CustomerCartScreen />} />
          <Route path="/orders" element={<CustomerOrdersListScreen />} />
          <Route path="/orders/:orderId" element={<CustomerOrderStatusScreen />} />
          <Route path="/expenses" element={<CustomerExpensesScreen />} />
          <Route path="/profile" element={<CustomerProfileScreen />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
      </Suspense>
    );
  }

  // Seller who hasn't created a shop yet.
  if (!shop || shop.is_preview) {
    return <ShopSetupScreen />;
  }

  // Seller side
  return (
    <Suspense fallback={<LoadingView />}>
        <Routes>
      <Route path="/shop/:qrToken" element={<SellerOnCustomerPage />} />
      <Route path="/cart" element={<SellerOnCustomerPage />} />
      {SELLER_PAGES}
      <Route path="*" element={<Navigate to="/orders" replace />} />
    </Routes>
      </Suspense>
  );
}
