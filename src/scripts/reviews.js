import { actor } from './actor.js';
import { openPop } from './pop.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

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

/* The filing cabinet shows one view at a time: a drawer by letter, or every casino with one licence status. */
const cabinet = document.querySelector('.drawer');

if (cabinet) {
    const STEP = 15; // folders shown before "Show more"
    const $ = (query) => cabinet.querySelector(query);
    const files = [...cabinet.querySelectorAll('.file')];
    const picks = [...cabinet.querySelectorAll('[data-drawer], [data-tab]')];
    const list = $('.drawer__files');
    const mascot = $('.drawer__ab');
    const more = $('.drawer__more');
    const dock = $('.dock');
    const glide = $('.dock__glide');
    let pick = picks[0];
    let limit = STEP;

    const matches = () => {
        const { drawer, tab } = pick.dataset;
        return files.filter((file) => (drawer ? file.dataset.in === drawer : tab === 'all' || file.dataset.status === tab));
    };
    // Ah Ba stands in the gap at the end of the last row, when there is one.
    const seat = () => {
        mascot.hidden = false;
        const last = files.findLast((file) => !file.hasAttribute('data-off'));
        mascot.hidden = !last || mascot.offsetTop > last.offsetTop + 10;
        if (last) mascot.style.setProperty('--room', `${list.clientWidth - last.offsetLeft + list.offsetLeft - last.offsetWidth}px`);
    };
    const slide = () => {
        const on = pick.dataset.tab ? pick : null;
        glide.style.opacity = on ? 1 : 0;
        if (!on) return;
        glide.classList.toggle('right', on.offsetLeft > glide.offsetLeft);
        glide.classList.toggle('left', on.offsetLeft < glide.offsetLeft);
        glide.style.left = `${on.offsetLeft}px`;
        glide.style.right = `${on.parentElement.offsetWidth - on.offsetLeft - on.offsetWidth}px`;
    };
    const show = () => {
        const found = matches();
        const seen = new Set(pick.dataset.drawer ? found : found.slice(0, limit));
        const fresh = [];
        files.forEach((file) => {
            if (seen.has(file) && file.hasAttribute('data-off')) fresh.push(file);
            file.toggleAttribute('data-off', !seen.has(file));
        });
        more.hidden = seen.size === found.length;
        more.textContent = `Show ${Math.min(STEP, found.length - seen.size)} more`;
        const { label } = pick.dataset;
        $('.drawer__say').textContent = `Showing ${seen.size} of ${seen.size === found.length ? files.length : found.length}: ${label}`;
        $('.drawer__front p').textContent = label;
        seat();
        return fresh;
    };
    // New folders come up from behind the drawer's front.
    const rise = (group) => {
        if (still) return;
        const front = $('.drawer__front').getBoundingClientRect().top;
        group.forEach((file, i) => {
            const drop = Math.min(front - file.getBoundingClientRect().top, 420);
            file.animate([{ transform: `translateY(${drop}px)`, opacity: 0 }, { opacity: 1, offset: 0.25 }, { transform: 'none' }], { duration: 520, delay: i * 22, easing: 'cubic-bezier(.2, 1.15, .35, 1)', fill: 'backwards' });
        });
        if (!mascot.hidden) mascot.firstElementChild.animate([{ transform: 'translateY(100%)' }, { transform: 'none' }], { duration: 620, delay: 260, easing: 'cubic-bezier(.2, 1.4, .4, 1)', fill: 'backwards' });
    };

    picks.forEach((button) => {
        button.addEventListener('click', () => {
            if (button === pick) return;
            pick = button;
            limit = STEP;
            picks.forEach((b) => b.setAttribute('aria-pressed', String(b === pick)));
            slide();
            if (pick.dataset.tab) dock.scrollTo({ left: pick.offsetLeft - (dock.clientWidth - pick.offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' });
            show();
            rise(files.filter((file) => !file.hasAttribute('data-off')));
        });
    });
    more.addEventListener('click', () => {
        limit += STEP;
        const fresh = show();
        rise(fresh);
        fresh[0]?.querySelector('.file__look').focus({ preventScroll: true });
    });
    list.addEventListener('click', (event) => {
        const look = event.target.closest('.file__look');
        if (look) openPop(look.dataset.casino, look);
    });
    new ResizeObserver(() => {
        seat();
        slide();
    }).observe(list);
}
