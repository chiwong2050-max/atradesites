import { sql } from '@/app/api/utils/sql';
import { requireAdmin } from '../../../utils/admin';

// Real counts for the admin home — nothing invented.
export async function GET() {
  const { error } = await requireAdmin();
  if (error) return error;
  const counts = await sql`
    SELECT
      (SELECT COUNT(*)::int FROM tradies) AS tradies,
      (SELECT COUNT(*)::int FROM quotes) AS quotes,
      (SELECT COUNT(*)::int FROM job_requests) AS job_requests,
      (SELECT COUNT(*)::int FROM feedback WHERE status = 'new') AS feedback_new,
      (SELECT COUNT(*)::int FROM "user") AS users,
      (SELECT COUNT(*)::int FROM "user" WHERE role = 'admin') AS admins`;
  const recentAudit = await sql`
    SELECT actor, action, entity, entity_id, created_at
    FROM audit_log ORDER BY created_at DESC LIMIT 10`;
  return Response.json({ counts: counts[0], recentAudit });
}
