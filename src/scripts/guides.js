import { onTouch } from './actor.js';

/* Ah Ba turns four pages, and the four topics jump out one after the other. */
onTouch('.hero__art--act', 48, 6400);

const shelves = [...document.querySelectorAll('.library__shelf')];

/* One row of books shows first; the button on the plank brings out the rest. */
const fold = (shelf) => {
    const button = shelf.querySelector('button');
    if (shelf.classList.contains('all')) return;
    shelf.classList.add('short');
    const rest = [...shelf.querySelectorAll('.book')].filter((book) => getComputedStyle(book).display === 'none').length;
    button.hidden = !rest;
    button.textContent = `Show ${rest} more`;
};
shelves.forEach((shelf) => {
    const button = shelf.querySelector('button');
    button.setAttribute('aria-expanded', 'false');
    button.addEventListener('click', () => {
        const all = shelf.classList.toggle('all');
        button.setAttribute('aria-expanded', String(all));
        if (all) {
            const hidden = [...shelf.querySelectorAll('.book')].find((book) => getComputedStyle(book).display === 'none');
            shelf.classList.remove('short');
            button.textContent = 'Show fewer';
            hidden?.querySelector('a').focus({ preventScroll: true });
        } else {
            fold(shelf);
            shelf.scrollIntoView({ block: 'nearest' });
        }
    });
});
const refold = () => shelves.forEach(fold);
refold();
['(max-width: 860px)', '(max-width: 560px)'].forEach((query) => matchMedia(query).addEventListener('change', refold));

/* Without a mouse, the first tap opens a book and the second one goes to the guide. */
let finger = false;
const books = [...document.querySelectorAll('.book')];
books.forEach((book) => {
    book.addEventListener('pointerdown', (event) => (finger = event.pointerType !== 'mouse'));
    book.addEventListener('click', (event) => {
        if (!finger || book.classList.contains('open')) return;
        event.preventDefault();
        books.forEach((other) => other.classList.toggle('open', other === book));
    });
});
