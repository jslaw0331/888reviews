export const SITE = 'https://888reviews.com';
export const CONTENT_LASTMOD = '2026-12-18';
export const DEFAULT_OG_IMAGE = `${SITE}/assets/img/888review-siteicon.webp`;
export const PLACEHOLDER_IMAGE =
    'https://images.unsplash.com/photo-1596838132731-3301c3fd4317?w=1000&auto=format&fit=crop';

export const HUB_PATHS = [
    '/',
    '/reviews',
    '/bonus',
    '/slots',
    '/blackjack',
    '/roulette',
    '/baccarat',
    '/live',
    '/ewallet',
    '/guides',
    '/news',
    '/about',
    '/privacy',
    '/terms',
    '/contact',
    '/how-we-rate',
    '/editorial-team',
    '/online-casino-malaysia-legal',
    '/best-online-casino-malaysia-ringgit',
    '/fpx-casino-malaysia',
    '/duitnow-casino-malaysia',
    '/touch-n-go-casino-malaysia',
    '/crypto-casino-malaysia',
    '/no-deposit-bonus-malaysia',
    '/welcome-bonus-malaysia',
    '/fast-withdrawal-casino-malaysia',
    '/mahjong-ways',
    '/pg-soft-slots-malaysia',
    '/slot-demo-malaysia',
    '/sic-bo-malaysia',
    '/dragon-tiger-malaysia',
    '/4d-lottery-malaysia',
    '/sportsbook-casino-malaysia',
    '/casino-apps-malaysia',
    '/mega888-918kiss-alternatives',
    '/complaints',
    '/glossary',
    '/responsible-gambling-malaysia',
    '/vs/bk8-vs-m88',
    '/vs/1xbet-vs-bc-game',
    '/vs/bk8-vs-1xbet',
    '/vs/m88-vs-j8de',
    '/vs/bc-game-vs-20bet',
    '/alternatives/bk8-alternatives',
    '/alternatives/m88-alternatives',
    '/alternatives/1xbet-alternatives',
    '/alternatives/bc-game-alternatives',
    '/alternatives/j8de-alternatives',
];

/** Pretty URL -> HTML file under content/pages/. */
export const STATIC_PAGES = {
    '/': 'index.html',
    '/reviews': 'reviews.html',
    '/bonus': 'bonus-hub.html',
    '/slots': 'slots.html',
    '/blackjack': 'games-blackjack.html',
    '/roulette': 'games-roulette.html',
    '/baccarat': 'games-baccarat.html',
    '/live': 'live-casino.html',
    '/ewallet': 'malaysia-ewallet.html',
    '/guides': 'guides.html',
    '/news': 'news.html',
    '/about': 'about.html',
    '/privacy': 'privacy.html',
    '/terms': 'terms.html',
    '/contact': 'contact.html',
    '/how-we-rate': 'how-we-rate.html',
    '/editorial-team': 'editorial-team.html',
    '/online-casino-malaysia-legal': 'online-casino-malaysia-legal.html',
    '/best-online-casino-malaysia-ringgit': 'best-online-casino-malaysia-ringgit.html',
    '/fpx-casino-malaysia': 'fpx-casino-malaysia.html',
    '/duitnow-casino-malaysia': 'duitnow-casino-malaysia.html',
    '/touch-n-go-casino-malaysia': 'touch-n-go-casino-malaysia.html',
    '/crypto-casino-malaysia': 'crypto-casino-malaysia.html',
    '/no-deposit-bonus-malaysia': 'no-deposit-bonus-malaysia.html',
    '/welcome-bonus-malaysia': 'welcome-bonus-malaysia.html',
    '/fast-withdrawal-casino-malaysia': 'fast-withdrawal-casino-malaysia.html',
    '/mahjong-ways': 'mahjong-ways.html',
    '/pg-soft-slots-malaysia': 'pg-soft-slots-malaysia.html',
    '/slot-demo-malaysia': 'slot-demo-malaysia.html',
    '/sic-bo-malaysia': 'sic-bo-malaysia.html',
    '/dragon-tiger-malaysia': 'dragon-tiger-malaysia.html',
    '/4d-lottery-malaysia': '4d-lottery-malaysia.html',
    '/sportsbook-casino-malaysia': 'sportsbook-casino-malaysia.html',
    '/casino-apps-malaysia': 'casino-apps-malaysia.html',
    '/mega888-918kiss-alternatives': 'mega888-918kiss-alternatives.html',
    '/complaints': 'complaints.html',
    '/glossary': 'glossary.html',
    '/responsible-gambling-malaysia': 'responsible-gambling-malaysia.html',
};

export const NESTED_STATIC = {
    vs: [
        'bk8-vs-m88',
        '1xbet-vs-bc-game',
        'bk8-vs-1xbet',
        'm88-vs-j8de',
        'bc-game-vs-20bet',
    ],
    alternatives: [
        'bk8-alternatives',
        'm88-alternatives',
        '1xbet-alternatives',
        'bc-game-alternatives',
        'j8de-alternatives',
    ],
    ms: [
        'best-online-casino-malaysia-ringgit',
        'crypto-casino-malaysia',
        'duitnow-casino-malaysia',
        'fast-withdrawal-casino-malaysia',
        'fpx-casino-malaysia',
        'glossary',
        'no-deposit-bonus-malaysia',
        'online-casino-malaysia-legal',
        'touch-n-go-casino-malaysia',
        'welcome-bonus-malaysia',
    ],
};

export const ROOT_SLUGS = Object.keys(STATIC_PAGES)
    .filter((p) => p !== '/')
    .map((p) => p.slice(1));

export function escapeHtml(s) {
    return String(s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

export function escapeXml(s) {
    return String(s)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}
