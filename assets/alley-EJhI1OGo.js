const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./stage-BgpE6DHE.js","./rolldown-runtime-BLXQ4ufn.js"])))=>i.map(i=>d[i]);
import{t as e}from"./preload-helper-Do0izRBh.js";var t=new URLSearchParams(location.search),n=window.top!==window.self;function r(){try{let e=document.createElement(`canvas`).getContext(`webgl2`);if(!e)return!1;let t=e.getExtension(`WEBGL_lose_context`);return t&&t.loseContext(),!0}catch{return!1}}function i(){return`
    <section class="stage-error" role="alert">
      <div class="se-card">
        <div class="se-kicker">Real to Reels Studio Alley &middot; Stage 1</div>
        <h1 class="se-title">Stage 1 could not open</h1>
        <p class="se-msg"></p>
        <p class="se-hint">The Previs Stage draws its street set with WebGL 2. Try a current version of Safari, Chrome, Edge or Firefox, with hardware acceleration turned on, then reload.</p>
        <div class="se-actions">
          <a class="se-btn primary" href="./">Back to the lot</a>
          <a class="se-btn" href="../"${n?` target="_top"`:``}>Back to the Great Hall</a>
          <button class="se-btn" type="button" id="se-retry">Reload Stage 1</button>
        </div>
      </div>
    </section>`}if(t.get(`stage`)===`1`){document.title=`Stage 1 · The Previs Stage · Real to Reels Studio Alley`;let t=document.getElementById(`stage`);t.hidden=!1;let a=e=>{t.innerHTML=i();let n=t.querySelector(`.se-msg`);n&&(n.textContent=e);let r=t.querySelector(`#se-retry`);r&&r.addEventListener(`click`,()=>location.reload())};r()?e(()=>import(`./stage-BgpE6DHE.js`).then(e=>{try{e.startStage(t,{inFrame:n})}catch(e){console.error(e),a(`The stage stopped while it was starting: `+String(e&&e.message||e))}},e=>{console.error(e),a(`The stage code could not be loaded. Check your connection and try again.`)}),__vite__mapDeps([0,1]),import.meta.url):a(`This browser could not start WebGL 2, so the stage cannot draw its set.`)}else{let e=document.getElementById(`lot`);e.hidden=!1,n||(document.getElementById(`to-hall`).hidden=!1);let t=e.querySelector(`.bulbs`);for(let e=0;e<28;e++){let n=document.createElement(`i`);n.style.setProperty(`--i`,e),t.appendChild(n)}}