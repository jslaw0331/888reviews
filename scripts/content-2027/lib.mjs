/**
 * Shared helpers for the 2027 content build: paths, the page map, and the
 * small inline-markdown dialect used by the content document.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(here, '..', '..');
export const PUBLIC_DIR = path.join(ROOT, 'public');
export const PAGES_DIR = path.join(ROOT, 'content', 'pages');
export const DOC_PATH = path.join(ROOT, 'docs', 'content', '888reviews-2027-final-updated-content.md');
export const PAGES_JSON = path.join(ROOT, 'content', '2027', 'pages.json');
export const REVIEWS_DIR = path.join(ROOT, 'content', 'casino-reviews');
export const SITE = 'https://888reviews.com';

/**
 * Date of the editorial check, as YYYY-MM-DD. Empty until the team supplies it:
 * while empty, no "Last reviewed" line and no dateModified are published.
 */
export const REVIEW_DATE = '';

/** Pretty URL path -> file in content/pages/ for pages whose file name differs from the slug. */
export const FILE_FOR_PATH = {
    '/': 'index.html',
    '/live': 'live-casino.html',
    '/bonus': 'bonus-hub.html',
    '/slots': 'slots.html',
    '/blackjack': 'games-blackjack.html',
    '/roulette': 'games-roulette.html',
    '/baccarat': 'games-baccarat.html',
    '/ewallet': 'malaysia-ewallet.html',
    '/reviews': 'reviews.html',
};

/** Pages rebuilt inside their existing hub layout. Everything else uses the article layout. */
export const HUB_PATHS = new Set(Object.keys(FILE_FOR_PATH));

/** Link targets in the document that do not exist, or stop existing, on the site. */
export const LINK_FIXES = {
    '/mobile': '/casino-apps-malaysia',
    '/fast-withdrawal': '/fast-withdrawal-casino-malaysia',
};

/** The 16 operators with a review page, in alphabetical order by display name. */
export const OPERATORS = [
    ['1xBet', '1xbet', '/media/003-1xbet_png_b1ccc7b7c3.webp'],
    ['20Bet', '20-bet', '/media/006-20bet_png_419893d9df.webp'],
    ['BC.Game', 'bc-game', '/media/004-bc_game_png_be07641502.webp'],
    ['Bizzo', 'bizzo', '/media/012-bizzo_png_d11a3578d1.webp'],
    ['BK8', 'bk-8', '/media/005-bk8_casino_png_6e338a0fd8.webp'],
    ['Coin Casino', 'coin-casino', '/media/015-coinscasino_png_6f5b22921b.webp'],
    ['Dragon Slots', 'dragon-slots', '/media/010-dragon_slots_png_1af5f83c44.webp'],
    ['J8DE', 'j8-de', '/media/018-j8de_png_e9a2f6aee6.webp'],
    ['M88', 'm88', '/media/007-m88_png_c39d532067.webp'],
    ['Megapari', 'megapari', '/media/014-megapari_png_79b7e0ad83.webp'],
    ['Melbet', 'melbet', '/media/013-melbet_png_e6638206bd.webp'],
    ['Roobet', 'roobet', '/media/009-roobet_png_32f6e7302a.webp'],
    ['Shuffle.com', 'shuffle-com', '/media/016-shuffle_png_f2d0c2744e.webp'],
    ['Stake', 'stake', '/media/008-stake_png_ef8b6aefd1.webp'],
    ['Vave', 'vave', '/media/011-vave_casino_png_0ba233b16a.webp'],
    ['WSM Casino', 'wsm-casino', '/media/017-wsm_casino_png_3764783a34.webp'],
].map(([name, slug, logo]) => ({ name, slug, logo, path: `/casino/${slug}` }));

export function fileForPath(p) {
    if (FILE_FOR_PATH[p]) return FILE_FOR_PATH[p];
    if (p.startsWith('/casino/')) return null;
    return `${p.slice(1)}.html`;
}

export function escapeHtml(s) {
    return String(s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

export function slugify(s) {
    return String(s)
        .toLowerCase()
        .replace(/&[a-z]+;/g, ' ')
        .replace(/['’]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '')
        .slice(0, 60)
        .replace(/-+$/, '');
}

const ESC_OPEN = '\uE000';
const ESC_CLOSE = '\uE001';

/** Hide backslash escapes so they cannot be read as markdown syntax. */
function protect(md) {
    return String(md).replace(/\\(.)/g, (_, c) => `${ESC_OPEN}${c.codePointAt(0)}${ESC_CLOSE}`);
}
function restore(s) {
    return s.replace(new RegExp(`${ESC_OPEN}(\\d+)${ESC_CLOSE}`, 'g'), (_, n) => String.fromCodePoint(Number(n)));
}

export function isExternal(href) {
    return /^https?:\/\//i.test(href) && !href.startsWith(SITE);
}

/** Tokenise the document's inline markdown: links, bold, italic and plain text. */
function tokens(md) {
    const src = protect(md);
    const out = [];
    const re = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|\*([^*\s][^*]*)\*/g;
    let last = 0;
    let m;
    while ((m = re.exec(src))) {
        if (m.index > last) out.push({ t: 'text', v: restore(src.slice(last, m.index)) });
        if (m[1] != null) out.push({ t: 'link', v: restore(m[1]), href: restore(m[2]) });
        else if (m[3] != null) out.push({ t: 'bold', v: restore(m[3]) });
        else out.push({ t: 'em', v: restore(m[4]) });
        last = m.index + m[0].length;
    }
    if (last < src.length) out.push({ t: 'text', v: restore(src.slice(last)) });
    return out;
}

/** Inline markdown -> HTML. Every off-site link gets rel="nofollow noopener". */
export function inlineHtml(md) {
    return tokens(md)
        .map((tk) => {
            if (tk.t === 'text') return escapeHtml(tk.v);
            if (tk.t === 'bold') return `<strong>${escapeHtml(tk.v)}</strong>`;
            if (tk.t === 'em') return `<em>${escapeHtml(tk.v)}</em>`;
            const ext = isExternal(tk.href);
            const rel = ext ? ' rel="nofollow noopener" target="_blank"' : '';
            return `<a href="${escapeHtml(tk.href)}"${rel}>${escapeHtml(tk.v)}</a>`;
        })
        .join('');
}

/** Inline markdown -> the text a reader sees. */
export function inlineText(md) {
    return tokens(md)
        .map((tk) => tk.v)
        .join('')
        .replace(/\s+/g, ' ')
        .trim();
}

export function inlineLinks(md) {
    return tokens(md)
        .filter((tk) => tk.t === 'link')
        .map((tk) => ({ text: tk.v, href: tk.href }));
}

/** Visible text of an HTML fragment, normalised the same way as inlineText. */
export function htmlText(html) {
    return String(html)
        .replace(/<script[\s\S]*?<\/script>/gi, ' ')
        .replace(/<style[\s\S]*?<\/style>/gi, ' ')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/&middot;/g, '·')
        .replace(/&copy;/g, '©')
        .replace(/&nbsp;/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}

export function readPages() {
    return JSON.parse(fs.readFileSync(PAGES_JSON, 'utf8'));
}

export function formatDate(iso) {
    if (!iso) return '';
    const [y, m, d] = iso.split('-').map(Number);
    const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return `${d} ${months[m - 1]} ${y}`;
}
