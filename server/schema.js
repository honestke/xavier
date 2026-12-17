// Tables are created on first start. Every statement is safe to run again.
export const SCHEMA = `
CREATE TABLE IF NOT EXISTS products (
  id          text PRIMARY KEY,
  name        text NOT NULL,
  cat         text NOT NULL CHECK (cat IN ('cars','electronics','home','lifestyle')),
  type        text NOT NULL DEFAULT '',
  brand       text NOT NULL DEFAULT '',
  price       bigint,
  avail       text NOT NULL CHECK (avail IN ('stock','import','request')),
  qty         integer,
  images      jsonb NOT NULL DEFAULT '[]',
  description text NOT NULL DEFAULT '',
  specs       jsonb NOT NULL DEFAULT '{}',
  vehicle     jsonb,
  is_new      boolean NOT NULL DEFAULT false,
  pick        boolean NOT NULL DEFAULT false,
  featured    boolean NOT NULL DEFAULT false,
  popularity  integer NOT NULL DEFAULT 0,
  added       date NOT NULL DEFAULT CURRENT_DATE,
  active      boolean NOT NULL DEFAULT true,
  sample      boolean NOT NULL DEFAULT false,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS images (
  id         text PRIMARY KEY,
  mime       text NOT NULL,
  data       bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS settings (
  key   text PRIMARY KEY,
  value jsonb NOT NULL
);

CREATE TABLE IF NOT EXISTS orders (
  id             serial PRIMARY KEY,
  ref            text NOT NULL UNIQUE,
  token          text NOT NULL,
  name           text NOT NULL,
  phone          text NOT NULL,
  email          text,
  town           text NOT NULL,
  address        text,
  notes          text,
  items          jsonb NOT NULL,
  subtotal       bigint NOT NULL,
  delivery_fee   bigint,
  total          bigint,
  status         text NOT NULL DEFAULT 'pending'
                 CHECK (status IN ('pending','awaiting_payment','paid','dispatched','delivered','cancelled')),
  payment_status text NOT NULL DEFAULT 'unpaid'
                 CHECK (payment_status IN ('unpaid','pending','paid','failed')),
  paid_amount    bigint,
  mpesa_receipt  text,
  admin_note     text,
  created_at     timestamptz NOT NULL DEFAULT now(),
  updated_at     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS payments (
  id                  serial PRIMARY KEY,
  order_id            integer NOT NULL REFERENCES orders(id),
  checkout_request_id text UNIQUE,
  merchant_request_id text,
  phone               text NOT NULL,
  amount              bigint NOT NULL,
  status              text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','paid','failed')),
  result_code         text,
  result_desc         text,
  receipt             text,
  raw                 jsonb,
  created_at          timestamptz NOT NULL DEFAULT now(),
  updated_at          timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS requests (
  id          serial PRIMARY KEY,
  ref         text NOT NULL UNIQUE,
  name        text NOT NULL,
  phone       text NOT NULL,
  email       text,
  category    text,
  product     text NOT NULL,
  brand       text,
  link        text,
  description text,
  budget      text,
  status      text NOT NULL DEFAULT 'new' CHECK (status IN ('new','quoted','ordered','closed')),
  admin_note  text,
  created_at  timestamptz NOT NULL DEFAULT now(),
  updated_at  timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS rate_hits (
  bucket text NOT NULL,
  at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS rate_hits_bucket_at ON rate_hits (bucket, at);
CREATE INDEX IF NOT EXISTS orders_created ON orders (created_at DESC);
CREATE INDEX IF NOT EXISTS requests_created ON requests (created_at DESC);
`;
