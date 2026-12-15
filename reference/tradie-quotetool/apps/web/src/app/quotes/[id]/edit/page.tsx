'use client';

import { useMemo, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  FileText,
  Plus,
  Trash2,
  Send,
  Save,
  Copy,
  Mail,
  MessageSquare,
  Printer,
} from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import {
  computeTotals,
  money,
  shareMessage,
  ESTIMATE_ONLY_LINE,
  type PricingLine,
} from '@/lib/pricing';

type Quote = {
  id: number;
  share_code: string;
  customer_name: string | null;
  customer_email: string | null;
  customer_phone: string | null;
  job_title: string | null;
  job_address_suburb: string | null;
  notes: string | null;
  line_items: PricingLine[];
  total: string | number;
  status: string;
  valid_until: string | null;
  discount_type: string | null;
  discount_value: string | number | null;
};

type Tradie = {
  id: number;
  business_name: string;
  hourly_rate: string | number;
  call_out_fee: string | number;
  minimum_charge: string | number;
  materials_markup_percent: string | number;
  gst_registered: boolean;
  gst_percent: string | number;
};

export default function QuoteEditPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const quoteId = params?.id;

  const { data: quoteData, isLoading } = useQuery<{ quote: Quote }>({
    queryKey: ['quote', quoteId],
    queryFn: async () => {
      const res = await fetch(`/api/quotes/${quoteId}`);
      if (!res.ok) throw new Error('Could not load the quote');
      return res.json();
    },
    enabled: Boolean(quoteId),
  });
  const { data: tradieData } = useQuery<{ tradie: Tradie | null }>({
    queryKey: ['my-tradie'],
    queryFn: async () => {
      const res = await fetch('/api/tradie');
      if (!res.ok) throw new Error('Could not load your business details');
      return res.json();
    },
  });
  const settings = tradieData?.tradie ?? null;

  const [items, setItems] = useState<PricingLine[] | null>(null);
  const [discountType, setDiscountType] = useState<'amount' | 'percent'>('amount');
  const [discountValue, setDiscountValue] = useState('');
  const [discountTouched, setDiscountTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const quote = quoteData?.quote ?? null;

  // Seed discount fields from the saved quote once.
  if (quote && !discountTouched) {
    const type = quote.discount_type === 'percent' ? 'percent' : 'amount';
    const value = Number(quote.discount_value ?? 0);
    if (type !== discountType) setDiscountType(type);
    if (value > 0 && !discountValue) setDiscountValue(String(value));
    setDiscountTouched(true);
  }

  const currentItems = items ?? quote?.line_items ?? [];
  const discount =
    Number(discountValue) > 0 ? { type: discountType, value: Number(discountValue) } : null;
  const totals = useMemo(
    () => computeTotals(currentItems, settings, discount),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, quote, settings, discountType, discountValue]
  );

  const shareUrl = quote
    ? `${typeof window !== 'undefined' ? window.location.origin : ''}/q/${quote.share_code}`
    : '';
  const message = quote
    ? shareMessage({
        businessName: settings?.business_name ?? 'your tradie',
        customerName: quote.customer_name,
        jobTitle: quote.job_title,
        total: totals.total,
        url: shareUrl,
      })
    : '';
  const mailtoHref = quote
    ? `mailto:${encodeURIComponent(quote.customer_email ?? '')}?subject=${encodeURIComponent(
        `Quote from ${settings?.business_name ?? 'your tradie'}: ${quote.job_title ?? 'your job'}`
      )}&body=${encodeURIComponent(message)}`
    : '#';
  const smsHref = quote
    ? `sms:${encodeURIComponent(quote.customer_phone ?? '')}?&body=${encodeURIComponent(message)}`
    : '#';

  function updateItem(index: number, patch: Partial<PricingLine>) {
    setItems((prev) =>
      (prev ?? quote?.line_items ?? []).map((item, i) =>
        i === index ? { ...item, ...patch } : item
      )
    );
  }

  function addLine() {
    setItems((prev) => [
      ...(prev ?? quote?.line_items ?? []),
      {
        description: '',
        kind: 'labour',
        unit: 'hour',
        quantity: 1,
        unit_price: 0,
        apply_markup: false,
        discount: 0,
      },
    ]);
  }

  async function save(status?: 'draft' | 'sent') {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(`/api/quotes/${quoteId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          line_items: items ?? quote?.line_items ?? [],
          discount: discount,
          ...(status ? { status } : {}),
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Could not save the quote.');
      }
      await queryClient.invalidateQueries({ queryKey: ['quote', quoteId] });
      await queryClient.invalidateQueries({ queryKey: ['quotes'] });
      if (status === 'sent') router.push(`/quotes/${quoteId}/sent`);
      else router.push('/quotes');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the quote.');
    } finally {
      setSaving(false);
    }
  }

  async function copyShareLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt('Copy this link:', shareUrl);
    }
  }

  if (isLoading || !quote) {
    return (
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10">
          <p className="text-slate-500">Loading quote...</p>
        </main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold sm:text-3xl">
          <FileText className="text-[#FF6B00]" aria-hidden="true" /> {quote.job_title || 'Quote'}{' '}
          <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-bold text-slate-600">
            {quote.status}
          </span>
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          For {quote.customer_name || 'no customer set yet'} ·{' '}
          <Link href={`/quotes/${quote.id}`} className="font-bold text-[#FF6B00] hover:underline">
            Preview customer view
          </Link>
        </p>

        {/* Line items */}
        <section className="mt-5 space-y-3">
          {(items ?? quote?.line_items ?? []).map((item, index) => (
            <div key={index} className="rounded-xl border border-slate-200 bg-white p-3">
              <div className="flex items-center gap-2">
                <input
                  value={item.description}
                  onChange={(e) => updateItem(index, { description: e.target.value })}
                  placeholder="What is this line for?"
                  className="min-w-0 flex-1 rounded-lg border border-slate-300 p-2 text-sm font-semibold"
                />
                <button
                  type="button"
                  onClick={() =>
                    setItems((prev) => (prev ?? quote.line_items).filter((_, i) => i !== index))
                  }
                  aria-label="Remove line"
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-red-600"
                >
                  <Trash2 size={18} />
                </button>
              </div>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
                <label className="text-xs font-bold text-slate-500">
                  Qty
                  <input
                    type="number"
                    min="0"
                    step="0.25"
                    value={item.quantity}
                    onChange={(e) =>
                      updateItem(index, { quantity: parseFloat(e.target.value) || 0 })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm"
                  />
                </label>
                <label className="text-xs font-bold text-slate-500">
                  Unit price $
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={item.unit_price}
                    onChange={(e) =>
                      updateItem(index, { unit_price: parseFloat(e.target.value) || 0 })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm"
                  />
                </label>
                <label className="text-xs font-bold text-slate-500">
                  Line discount $
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={item.discount ?? 0}
                    onChange={(e) =>
                      updateItem(index, { discount: parseFloat(e.target.value) || 0 })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm"
                  />
                </label>
                <label className="text-xs font-bold text-slate-500">
                  Type
                  <select
                    value={item.kind}
                    onChange={(e) =>
                      updateItem(index, { kind: e.target.value as PricingLine['kind'] })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm"
                  >
                    <option value="labour">Labour</option>
                    <option value="material">Material</option>
                    <option value="fee">Fee</option>
                    <option value="other">Other</option>
                  </select>
                </label>
              </div>
              <input
                value={item.note ?? ''}
                onChange={(e) => updateItem(index, { note: e.target.value })}
                placeholder="Note for this line (optional)"
                className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs italic"
              />
            </div>
          ))}
          <button
            type="button"
            onClick={addLine}
            className="flex items-center gap-1 rounded-lg border-2 border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100"
          >
            <Plus size={16} /> Add a line
          </button>
        </section>

        {/* Discount */}
        <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
          <label className="mb-1 block text-sm font-bold" htmlFor="edit_discount">
            Discount (whole quote)
          </label>
          <div className="flex gap-2">
            <select
              value={discountType}
              onChange={(e) => setDiscountType(e.target.value as 'amount' | 'percent')}
              className="rounded-xl border-2 border-slate-300 p-3"
              aria-label="Discount type"
            >
              <option value="amount">$ off</option>
              <option value="percent">% off</option>
            </select>
            <input
              id="edit_discount"
              type="number"
              min="0"
              step="1"
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              placeholder="0"
              className="w-full rounded-xl border-2 border-slate-300 p-3 text-base"
            />
          </div>
        </section>

        {/* Live totals */}
        <section className="mt-4 rounded-2xl bg-[#0B1F3A] p-5 text-white">
          <div className="space-y-1.5 text-sm">
            {totals.callOutFee > 0 && (
              <div className="flex justify-between">
                <dt>Call-out fee</dt>
                <dd className="font-bold">{money(totals.callOutFee)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt>Labour</dt>
              <dd className="font-bold">{money(totals.labour)}</dd>
            </div>
            <div className="flex justify-between">
              <dt>Materials (incl. markup)</dt>
              <dd className="font-bold">{money(totals.materials)}</dd>
            </div>
            {totals.lineDiscounts > 0 && (
              <div className="flex justify-between">
                <dt>Line discounts</dt>
                <dd className="font-bold">−{money(totals.lineDiscounts)}</dd>
              </div>
            )}
            {totals.quoteDiscount > 0 && (
              <div className="flex justify-between">
                <dt>Discount{discountType === 'percent' ? ` (${discountValue}%)` : ''}</dt>
                <dd className="font-bold">−{money(totals.quoteDiscount)}</dd>
              </div>
            )}
            {totals.minimumApplied && (
              <div className="flex justify-between text-[#FFB380]">
                <dt>Minimum charge applied</dt>
                <dd className="font-bold">{money(totals.subtotal)}</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-white/20 pt-2">
              <dt>Subtotal</dt>
              <dd className="font-bold">{money(totals.subtotal)}</dd>
            </div>
            {totals.gstPercent > 0 && (
              <div className="flex justify-between">
                <dt>GST ({totals.gstPercent}%)</dt>
                <dd className="font-bold">{money(totals.gstAmount)}</dd>
              </div>
            )}
          </div>
          <div className="mt-3 flex items-end justify-between border-t-2 border-[#FF6B00] pt-3">
            <span className="text-lg font-extrabold">Total</span>
            <span className="text-4xl font-extrabold text-[#FF6B00]">{money(totals.total)}</span>
          </div>
          <p className="mt-3 rounded-lg bg-white/10 p-3 text-xs text-white/90">
            {ESTIMATE_ONLY_LINE}
          </p>
        </section>

        {error && <p className="mt-3 font-semibold text-red-600">{error}</p>}

        {/* One main button: Send. Save draft is light. */}
        <div className="mt-5 space-y-3">
          <button
            type="button"
            onClick={() => save('sent')}
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF6B00] px-6 py-4 text-lg font-extrabold text-white disabled:opacity-50"
          >
            <Send size={20} /> {saving ? 'Working...' : 'Send quote'}
          </button>
          <button
            type="button"
            onClick={() => save('draft')}
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-slate-300 px-6 py-3 font-bold text-slate-700 disabled:opacity-50"
          >
            <Save size={18} /> Save changes as draft
          </button>
        </div>

        {/* Share section: copy link, pre-filled email or SMS the tradie sends themselves. */}
        <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-4">
          <h2 className="font-extrabold">Share this quote</h2>
          <pre className="mt-2 whitespace-pre-wrap rounded-xl bg-slate-50 p-4 font-sans text-sm text-slate-800">
            {message}
          </pre>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={copyShareLink}
              className="flex items-center gap-1 rounded-lg border-2 border-slate-300 px-4 py-2 text-sm font-bold hover:bg-slate-50"
            >
              <Copy size={16} /> {copied ? 'Copied!' : 'Copy link'}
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
            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center gap-1 rounded-lg border-2 border-slate-300 px-4 py-2 text-sm font-bold hover:bg-slate-50"
            >
              <Printer size={16} /> Print
            </button>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            The app does not send email or texts — you send the message from your own apps.
          </p>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
