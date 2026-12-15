import { sql } from '@/app/api/utils/sql';
import { requireUser } from '../../utils/auth';

// Real totals for the signed-in tradie — nothing invented.
export async function GET() {
  const { user, error } = await requireUser();
  if (error) return error;
  const rows = await sql`SELECT id FROM tradies WHERE user_id = ${user.id} LIMIT 1`;
  if (!rows[0]) {
    return Response.json({
      quotesThisMonth: 0,
      sentThisMonth: 0,
      acceptedValue: 0,
      acceptedCount: 0,
      averageValue: 0,
      sentCount: 0,
      newRequests: 0,
    });
  }
  const tradieId = rows[0].id;
  const stats = await sql`
    SELECT
      COUNT(*) FILTER (WHERE created_at >= date_trunc('month', NOW()))::int AS quotes_this_month,
      COUNT(*) FILTER (WHERE status IN ('sent', 'viewed', 'accepted') AND created_at >= date_trunc('month', NOW()))::int AS sent_this_month,
      COALESCE(SUM(total) FILTER (WHERE status = 'accepted'), 0)::float AS accepted_value,
      COUNT(*) FILTER (WHERE status = 'accepted')::int AS accepted_count,
      COALESCE(AVG(total) FILTER (WHERE status IN ('sent', 'viewed', 'accepted')), 0)::float AS average_value,
      COUNT(*) FILTER (WHERE status IN ('sent', 'viewed'))::int AS sent_count
    FROM quotes WHERE tradie_id = ${tradieId}`;
  const reqs = await sql`
    SELECT COUNT(*)::int AS new_requests FROM job_requests
    WHERE tradie_id = ${tradieId} AND status = 'new'`;
  return Response.json({
    quotesThisMonth: stats[0]?.quotes_this_month ?? 0,
    sentThisMonth: stats[0]?.sent_this_month ?? 0,
    acceptedValue: stats[0]?.accepted_value ?? 0,
    acceptedCount: stats[0]?.accepted_count ?? 0,
    averageValue: Math.round((stats[0]?.average_value ?? 0) * 100) / 100,
    sentCount: stats[0]?.sent_count ?? 0,
    newRequests: reqs[0]?.new_requests ?? 0,
  });
}
