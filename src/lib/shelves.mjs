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
