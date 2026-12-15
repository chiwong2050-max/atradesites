import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

// Signed-in tool pages are private — never indexed.
export const metadata: Metadata = pageMetadata({
  title: 'Rate items — Tradie-QuoteTool',
  description: 'Your rate items.',
  path: '/rate-items',
  noindex: true,
});

export default function RateItemsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
