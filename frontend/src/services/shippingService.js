import api from './api.js';

export const fetchShippingStatus = async () => {
  const { data } = await api.get('/shipping/status');
  return data;
};

export const checkAddressServiceability = async (payload) => {
  const { data } = await api.post('/shipping/serviceability', payload);
  return data;
};

export const fetchOrderTracking = async (orderIdOrNumber) => {
  const { data } = await api.get(`/shipping/orders/${encodeURIComponent(orderIdOrNumber)}/tracking`);
  return data;
};

// Admin shipping operations
export const adminCreateShipment = async (orderId) => {
  const { data } = await api.post(`/admin/orders/${orderId}/shipment`);
  return data;
};

export const adminAssignAwb = async (orderId, courierId) => {
  const { data } = await api.post(`/admin/orders/${orderId}/awb`, { courierId });
  return data;
};

export const adminRequestPickup = async (orderId) => {
  const { data } = await api.post(`/admin/orders/${orderId}/pickup`);
  return data;
};

export const adminSyncTracking = async (orderId) => {
  const { data } = await api.post(`/admin/orders/${orderId}/tracking/sync`);
  return data;
};

export const adminCancelShipment = async (orderId) => {
  const { data } = await api.post(`/admin/orders/${orderId}/shipment/cancel`);
  return data;
};
