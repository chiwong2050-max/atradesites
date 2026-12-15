'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useI18n } from '@/lib/i18n/I18nProvider';

export default function SiteFooter() {
  const pathname = usePathname();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [type, setType] = useState('problem');

  async function send() {
    setSending(true);
    setError(null);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, email, type, page_url: pathname }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || t.feedbackError);
      }
      setSent(true);
      setMessage('');
      setEmail('');
    } catch (err) {
      setError(err instanceof Error ? err.message : t.feedbackError);
    } finally {
      setSending(false);
    }
  }

  return (
    <footer className="mt-12 border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-5xl px-4 py-8 text-sm text-slate-600">
        <nav aria-label={t.footerAbout} className="flex flex-wrap gap-x-5 gap-y-2">
          <Link
            href="/browse"
            className="min-h-[44px] leading-[44px] hover:text-[#0B1F3A] hover:underline"
          >
            Browse
          </Link>
          <Link
            href="/about"
            className="min-h-[44px] leading-[44px] hover:text-[#0B1F3A] hover:underline"
          >
            {t.footerAbout}
          </Link>
          <Link
            href="/faq"
            className="min-h-[44px] leading-[44px] hover:text-[#0B1F3A] hover:underline"
          >
            {t.footerFaq}
          </Link>
          <Link
            href="/terms"
            className="min-h-[44px] leading-[44px] hover:text-[#0B1F3A] hover:underline"
          >
            {t.footerTerms}
          </Link>
          <Link
            href="/privacy"
            className="min-h-[44px] leading-[44px] hover:text-[#0B1F3A] hover:underline"
          >
            {t.footerPrivacy}
          </Link>
          <Link
            href="/contact"
            className="min-h-[44px] leading-[44px] hover:text-[#0B1F3A] hover:underline"
          >
            {t.footerContact}
          </Link>
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls="footer-feedback"
            className="min-h-[44px] font-semibold text-[#0B1F3A] hover:underline"
          >
            {t.reportProblem}
          </button>
        </nav>

        {open && (
          <div
            id="footer-feedback"
            className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4"
          >
            {sent ? (
              <p role="status" aria-live="polite" className="font-semibold text-green-700">
                {t.feedbackThanks}
              </p>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  send();
                }}
                className="space-y-3"
              >
                <fieldset>
                  <legend className="sr-only">{t.reportProblem}</legend>
                  <div className="flex gap-4">
                    <label className="flex min-h-[44px] items-center gap-2">
                      <input
                        type="radio"
                        name="fb_type"
                        checked={type === 'problem'}
                        onChange={() => setType('problem')}
                      />
                      {t.feedbackTypeProblem}
                    </label>
                    <label className="flex min-h-[44px] items-center gap-2">
                      <input
                        type="radio"
                        name="fb_type"
                        checked={type === 'idea'}
                        onChange={() => setType('idea')}
                      />
                      {t.feedbackTypeIdea}
                    </label>
                  </div>
                </fieldset>
                <div>
                  <label htmlFor="footer_fb_message" className="mb-1 block font-bold">
                    {t.feedbackMessageLabel}
                  </label>
                  <textarea
                    id="footer_fb_message"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    maxLength={1000}
                    rows={3}
                    required
                    placeholder={t.feedbackMessagePlaceholder}
                    className="w-full rounded-lg border border-slate-300 p-3"
                  />
                  <p className="mt-1 text-xs text-slate-500">{message.length}/1000</p>
                </div>
                <div>
                  <label htmlFor="footer_fb_email" className="mb-1 block font-bold">
                    {t.feedbackEmailLabel}
                  </label>
                  <input
                    id="footer_fb_email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 p-3"
                  />
                  <p className="mt-1 text-xs text-slate-500">{t.feedbackEmailHint}</p>
                </div>
                {/* Spam trap: hidden from people, bots fill it in */}
                <input
                  type="text"
                  name="website"
                  value=""
                  onChange={() => {}}
                  className="hidden"
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                />
                {error && (
                  <p role="alert" aria-live="assertive" className="font-semibold text-red-600">
                    {error}
                  </p>
                )}
                <button
                  type="submit"
                  disabled={sending || !message.trim()}
                  className="min-h-[44px] rounded-lg bg-[#FF6B00] px-5 py-2.5 font-bold text-white disabled:opacity-50"
                >
                  {sending ? t.feedbackSending : t.feedbackSend}
                </button>
              </form>
            )}
          </div>
        )}

        <p className="mt-6 text-xs text-slate-500">{t.footerDisclaimer}</p>
      </div>
    </footer>
  );
}
