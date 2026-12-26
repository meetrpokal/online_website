import api from './api.js';

export const fetchServerWishlist = async () => {
  const { data } = await api.get('/wishlist');
  return data.wishlist;
};

export const mergeServerWishlist = async (productIds) => {
  const { data } = await api.post('/wishlist/merge', { productIds });
  return data.wishlist;
};

export const toggleServerWishlistItem = async (productId) => {
  const { data } = await api.post('/wishlist/toggle', { productId });
  return data;
};

export const removeServerWishlistItem = async (productId) => {
  const { data } = await api.delete(`/wishlist/${productId}`);
  return data;
};
