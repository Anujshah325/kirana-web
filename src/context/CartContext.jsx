import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from './AuthContext';

const STORAGE_KEY = 'buyer_cart';
const CartContext = createContext(null);
// The backend accepts at most 100 lines per order and 10,000 of each.
export const MAX_CART_LINES = 100;
const MAX_QTY = 10000;

function cleanItem(i) {
  if (!i || typeof i !== 'object') return null;
  const name = typeof i.requested_name === 'string' ? i.requested_name.trim().slice(0, 200) : '';
  const quantity = Math.min(Math.floor(Number(i.quantity)), MAX_QTY);
  if (!name || !Number.isFinite(quantity) || quantity < 1) return null;
  const price = Number.isFinite(Number(i.price)) && i.price !== null ? Number(i.price) : null;
  return { key: String(i.key || `restored-${Math.random().toString(36).slice(2)}`), requested_name: name, quantity, product_id: i.product_id || null, price };
}

function loadSaved() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    // A cart saved by an older version (or edited by hand) is cleaned
    // rather than trusted: bad rows would make the order request fail.
    if (saved && Array.isArray(saved.items) && saved.shop && saved.shop.id) {
      const items = saved.items.map(cleanItem).filter(Boolean).slice(0, MAX_CART_LINES);
      return { shop: saved.shop, items, ownerId: saved.ownerId || null };
    }
  } catch {
    // ignore a corrupt saved cart
  }
  return { shop: null, items: [], ownerId: null };
}

// One cart for one shop at a time (an order belongs to a single shop).
// Saved to localStorage so a reload or a trip through login keeps it.
// Item: { key, requested_name, quantity, product_id | null, price | null }
export function CartProvider({ children }) {
  const [state, setState] = useState(loadSaved);
  const { user } = useAuth();
  const userId = user?.id || null;

  // The cart belongs to whoever is logged in. On a shared phone, the next
  // person to log in must not see (or order) the previous person's cart.
  useEffect(() => {
    if (!userId) return;
    setState((cur) => {
      if (cur.ownerId === userId) return cur;
      if (cur.ownerId && cur.ownerId !== userId) return { shop: null, items: [], ownerId: userId };
      return { ...cur, ownerId: userId }; // cart from before login: it's theirs
    });
  }, [userId]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // storage full/blocked: the cart still works for this session
    }
  }, [state]);

  // Visiting a shop never throws away a cart built at ANOTHER shop: it
  // only takes over an empty cart (or refreshes the same shop's details).
  // Replacing a non-empty cart is an explicit step: switchShop().
  const startShoppingAt = useCallback((shop) => {
    setState((cur) => {
      if (cur.shop && cur.shop.id === shop.id) return { ...cur, shop };
      return cur.items.length === 0 ? { ...cur, shop, items: [] } : cur;
    });
  }, []);

  const switchShop = useCallback((shop) => setState((cur) => ({ shop, items: [], ownerId: cur.ownerId })), []);

  const addProduct = useCallback((product) => {
    setState((cur) => {
      const existing = cur.items.find((i) => i.product_id === product.id);
      if (!existing && cur.items.length >= MAX_CART_LINES) return cur;
      const items = existing
        ? cur.items.map((i) => (i.product_id === product.id ? { ...i, quantity: Math.min(i.quantity + 1, MAX_QTY) } : i))
        : [
            ...cur.items,
            { key: product.id, requested_name: product.product_name, quantity: 1, product_id: product.id, price: product.price },
          ];
      return { ...cur, items };
    });
  }, []);

  const addCustomItem = useCallback((name, quantity = 1) => {
    const trimmed = name.trim().slice(0, 200);
    if (!trimmed) return;
    setState((cur) => {
      if (cur.items.length >= MAX_CART_LINES) return cur;
      // The same typed item twice just bumps its quantity.
      const same = cur.items.find((i) => !i.product_id && i.requested_name.toLowerCase() === trimmed.toLowerCase());
      if (same) {
        return { ...cur, items: cur.items.map((i) => (i === same ? { ...i, quantity: Math.min(i.quantity + quantity, MAX_QTY) } : i)) };
      }
      return {
        ...cur,
        items: [
          ...cur.items,
          { key: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, requested_name: trimmed, quantity, product_id: null, price: null },
        ],
      };
    });
  }, []);

  const setQuantity = useCallback((key, quantity) => {
    setState((cur) => ({
      ...cur,
      items:
        quantity <= 0
          ? cur.items.filter((i) => i.key !== key)
          : cur.items.map((i) => (i.key === key ? { ...i, quantity: Math.min(quantity, MAX_QTY) } : i)),
    }));
  }, []);

  const clearCart = useCallback(() => setState((cur) => ({ shop: null, items: [], ownerId: cur.ownerId })), []);

  const value = useMemo(() => {
    const itemCount = state.items.reduce((sum, i) => sum + i.quantity, 0);
    const knownTotal = state.items.reduce((sum, i) => sum + (i.price != null ? i.price * i.quantity : 0), 0);
    const hasUnpriced = state.items.some((i) => i.price == null);
    const isFull = state.items.length >= MAX_CART_LINES;
    return { ...state, itemCount, knownTotal, hasUnpriced, isFull, startShoppingAt, switchShop, addProduct, addCustomItem, setQuantity, clearCart };
  }, [state, startShoppingAt, switchShop, addProduct, addCustomItem, setQuantity, clearCart]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

// eslint-disable-next-line react/only-export-components
export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
