import { auth } from '@/lib/auth';
import { headers } from 'next/headers';

/** Returns the signed-in user or null. Never throws. */
export async function getSessionUser() {
  try {
    const session = await auth.api.getSession({ headers: await headers() });
    return session?.user ?? null;
  } catch (error) {
    console.error('getSessionUser failed', error);
    return null;
  }
}

export async function requireUser() {
  const user = await getSessionUser();
  if (!user) {
    return {
      user: null,
      error: Response.json({ error: 'Please sign in first.' }, { status: 401 }),
    };
  }
  return { user, error: null };
}
