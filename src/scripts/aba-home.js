import gsap from 'gsap';
import * as THREE from 'three';

const OPERATORS = [
    { slug: '1xbet', name: '1xBet', logo: '/media/003-1xbet_png_b1ccc7b7c3.webp' },
    { slug: '20-bet', name: '20Bet', logo: '/media/006-20bet_png_419893d9df.webp' },
    { slug: 'bc-game', name: 'BC.Game', logo: '/media/004-bc_game_png_be07641502.webp' },
    { slug: 'bizzo', name: 'Bizzo', logo: '/media/012-bizzo_png_d11a3578d1.webp' },
    { slug: 'bk-8', name: 'BK8', logo: '/media/005-bk8_casino_png_6e338a0fd8.webp' },
    { slug: 'coin-casino', name: 'Coin Casino', logo: '/media/015-coinscasino_png_6f5b22921b.webp' },
    { slug: 'dragon-slots', name: 'Dragon Slots', logo: '/media/010-dragon_slots_png_1af5f83c44.webp' },
    { slug: 'j8-de', name: 'J8DE', logo: '/media/018-j8de_png_e9a2f6aee6.webp' },
    { slug: 'm88', name: 'M88', logo: '/media/007-m88_png_c39d532067.webp' },
    { slug: 'megapari', name: 'Megapari', logo: '/media/014-megapari_png_79b7e0ad83.webp' },
    { slug: 'melbet', name: 'Melbet', logo: '/media/013-melbet_png_e6638206bd.webp' },
    { slug: 'roobet', name: 'Roobet', logo: '/media/009-roobet_png_32f6e7302a.webp' },
    { slug: 'shuffle-com', name: 'Shuffle.com', logo: '/media/016-shuffle_png_f2d0c2744e.webp' },
    { slug: 'stake', name: 'Stake', logo: '/media/008-stake_png_ef8b6aefd1.webp' },
    { slug: 'vave', name: 'Vave', logo: '/media/011-vave_casino_png_0ba233b16a.webp' },
    { slug: 'wsm-casino', name: 'WSM Casino', logo: '/media/017-wsm_casino_png_3764783a34.webp' },
];

const FACTS = [
    ['Score', 'Not yet scored'],
    ['Rank', 'Not ranked'],
    ['Licence', 'Licence not yet confirmed'],
];

function paused() {
    return document.documentElement.classList.contains('still');
}

function bySlug(slug) {
    return OPERATORS.find((op) => op.slug === slug) || OPERATORS[0];
}

function sheetHtml(op) {
    return `<img src="${op.logo}" alt=""><strong>${op.name}</strong><div class="aba-book__facts">${FACTS.map(
        ([label, value], i) => `<div class="aba-fact"><span>${label}</span><b>${value}</b></div>`,
    ).join('')}</div><a href="/casino/${op.slug}">Read review</a>`;
}

function initCompare() {
    const picks = [];
    const left = document.getElementById('aba-sheet-left');
    const right = document.getElementById('aba-sheet-right');
    let pair = [OPERATORS[0], OPERATORS[1]];
    let cycle = 2;

    const paint = () => {
        if (left) left.innerHTML = sheetHtml(pair[0]);
        if (right) right.innerHTML = sheetHtml(pair[1]);
    };
    paint();

    document.querySelectorAll('[data-pick]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const slug = btn.getAttribute('data-pick');
            const on = btn.getAttribute('aria-pressed') === 'true';
            if (on) {
                btn.setAttribute('aria-pressed', 'false');
                const idx = picks.indexOf(slug);
                if (idx >= 0) picks.splice(idx, 1);
                return;
            }
            if (picks.length === 2) {
                const first = picks.shift();
                document.querySelector(`[data-pick="${first}"]`)?.setAttribute('aria-pressed', 'false');
            }
            picks.push(slug);
            btn.setAttribute('aria-pressed', 'true');
            if (picks.length === 2) {
                pair = [bySlug(picks[0]), bySlug(picks[1])];
                paint();
                document.getElementById('book')?.scrollIntoView({ behavior: paused() ? 'auto' : 'smooth' });
            }
        });
    });

    left?.addEventListener('click', () => {
        pair[0] = OPERATORS[cycle % OPERATORS.length];
        cycle += 1;
        paint();
    });
    right?.addEventListener('click', () => {
        pair[1] = OPERATORS[cycle % OPERATORS.length];
        cycle += 1;
        paint();
    });
    document.getElementById('aba-swap')?.addEventListener('click', () => {
        pair = [pair[1], pair[0]];
        paint();
    });
    document.getElementById('aba-pencil')?.addEventListener('click', (event) => {
        event.currentTarget.animate(
            [{ transform: 'rotate(-14deg)' }, { transform: 'rotate(166deg)' }, { transform: 'rotate(-14deg)' }],
            { duration: paused() ? 0 : 520 },
        );
    });
}

