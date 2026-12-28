import { api } from './api';

export const authApi = {
  register: (payload) => api.post('/auth/register', payload),
  login: (payload) => api.post('/auth/login', payload),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
  forgotPassword: (payload) => api.post('/auth/forgot-password', payload),
  resetPassword: (payload) => api.post('/auth/reset-password', payload),
};

export const userApi = {
  updateProfile: (payload) => api.patch('/users/profile', payload),
  changePassword: (payload) => api.post('/users/change-password', payload),
  listAddresses: () => api.get('/users/addresses'),
  addAddress: (payload) => api.post('/users/addresses', payload),
  updateAddress: (id, payload) => api.put(`/users/addresses/${id}`, payload),
  setDefaultAddress: (id) => api.patch(`/users/addresses/${id}/default`),
  deleteAddress: (id) => api.delete(`/users/addresses/${id}`),
};

export const catalogApi = {
  listCategories: (params) => api.get('/categories', { params }),
  getCategory: (slug) => api.get(`/categories/${slug}`),
  listProducts: (params) => api.get('/products', { params }),
  suggestions: (q) => api.get('/products/suggestions', { params: { q } }),
  getProduct: (slug) => api.get(`/products/${slug}`),
  addReview: (productId, payload) => api.post(`/products/${productId}/reviews`, payload),
  getTestimonials: () => api.get('/testimonials'),
};

export const cartApi = {
  get: (shippingMethod = 'standard') => api.get('/cart', { params: { shippingMethod } }),
  preview: (payload) => api.post('/cart/preview', payload),
  addItem: (payload) => api.post('/cart/items', payload),
  updateItem: (itemId, quantity) => api.patch(`/cart/items/${itemId}`, { quantity }),
  removeItem: (itemId) => api.delete(`/cart/items/${itemId}`),
  clear: () => api.delete('/cart'),
  sync: (items) => api.post('/cart/sync', { items }),
  applyCoupon: (code) => api.post('/cart/coupon', { code }),
  removeCoupon: () => api.delete('/cart/coupon'),
};

export const wishlistApi = {
  get: () => api.get('/wishlist'),
  add: (productId) => api.post(`/wishlist/${productId}`),
  remove: (productId) => api.delete(`/wishlist/${productId}`),
  sync: (productIds) => api.post('/wishlist/sync', { productIds }),
};

export const orderApi = {
  checkout: (payload) => api.post('/orders/checkout', payload),
  listMine: (params) => api.get('/orders', { params }),
  getOne: (id) => api.get(`/orders/${id}`),
  requestCancel: (id, reason) => api.post(`/orders/${id}/cancel`, { reason }),
};

export const paymentApi = {
  capabilities: () => api.get('/payments/capabilities'),
  verifyRazorpay: (payload) => api.post('/payments/verify/razorpay', payload),
  verifyDemo: (payload) => api.post('/payments/verify/demo', payload),
  reportFailure: (payload) => api.post('/payments/report-failure', payload),
};

export const miscApi = {
  settings: () => api.get('/settings'),
  publicCoupons: () => api.get('/coupons/public'),
  subscribeNewsletter: (payload) => api.post('/newsletter', payload),
  submitContact: (payload) => api.post('/contact', payload),
};

export const adminApi = {
  analytics: () => api.get('/admin/analytics'),
  listProducts: (params) => api.get('/admin/products', { params }),
  getProduct: (id) => api.get(`/admin/products/${id}`),
  createProduct: (payload) => api.post('/admin/products', payload),
  updateProduct: (id, payload) => api.put(`/admin/products/${id}`, payload),
  deleteProduct: (id) => api.delete(`/admin/products/${id}`),
  uploadImages: (formData) =>
    api.post('/admin/uploads/images', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  listCategories: () => api.get('/admin/categories'),
  createCategory: (payload) => api.post('/admin/categories', payload),
  updateCategory: (id, payload) => api.put(`/admin/categories/${id}`, payload),
  deleteCategory: (id) => api.delete(`/admin/categories/${id}`),
  listOrders: (params) => api.get('/admin/orders', { params }),
  getOrder: (id) => api.get(`/admin/orders/${id}`),
  updateOrder: (id, payload) => api.patch(`/admin/orders/${id}`, payload),
  listUsers: (params) => api.get('/admin/users', { params }),
  updateUserStatus: (id, status) => api.patch(`/admin/users/${id}/status`, { status }),
  listCoupons: () => api.get('/admin/coupons'),
  createCoupon: (payload) => api.post('/admin/coupons', payload),
  updateCoupon: (id, payload) => api.put(`/admin/coupons/${id}`, payload),
  deleteCoupon: (id) => api.delete(`/admin/coupons/${id}`),
  listReviews: (params) => api.get('/admin/reviews', { params }),
  updateReviewStatus: (id, status) => api.patch(`/admin/reviews/${id}`, { status }),
  deleteReview: (id) => api.delete(`/admin/reviews/${id}`),
  getSettings: () => api.get('/admin/settings'),
  updateSettings: (payload) => api.put('/admin/settings', payload),
  listMessages: () => api.get('/admin/messages'),
};
