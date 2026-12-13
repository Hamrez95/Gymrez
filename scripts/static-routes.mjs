import { mkdirSync, copyFileSync } from 'node:fs';

// Serve public entry shells with HTTP 200 on static hosts. The router and
// profile guards resolve all session data in the browser as before.
for (const route of ['dashboard','dashboard/00000000-0000-4000-8000-000000000001',
  'dashboard/00000000-0000-4000-8000-000000000002','workout','programs','progress','profile','login']) {
  mkdirSync('dist/'+route,{recursive:true});
  copyFileSync('dist/index.html','dist/'+route+'/index.html');
}
