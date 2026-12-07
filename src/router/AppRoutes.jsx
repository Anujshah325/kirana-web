import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoadingView from '../components/LoadingView';
import LoadError from '../components/LoadError';
import MainLayout from '../components/MainLayout';
import BuyerMainLayout from '../components/BuyerMainLayout';

import RoleSelectScreen from '../screens/auth/RoleSelectScreen';
import PhoneEntryScreen from '../screens/auth/PhoneEntryScreen';
import OtpVerifyScreen from '../screens/auth/OtpVerifyScreen';
import ShopSetupScreen from '../screens/auth/ShopSetupScreen';
import BannerScanScreen from '../screens/auth/BannerScanScreen';
import BannerReviewScreen from '../screens/auth/BannerReviewScreen';
import StoreOnboardingScreen from '../screens/auth/StoreOnboardingScreen';

import OrdersListScreen from '../screens/orders/OrdersListScreen';
import OrderDetailScreen from '../screens/orders/OrderDetailScreen';
import CatalogListScreen from '../screens/catalog/CatalogListScreen';
import AddProductScreen from '../screens/catalog/AddProductScreen';
import SalesTrackScreen from '../screens/sales/SalesTrackScreen';
import LogSaleScreen from '../screens/sales/LogSaleScreen';
import ProfileScreen from '../screens/profile/ProfileScreen';
import EditShopScreen from '../screens/profile/EditShopScreen';

import ShopCatalogScreen from '../screens/buyer/ShopCatalogScreen';
import CartScreen from '../screens/buyer/CartScreen';
import BuyerHomeScreen from '../screens/buyer/BuyerHomeScreen';
import BuyerOrdersListScreen from '../screens/buyer/BuyerOrdersListScreen';
import BuyerOrderStatusScreen from '../screens/buyer/BuyerOrderStatusScreen';
import ExpenseTrackScreen from '../screens/buyer/ExpenseTrackScreen';
import BuyerProfileScreen from '../screens/buyer/BuyerProfileScreen';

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

  // In Draft Preview mode: let unverified users explore storefront & add catalog items
  if (isPreview && !user) {
    return (
      <Routes>
        <Route path="/shop/:qrToken" element={<ShopCatalogScreen />} />
        <Route path="/cart" element={<CartScreen />} />
        <Route path="/login" element={<PhoneEntryScreen />} />
        <Route path="/phone-entry" element={<PhoneEntryScreen />} />
        <Route path="/verify-otp" element={<OtpVerifyScreen />} />
        <Route element={<MainLayout />}>
          <Route path="/orders" element={<OrdersListScreen />} />
          <Route path="/orders/:orderId" element={<OrderDetailScreen />} />
          <Route path="/catalog" element={<CatalogListScreen />} />
          <Route path="/catalog/add" element={<AddProductScreen />} />
          <Route path="/sales" element={<SalesTrackScreen />} />
          <Route path="/sales/log" element={<LogSaleScreen />} />
          <Route path="/profile" element={<ProfileScreen />} />
          <Route path="/profile/edit-shop" element={<EditShopScreen />} />
          <Route path="*" element={<Navigate to="/catalog" replace />} />
        </Route>
      </Routes>
    );
  }

  // Not logged in and no active preview: Welcome Role Select is the root landing page.
  if (!user) {
    return (
      <Routes>
        <Route path="/" element={<RoleSelectScreen />} />
        <Route path="/seller-onboarding" element={<StoreOnboardingScreen />} />
        <Route path="/shop/:qrToken" element={<ShopCatalogScreen />} />
        <Route path="/cart" element={<CartScreen />} />
        <Route path="/verify-otp" element={<OtpVerifyScreen />} />
        <Route path="/login" element={<PhoneEntryScreen />} />
        <Route path="/phone-entry" element={<PhoneEntryScreen />} />
        <Route path="/scan-banner" element={<BannerScanScreen />} />
        <Route path="/review-banner/:id" element={<BannerReviewScreen />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    );
  }

  // Authenticated as Buyer
  if (user.role === 'buyer') {
    return (
      <Routes>
        <Route path="/shop/:qrToken" element={<ShopCatalogScreen />} />
        <Route path="/cart" element={<CartScreen />} />
        <Route element={<BuyerMainLayout />}>
          <Route path="/buyer/home" element={<BuyerHomeScreen />} />
          <Route path="/buyer/profile" element={<BuyerProfileScreen />} />
          <Route path="/orders" element={<BuyerOrdersListScreen />} />
          <Route path="/orders/:orderId" element={<BuyerOrderStatusScreen />} />
          <Route path="/expenses" element={<ExpenseTrackScreen />} />
          <Route path="*" element={<Navigate to="/buyer/home" replace />} />
        </Route>
      </Routes>
    );
  }

  // Logged in as Seller but hasn't created a shop yet.
  if (!shop || shop.is_preview) {
    return <ShopSetupScreen />;
  }

  // Fully onboarded Seller: main app with the bottom tab bar.
  return (
    <Routes>
      <Route path="/shop/:qrToken" element={<ShopCatalogScreen />} />
      <Route path="/cart" element={<CartScreen />} />
      <Route element={<MainLayout />}>
        <Route path="/orders" element={<OrdersListScreen />} />
        <Route path="/orders/:orderId" element={<OrderDetailScreen />} />
        <Route path="/catalog" element={<CatalogListScreen />} />
        <Route path="/catalog/add" element={<AddProductScreen />} />
        <Route path="/sales" element={<SalesTrackScreen />} />
        <Route path="/sales/log" element={<LogSaleScreen />} />
        <Route path="/profile" element={<ProfileScreen />} />
        <Route path="/profile/edit-shop" element={<EditShopScreen />} />
        <Route path="*" element={<Navigate to="/orders" replace />} />
      </Route>
    </Routes>
  );
}
