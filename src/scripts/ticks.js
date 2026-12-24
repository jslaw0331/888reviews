/* A list under a heading that calls itself a checklist can be ticked, and so can the casino reviews' list of checks. */
document.querySelectorAll('.tiles').forEach((section) => {
    const title = section.querySelector('h2');
    const cells = [...section.querySelectorAll('.cells > *')];
    if (!title || !/checklist|^what to check before you deposit$/i.test(title.textContent.trim()) || cells.length < 3) return;
    const count = Object.assign(document.createElement('p'), { className: 'ticked' });
    count.setAttribute('role', 'status');
    const show = () => (count.textContent = `${cells.filter((cell) => cell.classList.contains('got')).length} of ${cells.length} done`);
    cells.forEach((cell, i) => {
        const box = Object.assign(document.createElement('input'), { type: 'checkbox', className: 'tick' });
        box.setAttribute('aria-label', (cell.querySelector('h3, strong') || cell).textContent.trim().slice(0, 80));
        box.dataset.n = i + 1;
        box.addEventListener('change', () => {
            cell.classList.toggle('got', box.checked);
            show();
        });
        cell.prepend(box);
    });
    section.classList.add('can-tick');
    section.querySelector('.cells').before(count);
    show();
});
