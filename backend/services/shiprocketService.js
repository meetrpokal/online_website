/**
 * Reusable Shiprocket API service module.
 * - Credentials live exclusively in backend .env.
 * - Caches auth token with expiry and retries once on HTTP 401.
 * - Handles timeouts, rate limits (429), and upstream errors safely.
 * - Accepts optional fetch override for deterministic unit/integration testing.
 */

const TOKEN_TTL_MS = 9 * 24 * 60 * 60 * 1000; // Conservative 9-day cache (Shiprocket tokens expire in 10 days)
const DEFAULT_TIMEOUT_MS = 12000;

let tokenCache = { token: null, expiresAt: 0 };
let customFetch = null;

export const __setShiprocketFetchForTests = (fn) => {
  customFetch = fn;
  tokenCache = { token: null, expiresAt: 0 };
};

export const __clearShiprocketTokenCache = () => {
  tokenCache = { token: null, expiresAt: 0 };
};

const getFetch = () => customFetch || fetch;

const getBaseUrl = () =>
  (process.env.SHIPROCKET_API_BASE_URL || 'https://apiv2.shiprocket.in/v1/external')
    .trim()
    .replace(/\/$/, '');

const PLACEHOLDERS = ['your_shiprocket_email', 'your_shiprocket_password'];

export const isShiprocketConfigured = () => {
  const email = process.env.SHIPROCKET_EMAIL?.trim();
  const password = process.env.SHIPROCKET_PASSWORD?.trim();
  if (!email || !password) return false;
  if (PLACEHOLDERS.includes(email) || PLACEHOLDERS.includes(password)) return false;
  return true;
};

export const isShiprocketWebhookConfigured = () => {
  const tok = process.env.SHIPROCKET_WEBHOOK_TOKEN?.trim();
  return Boolean(tok && tok.length >= 8);
};

export const getPackageConfig = () => {
  const pickupLocation = process.env.SHIPROCKET_PICKUP_LOCATION?.trim() || '';
  const pickupPincode = String(process.env.SHIPROCKET_PICKUP_PINCODE || '').replace(/\D/g, '');
  const length = Number(process.env.SHIPROCKET_PACKAGE_LENGTH_CM);
  const breadth = Number(process.env.SHIPROCKET_PACKAGE_BREADTH_CM);
  const height = Number(process.env.SHIPROCKET_PACKAGE_HEIGHT_CM);
  const weight = Number(process.env.SHIPROCKET_PACKAGE_WEIGHT_KG);

  const missing = [];
  if (!pickupLocation) missing.push('SHIPROCKET_PICKUP_LOCATION');
  if (!/^\d{6}$/.test(pickupPincode)) missing.push('SHIPROCKET_PICKUP_PINCODE');
  if (!Number.isFinite(length) || length <= 0) missing.push('SHIPROCKET_PACKAGE_LENGTH_CM');
  if (!Number.isFinite(breadth) || breadth <= 0) missing.push('SHIPROCKET_PACKAGE_BREADTH_CM');
  if (!Number.isFinite(height) || height <= 0) missing.push('SHIPROCKET_PACKAGE_HEIGHT_CM');
  if (!Number.isFinite(weight) || weight <= 0) missing.push('SHIPROCKET_PACKAGE_WEIGHT_KG');

  return {
    complete: missing.length === 0,
    missing,
    pickupLocation,
    pickupPincode,
    length: Number.isFinite(length) && length > 0 ? length : null,
    breadth: Number.isFinite(breadth) && breadth > 0 ? breadth : null,
    height: Number.isFinite(height) && height > 0 ? height : null,
    weight: Number.isFinite(weight) && weight > 0 ? weight : null,
  };
};

export const getShiprocketStatus = () => {
  const pkg = getPackageConfig();
  const configured = isShiprocketConfigured();
  return {
    provider: 'shiprocket',
    configured,
    packageConfigured: pkg.complete,
    missingPackageFields: pkg.missing,
    webhookConfigured: isShiprocketWebhookConfigured(),
    pickupLocationConfigured: Boolean(pkg.pickupLocation),
    message: !configured
      ? 'Shiprocket credentials are not configured in backend/.env. Set SHIPROCKET_EMAIL and SHIPROCKET_PASSWORD.'
      : !pkg.complete
        ? `Shiprocket credentials detected, but package/pickup settings are incomplete: ${pkg.missing.join(', ')}.`
        : 'Shiprocket integration is configured.',
  };
};

