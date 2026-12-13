// Real to Reels Studio Alley: the lot (gate and map) or, with ?stage=1, the Previs Stage.
import './alley.css';

const params = new URLSearchParams(location.search);
const inFrame = window.top !== window.self;

if (params.get('stage') === '1') {
  document.title = 'Stage 1 · The Previs Stage · Real to Reels Studio Alley';
  const root = document.getElementById('stage');
  root.hidden = false;
  import('./stage.js').then((m) => m.startStage(root, { inFrame })).catch((e) => {
    root.innerHTML = '<div class="fatal">Stage 1 could not open: ' + String(e && e.message || e) + '</div>';
    console.error(e);
  });
} else {
  const lot = document.getElementById('lot');
  lot.hidden = false;
  if (!inFrame) document.getElementById('to-hall').hidden = false;
  const bulbs = lot.querySelector('.bulbs');
  for (let i = 0; i < 28; i++) { const b = document.createElement('i'); b.style.setProperty('--i', i); bulbs.appendChild(b); }
}
