import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';

// Allow all normal crawlers and AI crawlers; block admin, account and API paths.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/admin',
          '/account',
          '/api/',
          '/q/',
          '/t/',
          '/dashboard',
          '/settings',
          '/setup',
          '/quotes',
          '/job-requests',
          '/rate-items',
          '/embed',
        ],
      },
      // AI crawlers are explicitly welcome on public pages.
      {
        userAgent: [
          'GPTBot',
          'ChatGPT-User',
          'ClaudeBot',
          'Claude-Web',
          'anthropic-ai',
          'Google-Extended',
          'PerplexityBot',
          'CCBot',
        ],
        allow: '/',
        disallow: [
          '/admin',
          '/account',
          '/api/',
          '/q/',
          '/t/',
          '/dashboard',
          '/settings',
          '/setup',
          '/quotes',
          '/job-requests',
          '/rate-items',
          '/embed',
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
