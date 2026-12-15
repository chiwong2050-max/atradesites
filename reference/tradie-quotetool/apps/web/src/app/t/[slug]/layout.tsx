import type { Metadata } from 'next';

// Tradie public pages are simple business pages; keep them out of search until
// the tradie deliberately shares them. Quote pages are also covered separately.
export const metadata: Metadata = {
  title: 'Tradie public page',
  robots: { index: false, follow: false },
};

export default function TradieSlugLayout({ children }: { children: React.ReactNode }) {
  return children;
}
