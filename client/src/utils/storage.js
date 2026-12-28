const GUEST_CART_KEY = 'cf_guest_cart_v1';
const GUEST_WISHLIST_KEY = 'cf_guest_wishlist_v1';

function readJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage quota or privacy mode — ignore gracefully
  }
}

export const guestCartStorage = {
  get: () => readJson(GUEST_CART_KEY, { items: [], couponCode: null }),
  set: (data) => writeJson(GUEST_CART_KEY, data),
  clear: () => {
    try {
      window.localStorage.removeItem(GUEST_CART_KEY);
    } catch {
      // ignore
    }
  },
};

export const guestWishlistStorage = {
  get: () => readJson(GUEST_WISHLIST_KEY, []),
  set: (items) => writeJson(GUEST_WISHLIST_KEY, items),
  clear: () => {
    try {
      window.localStorage.removeItem(GUEST_WISHLIST_KEY);
    } catch {
      // ignore
    }
  },
};
