import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from './AuthContext.jsx';
import { fetchProducts } from '../services/productService.js';
import {
  addServerCartItem,
  clearServerCart,
  mergeServerCart,
  removeServerCartItem,
  updateServerCartItem,
} from '../services/cartService.js';
import {
  mergeServerWishlist,
  removeServerWishlistItem,
  toggleServerWishlistItem,
} from '../services/wishlistService.js';
import {
  calculateCartSummary,
  getCartStorageKey,
  getWishlistStorageKey,
  readJsonArray,
  writeJsonArray,
} from '../utils/cartStorage.js';

const StoreContext = createContext(null);
const getStorage = () => (typeof window !== 'undefined' ? window.localStorage : null);

export function StoreProvider({ children }) {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const activeUserId = user?.id || null;
  const prevUserIdRef = useRef(null);
  const hydratedRef = useRef(false);

  // Lightweight live catalog cache (loaded from MongoDB API for guest cart/wishlist rendering)
  const [catalog, setCatalog] = useState([]);
  const [guestCart, setGuestCart] = useState(() => readJsonArray(getStorage(), getCartStorageKey(null)) || []);
  const [guestWishlist, setGuestWishlist] = useState(() => readJsonArray(getStorage(), getWishlistStorageKey(null)) || []);

  // Server-authoritative cart & wishlist for signed-in customers
  const [serverCartItems, setServerCartItems] = useState([]);
  const [serverWishlistItems, setServerWishlistItems] = useState([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [toast, setToast] = useState({ message: '', type: 'info' });
  const [isSwitchingAccount, setIsSwitchingAccount] = useState(false);

  const showToast = useCallback((message, type = 'info') => {
    setToast({ message, type });
    window.clearTimeout(window.__aarohiToastTimer);
    window.__aarohiToastTimer = window.setTimeout(
      () => setToast({ message: '', type: 'info' }),
      2800
    );
  }, []);

  // Load live product metadata once from MongoDB for guest cart/wishlist resolution
  const refreshCatalog = useCallback(async () => {
    try {
      const res = await fetchProducts({ page: 1, pageSize: 100 });
      setCatalog(res.items || []);
    } catch {
      // Pages show their own API errors; catalog cache silently stays as-is
    }
  }, []);

  useEffect(() => {
    refreshCatalog();
  }, [refreshCatalog]);

  // Persist guest cart & wishlist locally
  useEffect(() => {
    if (!isAuthenticated) {
      writeJsonArray(getStorage(), getCartStorageKey(null), guestCart);
    }
  }, [guestCart, isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) {
      writeJsonArray(getStorage(), getWishlistStorageKey(null), guestWishlist);
    }
  }, [guestWishlist, isAuthenticated]);

  // Synchronize with MongoDB on login / restore session / logout
  useEffect(() => {
    if (authLoading) return;
    const prevUserId = prevUserIdRef.current;

    if (hydratedRef.current && prevUserId === activeUserId) return;

    let cancelled = false;

    const sync = async () => {
      if (activeUserId) {
        setIsSwitchingAccount(true);
        try {
          const storage = getStorage();
          const pendingGuestCart =
            prevUserId === null ? readJsonArray(storage, getCartStorageKey(null)) || [] : [];
          const pendingGuestWish =
            prevUserId === null ? readJsonArray(storage, getWishlistStorageKey(null)) || [] : [];

          const [mergedCart, mergedWish] = await Promise.all([
            mergeServerCart(pendingGuestCart),
            mergeServerWishlist(pendingGuestWish),
          ]);

          if (cancelled) return;
          setServerCartItems(mergedCart?.items || []);
          setServerWishlistItems(mergedWish?.items || []);

          if (pendingGuestCart.length > 0 || pendingGuestWish.length > 0) {
            writeJsonArray(storage, getCartStorageKey(null), []);
            writeJsonArray(storage, getWishlistStorageKey(null), []);
            setGuestCart([]);
            setGuestWishlist([]);
            showToast('Your guest bag and wishlist were synced to your account.', 'success');
          }
        } catch {
          if (!cancelled) {
            showToast('Could not sync account cart right now.', 'error');
          }
        } finally {
          if (!cancelled) setIsSwitchingAccount(false);
        }
      } else {
        // Logout or guest mode: restore guest bucket from localStorage without touching DB data
        setServerCartItems([]);
        setServerWishlistItems([]);
        setGuestCart(readJsonArray(getStorage(), getCartStorageKey(null)) || []);
        setGuestWishlist(readJsonArray(getStorage(), getWishlistStorageKey(null)) || []);
      }

      prevUserIdRef.current = activeUserId;
      hydratedRef.current = true;
    };

    sync();

    return () => {
      cancelled = true;
    };
  }, [activeUserId, authLoading, showToast]);

  const productMap = useMemo(
    () => new Map(catalog.map((p) => [p.id, p])),
    [catalog]
  );

  const registerProduct = useCallback((product) => {
    if (!product?.id) return;
    setCatalog((prev) =>
      prev.some((p) => p.id === product.id)
        ? prev.map((p) => (p.id === product.id ? product : p))
        : [...prev, product]
    );
  }, []);

  const addToCart = useCallback(
    async (productId, quantity = 1, productSnapshot = null) => {
      if (productSnapshot) registerProduct(productSnapshot);
      const safeQty = Math.max(1, Math.floor(Number(quantity) || 1));

      if (isAuthenticated) {
        try {
          const res = await addServerCartItem(productId, safeQty);
          setServerCartItems(res.cart?.items || []);
          showToast(res.message || 'Added to your bag.', res.capped ? 'info' : 'success');
          return { ok: true, capped: Boolean(res.capped) };
        } catch (err) {
          const msg = err.response?.data?.message || 'Could not add product to bag.';
          showToast(msg, 'error');
          return { ok: false, message: msg };
        }
      }

      const product = productSnapshot || productMap.get(productId);
      if (!product) {
        showToast('Product details are still loading. Please try again.', 'error');
        return { ok: false };
      }
      if (product.stock <= 0) {
        showToast(`"${product.name}" is currently out of stock.`, 'error');
        return { ok: false };
      }

      let outcome = { ok: true, capped: false, message: `Added "${product.name}" to your bag.` };
      setGuestCart((prev) => {
        const existing = prev.find((i) => i.productId === productId);
        if (existing) {
          if (existing.quantity >= product.stock) {
            outcome = {
              ok: false,
              capped: true,
              message: `Only ${product.stock} available for "${product.name}".`,
            };
            return prev;
          }
          const nextQty = Math.min(product.stock, existing.quantity + safeQty);
          if (existing.quantity + safeQty > product.stock) {
            outcome = {
              ok: true,
              capped: true,
              message: `Quantity adjusted to available stock (${product.stock}).`,
            };
          }
          return prev.map((i) => (i.productId === productId ? { ...i, quantity: nextQty } : i));
        }
        return [...prev, { productId, quantity: Math.min(product.stock, safeQty) }];
      });

      showToast(outcome.message, outcome.ok ? (outcome.capped ? 'info' : 'success') : 'error');
      return outcome;
    },
    [isAuthenticated, productMap, registerProduct, showToast]
  );

  const updateQuantity = useCallback(
    async (productId, delta) => {
      if (isAuthenticated) {
        const current = serverCartItems.find((i) => i.id === productId);
        if (!current) return;
        const target = current.quantity + delta;
        try {
          const res = await updateServerCartItem(productId, target);
          setServerCartItems(res.cart?.items || []);
          if (res.capped) showToast(res.message, 'info');
        } catch (err) {
          showToast(err.response?.data?.message || 'Could not update quantity.', 'error');
        }
        return;
      }

      const product = productMap.get(productId);
      if (!product || product.stock <= 0) {
        setGuestCart((prev) => prev.filter((i) => i.productId !== productId));
        return;
      }
      setGuestCart((prev) =>
        prev
          .map((i) => {
            if (i.productId !== productId) return i;
            const target = i.quantity + delta;
            if (target > product.stock) {
              showToast(`Only ${product.stock} unit(s) available.`, 'info');
              return { ...i, quantity: product.stock };
            }
            return { ...i, quantity: target };
          })
          .filter((i) => i.quantity > 0)
      );
    },
    [isAuthenticated, serverCartItems, productMap, showToast]
  );

  const removeFromCart = useCallback(
    async (productId) => {
      if (isAuthenticated) {
        try {
          const res = await removeServerCartItem(productId);
          setServerCartItems(res.cart?.items || []);
          showToast('Item removed from your bag.', 'info');
        } catch {
          showToast('Could not remove item.', 'error');
        }
        return;
      }
      setGuestCart((prev) => prev.filter((i) => i.productId !== productId));
      showToast('Item removed from your bag.', 'info');
    },
    [isAuthenticated, showToast]
  );

  const clearCart = useCallback(async () => {
    if (isAuthenticated) {
      try {
        await clearServerCart();
        setServerCartItems([]);
      } catch {
        setServerCartItems([]);
      }
      showToast('Your shopping bag has been cleared.', 'info');
      return;
    }
    setGuestCart([]);
    showToast('Your shopping bag has been cleared.', 'info');
  }, [isAuthenticated, showToast]);

  const toggleWishlist = useCallback(
    async (productId, productSnapshot = null) => {
      if (productSnapshot) registerProduct(productSnapshot);

      if (isAuthenticated) {
        try {
          const res = await toggleServerWishlistItem(productId);
          setServerWishlistItems(res.wishlist?.items || []);
          showToast(res.message, res.wishlisted ? 'success' : 'info');
          return { ok: true, wishlisted: res.wishlisted };
        } catch (err) {
          showToast(err.response?.data?.message || 'Could not update wishlist.', 'error');
          return { ok: false };
        }
      }

      const product = productSnapshot || productMap.get(productId);
      let wishlisted = false;
      setGuestWishlist((prev) => {
        const exists = prev.includes(productId);
        wishlisted = !exists;
        return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
      });
      if (product) {
        showToast(
          wishlisted
            ? `Saved "${product.name}" to your wishlist.`
            : `Removed "${product.name}" from your wishlist.`,
          wishlisted ? 'success' : 'info'
        );
      }
      return { ok: true, wishlisted };
    },
    [isAuthenticated, productMap, registerProduct, showToast]
  );

  const removeFromWishlist = useCallback(
    async (productId) => {
      if (isAuthenticated) {
        try {
          const res = await removeServerWishlistItem(productId);
          setServerWishlistItems(res.wishlist?.items || []);
          showToast('Removed from wishlist.', 'info');
        } catch {
          showToast('Could not remove wishlist item.', 'error');
        }
        return;
      }
      setGuestWishlist((prev) => prev.filter((id) => id !== productId));
      showToast('Removed from wishlist.', 'info');
    },
    [isAuthenticated, showToast]
  );

  const moveWishlistToCart = useCallback(
    async (productId) => {
      const res = await addToCart(productId, 1);
      if (res.ok) {
        await removeFromWishlist(productId);
      }
      return res;
    },
    [addToCart, removeFromWishlist]
  );

  const cartItems = useMemo(() => {
    if (isAuthenticated) return serverCartItems;
    return guestCart
      .map((entry) => {
        const p = productMap.get(entry.productId);
        if (!p || p.stock <= 0) return null;
        return { ...p, productId: p.id, quantity: Math.min(p.stock, entry.quantity) };
      })
      .filter(Boolean);
  }, [isAuthenticated, serverCartItems, guestCart, productMap]);

  const wishlistItems = useMemo(() => {
    if (isAuthenticated) return serverWishlistItems;
    return guestWishlist.map((id) => productMap.get(id)).filter(Boolean);
  }, [isAuthenticated, serverWishlistItems, guestWishlist, productMap]);

  const wishlist = useMemo(() => wishlistItems.map((p) => p.id), [wishlistItems]);
  const summary = useMemo(() => calculateCartSummary(cartItems), [cartItems]);

  const value = {
    catalog,
    refreshCatalog,
    registerProduct,
    cartItems,
    cartCount: summary.itemCount,
    cartSubtotal: summary.subtotal,
    wishlist,
    wishlistItems,
    wishlistCount: wishlistItems.length,
    isSwitchingAccount,
    storageScope: isAuthenticated ? 'server' : 'guest',
    searchQuery,
    setSearchQuery,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    toggleWishlist,
    removeFromWishlist,
    moveWishlistToCart,
    toast: toast.message,
    toastType: toast.type,
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export const useStore = () => {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
};
