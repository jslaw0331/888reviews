import { actor } from './actor.js';

/* The practice round: every step sets the table to one moment of the same hand. A line holds both totals and what has just happened. */
export function followRound(lines) {
    const room = document.querySelector('.round__room');
    if (!room) return;
    const show = room.querySelector('.round__show');
    const steps = [...room.querySelectorAll('ol button')];
    const say = room.querySelector('[role=status]');
    const go = room.querySelector('.btn');
    const [dealer, you] = room.querySelectorAll('.round__sum b');
    const wave = actor(room.querySelector('.round__ab'), 24, 900);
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
