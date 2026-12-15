import { sql } from '@/app/api/utils/sql';
import {
  cleanStr,
  isEmail,
  rateLimit,
  clientIp,
  containsProfanity,
  maskProfanity,
} from '../../utils/validate';

// Public job request form — spam protection + rate limit (5 per visitor per day),
// no sign-in. Photos are URLs from the platform uploader, max 3.
export async function POST(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  // 5 per day per visitor (24h window).
  if (!rateLimit(`jobreq:${clientIp(request)}`, 5, 24 * 60 * 60 * 1000)) {
    return Response.json(
      { error: 'You have already sent a few requests today. Please try again tomorrow.' },
      { status: 429 }
    );
  }
  const body = await request.json().catch(() => ({}));

  // Honeypot: hidden field must stay empty.
  if (cleanStr(body.website, 100)) {
    return Response.json({ error: 'Something went wrong. Please try again.' }, { status: 400 });
  }
  const name = cleanStr(body.name, 120);
  if (!name) return Response.json({ error: 'Please enter your name.' }, { status: 400 });
  const email = cleanStr(body.email, 200);
  const phone = cleanStr(body.phone, 30);
  if (!email && !phone) {
    return Response.json(
      { error: 'Please add a phone number or an email so the tradie can reply.' },
      { status: 400 }
    );
  }
  if (email && !isEmail(email))
    return Response.json({ error: 'That email does not look right.' }, { status: 400 });
  const description = cleanStr(body.description, 1000);
  if (!description) return Response.json({ error: 'Please describe the job.' }, { status: 400 });

  // Profanity filter: mask rude words in public text and flag for admin review.
  const flagged = containsProfanity(name) || containsProfanity(description);
  const safeName = maskProfanity(name);
  const safeDescription = maskProfanity(description);

  const tradieRows =
    await sql`SELECT id, business_name FROM tradies WHERE page_slug = ${String(slug).slice(0, 80)} LIMIT 1`;
  if (!tradieRows[0]) return Response.json({ error: 'Tradie not found.' }, { status: 404 });

  const photos = Array.isArray(body.photos)
    ? body.photos.slice(0, 3).map((p: unknown) => String(p).slice(0, 500))
    : [];

  const created = await sql`
    INSERT INTO job_requests (tradie_id, name, email, phone, suburb, postcode, trade, description, preferred_time, photos, notes)
    VALUES (${tradieRows[0].id}, ${safeName}, ${email}, ${phone}, ${cleanStr(body.suburb, 80)},
      ${cleanStr(body.postcode, 10)}, ${cleanStr(body.trade, 40)}, ${safeDescription},
      ${cleanStr(body.preferred_time, 120)}, ${JSON.stringify(photos)}::jsonb,
      ${flagged ? '[FLAGGED] Contains rude words — review before contacting.' : null})
    RETURNING id, created_at`;
  return Response.json(
    { ok: true, business_name: tradieRows[0].business_name, request: created[0] },
    { status: 201 }
  );
}
