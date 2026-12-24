import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import * as THREE from 'three';

type MascotState = {
    lookX: number;
    lookY: number;
    blinkL: boolean;
    blinkR: boolean;
    reach: number;
    pencil: number;
    ink: number;
    asleep: boolean;
    running: boolean;
};

function paused() {
    return document.documentElement.classList.contains('still');
}

function createFallback(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext('2d');
    return {
        resize() {
            const rect = canvas.getBoundingClientRect();
            canvas.width = Math.max(1, Math.floor(rect.width * devicePixelRatio));
            canvas.height = Math.max(1, Math.floor(rect.height * devicePixelRatio));
        },
        draw(state: MascotState) {
            if (!ctx) return;
            const w = canvas.width;
            const h = canvas.height;
            ctx.clearRect(0, 0, w, h);
            const lx = w * 0.33 + state.lookX * 10;
            const ly = h * 0.48 + state.lookY * 8;
            const rx = w * 0.6 + state.lookX * 10;
            const ry = h * 0.5 + state.lookY * 8;
            ctx.fillStyle = '#fff8ec';
            ctx.beginPath();
            ctx.ellipse(lx, ly, 22, state.blinkL ? 4 : 16, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.beginPath();
            ctx.ellipse(rx, ry, 18, state.blinkR ? 4 : 14, 0, 0, Math.PI * 2);
            ctx.fill();
            if (!state.blinkL) {
                ctx.fillStyle = '#082b3a';
                ctx.beginPath();
                ctx.ellipse(lx + state.lookX * 4, ly + state.lookY * 3, 8, 10, 0, 0, Math.PI * 2);
                ctx.fill();
            }
            if (!state.blinkR) {
                ctx.fillStyle = '#082b3a';
                ctx.beginPath();
                ctx.ellipse(rx + state.lookX * 4, ry + state.lookY * 3, 7, 9, 0, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.strokeStyle = '#ffb618';
            ctx.lineWidth = 5;
            ctx.beginPath();
            ctx.ellipse(lx, ly, 28, 22, 0, 0, Math.PI * 2);
            ctx.stroke();
            if (state.reach > 0.05) {
                ctx.strokeStyle = '#1aa39a';
                ctx.lineWidth = 18;
                ctx.beginPath();
                ctx.moveTo(w * 0.78, h * 0.62);
                ctx.quadraticCurveTo(w * 0.78 + state.reach * 80, h * 0.5, w * 0.86, h * 0.42);
                ctx.stroke();
                ctx.fillStyle = '#d9f3c8';
                for (let i = 0; i < 9; i += 1) {
                    ctx.beginPath();
                    ctx.arc(w * 0.8, h * 0.58 - i * 8, 5, 0, Math.PI * 2);
                    ctx.fill();
                }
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

function createThree(canvas: HTMLCanvasElement) {
    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 10);
    camera.position.z = 2;

    const scleraMat = new THREE.MeshBasicMaterial({ color: 0xfff8ec });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x082b3a });
    const lensMat = new THREE.MeshBasicMaterial({ color: 0xffb618, transparent: true, opacity: 0.9 });

    const leftSclera = new THREE.Mesh(new THREE.CircleGeometry(0.07, 24), scleraMat);
    const rightSclera = new THREE.Mesh(new THREE.CircleGeometry(0.058, 24), scleraMat);
    const left = new THREE.Mesh(new THREE.CircleGeometry(0.032, 18), pupilMat);
    const right = new THREE.Mesh(new THREE.CircleGeometry(0.028, 18), pupilMat);
    const lens = new THREE.Mesh(new THREE.RingGeometry(0.078, 0.098, 28), lensMat);
    leftSclera.position.set(-0.34, 0.04, 0);
    rightSclera.position.set(0.2, 0.0, 0);
    left.position.set(-0.34, 0.04, 0.01);
    right.position.set(0.2, 0.0, 0.01);
    lens.position.set(-0.34, 0.04, 0.02);
    scene.add(leftSclera, rightSclera, left, right, lens);

    const tentacle = new THREE.Mesh(
        new THREE.CylinderGeometry(0.03, 0.05, 0.5, 10),
        new THREE.MeshBasicMaterial({ color: 0x1aa39a }),
    );
    tentacle.position.set(0.62, -0.18, 0);
    tentacle.visible = false;
    scene.add(tentacle);

    const suckers: THREE.Mesh[] = [];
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

    const ink = new THREE.Mesh(
        new THREE.CircleGeometry(0.08, 18),
        new THREE.MeshBasicMaterial({ color: 0x081831, transparent: true, opacity: 0 }),
    );
    ink.position.set(0.48, -0.42, 0.02);
    scene.add(ink);

    return {
        resize() {
            const rect = canvas.getBoundingClientRect();
            renderer.setSize(rect.width, rect.height, false);
            renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
        },
        draw(state: MascotState) {
            const lx = -0.34 + state.lookX * 0.03;
            const ly = 0.04 + state.lookY * 0.02;
            const rx = 0.2 + state.lookX * 0.03;
            const ry = 0.0 + state.lookY * 0.02;
            leftSclera.position.set(lx, ly, 0);
            rightSclera.position.set(rx, ry, 0);
            left.position.set(lx + state.lookX * 0.012, ly + state.lookY * 0.01, 0.01);
            right.position.set(rx + state.lookX * 0.012, ry + state.lookY * 0.01, 0.01);
            lens.position.set(lx, ly, 0.02);
            leftSclera.scale.y = state.blinkL ? 0.12 : 1;
            rightSclera.scale.y = state.blinkR ? 0.12 : 1;
            left.scale.y = state.blinkL ? 0.12 : 1;
            right.scale.y = state.blinkR ? 0.12 : 1;
            lens.scale.y = state.blinkL ? 0.2 : 1;
            tentacle.visible = state.reach > 0.05;
            tentacle.rotation.z = -0.6 + state.reach * 0.4;
            suckers.forEach((s, i) => {
                s.visible = tentacle.visible;
                s.position.x = 0.62 + state.reach * 0.04;
                s.position.y = -0.38 + i * 0.05 + state.reach * 0.08;
            });
            pencil.visible = state.pencil > 0;
            pencil.position.y = 0.42 - state.pencil * 0.5;
            (ink.material as THREE.MeshBasicMaterial).opacity = state.ink;
            renderer.render(scene, camera);
        },
        dispose() {
            renderer.dispose();
        },
    };
}

export default function AbaMascot() {
    const tankRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        const tank = tankRef.current;
        if (!canvas || !tank) return;

        const canWebGL2 = !!canvas.getContext('webgl2');
        const view = canWebGL2 ? createThree(canvas) : createFallback(canvas);
        const state: MascotState = {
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
        let frame = 0;

        const resize = () => view.resize();
        resize();
        window.addEventListener('resize', resize);

        const look = (event: PointerEvent) => {
            const rect = tank.getBoundingClientRect();
            state.lookX = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
            state.lookY = ((event.clientY - rect.top) / rect.height - 0.5) * -2;
            state.asleep = false;
            idleAt = performance.now();
        };

        const dropPencil = () => {
            if (paused()) return;
            state.pencil = 0.01;
            gsap.to(state, { pencil: 1, duration: 0.45, yoyo: true, repeat: 1 });
        };

        const onDown = (event: PointerEvent) => {
            dragging = true;
            startX = event.clientX;
            moved = 0;
            look(event);
        };
        const onUp = () => {
            if (!dragging) return;
            dragging = false;
            const width = tank.getBoundingClientRect().width;
            if (moved > width * 0.37) dropPencil();
            else if (moved > 6) state.reach = 0;
        };
        const onMove = (event: PointerEvent) => {
            look(event);
            if (!dragging) return;
            moved = Math.abs(event.clientX - startX);
            if (moved > 6) state.reach = Math.min(1, moved / 80);
        };

        tank.addEventListener('pointermove', onMove);
        tank.addEventListener('pointerdown', onDown);
        window.addEventListener('pointerup', onUp);

        const lensBtn = tank.querySelector('[data-trick="lens"]');
        const winkBtn = tank.querySelector('[data-trick="wink"]');
        const suckerBtn = tank.querySelector('[data-trick="sucker"]');
        const tickleBtn = tank.querySelector('[data-trick="tickle"]');

        const onLens = (event: Event) => {
            if ((event as MouseEvent).detail === 2) dropPencil();
            else {
                state.blinkL = true;
                window.setTimeout(() => {
                    state.blinkL = false;
                }, 280);
            }
        };
        const onWink = () => {
            state.blinkR = true;
            window.setTimeout(() => {
                state.blinkR = false;
            }, 220);
        };
        const onSucker = () => {
            state.ink = 0.7;
            state.blinkL = true;
            state.blinkR = true;
            window.setTimeout(() => {
                state.ink = 0;
                state.blinkL = false;
                state.blinkR = false;
            }, 500);
        };
        const onBurst = () => {
            state.ink = 0.9;
            window.setTimeout(() => {
                state.ink = 0;
            }, 600);
        };
        const onBookPencil = () => dropPencil();
        const onFooterHide = () => {
            tank.style.opacity = document.body.classList.contains('aba-hide-peek') ? '0.35' : '1';
        };

        lensBtn?.addEventListener('click', onLens);
        winkBtn?.addEventListener('click', onWink);
        suckerBtn?.addEventListener('click', onSucker);
        tickleBtn?.addEventListener('click', dropPencil);
        document.addEventListener('aba-burst', onBurst);
        document.addEventListener('aba-book-pencil', onBookPencil);
        document.addEventListener('aba-footer-hide', onFooterHide);

        const io = new IntersectionObserver((entries) => {
            state.running = entries[0]?.isIntersecting ?? true;
        });
        io.observe(tank);

        const tick = (now: number) => {
            if (!paused() && now - idleAt > 16500) {
                state.asleep = true;
                state.blinkL = true;
                state.blinkR = true;
            }
            if (state.running) {
                if (paused()) view.draw({ ...state, lookX: 0, lookY: 0, reach: 0, pencil: 0, blinkL: false, blinkR: false });
                else view.draw(state);
            }
            frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);

        return () => {
            cancelAnimationFrame(frame);
            io.disconnect();
            window.removeEventListener('resize', resize);
            window.removeEventListener('pointerup', onUp);
            tank.removeEventListener('pointermove', onMove);
            tank.removeEventListener('pointerdown', onDown);
            lensBtn?.removeEventListener('click', onLens);
            winkBtn?.removeEventListener('click', onWink);
            suckerBtn?.removeEventListener('click', onSucker);
            tickleBtn?.removeEventListener('click', dropPencil);
            document.removeEventListener('aba-burst', onBurst);
            document.removeEventListener('aba-book-pencil', onBookPencil);
            document.removeEventListener('aba-footer-hide', onFooterHide);
            view.dispose();
        };
    }, []);

    return (
        <div className="aba-hero__tank" id="aba-tank" ref={tankRef}>
            <svg className="aba-hero__art aba-hero__art--wide" viewBox="0 78 724 461" aria-hidden="true">
                <image href="/assets/img/aba/wide.webp" width="724" height="2172" />
            </svg>
            <svg className="aba-hero__art aba-hero__art--phone" viewBox="0 86 724 537" aria-hidden="true">
                <image href="/assets/img/aba/phone.webp" width="724" height="2172" />
            </svg>
            <canvas className="aba-hero__canvas" id="aba-canvas" ref={canvasRef} aria-label="Drag a tentacle" />
            <button type="button" className="aba-zone aba-zone--lens" data-trick="lens" aria-label="Gold lens" />
            <button type="button" className="aba-zone aba-zone--wink" data-trick="wink" aria-label="Other eye" />
            <button type="button" className="aba-zone aba-zone--sucker" data-trick="sucker" aria-label="Glass sucker" />
            <button type="button" className="aba-zone aba-zone--tickle" data-trick="tickle" aria-label="Forehead" />
        </div>
    );
}
