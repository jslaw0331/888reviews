import { onTouch } from './actor.js';
import './stamps.js';

/* Ah Ba spins the wheel whenever he is pointed at or tapped. The ball stops on the zero every time. */
onTouch('.hero__art--act', 48, 5200);

/* The four wheels turn while they are pointed at; on touch screens a tap turns them. */
document.querySelectorAll('.wheel').forEach((wheel) => {
    wheel.addEventListener('pointerup', (event) => event.pointerType !== 'mouse' && wheel.classList.toggle('go'));
});

/* The betting layout: a bet lights up its numbers, and the chip goes where a player would put it. */
const room = document.querySelector('.layout__room');

if (room) {
    const board = room.querySelector('.layout__board');
    const chip = room.querySelector('.layout__chip');
    const count = room.querySelector('.layout__count');
    const bets = [...room.querySelectorAll('.layout__bets button')];
    const middle = (els) => {
        const boxes = els.map((el) => [el.offsetLeft + el.offsetWidth / 2, el.offsetTop + el.offsetHeight / 2]);
        return [0, 1].map((axis) => boxes.reduce((sum, box) => sum + box[axis], 0) / boxes.length);
    };
    const place = () => {
        const covers = bets.find((bet) => bet.getAttribute('aria-pressed') === 'true').dataset.covers.split(' ');
        const hit = [...board.querySelectorAll('[data-n]')].filter((cell) => covers.includes(cell.dataset.n));
        const spot = covers.length === 18 ? [board.querySelector('.out.red')] : covers.length === 12 ? [board.querySelector('[data-dozen="2"]')] : hit;
        const [x, y] = middle(spot);
        // A street or a six line is bet on the edge of the layout, under its lowest numbers.
        const edge = covers.length === 3 || covers.length === 6 ? Math.max(...hit.map((cell) => cell.offsetTop + cell.offsetHeight)) : y;
        chip.style.translate = `${x}px ${edge}px`;
        board.querySelectorAll('.hit').forEach((cell) => cell.classList.remove('hit'));
        hit.forEach((cell) => cell.classList.add('hit'));
        return covers.length;
    };
    const pick = (bet) => {
        bets.forEach((other) => other.setAttribute('aria-pressed', other === bet));
        const n = place();
        count.textContent = `Covers ${n} of the 37 numbers on a single-zero wheel.`;
    };
    bets.forEach((bet) => {
        bet.addEventListener('click', () => pick(bet));
        bet.addEventListener('pointerenter', (event) => event.pointerType === 'mouse' && pick(bet));
    });
    new ResizeObserver(place).observe(board);
}
