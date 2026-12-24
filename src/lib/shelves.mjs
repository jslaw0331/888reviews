/** The four topics of the guides library, in the page's own words, and the 3D object on each guide's cover. */
export const SHELVES = [
    { id: 'bonuses', name: 'Bonuses & promotions', art: 'bonus', words: /bonus|wager|promo|free spin|cashout rule|contribution/i },
    { id: 'payments', name: 'Payments & verification', art: 'pay-methods', words: /withdraw|deposit pending|deposit missing|kyc|wallet|payment|dormancy|duitnow|fpx|crypto/i },
    { id: 'slots', name: 'Slots & RTP', art: 'bon-spins', words: /slot|rtp|rng|volatil|jackpot|payline|mahjong|house edge|live casino|provider/i },
    { id: 'safety', name: 'Safety & licensing', art: 'licence', words: /./ },
];

const BOOKS = {
    'casino-game-contribution-rates': ['bonuses', 'bon-count'],
    'sticky-vs-non-sticky-casino-bonuses': ['bonuses', 'bonus'],
    'casino-free-spins-terms-explained': ['bonuses', 'bon-spins'],
    'casino-bonus-maximum-cashout-rules': ['bonuses', 'bon-cap'],
    'casino-wagering-requirements-explained': ['bonuses', 'bon-wager'],
    'casino-deposit-pending-malaysia': ['payments', 'pay-route'],
    'online-casino-withdrawal-limits-explained': ['payments', 'bon-maxbet'],
    'casino-kyc-verification-guide': ['payments', 'bon-stamp'],
    'online-casino-withdrawal-guide-malaysia': ['payments', 'withdraw'],
    'best-online-casino-ewallet-payment-methods': ['payments', 'pay-methods'],
    'casino-dormancy-fee': ['payments', 'bon-expiry'],
    'online-casino-rng-testing': ['slots', 'live-dice'],
    'demo-vs-real-money-slots': ['slots', 'slot-video'],
    'progressive-jackpot-slots': ['slots', 'slot-jackpot'],
    'bonus-buy-slots': ['slots', 'slot-cherry'],
    'slot-paylines-vs-ways-to-win': ['slots', 'slot-star'],
    'rtp-vs-house-edge': ['slots', 'pay-fees'],
    'live-casino-vs-rng-games': ['slots', 'bj-rng'],
    'slot-volatility-explained': ['slots', 'pay-limits'],
    'why-slots-have-different-rtp-settings': ['slots', 'bon-value'],
    'pg-soft-mahjong-ways-review': ['slots', 'cup-slots'],
    'casino-games-unavailable-malaysia-geo-blocking': ['safety', 'deal-region'],
    'verify-online-casino-licence': ['safety', 'licence'],
    'online-casino-account-security': ['safety', 'vault'],
    'casino-account-locked-suspended': ['safety', 'bon-excluded'],
    'online-casino-terms-checklist': ['safety', 'bon-fair'],
    'how-to-test-casino-customer-support': ['safety', 'bj-chat'],
    'casino-app-vs-mobile-browser': ['safety', 'deal-mobile'],
    'how-to-verify-slot-game-provider': ['safety', 'cup-software'],
    'how-to-check-safe-online-casino-malaysia': ['safety', 'cup-licence'],
    'how-to-choose-safe-online-casino': ['safety', 'buoy'],
};

/** Where a guide stands. A new guide finds its shelf by its title and wears that shelf's object until it gets its own. */
export function bookOf(slug, title) {
    if (BOOKS[slug]) return BOOKS[slug];
    const shelf = SHELVES.find(({ words }) => words.test(title));
    return [shelf.id, shelf.art];
}

/** The three topics of the news page, in the page's own words, and the 3D object that stands for each story. */
export const TOPICS = [
    { id: 'regulation', name: 'Regulation', art: 'licence', words: /regulat|licen[cs]|\blaw\b|\bban\b/i },
    { id: 'launches', name: 'Product launches', art: 'slot-video', words: /releas|introduc|slot|series|\bgame\b/i },
    { id: 'operators', name: 'Operators', art: 'deal-region', words: /./ },
];

const STORIES = {
    'everymatrix-finland-igaming-2027': ['regulation', 'news-finland'],
    'pragmatic-play-alberta-market-entry': ['regulation', 'news-canada'],
    'playngo-alberta-market-entry': ['regulation', 'news-canada'],
    'everymatrix-mobile-first-growth-africa-latam': ['operators', 'deal-mobile'],
    'hacksaw-gaming-betano-buenos-aires': ['operators', 'news-argentina'],
    'relax-gaming-starcasino-netherlands': ['operators', 'news-netherlands'],
    'everymatrix-dedicated-lottery-division-2026': ['operators', 'news-lottery'],
    'everymatrix-betsson-fantasma-games-launch': ['operators', 'cup-software'],
    'hacksaw-gaming-casinosi-slovenia-partnership': ['operators', 'news-slovenia'],
    'hacksaw-gaming-pasino-switzerland-partnership': ['operators', 'news-swiss'],
    'playtech-ember-casino-new-jersey-launch-2026': ['operators', 'news-usa'],
    'playngo-betano-colombia-partnership-2026': ['operators', 'news-colombia'],
    'bgaming-yokai-art-collab': ['launches', 'news-yokai'],
    'bgaming-reel-of-ra': ['launches', 'news-ra'],
    'bgaming-chicken-fire': ['launches', 'news-chicken'],
    'bgaming-godfather-3-pillars-of-power': ['launches', 'slot-hat'],
    'evolution-monopoly-roll-em': ['launches', 'live-dice'],
    'pragmatic-play-dog-house-megaways-1000': ['launches', 'news-dog'],
    'pragmatic-play-big-bass-blast': ['launches', 'slot-fish'],
    'playngo-fates-fortune-launch': ['launches', 'news-trident'],
    'playngo-reactoonz-blitzways-launch': ['launches', 'news-alien'],
    'relax-gaming-world-class-kick-off-dream-drop-release': ['launches', 'news-ball'],
    'pragmatic-play-mahjong-wins-triple-pot-release': ['launches', 'news-mahjong'],
    'playngo-gnawn-gold-release': ['launches', 'news-log'],
    'playngo-triple-launch-fortune-wild-release': ['launches', 'news-rocket'],
    'playngo-crabbys-gold-2-launch': ['launches', 'news-crab'],
    'playngo-legion-gold-throne-of-dead-launch': ['launches', 'news-helmet'],
};

/** The topic and object of a story. A new story is sorted by its title until it gets its own object. */
export function storyOf(slug, title) {
    if (STORIES[slug]) return STORIES[slug];
    const topic = TOPICS.find(({ words }) => words.test(title));
    return [topic.id, topic.art];
}
