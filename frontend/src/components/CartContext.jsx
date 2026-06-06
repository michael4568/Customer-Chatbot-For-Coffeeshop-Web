import React, { createContext, useContext, useState, useCallback } from 'react';

const CartContext = createContext(undefined);

export function CartProvider({ children }) {
  const [cartItems, setCartItems] = useState({});

  const addToCart = useCallback((itemKey, quantity) => {
    setCartItems((prev) => ({
      ...prev,
      [itemKey]: (prev[itemKey] || 0) + quantity,
    }));
  }, []);

  const setQuantityCart = useCallback((itemKey, delta) => {
    setCartItems((prev) => {
      const newQty = Math.max((prev[itemKey] || 0) + delta, 0);
      const updated = { ...prev };
      if (newQty === 0) {
        delete updated[itemKey];
      } else {
        updated[itemKey] = newQty;
      }
      return updated;
    });
  }, []);

  const emptyCart = useCallback(() => {
    setCartItems({});
  }, []);

  const getCartCount = useCallback(() => {
    return Object.values(cartItems).reduce((sum, qty) => sum + qty, 0);
  }, [cartItems]);

  return (
    <CartContext.Provider value={{ cartItems, addToCart, setQuantityCart, emptyCart, getCartCount }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
