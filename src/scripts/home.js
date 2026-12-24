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

document.querySelectorAll('.stars, .logos, .orbs__all').forEach((list) => {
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

/* ---------- the dice and the slot machine ---------- */

/** Plays a one-shot sheet, eight frames across, on an actor that shows its still picture until the sheet is ready. */
function actor(card, frames, length, first = 0) {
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

/** Runs on the button, and when a mouse arrives on the picture. One go at a time. */
function playable(card, length, run) {
    let busy = false;
    const go = () => {
        if (busy) return;
        busy = true;
        card.classList.add('on');
        run();
        setTimeout(() => {
            busy = false;
            card.classList.remove('on');
        }, still ? 0 : length);
    };
    card.querySelector('.play__go').addEventListener('click', go);
    card.querySelector('.stage').addEventListener('pointerenter', (event) => event.pointerType === 'mouse' && go());
}

const diceCard = document.querySelector('.play--dice');

if (diceCard) {
    const games = [...diceCard.querySelectorAll('[data-game]')];
    const word = diceCard.querySelector('.play__word');
    const act = actor(diceCard, 40, 2000);
    let last = -1;
    playable(diceCard, 2100, () => {
        act();
        games.forEach((game) => game.classList.remove('on'));
        let next = Math.floor(Math.random() * (last < 0 ? games.length : games.length - 1));
        if (last >= 0 && next >= last) next += 1; // never the same game twice running
        last = next;
        word.classList.remove('hit');
        if (!still) word.textContent = '';
        setTimeout(() => {
            word.textContent = games[next].textContent;
            word.classList.add('hit');
            games[next].classList.add('on');
        }, still ? 0 : 1560);
    });
}

const slotCard = document.querySelector('.play--slot');

if (slotCard) {
    const reels = [...slotCard.querySelectorAll('.reel > span')];
    const words = ['not', 'a', 'promise'];
    const act = actor(slotCard, 24, 1200);
    const face = (text) => {
        const b = document.createElement('b');
        b.textContent = text;
        if (text.length > 1) b.className = 'word';
        return b;
    };
    playable(slotCard, 2700, () => {
        act();
        reels.forEach((reel, i) => {
            const target = face(words[i]);
            target.className = 'word';
            if (still) {
                reel.replaceChildren(target);
                return;
            }
            const run = ['7', '♦', '●', '♣', '7', '♥', '♦', '●', '♣', '7', '♥', '♦'].slice(0, 7 + i * 2).map(face);
            const from = reel.lastElementChild;
            reel.replaceChildren(target, ...run, from);
            const height = 100 * (run.length + 1);
            reel.animate([{ transform: `translateY(-${height}%)` }, { transform: 'translateY(5%)', offset: 0.93 }, { transform: 'none' }], { duration: 1150 + i * 420, delay: 480, easing: 'cubic-bezier(.35, .1, .3, 1)', fill: 'backwards' }).onfinish = () => reel.replaceChildren(target);
        });
        setTimeout(() => {
            slotCard.querySelector('[role=status]').textContent = 'RTP: not a promise';
        }, still ? 0 : 2500);
    });
}

/* ---------- the live table ---------- */

const table = document.querySelector('.dealer');

if (table) {
    const cards = [...table.querySelectorAll('.deal')];
    const say = table.querySelector('[role=status]');
    const again = table.querySelector('.dealer__again');
    const first = say.textContent;
    const flick = actor(table, 24, 620);
    const up = (card) => card.getAttribute('aria-pressed') === 'true';

    const turn = (card, on = !up(card)) => {
        card.setAttribute('aria-pressed', on);
        const count = cards.filter(up).length;
        say.textContent = count === cards.length ? "That's everything we compare." : count ? `${count} of ${cards.length} turned over.` : first;
        again.hidden = count !== cards.length;
    };
    // Every card leaves Ah Ba's hand, one flick each.
    const deal = () => {
        if (still) return;
        const hand = table.querySelector('.dealer__ab').getBoundingClientRect();
        cards.forEach((card, i) => {
            const box = card.getBoundingClientRect();
            const x = hand.left + hand.width * 0.74 - box.left - box.width / 2;
            const y = hand.top + hand.height * 0.7 - box.top - box.height / 2;
            const wait = 150 + i * 330;
            setTimeout(flick, wait - 130);
            card.animate([{ transform: `translate(${x}px, ${y}px) rotate(-200deg) scale(.45)`, opacity: 0 }, { opacity: 1, offset: 0.15 }, { transform: 'none' }], { duration: 560, delay: wait, easing: 'cubic-bezier(.2, .8, .3, 1)', fill: 'backwards' });
        });
    };

    cards.forEach((card) => {
        // A mouse turns a card face up just by passing over it. A click or tap turns it either way.
        let passed = false;
        card.addEventListener('pointerenter', (event) => {
            passed = event.pointerType === 'mouse' && !up(card);
            if (passed) turn(card, true);
        });
        card.addEventListener('click', (event) => {
            if (!passed || event.detail === 0) turn(card);
            passed = false;
        });
    });
    again.addEventListener('click', () => {
        cards.forEach((card) => turn(card, false));
        cards[0].focus({ preventScroll: true });
        setTimeout(deal, still ? 0 : 420);
    });

    if (!still && table.getBoundingClientRect().top > innerHeight) {
        table.classList.add('undealt');
        new IntersectionObserver((entries, watcher) => {
            if (!entries[0].isIntersecting) return;
            watcher.disconnect();
            table.classList.remove('undealt');
            deal();
        }, { threshold: 0.3 }).observe(table.querySelector('.dealer__felt'));
    }
}

/* ---------- the bonus and the stopwatch ---------- */

const giftCard = document.querySelector('.play--gift');

if (giftCard) {
    const button = giftCard.querySelector('.play__go');
    const act = actor(giftCard, 24, 900);
    let open = false;
    let busy = false;
    const set = (next) => {
        if (busy || next === open) return;
        open = next;
        act(open ? 'hold' : 'back');
        giftCard.classList.toggle('opened', open);
        button.setAttribute('aria-pressed', open);
        button.textContent = open ? 'Close it again' : 'Open the bonus';
        busy = !still;
        setTimeout(() => {
            busy = false;
        }, 950);
    };
    button.addEventListener('click', () => set(!open));
    giftCard.querySelector('.stage').addEventListener('pointerenter', (event) => event.pointerType === 'mouse' && set(true));
}

const watchCard = document.querySelector('.play--watch');

if (watchCard) {
    const fills = [...watchCard.querySelectorAll('.parts i')];
    const say = watchCard.querySelector('[role=status]');
    const first = say.textContent;
    const act = actor(watchCard, 32, 3600);
    playable(watchCard, 3700, () => {
        act();
        if (!still) say.textContent = first;
        fills.forEach((fill, i) => {
            fill.getAnimations().forEach((old) => old.cancel());
            fill.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: still ? 1 : 1800, delay: still ? 0 : i * 1800, fill: 'both' });
        });
        setTimeout(() => {
            say.textContent = 'No dated test, no number';
        }, still ? 0 : 3600);
    });
}

/* ---------- the studio console ---------- */

const studios = document.querySelector('.studios');

if (studios) {
    const carts = [...studios.querySelectorAll('.cart')];
    const box = studios.querySelector('.console');
    const screen = studios.querySelector('.console__screen');
    const thump = actor(studios, 24, 800);
    let turn = 0;

    const line = (text, cls) => {
        const p = document.createElement('p');
        p.className = cls;
        p.textContent = text;
        return p;
    };
    const plug = async (cart) => {
        if (cart.getAttribute('aria-pressed') === 'true') return;
        turn += 1;
        const mine = turn;
        carts.forEach((other) => other.setAttribute('aria-pressed', other === cart));
        if (!still) {
            // A copy of the cartridge flies into the slot, then Ah Ba thumps the console and the picture clears.
            const from = cart.getBoundingClientRect();
            const to = box.getBoundingClientRect();
            const copy = cart.cloneNode(true);
            copy.className = 'cart cart--fly';
            copy.inert = true;
            copy.style.cssText = `left:${from.left - to.left}px;top:${from.top - to.top}px;width:${from.width}px`;
            box.append(copy);
            const x = to.left + to.width * 0.42 - from.left - from.width / 2;
            const y = to.top + to.height * 0.905 - from.top - from.height;
            const size = (to.width * 0.36) / from.width;
            screen.classList.add('noise');
            screen.replaceChildren();
            await copy.animate([
                { transform: 'none' },
                { transform: `translate(${x}px, ${y - 60}px) rotate(-6deg) scale(${size})`, offset: 0.7, easing: 'ease-in' },
                { transform: `translate(${x}px, ${y + 8}px) scale(${size}, ${size * 0.12})`, opacity: 1, offset: 0.98 },
                { transform: `translate(${x}px, ${y + 8}px) scale(${size}, ${size * 0.12})`, opacity: 0 },
            ], { duration: 620, easing: 'cubic-bezier(.4, 0, .3, 1)' }).finished;
            copy.remove();
            if (mine !== turn) return;
            thump();
            await new Promise((done) => setTimeout(done, 430));
            if (mine !== turn) return;
            box.animate([{ transform: 'none' }, { transform: 'translateY(7px) rotate(1.2deg) scale(1.01, .98)', offset: 0.25 }, { transform: 'translateY(-3px) rotate(-.6deg)', offset: 0.6 }, { transform: 'none' }], { duration: 340 });
        }
        screen.classList.remove('noise');
        screen.replaceChildren(line('Who made the game?', 'console__q'), line(cart.dataset.studio, 'console__a'), line('Is the casino trustworthy?', 'console__q'), line("The name can't tell you.", 'console__no'));
    };
    carts.forEach((cart) => {
        cart.addEventListener('click', () => plug(cart));
        // Resting on a cartridge plugs it in; just passing over it doesn't.
        let rest = 0;
        cart.addEventListener('pointerenter', (event) => {
            if (event.pointerType === 'mouse') rest = setTimeout(() => plug(cart), 160);
        });
        cart.addEventListener('pointerleave', () => clearTimeout(rest));
    });
}

/* ---------- the cash register ---------- */

const till = document.querySelector('.till');

if (till) {
    const keys = [...till.querySelectorAll('.till__key')];
    const paper = till.querySelector('.till__paper');
    const screen = till.querySelector('.till__screen');
    const tear = till.querySelector('.till__tear');
    const ring = actor(till, 24, 1100);
    const title = paper.innerHTML;
    let queue = Promise.resolve();

    const print = async (key) => {
        if (!still) {
            ring();
            await new Promise((done) => setTimeout(done, 260));
        }
        const before = paper.offsetHeight;
        const line = document.createElement('div');
        const name = document.createElement('b');
        name.textContent = key.textContent;
        line.append(name, key.dataset.check);
        paper.append(line);
        const done = paper.querySelectorAll('div').length;
        screen.textContent = done < keys.length ? `${done} of ${keys.length}` : 'Now go and check';
        tear.hidden = done < keys.length;
        // The paper feeds up out of the slot in short steps, like a real printer.
        if (!still) await paper.animate([{ transform: `translateY(${paper.offsetHeight - before}px)` }, { transform: 'none' }], { duration: 520, easing: 'steps(9)' }).finished;
    };
    const press = (key) => {
        if (key.getAttribute('aria-pressed') === 'true') return;
        key.setAttribute('aria-pressed', 'true');
        queue = queue.then(() => print(key));
    };
    keys.forEach((key) => {
        key.addEventListener('click', () => press(key));
        let rest = 0;
        key.addEventListener('pointerenter', (event) => {
            if (event.pointerType === 'mouse') rest = setTimeout(() => press(key), 160);
        });
        key.addEventListener('pointerleave', () => clearTimeout(rest));
    });
    tear.addEventListener('click', () => {
        queue = queue.then(async () => {
            if (tear.hidden) return;
            keys[0].focus({ preventScroll: true });
            tear.hidden = true;
            if (!still) {
                const feed = paper.parentElement;
                feed.classList.add('torn');
                await paper.animate([{ transform: 'none' }, { transform: 'translate(6px, -14px) rotate(5deg)', offset: 0.25 }, { transform: 'translate(70px, -190px) rotate(24deg)', opacity: 0 }], { duration: 620, easing: 'ease-in' }).finished;
                feed.classList.remove('torn');
            }
            paper.innerHTML = title;
            screen.textContent = 'Open the cashier';
            keys.forEach((key) => key.setAttribute('aria-pressed', 'false'));
        });
    });
}

/* ---------- the casino bubbles ---------- */

const orbs = document.querySelector('.orbs');

if (orbs) {
    // A name in the text and its bubble light up together, and either one opens the same summary.
    const pairs = [...orbs.querySelectorAll('[data-orb]')].map((name) => ({ name, orb: orbs.querySelector(`.orb[data-casino="${name.dataset.orb}"]`) }));
    pairs.forEach(({ name, orb }) => {
        const light = (on) => {
            name.classList.toggle('lit', on);
            orb.classList.toggle('lit', on);
            orbs.classList.toggle('finding', on && name.matches(':hover'));
        };
        [name, orb].forEach((el) => {
            el.addEventListener('pointerenter', (event) => event.pointerType === 'mouse' && light(true));
            el.addEventListener('pointerleave', () => light(false));
        });
        orb.addEventListener('focus', () => light(true));
        orb.addEventListener('blur', () => light(false));
        name.addEventListener('click', (event) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey) return;
            event.preventDefault();
            orb.click();
        });
    });
}

