import { sql } from '@/app/api/utils/sql';
import { cleanStr, rateLimit, clientIp } from '../../../utils/validate';

// Customer accepts or declines a quote from the public page.
// Records the choice with a timestamp and an optional comment.
export async function POST(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!rateLimit(`respond:${clientIp(request)}`, 10, 60 * 60 * 1000)) {
    return Response.json({ error: 'Too many attempts. Please try again later.' }, { status: 429 });
  }
  const body = await request.json().catch(() => ({}));
  const decision =
    body.decision === 'accepted' ? 'accepted' : body.decision === 'declined' ? 'declined' : null;
  if (!decision)
    return Response.json({ error: 'Please choose Accept or Decline.' }, { status: 400 });
  const comment = cleanStr(body.comment, 500);

  const rows = await sql`SELECT id, status FROM quotes WHERE share_code = ${String(code)
    .replace(/[^a-z0-9]/gi, '')
    .slice(0, 20)
    .toLowerCase()} LIMIT 1`;
  if (!rows[0]) return Response.json({ error: 'Quote not found.' }, { status: 404 });
  if (['accepted', 'declined'].includes(rows[0].status)) {
    return Response.json({ error: `This quote was already ${rows[0].status}.` }, { status: 409 });
  }
  const updated = await sql`
    UPDATE quotes SET status = ${decision}, responded_at = NOW(), customer_response = ${comment},
    updated_at = NOW()
    WHERE id = ${rows[0].id} RETURNING share_code, status, responded_at`;
  return Response.json({ quote: updated[0] });
}
