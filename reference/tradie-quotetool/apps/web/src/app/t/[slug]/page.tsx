'use client';

import { use, useMemo, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { MapPin, Phone, Mail, Clock, Camera, CheckCircle2 } from 'lucide-react';
import SuburbPicker from '@/components/SuburbPicker';
import useUpload from '@/utils/useUpload';
import { TRADES } from '@/lib/pricing';

type PublicTradie = {
  id: number;
  business_name: string;
  trade: string;
  trades: string | null;
  service_area_text: string | null;
  suburb: string | null;
  state_region: string | null;
  country: string;
  postcode: string | null;
  phone: string | null;
  email: string | null;
  show_phone: boolean;
  show_email: boolean;
  abn_text: string | null;
  logo_url: string | null;
  hourly_rate: string | number;
  call_out_fee: string | number;
  minimum_charge: string | number;
  gst_registered: boolean;
  terms_note: string | null;
  page_slug: string;
  listing_url: string | null;
};

const MAX_PHOTOS = 3;
const MAX_PHOTO_BYTES = 2 * 1024 * 1024; // 2 MB

export default function TradiePublicPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const queryClient = useQueryClient();
  const [upload] = useUpload();

  const { data, isLoading, error } = useQuery<{ tradie: PublicTradie }>({
    queryKey: ['public-tradie', slug],
    queryFn: async () => {
      const res = await fetch(`/api/public/tradie/${slug}`);
      if (!res.ok) throw new Error('Tradie not found');
      return res.json();
    },
  });

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    suburb: '',
    postcode: '',
    trade: '',
    description: '',
    preferred_time: '',
    website: '',
  });
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [sentTo, setSentTo] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const tradie = data?.tradie ?? null;
  const tradeList = useMemo(() => {
    if (!tradie) return [];
    if (tradie.trades) return tradie.trades.split(',').filter(Boolean);
    return tradie.trade ? [tradie.trade] : [];
  }, [tradie]);
  const tradeLabels = tradeList.map((t) => TRADES.find((x) => x.id === t)?.label ?? t).join(', ');

  async function handlePhotos(files: FileList | null) {
    if (!files || !files.length) return;
    setPhotoError(null);
    const room = MAX_PHOTOS - photos.length;
    if (room <= 0) {
      setPhotoError('You can attach up to 3 photos.');
      return;
    }
    const picked = Array.from(files).slice(0, room);
    setUploadingPhoto(true);
    const uploaded: string[] = [];
    for (const file of picked) {
      if (file.size > MAX_PHOTO_BYTES) {
        setPhotoError(`${file.name} is over 2 MB — please choose a smaller photo.`);
        continue;
      }
      const result = await upload({ file });
      if ('error' in result && result.error) {
        setPhotoError(result.error);
        continue;
      }
      if ('url' in result && result.url) uploaded.push(result.url);
    }
    setUploadingPhoto(false);
    if (uploaded.length) setPhotos((prev) => [...prev, ...uploaded].slice(0, MAX_PHOTOS));
    if (fileRef.current) fileRef.current.value = '';
  }

  async function submitRequest() {
    setSending(true);
    setFormError(null);
    try {
      const res = await fetch(`/api/public/job-requests/${slug}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, photos }),
      });
      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload.error || 'Could not send your request.');
      }
      const payload = await res.json();
      setSentTo(payload.business_name || tradie?.business_name || 'the tradie');
      setSent(true);
      queryClient.invalidateQueries({ queryKey: ['public-tradie', slug] });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not send your request.');
    } finally {
      setSending(false);
    }
  }

  if (isLoading) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-10">
        <p className="text-slate-500">Loading...</p>
      </main>
    );
  }
  if (error || !tradie) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-10">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-lg font-extrabold">Page not found</p>
          <p className="mt-1 text-sm text-slate-600">
            This tradie page does not exist or has moved.
          </p>
        </div>
      </main>
    );
  }

  const inputClass = 'w-full rounded-xl border-2 border-slate-300 p-3 text-base';
  const labelClass = 'mb-1 block text-sm font-bold';

  // LocalBusiness JSON-LD built only from fields the tradie actually filled in.
  const localBusinessLd = tradie
    ? {
        '@context': 'https://schema.org',
        '@type': 'LocalBusiness',
        name: tradie.business_name,
        ...(tradie.suburb || tradie.state_region
          ? {
              address: {
                '@type': 'PostalAddress',
                addressCountry: tradie.country || 'AU',
                ...(tradie.suburb ? { addressLocality: tradie.suburb } : {}),
                ...(tradie.state_region ? { addressRegion: tradie.state_region } : {}),
                ...(tradie.postcode ? { postalCode: tradie.postcode } : {}),
              },
            }
          : {}),
        ...(tradie.phone ? { telephone: tradie.phone } : {}),
        ...(tradie.email ? { email: tradie.email } : {}),
        ...(tradie.logo_url ? { logo: tradie.logo_url } : {}),
        ...(tradie.service_area_text ? { areaServed: tradie.service_area_text } : {}),
        ...(tradie.listing_url ? { sameAs: [tradie.listing_url] } : {}),
        description: `${tradie.business_name} — ${tradeLabels || 'tradie'}. Request a job or get an estimate.`,
      }
    : null;

  return (
    <div className="min-h-screen bg-slate-50 pb-10">
      {localBusinessLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(localBusinessLd).replace(/</g, '\\u003c'),
          }}
        />
      )}
      {/* Business header */}
      <header className="bg-[#0B1F3A] px-4 pb-6 pt-8 text-white">
        <div className="mx-auto max-w-2xl">
          <div className="flex items-center gap-3">
            {tradie.logo_url && (
              <img
                src={tradie.logo_url}
                alt={`${tradie.business_name} logo`}
                className="h-14 w-14 rounded-xl bg-white object-contain p-1"
              />
            )}
            <div>
              <h1 className="text-2xl font-extrabold sm:text-3xl">{tradie.business_name}</h1>
              {tradeLabels && <p className="font-bold capitalize text-[#FF6B00]">{tradeLabels}</p>}
            </div>
          </div>
          <div className="mt-3 space-y-1 text-sm text-white/85">
            {tradie.service_area_text && (
              <p className="flex items-center gap-2">
                <MapPin size={16} /> {tradie.service_area_text}
              </p>
            )}
            {tradie.show_phone && tradie.phone && (
              <p className="flex items-center gap-2">
                <Phone size={16} /> {tradie.phone}
              </p>
            )}
            {tradie.show_email && tradie.email && (
              <p className="flex items-center gap-2">
                <Mail size={16} /> {tradie.email}
              </p>
            )}
            {tradie.abn_text && <p className="text-white/70">ABN: {tradie.abn_text}</p>}
            {tradie.listing_url && (
              <p>
                <a
                  href={tradie.listing_url}
                  target="_blank"
                  rel="noreferrer nofollow"
                  className="underline decoration-[#FF6B00] underline-offset-4 hover:text-[#FF6B00]"
                >
                  See our listing
                </a>
              </p>
            )}
          </div>
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            {Number(tradie.call_out_fee) > 0 && (
              <span className="rounded-full bg-white/10 px-3 py-1">
                Call-out ${Number(tradie.call_out_fee).toFixed(0)}
              </span>
            )}
            {Number(tradie.minimum_charge) > 0 && (
              <span className="rounded-full bg-white/10 px-3 py-1">
                Min charge ${Number(tradie.minimum_charge).toFixed(0)}
              </span>
            )}
            <span className="rounded-full bg-white/10 px-3 py-1">
              From ${Number(tradie.hourly_rate).toFixed(0)}/hr
            </span>
          </div>
        </div>
      </header>

      <main id="main-content" className="mx-auto max-w-2xl px-4 py-6">
        {/* Job request form */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          {sent ? (
            <div className="py-6 text-center">
              <CheckCircle2 size={48} className="mx-auto text-green-600" />
              <h2 className="mt-2 text-xl font-extrabold">Your request was sent to {sentTo}</h2>
              <p className="mt-1 text-sm text-slate-600">
                They will get back to you soon. Keep an eye on your {form.phone ? 'phone' : 'email'}
                .
              </p>
            </div>
          ) : (
            <>
              <h2 className="text-xl font-extrabold">Request a job</h2>
              <p className="mt-1 text-sm text-slate-600">
                Tell them what you need — it goes straight to their job inbox.
              </p>
              {formError && <p className="mt-2 font-semibold text-red-600">{formError}</p>}

              <div className="mt-4 space-y-4">
                {/* Honeypot — hidden from humans */}
                <input
                  type="text"
                  name="website"
                  value={form.website}
                  onChange={(e) => setForm({ ...form, website: e.target.value })}
                  className="hidden"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                />
                <div>
                  <label className={labelClass} htmlFor="req_name">
                    Your name
                  </label>
                  <input
                    id="req_name"
                    className={inputClass}
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Jane Citizen"
                  />
                </div>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass} htmlFor="req_phone">
                      Phone
                    </label>
                    <input
                      id="req_phone"
                      type="tel"
                      className={inputClass}
                      value={form.phone}
                      onChange={(e) => setForm({ ...form, phone: e.target.value })}
                      placeholder="0400 000 000"
                    />
                  </div>
                  <div>
                    <label className={labelClass} htmlFor="req_email">
                      Email
                    </label>
                    <input
                      id="req_email"
                      type="email"
                      className={inputClass}
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      placeholder="jane@email.com"
                    />
                  </div>
                </div>
                <p className="text-xs text-slate-500">
                  Add at least one of phone or email so they can reply.
                </p>

                <SuburbPicker
                  id="req_suburb"
                  value={form.suburb}
                  onChange={(v) => setForm({ ...form, suburb: v })}
                  label="Job suburb or postcode"
                  hint="Type a suburb or postcode and pick from the list — e.g. Carlton 3053."
                />

                <div>
                  <label className={labelClass} htmlFor="req_trade">
                    What kind of job?
                  </label>
                  <select
                    id="req_trade"
                    className={inputClass}
                    value={form.trade}
                    onChange={(e) => setForm({ ...form, trade: e.target.value })}
                  >
                    <option value="">Choose a trade (optional)</option>
                    {TRADES.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className={labelClass} htmlFor="req_desc">
                    Describe the job
                  </label>
                  <textarea
                    id="req_desc"
                    rows={4}
                    maxLength={1000}
                    className={inputClass}
                    value={form.description}
                    onChange={(e) => setForm({ ...form, description: e.target.value })}
                    placeholder="e.g. Kitchen tap is dripping and the cupboard underneath is wet."
                  />
                  <p className="mt-1 text-xs text-slate-500">
                    {form.description.length}/1000 characters
                  </p>
                </div>

                <div>
                  <label className={labelClass} htmlFor="req_time">
                    Preferred time
                  </label>
                  <input
                    id="req_time"
                    className={inputClass}
                    value={form.preferred_time}
                    onChange={(e) => setForm({ ...form, preferred_time: e.target.value })}
                    placeholder="e.g. Weekday mornings, or any time this week"
                  />
                </div>

                <div>
                  <label className={labelClass} htmlFor="req_photos">
                    <span className="flex items-center gap-1">
                      <Camera size={16} /> Photos (up to 3, each under 2 MB, optional)
                    </span>
                  </label>
                  <input
                    ref={fileRef}
                    id="req_photos"
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={(e) => handlePhotos(e.target.files)}
                    className="w-full rounded-xl border-2 border-slate-300 p-2.5 text-sm"
                  />
                  {uploadingPhoto && (
                    <p className="mt-1 text-xs font-semibold text-slate-500">Uploading photos...</p>
                  )}
                  {photoError && (
                    <p className="mt-1 text-xs font-semibold text-red-600">{photoError}</p>
                  )}
                  {photos.length > 0 && (
                    <div className="mt-2">
                      <p className="text-xs font-semibold text-green-700">
                        {photos.length} photo{photos.length === 1 ? '' : 's'} attached
                      </p>
                      <div className="mt-1 flex gap-2">
                        {photos.map((url, index) => (
                          <div key={url} className="relative">
                            <img
                              src={url}
                              alt={`Attachment ${index + 1}`}
                              className="h-16 w-16 rounded-lg border border-slate-200 object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => setPhotos(photos.filter((p) => p !== url))}
                              aria-label="Remove photo"
                              className="absolute -right-1 -top-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white"
                            >
                              ×
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={submitRequest}
                  disabled={
                    sending ||
                    !form.name.trim() ||
                    !form.description.trim() ||
                    (!form.phone.trim() && !form.email.trim())
                  }
                  className="w-full rounded-xl bg-[#FF6B00] px-6 py-4 text-lg font-extrabold text-white disabled:opacity-50"
                >
                  {sending ? 'Sending...' : 'Send job request'}
                </button>
                <p className="flex items-center gap-1 text-xs text-slate-500">
                  <Clock size={12} /> Usually answered within a day or two.
                </p>
              </div>
            </>
          )}
        </section>

        {tradie.terms_note && (
          <section className="mt-4 rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
            <p className="text-xs font-bold uppercase text-slate-500">
              About quotes from this business
            </p>
            <p className="mt-1 whitespace-pre-wrap">{tradie.terms_note}</p>
          </section>
        )}
      </main>
    </div>
  );
}
