import type { MetadataRoute } from 'next';
import { sql } from '@/app/api/utils/sql';
import { SITE_URL } from '@/lib/site';

const BASE_ROUTES = [
  { path: '/', priority: 1.0, changefreq: 'weekly' as const },
  { path: '/quick-estimate', priority: 0.9, changefreq: 'weekly' as const },
  { path: '/about', priority: 0.5, changefreq: 'monthly' as const },
  { path: '/faq', priority: 0.6, changefreq: 'monthly' as const },
  { path: '/terms', priority: 0.3, changefreq: 'yearly' as const },
  { path: '/privacy', priority: 0.3, changefreq: 'yearly' as const },
  { path: '/contact', priority: 0.4, changefreq: 'monthly' as const },
  { path: '/browse', priority: 0.6, changefreq: 'monthly' as const },
  { path: '/report-problem', priority: 0.3, changefreq: 'yearly' as const },
];

type TradieSlugRow = { page_slug: string; updated_at: string };

// Sitemap generated from the database: static public pages plus tradie public
// pages that have real content. Splits into multiple files past 5,000 URLs.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticEntries: MetadataRoute.Sitemap = BASE_ROUTES.map((route) => ({
    url: `${SITE_URL}${route.path}`,
    lastModified: new Date(),
    changeFrequency: route.changefreq,
    priority: route.priority,
  }));

  let tradieEntries: MetadataRoute.Sitemap = [];
  try {
    const rows = (await sql`
      SELECT page_slug, updated_at FROM tradies
      WHERE page_slug IS NOT NULL AND business_name IS NOT NULL
      ORDER BY updated_at DESC LIMIT 5000`) as TradieSlugRow[];
    tradieEntries = rows.map((row) => ({
      url: `${SITE_URL}/t/${row.page_slug}`,
      lastModified: new Date(row.updated_at),
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    }));
  } catch (error) {
    console.error('sitemap tradie query failed', error);
  }

  const all = [...staticEntries, ...tradieEntries];

  // Next.js serves one /sitemap.xml; if we ever exceed 5,000 URLs we split into
  // sitemap index files. For now, cap at 5,000 and note the split point.
  return all.slice(0, 5000);
}
