<?php
/**
 * Plugin Name: A Trade Sites — US directory (noindex)
 * Description: Virtual /us/ routes for atradesites.com. Staging data only. Never indexes. Never writes live listings.
 * Author: A Trade Sites
 *
 * Pages are built on the fly from wp_ap_ats_us_osm_staging. No WordPress posts
 * are created, so nothing is added to sitemaps or IndexNow. City+trade pages
 * exist only when that combination has at least 5 real listings. Building
 * trades only for now. Phone and website are shown only when OpenStreetMap
 * already has them.
 */

if (!defined('ABSPATH')) {
    exit;
}

const ATS_US_MIN_LISTINGS = 5;
const ATS_US_TABLE = 'wp_ap_ats_us_osm_staging';

/** Public URL slug => meta. 'db' is the staging trades value. */
function ats_us_trades() {
    return array(
        'plumber'        => array('label' => 'Plumber',        'plural' => 'plumbers',                 'db' => 'plumber'),
        'electrician'    => array('label' => 'Electrician',    'plural' => 'electricians',             'db' => 'electrician'),
        'hvac'           => array('label' => 'HVAC',           'plural' => 'HVAC companies',           'db' => 'air-conditioning', 'aliases' => array('air-conditioning', 'air-con')),
        'roofer'         => array('label' => 'Roofer',         'plural' => 'roofers',                  'db' => 'roofer'),
        'builder'        => array('label' => 'Builder',        'plural' => 'builders',                 'db' => 'builder'),
        'flooring'       => array('label' => 'Flooring',       'plural' => 'flooring companies',       'db' => 'flooring'),
        'painter'        => array('label' => 'Painter',        'plural' => 'painters',                 'db' => 'painter'),
        'landscaper'     => array('label' => 'Landscaper',     'plural' => 'landscapers',              'db' => 'landscaper'),
        'glazier'        => array('label' => 'Glazier',        'plural' => 'glaziers',                 'db' => 'glazier'),
        'pool-services'  => array('label' => 'Pool services',  'plural' => 'pool service companies',   'db' => 'pool-services'),
        'gardener'       => array('label' => 'Gardener',       'plural' => 'gardeners',                'db' => 'gardener'),
        'carpenter'      => array('label' => 'Carpenter',      'plural' => 'carpenters',               'db' => 'carpenter'),
        'handyman'       => array('label' => 'Handyman',       'plural' => 'handymen',                 'db' => 'handyman'),
        'locksmith'      => array('label' => 'Locksmith',      'plural' => 'locksmiths',               'db' => 'locksmith'),
        'cleaner'        => array('label' => 'Cleaning',       'plural' => 'cleaning services',        'db' => 'cleaner'),
        'pest-control'   => array('label' => 'Pest control',   'plural' => 'pest control companies',   'db' => 'pest-control'),
        'tree-services'  => array('label' => 'Tree services',  'plural' => 'tree services',            'db' => 'tree-services'),
        'fencer'         => array('label' => 'Fencing',        'plural' => 'fence contractors',        'db' => 'fencer'),
        'concreter'      => array('label' => 'Concrete',       'plural' => 'concrete contractors',     'db' => 'concreter'),
        'solar'          => array('label' => 'Solar',          'plural' => 'solar installers',         'db' => 'solar'),
        'removalist'     => array('label' => 'Movers',         'plural' => 'moving companies',         'db' => 'removalist'),
        'appliance-repair' => array('label' => 'Appliance repair', 'plural' => 'appliance repair shops', 'db' => 'appliance-repair'),
    );
}

function ats_us_states() {
    return array(
        'al' => 'Alabama', 'ak' => 'Alaska', 'az' => 'Arizona', 'ar' => 'Arkansas',
        'ca' => 'California', 'co' => 'Colorado', 'ct' => 'Connecticut', 'de' => 'Delaware',
        'dc' => 'District of Columbia', 'fl' => 'Florida', 'ga' => 'Georgia', 'hi' => 'Hawaii',
        'id' => 'Idaho', 'il' => 'Illinois', 'in' => 'Indiana', 'ia' => 'Iowa',
        'ks' => 'Kansas', 'ky' => 'Kentucky', 'la' => 'Louisiana', 'me' => 'Maine',
        'md' => 'Maryland', 'ma' => 'Massachusetts', 'mi' => 'Michigan', 'mn' => 'Minnesota',
        'ms' => 'Mississippi', 'mo' => 'Missouri', 'mt' => 'Montana', 'ne' => 'Nebraska',
        'nv' => 'Nevada', 'nh' => 'New Hampshire', 'nj' => 'New Jersey', 'nm' => 'New Mexico',
        'ny' => 'New York', 'nc' => 'North Carolina', 'nd' => 'North Dakota', 'oh' => 'Ohio',
        'ok' => 'Oklahoma', 'or' => 'Oregon', 'pa' => 'Pennsylvania', 'ri' => 'Rhode Island',
        'sc' => 'South Carolina', 'sd' => 'South Dakota', 'tn' => 'Tennessee', 'tx' => 'Texas',
        'ut' => 'Utah', 'vt' => 'Vermont', 'va' => 'Virginia', 'wa' => 'Washington',
        'wv' => 'West Virginia', 'wi' => 'Wisconsin', 'wy' => 'Wyoming',
        'pr' => 'Puerto Rico', 'gu' => 'Guam', 'vi' => 'U.S. Virgin Islands',
        'as' => 'American Samoa', 'mp' => 'Northern Mariana Islands',
    );
}

