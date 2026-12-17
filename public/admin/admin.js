{
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const kes = n => n == null ? '—' : 'KES ' + Number(n).toLocaleString('en-KE');
const when = d => new Date(d).toLocaleString('en-KE', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
const imgSrc = i => !i ? '' : i.startsWith('/') ? i : `/img/${i}.jpg`;
const digits = p => { const d = String(p || '').replace(/\D/g, ''); return d.startsWith('0') ? '254' + d.slice(1) : d; };

const ORDER_ST = { pending: 'New', awaiting_payment: 'Awaiting payment', paid: 'Paid', dispatched: 'Dispatched', delivered: 'Delivered', cancelled: 'Cancelled' };
const REQ_ST = { new: 'New', quoted: 'Quoted', ordered: 'Ordered', closed: 'Closed' };
const AVAIL = { stock: 'In stock', import: 'Available for import', request: 'On request' };
const CATS = { cars: 'Cars & Automotive', electronics: 'Electronics & Technology', home: 'Home & Appliances', lifestyle: 'Lifestyle & General' };
const pill = (k, label) => `<span class="pill s-${esc(k)}">${esc(label)}</span>`;

let me = null, mpesa = false, products = [], settings = {};

async function api(path, opts = {}) {
  const o = { credentials: 'same-origin', ...opts, headers: { ...(opts.headers || {}) } };
  if (o.body && !(o.body instanceof Blob)) { o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(o.body); }
  const r = await fetch('/api' + path, o);
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && path !== '/admin/login') { showLogin(); throw new Error(j.error || 'Please sign in.'); }
  if (!r.ok) throw new Error(j.error || 'Request failed');
  return j;
}
function toast(msg, bad = false) {
  const t = $('#toast'); t.textContent = msg; t.className = 'toast on' + (bad ? ' bad' : '');
  clearTimeout(toast.t); toast.t = setTimeout(() => t.className = 'toast', 3200);
}
const fail = e => toast(e.message, true);

/* ---------- auth ---------- */
function showLogin() { $('#shell').hidden = true; $('#login').hidden = false; $('#loginForm [name=email]').focus(); }
$('#loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  const f = new FormData(e.target); $('#loginErr').textContent = '';
  try { await api('/admin/login', { method: 'POST', body: { email: f.get('email'), password: f.get('password') } }); e.target.reset(); boot(); }
  catch (err) { $('#loginErr').textContent = err.message; }
});
$('#logout').addEventListener('click', async () => { await api('/admin/logout', { method: 'POST', body: {} }).catch(() => {}); showLogin(); });

/* ---------- modal ---------- */
function modal(html) { $('#mbody').innerHTML = html; $('#modal').hidden = false; $('#modal .mbox').scrollTop = 0; }
function closeModal() { $('#modal').hidden = true; $('#mbody').innerHTML = ''; }
$('#modal').addEventListener('click', e => { if (e.target.id === 'modal' || e.target.closest('[data-close]')) closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden) closeModal(); });

