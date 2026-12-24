/* The small tables play while they are pointed at; on touch screens a tap plays them, and another tap puts the cards back. */
document.querySelectorAll('.vtable').forEach((table) => {
    table.addEventListener('pointerup', (event) => event.pointerType !== 'mouse' && table.classList.toggle('go'));
});
