/* XAVIER IMPORTS & SHOP — front-end app (no build step).
   Products and settings come from the server (/api/site). If the server can't be reached,
   the shop falls back to js/products.js and WhatsApp-only ordering. */
{
const S = Object.assign({}, window.XI_SETTINGS || {});
const P = (window.XI_PRODUCTS || []).map(p => ({ ...p, sample: true }));
let LIVE = false;      // true once the server answered: real checkout, tracking and requests
let MPESA = false;     // true when M-Pesa STK push is switched on at the server
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const byId = {};
const indexProducts = () => { for (const k in byId) delete byId[k]; P.forEach(p => { byId[p.id] = p; }); };
indexProducts();
async function api(path, opts = {}) {
  const o = { ...opts, headers: { Accept: 'application/json', ...(opts.headers || {}) } };
  if (o.body) { o.headers['Content-Type'] = 'application/json'; o.body = JSON.stringify(o.body); }
  let r;
  try { r = await fetch('/api' + path, o); } catch (e) { throw new Error('Could not reach our server. Check your connection and try again.'); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'Something went wrong. Please try again.');
  return j;
}
const kes = n => 'KES ' + Math.round(n).toLocaleString('en-KE');
const kesShort = n => n >= 1e6 ? 'KES ' + (n / 1e6).toFixed(2).replace(/\.?0+$/, '') + 'M' : kes(n);
const gbp = n => '£' + Math.round(n).toLocaleString('en-GB');
const priceText = p => p.price == null ? 'Price on request' : kes(p.price);
const rate = () => +S.gbpToKes || 170;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wa = text => `https://wa.me/${encodeURIComponent(S.whatsapp || '')}?text=${encodeURIComponent(text)}`;

const AV = {
  stock:   { t: 'In stock', c: 'b-stock', note: 'Available now in Kenya. Contact us to view it or arrange delivery.' },
  import:  { t: 'Available for import', c: 'b-import', note: 'Sourced from the UK when you order. We confirm the final price and timeline with you before any payment.' },
  request: { t: 'On request', c: 'b-request', note: 'Tell us your preferred specification and budget and we will source options for you.' }
};
const CATS = [
  { key: 'cars', route: 'cars', name: 'Cars & Automotive', img: 'cat-cars', desc: 'Imported SUVs, sedans, hatchbacks, pickups, luxury vehicles and motorcycles.' },
  { key: 'electronics', route: 'electronics', name: 'Electronics & Technology', img: 'cat-electronics', desc: 'Smartphones, laptops, tablets, smartwatches, cameras, consoles and audio.' },
  { key: 'home', route: 'appliances', name: 'Home & Appliances', img: 'cat-home', desc: 'Refrigerators, washing machines, TVs, kitchen and smart home appliances.' },
  { key: 'lifestyle', route: 'lifestyle', name: 'Lifestyle & General Imports', img: 'cat-lifestyle', desc: 'Watches, bags, fitness, personal care and other international products.' }
];
const catOf = k => CATS.find(c => c.key === k);

const I = {
  wa: '<svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3z"/><path d="M8.5 8.5c0 4 3 7 7 7l1.2-1.6-2.2-1-1 1c-1.2-.5-2.4-1.7-2.9-2.9l1-1-1-2.2z"/></svg>',
  left: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
  right: '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>',
  cal: '<svg viewBox="0 0 24 24"><rect x="4" y="5" width="16" height="15" rx="1"/><path d="M4 10h16M9 3v4M15 3v4"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1"/></svg>',
  fuel: '<svg viewBox="0 0 24 24"><path d="M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16M4 21h12M5 10h10M15 8l3 3v6a1.5 1.5 0 0 0 3 0v-7l-3-3"/></svg>',
  gauge: '<svg viewBox="0 0 24 24"><path d="M4 18a8 8 0 1 1 16 0"/><path d="M12 18l4-6"/></svg>',
  globe: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3z"/></svg>',
  gem: '<svg viewBox="0 0 24 24"><path d="M6 3h12l3 6-9 12L3 9z"/><path d="M3 9h18M9 3l3 18M15 3l-3 18"/></svg>',
  support: '<svg viewBox="0 0 24 24"><path d="M4 13v-1a8 8 0 0 1 16 0v1"/><rect x="3" y="13" width="4" height="6" rx="1"/><rect x="17" y="13" width="4" height="6" rx="1"/><path d="M19 19a4 4 0 0 1-4 3h-2"/></svg>',
  search: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  phone: '<svg viewBox="0 0 24 24"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
  mail: '<svg viewBox="0 0 24 24"><rect x="3" y="5" width="18" height="14" rx="1"/><path d="m3 7 9 6 9-6"/></svg>',
  pin: '<svg viewBox="0 0 24 24"><path d="M12 22s7-6.5 7-12a7 7 0 0 0-14 0c0 5.5 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/></svg>',
  ig: '<svg viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r=".8"/></svg>',
  fb: '<svg viewBox="0 0 24 24"><path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z"/></svg>',
  tt: '<svg viewBox="0 0 24 24"><path d="M14 3v11a4 4 0 1 1-4-4"/><path d="M14 3c.5 3 2.5 5 5 5"/></svg>',
  ship: '<svg viewBox="0 0 24 24"><path d="M3 17l2 4h14l2-4H3zM6 17V9h12v8M9 9V5h6v4"/></svg>'
};

/* ---------- small helpers ---------- */
const NOPHOTO = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#1a1a1a"/><text x="200" y="158" fill="#c6a04a" font-family="sans-serif" font-size="18" text-anchor="middle" letter-spacing="4">PHOTO COMING SOON</text></svg>');
const src = n => !n ? NOPHOTO : String(n).startsWith('/') ? n : `img/${n}.jpg`;
const img = (name, alt, eager) => `<img src="${esc(src(name))}" alt="${esc(alt)}"${eager ? '' : ' loading="lazy"'}>`;
const badge = a => `<span class="badge ${AV[a].c}">${AV[a].t}</span>`;
const enquiryText = p => `Hello Xavier Imports, I'm interested in: ${p.name}` + (p.price != null ? ` (${kes(p.price)})` : '') + `. Status shown: ${AV[p.avail].t}. Please send me more details.`;
const canBuy = p => p.cat !== 'cars' && p.price != null && p.avail !== 'request';
const miles = m => m == null ? 'Mileage on request' : m.toLocaleString('en-GB') + ' miles';
let toastT;
function toast(msg) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600);
}

/* ---------- reusable components ---------- */
function productCard(p) {
  if (p.cat === 'cars') return vehicleCard(p);
  return `<article class="card">
    <a class="pic" href="#p-${esc(p.id)}" tabindex="-1" aria-hidden="true">${img(p.images[0], p.name)}${badge(p.avail)}</a>
    <div class="body">
      <span class="cat-l">${esc(catOf(p.cat).name.split(' &')[0])} · ${esc(p.type)}</span>
      <h3><a href="#p-${esc(p.id)}">${esc(p.name)}</a></h3>
      <div class="price${p.price == null ? ' req' : ''}">${priceText(p)}</div>
      <div class="acts">
        <a class="btn line sm" href="#p-${esc(p.id)}">View details</a>
        ${canBuy(p) ? `<button class="btn black sm" data-add="${esc(p.id)}">Add to bag</button>`
                    : `<a class="btn black sm" href="${wa(enquiryText(p))}" target="_blank" rel="noopener">Enquire</a>`}
      </div>
    </div>
  </article>`;
}
function vehicleCard(p) {
  const v = p.vehicle;
  return `<article class="card">
    <a class="pic" href="#p-${esc(p.id)}" tabindex="-1" aria-hidden="true">${img(p.images[0], p.name)}${badge(p.avail)}</a>
    <div class="body">
      <span class="cat-l">${esc(v.body)} · ${esc(v.make)}</span>
      <h3><a href="#p-${esc(p.id)}">${esc(p.name)}</a></h3>
      <div class="specs-row">
        <span>${I.cal}${esc(v.year)}</span><span>${I.gear}${esc(v.trans)}</span><span>${I.fuel}${esc(v.fuel)}</span><span>${I.gauge}${esc(miles(v.mileage))}</span>
      </div>
      <div class="price${p.price == null ? ' req' : ''}">${priceText(p)}</div>
      <div class="acts">
        <a class="btn black sm" href="#p-${esc(p.id)}">View vehicle</a>
        <a class="btn line sm" href="${wa(enquiryText(p))}" target="_blank" rel="noopener">${I.wa}Enquire</a>
      </div>
    </div>
  </article>`;
}
function categoryCard(c) {
  return `<a class="cat" href="#${c.route}">${img(c.img, c.name)}<div><h3>${esc(c.name)}</h3><p>${esc(c.desc)}</p><span class="link">Explore category →</span></div></a>`;
}
function sectionHead(kicker, title, sub, carId) {
  return `<div class="shead"><div><span class="kicker">${kicker}</span><h2 class="title">${title}</h2>${sub ? `<p class="sub">${sub}</p>` : ''}</div>
    ${carId ? `<div class="car-ctl"><button class="arrow" data-prev="${carId}" aria-label="Previous">${I.left}</button><button class="arrow" data-next="${carId}" aria-label="Next">${I.right}</button></div>` : ''}</div>`;
}
function carousel(id, items, label) {
  return `<div class="car" id="${id}"><div class="track" tabindex="0" role="region" aria-label="${esc(label)}">${items.map(productCard).join('')}</div><div class="dots" role="group" aria-label="${esc(label)} pages"></div></div>`;
}

