// Database access. Uses Postgres when DATABASE_URL is set (production, e.g. Neon on Vercel),
// otherwise an embedded Postgres (PGlite) stored in ./data, so local development needs no install.
import { SCHEMA } from './schema.js';
import { SEED_PRODUCTS, SEED_SETTINGS } from './seed-data.js';

let client;      // { query(sql, params) => { rows } , exec(sql) }
let ready;       // promise resolved once schema and seed are in place

async function connect() {
  const url = process.env.DATABASE_URL;
  if (url) {
    const { default: pg } = await import('pg');
    const pool = new pg.Pool({
      connectionString: url,
      max: Number(process.env.PG_POOL_MAX || 3),
      ssl: /sslmode=disable|localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false }
    });
    return { query: (s, p) => pool.query(s, p), exec: s => pool.query(s), end: () => pool.end() };
  }
  const { PGlite } = await import('@electric-sql/pglite');
  const dir = process.env.PGLITE_DIR === 'memory' ? undefined : (process.env.PGLITE_DIR || './data/pglite');
  const db = new PGlite(dir);
  return { query: (s, p) => db.query(s, p), exec: s => db.exec(s), end: () => db.close() };
}

async function init() {
  client = await connect();
  await client.exec(SCHEMA);
  const { rows } = await client.query('SELECT count(*)::int AS n FROM products');
  if (rows[0].n === 0 && process.env.SEED_SAMPLE_PRODUCTS !== 'false') {
    for (const p of SEED_PRODUCTS) await client.query(INSERT_PRODUCT, productParams(p));
  }
  await client.query(
    `INSERT INTO settings (key, value) VALUES ('site', $1) ON CONFLICT (key) DO NOTHING`,
    [JSON.stringify(SEED_SETTINGS)]
  );
}

export function db() {
  ready ||= init().catch(e => { ready = null; throw e; });
  return ready.then(() => client);
}

export async function q(sql, params = []) {
  const c = await db();
  return (await c.query(sql, params)).rows;
}
export const one = async (sql, params) => (await q(sql, params))[0] || null;

export async function closeDb() {
  if (client) await client.end();
  client = null; ready = null;
}

// ---- products ----
export const PRODUCT_COLS = `id, name, cat, type, brand, price, avail, qty, images, description, specs, vehicle,
  is_new, pick, featured, popularity, added, active, sample, created_at, updated_at`;

export function rowToProduct(r) {
  return {
    id: r.id, name: r.name, cat: r.cat, type: r.type, brand: r.brand,
    price: r.price == null ? null : Number(r.price), avail: r.avail, qty: r.qty == null ? null : Number(r.qty),
    images: r.images || [], desc: r.description || '', specs: r.specs || {}, vehicle: r.vehicle || null,
    isNew: r.is_new, pick: r.pick, featured: r.featured, popularity: Number(r.popularity || 0),
    added: r.added instanceof Date ? r.added.toISOString().slice(0, 10) : String(r.added).slice(0, 10),
    active: r.active, sample: r.sample
  };
}

const INSERT_PRODUCT = `INSERT INTO products (id, name, cat, type, brand, price, avail, qty, images, description, specs, vehicle,
      is_new, pick, featured, popularity, added, active, sample)
    VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)`;

export async function insertProduct(p) {
  await q(INSERT_PRODUCT, productParams(p));
}

export function productParams(p) {
  return [p.id, p.name, p.cat, p.type, p.brand, p.price, p.avail, p.qty,
    JSON.stringify(p.images || []), p.desc || '', JSON.stringify(p.specs || {}), p.vehicle ? JSON.stringify(p.vehicle) : null,
    !!p.isNew, !!p.pick, !!p.featured, p.popularity || 0, p.added || new Date().toISOString().slice(0, 10),
    p.active !== false, !!p.sample];
}
