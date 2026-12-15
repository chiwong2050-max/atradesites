import { sql } from '@/app/api/utils/sql';

// Public tradie page lookup by slug — no sign-in needed.
export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const rows = await sql`
    SELECT id, business_name, trade, trades, service_area_text, suburb, state_region, country, postcode,
      phone, email, show_phone, show_email, listing_url, abn_text, logo_url, hourly_rate, call_out_fee, minimum_charge,
      materials_markup_percent, gst_registered, gst_percent, terms_note, page_slug
    FROM tradies WHERE page_slug = ${String(slug).slice(0, 80)} LIMIT 1`;
  if (!rows[0]) return Response.json({ error: 'Tradie not found.' }, { status: 404 });

  // Respect the tradie's choices: hide phone/email from the public payload if opted out.
  const tradie = rows[0];
  if (!tradie.show_phone) tradie.phone = null;
  if (!tradie.show_email) tradie.email = null;
  return Response.json({ tradie });
}
