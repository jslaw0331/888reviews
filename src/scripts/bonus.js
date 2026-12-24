import { actor } from './actor.js';

/* Ah Ba in the hero gets wrapped in the terms whenever he is pointed at or tapped. */
const act = document.querySelector('.hero__art--act');

if (act) {
    const LENGTH = 3400;
    const play = actor(act, 48, LENGTH);
    let busy = false;
    const wrap = () => {
        if (busy) return;
        busy = true;
        play();
        setTimeout(() => (busy = false), LENGTH);
    };
    act.addEventListener('pointerenter', (event) => event.pointerType === 'mouse' && wrap());
    act.addEventListener('click', wrap);
}

/* The stamp card counts its stamps. */
const card = document.querySelector('.stamps');

if (card) {
    const ticks = [...card.querySelectorAll('input')];
    const say = card.querySelector('.stamps__say');
    const first = say.textContent;
    card.addEventListener('change', () => {
        const count = ticks.filter((tick) => tick.checked).length;
        say.textContent = count === 5 ? 'All five stamped.' : count ? `${count} of 5 stamped.` : first;
    });
}

/* Ah Ba runs the wagering in his wheel: one lamp a lap, while the bets and the expected loss add up. */
const wheel = document.querySelector('.laps');

if (wheel) {
    const LAP = 210; // ms
    const FRAMES = 24;
    const bonus = Number(wheel.dataset.bonus);
    const edge = Number(wheel.dataset.edge) / 100;
    const spent = Math.round(1 / edge);
    const $ = (query) => wheel.querySelector(query);
    const art = $('.laps__wheel');
    const act = actor(art, FRAMES, 0);
    const lamps = [...wheel.querySelectorAll('circle')];
    const marks = [...wheel.querySelectorAll('mark')];
    const range = $('input');
    const go = $('[data-run]');
    const say = $('.laps__say');
    const [first, label] = [say.textContent, go.textContent];
    const money = (sum) => `RM${Math.round(sum).toLocaleString('en')}`;
    let at = 0; // laps run, with the part of the lap under way
    let running = 0;

    const show = (laps) => {
        at = laps;
        const whole = Math.floor(laps + 0.001);
        // his stride repeats every 3.5 laps, so the whole run ends where it began
        act.show(Math.floor((laps / 3.5) * FRAMES + 0.01) % FRAMES);
        range.value = whole;
        range.setAttribute('aria-valuetext', `${whole} of 35 laps`);
        $('.laps__track').style.setProperty('--at', laps / 35);
        lamps.forEach((lamp, i) => lamp.classList.toggle('on', i < whole));
        $('[data-laps]').textContent = whole;
        $('[data-bets]').textContent = money(whole * bonus);
        $('[data-loss]').textContent = money(whole * bonus * edge);
        wheel.classList.toggle('spent', whole >= spent);
        marks.forEach((mark) => mark.classList.toggle('on', whole === 35));
        const words =
            whole === 35
                ? `All 35 laps done. The expected loss is ${money(35 * bonus * edge - bonus)} more than the bonus.`
                : whole >= spent
                  ? `The expected loss has now used up the whole ${money(bonus)} bonus.`
                  : first;
        if (say.textContent !== words) say.textContent = words;
    };
    const stop = () => {
        cancelAnimationFrame(running);
        running = 0;
        go.textContent = at >= 35 ? 'Run them again' : at ? 'Keep running' : label;
    };
    const run = () => {
        if (at >= 35) at = 0;
        if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
            show(35);
            return stop();
        }
        const start = performance.now() - at * LAP;
        const step = (now) => {
            show(Math.min(35, Math.max(0, (now - start) / LAP)));
            if (at < 35) running = requestAnimationFrame(step);
            else stop();
        };
        running = requestAnimationFrame(step);
        go.textContent = 'Stop';
    };
    go.addEventListener('click', () => (running ? stop() : run()));
    art.addEventListener('pointerenter', (event) => event.pointerType === 'mouse' && !running && run());
    art.addEventListener('click', () => !running && run());
    range.addEventListener('input', () => {
        const laps = Number(range.value);
        stop();
        show(laps);
        stop();
    });
}
