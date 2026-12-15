'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSession } from '@/lib/auth-client';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Calculator, Info, Trash2, Plus } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import SuburbPicker from '@/components/SuburbPicker';
import {
  TRADES,
  JOB_TEMPLATES,
  computeTotals,
  money,
  ESTIMATE_ONLY_LINE,
  type PricingLine,
} from '@/lib/pricing';

type Tradie = {
  id: number;
  hourly_rate: string | number;
  call_out_fee: string | number;
  minimum_charge: string | number;
  materials_markup_percent: string | number;
  gst_registered: boolean;
  gst_percent: string | number;
};

export default function QuickEstimatePage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: session } = useSession();
  const signedIn = Boolean(session?.user);

  const { data: tradieData } = useQuery<{ tradie: Tradie | null }>({
    queryKey: ['my-tradie'],
    queryFn: async () => {
      const res = await fetch('/api/tradie');
      if (!res.ok) throw new Error('Could not load your rates');
      return res.json();
    },
    enabled: signedIn,
  });
  const settings = tradieData?.tradie ?? null;

  const [trade, setTrade] = useState<string>('plumber');
  const [templateId, setTemplateId] = useState<string>(JOB_TEMPLATES[0].id);
  const [inputs, setInputs] = useState<Record<string, number>>(() => {
    const first = JOB_TEMPLATES[0];
    const defaults: Record<string, number> = {};
    for (const input of first.inputs) defaults[input.key] = input.default_value;
    return defaults;
  });
  const [items, setItems] = useState<PricingLine[]>(() => {
    const first = JOB_TEMPLATES[0];
    return first.build(Object.fromEntries(first.inputs.map((i) => [i.key, i.default_value])), {
      hourly_rate: 80,
      call_out_fee: 0,
      minimum_charge: 0,
      materials_markup_percent: 15,
      gst_registered: false,
      gst_percent: 10,
    });
  });
  const [jobTitle, setJobTitle] = useState(JOB_TEMPLATES[0].name);
  const [suburb, setSuburb] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const templates = useMemo(() => JOB_TEMPLATES.filter((t) => t.trade === trade), [trade]);
  const totals = useMemo(() => computeTotals(items, settings), [items, settings]);

  function pickTemplate(id: string) {
    const template = JOB_TEMPLATES.find((t) => t.id === id);
    if (!template) return;
    setTemplateId(id);
    const defaults: Record<string, number> = {};
    for (const input of template.inputs) defaults[input.key] = input.default_value;
    setInputs(defaults);
    // Rebuild lines with the tradie's own rates when signed in, otherwise neutral defaults.
    setItems(
      template.build(
        defaults,
        settings ?? {
          hourly_rate: 80,
          call_out_fee: 0,
          minimum_charge: 0,
          materials_markup_percent: 15,
          gst_registered: false,
          gst_percent: 10,
        }
      )
    );
    setJobTitle(template.name);
  }

  function pickTrade(tradeId: string) {
    setTrade(tradeId);
    const first = JOB_TEMPLATES.find((tpl) => tpl.trade === tradeId);
    if (first) pickTemplate(first.id);
  }

  function updateInput(key: string, value: number) {
    setInputs((prev) => {
      const next = { ...prev, [key]: value };
      const template = JOB_TEMPLATES.find((t) => t.id === templateId);
      if (template) {
        setItems(
          template.build(
            next,
            settings ?? {
              hourly_rate: 80,
              call_out_fee: 0,
              minimum_charge: 0,
              materials_markup_percent: 15,
              gst_registered: false,
              gst_percent: 10,
            }
          )
        );
      }
      return next;
    });
  }

  function updateItem(index: number, patch: Partial<PricingLine>) {
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  function addLine() {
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

  async function saveQuote() {
    setSaving(true);
    setSaveError(null);
    try {
      const res = await fetch('/api/quotes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          job_title: jobTitle || 'Quick estimate',
          job_address_suburb: suburb || null,
          line_items: items,
          status: 'draft',
        }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Could not save the quote.');
      }
      const data = await res.json();
      queryClient.invalidateQueries({ queryKey: ['quotes'] });
      router.push(`/quotes/${data.quote.id}/edit`);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save the quote.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
        <Breadcrumbs
          items={[
            { name: 'Home', path: '/' },
            { name: 'Quick estimate', path: '/quick-estimate' },
          ]}
        />
        <h1 className="flex items-center gap-2 text-2xl font-extrabold sm:text-3xl">
          <Calculator className="text-[#FF6B00]" aria-hidden="true" /> Quick estimate
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Pick a trade and a job, tweak the numbers, see the total. No sign-in needed to look.
        </p>

        {/* Trade picker */}
        <div className="mt-5">
          <span className="mb-1 block text-sm font-bold">1. Choose your trade</span>
          <div className="flex flex-wrap gap-2">
            {TRADES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => pickTrade(t.id)}
                className={`rounded-full border-2 px-4 py-2 text-sm font-bold ${
                  trade === t.id
                    ? 'border-[#FF6B00] bg-[#FF6B00] text-white'
                    : 'border-slate-300 bg-white text-slate-700'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Job template */}
        <div className="mt-5">
          <label className="mb-1 block text-sm font-bold" htmlFor="template">
            2. Pick a job template
          </label>
          <select
            id="template"
            value={templateId}
            onChange={(e) => pickTemplate(e.target.value)}
            className="w-full rounded-xl border-2 border-slate-300 bg-white p-3 text-base font-semibold"
          >
            {templates.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
          {templates.find((t) => t.id === templateId)?.summary && (
            <p className="mt-1 text-xs text-slate-500">
              {templates.find((t) => t.id === templateId)?.summary}
            </p>
          )}
        </div>

        {/* Template inputs */}
        <div className="mt-5">
          <span className="mb-1 block text-sm font-bold">3. Fill in the job details</span>
          <div className="grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-2">
            {JOB_TEMPLATES.find((t) => t.id === templateId)?.inputs.map((input) => (
              <label key={input.key} className="text-xs font-bold text-slate-500">
                {input.label} ({input.unit})
                <input
                  type="number"
                  min={input.min ?? 0}
                  max={input.max}
                  step={input.step ?? 1}
                  value={inputs[input.key] ?? input.default_value}
                  onChange={(e) => updateInput(input.key, parseFloat(e.target.value) || 0)}
                  className="mt-1 w-full rounded-lg border-2 border-slate-300 p-2.5 text-sm"
                />
              </label>
            ))}
          </div>
          <p className="mt-1 text-xs text-slate-500">
            These are sensible starting figures — you confirm and edit every number. They are not
            market prices.
          </p>
        </div>

        {/* Line items editor */}
        <div className="mt-5">
          <span className="mb-1 block text-sm font-bold">4. Check and edit the figures</span>
          <div className="space-y-3">
            {items.map((item, index) => (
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
                    Unit
                    <select
                      value={item.unit}
                      onChange={(e) => updateItem(index, { unit: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm"
                    >
                      <option value="hour">hour</option>
                      <option value="each">each</option>
                      <option value="metre">metre</option>
                      <option value="square metre">square metre</option>
                      <option value="day">day</option>
                    </select>
                  </label>
                </div>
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
          <button
            type="button"
            onClick={addLine}
            className="mt-3 flex items-center gap-1 rounded-lg border-2 border-slate-300 px-4 py-2 text-sm font-bold text-slate-700 hover:bg-slate-100"
          >
            <Plus size={16} /> Add a line
          </button>
        </div>

        {/* Suburb picker */}
        <div className="mt-5">
          <SuburbPicker
            id="quick_suburb"
            value={suburb}
            onChange={setSuburb}
            label="Job suburb or postcode (optional)"
          />
        </div>

        {/* Totals */}
        <div className="mt-6 rounded-2xl bg-[#0B1F3A] p-5 text-white">
          <h2 className="text-lg font-extrabold">Estimate</h2>
          <dl className="mt-3 space-y-1.5 text-sm">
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
            {totals.discounts > 0 && (
              <div className="flex justify-between">
                <dt>Discounts</dt>
                <dd className="font-bold">−{money(totals.discounts)}</dd>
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
          </dl>
          <div className="mt-3 flex items-end justify-between border-t-2 border-[#FF6B00] pt-3">
            <span className="text-lg font-extrabold">Total</span>
            <span className="text-4xl font-extrabold text-[#FF6B00]">{money(totals.total)}</span>
          </div>
          <p className="mt-3 flex items-start gap-2 rounded-lg bg-white/10 p-3 text-xs text-white/90">
            <Info size={16} className="mt-0.5 shrink-0" />
            {ESTIMATE_ONLY_LINE}
          </p>
        </div>

        {/* Save needs sign-in */}
        <div className="mt-5 rounded-2xl border border-slate-200 bg-white p-4">
          {signedIn ? (
            <>
              {saveError && <p className="mb-2 font-semibold text-red-600">{saveError}</p>}
              <button
                type="button"
                onClick={saveQuote}
                disabled={saving}
                className="w-full rounded-xl bg-[#FF6B00] px-6 py-4 text-lg font-extrabold text-white disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save this quote'}
              </button>
              <p className="mt-2 text-center text-xs text-slate-500">
                Saves as a draft — you can add customer details next.
              </p>
            </>
          ) : (
            <>
              <p className="text-sm font-semibold text-slate-700">
                Want to keep it? Save needs a free account.
              </p>
              <Link
                href="/account/signup"
                className="mt-2 block rounded-xl bg-[#FF6B00] px-6 py-4 text-center text-lg font-extrabold text-white"
              >
                Sign up to save quotes
              </Link>
              <p className="mt-2 text-center text-xs text-slate-500">
                Already have one?{' '}
                <Link href="/account/signin" className="font-bold text-[#FF6B00] hover:underline">
                  Sign in
                </Link>
              </p>
            </>
          )}
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
