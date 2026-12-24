/**
 * Build the 2027 pages from content/2027/pages.json.
 *
 *  - 33 static pages: head tags, JSON-LD and <main> are rewritten in the
 *    existing file in content/pages/. Astro reads those HTML files at build time and
 *    wraps the <main> in the shared layout. Header, footer, asset tags and
 *    everything else in the file are left as they are, so the run is repeatable.
 *  - 16 casino reviews: content/casino-reviews/<slug>.json, rendered by
 *    src/pages/casino/[slug].astro at Astro build time.
 *
 * Run: node scripts/content-2027/parse.mjs && node scripts/content-2027/build-pages.mjs
 */
import fs from 'fs';
import path from 'path';
import { ROOT, PUBLIC_DIR, PAGES_DIR, REVIEWS_DIR, SITE, HUB_PATHS, OPERATORS, REVIEW_DATE, readPages, escapeHtml, inlineText } from './lib.mjs';
import { renderArticleMain, renderHubMain, renderReviewBody, jsonLdFor, breadcrumbLd, operatorCards, rankingPlaceholder } from './render.mjs';

const { pages } = readPages();
const carry = (name) => fs.readFileSync(path.join(ROOT, 'content', '2027', 'carryover', name), 'utf8').trim();

/** Breadcrumb labels where the document's working page name is not reader-facing. */
const CRUMB = {
    9: 'Casino reviews',
    10: 'Online casino law in Malaysia',
    11: 'Online casino MYR checklist',
    14: "Touch 'n Go casinos",
    16: 'Free credit and no deposit bonuses',
    26: 'Casino apps',
};

/**
 * Components the document asks for but does not spell out as copy. Each entry
 * names the page, the H2 it belongs to and, where the copy points at it
 * ("the list below"), the paragraph it follows. A heading that matches nothing
 * fails the build.
 */
