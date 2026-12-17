# Xavier Imports & Shop

**Live demo (storefront only, without the server):** https://my-portfolio-red-eight-32.vercel.app/xavier

An online store for a business that sources and imports cars, electronics, home appliances and lifestyle products from the UK to Kenya. It has a customer storefront, an admin dashboard and an API with M-Pesa payments.

## Features

**Storefront**
- Vehicle showroom and product catalogue with search, filters and sorting
- **In stock**, **Available for import** and **On request** badges
- Shopping bag and checkout: orders are saved, then confirmed by the shop before payment
- Order tracking page with status steps (received → confirmed → paid → dispatched → delivered)
- M-Pesa payment from the order page (STK push: the customer enters their PIN on their phone)
- **Import on Request** form, saved for the team, with an optional WhatsApp copy
- UK-store price estimator and Kenya car import duty estimator
- Premium black, white and gold design that works on phones

**Admin dashboard** (`/admin/`)
- Overview of new orders, payments due, items to dispatch, revenue and new requests
- Orders: set the delivery fee, confirm, mark paid (M-Pesa or by hand), dispatch, deliver, cancel, private notes, one-tap WhatsApp to the customer
- Import requests: status and notes
- Products: add, edit, hide or delete; photo upload; specs; vehicle details; stock count; choose what shows in New arrivals, Top picks and Featured
- Settings: WhatsApp number, phone, email, location, social links, exchange rate, sourcing fee, payment note

**Server**
- Prices always come from the database, never from the browser
- Stock goes down automatically when an order is paid
- Payments are matched to the order total; repeated or faked M-Pesa callbacks are ignored
- If M-Pesa's confirmation is slow, the server asks M-Pesa for the result directly
- Signed, HTTP-only admin session; login rate limiting; checks on every input
- Optional email alert for new orders, requests and payments

## Built with

HTML, CSS and JavaScript (no build step) · Node.js · Express · PostgreSQL · Safaricom Daraja (M-Pesa Express)

## Run it on your computer

Needs Node.js 20 or newer.

```
npm install
cp .env.example .env     # then set ADMIN_EMAIL and ADMIN_PASSWORD (10+ characters)
npm run dev
```

Open http://localhost:3000 for the shop and http://localhost:3000/admin/ for the dashboard. With no `DATABASE_URL`, a built-in database is stored in `./data`, and the shop starts with 34 sample products (remove them in Admin → Products).

Run the tests with `npm test`.

## Put it online (Vercel + Neon)

1. Create a free Postgres database at https://neon.tech and copy its connection string.
2. Import this repository in Vercel.
3. In Vercel → Settings → Environment Variables, add `DATABASE_URL`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `SESSION_SECRET` (32+ random characters) and `PUBLIC_URL` (your site address). See `.env.example` for the full list.
4. Deploy. Tables are created on the first request.

## Switch on M-Pesa payments

1. Create an app at https://developer.safaricom.co.ke with **M-Pesa Express**. Test first with `MPESA_ENV=sandbox` and the sandbox shortcode and passkey.
2. For real payments, apply for Go Live with your Paybill or Till. Safaricom then gives you a production passkey.
3. Set `MPESA_CONSUMER_KEY`, `MPESA_CONSUMER_SECRET`, `MPESA_SHORTCODE`, `MPESA_PASSKEY`, `MPESA_TYPE` (`paybill` or `till`), `MPESA_TILL_NUMBER` (Till only), `MPESA_CALLBACK_SECRET` (any long random string) and `MPESA_ENV=production`.

Until M-Pesa is set up, orders still work: you confirm on WhatsApp and press **Mark as paid** when the money arrives.

## Project layout

```
public/            storefront (index.html, css, js, img) and admin/ dashboard
server/app.js      API routes
server/db.js       database connection (Postgres or built-in), seed on first start
server/mpesa.js    M-Pesa Express (STK push, status query, callback)
server/auth.js     admin sign-in
api/index.js       Vercel serverless entry
test/              API tests (M-Pesa simulated)
```

Products shown at first are sample listings. Photos from Unsplash.
