import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { jsonLdScript, breadcrumbJsonLd } from '@/lib/seo';

export type Crumb = { name: string; path: string };

/**
 * Visible breadcrumbs + matching BreadcrumbList JSON-LD (server-rendered).
 * Link text always says where it goes.
 */
export default function Breadcrumbs({ items }: { items: Crumb[] }) {
  if (!items.length) return null;
  return (
    <nav aria-label="Breadcrumb" className="mb-4">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdScript(breadcrumbJsonLd(items)) }}
      />
      <ol className="flex flex-wrap items-center gap-1 text-sm text-slate-500">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={item.path} className="flex items-center gap-1">
              {isLast ? (
                <span aria-current="page" className="font-semibold text-slate-700">
                  {item.name}
                </span>
              ) : (
                <>
                  <Link href={item.path} className="hover:text-[#FF6B00] hover:underline">
                    {item.name}
                  </Link>
                  <ChevronRight size={14} aria-hidden="true" className="text-slate-400" />
                </>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
