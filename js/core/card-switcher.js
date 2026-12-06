export function bindCardSwitcher(toolbar, onChange) {
  const buttons = toolbar.querySelectorAll('button[aria-controls]');
  for (const button of buttons) {
    button.addEventListener('click', () => {
      for (const candidate of buttons) {
        const selected = candidate === button;
        candidate.classList.toggle('active', selected);
        candidate.setAttribute('aria-pressed', String(selected));
        for (const id of candidate.getAttribute('aria-controls').split(/\s+/)) {
          const card = document.getElementById(id);
          card.hidden = !selected;
          if (selected) card.open = true;
        }
      }
      onChange?.(button);
    });
  }
}
