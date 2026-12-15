import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

// Quote pages are private between tradie and customer — never indexed.
export const metadata: Metadata = pageMetadata({
  title: 'Your quote — Tradie-QuoteTool',
  description: 'A quote shared with you.',
  path: '/q',
  noindex: true,
});

export default function QuoteLayout({ children }: { children: React.ReactNode }) {
  return children;
}
