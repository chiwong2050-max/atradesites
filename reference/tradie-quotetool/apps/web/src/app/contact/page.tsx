'use client';

import { useState } from 'react';
import { Mail, Flag } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

export default function ContactPage() {
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [type, setType] = useState('problem');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function send() {
    setSending(true);
    setError(null);
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message, email, type, page_url: '/contact' }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || 'Could not send your message.');
      }
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not send your message.');
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="mx-auto w-full max-w-2xl flex-1 px-4 py-8">
        <Breadcrumbs
          items={[
            { name: 'Home', path: '/' },
            { name: 'Contact', path: '/contact' },
          ]}
        />
        <h1 className="flex items-center gap-2 text-3xl font-extrabold">
          <Mail className="text-[#FF6B00]" aria-hidden="true" /> Contact
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Questions, problems or ideas — send us a message. We read every one.
        </p>

        {sent ? (
          <div
            role="status"
            aria-live="polite"
            className="mt-6 rounded-2xl bg-green-50 p-6 text-center"
          >
            <p className="text-lg font-extrabold text-green-800">Thanks, we got it</p>
            <p className="mt-1 text-sm text-slate-600">
              Thanks for getting in touch. We&apos;ll reply to {email || 'your message'} if you left
              an email.
            </p>
          </div>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              send();
            }}
            className="mt-6 space-y-4 rounded-2xl border border-slate-200 bg-white p-5"
          >
            <fieldset>
              <legend className="mb-2 font-bold">What is it about?</legend>
              <div className="flex gap-4">
                <label className="flex min-h-[44px] items-center gap-2 font-semibold">
                  <input
                    type="radio"
                    name="contact_type"
                    checked={type === 'problem'}
                    onChange={() => setType('problem')}
                  />
                  <Flag size={16} aria-hidden="true" /> Report a problem
                </label>
                <label className="flex min-h-[44px] items-center gap-2 font-semibold">
                  <input
                    type="radio"
                    name="contact_type"
                    checked={type === 'idea'}
                    onChange={() => setType('idea')}
                  />
                  Suggest an idea
                </label>
              </div>
            </fieldset>
            <div>
              <label htmlFor="contact_message" className="mb-1 block font-bold">
                Your message
              </label>
              <textarea
                id="contact_message"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={5}
                maxLength={1000}
                required
                placeholder="Tell us what's going on..."
                className="w-full rounded-xl border-2 border-slate-300 p-3"
              />
              <p className="mt-1 text-xs text-slate-500">{message.length}/1000</p>
            </div>
            <div>
              <label htmlFor="contact_email" className="mb-1 block font-bold">
                Your email (optional)
              </label>
              <input
                id="contact_email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                type="email"
                className="w-full rounded-xl border-2 border-slate-300 p-3"
              />
              <p className="mt-1 text-xs text-slate-500">Only used to reply to you.</p>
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
              className="min-h-[44px] w-full rounded-xl bg-[#FF6B00] px-6 py-4 text-lg font-extrabold text-white disabled:opacity-50"
            >
              {sending ? 'Sending...' : 'Send message'}
            </button>
          </form>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
