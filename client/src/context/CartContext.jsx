import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);
const EMPTY = { items: [], count: 0, subtotal: 0, discount: 0, shipping: 0, total: 0, coupon: null, couponMessage: null };

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState(EMPTY);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    if (!user) return setCart(EMPTY);
    setLoading(true);
    try {
      setCart(await api('/cart'));
    } catch {
      setCart(EMPTY);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // Each action returns the new cart from the server (the cart lives in the DB)
  const add = async (productId, size, qty = 1) => setCart(await api('/cart', { method: 'POST', body: { productId, size, qty } }));
  const update = async (itemId, qty) => setCart(await api(`/cart/${itemId}`, { method: 'PATCH', body: { qty } }));
  const remove = async (itemId) => setCart(await api(`/cart/${itemId}`, { method: 'DELETE' }));
  const applyCoupon = async (code) => setCart(await api('/cart/coupon', { method: 'POST', body: { code } }));
  const removeCoupon = async () => setCart(await api('/cart/coupon/remove', { method: 'DELETE' }));

  return (
    <CartContext.Provider value={{ cart, loading, refresh, add, update, remove, applyCoupon, removeCoupon, setCart }}>
      {children}
    </CartContext.Provider>
  );
}

export const useCart = () => useContext(CartContext);
