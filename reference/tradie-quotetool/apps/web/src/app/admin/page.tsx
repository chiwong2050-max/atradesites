'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ShieldCheck,
  MessageSquare,
  Download,
  Check,
  Trash2,
  Search,
  ClipboardList,
  Users,
  Wrench,
  Inbox,
  Mic,
} from 'lucide-react';

type ContentType = 'quotes' | 'tradies' | 'job_requests' | 'feedback' | 'users';

const TABS: { id: ContentType; label: string; icon: typeof Wrench }[] = [
  { id: 'feedback', label: 'Feedback', icon: MessageSquare },
  { id: 'quotes', label: 'Quotes', icon: ClipboardList },
  { id: 'job_requests', label: 'Job requests', icon: Inbox },
  { id: 'tradies', label: 'Tradies', icon: Wrench },
  { id: 'users', label: 'Users', icon: Users },
];

type AdminStats = {
  counts: {
    tradies: number;
    quotes: number;
    job_requests: number;
    feedback_new: number;
    users: number;
    admins: number;
  };
  recentAudit: {
    actor: string;
    action: string;
    entity: string;
    entity_id: string | null;
    created_at: string;
  }[];
};

export default function AdminPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<ContentType>('feedback');
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [listening, setListening] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<{ type: ContentType; id: number } | null>(
    null
  );
  const [notice, setNotice] = useState<string | null>(null);

  const { data: stats } = useQuery<AdminStats>({
    queryKey: ['admin-stats'],
    queryFn: async () => {
      const res = await fetch('/api/admin/stats');
      if (!res.ok) throw new Error('Could not load admin stats');
      return res.json();
    },
  });

  const { data, isLoading, error } = useQuery<{
    items: Record<string, unknown>[];
    total: number;
    page: number;
    pages: number;
  }>({
    queryKey: ['admin-content', tab, search, page],
    queryFn: async () => {
      const params = new URLSearchParams({ type: tab, page: String(page) });
      if (search) params.set('search', search);
      const res = await fetch(`/api/admin/content?${params.toString()}`);
      if (!res.ok) throw new Error('Could not load content');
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
      setSearchInput(event.results[0][0].transcript); // fills the box only
    };
    recognition.onend = () => setListening(false);
    recognition.onerror = () => setListening(false);
    setListening(true);
    recognition.start();
  }

  async function patch(type: ContentType, id: number, fields: Record<string, unknown>) {
    const res = await fetch('/api/admin/content', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type, id, ...fields }),
    });
    if (res.ok) {
      setNotice('Saved');
      setTimeout(() => setNotice(null), 1500);
    } else {
      setNotice('Could not save');
      setTimeout(() => setNotice(null), 2500);
    }
    queryClient.invalidateQueries({ queryKey: ['admin-content'] });
    queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
  }

  async function remove(type: ContentType, id: number) {
    await fetch(`/api/admin/content?type=${type}&id=${id}`, { method: 'DELETE' });
    setConfirmDelete(null);
    queryClient.invalidateQueries({ queryKey: ['admin-content'] });
    queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
  }

  const items = data?.items ?? [];
  const pages = data?.pages ?? 1;
  const currentPage = data?.page ?? 1;

  function primaryLabel(item: Record<string, unknown>): string {
    return (
      (item.business_name as string) ||
      (item.job_title as string) ||
      (item.name as string) ||
      (item.message as string)?.slice(0, 60) ||
      `#${item.id}`
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <header className="bg-[#0B1F3A] px-4 py-3 text-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <Link href="/" className="flex items-center gap-2 font-extrabold">
            <ShieldCheck size={20} aria-hidden="true" />
            Admin
          </Link>
          <Link
            href="/dashboard"
            className="rounded-lg border border-white/30 px-3 py-1.5 text-sm font-semibold"
          >
            Dashboard
          </Link>
        </div>
      </header>

      <main id="main-content" className="mx-auto w-full max-w-4xl flex-1 px-4 py-6">
        {/* Real counts */}
        {stats && (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {[
              ['Tradies', stats.counts.tradies],
              ['Quotes', stats.counts.quotes],
              ['Requests', stats.counts.job_requests],
              ['New feedback', stats.counts.feedback_new],
              ['Users', stats.counts.users],
              ['Admins', stats.counts.admins],
            ].map(([label, value]) => (
              <div
                key={String(label)}
                className="rounded-xl border border-slate-200 bg-white p-3 text-center"
              >
                <p className="text-xl font-extrabold">{value}</p>
                <p className="text-[11px] font-bold text-slate-500">{label}</p>
              </div>
            ))}
          </div>
        )}

        {/* Tabs */}
        <nav aria-label="Admin sections" className="mt-4 flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                setPage(1);
                setSearch('');
                setSearchInput('');
              }}
              aria-current={tab === t.id ? 'page' : undefined}
              className={`flex min-h-[44px] items-center gap-1 rounded-full border-2 px-3 py-1.5 text-sm font-bold ${
                tab === t.id
                  ? 'border-[#FF6B00] bg-[#FF6B00] text-white'
                  : 'border-slate-300 bg-white text-slate-700'
              }`}
            >
              <t.icon size={14} aria-hidden="true" /> {t.label}
            </button>
          ))}
        </nav>

        {/* Search + CSV */}
        <div className="mt-3 flex flex-wrap gap-2">
          <label htmlFor="admin_search" className="sr-only">
            Search {tab}
          </label>
          <input
            id="admin_search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                setSearch(searchInput);
                setPage(1);
              }
            }}
            placeholder={`Search ${TABS.find((t) => t.id === tab)?.label.toLowerCase()}`}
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
          <a
            href={`/api/admin/export/${tab}`}
            className="flex min-h-[44px] items-center gap-1 rounded-xl border-2 border-slate-300 px-3 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            <Download size={16} aria-hidden="true" /> CSV
          </a>
        </div>

        {notice && (
          <p role="status" aria-live="polite" className="mt-2 font-semibold text-green-700">
            {notice}
          </p>
        )}

        {isLoading && <p className="mt-4 text-slate-500">Loading...</p>}
        {error && (
          <p role="alert" className="mt-4 font-semibold text-red-600">
            Could not load this list. If you are not an admin, ask an existing admin for access.
          </p>
        )}

        {!isLoading && !error && items.length === 0 && (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <p className="text-lg font-extrabold">Nothing here yet</p>
            <p className="mt-1 text-sm text-slate-600">
              {search
                ? 'Try a different search.'
                : `No ${TABS.find((t) => t.id === tab)?.label.toLowerCase()} found.`}
            </p>
          </div>
        )}

        <ul className="mt-4 space-y-3">
          {items.map((item) => (
            <li key={String(item.id)} className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-extrabold">{primaryLabel(item)}</p>
                  <p className="text-xs text-slate-500">
                    {String(item.created_at ?? '').slice(0, 10)}
                    {item.status ? ` · ${String(item.status)}` : ''}
                    {item.email ? ` · ${String(item.email)}` : ''}
                  </p>
                </div>
                <div className="flex shrink-0 gap-1">
                  {tab === 'feedback' && (
                    <button
                      type="button"
                      onClick={() =>
                        patch('feedback', Number(item.id), {
                          status: item.status === 'done' ? 'new' : 'done',
                        })
                      }
                      className="flex min-h-[44px] items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold hover:bg-slate-50"
                    >
                      <Check size={14} aria-hidden="true" />{' '}
                      {item.status === 'done' ? 'Reopen' : 'Done'}
                    </button>
                  )}
                  {tab === 'job_requests' && (
                    <button
                      type="button"
                      onClick={() =>
                        patch('job_requests', Number(item.id), {
                          status: item.status === 'closed' ? 'new' : 'closed',
                        })
                      }
                      className="flex min-h-[44px] items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold hover:bg-slate-50"
                    >
                      {item.status === 'closed' ? 'Reopen' : 'Close'}
                    </button>
                  )}
                  {tab === 'quotes' && (
                    <button
                      type="button"
                      onClick={() => patch('quotes', Number(item.id), { archived: !item.archived })}
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold hover:bg-slate-50"
                    >
                      {item.archived ? 'Unarchive' : 'Archive'}
                    </button>
                  )}
                  {tab === 'tradies' && (
                    <button
                      type="button"
                      onClick={() =>
                        patch('tradies', Number(item.id), { hidden: !item.show_phone })
                      }
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold hover:bg-slate-50"
                    >
                      {item.show_phone ? 'Hide contact' : 'Show contact'}
                    </button>
                  )}
                  {tab === 'users' && (
                    <button
                      type="button"
                      onClick={() =>
                        patch('users', Number(item.id), {
                          role: item.role === 'admin' ? 'user' : 'admin',
                        })
                      }
                      className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold hover:bg-slate-50"
                    >
                      {item.role === 'admin' ? 'Demote' : 'Make admin'}
                    </button>
                  )}
                  {tab !== 'users' && (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete({ type: tab, id: Number(item.id) })}
                      aria-label="Delete"
                      className="flex min-h-[44px] items-center rounded-lg border border-slate-300 px-3 py-1.5 text-slate-500 hover:bg-slate-50"
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
              {tab === 'feedback' && (
                <p className="mt-2 text-sm text-slate-700">{String(item.message ?? '')}</p>
              )}
              {tab === 'job_requests' && (
                <p className="mt-2 line-clamp-2 text-sm text-slate-700">
                  {String(item.description ?? '')}
                </p>
              )}
              {tab === 'quotes' && (
                <p className="mt-2 text-sm text-slate-700">
                  {String(item.customer_name ?? 'No customer')} · $
                  {Number(item.total ?? 0).toFixed(2)}
                </p>
              )}
            </li>
          ))}
        </ul>

        {pages > 1 && (
          <nav className="mt-5 flex flex-wrap items-center justify-center gap-2" aria-label="Pages">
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

        {/* Recent audit log */}
        {stats && stats.recentAudit.length > 0 && (
          <section className="mt-8">
            <h2 className="text-lg font-extrabold">Recent admin activity</h2>
            <ul className="mt-2 space-y-1 text-xs text-slate-600">
              {stats.recentAudit.map((entry, index) => (
                <li key={index} className="rounded-lg bg-slate-50 px-3 py-2">
                  {String(entry.created_at).slice(0, 16).replace('T', ' ')} · {entry.action} ·{' '}
                  {entry.entity} #{String(entry.entity_id ?? '—')}
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>

      {/* Delete confirmation */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center">
            <p className="text-lg font-extrabold">
              Delete this {confirmDelete.type.replace('_', ' ')}?
            </p>
            <p className="mt-1 text-sm text-slate-600">This cannot be undone.</p>
            <div className="mt-4 grid gap-2">
              <button
                type="button"
                onClick={() => remove(confirmDelete.type, confirmDelete.id)}
                className="min-h-[44px] rounded-xl bg-red-600 px-6 py-3 font-extrabold text-white"
              >
                Yes, delete it
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="min-h-[44px] rounded-xl border-2 border-slate-300 px-6 py-3 font-bold text-slate-700"
              >
                Keep it
              </button>
            </div>
          </div>
        </div>
      )}

      <footer className="mt-12 border-t border-slate-200 bg-white px-4 py-6 text-center text-sm text-slate-600">
        <Link href="/" className="font-bold text-[#0B1F3A] hover:underline">
          TradieQuoteTool home
        </Link>
        <p className="mt-1 text-xs text-slate-500">Estimates only — no payments taken.</p>
      </footer>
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
