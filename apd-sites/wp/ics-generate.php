<?php
/**
 * Generate an .ics file for a single job booking.
 * This file is called via template_redirect when a user clicks "Download .ics"
 * on a job booking page.
 *
 * Generated .ics follows the iCalendar specification (RFC 5545).
 * No iCal API key is required - this is a standalone file.
 */

if (!function_exists('apd_tqt_enabled')) {
    function apd_tqt_enabled(): bool
    {
        return defined('ATS_QUOTETOOL_ON') && (bool) ATS_QUOTETOOL_ON;
    }
}

if (!apd_tqt_enabled()) {
    die;
}

// Get the job booking ID.
$job_id = isset($_GET['job_id']) ? (int) $_GET['job_id'] : 0;
if ($job_id <= 0) {
    die;
}

$db = apd_tqt_db();
$t = apd_tqt_table_names();

$job = $db->get_row($db->prepare("SELECT * FROM {$t['job_bookings']} WHERE id = %d LIMIT 1", $job_id), ARRAY_A);
if (!$job) {
    die;
}

// Get the tradie info for branding.
$tradie = apd_tqt_tradie_by_id((int) ($job['tradie_id'] ?? 0));

// Set content type and headers.
if (function_exists('status_header')) {
    status_header(200);
}
if (function_exists('header')) {
    header('Content-Type: text/calendar; charset=UTF-8');
    header('Content-Disposition: attachment; filename="job-' . $job['id'] . '.ics"');
    header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
}

// Build the iCalendar content.
$dtstart = $job['job_date'] . 'T' . $job['start_time'];
$duration_hours = $job['duration_minutes'] / 60;
$dtend = date('Ymd\THis', strtotime($dtstart . ' + ' . $duration_hours . ' hours'));

// Use the job description as the summary, or a default.
$summary = esc_html((string) ($job['description'] ?? 'Job booking'));

// Build UID - use a unique identifier based on tradie and job date.
$uid = 'atradesites-job-' . $job['id'] . '@atradesites.com';

// Build DESCRIPTION line with tradie info.
$desc = 'Job booking from ' . ($tradie ? esc_html((string) ($tradie['business_name'] ?? '')) : 'A Trade Site');
if ($job['suburb']) {
    $desc .= ' in ' . esc_html((string) ($job['suburb']));
}

// Build the iCalendar file.
$ics = "BEGIN:VCALENDAR\n";
$ics .= "VERSION:2.0\n";
$ics .= "PRODID:-//A Trade Sites//Job Booking//EN\n";
$ics .= "CALSCALE:GREGORIAN\n";
$ics .= "METHOD:PUBLISH\n";
$ics .= "BEGIN:VEVENT\n";
$ics .= "UID:" . $uid . "\n";
$ics .= "DTSTAMP:" . date('Ymd\THis\Z') . "\n";
$ics .= "DTSTART:" . $dtstart . "\n";
$ics .= "DTEND:" . $dtend . "\n";
$ics .= "SUMMARY:" . $summary . "\n";
$ics .= "DESCRIPTION:" . $desc . "\n";
$ics .= "END:VEVENT\n";
$ics .= "END:VCALENDAR\n";

// Output the .ics content.
echo $ics;
exit;