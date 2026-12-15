# TESTING — manual smoke tests before launch

Run the automated suite first: `npm test`. Then walk this list on a real phone (or a narrow browser window) before launch.

## On a phone (or 375px-wide window)

1. **Home loads fast** — the "Start a quote" button is visible without scrolling sideways; nothing overlaps.
2. **Quick estimate works one-handed** — pick Plumber → "Replace a tap"; the total updates as you change hours; the "Estimate only" line is visible.
3. **Save needs sign-in** — tapping "Save this quote" while signed out offers sign-up, not an error.
4. **Sign up + wizard** — create an account, complete the 5 wizard steps; the live preview shows your business name; skipping a step does not break saving.
5. **Build a quote** — add a template line, change qty, add a discount; totals update; "Send quote" creates a link and a paste-ready message.
6. **Open the share link in a new tab (signed out)** — the quote shows the tradie's details, itemised lines, GST, validity; Accept records the choice and shows the confirmation; the quote then shows as accepted in the tradie's list.
7. **Expired quote** — set a validity date in the past (via the editor); the public page shows the expired message and closes Accept/Decline.
8. **Public tradie page** — open `/t/<your-slug>`; the job request form validates empty fields; submit a request with a photo; it appears in the inbox with a NEW badge.
9. **Job request → quote** — open the request detail, tap "Make a quote from this request"; the builder is pre-filled with the customer's details.
10. **Inbox filters + CSV** — filter by New; the count matches; CSV downloads and opens in a spreadsheet.
11. **Quotes list** — filter by Accepted; sort by Highest value; the dashboard numbers match the list; page numbers work with more than 10 quotes.
12. **Search** — search a customer name; results match; a nonsense search shows the friendly empty state; a rude search shows "No matches" and never repeats the rude text.
13. **Menu** — the Menu button opens; every link goes somewhere real; "Larger text" toggles and survives a page reload; the language switcher changes the interface text and survives a reload.
14. **Footer form** — send a problem report; the green "Thanks, we got it" appears; it shows in Admin; CSV export works.
15. **Keyboard only (desktop)** — Tab through the home page: skip link appears first, every control shows a visible focus ring, nothing is unreachable.
16. **Zoom** — set browser zoom to 200%; all text stays readable and no layout breaks.
17. **Print** — on a public quote, Print preview shows a clean page: no menu, no footer, no buttons.
18. **Embed** — paste the embed code from Settings into any local HTML page; the calculator renders; resizing the window posts height updates; changing the estimate posts the estimate event.
19. **Crawler files** — `/robots.txt`, `/sitemap.xml`, `/llms.txt` all load; the sitemap lists only public pages.
20. **Honesty check** — no fake reviews, ratings, testimonials or invented statistics anywhere; every number traces to real data; any sample content is marked [DEMO].
