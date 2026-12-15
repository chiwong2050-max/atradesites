// Pagination and sorting maths — extracted from the API routes so it can be
// unit-tested directly. The routes call these helpers.

export type PageParams = {
  page: number;
  perPage: number;
  total: number;
};

export type PageResult = {
  page: number;
  pages: number;
  offset: number;
  limit: number;
};

/**
 * Clamps the requested page into a valid range and computes offset/limit.
 * Always returns at least one page, even when total is 0.
 */
export function paginate({ page, perPage, total }: PageParams): PageResult {
  const safePerPage = Math.max(1, Math.floor(perPage));
  const pages = Math.max(1, Math.ceil(total / safePerPage));
  const safePage = Math.min(Math.max(1, Math.floor(page)), pages);
  return {
    page: safePage,
    pages,
    offset: (safePage - 1) * safePerPage,
    limit: safePerPage,
  };
}

export const QUOTE_SORTS = ['newest', 'value', 'az'] as const;
export type QuoteSort = (typeof QUOTE_SORTS)[number];

/** Maps a sort key to a SQL ORDER BY clause; unknown keys fall back to newest. */
export function quoteOrderBy(sort: string | null | undefined): string {
  switch (sort) {
    case 'value':
      return 'total DESC';
    case 'az':
      return 'COALESCE(customer_name, job_title, share_code) ASC';
    default:
      return 'created_at DESC';
  }
}

export const QUOTE_STATUSES = ['draft', 'sent', 'viewed', 'accepted', 'declined'] as const;
export const JOB_REQUEST_STATUSES = ['new', 'contacted', 'quoted', 'closed'] as const;

/** True only for known quote statuses — anything else is ignored by the filter. */
export function isValidQuoteStatus(value: string | null | undefined): boolean {
  return QUOTE_STATUSES.includes(value as (typeof QUOTE_STATUSES)[number]);
}

/** True only for known job request statuses. */
export function isValidJobRequestStatus(value: string | null | undefined): boolean {
  return JOB_REQUEST_STATUSES.includes(value as (typeof JOB_REQUEST_STATUSES)[number]);
}
