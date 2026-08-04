import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import LoadingView from '../components/LoadingView';
import MainLayout from '../components/MainLayout';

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

export default function AppRoutes() {
  const { isLoading, user, shop, isPreview } = useAuth();

  if (isLoading) {
    return <LoadingView />;
  }

  // In Draft Preview mode: let unverified users explore storefront & add catalog items
  if (isPreview && !user) {
    return (
      <Routes>
        <Route path="/login" element={<PhoneEntryScreen />} />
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

  // Not logged in and no active preview: unified onboarding is the default landing page.
  if (!user) {
    return (
      <Routes>
        <Route path="/verify-otp" element={<OtpVerifyScreen />} />
        <Route path="/login" element={<PhoneEntryScreen />} />
        <Route path="/scan-banner" element={<BannerScanScreen />} />
        <Route path="/review-banner/:id" element={<BannerReviewScreen />} />
        <Route path="*" element={<StoreOnboardingScreen />} />
      </Routes>
    );
  }

  // Logged in but hasn't created a shop yet.
  if (!shop || shop.is_preview) {
    return <ShopSetupScreen />;
  }


  // Fully onboarded: main app with the bottom tab bar.
  return (
    <Routes>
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
