import Link from 'next/link';
import { FileText } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import Breadcrumbs from '@/components/Breadcrumbs';

export const metadata = { title: 'Terms of Use — Tradie-QuoteTool' };

export default function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="mx-auto w-full max-w-2xl flex-1 px-4 py-8">
        <Breadcrumbs
          items={[
            { name: 'Home', path: '/' },
            { name: 'Terms of Use', path: '/terms' },
          ]}
        />
        <h1 className="flex items-center gap-2 text-3xl font-extrabold">
          <FileText className="text-[#FF6B00]" aria-hidden="true" /> Terms of Use
        </h1>
        <div className="mt-4 space-y-4 text-sm leading-relaxed text-slate-700">
          <p>Last updated: December 2026</p>
          <h2 className="text-lg font-extrabold">1. What this service is</h2>
          <p>
            Tradie-QuoteTool is a free tool that helps tradespeople create estimates and receive job
            requests. All amounts produced by the tool are estimates only. They are not fixed
            prices, invoices, contracts, or legal documents.
          </p>
          <h2 className="text-lg font-extrabold">2. No payments</h2>
          <p>
            The service does not process payments of any kind. Any money you charge or pay happens
            entirely outside this tool.
          </p>
          <h2 className="text-lg font-extrabold">3. Your responsibility</h2>
          <p>
            You are responsible for the accuracy of the figures you enter, for your own licensing,
            insurance and legal obligations, and for any agreement you make with your customers. The
            service does not verify licences, qualifications or insurance.
          </p>
          <h2 className="text-lg font-extrabold">4. No warranty</h2>
          <p>
            The service is provided &quot;as is&quot; without warranties of any kind. We do not
            guarantee that the tool will be uninterrupted or error-free.
          </p>
          <h2 className="text-lg font-extrabold">5. Limitation of liability</h2>
          <p>
            To the maximum extent permitted by law, we are not liable for any loss arising from your
            use of the tool, including reliance on estimates it produces.
          </p>
          <h2 className="text-lg font-extrabold">6. Acceptable use</h2>
          <p>
            Please use the service respectfully and lawfully. Do not use it to harass anyone, send
            spam, or break the law.
          </p>
          <h2 className="text-lg font-extrabold">7. Changes</h2>
          <p>
            We may update these terms from time to time. Continued use of the service means you
            accept the current version.
          </p>
          <p>
            Questions? See the{' '}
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
