<?php
/**
 * Tiny acceptance test runner. No Composer, no WordPress required.
 *
 * Run from the plugin folder:
 *   cd apd-sites && php tests/run.php
 */

$apd_sites  = dirname(__DIR__);              // .../apd-sites
$repo_root  = dirname($apd_sites);           // repo root
$src_dir    = $apd_sites . '/src';
$templates  = $apd_sites . '/templates';
$fixtures   = $apd_sites . '/tests/fixtures';
$work_dir   = $apd_sites . '/tests/tmp';

/*
 * Minimal WordPress stubs so the real reference core (reference/zz-apd-core.php)
 * can be loaded without WordPress. Only the symbols it touches at include time
 * are needed.
 */
if (!defined('ABSPATH')) {
    define('ABSPATH', $repo_root . '/');
}
if (!defined('WP_CONTENT_DIR')) {
    define('WP_CONTENT_DIR', $work_dir . '/wp-content');
}
if (!function_exists('add_action')) {
    function add_action($hook, $callback = null, $priority = 10, $args = 1)
    {
        return true;
    }
}
if (!function_exists('add_filter')) {
    function add_filter($hook, $callback = null, $priority = 10, $args = 1)
    {
        return true;
    }
}
if (!function_exists('apply_filters')) {
    function apply_filters($hook, $value = null, ...$args)
    {
        return $value;
    }
}
if (!function_exists('do_action')) {
    function do_action($hook, ...$args)
    {
        return null;
    }
}
if (!function_exists('add_shortcode')) {
    function add_shortcode($tag, $callback = null)
    {
        return true;
    }
}

/*
 * A few more stubs, so the quote tool's WordPress layer can be exercised
 * without WordPress. Only the symbols the tool touches are needed.
 */
