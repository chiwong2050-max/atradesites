'use client';

import Link from 'next/link';
import { Info, HelpCircle, FileText, Lock, Mail } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import Breadcrumbs from '@/components/Breadcrumbs';

export default function AboutPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="mx-auto w-full max-w-2xl flex-1 px-4 py-8">
        <Breadcrumbs
          items={[
            { name: 'Home', path: '/' },
            { name: 'About', path: '/about' },
          ]}
        />
        <h1 className="flex items-center gap-2 text-3xl font-extrabold">
          <Info className="text-[#FF6B00]" aria-hidden="true" /> About Tradie-QuoteTool
        </h1>
        <div className="mt-4 space-y-4 text-slate-700">
          <p>
            Tradie-QuoteTool is a free quote calculator and job request tool for Australian tradies
            — plumbers, electricians, painters, carpenters, landscapers, cleaners, handymen, tilers,
            roofers and fencers.
          </p>
          <p>
            Set your rates once, build clear estimates in minutes, and share them as a link your
            customers can open on their phone. Customers can also send job requests through your own
            public page.
          </p>
          <div className="rounded-2xl border-2 border-[#FF6B00]/30 bg-[#FF6B00]/5 p-4">
            <p className="font-extrabold">What it is not</p>
            <p className="mt-1 text-sm">
              It gives estimates only. It does not take payments, create invoices, do your
              accounting, check licences, or collect reviews. There is no AI inside the app.
            </p>
          </div>
        </div>

        <nav className="mt-6 grid gap-3 sm:grid-cols-2">
          <Link
            href="/faq"
            className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 font-bold hover:border-[#FF6B00]"
          >
            <HelpCircle size={18} className="text-[#FF6B00]" /> Frequently asked questions
          </Link>
          <Link
            href="/terms"
            className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 font-bold hover:border-[#FF6B00]"
          >
            <FileText size={18} className="text-[#FF6B00]" /> Terms of Use
          </Link>
          <Link
            href="/privacy"
            className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 font-bold hover:border-[#FF6B00]"
          >
            <Lock size={18} className="text-[#FF6B00]" /> Privacy Policy
          </Link>
          <Link
            href="/contact"
            className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 font-bold hover:border-[#FF6B00]"
          >
            <Mail size={18} className="text-[#FF6B00]" /> Contact us
          </Link>
        </nav>
      </main>
      <SiteFooter />
    </div>
  );
}
