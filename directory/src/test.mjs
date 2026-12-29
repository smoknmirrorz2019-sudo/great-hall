import { createRequire } from 'node:module';
import { readdirSync } from 'node:fs';
const require = createRequire('/workspace/work/gev/package.json');
const puppeteer = require('puppeteer-core');
const url = process.argv[2]; const shots = process.argv[3]; const prefix = process.argv[4]||'after';
const EXPECT = 67;
const base = '/workspace/work/chrome-hs/chrome-headless-shell';
const ver = readdirSync(base).find((d) => d.startsWith('linux'));
const exe = `${base}/${ver}/chrome-headless-shell-linux-arm64/chrome-headless-shell`;
let fails=0; const ok=(n,p,d='')=>{ if(!p)fails++; console.log(`${p?'PASS':'FAIL'} ${n}${d?' - '+d:''}`); };
const browser = await puppeteer.launch({ executablePath: exe, args: ['--no-sandbox','--disable-gpu'] });
for (const v of [{tag:'390',vp:{width:390,height:844,deviceScaleFactor:2,isMobile:true,hasTouch:true}},{tag:'1280',vp:{width:1280,height:900}}]) {
  const page = await browser.newPage(); await page.setViewport(v.vp);
  const errors=[]; page.on('pageerror',e=>errors.push(String(e))); page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  page.on('requestfailed',r=>errors.push('reqfail '+r.url()));
  await page.goto(url,{waitUntil:'networkidle0'});
  await page.screenshot({path:`${shots}/${prefix}-${v.tag}-top.png`});
  const cnt=()=>page.$$eval('#grid .card',a=>a.length);
  ok(`[${v.tag}] all rows`, await cnt()===EXPECT, String(await cnt()));
  const sw=await page.evaluate(()=>[document.documentElement.scrollWidth,window.innerWidth]);
  ok(`[${v.tag}] no h-scroll`, sw[0]<=sw[1], sw.join('/'));
  if (v.tag==='390'){ await page.click('#ftoggle'); }
  // search
  await page.type('#q','corpus'); await new Promise(r=>setTimeout(r,300));
  ok(`[${v.tag}] search corpus`, await cnt()===7, String(await cnt()));
  await page.click('#reset'); await new Promise(r=>setTimeout(r,100));
  ok(`[${v.tag}] reset`, await cnt()===EXPECT);
  // every chip
  const chips=await page.$$eval('.chip',a=>a.map(c=>[c.dataset.k,c.dataset.v,+c.querySelector('.c').textContent]));
  for (const [k,val,n] of chips){ await page.click(`.chip[data-k="${k}"][data-v="${val}"]`); const c=await cnt(); ok(`[${v.tag}] filter ${k}=${val||'all'}`, c===n && (val? c>0 : c===EXPECT), `${c} vs chip ${n}`); await page.click('#reset'); }
  const sums=await page.evaluate(()=>{const s={};['pillar','type','year'].forEach(k=>{s[k]=[...document.querySelectorAll(`.chip[data-k="${k}"]`)].filter(c=>c.dataset.v).reduce((a,c)=>a+ +c.querySelector('.c').textContent,0)});return s;});
  ok(`[${v.tag}] chip sums`, sums.pillar===EXPECT&&sums.type===EXPECT&&sums.year===EXPECT, JSON.stringify(sums));
  // combo
  await page.click('.chip[data-k="pillar"][data-v="rare"]'); await page.click('.chip[data-k="type"][data-v="image"]');
  ok(`[${v.tag}] rare+image`, await cnt()===10, String(await cnt())); await page.click('#reset');
  // sort
  await page.select('#sort','new'); const first=await page.$eval('#grid .card h3',h=>h.textContent); ok(`[${v.tag}] sort newest`, /SAOS Agent Orchestration Runbook/.test(first), first);
  await page.select('#sort','catalog');
  // drawer
  const card=await page.$('#grid .card'); await card.click(); await new Promise(r=>setTimeout(r,350));
  ok(`[${v.tag}] drawer open`, await page.$eval('#drawer',d=>d.open));
  if (v.tag==='390') await page.screenshot({path:`${shots}/${prefix}-390-drawer.png`});
  await page.click('#drNext'); ok(`[${v.tag}] drawer next`, /2 of 67/.test(await page.$eval('#drBody',b=>b.textContent)));
  await page.keyboard.press('Escape'); await new Promise(r=>setTimeout(r,200));
  ok(`[${v.tag}] Esc closes`, !(await page.$eval('#drawer',d=>d.open)));
  ok(`[${v.tag}] focus returned`, await page.evaluate(()=>document.activeElement&&document.activeElement.classList.contains('card')));
  // wing button + timeline
  await page.click('[data-wing="systems"]'); ok(`[${v.tag}] wing browse`, await cnt()===20); await page.click('#reset');
  await page.click('#timelineList [data-open]'); ok(`[${v.tag}] timeline opens`, await page.$eval('#drawer',d=>d.open)); await page.keyboard.press('Escape');
  // tap targets
  const small=await page.evaluate(()=>[...document.querySelectorAll('button,a.btn,.chip,select,input')].filter(e=>{const r=e.getBoundingClientRect();return r.width>0&&(r.height<44)}).map(e=>e.id||e.className||e.textContent.slice(0,20)));
  ok(`[${v.tag}] 44px targets`, small.length===0, small.slice(0,8).join(' | '));
  const sw2=await page.evaluate(()=>[document.documentElement.scrollWidth,window.innerWidth]);
  ok(`[${v.tag}] no h-scroll after`, sw2[0]<=sw2[1], sw2.join('/'));
  if (v.tag==='1280'){ await page.evaluate(()=>window.scrollTo(0,0)); await page.screenshot({path:`${shots}/${prefix}-1280-full.png`,fullPage:true}); }
  else await page.screenshot({path:`${shots}/${prefix}-390-full.png`,fullPage:true});
  await page.emulateMediaType('print'); const pt=await page.$eval('#printTable',e=>getComputedStyle(e).display+' '+e.querySelectorAll('tbody tr').length); ok(`[${v.tag}] print table`, pt==='block 67', pt); await page.emulateMediaType('screen');
  ok(`[${v.tag}] no console errors`, errors.length===0, errors.join(' ; '));
  await page.close();
}
await browser.close(); console.log(fails?`FAILS: ${fails}`:'ALL PASS'); process.exit(fails?1:0);
