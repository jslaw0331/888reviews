import { onTouch } from './actor.js';
import './purse.js';
import './sources.js';

/* The hero of each page plays when it is pointed at or tapped. */
onTouch('.hero__art--act', 48, 3600);

/* The practice cashier: what the page says to do next for each answer. */
const NEXT = {
    label: ['The older name. It may still show, so go by what the cashier says.', 'The newer name. PayNet has been moving online banking checkouts to it.', 'Labels differ. Go by what the cashier shows, not by the logo on the page.'],
    listed: ['Good. Now check the limits and any fee before you pay.', "Stop there. A logo isn't proof that it works for your account."],
};
document.querySelectorAll('[data-cashier]').forEach((screen) => {
    const picks = [...screen.querySelectorAll('button')];
    picks.forEach((button, i) => button.addEventListener('click', () => {
        picks.forEach((other) => other.setAttribute('aria-pressed', String(other === button)));
        screen.querySelector('p').textContent = NEXT[screen.dataset.cashier][i];
    }));
});

/* Crypto: the coin goes into the pipe that is picked. Only one of the two leads to the casino's address. */
const wires = document.querySelector('.wires');
if (wires) {
    const say = wires.querySelector('.wires__say');
    const again = wires.querySelector('.wires__again');
    const pipes = [...wires.querySelectorAll('.wires__pipe')];
    let goal = 0;
    let timer;
    pipes.forEach((pipe, i) => pipe.addEventListener('click', () => {
        clearTimeout(timer);
        const right = i === goal;
        wires.dataset.sent = 'ab'[i];
        wires.dataset.result = '';
        pipes.forEach((other) => (other.disabled = true));
        timer = setTimeout(() => {
            wires.dataset.result = right ? 'right' : 'wrong';
            say.textContent = right ? 'Same network. Next, check what the coin is worth in MYR when it arrives.' : 'Wrong network. That coin may be hard or impossible to recover.';
            again.hidden = false;
            again.focus({ preventScroll: true });
        }, 900);
    }));
    again.addEventListener('click', () => {
        goal = 1 - goal;
        delete wires.dataset.sent;
        delete wires.dataset.result;
        pipes.forEach((pipe) => (pipe.disabled = false));
        again.hidden = true;
        say.textContent = `The casino's address is on network ${'AB'[goal]}. Which network do you send on?`;
        pipes[0].focus({ preventScroll: true });
    });
}

/* Fast withdrawal: the casino's clock runs until it approves, then the payment provider's clock runs until the money arrives. */
const clocks = document.querySelector('.clocks__show');
if (clocks) {
    const button = clocks.querySelector('button');
    const say = clocks.querySelector('.clocks__say');
    const faces = [...clocks.querySelectorAll('.clock')];
    const lines = [...document.querySelectorAll('.clocks ol li')];
    const times = [0, 0];
    let step = 0;
    let since = 0;
    const draw = (i) => {
        faces[i].style.setProperty('--turn', `${times[i] * 36}deg`);
        faces[i].querySelector('span').textContent = `${times[i].toFixed(1)} s`;
    };
    const run = (now) => {
        if (step !== 1 && step !== 2) return;
        times[step - 1] = Math.max(0, (now - since) / 1000);
        draw(step - 1);
        requestAnimationFrame(run);
    };
    const STEPS = [
        ['Request a withdrawal', 'Practice run. Time both clocks yourself.', []],
        ['Casino approves it', "The casino's clock is running.", [0, 1, 2]],
        ['Money arrives', "Approved. Now the payment provider's clock is running.", [0, 1, 2]],
        ['Start again', '', [0, 1, 2, 3]],
    ];
    button.addEventListener('click', () => {
        const now = performance.now();
        if (step === 1 || step === 2) {
            times[step - 1] = (now - since) / 1000;
            draw(step - 1);
        }
        step = (step + 1) % 4;
        since = now;
        if (step === 0) {
            times.fill(0);
            [0, 1].forEach(draw);
        }
        const [label, words, done] = STEPS[step];
        button.textContent = label;
        say.textContent = step === 3 ? `Casino ${times[0].toFixed(1)} s, provider ${times[1].toFixed(1)} s. A real test keeps evidence too.` : words;
        faces.forEach((face, i) => face.classList.toggle('on', step === i + 1));
        lines.forEach((li, i) => li.classList.toggle('done', done.includes(i)));
        if (step === 1 || step === 2) requestAnimationFrame(run);
    });
}

/* Touch 'n Go: a ticked step opens its gate, and the car stops at the first one that is still shut. */
const gates = document.querySelector('.gates');
if (gates) {
    const ticks = [...gates.querySelectorAll('input')];
    const bars = gates.querySelectorAll('.gate');
    ticks.forEach((tick) => tick.addEventListener('change', () => {
        ticks.forEach((one, i) => bars[i].classList.toggle('open', one.checked));
        const shut = ticks.findIndex((one) => !one.checked);
        gates.style.setProperty('--at', shut < 0 ? 3 : shut);
        gates.querySelector('.gates__say').textContent = shut < 0 ? 'All three checked.' : ticks.some((one) => one.checked) ? `Next is step ${shut + 1}.` : 'Tick a step to open its gate.';
    }));
}

/* The licence badge turns over. */
document.querySelectorAll('.badge__card').forEach((card) => card.addEventListener('click', () => card.setAttribute('aria-pressed', String(card.getAttribute('aria-pressed') !== 'true'))));
