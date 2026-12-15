'use client';

import { use, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, X, Printer, Info, Clock } from 'lucide-react';
import { money, type PricingLine, ESTIMATE_ONLY_LINE } from '@/lib/pricing';

type PublicQuote = {
  id: number;
  share_code: string;
  customer_name: string | null;
  job_title: string | null;
  job_address_suburb: string | null;
  notes: string | null;
  line_items: PricingLine[];
  subtotal: string | number;
  gst_amount: string | number;
  total: string | number;
  valid_until: string | null;
  status: string;
  business_name: string;
  trade: string;
  phone: string | null;
  email: string | null;
  abn_text: string | null;
  logo_url: string | null;
  suburb: string | null;
  state_region: string | null;
  terms_note: string | null;
  gst_registered: boolean;
};

export default function PublicQuotePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const queryClient = useQueryClient();
  const [decision, setDecision] = useState<'accepted' | 'declined' | null>(null);
  const [comment, setComment] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  const {
    data,
    isLoading,
    error: loadError,
  } = useQuery<{ quote: PublicQuote; expired: boolean }>({
    queryKey: ['public-quote', code],
    queryFn: async () => {
      const res = await fetch(`/api/public/quote/${code}`);
      if (!res.ok) throw new Error('Quote not found');
      return res.json();
    },
  });

  async function respond(choice: 'accepted' | 'declined') {
    setSending(true);
    setError(null);
    try {
      const res = await fetch(`/api/public/quote/${code}/respond`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ decision: choice, comment }),
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload.error || 'Could not record your choice.');
      }
      setDecision(choice);
      queryClient.invalidateQueries({ queryKey: ['public-quote', code] });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not record your choice.');
    } finally {
      setSending(false);
    }
  }

  if (isLoading) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-10">
        <p className="text-slate-500">Loading quote...</p>
      </main>
    );
  }
  if (loadError || !data?.quote) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-10">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-lg font-extrabold">Quote not found</p>
          <p className="mt-1 text-sm text-slate-600">
            Check the link your tradie sent you, or ask them to send it again.
          </p>
        </div>
      </main>
    );
  }

  const quote = data.quote;
  const expired = data.expired;
  const items = Array.isArray(quote.line_items) ? quote.line_items : [];
  const datePart = quote.valid_until ? String(quote.valid_until).slice(0, 10) : null;
  const validText =
    datePart && datePart.length === 10 && datePart.includes('-')
      ? `${datePart.slice(8, 10)}/${datePart.slice(5, 7)}/${datePart.slice(0, 4)}`
      : null;
  const alreadyDecided = quote.status === 'accepted' || quote.status === 'declined';
  const shownDecision =
    decision ?? (alreadyDecided ? (quote.status as 'accepted' | 'declined') : null);

  return (
    <div className="min-h-screen bg-slate-50 pb-10 print:bg-white">
      <div
        id="main-content"
        className="mx-auto max-w-2xl px-4 py-6 print:max-w-none print:px-0 print:py-0"
      >
        {/* Tradie header */}
        <header className="rounded-2xl bg-[#0B1F3A] p-5 text-white print:rounded-none print:border-2 print:border-slate-300 print:bg-white print:text-black">
          <div className="flex items-center gap-3">
            {quote.logo_url && (
              <img
                src={quote.logo_url}
                alt={`${quote.business_name} logo`}
                className="h-12 w-12 rounded-lg bg-white object-contain p-1"
              />
            )}
            <div>
              <p className="text-lg font-extrabold">{quote.business_name}</p>
              <p className="text-sm capitalize text-white/80 print:text-slate-600">{quote.trade}</p>
            </div>
          </div>
          <div className="mt-3 space-y-0.5 text-sm text-white/85 print:text-slate-700">
            {quote.phone && <p>Phone: {quote.phone}</p>}
            {quote.email && <p>Email: {quote.email}</p>}
            {(quote.suburb || quote.state_region) && (
              <p>{[quote.suburb, quote.state_region].filter(Boolean).join(' ')}</p>
            )}
            {quote.abn_text && <p>ABN: {quote.abn_text}</p>}
          </div>
        </header>

        {/* Expired notice */}
        {expired && !shownDecision && (
          <div className="mt-4 rounded-2xl bg-amber-50 p-5 text-center print:hidden">
            <Clock size={32} className="mx-auto text-amber-600" />
            <p className="mt-2 text-lg font-extrabold">This quote has expired</p>
            <p className="mt-1 text-sm text-slate-600">
              It was valid until {validText}. Call {quote.business_name}
              {quote.phone ? ` on ${quote.phone}` : ''} and they will happily send you a fresh
              quote.
            </p>
          </div>
        )}

        {/* Quote body */}
        <main className="mt-4 rounded-2xl border border-slate-200 bg-white p-5 print:rounded-none print:border-0">
          <h1 className="text-2xl font-extrabold">{quote.job_title || 'Quote'}</h1>
          {quote.customer_name && (
            <p className="text-sm text-slate-600">Prepared for {quote.customer_name}</p>
          )}
          {quote.job_address_suburb && (
            <p className="text-sm text-slate-600">Job at {quote.job_address_suburb}</p>
          )}
          {validText && (
            <p className="mt-1 text-sm font-bold text-[#FF6B00]">Valid until {validText}</p>
          )}

          {/* Itemised table — stacks on phones via block display */}
          <div className="mt-4">
            {/* Desktop / print table */}
            <table className="hidden w-full text-sm sm:table print:table">
              <thead>
                <tr className="border-b-2 border-slate-200 text-left text-xs font-bold uppercase text-slate-500">
                  <th className="py-2">Item</th>
                  <th className="py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, index) => {
                  const amount = Number(item.quantity) * Number(item.unit_price);
                  const lineTotal = amount - Number(item.discount ?? 0);
                  return (
                    <tr key={index} className="border-b border-slate-100">
                      <td className="py-2 pr-2">
                        <span className="font-semibold">{item.description || 'Item'}</span>
                        <span className="block text-xs text-slate-500">
                          {Number(item.quantity)} × {money(Number(item.unit_price))} per {item.unit}
                          {item.apply_markup ? ' (materials markup added)' : ''}
                        </span>
                        {item.note && (
                          <span className="block text-xs italic text-slate-500">{item.note}</span>
                        )}
                      </td>
                      <td className="py-2 text-right font-bold">{money(lineTotal)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {/* Mobile stacked cards */}
            <ul className="space-y-2 sm:hidden print:hidden">
              {items.map((item, index) => {
                const amount = Number(item.quantity) * Number(item.unit_price);
                const lineTotal = amount - Number(item.discount ?? 0);
                return (
                  <li key={index} className="rounded-xl border border-slate-200 p-3">
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold">{item.description || 'Item'}</span>
                      <span className="shrink-0 font-extrabold">{money(lineTotal)}</span>
                    </div>
                    <span className="mt-0.5 block text-xs text-slate-500">
                      {Number(item.quantity)} × {money(Number(item.unit_price))} per {item.unit}
                      {item.apply_markup ? ' (materials markup added)' : ''}
                    </span>
                    {item.note && (
                      <span className="mt-0.5 block text-xs italic text-slate-500">
                        {item.note}
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>

          <dl className="mt-4 space-y-1.5 text-sm">
            <div className="flex justify-between">
              <dt>Subtotal</dt>
              <dd className="font-bold">{money(Number(quote.subtotal))}</dd>
            </div>
            {Number(quote.gst_amount) > 0 && (
              <div className="flex justify-between">
                <dt>GST</dt>
                <dd className="font-bold">{money(Number(quote.gst_amount))}</dd>
              </div>
            )}
          </dl>
          <div className="mt-3 flex items-end justify-between border-t-2 border-[#FF6B00] pt-3">
            <span className="text-lg font-extrabold">Total</span>
            <span className="text-4xl font-extrabold text-[#FF6B00]">
              {money(Number(quote.total))}
            </span>
          </div>

          <p className="mt-3 flex items-start gap-2 rounded-lg bg-amber-50 p-3 text-xs text-amber-900 print:bg-white print:p-0">
            <Info size={16} className="mt-0.5 shrink-0" />
            {ESTIMATE_ONLY_LINE}
          </p>
          {quote.notes && (
            <div className="mt-3 rounded-lg bg-slate-50 p-3 text-sm">
              <p className="text-xs font-bold uppercase text-slate-500">Notes</p>
              <p className="mt-1 whitespace-pre-wrap">{quote.notes}</p>
            </div>
          )}
          {quote.terms_note && (
            <div className="mt-3 rounded-lg bg-slate-50 p-3 text-sm">
              <p className="text-xs font-bold uppercase text-slate-500">Terms</p>
              <p className="mt-1 whitespace-pre-wrap">{quote.terms_note}</p>
            </div>
          )}
        </main>

        {/* Accept / Decline — hidden once decided, on expiry, and in print */}
        <section className="mt-4 print:hidden">
          {shownDecision ? (
            <div
              className={`rounded-2xl p-5 text-center ${shownDecision === 'accepted' ? 'bg-green-50' : 'bg-red-50'}`}
            >
              <p className="flex items-center justify-center gap-2 text-lg font-extrabold">
                {shownDecision === 'accepted' ? (
                  <>
                    <Check className="text-green-600" /> You accepted this quote
                  </>
                ) : (
                  <>
                    <X className="text-red-600" /> You declined this quote
                  </>
                )}
              </p>
              <p className="mt-1 text-sm text-slate-600">
                {shownDecision === 'accepted'
                  ? `${quote.business_name} has been notified and will be in touch to book the job.`
                  : `No worries — ${quote.business_name} has been notified. You can still call them to talk it through.`}
              </p>
            </div>
          ) : expired ? (
            <p className="text-center text-sm text-slate-500">
              This quote has expired, so Accept and Decline are closed. Ask for a fresh quote.
            </p>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <h2 className="text-center font-extrabold">Happy with the estimate?</h2>
              {error && <p className="mt-2 text-center font-semibold text-red-600">{error}</p>}
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => respond('accepted')}
                  disabled={sending}
                  className="flex items-center justify-center gap-2 rounded-xl bg-green-600 px-6 py-4 text-lg font-extrabold text-white disabled:opacity-50"
                >
                  <Check size={20} /> Accept
                </button>
                <button
                  type="button"
                  onClick={() => respond('declined')}
                  disabled={sending}
                  className="flex items-center justify-center gap-2 rounded-xl border-2 border-red-300 bg-white px-6 py-4 text-lg font-extrabold text-red-600 disabled:opacity-50"
                >
                  <X size={20} /> Decline
                </button>
              </div>
              <label
                className="mt-3 block text-xs font-bold text-slate-500"
                htmlFor="response_comment"
              >
                Add a comment (optional)
              </label>
              <textarea
                id="response_comment"
                rows={2}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="e.g. Happy to go ahead — can you start next week?"
                className="mt-1 w-full rounded-xl border-2 border-slate-300 p-3 text-sm"
              />
            </div>
          )}
          <button
            type="button"
            onClick={() => window.print()}
            className="mx-auto mt-4 flex items-center gap-2 rounded-lg border-2 border-slate-300 bg-white px-5 py-2.5 text-sm font-bold text-slate-700"
          >
            <Printer size={16} /> Print / Save as PDF
          </button>
        </section>
      </div>
    </div>
  );
}
