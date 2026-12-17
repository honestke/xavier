// End-to-end API tests: in-memory database, Safaricom's API replaced by a fake. Run with `npm test`.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

Object.assign(process.env, {
  PGLITE_DIR: 'memory', ADMIN_EMAIL: 'admin@test.local', ADMIN_PASSWORD: 'correct-horse-battery',
  SESSION_SECRET: 'x'.repeat(40), PUBLIC_URL: 'https://shop.test',
  MPESA_ENV: 'sandbox', MPESA_CONSUMER_KEY: 'k', MPESA_CONSUMER_SECRET: 's', MPESA_SHORTCODE: '174379',
  MPESA_PASSKEY: 'pk', MPESA_CALLBACK_SECRET: 'cb-secret-123'
});

const realFetch = globalThis.fetch;
const stk = [];   // STK pushes the fake Safaricom received
let queryResult = null;
globalThis.fetch = async (url, opts) => {
  const u = String(url);
  if (u.includes('safaricom.co.ke')) {
    const json = b => new Response(JSON.stringify(b), { status: 200, headers: { 'content-type': 'application/json' } });
    if (u.includes('/oauth/')) return json({ access_token: 'tok', expires_in: '3599' });
    if (u.includes('/stkpush/')) { const b = JSON.parse(opts.body); stk.push(b); return json({ ResponseCode: '0', CheckoutRequestID: 'ws_CO_' + stk.length, MerchantRequestID: 'm' + stk.length }); }
    if (u.includes('/stkpushquery/')) return json(queryResult || { errorCode: '500.001.1001', errorMessage: 'The transaction is being processed' });
  }
  return realFetch(url, opts);
};

const { app } = await import('../server/app.js');
const { closeDb } = await import('../server/db.js');
let server, base, cookie = '';

before(async () => { server = app.listen(0); await new Promise(r => server.once('listening', r)); base = `http://127.0.0.1:${server.address().port}/api`; });
after(async () => { server.close(); await closeDb(); });

async function call(method, path, body, headers = {}) {
  const r = await realFetch(base + path, {
    method, headers: { ...(body ? { 'content-type': 'application/json' } : {}), ...(cookie ? { cookie } : {}), ...headers },
    body: body ? JSON.stringify(body) : undefined
  });
  const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
  return { status: r.status, body: await r.json().catch(() => null) };
}
const callback = (id, ok, amount, receipt = 'SLK4ABC123') => call('POST', '/mpesa/callback/cb-secret-123', { Body: { stkCallback: {
  MerchantRequestID: 'm', CheckoutRequestID: id, ResultCode: ok ? 0 : 1032, ResultDesc: ok ? 'The service request is processed successfully.' : 'Request cancelled by user',
  ...(ok ? { CallbackMetadata: { Item: [{ Name: 'Amount', Value: amount }, { Name: 'MpesaReceiptNumber', Value: receipt }, { Name: 'PhoneNumber', Value: 254712345678 }] } } : {})
} } });

let order;
test('shop data loads with sample products', async () => {
  const r = await call('GET', '/site');
  assert.equal(r.status, 200);
  assert.equal(r.body.products.length, 34);
  assert.equal(r.body.payments.mpesa, true);
  assert.ok(!('serviceFee' in r.body.settings) || typeof r.body.settings.serviceFee === 'number');
});

test('order validation', async () => {
  assert.equal((await call('POST', '/orders', { customer: { name: 'A', phone: '0712345678', town: 'Nairobi' }, items: [] })).status, 400);
  assert.equal((await call('POST', '/orders', { customer: { phone: '0712345678', town: 'Nairobi' }, items: [{ id: 'iphone-14', qty: 1 }] })).status, 400);
  const car = await call('POST', '/orders', { customer: { name: 'A', phone: '0712345678', town: 'Nairobi' }, items: [{ id: 'mazda-cx5-2019', qty: 1 }] });
  assert.equal(car.status, 400, 'cars cannot be bought from the bag');
  const fake = await call('POST', '/orders', { customer: { name: 'A', phone: '0712345678', town: 'Nairobi' }, items: [{ id: 'iphone-14', qty: 1, price: 1 }] });
  assert.equal(fake.body.subtotal, 78000, 'price always comes from the database, never the browser');
});

test('customer places an order; prices come from the server', async () => {
  const r = await call('POST', '/orders', { customer: { name: 'Wanjiku', phone: '0712 345 678', town: 'Nakuru' }, items: [{ id: 'iphone-14', qty: 2 }, { id: 'kitchen-blender', qty: 1 }] });
  assert.equal(r.status, 201);
  order = r.body;
  assert.match(order.ref, /^XI-[A-Z0-9]{6}$/);
  assert.equal(order.subtotal, order.items.reduce((s, i) => s + i.price * i.qty, 0));
});

