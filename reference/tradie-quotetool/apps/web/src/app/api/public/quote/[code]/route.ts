import { sql } from '@/app/api/utils/sql';

// Public quote lookup by share code — no sign-in needed.
// Marks the quote Viewed on first open and reports expiry to the page.
export async function GET(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const rows = await sql`
    SELECT q.*, t.business_name, t.trade, t.phone, t.email, t.abn_text, t.logo_url,
      t.suburb, t.state_region, t.country, t.terms_note, t.gst_registered
    FROM quotes q JOIN tradies t ON t.id = q.tradie_id
    WHERE q.share_code = ${cleanStrCode(code)} LIMIT 1`;
  if (!rows[0]) return Response.json({ error: 'Quote not found.' }, { status: 404 });

  const quote = rows[0];

  // Expired check: valid_until date has passed and the quote is not decided.
  const validUntil = quote.valid_until ? String(quote.valid_until).slice(0, 10) : null;
  const today = new Date().toISOString().slice(0, 10);
  const expired =
    Boolean(validUntil) && validUntil! < today && !['accepted', 'declined'].includes(quote.status);

  // Mark as viewed once (only moves sent -> viewed) and stamp first-open time.
  if (quote.status === 'sent') {
    await sql`UPDATE quotes SET status = 'viewed', viewed_at = NOW(), updated_at = NOW() WHERE id = ${quote.id}`;
    quote.status = 'viewed';
  }

  return Response.json({ quote, expired });
}

function cleanStrCode(value: string): string {
  return String(value ?? '')
    .replace(/[^a-z0-9]/gi, '')
    .slice(0, 20)
    .toLowerCase();
}
