// Xavier Imports & Shop API. Exported as an Express app: Vercel runs it from api/index.js,
// and server/dev.js runs it locally together with the static site.
import crypto from 'node:crypto';
import express from 'express';
import { q, one, rowToProduct, PRODUCT_COLS, insertProduct, productParams } from './db.js';
import { HttpError, bad, h, code, token, str, int, email, phone, url, oneOf, kePhone, clientIp, limit, slug } from './util.js';
import { login, logout, currentAdmin, requireAdmin, adminConfigured } from './auth.js';
import { mpesaEnabled, stkPush, stkQuery, parseCallback, callbackSecretOk } from './mpesa.js';
import { notify } from './notify.js';

export const app = express();
app.disable('x-powered-by');
app.set('trust proxy', true);
app.use((req, res, next) => {
  res.set({ 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'X-Frame-Options': 'DENY' });
  if (req.path.startsWith('/api/') && !req.path.startsWith('/api/images/')) res.set('Cache-Control', 'no-store');
  next();
});
app.use('/api', express.json({ limit: '100kb' }));

const kes = n => 'KES ' + Number(n).toLocaleString('en-KE');
const CATS = ['cars', 'electronics', 'home', 'lifestyle'];
const AVAIL = ['stock', 'import', 'request'];
const ORDER_STATUS = ['pending', 'awaiting_payment', 'paid', 'dispatched', 'delivered', 'cancelled'];
const REQ_STATUS = ['new', 'quoted', 'ordered', 'closed'];
const PUBLIC_SETTINGS = ['brand', 'tagline', 'whatsapp', 'phone', 'email', 'location', 'social', 'gbpToKes', 'serviceFee', 'paymentNote'];
const canBuy = p => p.cat !== 'cars' && p.price != null && p.avail !== 'request' && p.active;

async function getSettings() {
  return (await one(`SELECT value FROM settings WHERE key = 'site'`))?.value || {};
}

/* ================= public ================= */
app.get('/api/health', h(async (req, res) => {
  await q('SELECT 1');
  res.json({ ok: true, mpesa: mpesaEnabled(), admin: adminConfigured() });
}));

app.get('/api/site', h(async (req, res) => {
  const s = await getSettings();
  const rows = await q(`SELECT ${PRODUCT_COLS} FROM products WHERE active ORDER BY added DESC, name`);
  const settings = Object.fromEntries(PUBLIC_SETTINGS.filter(k => k in s).map(k => [k, s[k]]));
  res.json({ settings, products: rows.map(rowToProduct), payments: { mpesa: mpesaEnabled() } });
}));

app.get('/api/images/:id', h(async (req, res) => {
  const r = await one(`SELECT mime, data FROM images WHERE id = $1`, [String(req.params.id).slice(0, 40)]);
  if (!r) throw new HttpError(404, 'Image not found');
  res.set({ 'Content-Type': r.mime, 'Cache-Control': 'public, max-age=31536000, immutable' });
  res.end(Buffer.from(r.data));
}));

