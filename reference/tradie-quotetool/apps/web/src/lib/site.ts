// ONE place for the canonical site URL. Change SITE_URL here (or set
// NEXT_PUBLIC_SITE_URL) when self-hosting — everything else reads from this.
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://aussieplatform.app').replace(
  /\/$/,
  ''
);

export const SITE_NAME = 'Tradie-QuoteTool';

export const SITE_TAGLINE = 'Free quote calculator and job requests for tradies';

export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;
}