function initTools() {
    const rail = document.getElementById('aba-rail');
    const dialog = document.getElementById('aba-tool-dialog');
    let focus = 1;

    const setFocus = (next) => {
        focus = (next + 3) % 3;
        rail?.querySelectorAll('.aba-tool').forEach((card, i) => {
            const place = i - focus;
            card.dataset.place = String(place);
            card.classList.toggle('is-center', place === 0);
        });
        document.querySelectorAll('[data-dot]').forEach((dot) => {
            dot.setAttribute('aria-pressed', dot.getAttribute('data-dot') === String(focus) ? 'true' : 'false');
        });
    };

    document.querySelector('[data-go="prev"]')?.addEventListener('click', () => setFocus(focus - 1));
    document.querySelector('[data-go="next"]')?.addEventListener('click', () => setFocus(focus + 1));
    document.querySelectorAll('[data-dot]').forEach((dot) => {
        dot.addEventListener('click', () => setFocus(Number(dot.getAttribute('data-dot'))));
    });

    rail?.querySelectorAll('.aba-tool').forEach((card) => {
        card.addEventListener('click', () => {
            const id = Number(card.getAttribute('data-card'));
            if (id !== focus) {
                setFocus(id);
                return;
            }
            dialog?.querySelectorAll('[data-tool-panel]').forEach((panel) => {
                panel.hidden = panel.getAttribute('data-tool-panel') !== String(id);
            });
            dialog?.showModal();
        });
    });

    dialog?.querySelector('[data-close-tool]')?.addEventListener('click', () => dialog.close());

    let typed = '';
    let acc = 0;
    let op = null;
    let fresh = true;
    const out = document.getElementById('aba-calc-out');
    document.querySelectorAll('[data-key]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const key = btn.getAttribute('data-key');
            if (key === 'C') {
                typed = '';
                acc = 0;
                op = null;
                fresh = true;
                if (out) out.textContent = '0';
                return;
            }
            if ('0123456789'.includes(key)) {
                typed = fresh ? key : `${typed}${key}`.slice(0, 12);
                fresh = false;
                if (out) out.textContent = typed;
                if (typed.includes('888')) document.dispatchEvent(new CustomEvent('aba-burst'));
                return;
            }
            const value = Number(typed || out?.textContent || 0);
            if (op && !fresh) {
                if (op === '+') acc += value;
                if (op === '−') acc -= value;
                if (op === '×') acc *= value;
                if (op === '÷') acc = value === 0 ? acc : acc / value;
            } else {
                acc = value;
            }
            if (key === '=') {
                typed = String(acc);
                op = null;
            } else {
                op = key;
                typed = String(acc);
            }
            fresh = true;
            if (out) out.textContent = typed;
        });
    });

    document.querySelectorAll('[data-check]').forEach((btn) => {
        btn.addEventListener('click', () => {
            const on = btn.getAttribute('aria-pressed') !== 'true';
            btn.setAttribute('aria-pressed', on ? 'true' : 'false');
            const mark = btn.querySelector('span');
            if (mark) mark.textContent = on ? '☑' : '☐';
        });
    });
}

