import { onTouch } from './actor.js';

/* Ah Ba juggles the three eights of the logo. */
onTouch('.hero__art--act', 48, 3200);

/* The jargon cards turn over. */
document.querySelectorAll('.jcard').forEach((card) => card.addEventListener('click', () => card.setAttribute('aria-expanded', String(card.getAttribute('aria-expanded') !== 'true'))));

/* More commission, more coins, the same checks. */
const desk = document.querySelector('.offer__in');
if (desk) {
    const range = desk.querySelector('input');
    const say = desk.querySelector('.offer__say');
    const names = ['None', 'Some', 'More', 'A lot'];
    const lines = ['No commission. Same five checks.', 'Some commission. Same five checks.', 'More commission. Still the same five checks.', 'Nice try. The checks stay the same.'];
    const coins = [...desk.querySelectorAll('.offer__pile i')];
    const show = () => {
        const at = Number(range.value);
        range.setAttribute('aria-valuetext', names[at]);
        range.style.setProperty('--at', `${(at / 3) * 100}%`);
        say.textContent = lines[at];
        coins.forEach((coin, i) => coin.classList.toggle('in', i < at * 3));
        desk.classList.toggle('tried', at > 0);
    };
    range.addEventListener('input', show);
    show();
}
