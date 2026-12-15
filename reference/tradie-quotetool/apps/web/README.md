# Tradie-QuoteTool

A free quote calculator and job request tool for Australian tradies — plumbers, electricians, painters, carpenters, landscapers, cleaners, handymen, tilers, roofers and fencers.

A tradie sets up their business details and rates once, builds clear itemised estimates in minutes, and shares them as a link. Customers can also send job requests through the tradie's own public page. **The tool gives estimates only and takes no payments.**

## Folder map

```
apps/web/
├── docs/                  # ROUTES.md, EMBED.md, PLUGIN-PORT.md, TESTING.md
├── public/                # favicon
├── src/
│   ├── app/               # Next.js App Router pages + API routes
│   │   ├── page.tsx       # Home
│   │   ├── quick-estimate/# Public estimate calculator
│   │   ├── quotes/        # Quote list, builder, editor, sent page
│   │   ├── q/[code]/      # Public quote page (accept/decline)
│   │   ├── t/[slug]/      # Public tradie page + job request form
│   │   ├── job-requests/  # Inbox
│   │   ├── rate-items/    # Rate items editor
│   │   ├── setup/         # Business set-up wizard
│   │   ├── settings/      # Settings + embed code
│   │   ├── dashboard/     # Real-numbers dashboard
│   │   ├── browse/        # Hub page listing all sections
│   │   ├── about|faq|terms|privacy|contact|report-problem/
│   │   ├── admin/         # Feedback admin
│   │   ├── embed/         # Iframe-friendly calculator
│   │   ├── account/       # Sign in / sign up / sign out
│   │   ├── robots.ts, sitemap.ts, llms.txt/
│   │   └── api/           # Backend (see docs/ROUTES.md)
│   ├── components/        # SiteHeader, SiteFooter, Breadcrumbs, SuburbPicker, ui/
│   ├── lib/
│   │   ├── pricing.ts     # Job templates + quote maths (single source of truth)
│   │   ├── pricing.test.ts# Unit tests for the maths
│   │   ├── i18n/          # 11-language dictionaries + provider
│   │   ├── faq-data.ts    # FAQ content (page + JSON-LD share it)
│   │   ├── seo.ts         # Metadata + JSON-LD helpers
│   │   └── site.ts        # SITE_URL — the one canonical base URL
│   └── utils/             # useUpload
├── next.config.js         # iframe headers + crawler cache headers
└── vitest.config.ts       # test config (npm test)
```

## Database tables

PostgreSQL. All tables live in the `public` schema.

| Table | Fields |
|---|---|
| `user` | id, name, email, emailVerified, image, createdAt, updatedAt |
| `session` | id, userId, token, expiresAt, ipAddress, userAgent, createdAt, updatedAt |
| `account` | id, userId, accountId, providerId, accessToken, refreshToken, scope, idToken, password, issuer, createdAt, updatedAt |
| `verification` | id, identifier, value, expiresAt, createdAt, updatedAt |
| `tradies` | id, user_id, business_name, trade, trades, service_area_text, suburb, state_region, country, postcode, phone, email, show_phone, show_email, abn_text, logo_url, hourly_rate, call_out_fee, minimum_charge, materials_markup_percent, gst_registered, gst_percent, terms_note, page_slug, listing_url, created_at, updated_at |
| `rate_items` | id, tradie_id, name, unit, unit_price, trade, is_active, created_at |
| `quotes` | id, tradie_id, share_code, customer_name, customer_email, customer_phone, job_title, job_address_suburb, notes, line_items (jsonb), subtotal, gst_amount, total, valid_until, status, archived, discount_type, discount_value, responded_at, customer_response, viewed_at, created_at, updated_at |
| `job_requests` | id, tradie_id, name, email, phone, suburb, postcode, trade, description, preferred_time, photos (jsonb), status, notes, created_at |
| `feedback` | id, page_url, type, message, email, status, created_at |
| `audit_log` | id, actor, action, entity, entity_id, detail (jsonb), created_at |

Indexes exist for every filter and sort used by the app (tradie+status, tradie+archived, created_at, total, customer_name, and the feedback admin list).

## Environment variables and secrets

Names only — never commit real values. Set them in your hosting platform's secret settings or a local `.env` file.

