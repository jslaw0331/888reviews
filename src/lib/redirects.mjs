import { incompletePosts } from './strapi.mjs';

export const WP_LEGACY_EXACT = [
    ['/home', '/'],
    ['/author/randall', '/'],
    ['/about-us', '/about'],
    ['/casino-live-dealers', '/live'],
    ['/casino-sportbooks', '/reviews'],
    ['/casino-category/casino', '/reviews'],
    ['/casino-category', '/reviews'],
    ['/casino-games', '/slots'],
    ['/asia-gaming-review', '/slots'],
    ['/188bet-casino-review', '/reviews'],
    ['/bitstarz-casino-review', '/reviews'],
    ['/bk8-casino-review', '/reviews'],
    ['/bk8-review', '/reviews'],
    ['/w88-casino-review', '/reviews'],
    ['/aw8-casino-review', '/reviews'],
    ['/fun88-casino-review', '/reviews'],
    ['/dafabet-casino-review-2', '/reviews'],
    ['/betway-casino-review-3', '/reviews'],
    ['/bet365-casino-review-3', '/reviews'],
    ['/1xbet-casino-review', '/reviews'],
    ['/12bet-casino-review', '/reviews'],
    ['/play666-casino-review', '/reviews'],
    ['/play88-casino-review', '/reviews'],
    ['/cmd368-casino-review', '/reviews'],
    ['/maxim88-casino-review', '/reviews'],
    ['/sbobet-casino-review', '/reviews'],
    ['/god55-casino-review-2', '/reviews'],
    ['/918kiss-review', '/reviews'],
    ['/mega888-review', '/reviews'],
    ['/qqclub-review', '/reviews'],
    ['/ali88win-review', '/reviews'],
    ['/all88win-review', '/reviews'],
    ['/mylvking-review', '/reviews'],
    ['/mytvking-review', '/reviews'],
    ['/wgw93-review', '/reviews'],
    ['/xe88-casino-games', '/reviews'],
    ['/king855-casino-games', '/reviews'],
    ['/rca918-casino-games', '/reviews'],
    ['/joker123-casino-games', '/reviews'],
    ['/casino/qqclub-review', '/reviews'],
    ['/no-deposit-bonus', '/bonus'],
    ['/casino-bonus', '/bonus'],
    ['/casino-bonus-2', '/bonus'],
    ['/bonuses.html', '/bonus'],
    ['/mobile.html', '/casino-apps-malaysia'],
    ['/casino-reviews/how-to-make-a-deposit-in-malaysia-online-casinos', '/ewallet'],
    ['/casino-top-10/online-casino-payment-methods', '/ewallet'],
    ['/casino-top-10/best-ewallets-play88', '/ewallet'],
    ['/casino-top-10/top-6-online-casino-providers-2022', '/slots'],
    ['/casino-tips-tricks/blackjack-best-betting-system', '/blackjack'],
    ['/casino-tips/top-6-sportsbook-platform-2023', '/reviews'],
    ['/casino-provider/9-steps-to-play-online-casino-in-malaysia', '/guides'],
    ['/provider-review/bk8-sports-online-casino-games-review-malaysia', '/reviews'],
    ['/real-money-guides/best-ewallets-play88', '/ewallet'],
    ['/real-money-guides/crypto-online-casino', '/ewallet'],
    ['/real-money-casinos', '/reviews'],
];

export const WP_LEGACY_PREFIXES = [
    ['/casino-reviews/mega888-online-casino-malaysia-review/provider-review', '/slots'],
    ['/category/casino-slots-reviews', '/slots'],
    ['/category/casino-reviews', '/reviews'],
    ['/category/casino-top-10', '/reviews'],
    ['/casino-slots-reviews', '/slots'],
    ['/casino-slots-game', '/slots'],
    ['/casino-gaming-provider', '/slots'],
    ['/casino-tips-tricks', '/guides'],
    ['/casino-tips', '/guides'],
    ['/casino-guides', '/guides'],
    ['/casino-provider', '/slots'],
    ['/casino-top-10', '/reviews'],
    ['/casino-reviews', '/reviews'],
    ['/provider-review', '/slots'],
    ['/provider_reviews', '/slots'],
    ['/online-casino-bonus', '/bonus'],
    ['/online-casino-guides', '/guides'],
    ['/online-casino-guide', '/guides'],
    ['/online-casino-review', '/reviews'],
    ['/real-money-guides', '/guides'],
    ['/real-money-casinos', '/reviews'],
    ['/bonuses', '/bonus'],
    ['/mobile', '/casino-apps-malaysia'],
    ['/category', '/reviews'],
    ['/online-casino-guides-2', '/guides'],
    ['/2023', '/news'],
    ['/wp-content', '/'],
    ['/wp-admin', '/'],
    ['/page', '/'],
];

