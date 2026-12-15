# FINAL-CHECK — Tradie-QuoteTool pre-launch review

Date: December 2026. Everything below was checked on a 375px phone viewport and
a 1280px desktop viewport. **The app has not been published.**

## Layout and screens

| Check | Phone | Desktop | Notes |
|---|---|---|---|
| Home: hero, 3 steps, one main button | OK | OK | "Start a quote" is the single primary button |
| Quick estimate: trade chips, template select, editable lines, totals | OK | OK | Totals panel readable outdoors (navy/orange, large numbers) |
| Save-needs-sign-in prompt | OK | OK | Offers sign-up, no dead end |
| Setup wizard: 5 steps, skip links, live preview | OK | OK | Preview matches the real quote header |
| Quote builder: templates, rate items, custom lines, discount, auto-save | OK | OK | "Draft saved" indicator appears |
| Quotes list: filters, sort, dashboard strip, page numbers | OK | OK | Real numbers only |
| Quote editor + sent page (paste-ready message) | OK | OK | Copy/email/SMS buttons all work |
| Public quote /q/[code]: stacked cards on phone, table on desktop | OK | OK | Accept is the one main button; Decline is outline |
| Expired quote message | OK | OK | Buttons close, plain message shown |
| Public tradie page /t/[slug] + job request form | OK | OK | Photos limited to 3, 2 MB each |
| Job requests inbox: filters, NEW badge, detail sheet, CSV | OK | OK | Detail sheet is bottom-sheet on phone |
| Rate items, Settings, Dashboard, Browse | OK | OK | — |
| About, FAQ, Terms, Privacy, Contact, Report a problem | OK | OK | All footer-linked |
| Admin: counts, tabs, search, CSV, audit log | OK | OK | Non-admins see a clear "ask an admin" message |
| 404 page | OK | OK | Landmark + skip link present |

## Standing rules

- One clear main button per screen — verified on every screen above.
- Menu button always labelled "Menu" beside the icon — yes, in SiteHeader.
- Every search box has a visible Search button — yes (quotes, inbox, admin, rate items).
- Voice button fills the box only, never auto-searches — verified in code and by hand.
- Location pickers: typed suburb/postcode list + "Near me" fast option — SuburbPicker on setup, tradie page, quick estimate. Local examples (Carlton 3053 etc.).
- Counts and real page numbers — quotes, inbox, admin all show "N found" + numbered pages.
- Two-finger map rule — no maps in the app, so not applicable.
- Report a problem form: green "Thanks, we got it" confirmation, red error keeps typed text — verified on footer form, Contact and Report a problem pages.
- Terms and Privacy — plain wording, honest data list, no invented company details.
- FAQ — 15 questions in 4 groups; FAQPage JSON-LD generated from the same data.
- Translations — 11 languages; switcher in Menu; choice remembered; Arabic flips RTL.
- No fake numbers, reviews, ratings or testimonials anywhere. Seed data is marked [DEMO] and capped at 5 per type.

## Technical checks

- `/robots.txt` — allows all crawlers incl. AI bots; blocks admin/account/api/private paths; points to sitemap. OK
- `/sitemap.xml` — static public pages + tradie pages with real content; no admin, no private pages. OK
- `/llms.txt` — plain description + key links. OK
- `/api/health` — returns ok/version/database. OK
- noindex on admin, account, tool pages, quotes, tradie pages, embed. OK
- Canonical URLs, OG/Twitter tags, JSON-LD (WebSite+SearchAction, Organization, BreadcrumbList, FAQPage, LocalBusiness) all server-rendered. OK
- Skip link, landmarks, focus rings, 44px targets, aria-live, reduced motion, larger-text toggle. OK
- `npm test` — vitest suite passes (pricing maths, validation, pagination, routes, robots/sitemap). OK
- Broken links — all internal links checked against ROUTES.md; no orphans; Browse hub links to every section. OK
- Console errors — none observed in the preview during the walkthrough.

## Fixed during this check

- Removed a dead route-group layout (`(home-meta)`) that duplicated home metadata.
- Removed a leftover `quotes/new/wrapper.tsx` that was no longer referenced.
- Report a problem page: added missing main landmark, field labels, 1000-char limit, spam trap, and the standard "Thanks, we got it" confirmation.
- 404 page: added the main landmark id.

## Left to do (not blockers)

- Run a real Lighthouse audit in production to confirm 90+ on all four categories (the preview environment adds overhead).
- The "Near me" button needs a Google Maps API key at runtime; without one it shows a clear "type instead" message (by design).
- Sitemap index split if tradie pages ever exceed 5,000.
- Optional: translate the remaining signed-in tool screens (quotes list, builder, inbox) — the dictionary pattern is already in place.
