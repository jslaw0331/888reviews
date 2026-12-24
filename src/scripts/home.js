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

/* ---------- the glass over the advert ---------- */

const ad = document.querySelector('[data-lens]');

if (ad) {
    const claims = [...ad.querySelectorAll('button')];
    const at = { x: 0, y: 0 };
    let goal = { x: 0, y: 0 };
    let resting = 0;
    let frame = 0;
    let used = false;

    const centre = (i) => ({ x: ad.clientWidth * (i === 1 ? 0.67 : 0.33), y: (ad.clientHeight * (i + 0.5)) / 3 });
    const nearest = (p) => claims.map((_, i) => i).sort((a, b) => Math.hypot(p.x - centre(a).x, p.y - centre(a).y) - Math.hypot(p.x - centre(b).x, p.y - centre(b).y))[0];

    const put = () => {
        ad.style.setProperty('--x', `${at.x.toFixed(1)}px`);
        ad.style.setProperty('--y', `${at.y.toFixed(1)}px`);
        // The handle swings up near the bottom so it never covers the note.
        ad.style.setProperty('--tilt', `${(-30 - (90 * at.y) / ad.clientHeight).toFixed(1)}deg`);
    };
    const step = () => {
        const pull = still ? 1 : 0.16;
        at.x += (goal.x - at.x) * pull;
        at.y += (goal.y - at.y) * pull;
        put();
        frame = Math.hypot(goal.x - at.x, goal.y - at.y) > 0.3 ? requestAnimationFrame(step) : 0;
    };
    const go = (p) => {
        goal = p;
        if (!frame) frame = requestAnimationFrame(step);
    };
    const rest = (i) => {
        resting = i;
        go(centre(i));
    };
    // The glass leans towards the closest claim, so its text is easy to read.
    const follow = (event) => {
        used = true;
        const box = ad.getBoundingClientRect();
        const p = { x: event.clientX - box.left, y: event.clientY - box.top };
        const c = centre(nearest(p));
        const lean = Math.max(0, 1 - Math.hypot(p.x - c.x, p.y - c.y) / 150);
        go({ x: p.x + (c.x - p.x) * lean, y: p.y + (c.y - p.y) * Math.min(1, lean * 1.6) });
    };
    const leave = () => rest(nearest(goal));

    ad.addEventListener('pointermove', follow);
    ad.addEventListener('pointerdown', follow);
    ad.addEventListener('pointerleave', leave);
    ad.addEventListener('pointercancel', leave);
    claims.forEach((claim, i) => {
        claim.addEventListener('focus', () => claim.matches(':focus-visible') && rest(i));
        claim.addEventListener('click', () => {
            used = true;
            rest(i);
        });
    });
    new ResizeObserver(() => {
        Object.assign(at, centre(resting));
        goal = { ...at };
        put();
    }).observe(ad);

    // One pass over the three claims when the advert first comes into view.
    new IntersectionObserver((entries, watcher) => {
        if (!entries[0].isIntersecting) return;
        watcher.disconnect();
        if (still) return;
        [1, 2, 0].forEach((i, n) => setTimeout(() => !used && rest(i), 900 + n * 1300));
    }, { threshold: 0.6 }).observe(ad);
}

/* ---------- the trophy cabinet ---------- */

const cups = [...document.querySelectorAll('.cup')];

if (cups.length && matchMedia('(hover: none)').matches) {
    // No pointer to follow, so the lamp comes on for the niche in the middle of the screen.
    const lamp = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => target.classList.toggle('lit', isIntersecting)), { rootMargin: '-42% 0px -42% 0px' });
    cups.forEach((cup) => lamp.observe(cup));
} else if (cups.length && !still) {
    // The lamps are tested once, one after another, when the cabinet comes into view.
    new IntersectionObserver((entries, watcher) => {
        if (!entries[0].isIntersecting) return;
        watcher.disconnect();
        cups.forEach((cup, i) => {
            setTimeout(() => cup.classList.add('lit'), 300 + i * 130);
            setTimeout(() => cup.classList.remove('lit'), 1000 + i * 130);
        });
    }, { threshold: 0.35 }).observe(cups[0].parentElement);
}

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
        load();
    }, { rootMargin: '300px' }).observe(vault);
}
