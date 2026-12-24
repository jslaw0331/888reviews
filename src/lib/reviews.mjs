import fs from 'fs';
import path from 'path';

const ROOT = process.cwd();
const REVIEWS_DIR = path.join(ROOT, 'content', 'casino-reviews');

const LOGOS = {
    '1xbet': '/media/003-1xbet_png_b1ccc7b7c3.webp',
    '20-bet': '/media/006-20bet_png_419893d9df.webp',
    'bc-game': '/media/004-bc_game_png_be07641502.webp',
    bizzo: '/media/012-bizzo_png_d11a3578d1.webp',
    'bk-8': '/media/005-bk8_casino_png_6e338a0fd8.webp',
    'coin-casino': '/media/015-coinscasino_png_6f5b22921b.webp',
    'dragon-slots': '/media/010-dragon_slots_png_1af5f83c44.webp',
    'j8-de': '/media/018-j8de_png_e9a2f6aee6.webp',
    m88: '/media/007-m88_png_c39d532067.webp',
    megapari: '/media/014-megapari_png_79b7e0ad83.webp',
    melbet: '/media/013-melbet_png_e6638206bd.webp',
    roobet: '/media/009-roobet_png_32f6e7302a.webp',
    'shuffle-com': '/media/016-shuffle_png_f2d0c2744e.webp',
    stake: '/media/008-stake_png_ef8b6aefd1.webp',
    vave: '/media/011-vave_casino_png_0ba233b16a.webp',
    'wsm-casino': '/media/017-wsm_casino_png_3764783a34.webp',
};

export function listReviews() {
    return fs
        .readdirSync(REVIEWS_DIR)
        .filter((name) => name.endsWith('.json'))
        .map((name) => {
            const review = JSON.parse(fs.readFileSync(path.join(REVIEWS_DIR, name), 'utf8'));
            return { ...review, logo: LOGOS[review.slug] || '' };
        })
        .sort((a, b) => a.slug.localeCompare(b.slug));
}

export function getReview(slug) {
    return listReviews().find((row) => row.slug === slug) || null;
}
