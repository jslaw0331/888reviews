# Cloudflare preview

The `redesign` branch runs on Cloudflare as a Worker in front of the static site.

- **Settings > Build:** Git branch `redesign`, build command `npm run build`,
  deploy command `npx wrangler deploy`.
- **Settings > Variables and Secrets:** a secret named `PREVIEW_PASSWORD`. Never
  commit its value. Without it, the test site stays closed.
- **`worker/index.js`:** asks for the password on every address except
  888reviews.com, and handles the `www`, `cms` and `?slug=` redirects.
- **`scripts/write-cloudflare-files.mjs`:** writes the other redirects and the
  headers after each build on Cloudflare.

Connecting 888reviews.com to the Worker releases the site: that address has no
password.

A build log without a line like `Cloudflare: 157 pages, 313 redirects` used the
wrong branch: check the Git branch in Settings > Build.
