import React from 'react';
import { AuthProvider } from './context/AuthContext';
import AppRoutes from './router/AppRoutes';
import ErrorBoundary from './components/ErrorBoundary';
import OfflineBanner from './components/OfflineBanner';

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <OfflineBanner />
        <AppRoutes />
      </AuthProvider>
    </ErrorBoundary>
  );
}
