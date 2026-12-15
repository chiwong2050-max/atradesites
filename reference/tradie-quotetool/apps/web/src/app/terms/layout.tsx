import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Terms of Use — Tradie-QuoteTool',
  description:
    'Plain standard terms for using Tradie-QuoteTool: estimates only, no payments taken, no legal or tax advice.',
  path: '/terms',
});

export default function TermsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
