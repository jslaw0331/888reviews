import { onTouch } from './actor.js';
import { quickLooks } from './pop.js';
import './stamps.js';

/* Ah Ba pulls the lever, and the featured player does his trick, whenever they are pointed at or tapped. */
onTouch('.hero__art--act', 48, 3600);
onTouch('.king__show', 48, 3200);
quickLooks();

/* The small machines spin on hover by themselves; a tap does the same on touch screens. */
document.querySelectorAll('.cab').forEach((cab) => {
    cab.addEventListener('click', () => {
        cab.classList.remove('spin');
        void cab.offsetWidth;
        cab.classList.add('spin');
    });
    cab.addEventListener('pointerleave', () => cab.classList.remove('spin'));
});
