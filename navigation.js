(() => {
  const current = new URL(location.href);
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || link.target === '_blank' || link.hasAttribute('download')) return;
    const next = new URL(link.href, current);
    if (next.origin !== current.origin) return;
    if (next.pathname === current.pathname && next.search === current.search) {
      link.classList.add('anchor-selected');
      setTimeout(() => link.classList.remove('anchor-selected'), 900);
      document.querySelector('.mobile-menu[open]')?.removeAttribute('open');
      return;
    }
    document.body.classList.add('navigation-pending');
  });
  addEventListener('pageshow', () => document.body.classList.remove('navigation-pending'));
})();