test('order lookup needs the token or the phone number', async () => {
  assert.equal((await call('GET', `/orders/${order.ref}`)).status, 404);
  assert.equal((await call('GET', `/orders/${order.ref}?phone=0700000000`)).status, 404);
  assert.equal((await call('GET', `/orders/${order.ref}?token=wrong`)).status, 404);
  assert.equal((await call('GET', `/orders/${order.ref}?phone=0712345678`)).status, 200);
  const r = await call('GET', `/orders/${order.ref}?token=${order.token}`);
  assert.equal(r.body.status, 'pending');
  assert.equal(r.body.payable, false);
});

test('cannot pay before the shop confirms the order', async () => {
  const r = await call('POST', `/orders/${order.ref}/pay`, { token: order.token, phone: '0712345678' });
  assert.equal(r.status, 400);
  assert.equal(stk.length, 0);
});

test('admin routes need sign-in; wrong password refused', async () => {
  assert.equal((await call('GET', '/admin/orders')).status, 401);
  assert.equal((await call('POST', '/admin/login', { email: 'admin@test.local', password: 'nope' })).status, 401);
  const r = await call('POST', '/admin/login', { email: 'admin@test.local', password: 'correct-horse-battery' });
  assert.equal(r.status, 200);
  assert.ok(cookie.startsWith('xi_admin='));
});

test('admin rejects forged or cross-site requests', async () => {
  const saved = cookie;
  cookie = 'xi_admin=' + Buffer.from(JSON.stringify({ e: 'admin@test.local', x: Date.now() + 1e6 })).toString('base64url') + '.forged';
  assert.equal((await call('GET', '/admin/orders')).status, 401);
  cookie = saved;
  const r = await realFetch(base + '/admin/products/remove-samples', { method: 'POST', headers: { cookie, 'content-type': 'application/x-www-form-urlencoded' }, body: 'a=1' });
  assert.equal(r.status, 415);
  const o = await realFetch(base + '/admin/settings', { method: 'PUT', headers: { cookie, 'content-type': 'application/json', origin: 'https://evil.example' }, body: '{}' });
  assert.equal(o.status, 403);
});

test('admin confirms the order with a delivery fee', async () => {
  const list = (await call('GET', '/admin/orders')).body;
  const o = list.find(x => x.ref === order.ref);
  assert.equal((await call('PATCH', `/admin/orders/${o.id}`, { status: 'awaiting_payment' })).status, 400, 'fee required first');
  const r = await call('PATCH', `/admin/orders/${o.id}`, { delivery_fee: 600, status: 'awaiting_payment' });
  assert.equal(r.body.total, order.subtotal + 600);
  order.id = o.id; order.total = r.body.total;
  const pub = await call('GET', `/orders/${order.ref}?token=${order.token}`);
  assert.equal(pub.body.payable, true);
});

test('failed M-Pesa payment, then a successful one', async () => {
  let r = await call('POST', `/orders/${order.ref}/pay`, { token: order.token, phone: '0712345678' });
  assert.equal(r.status, 200);
  assert.equal(stk.length, 1);
  assert.equal(stk[0].Amount, order.total);
  assert.equal(stk[0].PhoneNumber, '254712345678');
  assert.equal(stk[0].CallBackURL, 'https://shop.test/api/mpesa/callback/cb-secret-123');

  assert.equal((await call('POST', `/orders/${order.ref}/pay`, { token: order.token })).status, 400, 'no double prompt within a minute');
  assert.equal((await call('POST', '/mpesa/callback/wrong-secret', {})).status, 404);

  await callback('ws_CO_1', false);
  r = await call('GET', `/orders/${order.ref}/payment?token=${order.token}`);
  assert.equal(r.body.paymentStatus, 'failed');
  assert.equal(r.body.message, 'Request cancelled by user');

  // second attempt; age the first so the one-minute guard passes
  const { q } = await import('../server/db.js');
  await q(`UPDATE payments SET created_at = now() - interval '2 minutes'`);
  r = await call('POST', `/orders/${order.ref}/pay`, { token: order.token, phone: '254712345678' });
  assert.equal(r.status, 200);

  // underpayment is not accepted as paid
  await q(`INSERT INTO payments (order_id, checkout_request_id, phone, amount) VALUES ($1, 'ws_CO_under', '254712345678', $2)`, [order.id, order.total]);
  await callback('ws_CO_under', true, 10, 'UNDERPAY01');
  r = await call('GET', `/orders/${order.ref}?token=${order.token}`);
  assert.notEqual(r.body.paymentStatus, 'paid');

  await callback('ws_CO_2', true, order.total);
  await callback('ws_CO_2', true, order.total);   // Safaricom may repeat a callback
  r = await call('GET', `/orders/${order.ref}?token=${order.token}`);
  assert.equal(r.body.status, 'paid');
  assert.equal(r.body.paymentStatus, 'paid');
  assert.equal(r.body.receipt, 'SLK4ABC123');
  assert.equal((await call('POST', `/orders/${order.ref}/pay`, { token: order.token })).status, 400, 'cannot pay twice');
});