/* ---------- overview ---------- */
async function overview(v) {
  const s = await api('/admin/stats');
  v.innerHTML = `<h1>Overview</h1>
  ${!mpesa ? `<div class="note">M-Pesa payments are <b>off</b>. Customers can still order; you confirm on WhatsApp and mark orders paid by hand. Add the MPESA_* settings on the server to let customers pay by STK push.</div>` : ''}
  ${s.products.sample ? `<div class="note">${s.products.sample} sample products are still showing in the shop. Add your real products, then remove the samples on the <a href="#products">Products</a> tab.</div>` : ''}
  <div class="stats">
    <div class="stat"><b>${s.orders.pending}</b><span>New orders to confirm</span><br><a href="#orders">Open orders →</a></div>
    <div class="stat"><b>${s.orders.awaiting}</b><span>Waiting for payment</span></div>
    <div class="stat"><b>${s.orders.to_dispatch}</b><span>Paid, ready to dispatch</span></div>
    <div class="stat"><b>${kes(s.orders.revenue30)}</b><span>Paid in the last 30 days</span></div>
    <div class="stat"><b>${s.requests.new}</b><span>New import requests</span><br><a href="#requests">Open requests →</a></div>
    <div class="stat"><b>${s.products.active}</b><span>Products in the shop${s.products.low ? ` · ${s.products.low} low on stock` : ''}</span></div>
  </div>
  <div class="panel"><h3>How orders work</h3>
   <ol class="muted"><li>A customer checks out. The order appears here as <b>New</b>, and on WhatsApp if they choose.</li>
   <li>You check availability, set the delivery fee and press <b>Confirm &amp; request payment</b>.</li>
   <li>${mpesa ? 'The customer pays from their order page with an M-Pesa prompt; the order turns <b>Paid</b> by itself.' : 'You send your Paybill or Till on WhatsApp and press <b>Mark as paid</b> once the money arrives.'}</li>
   <li>Mark it <b>Dispatched</b>, then <b>Delivered</b>. The customer sees each step on their order page.</li></ol></div>`;
  badges(s);
}
function badges(s) { $('#nOrders').textContent = s.orders.pending || ''; $('#nRequests').textContent = s.requests.new || ''; }

