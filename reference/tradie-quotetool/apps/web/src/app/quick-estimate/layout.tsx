import type { Metadata } from 'next';
import { pageMetadata, breadcrumbJsonLd, jsonLdScript } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Quick estimate calculator for tradies — free',
  description:
    'Pick a trade and a job, tweak the numbers, see an itemised estimate with labour, materials, GST and total. Free, no sign-in needed to calculate.',
  path: '/quick-estimate',
});

export default function QuickEstimateLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(
            breadcrumbJsonLd([
              { name: 'Home', path: '/' },
              { name: 'Quick estimate', path: '/quick-estimate' },
            ])
          ),
        }}
      />
      {children}
    </>
  );
}
