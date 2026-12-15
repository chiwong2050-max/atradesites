import { sql } from '@/app/api/utils/sql';
import { requireUser } from './auth';

/**
 * Admin helpers. The FIRST account to complete the documented one-time setup
 * becomes admin; after that, only existing admins can promote others.
 */

export async function isAdminUser(userId: string): Promise<boolean> {
  const rows = await sql`SELECT role FROM "user" WHERE id = ${userId} LIMIT 1`;
  return rows[0]?.role === 'admin';
}

/** Returns the user + 403 response if not an admin. */
export async function requireAdmin() {
  const { user, error } = await requireUser();
  if (error) return { user: null, error };
  const admin = await isAdminUser(user.id);
  if (!admin) {
    return {
      user: null,
      error: Response.json({ error: 'Admin access only.' }, { status: 403 }),
    };
  }
  return { user, error: null };
}

/** Writes every admin action to the audit log with who and when. */
export async function audit(
  actor: string,
  action: string,
  entity: string,
  entityId: string | number | null,
  detail?: Record<string, unknown>
) {
  await sql`
    INSERT INTO audit_log (actor, action, entity, entity_id, detail)
    VALUES (${actor}, ${action}, ${entity}, ${entityId === null ? null : String(entityId)},
      ${detail ? JSON.stringify(detail) : null}::jsonb)`;
}
