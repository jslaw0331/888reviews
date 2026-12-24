import type { APIRoute } from 'astro';
import { CONTENT_LASTMOD, HUB_PATHS, SITE, escapeXml } from '../lib/site.mjs';
import { listReviews } from '../lib/reviews.mjs';
import { allSlots, completedGuides, completedNews, lastmodOf } from '../lib/strapi.mjs';

function urlLine(loc: string, priority: string, lastmod: string) {
    const last = lastmod ? `<lastmod>${escapeXml(lastmod)}</lastmod>` : '';
    return `  <url><loc>${escapeXml(loc)}</loc>${last}<changefreq>weekly</changefreq><priority>${priority}</priority></url>`;
}

export const GET: APIRoute = () => {
    const lines: string[] = [];
    for (const p of HUB_PATHS) {
        const loc = `${SITE}${p === '/' ? '/' : p}`;
        lines.push(urlLine(loc, p === '/' ? '1.0' : '0.8', CONTENT_LASTMOD));
    }
    for (const review of listReviews()) {
        lines.push(urlLine(`${SITE}/casino/${review.slug}`, '0.7', CONTENT_LASTMOD));
    }
    for (const slot of allSlots()) {
        lines.push(urlLine(`${SITE}/slot/${slot.slug}`, '0.7', lastmodOf(slot)));
    }
    for (const post of completedGuides()) {
        lines.push(urlLine(`${SITE}/guide/${post.slug}`, '0.7', lastmodOf(post)));
    }
    for (const post of completedNews()) {
        lines.push(urlLine(`${SITE}/news/${post.slug}`, '0.7', lastmodOf(post)));
    }
    const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${lines.join('\n')}\n</urlset>\n`;
    return new Response(body, {
        headers: { 'Content-Type': 'application/xml; charset=utf-8' },
    });
};
