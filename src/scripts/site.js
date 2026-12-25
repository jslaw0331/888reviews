import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { awake, canHover } from './awake.js';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- header ---------- */

const bar = document.querySelector('[data-bar]');
const menu = document.querySelector('[data-menu]');
const nav = document.getElementById('site-nav');
menu?.addEventListener('click', () => {
    const open = menu.getAttribute('aria-expanded') !== 'true';
    menu.setAttribute('aria-expanded', String(open));
    bar.classList.toggle('open', open);
});
document.addEventListener('click', (event) => {
    if (!event.target.closest('.drop')) nav?.querySelectorAll('.drop[open]').forEach((d) => d.removeAttribute('open'));
});
document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const drop = nav?.querySelector('.drop[open]');
    if (drop) {
        drop.removeAttribute('open');
        drop.querySelector('summary').focus();
    } else if (bar?.classList.contains('open')) menu.click();
});
let last = 0;
const onScroll = () => {
    const y = scrollY;
    bar.classList.toggle('low', y > 60);
    if (Math.abs(y - last) > 8) {
        bar.classList.toggle('gone', y > last && y > 500 && !bar.classList.contains('open') && !bar.contains(document.activeElement));
        last = y;
    }
};
addEventListener('scroll', onScroll, { passive: true });
onScroll();

/* ---------- Ah Ba on the footer's edge ---------- */

// He turns his head towards the pointer and lifts himself a little while it is over the footer. Every value eases, so nothing jumps.
const foot = document.querySelector('.foot');
const peek = foot?.querySelector('.foot__peek');
if (peek && !still) {
    const TURNS = 42;
    const REST = 18;
    const body = document.createElement('i');
    body.className = 'turn';
    const pose = { turn: REST, lift: 0, lean: 0 };
    let shown = -1;
    const draw = () => {
        const n = Math.round(Math.max(0, Math.min(TURNS - 1, pose.turn)));
        if (n !== shown) body.style.setProperty('--at', `${((n % 7) * 100) / 6}% ${Math.floor(n / 7) * 20}%`);
        shown = n;
        foot.style.setProperty('--pull', `skewX(${(-pose.lean).toFixed(3)}deg) scaleY(${(1 + pose.lift).toFixed(4)})`);
    };
    const ease = { duration: 1.1, ease: 'power3.out' };
    const turn = gsap.quickTo(pose, 'turn', { ...ease, onUpdate: draw });
    const lean = gsap.quickTo(pose, 'lean', ease);
    const lift = gsap.quickTo(pose, 'lift', { ...ease, onUpdate: draw });
    const follow = (x) => {
        const b = peek.getBoundingClientRect();
        const far = Math.max(-1, Math.min(1, (x - b.left - b.width / 2) / (innerWidth * 0.42)));
        turn(((far + 1) / 2) * (TURNS - 1));
        lean(far * 3);
    };
    const rest = () => {
        turn(REST);
        lean(0);
        lift(0);
    };
    // The head turns are fetched when the footer is close, or on a touch screen when it is tapped. The still picture stays until they are ready.
    const tapped = new Promise((resolve) => foot.addEventListener('pointerup', (e) => resolve(e.clientX), { once: true }));
    new IntersectionObserver(
        async (seen, watch) => {
            if (!seen.some((s) => s.isIntersecting)) return;
            watch.disconnect();
            const x = await (canHover ? awake : tapped);
            draw();
            peek.append(body);
            const sheet = new Image();
            sheet.src = getComputedStyle(body).backgroundImage.slice(5, -2);
            try {
                await sheet.decode();
            } catch {
                body.remove();
                return;
            }
            peek.prepend(body);
            foot.addEventListener('pointermove', (e) => {
                if (e.pointerType === 'touch') return;
                lift(0.06);
                follow(e.clientX);
            });
            foot.addEventListener('pointerleave', (e) => e.pointerType !== 'touch' && rest());
            // On a touch screen he looks to where the footer is tapped, then settles.
            let settle;
            const glance = (at) => {
                lift(0.06);
                follow(at);
                clearTimeout(settle);
                settle = setTimeout(rest, 1600);
            };
            foot.addEventListener('pointerup', (e) => e.pointerType === 'touch' && glance(e.clientX));
            if (x !== undefined) glance(x);
        },
        { rootMargin: '600px' },
    ).observe(foot);
}

/* ---------- bubbles in the ocean hero ---------- */

