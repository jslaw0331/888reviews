import { actor } from './actor.js';

/* Ah Ba in the hero gets wrapped in the terms whenever he is pointed at or tapped. */
const act = document.querySelector('.hero__art--act');

if (act) {
    const LENGTH = 3400;
    const play = actor(act, 48, LENGTH);
    let busy = false;
    const wrap = () => {
        if (busy) return;
        busy = true;
        play();
        setTimeout(() => (busy = false), LENGTH);
    };
    act.addEventListener('pointerenter', (event) => event.pointerType === 'mouse' && wrap());
    act.addEventListener('click', wrap);
}

/* The stamp card counts its stamps. */
const card = document.querySelector('.stamps');

if (card) {
    const ticks = [...card.querySelectorAll('input')];
    const say = card.querySelector('.stamps__say');
    const first = say.textContent;
    card.addEventListener('change', () => {
        const count = ticks.filter((tick) => tick.checked).length;
        say.textContent = count === 5 ? 'All five stamped.' : count ? `${count} of 5 stamped.` : first;
    });
}
