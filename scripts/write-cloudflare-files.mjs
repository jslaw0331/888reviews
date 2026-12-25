/**
 * Prepare dist/ for Cloudflare. Runs after every build, but only does
 * something on Cloudflare (which sets WORKERS_CI=1). To try it locally:
 *   WORKERS_CI=1 npm run build && npx wrangler dev
 *
 * The redirects that need the host name or `?slug=` are in worker/index.js.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { WP_LEGACY_PREFIXES, allExactRedirects, astroRedirects } from '../src/lib/redirects.mjs';

if (!process.env.WORKERS_CI) process.exit(0);

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');

// Astro writes a small "Redirecting" page for each redirect. `_redirects` does
// that job here.
for (const from of Object.keys(astroRedirects())) {
    fs.rmSync(path.join(dist, from, 'index.html'), { force: true });
}

// Cloudflare serves about/index.html at /about/ and redirects /about to it, but the
// site's addresses have no trailing slash. about.html is served at /about.
let moved = 0;
for (const entry of fs.readdirSync(dist, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || entry.name !== 'index.html') continue;
    const folder = entry.parentPath;
    if (folder === dist) continue;
    fs.renameSync(path.join(folder, 'index.html'), `${folder}.html`);
    moved += 1;
}

// Cloudflare matches a rule's address exactly, so old links ending in a slash need a
// rule of their own. The first rule for an address wins, as on Vercel.
const exact = new Map();
function add(from, to, status = 308) {
    if (!exact.has(from)) exact.set(from, `${from} ${to} ${status}`);
}
for (const [from, to] of allExactRedirects()) {
    if (from === '/index.html') continue; // Cloudflare does this one itself.
    add(from, to, from === '/bonus.html' || from === '/post.html' ? 307 : 308);
    if (!from.endsWith('.html')) add(`${from}/`, to);
}
const under = [];
for (const [prefix, to] of WP_LEGACY_PREFIXES) {
    add(prefix, to);
    under.push(`${prefix}/* ${to} 308`);
}
if (exact.size > 2000 || under.length > 100) {
    throw new Error(`Too many redirects for Cloudflare: ${exact.size} exact, ${under.length} with *`);
}
fs.writeFileSync(path.join(dist, '_redirects'), `${[...exact.values(), ...under].join('\n')}\n`);

fs.writeFileSync(
    path.join(dist, '_headers'),
    `/ms/*
  X-Robots-Tag: noindex, follow
/_astro/*
  Cache-Control: public, max-age=31536000, immutable
/assets/*
  Cache-Control: public, max-age=604800, stale-while-revalidate=2592000
/media/*
  Cache-Control: public, max-age=604800, stale-while-revalidate=2592000
`,
);

console.log(`Cloudflare: ${moved} pages, ${exact.size + under.length} redirects`);
