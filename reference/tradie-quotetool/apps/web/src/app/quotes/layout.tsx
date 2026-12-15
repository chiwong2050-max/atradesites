import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

// Signed-in tool pages are private — never indexed.
export const metadata: Metadata = pageMetadata({
  title: 'My quotes — Tradie-QuoteTool',
  description: 'Your quotes.',
  path: '/quotes',
  noindex: true,
});

export default function QuotesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