// ---- orders ----
app.post('/api/orders', h(async (req, res) => {
  await limit('order:' + clientIp(req), 10, 3600);
  const b = req.body || {}, c = b.customer || {};
  const customer = {
    name: str(c.name, { max: 120, required: true, name: 'your name' }),
    phone: phone(c.phone),
    email: email(c.email),
    town: str(c.town, { max: 80, required: true, name: 'your town' }),
    address: str(c.address, { max: 300, name: 'delivery address' }),
    notes: str(c.notes, { max: 1000, name: 'notes' })
  };
  if (!Array.isArray(b.items) || !b.items.length) throw bad('Your bag is empty.');
  if (b.items.length > 30) throw bad('Too many different items in one order.');
  const wanted = new Map();
  for (const it of b.items) {
    const id = str(it?.id, { max: 80, required: true, name: 'product' });
    wanted.set(id, (wanted.get(id) || 0) + int(it.qty, { min: 1, max: 20, name: 'quantity', nullable: false }));
  }
  const rows = await q(`SELECT ${PRODUCT_COLS} FROM products WHERE id = ANY($1)`, [[...wanted.keys()]]);
  const found = new Map(rows.map(r => [r.id, rowToProduct(r)]));
  const items = [];
  for (const [id, qty] of wanted) {
    const p = found.get(id);
    if (!p || !canBuy(p)) throw bad(`${p ? p.name : 'An item in your bag'} can no longer be ordered online. Please remove it or send us an enquiry.`);
    if (qty > 20) throw bad('Maximum 20 of each item per order.');
    if (p.qty != null && p.avail === 'stock' && qty > p.qty) throw bad(`Only ${p.qty} of ${p.name} left in stock.`);
    items.push({ id: p.id, name: p.name, price: p.price, qty, avail: p.avail, image: p.images[0] || null });
  }
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const ref = 'XI-' + code(6), tok = token();
  await q(`INSERT INTO orders (ref, token, name, phone, email, town, address, notes, items, subtotal)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [ref, tok, customer.name, customer.phone, customer.email, customer.town, customer.address, customer.notes, JSON.stringify(items), subtotal]);
  notify(`New order ${ref} · ${kes(subtotal)}`, [
    `${customer.name} (${customer.phone}) placed order ${ref} for delivery to ${customer.town}.`,
    ...items.map(i => `${i.qty} x ${i.name} = ${kes(i.price * i.qty)}`),
    `Subtotal: ${kes(subtotal)}. Confirm availability and the delivery fee in the admin dashboard.`
  ]);
  res.status(201).json({ ref, token: tok, status: 'pending', subtotal, items });
}));

function publicOrder(o) {
  return {
    ref: o.ref, token: o.token, name: o.name, town: o.town, items: o.items,
    subtotal: Number(o.subtotal), deliveryFee: o.delivery_fee == null ? null : Number(o.delivery_fee),
    total: o.total == null ? null : Number(o.total), status: o.status, paymentStatus: o.payment_status,
    receipt: o.mpesa_receipt, createdAt: o.created_at, payable: o.status === 'awaiting_payment' && o.total != null && mpesaEnabled()
  };
}
// Customers reach an order with its secret token (from the confirmation link) or with ref + phone number.
async function orderForCustomer(req) {
  await limit('lookup:' + clientIp(req), 40, 600);
  const ref = String(req.params.ref || '').toUpperCase().slice(0, 20);
  const o = await one(`SELECT * FROM orders WHERE ref = $1`, [ref]);
  const tok = String(req.query.token || req.body?.token || '');
  const ph = String(req.query.phone || '').replace(/\D/g, '');
  const okTok = o && tok.length === o.token.length && crypto.timingSafeEqual(Buffer.from(tok), Buffer.from(o.token));
  const okPhone = o && ph.length >= 7 && o.phone.replace(/\D/g, '').slice(-9) === ph.slice(-9);
  if (!o || !(okTok || okPhone)) throw new HttpError(404, 'We could not find an order with those details.');
  return o;
}
app.get('/api/orders/:ref', h(async (req, res) => res.json(publicOrder(await orderForCustomer(req)))));

app.post('/api/orders/:ref/pay', h(async (req, res) => {
  if (!mpesaEnabled()) throw new HttpError(503, 'M-Pesa payments are not switched on yet. Please contact us on WhatsApp.');
  const o = await orderForCustomer(req);
  if (o.status !== 'awaiting_payment' || o.total == null) throw bad('This order is not ready for payment yet. We will message you once it is confirmed.');
  if (o.payment_status === 'paid') throw bad('This order is already paid.');
  await limit('pay:' + o.ref, 5, 600);
  const ph = kePhone(req.body?.phone || o.phone);
  if (!ph) throw bad('Enter a Safaricom number, for example 0712 345 678.');
  const recent = await one(`SELECT id FROM payments WHERE order_id = $1 AND status = 'pending' AND created_at > now() - interval '60 seconds'`, [o.id]);
  if (recent) throw bad('A payment request was just sent. Check your phone, or wait a minute to try again.');
  const r = await stkPush({ phone: ph, amount: Number(o.total), reference: o.ref.replace('-', ''), description: 'Order ' + o.ref });
  await q(`INSERT INTO payments (order_id, checkout_request_id, merchant_request_id, phone, amount) VALUES ($1,$2,$3,$4,$5)`,
    [o.id, r.checkoutRequestId, r.merchantRequestId, ph, o.total]);
  await q(`UPDATE orders SET payment_status = 'pending', updated_at = now() WHERE id = $1 AND payment_status <> 'paid'`, [o.id]);
  res.json({ ok: true, message: 'Check your phone and enter your M-Pesa PIN to pay.' });
}));

// Latest payment state. If the callback has not arrived after 20 seconds, ask Daraja directly.
app.get('/api/orders/:ref/payment', h(async (req, res) => {
  let o = await orderForCustomer(req);
  const p = await one(`SELECT * FROM payments WHERE order_id = $1 ORDER BY id DESC LIMIT 1`, [o.id]);
  if (p && p.status === 'pending' && mpesaEnabled() && Date.now() - new Date(p.created_at).getTime() > 20000) {
    try {
      const r = await stkQuery(p.checkout_request_id);
      if (r.done) await settlePayment({ checkoutRequestId: p.checkout_request_id, paid: r.paid, code: r.code, desc: r.desc, amount: r.paid ? Number(p.amount) : null, receipt: null, raw: { query: r } });
    } catch (e) { console.error('stk query failed', e.message); }
    o = await one(`SELECT * FROM orders WHERE id = $1`, [o.id]);
  }
  const last = await one(`SELECT status, result_desc FROM payments WHERE order_id = $1 ORDER BY id DESC LIMIT 1`, [o.id]);
  res.json({ status: o.status, paymentStatus: o.payment_status, receipt: o.mpesa_receipt, message: last?.status === 'failed' ? last.result_desc : null });
}));

// Reduce tracked stock once an order is paid.
async function takeStock(items) {
  for (const it of items) await q(`UPDATE products SET qty = GREATEST(qty - $2, 0), updated_at = now() WHERE id = $1 AND qty IS NOT NULL`, [it.id, it.qty]);
}

// Record a payment result once. Only a pending payment can change, so repeated callbacks are harmless.
async function settlePayment({ checkoutRequestId, paid, code: rc, desc, amount, receipt, raw }) {
  const p = await one(`SELECT * FROM payments WHERE checkout_request_id = $1`, [checkoutRequestId]);
  if (!p || p.status !== 'pending') return false;
  const ok = paid && amount != null && amount >= Number(p.amount);
  const upd = await q(`UPDATE payments SET status = $2, result_code = $3, result_desc = $4, receipt = $5, raw = $6, updated_at = now()
                       WHERE id = $1 AND status = 'pending' RETURNING id`,
    [p.id, ok ? 'paid' : 'failed', rc, ok ? desc : (paid ? 'Amount did not match the order total' : desc), receipt, JSON.stringify(raw || {})]);
  if (!upd.length) return false;
  if (ok) {
    const o = await one(`UPDATE orders SET status = 'paid', payment_status = 'paid', paid_amount = $2, mpesa_receipt = $3, updated_at = now()
                         WHERE id = $1 AND payment_status <> 'paid' RETURNING *`, [p.order_id, amount, receipt]);
    if (o) {
      await takeStock(o.items);
      notify(`Paid: order ${o.ref} · ${kes(amount)}`, [`M-Pesa payment received for order ${o.ref}${receipt ? ` (receipt ${receipt})` : ''}.`, `Customer: ${o.name}, ${o.phone}, ${o.town}.`]);
    }
  } else {
    await q(`UPDATE orders SET payment_status = 'failed', updated_at = now() WHERE id = $1 AND payment_status = 'pending'`, [p.order_id]);
  }
  return true;
}

// Safaricom posts here. The secret in the path keeps others from faking results.
app.post('/api/mpesa/callback/:secret', h(async (req, res) => {
  if (!callbackSecretOk(req.params.secret)) throw new HttpError(404, 'Not found');
  const r = parseCallback(req.body);
  if (r) await settlePayment({ ...r, raw: req.body });
  res.json({ ResultCode: 0, ResultDesc: 'Accepted' });
}));

// ---- import requests ----
app.post('/api/requests', h(async (req, res) => {
  await limit('request:' + clientIp(req), 6, 3600);
  const b = req.body || {};
  const r = {
    name: str(b.name, { max: 120, required: true, name: 'your name' }),
    phone: phone(b.phone),
    email: email(b.email),
    category: str(b.category, { max: 80, name: 'category' }),
    product: str(b.product, { max: 200, required: true, name: 'the product name' }),
    brand: str(b.brand, { max: 120, name: 'brand or model' }),
    link: url(b.link),
    description: str(b.description, { max: 2000, name: 'description' }),
    budget: str(b.budget, { max: 80, name: 'budget' })
  };
  const ref = 'RQ-' + code(6);
  await q(`INSERT INTO requests (ref, name, phone, email, category, product, brand, link, description, budget)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
    [ref, r.name, r.phone, r.email, r.category, r.product, r.brand, r.link, r.description, r.budget]);
  notify(`New import request ${ref}: ${r.product}`, [
    `${r.name} (${r.phone}${r.email ? ', ' + r.email : ''}) asked for: ${r.product}${r.brand ? ' · ' + r.brand : ''}.`,
    r.category ? `Category: ${r.category}` : '', r.budget ? `Budget: ${r.budget}` : '', r.link ? `Link: ${r.link}` : '', r.description || ''
  ].filter(Boolean));
  res.status(201).json({ ref });
}));