function bubbles(canvas) {
    const ocean = canvas.closest('[data-ocean]');
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(devicePixelRatio, 2);
    let w;
    let h;
    let seen = false;
    let then = 0;
    const list = [];
    const mouse = { x: -999, y: -999 };
    const size = () => {
        w = ocean.clientWidth;
        h = ocean.clientHeight;
        canvas.width = w * dpr;
        canvas.height = h * dpr;
    };
    const add = (x = Math.random() * w, y = h + 30, r = 2 + Math.random() ** 3 * 15) => list.push({ x, y, r, v: 18 + r * 3.4 + Math.random() * 20, t: Math.random() * 7, dx: 0 });
    size();
    for (let i = 0; i < Math.min(34, w / 34); i += 1) add(undefined, Math.random() * h);
    new ResizeObserver(size).observe(ocean);
    const frame = (now) => {
        if (!seen) return;
        const dt = Math.min(0.05, (now - then) / 1000);
        then = now;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        for (let i = list.length - 1; i >= 0; i -= 1) {
            const b = list[i];
            b.t += dt;
            b.y -= b.v * dt;
            const far = Math.hypot(b.x - mouse.x, b.y - mouse.y);
            if (far < 110) b.dx += ((b.x - mouse.x) / (far + 1)) * 260 * dt;
            b.dx *= 0.95;
            b.x += (b.dx + Math.sin(b.t * 1.6) * 9) * dt;
            if (b.y < -30) {
                list.splice(i, 1);
                if (list.length < Math.min(34, w / 34)) add();
                continue;
            }
            const g = ctx.createRadialGradient(b.x - b.r * 0.3, b.y - b.r * 0.35, b.r * 0.1, b.x, b.y, b.r);
            g.addColorStop(0, 'rgba(235,255,251,.5)');
            g.addColorStop(0.3, 'rgba(170,245,230,.06)');
            g.addColorStop(0.85, 'rgba(170,245,230,.12)');
            g.addColorStop(1, 'rgba(214,255,246,.62)');
            ctx.fillStyle = g;
            ctx.beginPath();
            ctx.arc(b.x, b.y, b.r, 0, 7);
            ctx.fill();
        }
        requestAnimationFrame(frame);
    };
    new IntersectionObserver(([e]) => {
        const was = seen;
        seen = e.isIntersecting;
        if (seen && !was) {
            then = performance.now();
            requestAnimationFrame(frame);
        }
    }).observe(ocean);
    ocean.addEventListener('pointermove', (e) => {
        const box = ocean.getBoundingClientRect();
        mouse.x = e.clientX - box.left;
        mouse.y = e.clientY - box.top;
    }, { passive: true });
    ocean.addEventListener('pointerdown', (e) => {
        const box = ocean.getBoundingClientRect();
        for (let i = 0; i < 9; i += 1) add(e.clientX - box.left + Math.random() * 50 - 25, e.clientY - box.top + Math.random() * 20, 3 + Math.random() * 9);
    }, { passive: true });
}

/* ---------- motion ---------- */

