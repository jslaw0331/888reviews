# Cloudflare preview

The `redesign` branch runs on Cloudflare as a Worker in front of the static site.

- **Settings > Build:** Git branch `redesign`, build command `npm run build`,
  deploy command `npx wrangler deploy`.
- **`worker/index.js`:** keeps every address except 888reviews.com out of search
  engines (`noindex`), and handles the `www`, `cms` and `?slug=` redirects. The
  test address has no password, so anyone with the link can open it.
- **`scripts/write-cloudflare-files.mjs`:** writes the other redirects and the
  headers after each build on Cloudflare.

Connecting 888reviews.com to the Worker releases the site.

A build log without a line like `Cloudflare: 157 pages, 313 redirects` used the
wrong branch: check the Git branch in Settings > Build.
