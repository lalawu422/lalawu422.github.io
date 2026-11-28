for (const [selectId, panelId] of [['region-scope','distance-bars'], ['pair-scope','priority-bar']]) {
  const select = document.getElementById(selectId);
  const panels = document.getElementById(panelId).querySelectorAll('[data-panel]');
  function showSelection() {
    for (const panel of panels) panel.hidden = panel.dataset.panel !== select.value;
  }
  select.addEventListener('change', showSelection);
  showSelection();
}
