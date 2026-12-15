# ROUTES — Tradie-QuoteTool

Every page and API route, who can use it, and its inputs. Business logic lives in the API layer (`/api/*` + `/api/utils/*`), separate from screens.

## Pages

| Route | Purpose | Access | Inputs |
|---|---|---|---|
| `/` | Home — 3 steps + "Start a quote" | Public | — |
| `/browse` | Hub listing all main sections | Public | — |
| `/quick-estimate` | Estimate calculator; save needs sign-in | Public | trade, template id, line edits (client state) |
| `/setup` | Business set-up wizard (5 steps) | Signed-in | business name, trades, contact, area, rates, GST, terms, logo |
| `/dashboard` | Real totals: sent, accepted, average | Signed-in | — |
| `/quotes` | Quotes list: filters, search, sort, archive, duplicate, delete | Signed-in | `?status= &search= &sort=newest\|value\|az &page= &archived=1` |
| `/quotes/new` | Quote builder; pre-fills from `?request=` | Signed-in | `?request=<job request id>` (optional) |
| `/quotes/[id]` | Read-only quote preview | Signed-in | path: quote id |
| `/quotes/[id]/edit` | Edit lines, send, share, print | Signed-in | path: quote id |
| `/quotes/[id]/sent` | Post-send page with ready-to-paste message | Signed-in | path: quote id |
| `/q/[code]` | **Public** quote: accept/decline, print, noindex | Public (link) | path: share code |
| `/t/[slug]` | **Public** tradie page + job request form, noindex | Public | path: page slug |
| `/job-requests` | Inbox: filters, search, detail view, CSV export | Signed-in | `?status= &search= &page=` |
| `/rate-items` | Rate items editor | Signed-in | — |
| `/settings` | Settings: public link, embed code, listing link | Signed-in | — |
| `/embed` | Iframe-friendly calculator, noindex | Public | — |
| `/about`, `/faq`, `/terms`, `/privacy`, `/contact`, `/report-problem` | Info pages | Public | contact/report forms: type, message (≤1000), email (optional) |
| `/admin` | Feedback admin: mark done, CSV export | Signed-in | — |
| `/account/signin`, `/account/signup`, `/account/logout` | Auth | Public | email, password, name (signup) |
| `/robots.txt`, `/sitemap.xml`, `/llms.txt` | Crawler files | Public | — |

## API routes

| Route | Methods | Purpose | Access | Inputs |
|---|---|---|---|---|
| `/api/tradie` | GET, POST | Get / create / update the signed-in tradie profile | Signed-in | POST body: business_name (required), trades[], phone, email, suburb, postcode, state_region, service_area_text, show_phone, show_email, listing_url, abn_text, logo_url, hourly_rate, call_out_fee, minimum_charge, materials_markup_percent, gst_registered, gst_percent, terms_note |
| `/api/rate-items` | GET, POST, PATCH, DELETE | CRUD rate items | Signed-in | POST: name (required), unit, unit_price, trade. PATCH: id + fields. DELETE: `?id=` |
| `/api/quotes` | GET, POST | List quotes / create quote (server-side totals) | Signed-in | GET: `?status= &search= &sort= &page= &archived=`. POST: customer fields, job fields, line_items[], discount{type,value}, valid_until, status |
| `/api/quotes/[id]` | GET, PATCH, DELETE | Get / update (incl. `action:"duplicate"`, archived, discount) / delete | Signed-in (owner) | path: id; PATCH body: any quote field or `action` |
| `/api/public/quote/[code]` | GET | Public quote lookup; marks sent→viewed; reports expiry | Public | path: share code |
| `/api/public/quote/[code]/respond` | POST | Accept/decline with timestamp + comment | Public (rate-limited) | body: decision (accepted/declined), comment (optional) |
| `/api/public/tradie/[slug]` | GET | Public tradie page data | Public | path: slug |
| `/api/public/job-requests/[slug]` | POST | Job request submission (honeypot, rate limit 5/day, profanity filter) | Public | body: name (req), phone or email (req), description (req ≤1000), suburb, postcode, trade, preferred_time, photos[] (≤3), website (honeypot, must be empty) |
| `/api/public/embed-rates` | GET | Neutral rate settings for the embed | Public | — |
| `/api/job-requests` | GET, PATCH | Inbox list (filters, search, pagination, newCount) / update status or notes | Signed-in | GET: `?status= &search= &page=`. PATCH: id + status/notes |
| `/api/job-requests/[id]` | GET | Single job request (quote pre-fill) | Signed-in (owner) | path: id |
| `/api/job-requests/export` | GET | CSV export of all job requests | Signed-in | — |
| `/api/stats` | GET | Real dashboard totals | Signed-in | — |
| `/api/feedback` | POST | Report a problem / suggest an idea (honeypot, rate limit, ≤1000 chars) | Public | body: message (req), type (problem/idea), email (optional), page_url, website (honeypot) |
| `/api/admin/feedback` | GET, PATCH | Feedback list / mark done | Signed-in | PATCH: id, status |
| `/api/admin/feedback/export` | GET | Feedback CSV | Signed-in | — |
| `/api/health` | GET | Health check: `{ ok, version, database, time }` | Public | — |
| `/api/files/[...path]` | GET | Serves files uploaded via the local storage backend | Public | path: file name |
| `/api/admin/setup` | GET, POST | Admin role check / one-time first-admin claim (SETUP_TOKEN) or promote by email | Signed-in | POST body: token (first time) or email (after) |
| `/api/admin/stats` | GET | Real counts + recent audit log | Admin | — |
| `/api/admin/content` | GET, PATCH, DELETE | List/search/edit/hide/delete any content type; every action audited | Admin | GET: `?type= &search= &page=`. PATCH: `{ type, id, ...fields }`. DELETE: `?type= &id=` |
| `/api/admin/export/[type]` | GET | CSV export per content type | Admin | path: quotes\|tradies\|job_requests\|feedback |
| `/api/admin/feedback` | GET, PATCH | Feedback list / mark done | Admin | PATCH: id, status |
| `/api/admin/feedback/export` | GET | Feedback CSV | Admin | — |
| `/api/auth/[...all]`, `/api/auth/token`, `/api/auth/expo-web-success` | — | better-auth handlers (shipped, do not modify) | Mixed | — |
| `/api/upload` | POST | File upload (logo, photos) | Signed-in | multipart form-data |
| `/api/session` | GET | Session check | Signed-in | — |

## Shared logic

- `src/lib/pricing.ts` — job templates + the one quote calculation (tested in `pricing.test.ts`)
- `src/app/api/utils/validate.ts` — input cleaning, email check, rate limiter, profanity filter
- `src/app/api/utils/auth.ts` — session helpers
- `src/lib/seo.ts` — metadata + JSON-LD helpers
- `src/lib/site.ts` — `SITE_URL`, the one canonical base URL
