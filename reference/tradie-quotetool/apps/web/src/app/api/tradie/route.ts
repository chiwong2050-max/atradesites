import { sql } from '@/app/api/utils/sql';
import { getSessionUser, requireUser } from '../../utils/auth';
import { cleanStr, cleanNum, slugify } from '../../utils/validate';

const TRADES = [
  'plumber',
  'electrician',
  'painter',
  'carpenter',
  'landscaper',
  'cleaner',
  'handyman',
  'tiler',
  'roofer',
  'fencer',
];

const DEFAULT_TERMS =
  'This is an estimate only. Final price may change after inspection. Quote valid for 30 days from the date sent.';

function slugFor(businessName: string, userId: string): string {
  const base = slugify(businessName) || 'tradie';
  return `${base}-${slugify(userId.slice(0, 6))}`;
}

export async function GET() {
  const user = await getSessionUser();
  if (!user) return Response.json({ tradie: null });
  const rows = await sql`SELECT * FROM tradies WHERE user_id = ${user.id} LIMIT 1`;
  return Response.json({ tradie: rows[0] ?? null });
}

export async function POST(request: Request) {
  const { user, error } = await requireUser();
  if (error) return error;
  const body = await request.json().catch(() => ({}));

  const businessName = cleanStr(body.business_name, 120);
  if (!businessName) {
    return Response.json({ error: 'Please enter your business name.' }, { status: 400 });
  }

  // trades: comma-separated list; falls back to the single trade field.
  let trades: string | null = null;
  if (Array.isArray(body.trades)) {
    const picked = body.trades
      .map((t: unknown) => String(t))
      .filter((t: string) => TRADES.includes(t))
      .slice(0, 10);
    trades = picked.length ? picked.join(',') : null;
  }
  const trade = TRADES.includes(body.trade) ? body.trade : 'handyman';

  const values = {
    business_name: businessName,
    trade,
    trades,
    service_area_text: cleanStr(body.service_area_text, 300),
    suburb: cleanStr(body.suburb, 80),
    state_region: cleanStr(body.state_region, 80),
    country: cleanStr(body.country, 60) ?? 'Australia',
    postcode: cleanStr(body.postcode, 10),
    phone: cleanStr(body.phone, 30),
    email: cleanStr(body.email, 200) ?? user.email,
    show_phone: body.show_phone === undefined ? true : Boolean(body.show_phone),
    show_email: body.show_email === undefined ? true : Boolean(body.show_email),
    listing_url: cleanStr(body.listing_url, 500),
    abn_text: cleanStr(body.abn_text, 40),
    logo_url: cleanStr(body.logo_url, 500),
    hourly_rate: cleanNum(body.hourly_rate, 80),
    call_out_fee: cleanNum(body.call_out_fee, 0),
    minimum_charge: cleanNum(body.minimum_charge, 0),
    materials_markup_percent: cleanNum(body.materials_markup_percent, 15),
    gst_registered: Boolean(body.gst_registered),
    gst_percent: cleanNum(body.gst_percent, 10),
    terms_note: cleanStr(body.terms_note, 2000) ?? DEFAULT_TERMS,
  };

  const existing = await sql`SELECT id, page_slug FROM tradies WHERE user_id = ${user.id} LIMIT 1`;
  if (existing[0]) {
    const updated = await sql`
      UPDATE tradies SET
        business_name = ${values.business_name}, trade = ${values.trade}, trades = ${values.trades},
        service_area_text = ${values.service_area_text}, suburb = ${values.suburb},
        state_region = ${values.state_region}, country = ${values.country},
        postcode = ${values.postcode}, phone = ${values.phone}, email = ${values.email},
        show_phone = ${values.show_phone}, show_email = ${values.show_email},
        listing_url = ${values.listing_url},
        abn_text = ${values.abn_text}, logo_url = ${values.logo_url},
        hourly_rate = ${values.hourly_rate}, call_out_fee = ${values.call_out_fee},
        minimum_charge = ${values.minimum_charge},
        materials_markup_percent = ${values.materials_markup_percent},
        gst_registered = ${values.gst_registered}, gst_percent = ${values.gst_percent},
        terms_note = ${values.terms_note}, updated_at = NOW()
      WHERE id = ${existing[0].id} RETURNING *`;
    return Response.json({ tradie: updated[0] });
  }

  let slug = slugFor(businessName, user.id);
  const taken = await sql`SELECT id FROM tradies WHERE page_slug = ${slug} LIMIT 1`;
  if (taken[0]) slug = `${slug}-${Math.floor(Math.random() * 900 + 100)}`;

  const created = await sql`
    INSERT INTO tradies (user_id, business_name, trade, trades, service_area_text, suburb, state_region,
      country, postcode, phone, email, show_phone, show_email, listing_url, abn_text, logo_url, hourly_rate,
      call_out_fee, minimum_charge, materials_markup_percent, gst_registered, gst_percent, terms_note, page_slug)
    VALUES (${user.id}, ${values.business_name}, ${values.trade}, ${values.trades}, ${values.service_area_text},
      ${values.suburb}, ${values.state_region}, ${values.country}, ${values.postcode},
      ${values.phone}, ${values.email}, ${values.show_phone}, ${values.show_email},
      ${values.listing_url}, ${values.abn_text}, ${values.logo_url},
      ${values.hourly_rate}, ${values.call_out_fee}, ${values.minimum_charge},
      ${values.materials_markup_percent}, ${values.gst_registered}, ${values.gst_percent},
      ${values.terms_note}, ${slug})
    RETURNING *`;
  return Response.json({ tradie: created[0] }, { status: 201 });
}