if (!still) {
    gsap.registerPlugin(ScrollTrigger);
    document.querySelectorAll('.bubbles').forEach(bubbles);

    // The ocean sinks slower than the page.
    const ocean = document.querySelector('[data-ocean]');
    if (ocean) {
        gsap.to(ocean.querySelectorAll('.rays'), { yPercent: 16, ease: 'none', scrollTrigger: { trigger: ocean, start: 'top top', end: 'bottom top', scrub: true } });
        gsap.to(ocean.querySelectorAll('.hero__art, .aba-host'), { y: 60, ease: 'none', scrollTrigger: { trigger: ocean, start: 'top top', end: 'bottom top', scrub: true } });
    }

    const below = (el) => el.getBoundingClientRect().top > innerHeight * 0.9;
    const once = (trigger, start = 'top 82%') => ({ trigger, start, once: true });

    // Ah Ba swims up into each section, then keeps a slow float while on screen.
    const swim = new IntersectionObserver((list) => list.forEach((e) => e.target.classList.toggle('afloat', e.isIntersecting)));
    document.querySelectorAll('.art, .perch, .side, .stage, .hero__art, .found').forEach((box) => {
        const ab = box.querySelector('.ab');
        if (!ab) return;
        swim.observe(ab);
        if (box.closest('.hero') || !below(box)) return;
        const panel = box.closest('.panel, .card');
        const side = box.closest('.flip') ? -1 : 1;
        const from = panel ? { yPercent: 75, scale: 0.86, rotation: side * 7 } : { xPercent: side * 34, yPercent: 26, scale: 0.6, rotation: side * 22, opacity: 0 };
        gsap.from(ab, { ...from, duration: panel ? 1.05 : 1.15, ease: panel ? 'back.out(1.5)' : 'elastic.out(1, .72)', scrollTrigger: once(box, 'top 84%') });
        const ring = getComputedStyle(box, '::before').content !== 'none' && box.classList.contains('art');
        if (ring) gsap.fromTo(box, { '--ring': 0 }, { '--ring': 1, duration: 0.8, ease: 'back.out(1.7)', scrollTrigger: once(box, 'top 84%') });
    });

    // Panels open like a wave instead of fading.
    document.querySelectorAll('.scenes .panel, .sc.band, .tiles.mint, .tiles.gold').forEach((panel) => {
        if (!below(panel)) return;
        gsap.from(panel, { scale: 0.93, y: 70, duration: 0.95, ease: 'power3.out', clearProps: 'transform', scrollTrigger: once(panel, 'top 92%') });
    });

    // Cards and list tiles pop in one after another.
    document.querySelectorAll('.cells, .examples, .stories, .duo, .bars, .steps, .faq, .facts, .open, .asks__list ul').forEach((group) => {
        const items = [...group.children].filter(below);
        if (!items.length) return;
        const row = group.matches('.faq, .bars, .steps, .asks__list ul');
        gsap.set(items, row ? { opacity: 0, x: 44 } : { opacity: 0, y: 64, rotation: (i) => (i % 2 ? 2.4 : -2.4), scale: 0.94 });
        ScrollTrigger.batch(items, {
            start: 'top 92%',
            once: true,
            onEnter: (batch) => {
                gsap.to(batch, { opacity: 1, x: 0, y: 0, rotation: 0, scale: 1, duration: row ? 0.6 : 0.8, ease: row ? 'power3.out' : 'back.out(1.6)', stagger: 0.08, clearProps: 'transform,opacity' });
                if (group.matches('.bars')) batch.forEach((li, i) => gsap.fromTo(li.querySelector('i'), { scaleX: 0 }, { scaleX: 1, duration: 1, delay: i * 0.08, ease: 'power3.out' }));
            },
        });
    });

    // 3D loops, 48 frames each: the check objects and the three featured mascots play on hover or keyboard focus.
    // The mascots also play once when they first come into view, so their frames load when
    // they come near. The others load theirs when the pointer or keyboard focus enters their section.
    const near = new IntersectionObserver((list) => list.forEach(async ({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        near.unobserve(target);
        const mine = target.closest('a, .cup');
        const area = mine.closest('section') || mine;
        await (mine.matches('.star') ? awake : new Promise((resolve) => ['pointerenter', 'focusin'].forEach((sign) => area.addEventListener(sign, resolve, { once: true }))));
        const frames = new Image();
        frames.src = target.firstElementChild.src.replace('.webp', '-move.webp');
        try {
            await frames.decode();
        } catch {
            return; // the still picture stays
        }
        target.style.backgroundImage = `url(${frames.src})`;
        target.classList.add('moving');
        target.replaceChildren();
        // Leaving lets the current loop finish, so nothing jumps.
        const card = mine;
        let wanted = card.matches(':hover, :focus-visible');
        const start = () => {
            wanted = true;
            target.classList.add('play');
        };
        const stop = () => {
            wanted = false;
        };
        if (wanted) start();
        card.addEventListener('pointerenter', start);
        card.addEventListener('pointerleave', stop);
        card.addEventListener('focus', () => card.matches(':focus-visible') && start());
        card.addEventListener('blur', stop);
        target.addEventListener('animationiteration', (event) => {
            if (event.animationName === 'frame-y' && !wanted) target.classList.remove('play');
        });
        if (card.matches('.star')) {
            const hello = new IntersectionObserver(([seen]) => {
                if (!seen.isIntersecting) return;
                hello.disconnect();
                setTimeout(() => target.classList.add('play'), 1400);
            }, { threshold: 0.6 });
            hello.observe(target);
        }
    }), { rootMargin: '300px' });
    document.querySelectorAll('.thing i, .act i').forEach((thing) => near.observe(thing));
    // Nine trophies are a big download, so they wait until somebody reaches for the cabinet.
    const cabinet = document.querySelector('.cabinet');
    cabinet?.addEventListener('pointerenter', () => cabinet.querySelectorAll('.cup i').forEach((cup) => near.observe(cup)), { once: true });

    // The four objects drop onto their cards.
    const things = [...document.querySelectorAll('.check .thing')].filter(below);
    if (things.length) {
        gsap.set(things, { opacity: 0, y: -90, rotation: (i) => (i % 2 ? 16 : -16) });
        ScrollTrigger.batch(things, { start: 'top 88%', once: true, onEnter: (b) => gsap.to(b, { opacity: 1, y: 0, rotation: 0, duration: 0.9, ease: 'bounce.out', stagger: 0.12, clearProps: 'transform,opacity' }) });
    }

    // Ah Ba pops up from behind the advert.
    const peek = document.querySelector('.lens__ab img');
    if (peek && below(peek)) gsap.from(peek, { yPercent: 62, duration: 0.9, ease: 'back.out(1.7)', clearProps: 'transform', scrollTrigger: once(peek.closest('.lens'), 'top 70%') });

    // The porthole rolls in.
    const port = document.querySelector('.asks .port');
    if (port && below(port)) gsap.from(port, { xPercent: 45, rotation: 100, scale: 0.6, opacity: 0, duration: 1.2, ease: 'back.out(1.2)', clearProps: 'transform,opacity', scrollTrigger: once(port, 'top 80%') });

    // The three featured casinos: the plates land first, then Ah Ba pops up behind each one.
    const stars = document.querySelector('.stars');
    if (stars) {
        stars.querySelectorAll('.star .ab').forEach((ab) => swim.observe(ab));
        if (below(stars)) {
            const show = gsap.timeline({ scrollTrigger: once(stars, 'top 62%') });
            show.from(stars.querySelectorAll('.star__plate'), { y: 90, opacity: 0, scale: 0.8, duration: 0.6, ease: 'back.out(1.6)', stagger: 0.1, clearProps: 'transform,opacity' })
                .from(stars.querySelectorAll('.star__ab'), { yPercent: 62, scale: 0.7, opacity: 0, duration: 1, ease: 'elastic.out(1, .7)', stagger: 0.12, clearProps: 'transform,opacity' }, 0.35)
                .from(stars.querySelectorAll('.star__go'), { opacity: 0, y: 14, duration: 0.35, stagger: 0.08, clearProps: 'transform,opacity' }, 0.8);
        }
    }

    // The casino logos bubble up together.
    const logos = [...document.querySelectorAll('.logos > li')].filter(below);
    if (logos.length) {
        gsap.set(logos, { opacity: 0, y: 46, scale: 0.7 });
        ScrollTrigger.batch(logos, { start: 'top 96%', once: true, onEnter: (b) => gsap.to(b, { opacity: 1, y: 0, scale: 1, duration: 0.7, ease: 'back.out(1.7)', stagger: 0.04, clearProps: 'transform,opacity' }) });
    }

    // Table rows deal out like cards.
    document.querySelectorAll('.reg tbody').forEach((body) => {
        const items = [...body.rows].filter(below);
        if (!items.length) return;
        gsap.set(items, { opacity: 0, x: -36 });
        ScrollTrigger.batch(items, { start: 'top 96%', once: true, onEnter: (b) => gsap.to(b, { opacity: 1, x: 0, duration: 0.5, ease: 'power3.out', stagger: 0.045, clearProps: 'transform,opacity' }) });
    });

    // Headings rise from behind their own baseline.
    document.querySelectorAll('.scenes h2, .list h2, .asks h2').forEach((h) => {
        if (!below(h)) return;
        gsap.from(h, { clipPath: 'inset(0 0 100% 0)', y: 34, duration: 0.8, ease: 'power4.out', clearProps: 'all', scrollTrigger: once(h, 'top 90%') });
    });

    // Deep-sea panels drift against the scroll.
    document.querySelectorAll('.deep').forEach((deep) => {
        gsap.fromTo(deep, { '--drift': '0%' }, { '--drift': '100%', ease: 'none', scrollTrigger: { trigger: deep, start: 'top bottom', end: 'bottom top', scrub: true } });
    });

    // Buttons lean towards the pointer; tiles tip under it.
    if (matchMedia('(hover: hover)').matches) {
        document.querySelectorAll('.example, .story > a, .hero__art').forEach((el) => {
            const rx = gsap.quickTo(el, 'rotationX', { duration: 0.4, ease: 'power2.out' });
            const ry = gsap.quickTo(el, 'rotationY', { duration: 0.4, ease: 'power2.out' });
            gsap.set(el, { transformPerspective: 900 });
            el.addEventListener('pointermove', (e) => {
                const b = el.getBoundingClientRect();
                ry(((e.clientX - b.left) / b.width - 0.5) * 9);
                rx(-((e.clientY - b.top) / b.height - 0.5) * 9);
            });
            el.addEventListener('pointerleave', () => {
                rx(0);
                ry(0);
            });
        });
    }
    // Late images and fonts move things; measure again.
    addEventListener('load', () => ScrollTrigger.refresh());
    addEventListener('page-height', () => ScrollTrigger.refresh());
    document.querySelectorAll('.faq details, .fold details').forEach((d) => d.addEventListener('toggle', () => setTimeout(() => ScrollTrigger.refresh(), 450)));
}
