# PLUGIN-PORT — turning Tradie-QuoteTool into a WordPress plugin

A practical plan to ship the tool as a WordPress plugin: one shortcode (plus a
Gutenberg block) that renders the embed tool, REST routes that mirror the
existing API, custom tables for the data, and a Settings page. Plain steps, no
real secrets.

---

## 1. Plugin folder layout

```
tradie-quotetool/
├── tradie-quotetool.php        # Plugin header + bootstrap + shortcode registration
├── uninstall.php               # Drops custom tables + deletes options
├── includes/
│   ├── class-rest.php          # All REST routes (one class)
│   ├── class-settings.php      # Admin Settings page (options API)
│   ├── class-admin.php         # Admin list screens (feedback, requests, quotes)
│   ├── class-audit.php         # Audit log writer
│   ├── class-storage.php       # File uploads (wp_upload_dir based)
│   ├── helpers.php             # Validation, rate limit, profanity, quote maths
│   └── schema.php              # dbDelta() table creation + migrations
├── assets/
│   ├── front.js                # The embed calculator bundle (copied from /embed)
│   ├── front.css
│   ├── admin.js                # Admin screens JS
│   └── admin.css
├── block/
│   └── quote-tool-block/       # Gutenberg block (registerBlockType + PHP render)
│       ├── block.json
│       ├── index.js
│       └── render.php
└── languages/                  # .po/.mo translations (reuse the 11 dictionaries)
```

---

## 2. Shortcode + Gutenberg block

### Shortcode

```php
// In tradie-quotetool.php
add_shortcode('tradie_quote_tool', 'tqt_render_tool');
function tqt_render_tool($atts) {
    $atts = shortcode_atts([
        'trade'  => '',   // optional: preselect a trade, e.g. plumber
        'height' => '900',
    ], $atts, 'tradie_quote_tool');

    wp_enqueue_script('tqt-front');
    wp_enqueue_style('tqt-front');

    ob_start(); ?>
    <div class="tqt-embed"
         data-trade="<?php echo esc_attr($atts['trade']); ?>"
         data-api="<?php echo esc_url(rest_url('tqt/v1')); ?>"
         data-nonce="<?php echo esc_attr(wp_create_nonce('wp_rest')); ?>"
         style="min-height:<?php echo intval($atts['height']); ?>px">
      <noscript>Please enable JavaScript to use the estimate tool.</noscript>
    </div>
    <?php return ob_get_clean();
}
```

Usage: `[tradie_quote_tool]` or `[tradie_quote_tool trade="plumber" height="700"]`.

### Gutenberg block idea

A dynamic block `tradie-quotetool/quote-tool`:

- `block.json` — name, title "Quote estimate tool", category "widgets", attributes: `trade` (string), `height` (number).
- `index.js` — `registerBlockType` with an InspectorControl (SelectControl for trade, RangeControl for height) and a placeholder preview in the editor.
- `render.php` — server-side render that outputs the same markup as the shortcode (one source of truth: both call `tqt_render_tool()`).

---

## 3. REST route mapping

Namespace `tqt/v1`. Every route mirrors a route in `docs/ROUTES.md`.
`permission_callback` enforces the same access level as the app.

