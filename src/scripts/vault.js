import { awake } from './awake.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- the checklist vault ---------- */

const vault = document.querySelector('.vault');

if (vault) {
    const ticks = [...vault.querySelectorAll('input')];
    const door = vault.querySelector('.vault__door');
    const say = vault.querySelector('.vault__say');
    const first = say.textContent;
    const OPEN = 39;
    let shown = 0;
    let timer = 0;

    // The sheet holds 40 frames, 8 across and 5 down: five frames for each lock, then the door swinging open.
    const draw = () => {
        door.style.backgroundPosition = `${((shown % 8) / 7) * 100}% ${(Math.floor(shown / 8) / 4) * 100}%`;
        vault.classList.toggle('unlocked', shown > 31);
    };
    const load = async () => {
        const sheet = new Image();
        sheet.src = door.firstElementChild.src.replace('.webp', '-move.webp');
        try {
            await sheet.decode();
        } catch {
            return; // the closed door stays; the ticks still work
        }
        door.style.backgroundImage = `url(${sheet.src})`;
        door.replaceChildren();
        move();
    };
    const move = () => {
        const count = ticks.filter((tick) => tick.checked).length;
        const goal = count === 5 ? OPEN : count * 5;
        say.textContent = count === 5 ? 'All five done. Ah Ba is out!' : count ? `${count} of 5 locks open.` : first;
        clearInterval(timer);
        if (door.firstElementChild) return;
        if (still) shown = goal;
        draw();
        timer = setInterval(() => {
            if (shown === goal) {
                clearInterval(timer);
                return;
            }
            shown += Math.sign(goal - shown);
            draw();
        }, 60);
    };
    ticks.forEach((tick) => tick.addEventListener('change', move));
    new IntersectionObserver((entries, watcher) => {
        if (!entries[0].isIntersecting) return;
        watcher.disconnect();
        awake.then(load);
    }, { rootMargin: '300px' }).observe(vault);
}
