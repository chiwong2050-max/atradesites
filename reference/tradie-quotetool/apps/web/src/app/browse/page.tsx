import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Calculator,
  ClipboardList,
  Inbox,
  Tags,
  Settings,
  HelpCircle,
  Info,
  FileText,
  Lock,
  Mail,
  LayoutDashboard,
  ArrowRight,
} from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import Breadcrumbs from '@/components/Breadcrumbs';
import { pageMetadata } from '@/lib/seo';

export const metadata: Metadata = pageMetadata({
  title: 'Browse all sections — Tradie-QuoteTool',
  description:
    'Every part of Tradie-QuoteTool in one place: the estimate calculator, quotes, job requests, rate items, help pages and policies.',
  path: '/browse',
});

const SECTIONS = [
  {
    href: '/quick-estimate',
    icon: Calculator,
    title: 'Quick estimate',
    text: 'Free estimate calculator — no sign-in needed to try it.',
  },
  {
    href: '/quotes',
    icon: ClipboardList,
    title: 'Quotes',
    text: 'Build, send and track your quotes.',
  },
  {
    href: '/job-requests',
    icon: Inbox,
    title: 'Job requests',
    text: 'Jobs customers send from your public page.',
  },
  {
    href: '/rate-items',
    icon: Tags,
    title: 'Rate items',
    text: 'Your go-to prices, ready to drop into quotes.',
  },
  {
    href: '/dashboard',
    icon: LayoutDashboard,
    title: 'Dashboard',
    text: 'Your real numbers — sent, accepted, average.',
  },
  {
    href: '/settings',
    icon: Settings,
    title: 'Settings',
    text: 'Business details, public page link and embed code.',
  },
  {
    href: '/about',
    icon: Info,
    title: 'About',
    text: 'What the tool is and what it is not.',
  },
  {
    href: '/faq',
    icon: HelpCircle,
    title: 'FAQ',
    text: 'Short honest answers to common questions.',
  },
  {
    href: '/terms',
    icon: FileText,
    title: 'Terms of Use',
    text: 'Plain standard terms.',
  },
  {
    href: '/privacy',
    icon: Lock,
    title: 'Privacy Policy',
    text: 'What is stored and what is never done with it.',
  },
  {
    href: '/contact',
    icon: Mail,
    title: 'Contact',
    text: 'Reach the team.',
  },
];

export default function BrowsePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <Breadcrumbs
          items={[
            { name: 'Home', path: '/' },
            { name: 'Browse', path: '/browse' },
          ]}
        />
        <h1 className="text-3xl font-extrabold">Browse Tradie-QuoteTool</h1>
        <p className="mt-2 text-sm text-slate-600">Every main section in one place.</p>
        <ul className="mt-6 grid gap-3 sm:grid-cols-2">
          {SECTIONS.map((section) => (
            <li key={section.href}>
              <Link
                href={section.href}
                className="flex h-full items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4 hover:border-[#FF6B00]"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FF6B00]/10 text-[#FF6B00]">
                  <section.icon size={20} aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="flex items-center gap-1 font-extrabold">
                    {section.title}
                    <ArrowRight size={14} aria-hidden="true" className="text-slate-400" />
                  </span>
                  <span className="mt-0.5 block text-sm text-slate-600">{section.text}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </main>
      <SiteFooter />
    </div>
  );
}
