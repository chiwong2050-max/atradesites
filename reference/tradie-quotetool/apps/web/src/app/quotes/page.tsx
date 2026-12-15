'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ClipboardList,
  Copy,
  Search,
  Mic,
  Plus,
  Trash2,
  Archive,
  ArchiveRestore,
} from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { money } from '@/lib/pricing';

type Quote = {
  id: number;
  share_code: string;
  customer_name: string | null;
  job_title: string | null;
  total: string | number;
  status: string;
  created_at: string;
};

const STATUSES = [
  { id: '', label: 'All' },
  { id: 'draft', label: 'Drafts' },
  { id: 'sent', label: 'Sent' },
  { id: 'viewed', label: 'Viewed' },
  { id: 'accepted', label: 'Accepted' },
  { id: 'declined', label: 'Declined' },
];

const STATUS_COLORS: Record<string, string> = {
  draft: 'bg-slate-100 text-slate-700',
  sent: 'bg-blue-100 text-blue-800',
  viewed: 'bg-amber-100 text-amber-800',
  accepted: 'bg-green-100 text-green-800',
  declined: 'bg-red-100 text-red-700',
};

const SORTS = [
  { id: 'newest', label: 'Newest' },
  { id: 'value', label: 'Highest value' },
  { id: 'az', label: 'A to Z' },
];