/* carousel behaviour: arrows, dots, autoplay (paused on hover/focus), swipe via native scroll */
let timers = [];
function wireCarousels() {
  $$('.car').forEach(car => {
    const track = $('.track', car), dots = $('.dots', car);
    const cardW = () => { const c = track.children[0]; return c ? c.getBoundingClientRect().width + 20 : track.clientWidth; };
    const perView = () => Math.max(1, Math.round(track.clientWidth / cardW()));
    const pages = () => Math.max(1, Math.ceil(track.children.length / perView()));
    const page = () => Math.round(track.scrollLeft / (cardW() * perView()));
    const go = i => { const n = pages(); i = (i + n) % n; track.scrollTo({ left: i * perView() * cardW(), behavior: reduced ? 'auto' : 'smooth' }); };
    const drawDots = () => {
      const n = pages(), cur = Math.min(page(), n - 1);
      dots.innerHTML = Array.from({ length: n }, (_, i) => `<button aria-label="Page ${i + 1}" aria-current="${i === cur}"></button>`).join('');
    };
    dots.addEventListener('click', e => { const b = e.target.closest('button'); if (b) go([...dots.children].indexOf(b)); });
    let raf; track.addEventListener('scroll', () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => $$('button', dots).forEach((b, i) => b.setAttribute('aria-current', i === page()))); });
    track.addEventListener('keydown', e => { if (e.key === 'ArrowRight') { e.preventDefault(); go(page() + 1); } if (e.key === 'ArrowLeft') { e.preventDefault(); go(page() - 1); } });
    $$(`[data-next="${car.id}"]`).forEach(b => b.onclick = () => go(page() + 1));
    $$(`[data-prev="${car.id}"]`).forEach(b => b.onclick = () => go(page() - 1));
    let paused = false;
    ['mouseenter', 'focusin', 'touchstart'].forEach(ev => car.addEventListener(ev, () => paused = true, { passive: true }));
    ['mouseleave', 'focusout'].forEach(ev => car.addEventListener(ev, () => paused = false));
    drawDots();
    const ro = new ResizeObserver(drawDots); ro.observe(track);
    if (!reduced) timers.push(setInterval(() => { if (!paused && !document.hidden) go(page() + 1); }, 5000));
    timers.push({ ro });
  });
}

/* ---------- bag ---------- */
let bag = [];
try { bag = JSON.parse(localStorage.getItem('xi-bag') || '[]').filter(i => i && typeof i.id === 'string' && i.qty > 0); } catch (e) { bag = []; }
const saveBag = () => { try { localStorage.setItem('xi-bag', JSON.stringify(bag)); } catch (e) {} drawBag(); };
function addToBag(id, qty = 1) {
  const p = byId[id]; if (!p || !canBuy(p)) return;
  const it = bag.find(i => i.id === id);
  if (it) it.qty = Math.min(20, it.qty + qty); else bag.push({ id, qty });
  saveBag(); toast(`${p.name} added to your bag`);
}
function drawBag() {
  const n = bag.reduce((s, i) => s + i.qty, 0);
  const c = $('#bagCount'); c.textContent = n; c.dataset.n = n;
  $('#bagBtn').setAttribute('aria-label', `Open shopping bag, ${n} item${n === 1 ? '' : 's'}`);
  const body = $('#bagBody');
  if (!bag.length) { body.innerHTML = `<div class="empty"><p>Your bag is empty.</p><a class="btn black" href="#shop" data-closebag>Explore products</a></div>`; return; }
  const sub = bag.reduce((s, i) => s + byId[i.id].price * i.qty, 0);
  const lines = bag.map(i => { const p = byId[i.id]; return `${i.qty} x ${p.name} (${AV[p.avail].t}) = ${kes(p.price * i.qty)}`; }).join('\n');
  const msg = `Hello Xavier Imports, I would like to order:\n${lines}\nSubtotal: ${kes(sub)}\nPlease confirm availability, delivery cost and M-Pesa payment details.`;
  body.innerHTML = bag.map(i => { const p = byId[i.id]; return `<div class="bi">
      ${img(p.images[0], p.name)}
      <div><h3>${esc(p.name)}</h3>${badge(p.avail)}
        <div class="row"><div class="qty"><button data-q="-1" data-id="${esc(p.id)}" aria-label="Decrease quantity">−</button><span>${i.qty}</span><button data-q="1" data-id="${esc(p.id)}" aria-label="Increase quantity">+</button></div><b>${kes(p.price * i.qty)}</b></div>
        <button class="rm" data-rm="${esc(p.id)}">Remove</button></div></div>`; }).join('') + `
    <div class="sum"><div><span>Subtotal</span><b>${kes(sub)}</b></div><div><span>Delivery</span><span>Confirmed on WhatsApp</span></div><div class="tot"><span>Total</span><span>${kes(sub)}</span></div></div>
    ${LIVE ? `<button class="btn gold wide" data-checkout>Checkout</button>
      <a class="btn line wide" href="${wa(msg)}" target="_blank" rel="noopener">${I.wa}Or order on WhatsApp</a>`
      : `<a class="btn gold wide" href="${wa(msg)}" target="_blank" rel="noopener">${I.wa}Checkout on WhatsApp</a>`}
    <div class="pay"><b>Paying with M-Pesa:</b> ${LIVE
      ? `no payment is taken now. We confirm availability and the delivery fee, then ${MPESA ? 'you pay securely with an M-Pesa prompt on your order page' : 'send you our M-Pesa payment details'}. Imported items are confirmed with a final price and timeline first.`
      : 'once we confirm your order on WhatsApp, we send you our M-Pesa Paybill or Till number and the exact amount. Please pay only after we confirm. Imported items are confirmed with a final price and timeline first.'}${S.paymentNote ? `<br><br>${esc(S.paymentNote)}` : ''}</div>`;
}
function checkoutForm() {
  const sub = bag.reduce((s, i) => s + byId[i.id].price * i.qty, 0), n = bag.reduce((s, i) => s + i.qty, 0);
  const saved = (() => { try { return JSON.parse(localStorage.getItem('xi-customer') || '{}'); } catch (e) { return {}; } })();
  $('#bagBody').innerHTML = `<form class="form co" id="co" novalidate>
    <h3 class="full">Delivery details</h3>
    <p class="full" style="color:var(--mute);margin:-8px 0 0">${n} item${n === 1 ? '' : 's'} · ${kes(sub)} + delivery</p>
    <label class="full">Full name<input name="name" autocomplete="name" required maxlength="120" value="${esc(saved.name || '')}"></label>
    <label class="full">Phone (M-Pesa number)<input name="phone" type="tel" autocomplete="tel" placeholder="07XX XXX XXX" required value="${esc(saved.phone || '')}"></label>
    <label class="full">Town / city<input name="town" autocomplete="address-level2" required maxlength="80" value="${esc(saved.town || '')}"></label>
    <label class="full">Delivery address <small>optional</small><input name="address" autocomplete="street-address" maxlength="300" value="${esc(saved.address || '')}"></label>
    <label class="full">Email <small>optional</small><input name="email" type="email" autocomplete="email" value="${esc(saved.email || '')}"></label>
    <label class="full">Notes <small>optional</small><textarea name="notes" maxlength="1000" placeholder="Colour preference, delivery times, anything else"></textarea></label>
    <div class="err" id="co-err" hidden></div>
    <button class="btn gold wide full" type="submit">Place order</button>
    <p class="full pay" style="margin:0">No payment now. We confirm your order and delivery fee first, then you pay with M-Pesa.</p>
    <button class="rm full" type="button" data-back>← Back to bag</button>
  </form>`;
  const f = $('#co'); f.name.focus();
  f.addEventListener('submit', async e => {
    e.preventDefault();
    const err = $('#co-err'), btn = f.querySelector('[type=submit]');
    const c = Object.fromEntries(['name', 'phone', 'town', 'address', 'email', 'notes'].map(k => [k, f[k].value.trim()]));
    const miss = [['name', 'your name'], ['phone', 'your phone number'], ['town', 'your town']].filter(([k]) => !c[k]);
    if (miss.length) { err.hidden = false; err.textContent = 'Please add ' + miss.map(m => m[1]).join(', ') + '.'; f[miss[0][0]].focus(); return; }
    err.hidden = true; btn.disabled = true; btn.textContent = 'Placing order…';
    try {
      const o = await api('/orders', { method: 'POST', body: { customer: c, items: bag.map(i => ({ id: i.id, qty: i.qty })) } });
      try { localStorage.setItem('xi-customer', JSON.stringify({ name: c.name, phone: c.phone, town: c.town, address: c.address, email: c.email })); } catch (x) {}
      rememberOrder(o.ref, o.token);
      bag = []; saveBag();
      $('#bagBody').innerHTML = `<div class="confirm" style="margin-top:8px"><h3>Order received</h3>
        <p>Thank you, ${esc(c.name)}. Your order number is <b>${esc(o.ref)}</b>.</p>
        <p>We will check availability and the delivery fee and confirm on WhatsApp or by phone. ${MPESA ? 'You can then pay with M-Pesa from your order page.' : 'We will then send you the M-Pesa payment details.'} Please don't pay anyone before we confirm.</p>
        <a class="btn black wide" href="${trackLink(o.ref, o.token)}" data-closebag>View your order</a>
        <a class="btn line wide" href="${wa(`Hello Xavier Imports, I just placed order ${o.ref} on your website.`)}" target="_blank" rel="noopener">${I.wa}Tell us on WhatsApp</a></div>`;
    } catch (x) { err.hidden = false; err.textContent = x.message; btn.disabled = false; btn.textContent = 'Place order'; }
  });
}
/* orders placed on this device, so customers can find them again */
const myOrders = () => { try { return JSON.parse(localStorage.getItem('xi-orders') || '[]'); } catch (e) { return []; } };
function rememberOrder(ref, token) {
  const list = [{ ref, token }, ...myOrders().filter(o => o.ref !== ref)].slice(0, 10);
  try { localStorage.setItem('xi-orders', JSON.stringify(list)); } catch (e) {}
}
const trackLink = (ref, token) => `?order=${encodeURIComponent(ref)}&t=${encodeURIComponent(token)}#track`;
document.addEventListener('click', e => {
  const a = e.target.closest('[data-add]'); if (a) { addToBag(a.dataset.add, +(a.dataset.qty || 1)); return; }
  const q = e.target.closest('[data-q]'); if (q) { const it = bag.find(i => i.id === q.dataset.id); if (it) { it.qty += +q.dataset.q; if (it.qty < 1) bag = bag.filter(i => i !== it); saveBag(); } return; }
  const r = e.target.closest('[data-rm]'); if (r) { bag = bag.filter(i => i.id !== r.dataset.rm); saveBag(); return; }
  if (e.target.closest('[data-checkout]')) { checkoutForm(); return; }
  if (e.target.closest('[data-back]')) { drawBag(); return; }
  if (e.target.closest('[data-closebag]')) closeAll();
});

