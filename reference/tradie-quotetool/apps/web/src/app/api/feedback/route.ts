import { sql } from '@/app/api/utils/sql';
import { cleanStr, isEmail, rateLimit, clientIp } from '../../utils/validate';

// "Report a problem / Suggest an idea" — stored for admins, shown on every page footer.
// Message max 1,000 chars, spam trap field, rate limit per visitor.
export async function POST(request: Request) {
  if (!rateLimit(`feedback:${clientIp(request)}`, 5, 10 * 60 * 1000)) {
    return Response.json(
      { error: 'Too many messages. Please try again in a few minutes.' },
      { status: 429 }
    );
  }
  const body = await request.json().catch(() => ({}));
  // Spam trap: hidden field must stay empty.
  if (cleanStr(body.website, 100)) {
    return Response.json({ error: 'Something went wrong. Please try again.' }, { status: 400 });
  }
  const message = cleanStr(body.message, 1000);
  if (!message) return Response.json({ error: 'Please tell us what happened.' }, { status: 400 });
  const email = cleanStr(body.email, 200);
  if (email && !isEmail(email))
    return Response.json({ error: 'That email does not look right.' }, { status: 400 });
  const type = body.type === 'idea' ? 'idea' : 'problem';
  const pageUrl = cleanStr(body.page_url, 300);

  await sql`INSERT INTO feedback (page_url, type, message, email) VALUES (${pageUrl}, ${type}, ${message}, ${email})`;
  return Response.json({ ok: true }, { status: 201 });
}
