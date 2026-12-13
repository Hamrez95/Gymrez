import { readFileSync, writeFileSync, mkdirSync, copyFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { createHash } from 'node:crypto';

const source = 'vendor/gymmane/';
const target = 'public/illustrations/';
const files = JSON.parse(readFileSync(source+'manifest.json','utf8'));
const chunks = new Map();
for (const [path,[pack,offset,length,hash]] of Object.entries(files)) {
  if (!/^[\w/-]+\.(webp|jpg|png)$/.test(path) || !/^[a-z0-9-]+\.bin$/.test(pack)) throw Error(path);
  if (!chunks.has(pack)) chunks.set(pack,readFileSync(source+pack));
  const file = chunks.get(pack).subarray(offset,offset+length);
  if (createHash('sha256').update(file).digest('hex') !== hash) throw Error(path);
  mkdirSync(dirname(target+path),{recursive:true});
  writeFileSync(target+path,file);
}
for (const name of ['LICENSE','ADDITIONAL_TERMS.md','NOTICE.txt']) copyFileSync(source+name,target+name);
console.log('Verified and unpacked',Object.keys(files).length,'illustrations');

// Derive small, script-free poster SVGs. Full motion paths are still loaded on demand.
mkdirSync(target+'poses',{recursive:true});
for (const id of JSON.parse(readFileSync('src/features/training/atlas.json','utf8'))) {
  if(!/^[a-z0-9-]+$/.test(id)) throw Error('Invalid pose id');
  const path=readFileSync('public/atlas/'+id+'.txt','utf8').trim().split(/\r?\n/)[0];
  if(!/^[Mm][MmLlHhVvCcSsQqTtAaZz0-9eE+., -]+$/.test(path)) throw Error('Invalid path '+id);
  writeFileSync(target+'poses/'+id+'.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><title>GymMane / Workout Guide / Everkinetic / Open Exercise Art, CC BY-SA 4.0, tinted first frame. See ../../atlas/credits.txt</title><path fill-rule="evenodd" fill="#f3cfb6" d="'+path+'"/></svg>');
}
