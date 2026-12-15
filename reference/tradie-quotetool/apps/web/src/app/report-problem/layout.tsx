import type { Metadata } from 'next';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Report a problem — Tradie-QuoteTool',
  description:
    'Found a bug or something confusing in Tradie-QuoteTool? Tell us what happened and we will look into it.',
  path: '/report-problem',
});

export default function ReportProblemLayout({ children }: { children: React.ReactNode }) {
  return children;
}