const fetchWithTimeout = async (url, options = {}, timeoutMs = DEFAULT_TIMEOUT_MS) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await getFetch()(url, { ...options, signal: controller.signal });
  } catch (err) {
    if (err?.name === 'AbortError') {
      const timeoutErr = new Error('Shiprocket API request timed out. Please retry.');
      timeoutErr.status = 504;
      throw timeoutErr;
    }
    const netErr = new Error(`Shiprocket network error: ${err.message}`);
    netErr.status = 502;
    throw netErr;
  } finally {
    clearTimeout(timer);
  }
};

export const authenticate = async (forceRefresh = false) => {
  if (!isShiprocketConfigured()) {
    const err = new Error('Shiprocket credentials are not configured on the server.');
    err.status = 503;
    throw err;
  }

  if (!forceRefresh && tokenCache.token && Date.now() < tokenCache.expiresAt) {
    return tokenCache.token;
  }

  const res = await fetchWithTimeout(`${getBaseUrl()}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: process.env.SHIPROCKET_EMAIL.trim(),
      password: process.env.SHIPROCKET_PASSWORD.trim(),
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data?.token) {
    const err = new Error(data?.message || 'Shiprocket authentication failed.');
    err.status = res.status === 429 ? 429 : 502;
    throw err;
  }

  tokenCache = { token: data.token, expiresAt: Date.now() + TOKEN_TTL_MS };
  return tokenCache.token;
};

const shiprocketRequest = async (path, { method = 'GET', body, retried = false } = {}) => {
  const token = await authenticate(false);
  const res = await fetchWithTimeout(`${getBaseUrl()}${path}`, {
    method,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });

  if (res.status === 401 && !retried) {
    await authenticate(true);
    return shiprocketRequest(path, { method, body, retried: true });
  }

  const data = await res.json().catch(() => ({}));
  if (res.status === 429) {
    const err = new Error('Shiprocket rate limit reached. Please wait and retry.');
    err.status = 429;
    throw err;
  }
  if (!res.ok) {
    const err = new Error(data?.message || `Shiprocket API error (${res.status}).`);
    err.status = res.status >= 400 && res.status < 500 ? res.status : 502;
    err.details = data;
    throw err;
  }
  return data;
};

export const checkCourierServiceability = async ({
  pickupPincode,
  deliveryPincode,
  weight,
  cod = 0,
}) => {
  const params = new URLSearchParams({
    pickup_postcode: String(pickupPincode),
    delivery_postcode: String(deliveryPincode),
    weight: String(weight),
    cod: String(cod ? 1 : 0),
  });
  const data = await shiprocketRequest(`/courier/serviceability/?${params.toString()}`);
  const couriers = data?.data?.available_courier_companies || [];
  return couriers.map((c) => ({
    courierId: String(c.courier_company_id),
    courierName: c.courier_name,
    rate: Number(c.rate),
    etd: c.etd || null,
    estimatedDays: c.estimated_delivery_days || null,
    codAvailable: Boolean(c.cod),
  }));
};

export const createAdhocOrder = (payload) =>
  shiprocketRequest('/orders/create/adhoc', { method: 'POST', body: payload });

export const assignAwb = ({ shipmentId, courierId }) =>
  shiprocketRequest('/courier/assign/awb', {
    method: 'POST',
    body: {
      shipment_id: Number(shipmentId) || shipmentId,
      ...(courierId ? { courier_id: Number(courierId) || courierId } : {}),
    },
  });

export const requestPickup = ({ shipmentId }) =>
  shiprocketRequest('/courier/generate/pickup', {
    method: 'POST',
    body: { shipment_id: [Number(shipmentId) || shipmentId] },
  });

export const trackByAwb = (awbCode) =>
  shiprocketRequest(`/courier/track/awb/${encodeURIComponent(awbCode)}`);

export const cancelShiprocketOrders = (shiprocketOrderIds) =>
  shiprocketRequest('/orders/cancel', {
    method: 'POST',
    body: { ids: shiprocketOrderIds.map((id) => Number(id) || id) },
  });

export const mapShiprocketStatus = (rawStatus = '') => {
  const s = String(rawStatus).toLowerCase();
  if (/delivered/.test(s)) return 'delivered';
  if (/out for delivery/.test(s)) return 'out_for_delivery';
  if (/in transit|reached|dispatched|shipped/.test(s)) return 'in_transit';
  if (/pickup/.test(s)) return 'pickup_requested';
  if (/awb|manifest/.test(s)) return 'awb_assigned';
  if (/cancel/.test(s)) return 'cancelled';
  return null;
};