/* ---------- overlays: drawer, search, bag ---------- */
let lastFocus;
function open(el) { closeAll(); lastFocus = document.activeElement; el.hidden = false; if (el.id !== 'search') $('#scrim').hidden = false; document.body.style.overflow = 'hidden'; if (el.id === 'drawer') $('#burger').setAttribute('aria-expanded', 'true'); (el.querySelector('input,button,a')).focus(); }
function closeAll() { ['drawer', 'search', 'bag', 'scrim'].forEach(id => $('#' + id).hidden = true); document.body.style.overflow = ''; $('#burger').setAttribute('aria-expanded', 'false'); }
$('#burger').onclick = () => open($('#drawer'));
$('#bagBtn').onclick = () => open($('#bag'));
$('#searchBtn').onclick = () => { open($('#search')); $('#searchInput').focus(); doSearch(); };
$('#scrim').onclick = closeAll;
$$('[data-close]').forEach(b => b.onclick = () => { closeAll(); lastFocus && lastFocus.focus(); });
$$('#drawer a').forEach(a => a.addEventListener('click', closeAll));
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeAll(); });

const match = (p, q) => (p.name + ' ' + p.brand + ' ' + p.type + ' ' + catOf(p.cat).name).toLowerCase().includes(q);
function doSearch() {
  const q = $('#searchInput').value.trim().toLowerCase();
  const list = q ? P.filter(p => q.split(/\s+/).every(w => match(p, w))) : P.filter(p => p.pick).slice(0, 6);
  $('#searchResults').innerHTML = (q ? '' : '<p style="color:#a9a59b;font-size:14px">Popular right now</p>') + (list.length ? list.slice(0, 8).map(p => `<a class="sr" href="#p-${esc(p.id)}">${img(p.images[0], '')}<span><b>${esc(p.name)}</b><small>${esc(p.type)} · ${AV[p.avail].t}</small></span><span class="p">${priceText(p)}</span></a>`).join('')
    : `<p style="color:#a9a59b">No matches. We can still source it for you: <a class="link" href="#import">request an import</a>.</p>`);
  $$('#searchResults a').forEach(a => a.addEventListener('click', closeAll));
}
$('#searchInput').addEventListener('input', doSearch);
$('#searchInput').addEventListener('keydown', e => { if (e.key === 'Enter') { shopState.q = e.target.value.trim(); closeAll(); location.hash = 'shop'; route(); } });

/* ---------- shared sections ---------- */
function stepsHTML() {
  const st = [
    ['Tell us what you need', 'Choose from our shop or describe any product, brand or model.'],
    ['We source and inspect', 'We find it from trusted UK sellers and check its condition.'],
    ['You confirm the quote', 'We send photos, the full price and timeline before you pay.'],
    ['Shipping and clearance', 'Air or sea freight to Kenya, with customs handled for you.'],
    ['Delivered to you', 'Collect from us or get delivery to your town.']
  ];
  return `<div class="steps">${st.map((s, i) => `<div class="step"><div class="n">${i + 1}</div><h3>${s[0]}</h3><p>${s[1]}</p></div>`).join('')}</div>`;
}
function contactHTML() {
  const row = (icon, label, val, empty) => `<div>${icon}<span><small>${label}</small>${val ? esc(val) : `<span class="ph-empty">${empty}</span>`}</span></div>`;
  return `<section class="sec soft" id="contact-sec"><div class="wrap contact">
    <div><span class="kicker">Contact</span><h2 class="title">Let's find what you're looking for.</h2>
      <p class="sub">Ask about any product, vehicle or import request. We reply directly and guide you through every step.</p>
      <div class="clist">
        ${row(I.wa, 'WhatsApp', S.whatsapp ? '+' + S.whatsapp + (S.whatsapp === '254700000000' ? ' (placeholder number)' : '') : '', 'WhatsApp number to be added')}
        ${row(I.phone, 'Phone', S.phone, 'Phone number to be added')}
        ${row(I.mail, 'Email', S.email, 'Email address to be added')}
        ${row(I.pin, 'Location', S.location, 'Business location to be added')}
      </div></div>
    <div class="cbox"><h3>Chat with Xavier</h3><p>The fastest way to get prices, availability and import quotes is a WhatsApp message.</p>
      <a class="btn gold wide" href="${wa('Hello Xavier Imports, I would like some help finding a product.')}" target="_blank" rel="noopener">${I.wa}Chat with Xavier</a>
      <div class="social" style="margin-top:22px">${socialHTML()}</div></div>
  </div></section>`;
}
function socialHTML() {
  const s = S.social || {};
  const one = (url, icon, name) => url ? `<a href="${esc(url)}" aria-label="${name}" target="_blank" rel="noopener">${icon}</a>` : `<span aria-label="${name} link to be added" title="${name} link to be added">${icon}</span>`;
  return one(s.instagram, I.ig, 'Instagram') + one(s.facebook, I.fb, 'Facebook') + one(s.tiktok, I.tt, 'TikTok') + `<a href="${wa('Hello Xavier Imports')}" aria-label="WhatsApp" target="_blank" rel="noopener">${I.wa}</a>`;
}

/* car import cost estimator (rough guide based on published KRA rates) */
function dutyHTML(prefill) {
  return `<div class="est">
    <div><span class="kicker">Import cost estimator</span><h2 class="title">What will a UK car cost in Kenya?</h2>
      <p class="sub">A rough guide to duty and taxes on a car bought in the UK. We confirm exact figures in every quotation.</p>
      <div class="form" style="margin-top:26px">
        <label>UK price (£)<input id="dc-price" type="number" inputmode="numeric" min="0" step="100" value="${prefill || 15000}"></label>
        <label>Engine size<select id="dc-cc"><option value="0.2">Up to 1500cc</option><option value="0.25" selected>1501–3000cc petrol</option><option value="0.35">Over 3000cc, or diesel over 2500cc</option></select></label>
        <label>Shipping to Mombasa (£)<input id="dc-ship" type="number" inputmode="numeric" min="0" step="50" value="1400"></label>
        <label>£1 in KES <small>today's rate</small><input id="dc-rate" type="number" inputmode="decimal" min="1" step="0.5" value="${rate()}"></label>
      </div></div>
    <div class="out" aria-live="polite"><small>Estimated total landed in Mombasa</small><div class="big" id="dc-total"></div><small id="dc-gbp"></small><div class="bars" id="dc-bars"></div>
      <p class="fine">Rough guide only: about 25% import duty, 20–35% excise by engine size, 16% VAT, 3.5% IDF and 2.5% RDL. This uses your purchase price; KRA values vehicles from its own retail price list with an allowance for age, which often lowers the tax on older cars, so the final figure can differ. Port, clearance and delivery charges are quoted separately.</p></div>
  </div>`;
}
function wireDuty() {
  const f = () => {
    const r = +$('#dc-rate').value || rate(), p = +$('#dc-price').value || 0, s = +$('#dc-ship').value || 0, exc = +$('#dc-cc').value;
    const cif = (p + s + p * 0.015) * r, duty = cif * .25, excise = (cif + duty) * exc, vat = (cif + duty + excise) * .16, fees = cif * .06;
    const rows = [['Car, shipping, insurance', cif], ['Import duty', duty], ['Excise duty', excise], ['VAT', vat], ['IDF and RDL', fees]];
    const total = rows.reduce((a, b) => a + b[1], 0), max = Math.max(...rows.map(x => x[1])) || 1;
    $('#dc-total').textContent = kes(total); $('#dc-gbp').textContent = 'About ' + gbp(total / r);
    $('#dc-bars').innerHTML = rows.map(([k, v]) => `<div class="brow">${k}<span><i style="width:${(v / max * 100).toFixed(1)}%"></i></span><b>${kesShort(v)}</b></div>`).join('');
  };
  ['dc-price', 'dc-cc', 'dc-ship', 'dc-rate'].forEach(id => $('#' + id).addEventListener('input', f)); f();
}

