import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

// Signed-in tool pages are private — never indexed.
export const metadata: Metadata = pageMetadata({
  title: 'Settings — Tradie-QuoteTool',
  description: 'Your settings.',
  path: '/settings',
  noindex: true,
});

export default function SettingsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
