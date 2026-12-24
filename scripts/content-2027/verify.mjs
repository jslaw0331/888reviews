/**
 * Checks the built site against the 2027 content document. Exits 1 on any failure.
 *
 * The copy check reads the document itself, line by line, not pages.json, so
 * it catches mistakes in the parser as well as in the renderer.
 *
 * Run (server on localhost:3000):  node scripts/content-2027/verify.mjs
 * Other server:                    node scripts/content-2027/verify.mjs --base=http://localhost:3111
 * Files only (no HTTP checks):     node scripts/content-2027/verify.mjs --offline
 */
import fs from 'fs';
import path from 'path';
import { PAGES_DIR, DOC_PATH, REVIEWS_DIR, SITE, REVIEW_DATE, OPERATORS, readPages, inlineText } from './lib.mjs';

const args = process.argv.slice(2);
const OFFLINE = args.includes('--offline');
const BASE = (args.find((a) => a.startsWith('--base=')) || '--base=http://localhost:3000').slice(7).replace(/\/$/, '');
const TARGET = '/casino-apps-malaysia';

const { pages, deviations } = readPages();
const failures = [];
const notes = [];
const fail = (where, msg) => failures.push(`${where}: ${msg}`);
let unitsChecked = 0;

// ---------------------------------------------------------------- text helpers
const INLINE_TAGS = 'a|strong|em|b|i|span|time|code|u|s|small|sup|sub';
function decode(s) {
    return s
        .replace(/&nbsp;/g, ' ')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;|&apos;/g, "'")
        .replace(/&hellip;/g, '…')
        .replace(/&middot;/g, '·')
        .replace(/&copy;/g, '©')
        .replace(/&amp;/g, '&');
}
/** Visible text with every space removed, so line wrapping and tag boundaries cannot hide a match. */
function squashHtml(html) {
    return decode(
        String(html)
            .replace(/<script[\s\S]*?<\/script>/gi, ' ')
            .replace(/<style[\s\S]*?<\/style>/gi, ' ')
            .replace(new RegExp(`</?(?:${INLINE_TAGS})\\b[^>]*>`, 'gi'), '')
            .replace(/<[^>]+>/g, ' '),
    ).replace(/\s+/g, '');
}
const squash = (s) => String(s).replace(/\s+/g, '');
const tagText = (html) => decode(String(html).replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();

/** The document's inline markdown, reduced to the text a reader sees (written separately from lib.mjs). */
function rawText(md) {
    return md
        .replace(/\\(.)/g, (_, c) => `\uE000${c.codePointAt(0)}\uE001`)
        .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '$1')
        .replace(/\*/g, '')
        .replace(/\uE000(\d+)\uE001/g, (_, n) => String.fromCodePoint(Number(n)))
        .replace(/\s+\(\/[a-z0-9/-]*\)/g, '') // a bare "(/path)" mention becomes a link on the page
        .replace(/\s+/g, ' ')
        .trim();
}