| App API route | WordPress REST route | Method | Permission callback |
|---|---|---|---|
| `/api/tradie` (GET) | `tqt/v1/me` | GET | `is_user_logged_in()` |
| `/api/tradie` (POST) | `tqt/v1/me` | POST/PUT | `is_user_logged_in()` |
| `/api/rate-items` | `tqt/v1/rate-items`, `tqt/v1/rate-items/(?P<id>\d+)` | GET, POST, PATCH, DELETE | `is_user_logged_in()` + owner check |
| `/api/quotes` (GET) | `tqt/v1/quotes` | GET | `is_user_logged_in()` (filtered by owner) |
| `/api/quotes` (POST) | `tqt/v1/quotes` | POST | `is_user_logged_in()` |
| `/api/quotes/[id]` | `tqt/v1/quotes/(?P<id>\d+)` | GET, PATCH, DELETE | owner or `current_user_can('manage_options')` |
| `/api/public/quote/[code]` | `tqt/v1/public/quote/(?P<code>[a-z0-9]+)` | GET | `__return_true` (public) |
| `/api/public/quote/[code]/respond` | `tqt/v1/public/quote/(?P<code>[a-z0-9]+)/respond` | POST | `__return_true` + rate limit |
| `/api/public/tradie/[slug]` | `tqt/v1/public/tradie/(?P<slug>[a-z0-9-]+)` | GET | `__return_true` |
| `/api/public/job-requests/[slug]` | `tqt/v1/public/job-request/(?P<slug>[a-z0-9-]+)` | POST | `__return_true` + honeypot + rate limit |
| `/api/public/embed-rates` | `tqt/v1/public/embed-rates` | GET | `__return_true` |
| `/api/job-requests` | `tqt/v1/job-requests` | GET, PATCH | `is_user_logged_in()` |
| `/api/job-requests/export` | `tqt/v1/job-requests/export` | GET | `is_user_logged_in()` |
| `/api/stats` | `tqt/v1/stats` | GET | `is_user_logged_in()` |
| `/api/feedback` | `tqt/v1/feedback` | POST | `__return_true` + honeypot + rate limit |
| `/api/admin/*` | `tqt/v1/admin/...` | GET, PATCH, DELETE | `current_user_can('manage_options')` |
| `/api/health` | not needed | — | WordPress has its own health checks |

Skeleton:

```php
// includes/class-rest.php
add_action('rest_api_init', function () {
    register_rest_route('tqt/v1', '/quotes', [
        'methods'  => 'GET',
        'callback' => 'tqt_quotes_list',
        'permission_callback' => 'is_user_logged_in',
        'args' => [
            'status'  => ['sanitize_callback' => 'sanitize_key'],
            'search'  => ['sanitize_callback' => 'sanitize_text_field'],
            'page'    => ['sanitize_callback' => 'absint'],
        ],
    ]);
    register_rest_route('tqt/v1', '/public/job-request/(?P<slug>[a-z0-9-]+)', [
        'methods'  => 'POST',
        'callback' => 'tqt_job_request_create',
        'permission_callback' => '__return_true',
    ]);
    // ... one register_rest_route per row in the table above
});
```

---

## 4. Data tables

Quotes, rate items, job requests, feedback and the audit log become **custom
tables** (high-volume and relational). Tradie profiles could alternatively be a
custom post type, but custom tables keep parity with the app and make the port
mechanical.

