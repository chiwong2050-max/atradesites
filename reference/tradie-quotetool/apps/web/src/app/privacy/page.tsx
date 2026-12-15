import Link from 'next/link';
import { Lock } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

export default function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="mx-auto w-full max-w-2xl flex-1 px-4 py-8">
        <Breadcrumbs
          items={[
            { name: 'Home', path: '/' },
            { name: 'Privacy Policy', path: '/privacy' },
          ]}
        />
        <h1 className="flex items-center gap-2 text-3xl font-extrabold">
          <Lock className="text-[#FF6B00]" aria-hidden="true" /> Privacy Policy
        </h1>
        <div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-700">
          <p>Last updated: December 2026</p>

          <h2 className="text-lg font-extrabold">What we store</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              <strong>Account details:</strong> your name, email address and password (stored only
              as a secure hash, never as plain text).
            </li>
            <li>
              <strong>Content you submit:</strong> your business details and rates, the quotes you
              create, and the job requests your customers send you (including photos they attach).
            </li>
            <li>
              <strong>Feedback messages:</strong> problem reports and ideas you send us, with your
              email if you choose to leave it.
            </li>
            <li>
              <strong>Basic anonymous usage:</strong> simple counts of which pages are used, with no
              personal identifiers. No advertising trackers.
            </li>
            <li>
              <strong>Your preferences:</strong> your chosen language and larger-text setting, kept
              in a small cookie on your device.
            </li>
          </ul>

          <h2 className="text-lg font-extrabold">What we never do</h2>
          <p>
            We do not sell your data or your customers&apos; data. We do not send marketing emails.
            We do not use advertising or cross-site tracking cookies — only the essential cookie
            that keeps you signed in, plus the two preference cookies above.
          </p>

          <h2 className="text-lg font-extrabold">Your customers&apos; data</h2>
          <p>
            Quotes and job requests contain your customers&apos; names and contact details. You are
            responsible for handling that information in line with your own privacy obligations (for
            example, the Australian Privacy Principles).
          </p>

          <h2 className="text-lg font-extrabold">Deleting your data</h2>
          <p>
            You can delete quotes and rate items yourself at any time. To delete your account and
            everything linked to it, ask us through the{' '}
            <Link href="/contact" className="font-bold text-[#FF6B00] hover:underline">
              Contact page
            </Link>{' '}
            and we will remove it.
          </p>

          <h2 className="text-lg font-extrabold">Questions</h2>
          <p>
            Anything unclear? Ask us on the{' '}
            <Link href="/contact" className="font-bold text-[#FF6B00] hover:underline">
              Contact page
            </Link>
            .
          </p>
        </div>
      </main>
      <SiteFooter />
    </div>
  );
}
