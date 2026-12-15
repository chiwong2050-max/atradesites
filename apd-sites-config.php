<?php
/**
 * Host config for atradesites.com. This drop-in is not used on aussieplatform.app.
 * Keep this file on the clone only. Template/asset sync must not overwrite it.
 */
if (!defined('ABSPATH')) {
    exit;
}

return array(
    'brand'                    => 'atradesites',
    'brand_title'              => 'A Trade Sites',
    'color'                    => '#0f766e',
    'credit'                   => 'Website by atradesites.com',
    'login_path'               => '/login/',
    'listing_driver'           => 'apd',
    'trade_fallback_label'     => 'trade business',
    'review_reason'            => 'A trade website was submitted for review.',
    'locale_en'                => 'en',
    'spelling'                 => 'en',
    'suburb_label'             => 'Town or suburb',
    'region'                   => 'your area',
    'filter_by_listing_trades' => true,
);