function ats_us_trade_from_slug($slug) {
    $slug = strtolower((string) $slug);
    foreach (ats_us_trades() as $key => $meta) {
        if ($key === $slug) {
            $meta['slug'] = $key;
            return $meta;
        }
        if (!empty($meta['aliases']) && in_array($slug, $meta['aliases'], true)) {
            $meta['slug'] = $key;
            $meta['canonical_from'] = $slug;
            return $meta;
        }
    }
    return null;
}

function ats_us_e($s) {
    return htmlspecialchars((string) $s, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function ats_us_send_noindex() {
    if (!headers_sent()) {
        header('X-Robots-Tag: noindex, nofollow', false);
        header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
    }
}

function ats_us_parse_path() {
    $uri = isset($_SERVER['REQUEST_URI']) ? $_SERVER['REQUEST_URI'] : '';
    $path = (string) parse_url($uri, PHP_URL_PATH);
    $path = rawurldecode($path);
    $path = '/' . trim($path, '/');
    if ($path !== '/') {
        $path = strtolower($path);
    }
    return $path;
}

function ats_us_route() {
    if (is_admin() || (function_exists('wp_doing_cron') && wp_doing_cron()) || (function_exists('wp_doing_ajax') && wp_doing_ajax())) {
        return;
    }
    $path = ats_us_parse_path();
    if ($path !== '/us' && strpos($path, '/us/') !== 0) {
        return;
    }

    // Canonical trailing slash (keep query string).
    $raw_path = (string) parse_url(isset($_SERVER['REQUEST_URI']) ? $_SERVER['REQUEST_URI'] : '', PHP_URL_PATH);
    if ($raw_path !== '' && substr($raw_path, -1) !== '/') {
        $qs = isset($_SERVER['QUERY_STRING']) && $_SERVER['QUERY_STRING'] !== '' ? ('?' . $_SERVER['QUERY_STRING']) : '';
        ats_us_send_noindex();
        wp_safe_redirect(home_url($raw_path . '/') . $qs, 301);
        exit;
    }

    $parts = array_values(array_filter(explode('/', trim($path, '/')), 'strlen'));
    // $parts[0] is 'us'
    $n = count($parts);
    if ($n === 1) {
        ats_us_page_hub();
        exit;
    }
    if ($n === 2 && $parts[1] === 'find') {
        ats_us_page_find();
        exit;
    }
    if ($n === 2) {
        ats_us_page_state($parts[1]);
        exit;
    }
    if ($n === 3) {
        ats_us_page_city($parts[1], $parts[2]);
        exit;
    }
    if ($n === 4) {
        $trade = ats_us_trade_from_slug($parts[3]);
        if ($trade && !empty($trade['canonical_from'])) {
            ats_us_send_noindex();
            wp_safe_redirect(home_url('/us/' . $parts[1] . '/' . $parts[2] . '/' . $trade['slug'] . '/'), 301);
            exit;
        }
        ats_us_page_trade($parts[1], $parts[2], $parts[3]);
        exit;
    }
    ats_us_page_404('That United States page does not exist.');
    exit;
}
add_action('template_redirect', 'ats_us_route', 0);

function ats_us_table() {
    global $wpdb;
    return $wpdb->prefix . 'ats_us_osm_staging';
}

/** Exclude merged duplicate rows (same business, same place). */
function ats_us_active_sql() {
    return "is_supplier = 0 AND name <> '' AND (merged_into IS NULL OR merged_into = 0) AND listing_id IS NOT NULL";
}

function ats_us_db_slug($trade_meta) {
    return $trade_meta['db'];
}

function ats_us_dedupe_key($row) {
    return strtolower(trim((string) ($row['name'] ?? ''))) . '|'
        . strtoupper((string) ($row['state'] ?? '')) . '|'
        . strtolower((string) ($row['city_slug'] ?? '')) . '|'
        . strtolower(trim((string) ($row['address'] ?? ''))) . '|'
        . (string) ($row['zip'] ?? '');
}

function ats_us_row_score($row) {
    $s = 0;
    if (!empty($row['phone'])) {
        $s += 2;
    }
    if (!empty($row['website'])) {
        $s += 2;
    }
    if (!empty($row['address'])) {
        $s += 1;
    }
    if (isset($row['osm_type']) && $row['osm_type'] === 'w') {
        $s += 1;
    }
    return $s;
}

function ats_us_dedupe_rows($rows) {
    $best = array();
    foreach ((array) $rows as $row) {
        $k = ats_us_dedupe_key($row);
        if (!isset($best[$k]) || ats_us_row_score($row) > ats_us_row_score($best[$k])) {
            $best[$k] = $row;
        }
    }
    $out = array_values($best);
    usort($out, function ($a, $b) {
        $c = strcasecmp((string) $a['name'], (string) $b['name']);
        if ($c !== 0) {
            return $c;
        }
        return ((int) $a['osm_id']) - ((int) $b['osm_id']);
    });
    return $out;
}

function ats_us_count_trade($state, $city_slug, $db_slug) {
    return count(ats_us_list_trade($state, $city_slug, $db_slug, 0));
}

function ats_us_list_trade($state, $city_slug, $db_slug, $limit = 100) {
    global $wpdb;
    $table = ats_us_table();
    $sql = $wpdb->prepare(
        "SELECT osm_type, osm_id, listing_id, name, trades, address, city, city_slug, state, zip, phone, website
         FROM {$table}
         WHERE state = %s AND city_slug = %s AND is_supplier = 0 AND name <> '' AND (merged_into IS NULL OR merged_into = 0) AND listing_id IS NOT NULL
           AND FIND_IN_SET(%s, trades)
         ORDER BY name ASC, osm_id ASC",
        strtoupper($state),
        $city_slug,
        $db_slug
    );
    $rows = $wpdb->get_results($sql, ARRAY_A);
    $rows = ats_us_dedupe_rows($rows ? $rows : array());
    if ($limit > 0) {
        $rows = array_slice($rows, 0, max(1, min(200, (int) $limit)));
    }
    return $rows;
}

function ats_us_city_trades($state, $city_slug) {
    global $wpdb;
    $table = ats_us_table();
    $counts = array();
    foreach (ats_us_trades() as $slug => $meta) {
        $n = ats_us_count_trade($state, $city_slug, $meta['db']);
        if ($n >= ATS_US_MIN_LISTINGS) {
            $counts[$slug] = $n;
        }
    }
    return $counts;
}

function ats_us_state_cities($state) {
    global $wpdb;
    $table = ats_us_table();
    $in = array();
    $args = array(strtoupper($state));
    foreach (ats_us_trades() as $meta) {
        $in[] = '%s';
        $args[] = $meta['db'];
    }
    // Explode comma-separated trades in SQL via a small number of FIND_IN_SET sums is messy;
    // pull compact rows and tally in PHP.
    $sql = $wpdb->prepare(
        "SELECT city, city_slug, trades, name, address, zip, state
         FROM {$table}
         WHERE state = %s AND city_slug <> '' AND is_supplier = 0 AND name <> '' AND (merged_into IS NULL OR merged_into = 0) AND listing_id IS NOT NULL AND trades <> ''",
        strtoupper($state)
    );
    $rows = $wpdb->get_results($sql, ARRAY_A);
    $tally = array();
    $names = array();
    $wanted = array();
    foreach (ats_us_trades() as $slug => $meta) {
        $wanted[$meta['db']] = $slug;
    }
    foreach ((array) $rows as $row) {
        $cslug = $row['city_slug'];
        $names[$cslug] = $row['city'];
        if (!isset($tally[$cslug])) {
            $tally[$cslug] = array();
        }
        foreach (explode(',', $row['trades']) as $tr) {
            $tr = trim($tr);
            if (!isset($wanted[$tr])) {
                continue;
            }
            $pub = $wanted[$tr];
            $row['trades'] = $row['trades'];
            $uniq = $pub . '|' . ats_us_dedupe_key($row);
            if (!isset($tally[$cslug]['_seen'])) {
                $tally[$cslug]['_seen'] = array();
            }
            if (isset($tally[$cslug]['_seen'][$uniq])) {
                continue;
            }
            $tally[$cslug]['_seen'][$uniq] = 1;
            if (!isset($tally[$cslug][$pub])) {
                $tally[$cslug][$pub] = 0;
            }
            $tally[$cslug][$pub]++;
        }
    }
    $out = array();
    foreach ($tally as $cslug => $trades) {
        $ok = array();
        $total_ok = 0;
        foreach ($trades as $slug => $n) {
            if ($slug === '_seen' || !is_int($n) && !is_numeric($n)) {
                continue;
            }
            if ($n >= ATS_US_MIN_LISTINGS) {
                $ok[$slug] = $n;
                $total_ok += $n;
            }
        }
        if ($ok) {
            $out[$cslug] = array(
                'city' => $names[$cslug],
                'trades' => $ok,
                'n_pages' => count($ok),
                'n_listings' => $total_ok,
            );
        }
    }
    uasort($out, function ($a, $b) {
        $c = strcasecmp($a['city'], $b['city']);
        return $c === 0 ? 0 : ($c < 0 ? -1 : 1);
    });
    return $out;
}

function ats_us_all_states_with_pages() {
    global $wpdb;
    $table = ats_us_table();
    $wanted = array();
    foreach (ats_us_trades() as $slug => $meta) {
        $wanted[$meta['db']] = $slug;
    }
    $sql = "SELECT state, city, city_slug, trades, name, address, zip
            FROM {$table}
            WHERE state <> '' AND city_slug <> '' AND is_supplier = 0 AND name <> '' AND (merged_into IS NULL OR merged_into = 0) AND listing_id IS NOT NULL AND trades <> ''";
    $rows = $wpdb->get_results($sql, ARRAY_A);
    $tally = array();
    foreach ((array) $rows as $row) {
        $st = strtolower($row['state']);
        $cslug = $row['city_slug'];
        if (!isset($tally[$st])) {
            $tally[$st] = array();
        }
        if (!isset($tally[$st][$cslug])) {
            $tally[$st][$cslug] = array('city' => $row['city'], 'trades' => array());
        }
        foreach (explode(',', $row['trades']) as $tr) {
            $tr = trim($tr);
            if (!isset($wanted[$tr])) {
                continue;
            }
            $pub = $wanted[$tr];
            if (!isset($tally[$st][$cslug]['seen'])) {
                $tally[$st][$cslug]['seen'] = array();
            }
            $uniq = $pub . '|' . ats_us_dedupe_key($row);
            if (isset($tally[$st][$cslug]['seen'][$uniq])) {
                continue;
            }
            $tally[$st][$cslug]['seen'][$uniq] = 1;
            if (!isset($tally[$st][$cslug]['trades'][$pub])) {
                $tally[$st][$cslug]['trades'][$pub] = 0;
            }
            $tally[$st][$cslug]['trades'][$pub]++;
        }
    }
    $out = array();
    foreach ($tally as $st => $cities) {
        $n_cities = 0;
        $n_pages = 0;
        foreach ($cities as $info) {
            $ok = 0;
            foreach ($info['trades'] as $n) {
                if ($n >= ATS_US_MIN_LISTINGS) {
                    $ok++;
                }
            }
            if ($ok) {
                $n_cities++;
                $n_pages += $ok;
            }
        }
        if ($n_cities) {
            $out[$st] = array('cities' => $n_cities, 'pages' => $n_pages);
        }
    }
    return $out;
}

function ats_us_find_listings($zip, $db_slug, $limit = 80) {
    global $wpdb;
    $table = ats_us_table();
    $limit = max(1, min(200, (int) $limit));
    if ($db_slug) {
        $sql = $wpdb->prepare(
            "SELECT osm_type, osm_id, listing_id, name, trades, address, city, state, zip, phone, website, city_slug
             FROM {$table}
             WHERE zip = %s AND is_supplier = 0 AND name <> '' AND (merged_into IS NULL OR merged_into = 0) AND listing_id IS NOT NULL AND FIND_IN_SET(%s, trades)
             ORDER BY name ASC, osm_id ASC
             LIMIT {$limit}",
            $zip,
            $db_slug
        );
    } else {
        // Any of the building trades in this ZIP.
        $ors = array();
        $args = array($zip);
        foreach (ats_us_trades() as $meta) {
            $ors[] = 'FIND_IN_SET(%s, trades)';
            $args[] = $meta['db'];
        }
        $in = implode(' OR ', $ors);
        $sql = $wpdb->prepare(
            "SELECT osm_type, osm_id, listing_id, name, trades, address, city, state, zip, phone, website, city_slug
             FROM {$table}
             WHERE zip = %s AND is_supplier = 0 AND name <> '' AND (merged_into IS NULL OR merged_into = 0) AND listing_id IS NOT NULL AND ({$in})
             ORDER BY name ASC, osm_id ASC
             LIMIT {$limit}",
            $args
        );
    }
    $rows = $wpdb->get_results($sql, ARRAY_A);
    $rows = ats_us_dedupe_rows($rows ? $rows : array());
    return $rows;
}

function ats_us_trade_labels_for_row($trades) {
    $map = array();
    foreach (ats_us_trades() as $slug => $meta) {
        $map[$meta['db']] = $meta['label'];
    }
    $out = array();
    foreach (explode(',', (string) $trades) as $tr) {
        $tr = trim($tr);
        if (isset($map[$tr])) {
            $out[] = $map[$tr];
        }
    }
    return $out;
}

function ats_us_intro($kind, $seed, $ctx) {
    $i = abs(crc32((string) $seed)) % 3;
    $city = $ctx['city'] ?? '';
    $state = $ctx['state_name'] ?? '';
    $plural = $ctx['plural'] ?? 'tradespeople';
    $n = isset($ctx['n']) ? (int) $ctx['n'] : 0;
    if ($kind === 'hub') {
        $opts = array(
            'Find a local plumber, electrician, HVAC company, roofer or other building trade in the United States. Browse a state, open a city, or search by ZIP code. Listings come from OpenStreetMap. A phone number or website is shown only when that map record already has one.',
            'This United States directory is for people who need a tradesperson, and for tradespeople who may want a simple website later. Start with a state or a ZIP search. We list building trades from OpenStreetMap and we do not make up contact details.',
            'Looking for a building trade in the US? Pick a state, then a city, then a trade. Pages are only created when a city has at least five real listings for that trade, so you are not looking at a nearly empty page. All names come from OpenStreetMap contributors.',
        );
        return $opts[$i];
    }
    if ($kind === 'state') {
        $opts = array(
            "Building trades listed in {$state}. Open a city to see local plumbers, electricians, HVAC companies and other building trades. A city and trade only appear here when there are at least five real listings.",
            "These are cities in {$state} with enough building-trade listings to be useful. Contact the business directly — we do not take a booking fee. Phone numbers and websites appear only when OpenStreetMap already has them.",
            "Use this {$state} page to reach a city directory, or search a ZIP code if you already know it. The lists are built from OpenStreetMap, not copied from another website.",
        );
        return $opts[$i];
    }
    if ($kind === 'city') {
        $opts = array(
            "Trade businesses in {$city}, {$state}. Below are the building trades that have at least five listings here. Pick a trade to see names, and any phone or website that OpenStreetMap already has.",
            "If you need work done in {$city}, {$state}, start with a trade that has a full local list. We keep thin pages off this site. You can also search by ZIP code.",
            "{$city}, {$state} building trades from open map data. These links go to local lists of real businesses. Nothing here is a paid placement.",
        );
        return $opts[$i];
    }
    if ($kind === 'trade') {
        $opts = array(
            "Looking for {$plural} in {$city}, {$state}? These {$n} businesses are listed from OpenStreetMap. Get in touch with them directly. A phone or website is shown only when it was already in the map record.",
            "{$city}, {$state} {$plural} from open map data. There are {$n} listings on this page. If a business has no phone or site here, we did not make one up.",
            "Local {$plural} around {$city}, {$state}. This list is for people who need the work done, and for tradespeople who may want a simple website later. All {$n} names come from OpenStreetMap contributors.",
        );
        return $opts[$i];
    }
    if ($kind === 'find') {
        $opts = array(
            'Search building trades by US ZIP code. Enter a 5-digit ZIP and, if you like, a trade. We show listings in that ZIP from OpenStreetMap, and only the contact details already in the record.',
            'Already know the ZIP? Use it here to list plumbers, electricians, HVAC companies and other building trades in that exact ZIP code. This is not a radius search of nearby ZIPs.',
            'ZIP search for United States building trades. Results stay in the ZIP you entered. If the list is short, try the city page or a nearby ZIP.',
        );
        return $opts[$i];
    }
    return '';
}

function ats_us_place_label($city, $state_name, $st) {
    if (strcasecmp(trim($city), trim($state_name)) === 0) {
        return $city . ', ' . strtoupper($st);
    }
    return $city . ', ' . $state_name;
}

function ats_us_layout($title, $desc, $crumbs, $body_html, $code = 200) {
    if ((int) $code === 200) {
        global $wp_query;
        if (isset($wp_query) && $wp_query instanceof WP_Query) {
            $wp_query->is_404 = false;
        }
        status_header(200);
    } else {
        status_header((int) $code);
        nocache_headers();
    }
    ats_us_send_noindex();
    $title_e = ats_us_e($title);
    $desc_e = ats_us_e($desc);
    $home = ats_us_e(home_url('/'));
    $us = ats_us_e(home_url('/us/'));
    $find = ats_us_e(home_url('/us/find/'));
    $crumb_html = '<a href="' . $home . '">A Trade Sites</a>';
    foreach ($crumbs as $c) {
        if (!empty($c['url'])) {
            $crumb_html .= ' <span class="sep">/</span> <a href="' . ats_us_e($c['url']) . '">' . ats_us_e($c['label']) . '</a>';
        } else {
            $crumb_html .= ' <span class="sep">/</span> <span>' . ats_us_e($c['label']) . '</span>';
        }
    }
    $osm = 'https://www.openstreetmap.org/copyright';
    echo '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">';
    echo '<meta name="viewport" content="width=device-width, initial-scale=1">';
    echo '<meta name="robots" content="noindex,nofollow">';
    echo '<meta name="googlebot" content="noindex,nofollow">';
    echo '<title>' . $title_e . '</title>';
    echo '<meta name="description" content="' . $desc_e . '">';
    echo '<link rel="canonical" href="' . ats_us_e(home_url(ats_us_parse_path() . '/')) . '">';
    echo '<style>
:root{--ink:#1c1917;--muted:#57534e;--bg:#f6f3ee;--card:#fff;--brand:#0f766e;--brand2:#115e59;--line:#e7e5e4;--warn:#9a3412}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font:1.0625rem/1.55 system-ui,-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif}
header{background:#fff;border-bottom:1px solid var(--line)}
.wrap{max-width:52rem;margin:0 auto;padding:1rem 1.15rem}
.brandrow{display:flex;justify-content:space-between;align-items:baseline;gap:1rem;flex-wrap:wrap}
.brand{font-weight:700;color:var(--brand2);text-decoration:none;font-size:1.15rem}
nav a{color:var(--brand);margin-left:1rem;text-decoration:none}
nav a:hover,.brand:hover,main a:hover{text-decoration:underline}
.crumbs{margin:0.7rem 0 0;color:var(--muted);font-size:0.95rem}
.crumbs a{color:var(--brand);text-decoration:none}
.sep{color:#a8a29e}
h1{font-size:clamp(1.6rem,3vw,2.1rem);line-height:1.2;margin:1.2rem 0 0.6rem}
.lede{font-size:1.12rem;color:#292524;margin:0 0 1.25rem}
.note{color:var(--muted);font-size:0.98rem}
ul.clean,ol.clean{list-style:none;padding:0;margin:0 0 1.5rem}
ul.clean li{border:1px solid var(--line);background:var(--card);border-radius:10px;padding:0.85rem 1rem;margin:0 0 0.65rem}
a.cardlink{display:block;text-decoration:none;color:inherit;border:1px solid var(--line);background:var(--card);border-radius:10px;padding:0.85rem 1rem;margin:0 0 0.55rem}
a.cardlink:hover{border-color:var(--brand);text-decoration:none}
.kicker{color:var(--muted);font-size:0.9rem}
.name{font-weight:650;font-size:1.12rem}
.meta{color:#44403c;margin-top:0.15rem}
.cols{display:grid;grid-template-columns:repeat(auto-fill,minmax(14rem,1fr));gap:0.55rem;margin:0 0 1.5rem}
form.search{background:var(--card);border:1px solid var(--line);border-radius:10px;padding:1rem;margin:0 0 1.5rem;display:grid;gap:0.6rem;grid-template-columns:1fr 1fr auto}
form.search label{display:block;font-size:0.9rem;color:var(--muted);margin:0 0 0.2rem}
form.search input,form.search select{width:100%;font:inherit;padding:0.45rem 0.55rem;border:1px solid #d6d3d1;border-radius:8px}
form.search button{align-self:end;background:var(--brand);color:#fff;border:0;border-radius:8px;padding:0.55rem 0.9rem;font:inherit;font-weight:650;cursor:pointer}
form.search button:hover{background:var(--brand2)}
@media(max-width:640px){form.search{grid-template-columns:1fr}}
footer{border-top:1px solid var(--line);margin-top:2rem;padding:1.2rem 0 2rem;color:var(--muted);font-size:0.98rem}
footer a{color:var(--brand)}
.err{color:var(--warn)}
    </style></head><body>';
    echo '<header><div class="wrap"><div class="brandrow"><a class="brand" href="' . $home . '">A Trade Sites</a>';
    echo '<nav><a href="' . $us . '">United States</a><a href="' . $find . '">Search by ZIP</a></nav></div>';
    echo '<p class="crumbs">' . $crumb_html . '</p></div></header>';
    echo '<main class="wrap">' . $body_html . '</main>';
    echo '<footer><div class="wrap">';
    echo '<p>Business listings on this page come from <a href="https://www.openstreetmap.org/">OpenStreetMap</a>. ';
    echo '© OpenStreetMap contributors. The data is available under the ';
    echo '<a href="' . ats_us_e($osm) . '">Open Database Licence</a>.</p>';
    echo '<p>Phone numbers and websites are shown only when they were already in the OpenStreetMap record. We do not invent them.</p>';
    echo '</div></footer></body></html>';
}

function ats_us_listing_card($row, $current_slug = '') {
    $name = ats_us_e($row['name']);
    $labels = ats_us_trade_labels_for_row($row['trades']);
    $label_e = ats_us_e(implode(' · ', $labels));
    $bits = array();
    if (!empty($row['address'])) {
        $bits[] = ats_us_e($row['address']);
    }
    $place = trim(($row['city'] ?? '') . ((isset($row['state']) && $row['state'] !== '') ? ', ' . $row['state'] : ''));
    if ($place !== '') {
        $bits[] = ats_us_e($place);
    }
    if (!empty($row['zip'])) {
        $bits[] = ats_us_e($row['zip']);
    }
    $where = implode(', ', array_filter($bits));
    if (!empty($row['listing_id'])) {
        $slug = trim(preg_replace('/[^a-z0-9]+/', '-', strtolower((string) $row['name'])), '-');
        $name = '<a href="' . ats_us_e(home_url('/biz/' . (int) $row['listing_id'] . '-' . $slug . '/')) . '">' . $name . '</a>';
    }
    $html = '<li><div class="name">' . $name . '</div>';
    if ($label_e !== '') {
        $html .= '<div class="kicker">' . $label_e . '</div>';
    }
    if ($where !== '') {
        $html .= '<div class="meta">' . $where . '</div>';
    }
    $contacts = array();
    if (!empty($row['phone'])) {
        $tel = preg_replace('/[^0-9+]/', '', $row['phone']);
        if (strlen(preg_replace('/\D/', '', $tel)) >= 7) {
            $contacts[] = '<a href="tel:' . ats_us_e($tel) . '">' . ats_us_e($row['phone']) . '</a>';
        } else {
            $contacts[] = ats_us_e($row['phone']);
        }
    }
    if (!empty($row['website'])) {
        $url = esc_url($row['website'], array('http', 'https'));
        if ($url) {
            $contacts[] = '<a href="' . ats_us_e($url) . '" rel="nofollow noopener noreferrer" target="_blank">Website</a>';
        }
    }
    $osm_type = isset($row['osm_type']) ? strtolower($row['osm_type']) : '';
    $osm_kind = array('n' => 'node', 'w' => 'way', 'r' => 'relation');
    if (isset($osm_kind[$osm_type]) && !empty($row['osm_id'])) {
        $osm_url = 'https://www.openstreetmap.org/' . $osm_kind[$osm_type] . '/' . rawurlencode((string) $row['osm_id']);
        $contacts[] = '<a href="' . ats_us_e($osm_url) . '" rel="noopener noreferrer">OpenStreetMap</a>';
    }
    if ($contacts) {
        $html .= '<div class="meta">' . implode(' · ', $contacts) . '</div>';
    }
    $html .= '</li>';
    return $html;
}

function ats_us_search_form($zip = '', $trade = '') {
    $action = ats_us_e(home_url('/us/find/'));
    $html = '<form class="search" method="get" action="' . $action . '" role="search">';
    $html .= '<div><label for="zip">ZIP code</label><input id="zip" name="zip" inputmode="numeric" pattern="[0-9]{5}" maxlength="10" placeholder="e.g. 78701" value="' . ats_us_e($zip) . '"></div>';
    $html .= '<div><label for="trade">Trade (optional)</label><select id="trade" name="trade"><option value="">All building trades</option>';
    foreach (ats_us_trades() as $slug => $meta) {
        $sel = ($trade === $slug) ? ' selected' : '';
        $html .= '<option value="' . ats_us_e($slug) . '"' . $sel . '>' . ats_us_e($meta['label']) . '</option>';
    }
    $html .= '</select></div><button type="submit">Search</button></form>';
    return $html;
}

function ats_us_page_hub() {
    $states = ats_us_states();
    $have = ats_us_all_states_with_pages();
    $intro = ats_us_intro('hub', 'hub', array());
    $body = '<h1>Find a tradesperson in the United States</h1>';
    $body .= '<p class="lede">' . ats_us_e($intro) . '</p>';
    $body .= ats_us_search_form();
    $body .= '<h2>States and the District of Columbia</h2>';
    if (!$have) {
        $body .= '<p class="note">No city pages have enough listings yet.</p>';
    } else {
        $body .= '<div class="cols">';
        foreach ($states as $code => $name) {
            if (empty($have[$code])) {
                continue;
            }
            $info = $have[$code];
            $url = home_url('/us/' . $code . '/');
            $city_word = $info['cities'] === 1 ? 'city' : 'cities';
            $page_word = $info['pages'] === 1 ? 'trade page' : 'trade pages';
            $body .= '<a class="cardlink" href="' . ats_us_e($url) . '"><div class="name">' . ats_us_e($name) . '</div>';
            $body .= '<div class="kicker">' . (int) $info['cities'] . ' ' . $city_word . ' · ' . (int) $info['pages'] . ' ' . $page_word . '</div></a>';
        }
        $body .= '</div>';
        $missing = array();
        foreach ($states as $code => $name) {
            if (empty($have[$code]) && strlen($code) === 2 && $code !== 'pr' && $code !== 'gu' && $code !== 'vi' && $code !== 'as' && $code !== 'mp') {
                $missing[] = $name;
            }
        }
        if ($missing) {
            $body .= '<p class="note">These places do not yet have a city with at least five listings in one building trade, so they are not linked: ' . ats_us_e(implode(', ', $missing)) . '.</p>';
        }
    }
    ats_us_layout(
        'Find a tradesperson in the United States | A Trade Sites',
        'Local building trades in the United States, listed from OpenStreetMap. Search by state, city or ZIP.',
        array(array('label' => 'United States')),
        $body
    );
}

function ats_us_page_state($st) {
    $st = strtolower($st);
    $states = ats_us_states();
    if (!isset($states[$st])) {
        ats_us_page_404('That state code is not on this directory.');
        return;
    }
    $name = $states[$st];
    $cities = ats_us_state_cities($st);
    if (!$cities) {
        ats_us_page_404($name . ' does not yet have a city with at least five listings in one building trade.');
        return;
    }
    $intro = ats_us_intro('state', $st, array('state_name' => $name));
    $body = '<h1>Building trades in ' . ats_us_e($name) . '</h1>';
    $body .= '<p class="lede">' . ats_us_e($intro) . '</p>';
    $body .= ats_us_search_form();
    $body .= '<h2>Cities</h2><div class="cols">';
    foreach ($cities as $cslug => $info) {
        $url = home_url('/us/' . $st . '/' . $cslug . '/');
        $page_word = $info['n_pages'] === 1 ? 'trade page' : 'trade pages';
        $body .= '<a class="cardlink" href="' . ats_us_e($url) . '"><div class="name">' . ats_us_e($info['city']) . '</div>';
        $body .= '<div class="kicker">' . (int) $info['n_pages'] . ' ' . $page_word . '</div></a>';
    }
    $body .= '</div>';
    ats_us_layout(
        'Building trades in ' . $name . ' | A Trade Sites',
        'Local building trades in ' . $name . ', listed from OpenStreetMap.',
        array(
            array('label' => 'United States', 'url' => home_url('/us/')),
            array('label' => $name),
        ),
        $body
    );
}

function ats_us_page_city($st, $city_slug) {
    $st = strtolower($st);
    $states = ats_us_states();
    if (!isset($states[$st])) {
        ats_us_page_404('That state code is not on this directory.');
        return;
    }
    $trades = ats_us_city_trades($st, $city_slug);
    if (!$trades) {
        ats_us_page_404('This city does not yet have at least five listings in one building trade.');
        return;
    }
    $city_name = ats_us_city_name($st, $city_slug);
    $state_name = $states[$st];
    $place = ats_us_place_label($city_name, $state_name, $st);
    $intro = ats_us_intro('city', $st . '|' . $city_slug, array('city' => $city_name, 'state_name' => $state_name));
    $body = '<h1>Trades in ' . ats_us_e($place) . '</h1>';
    $body .= '<p class="lede">' . ats_us_e($intro) . '</p>';
    $body .= ats_us_search_form();
    $all = ats_us_trades();
    $body .= '<h2>Building trades with a local list</h2>';
    foreach ($all as $slug => $meta) {
        if (empty($trades[$slug])) {
            continue;
        }
        $n = (int) $trades[$slug];
        $url = home_url('/us/' . $st . '/' . $city_slug . '/' . $slug . '/');
        $word = $n === 1 ? 'listing' : 'listings';
        $body .= '<a class="cardlink" href="' . ats_us_e($url) . '"><div class="name">' . ats_us_e($meta['label']) . '</div>';
        $body .= '<div class="kicker">' . $n . ' ' . $word . '</div></a>';
    }
    ats_us_layout(
        'Trades in ' . $place . ' | A Trade Sites',
        'Building trades in ' . $place . ', listed from OpenStreetMap.',
        array(
            array('label' => 'United States', 'url' => home_url('/us/')),
            array('label' => $state_name, 'url' => home_url('/us/' . $st . '/')),
            array('label' => $city_name),
        ),
        $body
    );
}

function ats_us_city_name($st, $city_slug) {
    global $wpdb;
    $table = ats_us_table();
    $name = $wpdb->get_var($wpdb->prepare(
        "SELECT city FROM {$table} WHERE state = %s AND city_slug = %s AND city <> '' AND (merged_into IS NULL OR merged_into = 0) AND listing_id IS NOT NULL LIMIT 1",
        strtoupper($st),
        $city_slug
    ));
    return $name ? $name : $city_slug;
}

function ats_us_page_trade($st, $city_slug, $trade_slug) {
    $st = strtolower($st);
    $states = ats_us_states();
    $trade = ats_us_trade_from_slug($trade_slug);
    if (!isset($states[$st])) {
        ats_us_page_404('That state code is not on this directory.');
        return;
    }
    if (!$trade) {
        if ($trade_slug === 'mechanic') {
            ats_us_page_404('Auto repair pages are not in this section yet.');
            return;
        }
        ats_us_page_404('That trade is not in the United States building-trade list yet.');
        return;
    }
    $n = ats_us_count_trade($st, $city_slug, $trade['db']);
    if ($n < ATS_US_MIN_LISTINGS) {
        ats_us_page_404('There are not yet five listings for this trade in this city, so this page is not shown.');
        return;
    }
    $rows = ats_us_list_trade($st, $city_slug, $trade['db'], 100);
    $city_name = ats_us_city_name($st, $city_slug);
    $state_name = $states[$st];
    $intro = ats_us_intro('trade', $st . '|' . $city_slug . '|' . $trade['slug'], array(
        'city' => $city_name,
        'state_name' => $state_name,
        'plural' => $trade['plural'],
        'n' => $n,
    ));
    $place = ats_us_place_label($city_name, $state_name, $st);
    $heading = ucfirst($trade['plural']) . ' in ' . $place;
    $body = '<h1>' . ats_us_e($heading) . '</h1>';
    $body .= '<p class="lede">' . ats_us_e($intro) . '</p>';
    if ($n > count($rows)) {
        $body .= '<p class="note">Showing the first ' . count($rows) . ' of ' . (int) $n . ' listings, in name order.</p>';
    } else {
        $body .= '<p class="note">' . (int) $n . ' listings, in name order.</p>';
    }
    $body .= '<ul class="clean">';
    foreach ($rows as $row) {
        $body .= ats_us_listing_card($row, $trade['slug']);
    }
    $body .= '</ul>';
    ats_us_layout(
        $trade['label'] . ' in ' . $place . ' | A Trade Sites',
        $n . ' ' . $trade['plural'] . ' in ' . $place . ', listed from OpenStreetMap.',
        array(
            array('label' => 'United States', 'url' => home_url('/us/')),
            array('label' => $state_name, 'url' => home_url('/us/' . $st . '/')),
            array('label' => $city_name, 'url' => home_url('/us/' . $st . '/' . $city_slug . '/')),
            array('label' => $trade['label']),
        ),
        $body
    );
}

function ats_us_page_find() {
    $zip_raw = isset($_GET['zip']) ? (string) $_GET['zip'] : '';
    $trade_raw = isset($_GET['trade']) ? strtolower((string) $_GET['trade']) : '';
    $zip = '';
    if (preg_match('/\b(\d{5})\b/', $zip_raw, $m)) {
        $zip = $m[1];
    }
    $trade = $trade_raw !== '' ? ats_us_trade_from_slug($trade_raw) : null;
    if ($trade_raw !== '' && !$trade) {
        $intro = ats_us_intro('find', 'find', array());
        $body = '<h1>Search by ZIP code</h1><p class="lede">' . ats_us_e($intro) . '</p>';
        $body .= '<p class="err">That trade is not in the building-trade list yet. Auto repair will come later.</p>';
        $body .= ats_us_search_form($zip, '');
        ats_us_layout('Search by ZIP code | A Trade Sites', 'Search United States building trades by ZIP code.', array(
            array('label' => 'United States', 'url' => home_url('/us/')),
            array('label' => 'Search by ZIP'),
        ), $body);
        return;
    }
    $intro = ats_us_intro('find', 'find|' . $zip . '|' . $trade_raw, array());
    $body = '<h1>Search by ZIP code</h1><p class="lede">' . ats_us_e($intro) . '</p>';
    $body .= ats_us_search_form($zip, $trade ? $trade['slug'] : '');
    if ($zip_raw !== '' && $zip === '') {
        $body .= '<p class="err">Please enter a 5-digit US ZIP code.</p>';
    } elseif ($zip !== '') {
        $db = $trade ? $trade['db'] : '';
        $rows = ats_us_find_listings($zip, $db, 80);
        $label = $trade ? $trade['plural'] : 'building trades';
        if (!$rows) {
            $body .= '<p>No ' . ats_us_e($label) . ' in ZIP ' . ats_us_e($zip) . ' in this directory. We only match the exact ZIP, not nearby codes.</p>';
        } else {
            $body .= '<h2>' . count($rows) . ' ' . ats_us_e($label) . ' in ZIP ' . ats_us_e($zip) . '</h2>';
            $body .= '<ul class="clean">';
            foreach ($rows as $row) {
                $body .= ats_us_listing_card($row);
            }
            $body .= '</ul>';
        }
    }
    ats_us_layout(
        'Search by ZIP code | A Trade Sites',
        'Search United States building trades by ZIP code. Listings come from OpenStreetMap.',
        array(
            array('label' => 'United States', 'url' => home_url('/us/')),
            array('label' => 'Search by ZIP'),
        ),
        $body
    );
}

function ats_us_page_404($msg) {
    $body = '<h1>Page not found</h1><p class="lede">' . ats_us_e($msg) . '</p>';
    $body .= '<p><a href="' . ats_us_e(home_url('/us/')) . '">Back to the United States directory</a> or <a href="' . ats_us_e(home_url('/us/find/')) . '">search by ZIP</a>.</p>';
    ats_us_layout(
        'Page not found | A Trade Sites',
        'This United States directory page is not available.',
        array(
            array('label' => 'United States', 'url' => home_url('/us/')),
            array('label' => 'Not found'),
        ),
        $body,
        404
    );
}

// This site stays out of Google until launch: no sitemap URLs, no IndexNow, no origin AdSense tag.
if (!defined('AW_ADSENSE_TAG')) {
    define('AW_ADSENSE_TAG', '');
}
add_filter('wp_sitemaps_enabled', '__return_false', 20);

function ats_us_noindex_on() {
    if (defined('APD_DEV_NOINDEX') && APD_DEV_NOINDEX) {
        return true;
    }
    if (defined('APD_SITES_INDEXING') && !APD_SITES_INDEXING) {
        return true;
    }
    return (string) get_option('blog_public') === '0';
}

function ats_us_empty_sitemap_xml() {
    return '<?xml version="1.0" encoding="UTF-8"?>' . "\n"
        . '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' . "\n"
        . '</urlset>' . "\n";
}

add_action('template_redirect', function () {
    if (!ats_us_noindex_on()) {
        return;
    }
    $p = rtrim((string) parse_url(isset($_SERVER['REQUEST_URI']) ? $_SERVER['REQUEST_URI'] : '', PHP_URL_PATH), '/') . '/';
    if ($p !== '/sitemap.xml/') {
        return;
    }
    ats_us_send_noindex();
    header('Content-Type: application/xml; charset=UTF-8');
    header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
    echo ats_us_empty_sitemap_xml();
    exit;
}, 3);