const COMPONENTS = {
    1: [{ heading: 'Top-Rated Online Casino Reviews for Malaysian Players', after: /list below/, html: () => operatorCards() }],
    2: [{ heading: 'Top Malaysian live casino sites at a glance', after: /table below/, html: (o) => rankingPlaceholder('Live casino', 'Live casino ranking, not yet published', o) }],
    4: [{ heading: 'Online Slot Sites Covered by Our Reviews', after: /review pages for/, html: () => operatorCards(['1xbet', 'bc-game', '20-bet', 'm88', 'melbet', 'bk-8']) }],
    5: [{ heading: 'Our top-rated online blackjack casinos', after: /table below/, html: (o) => rankingPlaceholder('Blackjack casino', 'Blackjack casino ranking, not yet published', o) }],
    6: [{ heading: 'Top online roulette casinos Malaysia for 2027', after: /table below/, html: (o) => rankingPlaceholder('Roulette casino', 'Roulette casino ranking, not yet published', o) }],
    9: [{ heading: 'Casino reviews currently listed', html: () => operatorCards() }],
    26: [{ heading: 'Top mobile casino picks', after: /table we'll fill/, html: (o) => rankingPlaceholder('Mobile casino', 'Mobile casino ranking, not yet published', o) }],
    32: [
        { heading: 'Slot, provider and bonus scoring', html: () => `<div class="how-we-rate-article c27-carryover">\n${carry('how-we-rate-frameworks.html')}\n</div>` },
        { heading: 'Sample test log', html: () => carry('how-we-rate-test-log.html') },
    ],
};

/** Write with the line endings the file already uses, so a rebuild does not mix them. */
function writeKeepingEol(filePath, before, after) {
    const eol = /\r\n/.test(before) ? '\r\n' : '\n';
    fs.writeFileSync(filePath, after.replace(/\r?\n/g, eol));
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function setMeta(html, attr, key, value, file) {
    const re = new RegExp(`<meta\\b[^>]*\\b${attr}="${escapeRe(key)}"[^>]*>`, 'i');
    const m = html.match(re);
    if (!m) throw new Error(`${file}: no <meta ${attr}="${key}">`);
    if (!/\bcontent="[^"]*"/.test(m[0])) throw new Error(`${file}: <meta ${attr}="${key}"> has no content attribute`);
    const tag = m[0].replace(/\bcontent="[^"]*"/, () => `content="${value}"`);
    return html.replace(m[0], () => tag);
}

function setHead(html, page, ld, file) {
    const title = escapeHtml(page.seo.title);
    const desc = escapeHtml(page.seo.description);
    const url = `${SITE}${page.path === '/' ? '/' : page.path}`;
    let out = html;
    if (!/<title>[\s\S]*?<\/title>/.test(out)) throw new Error(`${file}: no <title>`);
    out = out.replace(/<title>[\s\S]*?<\/title>/, () => `<title>${title}</title>`);
    out = setMeta(out, 'name', 'description', desc, file);
    out = setMeta(out, 'property', 'og:title', title, file);
    out = setMeta(out, 'property', 'og:description', desc, file);
    out = setMeta(out, 'property', 'og:url', url, file);
    out = setMeta(out, 'name', 'twitter:title', title, file);
    out = setMeta(out, 'name', 'twitter:description', desc, file);
    const canon = out.match(/<link\b[^>]*\brel="canonical"[^>]*>/i);
    if (!canon) throw new Error(`${file}: no canonical link`);
    out = out.replace(canon[0], () => `<link rel="canonical" href="${url}">`);

    // Replace every JSON-LD block with the set the document specifies.
    const scripts = ld.map((o) => `    <script type="application/ld+json">${JSON.stringify(o).replace(/<\//g, '<\\/')}</script>`).join('\n');
    out = out.replace(/[ \t]*<script\b[^>]*\btype="application\/ld\+json"[^>]*>[\s\S]*?<\/script>[ \t]*\r?\n?/g, '');
    if (/application\/ld\+json/.test(out)) throw new Error(`${file}: a JSON-LD block survived removal`);
    if (!/<\/head>/.test(out)) throw new Error(`${file}: no </head>`);
    out = out.replace(/<\/head>/, () => `${scripts}\n</head>`);
    return out;
}

function setMain(html, main, file) {
    const count = (html.match(/<main\b/g) || []).length;
    if (count !== 1) throw new Error(`${file}: expected one <main>, found ${count}`);
    return html.replace(/<main\b[\s\S]*<\/main>/, () => main);
}

function setBodyClass(html, cls, file) {
    if (!/<body\b[^>]*>/.test(html)) throw new Error(`${file}: no <body>`);
    return html.replace(/<body\b[^>]*>/, () => `<body class="${cls}">`);
}

function insertsFactory(page, usedHeadings, opts) {
    const defs = COMPONENTS[page.n] || [];
    return (sec) => {
        const heading = inlineText(sec.heading);
        return defs
            .filter((d) => d.heading === heading)
            .map((d) => {
                usedHeadings.add(d.heading);
                return { after: d.after || null, html: d.html(opts) };
            });
    };
}

let written = 0;
const report = [];

for (const page of pages.filter((p) => p.type === 'page')) {
    const file = page.file;
    const filePath = path.join(PAGES_DIR, file);
    if (!fs.existsSync(filePath)) throw new Error(`${file}: file not found for ${page.path}`);
    const isHub = HUB_PATHS.has(page.path);
    const isHome = page.path === '/';
    const trail = isHome ? [{ name: 'Home', path: '/' }] : [{ name: 'Home', path: '/' }, { name: CRUMB[page.n] || page.name, path: page.path }];
    const used = new Set();
    const omitted = [];
    const ctx = { trail, isHome, omitted, insertsFor: insertsFactory(page, used, { tableScope: isHome }) };

    const main = isHub ? renderHubMain(page, ctx) : renderArticleMain(page, ctx);
    for (const d of COMPONENTS[page.n] || []) {
        if (!used.has(d.heading)) throw new Error(`${file}: component heading not found: "${d.heading}"`);
    }

    const original = fs.readFileSync(filePath, 'utf8');
    let html = original;
    html = setHead(html, page, jsonLdFor(page, trail), file);
    html = setMain(html, main, file);
    if (!isHub) {
        const extra = page.path === '/how-we-rate' ? ' page-how-we-rate' : '';
        html = setBodyClass(html, `page-about page-malaysia page-live-casino${extra}`, file);
    }
    writeKeepingEol(filePath, original, html);
    written++;
    if (omitted.length) report.push(`  ${page.path}: heading with no copy left out: ${omitted.join('; ')}`);
}

// ---- casino reviews ----
fs.mkdirSync(REVIEWS_DIR, { recursive: true });
const reviewSlugs = new Set();
for (const page of pages.filter((p) => p.type === 'review')) {
    const slug = page.path.replace('/casino/', '');
    const op = OPERATORS.find((o) => o.slug === slug);
    if (!op) throw new Error(`review ${page.path} is not in the operator list`);
    reviewSlugs.add(slug);
    const trail = [{ name: 'Home', path: '/' }, { name: 'Reviews', path: '/reviews' }, { name: op.name, path: page.path }];
    const out = {
        slug,
        name: op.name,
        title: page.seo.title,
        description: page.seo.description,
        h1: page.seo.h1,
        reviewDate: REVIEW_DATE,
        bodyHtml: renderReviewBody(page),
        breadcrumb: breadcrumbLd(trail).itemListElement.map((x) => ({ name: x.name, path: x.item.replace(SITE, '') || '/' })),
    };
    fs.writeFileSync(path.join(REVIEWS_DIR, `${slug}.json`), `${JSON.stringify(out, null, 2)}\n`);
}
for (const o of OPERATORS) if (!reviewSlugs.has(o.slug)) throw new Error(`no review in the document for ${o.slug}`);

// ---- stylesheet block ----
// The block sits at the end of styles.css between two markers and is replaced on every run.
const CSS_START = '/* c27:start */';
const CSS_END = '/* c27:end */';
const cssPath = path.join(PUBLIC_DIR, 'assets', 'css', 'styles.css');
const block = `${CSS_START}\n${fs.readFileSync(path.join(ROOT, 'scripts', 'content-2027', 'c27.css'), 'utf8').trim()}\n${CSS_END}\n`;
const cssBefore = fs.readFileSync(cssPath, 'utf8');
let css = cssBefore;
const startAt = css.indexOf(CSS_START);
if (startAt === -1) {
    css = `${css.replace(/\s*$/, '')}\n\n${block}`;
} else {
    const endAt = css.indexOf(CSS_END, startAt);
    if (endAt === -1) throw new Error('styles.css: c27 start marker without an end marker');
    css = `${css.slice(0, startAt)}${block}${css.slice(endAt + CSS_END.length).replace(/^\r?\n/, '')}`;
}
writeKeepingEol(cssPath, cssBefore, css);

console.log(`Built ${written} static pages and ${reviewSlugs.size} casino reviews.`);
console.log(REVIEW_DATE ? `Last reviewed: ${REVIEW_DATE}` : 'REVIEW_DATE is empty: no "Last reviewed" line and no dateModified were written.');
if (report.length) console.log(report.join('\n'));
