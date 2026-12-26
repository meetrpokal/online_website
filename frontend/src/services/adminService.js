import api from './api.js';

export const fetchAdminDashboard = async () => {
  const { data } = await api.get('/admin/dashboard');
  return data;
};

// Products
export const fetchAdminProducts = async (params = {}) => {
  const { data } = await api.get('/admin/products', { params });
  return data;
};

export const fetchAdminProductById = async (id) => {
  const { data } = await api.get(`/admin/products/${id}`);
  return data;
};

export const createAdminProduct = async (payload) => {
  const { data } = await api.post('/admin/products', payload);
  return data;
};

export const updateAdminProduct = async (id, payload) => {
  const { data } = await api.put(`/admin/products/${id}`, payload);
  return data;
};

export const toggleAdminProductStatus = async (id, isActive) => {
  const { data } = await api.patch(`/admin/products/${id}/status`, { isActive });
  return data;
};

export const deleteAdminProduct = async (id) => {
  const { data } = await api.delete(`/admin/products/${id}`);
  return data;
};

// Cloudinary Uploads
export const fetchUploadStatus = async () => {
  const { data } = await api.get('/admin/uploads/status');
  return data;
};

export const uploadAdminProductImages = async (files) => {
  const formData = new FormData();
  Array.from(files).forEach((f) => formData.append('images', f));
  const { data } = await api.post('/admin/uploads/images', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data;
};

// Orders
export const fetchAdminOrders = async (params = {}) => {
  const { data } = await api.get('/admin/orders', { params });
  return data;
};

export const updateAdminOrderStatus = async (id, orderStatus) => {
  const { data } = await api.patch(`/admin/orders/${id}/status`, { orderStatus });
  return data;
};

// Customers
export const fetchAdminCustomers = async (params = {}) => {
  const { data } = await api.get('/admin/customers', { params });
  return data;
};

export const fetchAdminCustomerDetail = async (id) => {
  const { data } = await api.get(`/admin/customers/${id}`);
  return data;
};

export const toggleAdminCustomerStatus = async (id, isActive) => {
  const { data } = await api.patch(`/admin/customers/${id}/status`, { isActive });
  return data;
};

// Inventory
export const fetchAdminInventory = async (params = {}) => {
  const { data } = await api.get('/admin/inventory', { params });
  return data;
};

export const adjustAdminStock = async (productId, delta, reason) => {
  const { data } = await api.post(`/admin/inventory/${productId}/adjust`, { delta, reason });
  return data;
};
