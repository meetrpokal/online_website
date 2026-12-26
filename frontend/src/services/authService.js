import api from './api.js';

export const registerCustomer = async (payload) => {
  const { data } = await api.post('/auth/register', payload);
  return data;
};

export const loginCustomer = async (payload) => {
  const { data } = await api.post('/auth/login', payload);
  return data;
};

export const logoutCustomer = async () => {
  const { data } = await api.post('/auth/logout');
  return data;
};

export const fetchCurrentUser = async () => {
  const { data } = await api.get('/auth/me');
  return data;
};

export const updateCustomerProfile = async (payload) => {
  const { data } = await api.put('/auth/profile', payload);
  return data;
};
