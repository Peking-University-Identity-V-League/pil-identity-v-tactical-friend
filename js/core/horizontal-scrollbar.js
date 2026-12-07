const portraitLayout = globalThis.window?.matchMedia?.('(orientation: portrait) and (max-width: 768px)');

export function bindSettingsRowScrollbars(container, label) {
  for (const row of container.querySelectorAll('.tac-manage-entry:has(> .tac-display-row)')) {
    const scrollbar = bindPortraitScrollbar(row, label);
    if (!scrollbar) continue;
    row.classList.add('tac-settings-scroller');
    scrollbar.classList.add('tac-settings-scrollbar');
  }
}

export function bindPortraitScrollbar(scroller, label) {
  if (!portraitLayout) return null;

  const scrollbar = document.createElement('input');
  scrollbar.type = 'range';
  scrollbar.className = 'horizontal-scrollbar';
  scrollbar.min = '0';
  scrollbar.step = 'any';
  scrollbar.hidden = true;
  scrollbar.setAttribute('aria-label', label);
  scroller.after(scrollbar);

  const syncValue = () => { scrollbar.value = scroller.scrollLeft; };
  const syncSize = () => {
    const max = scroller.scrollWidth - scroller.clientWidth;
    scrollbar.hidden = !portraitLayout.matches || scroller.clientWidth === 0 || max <= 1;
    if (scrollbar.hidden) return;
    scrollbar.max = max;
    const thumbWidth = scrollbar.clientWidth * scroller.clientWidth / scroller.scrollWidth;
    scrollbar.style.setProperty('--scroll-thumb-width', `${thumbWidth}px`);
    syncValue();
  };
  scrollbar.addEventListener('input', () => { scroller.scrollLeft = scrollbar.valueAsNumber; });
  scroller.addEventListener('scroll', syncValue, { passive: true });
  const resize = new ResizeObserver(syncSize);
  resize.observe(scroller);
  for (const element of scroller.children) resize.observe(element);
  portraitLayout.addEventListener('change', syncSize);
  return scrollbar;
}
