import {chromium} from 'playwright';import fs from 'node:fs/promises';import path from 'node:path';
const [root='dist-sealed',name='after']=process.argv.slice(2);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||chromium.executablePath(),headless:true,args:['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const routes=['hall','corridor','dynasty','radio','terminal','tokenlab','founder','casbah','rotunda','organ','tech','hangar','jewelry','studio-alley','stage','newsroom'];
const results=[];await fs.mkdir('shots',{recursive:true});
for(const route of routes){
 const context=await browser.newContext({viewport:{width:1280,height:800}});const page=await context.newPage();const requests=new Map(),errors=[];
 page.on('response',async res=>{const url=new URL(res.url());if(!url.pathname.startsWith('/'+root+'/'))return;const rel=decodeURIComponent(url.pathname.slice(root.length+2))||'index.html';const file=rel.endsWith('/')?rel+'index.html':rel;const st=await fs.stat(path.join(root,file)).catch(()=>null);if(res.status()>=400)errors.push(`${res.status()} ${rel}`);else if(st?.isFile())requests.set(file,st.size);});
 page.on('pageerror',e=>errors.push(e.message));
 const url=route==='newsroom'?`newsroom/`:route==='stage'?`studio-alley/?stage=1`:`?room=${route}&q=${route==='organ'?'high':'low'}&intro=0`;
 await page.goto(`http://127.0.0.1:4173/${root}/${url}`,{waitUntil:'load',timeout:120000});
 if(!['stage','newsroom'].includes(route))await page.waitForFunction(()=>!!window.__hall,null,{timeout:180000,polling:100});
 if(!['stage','newsroom'].includes(route))await page.evaluate(()=>{window.__hall.app.autoRender=false;});
 await page.waitForTimeout(route==='hangar'?15000:route==='organ'?10000:3000);
 if(!['stage','newsroom'].includes(route)) {
  await page.waitForFunction(()=>{const h=window.__hall;return h.hq.art.pending()+h.casbah.art.pending()+h.organ.art.pending()+h.hangar.fleet.pending()===0;},null,{timeout:180000,polling:300});
  await page.evaluate(()=>{window.__hall.app.renderNextFrame=true;});
  await page.waitForTimeout(1000);
 }
 if(['hall','founder','casbah','organ','hangar','jewelry','studio-alley','stage'].includes(route))await page.screenshot({path:`shots/${name}-${route}.png`,timeout:120000});
 const state=await page.evaluate(()=>window.__hall?{room:window.__hall.room(),fleet:window.__hall.hangar?.fleet?{total:window.__hall.hangar.fleet.total,loaded:window.__hall.hangar.fleet.loaded(),failed:window.__hall.hangar.fleet.failed()}:undefined,organ:window.__hall.organ.art.live()}:{});
 results.push({route,bytes:[...requests.values()].reduce((a,b)=>a+b,0),requests:[...requests.keys()].sort(),errors,state});console.log(name,route,results.at(-1).bytes,JSON.stringify(errors));await context.close();
}
await browser.close();await fs.writeFile(`docs/size-audit/routes-${name}.json`,JSON.stringify(results,null,2)+'\n');if(results.some(r=>r.errors.length))process.exitCode=1;
