'use client';

import { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Settings, Copy, ExternalLink } from 'lucide-react';
import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

type Tradie = {
  id: number;
  business_name: string;
  page_slug: string;
  phone: string | null;
  email: string | null;
  suburb: string | null;
  state_region: string | null;
  trade: string;
  hourly_rate: string | number;
  call_out_fee: string | number;
  minimum_charge: string | number;
  materials_markup_percent: string | number;
  gst_registered: boolean;
  gst_percent: string | number;
  terms_note: string | null;
  abn_text: string | null;
  logo_url: string | null;
  listing_url: string | null;
};

export default function SettingsPage() {
  const { data, isLoading } = useQuery<{ tradie: Tradie | null }>({
    queryKey: ['my-tradie'],
    queryFn: async () => {
      const res = await fetch('/api/tradie');
      if (!res.ok) throw new Error('Could not load your settings');
      return res.json();
    },
  });
  const queryClient = useQueryClient();
  const [listingInput, setListingInput] = useState<string | null>(null);
  const [listingSaved, setListingSaved] = useState(false);
  const [embedCopied, setEmbedCopied] = useState(false);

  const tradie = data?.tradie ?? null;
  const publicUrl =
    tradie?.page_slug && typeof window !== 'undefined'
      ? `${window.location.origin}/t/${tradie.page_slug}`
      : '';
  const embedCode =
    typeof window !== 'undefined'
      ? `<iframe src="${window.location.origin}/embed" style="width:100%;border:0;min-height:900px" title="Free quote estimate tool"></iframe>`
      : '';

  async function copyPublicUrl() {
    if (!publicUrl) return;
    try {
      await navigator.clipboard.writeText(publicUrl);
    } catch {
      window.prompt('Copy this link:', publicUrl);
    }
  }

  async function copyEmbedCode() {
    if (!embedCode) return;
    try {
      await navigator.clipboard.writeText(embedCode);
      setEmbedCopied(true);
      setTimeout(() => setEmbedCopied(false), 2000);
    } catch {
      window.prompt('Copy this code:', embedCode);
    }
  }

  async function saveListingUrl() {
    if (!tradie) return;
    const res = await fetch('/api/tradie', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...tradie, listing_url: listingInput ?? tradie.listing_url ?? '' }),
    });
    if (res.ok) {
      setListingSaved(true);
      setTimeout(() => setListingSaved(false), 2000);
      queryClient.invalidateQueries({ queryKey: ['my-tradie'] });
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="mx-auto w-full max-w-2xl flex-1 px-4 py-6">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold sm:text-3xl">
          <Settings className="text-[#FF6B00]" aria-hidden="true" /> Settings
        </h1>

        {isLoading && <p className="mt-4 text-slate-500">Loading...</p>}

        {!isLoading && !tradie && (
          <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-6 text-center">
            <p className="font-extrabold">You haven&apos;t set up your business yet</p>
            <Link
              href="/setup"
              className="mt-3 inline-block rounded-xl bg-[#FF6B00] px-6 py-3 font-extrabold text-white"
            >
              Set up my business
            </Link>
          </div>
        )}

        {tradie && (
          <>
            {/* Public page link */}
            <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
              <h2 className="font-extrabold">Your public page</h2>
              <p className="mt-1 text-sm text-slate-600">
                Share this link with customers so they can see your details and request a job.
              </p>
              <p className="mt-2 break-all rounded-lg bg-slate-50 p-3 font-mono text-xs">
                {publicUrl}
              </p>
              <div className="mt-2 flex gap-2">
                <button
                  type="button"
                  onClick={copyPublicUrl}
                  className="flex items-center gap-1 rounded-lg border-2 border-slate-300 px-4 py-2 text-sm font-bold hover:bg-slate-50"
                >
                  <Copy size={14} /> Copy link
                </button>
                <a
                  href={`/t/${tradie.page_slug}`}
                  target="_blank"
                  rel="noreferrer"
                  className="flex items-center gap-1 rounded-lg border-2 border-slate-300 px-4 py-2 text-sm font-bold hover:bg-slate-50"
                >
                  <ExternalLink size={14} /> Open page
                </a>
              </div>
            </section>

            {/* Embed code */}
            <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
              <h2 className="font-extrabold">Put the estimate tool on your own website</h2>
              <p className="mt-1 text-sm text-slate-600">
                Paste this iframe code into your site (or a WordPress Custom HTML block) to show the
                quick estimate tool. Full instructions in the embed guide.
              </p>
              <pre className="mt-2 overflow-x-auto rounded-lg bg-slate-50 p-3 font-mono text-xs">
                {embedCode}
              </pre>
              <button
                type="button"
                onClick={copyEmbedCode}
                className="mt-2 flex items-center gap-1 rounded-lg border-2 border-slate-300 px-4 py-2 text-sm font-bold hover:bg-slate-50"
              >
                <Copy size={14} /> {embedCopied ? 'Copied!' : 'Copy embed code'}
              </button>
            </section>

            {/* Listing link */}
            <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
              <h2 className="font-extrabold">Your directory listing link</h2>
              <p className="mt-1 text-sm text-slate-600">
                Paste the web address of your listing on a directory site (e.g. aussieplatform.app).
                It shows as a link on your public page.
              </p>
              <input
                type="url"
                value={listingInput ?? tradie.listing_url ?? ''}
                onChange={(e) => setListingInput(e.target.value)}
                placeholder="https://aussieplatform.app/listing/your-business"
                className="mt-2 w-full rounded-xl border-2 border-slate-300 p-3 text-base"
              />
              <div className="mt-2 flex items-center gap-3">
                <button
                  type="button"
                  onClick={saveListingUrl}
                  className="rounded-lg bg-[#0B1F3A] px-4 py-2 text-sm font-bold text-white"
                >
                  Save link
                </button>
                {listingSaved && <span className="text-sm font-bold text-green-700">Saved!</span>}
              </div>
            </section>

            {/* Business summary */}
            <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
              <h2 className="font-extrabold">Business details</h2>
              <dl className="mt-2 space-y-1 text-sm">
                <div className="flex justify-between">
                  <dt className="text-slate-500">Business name</dt>
                  <dd className="font-bold">{tradie.business_name}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Trade</dt>
                  <dd className="font-bold capitalize">{tradie.trade}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Phone</dt>
                  <dd className="font-bold">{tradie.phone || '—'}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Email</dt>
                  <dd className="font-bold">{tradie.email || '—'}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Area</dt>
                  <dd className="font-bold">
                    {[tradie.suburb, tradie.state_region].filter(Boolean).join(' ') || '—'}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Hourly rate</dt>
                  <dd className="font-bold">${Number(tradie.hourly_rate).toFixed(0)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Call-out fee</dt>
                  <dd className="font-bold">${Number(tradie.call_out_fee).toFixed(0)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Minimum charge</dt>
                  <dd className="font-bold">${Number(tradie.minimum_charge).toFixed(0)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">Materials markup</dt>
                  <dd className="font-bold">
                    {Number(tradie.materials_markup_percent).toFixed(0)}%
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-slate-500">GST</dt>
                  <dd className="font-bold">
                    {tradie.gst_registered
                      ? `Registered (${Number(tradie.gst_percent).toFixed(0)}%)`
                      : 'Not registered'}
                  </dd>
                </div>
                {tradie.abn_text && (
                  <div className="flex justify-between">
                    <dt className="text-slate-500">ABN</dt>
                    <dd className="font-bold">{tradie.abn_text}</dd>
                  </div>
                )}
              </dl>
              <Link
                href="/setup"
                className="mt-3 inline-block font-bold text-[#FF6B00] hover:underline"
              >
                Edit business details →
              </Link>
            </section>

            <section className="mt-4 grid gap-3 sm:grid-cols-2">
              <Link
                href="/rate-items"
                className="rounded-2xl border border-slate-200 bg-white p-4 font-bold hover:border-[#FF6B00]"
              >
                Manage rate items →
              </Link>
              <Link
                href="/account/logout"
                className="rounded-2xl border border-slate-200 bg-white p-4 font-bold hover:border-[#FF6B00]"
              >
                Sign out →
              </Link>
            </section>
          </>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