```php
// includes/schema.php — run on activation
function tqt_create_tables() {
    global $wpdb;
    $charset = $wpdb->get_charset_collate();
    $p = $wpdb->prefix;

    require_once ABSPATH . 'wp-admin/includes/upgrade.php';

    dbDelta("CREATE TABLE {$p}tqt_tradies (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        wp_user_id BIGINT UNSIGNED NOT NULL,
        business_name VARCHAR(191) NOT NULL,
        trade VARCHAR(40) NOT NULL DEFAULT 'handyman',
        trades TEXT NULL,
        service_area_text TEXT NULL,
        suburb VARCHAR(80) NULL,
        state_region VARCHAR(80) NULL,
        country VARCHAR(60) NOT NULL DEFAULT 'Australia',
        postcode VARCHAR(10) NULL,
        phone VARCHAR(30) NULL,
        email VARCHAR(200) NULL,
        show_phone TINYINT(1) NOT NULL DEFAULT 1,
        show_email TINYINT(1) NOT NULL DEFAULT 1,
        abn_text VARCHAR(40) NULL,
        logo_url TEXT NULL,
        hourly_rate DECIMAL(10,2) NOT NULL DEFAULT 80,
        call_out_fee DECIMAL(10,2) NOT NULL DEFAULT 0,
        minimum_charge DECIMAL(10,2) NOT NULL DEFAULT 0,
        materials_markup_percent DECIMAL(5,2) NOT NULL DEFAULT 15,
        gst_registered TINYINT(1) NOT NULL DEFAULT 0,
        gst_percent DECIMAL(5,2) NOT NULL DEFAULT 10,
        terms_note TEXT NULL,
        page_slug VARCHAR(191) NULL,
        listing_url TEXT NULL,
        created_at DATETIME NOT NULL,
        updated_at DATETIME NOT NULL,
        PRIMARY KEY (id),
        UNIQUE KEY page_slug (page_slug),
        KEY wp_user_id (wp_user_id)
    ) $charset;");

    dbDelta("CREATE TABLE {$p}tqt_rate_items (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        tradie_id BIGINT UNSIGNED NOT NULL,
        name VARCHAR(191) NOT NULL,
        unit VARCHAR(30) NOT NULL DEFAULT 'hour',
        unit_price DECIMAL(10,2) NOT NULL DEFAULT 0,
        trade VARCHAR(40) NULL,
        is_active TINYINT(1) NOT NULL DEFAULT 1,
        created_at DATETIME NOT NULL,
        PRIMARY KEY (id),
        KEY tradie_id (tradie_id)
    ) $charset;");

    dbDelta("CREATE TABLE {$p}tqt_quotes (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        tradie_id BIGINT UNSIGNED NOT NULL,
        share_code VARCHAR(20) NOT NULL,
        customer_name VARCHAR(120) NULL,
        customer_email VARCHAR(200) NULL,
        customer_phone VARCHAR(30) NULL,
        job_title VARCHAR(200) NULL,
        job_address_suburb VARCHAR(120) NULL,
        notes TEXT NULL,
        line_items JSON NULL,
        subtotal DECIMAL(12,2) NOT NULL DEFAULT 0,
        gst_amount DECIMAL(12,2) NOT NULL DEFAULT 0,
        total DECIMAL(12,2) NOT NULL DEFAULT 0,
        valid_until DATE NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'draft',
        archived TINYINT(1) NOT NULL DEFAULT 0,
        discount_type VARCHAR(10) NULL,
        discount_value DECIMAL(10,2) NOT NULL DEFAULT 0,
        responded_at DATETIME NULL,
        customer_response TEXT NULL,
        viewed_at DATETIME NULL,
        created_at DATETIME NOT NULL,
        updated_at DATETIME NOT NULL,
        PRIMARY KEY (id),
        UNIQUE KEY share_code (share_code),
        KEY tradie_status (tradie_id, status),
        KEY tradie_created (tradie_id, created_at)
    ) $charset;");

    dbDelta("CREATE TABLE {$p}tqt_job_requests (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        tradie_id BIGINT UNSIGNED NOT NULL,
        name VARCHAR(120) NOT NULL,
        email VARCHAR(200) NULL,
        phone VARCHAR(30) NULL,
        suburb VARCHAR(80) NULL,
        postcode VARCHAR(10) NULL,
        trade VARCHAR(40) NULL,
        description TEXT NULL,
        preferred_time VARCHAR(120) NULL,
        photos JSON NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'new',
        notes TEXT NULL,
        created_at DATETIME NOT NULL,
        PRIMARY KEY (id),
        KEY tradie_status (tradie_id, status)
    ) $charset;");

    dbDelta("CREATE TABLE {$p}tqt_feedback (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        page_url VARCHAR(255) NULL,
        type VARCHAR(10) NOT NULL DEFAULT 'problem',
        message TEXT NOT NULL,
        email VARCHAR(200) NULL,
        status VARCHAR(10) NOT NULL DEFAULT 'new',
        created_at DATETIME NOT NULL,
        PRIMARY KEY (id),
        KEY status (status)
    ) $charset;");

    dbDelta("CREATE TABLE {$p}tqt_audit_log (
        id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
        actor BIGINT UNSIGNED NULL,
        action VARCHAR(40) NOT NULL,
        entity VARCHAR(30) NULL,
        entity_id VARCHAR(30) NULL,
        detail JSON NULL,
        created_at DATETIME NOT NULL,
        PRIMARY KEY (id),
        KEY created_at (created_at)
    ) $charset;");
}
register_activation_hook(__FILE__, 'tqt_create_tables');
```

**Custom post types (optional alternative):** if you want quotes or requests to
appear natively in the WP admin UI, register `tqt_quote` and `tqt_job_request`
CPTs with `publicly_queryable => false` and store line items in post meta. The
custom tables above are still recommended for the public-facing maths.

---

## 5. Settings page (option names)

One admin Settings page (Settings → QuoteTool) using the Settings API. All
option names prefixed `tqt_`:

