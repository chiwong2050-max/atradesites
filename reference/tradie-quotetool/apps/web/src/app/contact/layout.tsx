import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Contact Tradie-QuoteTool',
  description:
    'How to reach the Tradie-QuoteTool team — questions, feedback and feature ideas from tradies are all welcome.',
  path: '/contact',
});

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
