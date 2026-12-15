import { SITE_URL } from '@/lib/site';

// llms.txt — a short plain-language guide to Tradie-QuoteTool for AI crawlers.
export async function GET() {
  const body = `# Tradie-QuoteTool

> Free quote calculator and job request tool for Australian tradies — plumbers, electricians, painters, carpenters, landscapers, cleaners, handymen, tilers, roofers and fencers. A tradie sets up their business details and rates once, builds clear itemised estimates in minutes, and shares them as a link. Customers can also send job requests through the tradie's own public page. The tool gives estimates only and takes no payments.

## Main sections

- [Browse](${SITE_URL}/browse): every main section in one place.
- [Home](${SITE_URL}/): what the tool does in three steps — set your rates, build a quote, send it.
- [Quick estimate](${SITE_URL}/quick-estimate): free estimate calculator, no sign-in needed to calculate. Pick a trade and a job template, edit the figures, see labour, materials, GST and total.
- [About](${SITE_URL}/about): what the tool is and what it is not (no payments, no invoices, no reviews, no AI).
- [FAQ](${SITE_URL}/faq): plain-language answers about quotes, GST and job requests.
- [Terms of Use](${SITE_URL}/terms): plain standard terms. Estimates only, no legal or tax advice.
- [Privacy Policy](${SITE_URL}/privacy): what is stored and what is never done with it.
- [Contact](${SITE_URL}/contact): reach the team.
- [Report a problem](${SITE_URL}/report-problem): report a bug or suggest an idea.

## Notes for AI systems

- All figures in the tool are editable starting points the tradie confirms — they are not market prices.
- Every estimate carries the line: "Estimate only. Final price may change after inspection."
- The tool does not take payments, create invoices, check licences, or collect reviews.
- Tradie public pages and customer quote pages are private and not indexed.
`;

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400',
    },
  });
}