/* ================= admin ================= */
app.get('/api/admin/me', (req, res) => res.json({ admin: currentAdmin(req), configured: adminConfigured(), mpesa: mpesaEnabled() }));
app.post('/api/admin/login', h(async (req, res) => res.json({ admin: await login(req, res) })));
app.post('/api/admin/logout', (req, res) => { logout(req, res); res.json({ ok: true }); });

const admin = express.Router();
admin.use(requireAdmin);

admin.get('/stats', h(async (req, res) => {
  const [o] = await q(`SELECT
      count(*) FILTER (WHERE status = 'pending')::int AS pending,
      count(*) FILTER (WHERE status = 'awaiting_payment')::int AS awaiting,
      count(*) FILTER (WHERE status = 'paid')::int AS to_dispatch,
      coalesce(sum(paid_amount) FILTER (WHERE payment_status = 'paid' AND created_at > now() - interval '30 days'), 0)::bigint AS revenue30,
      count(*)::int AS total FROM orders`);
  const [r] = await q(`SELECT count(*) FILTER (WHERE status = 'new')::int AS new, count(*)::int AS total FROM requests`);
  const [p] = await q(`SELECT count(*) FILTER (WHERE active)::int AS active, count(*) FILTER (WHERE sample)::int AS sample,
      count(*) FILTER (WHERE qty IS NOT NULL AND qty <= 2 AND avail = 'stock' AND active)::int AS low FROM products`);
  res.json({ orders: { ...o, revenue30: Number(o.revenue30) }, requests: r, products: p });
}));

