import { onTouch } from './actor.js';
import { followRound } from './round.js';
import './stamps.js';
import './tables.js';

/* Ah Ba turns over a 7 and a 6 and throws the 1 of 13 away, whenever he is pointed at or tapped. */
onTouch('.hero__art--act', 48, 5000);

/* The counting table: up to three cards, and only the last digit of the total stays. */
const room = document.querySelector('.tally__room');

if (room) {
    const hand = room.querySelector('.tally__hand');
    const sum = room.querySelector('.tally__sum');
    const say = room.querySelector('.tally__say');
    const model = hand.firstElementChild;
    let cards = []; // the example stays on the table until the first own card
    const show = () => {
        const values = cards.map((card) => Number(card.dataset.value));
        const total = values.reduce((all, value) => all + value, 0);
        const high = total > 9;
        sum.innerHTML = '';
        if (high) sum.append(Object.assign(document.createElement('s'), { textContent: Math.floor(total / 10) }));
        sum.append(Object.assign(document.createElement('b'), { textContent: total % 10 }));
        const plus = values.join(' + ');
        say.textContent = !values.length ? 'The hand is empty. Pick a card.'
            : high ? `${plus} = ${total}. Drop the first digit and it counts ${total % 10}.`
                : values.length > 1 ? `${plus} = ${total}. It counts ${total}.`
                    : `This card counts ${total}.`;
    };
    const clear = () => {
        cards = [];
        hand.replaceChildren();
        show();
    };
    room.querySelectorAll('.tally__keys button').forEach((key) => key.addEventListener('click', () => {
        if (cards.length === 3 || !cards.length) hand.replaceChildren();
        if (cards.length === 3) cards = [];
        cards.push(key);
        const card = model.cloneNode(true);
        const suit = key.querySelector('i').textContent;
        card.className = `bcard new${key.classList.contains('red') ? ' red' : ''}`;
        card.querySelector('b').firstChild.data = key.dataset.card;
        card.querySelectorAll('em, u').forEach((el) => (el.textContent = suit));
        hand.append(card);
        show();
    }));
    room.querySelector('.btn').addEventListener('click', clear);
}

followRound([
    ['–', '–', 'A chip goes on Player.'],
    ['6 + 6', '9 + 8', 'Two cards for each hand.'],
    ['2', '7', '12 counts as 2, and 17 counts as 7.'],
    ['6', '7', 'Player draws a 4 and gets to 6. Banker stands on 7.'],
    ['6', '7', 'Banker 7, Player 6. The Banker hand is closer to 9.'],
]);
