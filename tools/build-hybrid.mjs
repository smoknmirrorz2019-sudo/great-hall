// Deliberately online-dependent fallback, NOT a self-contained sealed edition.
import {execFileSync} from 'node:child_process';import fs from 'node:fs/promises';import path from 'node:path';
await fs.access('dist-sealed/jewelry-studio/index.html').catch(()=>{throw Error('Run npm run build:sealed first to retrieve the pinned Jewelry Studio');});
const origin=new URL(process.env.GH_MEDIA_ORIGIN||'https://smoknmirrorz2019-sudo.github.io/great-hall/');
if(!origin.pathname.endsWith('/'))throw Error('GH_MEDIA_ORIGIN must end in /');
if(!['https:','http:'].includes(origin.protocol))throw Error('Use an HTTP(S) gateway URL');
execFileSync('npx',['vite','build','--outDir','dist-hybrid'],{stdio:'inherit',env:{...process.env,GH_MEDIA_ORIGIN:origin.href}});
async function strip(dir){for(const e of await fs.readdir(dir,{withFileTypes:true})){const f=path.join(dir,e.name);if(e.isDirectory())await strip(f);else if(/\.(webp|glb|mp4|webm|jpg|hdr)$/i.test(f))await fs.unlink(f);}}
await strip('dist-hybrid');
// Jewelry is a separately built app. Its base URL resolves its scripts, models,
// lighting and pictures against the selected media deployment without URL surgery.
await fs.mkdir('dist-hybrid/jewelry-studio/showcase',{recursive:true});
const jewelry=await fs.readFile('dist-sealed/jewelry-studio/index.html','utf8');
const base=new URL('jewelry-studio/',origin).href.replaceAll('&','&amp;').replaceAll('"','&quot;');
await fs.writeFile('dist-hybrid/jewelry-studio/index.html',jewelry.replace('<head>',`<head>\n  <base href="${base}">`));
// Three small images are referenced directly by the hall's procedural frames.
for(const name of ['03-winged-brooch-pearl-drop-photo-800.webp','07-tassel-pendant-photo-800.webp','08-coral-silver-panel-bracelet-photo-800.webp'])await fs.copyFile(`dist-sealed/jewelry-studio/showcase/${name}`,`dist-hybrid/jewelry-studio/showcase/${name}`);
console.log(`Hybrid media origin: ${origin.href}. Network access required; not a sealed archive.`);
