# 2027 content rollout: where the build differs from the document

Source: `docs/content/888reviews-2027-final-updated-content.md`. Built by `scripts/content-2027/` on branch `content-2027`. Nothing is pushed or deployed.

Each item below is a place where the published page is not a straight copy of the document, or where the document left a choice open. Items marked **Decision needed** change what readers see and should be confirmed before release.

## Decision needed

| # | What | What the build does now | Where to change it |
|---|---|---|---|
| 1 | Review date. The document says `[insert date]` and no date was supplied. | No "Last reviewed" line and no `dateModified` on any page. Two sentences still tell readers a date exists: "Check the review date." on `/reviews` and "Each review shows a review date." on `/how-we-rate`. | Set `REVIEW_DATE` in `scripts/content-2027/lib.mjs` (format `YYYY-MM-DD`), then re-run the build. The line and the schema date then appear on all 49 pages. |
| 2 | Footer trust band ("5,000+ slot reviews", "200+ casino reviews", "48h audit cycle", "Licensing verified", "Payout speed tested"). | Removed from the 34 templates covered by the document, because `/how-we-rate` has no written criteria these claims could link to. It still shows on `/vs/`, `/alternatives/`, `/ms/`, guides, news, provider, slot and bonus detail pages. | `scripts/content-2027/sitewide.mjs` removes the tag. `public/components/trust-band.html` is unchanged. |
| 3 | Secure / Trusted / Verified badges in the document's UI notes. | Shown nowhere, for the same reason as item 2. | Add the anchors to `TRUST_BADGE_CRITERIA` in `scripts/content-2027/render.mjs` once `/how-we-rate` has the criteria. |
| 4 | Ranking tables on `/live`, `/blackjack`, `/roulette` and `/casino-apps-malaysia`. The document says a table follows but gives no rows. | One placeholder row: "No casino ranked yet / Not yet scored / Not yet tested". The 16 operators are not listed in these tables. | `COMPONENTS` in `scripts/content-2027/build-pages.mjs`. |
| 5 | Operator names on review pages. Strapi has "1xbet", "CoinCasino" and "m88". | Pages use the document's spelling ("1xBet", "Coin Casino", "M88"). Only the logo comes from Strapi. The plan said name and logo would both come from Strapi. | `renderLocalCasinoReview` in `server-seo.js`. |
| 6 | Heading capitalisation. The site stylesheet capitalises every word in a heading, so "What the terms really say" displays as "What The Terms Really Say". | Left as is. The HTML holds the document's exact text. Only "iOS" and "eWallet" are protected from the transform. | `--heading-transform` in `public/assets/css/styles.css`. |
| 7 | Sitemap `lastmod`. | Set to `2026-12-18` for all listed URLs. This is a separate constant from the review date. | `CONTENT_LASTMOD` in `server-seo.js`. |

## Copy changed from the document

Five sentences were addressed to the team, or stopped being true once published.

| Page | Document text | Published text | Why |
|---|---|---|---|
| `/slots` | "99% listed on the live page, flagged below" (Book of 99 RTP cell) | "Check the active game version" | The cell was a note to the team. It now matches the other rows and the FAQ on the same page. |
| `/reviews` | "BC.Game is our current editor's pick." | Removed | No pick has a dated test behind it. The rest of the paragraph is unchanged. |
| `/reviews` | "By editorial score for now." | "Alphabetically for now." | No scores are published, so the list is alphabetical. |
| `/how-we-rate` | "[Add the refresh interval; the live page gives none.]" | Removed | Bracketed instruction to the team inside an FAQ answer. |
| `/casino/wsm-casino` | "The live page is a template, so this is a clean start." | Removed | Describes the old page to the team. |

## Links changed or dropped