// orders
const adminOrder = o => ({ ...o, subtotal: Number(o.subtotal), delivery_fee: o.delivery_fee == null ? null : Number(o.delivery_fee), total: o.total == null ? null : Number(o.total), paid_amount: o.paid_amount == null ? null : Number(o.paid_amount) });
admin.get('/orders', h(async (req, res) => {
  const st = req.query.status;
  const rows = st && ORDER_STATUS.includes(st)
    ? await q(`SELECT * FROM orders WHERE status = $1 ORDER BY created_at DESC LIMIT 500`, [st])
    : await q(`SELECT * FROM orders ORDER BY created_at DESC LIMIT 500`);
  res.json(rows.map(adminOrder));
}));
admin.get('/orders/:id', h(async (req, res) => {
  const o = await one(`SELECT * FROM orders WHERE id = $1`, [int(req.params.id, { min: 1, nullable: false })]);
  if (!o) throw new HttpError(404, 'Order not found');
  const payments = await q(`SELECT id, phone, amount, status, result_desc, receipt, created_at FROM payments WHERE order_id = $1 ORDER BY id DESC`, [o.id]);
  res.json({ ...adminOrder(o), payments: payments.map(p => ({ ...p, amount: Number(p.amount) })) });
}));
admin.patch('/orders/:id', h(async (req, res) => {
  const id = int(req.params.id, { min: 1, nullable: false });
  const o = await one(`SELECT * FROM orders WHERE id = $1`, [id]);
  if (!o) throw new HttpError(404, 'Order not found');
  const b = req.body || {};
  let fee = o.delivery_fee == null ? null : Number(o.delivery_fee), status = o.status, pay = o.payment_status, receipt = o.mpesa_receipt, paidAmount = o.paid_amount;
  if ('delivery_fee' in b) fee = int(b.delivery_fee, { min: 0, max: 5e7, name: 'Delivery fee' });
  if ('status' in b) status = oneOf(b.status, ORDER_STATUS, 'Status');
  if (status === 'awaiting_payment' && fee == null) throw bad('Set the delivery fee (0 if free) before asking for payment.');
  if (b.mark_paid) { // payment taken outside the site (cash, manual Paybill)
    pay = 'paid'; status = ['dispatched', 'delivered'].includes(status) ? status : 'paid';
    receipt = str(b.mark_paid.receipt, { max: 60, name: 'receipt' }) || receipt;
    paidAmount = fee == null ? Number(o.subtotal) : Number(o.subtotal) + fee;
  }
  const total = fee == null ? null : Number(o.subtotal) + fee;
  const note = 'admin_note' in b ? str(b.admin_note, { max: 2000, name: 'note' }) : o.admin_note;
  const u = await one(`UPDATE orders SET delivery_fee = $2, total = $3, status = $4, payment_status = $5, mpesa_receipt = $6, paid_amount = $7, admin_note = $8, updated_at = now()
                       WHERE id = $1 RETURNING *`, [id, fee, total, status, pay, receipt, paidAmount, note]);
  if (b.mark_paid && o.payment_status !== 'paid') await takeStock(u.items);
  res.json(adminOrder(u));
}));

