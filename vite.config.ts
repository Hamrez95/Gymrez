import illustrations from './vendor/gymmane/manifest.json';
import {poseFrames} from './src/features/training/poseFrames';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/',
  plugins: [react(), tailwindcss(), {
    name: 'gymrez-private-shell-cache',
    generateBundle(_options, bundle) {
      const base = process.env.VITE_BASE_PATH || '/';
      const assets = [...Object.keys(bundle).filter(path => !path.endsWith('.map')).map(path => base + path), ...['icon.svg', 'icon-192.png', 'icon-512.png', 'manifest.webmanifest'].map(path => base + path)];
      const publicArt = Object.fromEntries(Object.entries(illustrations)
        .filter(([path])=>/^(food|badges)\/[\w-]+\.webp$/.test(path))
        .map(([path,entry])=>[base+'illustrations/'+path,entry[3]]));
      const version = Object.keys(bundle).find(path => path.startsWith('assets/index-') && path.endsWith('.js')) || 'shell';
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: `
const readFrames = ${poseFrames.toString()};
const ART = ${JSON.stringify(publicArt)};
async function matchesArt(response,expected) {
  if(response.status!==200 || response.headers.get('content-type')?.split(';')[0]!=='image/webp') return false;
  const bytes=await response.clone().arrayBuffer();
  const hash=await crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('')===expected;
}
const CACHE = 'gymrez-shell-v4-${version}';
const BASE = ${JSON.stringify(base)};
const ASSETS = ${JSON.stringify(assets)};
self.addEventListener('install', event => event.waitUntil(caches.open(CACHE).then(cache => cache.addAll([...ASSETS,BASE]))));
self.addEventListener('activate', event => event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key.startsWith('gymrez-shell-') && key !== CACHE).map(key => caches.delete(key)))).then(() => self.clients.claim())));
self.addEventListener('message', event => { if(event.data === 'SKIP_WAITING') self.skipWaiting(); });
// Serve only the public entry document. React resolves the original URL and
// the account guard still fetches membership independently of this cache.
const entries = new Set(['','dashboard','programs','workout','progress','profile','login']);
async function appShell(){
  const cache=await caches.open(CACHE).catch(()=>null);
  const local=await cache?.match(BASE,{ignoreVary:true}).catch(()=>undefined);
  if(local)return local;
  try{
    const response=await fetch(BASE,{cache:'no-cache',credentials:'omit'});
    if(response.status===200 && response.headers.get('content-type')?.startsWith('text/html')){
      if(cache)await cache.put(BASE,response.clone()).catch(()=>{});
      return response;
    }
  }catch{ /* The browser may have evicted the shell while offline. */ }
  return new Response('برای دریافت اولیهٔ اپ به اینترنت وصل شو.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
}
self.addEventListener('fetch', event => {
 if(event.request.method !== 'GET') return;
 const url = new URL(event.request.url);
 if(url.origin !== self.location.origin) return;
 if(event.request.mode === 'navigate') {
  if(!url.pathname.startsWith(BASE))return;
  const path=url.pathname.slice(BASE.length).replace(/[/]$/,'');
  if(entries.has(path)||/^dashboard[/][a-f0-9-]{36}$/i.test(path))event.respondWith(appShell());
 } else if(url.pathname.startsWith(BASE) && !url.search && (ART[url.pathname] || /^(atlas\\/[a-z0-9-]+[.]txt|illustrations\\/(poses\\/[a-z0-9-]+[.]svg|img\\/runner[.]png))$/.test(url.pathname.slice(BASE.length)))) {
  event.respondWith(caches.open(CACHE).then(async cache => {
    const hit = await cache.match(event.request);
    if(hit) return hit;
    const response = await fetch(event.request);
    if(ART[url.pathname]) {
      if(await matchesArt(response,ART[url.pathname]).catch(()=>false)) {
        await cache.put(event.request,response.clone()).catch(()=>{});
      }
      return response;
    }
    if(response.ok && ['text/plain','image/svg+xml','image/png'].includes(response.headers.get('content-type')?.split(';')[0]??'')) {
      // A truncated 200 must not permanently break the player's retry action.
      const pose = url.pathname.startsWith(BASE+'atlas/') && !url.pathname.endsWith('/credits.txt');
      if(response.status===200 && (!pose || readFrames(await response.clone().text().catch(() => '')))) {
        await cache.put(event.request,response.clone()).catch(() => {});
      }
    }
    return response;
  }));
 } else if(ASSETS.includes(url.pathname)) {
  // Only immutable public shell assets are eligible; API/auth/media requests never enter this cache.
  // CORS Vary: Origin can differ between precache fetches and module/style requests.
  event.respondWith(caches.open(CACHE).then(cache => cache.match(event.request, {ignoreVary:true})).then(cached => cached || fetch(event.request)));
 }
});
` });
    },
  }],
  test: { environment: 'node', include: ['tests/unit/**/*.test.ts'] },
});
