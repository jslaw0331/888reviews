document.addEventListener('DOMContentLoaded', () => {
    if (typeof lucide !== 'undefined') lucide.createIcons();

    document.querySelectorAll('.accordion-header').forEach((header) => {
        header.addEventListener('click', () => {
            const item = header.closest('.accordion-item');
            if (!item) return;
            const isActive = item.classList.contains('active');
            document.querySelectorAll('.accordion-item').forEach((acc) => {
                acc.classList.remove('active');
                const h = acc.querySelector('.accordion-header');
                if (h) h.setAttribute('aria-expanded', 'false');
            });
            if (!isActive) {
                item.classList.add('active');
                header.setAttribute('aria-expanded', 'true');
            }
        });
    });
});
