import { sql } from '@/app/api/utils/sql';
import { requireUser } from '../../utils/auth';
import { isAdminUser, audit } from '../../utils/admin';
import { cleanStr } from '../../utils/validate';

/**
 * One-time admin setup.
 *
 * HOW THE FIRST ADMIN IS CREATED (documented in README.md):
 * 1. Sign up normally through /account/signup.
 * 2. POST to /api/admin/setup with SETUP_TOKEN (env var) in the body.
 * 3. If no admin exists yet AND the token matches, your account becomes admin.
 * 4. After that, this endpoint is locked and only admins can promote others
 *    via PATCH { email } on this same route.
 *
 * To change who is admin later: an admin PATCHes this route with the new
 * user's email, or directly updates the "user" table: role = 'admin'.
 */
export async function POST(request: Request) {
  const { user, error } = await requireUser();
  if (error) return error;

  const body = await request.json().catch(() => ({}));
  const token = cleanStr(body.token, 200);
  const setupToken = process.env.SETUP_TOKEN;

  // Any admin already? If yes, the one-time window is closed.
  const admins = await sql`SELECT COUNT(*)::int AS c FROM "user" WHERE role = 'admin'`;

  if ((admins[0]?.c ?? 0) === 0) {
    // One-time window: claim admin with the setup token.
    if (!setupToken) {
      return Response.json(
        { error: 'SETUP_TOKEN is not configured on the server. Set it in .env first.' },
        { status: 500 }
      );
    }
    if (!token || token !== setupToken) {
      return Response.json({ error: 'Setup token does not match.' }, { status: 403 });
    }
    await sql`UPDATE "user" SET role = 'admin', "updatedAt" = NOW() WHERE id = ${user.id}`;
    await audit(user.id, 'become_admin', 'user', user.id, { method: 'one-time-setup' });
    return Response.json({ ok: true, role: 'admin' });
  }

  // After the window: only admins may promote someone else by email.
  if (!(await isAdminUser(user.id))) {
    return Response.json({ error: 'Admin access only.' }, { status: 403 });
  }
  const email = cleanStr(body.email, 200);
  if (!email) return Response.json({ error: 'Provide the email to promote.' }, { status: 400 });
  const target = await sql`SELECT id FROM "user" WHERE email = ${email} LIMIT 1`;
  if (!target[0]) return Response.json({ error: 'No user with that email.' }, { status: 404 });
  await sql`UPDATE "user" SET role = 'admin', "updatedAt" = NOW() WHERE id = ${target[0].id}`;
  await audit(user.id, 'promote_admin', 'user', target[0].id, { email });
  return Response.json({ ok: true, role: 'admin', promoted: email });
}

/** Admin check for the client: returns the caller's role. */
export async function GET() {
  const { user, error } = await requireUser();
  if (error) return error;
  return Response.json({ admin: await isAdminUser(user.id) });
}
