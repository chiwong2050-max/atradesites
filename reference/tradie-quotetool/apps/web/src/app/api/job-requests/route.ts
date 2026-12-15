import { sql } from '@/app/api/utils/sql';
import { requireUser } from '../../utils/auth';
import { cleanStr, cleanNum, isRudeSearch } from '../../utils/validate';
import { paginate, isValidJobRequestStatus } from '../../utils/pagination';

async function getMyTradie(userId: string) {
  const rows = await sql`SELECT id FROM tradies WHERE user_id = ${userId} LIMIT 1`;
  return rows[0] ?? null;
}

export async function GET(request: Request) {
  const { user, error } = await requireUser();
  if (error) return error;
  const tradie = await getMyTradie(user.id);
  if (!tradie) return Response.json({ requests: [], total: 0, page: 1, pages: 0, newCount: 0 });

  const { searchParams } = new URL(request.url);
  const status = cleanStr(searchParams.get('status'), 20);
  const search = cleanStr(searchParams.get('search'), 100);
  const page = Math.max(1, cleanNum(searchParams.get('page'), 1));
  const perPage = 10;

  const where: string[] = ['tradie_id = $1'];
  const vals: unknown[] = [tradie.id];
  if (isValidJobRequestStatus(status)) {
    where.push(`status = $${vals.length + 1}`);
    vals.push(status);
  }
  if (search) {
    // Rude search text: return no matches and never echo the text back.
    if (isRudeSearch(search)) {
      return Response.json({
        requests: [],
        total: 0,
        page: 1,
        pages: 1,
        newCount: 0,
        rudeSearch: true,
      });
    }
    where.push(
      `(name ILIKE $${vals.length + 1} OR suburb ILIKE $${vals.length + 1} OR description ILIKE $${vals.length + 1})`
    );
    vals.push(`%${search}%`);
  }
  const countRows = await sql(
    `SELECT COUNT(*)::int AS count FROM job_requests WHERE ${where.join(' AND ')}`,
    vals
  );
  const total = countRows[0]?.count ?? 0;
  const { page: safePage, pages, offset, limit } = paginate({ page, perPage, total });
  vals.push(limit, offset);
  const requests = await sql(
    `SELECT * FROM job_requests WHERE ${where.join(' AND ')} ORDER BY created_at DESC LIMIT $${vals.length - 1} OFFSET $${vals.length}`,
    vals
  );

  // New badge count (all new requests, regardless of filter).
  const newRows = await sql`
    SELECT COUNT(*)::int AS count FROM job_requests WHERE tradie_id = ${tradie.id} AND status = 'new'`;

  return Response.json({
    requests,
    total,
    page: safePage,
    pages,
    newCount: newRows[0]?.count ?? 0,
  });
}

export async function PATCH(request: Request) {
  const { user, error } = await requireUser();
  if (error) return error;
  const tradie = await getMyTradie(user.id);
  if (!tradie) return Response.json({ error: 'Not found.' }, { status: 404 });
  const body = await request.json().catch(() => ({}));
  const id = cleanNum(body.id, 0);
  if (!id) return Response.json({ error: 'Missing request id.' }, { status: 400 });
  const owned =
    await sql`SELECT id FROM job_requests WHERE id = ${id} AND tradie_id = ${tradie.id} LIMIT 1`;
  if (!owned[0]) return Response.json({ error: 'Request not found.' }, { status: 404 });

  const sets: string[] = [];
  const vals: unknown[] = [];
  if (body.status !== undefined && ['new', 'contacted', 'quoted', 'closed'].includes(body.status)) {
    sets.push(`status = $${vals.length + 1}`);
    vals.push(body.status);
  }
  if (body.notes !== undefined) {
    sets.push(`notes = $${vals.length + 1}`);
    vals.push(cleanStr(body.notes, 2000));
  }
  if (!sets.length) return Response.json({ error: 'Nothing to update.' }, { status: 400 });
  vals.push(id, tradie.id);
  const updated = await sql(
    `UPDATE job_requests SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND tradie_id = $${vals.length} RETURNING *`,
    vals
  );
  return Response.json({ request: updated[0] });
}
