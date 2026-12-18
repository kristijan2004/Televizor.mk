# SEO/indexing fix — 2026-12-18

Google Search Console reported 607 URLs discovered from the sitemap but only
**26 indexed**. The cause was not the sitemap, not the redirects, and not a
repeat of the October Cloudflare problem — all three were verified healthy
first. Every page we served had an empty `<body>`.

Companion to `seo-indexing-fix-2026-10-13.md`, which fixed the earlier
"Couldn't fetch" symptom.

## 0. What was ruled out first

Worth recording, because these are the obvious suspects and all three were
fine:

- **Redirects.** `http://display.mk/`, `http://www.display.mk/` and
  `https://www.display.mk/` each return a single-hop 301 to
  `https://display.mk/`, which returns 200. Search Console listed the www and
  http variants under "Page with redirect" — that is the *correct* state for a
  non-canonical variant, not an error, and it accounts for 2 URLs, not the
  ~580 missing ones.
- **Sitemap.** Served fine, 607 URLs, correct `lastmod` handling.
- **Cloudflare / Googlebot.** Not re-checked in the dashboard, but crawling
  was demonstrably working: Search Console had discovered all 607 sitemap URLs
  and classified pages as "Crawled – currently not indexed", which requires
  successful fetches. (Per the October doc, a curl with a spoofed Googlebot
  user-agent would *not* have proved this — only Security Events or Search
  Console can.)

## 1. The `<body>` was empty on every page (the actual cause)

`/__html/*` in `server/index.js` rewrote only the `<head>`: title,
description, canonical, `og:`, and JSON-LD. The body stayed the stock CRA
shell — `<noscript>You need to enable JavaScript to run this app.</noscript>`
and an empty `<div id="root"></div>`.

Measured with curl as Googlebot, before the fix:

```
https://display.mk/                     2792 bytes
https://display.mk/tv/aiwa/43n21        3215 bytes
https://display.mk/novosti              2040 bytes
```

On the TV page, almost all of those 3215 bytes were the JSON-LD in the head.
The only body text on every single URL was "You need to enable JavaScript to
run this app."

**JSON-LD is not a substitute for content.** Google reads it as an annotation
*about* a page, not as the page. So ~600 URLs looked like the same empty
document differing only in head tags: thin and near-duplicate. Google renders
JavaScript, but render budget is rationed — it rendered a couple of dozen and
filed the rest under "Crawled – currently not indexed". That is exactly the
26.

**Fix:** `server/seoBody.js` builds a real body from the same sources the head
already used (the SQLite row, the generated article JSON) and the `/__html/*`
handler injects it into `#root`:

- TV pages: `h1`, image, retailer prices and stock, all five spec tables,
  special features
- Articles: the full text rendered from the `blocks` structure — paragraphs,
  headings, lists, images, quotes, links preserved
- Home, `/novosti`, `/edu`: heading, intro, and the TV and article listings

Nothing is hidden and nothing is written for the crawler that a visitor does
not see — that would be cloaking. The injection is wrapped in try/catch: a
failure there must never take a page down, since the head, the JSON-LD and the
app itself work without it.

### Why this does not break React

`src/index.js` uses `createRoot`, **not** `hydrateRoot`. React discards and
replaces the contents of `#root` on mount, so there is no hydration mismatch
and no console error. Verified in Chrome on all six page types.

nginx serves `@html` to real visitors too, not only to crawlers (it is the
fallback for any path that is not a file), so `seoBody.js` carries a small
inline stylesheet — otherwise visitors would see unstyled text for the moment
before the bundle loads.

## 2. No page linked to any other without JavaScript

The other half of the problem. With an empty body there were no `<a href>`
elements at all, so the sitemap was Google's only route to a TV page — no
internal link graph, nothing to distribute signal or to crawl along.

**Fix:** every prerendered page now carries the nav and footer, each TV page
links to others of the same brand and the same size (8 each, available stock
first), and the homepage lists 60 TVs plus recent articles. Not all ~600 on
the homepage: that is neither what a visitor sees (the real page loads 12 at a
time) nor useful to Google. The rest is in the sitemap.

