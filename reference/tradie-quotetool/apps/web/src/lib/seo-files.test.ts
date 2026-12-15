import { describe, it, expect } from 'vitest';
import robots from '@/app/robots';
import sitemap from '@/app/sitemap';
import { SITE_URL } from '@/lib/site';
import { pageMetadata } from '@/lib/seo';

describe('robots.txt output', () => {
  it('allows the general crawler with sensible disallows', () => {
    const result = robots();
    const general = result.rules.find((r) => r.userAgent === '*');
    expect(general).toBeDefined();
    expect(general!.allow).toBe('/');
    const disallowList = Array.isArray(general!.disallow) ? general!.disallow : [general!.disallow];
    expect(disallowList).toContain('/admin');
    expect(disallowList).toContain('/account');
    expect(disallowList).toContain('/api/');
    expect(disallowList).toContain('/q/');
  });

  it('explicitly allows AI crawlers on public pages', () => {
    const result = robots();
    const aiRules = result.rules.filter((r) => Array.isArray(r.userAgent));
    expect(aiRules.length).toBeGreaterThan(0);
    for (const rule of aiRules) {
      expect(rule.allow).toBe('/');
    }
  });

  it('points to the sitemap at SITE_URL', () => {
    const result = robots();
    expect(result.sitemap).toBe(`${SITE_URL}/sitemap.xml`);
  });
});

describe('sitemap output', () => {
  it('includes the static public pages', async () => {
    const entries = await sitemap();
    const urls = entries.map((e) => e.url);
    expect(urls).toContain(`${SITE_URL}/`);
    expect(urls).toContain(`${SITE_URL}/quick-estimate`);
    expect(urls).toContain(`${SITE_URL}/faq`);
    expect(urls).toContain(`${SITE_URL}/browse`);
  });

  it('never lists private pages', async () => {
    const entries = await sitemap();
    const urls = entries.map((e) => e.url);
    for (const url of urls) {
      expect(url).not.toContain('/admin');
      expect(url).not.toContain('/account');
      expect(url).not.toContain('/api');
      expect(url).not.toContain('/q/');
      expect(url).not.toContain('/quotes');
      expect(url).not.toContain('/dashboard');
    }
  });

  it('caps at 5000 URLs', async () => {
    const entries = await sitemap();
    expect(entries.length).toBeLessThanOrEqual(5000);
  });
});

describe('SEO metadata helper', () => {
  it('builds canonical, OG and Twitter tags from SITE_URL', () => {
    const meta = pageMetadata({
      title: 'Test page',
      description: 'A test page description.',
      path: '/test',
    });
    expect(meta.title).toBe('Test page');
    expect(meta.alternates?.canonical).toBe(`${SITE_URL}/test`);
    expect(meta.openGraph?.url).toBe(`${SITE_URL}/test`);
    expect(meta.twitter?.card).toBe('summary');
  });

  it('marks pages noindex when asked', () => {
    const meta = pageMetadata({
      title: 'Private',
      description: 'Private page.',
      path: '/private',
      noindex: true,
    });
    expect(meta.robots).toEqual({ index: false, follow: false });
  });

  it('leaves indexable pages without a robots directive', () => {
    const meta = pageMetadata({
      title: 'Public',
      description: 'Public page.',
      path: '/public',
    });
    expect(meta.robots).toBeUndefined();
  });
});
