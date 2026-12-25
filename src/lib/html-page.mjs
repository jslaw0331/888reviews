import fs from 'fs';
import path from 'path';

const ROOT = process.cwd();
const PAGES_DIR = path.join(ROOT, 'content', 'pages');

function decodeEntities(s) {
    return String(s)
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'");
}

function firstMatch(html, re) {
    const m = html.match(re);
    return m ? m[1] : '';
}

function metaContent(html, attr, key) {
    const re = new RegExp(
        `<meta\\b[^>]*\\b${attr}=["']${key}["'][^>]*\\bcontent=(?:"([^"]*)"|'([^']*)')[^>]*>|<meta\\b[^>]*\\bcontent=(?:"([^"]*)"|'([^']*)')[^>]*\\b${attr}=["']${key}["'][^>]*>`,
        'i',
    );
    const m = html.match(re);
    return m ? decodeEntities(m.slice(1).find(Boolean) || '') : '';
}

export function loadHtmlPage(relFile) {
    const filePath = path.join(PAGES_DIR, relFile);
    const html = fs.readFileSync(filePath, 'utf8');
    const mainMatch = html.match(/<main\b[\s\S]*<\/main>/i);
    if (!mainMatch) throw new Error(`${relFile}: no <main>`);

    const jsonLd = [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map(
        (m) => m[1].trim(),
    );

    const canonical = firstMatch(html, /<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i)
        || firstMatch(html, /<link\b[^>]*href=["']([^"']+)["'][^>]*rel=["']canonical["']/i);

    return {
        file: relFile,
        lang: firstMatch(html, /<html\b[^>]*lang=["']([^"']+)["']/i) || 'en',
        title: decodeEntities(firstMatch(html, /<title>([\s\S]*?)<\/title>/i).trim()),
        description: metaContent(html, 'name', 'description'),
        robots: metaContent(html, 'name', 'robots') || 'index, follow, max-image-preview:large',
        canonical,
        ogType: metaContent(html, 'property', 'og:type') || 'website',
        ogLocale: metaContent(html, 'property', 'og:locale') || 'en_MY',
        ogTitle: metaContent(html, 'property', 'og:title'),
        ogDescription: metaContent(html, 'property', 'og:description'),
        ogUrl: metaContent(html, 'property', 'og:url') || canonical,
        ogImage: metaContent(html, 'property', 'og:image'),
        twitterTitle: metaContent(html, 'name', 'twitter:title'),
        twitterDescription: metaContent(html, 'name', 'twitter:description'),
        twitterImage: metaContent(html, 'name', 'twitter:image'),
        hreflang: [...html.matchAll(/<link\b[^>]*rel=["']alternate["'][^>]*>/gi)].map((m) => m[0]),
        jsonLd,
        bodyClass: firstMatch(html, /<body\b[^>]*class=["']([^"']+)["']/i) || 'ref-site',
        mainHtml: mainMatch[0],
    };
}

export function withMainHtml(page, mainHtml) {
    return { ...page, mainHtml };
}
