import type { Metadata } from 'next';
import { SITE_URL, SITE_NAME, absoluteUrl } from './site';

type SeoOptions = {
  title: string;
  description: string;
  path: string;
  noindex?: boolean;
  ogType?: 'website' | 'article';
};

/**
 * One helper for every page's metadata: unique honest title (<60 chars),
 * description (<155), canonical URL, Open Graph and Twitter tags.
 * Server-rendered — this lands in the initial HTML, not added by JS.
 */
export function pageMetadata({
  title,
  description,
  path,
  noindex = false,
  ogType = 'website',
}: SeoOptions): Metadata {
  const url = absoluteUrl(path);
  const metadata: Metadata = {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: SITE_NAME,
      type: ogType,
      locale: 'en_AU',
    },
    twitter: {
      card: 'summary',
      title,
      description,
    },
  };
  if (noindex) {
    metadata.robots = { index: false, follow: false };
  }
  return metadata;
}

/** JSON-LD script tag content for a schema.org object. */
export function jsonLdScript(data: Record<string, unknown>): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

export function websiteJsonLd(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: SITE_NAME,
    url: SITE_URL,
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${SITE_URL}/quick-estimate?trade={search_term_string}`,
      },
      'query-input': 'required name=search_term_string',
    },
  };
}

export function organizationJsonLd(): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: SITE_NAME,
    url: SITE_URL,
    description:
      'Free quote calculator and job request tool for Australian tradies. Estimates only, no payments.',
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}
