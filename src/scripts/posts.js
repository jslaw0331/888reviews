import { onTouch } from './actor.js';
import './swim.js';
import './ticks.js';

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
