import { sql } from '@/app/api/utils/sql';
import { requireAdmin } from '../../../../utils/admin';

function csvCell(value: unknown): string {
  const s = value === null || value === undefined ? '' : String(value);
  if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

// Admin CSV export for any content type.
export async function GET(request: Request) {
  const { error } = await requireAdmin();
  if (error) return error;
  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type') ?? '';
  if (!['quotes', 'tradies', 'job_requests', 'feedback'].includes(type)) {
    return Response.json({ error: 'Unknown content type.' }, { status: 400 });
  }
  const rows = await sql(`SELECT * FROM ${type} ORDER BY created_at DESC LIMIT 5000`);
  if (!rows.length) {
    return new Response('no data\n', {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${type}.csv"`,
        'Cache-Control': 'no-store',
      },
    });
  }
  const header = Object.keys(rows[0] as Record<string, unknown>).join(',');
  const lines = (rows as Record<string, unknown>[]).map((row) =>
    Object.values(row).map(csvCell).join(',')
  );
  const csv = [header, ...lines].join('\n') + '\n';
  return new Response(csv, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${type}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
