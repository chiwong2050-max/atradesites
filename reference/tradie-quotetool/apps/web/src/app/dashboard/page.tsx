'use client';

import { useQuery } from '@tanstack/react-query';
import Link from 'next/link';
import { LayoutDashboard, FileText, Inbox, DollarSign, Plus } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { money } from '@/lib/pricing';

type Stats = {
  quotesThisMonth: number;
  acceptedValue: number;
  acceptedCount: number;
  sentCount: number;
  newRequests: number;
};

export default function DashboardPage() {
  const { data, isLoading, error } = useQuery<Stats>({
    queryKey: ['stats'],
    queryFn: async () => {
      const res = await fetch('/api/stats');
      if (!res.ok) throw new Error('Could not load your numbers');
      return res.json();
    },
  });

  const stats: Stats = data ?? {
    quotesThisMonth: 0,
    acceptedValue: 0,
    acceptedCount: 0,
    sentCount: 0,
    newRequests: 0,
  };

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold sm:text-3xl">
          <LayoutDashboard className="text-[#FF6B00]" aria-hidden="true" /> My dashboard
        </h1>
        <p className="mt-1 text-sm text-slate-600">Your real numbers — nothing made up.</p>

        {isLoading && <p className="mt-4 text-slate-500">Loading your numbers...</p>}
        {error && (
          <p className="mt-4 font-semibold text-red-600">
            Could not load your numbers. Please try again.
          </p>
        )}

        {!isLoading && !error && (
          <>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <FileText size={20} className="text-[#FF6B00]" />
                <p className="mt-1 text-3xl font-extrabold">{stats.quotesThisMonth}</p>
                <p className="text-xs font-bold text-slate-500">Quotes this month</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <DollarSign size={20} className="text-green-600" />
                <p className="mt-1 text-3xl font-extrabold">{money(stats.acceptedValue)}</p>
                <p className="text-xs font-bold text-slate-500">Accepted value</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <FileText size={20} className="text-blue-500" />
                <p className="mt-1 text-3xl font-extrabold">{stats.sentCount}</p>
                <p className="text-xs font-bold text-slate-500">Sent / viewed</p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-4">
                <Inbox size={20} className="text-amber-500" />
                <p className="mt-1 text-3xl font-extrabold">{stats.newRequests}</p>
                <p className="text-xs font-bold text-slate-500">New job requests</p>
              </div>
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              <Link
                href="/quotes/new"
                className="flex items-center justify-center gap-2 rounded-xl bg-[#FF6B00] px-6 py-4 text-lg font-extrabold text-white"
              >
                <Plus size={20} /> Build a quote
              </Link>
              <Link
                href="/job-requests"
                className="flex items-center justify-center rounded-xl border-2 border-slate-300 px-6 py-4 font-bold text-slate-700"
              >
                Check job requests
              </Link>
            </div>
          </>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