| Name | What it is for |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string (required) |
| `NEXT_PUBLIC_SITE_URL` | Canonical base URL, e.g. `https://aussieplatform.app`. Falls back to `https://aussieplatform.app` if unset. Used for share links, canonicals, sitemap, robots, embed code |
| `AUTH_SECRET` / `BETTER_AUTH_SECRET` | Secret for signing auth sessions (required) |
| `AUTH_URL` / `BETTER_AUTH_URL` | Base URL for auth callbacks |
| `BETTER_AUTH_TRUSTED_ORIGINS` | Extra origins allowed for auth callbacks |
| `NEXT_PUBLIC_CREATE_APP_URL` | Platform-provided app URL (Anything hosting) |
| `NEXT_PUBLIC_CREATE_BASE_URL` | Platform integrations base URL (Anything hosting) |
| `ANYTHING_PROJECT_TOKEN` | Token for platform integration calls (Anything hosting) |
| `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` | Optional — powers the "Near me" suburb lookup |
| `STORAGE_BACKEND` | `anything` (hosted default) or `local` (self-hosted disk) |
| `STORAGE_LOCAL_DIR` | Where local-backend files are written (default `./uploads`) |
| `STORAGE_PUBLIC_BASE_URL` | Public base URL for local-backend file links |
| `SETUP_TOKEN` | One-time token the first admin supplies at `POST /api/admin/setup` |
| `APP_VERSION` | Shown by the `/api/health` endpoint (default `1.0.0`) |

### SITE_URL

`SITE_URL` is defined once in `apps/web/src/lib/site.ts`:

```ts
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://aussieplatform.app').replace(/\/$/, '');
```

Change `NEXT_PUBLIC_SITE_URL` when self-hosting and every canonical URL, share link, sitemap entry, robots host and embed snippet updates automatically.

## Run locally

```bash
# 1. Install dependencies
yarn install   # or npm install

# 2. Set environment variables (minimum: DATABASE_URL, AUTH_SECRET, AUTH_URL)
#    in apps/web/.env

# 3. Create the database tables
#    Run the SQL in docs/ROUTES.md appendix or your migration tool.

# 4. Start the dev server
yarn dev       # or npm run dev
# Open http://localhost:3000
```

## Build

```bash
yarn build     # or npm run build
yarn start     # serves the production build
```

## Tests

```bash
npm test       # runs the vitest suite (pricing maths, validation, pagination, routes)
```

## Moving to our own server

Step-by-step for a plain Linux VPS (Ubuntu/Debian) with Node and PostgreSQL.

### 1. Install the basics

```bash
sudo apt update
sudo apt install -y nodejs npm postgresql nginx
# Node 20+ recommended: check with node -v
```

### 2. Create the database

```bash
sudo -u postgres psql
```

```sql
CREATE DATABASE tradiequotetool;
CREATE USER tqt_app WITH ENCRYPTED PASSWORD 'choose-a-strong-password';
GRANT ALL PRIVILEGES ON DATABASE tradiequotetool TO tqt_app;
\c tradiequotetool
GRANT ALL ON SCHEMA public TO tqt_app;
\q
```

### 3. Import the database

Export from the current host (Anything/Neon):

```bash
pg_dump --no-owner --no-privileges -d "$DATABASE_URL" > dump.sql
```

Import on the VPS:

```bash
psql -h localhost -U tqt_app -d tradiequotetool < dump.sql
```

### 4. Deploy the app

```bash
git clone <your-repo> /var/www/tradiequotetool
cd /var/www/tradiequotetool/apps/web
npm install
```

Create `/var/www/tradiequotetool/apps/web/.env`:

```
DATABASE_URL=postgres://tqt_app:password@localhost:5432/tradiequotetool
NEXT_PUBLIC_SITE_URL=https://your-domain.example
AUTH_SECRET=<generate with: openssl rand -base64 32>
AUTH_URL=https://your-domain.example
NODE_ENV=production
```

Build and start (with a process manager):

```bash
npm run build
npm install -g pm2
pm2 start npm --name tqt -- start
pm2 save && pm2 startup
```

### 5. Reverse proxy with nginx

```nginx
server {
  listen 80;
  server_name your-domain.example;

  location / {
    proxy_pass http://127.0.0.1:3000;
    proxy_set_header Host $host;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
  }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/your-config /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
# Then add HTTPS: sudo apt install certbot python3-certbot-nginx && sudo certbot --nginx
```

### 6. Anything-only features and what to replace them with

| Anything-only feature | Where used | Replace with |
|---|---|---|
| `@neondatabase/serverless` driver (`src/app/api/utils/sql.ts`) | All DB access | Any Node Postgres driver — e.g. `pg` with the same tagged-template wrapper, or keep Neon's driver (works on any Postgres) |
| Platform auth (`better-auth` via `/api/auth/[...all]`) | Sign in/up | better-auth is self-hostable — keep it, just point `AUTH_URL` at your domain |
| `upload()` helper (`src/app/api/utils/upload.ts`) | Logo + job photos | Any S3-compatible storage (AWS S3, Cloudflare R2, MinIO) via presigned uploads |
| `NEXT_PUBLIC_CREATE_BASE_URL` integrations | None currently used by business logic | Remove if unused |
| Platform env injection | All env vars | Plain `.env` file as above |

Nothing else is platform-locked: the app is standard Next.js + PostgreSQL.

## Docs

- `docs/ROUTES.md` — every page and API route
- `docs/EMBED.md` — iframe embedding for host sites
- `docs/PLUGIN-PORT.md` — WordPress plugin port plan
- `docs/TESTING.md` — manual smoke tests before launch
