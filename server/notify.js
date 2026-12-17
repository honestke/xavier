// Optional email alerts to the shop owner for new orders, requests and payments.
// Uses Resend (https://resend.com) when RESEND_API_KEY and NOTIFY_EMAIL are set. Failures never block the customer.
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export async function notify(subject, lines) {
  const key = process.env.RESEND_API_KEY, to = process.env.NOTIFY_EMAIL;
  if (!key || !to) return false;
  const admin = process.env.PUBLIC_URL ? `<p><a href="${esc(process.env.PUBLIC_URL.replace(/\/$/, ''))}/admin/">Open the admin dashboard</a></p>` : '';
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.NOTIFY_FROM || 'Xavier Imports <onboarding@resend.dev>',
        to: to.split(',').map(s => s.trim()),
        subject,
        html: `<div style="font-family:sans-serif">${lines.map(l => `<p>${esc(l)}</p>`).join('')}${admin}</div>`
      })
    });
    return r.ok;
  } catch (e) {
    console.error('notify failed', e.message);
    return false;
  }
}