function createFallback(canvas) {
    const ctx = canvas.getContext('2d');
    return {
        kind: '2d',
        resize() {
            const rect = canvas.getBoundingClientRect();
            canvas.width = Math.max(1, Math.floor(rect.width * devicePixelRatio));
            canvas.height = Math.max(1, Math.floor(rect.height * devicePixelRatio));
        },
        draw(state) {
            if (!ctx) return;
            const w = canvas.width;
            const h = canvas.height;
            ctx.clearRect(0, 0, w, h);
            const lx = w * 0.33 + state.lookX * 10;
            const ly = h * 0.48 + state.lookY * 8;
            const rx = w * 0.60 + state.lookX * 10;
            const ry = h * 0.50 + state.lookY * 8;
            if (state.blinkL || state.blinkR) {
                ctx.fillStyle = '#1aa39a';
                if (state.blinkL) {
                    ctx.beginPath();
                    ctx.ellipse(lx, ly, 16, 10, 0, 0, Math.PI * 2);
                    ctx.fill();
                }
                if (state.blinkR) {
                    ctx.beginPath();
                    ctx.ellipse(rx, ry, 14, 9, 0, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            if (state.reach > 0.05) {
                ctx.strokeStyle = '#1aa39a';
                ctx.lineWidth = 18;
                ctx.beginPath();
                ctx.moveTo(w * 0.78, h * 0.62);
                ctx.quadraticCurveTo(w * 0.78 + state.reach * 80, h * 0.5, w * 0.86, h * 0.42);
                ctx.stroke();
            }
            if (state.pencil > 0) {
                ctx.fillStyle = '#ffb618';
                ctx.fillRect(w * 0.78, h * 0.18 + state.pencil * 90, 10, 54);
            }
            if (state.ink > 0) {
                ctx.fillStyle = `rgba(8,24,49,${state.ink})`;
                ctx.beginPath();
                ctx.arc(w * 0.7, h * 0.72, 28, 0, Math.PI * 2);
                ctx.fill();
            }
        },
        dispose() {},
    };
}

function createThree(canvas) {
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.z = 2;
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x082b3a, transparent: true, opacity: 0 });
    const left = new THREE.Mesh(new THREE.CircleGeometry(0.035, 18), pupilMat);
    const right = new THREE.Mesh(new THREE.CircleGeometry(0.03, 18), pupilMat);
    left.position.set(-0.34, 0.04, 0);
    right.position.set(0.20, 0.00, 0);
    scene.add(left, right);
    const tentacle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.05, 0.5, 10),
        new THREE.MeshBasicMaterial({ color: 0x1aa39a }),
    );
    tentacle.position.set(0.62, -0.18, 0);
    tentacle.visible = false;
    scene.add(tentacle);
    const suckers = [];
    for (let i = 0; i < 9; i += 1) {
        const s = new THREE.Mesh(new THREE.CircleGeometry(0.018, 12), new THREE.MeshBasicMaterial({ color: 0xd9f3c8 }));
        s.position.set(0.62, -0.38 + i * 0.05, 0.01);
        s.visible = false;
        suckers.push(s);
        scene.add(s);
    }
    const pencil = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, 0.22, 0.02),
        new THREE.MeshBasicMaterial({ color: 0xffb618 }),
    );
    pencil.position.set(0.58, 0.42, 0);
    pencil.visible = false;
    scene.add(pencil);

    return {
        kind: 'three',
        resize() {
            const rect = canvas.getBoundingClientRect();
            renderer.setSize(rect.width, rect.height, false);
        },
        draw(state) {
            left.position.x = -0.34 + state.lookX * 0.03;
            left.position.y = 0.04 + state.lookY * 0.02;
            right.position.x = 0.20 + state.lookX * 0.03;
            right.position.y = 0.00 + state.lookY * 0.02;
            left.scale.y = state.blinkL ? 0.15 : 1;
            right.scale.y = state.blinkR ? 0.15 : 1;
            tentacle.visible = state.reach > 0.05;
            tentacle.rotation.z = -0.6 + state.reach * 0.4;
            suckers.forEach((s) => {
                s.visible = tentacle.visible;
            });
            pencil.visible = state.pencil > 0;
            pencil.position.y = 0.42 - state.pencil * 0.5;
            renderer.render(scene, camera);
        },
        dispose() {
            renderer.dispose();
        },
    };
}