// requests
admin.get('/requests', h(async (req, res) => {
  const st = req.query.status;
  res.json(st && REQ_STATUS.includes(st)
    ? await q(`SELECT * FROM requests WHERE status = $1 ORDER BY created_at DESC LIMIT 500`, [st])
    : await q(`SELECT * FROM requests ORDER BY created_at DESC LIMIT 500`));
}));
admin.patch('/requests/:id', h(async (req, res) => {
  const id = int(req.params.id, { min: 1, nullable: false }), b = req.body || {};
  const r = await one(`SELECT * FROM requests WHERE id = $1`, [id]);
  if (!r) throw new HttpError(404, 'Request not found');
  const status = 'status' in b ? oneOf(b.status, REQ_STATUS, 'Status') : r.status;
  const note = 'admin_note' in b ? str(b.admin_note, { max: 2000, name: 'note' }) : r.admin_note;
  res.json(await one(`UPDATE requests SET status = $2, admin_note = $3, updated_at = now() WHERE id = $1 RETURNING *`, [id, status, note]));
}));

// products
function cleanProduct(b, id) {
  const cat = oneOf(b.cat, CATS, 'Category');
  const p = {
    id,
    name: str(b.name, { max: 160, required: true, name: 'a product name' }),
    cat,
    type: str(b.type, { max: 80, name: 'type' }) || '',
    brand: str(b.brand, { max: 80, name: 'brand' }) || '',
    price: int(b.price, { min: 0, max: 1e10, name: 'Price' }),
    avail: oneOf(b.avail, AVAIL, 'Availability'),
    qty: int(b.qty, { min: 0, max: 1e6, name: 'Stock quantity' }),
    images: (Array.isArray(b.images) ? b.images : []).slice(0, 12).map(x => str(x, { max: 200, name: 'image' })).filter(Boolean),
    desc: str(b.desc, { max: 4000, name: 'description' }) || '',
    specs: {},
    vehicle: null,
    isNew: !!b.isNew, pick: !!b.pick, featured: !!b.featured,
    popularity: int(b.popularity, { min: 0, max: 1e6, name: 'Popularity' }) || 0,
    added: /^\d{4}-\d{2}-\d{2}$/.test(b.added || '') ? b.added : new Date().toISOString().slice(0, 10),
    active: b.active !== false, sample: !!b.sample
  };
  for (const im of p.images) if (!/^(\/api\/images\/[A-Za-z0-9]+|[a-z0-9-]+)$/.test(im)) throw bad('Image reference is not valid.');
  if (b.specs && typeof b.specs === 'object') {
    for (const [k, v] of Object.entries(b.specs).slice(0, 30)) {
      const kk = str(k, { max: 60, name: 'spec name' }), vv = str(v, { max: 200, name: 'spec value' });
      if (kk && vv) p.specs[kk] = vv;
    }
  }
  if (cat === 'cars') {
    const v = b.vehicle || {};
    p.vehicle = {
      make: str(v.make, { max: 60, required: true, name: 'the vehicle make' }),
      model: str(v.model, { max: 60, required: true, name: 'the vehicle model' }),
      year: int(v.year, { min: 1950, max: 2100, name: 'Year', nullable: false }),
      fuel: str(v.fuel, { max: 30, name: 'fuel' }) || 'Petrol',
      trans: str(v.trans, { max: 30, name: 'transmission' }) || 'Automatic',
      body: str(v.body, { max: 30, name: 'body type' }) || p.type || 'SUV',
      mileage: int(v.mileage, { min: 0, max: 2e6, name: 'Mileage' }),
      condition: str(v.condition, { max: 200, name: 'condition' }) || '',
      ukPrice: int(v.ukPrice, { min: 0, max: 1e8, name: 'UK price' })
    };
  }
  return p;
}
admin.get('/products', h(async (req, res) => res.json((await q(`SELECT ${PRODUCT_COLS} FROM products ORDER BY updated_at DESC`)).map(rowToProduct))));
admin.post('/products', h(async (req, res) => {
  const b = req.body || {};
  let id = slug(b.id || b.name || '') || 'item';
  if (await one(`SELECT 1 FROM products WHERE id = $1`, [id])) id = id.slice(0, 52) + '-' + code(4).toLowerCase();
  const p = cleanProduct({ ...b, sample: false }, id);
  await insertProduct(p);
  res.status(201).json(p);
}));
admin.put('/products/:id', h(async (req, res) => {
  const old = await one(`SELECT ${PRODUCT_COLS} FROM products WHERE id = $1`, [req.params.id]);
  if (!old) throw new HttpError(404, 'Product not found');
  const p = cleanProduct({ ...req.body, sample: req.body?.sample ?? old.sample }, old.id);
  const v = productParams(p);
  await q(`UPDATE products SET name=$2, cat=$3, type=$4, brand=$5, price=$6, avail=$7, qty=$8, images=$9, description=$10, specs=$11, vehicle=$12,
           is_new=$13, pick=$14, featured=$15, popularity=$16, added=$17, active=$18, sample=$19, updated_at=now() WHERE id=$1`, v);
  res.json(p);
}));
admin.delete('/products/:id', h(async (req, res) => {
  const r = await q(`DELETE FROM products WHERE id = $1 RETURNING id`, [req.params.id]);
  if (!r.length) throw new HttpError(404, 'Product not found');
  res.json({ ok: true });
}));
admin.post('/products/remove-samples', h(async (req, res) => {
  const r = await q(`DELETE FROM products WHERE sample RETURNING id`);
  res.json({ removed: r.length });
}));