export default function QuotesListPage() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [listening, setListening] = useState(false);
  const [copyState, setCopyState] = useState<string | null>(null);
  const [showArchived, setShowArchived] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<Quote | null>(null);
  const [sort, setSort] = useState('newest');

  const { data, isLoading, error } = useQuery<{
    quotes: Quote[];
    total: number;
    page: number;
    pages: number;
  }>({
    queryKey: ['quotes', status, search, page, showArchived, sort],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page), sort });
      if (status) params.set('status', status);
      if (search) params.set('search', search);
      if (showArchived) params.set('archived', '1');
      const res = await fetch(`/api/quotes?${params.toString()}`);
      if (!res.ok) throw new Error('Could not load your quotes');
      return res.json();
    },
  });

  // Real numbers only — from the stats API, never invented.
  const { data: stats } = useQuery<{
    sentThisMonth: number;
    acceptedValue: number;
    acceptedCount: number;
    averageValue: number;
  }>({
    queryKey: ['stats'],
    queryFn: async () => {
      const res = await fetch('/api/stats');
      if (!res.ok) throw new Error('Could not load your numbers');
      return res.json();
    },
  });

  function startListening() {
    const w = window as unknown as {
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
      SpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Recognition = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Recognition) {
      setListening(true);
      setTimeout(() => setListening(false), 1500);
      return;
    }
    const recognition = new Recognition();
    recognition.lang = 'en-AU';
    recognition.interimResults = false;
    recognition.onresult = (event) => {
      setSearchInput(event.results[0][0].transcript); // fills the box only — never searches by itself
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    setListening(true);
    recognition.start();
  }

  async function duplicate(quote: Quote) {
    await fetch(`/api/quotes/${quote.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'duplicate' }),
    });
    queryClient.invalidateQueries({ queryKey: ['quotes'] });
  }

  async function markWon(quote: Quote) {
    await fetch(`/api/quotes/${quote.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'accepted' }),
    });
    queryClient.invalidateQueries({ queryKey: ['quotes'] });
  }

  async function markLost(quote: Quote) {
    await fetch(`/api/quotes/${quote.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'declined' }),
    });
    queryClient.invalidateQueries({ queryKey: ['quotes'] });
  }

  async function remove(quote: Quote) {
    await fetch(`/api/quotes/${quote.id}`, { method: 'DELETE' });
    setConfirmDelete(null);
    queryClient.invalidateQueries({ queryKey: ['quotes'] });
  }

  async function toggleArchive(quote: Quote) {
    await fetch(`/api/quotes/${quote.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ archived: !showArchived }),
    });
    queryClient.invalidateQueries({ queryKey: ['quotes'] });
  }

  async function copyLink(quote: Quote) {
    const url = `${window.location.origin}/q/${quote.share_code}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopyState(String(quote.id));
      setTimeout(() => setCopyState(null), 2000);
    } catch {
      window.prompt('Copy this link:', url);
    }
  }

  const quotes = data?.quotes ?? [];
  const total = data?.total ?? 0;
  const pages = data?.pages ?? 1;
  const currentPage = data?.page ?? 1;

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
        <div className="flex items-center justify-between gap-3">
          <h1 className="flex items-center gap-2 text-2xl font-extrabold sm:text-3xl">
            <ClipboardList className="text-[#FF6B00]" aria-hidden="true" />{' '}
            {showArchived ? 'Archived quotes' : 'Quotes'}
          </h1>
          <Link
            href="/quotes/new"
            className="flex items-center gap-1 rounded-xl bg-[#FF6B00] px-4 py-2.5 font-extrabold text-white"
          >
            <Plus size={18} /> New quote
          </Link>
        </div>

        {/* Real numbers dashboard strip */}
        {!showArchived && stats && (
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-200 bg-white p-3 text-center">
              <p className="text-2xl font-extrabold">{stats.sentThisMonth}</p>
              <p className="text-[11px] font-bold text-slate-500">Sent this month</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3 text-center">
              <p className="text-2xl font-extrabold">{stats.acceptedCount}</p>
              <p className="text-[11px] font-bold text-slate-500">Accepted</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3 text-center">
              <p className="text-2xl font-extrabold">{money(stats.acceptedValue)}</p>
              <p className="text-[11px] font-bold text-slate-500">Accepted value</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-3 text-center">
              <p className="text-2xl font-extrabold">{money(stats.averageValue)}</p>
              <p className="text-[11px] font-bold text-slate-500">Average quote</p>
            </div>
          </div>
        )}

        {/* Filters */}
        <div className="mt-4 flex flex-wrap gap-2">
          {STATUSES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => {
                setStatus(s.id);
                setPage(1);
              }}
              className={`rounded-full border-2 px-3 py-1.5 text-sm font-bold ${
                status === s.id
                  ? 'border-[#FF6B00] bg-[#FF6B00] text-white'
                  : 'border-slate-300 bg-white text-slate-700'
              }`}
            >
              {s.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => {
              setShowArchived(!showArchived);
              setPage(1);
            }}
            className={`ml-auto flex items-center gap-1 rounded-full border-2 px-3 py-1.5 text-sm font-bold ${
              showArchived
                ? 'border-[#0B1F3A] bg-[#0B1F3A] text-white'
                : 'border-slate-300 bg-white text-slate-700'
            }`}
          >
            {showArchived ? <ArchiveRestore size={14} /> : <Archive size={14} />}
            {showArchived ? 'Viewing archived' : 'Archived'}
          </button>
        </div>

        {/* Sort */}
        <div className="mt-3 flex items-center gap-2">
          <label htmlFor="quote_sort" className="text-sm font-bold text-slate-600">
            Sort by
          </label>
          <select
            id="quote_sort"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border-2 border-slate-300 p-2.5 text-sm font-semibold"
          >
            {SORTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>

        {/* Search with visible Search button + voice fill */}
        <div className="mt-3 flex gap-2">
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                setSearch(searchInput);
                setPage(1);
              }
            }}
            placeholder="Search customer, job or code"
            className="min-w-0 flex-1 rounded-xl border-2 border-slate-300 p-3"
          />
          <button
            type="button"
            onClick={startListening}
            aria-label="Voice fill"
            className="flex items-center gap-1 rounded-xl border-2 border-slate-300 px-3 text-sm font-bold hover:bg-slate-100"
          >
            <Mic size={18} /> {listening ? 'Listening...' : 'Voice'}
          </button>
          <button
            type="button"
            onClick={() => {
              setSearch(searchInput);
              setPage(1);
            }}
            className="flex items-center gap-1 rounded-xl bg-[#0B1F3A] px-4 text-sm font-bold text-white"
          >
            <Search size={16} /> Search
          </button>
        </div>

        {isLoading && <p className="mt-4 text-slate-500">Loading quotes...</p>}
        {error && (
          <p className="mt-4 font-semibold text-red-600">
            Could not load your quotes. Please try again.
          </p>
        )}

        {!isLoading && !error && quotes.length === 0 && (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <p className="text-lg font-extrabold">
              {data?.rudeSearch
                ? 'No matches'
                : showArchived
                  ? 'No archived quotes'
                  : 'No quotes here yet'}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              {data?.rudeSearch
                ? 'Try a customer name, a job title, or clear the search to see all quotes.'
                : search || status
                  ? 'Try a different search or filter.'
                  : showArchived
                    ? 'Archive a quote from the list to tuck it away here.'
                    : 'Build your first quote in a couple of minutes — pick a job template, tweak the numbers, and send it as a link.'}
            </p>
            {!search && !status && !showArchived && !data?.rudeSearch && (
              <Link
                href="/quotes/new"
                className="mt-3 inline-block rounded-xl bg-[#FF6B00] px-6 py-3 font-extrabold text-white"
              >
                Build a quote
              </Link>
            )}
          </div>
        )}

        {!isLoading && quotes.length > 0 && (
          <>
            <p className="mt-4 text-sm font-bold text-slate-600">
              {total} quote{total === 1 ? '' : 's'} found{showArchived ? ' in archive' : ''}
            </p>
            <ul className="mt-2 space-y-3" aria-label="Quotes list">
              {quotes.map((quote) => (
                <li key={quote.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        href={`/quotes/${quote.id}/edit`}
                        className="font-extrabold hover:text-[#FF6B00] hover:underline"
                      >
                        {quote.job_title || quote.customer_name || 'Untitled quote'}
                      </Link>
                      <p className="text-sm text-slate-600">
                        {quote.customer_name || 'No customer set'} ·{' '}
                        <span suppressHydrationWarning>{formatDate(quote.created_at)}</span>
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-extrabold">{money(Number(quote.total))}</p>
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-xs font-bold ${STATUS_COLORS[quote.status] ?? 'bg-slate-100'}`}
                      >
                        {quote.status}
                      </span>
                      {showArchived && (
                        <span className="mt-1 block text-xs font-bold text-slate-400">
                          archived
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2 text-sm">
                    <button
                      type="button"
                      onClick={() => copyLink(quote)}
                      className="flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 font-semibold hover:bg-slate-50"
                    >
                      <Copy size={14} /> {copyState === String(quote.id) ? 'Copied!' : 'Copy link'}
                    </button>
                    <button
                      type="button"
                      onClick={() => duplicate(quote)}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 font-semibold hover:bg-slate-50"
                    >
                      Duplicate
                    </button>
                    {!showArchived && quote.status !== 'accepted' && (
                      <button
                        type="button"
                        onClick={() => markWon(quote)}
                        className="rounded-lg border border-green-300 px-3 py-1.5 font-semibold text-green-700 hover:bg-green-50"
                      >
                        Mark won
                      </button>
                    )}
                    {!showArchived && quote.status !== 'declined' && (
                      <button
                        type="button"
                        onClick={() => markLost(quote)}
                        className="rounded-lg border border-red-300 px-3 py-1.5 font-semibold text-red-600 hover:bg-red-50"
                      >
                        Mark lost
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleArchive(quote)}
                      aria-label={showArchived ? 'Unarchive quote' : 'Archive quote'}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 font-semibold text-slate-500 hover:bg-slate-50"
                    >
                      {showArchived ? <ArchiveRestore size={14} /> : <Archive size={14} />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(quote)}
                      aria-label="Delete quote"
                      className="rounded-lg border border-slate-300 px-3 py-1.5 font-semibold text-slate-500 hover:bg-slate-50"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            {/* Real page numbers */}
            {pages > 1 && (
              <nav
                className="mt-5 flex flex-wrap items-center justify-center gap-2"
                aria-label="Pages"
              >
                {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setPage(n)}
                    className={`h-10 w-10 rounded-lg border-2 font-bold ${
                      n === currentPage
                        ? 'border-[#FF6B00] bg-[#FF6B00] text-white'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    {n}
                  </button>
                ))}
              </nav>
            )}
          </>
        )}
      </main>

      {/* Delete confirmation */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center">
            <p className="text-lg font-extrabold">Delete this quote?</p>
            <p className="mt-1 text-sm text-slate-600">
              {confirmDelete.job_title || confirmDelete.customer_name || 'Untitled quote'} —{' '}
              {money(Number(confirmDelete.total))}. This cannot be undone.
            </p>
            <div className="mt-4 grid gap-2">
              <button
                type="button"
                onClick={() => remove(confirmDelete)}
                className="rounded-xl bg-red-600 px-6 py-3 font-extrabold text-white"
              >
                Yes, delete it
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="rounded-xl border-2 border-slate-300 px-6 py-3 font-bold text-slate-700"
              >
                Keep it
              </button>
            </div>
          </div>
        </div>
      )}

      <SiteFooter />
    </div>
  );
}

type SpeechRecognitionLike = {
  lang: string;
  interimResults: boolean;
  onresult: (event: {
    results: { [index: number]: { [index: number]: { transcript: string } } };
  }) => void;
  onend: () => void;
  onerror: () => void;
  start: () => void;
};

// Formats an ISO date string with plain string parsing — no Date objects, so
// server and client HTML always match.
function formatDate(value: string): string {
  const datePart = String(value ?? '').slice(0, 10);
  const parts = datePart.split('-');
  if (parts.length === 3) {
    const [year, month, day] = parts;
    return `${day}/${month}/${year}`;
  }
  return datePart;
}
