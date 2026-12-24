import '../styles/mascot.css';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const host = document.getElementById('aba-host');

/* ---------- casino popup ---------- */

function startOf(pop, from) {
    const a = from?.getBoundingClientRect();
    const b = pop.getBoundingClientRect();
    if (!a?.width) return 'translateY(40px) scale(.94)';
    const x = a.left + a.width / 2 - (b.left + b.width / 2);
    const y = a.top + a.height / 2 - (b.top + b.height / 2);
    return `translate(${x}px, ${y}px) scale(${a.width / b.width}, ${a.height / b.height}) rotate(-4deg)`;
}

let opener = null;
function openPop(slug, from) {
    const pop = document.querySelector(`[data-pop="${slug}"]`);
    if (!pop || pop.open) return;
    opener = from;
    pop.showModal();
    document.documentElement.classList.add('locked');
    pop.querySelector('.pop__scroll').scrollTop = 0;
    if (still) return;
    pop.animate([{ transform: startOf(pop, from), opacity: 0.2, borderRadius: '90px' }, { opacity: 1, offset: 0.35 }, { transform: 'none', opacity: 1 }], {
        duration: 620,
        easing: 'cubic-bezier(.2, 1.25, .35, 1)',
    });
    pop.querySelectorAll('.pop__logo, .pop__head > *, .pop__intro, .facts > div').forEach((el, i) => {
        el.animate([{ opacity: 0, transform: 'translateY(18px) scale(.9)' }, { opacity: 1, transform: 'none' }], {
            duration: 420,
            delay: 170 + i * 45,
            easing: 'cubic-bezier(.2, 1.5, .4, 1)',
            fill: 'backwards',
        });
    });
}

function closePop(pop) {
    if (still) return pop.close();
    const out = pop.animate([{ transform: 'none', opacity: 1 }, { transform: startOf(pop, opener), opacity: 0 }], { duration: 260, easing: 'cubic-bezier(.5, 0, .8, .4)' });
    out.onfinish = () => pop.close();
    return undefined;
}

document.querySelectorAll('[data-pop]').forEach((pop) => {
    pop.addEventListener('click', (event) => {
        if (event.target === pop || event.target.closest('[data-close]')) closePop(pop);
    });
    pop.addEventListener('cancel', (event) => {
        event.preventDefault();
        closePop(pop);
    });
    pop.addEventListener('close', () => {
        document.documentElement.classList.remove('locked');
        (opener?.querySelector?.('button') ?? opener)?.focus({ preventScroll: true });
    });
});

/* ---------- Ah Ba ---------- */

if (host) {
    const links = [...host.querySelectorAll('[data-casino]')];
    links.forEach((link) => {
        link.addEventListener('click', (event) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey) return;
            event.preventDefault();
            openPop(link.dataset.casino, link);
        });
    });
    const files = links.map((link, i) => {
        const img = link.querySelector('img');
        const name = img ? img.alt : link.textContent.trim();
        const face = img ? `<img src="${img.getAttribute('src')}" alt="" draggable="false">` : `<b${name.length > 9 ? ' class="long"' : ''}>${name}</b>`;
        return { name, face, open: () => openPop(link.dataset.casino, host.querySelector(`.f${i}`)) };
    });
    const wake = () => {
        const script = document.createElement('script');
        script.src = '/assets/js/aba-mascot.js?v=1';
        script.onload = () => {
            window.mountAba(host, files);
            host.classList.add('awake');
            const wait = host.querySelector('.aba-wait');
            setTimeout(() => wait?.remove(), still ? 0 : 500);
        };
        document.head.append(script);
    };
    if (document.readyState === 'complete') wake();
    else addEventListener('load', wake, { once: true });
}

/* ---------- licence filter ---------- */

const tiles = [...document.querySelectorAll('.logos > li')];
const buttons = [...document.querySelectorAll('[data-filter]')];

document.querySelectorAll('.stars, .logos').forEach((list) => {
    list.addEventListener('click', (event) => {
        const link = event.target.closest('[data-casino]');
        if (!link || event.metaKey || event.ctrlKey || event.shiftKey) return;
        event.preventDefault();
        openPop(link.dataset.casino, link);
    });
});

// The gold marker stretches towards the picked filter, then settles on it.
const glide = document.querySelector('.dock__glide');
function moveGlide() {
    const on = buttons.find((b) => b.getAttribute('aria-pressed') === 'true');
    if (!glide || !on) return;
    const left = on.offsetLeft;
    glide.classList.toggle('right', left > glide.offsetLeft);
    glide.classList.toggle('left', left < glide.offsetLeft);
    glide.style.left = `${left}px`;
    glide.style.right = `${on.parentElement.offsetWidth - left - on.offsetWidth}px`;
}
if (glide) new ResizeObserver(moveGlide).observe(glide.parentElement);

