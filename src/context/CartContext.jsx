import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [shop, setShop] = useState(null); // the shop currently being browsed/ordered from
  const [items, setItems] = useState([]); // [{ key, requested_name, quantity, product_id, price }]

  const startShoppingAt = useCallback((newShop) => {
    setShop((current) => {
      // Switching to a different shop clears whatever was in the cart
      // — a single order can only belong to one shop.
      if (!current || current.id !== newShop.id) {
        setItems([]);
      }
      return newShop;
    });
  }, []);

  const addItem = useCallback((product) => {
    setItems((prev) => {
      const existing = prev.find((i) => i.product_id === product.id);
      if (existing) {
        return prev.map((i) => (i.product_id === product.id ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [
        ...prev,
        {
          key: product.id,
          requested_name: product.product_name,
          quantity: 1,
          product_id: product.id,
          price: product.price,
        },
      ];
    });
  }, []);

  const addCustomItem = useCallback((name) => {
    setItems((prev) => [
      ...prev,
      { key: `custom-${Date.now()}`, requested_name: name, quantity: 1, product_id: null, price: null },
    ]);
  }, []);

  const updateQuantity = useCallback((key, quantity) => {
    setItems((prev) =>
      quantity <= 0 ? prev.filter((i) => i.key !== key) : prev.map((i) => (i.key === key ? { ...i, quantity } : i))
    );
  }, []);

  const removeItem = useCallback((key) => {
    setItems((prev) => prev.filter((i) => i.key !== key));
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setShop(null);
  }, []);

  const itemCount = useMemo(() => items.reduce((sum, i) => sum + i.quantity, 0), [items]);

  const value = { shop, items, itemCount, startShoppingAt, addItem, addCustomItem, updateQuantity, removeItem, clearCart };

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
