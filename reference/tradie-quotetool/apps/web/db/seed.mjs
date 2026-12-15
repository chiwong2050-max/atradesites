/**
 * Seed script — creates a demo tradie with sample data, all marked [DEMO].
 * Run:  node db/seed.mjs   (needs DATABASE_URL set)
 * Max 5 sample items per type, clearly marked [DEMO], per the honesty rules.
 */
import { neon } from '@neondatabase/serverless';

const sql = neon(process.env.DATABASE_URL);
if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is not set. Add it to .env first.');
  process.exit(1);
}

const DEMO_EMAIL = 'demo@tradiequotetool.example';

async function main() {
  // 1. Demo user (role user — promote with the documented one-time admin setup).
  const existing = await sql`SELECT id FROM "user" WHERE email = ${DEMO_EMAIL} LIMIT 1`;
  let userId;
  if (existing[0]) {
    userId = existing[0].id;
    console.log('Demo user already exists.');
  } else {
    const created = await sql`
      INSERT INTO "user" (id, name, email, "emailVerified")
      VALUES (${crypto.randomUUID()}, 'Demo Tradie', ${DEMO_EMAIL}, true)
      RETURNING id`;
    userId = created[0].id;
    console.log('Created demo user.');
  }

  // 2. Demo tradie profile.
  const tradieRows = await sql`SELECT id FROM tradies WHERE user_id = ${userId} LIMIT 1`;
  let tradieId;
  if (tradieRows[0]) {
    tradieId = tradieRows[0].id;
  } else {
    const created = await sql`
      INSERT INTO tradies (user_id, business_name, trade, trades, service_area_text, suburb,
        state_region, postcode, phone, email, hourly_rate, call_out_fee, minimum_charge,
        materials_markup_percent, gst_registered, gst_percent, terms_note, page_slug)
      VALUES (${userId}, '[DEMO] Smith Plumbing', 'plumber', 'plumber',
        'Inner Melbourne, 20km around Carlton', 'Carlton', 'VIC', '3053',
        '0400 000 000', ${DEMO_EMAIL}, 110, 60, 90, 15, true, 10,
        'This is an estimate only. Final price may change after inspection. Quote valid for 30 days.',
        'demo-smith-plumbing')
      RETURNING id`;
    tradieId = created[0].id;
    console.log('Created demo tradie profile.');
  }

  // 3. Rate items (3 of max 5).
  const itemCount = await sql`SELECT COUNT(*)::int AS c FROM rate_items WHERE tradie_id = ${tradieId}`;
  if (itemCount[0].c === 0) {
    await sql`
      INSERT INTO rate_items (tradie_id, name, unit, unit_price, trade) VALUES
        (${tradieId}, '[DEMO] Call-out fee', 'each', 60, 'plumber'),
        (${tradieId}, '[DEMO] Hourly labour', 'hour', 110, 'plumber'),
        (${tradieId}, '[DEMO] Tap replacement', 'each', 90, 'plumber')`;
    console.log('Created 3 demo rate items.');
  }

  // 4. One demo quote (draft).
  const quoteCount = await sql`SELECT COUNT(*)::int AS c FROM quotes WHERE tradie_id = ${tradieId}`;
  if (quoteCount[0].c === 0) {
    const lines = [
      { description: '[DEMO] Labour — replace tap', kind: 'labour', unit: 'hour', quantity: 2, unit_price: 110 },
      { description: '[DEMO] New mixer tap', kind: 'material', unit: 'each', quantity: 1, unit_price: 90, apply_markup: true },
    ];
    const subtotal = 2 * 110 + 90 * 1.15; // 323.5
    const gst = Math.round(subtotal * 10) / 100 * 10; // 10% -> 32.35
    await sql`
      INSERT INTO quotes (tradie_id, share_code, customer_name, job_title, job_address_suburb,
        line_items, subtotal, gst_amount, total, valid_until, status)
      VALUES (${tradieId}, 'demotap1', '[DEMO] Jane Citizen', '[DEMO] Replace kitchen tap',
        'Carlton 3053', ${JSON.stringify(lines)}::jsonb, ${subtotal}, ${gst}, ${subtotal + gst},
        (CURRENT_DATE + INTERVAL '30 days')::date, 'draft')`;
    console.log('Created 1 demo quote.');
  }

  // 5. One demo job request.
  const reqCount = await sql`SELECT COUNT(*)::int AS c FROM job_requests WHERE tradie_id = ${tradieId}`;
  if (reqCount[0].c === 0) {
    await sql`
      INSERT INTO job_requests (tradie_id, name, email, phone, suburb, postcode, trade, description, preferred_time)
      VALUES (${tradieId}, '[DEMO] Sam Citizen', 'sam@example.com', '0400 111 222', 'Carlton', '3053',
        'plumber', '[DEMO] Bathroom tap dripping and cupboard below is wet.', 'Weekday mornings')`;
    console.log('Created 1 demo job request.');
  }

  console.log('Seed complete. All sample rows are marked [DEMO].');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
