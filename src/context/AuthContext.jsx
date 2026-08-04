import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { saveToken, clearToken, getToken } from '../api/client';
import { getMe } from '../api/auth';
import { getMyShop } from '../api/shops';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState(null);
  const [shop, setShop] = useState(null);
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
    try {
      const token = getToken();
      if (!token) {
        setUser(null);
        setShop(null);
        return;
      }
      const me = await getMe();
      setUser(me);
      try {
        const myShop = await getMyShop();
        setShop(myShop);
      } catch (err) {
        // 404 just means this seller hasn't created a shop yet —
        // AppRoutes will route them to the setup screen.
        setShop(null);
      }
    } catch (err) {
      // Token missing/expired/invalid — treat as logged out.
      clearToken();
      setUser(null);
      setShop(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    bootstrap();
  }, [bootstrap]);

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
      setShop(null);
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

  const value = {
    isLoading,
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
    refreshUser: bootstrap,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}


export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