test('payment confirmed by status query when the callback never arrives', async () => {
  const o = (await call('POST', '/orders', { customer: { name: 'B', phone: '0722000111', town: 'Mombasa' }, items: [{ id: 'kitchen-blender', qty: 1 }] })).body;
  const id = (await call('GET', '/admin/orders')).body.find(x => x.ref === o.ref).id;
  await call('PATCH', `/admin/orders/${id}`, { delivery_fee: 0, status: 'awaiting_payment' });
  await call('POST', `/orders/${o.ref}/pay`, { token: o.token });
  const { q } = await import('../server/db.js');
  await q(`UPDATE payments SET created_at = now() - interval '30 seconds' WHERE order_id = $1`, [id]);
  let r = await call('GET', `/orders/${o.ref}/payment?token=${o.token}`);
  assert.equal(r.body.paymentStatus, 'pending', 'still processing');
  queryResult = { ResponseCode: '0', ResultCode: '0', ResultDesc: 'The service request is processed successfully.' };
  r = await call('GET', `/orders/${o.ref}/payment?token=${o.token}`);
  assert.equal(r.body.paymentStatus, 'paid');
  queryResult = null;
});

test('import request is saved and visible to admin', async () => {
  assert.equal((await call('POST', '/requests', { name: 'C', phone: '0712345678' })).status, 400);
  assert.equal((await call('POST', '/requests', { name: 'C', phone: '0712345678', product: 'X', link: 'javascript:alert(1)' })).status, 400);
  const r = await call('POST', '/requests', { name: 'Otieno', phone: '0712345678', product: 'MacBook Pro 16 M4', link: 'https://www.backmarket.co.uk/en-gb/p/macbook', budget: 'KES 300,000' });
  assert.equal(r.status, 201);
  const list = (await call('GET', '/admin/requests')).body;
  assert.equal(list[0].ref, r.body.ref);
  assert.equal((await call('PATCH', `/admin/requests/${list[0].id}`, { status: 'quoted', admin_note: 'Quoted 285k' })).body.status, 'quoted');
});

test('admin manages products, photos and settings', async () => {
  const png = Buffer.from('89504e470d0a1a0a' + '00'.repeat(120), 'hex');
  let r = await realFetch(base + '/admin/images', { method: 'POST', headers: { cookie, 'content-type': 'image/png' }, body: png });
  assert.equal(r.status, 201);
  const { url } = await r.json();
  assert.equal((await realFetch(base.replace('/api', '') + url)).headers.get('content-type'), 'image/png');
  r = await realFetch(base + '/admin/images', { method: 'POST', headers: { cookie, 'content-type': 'image/jpeg' }, body: Buffer.from('<script>'.repeat(20)) });
  assert.equal(r.status, 400, 'non-images refused');

  const p = await call('POST', '/admin/products', { name: 'Samsung Galaxy S25', cat: 'electronics', brand: 'Samsung', price: 120000, avail: 'stock', qty: 2, images: [url], specs: { Storage: '256GB' } });
  assert.equal(p.status, 201);
  assert.equal(p.body.id, 'samsung-galaxy-s25');
  assert.equal((await call('POST', '/admin/products', { name: 'Car', cat: 'cars', avail: 'import' })).status, 400, 'vehicles need make/model/year');
  assert.equal((await call('PUT', '/admin/products/samsung-galaxy-s25', { ...p.body, price: 115000 })).body.price, 115000);

  // stock goes down when an order is paid
  const o = (await call('POST', '/orders', { customer: { name: 'D', phone: '0712345678', town: 'Kisumu' }, items: [{ id: 'samsung-galaxy-s25', qty: 2 }] })).body;
  assert.equal((await call('POST', '/orders', { customer: { name: 'D', phone: '0712345678', town: 'Kisumu' }, items: [{ id: 'samsung-galaxy-s25', qty: 3 }] })).status, 400, 'cannot order more than in stock');
  const id = (await call('GET', '/admin/orders')).body.find(x => x.ref === o.ref).id;
  await call('PATCH', `/admin/orders/${id}`, { delivery_fee: 300, mark_paid: { receipt: 'CASH' } });
  const prods = (await call('GET', '/admin/products')).body;
  assert.equal(prods.find(x => x.id === 'samsung-galaxy-s25').qty, 0, 'stock goes down when an order is marked paid');

  assert.equal((await call('PUT', '/admin/settings', { whatsapp: 'abc', gbpToKes: 170, serviceFee: 0.1 })).status, 400);
  r = await call('PUT', '/admin/settings', { brand: 'Xavier Imports & Shop', whatsapp: '+254 711 000 111', gbpToKes: 168.5, serviceFee: 0.12, social: { instagram: 'https://instagram.com/xavier' } });
  assert.equal(r.body.whatsapp, '254711000111');
  assert.equal((await call('GET', '/site')).body.settings.gbpToKes, 168.5);

  r = await call('POST', '/admin/products/remove-samples', {});
  assert.equal(r.body.removed, 34);
  assert.deepEqual((await call('GET', '/site')).body.products.map(x => x.id), ['samsung-galaxy-s25']);
  assert.equal((await call('DELETE', '/admin/products/samsung-galaxy-s25')).status, 200);
});

test('sign out ends the session', async () => {
  await call('POST', '/admin/logout', {});
  cookie = '';
  assert.equal((await call('GET', '/admin/stats')).status, 401);
});