// ---------------------------------------------------------------- the document
const doc = fs.readFileSync(DOC_PATH, 'utf8').replace(/\r\n/g, '\n');
const docPages = new Map();
{
    const parts = doc.split(/^# \*\*Page (\d+): /m);
    for (let i = 1; i < parts.length; i += 2) {
        const n = Number(parts[i]);
        const body = parts[i + 1];
        const start = body.search(/^## \*\*Rewritten content\*\*/m);
        if (start === -1) throw new Error(`verify: page ${n} has no "Rewritten content" section`);
        const rest = body.slice(start).split('\n').slice(1).join('\n');
        const end = rest.search(/^## \*\*/m);
        docPages.set(n, (end === -1 ? rest : rest.slice(0, end)).split('\n'));
    }
}
if (docPages.size !== 49) throw new Error(`verify: expected 49 pages in the document, found ${docPages.size}`);

/** Text units of one page, straight from the document, with the logged deviations applied. */
function docUnits(page) {
    const fix = (text) => deviations.filter((d) => d.page === page.n && d.kind === 'copy').reduce((t, f) => t.split(f.from).join(f.to), text).replace(/\s+/g, ' ').trim();
    const dropped = deviations.filter((d) => d.page === page.n && d.kind === 'related-dropped').map((d) => `](${SITE}${d.href})`);
    const emptyHeadings = new Set(page.sections.filter((s) => s.empty).map((s) => inlineText(s.heading)));
    const units = [];
    let h1 = '';
    for (let line of docPages.get(page.n)) {
        line = line.trim();
        if (!line) continue;
        if (/^\*\*Editor note:\*\*/.test(line) || /^\*\*UI component:/.test(line)) continue;
        if (/^\*Last reviewed:/.test(line)) continue;
        if (/^\|\s*:?-{2,}/.test(line)) continue;
        if (dropped.some((d) => line.includes(d))) continue;
        const mH1 = line.match(/^\*\*H1:\s*(.+?)\*\*$/);
        if (mH1) {
            h1 = rawText(mH1[1]);
            continue;
        }
        const mH = line.match(/^H([23])\s+\*\*(.+?)\*\*$/);
        if (mH) {
            const text = rawText(mH[2]);
            units.push({ kind: `h${mH[1]}`, text, optional: false });
            continue;
        }
        if (line.startsWith('|')) {
            for (const cell of line.replace(/^\||\|$/g, '').split('|')) {
                const text = fix(rawText(cell));
                if (text) units.push({ kind: 'cell', text });
            }
            continue;
        }
        const text = fix(rawText(line.replace(/^(\*|\d+\.)\s+/, '')));
        if (text) units.push({ kind: 'text', text });
    }
    return { h1, units };
}

// ---------------------------------------------------------------- page checks
const BANNED_TEXT = ['Editor note', 'UI component', 'Flags for the team', '[insert date', 'Not for publication'];
const BANNED_UI = ['Licensed operator', 'Visit casino', 'Coming soon', 'Play Here', 'site-trust-band', 'malaysia-listing-meta__badge'];
const BANNED_SCHEMA = new Set(['FAQPage', 'Review', 'AggregateRating', 'Rating']);

function schemaTypes(node, out = []) {
    if (Array.isArray(node)) node.forEach((n) => schemaTypes(n, out));
    else if (node && typeof node === 'object') {
        if (node['@type']) out.push(...[].concat(node['@type']));
        Object.values(node).forEach((v) => schemaTypes(v, out));
    }
    return out;
}

function checkPage(page, html, where, origin = SITE) {
    const url = `${origin}${page.path === '/' ? '/' : page.path}`;
    const expectedTitle = page.seo.title;
    const expectedDesc = page.seo.description;

    // --- head
    const title = tagText((html.match(/<title>([\s\S]*?)<\/title>/i) || [])[1] || '');
    if (title !== expectedTitle) fail(where, `title is "${title}", document says "${expectedTitle}"`);
    if (title.length > 60) fail(where, `title is ${title.length} characters (limit 60)`);
    const descTag = (html.match(/<meta\b[^>]*\bname="description"[^>]*>/i) || [])[0] || '';
    const desc = decode((descTag.match(/\bcontent="([^"]*)"/) || [])[1] || '');
    if (desc !== expectedDesc) fail(where, `meta description differs from the document`);
    if (desc.length > 160) fail(where, `meta description is ${desc.length} characters (limit 160)`);
    const canon = ((html.match(/<link\b[^>]*\brel="canonical"[^>]*>/i) || [])[0] || '').match(/\bhref="([^"]*)"/);
    if (!canon || canon[1] !== url) fail(where, `canonical is "${canon ? canon[1] : ''}", expected "${url}"`);
    for (const [attr, key, want] of [
        ['property', 'og:title', expectedTitle],
        ['property', 'og:description', expectedDesc],
        ['property', 'og:url', url],
        ['name', 'twitter:title', expectedTitle],
        ['name', 'twitter:description', expectedDesc],
    ]) {
        const tag = (html.match(new RegExp(`<meta\\b[^>]*\\b${attr}="${key}"[^>]*>`, 'i')) || [])[0] || '';
        const got = decode((tag.match(/\bcontent="([^"]*)"/) || [])[1] || '');
        if (got !== want) fail(where, `${key} differs from the document`);
    }

    // --- schema
    const types = [];
    for (const m of html.matchAll(/<script\b[^>]*\btype="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
        if (!m[1].trim()) {
            fail(where, 'empty JSON-LD block');
            continue;
        }
        try {
            const data = JSON.parse(m[1]);
            types.push(...schemaTypes(data));
            if (!REVIEW_DATE && /"date(Modified|Published)"/.test(m[1])) fail(where, 'JSON-LD carries a date although REVIEW_DATE is empty');
        } catch {
            fail(where, 'JSON-LD does not parse');
        }
    }
    for (const t of types) if (BANNED_SCHEMA.has(t)) fail(where, `banned schema type ${t}`);
    const top = new Set(types);
    const needs = page.path === '/' ? ['WebSite', 'Organization'] : page.path === '/reviews' ? ['CollectionPage', 'BreadcrumbList'] : page.path === '/about' ? ['AboutPage', 'Organization', 'BreadcrumbList'] : ['WebPage', 'BreadcrumbList'];
    for (const t of needs) if (!top.has(t)) fail(where, `schema type ${t} is missing`);

    // --- main
    const mains = html.match(/<main\b[\s\S]*?<\/main>/gi) || [];
    if (mains.length !== 1) {
        fail(where, `expected one <main>, found ${mains.length}`);
        return;
    }
    const main = mains[0];
    if (!/^<main\b[^>]*\bdata-cms="off"/.test(main)) fail(where, '<main> lacks data-cms="off", so script.js may hydrate it from Strapi');
    if (/detail-page--loading/.test(main)) fail(where, 'main still carries the loading state');

    const h1s = [...main.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map((m) => tagText(m[1]));
    const { h1: docH1, units } = docUnits(page);
    if (docH1 !== page.seo.h1) fail(where, `parser H1 "${page.seo.h1}" differs from the document's "${docH1}"`);
    if (h1s.length !== 1) fail(where, `expected one H1, found ${h1s.length}`);
    else if (h1s[0] !== docH1) fail(where, `H1 is "${h1s[0]}", document says "${docH1}"`);

    const text = squashHtml(main);
    let missing = 0;
    for (const u of units) {
        unitsChecked++;
        if (text.includes(squash(u.text))) continue;
        if (u.optional) {
            notes.push(`${where}: heading "${u.text}" has no copy in the document and is left out`);
            continue;
        }
        missing++;
        if (missing <= 5) fail(where, `document ${u.kind} missing from the page: "${u.text.slice(0, 110)}"`);
    }
    if (missing > 5) fail(where, `…and ${missing - 5} more missing pieces of copy`);

    const visible = decode(main.replace(/<[^>]+>/g, ' '));
    for (const s of BANNED_TEXT) if (visible.includes(s)) fail(where, `leftover team text "${s}"`);
    for (const s of BANNED_UI) if (html.includes(s)) fail(where, `"${s}" is still on the page`);
    if (/<a\b[^>]*\bhref="#"/.test(main)) fail(where, 'href="#" inside <main>');
    if (/href="\/mobile(\/|")/.test(html)) fail(where, 'link to the retired /mobile URL');

    const dateLines = (visible.match(/Last (reviewed|updated|verified)\s*:/gi) || []).length;
    if (!REVIEW_DATE && dateLines) fail(where, `${dateLines} dated line(s) although REVIEW_DATE is empty`);
    if (REVIEW_DATE && dateLines !== 1) fail(where, `expected one "Last reviewed" line, found ${dateLines}`);

    // --- links (whole page: header, main, footer)
    const ids = new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
    const internal = new Set();
    for (const m of html.matchAll(/<a\b[^>]*>/g)) {
        const tag = m[0];
        const href = decode((tag.match(/\bhref="([^"]*)"/) || [])[1] ?? '');
        if (!href) continue;
        if (/^https?:\/\//i.test(href)) {
            if (/^https?:\/\/(www\.)?888reviews\.com(\/|$)/i.test(href)) {
                fail(where, `internal link written as an absolute URL: ${href}`);
                continue;
            }
            const rel = ((tag.match(/\brel="([^"]*)"/) || [])[1] || '').split(/\s+/);
            if (!rel.includes('nofollow') || !rel.includes('noopener')) fail(where, `external link without rel="nofollow noopener": ${href}`);
        } else if (href.startsWith('#')) {
            if (href.length > 1 && !ids.has(href.slice(1))) fail(where, `anchor ${href} has no target on the page`);
        } else if (href.startsWith('/')) {
            internal.add(href.split('#')[0]);
        } else if (!/^(mailto|tel):/.test(href)) {
            fail(where, `unexpected link target: ${href}`);
        }
    }
    return internal;
}

// ---------------------------------------------------------------- run
async function get(pathname) {
    const res = await fetch(`${BASE}${pathname}`, { redirect: 'manual' });
    return { status: res.status, location: res.headers.get('location') || '', body: res.status === 200 ? await res.text() : '' };
}

if (!OFFLINE) {
    try {
        await fetch(`${BASE}/robots.txt`);
    } catch {
        console.error(`verify: no server at ${BASE}. Start it with "npm start", or pass --offline to check files only.`);
        process.exit(1);
    }
}

const internalLinks = new Map(); // path -> first page that links to it
const remember = (set, where) => set && set.forEach((p) => internalLinks.has(p) || internalLinks.set(p, where));

for (const page of pages) {
    if (page.type === 'page') {
        const file = path.join(PAGES_DIR, page.file);
        if (!fs.existsSync(file)) {
            fail(page.path, `file content/pages/${page.file} is missing`);
            continue;
        }
        remember(checkPage(page, fs.readFileSync(file, 'utf8'), `${page.path} (file)`), page.path);
        if (!OFFLINE) {
            const res = await get(page.path);
            if (res.status !== 200) fail(page.path, `server answered ${res.status}`);
            else checkPage(page, res.body, `${page.path} (served)`);
        }
    } else {
        const slug = page.path.replace('/casino/', '');
        const jsonPath = path.join(REVIEWS_DIR, `${slug}.json`);
        if (!fs.existsSync(jsonPath)) {
            fail(page.path, `content/casino-reviews/${slug}.json is missing`);
            continue;
        }
        const review = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
        if (review.title !== page.seo.title || review.description !== page.seo.description || review.h1 !== page.seo.h1) fail(page.path, 'review file title, description or H1 differs from the document');
        if (!OPERATORS.some((o) => o.slug === slug && o.name === review.name)) fail(page.path, 'review file name is not in the operator list');
        if (OFFLINE) {
            notes.push(`${page.path}: offline, the served page was not checked`);
            continue;
        }
        const res = await get(page.path);
        if (res.status !== 200) fail(page.path, `server answered ${res.status}${res.location ? ` -> ${res.location}` : ''}`);
        // Detail routes build their canonical from the request origin (SITE_PUBLIC_URL in production).
        else remember(checkPage(page, res.body, `${page.path} (served)`, BASE), page.path);
    }
}

// Old /mobile links anywhere in the HTML page sources.
(function scan(dir) {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, e.name);
        if (e.isDirectory()) {
            scan(p);
        } else if (e.name.endsWith('.html') && /href="\/mobile(\/|")/.test(fs.readFileSync(p, 'utf8'))) {
            fail(path.relative(PAGES_DIR, p), 'link to the retired /mobile URL');
        }
    }
})(PAGES_DIR);
if (fs.existsSync(path.join(PAGES_DIR, 'mobile.html'))) fail('content/pages/mobile.html', 'file should be deleted');

if (!OFFLINE) {
    // Every internal link on the 49 pages answers 200 directly (no redirect, no 404).
    for (const [p, where] of internalLinks) {
        const res = await get(p);
        if (res.status !== 200) fail(where, `internal link ${p} answers ${res.status}${res.location ? ` -> ${res.location}` : ''}`);
    }
    // /mobile and its old sub-pages reach the merged page in one hop.
    for (const p of ['/mobile', '/mobile/', '/mobile/ios', '/mobile/ios/', '/mobile/android', '/mobile/android/', '/mobile.html']) {
        const res = await get(p);
        if (res.status !== 301 || res.location !== TARGET) fail(p, `expected one 301 to ${TARGET}, got ${res.status} ${res.location}`);
    }
    const target = await get(TARGET);
    if (target.status !== 200) fail(TARGET, `answers ${target.status}`);

    const sitemap = await get('/sitemap.xml');
    if (sitemap.status !== 200) fail('/sitemap.xml', `answers ${sitemap.status}`);
    else {
        if (/\/mobile</.test(sitemap.body)) fail('/sitemap.xml', 'still lists /mobile');
        for (const page of pages) {
            const loc = `${page.path === '/' ? '/' : page.path}</loc>`;
            if (!sitemap.body.includes(loc)) fail('/sitemap.xml', `does not list ${page.path}`);
        }
    }
}

const checked = `${pages.length} pages, ${unitsChecked} pieces of document copy matched against the pages, ${OFFLINE ? 'files only' : `${internalLinks.size} internal links, server ${BASE}`}`;
if (notes.length) {
    const grouped = new Map();
    for (const n of notes) {
        const key = n.replace(/^[^:]+: /, '');
        grouped.set(key, (grouped.get(key) || 0) + 1);
    }
    console.log('Notes:');
    for (const [k, c] of grouped) console.log(`  ${c}× ${k}`);
}
if (failures.length) {
    console.error(`\nFAILED: ${failures.length} problem(s) (${checked})`);
    for (const f of failures) console.error(`  - ${f}`);
    process.exit(1);
}
console.log(`\nOK: ${checked}. ${REVIEW_DATE ? `Review date ${REVIEW_DATE}.` : 'REVIEW_DATE is empty: no page has a "Last reviewed" line or a date in its schema.'}`);