/* ---------- orders ---------- */
let orderFilter = '';
async function orders(v) {
  const list = await api('/admin/orders' + (orderFilter ? '?status=' + orderFilter : ''));
  v.innerHTML = `<h1>Orders</h1>
  <div class="bar"><select id="of"><option value="">All orders</option>${Object.entries(ORDER_ST).map(([k, l]) => `<option value="${k}" ${k === orderFilter ? 'selected' : ''}>${l}</option>`).join('')}</select>
  <span class="muted small">${list.length} shown</span></div>
  <div class="tw"><table><thead><tr><th>Order</th><th>Customer</th><th class="hide-sm">Items</th><th>Total</th><th>Status</th><th class="hide-sm">Placed</th></tr></thead><tbody>
  ${list.map(o => `<tr class="click" data-order="${o.id}"><td class="mono nowrap">${esc(o.ref)}</td><td>${esc(o.name)}<br><span class="muted small">${esc(o.phone)} · ${esc(o.town)}</span></td>
   <td class="hide-sm small">${o.items.map(i => `${i.qty} × ${esc(i.name)}`).join('<br>')}</td><td class="nowrap">${kes(o.total ?? o.subtotal)}${o.total == null ? '<br><span class="muted small">+ delivery</span>' : ''}</td>
   <td>${pill(o.status, ORDER_ST[o.status])}${o.payment_status === 'failed' ? '<br>' + pill('failed', 'Payment failed') : ''}</td><td class="hide-sm small nowrap">${when(o.created_at)}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">No orders yet.</td></tr>'}
  </tbody></table></div>`;
  $('#of').onchange = e => { orderFilter = e.target.value; render(); };
}
async function openOrder(id) {
  const o = await api('/admin/orders/' + id);
  const link = `${location.origin}/?order=${encodeURIComponent(o.ref)}&t=${encodeURIComponent(o.token)}#track`;
  const msg = o.status === 'awaiting_payment'
    ? `Hello ${o.name}, your Xavier Imports order ${o.ref} is confirmed. Total: ${kes(o.total)} (including delivery ${kes(o.delivery_fee)}).${mpesa ? ' Pay with M-Pesa here:' : ' Track your order here:'} ${link}`
    : `Hello ${o.name}, an update on your Xavier Imports order ${o.ref}: ${ORDER_ST[o.status]}. Details: ${link}`;
  modal(`<h2>Order ${esc(o.ref)}</h2>
  <p>${pill(o.status, ORDER_ST[o.status])} ${pill(o.payment_status === 'paid' ? 'paid' : o.payment_status === 'failed' ? 'failed' : 'pending', 'Payment: ' + o.payment_status)}</p>
  <dl class="kv"><dt>Customer</dt><dd>${esc(o.name)}</dd><dt>Phone</dt><dd>${esc(o.phone)} · <a href="https://wa.me/${digits(o.phone)}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">WhatsApp them</a></dd>
   ${o.email ? `<dt>Email</dt><dd>${esc(o.email)}</dd>` : ''}<dt>Deliver to</dt><dd>${esc(o.town)}${o.address ? '<br>' + esc(o.address) : ''}</dd>
   ${o.notes ? `<dt>Customer notes</dt><dd>${esc(o.notes)}</dd>` : ''}<dt>Placed</dt><dd>${when(o.created_at)}</dd>
   ${o.mpesa_receipt ? `<dt>M-Pesa receipt</dt><dd class="mono">${esc(o.mpesa_receipt)}</dd>` : ''}<dt>Customer link</dt><dd class="small"><a href="${esc(link)}" target="_blank" rel="noopener">Order page</a> (send this so they can track and pay)</dd></dl>
  <table><thead><tr><th>Item</th><th>Qty</th><th>Price</th><th>Line</th></tr></thead><tbody>
   ${o.items.map(i => `<tr><td>${esc(i.name)} <span class="muted small">(${esc(AVAIL[i.avail] || i.avail)})</span></td><td>${i.qty}</td><td>${kes(i.price)}</td><td>${kes(i.price * i.qty)}</td></tr>`).join('')}
   <tr><td colspan="3">Subtotal</td><td>${kes(o.subtotal)}</td></tr><tr><td colspan="3">Delivery</td><td>${o.delivery_fee == null ? '<span class="muted">not set</span>' : kes(o.delivery_fee)}</td></tr>
   <tr><th colspan="3">Total</th><th>${o.total == null ? '—' : kes(o.total)}</th></tr></tbody></table>
  <form id="oForm" class="panel" style="margin-top:18px">
   <div class="grid2"><label>Delivery fee (KES)<input name="fee" type="number" min="0" step="1" value="${o.delivery_fee ?? ''}" placeholder="e.g. 500, or 0 for free"></label>
   <label>Status<select name="status">${Object.entries(ORDER_ST).map(([k, l]) => `<option value="${k}" ${k === o.status ? 'selected' : ''}>${l}</option>`).join('')}</select></label></div>
   <label>Private note<textarea name="note" placeholder="Only you see this">${esc(o.admin_note || '')}</textarea></label>
   <div class="actions">
    <button class="btn dark" type="submit">Save</button>
    ${o.status === 'pending' ? `<button class="btn gold" type="button" data-act="confirm">Confirm &amp; request payment</button>` : ''}
    ${o.payment_status !== 'paid' && o.status !== 'cancelled' ? `<button class="btn" type="button" data-act="paid">Mark as paid</button>` : ''}
    ${o.status === 'paid' ? `<button class="btn gold" type="button" data-act="dispatched">Mark dispatched</button>` : ''}
    ${o.status === 'dispatched' ? `<button class="btn gold" type="button" data-act="delivered">Mark delivered</button>` : ''}
    ${!['cancelled', 'delivered'].includes(o.status) ? `<button class="btn red" type="button" data-act="cancelled">Cancel order</button>` : ''}
   </div></form>
  ${o.payments.length ? `<h3>M-Pesa attempts</h3><table><thead><tr><th>When</th><th>Phone</th><th>Amount</th><th>Result</th></tr></thead><tbody>${o.payments.map(p => `<tr><td class="small">${when(p.created_at)}</td><td>${esc(p.phone)}</td><td>${kes(p.amount)}</td><td>${pill(p.status, p.status)} <span class="small muted">${esc(p.receipt || p.result_desc || '')}</span></td></tr>`).join('')}</tbody></table>` : ''}`);
  const f = $('#oForm');
  const save = async body => {
    try { await api('/admin/orders/' + o.id, { method: 'PATCH', body }); toast('Order updated'); await openOrder(o.id); render(); } catch (e) { fail(e); }
  };
  const fee = () => f.fee.value === '' ? null : Number(f.fee.value);
  f.addEventListener('submit', e => { e.preventDefault(); save({ delivery_fee: fee(), status: f.status.value, admin_note: f.note.value }); });
  f.addEventListener('click', e => {
    const a = e.target.closest('[data-act]')?.dataset.act; if (!a) return;
    if (a === 'confirm') {
      if (fee() == null) { toast('Enter the delivery fee first (0 if free).', true); f.fee.focus(); return; }
      return save({ delivery_fee: fee(), status: 'awaiting_payment', admin_note: f.note.value });
    }
    if (a === 'paid') {
      const receipt = prompt('M-Pesa receipt or payment reference (optional):', '');
      if (receipt === null) return;
      return save({ delivery_fee: fee(), mark_paid: { receipt }, admin_note: f.note.value });
    }
    if (a === 'cancelled' && !confirm('Cancel this order?')) return;
    save({ status: a, admin_note: f.note.value });
  });
}

