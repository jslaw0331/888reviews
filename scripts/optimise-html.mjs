/**
 * Runs after every build and makes the pages in dist/ lighter without changing how they look:
 *
 * 1. Puts the CSS a page uses inside the page. The shared stylesheet holds the design of every page
 *    (280 KB) and blocked the first paint; one page needs a small part of it. A rule is dropped only
 *    if a class or id in it is found neither in the page nor in the scripts it loads.
 * 2. Gives pictures their width and height, so nothing jumps while they load. The added
 *    `:where()` rule keeps the sizes from the design.
 *
 * `KEEP_CSS_FILES=1 npm run build` skips it, for the preview copy, which rewrites addresses in the stylesheets.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import postcss from 'postcss';
import sharp from 'sharp';

if (process.env.KEEP_CSS_FILES) process.exit(0);

const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'dist');
const files = (ext) => fs.readdirSync(dist, { recursive: true }).filter((f) => f.endsWith(ext)).map((f) => path.join(dist, f));
const read = (file) => fs.readFileSync(file, 'utf8');
const words = (text) => text.match(/[\w-]+/g) || [];

/* ---------- what the scripts may add ---------- */

/** A script and everything it loads. */
function withImports(src, seen = new Set()) {
    const file = path.join(dist, src.split('?')[0]);
    if (seen.has(file) || !fs.existsSync(file)) return seen;
    seen.add(file);
    for (const [, next] of read(file).matchAll(/["'`]([^"'`\s]+\.js)(?:\?[^"'`]*)?["'`]/g)) {
        withImports(next.startsWith('.') ? path.posix.join(path.posix.dirname(src), next) : next, seen);
    }
    return seen;
}

const scripts = new Map();
function scriptWords(html) {
    const srcs = [...html.matchAll(/<script\b[^>]*\ssrc="(\/[^"]+)"/g)].map((m) => m[1]);
    const key = srcs.join(' ');
    if (!scripts.has(key)) {
        const all = new Set(srcs.flatMap((src) => [...withImports(src)]).flatMap((f) => words(read(f))));
        // `leap leap--${name}` in a script can make any class that starts with "leap--".
        scripts.set(key, { all, starts: [...all].filter((w) => /^[a-z][\w-]+(-|__)$/i.test(w)) });
    }
    return scripts.get(key);
}

/* ---------- the rules one page needs ---------- */

/** Class and id names in a selector. What is inside :not(), :is(), :where() and :has() doesn't count. */
function namesIn(selector) {
    let s = selector.replace(/\[[^\]]*\]/g, '');
    for (let before; before !== s; ) {
        before = s;
        s = s.replace(/:(not|is|where|has|nth-[\w-]+)\([^()]*\)/g, '');
    }
    return [...s.matchAll(/[.#]((?:\\.|[\w-])+)/g)].map((m) => m[1].replace(/\\/g, ''));
}

const sheets = new Map();
function sheet(href) {
    if (!sheets.has(href)) {
        const root = postcss.parse(read(path.join(dist, href)));
        root.walkRules((rule) => {
            if (rule.parent.name?.endsWith('keyframes')) return;
            rule.needs = rule.selectors.map(namesIn);
        });
        sheets.set(href, root);
    }
    return sheets.get(href);
}

function cssFor(href, used, script) {
    const has = (name) => used.has(name) || script.all.has(name) || script.starts.some((start) => name.startsWith(start));
    const copy = (node) => {
        if (node.type === 'comment') return '';
        if (node.type === 'rule' && node.needs) {
            const kept = node.selectors.filter((_, i) => node.needs[i].every(has));
            return kept.length ? `${kept.join(',')}{${node.nodes.map(String).join(';')}}` : '';
        }
        if (node.type === 'atrule' && node.nodes && /^(media|supports|layer|container)$/.test(node.name)) {
            const inner = node.nodes.map(copy).join('');
            return inner && `@${node.name} ${node.params}{${inner}}`;
        }
        return node.type === 'atrule' && !node.nodes ? `${node};` : String(node);
    };
    const blocks = sheet(href).nodes.map((node) => [node, copy(node)]);
    const rules = blocks.filter(([node]) => !node.name?.endsWith('keyframes')).map(([, css]) => css).join('');
    const named = new Set([...words(rules), ...script.all]);
    return blocks.filter(([node]) => !node.name?.endsWith('keyframes') || named.has(node.params)).map(([, css]) => css).join('');
}

/* ---------- picture sizes ---------- */

const sizes = new Map();
async function sizeOf(src) {
    if (!sizes.has(src)) {
        const file = path.join(dist, decodeURIComponent(src.split('?')[0]));
        sizes.set(src, src.startsWith('/') && !src.endsWith('.svg') && fs.existsSync(file) ? await sharp(file).metadata() : null);
    }
    return sizes.get(src);
}

async function withSizes(html) {
    let added = 0;
    const tags = html.match(/<img\b[^>]*>/g) || [];
    for (const src of new Set(tags.map((tag) => tag.match(/\ssrc="([^"]*)"/)?.[1]).filter(Boolean))) await sizeOf(src);
    const out = html.replace(/<img\b[^>]*>/g, (tag) => {
        const size = sizes.get(tag.match(/\ssrc="([^"]*)"/)?.[1]);
        if (!size || /\s(width|height)=/.test(tag)) return tag;
        added += 1;
        return tag.replace('<img', `<img width="${size.width}" height="${size.height}" data-sized`);
    });
    return [out, added];
}

/* ---------- pages ---------- */

let pages = 0;
let pictures = 0;
let bytes = 0;
for (const file of files('.html')) {
    let html = read(file);
    if (!html.includes('rel="stylesheet"')) continue;
    const used = new Set(words(html));
    const script = scriptWords(html);
    let added;
    [html, added] = await withSizes(html);
    let first = ':where(img[data-sized]){width:auto;height:auto}';
    html = html.replace(/<link rel="stylesheet"[^>]*?href="([^"]+)"[^>]*>/g, (link, href) => {
        const css = first + cssFor(href, used, script);
        if (css.includes('</style')) throw new Error(`${href} can't go inside a page`);
        first = '';
        bytes += css.length;
        return `<style>${css}</style>`;
    });
    fs.writeFileSync(file, html);
    pages += 1;
    pictures += added;
}
if (!pages) throw new Error('No page with a stylesheet found in dist/');
console.log(`Optimised ${pages} pages: ${Math.round(bytes / pages / 1024)} KB of CSS each on average, ${pictures} pictures given a size`);
