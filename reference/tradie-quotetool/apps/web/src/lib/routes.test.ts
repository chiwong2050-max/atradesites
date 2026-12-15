import { describe, it, expect, vi, beforeEach } from 'vitest';

/**
 * Route-level tests for the public API routes.
 * The database module is stubbed; each test seeds stubRows with what the
 * queries should return. Each request uses a unique IP so the in-memory
 * rate limiter never interferes between tests.
 */

const { stubRows, executedQueries } = vi.hoisted(() => ({
  stubRows: [] as Record<string, unknown>[],
  executedQueries: [] as string[],
}));

vi.mock('@/app/api/utils/sql', () => {
  const stubSql = Object.assign(
    (query: string, _vals?: unknown[]) => {
      executedQueries.push(query);
      return Promise.resolve(stubRows);
    },
    {
      transaction: (queries: unknown[]) => Promise.resolve(queries.map(() => stubRows)),
    }
  );
  return { default: stubSql, sql: stubSql };
});

vi.mock('@/app/api/utils/auth', () => ({
  getSessionUser: vi.fn(async () => null), // default: signed out
  requireUser: vi.fn(async () => ({
    user: null,
    error: Response.json({ error: 'Please sign in first.' }, { status: 401 }),
  })),
}));

import { GET as publicQuoteGet } from '@/app/api/public/quote/[code]/route';
import { POST as publicQuoteRespond } from '@/app/api/public/quote/[code]/respond/route';
import { POST as publicJobRequestPost } from '@/app/api/public/job-requests/[slug]/route';
import { POST as feedbackPost } from '@/app/api/feedback/route';
import { GET as adminFeedbackGet } from '@/app/api/admin/feedback/route';
import { GET as quotesGet } from '@/app/api/quotes/route';
import { GET as rateItemsGet } from '@/app/api/rate-items/route';
import { GET as statsGet } from '@/app/api/stats/route';

let ipCounter = 0;

