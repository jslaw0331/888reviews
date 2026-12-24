/**
 * Parse docs/content/888reviews-2027-final-updated-content.md into
 * content/2027/pages.json.
 *
 * Published copy only: editor notes, the "Flags for the team to verify"
 * sections and the "Last reviewed" placeholder are dropped here. UI-component
 * notes and structure maps are kept under `build` as instructions for the page
 * builder; they are never rendered as page text.
 *
 * Run: node scripts/content-2027/parse.mjs [--notes]
 */
import fs from 'fs';
import path from 'path';
import { DOC_PATH, PAGES_JSON, SITE, LINK_FIXES, fileForPath, inlineText, inlineLinks } from './lib.mjs';

const showNotes = process.argv.includes('--notes');
const src = fs.readFileSync(DOC_PATH, 'utf8').replace(/\r\n/g, '\n');
const lines = src.split('\n');

const unescape = (s) => String(s).replace(/\\(.)/g, '$1');
const fail = (msg, lineNo) => {
    throw new Error(`parse: ${msg}${lineNo ? ` (doc line ${lineNo})` : ''}`);
};

/** Split a markdown table row into trimmed cells. */
function cells(row) {
    const inner = row.trim().replace(/^\|/, '').replace(/\|$/, '');
    return inner.split(/(?<!\\)\|/).map((c) => c.trim());
}

const deviations = [];

/**
 * Bracketed team instructions inside rewritten copy are not page text.
 * Every other sentence in the rewritten content is published as written.
 * `find` is the raw document text, including its backslash escapes.
 */
const COPY_PATCHES = [
    {
        page: 32,
        find: ' \\[Add the refresh interval; the live page gives none.\\]',
        replace: '',
        why: 'Bracketed instruction to the team inside an FAQ answer.',
    },
];

/**
 * The document writes some internal links as a bare path in brackets after the
 * phrase, for example "our bonus (/bonus) page". Turn those into real links and
 * never print the path.
 */
function linkPlainPaths(md, ctx) {
    const re = / \((\/[a-z0-9\-/]*)\)/g;
    let out = '';
    let last = 0;
    let m;
    while ((m = re.exec(md))) {
        const before = out + md.slice(last, m.index);
        const target = m[1];
        const prevLink = before.match(/\]\(([^)\s]+)\)(?: [A-Za-z]+)?$/);
        if (prevLink) {
            const prevPath = prevLink[1].replace(SITE, '') || '/';
            if (prevPath !== target) fail(`path mention ${target} follows a link to ${prevPath}`, ctx.lineNo);
            out = before;
        } else {
            let cut = 0;
            const bre = /\b(?:our|Our|the|and|for)\s|[,:]\s/g;
            let b;
            while ((b = bre.exec(before))) cut = b.index + b[0].length;
            const phrase = before.slice(cut);
            if (!phrase || /[[\]()|]/.test(phrase) || phrase.split(/\s+/).length > 4) {
                fail(`cannot find the phrase to link for ${target}: "${phrase}"`, ctx.lineNo);
            }
            out = `${before.slice(0, cut)}[${phrase}](${SITE}${target})`;
        }
        last = m.index + m[0].length;
    }
    return out + md.slice(last);
}

/** Root-relative internal links, with the two stale targets corrected. */
function normaliseLinks(md, ctx) {
    return md.replace(/\]\(([^)\s]+)\)/g, (full, href) => {
        let h = unescape(href);
        if (h === SITE || h.startsWith(`${SITE}/`)) {
            h = h.slice(SITE.length) || '/';
            if (LINK_FIXES[h]) {
                deviations.push({ page: ctx.n, line: ctx.lineNo, kind: 'link-fix', from: h, to: LINK_FIXES[h] });
                h = LINK_FIXES[h];
            }
        } else if (!/^https?:\/\//.test(h)) {
            fail(`unexpected link target ${h}`, ctx.lineNo);
        }
        return `](${h})`;
    });
}

const inline = (md, ctx) => normaliseLinks(linkPlainPaths(md, ctx), ctx);

