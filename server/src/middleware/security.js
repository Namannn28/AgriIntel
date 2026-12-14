const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'agriintel_dev_secret_key_2026';

// Lightweight security headers (no external dependency required)
function securityHeaders(req, res, next) {
  res.removeHeader('X-Powered-By');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(self), microphone=(self), geolocation=(self)');
  next();
}

// In-memory sliding window rate limiter (600 requests / minute per IP)
const requestBuckets = new Map();
function rateLimiter(req, res, next) {
  const ip = req.ip || req.connection?.remoteAddress || 'unknown';
  const now = Date.now();
  const windowMs = 60 * 1000;
  const maxRequests = 600;

  let bucket = requestBuckets.get(ip);
  if (!bucket || now - bucket.start > windowMs) {
    bucket = { start: now, count: 1 };
    requestBuckets.set(ip, bucket);
  } else {
    bucket.count += 1;
  }

  res.setHeader('X-RateLimit-Limit', String(maxRequests));
  res.setHeader('X-RateLimit-Remaining', String(Math.max(0, maxRequests - bucket.count)));

  if (bucket.count > maxRequests) {
    return res.status(429).json({
      error: 'Too many requests. Please slow down and try again shortly.'
    });
  }
  next();
}

// Non-blocking JWT context extractor + downstream microservice header propagation
function extractAuthContext(req, res, next) {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7);
    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      req.user = decoded;
      req.headers['x-user-id'] = decoded.id || '';
      req.headers['x-user-role'] = decoded.role || '';
    } catch (err) {
      // Invalid/expired token: do not crash public/demo routes, mark unauthenticated
      req.authError = err.message;
    }
  }
  next();
}

// Strict guard for sensitive/admin endpoints when ENFORCE_AUTH=true
function requireAuth(req, res, next) {
  if (process.env.ENFORCE_AUTH === 'true' && !req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }
  next();
}

module.exports = {
  securityHeaders,
  rateLimiter,
  extractAuthContext,
  requireAuth
};
