import { onTouch } from './actor.js';
import './sources.js';
import './cashier.js';

/* The hero of each page plays when it is pointed at or tapped. */
onTouch('.hero__art--act', 48, 3600);

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pick = (n) => Math.floor(Math.random() * n);
const part = (name) => {
    const box = document.querySelector(`.try--${name}`);
    return box && { box, say: box.querySelector('.try__say'), buttons: [...box.querySelectorAll('button')] };
};

/* Sic bo: three dice, their total and what the text calls it. */
const rolling = document.querySelector('.rolling__show');
if (rolling) {
    const dice = [...rolling.querySelectorAll('.die')];
    const say = rolling.querySelector('.rolling__say');
    const button = rolling.querySelector('button');
    let turns = 0;
    button.addEventListener('click', () => {
        const rolled = dice.map(() => pick(6) + 1);
        turns += 1;
        button.disabled = true;
        say.textContent = 'Rolling…';
        dice.forEach((die, i) => {
            die.className = `die n${rolled[i]}`;
            die.style.setProperty('--spin', `${turns * 360}deg`);
        });
        setTimeout(() => {
            const total = rolled.reduce((a, b) => a + b, 0);
            const triple = rolled.every((n) => n === rolled[0]);
            say.textContent = `${rolled.join(' + ')} = ${total}. ${triple ? 'A triple! Tables treat these differently.' : `That usually counts as ${total > 10 ? 'big' : 'small'}.`}`;
            button.disabled = false;
        }, still ? 0 : 1000);
    });
}

/* Dragon tiger: one card each. The ace is low, and a tie depends on the table. */
const clash = part('clash');
if (clash) {
    const RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
    const cards = [...clash.box.querySelectorAll('.clash')];
    let deals = 0;
    clash.buttons[0].addEventListener('click', () => {
        // Every fourth deal is a tie, so that everybody gets to see one.
        deals += 1;
        const dragon = pick(13);
        const tiger = deals % 4 === 3 ? dragon : pick(13);
        clash.buttons[0].disabled = true;
        cards.forEach((card) => card.classList.remove('won'));
        clash.box.classList.add('shut');
        clash.say.textContent = 'Dealing…';
        setTimeout(() => {
            [dragon, tiger].forEach((rank, i) => {
                const suit = pick(4);
                const card = cards[i].querySelector('b');
                card.innerHTML = `${RANKS[rank]}<u>${'♠♥♦♣'[suit]}</u>`;
                card.classList.toggle('red', suit === 1 || suit === 2);
                cards[i].classList.toggle('won', i === 0 ? dragon > tiger : tiger > dragon);
            });
            clash.box.classList.remove('shut');
            clash.say.textContent = dragon === tiger ? 'A tie. How it is settled depends on the table, so read its rules.' : `${dragon > tiger ? 'Dragon' : 'Tiger'} has the higher card.`;
            clash.buttons[0].disabled = false;
        }, still ? 0 : 500);
    });
}

/* Sportsbook: the same price written in four odds formats. */
const odds = part('odds');
if (odds) {
    const PRICES = [1.2, 1.4, 1.5, 1.67, 1.8, 2, 2.25, 2.5, 3, 4, 5, 6];
    const range = odds.box.querySelector('input');
    const cells = odds.box.querySelectorAll('dd');
    const show = () => {
        const price = PRICES[range.value];
        const gain = price - 1;
        const minus = (text) => text.replace('-', '−');
        range.style.setProperty('--at', `${(range.value / 11) * 100}%`);
        range.setAttribute('aria-valuetext', `Decimal ${price.toFixed(2)}`);
        [price.toFixed(2), gain.toFixed(2), minus((gain <= 1 ? gain : -1 / gain).toFixed(2)), gain >= 1 ? `+${Math.round(gain * 100)}` : minus(String(Math.round(-100 / gain)))].forEach((text, i) => (cells[i].textContent = text));
    };
    range.addEventListener('input', show);
    show();
}

/* 4D: the three stalls stay shut and say why. */
const stalls = document.querySelector('.stalls');
if (stalls) {
    const WHY = ['No results here. Use the official source for the operator.', 'No predictions here. We never forecast numbers.', "No tickets here. We don't sell them or link to sellers."];
    stalls.querySelectorAll('.stall').forEach((stall, i) => stall.addEventListener('click', () => {
        stall.classList.remove('knock');
        void stall.offsetWidth;
        stall.classList.add('knock');
        stalls.querySelector('.stalls__say').textContent = WHY[i];
    }));
}

/* Mahjong Ways: only the information button shows the RTP. */
const info = part('info');
if (info) {
    const panel = info.box.querySelector('.toy__panel');
    const SAY = ['That turns the sound off. Keep looking.', 'Found it. In a real game, trust this panel over any list on the web.', 'Spinning tells you nothing about the RTP. Keep looking.', 'That changes the bet size. Keep looking.'];
    info.buttons.forEach((button, i) => button.addEventListener('click', () => {
        panel.hidden = i !== 1;
        info.box.classList.toggle('spotted', i === 1);
        info.say.textContent = SAY[i];
    }));
}

/* PG Soft: each casino picks its own games from the same studio. */
const lineup = part('lineup');
if (lineup) {
    const PICKS = [[0, 1, 4], [1, 2, 3, 5]];
    const games = [...lineup.box.querySelectorAll('li')];
    lineup.buttons.forEach((button, i) => {
        button.setAttribute('aria-pressed', 'false');
        button.addEventListener('click', () => {
            lineup.buttons.forEach((other) => other.setAttribute('aria-pressed', String(other === button)));
            games.forEach((game, n) => game.classList.toggle('out', !PICKS[i].includes(n)));
            lineup.say.textContent = `Casino ${'AB'[i]} carries ${PICKS[i].length} of the six. Check the lobby, not just the studio's website.`;
        });
    });
}

/* Slot demo: the machine only hands out pretend money. */
const demo = part('demo');
if (demo) {
    const button = demo.buttons[0];
    button.addEventListener('click', () => {
        const paid = demo.box.classList.toggle('paid');
        demo.say.textContent = paid ? "Demo credit isn't money, so there is nothing to withdraw." : 'You have 5,000 in demo credit.';
        button.textContent = paid ? 'Start again' : 'Withdraw it';
    });
}
