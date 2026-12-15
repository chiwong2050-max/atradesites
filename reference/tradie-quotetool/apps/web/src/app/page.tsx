'use client';

import Link from 'next/link';
import { ClipboardList, Send, SlidersHorizontal, ArrowRight } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

const STEPS = [
  {
    icon: SlidersHorizontal,
    title: '1. Set your rates',
    text: 'Add your hourly rate, call-out fee, materials markup and GST once. It remembers for every quote.',
  },
  {
    icon: ClipboardList,
    title: '2. Build a quote',
    text: 'Pick a job template or add your own lines. Totals update live — labour, materials, GST, the lot.',
  },
  {
    icon: Send,
    title: '3. Send it',
    text: 'Share a clean link your customer can open on their phone, accept or decline, or print it.',
  },
];

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
        <section className="rounded-2xl bg-[#0B1F3A] p-6 text-white sm:p-10">
          <p className="mb-2 inline-block rounded-full bg-[#FF6B00] px-3 py-1 text-xs font-bold uppercase tracking-wide">
            Free · Estimates only · No payments
          </p>
          <h1 className="text-3xl font-extrabold leading-tight sm:text-5xl">
            Quotes in minutes,
            <br />
            not on Sunday night.
          </h1>
          <p className="mt-3 max-w-xl text-base text-white/85 sm:text-lg">
            Tradie-QuoteTool helps plumbers, sparkies, painters and every other trade build clear
            estimates and take job requests — from your phone, on site.
          </p>
          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/quick-estimate"
              className="flex items-center justify-center gap-2 rounded-xl bg-[#FF6B00] px-8 py-4 text-lg font-extrabold text-white shadow-lg hover:bg-[#e66000]"
            >
              Start a quote <ArrowRight size={20} />
            </Link>
            <Link
              href="/account/signup"
              className="flex items-center justify-center rounded-xl border-2 border-white/40 px-8 py-4 text-lg font-bold text-white hover:bg-white/10"
            >
              Set up my business
            </Link>
          </div>
        </section>

        <section className="mt-8 grid gap-4 sm:grid-cols-3">
          {STEPS.map((step) => (
            <div key={step.title} className="rounded-2xl border border-slate-200 bg-white p-5">
              <span className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#FF6B00]/10 text-[#FF6B00]">
                <step.icon size={24} />
              </span>
              <h2 className="text-lg font-extrabold">{step.title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">{step.text}</p>
            </div>
          ))}
        </section>

        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h2 className="text-xl font-extrabold">Got a public page? Take job requests too.</h2>
          <p className="mt-1 text-sm text-slate-600">
            Every tradie gets a simple page like{' '}
            <span className="font-mono text-[#FF6B00]">/t/your-business</span> with your details and
            a job request form. Customers send the job; it lands in your inbox.
          </p>
          <Link
            href="/settings"
            className="mt-3 inline-block font-bold text-[#FF6B00] hover:underline"
          >
            Find your page link in Settings →
          </Link>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
