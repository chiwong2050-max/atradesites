import type { Metadata } from 'next';
import { pageMetadata, jsonLdScript, absoluteUrl, breadcrumbJsonLd } from '@/lib/seo';
import { FAQ_GROUPS } from '@/lib/faq-data';

export const metadata: Metadata = pageMetadata({
  title: 'FAQ — Tradie-QuoteTool',
  description:
    'Short honest answers about Tradie-QuoteTool: what it does, how quoting works, privacy, reporting problems and contacting the team.',
  path: '/faq',
});

// FAQPage JSON-LD built from the same data the page renders, so it matches exactly.
const faqJsonLd = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  url: absoluteUrl('/faq'),
  mainEntity: FAQ_GROUPS.flatMap((group) =>
    group.items.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    }))
  ),
};

const breadcrumbLd = breadcrumbJsonLd([
  { name: 'Home', path: '/' },
  { name: 'FAQ', path: '/faq' },
]);

export default function FaqLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(faqJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(breadcrumbLd) }}
      />
      {children}
    </>
  );
}
