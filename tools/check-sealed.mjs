// Structural regression checks against a reference deployment, including every
// untouched geometry byte and every animated frame's timing.
import fs from 'node:fs/promises';import path from 'node:path';import assert from 'node:assert/strict';import sharp from 'sharp';
const [reference='.baseline-site',edition='dist-sealed']=process.argv.slice(2);
function parse(b){const n=b.readUInt32LE(12);return {json:JSON.parse(b.subarray(20,20+n)),bin:b.subarray(28+n)};}
async function walk(dir){let out=[];for(const e of await fs.readdir(dir,{withFileTypes:true})){const p=path.join(dir,e.name);out.push(...(e.isDirectory()?await walk(p):[p]));}return out;}
let models=0,animations=0,images=0;
for(const file of await walk(edition)){
 const rel=path.relative(edition,file),old=path.join(reference,rel);
 if(!await fs.stat(old).catch(()=>null))continue;
 const [a,b]=await Promise.all([fs.readFile(old),fs.readFile(file)]);
 if(file.endsWith('.glb')){
  const x=parse(a),y=parse(b);assert.equal(y.bin.length,y.json.buffers[0].byteLength,rel);
  for(const key of ['accessors','meshes','materials','nodes','scenes','skins','animations','textures','samplers'])assert.deepEqual(x.json[key],y.json[key],rel+' '+key);
  const imageViews=new Set((x.json.images||[]).map(i=>i.bufferView));
  for(let i=0;i<x.json.bufferViews.length;i++){
   const v=x.json.bufferViews[i],w=y.json.bufferViews[i];
   if(v.buffer===0&&!imageViews.has(i))assert.deepEqual(x.bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength),y.bin.subarray(w.byteOffset||0,(w.byteOffset||0)+w.byteLength),rel+' view '+i);
   const p=v.extensions?.EXT_meshopt_compression,q=w.extensions?.EXT_meshopt_compression;
   if(p)assert.deepEqual(x.bin.subarray(p.byteOffset,p.byteOffset+p.byteLength),y.bin.subarray(q.byteOffset,q.byteOffset+q.byteLength),rel+' compressed geometry '+i);
  }
  for(let i=0;i<(x.json.images||[]).length;i++){
   const v=x.json.bufferViews[x.json.images[i].bufferView],w=y.json.bufferViews[y.json.images[i].bufferView];
   const p=x.bin.subarray(v.byteOffset||0,(v.byteOffset||0)+v.byteLength),q=y.bin.subarray(w.byteOffset||0,(w.byteOffset||0)+w.byteLength);
   await sharp(q).stats();if(/normal/i.test(x.json.images[i].name||''))assert.deepEqual(p,q,rel+' normal');
  }
  models++;
 }
 if(file.endsWith('.webp')){
  const [x,y]=await Promise.all([sharp(a,{animated:true}).metadata(),sharp(b,{animated:true}).metadata()]);
  for(const key of ['width','height','pages','pageHeight','loop','delay'])assert.deepEqual(x[key],y[key],rel+' '+key);
  await sharp(b,{animated:true}).stats();images++;if(x.pages>1)animations++;
 }
}
console.log(JSON.stringify({models,images,animations,result:'PASS: geometry, normal maps, artwork dimensions and animation timing preserved; all optimized textures decode'},null,2));
