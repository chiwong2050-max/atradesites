'use client';

import { useEffect, useMemo, useState } from 'react';
import { Info, Plus, Trash2 } from 'lucide-react';
import {
  computeTotals,
  money,
  ESTIMATE_ONLY_LINE,
  JOB_TEMPLATES,
  TRADES,
  type PricingLine,
} from '@/lib/pricing';

type Tradie = {
  call_out_fee: string | number;
  minimum_charge: string | number;
  materials_markup_percent: string | number;
  gst_registered: boolean;
  gst_percent: string | number;
};

/**
 * Embeddable quick estimate — no header or footer, iframe-friendly.
 * Posts messages to the host page:
 *  - { type: 'tradie-quotetool-height', height } on resize
 *  - { type: 'tradie-quotetool-estimate', trade, job, total } when an estimate is created
 */
export default function EmbedPage() {
  const [trade, setTrade] = useState('plumber');
  const [templateId, setTemplateId] = useState<string>(JOB_TEMPLATES[0].id);
  const [items, setItems] = useState<PricingLine[]>(JOB_TEMPLATES[0].lines ?? []);
  const [settings, setSettings] = useState<Tradie | null>(null);

  // Load the first tradie's public rate settings so the embed uses real rates.
  useEffect(() => {
    (async () => {
      try {
        const res = await fetch('/api/public/embed-rates');
        if (!res.ok) return;
        const data = await res.json();
        if (data.rates) setSettings(data.rates);
      } catch {
        // Fall back to neutral defaults.
      }
    })();
  }, []);

  const templates = useMemo(() => JOB_TEMPLATES.filter((t) => t.trade === trade), [trade]);
  const totals = useMemo(() => computeTotals(items, settings), [items, settings]);

  // Notify the host page whenever an estimate is created or changes.
  useEffect(() => {
    const template = JOB_TEMPLATES.find((t) => t.id === templateId);
    window.parent?.postMessage(
      {
        type: 'tradie-quotetool-estimate',
        trade,
        job: template?.name ?? 'Custom estimate',
        total: totals.total,
      },
      '*'
    );
  }, [totals.total, trade, templateId]);

  // Height reporting for iframe auto-sizing.
  useEffect(() => {
    const notify = () => {
      window.parent?.postMessage(
        { type: 'tradie-quotetool-height', height: document.body.scrollHeight },
        '*'
      );
    };
    notify();
    const observer = new ResizeObserver(notify);
    observer.observe(document.body);
    return () => observer.disconnect();
  }, []);

  function pickTemplate(id: string) {
    const template = JOB_TEMPLATES.find((t) => t.id === id);
    if (!template) return;
    setTemplateId(id);
    // Build lines from the template defaults using neutral rates.
    const defaults: Record<string, number> = {};
    for (const input of template.inputs) defaults[input.key] = input.default_value;
    setItems(template.build(defaults, settings ?? {}));
  }

  function updateItem(index: number, patch: Partial<PricingLine>) {
    setItems((prev) => prev.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  }

  return (
    <main id="main-content" className="min-h-screen bg-white">
      <div className="mx-auto max-w-2xl px-4 py-6">
        <p className="mb-3 inline-block rounded-full bg-[#FF6B00] px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">
          Free estimate tool
        </p>
        <h1 className="text-2xl font-extrabold">Get a quick estimate</h1>
        <p className="mt-1 text-sm text-slate-600">
          Pick a trade and a job to see an itemised estimate. Every figure is editable.
        </p>

        {/* Trade picker */}
        <div className="mt-4">
          <span className="mb-1 block text-sm font-bold">1. Choose a trade</span>
          <div className="flex flex-wrap gap-2">
            {TRADES.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTrade(t.id);
                  const first = JOB_TEMPLATES.find((tpl) => tpl.trade === t.id);
                  if (first) pickTemplate(first.id);
                }}
                className={`rounded-full border-2 px-3 py-1.5 text-sm font-bold ${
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
        <div className="mt-4">
          <label className="mb-1 block text-sm font-bold" htmlFor="embed_template">
            2. Pick a job
          </label>
          <select
            id="embed_template"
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
        </div>

        {/* Editable lines */}
        <div className="mt-4 space-y-2">
          {items.map((item, index) => (
            <div key={index} className="rounded-xl border border-slate-200 p-3">
              <div className="flex items-center gap-2">
                <input
                  value={item.description}
                  onChange={(e) => updateItem(index, { description: e.target.value })}
                  className="min-w-0 flex-1 rounded-lg border border-slate-300 p-2 text-sm font-semibold"
                  aria-label="Line description"
                />
                <button
                  type="button"
                  onClick={() => setItems((prev) => prev.filter((_, i) => i !== index))}
                  aria-label="Remove line"
                  className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-red-600"
                >
                  <Trash2 size={16} />
                </button>
              </div>
              <div className="mt-2 grid grid-cols-3 gap-2">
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
                  Price $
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
                  <input
                    value={item.unit}
                    onChange={(e) => updateItem(index, { unit: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm"
                  />
                </label>
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() =>
              setItems((prev) => [
                ...prev,
                { description: '', kind: 'labour', unit: 'hour', quantity: 1, unit_price: 0 },
              ])
            }
            className="flex items-center gap-1 rounded-lg border-2 border-slate-300 px-3 py-2 text-sm font-bold text-slate-700"
          >
            <Plus size={14} /> Add a line
          </button>
        </div>

        {/* Totals */}
        <div className="mt-4 rounded-2xl bg-[#0B1F3A] p-4 text-white">
          <div className="space-y-1 text-sm">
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
              <dt>Materials</dt>
              <dd className="font-bold">{money(totals.materials)}</dd>
            </div>
            <div className="flex justify-between border-t border-white/20 pt-1">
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
          <div className="mt-2 flex items-end justify-between border-t-2 border-[#FF6B00] pt-2">
            <span className="font-extrabold">Total</span>
            <span className="text-3xl font-extrabold text-[#FF6B00]">{money(totals.total)}</span>
          </div>
          <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-white/10 p-2 text-xs text-white/90">
            <Info size={14} className="mt-0.5 shrink-0" />
            {ESTIMATE_ONLY_LINE}
          </p>
        </div>

        <p className="mt-3 text-center text-xs text-slate-500">
          Estimates only. No payments are taken through this tool.
        </p>
      </div>
    </main>
  );
}