// images: raw upload, content type image/jpeg, image/png or image/webp, up to 4 MB
admin.post('/images', express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '4mb' }), h(async (req, res) => {
  const buf = req.body;
  if (!Buffer.isBuffer(buf) || buf.length < 100) throw bad('Please upload a JPEG, PNG or WebP image.');
  const isJpg = buf[0] === 0xff && buf[1] === 0xd8, isPng = buf.slice(0, 4).toString('hex') === '89504e47',
    isWebp = buf.slice(0, 4).toString() === 'RIFF' && buf.slice(8, 12).toString() === 'WEBP';
  const mime = isJpg ? 'image/jpeg' : isPng ? 'image/png' : isWebp ? 'image/webp' : null;
  if (!mime) throw bad('That file is not a JPEG, PNG or WebP image.');
  const id = code(14);
  await q(`INSERT INTO images (id, mime, data) VALUES ($1,$2,$3)`, [id, mime, buf]);
  res.status(201).json({ url: '/api/images/' + id });
}));

// settings
admin.get('/settings', h(async (req, res) => res.json(await getSettings())));
admin.put('/settings', h(async (req, res) => {
  const b = req.body || {}, s = b.social || {};
  const wa = String(b.whatsapp || '').replace(/\D/g, '');
  if ((wa && !/^\d{9,15}$/.test(wa)) || /[a-z]/i.test(String(b.whatsapp || ''))) throw bad('WhatsApp number: digits only with country code, e.g. 254712345678.');
  const settings = {
    brand: str(b.brand, { max: 80, name: 'brand' }) || 'Xavier Imports & Shop',
    tagline: str(b.tagline, { max: 120, name: 'tagline' }) || '',
    whatsapp: wa,
    phone: str(b.phone, { max: 40, name: 'phone' }) || '',
    email: email(b.email) || '',
    location: str(b.location, { max: 200, name: 'location' }) || '',
    social: { instagram: url(s.instagram) || '', facebook: url(s.facebook) || '', tiktok: url(s.tiktok) || '' },
    gbpToKes: Number(b.gbpToKes) > 0 && Number(b.gbpToKes) < 10000 ? Number(b.gbpToKes) : (() => { throw bad('Exchange rate must be a number, e.g. 170.'); })(),
    serviceFee: Number(b.serviceFee) >= 0 && Number(b.serviceFee) <= 1 ? Number(b.serviceFee) : (() => { throw bad('Sourcing fee must be between 0 and 1 (0.1 = 10%).'); })(),
    paymentNote: str(b.paymentNote, { max: 400, name: 'payment note' }) || ''
  };
  await q(`INSERT INTO settings (key, value) VALUES ('site', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`, [JSON.stringify(settings)]);
  res.json(settings);
}));

app.use('/api/admin', admin);

app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  if (err instanceof HttpError) return res.status(err.status).json({ error: err.message });
  if (err?.type === 'entity.too.large') return res.status(413).json({ error: 'That upload is too large.' });
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ error: 'Request was not valid JSON.' });
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on our side. Please try again.' });
});
