// Real to Reels Studio Alley: the lot (gate and map) or, with ?stage=1, the Previs Stage.
import './alley.css';

const params = new URLSearchParams(location.search);
const inFrame = window.top !== window.self;

// Stage 1 draws its set with WebGL 2 (three.js). Without it there is nothing to draw, so check first and
// show a real error state with a way back instead of importing the stage or leaving a bare error string.
function hasWebGL2() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2');
    if (!gl) return false;
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return true;
  } catch { return false; }
}

// Works as a standalone page and inside the hall's full-screen overlay (where the home link breaks out of the frame).
function stageErrorHtml() {
  return `
    <section class="stage-error" role="alert">
      <div class="se-card">
        <div class="se-kicker">Real to Reels Studio Alley &middot; Stage 1</div>
        <h1 class="se-title">Stage 1 could not open</h1>
        <p class="se-msg"></p>
        <p class="se-hint">The Previs Stage draws its street set with WebGL 2. Try a current version of Safari, Chrome, Edge or Firefox, with hardware acceleration turned on, then reload.</p>
        <div class="se-actions">
          <a class="se-btn primary" href="./">Back to the lot</a>
          <a class="se-btn" href="../"${inFrame ? ' target="_top"' : ''}>Back to the Great Hall</a>
          <button class="se-btn" type="button" id="se-retry">Reload Stage 1</button>
        </div>
      </div>
    </section>`;
}

if (params.get('stage') === '1') {
  document.title = 'Stage 1 · The Previs Stage · Real to Reels Studio Alley';
  const root = document.getElementById('stage');
  root.hidden = false;
  const showStageError = (what) => {
    root.innerHTML = stageErrorHtml();
    const msg = root.querySelector('.se-msg');
    if (msg) msg.textContent = what;
    const retry = root.querySelector('#se-retry');
    if (retry) retry.addEventListener('click', () => location.reload());
  };
  if (!hasWebGL2()) {
    showStageError('This browser could not start WebGL 2, so the stage cannot draw its set.');
  } else {
    import('./stage.js').then((m) => {
      try { m.startStage(root, { inFrame }); }
      catch (e) {
        console.error(e);
        showStageError('The stage stopped while it was starting: ' + String((e && e.message) || e));
      }
    }, (e) => {
      // The stage is its own chunk; a dropped connection can keep it from loading.
      console.error(e);
      showStageError('The stage code could not be loaded. Check your connection and try again.');
    });
  }
} else {
  const lot = document.getElementById('lot');
  lot.hidden = false;
  if (!inFrame) document.getElementById('to-hall').hidden = false;
  const bulbs = lot.querySelector('.bulbs');
  for (let i = 0; i < 28; i++) { const b = document.createElement('i'); b.style.setProperty('--i', i); bulbs.appendChild(b); }
}
