(function enhanceListingGrids() {
  const svg = (paths) =>
    `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

  const ICONS = {
    casino: svg('<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M8 9h8M8 13h5"/><circle cx="16.5" cy="13" r="1.2"/>'),
    wallet: svg('<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18"/><circle cx="16.5" cy="14.5" r="1.1"/>'),
    game: svg('<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="9" cy="9" r="1.1"/><circle cx="15" cy="9" r="1.1"/><circle cx="9" cy="15" r="1.1"/><circle cx="15" cy="15" r="1.1"/>'),
    score: svg('<path d="M4 19V9"/><path d="M10 19V5"/><path d="M16 19v-7"/><path d="M22 19H2"/>'),
    bonus: svg('<rect x="3" y="8" width="18" height="12" rx="2"/><path d="M12 8v12"/><path d="M3 12h18"/><path d="M12 8c-2.2-3.4-6-1.4-4.2 1.2C9.2 11 12 8 12 8Z"/><path d="M12 8c2.2-3.4 6-1.4 4.2 1.2C14.8 11 12 8 12 8Z"/>'),
    shield: svg('<path d="M12 3 5 6v6c0 4.2 2.8 7.4 7 8.5 4.2-1.1 7-4.3 7-8.5V6l-7-3Z"/><path d="m9 12 2 2 4-4"/>'),
    grid: svg('<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>'),
  };

  function pickIcon(table) {
    if (table.classList.contains('review-list-table')) return ICONS.casino;
    const heads = [...table.querySelectorAll('thead th')]
      .map((th) => (th.textContent || '').toLowerCase())
      .join(' ');
    if (/wallet|payment|duitnow|fpx|cashier|myr|touch/.test(heads)) return ICONS.wallet;
    if (/game|provider|rtp|slot|blackjack|roulette|baccarat/.test(heads)) return ICONS.game;
    if (/pillar|weight|score|method|status/.test(heads)) return ICONS.score;
    if (/bonus|wager|offer|play style|claim/.test(heads)) return ICONS.bonus;
    if (/licence|license|field|legal/.test(heads)) return ICONS.shield;
    return ICONS.grid;
  }

  function labelCells(table) {
    const heads = [...table.querySelectorAll('thead th')].map((th) => (th.textContent || '').trim());
    table.querySelectorAll('tbody tr').forEach((tr) => {
      [...tr.children].forEach((cell, index) => {
        if (cell.tagName === 'TD' && !cell.getAttribute('data-label') && heads[index]) {
          cell.setAttribute('data-label', heads[index]);
        }
      });
    });
  }

  function enhanceTable(table) {
    if (!(table instanceof HTMLTableElement) || table.dataset.refGrid === '1') return;
    const wrapped = table.closest('.live-casino-table-wrap');
    if (!wrapped && !table.matches('.live-casino-data-table, .review-list-table, .c27-table, .hwr-data-table')) return;
    table.dataset.refGrid = '1';
    table.classList.add('ref-grid-table');
    if (table.classList.contains('review-list-table')) table.classList.add('ref-grid-table--listing');
    labelCells(table);
    const icon = pickIcon(table);
    table.querySelectorAll('tbody tr').forEach((tr) => {
      if (tr.querySelector('.ref-grid-icon')) return;
      const badge = document.createElement('span');
      badge.className = 'ref-grid-icon';
      badge.setAttribute('aria-hidden', 'true');
      badge.innerHTML = icon;
      if (table.classList.contains('review-list-table')) {
        const link = tr.querySelector('.review-list-casino');
        if (link) {
          link.appendChild(badge);
          return;
        }
      }
      const cell = tr.querySelector('td');
      if (!cell) return;
      cell.insertBefore(badge, cell.firstChild);
    });
  }

  function enhanceAll(root) {
    const scope = root && root.querySelectorAll ? root : document;
    scope.querySelectorAll('table.live-casino-data-table, table.review-list-table, table.c27-table, table.hwr-data-table').forEach(enhanceTable);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => enhanceAll(document));
  } else {
    enhanceAll(document);
  }

  const observer = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      mutation.addedNodes.forEach((node) => {
        if (node.nodeType !== 1) return;
        if (node.matches && node.matches('table')) enhanceTable(node);
        else enhanceAll(node);
      });
    }
  });
  observer.observe(document.documentElement, { childList: true, subtree: true });
})();
