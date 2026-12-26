import crypto from 'node:crypto';
import Razorpay from 'razorpay';

const PLACEHOLDERS = [
  'your_razorpay_key_id',
  'your_razorpay_key_secret',
  'your_razorpay_webhook_secret',
];

export const isRazorpayConfigured = () => {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keyId || !keySecret) return false;
  if (PLACEHOLDERS.includes(keyId) || PLACEHOLDERS.includes(keySecret)) return false;
  return true;
};

export const isWebhookConfigured = () => {
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
  if (!secret || PLACEHOLDERS.includes(secret)) return false;
  return true;
};

export const getRazorpayMode = () => {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim() || '';
  if (!isRazorpayConfigured()) return 'unconfigured';
  if (keyId.startsWith('rzp_test_')) return 'test';
  if (keyId.startsWith('rzp_live_')) return 'live';
  return 'configured';
};

export const getRazorpayClient = () => {
  if (!isRazorpayConfigured()) return null;
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID.trim(),
    key_secret: process.env.RAZORPAY_KEY_SECRET.trim(),
  });
};

const safeHexEqual = (expectedHex, receivedHex) => {
  if (typeof expectedHex !== 'string' || typeof receivedHex !== 'string') return false;
  if (expectedHex.length !== receivedHex.length) return false;
  return crypto.timingSafeEqual(
    Buffer.from(expectedHex, 'utf8'),
    Buffer.from(receivedHex, 'utf8')
  );
};

export const computePaymentSignature = (razorpayOrderId, razorpayPaymentId, secret) =>
  crypto
    .createHmac('sha256', secret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

export const verifyPaymentSignature = ({
  razorpayOrderId,
  razorpayPaymentId,
  signature,
  secret = process.env.RAZORPAY_KEY_SECRET?.trim(),
}) => {
  if (!secret || !razorpayOrderId || !razorpayPaymentId || !signature) return false;
  const expected = computePaymentSignature(razorpayOrderId, razorpayPaymentId, secret);
  return safeHexEqual(expected, String(signature).trim());
};

export const verifyWebhookSignature = ({
  rawBody,
  signature,
  secret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim(),
}) => {
  if (!secret || !rawBody || !signature) return false;
  const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  return safeHexEqual(expected, String(signature).trim());
};
