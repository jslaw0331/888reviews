import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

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
    // The mascots also play once when they first come into view. Frames load only when their section comes near.
    const near = new IntersectionObserver((list) => list.forEach(async ({ target, isIntersecting }) => {
        if (!isIntersecting) return;
        near.unobserve(target);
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
        const card = target.closest('a, .cup');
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
    const port = document.querySelector('.port');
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

/* ---------- Captain Ah Ba on the footer sea ---------- */

const foot = document.querySelector('.foot');
const boat = foot?.querySelector('.foot__peek');

if (boat && !still) {
    const near = foot.querySelector('.wave--foot');
    const far = near.cloneNode();
    far.classList.add('wave--far');
    boat.before(far);
    const draw = (box, fills) => {
        box.classList.add('live');
        box.innerHTML = `<svg preserveAspectRatio="none" aria-hidden="true">${fills.map((fill) => `<path fill="${fill}"/>`).join('')}</svg>`;
        return [...box.querySelectorAll('path')];
    };
    const [back, middle] = draw(far, ['#a8dcd2', '#2a968c']);
    const [front] = draw(near, ['#04363d']);
    const DEEP = 110;
    let wide = 0;
    let size = 0;
    let time = 0;
    let wind = 0; // how lively the sea is: pointer, tap and scroll raise it, then it calms down
    let inside = false;
    let x = 0;
    let speed = 0;
    let goal = 0;
    let hop = 0;
    let lift = 0;
    let frame = -1;
    let running = false;
    let seen = false;

    const swell = (at, rate, shift, base, tall) => base + (Math.sin(at / 150 + time * rate + shift) * 0.62 + Math.sin(at / 67 - time * rate * 1.35 + shift * 2) * 0.24 + Math.sin(at / 310 + time * rate * 0.6) * 0.5) * tall;
    const sea = (at) => swell(at, 1.7, 0, 64, 11 + wind * 9);
    const path = (fn) => {
        let d = `M0 ${DEEP}`;
        for (let i = 0; i <= wide + 24; i += 24) d += `L${i} ${fn(i).toFixed(1)}`;
        return `${d}L${wide + 24} ${DEEP}Z`;
    };
    const paint = () => {
        back.setAttribute('d', path((i) => swell(i, -1.1, 2, 34, 13 + wind * 10)));
        middle.setAttribute('d', path((i) => swell(i, 1.35, 4, 48, 12 + wind * 10)));
        front.setAttribute('d', path(sea));
        const mid = x + size / 2;
        const tilt = Math.atan2(sea(mid + 50) - sea(mid - 50), 100) * 40 + speed * 0.012;
        boat.style.transform = `translate(${x.toFixed(1)}px, ${(sea(mid) - 64 - lift).toFixed(1)}px) rotate(${tilt.toFixed(2)}deg)`;
        // He looks where he is sailing.
        const f = Math.round(11.5 + Math.max(-1, Math.min(1, speed / 150)) * 11.5);
        if (f !== frame && boat.firstElementChild.tagName === 'I') {
            frame = f;
            boat.firstElementChild.style.backgroundPosition = `${((f % 8) / 7) * 100}% ${(Math.floor(f / 8) / 2) * 100}%`;
        }
    };
    const splash = () => {
        const mid = x + size / 2;
        for (let i = 0; i < 16; i += 1) {
            const drop = document.createElement('i');
            drop.className = 'foot__drop';
            drop.style.left = `${mid + (Math.random() - 0.5) * size * 0.8}px`;
            drop.style.top = `${sea(mid) - DEEP}px`;
            foot.append(drop);
            const out = (Math.random() - 0.5) * 190;
            const up = 50 + Math.random() * 90;
            drop.animate([{ transform: 'scale(1)' }, { transform: `translate(${out * 0.6}px, ${-up}px) scale(.9)`, offset: 0.45, easing: 'ease-in' }, { transform: `translate(${out}px, 14px) scale(.4)` }], { duration: 620 + Math.random() * 260, easing: 'ease-out' }).onfinish = () => drop.remove();
        }
    };
    const run = () => {
        if (running || !seen) return;
        running = true;
        let was = performance.now();
        const step = (now) => {
            const dt = Math.min(40, now - was) / 1000;
            was = now;
            wind += ((inside ? 1 : 0) - wind) * dt * (inside ? 2.5 : 0.9);
            time += dt * Math.min(1, wind * 1.6);
            const pull = Math.abs(goal - x) < 6 ? 0 : Math.max(-330, Math.min(330, (goal - x) * 1.6));
            speed += (pull - speed) * Math.min(1, dt * 3);
            x = Math.max(8, Math.min(wide - size - 8, x + speed * dt));
            if (hop || lift > 0) {
                hop -= 1500 * dt;
                lift += hop * dt;
                if (lift <= 0) {
                    lift = 0;
                    hop = 0;
                    splash();
                }
            }
            paint();
            if (inside || wind > 0.02 || Math.abs(speed) > 1 || lift > 0) requestAnimationFrame(step);
            else running = false;
        };
        requestAnimationFrame(step);
    };
    const fit = () => {
        const from = wide ? x / wide : null;
        wide = foot.clientWidth;
        size = boat.offsetWidth;
        x = from === null ? wide - size - Math.max(wide > 860 ? 40 : 24, wide / 2 - 540) : from * wide;
        goal = x;
        foot.querySelectorAll('.wave--foot svg').forEach((svg) => svg.setAttribute('viewBox', `0 0 ${wide} ${DEEP}`));
        paint();
    };
    const sail = (event) => {
        goal = Math.max(8, Math.min(wide - size - 8, event.clientX - foot.getBoundingClientRect().left - size / 2));
        run();
    };
    boat.classList.add('live');
    fit();
    new ResizeObserver(() => foot.clientWidth !== wide && fit()).observe(foot);

    foot.addEventListener('pointermove', (event) => {
        if (event.pointerType !== 'mouse') return;
        inside = true;
        sail(event);
    });
    foot.addEventListener('pointerleave', () => {
        inside = false;
    });
    foot.addEventListener('click', (event) => {
        if (event.target.closest('a, button')) return;
        wind = Math.max(wind, 0.9);
        if (event.target.closest('.foot__peek')) {
            if (!lift) hop = 520;
            run();
        } else sail(event);
    });
    addEventListener('scroll', () => {
        if (!seen) return;
        wind = Math.max(wind, 0.55);
        run();
    }, { passive: true });
    new IntersectionObserver(async (entries) => {
        seen = entries.at(-1).isIntersecting;
        if (!seen || boat.dataset.ready) return;
        boat.dataset.ready = 'loading';
        const url = getComputedStyle(boat.firstElementChild).content.match(/url\("?(.+?)"?\)/)?.[1];
        const sheet = new Image();
        sheet.src = url?.replace('.webp', '-move.webp') ?? '';
        try {
            await sheet.decode();
        } catch {
            return; // the still picture keeps sailing
        }
        const act = document.createElement('i');
        act.style.backgroundImage = `url("${sheet.src}")`;
        boat.replaceChildren(act);
        frame = -1;
        paint();
    }, { rootMargin: '200px' }).observe(foot);
}