buttons.forEach((button) => {
    button.addEventListener('click', () => {
        // Logos still waiting for their scroll entrance must not stay invisible.
        tiles.forEach((tile) => tile.removeAttribute('style'));
        const before = new Map(tiles.map((tile) => [tile, tile.hidden ? null : tile.getBoundingClientRect()]));
        buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
        moveGlide();
        const dock = button.closest('.dock');
        dock.scrollTo({ left: button.offsetLeft - (dock.clientWidth - button.offsetWidth) / 2, behavior: still ? 'auto' : 'smooth' });
        tiles.forEach((tile) => {
            tile.hidden = button.dataset.filter !== 'all' && tile.dataset.status !== button.dataset.filter;
        });
        if (still) return;
        dispatchEvent(new CustomEvent('page-height'));
        tiles.filter((tile) => !tile.hidden).forEach((tile, i) => {
            const was = before.get(tile);
            const now = tile.getBoundingClientRect();
            const from = was ? { transform: `translate(${was.left - now.left}px, ${was.top - now.top}px)` } : { opacity: 0, transform: 'scale(.7)' };
            tile.animate([from, { opacity: 1, transform: 'none' }], { duration: 460, delay: was ? 0 : i * 14, easing: 'cubic-bezier(.2, 1, .3, 1)', fill: 'backwards' });
        });
    });
});

/* ---------- what do you want to check? ---------- */

const asks = [...document.querySelectorAll('[data-ask]')];
const askGlide = document.querySelector('.asks__glide');
const sea = document.querySelector('.port__sea');
let asked = asks.find((ask) => ask.classList.contains('on'));

function placeAsk() {
    askGlide.style.transform = `translateY(${asked.parentElement.offsetTop}px)`;
    askGlide.style.height = `${asked.offsetHeight}px`;
}

function burst() {
    for (let i = 0; i < 11; i += 1) {
        const bubble = document.createElement('i');
        const size = 6 + Math.random() * 20;
        Object.assign(bubble.style, { width: `${size}px`, height: `${size}px`, left: `${10 + Math.random() * 78}%` });
        sea.append(bubble);
        bubble.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${Math.random() * 50 - 25}px, -${sea.offsetHeight * (0.6 + Math.random() * 0.5)}px)`, opacity: 0 }], {
            duration: 900 + Math.random() * 900,
            delay: Math.random() * 200,
            easing: 'cubic-bezier(.3, .5, .5, 1)',
            fill: 'both',
        }).onfinish = () => bubble.remove();
    }
}

function answer(ask) {
    if (ask === asked) return;
    const id = ask.dataset.ask;
    const down = asks.indexOf(ask) > asks.indexOf(asked);
    asked = ask;
    asks.forEach((a) => a.classList.toggle('on', a === ask));
    placeAsk();
    document.querySelectorAll('[data-pose], [data-say]').forEach((el) => el.classList.toggle('on', (el.dataset.pose || el.dataset.say) === id));
    if (still) return;
    const turn = down ? 14 : -14;
    document.querySelector('[data-pose].on img').animate([{ transform: `translateY(70%) rotate(${turn}deg) scale(.7)` }, { transform: `translateY(-7%) rotate(${turn / -4}deg) scale(1.04)`, offset: 0.55 }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.2, .8, .3, 1)' });
    document.querySelector('.say').animate([{ transform: 'scale(.93)' }, { transform: 'scale(1.02)', offset: 0.5 }, { transform: 'none' }], { duration: 420, delay: 90, easing: 'ease-out' });
    burst();
}

if (asked) {
    new ResizeObserver(placeAsk).observe(askGlide.parentElement);
    asks.forEach((ask) => {
        ask.addEventListener('pointerenter', (event) => event.pointerType === 'mouse' && answer(ask));
        ask.addEventListener('focus', () => ask.matches(':focus-visible') && answer(ask));
        // On touch the first tap shows the answer; the button in it, or a second tap, opens the page.
        let touch = false;
        ask.addEventListener('pointerdown', (event) => {
            touch = event.pointerType !== 'mouse' && ask !== asked;
        });
        ask.addEventListener('click', (event) => {
            if (!touch) return;
            event.preventDefault();
            touch = false;
            answer(ask);
        });
    });
}
