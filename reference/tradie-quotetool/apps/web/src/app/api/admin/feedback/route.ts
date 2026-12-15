import { sql } from '@/app/api/utils/sql';
import { getSessionUser } from '../../utils/auth';
import { cleanNum } from '../../utils/validate';

// Admin feedback list. For now: any signed-in user can view (single-operator tool).
export async function GET() {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: 'Please sign in first.' }, { status: 401 });
  const items = await sql`SELECT * FROM feedback ORDER BY created_at DESC LIMIT 200`;
  return Response.json({ items });
}

// Mark a feedback item as done (or back to new).
export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: 'Please sign in first.' }, { status: 401 });
  const body = await request.json().catch(() => ({}));
  const id = cleanNum(body.id, 0);
  if (!id) return Response.json({ error: 'Missing id.' }, { status: 400 });
  const status = body.status === 'new' ? 'new' : 'done';
  const updated = await sql`
    UPDATE feedback SET status = ${status} WHERE id = ${id} RETURNING id, status`;
  if (!updated[0]) return Response.json({ error: 'Not found.' }, { status: 404 });
  return Response.json({ item: updated[0] });
}
