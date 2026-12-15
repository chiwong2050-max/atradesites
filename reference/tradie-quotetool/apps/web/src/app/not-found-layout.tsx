import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

// Not-found has no real content — never indexed.
export const metadata: Metadata = pageMetadata({
  title: 'Page not found — Tradie-QuoteTool',
  description: 'This page does not exist.',
  path: '/404',
  noindex: true,
});

export default function NotFoundLayout({ children }: { children: React.ReactNode }) {
  return children;
}
