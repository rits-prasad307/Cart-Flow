import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import toast from 'react-hot-toast';
import { cartApi } from '../services/endpoints';
import { guestCartStorage } from '../utils/storage';
import { getApiErrorMessage } from '../utils/format';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

const EMPTY_CART = {
  items: [],
  itemCount: 0,
  issues: [],
  appliedCoupon: null,
  couponCode: null,
  couponError: null,
  pricing: {
    currency: 'INR',
    currencySymbol: '₹',
    subtotal: 0,
    discountAmount: 0,
    shippingAmount: 0,
    taxRatePercent: 12,
    taxAmount: 0,
    totalAmount: 0,
    freeShippingThreshold: 499,
    amountToFreeShipping: 499,
  },
};

export function CartProvider({ children }) {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [cart, setCart] = useState(EMPTY_CART);
  const [loading, setLoading] = useState(true);
  const [mutating, setMutating] = useState(false);
  const syncedRef = useRef(false);

  const loadGuestCart = useCallback(async (shippingMethod = 'standard') => {
    const stored = guestCartStorage.get();
    if (!stored.items || stored.items.length === 0) {
      setCart(EMPTY_CART);
      setLoading(false);
      return;
    }
    try {
      const res = await cartApi.preview({
        items: stored.items,
        couponCode: stored.couponCode,
        shippingMethod,
      });
      setCart(res.data.data);
    } catch {
      setCart(EMPTY_CART);
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshCart = useCallback(
    async (shippingMethod = 'standard') => {
      if (!isAuthenticated) {
        await loadGuestCart(shippingMethod);
        return;
      }
      try {
        const res = await cartApi.get(shippingMethod);
        setCart(res.data.data);
      } catch {
        setCart(EMPTY_CART);
      } finally {
        setLoading(false);
      }
    },
    [isAuthenticated, loadGuestCart]
  );

  // Sync guest cart seamlessly when user logs in
  useEffect(() => {
    if (authLoading) return;

    if (isAuthenticated) {
      const guestData = guestCartStorage.get();
      if (!syncedRef.current && guestData.items && guestData.items.length > 0) {
        syncedRef.current = true;
        setLoading(true);
        cartApi
          .sync(guestData.items)
          .then(async (res) => {
            guestCartStorage.clear();
            setCart(res.data.data);
            if (guestData.couponCode) {
              try {
                const cRes = await cartApi.applyCoupon(guestData.couponCode);
                setCart(cRes.data.data);
              } catch {
                // Coupon may no longer meet criteria
              }
            }
            toast.success('Your shopping bag has been synchronized.');
          })
          .catch(() => refreshCart())
          .finally(() => setLoading(false));
      } else {
        syncedRef.current = true;
        refreshCart();
      }
    } else {
      syncedRef.current = false;
      loadGuestCart();
    }
  }, [isAuthenticated, authLoading, refreshCart, loadGuestCart]);

  const addItem = useCallback(
    async ({ productId, variantId = null, quantity = 1 }) => {
      setMutating(true);
      try {
        if (isAuthenticated) {
          const res = await cartApi.addItem({ productId, variantId, quantity });
          setCart(res.data.data);
          toast.success(res.data.message || 'Added to your bag.');
          return true;
        }
        // Guest cart: validate server-side via preview endpoint
        const stored = guestCartStorage.get();
        const items = [...(stored.items || [])];
        const idx = items.findIndex(
          (i) => i.productId === productId && (i.variantId || null) === (variantId || null)
        );
        if (idx >= 0) {
          items[idx] = { ...items[idx], quantity: items[idx].quantity + quantity };
        } else {
          items.push({ productId, variantId, quantity });
        }

        const res = await cartApi.preview({ items, couponCode: stored.couponCode });
        const target = res.data.data.items.find(
          (i) => i.productId === productId && (i.variantId || null) === (variantId || null)
        );
        if (!target || !target.inStock) {
          toast.error('This product is currently out of stock.');
          return false;
        }
        if (target.insufficientStock) {
          toast.error(`Only ${target.availableStock} unit(s) available in stock.`);
          return false;
        }
        guestCartStorage.set({ items, couponCode: stored.couponCode });
        setCart(res.data.data);
        toast.success(`${target.name} added to your bag.`);
        return true;
      } catch (err) {
        toast.error(getApiErrorMessage(err, 'Could not add item to bag.'));
        return false;
      } finally {
        setMutating(false);
      }
    },
    [isAuthenticated]
  );

  const updateItemQuantity = useCallback(
    async (item, quantity) => {
      if (quantity < 1) return;
      setMutating(true);
      try {
        if (isAuthenticated && item._id) {
          const res = await cartApi.updateItem(item._id, quantity);
          setCart(res.data.data);
        } else {
          const stored = guestCartStorage.get();
          const items = (stored.items || []).map((i) =>
            i.productId === item.productId && (i.variantId || null) === (item.variantId || null)
              ? { ...i, quantity }
              : i
          );
          const res = await cartApi.preview({ items, couponCode: stored.couponCode });
          guestCartStorage.set({ items, couponCode: stored.couponCode });
          setCart(res.data.data);
        }
      } catch (err) {
        toast.error(getApiErrorMessage(err, 'Could not update quantity.'));
      } finally {
        setMutating(false);
      }
    },
    [isAuthenticated]
  );

  const removeItem = useCallback(
    async (item) => {
      setMutating(true);
      try {
        if (isAuthenticated && item._id) {
          const res = await cartApi.removeItem(item._id);
          setCart(res.data.data);
          toast.success('Item removed from bag.');
        } else {
          const stored = guestCartStorage.get();
          const items = (stored.items || []).filter(
            (i) =>
              !(i.productId === item.productId && (i.variantId || null) === (item.variantId || null))
          );
          guestCartStorage.set({ items, couponCode: stored.couponCode });
          if (items.length === 0) {
            setCart(EMPTY_CART);
          } else {
            const res = await cartApi.preview({ items, couponCode: stored.couponCode });
            setCart(res.data.data);
          }
          toast.success('Item removed from bag.');
        }
      } catch (err) {
        toast.error(getApiErrorMessage(err, 'Could not remove item.'));
      } finally {
        setMutating(false);
      }
    },
    [isAuthenticated]
  );

  const clearCart = useCallback(async () => {
    setMutating(true);
    try {
      if (isAuthenticated) {
        const res = await cartApi.clear();
        setCart(res.data.data);
      } else {
        guestCartStorage.clear();
        setCart(EMPTY_CART);
      }
      toast.success('Shopping bag cleared.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setMutating(false);
    }
  }, [isAuthenticated]);

  const applyCoupon = useCallback(
    async (code) => {
      setMutating(true);
      try {
        if (isAuthenticated) {
          const res = await cartApi.applyCoupon(code);
          setCart(res.data.data);
          toast.success(res.data.message || 'Coupon applied.');
          return { ok: true };
        }
        const stored = guestCartStorage.get();
        const res = await cartApi.preview({ items: stored.items || [], couponCode: code });
        if (res.data.data.couponError) {
          toast.error(res.data.data.couponError);
          return { ok: false, error: res.data.data.couponError };
        }
        guestCartStorage.set({ items: stored.items || [], couponCode: code.toUpperCase() });
        setCart(res.data.data);
        toast.success(`Coupon "${code.toUpperCase()}" applied.`);
        return { ok: true };
      } catch (err) {
        const msg = getApiErrorMessage(err, 'Coupon could not be applied.');
        toast.error(msg);
        return { ok: false, error: msg };
      } finally {
        setMutating(false);
      }
    },
    [isAuthenticated]
  );

  const removeCoupon = useCallback(async () => {
    setMutating(true);
    try {
      if (isAuthenticated) {
        const res = await cartApi.removeCoupon();
        setCart(res.data.data);
      } else {
        const stored = guestCartStorage.get();
        guestCartStorage.set({ items: stored.items || [], couponCode: null });
        const res = await cartApi.preview({ items: stored.items || [], couponCode: null });
        setCart(res.data.data);
      }
      toast.success('Coupon removed.');
    } catch (err) {
      toast.error(getApiErrorMessage(err));
    } finally {
      setMutating(false);
    }
  }, [isAuthenticated]);

  return (
    <CartContext.Provider
      value={{
        cart,
        loading,
        mutating,
        refreshCart,
        addItem,
        updateItemQuantity,
        removeItem,
        clearCart,
        applyCoupon,
        removeCoupon,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used inside CartProvider');
  return ctx;
}
