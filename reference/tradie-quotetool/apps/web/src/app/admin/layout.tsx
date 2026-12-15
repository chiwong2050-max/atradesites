import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

// Admin pages are private — never indexed.
export const metadata: Metadata = pageMetadata({
  title: 'Admin — Tradie-QuoteTool',
  description: 'Admin area.',
  path: '/admin',
  noindex: true,
});

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return children;
}
