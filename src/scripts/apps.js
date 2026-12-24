import { onTouch } from './actor.js';

/* Ah Ba reaches for the app on the hook, it bites, and up goes the shield. */
onTouch('.hero__art--act', 48, 5600);

/* Every ticked check takes one tape off the phone. */
const taped = document.querySelector('.tape__in');
if (taped) {
    const boxes = [...taped.querySelectorAll('input')];
    const say = taped.querySelector('[role=status]');
    const show = () => {
        const done = boxes.filter((box) => box.checked).length;
        boxes.forEach((box) => taped.querySelector(`.s${box.dataset.tape}`).classList.toggle('off', box.checked));
        taped.classList.toggle('clear', done === boxes.length);
        say.innerHTML = `<b>${done} of ${boxes.length} checked</b>`;
        if (done === boxes.length) say.append(' Not sure about one? A mobile browser needs no install.');
    };
    taped.addEventListener('change', show);
    show(); // the browser may keep the ticks after a reload
}

/* The pop-ups come one after the other, and closing is the only answer. */
const phone = document.querySelector('.popups__show');
if (phone) {
    const asks = [...phone.querySelectorAll('.popup')].reverse();
    const done = phone.querySelector('.popups__done');
    const again = Object.assign(document.createElement('button'), { type: 'button', textContent: 'Show them again' });
    let shut = 0;
    asks.forEach((ask) => ask.querySelector('button').addEventListener('click', () => {
        ask.classList.add('shut');
        ask.inert = true;
        shut += 1;
        phone.classList.add('block');
        setTimeout(() => phone.classList.remove('block'), 500);
        if (shut < asks.length) {
            asks[shut].inert = false;
            asks[shut].querySelector('button').focus({ preventScroll: true });
            return;
        }
        done.replaceChildren(Object.assign(document.createElement('b'), { textContent: 'Both closed' }), 'A casino needs neither of them.', again);
        phone.classList.add('safe');
        again.focus({ preventScroll: true });
    }));
    again.addEventListener('click', () => {
        shut = 0;
        phone.classList.remove('safe');
        done.replaceChildren();
        asks.forEach((ask, i) => {
            ask.classList.remove('shut');
            ask.inert = i > 0;
        });
        asks[0].querySelector('button').focus({ preventScroll: true });
    });
    asks[1].inert = true;
}
