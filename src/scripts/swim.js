/* Ah Ba swims along the bottom of the window as far as you have read. */
const swim = document.querySelector('.swim');
const text = document.querySelector('.scenes');
const last = document.querySelector('.onward, .others');
let waiting = false;
const move = () => {
    waiting = false;
    const from = text.getBoundingClientRect().top - innerHeight * 0.5;
    const to = last.getBoundingClientRect().top - innerHeight * 0.9;
    const read = Math.min(1, Math.max(0, -from / (to - from)));
    swim.style.setProperty('--read', read);
    swim.classList.toggle('on', from < 0 && last.getBoundingClientRect().top > innerHeight * 0.45);
};
const later = () => {
    if (!waiting) requestAnimationFrame(move);
    waiting = true;
};
addEventListener('scroll', later, { passive: true });
addEventListener('resize', later);
move();
