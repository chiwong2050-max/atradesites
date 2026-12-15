import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Privacy Policy — Tradie-QuoteTool',
  description:
    'What Tradie-QuoteTool stores (your business details, quotes and job requests), what it never does (sell data), and your choices.',
  path: '/privacy',
});

export default function PrivacyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
