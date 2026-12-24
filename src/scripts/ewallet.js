import { onTouch } from './actor.js';

/* A coin with wings slips out of the wallet, and Ah Ba brings it back. */
onTouch('.hero__art--act', 48, 5600);

/* One card at a time comes out of the wallet. */
const slots = [...document.querySelectorAll('.purse .slot')];
const pull = (slot) => slots.forEach((other) => {
    const button = other.querySelector('button');
    const out = other === slot && button.getAttribute('aria-expanded') !== 'true';
    button.setAttribute('aria-expanded', String(out));
    other.classList.toggle('out', out);
});
slots.forEach((slot) => slot.addEventListener('click', () => pull(slot)));
if (slots.length) pull(slots[0]);

/* The practice phone: three taps, and the wallet asks for too much. */
const practice = document.querySelector('.deposit__in');
if (practice) {
    const screen = practice.querySelector('.deposit__screen');
    const steps = [...practice.querySelectorAll('ol > li')];
    const amounts = '<dl><div><dt>You typed</dt><dd>RM50</dd></div><div><dt>Wallet asks for</dt><dd>RM500</dd></div></dl>';
    const SCREENS = {
        start: [0, '<b>Cashier</b><p>You want to put in RM50.</p>', [['Deposit', 'pick']]],
        pick: [1, '<b>Pick a wallet</b><p>This cashier lists two.</p>', [['Wallet A', 'pay'], ['Wallet B', 'pay']]],
        pay: [2, `<b>Confirm payment?</b>${amounts}`, [['Approve', 'missed', 'go'], ['Stop', 'caught', 'no']]],
        missed: [2, '<b>That was RM450 too much</b><p>Check the amount before you approve.</p>', [['Try again', 'start']]],
        caught: [2, '<b>Good catch</b><p>The amounts didn\'t match, so you stopped.</p>', [['Try again', 'start']]],
    };
    const show = (name, focus) => {
        const [step, html, buttons] = SCREENS[name];
        screen.innerHTML = html;
        screen.dataset.at = name;
        buttons.forEach(([text, next, look = '']) => {
            const button = Object.assign(document.createElement('button'), { type: 'button', textContent: text, className: look });
            button.addEventListener('click', () => show(next, true));
            screen.append(button);
        });
        steps.forEach((li, i) => {
            li.classList.toggle('on', i === step);
            li.classList.toggle('done', i < step || name === 'caught');
        });
        if (focus) screen.querySelector('button').focus({ preventScroll: true });
    };
    show('start');
}
