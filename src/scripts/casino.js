import { onTouch } from './actor.js';
import './swim.js';
import './ticks.js';

/* Ah Ba lifts his stamp and brings it down again; the words on the card come back when it lands (.go in site.css). */
const LENGTH = 2600;
onTouch('.hero__art--act', 48, LENGTH);
const art = document.querySelector('.hero__art--act');
let busy = false;
const stamp = () => {
    if (busy) return;
    busy = true;
    art.classList.add('go');
    setTimeout(() => {
        art.classList.remove('go');
        busy = false;
    }, LENGTH);
};
art.addEventListener('pointerenter', (event) => event.pointerType === 'mouse' && stamp());
art.addEventListener('click', stamp);

/* The four checks: each step moves the magnifying glass to its place on the example website. */
const checks = document.querySelector('.selfie');
const demo = checks.querySelector('.mock');
const glass = demo.querySelector('.mock__glass');
const steps = [...checks.querySelectorAll('ol button')];
const aim = () => {
    const box = demo.getBoundingClientRect();
    const n = checks.dataset.step;
    const at = (n === '3' ? demo.querySelector('.mock__reg strong') : demo.querySelector(`[data-part="${n}"]`)).getBoundingClientRect();
    glass.style.translate = `${Math.min(at.right - box.left + 18, box.width - 10)}px ${at.top - box.top + at.height / 2}px`;
};
const look = (i) => {
    checks.dataset.step = i + 1;
    steps.forEach((step, k) => step.setAttribute('aria-pressed', k === i));
    aim();
};
steps.forEach((step, i) => {
    step.addEventListener('click', () => look(i));
    step.addEventListener('pointerenter', (event) => event.pointerType === 'mouse' && look(i));
});

/* The red string runs from pin to pin, whichever way the notes are stacked. */
const boards = [...document.querySelectorAll('.board__in')];
const string = () => {
    for (const board of boards) {
        const box = board.getBoundingClientRect();
        const pins = [...board.querySelectorAll('.board__head, li')].map((note) => {
            const rect = note.getBoundingClientRect();
            const across = note.matches('li') ? rect.width / 2 : rect.width - 27;
            return [rect.left - box.left - board.clientLeft + across, rect.top - box.top - board.clientTop + 15];
        });
        const path = pins.map(([x, y], i) => {
            if (!i) return `M${x} ${y}`;
            const [px, py] = pins[i - 1];
            if (i === 1) return `Q${px} ${y - 6} ${x} ${y}`;
            return `Q${(px + x) / 2} ${Math.max(py, y) - Math.abs(py - y) * 0.2 + 12} ${x} ${y}`;
        });
        board.querySelector('path').setAttribute('d', path.join(''));
    }
};
const draw = () => {
    aim();
    string();
};
new ResizeObserver(draw).observe(document.querySelector('main'));
document.fonts.ready.then(draw);
