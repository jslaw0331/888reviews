/** Hand-made layouts for single pages: the hero's 3D actor, and one entry per section as [layout, tone, pose, icons]. Pages without one are laid out by scenes.mjs. */
export const LOOKS = {
    live: {
        act: ['live', 600, 639],
        plan: [
            ['panel', 'deep flip', 'clipboard'],
            ['tiles', 'tab', 'trophy'],
            ['tiles', 'gold', 'monitor', ['licence', 'deal-providers', 'deal-mobile']],
            ['tiles', 'felt', 'play-dealer', ['live-roulette', 'live-blackjack', 'live-baccarat', 'live-show', 'live-dice']],
            ['tiles', 'mint', 'blocks', [['cart-b', 'Evolution'], ['cart-a', 'Pragmatic Play']]],
            ['tiles', '', 'gift', ['bonus', 'myr', 'pay-fees']],
            ['vault', '', 'hello'],
            ['tiles', 'tab', 'phone'],
            ['tiles', 'mint', 'globe', ['vault', 'deal-limits']],
            ['split', '', 'gavel'],
            ['tiles', 'tab', 'warning'],
            ['panel', 'gold flip', 'files'],
            ['split', '', 'scope'],
            ['faq', '', 'question'],
            ['card', 'fold', 'sign'],
            ['card', 'fold', 'stack'],
        ],
    },
};
