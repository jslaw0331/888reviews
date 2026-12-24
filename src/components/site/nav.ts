export const PRIMARY_NAV = [
    { href: '/', label: 'Best Casinos' },
    { href: '/live', label: 'Live' },
    { href: '/bonus', label: 'Bonus' },
    { href: '/reviews', label: 'Reviews' },
] as const;

export const GAME_NAV = [
    { href: '/slots', label: 'Slots' },
    { href: '/blackjack', label: 'Blackjack' },
    { href: '/roulette', label: 'Roulette' },
    { href: '/baccarat', label: 'Baccarat' },
] as const;

export const MORE_NAV = [
    { href: '/casino-apps-malaysia', label: 'Mobile' },
    { href: '/ewallet', label: 'e-Wallet' },
    { href: '/about', label: 'About' },
    { href: '/guides', label: 'Guides' },
    { href: '/news', label: 'News' },
] as const;

export const SHEET_NAV = [
    ...PRIMARY_NAV,
    { href: '/slots', label: 'Games' },
    ...GAME_NAV,
    ...MORE_NAV,
] as const;

export type SearchItem = {
    href: string;
    title: string;
    kind: string;
};
