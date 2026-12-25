/** Links to the pages that no menu or text leads to: comparisons, alternatives and single slot reviews. */
import { loadHtmlPage } from './html-page.mjs';
import { listReviews } from './reviews.mjs';
import { NESTED_STATIC } from './site.mjs';
import { allSlots } from './strapi.mjs';

const plain = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const heading = (file) => {
    const h1 = loadHtmlPage(file).mainHtml.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
    if (!h1) throw new Error(`${file}: no <h1>`);
    return h1[1].replace(/<[^>]+>/g, '').trim();
};

/** The comparison and alternatives pages about one casino. */
export function pagesAbout(casino) {
    const name = plain(casino);
    const vs = NESTED_STATIC.vs.filter((slug) => slug.split('-vs-').some((side) => plain(side) === name));
    const alternatives = NESTED_STATIC.alternatives.filter((slug) => plain(slug.replace(/-alternatives$/, '')) === name);
    return [
        ...vs.map((slug) => ({ href: `/vs/${slug}`, text: heading(`vs/${slug}.html`), art: 'bon-fair' })),
        ...alternatives.map((slug) => ({ href: `/alternatives/${slug}`, text: heading(`alternatives/${slug}.html`), art: 'cup-pick' })),
    ];
}

const SLOT_ART = {
    'gates-of-olympus': 'slot-bolt',
    'divine-fortune': 'slot-jackpot',
    'sweet-bonanza': 'slot-candy',
    'age-of-the-gods-king-of-olympus': 'news-trident',
    'merge-up': 'slot-cherry',
    'book-of-99': 'slot-ninety',
    'big-bass-bonazna': 'slot-fish',
    'book-of-dead': 'slot-book',
    aviator: 'news-rocket',
    'le-fisherman': 'slot-hat',
    'mega-moolah': 'cup-jackpot',
    'gonzo-s-quest': 'news-helmet',
    starburst: 'slot-star',
    'space-wars': 'news-alien',
};

/** Slot reviews, except those whose data still names a casino as the maker of the game. */
export function slotPages() {
    const casinos = new Set(listReviews().map(({ name }) => plain(name)));
    return allSlots()
        .filter(({ providerName }) => providerName && !casinos.has(plain(providerName)))
        .map(({ slug, name }) => ({ href: `/slot/${slug}`, text: name, art: SLOT_ART[slug] || 'slot-star' }));
}
