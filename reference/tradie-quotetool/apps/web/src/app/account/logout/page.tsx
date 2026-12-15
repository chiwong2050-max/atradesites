'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth-client';

/**
 * Signs the user out and redirects home.
 * Uses the better-auth client so the session cookie is cleared properly.
 */
export default function LogoutPage() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await authClient.signOut();
      } catch (error) {
        console.error('Sign out failed', error);
      }
      if (!cancelled) router.push('/');
    })();
    return () => {
      cancelled = true;
    };
  }, [router, pathname]);

  return (
    <main className="mx-auto max-w-md px-4 py-16 text-center">
      <p className="text-lg font-extrabold">Signing you out...</p>
      <p className="mt-1 text-sm text-slate-600">One moment.</p>
    </main>
  );
}
