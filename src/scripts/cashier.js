/* The practice cashier: what the page says to do next for each answer. */
const NEXT = {
    label: ['The older name. It may still show, so go by what the cashier says.', 'The newer name. PayNet has been moving online banking checkouts to it.', 'Labels differ. Go by what the cashier shows, not by the logo on the page.'],
    listed: ['Good. Now check the limits and any fee before you pay.', "Stop there. A logo isn't proof that it works for your account."],
    risky: ["Don't. We can't verify unknown apps, and details you hand over are hard to take back.", "Good call. Don't give bank or ID details to an app you can't verify."],
};
document.querySelectorAll('[data-cashier]').forEach((screen) => {
    const picks = [...screen.querySelectorAll('button')];
    picks.forEach((button, i) => button.addEventListener('click', () => {
        picks.forEach((other) => other.setAttribute('aria-pressed', String(other === button)));
        screen.querySelector('p').textContent = NEXT[screen.dataset.cashier][i];
    }));
});

/* The licence badge turns over. */
document.querySelectorAll('.badge__card').forEach((card) => card.addEventListener('click', () => card.setAttribute('aria-pressed', String(card.getAttribute('aria-pressed') !== 'true'))));
