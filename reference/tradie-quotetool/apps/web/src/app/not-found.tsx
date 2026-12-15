import Link from 'next/link';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main id="main-content" className="mx-auto w-full max-w-2xl flex-1 px-4 py-16 text-center">
        <p className="text-5xl font-extrabold text-[#FF6B00]">404</p>
        <h1 className="mt-2 text-2xl font-extrabold">Page not found</h1>
        <p className="mt-1 text-sm text-slate-600">
          That page doesn&apos;t exist. Check the link, or head back to the home page.
        </p>
        <Link
          href="/"
          className="mt-4 inline-block rounded-xl bg-[#FF6B00] px-6 py-3 font-extrabold text-white"
        >
          Back to home
        </Link>
      </main>
      <SiteFooter />
    </div>
  );
}
