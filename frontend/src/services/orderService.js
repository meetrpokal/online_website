import api from './api.js';

export const previewOrder = async (payload) => {
  const { data } = await api.post('/orders/preview', payload);
  return data;
};

export const placeOrder = async (payload) => {
  const { data } = await api.post('/orders', payload);
  return data;
};

export const fetchMyOrders = async () => {
  const { data } = await api.get('/orders/my');
  return data;
};

export const fetchOrderById = async (orderIdOrNumber) => {
  const { data } = await api.get(`/orders/${encodeURIComponent(orderIdOrNumber)}`);
  return data;
};

export const cancelMyOrder = async (orderId) => {
  const { data } = await api.post(`/orders/${orderId}/cancel`);
  return data;
};
