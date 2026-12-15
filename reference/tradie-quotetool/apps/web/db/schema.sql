-- db/schema.sql — recreates the full Tradie-QuoteTool database.
-- Run on a fresh PostgreSQL 14+ database:  psql -d tradiequotetool -f db/schema.sql
-- Idempotent: safe to run more than once.

-- ---------------------------------------------------------------- auth core
CREATE TABLE IF NOT EXISTS "user" (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  "emailVerified" BOOLEAN NOT NULL DEFAULT FALSE,
  image TEXT,
  role TEXT NOT NULL DEFAULT 'user',          -- 'user' | 'admin'
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS session (
  id TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  "expiresAt" TIMESTAMP NOT NULL,
  "ipAddress" TEXT,
  "userAgent" TEXT,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS account (
  id TEXT PRIMARY KEY,
  "userId" TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  "accountId" TEXT NOT NULL,
  "providerId" TEXT NOT NULL,
  "accessToken" TEXT,
  "refreshToken" TEXT,
  "accessTokenExpiresAt" TIMESTAMP,
  "refreshTokenExpiresAt" TIMESTAMP,
  scope TEXT,
  "idToken" TEXT,
  password TEXT,
  issuer TEXT,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS verification (
  id TEXT PRIMARY KEY,
  identifier TEXT NOT NULL,
  value TEXT NOT NULL,
  "expiresAt" TIMESTAMP NOT NULL,
  "createdAt" TIMESTAMP NOT NULL DEFAULT NOW(),
  "updatedAt" TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ---------------------------------------------------------------- app tables
CREATE TABLE IF NOT EXISTS tradies (
  id SERIAL PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES "user"(id) ON DELETE CASCADE,
  business_name TEXT NOT NULL,
  trade TEXT NOT NULL DEFAULT 'handyman',
  trades TEXT,
  service_area_text TEXT,
  suburb TEXT,
  state_region TEXT,
  country TEXT NOT NULL DEFAULT 'Australia',
  postcode TEXT,
  phone TEXT,
  email TEXT,
  show_phone BOOLEAN NOT NULL DEFAULT TRUE,
  show_email BOOLEAN NOT NULL DEFAULT TRUE,
  abn_text TEXT,
  logo_url TEXT,
  hourly_rate NUMERIC(10,2) NOT NULL DEFAULT 80,
  call_out_fee NUMERIC(10,2) NOT NULL DEFAULT 0,
  minimum_charge NUMERIC(10,2) NOT NULL DEFAULT 0,
  materials_markup_percent NUMERIC(5,2) NOT NULL DEFAULT 15,
  gst_registered BOOLEAN NOT NULL DEFAULT FALSE,
  gst_percent NUMERIC(5,2) NOT NULL DEFAULT 10,
  terms_note TEXT,
  page_slug TEXT UNIQUE,
  listing_url TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS rate_items (
  id SERIAL PRIMARY KEY,
  tradie_id INTEGER NOT NULL REFERENCES tradies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  unit TEXT NOT NULL DEFAULT 'hour',
  unit_price NUMERIC(10,2) NOT NULL DEFAULT 0,
  trade TEXT,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS quotes (
  id SERIAL PRIMARY KEY,
  tradie_id INTEGER NOT NULL REFERENCES tradies(id) ON DELETE CASCADE,
  share_code TEXT NOT NULL UNIQUE,
  customer_name TEXT,
  customer_email TEXT,
  customer_phone TEXT,
  job_title TEXT,
  job_address_suburb TEXT,
  notes TEXT,
  line_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  subtotal NUMERIC(12,2) NOT NULL DEFAULT 0,
  gst_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
  total NUMERIC(12,2) NOT NULL DEFAULT 0,
  valid_until DATE,
  status TEXT NOT NULL DEFAULT 'draft',
  archived BOOLEAN NOT NULL DEFAULT FALSE,
  discount_type TEXT,
  discount_value NUMERIC(10,2) NOT NULL DEFAULT 0,
  responded_at TIMESTAMP,
  customer_response TEXT,
  viewed_at TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS job_requests (
  id SERIAL PRIMARY KEY,
  tradie_id INTEGER NOT NULL REFERENCES tradies(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  suburb TEXT,
  postcode TEXT,
  trade TEXT,
  description TEXT,
  preferred_time TEXT,
  photos JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'new',
  notes TEXT,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS feedback (
  id SERIAL PRIMARY KEY,
  page_url TEXT,
  type TEXT NOT NULL DEFAULT 'problem',
  message TEXT NOT NULL,
  email TEXT,
  status TEXT NOT NULL DEFAULT 'new',
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_log (
  id SERIAL PRIMARY KEY,
  actor TEXT,
  action TEXT NOT NULL,
  entity TEXT,
  entity_id TEXT,
  detail JSONB,
  created_at TIMESTAMP NOT NULL DEFAULT NOW()
);

-- ------------------------------------------------------------------- indexes
CREATE INDEX IF NOT EXISTS idx_session_user_id ON session("userId");
CREATE INDEX IF NOT EXISTS idx_session_token ON session(token);
CREATE INDEX IF NOT EXISTS idx_account_user_id ON account("userId");
CREATE INDEX IF NOT EXISTS idx_account_provider ON account("providerId", "accountId");
CREATE INDEX IF NOT EXISTS idx_user_role ON "user"(role);

CREATE INDEX IF NOT EXISTS idx_tradies_user ON tradies(user_id);
CREATE INDEX IF NOT EXISTS idx_tradies_slug ON tradies(page_slug);

CREATE INDEX IF NOT EXISTS idx_rate_items_tradie ON rate_items(tradie_id);
CREATE INDEX IF NOT EXISTS idx_rate_items_tradie_active ON rate_items(tradie_id, is_active, trade, name);

CREATE INDEX IF NOT EXISTS idx_quotes_tradie ON quotes(tradie_id);
CREATE INDEX IF NOT EXISTS idx_quotes_code ON quotes(share_code);
CREATE INDEX IF NOT EXISTS idx_quotes_tradie_archived ON quotes(tradie_id, archived);
CREATE INDEX IF NOT EXISTS idx_quotes_tradie_status ON quotes(tradie_id, status);
CREATE INDEX IF NOT EXISTS idx_quotes_tradie_created ON quotes(tradie_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_quotes_tradie_total ON quotes(tradie_id, total DESC);
CREATE INDEX IF NOT EXISTS idx_quotes_customer_name ON quotes(tradie_id, customer_name);

CREATE INDEX IF NOT EXISTS idx_job_requests_tradie ON job_requests(tradie_id);
CREATE INDEX IF NOT EXISTS idx_job_requests_tradie_status ON job_requests(tradie_id, status);
CREATE INDEX IF NOT EXISTS idx_job_requests_tradie_created ON job_requests(tradie_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_job_requests_name ON job_requests(tradie_id, name);

CREATE INDEX IF NOT EXISTS idx_feedback_created ON feedback(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_feedback_status ON feedback(status);