function initMascot() {
    const canvas = document.getElementById('aba-canvas');
    const tank = document.getElementById('aba-tank');
    if (!canvas || !tank) return;

    const canWebGL2 = !!canvas.getContext('webgl2');
    const view = canWebGL2 ? createThree(canvas) : createFallback(canvas);
    const state = {
        lookX: 0,
        lookY: 0,
        blinkL: false,
        blinkR: false,
        reach: 0,
        pencil: 0,
        ink: 0,
        asleep: false,
        running: true,
    };
    let idleAt = performance.now();
    let dragging = false;
    let startX = 0;
    let moved = 0;

    const resize = () => view.resize();
    resize();
    window.addEventListener('resize', resize);

    const look = (event) => {
        const rect = tank.getBoundingClientRect();
        state.lookX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
        state.lookY = ((event.clientY - rect.top) / rect.height - 0.5) * -2;
        state.asleep = false;
        idleAt = performance.now();
    };

    tank.addEventListener('pointermove', look);
    tank.addEventListener('pointerdown', (event) => {
        dragging = true;
        startX = event.clientX;
        moved = 0;
        look(event);
    });
    window.addEventListener('pointerup', (event) => {
        if (!dragging) return;
        dragging = false;
        const width = tank.getBoundingClientRect().width;
        if (moved > width * 0.37) dropPencil();
        else if (moved > 6) state.reach = 0;
    });
    tank.addEventListener('pointermove', (event) => {
        if (!dragging) return;
        moved = Math.abs(event.clientX - startX);
        if (moved > 6) state.reach = Math.min(1, moved / 80);
    });

    const dropPencil = () => {
        if (paused()) return;
        state.pencil = 0.01;
        gsap.to(state, { pencil: 1, duration: 0.45, yoyo: true, repeat: 1 });
    };

    document.querySelector('[data-trick="lens"]')?.addEventListener('click', (event) => {
        if (event.detail === 2) dropPencil();
        else {
            state.blinkL = true;
            setTimeout(() => {
                state.blinkL = false;
            }, 280);
        }
    });
    document.querySelector('[data-trick="wink"]')?.addEventListener('click', () => {
        state.blinkR = true;
        setTimeout(() => {
            state.blinkR = false;
        }, 220);
    });
    document.querySelector('[data-trick="tickle"]')?.addEventListener('click', dropPencil);
    document.querySelector('[data-trick="sucker"]')?.addEventListener('click', () => {
        state.ink = 0.7;
        state.blinkL = true;
        state.blinkR = true;
        setTimeout(() => {
            state.ink = 0;
            state.blinkL = false;
            state.blinkR = false;
        }, 500);
    });
    document.addEventListener('aba-burst', () => {
        state.ink = 0.9;
        setTimeout(() => {
            state.ink = 0;
        }, 600);
    });

    const io = new IntersectionObserver((entries) => {
        state.running = entries[0]?.isIntersecting ?? true;
    });
    io.observe(tank);

    const tick = (now) => {
        if (!paused() && now - idleAt > 16500) {
            state.asleep = true;
            state.blinkL = true;
            state.blinkR = true;
        }
        if (state.running && !paused()) view.draw(state);
        else if (paused()) view.draw({ ...state, lookX: 0, lookY: 0, reach: 0, pencil: 0 });
        requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);

    if (!paused()) {
        gsap.from('.aba-file', { y: 18, opacity: 0, stagger: 0.15, duration: 0.45, ease: 'power2.out' });
        gsap.from('.aba-book__binder', { rotateX: 18, opacity: 0, duration: 0.82, ease: 'power2.out' });
        gsap.from('.aba-tool', { y: 28, opacity: 0, duration: 0.74, stagger: 0.08 });
        gsap.from('.aba-footer__peek', { y: 24, duration: 1.1, ease: 'power2.out' });
    }
}

initCompare();
initTools();
initMascot();