## 3. `/uslovi` and `/privatnost` had their text only in JSX

The server had nowhere to read these two pages from, so they rendered as a
heading and a one-line description.

Copying the text into `seoBody.js` would have left two copies of the terms of
use and the privacy policy, which drift apart the moment someone edits one.
For legal text that is not a cosmetic problem — and the privacy policy is the
public URL registered with Google Play.

**Fix:** the text moved to `src/lib/legalPages.js` as data, in the same block
shape the articles already use, so the server renders it with the renderer
that was already there. `src/components/LegalPage.js` holds the shared layout;
the two pages were already visually identical and duplicated the same
styled-components, differing only in one link-colour rule. React and the
server now read one source.

Verified character by character that the rendered text is unchanged from
before the move.

## 4. `/__html/*` could 429 Googlebot

Found while sweeping all 564 local URLs: the route inherited the global
rate limit of **300 requests/minute per IP** (`server/index.js`, the
`rateLimit` registration). This route is the HTML of *every* page, for
visitors and crawlers alike.

Googlebot working through 600 sitemap URLs passes 5 requests/second easily,
and a 429 to Googlebot is not just one missed page: Google slows its crawl
rate and drops pages already indexed. That is the symptom we were there to
fix.

**Fix:** the route now has its own limit of 1200/minute. Little real
protection is lost — the pages are public and all of them are listed in the
sitemap, so this only changes how long a hypothetical scrape takes, from about
2 minutes to about 30 seconds. The real barrier against bulk extraction is
`/api/tvs` at 60/minute.

## Results

| | before | after |
|---|---|---|
| TV page served to Googlebot | 3215 bytes, no body text | ~8000 bytes, full specs and prices |
| Homepage | 2792 bytes | ~12000 bytes |
| `/uslovi` | ~3900 bytes, heading only | 6612 bytes, full text |
| `/privatnost` | ~3900 bytes, heading only | 9411 bytes, full text |

Checked after deploy: 80 random sitemap URLs through Cloudflare as Googlebot,
all 200 with a real body, average 8594 bytes. Encoded models work
(`philips/43pfs6808%2F12`, `lg/75%20mrgb%2087b3b` and others). A nonexistent
TV still returns 404. React mounts with zero console errors on the live site.

## Deploy notes specific to this change

Two things that will bite again:

- **New `src/lib/*.js` files must be deployed too.** `/opt/display-mk/src/lib/`
  is populated by copying, not by a git checkout. `server/seoBody.js` imports
  `src/lib/legalPages.js`, so shipping only `server/` would have stopped the
  service from starting. Those files sit under the root `package.json`, which
  is CommonJS, and load only through Node's module-syntax detection — so
  `node --check` reads them as CommonJS and wrongly fails on `export`.
  Syntax-check a copy renamed `.mjs`.
- **Do not use `rsync --delete` for the frontend.** The server had 345 files in
  `images/tvs/neptun/` against 172 in the local build (the nightly scraper
  writes them straight to the server), plus hand-made `*.bak` files in
  `/var/www/display.mk`. `scripts/deploy.sh` excludes the Neptun folder, but
  syncing without `--delete` is safer; stale hashed bundles are harmless.

## Why this matters for next time

A page can be perfect in Search Console's URL Inspector, have valid structured
data, a clean canonical and a healthy sitemap, and still not be indexed —
because none of those is content. When pages are "Crawled – currently not
indexed", fetch one as Googlebot and **measure the body text**, not the
status code:

```bash
curl -sS -A "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" \
  https://display.mk/tv/<brand>/<model> \
  | sed -n '/<body/,/<\/body>/p' | sed 's/<[^>]*>//g' | tr -s ' \n' ' \n'
```

If what comes back is "You need to enable JavaScript to run this app.", the
metadata is irrelevant.

Nothing here changes Search Console on its own. After deploying, use **Test
Live URL** on a few representative pages to confirm Google now sees content,
then **Request Indexing** on those; Google re-crawls the rest itself, over
days to weeks.
