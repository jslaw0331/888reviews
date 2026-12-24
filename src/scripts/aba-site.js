(function () {
    const root = document.documentElement;
    root.classList.remove('still');
    localStorage.removeItem('aba-motion');

    const nightBtn = document.getElementById('aba-night-btn');
    nightBtn?.addEventListener('click', () => {
        const on = document.body.classList.toggle('aba-night');
        nightBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });

    const mailBtn = document.getElementById('aba-mail-btn');
    mailBtn?.addEventListener('click', (event) => {
        event.preventDefault();
        const plane = document.createElement('div');
        plane.className = 'aba-plane';
        plane.textContent = '✈';
        plane.style.left = `${event.clientX}px`;
        plane.style.top = `${event.clientY}px`;
        document.body.appendChild(plane);
        plane.animate(
            [
                { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
                { transform: 'translate(180px,-160px) rotate(18deg)', opacity: 0 },
            ],
            { duration: 900, easing: 'ease-out' },
        ).onfinish = () => {
            plane.remove();
            window.location.href = '/contact';
        };
    });

    const peekBtn = document.getElementById('aba-peek-btn');
    peekBtn?.addEventListener('click', () => {
        document.body.classList.toggle('aba-hide-peek');
        const peek = document.querySelector('.aba-footer__peek');
        if (peek) peek.style.transform = document.body.classList.contains('aba-hide-peek') ? 'translateY(28%)' : '';
        document.dispatchEvent(new CustomEvent('aba-footer-hide'));
    });
})();
