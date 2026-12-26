/**
 * Lightweight Express security headers and MongoDB operator injection sanitizer.
 * Note: Express 5 exposes req.query as a read-only getter, so req.body is sanitized in place
 * while controllers strictly type-cast and validate query parameters individually.
 */

export const securityHeaders = (req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  return next();
};

const stripMongoOperators = (value) => {
  if (Array.isArray(value)) {
    return value.map(stripMongoOperators);
  }
  if (value && typeof value === 'object') {
    const clean = {};
    for (const [key, val] of Object.entries(value)) {
      if (key.startsWith('$') || key.includes('.') || key === '__proto__' || key === 'constructor') {
        continue;
      }
      clean[key] = stripMongoOperators(val);
    }
    return clean;
  }
  return value;
};

export const sanitizeRequestBody = (req, res, next) => {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    // Never mutate raw webhook payload bytes used for HMAC checks
    if (!req.originalUrl?.startsWith('/api/payments/webhook')) {
      req.body = stripMongoOperators(req.body);
    }
  }
  return next();
};
