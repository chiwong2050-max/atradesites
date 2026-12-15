import { sql } from '@/app/api/utils/sql';

// Public rate settings for the embeddable quick estimate. Returns the first
// tradie's public rates (the embed is a generic tool on the host site), or
// neutral defaults when no tradie has signed up yet.
export async function GET() {
  const rows = await sql`
    SELECT call_out_fee, minimum_charge, materials_markup_percent, gst_registered, gst_percent
    FROM tradies ORDER BY created_at ASC LIMIT 1`;
  if (!rows[0]) {
    return Response.json({
      rates: {
        call_out_fee: 0,
        minimum_charge: 0,
        materials_markup_percent: 0,
        gst_registered: false,
        gst_percent: 10,
      },
    });
  }
  return Response.json({ rates: rows[0] });
}
