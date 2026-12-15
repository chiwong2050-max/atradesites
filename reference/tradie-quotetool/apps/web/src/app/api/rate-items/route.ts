import { sql } from '@/app/api/utils/sql';
import { requireUser } from '../../utils/auth';
import { cleanStr, cleanNum } from '../../utils/validate';

async function getMyTradie(userId: string) {
  const rows = await sql`SELECT id FROM tradies WHERE user_id = ${userId} LIMIT 1`;
  return rows[0] ?? null;
}

export async function GET() {
  const { user, error } = await requireUser();
  if (error) return error;
  const tradie = await getMyTradie(user.id);
  if (!tradie) return Response.json({ items: [] });
  const items =
    await sql`SELECT * FROM rate_items WHERE tradie_id = ${tradie.id} ORDER BY trade, name`;
  return Response.json({ items });
}

export async function POST(request: Request) {
  const { user, error } = await requireUser();
  if (error) return error;
  const tradie = await getMyTradie(user.id);
  if (!tradie) return Response.json({ error: 'Set up your business first.' }, { status: 400 });
  const body = await request.json().catch(() => ({}));
  const name = cleanStr(body.name, 120);
  if (!name) return Response.json({ error: 'Please give the item a name.' }, { status: 400 });
  const units = ['hour', 'each', 'metre', 'square metre', 'day'];
  const unit = units.includes(body.unit) ? body.unit : 'hour';
  const created = await sql`
    INSERT INTO rate_items (tradie_id, name, unit, unit_price, trade, is_active)
    VALUES (${tradie.id}, ${name}, ${unit}, ${cleanNum(body.unit_price, 0)},
      ${cleanStr(body.trade, 40) ?? tradie.trade}, ${body.is_active !== false})
    RETURNING *`;
  return Response.json({ item: created[0] }, { status: 201 });
}

export async function PATCH(request: Request) {
  const { user, error } = await requireUser();
  if (error) return error;
  const tradie = await getMyTradie(user.id);
  if (!tradie) return Response.json({ error: 'Set up your business first.' }, { status: 400 });
  const body = await request.json().catch(() => ({}));
  const id = cleanNum(body.id, 0);
  if (!id) return Response.json({ error: 'Missing item id.' }, { status: 400 });
  const owned =
    await sql`SELECT id FROM rate_items WHERE id = ${id} AND tradie_id = ${tradie.id} LIMIT 1`;
  if (!owned[0]) return Response.json({ error: 'Item not found.' }, { status: 404 });

  const sets: string[] = [];
  const vals: unknown[] = [];
  if (body.name !== undefined) {
    sets.push(`name = $${vals.length + 1}`);
    vals.push(cleanStr(body.name, 120));
  }
  if (body.unit !== undefined) {
    sets.push(`unit = $${vals.length + 1}`);
    vals.push(String(body.unit));
  }
  if (body.unit_price !== undefined) {
    sets.push(`unit_price = $${vals.length + 1}`);
    vals.push(cleanNum(body.unit_price, 0));
  }
  if (body.is_active !== undefined) {
    sets.push(`is_active = $${vals.length + 1}`);
    vals.push(Boolean(body.is_active));
  }
  if (!sets.length) return Response.json({ error: 'Nothing to update.' }, { status: 400 });
  vals.push(id, tradie.id);
  const updated = await sql(
    `UPDATE rate_items SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND tradie_id = $${vals.length} RETURNING *`,
    vals
  );
  return Response.json({ item: updated[0] });
}

export async function DELETE(request: Request) {
  const { user, error } = await requireUser();
  if (error) return error;
  const tradie = await getMyTradie(user.id);
  if (!tradie) return Response.json({ error: 'Set up your business first.' }, { status: 400 });
  const { searchParams } = new URL(request.url);
  const id = cleanNum(searchParams.get('id'), 0);
  if (!id) return Response.json({ error: 'Missing item id.' }, { status: 400 });
  await sql`DELETE FROM rate_items WHERE id = ${id} AND tradie_id = ${tradie.id}`;
  return Response.json({ ok: true });
}