if (!function_exists('esc_html')) {
    function esc_html($text)
    {
        return htmlspecialchars((string) $text, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    }
}
if (!function_exists('esc_attr')) {
    function esc_attr($text)
    {
        return htmlspecialchars((string) $text, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    }
}
if (!function_exists('esc_url')) {
    function esc_url($url)
    {
        return (string) $url;
    }
}
if (!function_exists('shortcode_atts')) {
    function shortcode_atts($pairs, $atts, $shortcode = '')
    {
        $atts = (array) $atts;
        $out  = array();
        foreach ((array) $pairs as $key => $default) {
            $out[$key] = array_key_exists($key, $atts) ? $atts[$key] : $default;
        }
        return $out;
    }
}
if (!function_exists('wp_enqueue_script')) {
    function wp_enqueue_script(...$args)
    {
        return true;
    }
}
if (!function_exists('wp_enqueue_style')) {
    function wp_enqueue_style(...$args)
    {
        return true;
    }
}
if (!function_exists('wp_register_script')) {
    function wp_register_script(...$args)
    {
        return true;
    }
}
if (!function_exists('wp_register_style')) {
    function wp_register_style(...$args)
    {
        return true;
    }
}
if (!function_exists('content_url')) {
    function content_url($path = '')
    {
        return 'http://example.com/wp-content/' . ltrim((string) $path, '/');
    }
}
if (!function_exists('set_url_scheme')) {
    function set_url_scheme($url, $scheme = null)
    {
        if ('https' === $scheme) {
            return (string) preg_replace('#^http://#', 'https://', (string) $url);
        }
        return (string) $url;
    }
}
if (!function_exists('rest_url')) {
    function rest_url($path = '')
    {
        return 'https://example.com/wp-json/' . ltrim((string) $path, '/');
    }
}
if (!function_exists('wp_create_nonce')) {
    function wp_create_nonce($action = -1)
    {
        return 'testnonce';
    }
}

require_once $src_dir . '/trade-families.php';
require_once $src_dir . '/sanitise.php';
require_once $src_dir . '/validate.php';
require_once $src_dir . '/render.php';
require_once $src_dir . '/routing.php';
require_once $src_dir . '/trial.php';
require_once $src_dir . '/clicksites.php';
require_once $src_dir . '/writer.php';
require_once $src_dir . '/importer.php';
require_once $repo_root . '/reference/zz-apd-core.php';

// The tradie quote tool (ported module). It stays off unless the switch is set,
// but loading the files lets the pure-PHP parts be tested.
require_once $src_dir . '/quotetool-pricing.php';
require_once $src_dir . '/quotetool-validate.php';
require_once $apd_sites . '/wp/quotetool.php';
require_once $apd_sites . '/wp/quotetool-rest.php';
require_once $apd_sites . '/wp/quotetool-pages.php';
require_once $apd_sites . '/wp/quotetool-embed.php';

$GLOBALS['apd_pass'] = 0;
$GLOBALS['apd_fail'] = 0;

function t_ok($condition, string $message): void
{
    if ($condition) {
        $GLOBALS['apd_pass']++;
        echo "  PASS  {$message}\n";
    } else {
        $GLOBALS['apd_fail']++;
        echo "  FAIL  {$message}\n";
    }
}

function t_eq($expected, $actual, string $message): void
{
    t_ok(
        $expected === $actual,
        $message . ($expected === $actual ? '' : ' (expected ' . var_export($expected, true) . ', got ' . var_export($actual, true) . ')')
    );
}

function rrmdir(string $dir): void
{
    if (!is_dir($dir)) {
        return;
    }
    $items = scandir($dir);
    foreach ($items as $item) {
        if ('.' === $item || '..' === $item) {
            continue;
        }
        $path = $dir . '/' . $item;
        if (is_dir($path)) {
            rrmdir($path);
        } else {
            @unlink($path);
        }
    }
    @rmdir($dir);
}

function copydir(string $src, string $dst): void
{
    if (!is_dir($dst)) {
        @mkdir($dst, 0775, true);
    }
    $items = scandir($src);
    foreach ($items as $item) {
        if ('.' === $item || '..' === $item) {
            continue;
        }
        $s = $src . '/' . $item;
        $d = $dst . '/' . $item;
        if (is_dir($s)) {
            copydir($s, $d);
        } else {
            copy($s, $d);
        }
    }
}

echo "APD Sites acceptance tests\n";
echo str_repeat('-', 60) . "\n";

/* ------------------------------------------------------------------ *
 * 1. Importer
 * ------------------------------------------------------------------ */
echo "\nImporter\n";
$fixture    = $fixtures . '/clicksites-sample';
$import_out = $work_dir . '/example-import';
rrmdir($import_out);

$report = apd_site_import_clicksites($fixture, $import_out, array(
    'id'     => 'example-import',
    'name'   => 'Example Import',
    'trades' => array('*'),
));

$imported_html = is_file($import_out . '/template.html') ? (string) file_get_contents($import_out . '/template.html') : '';
$imported_css  = is_file($import_out . '/style.css') ? (string) file_get_contents($import_out . '/style.css') : '';

t_ok(false === stripos($imported_html, '<script'), 'importer removes <script> tags');
t_ok(false === stripos($imported_html, 'onclick'), 'importer removes onclick attributes');
t_ok(false === stripos($imported_html, 'onload'), 'importer removes other on* attributes');
t_ok(false === stripos($imported_html, 'javascript:'), 'importer removes javascript: URLs');
t_ok(false === stripos($imported_html, '<iframe'), 'importer removes external iframes');
t_ok(false === stripos($imported_html, 'google-analytics'), 'importer removes tracking pixels');
t_ok(false === stripos($imported_html, 'external.example.com'), 'importer removes off-site forms');
t_ok(false === stripos($imported_css, '@import'), 'importer strips @import rules');
t_ok(in_array('slogan', $report['placeholders']['unknown'], true), 'importer reports unknown placeholders (slogan)');
t_ok(in_array('images/hero.jpg', $report['images'], true), 'importer copies local images into the template');
t_ok(count($report['removed']) > 0, 'importer reports what it removed');
$imported_meta = json_decode((string) file_get_contents($import_out . '/meta.json'), true);
t_ok(is_array($imported_meta) && false === $imported_meta['example'], 'imported template meta.json has example:false');

/* ------------------------------------------------------------------ *
 * 2. Trade families
 * ------------------------------------------------------------------ */
echo "\nTrade families\n";
$family_map = apd_site_trade_family_map();
$missing    = array();
foreach (array_keys(apd_trades()) as $slug) {
    if (!isset($family_map[$slug])) {
        $missing[] = $slug;
    }
}
t_ok(!$missing, 'every apd_trades() slug maps to a family' . ($missing ? ': ' . implode(', ', $missing) : ''));

$counts = array();
foreach (apd_site_families() as $def) {
    foreach ($def['trades'] as $trade) {
        $counts[$trade] = isset($counts[$trade]) ? $counts[$trade] + 1 : 1;
    }
}
$dupes = array();
foreach ($counts as $trade => $count) {
    if ($count > 1) {
        $dupes[] = $trade;
    }
}
t_ok(!$dupes, 'each trade belongs to exactly one family' . ($dupes ? ': ' . implode(', ', $dupes) : ''));
t_eq('build', apd_site_trade_family('plumber'), 'plumber is in the build family');
t_eq('pets', apd_site_trade_family('dog-walking'), 'dog-walking is in the pets family');

/* ------------------------------------------------------------------ *
 * 3. Gallery
 * ------------------------------------------------------------------ */
echo "\nGallery\n";
$gallery      = apd_site_gallery($templates, array('plumber'));
$gallery_keys = array_keys($gallery);
t_eq(4, count($gallery), 'gallery lists the plumbing template plus the 3 Example layouts for a plumber');
t_eq('plumbing-a', $gallery_keys[0], 'the trade specific template sorts before the Example layouts');
$example_count = 0;
foreach ($gallery as $meta) {
    if (!empty($meta['example'])) {
        $example_count++;
    }
}
t_eq(3, $example_count, 'the 3 Example layouts are marked example:true');

$gallery_tmp = $work_dir . '/gallery';
rrmdir($gallery_tmp);
@mkdir($gallery_tmp, 0775, true);
foreach (array('example-classic', 'example-services', 'example-gallery') as $tid) {
    copydir($templates . '/' . $tid, $gallery_tmp . '/' . $tid);
}
@mkdir($gallery_tmp . '/plumber-special', 0775, true);
file_put_contents(
    $gallery_tmp . '/plumber-special/meta.json',
    json_encode(array('id' => 'plumber-special', 'name' => 'Plumber special', 'example' => false, 'trades' => array('plumber'), 'fields' => array()))
);
file_put_contents($gallery_tmp . '/plumber-special/template.html', '<p>{{name}}</p>');

$sorted      = apd_site_gallery($gallery_tmp, array('plumber'));
$sorted_keys = array_keys($sorted);
t_eq('plumber-special', $sorted_keys[0], 'a trades:["plumber"] template sorts before the Example layouts');

/* ------------------------------------------------------------------ *
 * 4. Renderer and validator
 * ------------------------------------------------------------------ */
echo "\nRenderer and validator\n";
$classic_meta = apd_site_load_meta($templates, 'example-classic');
$render_data  = array(
    'name'        => '<b>Bob</b>',
    'phone'       => '0400 000 000',
    'description' => 'Friendly & reliable',
    'services'    => array(array('title' => 'Blocked drains')),
);
$rendered = apd_site_render($templates, 'example-classic', $render_data);
t_ok(false !== strpos($rendered, '&lt;b&gt;Bob&lt;/b&gt;'), 'renderer escapes HTML in owner text');
t_ok(false === strpos($rendered, '<b>Bob</b>'), 'renderer never outputs raw owner HTML');
t_ok(false !== strpos($rendered, 'Friendly &amp; reliable'), 'renderer escapes ampersands');

$errors = apd_site_validate($classic_meta['fields'], array());
t_ok(isset($errors['name']) && isset($errors['phone']), 'missing required fields fail validation');
$valid = apd_site_validate($classic_meta['fields'], array('name' => 'Bob', 'phone' => '0400 000 000'));
t_eq(0, count($valid), 'valid data passes validation');
$too_long = apd_site_validate($classic_meta['fields'], array('name' => str_repeat('a', 200), 'phone' => '1'));
t_ok(isset($too_long['name']), 'fields longer than max fail validation');

/* ------------------------------------------------------------------ *
 * 5. Indexing and route gating
 * ------------------------------------------------------------------ */
echo "\nIndexing and route gating\n";
$doc  = apd_site_render_document($templates, 'example-classic', array('name' => 'Bob'), array('indexing' => false));
$head = substr($doc, 0, (int) strpos($doc, '</head>'));
t_ok(false !== strpos($head, 'noindex'), 'with indexing off the rendered head contains noindex');

$doc_index = apd_site_render_document($templates, 'example-classic', array('name' => 'Bob'), array('indexing' => true));
$head_index = substr($doc_index, 0, (int) strpos($doc_index, '</head>'));
t_ok(false !== strpos($head_index, 'index,follow'), 'with indexing on the rendered head allows indexing');

t_eq(404, apd_site_route_status('/site/1-my-plumbing/', false, false), 'with APD_SITES_ON off a non-admin gets 404');
t_eq(200, apd_site_route_status('/site/1-my-plumbing/', true, false), 'admins can still test routes when off');
t_eq(200, apd_site_route_status('/site/1-my-plumbing/', false, true), 'the route runs when the switch is on');
t_eq(404, apd_site_route_status('/some/other/path/', false, true), 'unrelated paths are not handled');

/* ------------------------------------------------------------------ *
 * 6. Real ClickSites designs
 * ------------------------------------------------------------------ */
echo "\nReal ClickSites designs\n";
$real_templates = array(
    'cleaning-a'   => 'cleaning',
    'cleaning-b'   => 'cleaning',
    'electrical-a' => 'electrical',
    'plumbing-a'   => 'plumbing',
);
foreach ($real_templates as $tid => $family) {
    $meta = apd_site_load_meta($templates, $tid);
    if (!is_array($meta)) {
        t_ok(false, $tid . ': meta.json loads');
        continue;
    }
    t_ok(true, $tid . ': meta.json loads');
    t_eq(false, $meta['example'] ?? null, $tid . ': meta.json has example:false');
    t_eq($family, (string) ($meta['family'] ?? ''), $tid . ': meta family is ' . $family);

    $thumb = (string) ($meta['thumbnail'] ?? '');
    t_ok('' !== $thumb && is_file($templates . '/' . $tid . '/' . $thumb), $tid . ': thumbnail file exists');

    $html = apd_site_template_html($templates, $tid);
    t_ok(is_string($html) && '' !== $html, $tid . ': template.html exists');
    $html = (string) $html;
    t_ok(false === stripos($html, '<script'), $tid . ': no <script> left');
    t_ok(false === stripos($html, 'clicksite'), $tid . ': no ClickSites branding left');
    t_ok(false === stripos($html, '__NEXT_DATA__'), $tid . ': no __NEXT_DATA__ left');
    t_ok(false === stripos($html, 'onclick'), $tid . ': no onclick attributes left');
    t_ok(false === stripos($html, 'javascript:'), $tid . ': no javascript: URLs left');
    t_ok(false === stripos($html, 'google-analytics'), $tid . ': no analytics left');
    t_ok(false !== strpos($html, '{{business_name}}'), $tid . ': business_name placeholder present');
    t_ok(false !== strpos($html, '{{phone}}'), $tid . ': phone placeholder present');
    t_ok(false !== strpos($html, '{{#each services}}'), $tid . ': services block present');
    t_ok(false !== strpos($html, '{{#each testimonials}}'), $tid . ': testimonials block present (hidden until real)');
    t_ok(0 === preg_match('/\b\d+\s*%/', $html), $tid . ': no made-up percentage claims');
    t_ok(
        0 === preg_match('/\b(?:years?\s+(?:of\s+)?experience|award[- ]winning|established|satisfaction guaranteed)\b/i', $html),
        $tid . ': no made-up awards or experience claims'
    );

    // The four real exports must still resolve their trades from the design family.
    $expected = apd_site_design_family_trades($family);
    t_eq($expected, $meta['trades'] ?? array(), $tid . ': trades come from the ' . $family . ' family');
}

/* ------------------------------------------------------------------ *
 * 7. Importer on a Next.js export
 * ------------------------------------------------------------------ */
echo "\nImporter (Next.js)\n";
$nd_fixture = $fixtures . '/nextjs-sample';
$nd_out     = $work_dir . '/nextjs-import';
rrmdir($nd_out);
$report_nd = apd_site_import_clicksites($nd_fixture, $nd_out, array(
    'id'     => 'nextjs-import',
    'name'   => 'Next.js Import',
    'family' => 'cleaning',
));
t_eq('nextjs', $report_nd['mode'] ?? '', 'a Next.js export is rebuilt from __NEXT_DATA__');

$nd_html = is_file($nd_out . '/template.html') ? (string) file_get_contents($nd_out . '/template.html') : '';
t_ok(false === stripos($nd_html, '<script'), 'rebuilt template has no scripts');
t_ok(false === stripos($nd_html, 'clicksite'), 'rebuilt template has no ClickSites branding');
t_ok(false !== strpos($nd_html, '{{business_name}}'), 'rebuilt template keeps the business_name placeholder');
t_ok(false !== strpos($nd_html, '{{#each services}}'), 'rebuilt template keeps the services block');

$nd_meta = json_decode((string) file_get_contents($nd_out . '/meta.json'), true);
t_ok(is_array($nd_meta) && false === ($nd_meta['example'] ?? null), 'rebuilt meta.json has example:false');
t_eq('cleaning', (string) ($nd_meta['family'] ?? ''), 'rebuilt meta.json keeps the family');
t_eq(apd_site_design_family_trades('cleaning'), $nd_meta['trades'] ?? array(), 'rebuilt meta.json resolves the family trades');

$removed_blob = strtolower(implode(' | ', $report_nd['removed']));
t_ok(false !== strpos($removed_blob, 'testimonial'), 'importer drops the demo testimonials (no fake reviews)');
t_ok(false !== strpos($removed_blob, 'claim'), 'importer reports the made-up claims it removed');

// If a real export is on disk, its payload must parse too.
$real_src = $repo_root . '/import/cleaning-a/index.html';
if (is_file($real_src)) {
    $nd_real = apd_site_cs_next_data((string) file_get_contents($real_src));
    t_ok(is_array($nd_real) && !empty($nd_real['content']), 'a real ClickSites export parses from __NEXT_DATA__ (cleaning-a)');
} else {
    echo "  NOTE  import/cleaning-a not on disk, skipped the real-export parse check\n";
}

/* ------------------------------------------------------------------ *
 * 8. Rendering with missing fields
 * ------------------------------------------------------------------ */
echo "\nRendering with missing fields\n";
$empty_rendered = apd_site_render($templates, 'cleaning-a', array());
t_ok(false === strpos($empty_rendered, '{{'), 'no unrendered placeholders when every field is missing');
t_ok(false === stripos($empty_rendered, '<script'), 'missing data never introduces a script');
t_ok(false !== strpos($empty_rendered, 'Call '), 'the phone call link still renders');

$partial = apd_site_render($templates, 'cleaning-a', array('business_name' => 'Bob', 'phone' => '0400 000 000'));
t_ok(false !== strpos($partial, 'Bob'), 'partial data renders the business name');
t_ok(false !== strpos($partial, 'apd-logo-text'), 'with no logo the business name is shown as a text logo');
t_ok(false === strpos($partial, 'src="{{logo}}"'), 'no logo image is output when the logo is missing');
$with_logo = apd_site_render($templates, 'cleaning-a', array('business_name' => 'Bob', 'phone' => '0400 000 000', 'logo' => 'https://example.com/logo.webp'));
t_ok(false !== strpos($with_logo, 'https://example.com/logo.webp'), 'a logo URL still renders as an image');
t_ok(false === strpos($with_logo, 'apd-logo-text'), 'the text logo is hidden when a logo image is present');
$else_html = apd_site_render_blocks('{{#if logo}}IMG{{else}}TEXT {{business_name}}{{/if}}', array('business_name' => 'Bob'));
t_eq('TEXT Bob', $else_html, '{{else}} renders the fallback when the flag is empty');
t_ok(false === strpos($partial, 'apd-card'), 'no service cards render when services are empty');
t_ok(false === strpos($partial, 'apd-testimonials'), 'the testimonials section stays hidden with no real reviews');

$stock_merged = apd_site_stock_merge(
    array(
        'hero_image' => 'images/hero.webp',
        'gallery'    => array(array('image' => 'images/g1.webp', 'caption' => '')),
    ),
    array(),
    '/base'
);
t_eq('/base/images/hero.webp', $stock_merged['hero_image'], 'the stock hero image fills an empty slot');
t_eq('/base/images/g1.webp', $stock_merged['gallery'][0]['image'], 'the stock gallery gets the base URL prefix');

/* ------------------------------------------------------------------ *
 * 9. Owner access
 * ------------------------------------------------------------------ */
echo "\nOwner access\n";
t_ok(apd_site_can_manage(5, 5, false), 'the listing owner can manage their own site');
t_ok(!apd_site_can_manage(5, 7, false), 'another logged-in user cannot manage the site');
t_ok(!apd_site_can_manage(5, 0, false), 'a logged-out visitor cannot manage the site');
t_ok(apd_site_can_manage(5, 0, true), 'an admin can manage any site');

$owner_route = apd_site_match_route('/my-site/12/');
t_ok(
    is_array($owner_route) && 'owner' === $owner_route['route'] && 12 === $owner_route['listing_id'],
    '/my-site/<listing-id>/ matches the owner route'
);
$live_route = apd_site_match_route('/site/bob-plumbing/');
t_ok(
    is_array($live_route) && 'live' === $live_route['route'] && 'bob-plumbing' === $live_route['slug'],
    '/site/<slug>/ matches the live route'
);

/* ------------------------------------------------------------------ *
 * 10. The no-AI writer
 * ------------------------------------------------------------------ */
echo "\nWriter (no-AI) for every family\n";
$writer_trades = array(
    'build'   => 'electrician',
    'outdoor' => 'gardener',
    'home'    => 'cleaner',
    'auto'    => 'mechanic',
    'repair'  => 'appliance-repair',
    'pets'    => 'dog-walking',
    'pro'     => 'tutor',
);
foreach ($writer_trades as $family => $trade) {
    $ctx  = array(
        'business_name' => 'Northside ' . $trade,
        'trade'         => $trade,
        'suburb'        => 'Parramatta',
        'state'         => 'NSW',
        'service_area'  => 'Parramatta',
        'services'      => array(array('title' => 'General work')),
    );
    $copy = apd_site_write_copy($ctx);
    $ok   = '' !== trim((string) ($copy['hero_heading'] ?? ''))
        && '' !== trim((string) ($copy['hero_sub'] ?? ''))
        && '' !== trim((string) ($copy['about'] ?? ''))
        && '' !== trim((string) ($copy['cta_text'] ?? ''));
    t_ok($ok, $family . ': the writer fills every text field');
    t_ok('' !== trim((string) ($copy['services'][0]['text'] ?? '')), $family . ': each service gets its own short line');
    $blob = implode(' ', array(
        (string) ($copy['hero_heading'] ?? ''),
        (string) ($copy['hero_sub'] ?? ''),
        (string) ($copy['about'] ?? ''),
        (string) ($copy['services'][0]['text'] ?? ''),
    ));
    t_ok(false === strpos($blob, '{'), $family . ': no unfilled {placeholders} remain');
    t_ok(0 === preg_match('/\b\d+\s*%/', $blob), $family . ': no made-up percentage claims');
}

$copy_a = apd_site_write_copy(array('business_name' => 'Alpha Cleaning', 'trade' => 'cleaner', 'suburb' => 'Ryde'));
$copy_b = apd_site_write_copy(array('business_name' => 'Zeta Cleaning', 'trade' => 'cleaner', 'suburb' => 'Ryde'));
t_ok(
    $copy_a['about'] !== $copy_b['about'] || $copy_a['hero_heading'] !== $copy_b['hero_heading'],
    'different businesses get different wording'
);

$ai_ctx = array(
    'business_name' => 'Fallback Co',
    'trade'         => 'plumber',
    'suburb'        => 'Bondi',
    'services'      => array(array('title' => 'Blocked drains')),
);
t_ok(!apd_sites_ai_enabled(), 'the AI writer is disabled while APD_SITES_AI is off');
t_ok(null === apd_sites_ai_write($ai_ctx), 'the AI writer returns null when no key is available');
t_eq(apd_site_write_copy($ai_ctx), apd_sites_write_copy($ai_ctx), 'apd_sites_write_copy falls back to the no-AI writer');

/* ------------------------------------------------------------------ *
 * 11. Trial and publish
 * ------------------------------------------------------------------ */
echo "\nTrial and publish\n";
t_eq('Free 14-day trial, then A$9/month or A$49/year (GST included)', apd_site_plan_text(), 'the plan text matches the offer');
t_eq(14, apd_site_trial_days(), 'the free trial is 14 days');

$pub = apd_site_publish_fields('2026-01-01 09:00:00');
t_eq('pending', $pub['status'], 'publishing sends the site to the review queue');
t_eq('2026-01-01 09:00:00', $pub['trial_start'], 'publishing stores the trial start time');

$start = '2026-01-01 09:00:00';
$t0    = (int) strtotime($start);
t_eq(14, apd_site_trial_days_left($start, $t0), 'a fresh trial has 14 days left');
t_eq(1, apd_site_trial_days_left($start, $t0 + 13 * DAY_IN_SECONDS), 'the last trial day still shows 1 day left');
t_eq(0, apd_site_trial_days_left($start, $t0 + 14 * DAY_IN_SECONDS), 'an ended trial shows 0 days left');

t_eq('review', apd_site_trial_state('pending', $start, $t0, false), 'a pending site reads as in review');
t_eq('trial', apd_site_trial_state('live', $start, $t0, false), 'an approved site during its trial reads as trial');
t_eq('expired', apd_site_trial_state('live', $start, $t0 + 15 * DAY_IN_SECONDS, false), 'an ended trial with billing off reads as expired');
t_eq('live', apd_site_trial_state('live', $start, $t0 + 15 * DAY_IN_SECONDS, true), 'with billing on an ended trial stays live');
t_eq('rejected', apd_site_trial_state('rejected', $start, $t0, false), 'a rejected site reads as rejected');

t_ok(!apd_site_billing_required(true, false), 'with billing off nothing is ever billing-required');
t_ok(apd_site_billing_required(true, true), 'with billing on the filter decides');
t_ok(!apd_site_billing_required(false, true), 'with billing on and an empty filter, nothing is required');

/* ------------------------------------------------------------------ *
 * 12. Sample design preview data
 * ------------------------------------------------------------------ */
echo "\nSample design preview\n";
$sample_meta = array(
    'id'    => 'demo-trade',
    'name'  => 'Residential and Commercial Painting',
    'stock' => array(
        'hero_image'  => 'images/hero.webp',
        'about_image' => 'images/about.webp',
        'gallery'     => array(array('image' => 'images/g1.webp', 'caption' => '')),
        'services'    => array(array('title' => 'Interior Painting Perfection', 'text' => 'Smooth, even coats.', 'image' => 'images/s1.webp')),
        'why_us'      => array(array('title' => 'Careful prep', 'text' => 'We protect your rooms.', 'image' => 'images/w1.webp')),
    ),
);
$sample = apd_site_sample_data($sample_meta);
t_eq('Residential and Commercial Painting', $sample['business_name'], 'sample data uses the template name');
t_eq('1300 000 000', $sample['phone'], 'sample data uses a clearly fake phone number');
t_eq('hello@example.com', $sample['email'], 'sample data uses a reserved example email');
t_eq('Interior Painting Perfection', $sample['services'][0]['title'], 'sample data keeps stock service titles');
t_eq('', $sample['services'][0]['image'], 'sample service images stay empty for stock_merge');
t_ok(empty($sample['testimonials']), 'sample data has no testimonials');
$sample_merged = apd_site_stock_merge($sample_meta['stock'], $sample, 'https://example.com/templates/demo-trade');
t_eq('https://example.com/templates/demo-trade/images/hero.webp', $sample_merged['hero_image'], 'sample hero image uses the public assets prefix');
t_eq('https://example.com/templates/demo-trade/images/s1.webp', $sample_merged['services'][0]['image'], 'sample service image uses the public assets prefix');
t_eq('https://example.com/templates/demo-trade/images/g1.webp', $sample_merged['gallery'][0]['image'], 'sample gallery uses the public assets prefix');

foreach (array('painting-a', 'carpenter-a', 'cleaning-a') as $tid) {
    $meta = apd_site_load_meta($templates, $tid);
    if (!is_array($meta)) {
        t_ok(false, $tid . ': sample preview meta loads');
        continue;
    }
    $data = apd_site_stock_merge(
        (isset($meta['stock']) && is_array($meta['stock'])) ? $meta['stock'] : array(),
        apd_site_sample_data($meta),
        'https://assets.example/templates/' . $tid
    );
    $doc = apd_site_render_document($templates, $tid, $data, array(
        'title'    => 'Preview: ' . (string) ($meta['name'] ?? $tid),
        'indexing' => false,
        'header'   => '<div class="apd-sample-bar">Preview: ' . apd_site_escape((string) ($meta['name'] ?? $tid)) . '</div>',
    ));
    $head = substr($doc, 0, (int) strpos($doc, '</head>'));
    t_ok(false !== strpos($head, 'noindex'), $tid . ': sample document is noindex');
    t_ok(false !== strpos($doc, 'apd-sample-bar'), $tid . ': sample document includes the preview bar');
    t_ok(false !== strpos($doc, apd_site_escape((string) ($meta['name'] ?? $tid))), $tid . ': sample document includes the template name');
    t_ok(false !== strpos($doc, 'https://assets.example/templates/' . $tid . '/'), $tid . ': sample document uses prefixed stock image URLs');
    t_ok(false === strpos($doc, 'pagead2.googlesyndication'), $tid . ': sample document has no AdSense');
    t_ok(false === strpos($doc, 'zz-amz-help'), $tid . ': sample document has no Amazon box');
    t_ok(false === strpos($doc, 'buymeacoffee'), $tid . ': sample document has no BMC link');
    t_ok(false === strpos($doc, '{{'), $tid . ': sample document has no leftover placeholders');
}

$header_doc = apd_site_render_document($templates, 'example-classic', array('name' => 'Bob'), array(
    'indexing' => false,
    'header'   => '<div class="apd-sample-bar">Preview: Test</div>',
));
t_ok(
    false !== strpos($header_doc, "<body>\n<div class=\"apd-sample-bar\">Preview: Test</div>"),
    'render_document prefixes the optional header inside the body'
);

/* ------------------------------------------------------------------ *
 * 13. Tradie quote tool
 * ------------------------------------------------------------------ */
echo "\nTradie quote tool\n";

// Off until the owner switches it on.
t_ok(!apd_tqt_enabled(), 'the quote tool is off by default');
t_eq('tqt/v1', apd_tqt_rest_namespace(), 'the REST namespace is tqt/v1');

// Trades, units and states (US first).
t_eq(10, count(apd_tqt_trades()), 'ten trades are offered');
$tqt_states = apd_tqt_states();
t_eq(51, count($tqt_states), 'the 50 states and DC are listed');
t_eq('AL', $tqt_states[0], 'the states start at AL');
t_ok(in_array('DC', $tqt_states, true), 'the District of Columbia is listed');
t_ok(in_array('square foot', apd_tqt_units(), true), 'the square foot is a unit');
t_ok(in_array('foot', apd_tqt_units(), true), 'the foot is a unit');

// Country settings: US first, others follow.
t_eq(6, count(apd_tqt_countries()), 'six countries are configured');
t_eq('United States', apd_tqt_countries_list()[0], 'the United States is first');
t_eq('US$', apd_tqt_country('United States')['currency'], 'the US shows dollars');
t_eq('Sales tax', apd_tqt_country('United States')['tax_label'], 'the US tax label is Sales tax');
t_eq('£', apd_tqt_country('United Kingdom')['currency'], 'the UK shows pounds');
t_eq('US$', apd_tqt_country('nope')['currency'], 'an unknown country falls back to the US');

// Templates: every id unique, every trade covered, every input complete.
$tqt_templates = apd_tqt_job_templates();
t_eq(23, count($tqt_templates), '23 job templates are offered');

$tqt_ids     = array();
$tqt_trades  = array_column(apd_tqt_trades(), 'id');
$tqt_covered = array();
$tqt_keys_ok = true;
foreach ($tqt_templates as $tpl) {
    $tqt_ids[]                  = $tpl['id'];
    $tqt_covered[$tpl['trade']] = true;
    if (!isset($tpl['id'], $tpl['trade'], $tpl['name'], $tpl['summary'], $tpl['inputs'])
        || !in_array($tpl['trade'], $tqt_trades, true)
        || !is_array($tpl['inputs']) || !$tpl['inputs']) {
        $tqt_keys_ok = false;
    }
    foreach ($tpl['inputs'] as $inp) {
        if (!isset($inp['key'], $inp['label'], $inp['unit'], $inp['default'])) {
            $tqt_keys_ok = false;
        }
    }
}
t_eq(count($tqt_templates), count(array_unique($tqt_ids)), 'every template id is unique');
t_ok($tqt_keys_ok, 'every template has id, trade, name, summary and complete inputs');

$tqt_missing = array();
foreach ($tqt_trades as $tid) {
    if (empty($tqt_covered[$tid])) {
        $tqt_missing[] = $tid;
    }
}
t_eq(array(), $tqt_missing, 'every trade has at least one template');

$tqt_resolve_ok = true;
foreach ($tqt_ids as $tid) {
    $t = apd_tqt_template($tid);
    if (!is_array($t) || $t['id'] !== $tid) {
        $tqt_resolve_ok = false;
    }
}
t_ok($tqt_resolve_ok, 'every template id resolves back to its template');
t_ok(null === apd_tqt_template('nope'), 'an unknown template id returns null');
t_eq(3, count(apd_tqt_templates_for_trade('plumber')), 'a plumber has three templates');

// Inputs fill in the defaults.
t_eq(
    array('hours' => 1.0, 'taps' => 1.0, 'tap_cost' => 60.0),
    apd_tqt_template_inputs('plumb-tap'),
    'template inputs fill in the defaults'
);
t_eq(array(), apd_tqt_template_inputs('nope'), 'unknown template inputs are empty');

// Rounding and money (US dollars first).
t_eq(12.34, apd_tqt_round2(12.344), 'money rounds to the cent');
t_eq(12.35, apd_tqt_round2(12.346), 'money rounds up past half a cent');
t_eq('US$149.00', apd_tqt_money(149), 'money is shown in US dollars');
t_eq('US$1200.00', apd_tqt_money('US$1,200'), 'a formatted string still reads as a number');
t_eq(1200.0, apd_tqt_to_num('US$1,200'), 'the number reader strips the symbol and comma');
t_eq(7, apd_tqt_to_num(null, 7), 'the number reader falls back when there is nothing');

// One line's money: quantity x price, plus markup, less a discount.
t_eq(100.0, apd_tqt_line_amount(array('quantity' => 2, 'unit_price' => 50)), 'a line is quantity times price');
t_eq(69.0, apd_tqt_line_amount(array('quantity' => 1, 'unit_price' => 60, 'apply_markup' => true), 15), 'a material line carries the markup');
t_eq(90.0, apd_tqt_line_amount(array('quantity' => 2, 'unit_price' => 50, 'discount' => 10)), 'a line discount comes off');

// A full quote: the same inputs give the same total, to the cent.
$tqt_rates = array(
    'hourly_rate'              => 80,
    'call_out_fee'             => 0,
    'minimum_charge'           => 0,
    'materials_markup_percent' => 15,
    'gst_registered'           => false,
    'gst_percent'              => 10,
);

$tqt_lines = apd_tqt_build_lines('plumb-tap', array(), $tqt_rates);
t_eq(2, count($tqt_lines), 'a tap replacement builds two lines');

$tqt_totals = apd_tqt_compute_totals($tqt_lines, $tqt_rates, null);
t_eq(80.0, $tqt_totals['labour'], 'labour is one hour at the hourly rate');
t_eq(69.0, $tqt_totals['materials'], 'the material line carries the 15% markup');
t_eq(149.0, $tqt_totals['subtotal'], 'the subtotal adds up');
t_eq(0.0, $tqt_totals['gst_amount'], 'no sales tax is added when the business is not registered');
t_eq(149.0, $tqt_totals['total'], 'with no sales tax the total is the subtotal');

$tqt_again = apd_tqt_compute_totals(apd_tqt_build_lines('plumb-tap', array(), $tqt_rates), $tqt_rates, null);
t_eq($tqt_totals['total'], $tqt_again['total'], 'the same inputs give the same total, to the cent');

// Sales tax is plain information: added only when the tradie marks it.
$tqt_tax_rates                   = $tqt_rates;
$tqt_tax_rates['gst_registered'] = true;
$tqt_tax = apd_tqt_compute_totals($tqt_lines, $tqt_tax_rates, null);
t_eq(14.9, $tqt_tax['gst_amount'], 'sales tax is 10% when the tradie marks it as applying');
t_eq(163.9, $tqt_tax['total'], 'the total adds the sales tax on top');

// A call-out fee, a minimum charge and a discount all move the subtotal.
$tqt_fee_rates                 = $tqt_rates;
$tqt_fee_rates['call_out_fee'] = 30;
t_eq(179.0, apd_tqt_compute_totals($tqt_lines, $tqt_fee_rates, null)['subtotal'], 'the call-out fee is added');

$tqt_min_rates                   = $tqt_rates;
$tqt_min_rates['minimum_charge'] = 200;
$tqt_min = apd_tqt_compute_totals($tqt_lines, $tqt_min_rates, null);
t_eq(200.0, $tqt_min['subtotal'], 'the minimum charge tops up a small job');
t_ok($tqt_min['minimum_applied'], 'the minimum charge is flagged as applied');

$tqt_disc = apd_tqt_compute_totals($tqt_lines, $tqt_rates, array('type' => 'amount', 'value' => 49));
t_eq(49.0, $tqt_disc['quote_discount'], 'an amount discount comes off the subtotal');
t_eq(100.0, $tqt_disc['subtotal'], 'the discounted subtotal is correct');

$tqt_pct = apd_tqt_compute_totals($tqt_lines, $tqt_rates, array('type' => 'percent', 'value' => 10));
t_eq(14.9, $tqt_pct['quote_discount'], 'a percent discount is a share of the subtotal');
t_eq(134.1, $tqt_pct['subtotal'], 'the percent discount reduces the subtotal');

// Small validation helpers.
t_eq('hi', apd_tqt_clean_str('  hi  '), 'whitespace is trimmed');
t_eq(null, apd_tqt_clean_str(''), 'an empty string becomes null');
t_eq(null, apd_tqt_clean_str(array()), 'an array is never a string');
t_eq('xxxxx', apd_tqt_clean_str(str_repeat('x', 10), 5), 'text is cut to the maximum length');
t_eq(1200.0, apd_tqt_clean_num('1,200'), 'a number string is cleaned');
t_eq(5, apd_tqt_clean_num('abc', 5), 'a non-number falls back');
t_ok(apd_tqt_is_email('sam@example.com'), 'a plain email passes');
t_ok(!apd_tqt_is_email('sam@example'), 'an email without a dot fails');
t_eq('fix-the-leaking-tap', apd_tqt_slugify('Fix the Leaking Tap!'), 'a slug is lower case with dashes');

$tqt_share_code = apd_tqt_random_code(8);
t_ok(8 === strlen($tqt_share_code), 'a share code is the length asked for');
t_ok(1 === preg_match('/^[abcdefghjkmnpqrstuvwxyz23456789]+$/', $tqt_share_code), 'a share code skips look-alike characters');

// A gentle per-IP rate limit.
$tqt_hits = array();
t_ok(apd_tqt_rate_allow($tqt_hits, 'ip', 2, 1000, 86400), 'the first hit is allowed');
t_ok(apd_tqt_rate_allow($tqt_hits, 'ip', 2, 1000, 86400), 'the second hit is allowed');
t_ok(!apd_tqt_rate_allow($tqt_hits, 'ip', 2, 1000, 86400), 'the third hit is over the limit');
t_ok(apd_tqt_rate_allow($tqt_hits, 'ip', 2, 1000 + 86400 + 1, 86400), 'a new day allows again');
t_ok(!apd_tqt_rate_allow($tqt_hits, 'ip', 0, 1000, 86400), 'a zero limit blocks everything');

// The honeypot and the rude-word filter.
t_ok(apd_tqt_honeypot_ok(''), 'an empty honeypot field passes');
t_ok(apd_tqt_honeypot_ok('   '), 'whitespace in the honeypot still passes');
t_ok(!apd_tqt_honeypot_ok('bot'), 'a filled honeypot fails');
t_ok(apd_tqt_contains_profanity('you are a bastard'), 'a rude word is found');
t_ok(!apd_tqt_contains_profanity('a classy job well done'), 'clean text passes');
t_eq('a ******* job', apd_tqt_mask_profanity('a bastard job'), 'a rude word is masked, same length');
t_ok(apd_tqt_is_rude_search('shit'), 'a rude search is flagged');

// Settings: defaults, sanitising and the off-by-default switch.
$tqt_defaults = apd_tqt_default_settings();
t_eq('United States', $tqt_defaults['tqt_default_country'], 'the default country is the United States');
t_eq(0, $tqt_defaults['tqt_default_gst_percent'], 'the default sales tax rate is zero');
t_eq(5, $tqt_defaults['tqt_rate_limit_per_day'], 'the default public submission limit is five a day');
t_eq(0, apd_tqt_sanitise_option('tqt_profanity_filter', ''), 'an unticked filter saves as zero');
t_eq(1, apd_tqt_sanitise_option('tqt_profanity_filter', '1'), 'a ticked filter saves as one');

// Tables and the dbDelta schema.
$tqt_tables = apd_tqt_table_names();
t_eq(6, count($tqt_tables), 'the module adds six tables');
t_eq('tqt_quotes', $tqt_tables['quotes'], 'table names carry the tqt_ prefix');

$tqt_schema    = apd_tqt_schema_sql('wp_', 'DEFAULT CHARACTER SET utf8mb4');
t_eq(6, count($tqt_schema), 'the schema creates six tables');
$tqt_schema_ok = true;
foreach ($tqt_schema as $sql) {
    if (false === strpos($sql, 'CREATE TABLE wp_tqt_') || false === strpos($sql, 'PRIMARY KEY  (id)')) {
        $tqt_schema_ok = false;
    }
}
t_ok($tqt_schema_ok, 'every table has a primary key and the wp_ prefix');

// Every REST route names real callbacks, and the admin routes are locked down.
$tqt_routes    = apd_tqt_rest_map();
t_ok(count($tqt_routes) > 0, 'the route table is not empty');
$tqt_routes_ok = true;
$tqt_admin_ok  = true;
foreach ($tqt_routes as $r) {
    if (empty($r['route']) || '/' !== $r['route'][0] || empty($r['callback']) || empty($r['permission'])) {
        $tqt_routes_ok = false;
    }
    if (!function_exists($r['permission']) || !function_exists($r['callback'])) {
        $tqt_routes_ok = false;
    }
    if (0 === strpos($r['route'], '/admin/') && 'apd_tqt_perm_admin' !== $r['permission']) {
        $tqt_admin_ok = false;
    }
}
t_ok($tqt_routes_ok, 'every route starts with a slash and names real callbacks');
t_ok($tqt_admin_ok, 'every admin route needs manage_options');
t_ok(apd_tqt_perm_public(), 'a public route is open');
t_ok(!apd_tqt_perm_admin(), 'an admin route needs manage_options');

// The public quote page at /q/<code>/ is matched and never indexed.
t_eq('abc12345', apd_tqt_quote_code_from_path('/q/abc12345/'), 'a quote code is read from the path');
t_eq('abc12345', apd_tqt_quote_code_from_path('/q/abc12345'), 'a quote code works without the trailing slash');
t_eq('ab12cd34', apd_tqt_quote_code_from_path('/q/AB12CD34/'), 'a quote code is lower-cased');
t_eq('', apd_tqt_quote_code_from_path('/q/abc/'), 'a too-short code is not a quote');
t_eq('', apd_tqt_quote_code_from_path('/quote/abc12345/'), 'a different path is not a quote');
t_eq('', apd_tqt_quote_code_from_path('/'), 'the home page is not a quote');

$tqt_nf = apd_tqt_quote_not_found_body();
t_ok(false !== strpos($tqt_nf, 'Quote not found'), 'a missing quote says so kindly');
t_ok(false !== strpos($tqt_nf, 'href="/"'), 'the missing-quote page links home');

$tqt_quote_row = array(
    'share_code'         => 'abc12345',
    'status'             => 'sent',
    'customer_name'      => 'Sam',
    'job_title'          => 'Fix a leaky tap',
    'job_address_suburb' => 'Springfield IL',
    'subtotal'           => 149,
    'gst_amount'         => 0,
    'total'              => 149,
    'valid_until'        => '2027-01-13',
    'line_items'         => json_encode(array(
        array('label' => 'Labour', 'quantity' => 1, 'unit' => 'hour', 'unit_price' => 80, 'kind' => 'labour'),
    )),
);
$tqt_quote_body = apd_tqt_quote_page_body($tqt_quote_row, array('business_name' => 'Ace Plumbing', 'materials_markup_percent' => 15, 'country' => 'United States'));
t_ok(false !== strpos($tqt_quote_body, 'Ace Plumbing'), 'the quote shows the business name');
t_ok(false !== strpos($tqt_quote_body, 'US$149.00'), 'the quote shows the total in dollars');
t_ok(false !== strpos($tqt_quote_body, 'Accept this quote'), 'the quote offers an accept button');
t_ok(false !== strpos($tqt_quote_body, apd_tqt_estimate_only_line()), 'the quote carries the estimate-only line');
t_ok(false !== strpos($tqt_quote_body, apd_tqt_gst_note('United States')), 'the quote carries the plain sales-tax note');

// The shortcode and the block both render the same light embed.
$tqt_short = apd_tqt_render_tool(array('trade' => 'plumber', 'height' => 600));
t_ok(false !== strpos($tqt_short, 'class="tqt-embed"'), 'the shortcode renders the embed container');
t_ok(false !== strpos($tqt_short, 'data-trade="plumber"'), 'the shortcode passes a valid trade through');
t_ok(false !== strpos($tqt_short, '<noscript>'), 'the embed has a no-JavaScript fallback');
t_ok(false !== strpos($tqt_short, 'min-height:600px'), 'the shortcode honours the height');
t_ok(false !== strpos(apd_tqt_render_tool(array('trade' => 'wizard')), 'data-trade=""'), 'an unknown trade is dropped');
t_ok(false !== strpos(apd_tqt_render_block(array('trade' => 'electrician', 'height' => 700)), 'data-trade="electrician"'), 'the block renders the same embed');

// The bundles are served from a public folder, never from mu-plugins.
$tqt_asset = apd_tqt_assets_url('front.js');
t_eq(
    'https://example.com/wp-content/apd-sites-assets/quotetool/front.js',
    $tqt_asset,
    'the front bundle is served from wp-content/apd-sites-assets/quotetool/'
);
t_ok(false === strpos($tqt_asset, 'mu-plugins'), 'the bundle URL never points at mu-plugins');
t_ok(false === strpos($tqt_asset, '/apd-sites/apd-sites/'), 'the bundle URL is not doubled');
t_eq(
    'https://example.com/wp-content/apd-sites-assets/quotetool/front.css',
    apd_tqt_assets_url('front.css'),
    'the stylesheet is served from the public folder too'
);

rrmdir(apd_tqt_public_assets_dir());
t_eq(4, apd_tqt_sync_public_assets(), 'the sync copies the four bundles');
t_ok(is_file(apd_tqt_public_assets_dir() . '/front.js'), 'front.js is published to the public folder');
t_ok(is_file(apd_tqt_public_assets_dir() . '/block.js'), 'block.js is published to the public folder');
t_ok(is_file(apd_tqt_public_assets_dir() . '/admin.css'), 'admin.css is published to the public folder');
t_ok(is_file(apd_tqt_public_assets_dir() . '/.htaccess'), 'the public folder denies PHP execution');

// A public page slug is generated from the business name.
t_eq('ace-plumbing', apd_tqt_unique_page_slug('Ace Plumbing'), 'a slug is built from the business name');
t_eq('bob-sons-plumbing', apd_tqt_unique_page_slug('Bob & Sons Plumbing!'), 'punctuation is dropped from the slug');
t_ok(0 === strpos(apd_tqt_unique_page_slug('!!!'), 'tradie-'), 'a name with no usable letters still gets a slug');
t_ok(strlen(apd_tqt_unique_page_slug(str_repeat('long name ', 20))) <= 60, 'the slug never exceeds 60 characters');

// The no-storage calculator has its own, higher daily cap.
t_eq(120, apd_tqt_estimate_rate_limit(), 'the calculator has its own daily cap of 120');
t_ok(apd_tqt_estimate_rate_limit() > $tqt_defaults['tqt_rate_limit_per_day'], 'the calculator cap is higher than the public form cap');

// A quote response is final: the first answer is kept.
$tqt_first = apd_tqt_quote_response('sent', 'accept');
t_ok($tqt_first['ok'] && $tqt_first['changed'] && 'accepted' === $tqt_first['status'], 'a first accept is recorded as accepted');
t_ok(!apd_tqt_quote_response('accepted', 'decline')['ok'], 'a quote that was accepted cannot later be declined');
t_ok(apd_tqt_quote_response('accepted', 'accept')['ok'], 're-sending the same accept is fine');
t_ok('accepted' === apd_tqt_quote_response('accepted', 'accept')['status'], 're-sending the same accept keeps the status');
t_ok(!apd_tqt_quote_response('declined', 'accept')['changed'], 'a declined quote is not flipped to accepted');
t_eq('declined', apd_tqt_quote_response('declined', 'decline')['status'], 're-sending the same decline keeps the status');
t_eq('already_responded', apd_tqt_quote_response('declined', 'accept')['error'], 'a different choice is refused with a clear reason');

// The estimate tool is attached to a tradie's own listing page.
t_eq(12, apd_tqt_listing_id_from_path('/biz/12-bob-plumbing/'), 'a listing id is read from the /biz/ path');
t_eq(12, apd_tqt_listing_id_from_path('/biz/12-bob-plumbing/?x=1'), 'the listing path is matched with a query string');
t_eq(0, apd_tqt_listing_id_from_path('/find/'), 'a non-listing path has no listing id');

/* ------------------------------------------------------------------ *
 * 14. php -l on every file
 * ------------------------------------------------------------------ */
echo "\nphp -l\n";
$php_files = array($repo_root . '/zz-apd-sites.php');
$scan_dirs = array($apd_sites, $repo_root . '/reference');
foreach ($scan_dirs as $dir) {
    if (!is_dir($dir)) {
        continue;
    }
    $it = new RecursiveIteratorIterator(new RecursiveDirectoryIterator($dir, FilesystemIterator::SKIP_DOTS));
    foreach ($it as $file) {
        if ($file->isFile() && 'php' === strtolower($file->getExtension())) {
            $php_files[] = $file->getPathname();
        }
    }
}
$php_binary = PHP_BINARY;
$lint_fail  = array();
foreach (array_unique($php_files) as $file) {
    $output = array();
    $rc     = 0;
    exec(escapeshellarg($php_binary) . ' -l ' . escapeshellarg($file) . ' 2>&1', $output, $rc);
    if (0 !== $rc) {
        $lint_fail[] = $file . ' :: ' . implode(' ', $output);
    }
}
t_ok(!$lint_fail, 'php -l passes on every PHP file (' . count(array_unique($php_files)) . ' files)');
foreach ($lint_fail as $fail) {
    echo '        ' . $fail . "\n";
}

/* ------------------------------------------------------------------ */
echo "\n" . str_repeat('-', 60) . "\n";
echo 'Passed: ' . $GLOBALS['apd_pass'] . '  Failed: ' . $GLOBALS['apd_fail'] . "\n";
exit($GLOBALS['apd_fail'] > 0 ? 1 : 0);
