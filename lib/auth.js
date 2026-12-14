import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const SESSION_COOKIE = 'duedate_session';
const CSRF_COOKIE = 'duedate_csrf';
const SESSION_SECONDS = 60 * 60 * 8;

export function json(res, status, body) {
  res.status(status).setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

export function setSecurityHeaders(res) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cache-Control', 'no-store');
}

export function parseCookies(req) {
  return Object.fromEntries((req.headers.cookie || '').split(';').map((part) => {
    const index = part.indexOf('=');
    if (index < 0) return ['', ''];
    return [part.slice(0, index).trim(), decodeURIComponent(part.slice(index + 1).trim())];
  }).filter(([key]) => key));
}

function cookieOptions(httpOnly, maxAge) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `Path=/; SameSite=Strict; Max-Age=${maxAge}${httpOnly ? '; HttpOnly' : ''}${secure}`;
}

export function setSessionCookie(res, token) {
  res.setHeader('Set-Cookie', `${SESSION_COOKIE}=${encodeURIComponent(token)}; ${cookieOptions(true, SESSION_SECONDS)}`);
}

export function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', `${SESSION_COOKIE}=; ${cookieOptions(true, 0)}`);
}

export function issueCsrfCookie(res) {
  const token = randomBytes(32).toString('hex');
  res.setHeader('Set-Cookie', `${CSRF_COOKIE}=${token}; ${cookieOptions(false, SESSION_SECONDS)}`);
  return token;
}

export function verifyCsrf(req) {
  const cookies = parseCookies(req);
  const cookieToken = cookies[CSRF_COOKIE];
  const headerToken = req.headers['x-csrf-token'];
  if (!cookieToken || typeof headerToken !== 'string') return false;
  const a = Buffer.from(cookieToken);
  const b = Buffer.from(headerToken);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  // Validate the browser Origin against the host that actually received the
  // request. This works for Vercel's production domain and preview domains
  // without relying on APP_ORIGIN being present or perfectly synchronized.
  // Browsers cannot send a cross-origin request with a forged Host header.
  const origin = req.headers.origin;
  const host = req.headers.host;
  if (typeof origin !== 'string' || typeof host !== 'string' || !host) return false;

  try {
    const parsedOrigin = new URL(origin);
    const isProduction = process.env.NODE_ENV === 'production';
    if (parsedOrigin.origin !== origin) return false;
    if (isProduction && parsedOrigin.protocol !== 'https:') return false;
    if (!isProduction && !['https:', 'http:'].includes(parsedOrigin.protocol)) return false;

    const requestOrigin = `${parsedOrigin.protocol}//${host}`;
    if (origin !== requestOrigin) return false;

    // The exact Origin-to-Host comparison is the allow-list. It avoids
    // deployment-specific APP_ORIGIN mismatches while still rejecting
    // cross-origin browser requests.
    return true;
  } catch {
    return false;
  }
}

function secret() {
  const value = process.env.JWT_SECRET;
  if (!value || value.length < 32) throw new Error('JWT_SECRET must be configured with at least 32 characters.');
  return value;
}

function sign(payload) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const input = `${header}.${body}`;
  const signature = createHmac('sha256', secret()).update(input).digest('base64url');
  return `${input}.${signature}`;
}

function verify(token) {
  const parts = token?.split('.');
  if (!parts || parts.length !== 3) return null;
  const input = `${parts[0]}.${parts[1]}`;
  const expected = createHmac('sha256', secret()).update(input).digest();
  const actual = Buffer.from(parts[2], 'base64url');
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString());
    if (payload.exp <= Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

export function createSession(user) {
  const now = Math.floor(Date.now() / 1000);
  return sign({ sub: user.id, email: user.email, iat: now, exp: now + SESSION_SECONDS });
}

export function getSessionClaims(req) {
  const token = parseCookies(req)[SESSION_COOKIE];
  return verify(token);
}

export function getSessionUser(req) {
  const payload = getSessionClaims(req);
  return payload ? { id: payload.sub, email: payload.email } : null;
}

export function hashPassword(password, salt = randomBytes(16).toString('hex')) {
  const hash = scryptSync(password, salt, 64).toString('hex');
  return { salt, hash };
}

export function verifyPassword(password, salt, expectedHash) {
  const actual = Buffer.from(hashPassword(password, salt).hash, 'hex');
  const expected = Buffer.from(expectedHash, 'hex');
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export async function databaseRequest(path, options = {}) {
  const base = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !key) throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be configured.');
  const response = await fetch(`${base}/rest/v1/${path}`, {
    ...options,
    headers: {
      apikey: key,
      Authorization: `Bearer ${key}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });
  const body = await response.text();
  if (!response.ok) {
    if (response.status === 409 || response.status === 23505) return { conflict: true, data: null };
    throw new Error(`Database request failed (${response.status}): ${body.slice(0, 250)}`);
  }
  return { conflict: false, data: body ? JSON.parse(body) : [] };
}

export function handleError(res, error) {
  // Keep internal configuration and database details out of public responses.
  if (error.message?.includes('must be configured')) {
    return json(res, 503, { error: 'Authentication service is not configured yet.' });
  }
  console.error('DUEdate API error:', error);
  return json(res, 500, { error: 'Something went wrong. Please try again.' });
}

export { SESSION_SECONDS };
