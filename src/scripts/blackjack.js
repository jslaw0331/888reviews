import { actor, onTouch } from './actor.js';

/* Ah Ba turns over the 3:2 card whenever he is pointed at or tapped. */
onTouch('.hero__art--act', 48, 3800);

/* The small tables play while they are pointed at; on touch screens a tap plays them, and another tap puts the cards back. */
document.querySelectorAll('.vtable').forEach((table) => {
    table.addEventListener('pointerup', (event) => event.pointerType !== 'mouse' && table.classList.toggle('go'));
});

/* The same 20 chips at three stakes, one losing hand at a time. Every hand takes equally long, so the high table is over first. */
document.querySelectorAll('.stakes li').forEach((seat) => {
    const chips = [...seat.querySelectorAll('.stakes__tube b')];
    const count = seat.querySelector('.stakes__show p b');
    const bet = Number(seat.dataset.bet);
    const all = chips.length / bet;
    let timer;
    const stop = () => {
        clearInterval(timer);
        timer = 0;
        chips.forEach((chip) => chip.classList.remove('gone'));
        seat.classList.remove('on');
        count.textContent = all;
    };
    const play = () => {
        stop();
        seat.classList.add('on');
        let hands = 0;
        count.textContent = 0;
        timer = setInterval(() => {
            chips.slice(hands * bet, (hands + 1) * bet).forEach((chip) => chip.classList.add('gone'));
            hands += 1;
            count.textContent = hands;
            if (hands === all) clearInterval(timer);
        }, 330);
    };
    seat.addEventListener('pointerenter', (event) => event.pointerType === 'mouse' && play());
    seat.addEventListener('pointerleave', (event) => event.pointerType === 'mouse' && stop());
    seat.addEventListener('pointerup', (event) => event.pointerType !== 'mouse' && play());
});

/* The practice round: every step sets the table to one moment of the same hand. */
const room = document.querySelector('.round__room');

if (room) {
    const show = room.querySelector('.round__show');
    const steps = [...room.querySelectorAll('ol button')];
    const say = room.querySelector('[role=status]');
    const go = room.querySelector('.btn');
    const [dealer, you] = room.querySelectorAll('.round__sum b');
    const wave = actor(room.querySelector('.round__ab'), 24, 900);
    const lines = [
        ['–', '–', 'A chip goes down.'],
        ['9', '16', "You have 16. One of the dealer's cards is hidden."],
        ['9', '19', 'You hit and get a 3, so you have 19.'],
        ['20', '19', 'The hidden card is a 4. The dealer draws a 7.'],
        ['20', '19', 'Dealer 20, you 19. The dealer is closer to 21.'],
    ];
    let timer;
    const set = (n) => {
        const back = n < Number(show.dataset.step) - 1;
        show.dataset.step = n + 1;
        steps.forEach((step, i) => step.setAttribute('aria-pressed', i === n));
        [dealer.textContent, you.textContent, say.textContent] = lines[n];
        if (!back) wave();
    };
    const stop = () => {
        clearTimeout(timer);
        go.textContent = 'Deal a round';
    };
    steps.forEach((step, n) => step.addEventListener('click', () => {
        stop();
        set(n);
    }));
    go.addEventListener('click', () => {
        const running = go.textContent !== 'Deal a round';
        stop();
        if (running) return;
        go.textContent = 'Pause';
        const next = (n) => {
            set(n);
            timer = setTimeout(() => (n < 4 ? next(n + 1) : stop()), 2600);
        };
        next(0);
    });
}
