import type { Metadata } from 'next';

// Quote pages are private between the tradie and their customer — never indexed.
export const metadata: Metadata = {
  title: 'Your quote',
  robots: { index: false, follow: false },
};

export default function QuoteCodeLayout({ children }: { children: React.ReactNode }) {
  return children;
}
