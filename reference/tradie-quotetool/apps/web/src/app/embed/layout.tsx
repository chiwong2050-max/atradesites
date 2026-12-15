import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

// The embed is a tool for host sites, not a search destination.
export const metadata: Metadata = pageMetadata({
  title: 'Free estimate tool — embeddable',
  description:
    'Embeddable quick estimate calculator for tradie websites. Estimates only, no payments.',
  path: '/embed',
  noindex: true,
});

export default function EmbedLayout({ children }: { children: React.ReactNode }) {
  return children;
}