| Page | Document link | Published | Why |
|---|---|---|---|
| `/slots`, `/blackjack`, `/roulette` | `/mobile` | `/casino-apps-malaysia` | `/mobile` now redirects there. |
| `/roulette` | `/fast-withdrawal` | `/fast-withdrawal-casino-malaysia` | The short URL does not exist. |
| `/reviews` | Related links to KK8, God55, JK8, Mamak24, Bearbrick888, We88, me88, MB8, Maxim88, 12Play and 96M reviews | Dropped | The document has no review for these 11 operators, so the links would redirect back to `/reviews`. |

## Structure

- **"Sources checked" heading.** 18 pages have this heading with nothing under it. The heading is left out on those pages.
- **`/pg-soft-slots-malaysia`** has two "Related pages" headings in the document. Both are published as written.
- **Operator lists.** `/` and `/reviews` list all 16 operators as cards in alphabetical order, each reading "Not yet scored" with a link to the review. `/slots` shows cards for the six operators its paragraph names (1xBet, 20Bet, BC.Game, BK8, M88, Melbet). No rank, score or outbound button.
- **"Editor's #1 Choice"** on `/blackjack` reads "Not yet awarded." Pick tables on `/` and `/blackjack` are the document's own rows.
- **Bonus callouts** named in UI notes render nothing, because the document lists no verified offer.
- **Review intros** repeat the first Key Takeaways sentence, as written in the document.
- **Court of Appeal wording** differs slightly between pages in the document. Each page is published as written.

## `/how-we-rate`

- The slot, provider and bonus scoring frameworks are carried over from the previous page, because the document refers to them without restating them. Two wording fixes were applied. The carried-over text still says "We test every title in-browser", which the rest of the 2027 copy does not support.
- The previous "Scores at a Glance" section is dropped.
- The sample test log is carried over. Its one row is dated 11 October 2026 and reads "Not yet verified / No dated test published".

Carried-over HTML is in `content/2027/carryover/`.

## Technical choices

- **Review pages** are rendered on the server from `content/casino-reviews/<slug>.json` and marked `data-cms="off"`, so `script.js` does not overwrite them. They render when Strapi is unreachable. In that case the logo is hidden.
- **Logos** are shown whole on a white tile rather than cropped to a circle.
- **`vercel.json`** includes `content/casino-reviews/**`, not all of `content/**`. The server reads nothing else from that folder.
- **Source links** carry `rel="nofollow noopener"`. They are excluded from the `affiliate_click` dataLayer event in `public/components/components.js`, since they are citations.
- **`/mobile`**, `/mobile/ios`, `/mobile/android` and `/mobile.html` redirect in one hop to `/casino-apps-malaysia`, with or without a trailing slash. The nav label still reads "Mobile".
- **Canonical URL on review pages** uses the request origin, as the other server-rendered detail pages already do. On production it is `https://888reviews.com`.

## Not changed, worth knowing

- `public/assets/js/player-reviews.js` still injects `Product`, `AggregateRating` and `Review` schema on provider and slot pages, and on any casino page that exists only in Strapi. The 16 rewritten reviews are not affected.
- The bonus detail page still shows a "Mobile friendly" chip. "Licensed operator" was removed from the same list.
- `script.js` still contains the code for the old mobile hub. Nothing calls it.
- `scripts/apply-phase3-pages.mjs` and `scripts/apply-additive-seo.mjs` are the older generators. Running them again would overwrite the 2027 pages.
- `/vs/`, `/alternatives/` and `/ms/` pages received only the nav link change. Their copy, schema and trust band are as before.

## Rebuilding

```
node scripts/content-2027/parse.mjs
node scripts/content-2027/build-pages.mjs
node scripts/content-2027/sitewide.mjs
npm start                               # Astro preview of the static build
node scripts/content-2027/verify.mjs
```

`verify.mjs` reads the document on its own and fails if a page is missing a paragraph, has a different H1, a title over 60 or description over 160 characters, team notes, `href="#"` in the main content, `FAQPage` / `Review` / `AggregateRating` schema, an external link without `rel`, a broken internal link, or a `/mobile` redirect of more than one hop.
