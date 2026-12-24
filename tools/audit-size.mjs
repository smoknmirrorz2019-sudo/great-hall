import fs from 'node:fs';import path from 'node:path';
const root=process.argv[2]||'dist-sealed';
const files=[];
function walk(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const p=path.join(dir,e.name);if(e.isDirectory())walk(p);else files.push({file:path.relative(root,p),bytes:fs.statSync(p).size});}}
walk(root);files.sort((a,b)=>b.bytes-a.bytes);
const types={};for(const f of files){const ext=path.extname(f.file)||'(none)';types[ext]=(types[ext]||0)+f.bytes;}
console.log(JSON.stringify({root,total:files.reduce((s,f)=>s+f.bytes,0),count:files.length,types,top20:files.slice(0,20),files},null,2));
