// Menfinity Suits — Quantum Fusion. Light client behaviour only: the page is complete static HTML,
// so the wing still reads with JavaScript off (and inside the Hall's overlay iframe).

// Inside the Great Hall's full-screen overlay the hall bar already carries "Back to the Hall",
// so the page's own links back to ../ are hidden there (navigating ../ inside an iframe would nest the hall).
if (window.self !== window.top) document.documentElement.classList.add('embedded');

const filter = document.querySelector('.filter');
const statusEl = document.getElementById('filter-status');
const collections = Array.from(document.querySelectorAll('.collection'));
const chips = filter ? Array.from(filter.querySelectorAll('.chip')) : [];

function countDesigns(list) {
  return list.reduce((n, col) => n + col.querySelectorAll('.design').length, 0);
}

function applyFilter(value) {
  for (const chip of chips) chip.setAttribute('aria-pressed', chip.dataset.filter === value ? 'true' : 'false');
  const shown = [];
  for (const col of collections) {
    const show = value === 'all' || col.dataset.collection === value;
    col.hidden = !show;
    if (show) shown.push(col);
  }
  if (!statusEl) return;
  const n = countDesigns(shown);
  if (value === 'all' || shown.length !== 1) {
    statusEl.textContent = `Showing all ${shown.length} collections \u00b7 ${n} proposed designs`;
  } else {
    statusEl.textContent = `Showing ${shown[0].dataset.name}: ${n} proposed design${n === 1 ? '' : 's'}`;
  }
}

if (filter && chips.length && collections.length) {
  filter.addEventListener('click', (e) => {
    const chip = e.target instanceof Element ? e.target.closest('.chip') : null;
    if (!chip) return;
    applyFilter(chip.dataset.filter || 'all');
  });
  // arrow keys move between chips, Home/End jump to the ends
  filter.addEventListener('keydown', (e) => {
    const i = chips.indexOf(document.activeElement);
    if (i < 0) return;
    let j = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (i + 1) % chips.length;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (i - 1 + chips.length) % chips.length;
    else if (e.key === 'Home') j = 0;
    else if (e.key === 'End') j = chips.length - 1;
    if (j >= 0) { e.preventDefault(); chips[j].focus(); }
  });
}
