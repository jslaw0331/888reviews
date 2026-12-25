/**
 * The animation sheets are large (up to 1.6 MB), so none is fetched before the visitor does something.
 * With the browser's data saver on they are only fetched when their picture is pointed at or tapped.
 */
export const canHover = matchMedia('(hover: hover)').matches;

export const awake = new Promise((resolve) => {
    if (navigator.connection?.saveData) return;
    const signs = ['pointermove', 'pointerdown', 'keydown', 'scroll'];
    const wake = (event) => {
        // The scroll animations send scroll events of their own while they measure the page.
        if (event?.type === 'scroll' && (!event.isTrusted || scrollY === 0)) return;
        // A resting mouse gets a move event too when the page appears under it.
        if (event?.type === 'pointermove' && !event.movementX && !event.movementY) return;
        signs.forEach((sign) => removeEventListener(sign, wake));
        resolve();
    };
    signs.forEach((sign) => addEventListener(sign, wake, { passive: true }));
    if (scrollY > 0) wake();
});
