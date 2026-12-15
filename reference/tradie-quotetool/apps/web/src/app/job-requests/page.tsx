'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Inbox, Phone, Mail, FileText, Mic, Search, Download, X } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

type JobRequest = {
  id: number;
  name: string;
  email: string | null;
  phone: string | null;
  suburb: string | null;
  postcode: string | null;
  trade: string | null;
  description: string;
  preferred_time: string | null;
  photos: string[];
  status: string;
  notes: string | null;
  created_at: string;
};

const STATUSES = [
  { id: '', label: 'All' },
  { id: 'new', label: 'New' },
  { id: 'contacted', label: 'Contacted' },
  { id: 'quoted', label: 'Quoted' },
  { id: 'closed', label: 'Closed' },
];

const STATUS_COLORS: Record<string, string> = {
  new: 'bg-orange-100 text-orange-800',
  contacted: 'bg-blue-100 text-blue-800',
  quoted: 'bg-amber-100 text-amber-800',
  closed: 'bg-slate-200 text-slate-600',
};

export default function JobRequestsPage() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [listening, setListening] = useState(false);
  const [detailId, setDetailId] = useState<number | null>(null);
  const [noteText, setNoteText] = useState('');
  const [noteSaved, setNoteSaved] = useState(false);

  const { data, isLoading, error } = useQuery<{
    requests: JobRequest[];
    total: number;
    page: number;
    pages: number;
    newCount: number;
  }>({
    queryKey: ['job-requests', status, search, page],
    queryFn: async () => {
      const params = new URLSearchParams({ page: String(page) });
      if (status) params.set('status', status);
      if (search) params.set('search', search);
      const res = await fetch(`/api/job-requests?${params.toString()}`);
      if (!res.ok) throw new Error('Could not load job requests');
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

  async function updateRequest(id: number, patch: Record<string, unknown>) {
    await fetch('/api/job-requests', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, ...patch }),
    });
    queryClient.invalidateQueries({ queryKey: ['job-requests'] });
  }

  async function saveNote(request: JobRequest) {
    await updateRequest(request.id, { notes: noteText });
    setNoteSaved(true);
    setTimeout(() => setNoteSaved(false), 2000);
  }

  const requests = data?.requests ?? [];
  const total = data?.total ?? 0;
  const pages = data?.pages ?? 1;
  const currentPage = data?.page ?? 1;
  const newCount = data?.newCount ?? 0;
  const detail = detailId !== null ? (requests.find((r) => r.id === detailId) ?? null) : null;

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold sm:text-3xl">
          <Inbox className="text-[#FF6B00]" aria-hidden="true" /> Job requests
        </h1>
        <a
          href="/api/job-requests/export"
          className="flex items-center gap-1 rounded-lg border-2 border-slate-300 px-3 py-2 text-sm font-bold text-slate-700 hover:bg-slate-50"
        >
          <Download size={16} aria-hidden="true" /> CSV
        </a>
        <p className="mt-1 text-sm text-slate-600">Jobs customers sent from your public page.</p>

        {/* Status filters */}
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
              {s.id === 'new' && newCount > 0 && (
                <span className="ml-1.5 rounded-full bg-[#FF6B00] px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                  {newCount}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Search with visible Search button + voice fill */}
        <div className="mt-3 flex gap-2">
          <label htmlFor="jr_search" className="sr-only">
            Search job requests
          </label>
          <input
            id="jr_search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                setSearch(searchInput);
                setPage(1);
              }
            }}
            placeholder="Search name, suburb or description"
            className="min-w-0 flex-1 rounded-xl border-2 border-slate-300 p-3"
          />
          <button
            type="button"
            onClick={startListening}
            aria-label="Voice fill"
            className="flex min-h-[44px] items-center gap-1 rounded-xl border-2 border-slate-300 px-3 text-sm font-bold hover:bg-slate-100"
          >
            <Mic size={18} aria-hidden="true" /> {listening ? 'Listening...' : 'Voice'}
          </button>
          <button
            type="button"
            onClick={() => {
              setSearch(searchInput);
              setPage(1);
            }}
            className="flex min-h-[44px] items-center gap-1 rounded-xl bg-[#0B1F3A] px-4 text-sm font-bold text-white"
          >
            <Search size={16} aria-hidden="true" /> Search
          </button>
        </div>

        {isLoading && <p className="mt-4 text-slate-500">Loading requests...</p>}
        {error && (
          <p role="alert" className="mt-4 font-semibold text-red-600">
            Could not load job requests. Please try again.
          </p>
        )}

        {!isLoading && !error && requests.length === 0 && (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <p className="text-lg font-extrabold">
              {data?.rudeSearch ? 'No matches' : 'No job requests yet'}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              {data?.rudeSearch
                ? 'Try a customer name, a suburb, or clear the search to see all requests.'
                : search || status
                  ? 'Try a different search or filter.'
                  : 'Share your public page link with customers — find it in '}
              {!data?.rudeSearch && !search && !status && (
                <Link href="/settings" className="font-bold text-[#FF6B00] hover:underline">
                  Settings
                </Link>
              )}
            </p>
          </div>
        )}

        {!isLoading && requests.length > 0 && (
          <>
            <p className="mt-4 text-sm font-bold text-slate-600">
              {total} request{total === 1 ? '' : 's'} found
            </p>
            <ul className="mt-2 space-y-3">
              {requests.map((request) => (
                <li key={request.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                  <button
                    type="button"
                    onClick={() => setDetailId(request.id)}
                    className="flex w-full items-start justify-between gap-3 text-left"
                  >
                    <div className="min-w-0">
                      <p className="font-extrabold">
                        {request.name}
                        {request.status === 'new' && (
                          <span className="ml-2 rounded-full bg-[#FF6B00] px-2 py-0.5 text-[10px] font-extrabold text-white">
                            NEW
                          </span>
                        )}
                      </p>
                      <p className="text-sm text-slate-600">
                        {request.suburb || 'No suburb'} ·{' '}
                        <span suppressHydrationWarning>{formatDate(request.created_at)}</span>
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${STATUS_COLORS[request.status] ?? 'bg-slate-100'}`}
                    >
                      {request.status}
                    </span>
                  </button>
                  <p className="mt-2 line-clamp-2 text-sm text-slate-700">{request.description}</p>
                  <div className="mt-3 flex flex-wrap gap-2 text-sm">
                    <button
                      type="button"
                      onClick={() => setDetailId(request.id)}
                      className="min-h-[44px] rounded-lg border border-slate-300 px-3 py-1.5 font-semibold hover:bg-slate-50"
                    >
                      View details
                    </button>
                    <Link
                      href={`/quotes/new?request=${request.id}`}
                      className="flex min-h-[44px] items-center gap-1 rounded-lg bg-[#FF6B00] px-3 py-1.5 font-bold text-white"
                    >
                      <FileText size={14} aria-hidden="true" /> Make a quote
                    </Link>
                    {request.phone && (
                      <a
                        href={`tel:${request.phone}`}
                        className="flex min-h-[44px] items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 font-semibold text-[#0B1F3A] hover:bg-slate-50"
                      >
                        <Phone size={14} aria-hidden="true" /> Call
                      </a>
                    )}
                    {request.email && (
                      <a
                        href={`mailto:${request.email}`}
                        className="flex min-h-[44px] items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 font-semibold text-[#0B1F3A] hover:bg-slate-50"
                      >
                        <Mail size={14} aria-hidden="true" /> Email
                      </a>
                    )}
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
                    aria-current={n === currentPage ? 'page' : undefined}
                    className={`h-11 w-11 rounded-lg border-2 font-bold ${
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

      {/* Detail view — full-screen sheet on mobile, dialog on desktop */}
      {detail && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 sm:items-center sm:p-4">
          <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-white p-5 sm:rounded-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-lg font-extrabold">{detail.name}</p>
                <p className="text-sm text-slate-600">
                  <span suppressHydrationWarning>{formatDate(detail.created_at)}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailId(null)}
                aria-label="Close details"
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100"
              >
                <X size={20} />
              </button>
            </div>

            <span
              className={`mt-2 inline-block rounded-full px-2 py-0.5 text-xs font-bold ${STATUS_COLORS[detail.status] ?? 'bg-slate-100'}`}
            >
              {detail.status}
            </span>

            {/* All fields */}
            <dl className="mt-4 space-y-2 text-sm">
              {detail.phone && (
                <div>
                  <dt className="text-xs font-bold uppercase text-slate-500">Phone</dt>
                  <dd>
                    <a
                      href={`tel:${detail.phone}`}
                      className="font-bold text-[#0B1F3A] hover:underline"
                    >
                      {detail.phone}
                    </a>
                  </dd>
                </div>
              )}
              {detail.email && (
                <div>
                  <dt className="text-xs font-bold uppercase text-slate-500">Email</dt>
                  <dd>
                    <a
                      href={`mailto:${detail.email}`}
                      className="font-bold text-[#0B1F3A] hover:underline"
                    >
                      {detail.email}
                    </a>
                  </dd>
                </div>
              )}
              {(detail.suburb || detail.postcode) && (
                <div>
                  <dt className="text-xs font-bold uppercase text-slate-500">Suburb</dt>
                  <dd className="font-bold">
                    {[detail.suburb, detail.postcode].filter(Boolean).join(' ')}
                  </dd>
                </div>
              )}
              {detail.trade && (
                <div>
                  <dt className="text-xs font-bold uppercase text-slate-500">Trade</dt>
                  <dd className="font-bold capitalize">{detail.trade}</dd>
                </div>
              )}
              {detail.preferred_time && (
                <div>
                  <dt className="text-xs font-bold uppercase text-slate-500">Preferred time</dt>
                  <dd className="font-bold">{detail.preferred_time}</dd>
                </div>
              )}
              <div>
                <dt className="text-xs font-bold uppercase text-slate-500">Job description</dt>
                <dd className="whitespace-pre-wrap text-slate-700">{detail.description}</dd>
              </div>
            </dl>

            {/* Photos */}
            {detail.photos && detail.photos.length > 0 && (
              <div className="mt-4">
                <p className="text-xs font-bold uppercase text-slate-500">Photos</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {detail.photos.map((photo, index) => (
                    <a key={index} href={photo} target="_blank" rel="noreferrer">
                      <img
                        src={photo}
                        alt={`Job photo ${index + 1}`}
                        className="h-20 w-20 rounded-lg border border-slate-200 object-cover"
                      />
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Status buttons */}
            <div className="mt-4">
              <p className="text-xs font-bold uppercase text-slate-500">Status</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {STATUSES.filter((s) => s.id).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => updateRequest(detail.id, { status: s.id })}
                    className={`rounded-full border-2 px-3 py-1.5 text-sm font-bold ${
                      detail.status === s.id
                        ? 'border-[#FF6B00] bg-[#FF6B00] text-white'
                        : 'border-slate-300 bg-white text-slate-700'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Notes box */}
            <div className="mt-4">
              <label className="text-xs font-bold uppercase text-slate-500" htmlFor="detail_notes">
                Your private notes
              </label>
              <textarea
                id="detail_notes"
                rows={3}
                value={noteText || detail.notes || ''}
                onChange={(e) => setNoteText(e.target.value)}
                onFocus={() => setNoteText(detail.notes ?? '')}
                placeholder="Notes about this job — only you see these."
                className="mt-1 w-full rounded-xl border-2 border-slate-300 p-3 text-sm"
              />
              <div className="mt-2 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => saveNote(detail)}
                  className="rounded-lg bg-[#0B1F3A] px-4 py-2 text-sm font-bold text-white"
                >
                  Save note
                </button>
                {noteSaved && <span className="text-sm font-bold text-green-700">Saved!</span>}
              </div>
            </div>

            {/* Actions */}
            <div className="mt-4 grid gap-2">
              <Link
                href={`/quotes/new?request=${detail.id}`}
                className="flex items-center justify-center gap-2 rounded-xl bg-[#FF6B00] px-6 py-3.5 font-extrabold text-white"
              >
                <FileText size={18} /> Make a quote from this request
              </Link>
              <div className="grid grid-cols-2 gap-2">
                {detail.phone && (
                  <a
                    href={`tel:${detail.phone}`}
                    className="flex items-center justify-center gap-1 rounded-xl border-2 border-slate-300 px-4 py-3 font-bold text-slate-700"
                  >
                    <Phone size={16} /> Call
                  </a>
                )}
                {detail.email && (
                  <a
                    href={`mailto:${detail.email}`}
                    className="flex items-center justify-center gap-1 rounded-xl border-2 border-slate-300 px-4 py-3 font-bold text-slate-700"
                  >
                    <Mail size={16} /> Email
                  </a>
                )}
              </div>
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

// Formats an ISO timestamp with plain string parsing — no Date objects, so
// server and client HTML always match.
function formatDate(value: string): string {
  const s = String(value ?? '');
  const datePart = s.slice(0, 10);
  const parts = datePart.split('-');
  if (parts.length === 3) {
    const [year, month, day] = parts;
    return `${day}/${month}/${year}`;
  }
  return datePart;
}
