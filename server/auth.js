// Admin sign-in. One admin account, set with ADMIN_EMAIL and ADMIN_PASSWORD environment variables.
// Sessions are signed cookies (no server state), which suits serverless hosting.
import crypto from 'node:crypto';
import { HttpError, limit, clearLimit, clientIp } from './util.js';

const COOKIE = 'xi_admin';
const TTL = 12 * 3600 * 1000; // 12 hours

function secret() {
  const s = process.env.SESSION_SECRET;
  if (!s || s.length < 32) {
    if (process.env.NODE_ENV === 'production') throw new HttpError(500, 'SESSION_SECRET must be set (at least 32 characters).');
    return 'dev-only-secret-change-me-dev-only-secret';
  }
  return s;
}
const sign = data => crypto.createHmac('sha256', secret()).update(data).digest('base64url');
const eq = (a, b) => { const x = Buffer.from(a), y = Buffer.from(b); return x.length === y.length && crypto.timingSafeEqual(x, y); };

export function adminConfigured() {
  return !!(process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.length >= 10);
}

export async function login(req, res) {
  if (!adminConfigured()) throw new HttpError(503, 'Admin login is not set up yet. Set ADMIN_EMAIL and ADMIN_PASSWORD (10+ characters) on the server.');
  const ip = clientIp(req);
  await limit('login:' + ip, 8, 15 * 60);
  const { email = '', password = '' } = req.body || {};
  const okEmail = eq(String(email).trim().toLowerCase(), process.env.ADMIN_EMAIL.trim().toLowerCase());
  // compare hashes so timing does not depend on the password length
  const hash = v => crypto.createHash('sha256').update(String(v)).digest('hex');
  const okPass = eq(hash(password), hash(process.env.ADMIN_PASSWORD));
  if (!(okEmail && okPass)) throw new HttpError(401, 'Email or password is incorrect.');
  await clearLimit('login:' + ip);
  const payload = Buffer.from(JSON.stringify({ e: process.env.ADMIN_EMAIL, x: Date.now() + TTL })).toString('base64url');
  res.cookie(COOKIE, payload + '.' + sign(payload), {
    httpOnly: true, sameSite: 'strict', secure: req.secure || process.env.NODE_ENV === 'production',
    maxAge: TTL, path: '/'
  });
  return { email: process.env.ADMIN_EMAIL };
}

export function logout(req, res) {
  res.clearCookie(COOKIE, { path: '/' });
}

function readCookie(req) {
  const raw = (req.headers.cookie || '').split(/;\s*/).find(c => c.startsWith(COOKIE + '='));
  return raw ? decodeURIComponent(raw.slice(COOKIE.length + 1)) : null;
}

export function currentAdmin(req) {
  const c = readCookie(req); if (!c) return null;
  const [payload, sig] = c.split('.');
  if (!payload || !sig || !eq(sig, sign(payload))) return null;
  try {
    const d = JSON.parse(Buffer.from(payload, 'base64url').toString());
    if (d.x < Date.now() || d.e !== process.env.ADMIN_EMAIL) return null;
    return { email: d.e };
  } catch { return null; }
}

export function requireAdmin(req, res, next) {
  const a = currentAdmin(req);
  if (!a) return next(new HttpError(401, 'Please sign in.'));
  // Changing requests must be JSON (or a file upload) from our own pages: blocks cross-site form posts.
  if (req.method !== 'GET') {
    const ct = req.headers['content-type'] || '';
    const origin = req.headers.origin;
    if (origin && req.headers.host && new URL(origin).host !== req.headers.host) return next(new HttpError(403, 'Cross-site request blocked.'));
    if (!/^application\/json|^image\//.test(ct) && req.method !== 'DELETE') return next(new HttpError(415, 'Unsupported content type.'));
  }
  req.admin = a; next();
}
