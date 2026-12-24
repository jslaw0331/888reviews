/* "See the sources" opens the folded list it leads to. */
document.querySelectorAll('.checked a').forEach((link) => link.addEventListener('click', () => {
    document.getElementById(link.hash.slice(1)).querySelector('details').open = true;
}));
