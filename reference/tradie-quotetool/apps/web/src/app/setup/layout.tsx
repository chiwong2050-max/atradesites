import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

// Signed-in tool pages are private — never indexed.
export const metadata: Metadata = pageMetadata({
  title: 'Business set-up — Tradie-QuoteTool',
  description: 'Set up your business details and rates.',
  path: '/setup',
  noindex: true,
});

export default function SetupLayout({ children }: { children: React.ReactNode }) {
  return children;
}
