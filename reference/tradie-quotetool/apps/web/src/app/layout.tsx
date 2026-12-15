import type { Metadata } from 'next';
import './global.css';
import { pageMetadata, websiteJsonLd, organizationJsonLd, jsonLdScript } from '@/lib/seo';

// Root metadata doubles as the home page metadata (unique, honest, under limits).
export const metadata: Metadata = pageMetadata({
  title: 'Tradie-QuoteTool — free quote calculator for tradies',
  description:
    'Set your rates once, build clear quotes in minutes, and take job requests. Free for Australian tradies. Estimates only, no payments.',
  path: '/',
});

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-AU">
      <body className="bg-slate-50 text-[#0B1F3A] antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdScript(websiteJsonLd()) }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLdScript(organizationJsonLd()) }}
        />
        {children}
      </body>
    </html>
  );
}
