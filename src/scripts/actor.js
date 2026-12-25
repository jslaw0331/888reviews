import { awake, canHover } from './awake.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Plays a one-shot sheet, eight frames across, on an actor that shows its still picture until the sheet is ready.
 *  The sheet is fetched when the actor comes near, or with `onDemand` only when play.load() is called. */
export function actor(card, frames, length, first = 0, onDemand = false) {
    const el = card.querySelector('.play__act');
    const rows = frames / 8;
    let ready = false;
    let loading;
    const load = () => (loading ??= fetchSheet());
    const fetchSheet = async () => {
        if (still) return;
        const sheet = new Image();
        sheet.src = el.firstElementChild.src.replace('.webp', '-move.webp');
        try {
            await sheet.decode();
        } catch {
            return; // the still picture stays
        }
        el.style.backgroundImage = `url(${sheet.src})`;
        el.style.backgroundSize = `800% ${rows * 100}%`;
        el.replaceChildren();
        ready = true;
        if (first) show(first);
    };
    if (!onDemand) {
        new IntersectionObserver((entries, watcher) => {
            if (!entries[0].isIntersecting) return;
            watcher.disconnect();
            awake.then(load);
        }, { rootMargin: '300px' }).observe(card);
    }
    const show = (f) => {
        if (ready) el.style.backgroundPosition = `${((f % 8) / 7) * 100}% ${(Math.floor(f / 8) / (rows - 1)) * 100}%`;
    };
    // Ends on the first frame again, unless it should hold the last one or run back from it.
    const play = (way = 'loop') => {
        if (!ready) return;
        const start = performance.now();
        const step = (now) => {
            const n = Math.max(0, Math.floor(((now - start) / length) * frames));
            const at = Math.min(n, frames - 1);
            show(way === 'back' ? frames - 1 - at : way === 'hold' || n < frames ? at : 0);
            if (n < frames) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    };
    play.show = show;
    play.load = load;
    return play;
}

/** Plays an actor's one-shot sheet whenever it is pointed at or tapped, never on top of itself.
 *  Touch screens fetch the sheet on the first tap, so nobody pays for a trick they never see. */
export function onTouch(query, frames, length) {
    const art = document.querySelector(query);
    if (!art) return;
    const play = actor(art, frames, length, 0, !canHover);
    let busy = false;
    const go = async () => {
        if (busy) return;
        busy = true;
        await play.load();
        play();
        setTimeout(() => (busy = false), length);
    };
    art.addEventListener('pointerenter', (event) => event.pointerType === 'mouse' && go());
    art.addEventListener('click', go);
}
