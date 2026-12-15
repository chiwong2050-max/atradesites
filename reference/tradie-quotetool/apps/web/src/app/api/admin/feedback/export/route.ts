import { sql } from '@/app/api/utils/sql';
import { getSessionUser } from '../../../utils/auth';

// CSV export of all feedback for the admin.
function csvCell(value: unknown): string {
  const s = value === null || value === undefined ? '' : String(value);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export async function GET() {
  const user = await getSessionUser();
  if (!user) return Response.json({ error: 'Please sign in first.' }, { status: 401 });
  const rows = await sql`
    SELECT type, message, email, page_url, status, created_at
    FROM feedback ORDER BY created_at DESC LIMIT 5000`;

  const header = 'type,message,email,page_url,status,created_at';
  const lines = rows.map((r: Record<string, unknown>) =>
    [
      r.type,
      r.message,
      r.email,
      r.page_url,
      r.status,
      r.created_at ? String(r.created_at).slice(0, 19).replace('T', ' ') : '',
    ]
      .map(csvCell)
      .join(',')
  );
  const csv = [header, ...lines].join('\n') + '\n';

  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="feedback.csv"',
      'Cache-Control': 'no-store',
    },
  });
}
