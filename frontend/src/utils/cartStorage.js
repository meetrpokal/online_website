/**
 * Pure cart & wishlist persistence/merge utilities.
 * Keeps no sensitive auth credentials — only productId, quantity, and account-scoped storage keys.
 * Ready to swap persistence adapter with MongoDB backend APIs in future steps.
 */

export const LEGACY_CART_KEY = 'aarohi_cart_v1';
export const LEGACY_WISHLIST_KEY = 'aarohi_wishlist_v1';

export const getCartStorageKey = (userId) =>
  userId ? `aarohi_cart_user_${userId}` : 'aarohi_cart_guest';

export const getWishlistStorageKey = (userId) =>
  userId ? `aarohi_wishlist_user_${userId}` : 'aarohi_wishlist_guest';

const buildProductMap = (products) => {
  const map = new Map();
  for (const p of products || []) {
    if (p && p.isActive !== false) {
      map.set(p.id, p);
    }
  }
  return map;
};

export const sanitizeCart = (rawCart, products) => {
  if (!Array.isArray(rawCart)) return [];
  const productMap = buildProductMap(products);
  const merged = new Map();

  for (const entry of rawCart) {
    if (!entry || typeof entry.productId !== 'string') continue;
    const product = productMap.get(entry.productId);
    if (!product || product.stock <= 0) continue;

    const qty = Math.max(1, Math.floor(Number(entry.quantity) || 1));
    const current = merged.get(product.id) || 0;
    merged.set(product.id, Math.min(product.stock, current + qty));
  }

  return Array.from(merged.entries()).map(([productId, quantity]) => ({
    productId,
    quantity,
  }));
};

export const sanitizeWishlist = (rawWishlist, products) => {
  if (!Array.isArray(rawWishlist)) return [];
  const productMap = buildProductMap(products);
  const seen = new Set();
  const clean = [];

  for (const id of rawWishlist) {
    if (typeof id !== 'string' || seen.has(id)) continue;
    if (!productMap.has(id)) continue;
    seen.add(id);
    clean.push(id);
  }
  return clean;
};

export const mergeCarts = (primaryCart, incomingCart, products) => {
  const combined = [...(Array.isArray(primaryCart) ? primaryCart : []), ...(Array.isArray(incomingCart) ? incomingCart : [])];
  return sanitizeCart(combined, products);
};

export const mergeWishlists = (primaryIds, incomingIds, products) => {
  const combined = [...(Array.isArray(primaryIds) ? primaryIds : []), ...(Array.isArray(incomingIds) ? incomingIds : [])];
  return sanitizeWishlist(combined, products);
};

export const calculateCartSummary = (
  cartItems,
  { freeShippingThreshold = 1499, flatShippingFee = 99, discountRate = 0 } = {}
) => {
  const safeItems = Array.isArray(cartItems) ? cartItems : [];
  const itemCount = safeItems.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  const subtotal = safeItems.reduce(
    (sum, item) => sum + (Number(item.price) || 0) * (Number(item.quantity) || 0),
    0
  );
  const discount = discountRate > 0 ? Math.round(subtotal * discountRate) : 0;
  const afterDiscount = Math.max(0, subtotal - discount);
  const shipping =
    subtotal === 0 || subtotal >= freeShippingThreshold ? 0 : flatShippingFee;
  const grandTotal = afterDiscount + shipping;

  return {
    itemCount,
    subtotal,
    discount,
    shipping,
    grandTotal,
  };
};

export const readJsonArray = (storage, key) => {
  if (!storage) return null;
  try {
    const raw = storage.getItem(key);
    if (raw === null) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return null;
  }
};

export const writeJsonArray = (storage, key, value) => {
  if (!storage) return;
  try {
    storage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota / privacy mode errors
  }
};
