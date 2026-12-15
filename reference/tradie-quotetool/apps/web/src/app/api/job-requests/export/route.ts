import { sql } from '@/app/api/utils/sql';
import { requireUser } from '../../../utils/auth';

// CSV export of the signed-in tradie's job requests.
function csvCell(value: unknown): string {
  const s = value === null || value === undefined ? '' : String(value);
  // Escape quotes and wrap if needed.
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export async function GET() {
  const { user, error } = await requireUser();
  if (error) return error;
  const tradieRows = await sql`SELECT id FROM tradies WHERE user_id = ${user.id} LIMIT 1`;
  if (!tradieRows[0]) {
    return new Response(
      'name,phone,email,suburb,postcode,trade,description,preferred_time,status,notes,created_at\n',
      {
        headers: {
          'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="job-requests.csv"',
          'Cache-Control': 'no-store',
        },
      }
    );
  }
  const rows = await sql`
    SELECT name, phone, email, suburb, postcode, trade, description, preferred_time,
      status, notes, created_at
    FROM job_requests WHERE tradie_id = ${tradieRows[0].id}
    ORDER BY created_at DESC LIMIT 5000`;

  const header =
    'name,phone,email,suburb,postcode,trade,description,preferred_time,status,notes,created_at';
  const lines = rows.map((r: Record<string, unknown>) =>
    [
      r.name,
      r.phone,
      r.email,
      r.suburb,
      r.postcode,
      r.trade,
      r.description,
      r.preferred_time,
      r.status,
      r.notes,
      r.created_at ? String(r.created_at).slice(0, 19).replace('T', ' ') : '',
    ]
      .map(csvCell)
      .join(',')
  );
  const csv = [header, ...lines].join('\n') + '\n';

  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="job-requests.csv"',
      'Cache-Control': 'no-store',
    },
  });
}
