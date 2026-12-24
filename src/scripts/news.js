import { onTouch } from './actor.js';

/* Ah Ba reads the news and points at the globe, whenever he is pointed at or tapped. */
onTouch('.hero__art--act', 48, 5200);

const FIRST = 8; // headlines before the list folds
const room = document.querySelector('.newsroom');

if (room) {
    const items = [...room.querySelectorAll('.item')];
    const topics = room.querySelector('.newsroom__topics');
    const more = room.querySelector('.newsroom__all');
    const tv = room.querySelector('.tv');
    const link = tv.querySelector('.tv__link');
    const wide = matchMedia('(min-width: 861px)');
    let on = null;
    let topic = '';
    let all = false;

    /* The television shows the picked headline; on small screens the headline itself opens. */
    const tune = (item) => {
        if (item === on) return;
        const first = !on;
        on = item;
        items.forEach((other) => other.classList.toggle('on', other === item));
        const story = item.querySelector('a');
        link.href = story.href;
        link.replaceChildren(...[...story.children].map((part) => part.cloneNode(true)));
        link.querySelector('img').loading = 'eager';
        const topicName = topics.querySelector(`[data-topic="${item.dataset.topic}"]`).firstChild.textContent.trim();
        link.querySelector('.item__meta').firstElementChild.textContent = topicName;
        tv.classList.remove('flick');
        void tv.offsetWidth; // restarts the flicker
        if (!first) tv.classList.add('flick');
    };
    const matching = () => items.filter((item) => !topic || item.dataset.topic === topic);
    const list = () => {
        const fits = matching();
        const shown = all ? fits : fits.slice(0, FIRST);
        items.forEach((item) => (item.hidden = !shown.includes(item)));
        more.hidden = fits.length <= FIRST;
        more.textContent = all ? 'Show fewer' : `Show ${fits.length - FIRST} more headlines`;
        more.setAttribute('aria-expanded', String(all));
        if (wide.matches && !shown.includes(on)) tune(shown[0]);
    };

    topics.addEventListener('click', (event) => {
        const button = event.target.closest('button');
        if (!button) return;
        topic = button.dataset.topic;
        all = false;
        topics.querySelectorAll('button').forEach((other) => other.setAttribute('aria-pressed', String(other === button)));
        list();
    });
    more.addEventListener('click', () => {
        all = !all;
        list();
        if (all) matching()[FIRST].querySelector('a').focus({ preventScroll: true });
        else room.scrollIntoView();
    });
    tv.querySelector('button').addEventListener('click', () => {
        const fits = items.filter((item) => !item.hidden);
        tune(fits[(fits.indexOf(on) + 1) % fits.length]);
    });

    let finger = false;
    items.forEach((item) => {
        item.addEventListener('pointerenter', (event) => event.pointerType === 'mouse' && wide.matches && tune(item));
        item.addEventListener('pointerdown', (event) => (finger = event.pointerType !== 'mouse'));
        item.addEventListener('focusin', () => !finger && tune(item));
        // The first tap picks a headline, the second one opens the story. A mouse on a small window works the same way.
        item.addEventListener('click', (event) => {
            const keyboard = event.detail === 0;
            if (item === on && item.dataset.ready) return;
            if (!finger && (wide.matches || keyboard)) return;
            event.preventDefault();
            items.forEach((other) => delete other.dataset.ready);
            item.dataset.ready = 'yes';
            tune(item);
        });
    });

    room.classList.add('live');
    topics.hidden = false;
    tv.hidden = false;
    list();
    wide.addEventListener('change', list);
}
