import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

// Signed-in tool pages are private — never indexed.
export const metadata: Metadata = pageMetadata({
  title: 'Job requests — Tradie-QuoteTool',
  description: 'Your job requests.',
  path: '/job-requests',
  noindex: true,
});

export default function JobRequestsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