/* UK store price estimator (Back Market, Amazon UK, Argos, Currys…) */
const UKCAT = { phone: ['Smartphone', 25, .30], laptop: ['Laptop or tablet', 40, .30], small: ['Watch, headphones, small electronics', 20, .30], console: ['Console or camera', 45, .30], appliance: ['Home appliance', 140, .40], lifestyle: ['Fashion, bags, lifestyle', 30, .40], other: ['Something else', 45, .40] };
function ukHTML() {
  return `<div class="est">
    <div><span class="kicker">Shop any UK store</span><h2 class="title">Found it online in the UK?</h2>
      <p class="sub">Paste a link from Back Market, Amazon UK, Argos, Currys or any UK shop, add the price, and see a rough total delivered to Kenya. We buy it, ship it and handle customs.</p>
      <div class="form" style="margin-top:26px">
        <label class="full">Product link <small>optional</small><input id="ue-link" type="url" placeholder="https://www.backmarket.co.uk/…"></label>
        <label>UK price (£)<input id="ue-price" type="number" inputmode="decimal" min="0" step="1" value="450"></label>
        <label>What is it?<select id="ue-cat">${Object.entries(UKCAT).map(([k, v]) => `<option value="${k}">${v[0]}</option>`).join('')}</select></label>
      </div></div>
    <div class="out" aria-live="polite"><small>Estimated total delivered to Kenya</small><div class="big" id="ue-total"></div><small id="ue-gbp"></small><div class="bars" id="ue-bars"></div>
      <a class="btn gold wide" id="ue-send" style="margin-top:22px" target="_blank" rel="noopener">${I.wa}Send to Xavier for a firm quote</a>
      <p class="fine">Estimate only. Shipping and the duties and taxes allowance are typical figures for this type of item; KRA decides the final tax. We confirm the exact price before you pay anything.</p></div>
  </div>`;
}
function wireUK() {
  const f = () => {
    const r = rate(), p = +$('#ue-price').value || 0, c = UKCAT[$('#ue-cat').value];
    const item = p * r, ship = c[1] * r, fee = item * (S.serviceFee ?? .1), tax = (item + ship) * c[2];
    const rows = [['UK price', item], ['Shipping to Kenya', ship], ['Duties and taxes, about', tax], ['Xavier sourcing fee', fee]];
    const total = rows.reduce((a, b) => a + b[1], 0), max = Math.max(...rows.map(x => x[1])) || 1;
    $('#ue-total').textContent = kes(total); $('#ue-gbp').textContent = `At £1 = KES ${r}`;
    $('#ue-bars').innerHTML = rows.map(([k, v]) => `<div class="brow">${k}<span><i style="width:${(v / max * 100).toFixed(1)}%"></i></span><b>${kesShort(v)}</b></div>`).join('');
    const link = $('#ue-link').value.trim();
    $('#ue-send').href = wa(`Hello Xavier Imports, please quote this UK item delivered to Kenya.\nItem: ${c[0]}\nUK price: ${gbp(p)}\n${link ? 'Link: ' + link + '\n' : ''}Website estimate: ${kes(total)}`);
  };
  ['ue-link', 'ue-price', 'ue-cat'].forEach(id => $('#' + id).addEventListener('input', f)); f();
}

/* ---------- pages ---------- */
function homeView() {
  const newest = P.filter(p => p.isNew).sort((a, b) => b.added.localeCompare(a.added)).slice(0, 8);
  const picks = P.filter(p => p.pick && !p.isNew).sort((a, b) => b.popularity - a.popularity).slice(0, 8);
  return `
  <section class="hero">${img('hero-porsche', 'Black luxury saloon driving on a motorway at dusk', true)}
    <div class="wrap">
      <span class="kicker">Xavier Imports &amp; Shop · Quality from Around the World</span>
      <h1>Global products. <em>Local convenience.</em></h1>
      <p>Discover quality vehicles, electronics, appliances and lifestyle products sourced locally and internationally. Shop available stock or let us source something special from the UK.</p>
      <div class="cta"><a class="btn gold" href="#shop">Explore products</a><a class="btn line" href="#import">Request an import</a></div>
      <div class="trust"><span><b>UK</b>Sourcing</span><span><b>4</b>Product categories</span><span><b>Kenya</b>Delivery</span></div>
    </div>
  </section>
  <section class="sec"><div class="wrap">
    ${sectionHead('Shop by category', 'Explore our world', 'From imported vehicles to everyday technology, everything is selected for quality.')}
    <div class="cats">${CATS.map(categoryCard).join('')}</div>
  </div></section>
  <section class="sec soft"><div class="wrap">
    ${sectionHead('Just landed', 'New arrivals', 'Discover the latest additions to our collection.', 'car-new')}
    ${carousel('car-new', newest, 'New arrivals')}
  </div></section>
  <section class="sec"><div class="wrap">
    ${sectionHead('Curated', 'Xavier top picks', 'Explore products worth discovering.', 'car-picks')}
    ${carousel('car-picks', picks, 'Xavier top picks')}
  </div></section>
  <section class="promo">${img('hero', 'Container ships being loaded at a port')}
    <div class="wrap"><span class="kicker">Sourcing service</span><h2>Think it. We source it.</h2>
      <p>Looking for something that is not listed in our shop? Xavier Imports &amp; Shop helps customers source quality products from the UK and international markets.</p>
      <a class="btn gold" href="#import">Request a product</a></div>
  </section>
  <section class="sec"><div class="wrap split">
    <div><span class="kicker">Import and sourcing</span><h2 class="title">From the UK to your door in Kenya</h2>
      <p class="sub">Shop our in-stock range, choose an item available for import, or ask us to find something new. Every import is confirmed with you before you pay.</p>
      <div class="route"><div><i></i>UK seller<small>Sourced and checked</small></div><div><i></i>Shipping<small>Air or sea</small></div><div><i></i>Mombasa / JKIA<small>Customs cleared</small></div><div><i></i>Your door<small>Across Kenya</small></div></div>
      ${stepsHTML()}
      <div style="margin-top:30px;display:flex;gap:12px;flex-wrap:wrap"><a class="btn black" href="#import">How importing works</a><a class="btn line" href="#cars">Car import costs</a></div></div>
    <div class="ph">${img('warehouse', 'Warehouse shelves stacked with boxed goods')}</div>
  </div></section>
  <section class="sec dark"><div class="wrap">
    ${sectionHead('Our promise', 'Why choose Xavier?', '')}
    <div class="why">
      <div>${I.globe}<h3>International sourcing</h3><p>Access to products from the UK and international markets.</p></div>
      <div>${I.gem}<h3>Quality selection</h3><p>Carefully selected products across multiple categories.</p></div>
      <div>${I.support}<h3>Local customer support</h3><p>Direct communication and assistance throughout the purchasing process.</p></div>
      <div>${I.search}<h3>Flexible sourcing</h3><p>Customers can request products beyond the current catalogue.</p></div>
    </div>
  </div></section>
  ${contactHTML()}`;
}

