import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

// Account pages are private — never indexed.
export const metadata: Metadata = pageMetadata({
  title: 'Sign in — Tradie-QuoteTool',
  description: 'Sign in to your Tradie-QuoteTool account.',
  path: '/account/signin',
  noindex: true,
});

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return children;
}
