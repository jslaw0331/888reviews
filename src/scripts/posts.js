import { onTouch } from './actor.js';

/* The book shuts and opens, or the television gets a knock, and the object on it joins in (its moves are in site.css). */
const LENGTH = 3400;
onTouch('.hero__art--act', 48, LENGTH);
const art = document.querySelector('.hero__art--act');
let busy = false;
const jump = () => {
    if (busy) return;
    busy = true;
    art.classList.add('go');
    setTimeout(() => {
        art.classList.remove('go');
        busy = false;
    }, LENGTH);
};
art.addEventListener('pointerenter', (event) => event.pointerType === 'mouse' && jump());
art.addEventListener('click', jump);

/* Ah Ba swims along the bottom of the window as far as you have read. */
const swim = document.querySelector('.swim');
const text = document.querySelector('.scenes');
const last = document.querySelector('.onward');
let waiting = false;
const move = () => {
    waiting = false;
    const from = text.getBoundingClientRect().top - innerHeight * 0.5;
    const to = last.getBoundingClientRect().top - innerHeight * 0.9;
    const read = Math.min(1, Math.max(0, -from / (to - from)));
    swim.style.setProperty('--read', read);
    swim.classList.toggle('on', from < 0 && last.getBoundingClientRect().top > innerHeight * 0.45);
};
const later = () => {
    if (!waiting) requestAnimationFrame(move);
    waiting = true;
};
addEventListener('scroll', later, { passive: true });
addEventListener('resize', later);
move();

/* A list under a heading that calls itself a checklist can be ticked. */
document.querySelectorAll('.tiles').forEach((section) => {
    const title = section.querySelector('h2');
    const cells = [...section.querySelectorAll('.cells > *')];
    if (!title || !/checklist/i.test(title.textContent) || cells.length < 3) return;
    const count = Object.assign(document.createElement('p'), { className: 'ticked' });
    count.setAttribute('role', 'status');
    const show = () => (count.textContent = `${cells.filter((cell) => cell.classList.contains('got')).length} of ${cells.length} done`);
    cells.forEach((cell, i) => {
        const box = Object.assign(document.createElement('input'), { type: 'checkbox', className: 'tick' });
        box.setAttribute('aria-label', (cell.querySelector('h3, strong') || cell).textContent.trim().slice(0, 80));
        box.dataset.n = i + 1;
        box.addEventListener('change', () => {
            cell.classList.toggle('got', box.checked);
            show();
        });
        cell.prepend(box);
    });
    section.classList.add('can-tick');
    section.querySelector('.cells').before(count);
    show();
});
