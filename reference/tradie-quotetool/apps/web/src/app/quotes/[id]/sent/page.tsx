'use client';

import { use, useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { CheckCircle2, Copy, Mail, MessageSquare, Printer } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { money, shareMessage } from '@/lib/pricing';

type Quote = {
  id: number;
  share_code: string;
  customer_name: string | null;
  customer_email: string | null;
  customer_phone: string | null;
  job_title: string | null;
  total: string | number;
};

type Tradie = { business_name: string };

export default function QuoteSentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const { data } = useQuery<{ quote: Quote }>({
    queryKey: ['quote', id],
    queryFn: async () => {
      const res = await fetch(`/api/quotes/${id}`);
      if (!res.ok) throw new Error('Could not load the quote');
      return res.json();
    },
  });
  const { data: tradieData } = useQuery<{ tradie: Tradie | null }>({
    queryKey: ['my-tradie'],
    queryFn: async () => {
      const res = await fetch('/api/tradie');
      if (!res.ok) throw new Error('Could not load your business details');
      return res.json();
    },
  });

  const quote = data?.quote ?? null;
  const businessName = tradieData?.tradie?.business_name ?? 'your tradie';
  const [copied, setCopied] = useState(false);

  const shareUrl =
    quote && typeof window !== 'undefined' ? `${window.location.origin}/q/${quote.share_code}` : '';
  const message = quote
    ? shareMessage({
        businessName,
        customerName: quote.customer_name,
        jobTitle: quote.job_title,
        total: Number(quote.total),
        url: shareUrl,
      })
    : '';
  const mailtoHref = quote
    ? `mailto:${encodeURIComponent(quote.customer_email ?? '')}?subject=${encodeURIComponent(
        `Your quote: ${quote.job_title ?? 'the job'}`
      )}&body=${encodeURIComponent(message)}`
    : '#';
  const smsHref = quote
    ? `sms:${encodeURIComponent(quote.customer_phone ?? '')}?&body=${encodeURIComponent(message)}`
    : '#';

  async function copyMessage() {
    if (!message) return;
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy this message:', message);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="mx-auto w-full max-w-2xl flex-1 px-4 py-8">
        <div className="rounded-2xl bg-green-50 p-6 text-center">
          <CheckCircle2 size={48} className="mx-auto text-green-600" />
          <h1 className="mt-2 text-2xl font-extrabold">Quote marked as sent</h1>
          <p className="mt-1 text-sm text-slate-600">
            {quote
              ? `Total ${money(Number(quote.total))} — copy the message below into your own email or text app.`
              : 'Loading...'}
          </p>
        </div>

        {quote && (
          <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="font-extrabold">Your message — ready to paste</h2>
            <pre className="mt-2 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 font-sans text-sm text-slate-800">
              {message}
            </pre>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={copyMessage}
                className="flex items-center gap-1 rounded-lg border-2 border-slate-300 px-4 py-2 text-sm font-bold hover:bg-slate-50"
              >
                <Copy size={16} /> {copied ? 'Copied!' : 'Copy message'}
              </button>
              <a
                href={mailtoHref}
                className="flex items-center gap-1 rounded-lg border-2 border-slate-300 px-4 py-2 text-sm font-bold hover:bg-slate-50"
              >
                <Mail size={16} /> Open in email app
              </a>
              <a
                href={smsHref}
                className="flex items-center gap-1 rounded-lg border-2 border-slate-300 px-4 py-2 text-sm font-bold hover:bg-slate-50"
              >
                <MessageSquare size={16} /> Open in messages
              </a>
              <Link
                href={`/q/${quote.share_code}`}
                target="_blank"
                className="flex items-center gap-1 rounded-lg border-2 border-slate-300 px-4 py-2 text-sm font-bold hover:bg-slate-50"
              >
                <Printer size={16} /> Preview customer view
              </Link>
            </div>
            <p className="mt-3 text-xs text-slate-500">
              Share link: <span className="break-all font-mono">{shareUrl}</span>
              <br />
              The app does not send email or texts — you send the message from your own apps. When
              your customer opens the link they can accept or decline.
            </p>
          </section>
        )}

        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <Link
            href="/quotes"
            className="flex-1 rounded-xl bg-[#FF6B00] px-6 py-3.5 text-center font-extrabold text-white"
          >
            Back to my quotes
          </Link>
          <Link
            href="/quotes/new"
            className="flex-1 rounded-xl border-2 border-slate-300 px-6 py-3.5 text-center font-bold text-slate-700"
          >
            Build another quote
          </Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
