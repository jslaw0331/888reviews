/**
 * Site-wide rules that sit outside <main>, applied after build-pages.mjs.
 * Safe to run again: every step checks the current state first.
 *
 *  1. /mobile was merged into /casino-apps-malaysia: every link to /mobile,
 *     /mobile/ios or /mobile/android in every HTML file (root, ms/, vs/,
 *     alternatives/, components/) now points at /casino-apps-malaysia, and
 *     content/pages/mobile.html is deleted.
 *  2. On the pages the 2027 document covers (33 static files and the casino
 *     review template): every off-site link carries rel="nofollow noopener",
 *     and the footer trust band is removed, because its claims ("Payout speed
 *     tested", "200+ casino reviews") have no written criteria behind them.
 *  3. public/llms.txt is rewritten from the page list.
 *
 * Run: node scripts/content-2027/sitewide.mjs
 */
import fs from 'fs';
import path from 'path';
import { PUBLIC_DIR, PAGES_DIR, SITE, REVIEW_DATE, readPages, formatDate } from './lib.mjs';

const { pages } = readPages();
const DOC_FILES = new Set(pages.filter((p) => p.type === 'page').map((p) => p.file));
const OLD_MOBILE = /href="\/mobile(?:\/(?:ios|android))?\/?"/g;
const TRUST_BAND = /[ \t]*<site-trust-band><\/site-trust-band>[ \t]*\r?\n?/g;

function htmlFiles(dir, rel = '') {
    return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
        const r = rel ? `${rel}/${e.name}` : e.name;
        if (e.isDirectory()) return e.name === 'assets' ? [] : htmlFiles(path.join(dir, e.name), r);
        return e.name.endsWith('.html') ? [r] : [];
    });
}

/** rel="nofollow noopener" on every <a> whose href leaves the site. */
function relOnExternalLinks(html) {
    let changed = 0;
    const out = html.replace(/<a\b[^>]*>/g, (tag) => {
        const href = (tag.match(/\bhref="([^"]*)"/) || [])[1] || '';
        if (!/^https?:\/\//i.test(href) || /^https?:\/\/(www\.)?888reviews\.com(\/|$)/i.test(href)) return tag;
        const want = 'rel="nofollow noopener"';
        const next = /\brel="[^"]*"/.test(tag) ? tag.replace(/\brel="[^"]*"/, want) : tag.replace(/^<a\b/, `<a ${want}`);
        if (next !== tag) changed++;
        return next;
    });
    return { out, changed };
}

const mobilePage = path.join(PAGES_DIR, 'mobile.html');
if (fs.existsSync(mobilePage)) {
    fs.unlinkSync(mobilePage);
    console.log('Deleted content/pages/mobile.html');
}

const totals = { files: 0, mobileLinks: 0, rel: 0, bands: 0 };
const htmlTargets = [
    ...htmlFiles(PAGES_DIR).map((rel) => ({ rel, filePath: path.join(PAGES_DIR, rel) })),
    ...htmlFiles(path.join(PUBLIC_DIR, 'components')).map((rel) => ({
        rel: `components/${rel}`,
        filePath: path.join(PUBLIC_DIR, 'components', rel),
    })),
];
for (const { rel, filePath } of htmlTargets) {
    const before = fs.readFileSync(filePath, 'utf8');
    let html = before;

    const mobile = (html.match(OLD_MOBILE) || []).length;
    if (mobile) html = html.replace(OLD_MOBILE, 'href="/casino-apps-malaysia"');
    totals.mobileLinks += mobile;

    if (DOC_FILES.has(rel)) {
        const r = relOnExternalLinks(html);
        html = r.out;
        totals.rel += r.changed;
        const bands = (html.match(TRUST_BAND) || []).length;
        if (bands) html = html.replace(TRUST_BAND, '');
        totals.bands += bands;
    }

    if (html !== before) {
        fs.writeFileSync(filePath, html);
        totals.files++;
    }
}

// ---- llms.txt ----
const url = (p) => `${SITE}${p.path === '/' ? '/' : p.path}`;
const list = (items) => items.map((p) => `- ${url(p)}`).join('\n');
const staticPages = pages.filter((p) => p.type === 'page');
const reviews = pages.filter((p) => p.type === 'review');
const known = new Set(reviews.map((p) => p.path));
const extraReviews = fs
    .readdirSync(path.join(path.dirname(PUBLIC_DIR), 'content', 'casino-reviews'))
    .filter((name) => name.endsWith('.json'))
    .map((name) => `/casino/${name.replace(/\.json$/, '')}`)
    .filter((p) => !known.has(p))
    .sort()
    .map((p) => ({ path: p }));
const dated = REVIEW_DATE
    ? `Pages were last reviewed on ${formatDate(REVIEW_DATE)}; the date is written on each page.`
    : 'Pages do not carry a "Last reviewed" date yet; one is added when the editorial check is done.';
const llms = `# 888reviews

Independent editorial site about online casinos for readers in Malaysia. English. 888reviews does not operate a casino. Pages are not legal advice.

## Prefer these URLs
${list(staticPages)}

## Casino reviews
${list([...reviews, ...extraReviews])}

## Accuracy
No casino is ranked or scored yet: lists are alphabetical and scores read "Not yet scored". Quote a figure only when the page states a source or says it is not yet verified. An offshore licence is not described as a Malaysian licence. ${dated}
`;
const llmsPath = path.join(PUBLIC_DIR, 'llms.txt');
const llmsBefore = fs.existsSync(llmsPath) ? fs.readFileSync(llmsPath, 'utf8') : '';
const llmsOut = /\r\n/.test(llmsBefore) ? llms.replace(/\n/g, '\r\n') : llms;
if (llmsOut !== llmsBefore) {
    fs.writeFileSync(llmsPath, llmsOut);
    console.log('Rewrote public/llms.txt');
}

for (const file of DOC_FILES) {
    if (!fs.existsSync(path.join(PAGES_DIR, file))) throw new Error(`sitewide: ${file} is missing`);
}
console.log(`Changed ${totals.files} files: ${totals.mobileLinks} /mobile links repointed, ${totals.rel} external links given rel="nofollow noopener", ${totals.bands} trust bands removed.`);
