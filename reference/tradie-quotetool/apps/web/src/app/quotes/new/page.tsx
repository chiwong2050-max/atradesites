'use client';

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { FileText, Plus, Trash2, Send, Save, Check, Info } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import {
  computeTotals,
  money,
  defaultValidUntil,
  ESTIMATE_ONLY_LINE,
  JOB_TEMPLATES,
  TRADES,
  type PricingLine,
} from '@/lib/pricing';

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

type RateItem = {
  id: number;
  name: string;
  unit: string;
  unit_price: string | number;
  trade: string;
};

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
};

export default function QuoteBuilderPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestId = searchParams.get('request');
  const queryClient = useQueryClient();

  const { data: tradieData } = useQuery<{ tradie: Tradie | null }>({
    queryKey: ['my-tradie'],
    queryFn: async () => {
      const res = await fetch('/api/tradie');
      if (!res.ok) throw new Error('Could not load your business details');
      return res.json();
    },
  });
  const settings = tradieData?.tradie ?? null;

  const { data: rateData } = useQuery<{ items: RateItem[] }>({
    queryKey: ['rate-items'],
    queryFn: async () => {
      const res = await fetch('/api/rate-items');
      if (!res.ok) throw new Error('Could not load your rate items');
      return res.json();
    },
    enabled: Boolean(settings),
  });
  const rateItems = rateData?.items ?? [];

  const [customerName, setCustomerName] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [jobSuburb, setJobSuburb] = useState('');
  const [notes, setNotes] = useState('');
  const [validUntil, setValidUntil] = useState('');
  const [items, setItems] = useState<PricingLine[]>([]);
  const [discountType, setDiscountType] = useState<'amount' | 'percent'>('amount');
  const [discountValue, setDiscountValue] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [autoSaved, setAutoSaved] = useState(false);
  const savedIdRef = useRef<number | null>(null);
  const dirtyRef = useRef(false);

  // Default validity: 30 days out.
  useEffect(() => {
    setValidUntil(defaultValidUntil());
  }, []);

  // Pre-fill from a job request when arriving via "Make a quote from this request".
  const [fromRequest, setFromRequest] = useState<JobRequest | null>(null);
  useEffect(() => {
    if (!requestId) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(`/api/job-requests/${requestId}`);
        if (!res.ok) return;
        const data = await res.json();
        if (cancelled || !data.request) return;
        const req: JobRequest = data.request;
        setFromRequest(req);
        setCustomerName(req.name || '');
        setCustomerEmail(req.email || '');
        setCustomerPhone(req.phone || '');
        setJobSuburb([req.suburb, req.postcode].filter(Boolean).join(' ') || '');
        if (!jobTitle) setJobTitle(req.trade ? `${req.trade} job` : 'Job request');
        setNotes(
          (req.description || '') +
            (req.preferred_time ? `\n\nPreferred time: ${req.preferred_time}` : '')
        );
      } catch {
        // Pre-fill is best-effort; the builder still works without it.
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requestId]);

  const discount =
    Number(discountValue) > 0 ? { type: discountType, value: Number(discountValue) } : null;
  const totals = useMemo(
    () => computeTotals(items, settings, discount),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [items, settings, discountType, discountValue]
  );

  // ---- Auto-save draft (debounced 1.5s after any change, once there is content) ----
  useEffect(() => {
    if (!settings) return;
    if (items.length === 0 && !customerName && !jobTitle) return;
    dirtyRef.current = true;
    const timer = setTimeout(async () => {
      if (!dirtyRef.current) return;
      dirtyRef.current = false;
      try {
        const payload = {
          customer_name: customerName,
          customer_email: customerEmail,
          customer_phone: customerPhone,
          job_title: jobTitle,
          job_address_suburb: jobSuburb,
          notes,
          valid_until: validUntil || null,
          line_items: items,
          discount: discount,
          status: 'draft',
        };
        let res: Response;
        if (savedIdRef.current) {
          res = await fetch(`/api/quotes/${savedIdRef.current}`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
        } else {
          res = await fetch('/api/quotes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
          });
        }
        if (!res.ok) return;
        const data = await res.json();
        savedIdRef.current = data.quote.id;
        setAutoSaved(true);
        setTimeout(() => setAutoSaved(false), 2500);
      } catch {
        // Silent — auto-save is best-effort; explicit save shows errors.
      }
    }, 1500);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    items,
    customerName,
    customerEmail,
    customerPhone,
    jobTitle,
    jobSuburb,
    notes,
    validUntil,
    discountType,
    discountValue,
    settings,
  ]);

  // ---- Template picker ----
  const [templateTrade, setTemplateTrade] = useState('');
  const templates = useMemo(
    () => (templateTrade ? JOB_TEMPLATES.filter((t) => t.trade === templateTrade) : []),
    [templateTrade]
  );

  function applyTemplate(templateId: string) {
    const template = JOB_TEMPLATES.find((t) => t.id === templateId);
    if (!template || !settings) return;
    const defaults: Record<string, number> = {};
    for (const input of template.inputs) defaults[input.key] = input.default_value;
    const lines = template.build(defaults, settings);
    setItems((prev) => [...prev, ...lines]);
    if (!jobTitle) setJobTitle(template.name);
  }

  function addFromRateItem(rateItem: RateItem) {
    setItems((prev) => [
      ...prev,
      {
        description: rateItem.name,
        kind: 'labour',
        unit: rateItem.unit,
        quantity: 1,
        unit_price: Number(rateItem.unit_price),
        apply_markup: false,
        discount: 0,
      },
    ]);
  }

  function addCustomLine() {
    setItems((prev) => [
      ...prev,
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

  function updateItem(index: number, patch: Partial<PricingLine>) {
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  async function save(status: 'draft' | 'sent') {
    setSaving(true);
    setError(null);
    try {
      const payload = {
        customer_name: customerName,
        customer_email: customerEmail,
        customer_phone: customerPhone,
        job_title: jobTitle,
        job_address_suburb: jobSuburb,
        notes,
        valid_until: validUntil || null,
        line_items: items,
        discount: discount,
        status,
      };
      let res: Response;
      if (savedIdRef.current) {
        res = await fetch(`/api/quotes/${savedIdRef.current}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } else {
        res = await fetch('/api/quotes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Could not save the quote.');
      }
      const data = await res.json();
      savedIdRef.current = data.quote.id;
      await queryClient.invalidateQueries({ queryKey: ['quotes'] });
      if (status === 'sent') router.push(`/quotes/${data.quote.id}/sent`);
      else router.push('/quotes');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save the quote.');
    } finally {
      setSaving(false);
    }
  }

  const inputClass = 'w-full rounded-xl border-2 border-slate-300 p-3 text-base';
  const labelClass = 'mb-1 block text-sm font-bold';

  return (
    <Suspense
      fallback={
        <main className="mx-auto max-w-3xl px-4 py-10">
          <p className="text-slate-500">Loading...</p>
        </main>
      }
    >
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main id="main-content" className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
          <div className="flex items-center justify-between gap-3">
            <h1 className="flex items-center gap-2 text-2xl font-extrabold sm:text-3xl">
              <FileText className="text-[#FF6B00]" aria-hidden="true" /> New quote
            </h1>
            {autoSaved && (
              <span className="flex items-center gap-1 text-sm font-bold text-green-700">
                <Check size={16} /> Draft saved
              </span>
            )}
          </div>
          {fromRequest && (
            <p className="mt-2 rounded-xl bg-blue-50 p-3 text-sm font-semibold text-blue-900">
              Pre-filled from {fromRequest.name}&apos;s job request. Check the details, add your
              line items, and send.
            </p>
          )}
          {!settings && (
            <p className="mt-2 rounded-xl bg-amber-50 p-3 text-sm font-semibold text-amber-800">
              Set up your business and rates first so totals use your real numbers.{' '}
              <Link href="/setup" className="underline">
                Go to setup →
              </Link>
            </p>
          )}

          {/* Customer details */}
          <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="font-extrabold">Customer details</h2>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <div>
                <label className={labelClass} htmlFor="cust_name">
                  Name
                </label>
                <input
                  id="cust_name"
                  className={inputClass}
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Jane Citizen"
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="cust_phone">
                  Phone
                </label>
                <input
                  id="cust_phone"
                  className={inputClass}
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="0400 000 000"
                />
              </div>
              <div className="sm:col-span-2">
                <label className={labelClass} htmlFor="cust_email">
                  Email
                </label>
                <input
                  id="cust_email"
                  type="email"
                  className={inputClass}
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="jane@email.com"
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="job_title">
                  Job title
                </label>
                <input
                  id="job_title"
                  className={inputClass}
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                  placeholder="e.g. Bathroom re-tile"
                />
              </div>
              <div>
                <label className={labelClass} htmlFor="job_suburb">
                  Job suburb
                </label>
                <input
                  id="job_suburb"
                  className={inputClass}
                  value={jobSuburb}
                  onChange={(e) => setJobSuburb(e.target.value)}
                  placeholder="e.g. Carlton 3053"
                />
              </div>
            </div>
          </section>

          {/* Add lines: templates, rate items, custom */}
          <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-4">
            <h2 className="font-extrabold">Add line items</h2>

            {/* Job templates */}
            <div className="mt-2">
              <label className="text-xs font-bold text-slate-500" htmlFor="tpl_trade">
                From a job template:
              </label>
              <div className="mt-1 flex flex-wrap gap-2">
                <select
                  value={templateTrade}
                  onChange={(e) => setTemplateTrade(e.target.value)}
                  className="rounded-lg border-2 border-slate-300 p-2 text-sm font-semibold"
                  id="tpl_trade"
                >
                  <option value="">Choose a trade...</option>
                  {TRADES.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.label}
                    </option>
                  ))}
                </select>
                {templates.length > 0 && (
                  <select
                    value=""
                    onChange={(e) => applyTemplate(e.target.value)}
                    className="rounded-lg border-2 border-slate-300 p-2 text-sm font-semibold"
                    aria-label="Choose a job template"
                  >
                    <option value="">Choose a job...</option>
                    {templates.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Templates add sensible starting figures — edit every number before sending.
              </p>
            </div>

            {/* Rate items */}
            {rateItems.length > 0 && (
              <div className="mt-3">
                <p className="text-xs font-bold text-slate-500">From your rate items:</p>
                <div className="mt-1 flex flex-wrap gap-2">
                  {rateItems.map((ri) => (
                    <button
                      key={ri.id}
                      type="button"
                      onClick={() => addFromRateItem(ri)}
                      className="rounded-full border-2 border-slate-300 px-3 py-1.5 text-sm font-semibold hover:border-[#FF6B00] hover:text-[#FF6B00]"
                    >
                      + {ri.name} ({money(Number(ri.unit_price))}/{ri.unit})
                    </button>
                  ))}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={addCustomLine}
              className="mt-3 flex items-center gap-1 rounded-lg border-2 border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100"
            >
              <Plus size={16} /> Add a custom line
            </button>

            {/* Line items editor */}
            <div className="mt-3 space-y-3">
              {items.map((item, index) => (
                <div key={index} className="rounded-xl border border-slate-200 p-3">
                  <div className="flex items-center gap-2">
                    <input
                      value={item.description}
                      onChange={(e) => updateItem(index, { description: e.target.value })}
                      placeholder="What is this line for?"
                      className="min-w-0 flex-1 rounded-lg border border-slate-300 p-2 text-sm font-semibold"
                    />
                    <button
                      type="button"
                      onClick={() => setItems((prev) => prev.filter((_, i) => i !== index))}
                      aria-label="Remove line"
                      className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-red-600"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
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
                  </div>
                  <input
                    value={item.note ?? ''}
                    onChange={(e) => updateItem(index, { note: e.target.value })}
                    placeholder="Note for this line (optional) — e.g. price depends on tile choice"
                    className="mt-2 w-full rounded-lg border border-slate-200 bg-slate-50 p-2 text-xs italic"
                  />
                  {item.kind === 'material' && (
                    <label className="mt-2 flex items-center gap-2 text-xs font-semibold text-slate-600">
                      <input
                        type="checkbox"
                        checked={Boolean(item.apply_markup)}
                        onChange={(e) => updateItem(index, { apply_markup: e.target.checked })}
                      />
                      Add my materials markup (
                      {settings ? Number(settings.materials_markup_percent) : 15}%)
                    </label>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Discount + validity + notes */}
          <section className="mt-4 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="discount_value">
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
                  id="discount_value"
                  type="number"
                  min="0"
                  step="1"
                  className={inputClass}
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  placeholder="0"
                />
              </div>
            </div>
            <div>
              <label className={labelClass} htmlFor="valid_until">
                Valid until
              </label>
              <input
                id="valid_until"
                type="date"
                className={inputClass}
                value={validUntil}
                onChange={(e) => setValidUntil(e.target.value)}
              />
              <p className="mt-1 text-xs text-slate-500">Defaults to 30 days from today.</p>
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass} htmlFor="notes">
                Notes for the customer
              </label>
              <textarea
                id="notes"
                rows={2}
                className={inputClass}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Access via side gate. Parking available on Drummond St."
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
              {totals.other > 0 && (
                <div className="flex justify-between">
                  <dt>Other</dt>
                  <dd className="font-bold">{money(totals.other)}</dd>
                </div>
              )}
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
            <p className="mt-3 flex items-start gap-2 rounded-lg bg-white/10 p-3 text-xs text-white/90">
              <Info size={16} className="mt-0.5 shrink-0" />
              {ESTIMATE_ONLY_LINE}
            </p>
          </section>

          {error && <p className="mt-3 font-semibold text-red-600">{error}</p>}

          {/* One main button: Send. Save draft is a light outlined button. */}
          <div className="mt-5 space-y-3">
            <button
              type="button"
              onClick={() => save('sent')}
              disabled={saving || items.length === 0}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF6B00] px-6 py-4 text-lg font-extrabold text-white disabled:opacity-50"
            >
              <Send size={20} /> {saving ? 'Working...' : 'Send quote'}
            </button>
            <button
              type="button"
              onClick={() => save('draft')}
              disabled={saving || items.length === 0}
              className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-slate-300 px-6 py-3 font-bold text-slate-700 disabled:opacity-50"
            >
              <Save size={18} /> Save as draft
            </button>
            <p className="text-center text-xs text-slate-500">
              Sending creates a share link and a ready-to-paste message for your own email or text
              app. The app does not send messages itself.
            </p>
          </div>
        </main>
        <SiteFooter />
      </div>
    </Suspense>
  );
}