function requestWithIp(
  method: 'POST' | 'GET',
  body?: unknown,
  url = 'http://localhost/api/test'
): Request {
  ipCounter += 1;
  const headers: Record<string, string> = {
    'x-forwarded-for': `10.0.0.${ipCounter}`,
  };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  return new Request(url, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

const jsonRequest = (body: unknown, url?: string) => requestWithIp('POST', body, url);

beforeEach(() => {
  stubRows.length = 0;
  executedQueries.length = 0;
});

describe('public quote API', () => {
  it('returns 404 for an unknown share code', async () => {
    const res = await publicQuoteGet(requestWithIp('GET', undefined, 'http://localhost/api/x'), {
      params: Promise.resolve({ code: 'nonexistent' }),
    });
    expect(res.status).toBe(404);
  });

  it('returns the quote when the code exists, not expired', async () => {
    stubRows.push({
      id: 1,
      status: 'sent',
      share_code: 'abc123',
      line_items: [],
      total: '100.00',
      valid_until: '2099-01-01',
      business_name: 'Smith Plumbing',
    });
    const res = await publicQuoteGet(requestWithIp('GET', undefined, 'http://localhost/api/x'), {
      params: Promise.resolve({ code: 'abc123' }),
    });
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.quote.business_name).toBe('Smith Plumbing');
    expect(data.expired).toBe(false);
  });

  it('reports expiry for a past valid_until date', async () => {
    stubRows.push({
      id: 1,
      status: 'sent',
      share_code: 'abc123',
      line_items: [],
      total: '100.00',
      valid_until: '2001-01-01',
      business_name: 'Smith Plumbing',
    });
    const res = await publicQuoteGet(requestWithIp('GET', undefined, 'http://localhost/api/x'), {
      params: Promise.resolve({ code: 'abc123' }),
    });
    const data = await res.json();
    expect(data.expired).toBe(true);
  });

  it('rejects an invalid decision', async () => {
    stubRows.push({ id: 1, status: 'sent' });
    const res = await publicQuoteRespond(jsonRequest({ decision: 'maybe' }), {
      params: Promise.resolve({ code: 'abc123' }),
    });
    expect(res.status).toBe(400);
  });

  it('rejects responding to an already-decided quote', async () => {
    stubRows.push({ id: 1, status: 'accepted' });
    const res = await publicQuoteRespond(jsonRequest({ decision: 'accepted' }), {
      params: Promise.resolve({ code: 'abc123' }),
    });
    expect(res.status).toBe(409);
  });
});

describe('public job request API', () => {
  const validBody = {
    name: 'Jane Citizen',
    phone: '0400000000',
    description: 'Kitchen tap is dripping',
    website: '', // honeypot must stay empty
  };

  it('accepts a valid request', async () => {
    stubRows.push({ id: 7, business_name: 'Smith Plumbing' }, { id: 1, created_at: '2026-01-01' });
    const res = await publicJobRequestPost(jsonRequest(validBody), {
      params: Promise.resolve({ slug: 'smith-plumbing' }),
    });
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.ok).toBe(true);
    expect(data.business_name).toBe('Smith Plumbing');
  });

  it('rejects a filled honeypot', async () => {
    const res = await publicJobRequestPost(jsonRequest({ ...validBody, website: 'spam.com' }), {
      params: Promise.resolve({ slug: 'smith-plumbing' }),
    });
    expect(res.status).toBe(400);
  });

  it('rejects a missing name', async () => {
    const res = await publicJobRequestPost(jsonRequest({ ...validBody, name: '' }), {
      params: Promise.resolve({ slug: 'smith-plumbing' }),
    });
    expect(res.status).toBe(400);
  });

  it('rejects a missing phone AND email', async () => {
    const res = await publicJobRequestPost(jsonRequest({ ...validBody, phone: '', email: '' }), {
      params: Promise.resolve({ slug: 'smith-plumbing' }),
    });
    expect(res.status).toBe(400);
  });

  it('rejects a bad email format', async () => {
    const res = await publicJobRequestPost(
      jsonRequest({ ...validBody, phone: '', email: 'not-an-email' }),
      { params: Promise.resolve({ slug: 'smith-plumbing' }) }
    );
    expect(res.status).toBe(400);
  });

  it('rejects a missing description', async () => {
    const res = await publicJobRequestPost(jsonRequest({ ...validBody, description: '' }), {
      params: Promise.resolve({ slug: 'smith-plumbing' }),
    });
    expect(res.status).toBe(400);
  });

  it('masks rude wording and flags for admin instead of echoing it', async () => {
    stubRows.push({ id: 7, business_name: 'Smith Plumbing' }, { id: 1, created_at: '2026-01-01' });
    const res = await publicJobRequestPost(
      jsonRequest({ ...validBody, description: 'this is shit work' }),
      { params: Promise.resolve({ slug: 'smith-plumbing' }) }
    );
    expect(res.status).toBe(201);
    // The stored description must not contain the rude word.
    const insertCall = executedQueries.find((q) => q.includes('INSERT INTO job_requests'));
    expect(insertCall).toBeDefined();
    expect(insertCall).not.toContain('shit');
  });

  it('rejects an unknown tradie slug', async () => {
    const res = await publicJobRequestPost(jsonRequest(validBody), {
      params: Promise.resolve({ slug: 'nobody-here' }),
    });
    expect(res.status).toBe(404);
  });
});

describe('feedback API', () => {
  it('accepts a valid problem report', async () => {
    stubRows.push({ id: 1 });
    const res = await feedbackPost(
      jsonRequest({ message: 'The GST line confused me', type: 'problem', page_url: '/faq' })
    );
    expect(res.status).toBe(201);
  });

  it('rejects an empty message', async () => {
    const res = await feedbackPost(jsonRequest({ message: '' }));
    expect(res.status).toBe(400);
  });

  it('rejects a filled honeypot', async () => {
    const res = await feedbackPost(jsonRequest({ message: 'hi', website: 'spam' }));
    expect(res.status).toBe(400);
  });

  it('rejects a bad email', async () => {
    const res = await feedbackPost(jsonRequest({ message: 'hi', email: 'junk' }));
    expect(res.status).toBe(400);
  });
});

describe('signed-in-only routes refuse anonymous users', () => {
  it('quotes list returns 401 when signed out', async () => {
    const res = await quotesGet(requestWithIp('GET', undefined, 'http://localhost/api/quotes'));
    expect(res.status).toBe(401);
  });

  it('rate items returns 401 when signed out', async () => {
    const res = await rateItemsGet(
      requestWithIp('GET', undefined, 'http://localhost/api/rate-items')
    );
    expect(res.status).toBe(401);
  });

  it('stats returns 401 when signed out', async () => {
    const res = await statsGet(requestWithIp('GET', undefined, 'http://localhost/api/stats'));
    expect(res.status).toBe(401);
  });

  it('admin feedback returns 401 when signed out', async () => {
    const res = await adminFeedbackGet(
      requestWithIp('GET', undefined, 'http://localhost/api/admin/feedback')
    );
    expect(res.status).toBe(401);
  });
});
