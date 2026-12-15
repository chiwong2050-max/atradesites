import { sql } from '@/app/api/utils/sql';
import { requireAdmin, audit } from '../../../utils/admin';
import { cleanStr, cleanNum } from '../../../utils/validate';

/**
 * Admin content management for the main content types.
 * GET    ?type=quotes|tradies|job_requests|feedback|users &search= &page=
 * PATCH  { type, id, ...fields }   (edit / hide / show / status)
 * DELETE ?type= &id=
 * Every action is written to the audit log with who and when.
 */

const TYPES = ['quotes', 'tradies', 'job_requests', 'feedback', 'users'] as const;
type ContentType = (typeof TYPES)[number];

function isType(value: unknown): value is ContentType {
  return TYPES.includes(value as ContentType);
}

const SEARCH_COLUMNS: Record<ContentType, string[]> = {
  quotes: ['customer_name', 'job_title', 'share_code'],
  tradies: ['business_name', 'suburb', 'email'],
  job_requests: ['name', 'suburb', 'description'],
  feedback: ['message', 'email', 'page_url'],
  users: ['name', 'email'],
};

export async function GET(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;
  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type') ?? '';
  if (!isType(type)) return Response.json({ error: 'Unknown content type.' }, { status: 400 });
  const search = cleanStr(searchParams.get('search'), 100);
  const page = Math.max(1, cleanNum(searchParams.get('page'), 1));
  const limit = 20;

  const where: string[] = [];
  const vals: unknown[] = [];
  if (search) {
    const clauses = SEARCH_COLUMNS[type].map((col) => {
      vals.push(`%${search}%`);
      return `${col} ILIKE $${vals.length}`;
    });
    where.push(`(${clauses.join(' OR ')})`);
  }
  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';

  const countRows = await sql(`SELECT COUNT(*)::int AS count FROM ${type} ${whereSql}`, vals);
  const total = countRows[0]?.count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const rows = await sql(
    `SELECT * FROM ${type} ${whereSql} ORDER BY created_at DESC LIMIT ${limit} OFFSET ${(safePage - 1) * limit}`,
    vals
  );
  return Response.json({ items: rows, total, page: safePage, pages: totalPages });
}

export async function PATCH(request: Request) {
  const { user, error } = await requireAdmin();
  if (error) return error;
  const body = await request.json().catch(() => ({}));
  const type = body.type;
  if (!isType(type)) return Response.json({ error: 'Unknown content type.' }, { status: 400 });
  const id = cleanNum(body.id, 0);
  if (!id) return Response.json({ error: 'Missing id.' }, { status: 400 });

  const sets: string[] = [];
  const vals: unknown[] = [];
  const push = (clause: string, value: unknown) => {
    sets.push(clause);
    vals.push(value);
  };

  if (type === 'quotes') {
    if (
      body.status !== undefined &&
      ['draft', 'sent', 'viewed', 'accepted', 'declined'].includes(body.status)
    ) {
      push('status = $' + (vals.length + 1), body.status);
    }
    if (body.archived !== undefined)
      push('archived = $' + (vals.length + 1), Boolean(body.archived));
    if (body.job_title !== undefined)
      push('job_title = $' + (vals.length + 1), cleanStr(body.job_title, 200));
    if (body.customer_name !== undefined)
      push('customer_name = $' + (vals.length + 1), cleanStr(body.customer_name, 120));
    if (body.notes !== undefined) push('notes = $' + (vals.length + 1), cleanStr(body.notes, 2000));
  } else if (type === 'tradies') {
    if (body.business_name !== undefined)
      push('business_name = $' + (vals.length + 1), cleanStr(body.business_name, 120));
    if (body.phone !== undefined) push('phone = $' + (vals.length + 1), cleanStr(body.phone, 30));
    if (body.email !== undefined) push('email = $' + (vals.length + 1), cleanStr(body.email, 200));
    if (body.terms_note !== undefined)
      push('terms_note = $' + (vals.length + 1), cleanStr(body.terms_note, 2000));
    if (body.hidden !== undefined) push('show_phone = $' + (vals.length + 1), !body.hidden);
  } else if (type === 'job_requests') {
    if (
      body.status !== undefined &&
      ['new', 'contacted', 'quoted', 'closed'].includes(body.status)
    ) {
      push('status = $' + (vals.length + 1), body.status);
    }
    if (body.notes !== undefined) push('notes = $' + (vals.length + 1), cleanStr(body.notes, 2000));
  } else if (type === 'feedback') {
    if (body.status !== undefined && ['new', 'done'].includes(body.status)) {
      push('status = $' + (vals.length + 1), body.status);
    }
  } else if (type === 'users') {
    if (body.role !== undefined && ['user', 'admin'].includes(body.role)) {
      push('role = $' + (vals.length + 1), body.role);
    }
  }

  if (!sets.length) return Response.json({ error: 'Nothing to update.' }, { status: 400 });
  vals.push(id);
  const updated = await sql(
    `UPDATE ${type} SET ${sets.join(', ')} WHERE id = $${vals.length} RETURNING *`,
    vals
  );
  if (!updated[0]) return Response.json({ error: 'Not found.' }, { status: 404 });
  await audit(user.id, 'update', type, id, body);
  return Response.json({ item: updated[0] });
}

export async function DELETE(request: Request) {
  const { user, error } = await requireAdmin();
  if (error) return error;
  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type') ?? '';
  if (!isType(type)) return Response.json({ error: 'Unknown content type.' }, { status: 400 });
  if (type === 'users') {
    return Response.json({ error: 'Delete users via the auth system, not here.' }, { status: 400 });
  }
  const id = cleanNum(searchParams.get('id'), 0);
  if (!id) return Response.json({ error: 'Missing id.' }, { status: 400 });
  await sql(`DELETE FROM ${type} WHERE id = ${id}`);
  await audit(user.id, 'delete', type, id);
  return Response.json({ ok: true });
}