/* catalogue with search, filters and sorting */
const shopState = { q: '', cat: 'all', brand: 'all', max: 'any', avail: 'all', sort: 'new' };
function shopView(catKey) {
  if (catKey) { shopState.cat = catKey; }
  const c = catKey ? catOf(catKey) : null;
  const banner = c ? { img: c.img, title: c.name, text: c.desc } : { img: 'cat-electronics', title: 'Shop', text: 'Browse every product we stock, import and source, with availability shown on every item.' };
  return `<section class="banner">${img(banner.img, '', true)}<div class="wrap"><div class="crumbs"><a href="#home">Home</a> / ${esc(banner.title)}</div><h1>${esc(banner.title)}</h1><p>${esc(banner.text)}</p></div></section>
  <section class="sec"><div class="wrap shop">
    <aside class="filters" id="filters" aria-label="Filters">
      <h3>Filters <button class="reset" id="f-reset">Reset</button></h3>
      <label>Search<input id="f-q" type="search" placeholder="Name, brand or type" value="${esc(shopState.q)}"></label>
      <div><h3 style="margin-bottom:10px">Category</h3><div class="chips" id="f-cat">${[['all', 'All'], ...CATS.map(x => [x.key, x.name.split(' &')[0]])].map(([k, n]) => `<button class="chip" data-v="${k}" aria-pressed="${shopState.cat === k}">${n}</button>`).join('')}</div></div>
      <label>Brand<select id="f-brand"></select></label>
      <label>Price<select id="f-max">${[['any', 'Any price'], ['20000', 'Under KES 20,000'], ['50000', 'Under KES 50,000'], ['100000', 'Under KES 100,000'], ['200000', 'Under KES 200,000'], ['3000000', 'Under KES 3M'], ['onreq', 'Price on request']].map(([v, n]) => `<option value="${v}"${shopState.max === v ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
      <div><h3 style="margin-bottom:10px">Availability</h3><div class="chips" id="f-avail">${[['all', 'All'], ['stock', 'In stock'], ['import', 'For import'], ['request', 'On request']].map(([k, n]) => `<button class="chip" data-v="${k}" aria-pressed="${shopState.avail === k}">${n}</button>`).join('')}</div></div>
    </aside>
    <div>
      <div class="bar"><span class="n" id="f-n"></span>
        <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn line sm filt-toggle" id="f-toggle" aria-expanded="false" aria-controls="filters">Filters</button>
        <label style="display:flex;align-items:center;gap:8px;font-weight:600">Sort<select id="f-sort"><option value="new">Newest</option><option value="lo">Price: low to high</option><option value="hi">Price: high to low</option><option value="pop">Most popular</option></select></label></div></div>
      <div class="grid" id="f-grid"></div>
      <p class="note">${P.some(p => p.sample) ? 'Some listings are samples for demonstration. ' : ''}Prices and availability are confirmed before purchase.</p>
    </div>
  </div></section>`;
}
function wireShop() {
  const fill = () => {
    const pool = P.filter(p => shopState.cat === 'all' || p.cat === shopState.cat);
    const brands = [...new Set(pool.map(p => p.brand))].sort();
    if (!brands.includes(shopState.brand)) shopState.brand = 'all';
    $('#f-brand').innerHTML = `<option value="all">All brands</option>` + brands.map(b => `<option${b === shopState.brand ? ' selected' : ''}>${esc(b)}</option>`).join('');
  };
  const draw = () => {
    const q = shopState.q.toLowerCase().split(/\s+/).filter(Boolean);
    let list = P.filter(p => (shopState.cat === 'all' || p.cat === shopState.cat)
      && (shopState.brand === 'all' || p.brand === shopState.brand)
      && (shopState.avail === 'all' || p.avail === shopState.avail)
      && (shopState.max === 'any' || (shopState.max === 'onreq' ? p.price == null : p.price != null && p.price <= +shopState.max))
      && q.every(w => match(p, w)));
    const pr = p => p.price ?? Infinity;
    list.sort({ new: (a, b) => b.added.localeCompare(a.added), lo: (a, b) => pr(a) - pr(b), hi: (a, b) => (b.price ?? -1) - (a.price ?? -1), pop: (a, b) => b.popularity - a.popularity }[shopState.sort]);
    $('#f-n').textContent = `${list.length} product${list.length === 1 ? '' : 's'}`;
    $('#f-grid').innerHTML = list.length ? list.map(productCard).join('') : `<div class="none"><p>No products match these filters.</p><p>We can still find it for you.</p><a class="btn black" href="#import">Request an import</a></div>`;
  };
  $('#f-sort').value = shopState.sort;
  fill(); draw();
  $('#f-q').addEventListener('input', e => { shopState.q = e.target.value; draw(); });
  $('#f-brand').addEventListener('change', e => { shopState.brand = e.target.value; draw(); });
  $('#f-max').addEventListener('change', e => { shopState.max = e.target.value; draw(); });
  $('#f-sort').addEventListener('change', e => { shopState.sort = e.target.value; draw(); });
  const chipGroup = (id, key, after) => $('#' + id).addEventListener('click', e => { const b = e.target.closest('.chip'); if (!b) return; shopState[key] = b.dataset.v; $$('.chip', $('#' + id)).forEach(x => x.setAttribute('aria-pressed', x === b)); after && after(); draw(); });
  chipGroup('f-cat', 'cat', fill); chipGroup('f-avail', 'avail');
  $('#f-reset').onclick = () => { Object.assign(shopState, { q: '', cat: 'all', brand: 'all', max: 'any', avail: 'all', sort: 'new' }); route(); };
  $('#f-toggle').onclick = e => { const f = $('#filters'); f.classList.toggle('open'); e.currentTarget.setAttribute('aria-expanded', f.classList.contains('open')); };
}

/* vehicle showroom */
const V = P.filter(p => p.cat === 'cars');
const vState = { make: 'all', model: '', year: 'any', fuel: 'all', trans: 'all', body: 'all', max: 'any', miles: 'any', avail: 'all' };
function carsView() {
  const opts = (key, label) => `<option value="all">${label}</option>` + [...new Set(V.map(p => p.vehicle[key]))].sort().map(v => `<option${vState[key] === v ? ' selected' : ''}>${esc(v)}</option>`).join('');
  const sel = (id, label, inner) => `<label>${label}<select id="${id}">${inner}</select></label>`;
  return `<section class="banner" style="min-height:clamp(380px,62vh,620px)">${img('hero-rr', 'Range Rover driving along a UK beach', true)}<div class="wrap"><div class="crumbs"><a href="#home">Home</a> / Cars</div>
    <span class="kicker">Vehicle showroom</span><h1>Drive the best of the UK</h1><p>Hand-picked UK vehicles in stock in Kenya and available to import, from everyday hatchbacks to luxury SUVs. Every car comes with a clear history and an honest quotation.</p>
    <div style="margin-top:24px;display:flex;gap:12px;flex-wrap:wrap"><a class="btn gold" href="#v-browse" data-scroll="v-browse">Browse vehicles</a><a class="btn line" href="#import">Request a specific car</a></div></div></section>
  <section class="sec"><div class="wrap">${sectionHead('Featured', 'Featured vehicles', 'Our current highlights from stock and from UK dealers.', 'car-feat')}${carousel('car-feat', V.filter(p => p.featured), 'Featured vehicles')}</div></section>
  <section class="sec soft" id="v-browse"><div class="wrap">
    ${sectionHead('Search', 'Available stock and imports', 'Filter by make, year, fuel, body type, price, mileage and availability.')}
    <div class="vfilters">
      ${sel('v-make', 'Make', opts('make', 'All makes'))}
      <label>Model<input id="v-model" type="search" placeholder="e.g. RAV4" value="${esc(vState.model)}"></label>
      ${sel('v-year', 'Year from', ['any', 2018, 2019, 2020, 2021].map(y => `<option value="${y}"${String(vState.year) === String(y) ? ' selected' : ''}>${y === 'any' ? 'Any year' : y + ' or newer'}</option>`).join(''))}
      ${sel('v-fuel', 'Fuel', opts('fuel', 'Any fuel'))}
      ${sel('v-trans', 'Transmission', opts('trans', 'Any'))}
      ${sel('v-body', 'Body type', opts('body', 'Any body'))}
      ${sel('v-max', 'Price', [['any', 'Any price'], ['2500000', 'Under KES 2.5M'], ['3500000', 'Under KES 3.5M'], ['5000000', 'Under KES 5M'], ['onreq', 'Price on request']].map(([v, n]) => `<option value="${v}"${vState.max === v ? ' selected' : ''}>${n}</option>`).join(''))}
      ${sel('v-miles', 'Mileage', [['any', 'Any mileage'], ['30000', 'Under 30,000 mi'], ['40000', 'Under 40,000 mi'], ['50000', 'Under 50,000 mi']].map(([v, n]) => `<option value="${v}"${vState.miles === v ? ' selected' : ''}>${n}</option>`).join(''))}
      ${sel('v-avail', 'Availability', [['all', 'All'], ['stock', 'In stock'], ['import', 'Available for import'], ['request', 'On request']].map(([v, n]) => `<option value="${v}"${vState.avail === v ? ' selected' : ''}>${n}</option>`).join(''))}
      <div class="acts"><button class="btn line sm wide" id="v-reset">Reset</button></div>
    </div>
    <div class="bar"><span class="n" id="v-n"></span></div>
    <div class="grid" id="v-grid"></div>
    <p class="note">${P.some(p => p.sample && p.cat === 'cars') ? 'Some vehicles are samples for demonstration. ' : ''}Kenya allows imported cars up to 8 years from their year of first registration; we confirm eligibility for every car.</p>
  </div></section>
  <section class="sec"><div class="wrap">${sectionHead('Just added', 'Recently added', '', 'car-recent')}${carousel('car-recent', [...V].sort((a, b) => b.added.localeCompare(a.added)).slice(0, 8), 'Recently added vehicles')}</div></section>
  <section class="sec soft"><div class="wrap">${dutyHTML()}</div></section>`;
}
function wireCars() {
  const draw = () => {
    const m = vState.model.toLowerCase().trim();
    const list = V.filter(p => { const v = p.vehicle;
      return (vState.make === 'all' || v.make === vState.make) && (!m || (v.model + ' ' + p.name).toLowerCase().includes(m))
        && (vState.year === 'any' || v.year >= +vState.year) && (vState.fuel === 'all' || v.fuel === vState.fuel)
        && (vState.trans === 'all' || v.trans === vState.trans) && (vState.body === 'all' || v.body === vState.body)
        && (vState.max === 'any' || (vState.max === 'onreq' ? p.price == null : p.price != null && p.price <= +vState.max))
        && (vState.miles === 'any' || (v.mileage != null && v.mileage <= +vState.miles))
        && (vState.avail === 'all' || p.avail === vState.avail); });
    $('#v-n').textContent = `${list.length} vehicle${list.length === 1 ? '' : 's'}`;
    $('#v-grid').innerHTML = list.length ? list.map(vehicleCard).join('') : `<div class="none"><p>No vehicles match these filters right now.</p><a class="btn black" href="#import">Ask us to source one</a></div>`;
  };
  [['v-make', 'make'], ['v-year', 'year'], ['v-fuel', 'fuel'], ['v-trans', 'trans'], ['v-body', 'body'], ['v-max', 'max'], ['v-miles', 'miles'], ['v-avail', 'avail']]
    .forEach(([id, k]) => $('#' + id).addEventListener('change', e => { vState[k] = e.target.value; draw(); }));
  $('#v-model').addEventListener('input', e => { vState.model = e.target.value; draw(); });
  $('#v-reset').onclick = () => { Object.assign(vState, { make: 'all', model: '', year: 'any', fuel: 'all', trans: 'all', body: 'all', max: 'any', miles: 'any', avail: 'all' }); route(); setTimeout(() => $('#v-browse').scrollIntoView(), 0); };
  draw(); wireDuty();
}

/* product / vehicle detail */
let prefill = '';
function detailView(p) {
  const c = catOf(p.cat), v = p.vehicle;
  const specs = v ? { Make: v.make, Model: v.model, 'Year of manufacture': v.year, 'Body type': v.body, Fuel: v.fuel, Transmission: v.trans, Mileage: miles(v.mileage), Condition: v.condition, ...p.specs } : { Brand: p.brand, Type: p.type, ...p.specs };
  const related = P.filter(x => x.cat === p.cat && x.id !== p.id).sort((a, b) => b.popularity - a.popularity).slice(0, 8);
  return `<section class="sec" style="padding-top:28px"><div class="wrap">
    <div class="crumbs" style="color:var(--mute)"><a href="#home">Home</a> / <a href="#${c.route}">${esc(c.name)}</a> / ${esc(p.name)}</div>
    <div class="detail" style="margin-top:18px">
      <div class="gallery"><div class="main">${img(p.images[0], p.name, true)}</div>
        ${p.images.length > 1 ? `<div class="thumbs">${p.images.map((m, i) => `<button data-img="${esc(m)}" aria-label="Show photo ${i + 1}" aria-current="${i === 0}">${img(m, '')}</button>`).join('')}</div>` : ''}</div>
      <div class="info">
        ${badge(p.avail)}
        <h1>${esc(p.name)}</h1>
        <span class="cat-l" style="color:var(--mute);font-weight:700;letter-spacing:.12em;text-transform:uppercase;font-size:12px">${esc(c.name)} · ${esc(p.type)}</span>
        <div class="price${p.price == null ? ' req' : ''}">${priceText(p)}</div>
        <p class="avail-note">${AV[p.avail].note}</p>
        <p class="desc">${esc(p.desc)}</p>
        ${v ? `<div class="keyspecs"><div><small>Year</small><b>${esc(v.year)}</b></div><div><small>Mileage</small><b>${esc(v.mileage == null ? 'On request' : v.mileage.toLocaleString('en-GB'))}</b></div><div><small>Fuel</small><b>${esc(v.fuel)}</b></div><div><small>Gearbox</small><b>${esc(v.trans)}</b></div></div>` : ''}
        <div class="buy">
          ${canBuy(p) ? `<div class="qty" aria-label="Quantity"><button id="d-minus" aria-label="Decrease quantity">−</button><span id="d-qty">1</span><button id="d-plus" aria-label="Increase quantity">+</button></div>
            <button class="btn black" id="d-add" data-add="${esc(p.id)}" data-qty="1">Add to bag</button>` : ''}
          ${v ? `<a class="btn black" href="#import" id="d-quote">Request a quotation</a>` : ''}
          <a class="btn ${canBuy(p) ? 'line' : 'gold'}" href="${wa(enquiryText(p))}" target="_blank" rel="noopener">${I.wa}WhatsApp enquiry</a>
        </div>
        <table class="spec"><caption style="text-align:left;font:700 13px var(--body);letter-spacing:.14em;text-transform:uppercase;padding-bottom:6px">${v ? 'Vehicle specifications' : 'Specifications'}</caption>
          <tbody>${Object.entries(specs).map(([k, val]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(val)}</td></tr>`).join('')}
          <tr><th scope="row">Availability</th><td>${AV[p.avail].t}</td></tr></tbody></table>
        ${p.sample ? '<span class="sample">Sample listing</span>' : ''}
      </div>
    </div>
  </div></section>
  ${related.length ? `<section class="sec"><div class="wrap">${sectionHead('You may also like', v ? 'More vehicles' : 'Related products', '', 'car-rel')}${carousel('car-rel', related, 'Related products')}</div></section>` : ''}`;
}
function wireDetail(p) {
  $$('.thumbs button').forEach(b => b.onclick = () => { $('.gallery .main img').src = src(b.dataset.img); $$('.thumbs button').forEach(x => x.setAttribute('aria-current', x === b)); });
  if ($('#d-qty')) {
    let q = 1; const set = n => { q = Math.max(1, Math.min(20, n)); $('#d-qty').textContent = q; $('#d-add').dataset.qty = q; };
    $('#d-minus').onclick = () => set(q - 1); $('#d-plus').onclick = () => set(q + 1);
  }
  if ($('#d-quote')) $('#d-quote').onclick = () => { prefill = p.name; };
  if ($('#dc-price')) wireDuty();
}

/* import on request */
function importView() {
  const can = ['Cars, pickups and motorcycles', 'Smartphones and tablets', 'Laptops and computers', 'Cameras and gaming', 'TVs and home entertainment', 'Kitchen and home appliances', 'Watches and accessories', 'Bags and fashion', 'Fitness equipment', 'Spare parts and accessories', 'Office equipment', 'Anything else you need'];
  return `<section class="banner">${img('hero', 'Container ships being loaded at a port', true)}<div class="wrap"><div class="crumbs"><a href="#home">Home</a> / Import on request</div>
    <span class="kicker">Sourcing service</span><h1>Import on request</h1><p>Tell us what you want from the UK and we will find it, check it, ship it and clear it, then deliver it to you in Kenya.</p></div></section>
  <section class="sec"><div class="wrap split">
    <div><span class="kicker">What you can request</span><h2 class="title">If it's sold in the UK, we can source it</h2>
      <p class="sub">Use our sourcing service for products not listed in our shop, specific models and colours, or items you have already found online.</p>
      <div class="chips" style="margin-top:24px">${can.map(x => `<span class="chip" style="cursor:default;display:inline-flex;align-items:center">${x}</span>`).join('')}</div></div>
    <div class="ph">${img('kenya', 'Nairobi city skyline')}</div>
  </div></section>
  <section class="sec soft"><div class="wrap">${sectionHead('The process', 'How sourcing works', 'Clear steps, confirmed at each stage. We never ask you to pay before you have approved the quote.')}${stepsHTML()}</div></section>
  <section class="sec"><div class="wrap">${ukHTML()}</div></section>
  <section class="sec soft" id="req"><div class="wrap split" style="align-items:start">
    <div><span class="kicker">Request form</span><h2 class="title">Request a product</h2>
      <p class="sub">Share as much detail as you can. We reply with options, photos and a full quotation. Delivery times and prices are always confirmed before you commit.</p>
      <p class="note" style="margin-top:20px">Fields marked optional can be left blank.</p></div>
    <form class="form" id="rq" novalidate>
      <label>Your name<input id="rq-name" autocomplete="name" required></label>
      <label>Phone number<input id="rq-phone" type="tel" autocomplete="tel" placeholder="+254" required></label>
      <label>Email <small>optional</small><input id="rq-email" type="email" autocomplete="email"></label>
      <label>Product category<select id="rq-cat">${CATS.map(c => `<option>${esc(c.name)}</option>`).join('')}<option>Other</option></select></label>
      <label>Product name<input id="rq-product" required value="${esc(prefill)}"></label>
      <label>Brand or model<input id="rq-brand"></label>
      <label class="full">Product link <small>optional</small><input id="rq-link" type="url" placeholder="https://"></label>
      <label class="full">Additional description<textarea id="rq-desc" placeholder="Colour, size, year, condition, anything that matters to you"></textarea></label>
      <label class="full">Preferred budget <small>optional</small><input id="rq-budget" placeholder="e.g. KES 150,000"></label>
      <div class="err" id="rq-err" hidden></div>
      <button class="btn black full" type="submit">Submit import request</button>
      <div class="confirm" id="rq-ok" hidden></div>
    </form>
  </div></section>`;
}
function wireImport() {
  wireUK();
  prefill = '';
  $('#rq').addEventListener('submit', e => {
    e.preventDefault();
    const v = id => $('#' + id).value.trim();
    const miss = [['rq-name', 'your name'], ['rq-phone', 'a phone number'], ['rq-product', 'the product name']].filter(([id]) => !v(id));
    const err = $('#rq-err');
    if (miss.length) { err.hidden = false; err.textContent = 'Please add ' + miss.map(m => m[1]).join(', ') + '.'; $('#' + miss[0][0]).focus(); return; }
    err.hidden = true;
    const msg = `Hello Xavier Imports, I'd like to request an import.\nName: ${v('rq-name')}\nPhone: ${v('rq-phone')}` + (v('rq-email') ? `\nEmail: ${v('rq-email')}` : '') +
      `\nCategory: ${v('rq-cat')}\nProduct: ${v('rq-product')}` + (v('rq-brand') ? `\nBrand/model: ${v('rq-brand')}` : '') + (v('rq-link') ? `\nLink: ${v('rq-link')}` : '') +
      (v('rq-desc') ? `\nDetails: ${v('rq-desc')}` : '') + (v('rq-budget') ? `\nBudget: ${v('rq-budget')}` : '');
    const ok = $('#rq-ok'), btn = $('#rq [type=submit]');
    const show = html => { ok.hidden = false; ok.innerHTML = html; ok.scrollIntoView({ block: 'nearest' }); };
    if (!LIVE) {
      return show(`<h3>Your request is ready, ${esc(v('rq-name'))}</h3><p>Send it to us on WhatsApp so it reaches our team. We will reply with options and a quotation. Prices and delivery times are confirmed with you before any payment.</p>
      <a class="btn gold" href="${wa(msg)}" target="_blank" rel="noopener">${I.wa}Send request on WhatsApp</a>`);
    }
    const who = v('rq-name');
    btn.disabled = true; btn.textContent = 'Sending…';
    api('/requests', { method: 'POST', body: { name: v('rq-name'), phone: v('rq-phone'), email: v('rq-email'), category: v('rq-cat'), product: v('rq-product'), brand: v('rq-brand'), link: v('rq-link'), description: v('rq-desc'), budget: v('rq-budget') } })
      .then(r => {
        $('#rq').querySelectorAll('input,textarea,select').forEach(x => { if (x.id !== 'rq-cat') x.value = ''; });
        show(`<h3>Request received, ${esc(who)}</h3><p>Your reference is <b>${esc(r.ref)}</b>. Our team will reply with options and a quotation. Prices and delivery times are confirmed with you before any payment.</p>
        <a class="btn line" href="${wa(msg + '\nReference: ' + r.ref)}" target="_blank" rel="noopener">${I.wa}Also send on WhatsApp</a>`);
      })
      .catch(x => { err.hidden = false; err.textContent = x.message; })
      .finally(() => { btn.disabled = false; btn.textContent = 'Submit import request'; });
  });
}

const STEPS = [['pending', 'Order received'], ['awaiting_payment', 'Confirmed'], ['paid', 'Paid'], ['dispatched', 'Dispatched'], ['delivered', 'Delivered']];
function trackView() {
  return `<section class="banner" style="min-height:280px">${img('hero', 'Container ships at a port', true)}<div class="wrap"><div class="crumbs"><a href="#home">Home</a> / Track order</div>
    <h1>Your order</h1><p>Check your order status and pay once we have confirmed it.</p></div></section>
  <section class="sec"><div class="wrap" style="max-width:900px" id="trk"></div></section>`;
}
let payPoll;
function wireTrack() {
  const box = $('#trk');
  const qs = new URLSearchParams(location.search);
  if (qs.get('order') && qs.get('t')) rememberOrder(qs.get('order'), qs.get('t'));
  const lookup = (msg = '') => {
    const mine = myOrders();
    box.innerHTML = `${mine.length ? `<h2 class="title" style="font-size:30px">Orders on this device</h2><div class="chips" style="margin:14px 0 36px">${mine.map(o => `<button class="chip" data-open="${esc(o.ref)}">${esc(o.ref)}</button>`).join('')}</div>` : ''}
      <h2 class="title" style="font-size:30px">Find an order</h2>
      <form class="form" id="tf" novalidate style="margin-top:16px"><label>Order number<input name="ref" placeholder="XI-XXXXXX" required></label>
        <label>Phone number used<input name="phone" type="tel" placeholder="07XX XXX XXX" required></label>
        <div class="err" ${msg ? '' : 'hidden'}>${esc(msg)}</div><button class="btn black full">Find my order</button></form>`;
    box.querySelectorAll('[data-open]').forEach(b => b.onclick = () => { const o = mine.find(x => x.ref === b.dataset.open); load(o.ref, { token: o.token }); });
    $('#tf').onsubmit = e => { e.preventDefault(); const f = e.target; if (!f.ref.value.trim() || !f.phone.value.trim()) return lookup('Please enter your order number and phone number.'); load(f.ref.value.trim().toUpperCase(), { phone: f.phone.value.trim() }); };
  };
  const load = async (ref, cred) => {
    box.innerHTML = '<p style="color:var(--mute)">Loading your order…</p>';
    try {
      const o = await api(`/orders/${encodeURIComponent(ref)}?${new URLSearchParams(cred)}`);
      rememberOrder(o.ref, o.token); show(o);
    } catch (x) { if (!LIVE) return lookup('Order tracking is not available right now. Please contact us on WhatsApp.'); lookup(x.message); }
  };
  const show = o => {
    clearTimeout(payPoll);
    const at = STEPS.findIndex(s => s[0] === o.status);
    const help = wa(`Hello Xavier Imports, about my order ${o.ref}.`);
    box.innerHTML = `<div class="shead" style="margin-bottom:10px"><div><span class="kicker">Order ${esc(o.ref)}</span><h2 class="title" style="font-size:34px">${o.status === 'cancelled' ? 'Order cancelled' : esc(STEPS[at][1])}</h2>
        <p class="sub">Placed ${new Date(o.createdAt).toLocaleString('en-KE', { dateStyle: 'medium', timeStyle: 'short' })} · delivery to ${esc(o.town)}</p></div></div>
      ${o.status === 'cancelled' ? '<p class="pay">This order was cancelled. Contact us on WhatsApp if you have any questions.</p>' : `<ol class="timeline">${STEPS.map((s, i) => `<li class="${i < at ? 'done' : i === at ? 'now' : ''}">${s[1]}</li>`).join('')}</ol>`}
      <div class="sum" style="margin-top:26px">${o.items.map(i => `<div><span>${i.qty} × ${esc(i.name)}</span><span>${kes(i.price * i.qty)}</span></div>`).join('')}
        <div><span>Subtotal</span><b>${kes(o.subtotal)}</b></div><div><span>Delivery</span><span>${o.deliveryFee == null ? 'To be confirmed' : o.deliveryFee === 0 ? 'Free' : kes(o.deliveryFee)}</span></div>
        <div class="tot"><span>Total</span><span>${o.total == null ? 'To be confirmed' : kes(o.total)}</span></div></div>
      <div id="paybox" style="margin-top:26px"></div>
      <div style="display:flex;gap:12px;flex-wrap:wrap;margin-top:22px"><a class="btn line" href="${help}" target="_blank" rel="noopener">${I.wa}Questions? WhatsApp us</a><button class="btn line" id="t-refresh">Refresh</button><button class="btn line" id="t-other">Find another order</button></div>`;
    $('#t-refresh').onclick = () => load(o.ref, { token: o.token });
    $('#t-other').onclick = () => { history.replaceState(null, '', location.pathname + '#track'); lookup(); };
    const pb = $('#paybox');
    if (o.paymentStatus === 'paid') { pb.innerHTML = `<div class="confirm"><h3>Payment received</h3><p>Thank you. ${o.receipt ? `M-Pesa receipt <b>${esc(o.receipt)}</b>. ` : ''}We will update this page when your order is dispatched.</p></div>`; return; }
    if (o.status === 'pending') { pb.innerHTML = `<p class="pay">We are checking availability and the delivery fee. We will contact you to confirm, and then you can pay here. <b>Please don't pay anyone before we confirm.</b></p>`; return; }
    if (o.status !== 'awaiting_payment') return;
    if (!o.payable) { pb.innerHTML = `<p class="pay"><b>Your order is confirmed.</b> Total ${kes(o.total)}. We will send you our M-Pesa payment details on WhatsApp.${S.paymentNote ? '<br><br>' + esc(S.paymentNote) : ''}</p>`; return; }
    const saved = (() => { try { return JSON.parse(localStorage.getItem('xi-customer') || '{}').phone || ''; } catch (e) { return ''; } })();
    pb.innerHTML = `<form class="form confirm" id="pf" novalidate><h3 class="full">Pay ${kes(o.total)} with M-Pesa</h3>
      ${o.paymentStatus === 'failed' ? '<p class="err full">The last payment did not go through. You can try again.</p>' : ''}
      <label class="full">Safaricom number to pay from<input name="phone" type="tel" inputmode="tel" placeholder="07XX XXX XXX" value="${esc(saved)}" required></label>
      <div class="err" id="pf-err" hidden></div>
      <button class="btn gold full" type="submit">Pay ${kes(o.total)}</button>
      <p class="full" style="margin:0;color:var(--mute);font-size:14px">You will get a prompt on your phone. Enter your M-Pesa PIN to approve. The payment goes to Xavier Imports.</p></form>`;
    $('#pf').onsubmit = async e => {
      e.preventDefault();
      const f = e.target, err = $('#pf-err'), btn = f.querySelector('[type=submit]');
      if (!f.phone.value.trim()) { err.hidden = false; err.textContent = 'Enter the number to pay from.'; return; }
      err.hidden = true; btn.disabled = true; btn.textContent = 'Sending prompt…';
      try {
        const r = await api(`/orders/${encodeURIComponent(o.ref)}/pay`, { method: 'POST', body: { phone: f.phone.value.trim(), token: o.token } });
        pb.innerHTML = `<div class="confirm"><h3>Check your phone</h3><p>${esc(r.message)}</p><p id="pstate" style="color:var(--mute)">Waiting for M-Pesa…</p></div>`;
        poll(o, 0);
      } catch (x) { err.hidden = false; err.textContent = x.message; btn.disabled = false; btn.textContent = `Pay ${kes(o.total)}`; }
    };
  };
  const poll = (o, n) => {
    payPoll = setTimeout(async () => {
      if (location.hash !== '#track') return;
      try {
        const p = await api(`/orders/${encodeURIComponent(o.ref)}/payment?token=${encodeURIComponent(o.token)}`);
        if (p.paymentStatus === 'paid') return load(o.ref, { token: o.token });
        if (p.paymentStatus === 'failed') { toast(p.message || 'Payment was not completed'); return load(o.ref, { token: o.token }); }
      } catch (e) { /* keep waiting */ }
      if (n < 30) poll(o, n + 1);
      else { const el = $('#pstate'); if (el) el.innerHTML = 'Still waiting. If you approved the payment, press Refresh in a minute.'; }
    }, 4000);
  };
  const qref = qs.get('order'), qt = qs.get('t');
  if (qref && qt) load(qref, { token: qt });
  else lookup();
}

function helpView() {
  const faq = [
    ['Is everything on the website in stock?', 'No. Each product shows its status: In stock means it is in Kenya now, Available for import means we source it from the UK after you order, and On request means we find options to your specification.'],
    ['How long does an import take?', 'It depends on the item and shipping method. We confirm the expected timeline in your quotation before you pay.'],
    ['How do I pay?', 'Place your order on the website or on WhatsApp. We confirm availability and the delivery fee first, then you pay with M-Pesa from your order page (or with the payment details we send you). Do not pay anyone before we confirm your order.'],
    ['How do I track my order?', 'Open Track order in the menu and enter your order number and phone number. The page shows each step from confirmation to delivery.'],
    ['Can you import a car for me?', 'Yes. We source cars from UK dealers and private sellers, check eligibility under Kenya’s 8-year rule, and handle shipping and clearance.'],
    ['Do phones and laptops work in Kenya?', 'We supply unlocked phones that work on Kenyan networks, and laptops with UK keyboards. We test devices before they leave the UK.']
  ];
  return `<section class="banner">${img('cars-hero', 'Modern car showroom', true)}<div class="wrap"><div class="crumbs"><a href="#home">Home</a> / Help</div><h1>About Xavier &amp; help</h1><p>How we work, how to order, delivery and payment.</p></div></section>
  <section class="sec"><div class="wrap help">
    <div><h3>About Xavier</h3><p>Xavier Imports &amp; Shop sources and sells quality products from the United Kingdom and international markets for customers in Kenya: vehicles, electronics, home appliances and lifestyle goods. We sell from local stock, import to order, and source special requests.</p></div>
    <div><h3>How to order</h3><ul><li>Add in-stock and import items to your bag and check out. We confirm your order before you pay.</li><li>For vehicles and high-value items, send an enquiry for a quotation.</li><li>For anything else, use Import on Request.</li></ul></div>
    <div><h3>Delivery information</h3><p>In-stock items can be collected or delivered across Kenya. Imported items are shipped by air or sea and cleared through customs before delivery. Delivery costs and timelines are confirmed for each order.</p></div>
    <div><h3>Payment information</h3><p>We accept M-Pesa. Once we confirm your order and its total, you pay from your order page with an M-Pesa prompt, or with the details we send you. Imports are only paid for after you approve the quotation.</p></div>
  </div></section>
  <section class="sec soft"><div class="wrap" style="max-width:860px">${sectionHead('FAQ', 'Frequently asked questions', '')}${faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}</div></section>`;
}

/* ---------- router ---------- */
const TITLES = { home: 'Xavier Imports & Shop', shop: 'Shop', cars: 'Cars', electronics: 'Electronics', appliances: 'Home & Appliances', lifestyle: 'Lifestyle', import: 'Import on Request', contact: 'Contact', help: 'Help', track: 'Track order' };
function route() {
  timers.forEach(t => t.ro ? t.ro.disconnect() : clearInterval(t)); timers = []; clearTimeout(payPoll);
  const h = (location.hash.slice(1) || 'home').toLowerCase();
  const main = $('#main'); let after = () => {}, title = TITLES[h], navKey = h;
  if (h === 'home') main.innerHTML = homeView();
  else if (h === 'shop') { shopState.cat = 'all'; main.innerHTML = shopView(null); after = wireShop; }
  else if (h === 'electronics' || h === 'appliances' || h === 'lifestyle') { const key = h === 'appliances' ? 'home' : h; Object.assign(shopState, { q: '', brand: 'all', avail: 'all', max: 'any' }); main.innerHTML = shopView(key); after = wireShop; }
  else if (h === 'cars') { main.innerHTML = carsView(); after = wireCars; }
  else if (h === 'import') { main.innerHTML = importView(); after = wireImport; }
  else if (h === 'contact') { main.innerHTML = `<section class="banner" style="min-height:280px">${img('hero-porsche', '', true)}<div class="wrap"><div class="crumbs"><a href="#home">Home</a> / Contact</div><h1>Contact</h1></div></section>` + contactHTML(); }
  else if (h === 'help') main.innerHTML = helpView();
  else if (h === 'track') { main.innerHTML = trackView(); after = wireTrack; }
  else if (h.startsWith('p-') && byId[h.slice(2)]) { const p = byId[h.slice(2)]; main.innerHTML = detailView(p); after = () => wireDetail(p); title = p.name; navKey = p.cat === 'cars' ? 'cars' : catOf(p.cat).route; }
  else { main.innerHTML = `<section class="sec"><div class="wrap none"><h1 class="title">Page not found</h1><a class="btn black" href="#home">Back to home</a></div></section>`; title = 'Not found'; }
  after(); wireCarousels();
  $$('.links a, .drawer a').forEach(a => { if (a.getAttribute('href') === '#' + navKey) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  $$('[data-scroll]').forEach(a => a.onclick = e => { e.preventDefault(); $('#' + a.dataset.scroll).scrollIntoView(); });
  document.title = title === 'Xavier Imports & Shop' ? title : `${title} · Xavier Imports & Shop`;
  window.scrollTo(0, 0);
}
window.addEventListener('hashchange', route);

/* ---------- light / dark switch (light unless the visitor picks dark) ---------- */
function paintTheme() {
  const dark = document.documentElement.dataset.theme === 'dark', b = $('#themeBtn');
  b.setAttribute('aria-pressed', dark); b.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#080808' : '#ffffff');
}
$('#themeBtn').onclick = () => {
  const dark = document.documentElement.dataset.theme !== 'dark';
  if (dark) document.documentElement.dataset.theme = 'dark'; else delete document.documentElement.dataset.theme;
  try { localStorage.setItem('xi-theme', dark ? 'dark' : 'light'); } catch (e) {}
  paintTheme();
};
paintTheme();

/* ---------- boot ---------- */
function paintShell() {
  $('#social').innerHTML = socialHTML();
  $('#waFloat').href = wa('Hello Xavier Imports, I have a question.');
  $('#waFloat').target = '_blank'; $('#waFloat').rel = 'noopener';
  const note = $('#sampleNote'); if (note) note.hidden = !P.some(p => p.sample);
}
async function boot() {
  try {
    const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 6000);
    const r = await fetch('/api/site', { signal: ctl.signal, headers: { Accept: 'application/json' } }); clearTimeout(t);
    if (r.ok && (r.headers.get('content-type') || '').includes('json')) {
      const d = await r.json();
      Object.keys(S).forEach(k => delete S[k]); Object.assign(S, d.settings || {});
      P.splice(0, P.length, ...(d.products || [])); indexProducts();
      LIVE = true; MPESA = !!(d.payments && d.payments.mpesa);
    }
  } catch (e) { /* no server: keep the built-in catalogue and WhatsApp ordering */ }
  bag = bag.filter(i => byId[i.id] && canBuy(byId[i.id]));
  try { localStorage.setItem('xi-bag', JSON.stringify(bag)); } catch (e) {}
  document.documentElement.dataset.live = LIVE;
  paintShell(); drawBag(); route();
}
boot();
}
