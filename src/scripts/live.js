import './vault.js';
import { actor } from './actor.js';

/* The dealer in the hero deals a card whenever he is pointed at or tapped. */
const act = document.querySelector('.hero__art--act');

if (act) {
    const LENGTH = 2200;
    const play = actor(act, 40, LENGTH);
    let busy = false;
    const deal = () => {
        if (busy) return;
        busy = true;
        play();
        setTimeout(() => (busy = false), LENGTH);
    };
    act.addEventListener('pointerenter', (event) => event.pointerType === 'mouse' && deal());
    act.addEventListener('click', deal);
}
