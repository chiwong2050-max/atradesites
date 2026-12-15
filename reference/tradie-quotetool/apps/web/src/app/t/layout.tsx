import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

// Tradie public pages get honest metadata from real fields only.
export const metadata: Metadata = pageMetadata({
  title: 'Find a tradie — Tradie-QuoteTool',
  description: 'Business details and job request form for a tradie.',
  path: '/t',
  noindex: true,
});

export default function TradieLayout({ children }: { children: React.ReactNode }) {
  return children;
}
