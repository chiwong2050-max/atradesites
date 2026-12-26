<?php
/**
 * Upcoming jobs list body for a tradie.
 * Shows jobs sorted by date with big status buttons (Quoted / Booked / Done).
 * Each job has an "Add to Google Calendar" link and a "Download .ics" link.
 * This file outputs only the body content (no <html>/<head>/<body> tags)
 * so it can be wrapped by apd_layout().
 */

if (!function_exists('apd_tqt_enabled')) {
    function apd_tqt_enabled(): bool
    {
        return defined('ATS_QUOTETOOL_ON') && (bool) ATS_QUOTETOOL_ON;
    }
}

// Ensure we have a tradie profile.
if (!apd_tqt_enabled()) {
    return;
}

// Get the current tradie.
$tradie = apd_tqt_tradie_by_user((int) get_current_user_id());
if (!$tradie) {
    return;
}

// Handle status filter.
$status = isset($_GET['status']) ? sanitize_key($_GET['status']) : '';
$statuses = array('quoted', 'booked', 'done');
if ($status && !in_array($status, $statuses, true)) {
    $status = '';
}

// Build the query.
$db = apd_tqt_db();
$t = apd_tqt_table_names();
$tradie_id = (int) $tradie['id'];

$all_where = 'tradie_id = %d';
$all_params = array($tradie_id);

$jobs_sql = "SELECT * FROM {$t['job_bookings']} WHERE {$all_where} ORDER BY job_date ASC, created_at DESC";
$jobs_rows = $db->get_results($db->prepare($jobs_sql, $all_params), ARRAY_A);

// Filter by status if specified.
if ($status && in_array($status, $statuses, true)) {
    $jobs_rows = array_filter($jobs_rows, function ($row) use ($status) {
        return (string) ($row['status'] ?? '') === $status;
    });
    $jobs_rows = array_values($jobs_rows);
}

// Compute counts for the status filter buttons.
$counts = array();
foreach ($statuses as $s) {
    $cwhere = "tradie_id = %d AND status = %s";
    $cparams = array($tradie_id, $s);
    $counts[$s] = (int) $db->get_var($db->prepare("SELECT COUNT(*) FROM {$t['job_bookings']} WHERE {$cwhere}", $cparams));
}
$counts['all'] = (int) $db->get_var($db->prepare("SELECT COUNT(*) FROM {$t['job_bookings']} WHERE tradie_id = %d", $tradie_id));
?>
<div class="tqt-jobs-wrapper">
    <nav class="crumbs" style="margin:0.7rem 0 1rem;"><a href="/">A Trade Sites</a> / Upcoming Jobs</nav>
    <h1>Upcoming Jobs</h1>

    <p class="lede">Manage your job bookings and see what's coming up.</p>

    <div class="status-filter" style="display:flex;gap:0.5rem;margin:0 0 1.5rem;flex-wrap:wrap">
        <button class="status-btn<?= $counts['all'] && $filter_status === 'all' ? ' active' : '' ?>" data-filter="all">All <?= $counts['all'] ?? 0 ?></button>
        <button class="status-btn<?= $counts['quoted'] && $filter_status === 'quoted' ? ' active' : '' ?>" data-filter="quoted">Quoted <?= $counts['quoted'] ?? 0 ?></button>
        <button class="status-btn<?= $counts['booked'] && $filter_status === 'booked' ? ' active' : '' ?>" data-filter="booked">Booked <?= $counts['booked'] ?? 0 ?></button>
        <button class="status-btn<?= $counts['done'] && $filter_status === 'done' ? ' active' : '' ?>" data-filter="done">Done <?= $counts['done'] ?? 0 ?></button>
    </div>

    <div class="job-list">
    <?php if (!$jobs_rows): ?>
        <div class="no-jobs">No jobs found. <a class="back-home" href="?status=quoted">Create your first job booking</a></div>
    <?php else: ?>
        <?php foreach ($jobs_rows as $job): ?>
        $s = (string)($job['status'] ?? '');
        $job_date = (string)($job['job_date'] ?? '');
        $start_time = (string)($job['start_time'] ?? '09:00:00');
        $description = (string)($job['description'] ?? 'Job');
        ?>
        <div class="job-card">
            <h2><?= esc_html($description) ?></h2>
            <div class="meta">
                <span class="job-date"><?= esc_html($job_date) ?></span>
                <?php if ($job['suburb']): ?>, <?= esc_html((string) ($job['suburb'])) ?><?php endif; ?>
                <?php if ($job['postcode']): ?> <?= esc_html((string) ($job['postcode'])) ?><?php endif; ?>
            </div>

            <div class="status-badge">
                <span class="status-btn<?php echo $status && $filter_status !== 'all' && $s === $filter_status ? ' active' : ''; ?>"
                    data-status="<?= esc_attr($s) ?>"
                    onclick="window.location='?status=<?= urlencode($s) ?>'">
                    <?= esc_html($s) ?>
                </span>
            </div>

            <div class="actions">
                <a class="action-btn" href="?mark_done=1&job_id=<?= $job['id'] ?>">Mark as Done</a>
                <?php if ($s !== 'done'): ?>
                    <!-- Google Calendar link - built directly as a TEMPLATE URL -->
                    <a class="cal-link" href="https://calendar.google.com/calendar/render?action=TEMPLATE&text=<?= urlencode($description) ?>&dates=<?= date('Ymd\THis', strtotime($job_date . ' ' . $start_time)) ?>/.ics/&details=<?= urlencode($description) ?>">Add to Google Calendar</a>
                    <!-- Download .ics link - goes to the ics generate endpoint -->
                    <a class="ics-link" href="?job_id=<?= $job['id'] ?>">Download .ics</a>
                <?php endif; ?>
            </div>
        </div>
        <?php endforeach; ?>
    <?php endif; ?>
    </div>

    <a class="back-home" href="?status=quoted">Create a new job booking</a>
</div>