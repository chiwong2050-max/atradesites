import { sql } from '@/app/api/utils/sql';
import { requireUser } from '../../../utils/auth';
import { cleanNum } from '../../../utils/validate';

// Get a single job request (owned by the signed-in tradie) for quote pre-fill.
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { user, error } = await requireUser();
  if (error) return error;
  const tradieRows = await sql`SELECT id FROM tradies WHERE user_id = ${user.id} LIMIT 1`;
  if (!tradieRows[0]) return Response.json({ error: 'Not found.' }, { status: 404 });
  const { id } = await params;
  const rows = await sql`
    SELECT * FROM job_requests
    WHERE id = ${cleanNum(id, 0)} AND tradie_id = ${tradieRows[0].id} LIMIT 1`;
  if (!rows[0]) return Response.json({ error: 'Request not found.' }, { status: 404 });
  return Response.json({ request: rows[0] });
}
