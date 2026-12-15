import { sql } from '@/app/api/utils/sql';
import { requireUser } from '../../utils/auth';
import { computeTotals, type PricingLine, type QuoteDiscount } from '@/lib/pricing';
import { cleanStr, cleanNum, randomCode, isRudeSearch } from '../../utils/validate';
import { paginate, quoteOrderBy, isValidQuoteStatus } from '../../utils/pagination';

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

export async function GET(request: Request) {
  const { user, error } = await requireUser();
  if (error) return error;
  const tradie = await getMyTradie(user.id);
  if (!tradie) return Response.json({ quotes: [], total: 0, page: 1, pages: 0 });

  const { searchParams } = new URL(request.url);
  const status = cleanStr(searchParams.get('status'), 20);
  const search = cleanStr(searchParams.get('search'), 100);
  const archived = searchParams.get('archived') === '1';
  const sort = cleanStr(searchParams.get('sort'), 20) || 'newest';
  const page = Math.max(1, cleanNum(searchParams.get('page'), 1));
  const perPage = 10;

  const where: string[] = ['tradie_id = $1', 'archived = $2'];
  const vals: unknown[] = [tradie.id, archived];
  if (isValidQuoteStatus(status)) {
    where.push(`status = $${vals.length + 1}`);
    vals.push(status);
  }
  if (search) {
    // Rude search text: return no matches and never echo the text back.
    if (isRudeSearch(search)) {
      return Response.json({ quotes: [], total: 0, page: 1, pages: 1, rudeSearch: true });
    }
    where.push(
      `(customer_name ILIKE $${vals.length + 1} OR job_title ILIKE $${vals.length + 1} OR share_code ILIKE $${vals.length + 1})`
    );
    vals.push(`%${search}%`);
  }

  const countRows = await sql(
    `SELECT COUNT(*)::int AS count FROM quotes WHERE ${where.join(' AND ')}`,
    vals
  );
  const total = countRows[0]?.count ?? 0;
  const { page: safePage, pages, offset, limit } = paginate({ page, perPage, total });
  vals.push(limit, offset);
  const quotes = await sql(
    `SELECT * FROM quotes WHERE ${where.join(' AND ')} ORDER BY ${quoteOrderBy(sort)} LIMIT $${vals.length - 1} OFFSET $${vals.length}`,
    vals
  );
  return Response.json({ quotes, total, page: safePage, pages });
}

export async function POST(request: Request) {
  const { user, error } = await requireUser();
  if (error) return error;
  const tradie = await getMyTradie(user.id);
  if (!tradie) return Response.json({ error: 'Set up your business first.' }, { status: 400 });
  const body = await request.json().catch(() => ({}));

  const items = parseItems(body.line_items);
  const discount = parseDiscount(body.discount);
  const totals = computeTotals(items, tradie, discount);
  const status = ['draft', 'sent'].includes(body.status) ? body.status : 'draft';
  const shareCode = randomCode(10);

  const created = await sql`
    INSERT INTO quotes (tradie_id, share_code, customer_name, customer_email, customer_phone,
      job_title, job_address_suburb, notes, line_items, subtotal, gst_amount, total,
      valid_until, status, discount_type, discount_value)
    VALUES (${tradie.id}, ${shareCode}, ${cleanStr(body.customer_name, 120)},
      ${cleanStr(body.customer_email, 200)}, ${cleanStr(body.customer_phone, 30)},
      ${cleanStr(body.job_title, 200)}, ${cleanStr(body.job_address_suburb, 120)},
      ${cleanStr(body.notes, 2000)}, ${JSON.stringify(items)}::jsonb,
      ${totals.subtotal}, ${totals.gstAmount}, ${totals.total},
      ${cleanStr(body.valid_until, 20)}, ${status},
      ${discount?.type ?? null}, ${discount?.value ?? 0})
    RETURNING *`;
  return Response.json({ quote: created[0] }, { status: 201 });
}
