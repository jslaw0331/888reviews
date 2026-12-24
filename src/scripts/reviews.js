import { actor } from './actor.js';

/* Ah Ba pulls a file out of his drawer, and the king does his trick, whenever they are pointed at or tapped. */
for (const [query, frames, length] of [
    ['.hero__art--act', 48, 3200],
    ['.king__show', 48, 3200],
]) {
    const art = document.querySelector(query);
    if (!art) continue;
    const play = actor(art, frames, length);
    let busy = false;
    const go = () => {
        if (busy) return;
        busy = true;
        play();
        setTimeout(() => (busy = false), length);
    };
    art.addEventListener('pointerenter', (event) => event.pointerType === 'mouse' && go());
    art.addEventListener('click', go);
}
