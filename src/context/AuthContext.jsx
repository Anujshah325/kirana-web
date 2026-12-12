import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { saveToken, clearToken, getToken } from '../api/client';
import { getMe } from '../api/auth';
import { getMyShop } from '../api/shops';
import { getErrorMessage } from '../api/errors';

const isAuthFailure = (err) => [401, 403].includes(err?.response?.status);

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [shop, setShop] = useState(null);
  // Set when the server couldn't be reached (offline, restarting...).
  // The token is kept, so the user isn't logged out by a bad network.
  const [connectionError, setConnectionError] = useState('');
  const [draftProspect, setDraftProspect] = useState(() => {
    try {
      const saved = localStorage.getItem('slc_draft_prospect');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const enterDraftPreview = useCallback((prospect) => {
    try {
      localStorage.setItem('slc_draft_prospect', JSON.stringify(prospect));
    } catch {}
    setDraftProspect(prospect);
  }, []);

  const clearDraftPreview = useCallback(() => {
    try {
      localStorage.removeItem('slc_draft_prospect');
    } catch {}
    setDraftProspect(null);
  }, []);

  const bootstrap = useCallback(async () => {
    setIsLoading(true);
    setConnectionError('');
    try {
      const token = getToken();
      if (!token) {
        setUser(null);
        setShop(null);
        return;
      }
      const me = await getMe();
      setUser(me);
      if (me.role !== 'seller') {
        // Customers have no shop: skip a request that would always be refused.
        setShop(null);
        return;
      }
      try {
        const myShop = await getMyShop();
        setShop(myShop);
      } catch (err) {
        // 404 just means this seller hasn't created a shop yet —
        // AppRoutes will route them to the setup screen. Buyers get a
        // 403 here, which also just means "no shop".
        if (err?.response?.status === 404 || err?.response?.status === 403) {
          setShop(null);
        } else {
          throw err;
        }
      }
    } catch (err) {
      if (isAuthFailure(err)) {
        // Token expired/invalid — treat as logged out.
        clearToken();
        setUser(null);
        setShop(null);
      } else {
        setConnectionError(getErrorMessage(err, 'Could not reach the server.'));
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

  // Retry automatically when the device comes back online.
  useEffect(() => {
    if (!connectionError) return undefined;
    window.addEventListener('online', bootstrap);
    return () => window.removeEventListener('online', bootstrap);
  }, [connectionError, bootstrap]);

  useEffect(() => {
    const handleForcedLogout = () => {
      setUser(null);
      setShop(null);
    };
    window.addEventListener('auth:logout', handleForcedLogout);
    return () => window.removeEventListener('auth:logout', handleForcedLogout);
  }, []);

  const login = useCallback(
    async (accessToken) => {
      saveToken(accessToken);
      await bootstrap();
    },
    [bootstrap]
  );

  const logout = useCallback(() => {
    clearToken();
    setUser(null);
    setShop(null);
    clearDraftPreview();
  }, [clearDraftPreview]);

  const refreshShop = useCallback(async () => {
    try {
      const myShop = await getMyShop();
      setShop(myShop);
    } catch (err) {
      // Only a 404 means "no shop"; don't send a seller back to shop
      // setup because of a network blip.
      if (err?.response?.status === 404) setShop(null);
    }
  }, []);

  const effectiveShop = user
    ? shop
    : draftProspect
    ? {
        id: draftProspect.id,
        prospect_id: draftProspect.id,
        shop_name: draftProspect.shop_name || 'My Preview Shop',
        address: draftProspect.address || 'Location address',
        gst_number: draftProspect.gst_number,
        banner_image_url: draftProspect.banner_image_url,
        payment_qr_url: draftProspect.payment_qr_url,
        is_preview: true,
        qr_token: null,
      }
    : null;

  const isPreview = !user && !!draftProspect;

  // Re-fetch the profile without flipping isLoading: that swaps the whole
  // app for the loading screen and remounts the current screen (losing,
  // e.g., the profile screen's "Saved" message).
  const refreshUser = useCallback(async () => {
    const me = await getMe();
    setUser(me);
    return me;
  }, []);

  const value = {
    isLoading,
    connectionError,
    user,
    shop: effectiveShop,
    realShop: shop,
    isPreview,
    draftProspect,
    enterDraftPreview,
    clearDraftPreview,
    login,
    logout,
    refreshShop,
    refreshUser,
    retry: bootstrap,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}


export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
