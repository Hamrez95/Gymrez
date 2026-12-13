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
