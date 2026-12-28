import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import toast from 'react-hot-toast';
import { wishlistApi } from '../services/endpoints';
import { guestWishlistStorage } from '../utils/storage';
import { useAuth } from './AuthContext';

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const syncedRef = useRef(false);

  useEffect(() => {
    if (authLoading) return;
    if (isAuthenticated) {
      const guest = guestWishlistStorage.get();
      setLoading(true);
      if (!syncedRef.current && guest.length > 0) {
        syncedRef.current = true;
        wishlistApi
          .sync(guest.map((g) => g._id))
          .then((res) => {
            guestWishlistStorage.clear();
            setItems(res.data?.data?.items || []);
          })
          .catch(() => {})
          .finally(() => setLoading(false));
      } else {
        syncedRef.current = true;
        wishlistApi
          .get()
          .then((res) => setItems(res.data?.data?.items || []))
          .catch(() => setItems([]))
          .finally(() => setLoading(false));
      }
    } else {
      syncedRef.current = false;
      setItems(guestWishlistStorage.get());
    }
  }, [isAuthenticated, authLoading]);

  const isInWishlist = useCallback(
    (productId) => items.some((item) => String(item._id) === String(productId)),
    [items]
  );

  const toggleWishlist = useCallback(
    async (product) => {
      const exists = isInWishlist(product._id);
      if (isAuthenticated) {
        try {
          if (exists) {
            const res = await wishlistApi.remove(product._id);
            setItems(res.data?.data?.items || []);
            toast.success('Removed from wishlist.');
          } else {
            const res = await wishlistApi.add(product._id);
            setItems(res.data?.data?.items || []);
            toast.success('Saved to your wishlist.');
          }
        } catch {
          toast.error('Could not update wishlist.');
        }
      } else {
        const next = exists
          ? items.filter((i) => String(i._id) !== String(product._id))
          : [product, ...items];
        setItems(next);
        guestWishlistStorage.set(next);
        toast.success(exists ? 'Removed from wishlist.' : 'Saved to your wishlist.');
      }
    },
    [isAuthenticated, isInWishlist, items]
  );

  return (
    <WishlistContext.Provider
      value={{
        items,
        count: items.length,
        loading,
        isInWishlist,
        toggleWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  const ctx = useContext(WishlistContext);
  if (!ctx) throw new Error('useWishlist must be used inside WishlistProvider');
  return ctx;
}