/* ---------- requests ---------- */
let reqFilter = '';
async function requests(v) {
  const list = await api('/admin/requests' + (reqFilter ? '?status=' + reqFilter : ''));
  v.innerHTML = `<h1>Import requests</h1>
  <div class="bar"><select id="rf"><option value="">All requests</option>${Object.entries(REQ_ST).map(([k, l]) => `<option value="${k}" ${k === reqFilter ? 'selected' : ''}>${l}</option>`).join('')}</select><span class="muted small">${list.length} shown</span></div>
  <div class="tw"><table><thead><tr><th>Ref</th><th>Customer</th><th>Wants</th><th class="hide-sm">Budget</th><th>Status</th><th class="hide-sm">Received</th></tr></thead><tbody>
  ${list.map(r => `<tr class="click" data-req="${r.id}"><td class="mono nowrap">${esc(r.ref)}</td><td>${esc(r.name)}<br><span class="muted small">${esc(r.phone)}</span></td>
   <td>${esc(r.product)}${r.brand ? `<br><span class="muted small">${esc(r.brand)}</span>` : ''}</td><td class="hide-sm">${esc(r.budget || '—')}</td><td>${pill(r.status, REQ_ST[r.status])}</td><td class="hide-sm small nowrap">${when(r.created_at)}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">No requests yet.</td></tr>'}
  </tbody></table></div>`;
  $('#rf').onchange = e => { reqFilter = e.target.value; render(); };
  v._reqs = list;
}
function openRequest(r) {
  const msg = `Hello ${r.name}, thank you for your import request ${r.ref} (${r.product}). `;
  modal(`<h2>Request ${esc(r.ref)}</h2><p>${pill(r.status, REQ_ST[r.status])}</p>
  <dl class="kv"><dt>Customer</dt><dd>${esc(r.name)}</dd><dt>Phone</dt><dd>${esc(r.phone)} · <a href="https://wa.me/${digits(r.phone)}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">WhatsApp them</a></dd>
   ${r.email ? `<dt>Email</dt><dd><a href="mailto:${esc(r.email)}">${esc(r.email)}</a></dd>` : ''}<dt>Product</dt><dd><b>${esc(r.product)}</b></dd>
   ${r.category ? `<dt>Category</dt><dd>${esc(r.category)}</dd>` : ''}${r.brand ? `<dt>Brand / model</dt><dd>${esc(r.brand)}</dd>` : ''}
   ${r.link ? `<dt>Link</dt><dd><a href="${esc(r.link)}" target="_blank" rel="noopener noreferrer">${esc(r.link.length > 70 ? r.link.slice(0, 70) + '…' : r.link)}</a></dd>` : ''}
   ${r.budget ? `<dt>Budget</dt><dd>${esc(r.budget)}</dd>` : ''}${r.description ? `<dt>Details</dt><dd>${esc(r.description)}</dd>` : ''}<dt>Received</dt><dd>${when(r.created_at)}</dd></dl>
  <form id="rForm" class="panel"><label>Status<select name="status">${Object.entries(REQ_ST).map(([k, l]) => `<option value="${k}" ${k === r.status ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
   <label>Private note (quote given, supplier, etc.)<textarea name="note">${esc(r.admin_note || '')}</textarea></label><button class="btn dark">Save</button></form>`);
  $('#rForm').addEventListener('submit', async e => {
    e.preventDefault();
    try { await api('/admin/requests/' + r.id, { method: 'PATCH', body: { status: e.target.status.value, admin_note: e.target.note.value } }); toast('Request updated'); closeModal(); render(); } catch (err) { fail(err); }
  });
}

/* ---------- products ---------- */
let prodQ = '', prodCat = '';
async function productsView(v) {
  products = await api('/admin/products');
  const sample = products.filter(p => p.sample).length;
  const list = products.filter(p => (!prodCat || p.cat === prodCat) && (!prodQ || (p.name + ' ' + p.brand).toLowerCase().includes(prodQ.toLowerCase())));
  v.innerHTML = `<h1>Products</h1>
  ${sample ? `<div class="note">${sample} products are <b>samples</b> (made-up listings). <button class="link" id="rmSamples">Remove all sample products</button> once your own are in.</div>` : ''}
  <div class="bar"><button class="btn gold" id="addP">+ Add product</button><span class="grow"></span>
   <input id="pq" type="search" placeholder="Search products" value="${esc(prodQ)}"><select id="pc"><option value="">All categories</option>${Object.entries(CATS).map(([k, l]) => `<option value="${k}" ${k === prodCat ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
  <div class="tw"><table><thead><tr><th></th><th>Product</th><th>Price</th><th>Availability</th><th class="hide-sm">Stock qty</th><th class="hide-sm">Shown in</th></tr></thead><tbody>
  ${list.map(p => `<tr class="click" data-prod="${esc(p.id)}"><td>${p.images[0] ? `<img class="thumb" src="${esc(imgSrc(p.images[0]))}" alt="">` : '<span class="thumb none">No photo</span>'}</td>
   <td><b>${esc(p.name)}</b>${p.sample ? ' <span class="pill">sample</span>' : ''}<br><span class="muted small">${esc(CATS[p.cat])}${p.brand ? ' · ' + esc(p.brand) : ''}</span></td>
   <td class="nowrap">${p.price == null ? '<span class="muted">On request</span>' : kes(p.price)}</td>
   <td>${p.active ? pill(p.avail, AVAIL[p.avail]) : pill('hidden', 'Hidden')}</td><td class="hide-sm">${p.qty ?? '<span class="muted">—</span>'}</td>
   <td class="hide-sm small">${[p.isNew && 'New arrivals', p.pick && 'Top picks', p.featured && 'Featured'].filter(Boolean).join(', ') || '<span class="muted">—</span>'}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">No products.</td></tr>'}
  </tbody></table></div>`;
  $('#addP').onclick = () => editProduct(null);
  $('#pq').oninput = e => { prodQ = e.target.value; clearTimeout(productsView.t); productsView.t = setTimeout(() => { render().then(() => { const i = $('#pq'); i.focus(); i.setSelectionRange(i.value.length, i.value.length); }); }, 250); };
  $('#pc').onchange = e => { prodCat = e.target.value; render(); };
  const rm = $('#rmSamples');
  if (rm) rm.onclick = async () => {
    if (!confirm(`Delete all ${sample} sample products from the shop? Your own products stay.`)) return;
    try { const r = await api('/admin/products/remove-samples', { method: 'POST', body: {} }); toast(`Removed ${r.removed} sample products`); render(); } catch (e) { fail(e); }
  };
}

function editProduct(p) {
  const isNew = !p;
  p = p || { name: '', cat: 'electronics', type: '', brand: '', price: null, avail: 'stock', qty: null, images: [], desc: '', specs: {}, vehicle: null, isNew: true, pick: false, featured: false, popularity: 50, active: true };
  const v = p.vehicle || {};
  let images = [...p.images];
  modal(`<h2>${isNew ? 'Add product' : 'Edit product'}</h2>
  <form id="pForm">
   <label>Name<input name="name" required maxlength="160" value="${esc(p.name)}"></label>
   <div class="grid3"><label>Category<select name="cat">${Object.entries(CATS).map(([k, l]) => `<option value="${k}" ${k === p.cat ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label>Type<input name="type" value="${esc(p.type)}" placeholder="e.g. Smartphone, SUV, TV"></label>
    <label>Brand<input name="brand" value="${esc(p.brand)}"></label></div>
   <div class="grid3"><label>Price (KES)<input name="price" type="number" min="0" step="1" value="${p.price ?? ''}" placeholder="Empty = price on request"></label>
    <label>Availability<select name="avail">${Object.entries(AVAIL).map(([k, l]) => `<option value="${k}" ${k === p.avail ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
    <label>Stock quantity<input name="qty" type="number" min="0" step="1" value="${p.qty ?? ''}" placeholder="Empty = not tracked"></label></div>
   <p class="small muted" style="margin-top:-6px">Only choose <b>In stock</b> for items you physically have. Cars, items without a price and "On request" items can't go in the bag; customers enquire instead.</p>
   <label>Photos</label><div class="imgs" id="imgs"></div>
   <label class="btn sm" style="display:inline-flex;margin-bottom:14px">Upload photo<input id="up" type="file" accept="image/jpeg,image/png,image/webp" multiple hidden></label>
   <label>Description<textarea name="desc" maxlength="4000">${esc(p.desc)}</textarea></label>
   <fieldset><legend>Specifications</legend><div class="specs" id="specs"></div><button type="button" class="btn sm" id="addSpec" style="margin-bottom:12px">+ Add spec</button></fieldset>
   <fieldset id="veh" ${p.cat === 'cars' ? '' : 'hidden'}><legend>Vehicle details</legend>
    <div class="grid3"><label>Make<input name="v_make" value="${esc(v.make || '')}"></label><label>Model<input name="v_model" value="${esc(v.model || '')}"></label><label>Year<input name="v_year" type="number" min="1950" max="2100" value="${v.year ?? ''}"></label>
    <label>Fuel<select name="v_fuel">${['Petrol', 'Diesel', 'Hybrid', 'Electric'].map(x => `<option ${x === v.fuel ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
    <label>Transmission<select name="v_trans">${['Automatic', 'Manual'].map(x => `<option ${x === v.trans ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
    <label>Body<select name="v_body">${['SUV', 'Saloon', 'Hatchback', 'Pickup', 'Coupe', 'Estate', 'Van', 'Motorbike'].map(x => `<option ${x === v.body ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
    <label>Mileage (miles)<input name="v_mileage" type="number" min="0" value="${v.mileage ?? ''}"></label><label>UK price (£, private)<input name="v_ukPrice" type="number" min="0" value="${v.ukPrice ?? ''}"></label></div>
    <label>Condition<input name="v_condition" value="${esc(v.condition || '')}"></label></fieldset>
   <fieldset><legend>Where it shows</legend>
    <label class="check"><input type="checkbox" name="active" ${p.active ? 'checked' : ''}> Visible in the shop</label>
    <label class="check"><input type="checkbox" name="isNew" ${p.isNew ? 'checked' : ''}> New arrivals</label>
    <label class="check"><input type="checkbox" name="pick" ${p.pick ? 'checked' : ''}> Xavier top picks</label>
    <label class="check"><input type="checkbox" name="featured" ${p.featured ? 'checked' : ''}> Featured (cars page)</label>
    <label>Popularity (higher shows first when sorting by popular)<input name="popularity" type="number" min="0" value="${p.popularity || 0}"></label></fieldset>
   <p class="err" id="pErr" role="alert"></p>
   <div class="actions"><button class="btn dark" type="submit">${isNew ? 'Add product' : 'Save changes'}</button>${!isNew ? `<button class="btn red" type="button" id="delP">Delete</button>` : ''}</div>
  </form>`);
  const f = $('#pForm');
  const drawImgs = () => { $('#imgs').innerHTML = images.map((im, i) => `<figure><img src="${esc(imgSrc(im))}" alt=""><button type="button" data-rmimg="${i}" aria-label="Remove photo">×</button></figure>`).join('') || '<span class="muted small">No photos yet. The first photo is the main one.</span>'; };
  drawImgs();
  $('#imgs').onclick = e => { const i = e.target.dataset.rmimg; if (i != null) { images.splice(Number(i), 1); drawImgs(); } };
  $('#up').onchange = async e => {
    for (const file of e.target.files) {
      if (file.size > 4 * 1024 * 1024) { toast(`${file.name} is over 4 MB`, true); continue; }
      try { const r = await api('/admin/images', { method: 'POST', body: file, headers: { 'Content-Type': file.type } }); images.push(r.url); drawImgs(); }
      catch (err) { fail(err); }
    }
    e.target.value = '';
  };
  const specRow = (k = '', val = '') => `<div class="row"><input placeholder="e.g. Storage" value="${esc(k)}"><input placeholder="e.g. 256GB" value="${esc(val)}"><button type="button" class="btn sm" data-rmspec>×</button></div>`;
  $('#specs').innerHTML = Object.entries(p.specs || {}).map(([k, val]) => specRow(k, val)).join('');
  $('#addSpec').onclick = () => $('#specs').insertAdjacentHTML('beforeend', specRow());
  $('#specs').onclick = e => { if (e.target.closest('[data-rmspec]')) e.target.closest('.row').remove(); };
  f.cat.onchange = () => { $('#veh').hidden = f.cat.value !== 'cars'; };
  f.addEventListener('submit', async e => {
    e.preventDefault(); $('#pErr').textContent = '';
    const num = x => x === '' ? null : Number(x);
    const body = {
      ...(isNew ? {} : { added: p.added }),
      name: f.name.value, cat: f.cat.value, type: f.type.value, brand: f.brand.value, price: num(f.price.value), avail: f.avail.value, qty: num(f.qty.value),
      images, desc: f.desc.value, specs: Object.fromEntries($$('#specs .row').map(r => [r.children[0].value.trim(), r.children[1].value.trim()]).filter(([k, val]) => k && val)),
      isNew: f.isNew.checked, pick: f.pick.checked, featured: f.featured.checked, active: f.active.checked, popularity: num(f.popularity.value) || 0
    };
    if (body.cat === 'cars') body.vehicle = { make: f.v_make.value, model: f.v_model.value, year: num(f.v_year.value), fuel: f.v_fuel.value, trans: f.v_trans.value, body: f.v_body.value, mileage: num(f.v_mileage.value), condition: f.v_condition.value, ukPrice: num(f.v_ukPrice.value) };
    try {
      await api(isNew ? '/admin/products' : '/admin/products/' + encodeURIComponent(p.id), { method: isNew ? 'POST' : 'PUT', body });
      toast(isNew ? 'Product added' : 'Product saved'); closeModal(); render();
    } catch (err) { $('#pErr').textContent = err.message; }
  });
  const del = $('#delP');
  if (del) del.onclick = async () => {
    if (!confirm(`Delete "${p.name}" from the shop? This cannot be undone. (To hide it for now, untick "Visible in the shop" instead.)`)) return;
    try { await api('/admin/products/' + encodeURIComponent(p.id), { method: 'DELETE' }); toast('Product deleted'); closeModal(); render(); } catch (err) { fail(err); }
  };
}

/* ---------- settings ---------- */
async function settingsView(v) {
  settings = await api('/admin/settings');
  const s = settings, so = s.social || {};
  v.innerHTML = `<h1>Settings</h1><form id="sForm" class="panel">
   <h3>Business details</h3><p class="small muted">These show in the shop's contact section, footer and WhatsApp buttons.</p>
   <div class="grid2"><label>Business name<input name="brand" value="${esc(s.brand)}"></label><label>Tagline<input name="tagline" value="${esc(s.tagline)}"></label>
   <label>WhatsApp number (country code, digits only)<input name="whatsapp" inputmode="numeric" value="${esc(s.whatsapp)}" placeholder="2547XXXXXXXX"></label><label>Phone (as shown)<input name="phone" value="${esc(s.phone)}" placeholder="+254 7XX XXX XXX"></label>
   <label>Email<input name="email" type="email" value="${esc(s.email)}"></label><label>Location<input name="location" value="${esc(s.location)}" placeholder="e.g. Westlands, Nairobi"></label></div>
   <h3>Social links</h3><div class="grid3"><label>Instagram<input name="instagram" type="url" value="${esc(so.instagram)}" placeholder="https://instagram.com/..."></label><label>Facebook<input name="facebook" type="url" value="${esc(so.facebook)}"></label><label>TikTok<input name="tiktok" type="url" value="${esc(so.tiktok)}"></label></div>
   <h3>Import estimates</h3><div class="grid2"><label>£1 in KES (exchange rate)<input name="gbpToKes" type="number" step="0.01" min="1" value="${esc(s.gbpToKes)}"></label><label>Sourcing fee (0.10 = 10%)<input name="serviceFee" type="number" step="0.01" min="0" max="1" value="${esc(s.serviceFee)}"></label></div>
   <h3>Payment</h3><label>Payment note shown in the bag (optional)<textarea name="paymentNote" placeholder="e.g. Pay via M-Pesa Paybill 123456, account = your order number">${esc(s.paymentNote || '')}</textarea></label>
   <p class="small muted">M-Pesa STK push is ${mpesa ? '<b>on</b>' : '<b>off</b>'}. It is switched on with server settings (see the README), never stored here.</p>
   <p class="err" id="sErr" role="alert"></p><button class="btn dark">Save settings</button></form>`;
  $('#sForm').addEventListener('submit', async e => {
    e.preventDefault(); const f = e.target; $('#sErr').textContent = '';
    const body = { brand: f.brand.value, tagline: f.tagline.value, whatsapp: f.whatsapp.value, phone: f.phone.value, email: f.email.value, location: f.location.value,
      social: { instagram: f.instagram.value, facebook: f.facebook.value, tiktok: f.tiktok.value }, gbpToKes: Number(f.gbpToKes.value), serviceFee: Number(f.serviceFee.value), paymentNote: f.paymentNote.value };
    try { await api('/admin/settings', { method: 'PUT', body }); toast('Settings saved'); } catch (err) { $('#sErr').textContent = err.message; }
  });
}

/* ---------- router ---------- */
const VIEWS = { overview, orders, requests, products: productsView, settings: settingsView };
async function render() {
  const key = (location.hash.slice(1) || 'overview');
  const view = VIEWS[key] ? key : 'overview';
  $$('#tabs a').forEach(a => a.toggleAttribute('aria-current', a.getAttribute('href') === '#' + view));
  const v = $('#view');
  try { await VIEWS[view](v); } catch (e) { if (me) v.innerHTML = `<p class="err">${esc(e.message)}</p>`; }
  if (view !== 'overview') api('/admin/stats').then(badges).catch(() => {});
}
window.addEventListener('hashchange', render);
$('#view').addEventListener('click', e => {
  const o = e.target.closest('[data-order]'); if (o) return openOrder(o.dataset.order).catch(fail);
  const r = e.target.closest('[data-req]'); if (r) return openRequest($('#view')._reqs.find(x => String(x.id) === r.dataset.req));
  const p = e.target.closest('[data-prod]'); if (p) return editProduct(products.find(x => x.id === p.dataset.prod));
});

async function boot() {
  const r = await fetch('/api/admin/me', { credentials: 'same-origin' }).then(x => x.json()).catch(() => ({}));
  mpesa = !!r.mpesa;
  if (!r.admin) {
    showLogin();
    if (r.configured === false) $('#loginErr').textContent = 'Admin login is not set up yet: set ADMIN_EMAIL and ADMIN_PASSWORD on the server.';
    return;
  }
  me = r.admin; $('#login').hidden = true; $('#shell').hidden = false; render();
}
boot();
}