function parseSeoTable(rows, ctx) {
    const seo = {};
    for (const row of rows) {
        if (/^\|\s*:-/.test(row)) continue;
        const [k, ...rest] = cells(row);
        const key = unescape(k).replace(/\*\*/g, '').trim();
        const val = unescape(rest.join('|')).trim();
        seo[key] = val;
    }
    const strip = (v) => {
        const m = String(v || '').match(/^(.*?)\s*\[(\d+) characters\]$/);
        if (!m) fail(`missing character count in "${v}"`, ctx.lineNo);
        if (m[1].length !== Number(m[2])) {
            deviations.push({ page: ctx.n, kind: 'length-note', text: `Document says ${m[2]} characters, actual is ${m[1].length}: "${m[1]}"` });
        }
        return m[1];
    };
    const url = (seo['URL / slug'] || '').match(/https:\/\/888reviews\.com(\/[^\s]*)?/);
    if (!url) fail('no URL in SEO table', ctx.lineNo);
    return {
        path: url[1] || '/',
        title: strip(seo['Title tag']),
        description: strip(seo['Meta description']),
        h1: seo.H1,
        primaryKeyword: seo['Primary keyword'],
        secondaryKeywords: seo['Secondary keywords'],
        canonical: seo.Canonical,
        schema: seo.Schema,
    };
}

