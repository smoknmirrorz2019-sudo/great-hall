// Exclusive disk budgets, not network-transfer estimates. Shared assets count once.
import fs from 'node:fs';import path from 'node:path';import {createHash} from 'node:crypto';
const original=JSON.parse(fs.readFileSync('docs/size-audit/deployed.json'));
const optimized=JSON.parse(fs.readFileSync('docs/size-audit/sealed.json'));
const hashes=new Map();
function scan(dir){for(const e of fs.readdirSync(dir,{withFileTypes:true})){const f=path.join(dir,e.name);if(e.isDirectory())scan(f);else hashes.set(createHash('sha256').update(fs.readFileSync(f)).digest('hex'),f);}}
scan('src');
function bucket(file){
 if(file.startsWith('jewelry-studio/'))return 'Jewelry Studio';
 if(file.startsWith('studio-alley/')||/^assets\/(alley|stage)-/.test(file))return 'Studio Alley / Stage 1';
 if(file.startsWith('newsroom/')||/^assets\/newsroom-/.test(file))return 'Newsroom';
 const full=path.join('.baseline-site',file);
 const source=fs.existsSync(full)?hashes.get(createHash('sha256').update(fs.readFileSync(full)).digest('hex')):null;
 if(source?.startsWith('src/hangar/')||file.includes('meshopt_decoder'))return 'Hangar';
 if(source?.startsWith('src/organ/'))return 'Organ Loft';
 if(source?.startsWith('src/casbah/'))return 'Casbah / Rotunda';
 if(source?.startsWith('src/rooms/dirttt-nap-radio/'))return 'Radio Studio';
 if(source?.startsWith('src/art/founder/'))return 'Founder Office';
 if(source?.startsWith('src/art/'))return 'HQ art (shared offices)';
 if(source?.startsWith('src/intro/'))return 'Arrival intro';
 return 'Shared hall code / styles / entry';
}
const groups={};
for(const [key,data] of [['before',original],['after',optimized]])for(const f of data.files){const g=bucket(f.file);groups[g]||={before:0,after:0};groups[g][key]+=f.bytes;}
console.log(JSON.stringify(groups,null,2));
