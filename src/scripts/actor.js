const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Plays a one-shot sheet, eight frames across, on an actor that shows its still picture until the sheet is ready. */
export function actor(card, frames, length, first = 0) {
    const el = card.querySelector('.play__act');
    const rows = frames / 8;
    let ready = false;
    new IntersectionObserver(async (entries, watcher) => {
        if (!entries[0].isIntersecting || still) return;
        watcher.disconnect();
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
    }, { rootMargin: '300px' }).observe(card);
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
    return play;
}
