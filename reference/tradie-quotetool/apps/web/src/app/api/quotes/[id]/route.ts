import { sql } from '@/app/api/utils/sql';
import { requireUser } from '../../utils/auth';
import { computeTotals, type PricingLine, type QuoteDiscount } from '@/lib/pricing';
import { cleanStr, cleanNum, randomCode } from '../../utils/validate';

async function getMyTradie(userId: string) {
  const rows = await sql`SELECT * FROM tradies WHERE user_id = ${userId} LIMIT 1`;
  return rows[0] ?? null;
}

function parseItems(raw: unknown): PricingLine[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 50).map((r: Record<string, unknown>) => ({
    description: cleanStr(r.description, 200) ?? 'Item',
    kind: ['labour', 'material', 'fee', 'other'].includes(String(r.kind))
      ? (r.kind as PricingLine['kind'])
      : 'other',
    unit: cleanStr(r.unit, 30) ?? 'each',
    quantity: cleanNum(r.quantity, 0),
    unit_price: cleanNum(r.unit_price, 0),
    apply_markup: Boolean(r.apply_markup),
    discount: cleanNum(r.discount, 0),
    note: cleanStr(r.note, 300) ?? undefined,
  }));
}

function parseDiscount(raw: unknown): QuoteDiscount {
  const d = raw as { type?: string; value?: unknown } | null | undefined;
  if (!d || (d.type !== 'amount' && d.type !== 'percent')) return null;
  const value = cleanNum(d.value, 0);
  if (value <= 0) return null;
  return { type: d.type, value };
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { user, error } = await requireUser();
  if (error) return error;
  const tradie = await getMyTradie(user.id);
  if (!tradie) return Response.json({ error: 'Not found.' }, { status: 404 });
  const { id } = await params;
  const rows =
    await sql`SELECT * FROM quotes WHERE id = ${cleanNum(id, 0)} AND tradie_id = ${tradie.id} LIMIT 1`;
  if (!rows[0]) return Response.json({ error: 'Quote not found.' }, { status: 404 });
  return Response.json({ quote: rows[0] });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { user, error } = await requireUser();
  if (error) return error;
  const tradie = await getMyTradie(user.id);
  if (!tradie) return Response.json({ error: 'Not found.' }, { status: 404 });
  const { id } = await params;
  const quoteId = cleanNum(id, 0);
  const owned =
    await sql`SELECT * FROM quotes WHERE id = ${quoteId} AND tradie_id = ${tradie.id} LIMIT 1`;
  if (!owned[0]) return Response.json({ error: 'Quote not found.' }, { status: 404 });
  const body = await request.json().catch(() => ({}));

  // Duplicate action: create a fresh draft copy.
  if (body.action === 'duplicate') {
    const src = owned[0];
    const created = await sql`
      INSERT INTO quotes (tradie_id, share_code, customer_name, customer_email, customer_phone,
        job_title, job_address_suburb, notes, line_items, subtotal, gst_amount, total,
        valid_until, status, discount_type, discount_value)
      VALUES (${tradie.id}, ${randomCode()}, ${src.customer_name}, ${src.customer_email}, ${src.customer_phone},
        ${src.job_title}, ${src.job_address_suburb}, ${src.notes}, ${src.line_items},
        ${src.subtotal}, ${src.gst_amount}, ${src.total}, ${src.valid_until}, 'draft',
        ${src.discount_type}, ${src.discount_value})
      RETURNING *`;
    return Response.json({ quote: created[0] }, { status: 201 });
  }

  const sets: string[] = [];
  const vals: unknown[] = [];
  const push = (clause: string, value: unknown) => {
    sets.push(clause);
    vals.push(value);
  };

  if (body.customer_name !== undefined)
    push(`customer_name = $${vals.length + 1}`, cleanStr(body.customer_name, 120));
  if (body.customer_email !== undefined)
    push(`customer_email = $${vals.length + 1}`, cleanStr(body.customer_email, 200));
  if (body.customer_phone !== undefined)
    push(`customer_phone = $${vals.length + 1}`, cleanStr(body.customer_phone, 30));
  if (body.job_title !== undefined)
    push(`job_title = $${vals.length + 1}`, cleanStr(body.job_title, 200));
  if (body.job_address_suburb !== undefined)
    push(`job_address_suburb = $${vals.length + 1}`, cleanStr(body.job_address_suburb, 120));
  if (body.notes !== undefined) push(`notes = $${vals.length + 1}`, cleanStr(body.notes, 2000));
  if (body.valid_until !== undefined)
    push(`valid_until = $${vals.length + 1}`, cleanStr(body.valid_until, 20));
  if (
    body.status !== undefined &&
    ['draft', 'sent', 'viewed', 'accepted', 'declined'].includes(body.status)
  ) {
    push(`status = $${vals.length + 1}`, body.status);
  }
  if (body.archived !== undefined) push(`archived = $${vals.length + 1}`, Boolean(body.archived));
  if (body.discount !== undefined) {
    const discount = parseDiscount(body.discount);
    push(`discount_type = $${vals.length + 1}`, discount?.type ?? null);
    push(`discount_value = $${vals.length + 1}`, discount?.value ?? 0);
  }
  if (Array.isArray(body.line_items)) {
    const items = parseItems(body.line_items);
    const discount = parseDiscount(
      body.discount ?? {
        type: owned[0].discount_type,
        value: owned[0].discount_value,
      }
    );
    const totals = computeTotals(items, tradie, discount);
    push(`line_items = $${vals.length + 1}`, JSON.stringify(items));
    push(`subtotal = $${vals.length + 1}`, totals.subtotal);
    push(`gst_amount = $${vals.length + 1}`, totals.gstAmount);
    push(`total = $${vals.length + 1}`, totals.total);
  }
  if (!sets.length) return Response.json({ error: 'Nothing to update.' }, { status: 400 });
  sets.push(`updated_at = NOW()`);
  vals.push(quoteId, tradie.id);
  const updated = await sql(
    `UPDATE quotes SET ${sets.join(', ')} WHERE id = $${vals.length - 1} AND tradie_id = $${vals.length} RETURNING *`,
    vals
  );
  return Response.json({ quote: updated[0] });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { user, error } = await requireUser();
  if (error) return error;
  const tradie = await getMyTradie(user.id);
  if (!tradie) return Response.json({ error: 'Not found.' }, { status: 404 });
  const { id } = await params;
  await sql`DELETE FROM quotes WHERE id = ${cleanNum(id, 0)} AND tradie_id = ${tradie.id}`;
  return Response.json({ ok: true });
}
