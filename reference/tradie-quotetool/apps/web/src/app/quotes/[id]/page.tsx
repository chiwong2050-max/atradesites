'use client';

import { use } from 'react';
import { useQuery } from '@tanstack/react-query';
import { FileText } from 'lucide-react';
import { money } from '@/lib/pricing';

type Quote = {
  id: number;
  job_title: string | null;
  customer_name: string | null;
  total: string | number;
  status: string;
};

// Read-only preview of the customer view for the signed-in tradie.
export default function QuotePreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data, isLoading, error } = useQuery<{ quote: Quote }>({
    queryKey: ['quote', id],
    queryFn: async () => {
      const res = await fetch(`/api/quotes/${id}`);
      if (!res.ok) throw new Error('Could not load the quote');
      return res.json();
    },
  });

  if (isLoading) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-10">
        <p className="text-slate-500">Loading...</p>
      </main>
    );
  }
  if (error || !data?.quote) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-10">
        <p className="font-semibold text-red-600">Could not load this quote.</p>
      </main>
    );
  }
  const quote = data.quote;

  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <h1 className="flex items-center gap-2 text-2xl font-extrabold">
        <FileText className="text-[#FF6B00]" /> {quote.job_title || 'Quote'}
      </h1>
      <p className="mt-1 text-sm text-slate-600">
        Customer view · {quote.customer_name || 'No customer set'} · Status: {quote.status}
      </p>
      <div className="mt-4 rounded-2xl border border-slate-200 bg-white p-5">
        <p className="text-sm text-slate-600">
          This is a read-only preview. The customer sees the full itemised quote, your business
          details, the estimate-only notice, and Accept / Decline buttons.
        </p>
        <p className="mt-3 text-3xl font-extrabold text-[#FF6B00]">{money(Number(quote.total))}</p>
      </div>
      <p className="mt-4 text-sm text-slate-600">
        To see exactly what your customer sees, open the share link from the quote editor.
      </p>
    </main>
  );
}
