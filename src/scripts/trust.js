import { onTouch } from './actor.js';

/* The hero of each page plays when it is pointed at or tapped. */
const LENGTH = 3000;
onTouch('.hero__art--act', 48, LENGTH);

/* Glossary: Ah Ba says another word in both languages each time. */
const english = document.querySelector('.says-en');
if (english) {
    const malay = document.querySelector('.says-ms');
    const words = [['House edge', 'Kelebihan rumah'], ['Welcome bonus', 'Bonus alu-aluan'], ['Volatility', 'Volatiliti'], ['Offshore licence', 'Lesen luar pesisir']];
    const art = document.querySelector('.hero__art--act');
    let at = 0;
    let busy = false;
    const next = () => {
        if (busy) return;
        busy = true;
        at = (at + 1) % words.length;
        setTimeout(() => (english.textContent = words[at][0]), 300);
        setTimeout(() => (malay.textContent = words[at][1]), 1200);
        setTimeout(() => (busy = false), LENGTH);
    };
    art.addEventListener('pointerenter', (event) => event.pointerType === 'mouse' && next());
    art.addEventListener('click', next);

    const list = document.querySelector('.lex');
    const picks = [...list.querySelectorAll('.lex__pick button')];
    picks.forEach((button, i) => button.addEventListener('click', () => {
        list.classList.toggle('malay', i === 1);
        picks.forEach((other) => other.setAttribute('aria-pressed', other === button));
    }));
}

/* A part of the score bar and its card light up together. */
document.querySelectorAll('.mix').forEach((mix) => {
    const parts = [...mix.querySelectorAll('[data-i]')];
    const light = (i) => parts.forEach((part) => part.classList.toggle('on', part.dataset.i === i));
    parts.forEach((part) => {
        part.addEventListener('pointerenter', (event) => event.pointerType === 'mouse' && light(part.dataset.i));
        part.addEventListener('click', () => light(part.dataset.i));
    });
    // Bar parts lead to their card.
    mix.querySelectorAll('.mix__bar i').forEach((part) => part.addEventListener('click', () => {
        mix.querySelector(`.mix__cards [data-i="${part.dataset.i}"]`).scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    }));
});

/* The bonus example: MYR 100 and a 5% house edge, as in the text, with the wagering on the slider. */
const sums = document.querySelector('.sums');
if (sums) {
    const range = sums.querySelector('input');
    const show = () => {
        const times = Number(range.value);
        const bets = 100 * times;
        const loss = bets * 0.05;
        range.style.setProperty('--at', `${((times - 5) / 55) * 100}%`);
        range.setAttribute('aria-valuetext', `${times} times`);
        sums.style.setProperty('--loss', loss);
        sums.querySelector('label b').textContent = `${times}x`;
        sums.querySelector('.cost b').textContent = `MYR ${loss}`;
        sums.querySelector('.sums__say').textContent = `MYR ${bets.toLocaleString('en')} in bets. The expected loss is ${loss > 100 ? 'more than' : loss < 100 ? 'less than' : 'the same as'} the bonus.`;
    };
    range.addEventListener('input', show);
    show();
}

/* Complaints: each tick puts something in the envelope, and the fourth one seals it. */
const packing = document.querySelector('.packing');
if (packing) {
    const ticks = [...packing.querySelectorAll('input')];
    const items = packing.querySelectorAll('.mail__item');
    const show = () => {
        const n = ticks.filter((tick) => tick.checked).length;
        ticks.forEach((tick, i) => items[i].classList.toggle('in', tick.checked));
        packing.classList.toggle('sealed', n === ticks.length);
        packing.querySelector('.packing__say').textContent = n === ticks.length ? 'Packed and ready to send' : n ? `${n} of ${ticks.length} packed` : 'Empty envelope';
    };
    ticks.forEach((tick) => tick.addEventListener('change', show));
    show();
}

/* Responsible gambling: practice switches. */
const limits = document.querySelector('.limits');
if (limits) {
    const switches = [...limits.querySelectorAll('input')];
    const show = () => (limits.querySelector('.limits__say').textContent = `${switches.filter((one) => one.checked).length} of ${switches.length} switched on`);
    switches.forEach((one) => one.addEventListener('change', show));
    show();
}

/* "See the sources" opens the folded list it leads to. */
document.querySelectorAll('.checked a').forEach((link) => link.addEventListener('click', () => {
    document.getElementById(link.hash.slice(1)).querySelector('details').open = true;
}));
