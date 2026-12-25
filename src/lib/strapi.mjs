import fs from 'fs';
import path from 'path';
import { marked } from 'marked';
import { DEFAULT_OG_IMAGE, PLACEHOLDER_IMAGE, SITE, escapeHtml } from './site.mjs';

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, 'data', 'strapi');

function loadJson(name) {
    const file = path.join(DATA_DIR, `${name}.json`);
    if (!fs.existsSync(file)) return { data: [] };
    return JSON.parse(fs.readFileSync(file, 'utf8'));
}

function rows(name) {
    const body = loadJson(name);
    return Array.isArray(body?.data) ? body.data : [];
}

function categoryOf(row) {
    const raw = row.category ?? row.Category ?? '';
    if (typeof raw === 'string') return raw.toLowerCase();
    if (raw && typeof raw === 'object') {
        return String(raw.slug || raw.Slug || raw.name || raw.Name || '').toLowerCase();
    }
    return '';
}

export function isCompletedPost(row) {
    return String(row.workflowStatus || '').toLowerCase() === 'completed' && Boolean(row.slug);
}

export function allBlogPosts() {
    return rows('blog-posts');
}

export function completedGuides() {
    return allBlogPosts()
        .filter((row) => isCompletedPost(row) && (categoryOf(row) === 'guide' || categoryOf(row) === 'strategy'))
        .sort((a, b) => String(b.publishedAt || '').localeCompare(String(a.publishedAt || '')));
}

export function completedNews() {
    return allBlogPosts()
        .filter((row) => isCompletedPost(row) && categoryOf(row) === 'news')
        .sort((a, b) => String(b.publishedAt || '').localeCompare(String(a.publishedAt || '')));
}

export function incompletePosts() {
    return allBlogPosts().filter((row) => row.slug && !isCompletedPost(row));
}

export function allSlots() {
    return rows('slots').filter((row) => row.slug);
}

export function postHref(row) {
    return categoryOf(row) === 'news' ? `/news/${row.slug}` : `/guide/${row.slug}`;
}

export function readingMinutes(row) {
    const text = String(row.bodyLinked || row.bodyRaw || row.excerpt || '');
    const words = text.trim().split(/\s+/).filter(Boolean).length;
    return Math.max(1, Math.round(words / 220));
}

export function coverUrl(row) {
    const img = row.coverImage || row.Cover || row.image;
    if (!img) return PLACEHOLDER_IMAGE;
    if (typeof img === 'string') return img;
    return img.url || img.formats?.medium?.url || PLACEHOLDER_IMAGE;
}

/** The picture for shared links: the post's own cover, or the site's share picture while it only has the stock photo. */
export function shareImage(row) {
    const url = coverUrl(row);
    if (url === PLACEHOLDER_IMAGE) return DEFAULT_OG_IMAGE;
    return url.startsWith('http') ? url : `${SITE}${url}`;
}

/** Structured data that guides and news stories have in common. */
export function articleData(row) {
    return {
        image: shareImage(row),
        ...(row.publishedAt ? { datePublished: row.publishedAt } : {}),
        ...(row.updatedAt || row.publishedAt ? { dateModified: [row.updatedAt, row.publishedAt].filter(Boolean).sort().at(-1) } : {}),
        author: { '@type': 'Organization', name: '888reviews editorial desk', url: `${SITE}/editorial-team` },
    };
}

/** Links to articles that aren't finished only lead to a redirect, so their words stay and the link goes. */
function unlinkUnfinished(html) {
    const unfinished = new Set(incompletePosts().map(postHref));
    return html.replace(/<a\b[^>]*\bhref="([^"#?]*)[^"]*"[^>]*>([\s\S]*?)<\/a>/gi, (link, href, text) =>
        unfinished.has(href.replace(SITE, '').replace(/\/$/, '')) ? text : link,
    );
}

export function renderPostBody(row) {
    return unlinkUnfinished(postBody(row));
}

function postBody(row) {
    const raw = String(row.bodyLinked || row.bodyRaw || '').trim();
    if (!raw) return `<p>${escapeHtml(row.excerpt || '')}</p>`;
    if (/<[a-z][\s\S]*>/i.test(raw) && !raw.trim().startsWith('#')) return raw;
    return marked.parse(raw);
}

export function listingCardsHtml(posts, kind) {
    const more = kind === 'news' ? 'Read full story' : 'Read full guide';
    return posts
        .map((row) => {
            const title = escapeHtml(row.title || row.slug);
            const excerpt = escapeHtml(row.excerpt || 'Read the full article.');
            const href = escapeHtml(postHref(row));
            const img = escapeHtml(coverUrl(row));
            const cat = escapeHtml((categoryOf(row) || kind).replace(/^\w/, (c) => c.toUpperCase()));
            const mins = readingMinutes(row);
            return `<article class="guide-card">
            <a href="${href}" class="gc-link-wrap">
                <div class="gc-image-wrap">
                    <img src="${img}" alt="${title}" class="gc-image" width="600" height="360" loading="lazy" decoding="async">
                </div>
                <div class="gc-meta">
                    <span class="gc-category">${cat}</span>
                    <span class="gc-read-time">${mins} min read</span>
                </div>
                <h3 class="gc-title">${title}</h3>
                <p class="gc-excerpt">${excerpt}</p>
                <span class="gc-read-more">${more} <i data-lucide="arrow-right" aria-hidden="true"></i></span>
            </a>
        </article>`;
        })
        .join('\n');
}

export function injectListing(mainHtml, gridId, posts, kind) {
    const cards = listingCardsHtml(posts, kind);
    let html = mainHtml.replace(
        new RegExp(`(<div class="guides-grid" id="${gridId}"[^>]*>)([\\s\\S]*?)(</div>)`, 'i'),
        `$1\n${cards}\n$3`,
    );
    html = html.replace(/id="guides-empty"[^>]*hidden/i, posts.length ? 'id="guides-empty" hidden' : 'id="guides-empty"');
    html = html.replace(/id="news-empty"[^>]*hidden/i, posts.length ? 'id="news-empty" hidden' : 'id="news-empty"');
    html = html.replace(/<nav id="guides-pagination-wrap"[\s\S]*?<\/nav>/i, '');
    html = html.replace(/<nav id="news-pagination-wrap"[\s\S]*?<\/nav>/i, '');
    html = html.replace(/<p id="guides-status"[\s\S]*?<\/p>/i, '');
    html = html.replace(/<p id="news-status"[\s\S]*?<\/p>/i, '');
    return html;
}

export function lastmodOf(row) {
    const t = row.updatedAt || row.publishedAt;
    if (!t) return '';
    const d = new Date(t);
    return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
}
