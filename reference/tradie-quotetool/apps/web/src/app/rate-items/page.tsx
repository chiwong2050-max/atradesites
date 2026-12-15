'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Tags, Plus, Trash2, Search, Mic } from 'lucide-react';
import { money } from '@/lib/pricing';

type RateItem = {
  id: number;
  name: string;
  unit: string;
  unit_price: string | number;
  trade: string | null;
  is_active: boolean;
};

const UNITS = ['hour', 'each', 'metre', 'square metre', 'day'];

export default function RateItemsPage() {
  const queryClient = useQueryClient();
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [listening, setListening] = useState(false);
  const [newItem, setNewItem] = useState({ name: '', unit: 'hour', unit_price: '', trade: '' });
  const [addError, setAddError] = useState<string | null>(null);

  const { data, isLoading, error } = useQuery<{ items: RateItem[] }>({
    queryKey: ['rate-items'],
    queryFn: async () => {
      const res = await fetch('/api/rate-items');
      if (!res.ok) throw new Error('Could not load rate items');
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

  async function addItem() {
    setAddError(null);
    const res = await fetch('/api/rate-items', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: newItem.name,
        unit: newItem.unit,
        unit_price: parseFloat(newItem.unit_price) || 0,
        trade: newItem.trade || null,
      }),
    });
    if (!res.ok) {
      const payload = await res.json().catch(() => ({}));
      setAddError(payload.error || 'Could not add the item.');
      return;
    }
    setNewItem({ name: '', unit: 'hour', unit_price: '', trade: '' });
    queryClient.invalidateQueries({ queryKey: ['rate-items'] });
  }

  async function toggleActive(item: RateItem) {
    await fetch('/api/rate-items', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: item.id, is_active: !item.is_active }),
    });
    queryClient.invalidateQueries({ queryKey: ['rate-items'] });
  }

  async function remove(item: RateItem) {
    await fetch(`/api/rate-items?id=${item.id}`, { method: 'DELETE' });
    queryClient.invalidateQueries({ queryKey: ['rate-items'] });
  }

  const items = (data?.items ?? []).filter((item) =>
    search ? item.name.toLowerCase().includes(search.toLowerCase()) : true
  );

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeaderSimple />
      <main id="main-content" className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold sm:text-3xl">
          <Tags className="text-[#FF6B00]" aria-hidden="true" /> Rate items
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Your go-to prices. Add them to quotes with one tap in the quote builder.
        </p>

        {/* Add form */}
        <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
          <h2 className="font-extrabold">Add a rate item</h2>
          {addError && <p className="mt-2 font-semibold text-red-600">{addError}</p>}
          <div className="mt-3 grid gap-3 sm:grid-cols-4">
            <input
              value={newItem.name}
              onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
              placeholder="e.g. Call-out fee"
              className="rounded-xl border-2 border-slate-300 p-3 sm:col-span-2"
            />
            <select
              value={newItem.unit}
              onChange={(e) => setNewItem({ ...newItem, unit: e.target.value })}
              className="rounded-xl border-2 border-slate-300 p-3"
            >
              {UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
            <input
              type="number"
              min="0"
              step="0.5"
              value={newItem.unit_price}
              onChange={(e) => setNewItem({ ...newItem, unit_price: e.target.value })}
              placeholder="Price $"
              className="rounded-xl border-2 border-slate-300 p-3"
            />
          </div>
          <button
            type="button"
            onClick={addItem}
            disabled={!newItem.name.trim()}
            className="mt-3 flex items-center gap-1 rounded-xl bg-[#FF6B00] px-5 py-2.5 font-extrabold text-white disabled:opacity-50"
          >
            <Plus size={16} /> Add item
          </button>
        </section>

        {/* Search */}
        <div className="mt-4 flex gap-2">
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') setSearch(searchInput);
            }}
            placeholder="Search your items"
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
            onClick={() => setSearch(searchInput)}
            className="flex items-center gap-1 rounded-xl bg-[#0B1F3A] px-4 text-sm font-bold text-white"
          >
            <Search size={16} /> Search
          </button>
        </div>

        {isLoading && <p className="mt-4 text-slate-500">Loading items...</p>}
        {error && (
          <p className="mt-4 font-semibold text-red-600">Could not load your rate items.</p>
        )}

        {!isLoading && !error && items.length === 0 && (
          <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-8 text-center">
            <p className="text-lg font-extrabold">No rate items yet</p>
            <p className="mt-1 text-sm text-slate-600">
              Add your common jobs above to build quotes faster.
            </p>
          </div>
        )}

        {!isLoading && items.length > 0 && (
          <>
            <p className="mt-4 text-sm font-bold text-slate-600">
              {items.length} item{items.length === 1 ? '' : 's'}
            </p>
            <ul className="mt-2 space-y-2">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3"
                >
                  <div className="min-w-0">
                    <p className="font-bold">{item.name}</p>
                    <p className="text-sm text-slate-600">
                      {money(Number(item.unit_price))} per {item.unit}
                      {item.trade ? ` · ${item.trade}` : ''}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleActive(item)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                        item.is_active
                          ? 'bg-green-100 text-green-800'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {item.is_active ? 'Active' : 'Hidden'}
                    </button>
                    <button
                      type="button"
                      onClick={() => remove(item)}
                      aria-label="Delete item"
                      className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-red-600"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}
      </main>
      <SiteFooterSimple />
    </div>
  );
}

function SiteHeaderSimple() {
  return (
    <header className="bg-[#0B1F3A] px-4 py-3 text-white">
      <div className="mx-auto flex max-w-3xl items-center justify-between">
        <Link href="/" className="font-extrabold">
          Tradie<span className="text-[#FF6B00]">QuoteTool</span>
        </Link>
        <Link
          href="/quotes"
          className="rounded-lg border border-white/30 px-3 py-1.5 text-sm font-semibold"
        >
          Quotes
        </Link>
      </div>
    </header>
  );
}

function SiteFooterSimple() {
  return (
    <footer className="mt-12 border-t border-slate-200 bg-white px-4 py-6 text-center text-sm text-slate-600">
      <Link href="/" className="font-bold text-[#0B1F3A] hover:underline">
        TradieQuoteTool home
      </Link>
      <p className="mt-1 text-xs text-slate-500">Estimates only — no payments taken.</p>
    </footer>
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
