// Small validation helpers shared by API routes.

export function cleanStr(value: unknown, maxLength = 500): string | null {
  if (value === null || value === undefined) return null;
  const s = String(value).trim().slice(0, maxLength);
  return s.length ? s : null;
}

export function cleanNum(value: unknown, fallback = 0): number {
  const n = typeof value === 'number' ? value : parseFloat(String(value ?? ''));
  return Number.isFinite(n) ? n : fallback;
}

export function isEmail(value: unknown): boolean {
  const s = String(value ?? '').trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s) && s.length <= 200;
}

export function randomCode(length = 10): string {
  const chars = 'abcdefghjkmnpqrstuvwxyz23456789';
  let out = '';
  for (let i = 0; i < length; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
}

// Simple in-memory rate limiter (per server instance). Good enough for spam basics.
const hits = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  const entry = hits.get(key);
  if (!entry || entry.resetAt < now) {
    hits.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  entry.count += 1;
  return entry.count <= limit;
}

export function clientIp(request: Request): string {
  const fwd = request.headers.get('x-forwarded-for');
  return fwd ? fwd.split(',')[0].trim() : 'unknown';
}

// ---------------------------------------------------------------------------
// Profanity filter: hides rude words from public pages and flags them for admin.
// ---------------------------------------------------------------------------

const PROFANITY = [
  'arsehole',
  'asshole',
  'bastard',
  'bitch',
  'bollocks',
  'bugger',
  'bullshit',
  'cock',
  'cunt',
  'damn',
  'dickhead',
  'fuck',
  'fuk',
  'motherfucker',
  'nigger',
  'piss',
  'prick',
  'shit',
  'slut',
  'twat',
  'wanker',
  'whore',
];

/** True if the text contains a rude word (word-boundary match, case-insensitive). */
export function containsProfanity(text: unknown): boolean {
  const s = String(text ?? '').toLowerCase();
  if (!s) return false;
  return PROFANITY.some((word) => new RegExp(`\\b${word}\\b`).test(s));
}

/** Replaces rude words with asterisks, keeping the same length. */
export function maskProfanity(text: unknown): string {
  let s = String(text ?? '');
  for (const word of PROFANITY) {
    s = s.replace(new RegExp(`\\b${word}\\b`, 'gi'), (match) => '*'.repeat(match.length));
  }
  return s;
}

/** True if a search query is rude — the UI shows "No matches" and never echoes it. */
export function isRudeSearch(text: unknown): boolean {
  return containsProfanity(text);
}
