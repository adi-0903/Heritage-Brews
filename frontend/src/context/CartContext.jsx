import { createContext, useContext, useState, useCallback, useMemo, useEffect, useRef } from 'react';
import { useAuth } from './AuthContext';

export const CartContext = createContext();

const CART_STORAGE_KEY = 'hb_cart_items_v1';
const CART_OWNER_KEY = 'hb_cart_owner_v1';

function getItemKey(item) {
  if (item.cartKey) return item.cartKey;
  const type = item.type || 'product';
  return `${type}_${item.id}`;
}

function loadStoredCart() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => ({
      ...item,
      cartKey: getItemKey(item),
      price: Number(item.price) || 0,
      qty: Math.max(1, parseInt(item.qty, 10) || 1),
    }));
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const { user } = useAuth();
  const [items, setItems] = useState(loadStoredCart);
  const [isOpen, setIsOpen] = useState(false);
  const prevUserIdRef = useRef(user?.id ?? null);

  useEffect(() => {
    const currentUserId = user?.id ?? null;
    let storedOwner = null;
    try {
      storedOwner = localStorage.getItem(CART_OWNER_KEY);
    } catch {
      storedOwner = null;
    }

    const switchedLoggedOut = prevUserIdRef.current !== null && currentUserId === null;
    const switchedAccount =
      currentUserId !== null && storedOwner && String(storedOwner) !== String(currentUserId);

    if (switchedLoggedOut || switchedAccount) {
      setItems([]);
      try {
        localStorage.removeItem(CART_STORAGE_KEY);
        localStorage.removeItem(CART_OWNER_KEY);
      } catch {
        // Ignore storage errors
      }
    }

    if (currentUserId !== null) {
      try {
        localStorage.setItem(CART_OWNER_KEY, String(currentUserId));
      } catch {
        // Ignore storage errors
      }
    }
    prevUserIdRef.current = currentUserId;
  }, [user?.id]);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  const activeMembership = user?.profile?.active_membership;
  const discountRate = activeMembership?.discount_percentage
    ? parseFloat(activeMembership.discount_percentage) / 100
    : 0;

  const addItem = useCallback((item) => {
    const cartKey = getItemKey(item);
    const normalized = {
      ...item,
      cartKey,
      type: item.type || 'product',
      price: Number(item.price) || 0,
    };

    setItems((prev) => {
      const cap = typeof item.stock_quantity === 'number' ? item.stock_quantity : Infinity;
      const existing = prev.find((i) => i.cartKey === cartKey);
      if (existing) {
        if (normalized.type === 'membership') return prev;
        if (cap <= 0) return prev.filter((i) => i.cartKey !== cartKey);
        return prev.map((i) =>
          i.cartKey === cartKey ? { ...i, qty: Math.min(cap, i.qty + 1) } : i
        );
      }
      if (cap <= 0) return prev;
      return [...prev, { ...normalized, qty: 1 }];
    });
  }, []);

  const removeItem = useCallback((keyOrId) => {
    setItems((prev) => prev.filter((i) => i.cartKey !== keyOrId && i.id !== keyOrId));
  }, []);

  const updateQty = useCallback((keyOrId, qty) => {
    if (qty <= 0) {
      setItems((prev) => prev.filter((i) => i.cartKey !== keyOrId && i.id !== keyOrId));
    } else {
      setItems((prev) =>
        prev.flatMap((i) => {
          if (i.cartKey !== keyOrId && i.id !== keyOrId) return [i];
          if (i.type === 'membership') return [{ ...i, qty: 1 }];
          const cap = typeof i.stock_quantity === 'number' ? i.stock_quantity : Infinity;
          if (cap <= 0) return [];
          return [{ ...i, qty: Math.max(1, Math.min(cap, qty)) }];
        })
      );
    }
  }, []);

  const clearCart = useCallback(() => setItems([]), []);
  const toggleCart = useCallback(() => setIsOpen((prev) => !prev), []);

  const { totalItems, rawTotal, totalPrice, savings } = useMemo(() => {
    const count = items.reduce((sum, i) => sum + i.qty, 0);
    const raw = items.reduce((sum, i) => sum + i.price * i.qty, 0);
    const discounted = items.reduce((sum, i) => {
      const unitPrice = i.type === 'membership' ? i.price : i.price * (1 - discountRate);
      return sum + unitPrice * i.qty;
    }, 0);
    const roundedDiscounted = Math.round(discounted * 100) / 100;
    return {
      totalItems: count,
      rawTotal: raw,
      totalPrice: roundedDiscounted,
      savings: Math.round((raw - roundedDiscounted) * 100) / 100,
    };
  }, [items, discountRate]);

  const value = useMemo(
    () => ({
      items,
      isOpen,
      addItem,
      removeItem,
      updateQty,
      clearCart,
      toggleCart,
      setIsOpen,
      totalItems,
      totalPrice,
      rawTotal,
      savings,
      discountRate,
    }),
    [
      items,
      isOpen,
      addItem,
      removeItem,
      updateQty,
      clearCart,
      toggleCart,
      totalItems,
      totalPrice,
      rawTotal,
      savings,
      discountRate,
    ]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
