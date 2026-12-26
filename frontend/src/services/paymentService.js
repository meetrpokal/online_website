import api from './api.js';

export const fetchPaymentStatus = async () => {
  const { data } = await api.get('/payments/status');
  return data;
};

export const createRazorpayOrder = async (orderId) => {
  const { data } = await api.post('/payments/razorpay/order', { orderId });
  return data;
};

export const verifyRazorpayPayment = async (payload) => {
  const { data } = await api.post('/payments/razorpay/verify', payload);
  return data;
};

export const reportPaymentFailure = async (payload) => {
  const { data } = await api.post('/payments/razorpay/failure', payload);
  return data;
};
