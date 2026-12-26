import api from './api.js';

export const fetchServerCart = async () => {
  const { data } = await api.get('/cart');
  return data.cart;
};

export const mergeServerCart = async (items) => {
  const { data } = await api.post('/cart/merge', { items });
  return data.cart;
};

export const addServerCartItem = async (productId, quantity = 1) => {
  const { data } = await api.post('/cart/items', { productId, quantity });
  return data;
};

export const updateServerCartItem = async (productId, quantity) => {
  const { data } = await api.put(`/cart/items/${productId}`, { quantity });
  return data;
};

export const removeServerCartItem = async (productId) => {
  const { data } = await api.delete(`/cart/items/${productId}`);
  return data;
};

export const clearServerCart = async () => {
  const { data } = await api.delete('/cart');
  return data;
};
