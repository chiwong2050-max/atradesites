'use client';

import { useState } from 'react';
import { HelpCircle, ChevronDown } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { FAQ_GROUPS } from '@/lib/faq-data';

export default function FaqPage() {
  const [openKey, setOpenKey] = useState<string | null>('0-0');

  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="mx-auto w-full max-w-2xl flex-1 px-4 py-8">
        <Breadcrumbs
          items={[
            { name: 'Home', path: '/' },
            { name: 'FAQ', path: '/faq' },
          ]}
        />
        <h1 className="flex items-center gap-2 text-3xl font-extrabold">
          <HelpCircle className="text-[#FF6B00]" aria-hidden="true" /> Frequently asked questions
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Short, honest answers about what Tradie-QuoteTool does and how it works.
        </p>

        {FAQ_GROUPS.map((group, groupIndex) => (
          <section key={group.heading} className="mt-8">
            <h2 className="text-xl font-extrabold">{group.heading}</h2>
            <div className="mt-3 space-y-2">
              {group.items.map((faq, itemIndex) => {
                const key = `${groupIndex}-${itemIndex}`;
                const isOpen = openKey === key;
                const headingId = `faq-q-${key}`;
                const panelId = `faq-a-${key}`;
                return (
                  <div key={key} className="rounded-2xl border border-slate-200 bg-white">
                    <h3>
                      <button
                        type="button"
                        onClick={() => setOpenKey(isOpen ? null : key)}
                        className="flex w-full items-center justify-between gap-3 p-4 text-left font-bold"
                        aria-expanded={isOpen}
                        aria-controls={panelId}
                        id={headingId}
                      >
                        {faq.q}
                        <ChevronDown
                          size={18}
                          aria-hidden="true"
                          className={`shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                        />
                      </button>
                    </h3>
                    {isOpen && (
                      <p
                        id={panelId}
                        aria-labelledby={headingId}
                        className="px-4 pb-4 text-sm leading-relaxed text-slate-600"
                      >
                        {faq.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        ))}

        <p className="mt-8 text-sm text-slate-600">
          Something we have not answered? Use the{' '}
          <a href="/contact" className="font-bold text-[#FF6B00] hover:underline">
            Contact page
          </a>{' '}
          or the form in the footer below.
        </p>
      </main>
      <SiteFooter />
    </div>
  );
}