if (orbs && !still) {
    const box = orbs.querySelector('.orbs__ab');
    // His frames run from looking left to looking right, so he can follow the pointer.
    const diver = actor(orbs, 24, 0, 6);
    const all = [...orbs.querySelectorAll('.orb')].map((el) => ({ el, x: 0, y: 0, s: 1, vx: 0, vy: 0, vs: 0 }));
    let mouse = null;
    let running = false;

    // Bubbles near the pointer swell and nudge their neighbours aside, then spring back.
    const tick = () => {
        let moving = false;
        const from = orbs.getBoundingClientRect();
        all.forEach((o) => {
            const li = o.el.parentElement;
            const size = li.offsetWidth;
            let x = 0;
            let y = 0;
            let s = 1;
            if (mouse) {
                const dx = li.offsetLeft + size / 2 - (mouse.x - from.left);
                const dy = li.offsetTop + size / 2 - (mouse.y - from.top);
                const far = Math.hypot(dx, dy) || 1;
                const near = Math.min(1, far / (size * 2));
                const push = Math.sin(near * Math.PI) * size * 0.12;
                x = (dx / far) * push;
                y = (dy / far) * push;
                s = 1 + 0.24 * (1 - near) ** 1.5;
            }
            o.vx = (o.vx + (x - o.x) * 0.12) * 0.74;
            o.vy = (o.vy + (y - o.y) * 0.12) * 0.74;
            o.vs = (o.vs + (s - o.s) * 0.12) * 0.74;
            o.x += o.vx;
            o.y += o.vy;
            o.s += o.vs;
            if (Math.abs(o.vx) + Math.abs(o.vy) + Math.abs(o.vs) * 60 > 0.03) moving = true;
            o.el.style.transform = `translate(${o.x.toFixed(2)}px, ${o.y.toFixed(2)}px) scale(${o.s.toFixed(3)})`;
        });
        if (moving) requestAnimationFrame(tick);
        else running = false;
    };
    const wake = () => {
        if (running) return;
        running = true;
        requestAnimationFrame(tick);
    };
    orbs.addEventListener('pointermove', (event) => {
        if (event.pointerType !== 'mouse') return;
        mouse = { x: event.clientX, y: event.clientY };
        const at = box.getBoundingClientRect();
        diver.show(Math.round(Math.max(0, Math.min(1, (event.clientX - at.left - at.width / 2) / (at.width * 0.9) + 0.5)) * 23));
        wake();
    });
    orbs.addEventListener('pointerleave', () => {
        mouse = null;
        wake();
    });
    all.forEach(({ el }) => {
        el.addEventListener('click', (event) => {
            if (event.metaKey || event.ctrlKey || event.shiftKey) return;
            const li = el.parentElement;
            for (let i = 0; i < 9; i += 1) {
                const drop = document.createElement('i');
                li.append(drop);
                const turn = (i / 9) * Math.PI * 2;
                const reach = li.offsetWidth * (0.7 + Math.random() * 0.3);
                drop.animate([{ transform: 'scale(1)', opacity: 1 }, { transform: `translate(${Math.cos(turn) * reach}px, ${Math.sin(turn) * reach}px) scale(.3)`, opacity: 0 }], { duration: 480, easing: 'cubic-bezier(.1, .7, .4, 1)' }).onfinish = () => drop.remove();
            }
            // Popped, then blown again.
            el.animate([{ opacity: 1, scale: 1 }, { opacity: 0, scale: 1.35, offset: 0.16 }, { opacity: 0, scale: 0.1, offset: 0.6 }, { opacity: 1, scale: 1.12, offset: 0.86 }, { opacity: 1, scale: 1 }], { duration: 1100 });
        });
    });
}
