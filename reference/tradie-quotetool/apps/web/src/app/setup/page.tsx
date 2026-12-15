'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Building2, Check, ChevronLeft, ChevronRight, Upload, Wrench } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import SuburbPicker from '@/components/SuburbPicker';
import useUpload from '@/utils/useUpload';
import { TRADES, ESTIMATE_ONLY_LINE, money } from '@/lib/pricing';

type Tradie = Record<string, unknown> & { id?: number; page_slug?: string };

const STEPS = ['Business', 'Contact & area', 'Rates & GST', 'Terms & logo', 'Preview'];
const DEFAULT_TERMS =
  'This is an estimate only. Final price may change after inspection. Quote valid for 30 days from the date sent.';

export default function SetupPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data: tradieData, isLoading } = useQuery<{ tradie: Tradie | null }>({
    queryKey: ['my-tradie'],
    queryFn: async () => {
      const res = await fetch('/api/tradie');
      if (!res.ok) throw new Error('Could not load your business details');
      return res.json();
    },
  });
  const existing = tradieData?.tradie ?? null;

  const [step, setStep] = useState(0);
  const [form, setForm] = useState<Record<string, string | boolean | string[]>>({});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const [upload] = useUpload();

  // Seed the form from the saved tradie once loaded.
  useEffect(() => {
    if (existing && Object.keys(form).length === 0) {
      setForm({
        business_name: String(existing.business_name ?? ''),
        trades:
          typeof existing.trades === 'string' && existing.trades
            ? String(existing.trades).split(',')
            : [String(existing.trade ?? 'handyman')],
        phone: String(existing.phone ?? ''),
        email: String(existing.email ?? ''),
        show_phone: existing.show_phone !== false,
        show_email: existing.show_email !== false,
        suburb: String(existing.suburb ?? ''),
        postcode: String(existing.postcode ?? ''),
        state_region: String(existing.state_region ?? ''),
        service_area_text: String(existing.service_area_text ?? ''),
        abn_text: String(existing.abn_text ?? ''),
        hourly_rate: String(existing.hourly_rate ?? '80'),
        call_out_fee: String(existing.call_out_fee ?? '0'),
        minimum_charge: String(existing.minimum_charge ?? '0'),
        materials_markup_percent: String(existing.materials_markup_percent ?? '15'),
        gst_registered: Boolean(existing.gst_registered),
        gst_percent: String(existing.gst_percent ?? '10'),
        terms_note: String(existing.terms_note ?? DEFAULT_TERMS),
        logo_url: String(existing.logo_url ?? ''),
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [existing]);

  const value = (key: string, fallback: string | boolean | string[] = '') => {
    if (key in form) return form[key];
    return fallback;
  };
  const set = (key: string, val: string | boolean | string[]) => {
    setForm((prev) => ({ ...prev, [key]: val }));
    setSaved(false);
  };

  // Save progress at every step — partial saves are fine, steps can be skipped.
  async function save(thenGoTo?: number) {
    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/tradie', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Could not save your details.');
      }
      await queryClient.invalidateQueries({ queryKey: ['my-tradie'] });
      setSaved(true);
      if (thenGoTo === undefined) {
        setTimeout(() => router.push('/quotes'), 700);
      } else {
        setStep(thenGoTo);
        window.scrollTo({ top: 0 });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your details.');
    } finally {
      setSaving(false);
    }
  }

  async function handleLogo(file: File | null) {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError('Logo must be under 2 MB.');
      return;
    }
    setError(null);
    setUploading(true);
    const result = await upload({ file });
    setUploading(false);
    if ('error' in result && result.error) {
      setError(result.error);
      return;
    }
    if ('url' in result && result.url) set('logo_url', result.url);
  }

  // Live preview of the quote header.
  const previewName = String(value('business_name')) || 'Your business name';
  const previewTrades = (value('trades', ['handyman']) as string[]) ?? [];
  const previewTradeLabel = TRADES.find((t) => t.id === previewTrades[0])?.label ?? 'Tradie';
  const previewArea =
    String(value('service_area_text')) ||
    [String(value('suburb')), String(value('state_region'))].filter(Boolean).join(' ') ||
    'Your service area';
  const previewPhone = String(value('phone')) || '0400 000 000';
  const previewAbn = String(value('abn_text'));
  const previewGst = Boolean(value('gst_registered'));
  const previewRate = Number(value('hourly_rate', '80')) || 80;
  const previewCallOut = Number(value('call_out_fee', '0')) || 0;
  const previewMarkup = Number(value('materials_markup_percent', '15')) || 0;
  const previewTerms = String(value('terms_note')) || DEFAULT_TERMS;

  const previewTotals = useMemo(() => {
    const labour = 2 * previewRate;
    const materials = 100 * (1 + previewMarkup / 100);
    const subtotal = labour + materials + previewCallOut;
    const gst = previewGst ? (subtotal * (Number(value('gst_percent', '10')) || 10)) / 100 : 0;
    return { labour, materials, subtotal, gst, total: subtotal + gst };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewRate, previewMarkup, previewCallOut, previewGst, form]);

  if (isLoading) {
    return (
      <div className="flex min-h-screen flex-col">
        <SiteHeader />
        <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10">
          <p className="text-slate-500">Loading your business details...</p>
        </main>
      </div>
    );
  }

  const inputClass = 'w-full rounded-xl border-2 border-slate-300 p-3 text-base';
  const labelClass = 'mb-1 block text-sm font-bold';

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="mx-auto w-full max-w-2xl flex-1 px-4 py-6">
        <h1 className="flex items-center gap-2 text-2xl font-extrabold sm:text-3xl">
          <Building2 className="text-[#FF6B00]" aria-hidden="true" />
          {existing ? 'Business settings' : 'Set up your business'}
        </h1>

        {/* Step indicator — every step can be skipped */}
        <nav className="mt-4 flex flex-wrap gap-2" aria-label="Setup steps">
          {STEPS.map((label, index) => (
            <button
              key={label}
              type="button"
              onClick={() => setStep(index)}
              className={`rounded-full border-2 px-3 py-1.5 text-xs font-bold ${
                step === index
                  ? 'border-[#FF6B00] bg-[#FF6B00] text-white'
                  : 'border-slate-300 bg-white text-slate-600'
              }`}
            >
              {index + 1}. {label}
            </button>
          ))}
        </nav>

        <div className="mt-5 space-y-4">
          {/* STEP 1: Business */}
          {step === 0 && (
            <>
              <div>
                <label className={labelClass} htmlFor="business_name">
                  Business name
                </label>
                <input
                  id="business_name"
                  className={inputClass}
                  value={String(value('business_name'))}
                  onChange={(e) => set('business_name', e.target.value)}
                  placeholder="e.g. Smith Plumbing"
                />
              </div>
              <div>
                <span className={labelClass}>Your trades (pick all that apply)</span>
                <div className="flex flex-wrap gap-2">
                  {TRADES.map((t) => {
                    const picked = (value('trades', []) as string[]) ?? [];
                    const active = picked.includes(t.id);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() =>
                          set(
                            'trades',
                            active ? picked.filter((x) => x !== t.id) : [...picked, t.id]
                          )
                        }
                        className={`rounded-full border-2 px-4 py-2 text-sm font-bold ${
                          active
                            ? 'border-[#FF6B00] bg-[#FF6B00] text-white'
                            : 'border-slate-300 bg-white text-slate-700'
                        }`}
                      >
                        {t.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {/* STEP 2: Contact & area */}
          {step === 1 && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass} htmlFor="phone">
                    Phone
                  </label>
                  <input
                    id="phone"
                    className={inputClass}
                    value={String(value('phone'))}
                    onChange={(e) => set('phone', e.target.value)}
                    placeholder="0400 000 000"
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="email">
                    Email
                  </label>
                  <input
                    id="email"
                    type="email"
                    className={inputClass}
                    value={String(value('email'))}
                    onChange={(e) => set('email', e.target.value)}
                    placeholder="you@business.com.au"
                  />
                </div>
              </div>
              <fieldset className="rounded-2xl border-2 border-slate-200 bg-white p-4">
                <legend className="px-2 text-sm font-extrabold">Show on my public page</legend>
                <label className="flex items-center gap-2 py-1 font-semibold">
                  <input
                    type="checkbox"
                    checked={Boolean(value('show_phone', true))}
                    onChange={(e) => set('show_phone', e.target.checked)}
                  />
                  Show my phone number
                </label>
                <label className="flex items-center gap-2 py-1 font-semibold">
                  <input
                    type="checkbox"
                    checked={Boolean(value('show_email', true))}
                    onChange={(e) => set('show_email', e.target.checked)}
                  />
                  Show my email address
                </label>
              </fieldset>
              <SuburbPicker
                id="setup_suburb"
                value={String(value('suburb'))}
                onChange={(v) => set('suburb', v)}
                label="Your base — suburb or postcode"
                hint="Where you are based. Type it and pick from the list, or use Near me."
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass} htmlFor="state_region">
                    State / region
                  </label>
                  <input
                    id="state_region"
                    className={inputClass}
                    value={String(value('state_region'))}
                    onChange={(e) => set('state_region', e.target.value)}
                    placeholder="VIC"
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="service_area_text">
                    Where do you work?
                  </label>
                  <input
                    id="service_area_text"
                    className={inputClass}
                    value={String(value('service_area_text'))}
                    onChange={(e) => set('service_area_text', e.target.value)}
                    placeholder="e.g. Inner Melbourne, 20km around Carlton"
                  />
                </div>
              </div>
            </>
          )}

          {/* STEP 3: Rates & GST */}
          {step === 2 && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelClass} htmlFor="hourly_rate">
                    Hourly rate $
                  </label>
                  <input
                    id="hourly_rate"
                    type="number"
                    min="0"
                    step="1"
                    className={inputClass}
                    value={String(value('hourly_rate', '80'))}
                    onChange={(e) => set('hourly_rate', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="call_out_fee">
                    Call-out fee $
                  </label>
                  <input
                    id="call_out_fee"
                    type="number"
                    min="0"
                    step="1"
                    className={inputClass}
                    value={String(value('call_out_fee', '0'))}
                    onChange={(e) => set('call_out_fee', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="minimum_charge">
                    Minimum charge $
                  </label>
                  <input
                    id="minimum_charge"
                    type="number"
                    min="0"
                    step="1"
                    className={inputClass}
                    value={String(value('minimum_charge', '0'))}
                    onChange={(e) => set('minimum_charge', e.target.value)}
                  />
                </div>
                <div>
                  <label className={labelClass} htmlFor="materials_markup_percent">
                    Materials markup %
                  </label>
                  <input
                    id="materials_markup_percent"
                    type="number"
                    min="0"
                    step="1"
                    className={inputClass}
                    value={String(value('materials_markup_percent', '15'))}
                    onChange={(e) => set('materials_markup_percent', e.target.value)}
                  />
                  <p className="mt-1 text-xs text-slate-500">
                    Added on top of materials you supply.
                  </p>
                </div>
              </div>
              <fieldset className="rounded-2xl border-2 border-slate-200 bg-white p-4">
                <legend className="px-2 text-sm font-extrabold">GST</legend>
                <label className="flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={Boolean(value('gst_registered', false))}
                    onChange={(e) => set('gst_registered', e.target.checked)}
                  />
                  I&apos;m registered for GST
                </label>
                <p className="mt-2 text-xs leading-relaxed text-slate-500">
                  Plain-English: if you are registered for GST, we add GST on top of your quote
                  total. If you are not registered, we leave it off — no GST line appears. Most
                  businesses over $75,000 turnover are registered. If unsure, check with your
                  accountant. Nothing here is tax advice.
                </p>
                {Boolean(value('gst_registered', false)) && (
                  <div className="mt-3">
                    <label className={labelClass} htmlFor="gst_percent">
                      GST %
                    </label>
                    <input
                      id="gst_percent"
                      type="number"
                      min="0"
                      step="0.5"
                      className={inputClass}
                      value={String(value('gst_percent', '10'))}
                      onChange={(e) => set('gst_percent', e.target.value)}
                    />
                  </div>
                )}
              </fieldset>
            </>
          )}

          {/* STEP 4: Terms & logo */}
          {step === 3 && (
            <>
              <div>
                <label className={labelClass} htmlFor="terms_note">
                  Quote terms note (shown on every quote — edit it to suit you)
                </label>
                <textarea
                  id="terms_note"
                  rows={4}
                  className={inputClass}
                  value={String(value('terms_note'))}
                  onChange={(e) => set('terms_note', e.target.value)}
                />
                <button
                  type="button"
                  onClick={() => set('terms_note', DEFAULT_TERMS)}
                  className="mt-1 text-xs font-bold text-[#FF6B00] hover:underline"
                >
                  Reset to the plain default text
                </button>
              </div>
              <div>
                <label className={labelClass} htmlFor="abn_text">
                  ABN (optional — only shown if you type it)
                </label>
                <input
                  id="abn_text"
                  className={inputClass}
                  value={String(value('abn_text'))}
                  onChange={(e) => set('abn_text', e.target.value)}
                  placeholder="e.g. 12 345 678 901"
                />
                <p className="mt-1 text-xs text-slate-500">
                  Free text — shown exactly as you type it.
                </p>
              </div>
              <div>
                <span className={labelClass}>Logo (optional, under 2 MB)</span>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleLogo(e.target.files?.[0] ?? null)}
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploading}
                  className="flex items-center gap-2 rounded-xl border-2 border-slate-300 px-4 py-3 font-bold hover:bg-slate-50 disabled:opacity-50"
                >
                  <Upload size={18} /> {uploading ? 'Uploading...' : 'Choose a logo image'}
                </button>
                {String(value('logo_url')) && (
                  <div className="mt-2 flex items-center gap-3">
                    <img
                      src={String(value('logo_url'))}
                      alt="Logo preview"
                      className="h-14 w-14 rounded-lg border border-slate-200 bg-white object-contain p-1"
                    />
                    <button
                      type="button"
                      onClick={() => set('logo_url', '')}
                      className="text-sm font-bold text-red-600 hover:underline"
                    >
                      Remove logo
                    </button>
                  </div>
                )}
              </div>
            </>
          )}

          {/* STEP 5: Live preview */}
          {step === 4 && (
            <section className="overflow-hidden rounded-2xl border-2 border-slate-200">
              <div className="p-4 text-xs font-bold uppercase tracking-wide text-slate-500">
                Live preview — how your quote header will look
              </div>
              <header className="bg-[#0B1F3A] p-5 text-white">
                <div className="flex items-center gap-3">
                  {String(value('logo_url')) ? (
                    <img
                      src={String(value('logo_url'))}
                      alt="Logo"
                      className="h-12 w-12 rounded-lg bg-white object-contain p-1"
                    />
                  ) : (
                    <span className="flex h-12 w-12 items-center justify-center rounded-lg bg-[#FF6B00]">
                      <Wrench size={22} />
                    </span>
                  )}
                  <div>
                    <p className="text-lg font-extrabold">{previewName}</p>
                    <p className="text-sm capitalize text-white/80">{previewTradeLabel}</p>
                  </div>
                </div>
                <div className="mt-3 space-y-0.5 text-sm text-white/85">
                  <p>{previewArea}</p>
                  <p>Phone: {previewPhone}</p>
                  {previewAbn && <p>ABN: {previewAbn}</p>}
                </div>
              </header>
              <div className="bg-white p-5">
                <p className="text-lg font-extrabold">Example job</p>
                <dl className="mt-2 space-y-1 text-sm">
                  <div className="flex justify-between">
                    <dt>Labour (2 hrs × {money(previewRate)})</dt>
                    <dd className="font-bold">{money(previewTotals.labour)}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>Materials (incl. {previewMarkup}% markup)</dt>
                    <dd className="font-bold">{money(previewTotals.materials)}</dd>
                  </div>
                  {previewCallOut > 0 && (
                    <div className="flex justify-between">
                      <dt>Call-out fee</dt>
                      <dd className="font-bold">{money(previewCallOut)}</dd>
                    </div>
                  )}
                  <div className="flex justify-between border-t border-slate-200 pt-1">
                    <dt>Subtotal</dt>
                    <dd className="font-bold">{money(previewTotals.subtotal)}</dd>
                  </div>
                  {previewGst && (
                    <div className="flex justify-between">
                      <dt>GST</dt>
                      <dd className="font-bold">{money(previewTotals.gst)}</dd>
                    </div>
                  )}
                </dl>
                <div className="mt-2 flex items-end justify-between border-t-2 border-[#FF6B00] pt-2">
                  <span className="font-extrabold">Total</span>
                  <span className="text-3xl font-extrabold text-[#FF6B00]">
                    {money(previewTotals.total)}
                  </span>
                </div>
                <p className="mt-3 rounded-lg bg-amber-50 p-2 text-xs text-amber-900">
                  {ESTIMATE_ONLY_LINE}
                </p>
                <p className="mt-2 text-xs text-slate-500">{previewTerms}</p>
              </div>
            </section>
          )}

          {error && <p className="font-semibold text-red-600">{error}</p>}
          {saved && !error && (
            <p className="flex items-center gap-2 font-semibold text-green-700">
              <Check size={18} /> Saved.
            </p>
          )}

          {/* Step navigation: Save & continue is the main action; skip is a text link. */}
          <div className="flex items-center justify-between gap-3">
            {step > 0 ? (
              <button
                type="button"
                onClick={() => setStep(step - 1)}
                className="flex items-center gap-1 rounded-xl border-2 border-slate-300 px-4 py-3 font-bold text-slate-700 hover:bg-slate-50"
              >
                <ChevronLeft size={18} /> Back
              </button>
            ) : (
              <span />
            )}
            {step < STEPS.length - 1 ? (
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setStep(step + 1)}
                  disabled={saving}
                  className="text-sm font-bold text-slate-500 hover:underline disabled:opacity-50"
                >
                  Skip this step
                </button>
                <button
                  type="button"
                  onClick={() => save(step + 1)}
                  disabled={saving}
                  className="flex items-center gap-1 rounded-xl bg-[#FF6B00] px-6 py-3.5 font-extrabold text-white disabled:opacity-50"
                >
                  {saving ? (
                    'Saving...'
                  ) : (
                    <>
                      Save & continue <ChevronRight size={18} />
                    </>
                  )}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => save()}
                disabled={saving || !String(value('business_name')).trim()}
                className="rounded-xl bg-[#FF6B00] px-8 py-3.5 text-lg font-extrabold text-white disabled:opacity-50"
              >
                {saving ? 'Saving...' : 'Save and start quoting'}
              </button>
            )}
          </div>
          <p className="text-center text-xs text-slate-500">
            Your progress saves at every step. Need an account first?{' '}
            <Link href="/account/signup" className="font-bold text-[#FF6B00] hover:underline">
              Sign up free
            </Link>
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
