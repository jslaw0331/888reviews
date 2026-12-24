import fs from 'fs';
import path from 'path';
import { STATIC_PAGES, NESTED_STATIC } from './site.mjs';
import { listReviews } from './reviews.mjs';

const ROOT = process.cwd();
const PAGES_DIR = path.join(ROOT, 'content', 'pages');

function decode(s) {
    return String(s)
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'");
}

function titleFromHtml(filePath) {
    if (!fs.existsSync(filePath)) return '';
    const html = fs.readFileSync(filePath, 'utf8');
    const match = html.match(/<title>([\s\S]*?)<\/title>/i);
    return match ? decode(match[1].trim()) : '';
}

export function buildSearchIndex() {
    const items = [];

    for (const [href, file] of Object.entries(STATIC_PAGES)) {
        const title = titleFromHtml(path.join(PAGES_DIR, file));
        if (title) items.push({ href, title, kind: 'Page' });
    }

    for (const slug of NESTED_STATIC.vs) {
        const title = titleFromHtml(path.join(PAGES_DIR, 'vs', `${slug}.html`));
        if (title) items.push({ href: `/vs/${slug}`, title, kind: 'Compare' });
    }

    for (const slug of NESTED_STATIC.alternatives) {
        const title = titleFromHtml(path.join(PAGES_DIR, 'alternatives', `${slug}.html`));
        if (title) items.push({ href: `/alternatives/${slug}`, title, kind: 'Alternatives' });
    }

    for (const slug of NESTED_STATIC.ms) {
        const title = titleFromHtml(path.join(PAGES_DIR, 'ms', `${slug}.html`));
        if (title) items.push({ href: `/ms/${slug}`, title, kind: 'Malay' });
    }

    for (const review of listReviews()) {
        items.push({
            href: `/casino/${review.slug}`,
            title: review.h1 || review.name || review.slug,
            kind: 'Casino',
        });
    }

    return items;
}
