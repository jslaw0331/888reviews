/**
 * Build the 11 new casino review files from
 * docs/content/888reviews-2027-final-new-content.docx.
 *
 * Rewritten copy is published as written, including team sentences that sit
 * inside the body. Editor notes, flags, UI-component notes and the
 * "Last reviewed" placeholder are dropped. Visit-site URLs stay unpublished:
 * the document says legal must approve those links before they go live.
 *
 * Run: node scripts/content-2027/build-new-reviews.mjs
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execFileSync } from 'child_process';
import { ROOT, REVIEWS_DIR, SITE, REVIEW_DATE, inlineLinks, inlineText } from './lib.mjs';
import { renderReviewBody, breadcrumbLd } from './render.mjs';

const DOCX = path.join(ROOT, 'docs', 'content', '888reviews-2027-final-new-content.docx');
const EXPECTED = [
    { slug: 'kk8', name: 'KK8', internal: 10, external: 4 },
    { slug: 'god55', name: 'God55', internal: 10, external: 2 },
    { slug: 'jk8', name: 'JK8', internal: 9, external: 4 },
    { slug: 'mamak24', name: 'Mamak24', internal: 10, external: 4 },
    { slug: 'bearbrick888', name: 'Bearbrick888', internal: 9, external: 4 },
    { slug: 'we88', name: 'We88', internal: 10, external: 2 },
    { slug: 'me88', name: 'me88', internal: 10, external: 2 },
    { slug: 'mb8', name: 'MB8', internal: 9, external: 4 },
    { slug: 'maxim88', name: 'Maxim88', internal: 9, external: 4 },
    { slug: '12play', name: '12Play', internal: 10, external: 2 },
    { slug: '96m', name: '96M', internal: 10, external: 4 },
];

function fail(msg) {
    throw new Error(`build-new-reviews: ${msg}`);
}

function decodeXml(s) {
    return String(s)
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&apos;/g, "'");
}

function unzipDocx(docxPath) {
    const dir = path.join(os.tmpdir(), 'c27-new-reviews');
    const zip = path.join(dir, 'doc.zip');
    const unzipped = path.join(dir, 'unzipped');
    fs.rmSync(dir, { recursive: true, force: true });
    fs.mkdirSync(dir, { recursive: true });
    fs.copyFileSync(docxPath, zip);
    execFileSync('powershell', ['-NoProfile', '-Command', `Expand-Archive -Force -Path '${zip.replace(/'/g, "''")}' -DestinationPath '${unzipped.replace(/'/g, "''")}'`], {
        stdio: 'pipe',
    });
    return unzipped;
}

function loadRelationships(unzipped) {
    const xml = fs.readFileSync(path.join(unzipped, 'word', '_rels', 'document.xml.rels'), 'utf8');
    const map = new Map();
    for (const m of xml.matchAll(/<Relationship\b([^>]*)\/>/g)) {
        const id = (m[1].match(/\bId="([^"]+)"/) || [])[1];
        const target = (m[1].match(/\bTarget="([^"]+)"/) || [])[1];
        const type = (m[1].match(/\bType="([^"]+)"/) || [])[1] || '';
        if (id && target && /hyperlink/.test(type)) map.set(id, decodeXml(target));
    }
    return map;
}

function runText(xml) {
    return [...xml.matchAll(/<w:t\b[^>]*>([^<]*)<\/w:t>/g)].map((m) => decodeXml(m[1])).join('');
}

function paragraphMarkdown(pXml, rels) {
    let out = '';
    const re = /<w:hyperlink\b([^>]*)>([\s\S]*?)<\/w:hyperlink>|<w:r\b[\s\S]*?<\/w:r>/g;
    let m;
    while ((m = re.exec(pXml))) {
        if (m[1] != null) {
            const id = (m[1].match(/\br:id="([^"]+)"/) || [])[1];
            const text = runText(m[2]);
            const href = id ? rels.get(id) : '';
            if (!text) continue;
            if (!href) fail(`hyperlink without a target: ${text}`);
            out += `[${text}](${href})`;
        } else {
            out += runText(m[0]);
        }
    }
    return out.replace(/\s+/g, ' ').trim();
}

function readParagraphs(unzipped) {
    const xml = fs.readFileSync(path.join(unzipped, 'word', 'document.xml'), 'utf8');
    const rels = loadRelationships(unzipped);
    return [...xml.matchAll(/<w:p[\s>][\s\S]*?<\/w:p>/g)]
        .map((m) => {
            const style = (m[0].match(/<w:pStyle w:val="([^"]+)"/) || [])[1] || '';
            return { style, md: paragraphMarkdown(m[0], rels) };
        })
        .filter((p) => p.md);
}

function rootRelative(href) {
    if (href === SITE || href.startsWith(`${SITE}/`)) return href.slice(SITE.length) || '/';
    return href;
}

function normaliseLinks(md) {
    return md.replace(/\]\(([^)\s]+)\)/g, (_, href) => `](${rootRelative(href)})`);
}

function stripCount(value, label, page) {
    const m = String(value || '').match(/^(.*?)\s*\[(\d+) characters\]$/);
    if (!m) fail(`${page}: missing character count on ${label}`);
    return m[1].trim();
}

function parseSeo(lines, page) {
    const seo = {};
    for (let i = 0; i < lines.length; i++) {
        const key = inlineText(lines[i].md);
        const next = lines[i + 1];
        if (!next) break;
        if (['URL / slug', 'Title tag', 'Meta description', 'H1', 'Canonical'].includes(key)) {
            seo[key] = next.md;
            i++;
        }
    }
    const url = inlineText(seo['URL / slug'] || '').match(/https:\/\/888reviews\.com(\/casino\/[a-z0-9-]+)/);
    if (!url) fail(`${page}: no casino URL in SEO fields`);
    return {
        path: url[1],
        title: stripCount(inlineText(seo['Title tag']), 'title', page),
        description: stripCount(inlineText(seo['Meta description']), 'description', page),
        h1: inlineText(seo.H1),
        canonical: inlineText(seo.Canonical),
    };
}

function kindOf(heading) {
    const t = heading.toLowerCase();
    if (t === 'key takeaways') return 'takeaways';
    if (t === 'frequently asked questions') return 'faq';
    if (t === 'related pages') return 'related';
    if (t === 'sources and further reading') return 'sources';
    return 'content';
}

function parseBody(lines, pageName) {
    const blocks = [];
    let h1 = null;
    let list = null;
    const closeList = () => {
        list = null;
    };
    for (const line of lines) {
        const md = normaliseLinks(line.md);
        if (/^H1:\s+/.test(md)) {
            h1 = md.replace(/^H1:\s+/, '');
            closeList();
            continue;
        }
        if (/^Last reviewed:/.test(md)) {
            closeList();
            continue;
        }
        if (/^Editor note:/.test(md) || /^UI component:/.test(md)) {
            closeList();
            continue;
        }
        const h2 = md.match(/^H2\s+(.+)$/);
        if (h2) {
            blocks.push({ type: 'h2', md: h2[1] });
            closeList();
            continue;
        }
        const h3 = md.match(/^H3\s+(.+)$/);
        if (h3) {
            blocks.push({ type: 'h3', md: h3[1] });
            closeList();
            continue;
        }
        if (line.style === 'ListParagraph') {
            if (!list) {
                list = { type: 'ul', items: [] };
                blocks.push(list);
            }
            list.items.push(md);
            continue;
        }
        closeList();
        blocks.push({ type: 'p', md });
    }
    if (!h1) fail(`${pageName}: no H1 in rewritten content`);
    return { h1, blocks };
}

function collectLinks(page) {
    const mds = [...page.intro];
    const walk = (blocks) => {
        for (const b of blocks) {
            if (b.md) mds.push(b.md);
            if (b.items) mds.push(...b.items);
        }
    };
    for (const sec of page.sections) {
        mds.push(sec.heading);
        walk(sec.blocks);
    }
    for (const f of page.faq) {
        mds.push(f.q);
        walk(f.blocks);
    }
    const links = mds.flatMap((md) => inlineLinks(md));
    return {
        internal: links.filter((l) => l.href.startsWith('/')).length,
        external: links.filter((l) => /^https?:\/\//.test(l.href)).length,
        links,
        mds,
    };
}

function splitPages(paras) {
    const starts = [];
    paras.forEach((p, i) => {
        const m = p.md.match(/^Page (\d+): (.+)$/);
        if (p.style === 'Heading1' && m) starts.push({ n: Number(m[1]), name: m[2], i });
    });
    if (starts.length !== 11) fail(`expected 11 pages, found ${starts.length}`);
    return starts.map((s, idx) => ({
        ...s,
        paras: paras.slice(s.i + 1, idx + 1 < starts.length ? starts[idx + 1].i : paras.length),
    }));
}

function pageFromDoc(raw) {
    const sections = {};
    let cur = null;
    for (const p of raw.paras) {
        if (p.style === 'Heading2') {
            cur = p.md.replace(/ \(.*\)$/, '');
            sections[cur] = [];
        } else if (cur) {
            sections[cur].push(p);
        }
    }
    for (const need of ['SEO fields', 'Rewritten content', 'Flags for the team to verify']) {
        if (!sections[need]) fail(`page ${raw.n} has no "${need}" section`);
    }
    const seo = parseSeo(sections['SEO fields'], raw.name);
    if (seo.canonical !== `${SITE}${seo.path}`) fail(`page ${raw.n}: canonical does not match URL`);
    const body = parseBody(sections['Rewritten content'], raw.name);
    if (body.h1 !== seo.h1) fail(`page ${raw.n}: body H1 differs from SEO H1`);

    const firstH2 = body.blocks.findIndex((b) => b.type === 'h2');
    const intro = body.blocks.slice(0, firstH2);
    if (intro.some((b) => b.type !== 'p')) fail(`page ${raw.n}: intro holds a non-paragraph block`);

    const secs = [];
    for (const b of body.blocks.slice(firstH2)) {
        if (b.type === 'h2') secs.push({ heading: b.md, blocks: [] });
        else secs[secs.length - 1].blocks.push(b);
    }
    for (const sec of secs) sec.kind = kindOf(inlineText(sec.heading));

    const faqSec = secs.find((x) => x.kind === 'faq');
    const faq = [];
    if (faqSec) {
        for (const b of faqSec.blocks) {
            if (b.type === 'h3') faq.push({ q: b.md, blocks: [] });
            else if (faq.length) faq[faq.length - 1].blocks.push(b);
            else fail(`page ${raw.n}: FAQ content before the first question`);
        }
    }

    return {
        n: raw.n,
        name: raw.name,
        path: seo.path,
        type: 'review',
        seo: { title: seo.title, description: seo.description, h1: seo.h1, canonical: seo.canonical },
        intro: intro.map((b) => b.md),
        sections: secs.filter((x) => x.kind !== 'faq'),
        faq,
        order: secs.map((x) => x.kind),
    };
}

if (!fs.existsSync(DOCX)) fail(`missing ${DOCX}`);
const unzipped = unzipDocx(DOCX);
const pages = splitPages(readParagraphs(unzipped)).map(pageFromDoc);
if (pages.length !== EXPECTED.length) fail('page count mismatch');

fs.mkdirSync(REVIEWS_DIR, { recursive: true });
for (const [i, page] of pages.entries()) {
    const expect = EXPECTED[i];
    const slug = page.path.replace('/casino/', '');
    if (slug !== expect.slug) fail(`page ${page.n}: slug ${slug} is not ${expect.slug}`);
    const counts = collectLinks(page);
    // The overview table under-counts the Related pages block. The rewritten
    // content and its hyperlinks are the copy that gets published.
    if (counts.internal < expect.internal || counts.external < expect.external) {
        fail(`${page.path}: links ${counts.internal}/${counts.external}, fewer than the document overview ${expect.internal}/${expect.external}`);
    }
    if (!counts.links.some((l) => l.href === '/online-casino-malaysia-legal')) {
        fail(`${page.path}: missing the legal guide link`);
    }
    for (const md of counts.mds) {
        const text = inlineText(md);
        if (/Editor note|UI component|insert date|Not for publication|Visit site button/i.test(text)) {
            fail(`${page.path}: note text leaked into copy: ${text.slice(0, 100)}`);
        }
        if (/kk8official4|god55msia1|jk8\.my|mamak24\.de|we88m08|me88mymain|mb8mys|12play\.net|96mmyl/i.test(text)) {
            fail(`${page.path}: operator visit URL leaked into copy`);
        }
    }
    for (const link of counts.links) {
        if (link.href === '#' || /visit casino/i.test(link.text)) fail(`${page.path}: banned link ${link.href}`);
        if (/^https?:\/\//.test(link.href) && link.href.startsWith(SITE)) fail(`${page.path}: absolute internal link ${link.href}`);
    }
    if (page.sections.some((s) => s.kind === 'related' && s.blocks.some((b) => b.items?.some((item) => !inlineLinks(item).length)))) {
        fail(`${page.path}: related page without a link`);
    }
    if (page.sections.some((s) => s.kind === 'sources' && s.blocks.some((b) => b.items?.some((item) => !inlineLinks(item).length)))) {
        fail(`${page.path}: source without a link`);
    }

    const trail = [
        { name: 'Home', path: '/' },
        { name: 'Reviews', path: '/reviews' },
        { name: expect.name, path: page.path },
    ];
    const out = {
        slug,
        name: expect.name,
        title: page.seo.title,
        description: page.seo.description,
        h1: page.seo.h1,
        reviewDate: REVIEW_DATE,
        bodyHtml: renderReviewBody(page),
        breadcrumb: breadcrumbLd(trail).itemListElement.map((x) => ({ name: x.name, path: x.item.replace(SITE, '') || '/' })),
    };
    fs.writeFileSync(path.join(REVIEWS_DIR, `${slug}.json`), `${JSON.stringify(out, null, 2)}\n`);
    console.log(`${page.path}: ${counts.internal} internal, ${counts.external} external`);
}

console.log(`Wrote ${pages.length} new casino reviews.`);
