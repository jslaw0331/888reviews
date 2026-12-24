/* The stamp card counts its stamps. */
const card = document.querySelector('.stamps');

if (card) {
    const ticks = [...card.querySelectorAll('input')];
    const say = card.querySelector('.stamps__say');
    const first = say.textContent;
    const words = { 5: 'five', 6: 'six' };
    card.addEventListener('change', () => {
        const count = ticks.filter((tick) => tick.checked).length;
        say.textContent = count === ticks.length ? `All ${words[count]} stamped.` : count ? `${count} of ${ticks.length} stamped.` : first;
    });
}
