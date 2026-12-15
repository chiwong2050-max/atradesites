import { sql } from '@/app/api/utils/sql';

// Health check for load balancers and uptime monitors.
const APP_VERSION = process.env.APP_VERSION || '1.0.0';

export async function GET() {
  let database = 'ok';
  try {
    await sql`SELECT 1`;
  } catch (error) {
    console.error('health check db failed', error);
    database = 'unreachable';
  }
  return Response.json(
    {
      ok: database === 'ok',
      version: APP_VERSION,
      database,
      time: new Date().toISOString(),
    },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
