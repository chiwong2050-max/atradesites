'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, Wrench, Globe, Type } from 'lucide-react';
import { useSession } from '@/lib/auth-client';
import { useI18n } from '@/lib/i18n/I18nProvider';
import { LOCALES } from '@/lib/i18n/dictionaries';

const LINKS = [
  { href: '/quick-estimate', key: 'navQuickEstimate' },
  { href: '/quotes', key: 'navQuotes' },
  { href: '/job-requests', key: 'navJobRequests' },
  { href: '/rate-items', key: 'navRateItems' },
  { href: '/settings', key: 'navSettings' },
  { href: '/about', key: 'navAbout' },
  { href: '/faq', key: 'navFaq' },
] as const;

export default function SiteHeader() {
  const [open, setOpen] = useState(false);
  const [showLanguages, setShowLanguages] = useState(false);
  const [largerText, setLargerText] = useState(false);
  const pathname = usePathname();
  const { data: session } = useSession();
  const { t, locale, setLocale } = useI18n();
  const name = session?.user?.name ?? '';

  // Larger-text preference: read after mount, remember in a cookie for a year.
  useEffect(() => {
    const match = document.cookie.match(/(?:^|; )tqt_larger_text=([^;]*)/);
    const stored = match ? match[1] === '1' : false;
    setLargerText(stored);
    if (stored) document.documentElement.classList.add('tqt-larger-text');
  }, []);

  function toggleLargerText() {
    const next = !largerText;
    setLargerText(next);
    document.documentElement.classList.toggle('tqt-larger-text', next);
    document.cookie = `tqt_larger_text=${next ? '1' : '0'}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
  }

  return (
    <header className="bg-[#0B1F3A] text-white">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-lg focus:bg-[#FF6B00] focus:px-4 focus:py-2 focus:font-bold focus:text-white"
      >
        {t.skipToContent}
      </a>
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 font-extrabold tracking-tight">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FF6B00]">
            <Wrench size={20} className="text-white" aria-hidden="true" />
          </span>
          <span className="text-lg leading-tight">
            Tradie<span className="text-[#FF6B00]">QuoteTool</span>
          </span>
        </Link>
        <div className="flex items-center gap-2">
          {name ? (
            <Link
              href="/settings"
              className="hidden text-sm text-white/90 underline-offset-4 hover:underline sm:block"
            >
              {t.signedInAs} {name} · {t.myAccount}
            </Link>
          ) : (
            <Link
              href="/account/signin"
              className="hidden text-sm text-white/90 underline-offset-4 hover:underline sm:block"
            >
              {t.signIn}
            </Link>
          )}
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls="site-menu"
            className="flex min-h-[44px] items-center gap-2 rounded-lg border border-white/30 px-3 py-2 text-sm font-semibold hover:bg-white/10"
          >
            <Menu size={18} aria-hidden="true" /> {t.menu}
          </button>
        </div>
      </div>
      {open && (
        <nav id="site-menu" aria-label={t.menu} className="border-t border-white/15 bg-[#0B1F3A]">
          <div className="mx-auto max-w-5xl px-4 py-2">
            {name && (
              <p className="px-2 py-2 text-sm text-white/80 sm:hidden">
                {t.signedInAs} {name}
              </p>
            )}
            {LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className={`block min-h-[44px] rounded-lg px-3 py-3 text-base font-medium hover:bg-white/10 ${
                  pathname === link.href ? 'bg-white/10 text-[#FF6B00]' : ''
                }`}
              >
                {t[link.key]}
              </Link>
            ))}
            <Link
              href="/browse"
              onClick={() => setOpen(false)}
              className="block min-h-[44px] rounded-lg px-3 py-3 text-base font-medium hover:bg-white/10"
            >
              Browse all sections
            </Link>
            {name ? (
              <Link
                href="/account/logout"
                onClick={() => setOpen(false)}
                className="block min-h-[44px] rounded-lg px-3 py-3 text-base font-medium hover:bg-white/10"
              >
                {t.signOut}
              </Link>
            ) : (
              <Link
                href="/account/signin"
                onClick={() => setOpen(false)}
                className="block min-h-[44px] rounded-lg px-3 py-3 text-base font-medium hover:bg-white/10 sm:hidden"
              >
                {t.signIn}
              </Link>
            )}

            {/* Larger text toggle (remembered) */}
            <button
              type="button"
              onClick={toggleLargerText}
              aria-pressed={largerText}
              className="mt-2 flex min-h-[44px] w-full items-center gap-2 rounded-lg px-3 py-3 text-base font-medium hover:bg-white/10"
            >
              <Type size={18} aria-hidden="true" />
              {t.largerText}
              <span
                aria-hidden="true"
                className={`ml-auto inline-flex h-5 w-9 items-center rounded-full px-0.5 transition-colors ${
                  largerText ? 'bg-[#FF6B00]' : 'bg-white/25'
                }`}
              >
                <span
                  className={`h-4 w-4 rounded-full bg-white transition-transform ${
                    largerText ? 'translate-x-4' : ''
                  }`}
                />
              </span>
            </button>

            {/* Language switcher */}
            <div className="mt-2 border-t border-white/15 pt-2">
              <button
                type="button"
                onClick={() => setShowLanguages(!showLanguages)}
                aria-expanded={showLanguages}
                aria-controls="language-list"
                className="flex min-h-[44px] w-full items-center gap-2 rounded-lg px-3 py-3 text-base font-medium hover:bg-white/10"
              >
                <Globe size={18} aria-hidden="true" />
                {t.language}
                <span className="ml-auto text-sm text-white/70">
                  {LOCALES.find((l) => l.code === locale)?.label}
                </span>
              </button>
              {showLanguages && (
                <ul id="language-list" className="mt-1 grid grid-cols-2 gap-1 pb-2">
                  {LOCALES.map((l) => (
                    <li key={l.code}>
                      <button
                        type="button"
                        onClick={() => {
                          setLocale(l.code);
                          setShowLanguages(false);
                          setOpen(false);
                        }}
                        aria-current={locale === l.code ? 'true' : undefined}
                        className={`flex min-h-[44px] w-full items-center rounded-lg px-3 py-2 text-sm font-medium hover:bg-white/10 ${
                          locale === l.code ? 'bg-white/10 text-[#FF6B00]' : ''
                        }`}
                      >
                        {l.label}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
