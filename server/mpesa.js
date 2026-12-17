// M-Pesa Express (STK Push) through Safaricom's Daraja API.
// Turned on only when all MPESA_* variables are set. Use MPESA_ENV=sandbox to test with Safaricom's test shortcode.
import { HttpError } from './util.js';

const cfg = () => ({
  env: process.env.MPESA_ENV === 'production' ? 'production' : 'sandbox',
  key: process.env.MPESA_CONSUMER_KEY,
  secret: process.env.MPESA_CONSUMER_SECRET,
  shortcode: process.env.MPESA_SHORTCODE,          // Paybill number, or the store number for a Till
  passkey: process.env.MPESA_PASSKEY,
  type: process.env.MPESA_TYPE === 'till' ? 'till' : 'paybill',
  till: process.env.MPESA_TILL_NUMBER,              // only for MPESA_TYPE=till
  callbackBase: process.env.PUBLIC_URL,             // e.g. https://xavier.vercel.app
  callbackSecret: process.env.MPESA_CALLBACK_SECRET // random string, keeps the callback URL unguessable
});

export function mpesaEnabled() {
  const c = cfg();
  return !!(c.key && c.secret && c.shortcode && c.passkey && c.callbackBase && c.callbackSecret && (c.type === 'paybill' || c.till));
}
const base = () => cfg().env === 'production' ? 'https://api.safaricom.co.ke' : 'https://sandbox.safaricom.co.ke';

let tokenCache = { value: null, exp: 0 };
async function accessToken() {
  if (tokenCache.value && tokenCache.exp > Date.now()) return tokenCache.value;
  const c = cfg();
  const r = await fetch(base() + '/oauth/v1/generate?grant_type=client_credentials', {
    headers: { Authorization: 'Basic ' + Buffer.from(c.key + ':' + c.secret).toString('base64') }
  });
  if (!r.ok) throw new HttpError(502, 'Could not connect to M-Pesa. Please try again.');
  const j = await r.json();
  tokenCache = { value: j.access_token, exp: Date.now() + (Number(j.expires_in || 3599) - 60) * 1000 };
  return tokenCache.value;
}

// Daraja wants the timestamp in Kenya time, formatted YYYYMMDDHHmmss.
function timestamp(d = new Date()) {
  const k = new Date(d.getTime() + 3 * 3600 * 1000);
  return k.toISOString().replace(/[-:T]/g, '').slice(0, 14);
}
function password(ts) {
  const c = cfg();
  return Buffer.from(c.shortcode + c.passkey + ts).toString('base64');
}

export async function stkPush({ phone, amount, reference, description }) {
  const c = cfg(), ts = timestamp();
  const body = {
    BusinessShortCode: c.shortcode,
    Password: password(ts),
    Timestamp: ts,
    TransactionType: c.type === 'till' ? 'CustomerBuyGoodsOnline' : 'CustomerPayBillOnline',
    Amount: Math.round(amount),
    PartyA: phone,
    PartyB: c.type === 'till' ? c.till : c.shortcode,
    PhoneNumber: phone,
    CallBackURL: `${c.callbackBase.replace(/\/$/, '')}/api/mpesa/callback/${c.callbackSecret}`,
    AccountReference: String(reference).slice(0, 12),
    TransactionDesc: String(description || 'Payment').slice(0, 13)
  };
  const r = await fetch(base() + '/mpesa/stkpush/v1/processrequest', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + await accessToken(), 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.ResponseCode !== '0') {
    throw new HttpError(502, j.errorMessage || j.ResponseDescription || 'M-Pesa could not start the payment. Please try again.');
  }
  return { checkoutRequestId: j.CheckoutRequestID, merchantRequestId: j.MerchantRequestID };
}

// Ask Daraja for the result of a payment, for when the callback is slow or missing.
// Returns { done: false } while the customer has not finished, else { done: true, paid, code, desc }.
export async function stkQuery(checkoutRequestId) {
  const c = cfg(), ts = timestamp();
  const r = await fetch(base() + '/mpesa/stkpushquery/v1/query', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + await accessToken(), 'Content-Type': 'application/json' },
    body: JSON.stringify({ BusinessShortCode: c.shortcode, Password: password(ts), Timestamp: ts, CheckoutRequestID: checkoutRequestId })
  });
  const j = await r.json().catch(() => ({}));
  if (j.ResultCode === undefined) return { done: false };      // still processing, or rate limited
  return { done: true, paid: String(j.ResultCode) === '0', code: String(j.ResultCode), desc: j.ResultDesc || '' };
}

// Parse the callback Safaricom posts after the customer acts on the prompt.
export function parseCallback(body) {
  const cb = body?.Body?.stkCallback;
  if (!cb || !cb.CheckoutRequestID) return null;
  const items = Object.fromEntries((cb.CallbackMetadata?.Item || []).map(i => [i.Name, i.Value]));
  return {
    checkoutRequestId: cb.CheckoutRequestID,
    merchantRequestId: cb.MerchantRequestID,
    code: String(cb.ResultCode),
    desc: cb.ResultDesc || '',
    paid: String(cb.ResultCode) === '0',
    amount: items.Amount != null ? Number(items.Amount) : null,
    receipt: items.MpesaReceiptNumber || null,
    phone: items.PhoneNumber != null ? String(items.PhoneNumber) : null
  };
}

export const callbackSecretOk = s => {
  const want = cfg().callbackSecret;
  return !!want && typeof s === 'string' && s.length === want.length && s === want;
};