| Option name | Field | Default |
|---|---|---|
| `tqt_site_url` | Canonical base URL for share links | `home_url()` |
| `tqt_default_country` | Default country for new tradies | `Australia` |
| `tqt_default_hourly_rate` | Fallback hourly rate | `80` |
| `tqt_default_call_out_fee` | Fallback call-out fee | `0` |
| `tqt_default_markup_percent` | Fallback materials markup | `15` |
| `tqt_default_gst_percent` | GST percent | `10` |
| `tqt_default_terms_note` | Default terms text | the plain default |
| `tqt_rate_limit_per_day` | Public form submissions per IP/day | `5` |
| `tqt_profanity_filter` | On/off | `on` |
| `tqt_admin_email` | Where flagged-content notifications go | `admin_email` |

```php
// includes/class-settings.php (sketch)
register_setting('tqt_settings_group', 'tqt_site_url', ['type' => 'string', 'sanitize_callback' => 'esc_url_raw']);
register_setting('tqt_settings_group', 'tqt_rate_limit_per_day', ['type' => 'integer', 'default' => 5]);
// ... one add_settings_field per row, one add_menu_page under Settings.
```

**First admin:** in WordPress the plugin admin screens are guarded by
`current_user_can('manage_options')`, so any WP administrator is automatically a
tool admin — no one-time setup token needed. Document this difference in the
plugin README.

---

## 6. Enqueuing the front-end bundle

```php
add_action('wp_enqueue_scripts', function () {
    wp_register_script('tqt-front', plugins_url('assets/front.js', __FILE__), [], TQT_VERSION, true);
    wp_register_style('tqt-front', plugins_url('assets/front.css', __FILE__), [], TQT_VERSION);
});
```

The bundle is the existing `/embed` page compiled as a standalone IIFE:

- copy the logic of `apps/web/src/app/embed/page.tsx` into a plain JS entry
- build with esbuild: `esbuild front.jsx --bundle --format=iife --outfile=assets/front.js`
- it mounts onto any `.tqt-embed` div, reads `data-api` + `data-nonce`, and posts
  the same window messages (`tradie-quotetool-height`, `tradie-quotetool-estimate`)

---

## 7. Browser-only code that can be copied unchanged

These modules have no server or platform dependencies — copy as-is:

| File | What it does |
|---|---|
| `src/lib/pricing.ts` | Job templates + the entire quote maths (single source of truth) |
| `src/lib/pricing.test.ts` | Its unit tests (run with vitest) |
| `src/lib/i18n/dictionaries.ts` | All 11 language dictionaries |
| `src/lib/faq-data.ts` | FAQ content (page + JSON-LD share it) |
| `src/components/SuburbPicker.tsx` | Typed suburb/postcode picker + Near me + voice fill (swap the geocode fetch for a WP option) |
| `src/components/Breadcrumbs.tsx` | Breadcrumbs + JSON-LD (swap `next/link` for plain `<a>`) |
| Embed page logic (`src/app/embed/page.tsx`) | The calculator UI and its postMessage events |
| `src/app/api/utils/validate.ts` | cleanStr/cleanNum/isEmail/profanity — port 1:1 to PHP, or keep as JS in the front bundle |
| Print styles in `global.css` | The `@media print` block for the public quote page |

**Must be rewritten for WordPress:** anything touching `next/headers`, the
better-auth session, the `sql` tagged template, and the Anything upload
endpoint — all have direct equivalents in the mapping above.

---

## 8. Test checklist for the plugin

1. Activate on a clean WP install — tables created, no errors in debug.log.
2. `[tradie_quote_tool]` renders the calculator on a page and a post.
3. Block inserts via the block editor and renders on the front end.
4. Estimate maths match the web app exactly (same inputs → same total, to the cent).
5. Public job request: honeypot blocks bots, rate limit blocks the 6th same-IP submission per day, rude words are masked and flagged.
6. Signed-in tradie can create a quote; the share link opens the public quote page.
7. Accept/Decline on the public page records the choice and timestamp.
8. Non-admins cannot call any `tqt/v1/admin/...` route (403).
9. Every admin action appears in the audit log with user and time.
10. Settings page saves and respects `tqt_rate_limit_per_day` and `tqt_profanity_filter`.
11. Uninstall removes all `tqt_` tables and options.
12. Deactivate/reactivate does not duplicate tables or lose data.
