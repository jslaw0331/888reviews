/* One card at a time comes out of the wallet. */
const slots = [...document.querySelectorAll('.purse .slot')];
const pull = (slot) => slots.forEach((other) => {
    const button = other.querySelector('button');
    const out = other === slot && button.getAttribute('aria-expanded') !== 'true';
    button.setAttribute('aria-expanded', String(out));
    other.classList.toggle('out', out);
});
slots.forEach((slot) => slot.addEventListener('click', () => pull(slot)));
if (slots.length) pull(slots[0]);