export const DETAIL_SLUG_ALIASES = [
    ['/casino/bk8-review', '/casino/bk-8'],
    ['/casino/bk8', '/casino/bk-8'],
    ['/casino/mylvking-review', '/reviews'],
    ['/casino/ali88win-review', '/reviews'],
    ['/casino/qqclub-review', '/reviews'],
    ['/casino/918kiss', '/reviews'],
    ['/casino/play88', '/reviews'],
    ['/guide/baccarat-strategy-malaysia-guide', '/baccarat'],
    ['/guide/roulette-strategy-malaysia-guide', '/roulette'],
    ['/guide/live-casino-malaysia-growth-2026', '/live'],
    ['/guide/online-casino-bonus-guide-malaysia', '/bonus'],
    ['/provider/pragmatic-play', '/slots'],
];

export const APP_REDIRECTS = [
    ['/index.html', '/'],
    ['/review.html', '/reviews'],
    ['/games/blackjack', '/blackjack'],
    ['/games/roulette', '/roulette'],
    ['/games/baccarat', '/baccarat'],
    ['/providers', '/slots'],
    ['/live-casino', '/live'],
    ['/games/live-casino', '/live'],
    ['/games', '/slots'],
    ['/games/live-baccarat', '/baccarat'],
    ['/games/live-blackjack', '/blackjack'],
    ['/games/live-roulette', '/roulette'],
    ['/games/poker', '/reviews'],
    ['/games/bingo', '/reviews'],
    ['/real-money', '/reviews'],
    ['/real-money/slots', '/slots'],
    ['/real-money/blackjack', '/blackjack'],
    ['/real-money/roulette', '/roulette'],
    ['/real-money/poker', '/reviews'],
    ['/real-money/bingo', '/reviews'],
    ['/payments', '/ewallet'],
    ['/payments/skrill', '/ewallet'],
    ['/payments/neteller', '/ewallet'],
    ['/payments/touch-n-go', '/ewallet'],
    ['/payments/bank-transfer', '/ewallet'],
    ['/payments/visa', '/ewallet'],
    ['/payments/crypto', '/ewallet'],
    ['/touch-n-go', '/ewallet'],
    ['/malaysia', '/'],
    ['/malaysia/ewallet', '/ewallet'],
    ['/malaysia/touch-n-go', '/ewallet'],
    ['/casinos/malaysia', '/'],
    ['/casinos/malaysia/ewallet', '/ewallet'],
    ['/casinos/malaysia/touch-n-go', '/ewallet'],
    ['/casinos', '/reviews'],
    ['/bonus.html', '/bonus'],
    ['/post.html', '/guides'],
    ['/slot.html', '/slots'],
    ['/provider.html', '/slots'],
];

export const HTML_PRETTY = [
    'reviews',
    'slots',
    'guides',
    'news',
    'about',
    'privacy',
    'terms',
    'contact',
    'how-we-rate',
    'editorial-team',
    'online-casino-malaysia-legal',
    'best-online-casino-malaysia-ringgit',
    'fpx-casino-malaysia',
    'duitnow-casino-malaysia',
    'touch-n-go-casino-malaysia',
    'crypto-casino-malaysia',
    'no-deposit-bonus-malaysia',
    'welcome-bonus-malaysia',
    'fast-withdrawal-casino-malaysia',
    'mahjong-ways',
    'pg-soft-slots-malaysia',
    'slot-demo-malaysia',
    'sic-bo-malaysia',
    'dragon-tiger-malaysia',
    '4d-lottery-malaysia',
    'sportsbook-casino-malaysia',
    'casino-apps-malaysia',
    'mega888-918kiss-alternatives',
    'complaints',
    'glossary',
    'responsible-gambling-malaysia',
];

export function incompletePostRedirects() {
    return incompletePosts().map((row) => {
        const cat = String(row.category || '').toLowerCase();
        const dest = cat === 'news' ? '/news' : '/guides';
        const prefix = cat === 'news' ? '/news' : '/guide';
        return [`${prefix}/${row.slug}`, dest];
    });
}

export function allExactRedirects() {
    return [
        ...WP_LEGACY_EXACT,
        ...DETAIL_SLUG_ALIASES,
        ...APP_REDIRECTS,
        ...HTML_PRETTY.map((name) => [`/${name}.html`, `/${name}`]),
        ...incompletePostRedirects(),
    ];
}

export function astroRedirects() {
    const out = {};
    for (const [from, to] of allExactRedirects()) {
        // `/index.html` -> `/` collides with the homepage output file.
        // `/*.html` redirect folders also steal pretty URLs such as `/reviews`
        // on static preview servers, so those stay in vercel.json only.
        if (from === '/index.html' || from.endsWith('.html')) continue;
        out[from] = to;
    }
    for (const [prefix, dest] of WP_LEGACY_PREFIXES) {
        out[prefix] = dest;
    }
    return out;
}