function parseBody(bodyLines, ctx) {
    const blocks = [];
    const ui = [];
    const editorNotes = [];
    let h1 = null;
    let list = null;
    let table = null;
    const closeRuns = () => {
        list = null;
        table = null;
    };
    for (const { text: l, lineNo } of bodyLines) {
        const c = { ...ctx, lineNo };
        if (l === '') continue;
        let m;
        if ((m = l.match(/^\*\*H1: (.+)\*\*$/))) {
            h1 = unescape(m[1]);
            closeRuns();
        } else if (/^\*Last reviewed: /.test(l)) {
            closeRuns();
        } else if (/^\*\*Editor note:\*\*/.test(l)) {
            editorNotes.push({ lineNo, text: unescape(l.replace(/^\*\*Editor note:\*\*\s*/, '')) });
            closeRuns();
        } else if ((m = l.match(/^\*\*UI component: (.+?)\.\*\*\s*(.*)$/))) {
            const note = { name: unescape(m[1]), note: unescape(m[2]) };
            ui.push(note);
            blocks.push({ type: 'ui', ...note });
            closeRuns();
        } else if ((m = l.match(/^H([23]) {1,3}\*\*(.+)\*\*$/))) {
            blocks.push({ type: `h${m[1]}`, md: inline(m[2], c) });
            closeRuns();
        } else if ((m = l.match(/^\* (.+)$/))) {
            if (!list || list.type !== 'ul') {
                list = { type: 'ul', items: [] };
                blocks.push(list);
            }
            table = null;
            list.items.push(inline(m[1], c));
        } else if ((m = l.match(/^\d+\. (.+)$/))) {
            if (!list || list.type !== 'ol') {
                list = { type: 'ol', items: [] };
                blocks.push(list);
            }
            table = null;
            list.items.push(inline(m[1], c));
        } else if (/^\|/.test(l)) {
            list = null;
            if (/^\|\s*:-/.test(l)) continue;
            const row = cells(l).map((x) => inline(x, c));
            if (!table) {
                table = { type: 'table', headers: row, rows: [] };
                blocks.push(table);
            } else {
                if (row.length !== table.headers.length) fail('table row width differs from its header', lineNo);
                table.rows.push(row);
            }
        } else if (/^(#|>|\*\*[^*]+\*\*$|\s)/.test(l)) {
            fail(`unrecognised line: ${l.slice(0, 80)}`, lineNo);
        } else {
            blocks.push({ type: 'p', md: inline(l, c) });
            closeRuns();
        }
    }
    if (!h1) fail('no H1 in body', ctx.startLine);
    return { h1, blocks, ui, editorNotes };
}

// ---- split the document into pages ----
const starts = [];
lines.forEach((l, i) => {
    const m = l.match(/^# \*\*Page (\d+): (.+)\*\*$/);
    if (m) starts.push({ n: Number(m[1]), name: unescape(m[2]), i });
});
if (starts.length !== 49) fail(`expected 49 pages, found ${starts.length}`);

const pages = [];
const allEditorNotes = [];
starts.forEach((s, idx) => {
    const end = idx + 1 < starts.length ? starts[idx + 1].i : lines.length;
    const ctx = { n: s.n, startLine: s.i + 1 };
    for (const patch of COPY_PATCHES.filter((x) => x.page === s.n)) {
        const hits = [];
        for (let i = s.i + 1; i < end; i++) if (lines[i].includes(patch.find)) hits.push(i);
        if (hits.length !== 1) fail(`page ${s.n}: copy patch "${patch.find}" matched ${hits.length} lines`);
        lines[hits[0]] = lines[hits[0]].replace(patch.find, patch.replace);
        deviations.push({ page: s.n, line: hits[0] + 1, kind: 'copy', from: unescape(patch.find).trim(), to: patch.replace, why: patch.why });
    }
    const sections = {};
    let cur = null;
    for (let i = s.i + 1; i < end; i++) {
        const m = lines[i].match(/^## \*\*(.+?)\*\*$/);
        if (m) {
            cur = unescape(m[1]).replace(/ \(.*\)$/, '');
            sections[cur] = [];
        } else if (cur) {
            sections[cur].push({ text: lines[i], lineNo: i + 1 });
        }
    }
    for (const need of ['SEO fields', 'Rewritten content', 'Flags for the team to verify']) {
        if (!sections[need]) fail(`page ${s.n} has no "${need}" section`);
    }
    const seo = parseSeoTable(sections['SEO fields'].map((x) => x.text).filter((t) => t.startsWith('|')), ctx);
    const structureMap = (sections['Structure map'] || [])
        .map((x) => x.text)
        .filter((t) => t.startsWith('|') && !/^\|\s*:-/.test(t))
        .slice(1)
        .map((row) => {
            const [section, status, change] = cells(row).map(unescape);
            return { section, status, change };
        });
    const body = parseBody(sections['Rewritten content'], ctx);
    if (body.h1 !== seo.h1) fail(`page ${s.n}: body H1 "${body.h1}" differs from SEO H1 "${seo.h1}"`);
    if (seo.canonical !== `${SITE}${seo.path}`) fail(`page ${s.n}: canonical ${seo.canonical} does not match URL ${seo.path}`);

    // Intro: everything before the first H2.
    const firstH2 = body.blocks.findIndex((b) => b.type === 'h2');
    const intro = body.blocks.slice(0, firstH2);
    if (intro.some((b) => b.type !== 'p')) fail(`page ${s.n}: intro holds a non-paragraph block`);

    // Sections: one per H2, each with its blocks.
    const secs = [];
    for (const b of body.blocks.slice(firstH2)) {
        if (b.type === 'h2') secs.push({ heading: b.md, blocks: [] });
        else secs[secs.length - 1].blocks.push(b);
    }
    const kindOf = (heading) => {
        const t = inlineText(heading).toLowerCase();
        if (t === 'key takeaways') return 'takeaways';
        if (t === 'frequently asked questions') return 'faq';
        if (t === 'related pages') return 'related';
        if (t === 'sources and further reading') return 'sources';
        return 'content';
    };
    for (const sec of secs) sec.kind = kindOf(sec.heading);

    const faqSec = secs.find((x) => x.kind === 'faq');
    let faq = [];
    if (faqSec) {
        for (const b of faqSec.blocks) {
            if (b.type === 'h3') faq.push({ q: b.md, blocks: [] });
            else if (faq.length) faq[faq.length - 1].blocks.push(b);
            else fail(`page ${s.n}: FAQ content before the first question`);
        }
        if (faq.some((f) => !f.blocks.length)) fail(`page ${s.n}: FAQ question without an answer`);
    }

    pages.push({
        n: s.n,
        name: s.name,
        path: seo.path,
        file: fileForPath(seo.path),
        type: seo.path.startsWith('/casino/') ? 'review' : 'page',
        seo: { title: seo.title, description: seo.description, h1: seo.h1, canonical: seo.canonical, schema: seo.schema },
        intro: intro.map((b) => b.md),
        sections: secs.filter((x) => x.kind !== 'faq'),
        faq,
        order: secs.map((x) => x.kind),
        build: { structureMap, ui: body.ui },
    });
    for (const e of body.editorNotes) allEditorNotes.push({ page: s.n, ...e });
});

// ---- checks on what was parsed ----
const EXTRA_REVIEWS = ['/casino/kk8', '/casino/god55', '/casino/jk8', '/casino/mamak24', '/casino/bearbrick888', '/casino/we88', '/casino/me88', '/casino/mb8', '/casino/maxim88', '/casino/12play', '/casino/96m'];
const paths = new Set([...pages.map((p) => p.path), ...EXTRA_REVIEWS, '/contact', '/privacy', '/terms', '/guides', '/news']);

// Related-pages entries stay when the review page exists, including the 11
// reviews added from the new-content document.
for (const p of pages) {
    for (const sec of p.sections.filter((x) => x.kind === 'related')) {
        for (const b of sec.blocks.filter((x) => x.items)) {
            const kept = b.items.filter((item) => {
                const link = inlineLinks(item)[0];
                const missing = link && link.href.startsWith('/casino/') && !paths.has(link.href);
                if (missing) deviations.push({ page: p.n, kind: 'related-dropped', text: link.text, href: link.href });
                return !missing;
            });
            b.items = kept;
        }
    }
    // A heading with nothing publishable under it is still printed, so the
    // document's section list stays visible. The page builder may fill it.
    for (const sec of p.sections) sec.empty = !sec.blocks.some((b) => b.type !== 'ui');
}

for (const p of pages) {
    const mds = [...p.intro];
    const walk = (blocks) => {
        for (const b of blocks) {
            if (b.md) mds.push(b.md);
            if (b.items) mds.push(...b.items);
            if (b.headers) mds.push(...b.headers, ...b.rows.flat());
        }
    };
    for (const sec of p.sections) {
        mds.push(sec.heading);
        walk(sec.blocks);
    }
    for (const f of p.faq) {
        mds.push(f.q);
        walk(f.blocks);
    }
    for (const md of mds) {
        const text = inlineText(md);
        if (/Editor note|UI component|insert date|Not for publication/i.test(text)) fail(`page ${p.n}: note text leaked into copy: ${text.slice(0, 80)}`);
        if (/\(\/[a-z]/.test(text)) fail(`page ${p.n}: bare path left in copy: ${text.slice(0, 120)}`);
        if (/\*\*|\]\(|\\/.test(text)) fail(`page ${p.n}: markdown left in copy: ${text.slice(0, 120)}`);
        for (const link of inlineLinks(md)) {
            if (link.href.startsWith('/') && !paths.has(link.href)) {
                p.unresolved = p.unresolved || [];
                p.unresolved.push(link);
            }
        }
    }
}

fs.mkdirSync(path.dirname(PAGES_JSON), { recursive: true });
fs.writeFileSync(PAGES_JSON, `${JSON.stringify({ source: path.basename(DOC_PATH), deviations, pages }, null, 2)}\n`);

console.log(`Parsed ${pages.length} pages -> ${path.relative(process.cwd(), PAGES_JSON)}`);
console.log(`Dropped ${allEditorNotes.length} editor notes and ${pages.length} flag sections. Kept ${pages.reduce((a, p) => a + p.build.ui.length, 0)} UI notes as build instructions.`);
console.log(`Link fixes applied: ${deviations.filter((d) => d.kind === 'link-fix').length}`);
console.log(`Copy patches applied: ${deviations.filter((d) => d.kind === 'copy').length}`);
console.log(`Related links dropped (no such review page): ${deviations.filter((d) => d.kind === 'related-dropped').length}`);
const emptySecs = pages.flatMap((p) => p.sections.filter((x) => x.empty).map((x) => `${p.n}:${inlineText(x.heading)}`));
console.log(`Headings with no publishable copy under them (still printed): ${emptySecs.length}`);
for (const d of deviations.filter((x) => x.kind === 'length-note')) console.log(`  page ${d.page}: ${d.text}`);
const unresolved = pages.filter((p) => p.unresolved);
if (unresolved.length) {
    for (const p of unresolved) console.error(`  page ${p.n} ${p.path}: ${[...new Set(p.unresolved.map((l) => l.href))].join(', ')}`);
    fail('internal links point at pages that are not in the document');
}
if (showNotes) {
    const uniq = new Map();
    for (const e of allEditorNotes) uniq.set(e.text, (uniq.get(e.text) || []).concat(e.page));
    console.log('\nEditor notes (not published):');
    for (const [text, pg] of uniq) console.log(`  [pages ${[...new Set(pg)].join(',')}] ${text}`);
    console.log('\nUI notes (build instructions):');
    for (const p of pages) for (const u of p.build.ui) console.log(`  [page ${p.n}] ${u.name}: ${u.note}`);
    console.log('\nSchema fields:');
    const sch = new Map();
    for (const p of pages) sch.set(p.seo.schema, (sch.get(p.seo.schema) || []).concat(p.n));
    for (const [text, pg] of sch) console.log(`  [pages ${pg.join(',')}] ${text}`);
}
