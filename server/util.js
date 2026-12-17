import crypto from 'node:crypto';
import { q } from './db.js';

export class HttpError extends Error {
  constructor(status, message, extra) { super(message); this.status = status; this.extra = extra; }
}
export const bad = (msg, extra) => new HttpError(400, msg, extra);

// Wrap async route handlers so thrown errors reach the error middleware.
export const h = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

const ALPHA = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function code(n = 6) {
  const b = crypto.randomBytes(n);
  return Array.from(b, x => ALPHA[x % ALPHA.length]).join('');
}
export const token = () => crypto.randomBytes(18).toString('base64url');

// ---- input cleaning ----
export function str(v, { max = 500, required = false, name = 'field' } = {}) {
  if (v == null || v === '') { if (required) throw bad(`Please add ${name}.`); return null; }
  if (typeof v !== 'string' && typeof v !== 'number') throw bad(`${name} is not valid.`);
  const s = String(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  if (!s) { if (required) throw bad(`Please add ${name}.`); return null; }
  if (s.length > max) throw bad(`${name} is too long (max ${max} characters).`);
  return s;
}
export function int(v, { min = 0, max = 1e12, name = 'number', nullable = true } = {}) {
  if (v === '' || v == null) { if (nullable) return null; throw bad(`Please add ${name}.`); }
  const n = Number(v);
  if (!Number.isFinite(n) || !Number.isInteger(n) || n < min || n > max) throw bad(`${name} must be a whole number between ${min} and ${max}.`);
  return n;
}
export function email(v) {
  const s = str(v, { max: 200, name: 'email' });
  if (s && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) throw bad('Please enter a valid email address.');
  return s;
}
// Kenyan mobile number → 2547XXXXXXXX / 2541XXXXXXXX (format M-Pesa expects). Returns null if not Kenyan mobile.
export function kePhone(v) {
  const d = String(v || '').replace(/[^\d]/g, '');
  let m;
  if ((m = d.match(/^(?:254|0)?([17]\d{8})$/))) return '254' + m[1];
  return null;
}
export function phone(v) {
  const s = str(v, { max: 30, required: true, name: 'a phone number' });
  if (!/^[+\d][\d\s()-]{6,}$/.test(s)) throw bad('Please enter a valid phone number.');
  return s;
}
export function url(v) {
  const s = str(v, { max: 1000, name: 'link' });
  if (!s) return null;
  try { const u = new URL(s); if (!/^https?:$/.test(u.protocol)) throw 0; return u.href; }
  catch { throw bad('Please enter a full link starting with https://'); }
}
export const oneOf = (v, list, name) => { if (!list.includes(v)) throw bad(`${name} is not valid.`); return v; };

export function clientIp(req) {
  const f = req.headers['x-forwarded-for'];
  return (typeof f === 'string' && f.split(',')[0].trim()) || req.socket?.remoteAddress || 'unknown';
}

// Database-backed rate limit, so it holds across serverless instances.
export async function limit(bucket, max, windowSec) {
  await q(`DELETE FROM rate_hits WHERE at < now() - make_interval(secs => $1)`, [windowSec * 4]);
  const r = await q(`SELECT count(*)::int AS n FROM rate_hits WHERE bucket = $1 AND at > now() - make_interval(secs => $2)`, [bucket, windowSec]);
  if (r[0].n >= max) throw new HttpError(429, 'Too many attempts. Please wait a few minutes and try again.');
  await q(`INSERT INTO rate_hits (bucket) VALUES ($1)`, [bucket]);
}
export const clearLimit = bucket => q(`DELETE FROM rate_hits WHERE bucket = $1`, [bucket]);

export const slug = s => String(s).toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-').slice(0, 60);
