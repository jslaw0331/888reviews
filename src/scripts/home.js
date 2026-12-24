import '../styles/mascot.css';

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const host = document.getElementById('aba-host');

/* ---------- casino popup ---------- */

const loaded = new Map();
function loadBody(pop) {
    const slot = pop.querySelector('[data-body]');
    if (!slot || loaded.has(slot)) return;
    loaded.set(slot, true);
    fetch(slot.dataset.body)
        .then((res) => (res.ok ? res.text() : Promise.reject(res.status)))
        .then((html) => {
            const page = new DOMParser().parseFromString(html, 'text/html');
            const parts = [...page.querySelectorAll('#cr-review > *')];
            if (!parts.length) throw new Error('empty review');
            slot.replaceChildren(...parts.map((n) => document.importNode(n, true)));
            slot.querySelectorAll('.ab').forEach((img) => img.remove());
            slot.querySelectorAll('.art, .stage').forEach((n) => n.remove());
            slot.querySelectorAll('[id]').forEach((n) => n.removeAttribute('id'));
        })
        .catch(() => {
            loaded.delete(slot);
            slot.innerHTML = `<p>The full review didn't load. <a href="${slot.dataset.body}">Open the review page</a> instead.</p>`;
        });
}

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
    loadBody(pop);
    pop.showModal();
    document.documentElement.classList.add('locked');
    pop.querySelector('.pop__scroll').scrollTop = 0;
    if (still) return;
    pop.animate([{ transform: startOf(pop, from), opacity: 0.2, borderRadius: '90px' }, { opacity: 1, offset: 0.35 }, { transform: 'none', opacity: 1 }], {
        duration: 620,
        easing: 'cubic-bezier(.2, 1.25, .35, 1)',
    });
    pop.querySelectorAll('.pop__logo, .pop__head > *, .facts > div').forEach((el, i) => {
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
        opener?.querySelector?.('button')?.focus({ preventScroll: true });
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

const rows = [...document.querySelectorAll('.arch tbody tr')];
const buttons = [...document.querySelectorAll('[data-filter]')];
buttons.forEach((button) => {
    button.addEventListener('click', () => {
        // Rows still waiting for their scroll entrance must not stay invisible.
        rows.forEach((row) => row.removeAttribute('style'));
        const before = new Map(rows.map((row) => [row, row.hidden ? null : row.getBoundingClientRect().top]));
        buttons.forEach((b) => b.setAttribute('aria-pressed', String(b === button)));
        rows.forEach((row) => {
            row.hidden = button.dataset.filter !== 'all' && row.dataset.status !== button.dataset.filter;
        });
        if (still) return;
        dispatchEvent(new CustomEvent('page-height'));
        let n = 0;
        rows.filter((row) => !row.hidden).forEach((row) => {
            const was = before.get(row);
            const now = row.getBoundingClientRect().top;
            if (now > innerHeight + 200) return;
            const from = was === null ? { opacity: 0, transform: 'translateX(-28px)' } : { transform: `translateY(${was - now}px)` };
            row.animate([from, { opacity: 1, transform: 'none' }], { duration: 440, delay: was === null ? n * 25 : 0, easing: 'cubic-bezier(.2, 1, .3, 1)', fill: 'backwards' });
            n += 1;
        });
    });
});
