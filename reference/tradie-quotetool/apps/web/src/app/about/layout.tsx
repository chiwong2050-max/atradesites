import type { Metadata } from 'next';
import { pageMetadata, breadcrumbJsonLd, jsonLdScript } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'About Tradie-QuoteTool',
  description:
    'What Tradie-QuoteTool does, who it is for, and what it is not: estimates only, no payments, no invoices, no reviews, no AI.',
  path: '/about',
});

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdScript(
            breadcrumbJsonLd([
              { name: 'Home', path: '/' },
              { name: 'About', path: '/about' },
            ])
          ),
        }}
      />
      {children}
    </>
  );
}
