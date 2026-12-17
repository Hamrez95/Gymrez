import {createHash} from 'node:crypto';
import { expect, test, type BrowserContext, type Page } from '@playwright/test';
import type { Workout } from '../../src/features/training/trainingModel';

test.afterEach(async ({ page }, info) => {
  if (info.status !== info.expectedStatus) console.log('Synthetic sync page at failure:', await page.locator('body').innerText().catch(() => 'unavailable'));
});

// Entirely synthetic API and identity. No production credentials or personal data.
const profileId = '11111111-1111-4111-8111-111111111111';
const householdId = '22222222-2222-4222-8222-222222222222';
const userId = '33333333-3333-4333-8333-333333333333';
const day = { title: 'جلسهٔ آزمایشی', warmup: '', exercises: [{ name: 'پرس آزمایشی', label: 'Synthetic press', sets: 2, target: '8–12', rest: 0, muscles: ['chest'], assists: [] }] };
type Row = { id: string; profile_id: string; plan_snapshot: Workout; revision: number; status: string };

async function installDevice(context: BrowserContext, records: Map<string, Row>, readings: Record<string, unknown>[], routineDay=day,seedSession=true) {
  let disconnected = false;
  const expiry = Math.floor(Date.now() / 1000) + 86400;
  const token = ['eyJhbGciOiJIUzI1NiJ9', Buffer.from(JSON.stringify({ sub: userId, exp: expiry, role: 'authenticated' })).toString('base64url'), 'synthetic-signature'].join('.');
  await context.addInitScript(({ token, expiry, userId, seedSession }) => {
    const key = 'sb-gymrez-test-auth-token';
    if (seedSession && !localStorage.getItem(key)) localStorage.setItem(key, JSON.stringify({ access_token: token, refresh_token: 'synthetic-refresh', token_type: 'bearer', expires_at: expiry, expires_in: 86400, user: { id: userId, aud: 'authenticated', role: 'authenticated', email: 'synthetic@example.invalid', app_metadata: {}, user_metadata: {}, created_at: '2026-01-01T00:00:00Z' } }));
    Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => localStorage.getItem('synthetic-offline') !== 'true' });
  }, { token, expiry, userId, seedSession });
  await context.route('https://gymrez-test.supabase.co/**', async route => {
    if (disconnected) { await route.abort('internetdisconnected'); return; }
    const request = route.request(), url = new URL(request.url());
    const path = url.pathname;
    const json = (body: unknown, status = 200) => route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
    if (path.includes('/storage/')) { await json({ message: 'No synthetic avatar', statusCode: '404', error: 'not_found' }, 404); return; }
    if (path.endsWith('/household_members')) { await json([{ household_id: householdId }]); return; }
    if (path.endsWith('/profiles')) {
      const profile = { id: profileId, household_id: householdId, display_name: 'hamrez95' };
      await json(request.headers().accept?.includes('vnd.pgrst.object') ? profile : [profile]); return;
    }
    if (path.endsWith('/programs')) {
      await json([{ archive_checksum: 'synthetic-program', status: 'active', archive_metadata: { title: 'برنامهٔ آزمایشی', filename: 'synthetic.pdf', training: { weeks: 4, guide: [], days: [routineDay] } } }]); return;
    }
    if (path.endsWith('/body_measurements')) {
      if (request.method() === 'POST') {
        const body = request.postDataJSON() as Record<string, unknown>;
        const existing = readings.find(row => row.id === body.id);
        if (existing) { await json({ code: '23505', message: 'Duplicate' }, 409); return; }
        readings.push(body); await json([{ id: body.id }], 201); return;
      }
      const id = url.searchParams.get('id')?.slice(3);
      await json(id ? readings.find(row => row.id === id) ?? null : readings); return;
    }
    if (path.endsWith('/workout_sessions')) {
      if (request.method() === 'POST') {
        const body = request.postDataJSON() as Row;
        if ([...records.values()].some(row => row.status === 'active')) { await json({ code: '23505', message: 'Active session' }, 409); return; }
        records.set(body.id, { ...body, revision: 1, status: 'active' });
        await json(null, 201); return;
      }
      const id = url.searchParams.get('id')?.slice(3);
      if (id) { await json(records.get(id) ?? null); return; }
      await json([...records.values()]); return;
    }
    if (path.endsWith('/rpc/save_workout_snapshot')) {
      const body = request.postDataJSON() as { p_id: string; p_revision: number; p_snapshot: Workout };
      const row = records.get(body.p_id)!;
      if (JSON.stringify(row.plan_snapshot) === JSON.stringify(body.p_snapshot)) { await json(row.revision); return; }
      if (row.revision !== body.p_revision || row.status !== 'active') { await json({ code: 'P0001', message: 'Session conflict' }, 400); return; }
      row.revision += 1; row.plan_snapshot = body.p_snapshot; row.status = body.p_snapshot.finished ? 'completed' : 'active';
      await json(row.revision); return;
    }
    await json({ message: 'Unexpected synthetic endpoint: ' + path }, 500);
  });
  return async (page: Page, offline: boolean) => {
    const production = new URL(page.url()).port === '4174';
    if (production && offline) await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller) await new Promise<void>(resolve => navigator.serviceWorker.addEventListener('controllerchange', () => resolve(), { once: true }));
    });
    if (production && offline) {
      const cache = await page.evaluate(async () => ({
        controller: navigator.serviceWorker.controller?.scriptURL,
        required: Array.from(document.querySelectorAll<HTMLScriptElement | HTMLLinkElement>('script[src],link[rel=stylesheet]')).map(element => element instanceof HTMLScriptElement ? element.src : element.href),
        stored: (await Promise.all((await caches.keys()).map(async key => (await (await caches.open(key)).keys()).map(request => request.url)))).flat(),
      }));
      console.log('Synthetic PWA cache:', cache);
      expect(cache.stored).toEqual(expect.arrayContaining(cache.required));
    }
    // Prepare the simulated link before Chromium emits its native connectivity event.
    disconnected = offline;
    await page.evaluate(value => localStorage.setItem('synthetic-offline', String(value)), offline);
    if (production) await context.setOffline(offline);
    else await page.evaluate(value => window.dispatchEvent(new Event(value ? 'offline' : 'online')), offline);
  };
}

test('two private devices recover API outage and reload, reject conflicts, then sync sets and measurements', async ({ page, browser }, testInfo) => {
  page.on('requestfailed', request => console.log('Synthetic failed request:', request.url(), request.failure()?.errorText));
  page.on('pageerror', error => console.log('Synthetic browser error:', error.message));
  page.on('console', message => { if (message.type() === 'error') console.log('Synthetic console error:', message.text()); });
  const records = new Map<string, Row>(), readings: Record<string, unknown>[] = [];
  const disconnect = await installDevice(page.context(), records, readings);
  const second = await browser.newContext({ baseURL: String(testInfo.project.use.baseURL ?? 'http://127.0.0.1:4173'), viewport: { width: 412, height: 915 } });
  const peer = await second.newPage();
  await installDevice(second, records, readings);
  async function openWorkout(target: Page) {
    await target.goto('/');
    await expect(target.getByRole('button', { name: /خروج از حساب/ })).toBeVisible();
    await target.getByRole('button', { name: 'ورود به پروفایل hamrez95' }).click();
    await target.getByRole('link', { name: /^(شروع تمرین|ادامهٔ تمرین)$/ }).click();
  }
  async function log(target: Page, reps: string) {
    const counter = target.getByText(/^[۰-۹]+ از [۰-۹]+ ست و نوبت ثبت شده$/);
    const before = await counter.innerText();
    await target.getByRole('spinbutton', { name: 'تکرار', exact: true }).fill(reps);
    await target.getByRole('button', { name: 'ثبت ست', exact: true }).click();
    await expect(counter).not.toHaveText(before);
  }
  const status = page.getByRole('complementary', { name: 'همگام‌سازی' });
  await openWorkout(page);
  await page.getByRole('button', { name: 'شروع تمرین', exact: true }).click();
  await expect(status).toContainText('تغییر ارسال‌نشده‌ای');
  await expect.poll(() => records.size).toBe(1);
  await openWorkout(peer);
  await disconnect(page, true);
  await log(page, '9');
  await expect(status).toContainText('آفلاین');
  await page.reload();
  await expect(page.getByText('۱ از ۲ ست و نوبت ثبت شده', { exact: true })).toBeVisible();
  await log(peer, '12');
  await expect.poll(() => [...records.values()][0].revision).toBe(2);
  await disconnect(page, false);
  await page.getByRole('button', { name: 'همگام‌سازی', exact: true }).click();
  await expect(status).toContainText('تعارض با نسخهٔ سرور');
  await status.locator('details').first().locator('summary').click();
  await page.screenshot({ path: `docs/implementation/evidence/T17/conflict-${testInfo.project.name}.png`, fullPage: true });
  await page.getByRole('button', { name: 'انتخاب نسخهٔ سرور', exact: true }).click();
  await page.getByRole('button', { name: 'تأیید انتخاب نسخهٔ سرور' }).click();
  await expect(status).toContainText('تغییر ارسال‌نشده‌ای');
  await expect(page.getByRole('spinbutton', { name: 'تکرار', exact: true })).toHaveValue('12');
  await disconnect(page, true);
  await log(page, '8');
  await page.getByRole('button', { name: 'پایان و ذخیرهٔ جلسه' }).click();
  await expect(page.getByText(/ست‌ها و نوبت‌های ثبت‌شده در/)).toBeVisible();
  await page.reload();
  await expect(page.getByText(/ست‌ها و نوبت‌های ثبت‌شده در/)).toBeVisible();
  await page.screenshot({ path: `docs/implementation/evidence/T17/pending-${testInfo.project.name}.png`, fullPage: true });
  await disconnect(page, false);
  await page.getByRole('button', { name: 'همگام‌سازی', exact: true }).click();
  await expect(status).toContainText('تغییر ارسال‌نشده‌ای');
  expect([...records.values()][0].plan_snapshot.sets.map(row => row.amount)).toEqual([12, 8]);
  expect([...records.values()][0].status).toBe('completed');
  await peer.reload();
  await expect(peer.getByText(/ست‌ها و نوبت‌های ثبت‌شده در/)).toBeVisible();
  await page.getByRole('link', { name: 'پیشرفت', exact: true }).click();
  await page.getByRole('button', { name: 'ثبت اندازه‌گیری جدید' }).click();
  await disconnect(page, true);
  await page.getByRole('textbox', { name: 'وزن · کیلوگرم', exact: true }).fill('۷۲٫۰');
  await page.getByRole('button', { name: 'ذخیرهٔ اندازه‌گیری' }).click();
  await expect(page.getByText('اندازه‌گیری روی دستگاه ذخیره شد؛ وضعیت ارسال به سرور در بخش همگام‌سازی است.')).toBeVisible();
  await page.reload();
  await expect(page.getByRole('img', { name: 'نمودار وزن' })).toBeVisible();
  await disconnect(page, false);
  await page.getByRole('button', { name: 'همگام‌سازی', exact: true }).click();
  await expect(status).toContainText('تغییر ارسال‌نشده‌ای');
  expect(readings).toHaveLength(1);
  await second.close();
});

test('slow profile read, HTTP denial, retry and session restoration', async ({page,context})=>{
  await installDevice(context,new Map(),[]);
  let denied=true;
  const membership='https://gymrez-test.supabase.co/rest/v1/household_members**';
  await context.route(membership,async route=>{
    if(!denied) return route.fallback();
    await new Promise(resolve=>setTimeout(resolve,700));
    await route.fulfill({status:403,json:{code:'42501',message:'synthetic permission denial'}});
  });
  await page.goto('/');
  await expect(page.getByText('در حال دریافت پروفایل‌های مجاز…')).toBeVisible();
  const enter=page.getByRole('button',{name:/ورود به پروفایل/});
  const retry=page.getByRole('button',{name:'تلاش دوباره برای دریافت پروفایل‌ها'});
  await expect(retry).toBeVisible({timeout:12000});
  await expect(enter).toHaveCount(0);
  denied=false;
  await retry.click();
  await expect(enter).toHaveCount(1);
  await enter.click();
  await expect(page.locator('.pulse-folder')).toHaveText([/جلسهٔ آزمایشی/]);
  await page.reload();
  await expect(page.getByRole('button',{name:/خروج از حساب/})).toBeVisible();
  await expect(page.locator('.pulse-folder')).toHaveText([/جلسهٔ آزمایشی/]);
});

test('invalid HTTP 200 pose can be retried and the corrected frames survive offline',async({page,context},info)=>{
  test.skip(info.project.name!=='pwa-offline','Requires the built service worker');
  await page.goto('/');
  await page.getByRole('button',{name:'ورود به پروفایل hamrez95'}).click();
  await page.evaluate(async()=>{
    await navigator.serviceWorker.ready;
    if(!navigator.serviceWorker.controller) await new Promise<void>(resolve=>navigator.serviceWorker.addEventListener('controllerchange',()=>resolve(),{once:true}));
  });
  const path='/atlas/hammer-curl.txt';
  let requests=0;
  await context.route('**'+path,async route=>{
    requests++;
    if(requests===1) return route.fulfill({status:200,contentType:'text/plain',body:'incomplete'});
    return route.continue();
  });
  const read=()=>page.evaluate(async url=>(await (await fetch(url)).text()).trim(),path);
  expect(await read()).toBe('incomplete');
  const valid=await read();
  expect(valid).toMatch(/^M/i);
  expect(valid.split(/\r?\n/).length).toBeGreaterThanOrEqual(2);
  expect(requests).toBe(2);
  await context.unroute('**'+path);
  await context.setOffline(true);
  expect(await read()).toEqual(valid);
});

test('only verified public food and medal art survives a disconnect',async({page,context},info)=>{
  test.skip(info.project.name!=='pwa-offline','Requires the built service worker');
  await page.goto('/');
  await page.getByRole('button',{name:'ورود به پروفایل hamrez95'}).click();
  await page.evaluate(async()=>{
    await navigator.serviceWorker.ready;
    if(!navigator.serviceWorker.controller) await new Promise<void>(resolve=>navigator.serviceWorker.addEventListener('controllerchange',()=>resolve(),{once:true}));
  });
  const food='/illustrations/food/apple.webp';
  const medal='/illustrations/badges/firstWorkout.webp';
  const read=(path:string)=>page.evaluate(async url=>(await (await fetch(url,{cache:'no-store'})).arrayBuffer()).byteLength,path);
  await context.route('**'+food,route=>route.fulfill({status:200,contentType:'image/webp',body:'bad'}),{times:1});
  expect(await read(food)).toBe(3);
  const bytes=await read(food);
  expect(bytes).toBeGreaterThan(100);
  const badge=await read(medal);
  expect(badge).toBeGreaterThan(100);
  await read(food+'?test=1');
  expect(await page.evaluate(async url=>Boolean(await caches.match(url)),food+'?test=1')).toBe(false);
  await context.setOffline(true);
  expect(await read(food)).toBe(bytes);
  expect(await read(medal)).toBe(badge);
});

test('prepare routine art, retry a failed frame and replay offline',async({page,context},info)=>{
  test.skip(info.project.name!=='pwa-offline','Requires the built service worker');
  test.setTimeout(60000);
  await page.goto('/');
  await page.getByRole('button',{name:'ورود به پروفایل hamrez95'}).click();
  await page.evaluate(async()=>{
    await navigator.serviceWorker.ready;
    if(!navigator.serviceWorker.controller) await new Promise<void>(resolve=>navigator.serviceWorker.addEventListener('controllerchange',()=>resolve(),{once:true}));
  });
  await page.getByRole('link',{name:'دیدن برنامه‌ها'}).click();
  let requests=0;
  await context.route('**/atlas/assisted-pull-up.txt',async route=>{
    requests++;
    await new Promise(resolve=>setTimeout(resolve,450));
    if(requests===1)return route.fulfill({status:503,body:'retry'});
    return route.continue();
  });
  await page.getByRole('button',{name:'دریافت تصاویر آفلاین'}).click();
  await page.getByRole('button',{name:'دریافت باقی‌مانده'}).click({timeout:25000});
  await expect(page.getByText('تصاویر هر سه جلسه آماده‌اند.')).toBeVisible({timeout:15000});
  expect(requests).toBe(2);
  await page.locator('.gym-media-pack').screenshot({path:info.outputPath('offline-pack.png')});
  await context.unroute('**/atlas/assisted-pull-up.txt');
  await context.setOffline(true);
  await page.locator('.pulse-folder').first().click();
  await page.locator('#pulse-list li button').nth(1).click();
  await expect(page.locator('#pulse-demo svg[aria-label="assisted pull up"]')).toBeVisible();
  expect(await page.locator('#pulse-list img').nth(1).evaluate(async(img:HTMLImageElement)=>{await img.decode();return img.naturalWidth;})).toBeGreaterThan(0);
});

test('profile resumes the right guest session and links to the diary',async({page},info)=>{
  test.skip(info.project.name==='pwa-offline','Guest navigation covered on phone and desktop');
  await page.goto('/');
  await page.getByRole('button',{name:'ورود به پروفایل hamrez95'}).click();
  await page.locator('.pulse-folder').first().click();
  await page.getByRole('button',{name:'شروع تمرین',exact:true}).click();
  await expect(page.locator('.pulse-now')).toBeVisible();
  await page.locator('a[href$="/profile"]:visible').first().click();
  const profile=page.locator('.gym-profile');
  await expect(profile.locator('.gym-resume')).toContainText('۰ از');
  await expect(profile.locator('dd')).toHaveText(['۰','۰','۰']);
  await profile.locator('summary').click();
  await expect(profile.getByText(/دفتر غذا، عکس‌های پیشرفت/)).toBeVisible();
  await profile.screenshot({path:info.outputPath('profile.png')});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  await page.getByRole('button',{name:'انتخاب پروفایل Ryxy'}).click();
  await expect(profile.locator('h1')).toContainText('Ryxy');
  await expect(profile.locator('dd')).toHaveCount(3);
  await expect(profile.locator('.gym-resume')).toHaveCount(0);
  await page.getByRole('button',{name:'انتخاب پروفایل hamrez95'}).click();
  await profile.locator('.gym-resume').click();
  await expect(page.locator('.pulse-now')).toBeVisible();
  await page.locator('a[href$="/profile"]:visible').first().click();
  await profile.getByRole('link',{name:'دفتر تغذیه و عکس'}).click();
  await expect(page.locator('#diary[open]')).toBeVisible();
});

test('watch browser logs a set offline and restores paused rest across devices',async({browser,page,context},info)=>{
  test.skip(info.project.name!=='pwa-offline','Requires two production clients');
  test.setTimeout(75000);
  const records=new Map<string,Row>();
  const routine={...day,exercises:[{...day.exercises[0],rest:120}]};
  await installDevice(context,records,[],routine);
  const wrist=await browser.newContext({baseURL:info.project.use.baseURL,viewport:{width:240,height:240},hasTouch:true});
  const watch=await wrist.newPage();
  const disconnect=await installDevice(wrist,records,[],routine);
  try{
    for(const device of [page,watch]){
      await device.goto('/');
      await device.getByRole('button',{name:'ورود به پروفایل hamrez95'}).click();
      await device.getByRole('link',{name:/^(شروع تمرین|ادامهٔ تمرین)$/}).click();
      if(device===page){
        await page.getByRole('button',{name:'شروع تمرین',exact:true}).click();
        await expect.poll(()=>records.size).toBe(1);
      }
    }
    await watch.getByRole('button',{name:'نمای ساعت',exact:true}).tap();
    await expect(watch.locator('[data-watch=true]')).toBeVisible();
    await disconnect(watch,true);
    await watch.getByRole('spinbutton',{name:'تکرار',exact:true}).fill('8');
    await watch.getByRole('button',{name:'ثبت ست',exact:true}).tap();
    await expect(watch.getByRole('timer')).toBeVisible();
    await watch.getByRole('button',{name:'مکث تایمر'}).tap();
    await expect(watch.getByRole('button',{name:'ادامهٔ تایمر'})).toBeVisible();
    expect([...records.values()][0].plan_snapshot.sets).toHaveLength(0);
    await watch.reload();
    await expect(watch.locator('[data-watch=true]')).toBeVisible();
    await expect(watch.getByRole('button',{name:'ادامهٔ تایمر'})).toBeVisible();
    expect(await watch.locator('[data-watch=true]').evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
    await watch.locator('[data-watch=true]').screenshot({path:info.outputPath('watch-paused.png')});
    await disconnect(watch,false);
    await expect.poll(()=>[...records.values()][0].plan_snapshot.restPaused,{timeout:20000}).toBeGreaterThan(0);
    await page.reload();
    await expect(page.getByRole('button',{name:'ادامهٔ تایمر'})).toBeVisible();
    await expect(page.getByText('۱ از ۲ ست و نوبت ثبت شده',{exact:true})).toBeVisible();
    await watch.getByRole('button',{name:'ادامهٔ تایمر'}).tap();
    await expect(watch.getByRole('button',{name:'مکث تایمر'})).toBeVisible();
    await watch.getByRole('button',{name:'رد کردن استراحت'}).tap();
    await expect(watch.getByRole('timer')).toHaveCount(0);
    await watch.getByRole('button',{name:'خروج از نمای ساعت'}).tap();
    await expect(watch.getByRole('button',{name:'پایان و ذخیرهٔ جلسه'})).toBeVisible();
    await watch.getByRole('button',{name:'نمای ساعت',exact:true}).tap();
    const finish=watch.getByRole('button',{name:'پایان جلسه روی ساعت'});
    await expect(finish).toHaveCount(0);
    await disconnect(watch,true);
    await watch.getByRole('spinbutton',{name:'تکرار',exact:true}).fill('۷');
    await watch.getByRole('button',{name:'ثبت ست',exact:true}).tap();
    await finish.tap();
    await watch.getByRole('button',{name:'انصراف',exact:true}).tap();
    await expect(finish).toBeVisible();
    await watch.reload();
    await finish.tap();
    await watch.getByRole('button',{name:'تأیید پایان جلسه'}).tap();
    await expect(watch.getByText('جلسه روی دستگاه ثبت شد')).toBeVisible();
    expect([...records.values()][0].status).toBe('active');
    const summary=watch.locator('[data-watch=true]');
    expect(await summary.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
    await summary.screenshot({path:info.outputPath('watch-completed.png')});
    await disconnect(watch,false);
    await expect.poll(()=>[...records.values()][0].status,{timeout:20000}).toBe('completed');
    expect([...records.values()][0].plan_snapshot.sets.map(row=>row.amount)).toEqual([8,7]);
    await page.reload();
    await expect(page.getByText(/ست‌ها و نوبت‌های ثبت‌شده در/)).toBeVisible();
    await watch.getByRole('button',{name:'خروج از نمای ساعت'}).tap();
    await expect(watch.getByText('تمرینت ثبت شد')).toBeVisible();
  }finally{await wrist.close();}
});

test('installed deep links use the public shell without waiting for a stalled document',async({page,context},info)=>{
  test.skip(info.project.name!=='pwa-offline','Requires the built service worker');
  await page.goto('/');
  await page.getByRole('button',{name:'ورود به پروفایل hamrez95'}).click();
  await page.evaluate(async()=>{
    await navigator.serviceWorker.ready;
    if(!navigator.serviceWorker.controller) await new Promise<void>(resolve=>navigator.serviceWorker.addEventListener('controllerchange',()=>resolve(),{once:true}));
  });
  const path='/workout/?plan=three&day=2&preview=1';
  let documentHits=0;
  await context.route('**/workout/**',async route=>{
    documentHits++;
    await new Promise(resolve=>setTimeout(resolve,8000));
    await route.abort().catch(()=>{});
  });
  const response=await page.goto(path,{waitUntil:'domcontentloaded',timeout:6000});
  expect(response?.fromServiceWorker()).toBe(true);
  await expect(page.locator('.pace-workout-tabs button').nth(2)).toHaveAttribute('aria-pressed','true');
  await expect(page.locator('#pulse-list li')).toHaveCount(9);
  expect(documentHits).toBe(0);
  await context.unroute('**/workout/**');
  // Simulate storage eviction. Recover from the clean base URL only.
  await page.evaluate(async()=>{
    for(const name of await caches.keys())if(name.startsWith('gymrez-shell-'))await (await caches.open(name)).delete('/');
  });
  let repairs=0;
  await context.route('http://127.0.0.1:4174/',route=>{repairs++;return route.continue();});
  await page.reload();
  await expect(page.locator('.pace-workout-tabs button').nth(2)).toHaveAttribute('aria-pressed','true');
  expect(repairs).toBe(1);
  expect(await page.evaluate(async()=>Boolean(await caches.match('/')))).toBe(true);
  expect(await page.evaluate(async()=>Boolean(await caches.match(location.href)))).toBe(false);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('#pulse-list li')).toHaveCount(9);
});

for(const changed of [false,true]){
  test('duplicate measurement acknowledgement, remote changed = '+changed,async({page,context})=>{
    const readings:Record<string,unknown>[]=[];
    await installDevice(context,new Map(),readings);
    await page.route('**/body_measurements*',async route=>{
      if(route.request().method()==='POST'&&!readings.length){
        // Simulate an earlier commit whose response never reached the device.
        const row=route.request().postDataJSON();
        if(changed)row.metrics.weight=81;
        readings.push(row);
      }
      await route.fallback();
    });
    await page.goto('/');
    await page.getByRole('button',{name:'ورود به پروفایل hamrez95'}).click();
    await page.getByRole('link',{name:'پیشرفت',exact:true}).click();
    await page.getByRole('button',{name:'ثبت اندازه‌گیری جدید'}).click();
    await page.getByRole('textbox',{name:'وزن · کیلوگرم',exact:true}).fill('72');
    await page.getByRole('button',{name:'ذخیرهٔ اندازه‌گیری'}).click();
    await expect.poll(()=>readings.length).toBe(1);
    const status=page.getByRole('complementary',{name:'همگام‌سازی'});
    const message=changed?'تعارض با نسخهٔ سرور':'تغییر ارسال‌نشده‌ای';
    await expect(status).toContainText(message);
    await page.reload();
    await expect(status).toContainText(message);
    expect(readings).toHaveLength(1);
  });
}

test('installed diary reads offline and averages only logged days across a year boundary',async({page,context},info)=>{
  test.skip(info.project.name!=='pwa-offline','Requires the built service worker');
  await page.goto('/');
  await page.getByRole('button',{name:'ورود به پروفایل Ryxy'}).click();
  await page.evaluate(async()=>{
    await navigator.serviceWorker.ready;
    if(!navigator.serviceWorker.controller)await new Promise<void>(resolve=>navigator.serviceWorker.addEventListener('controllerchange',()=>resolve(),{once:true}));
  });
  await page.locator('.pulse-folder').first().click();
  const diary=page.locator('#diary summary').first();
  await diary.click();
  const date=page.getByLabel('تاریخ دفتر',{exact:true});
  await context.setOffline(true);
  for(const [day,value] of [['2024-12-25','99'],['2024-12-26','10'],['2025-01-01','20'],['2025-01-01','5']]){
    await date.fill(day);
    await page.getByLabel('نام غذا و مقدار مصرف').fill('آزمایش '+value);
    const inputs=page.locator('.gym-nutrients input');
    for(let i=0;i<4;i++)await inputs.nth(i).fill(value);
    await page.getByRole('button',{name:'ذخیره در دفتر'}).click();
    await expect(page.locator('#diary article strong').filter({hasText:'آزمایش '+value})).toBeVisible();
  }
  await page.reload();
  await diary.click();
  await date.fill('2025-01-01');
  await expect(page.locator('#diary article')).toHaveCount(2);
  const days=page.getByRole('group',{name:'مرور روزهای دفتر'});
  await days.getByText('روز قبل').click();
  await expect(date).toHaveValue('2024-12-31');
  await expect(page.locator('#diary article')).toHaveCount(0);
  await days.getByText('روز بعد').click();
  await expect(date).toHaveValue('2025-01-01');
  await expect(days).toContainText('۱۴۰۳');
  await expect(page.locator('#diary article')).toHaveCount(2);
  await days.getByText('امروز').click();
  await expect(date).toHaveValue(new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tehran'}).format(new Date()));
  await date.fill('2025-01-01');
  const week=page.locator('.gym-meal-week');
  await week.locator('summary').click();
  await expect(week.locator('dd')).toHaveText(Array(4).fill('۳۵'));
  await week.getByRole('button',{name:'میانگین روزهای ثبت‌شده'}).click();
  await expect(week.locator('dd')).toHaveText(Array(4).fill('۱۷٫۵'));
  await week.screenshot({path:info.outputPath('offline-meal-week.png')});
  await date.fill('2024-12-24');
  await expect(week).toContainText('وعده‌ای ثبت نشده');
});

test('slow rejected device link hides prior profiles, scrubs fragment and allows explicit return',async({page,context})=>{
  await installDevice(context,new Map(),[]);
  let release!:()=>void;
  const gate=new Promise<void>(resolve=>{release=resolve;});
  let attempts=0;
  let privateReads=0;
  await context.route('**/rest/v1/**',async route=>{
    privateReads++;
    await route.fallback();
  });
  await context.route('**/auth/v1/token**',async route=>{
    attempts++;
    await gate;
    await route.fulfill({status:400,json:{error:'invalid_grant',error_description:'synthetic refusal'}});
  });
  const payload=Buffer.from(JSON.stringify({email:'invalid@example.invalid',password:crypto.randomUUID()})).toString('base64url');
  const enter=page.getByRole('button',{name:/ورود به پروفایل/});
  try{
    await page.goto('/#connect='+payload);
    await expect.poll(()=>attempts).toBe(1);
    await expect(page.getByText('در حال بررسی لینک اتصال دستگاه…')).toBeVisible();
    expect(new URL(page.url()).hash).toBe('');
    await expect(enter).toHaveCount(0);
    expect(privateReads).toBe(0);
  }finally{release();}
  await expect(page.getByRole('alert')).toContainText('اتصال با این لینک انجام نشد');
  await expect(enter).toHaveCount(0);
  expect(privateReads).toBe(0);
  await page.getByRole('link',{name:'بازگشت به انتخاب پروفایل'}).click();
  await expect(enter).toHaveCount(1);
  expect(attempts).toBe(1);
});

test('fresh device accepts a synthetic link once and restores the session without the link',async({page,context})=>{
  await installDevice(context,new Map(),[],day,false);
  let attempts=0;
  const email='synthetic@example.invalid';
  const password=crypto.randomUUID();
  await context.route('**/auth/v1/token**',async route=>{
    attempts++;
    const body=route.request().postDataJSON();
    if(body.email!==email||body.password!==password)return route.fulfill({status:400,json:{error:'invalid_grant'}});
    const expires=Math.floor(Date.now()/1000)+3600;
    const token=['eyJhbGciOiJIUzI1NiJ9',Buffer.from(JSON.stringify({sub:userId,exp:expires,role:'authenticated'})).toString('base64url'),'synthetic-signature'].join('.');
    await route.fulfill({json:{access_token:token,refresh_token:'synthetic-refresh',expires_in:3600,expires_at:expires,token_type:'bearer',
      user:{id:userId,email,aud:'authenticated',role:'authenticated',app_metadata:{},user_metadata:{},created_at:'2026-01-01T00:00:00Z'}}});
  });
  const payload=Buffer.from(JSON.stringify({email,password})).toString('base64url');
  await page.goto('/#connect='+payload);
  const signOut=page.getByRole('button',{name:/خروج از حساب/});
  await expect(signOut).toBeVisible();
  expect(new URL(page.url()).hash).toBe('');
  await expect(page.getByRole('button',{name:/ورود به پروفایل/})).toHaveCount(1);
  await page.reload();
  await expect(signOut).toBeVisible();
  await expect(page.getByRole('button',{name:/ورود به پروفایل/})).toHaveCount(1);
  expect(attempts).toBe(1);
});

test('programs reject mismatched PDF bytes and retry without blocking the starter deck',async({page,context})=>{
  await installDevice(context,new Map(),[]);
  const body=Buffer.from('%PDF-1.4\n% synthetic fixture\n%%EOF');
  const id=createHash('sha256').update(body).digest('hex');
  const pdfPath=householdId+'/'+profileId+'/'+id+'.pdf';
  await context.route('**/rest/v1/programs**',route=>route.fulfill({json:[
    {archive_checksum:'pending',status:'active',archive_metadata:{title:'بدون فایل',filename:'pending.pdf'}},
    {archive_checksum:id,status:'archived',archive_metadata:{title:'سابقهٔ آزمایشی',filename:'sample.pdf',pdfPath}},
  ]}));
  let calls=0;
  let release!:()=>void;
  const wait=new Promise<void>(resolve=>{release=resolve;});
  await context.route('**/program-pdfs/**',async route=>{
    calls++;
    if(calls===1)await wait;
    await route.fulfill({contentType:'application/pdf',body:calls===1?Buffer.from('%PDF-1.4\nwrong'):body});
  });
  await page.goto('/');
  await page.getByRole('button',{name:'ورود به پروفایل hamrez95'}).click();
  await page.getByRole('link',{name:'دیدن برنامه‌ها'}).click();
  await expect(page.getByText('فایل PDF هنوز منتقل نشده است.')).toBeVisible();
  const files:string[]=[];
  page.on('download',download=>files.push(download.suggestedFilename()));
  try{
    await page.getByRole('button',{name:'دریافت PDF',exact:true}).click();
    await expect(page.getByRole('button',{name:'دریافت و بررسی فایل…'})).toBeDisabled();
    await expect(page.locator('.pulse-folder')).toHaveCount(3);
  }finally{release();}
  await expect(page.getByText(/دریافت یا تأیید فایل انجام نشد/)).toBeVisible();
  expect(files).toEqual([]);
  const downloaded=page.waitForEvent('download');
  await page.getByRole('button',{name:'تلاش دوباره برای دریافت PDF'}).click();
  expect((await downloaded).suggestedFilename()).toBe('sample.pdf');
  expect(calls).toBe(2);
});

for (const reason of ['membership removed', 'profile denied']) {
  test(reason + ' clears offline choices until access returns', async ({ context, page }, info) => {
    const disconnect = await installDevice(context, new Map(), []);
    let revoked = false;
    const removed = reason === 'membership removed';
    const table = removed ? 'household_members' : 'profiles';
    await context.route('**/rest/v1/' + table + '**', async route => {
      if (!revoked) return route.fallback();
      if (removed) return route.fulfill({ status: 200, json: [] });
      return route.fulfill({ status: 403, json: { message: 'synthetic refusal' } });
    });
    const enter = page.getByRole('button', { name: /ورود به پروفایل/ });
    const empty = page.getByText('برای این حساب workspace فعالی پیدا نشد.');
    await page.goto('/');
    await expect(enter).toHaveCount(1);
    // Do not tear down the first load while the offline shell is still installing.
    if (info.project.name === 'pwa-offline') {
      await page.waitForFunction(() => navigator.serviceWorker.controller?.state === 'activated');
    }
    revoked = true;
    await page.reload();
    await expect(removed ? empty : page.getByRole('button', { name: 'تلاش دوباره برای دریافت پروفایل‌ها' })).toBeVisible({ timeout: 12000 });
    await disconnect(page, true);
    await page.reload();
    await expect(empty).toBeVisible();
    await expect(enter).toHaveCount(0);
    revoked = false;
    await disconnect(page, false);
    await expect(enter).toHaveCount(1);
  });
}

test('losing the selected profile never silently switches the workout owner', async ({ context, page }) => {
  const disconnect = await installDevice(context, new Map(), []);
  let replaced = false;
  await context.route('**/rest/v1/profiles**', async route => {
    if (!replaced) return route.fallback();
    await route.fulfill({ json: [{
      id: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', household_id: householdId, display_name: 'آزمایشی دوم',
    }] });
  });
  await page.goto('/');
  await page.getByRole('button', { name: /ورود به پروفایل/ }).click();
  await expect(page.locator('.pulse-folder')).toHaveCount(1);
  await disconnect(page, true);
  replaced = true;
  await disconnect(page, false);
  const choose = page.getByRole('link', { name: 'انتخاب پروفایل دیگر' });
  await expect(choose).toBeVisible();
  await expect(page.locator('.pulse-folder')).toHaveCount(0);
  await page.reload();
  await choose.click();
  await expect(page.getByRole('button', { name: /ورود به پروفایل/ })).toHaveCount(1);
  await expect(page.getByRole('button', { name: /آزمایشی دوم/ })).toBeVisible();
});

test('refresh an empty membership without reloading or signing in again', async ({ context, page }) => {
  await installDevice(context, new Map(), []);
  let reads = 0;
  await context.route('**/rest/v1/household_members**', async route => {
    reads++;
    if (reads === 1) return route.fulfill({ json: [] });
    await new Promise(resolve => setTimeout(resolve, 750));
    return route.fallback();
  });
  await page.goto('/');
  const refresh = page.getByRole('button', { name: 'بررسی دوبارهٔ عضویت' });
  await refresh.click();
  await expect(page.getByText('در حال دریافت پروفایل‌های مجاز…')).toBeVisible();
  await expect(refresh).toHaveCount(0);
  await page.getByRole('button', { name: /ورود به پروفایل/ }).click();
  await expect(page.locator('.pulse-folder')).toHaveCount(1);
  expect(reads).toBe(2);
});

test('recover from a missing worker script without leaving the chooser', async ({ context, page }, info) => {
  test.skip(info.project.name !== 'pwa-offline', 'Requires production worker');
  await context.addInitScript(() => {
    const sw = navigator.serviceWorker;
    const register = sw.register.bind(sw);
    sw.register = (_url, options) => {
      sw.register = register;
      return register('/missing-gymrez-worker.js', options);
    };
  });
  await page.goto('/');
  const retry = page.getByRole('button', { name: 'تلاش دوباره برای حالت آفلاین' });
  await expect(retry).toBeVisible();
  const profiles = page.getByRole('button', { name: /ورود به پروفایل/ });
  await expect(profiles).toHaveCount(2);
  await retry.click();
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await expect(retry).toHaveCount(0);
  await context.setOffline(true);
  await page.reload();
  await expect(profiles).toHaveCount(2);
});

test('progress windows count calendar days ending at the latest reading', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button',{name:'ورود به پروفایل Ryxy'}).click();
  await page.getByRole('link',{name:'پیشرفت',exact:true}).click();
  for (const date of ['2024-11-01','2024-12-31','2025-01-01','2025-01-30']) {
    await page.getByRole('button',{name:'ثبت اندازه‌گیری جدید'}).click();
    await page.locator('input[name="date"]').fill(date);
    await page.getByRole('textbox',{name:'وزن · کیلوگرم',exact:true}).fill('72');
    await page.getByRole('button',{name:'ذخیرهٔ اندازه‌گیری'}).click();
    await expect(page.locator('input[name="date"]')).toHaveCount(0);
  }
  const filters=page.getByRole('group',{name:'بازهٔ نمودار'});
  const dates=page.locator('.pace-chart-dates button');
  for (const [label,count] of [['۳۰ روز',2],['۹۰ روز',3],['همه',4]] as const) {
    await filters.getByRole('button',{name:label,exact:true}).click();
    await expect(dates).toHaveCount(count);
    await expect(dates.last()).toHaveAttribute('aria-pressed','true');
  }
});

test('reset one routine field while retaining the other through reload', async ({page}) => {
  await page.goto('/');
  await page.getByRole('button',{name:'ورود به پروفایل Ryxy'}).click();
  await page.locator('.pulse-folder').first().click();
  const panel=page.locator('details.gym-adjust').filter({hasText:'تنظیم همین جلسه'}).first();
  const sets=panel.getByLabel('تعداد نوبت‌ها',{exact:true});
  const rest=panel.getByLabel('استراحت (ثانیه)',{exact:true});
  await panel.locator('summary').click();
  const target=panel.getByLabel('هدف تکرار هر ست');
  await target.selectOption('11');
  const initial=await sets.inputValue();
  await sets.selectOption(initial==='6'?'5':'6');
  await rest.selectOption('240');
  await panel.getByRole('button',{name:'بازنشانی تعداد نوبت‌ها'}).click();
  await expect(sets).toHaveValue(initial);
  await expect(rest).toHaveValue('240');
  await page.getByRole('button',{name:'ذخیره برای دفعات بعد'}).click();
  await expect(page.getByText('تنظیمات ذخیره‌شدهٔ این روز فعال است.',{exact:false})).toBeVisible();
  await page.reload();
  await panel.locator('summary').click();
  await expect(sets).toHaveValue(initial);
  await expect(rest).toHaveValue('240');
  await expect(target).toHaveValue('11');
  await expect(page.locator('.pace-exercise-prescription').first()).toContainText('۱۱ تکرار');
  await target.selectOption('');
  await expect(page.locator('.pace-exercise-prescription').first()).not.toContainText('۱۱ تکرار');
  await expect(rest).toHaveValue('240');
  await target.selectOption('11');
  await page.getByRole('button',{name:'شروع تمرین',exact:true}).click();
  const amount=page.getByRole('spinbutton',{name:'تکرار',exact:true});
  await amount.fill('8');
  const shortcut=page.getByRole('button',{name:'انتخاب ۱۱ تکرار'});
  await shortcut.click();
  await expect(amount).toHaveValue('11');
  await expect(shortcut).toHaveAttribute('aria-pressed','true');
  await page.getByRole('button',{name:'کاهش تکرار'}).click();
  await expect(amount).toHaveValue('10');
  await expect(shortcut).toHaveAttribute('aria-pressed','false');
});

test('timed exercise stopwatch transfers only on request',async({page})=>{
  await page.goto('/');
  await page.getByRole('button',{name:'ورود به پروفایل Ryxy'}).click();
  await page.locator('.pulse-folder').first().click();
  const list=page.locator('.pace-exercise-list li button');
  await list.last().click();
  await expect(page.locator('.pace-exercise-prescription').first()).toContainText('600');
  const panel=page.locator('details.gym-adjust').filter({hasText:'تنظیم همین جلسه'}).first();
  await panel.locator('summary').click();
  const up=panel.getByRole('button',{name:'یک جایگاه بالاتر'});
  await expect(up).toBeEnabled();
  for(let i=0;i<8 && await up.isEnabled();i++) await up.click();
  await expect(list.first()).toContainText('راه رفتن روی شیب');
  await expect(up).toBeDisabled();
  await page.getByRole('button',{name:'شروع تمرین',exact:true}).click();
  const field=page.getByRole('spinbutton',{name:'زمان (ثانیه)'});
  await field.fill('35');
  const clock=page.getByRole('region',{name:'کرنومتر حرکت'});
  await clock.getByText('شروع کرنومتر').click();
  await page.reload();
  await expect(clock.getByText('مکث کرنومتر')).toBeVisible();
  await expect(clock.getByRole('timer')).not.toHaveText('۰۰:۰۰');
  await clock.getByText('مکث کرنومتر').click();
  const paused=await clock.getByRole('timer').innerText();
  await page.reload();
  await expect(clock.getByRole('timer')).toHaveText(paused);
  await expect(clock.getByText('ادامهٔ کرنومتر')).toBeVisible();
  await field.fill('35');
  await expect(field).toHaveValue('35');
  await clock.getByText('انتقال زمان به ست').click();
  await expect(field).toHaveValue(/^[1-9][0-9]*$/);
  await expect(field).not.toHaveValue('35');
  const value=await field.inputValue();
  await clock.getByText('صفر کردن کرنومتر').click();
  await expect(field).toHaveValue(value);
  await page.reload();
  await expect(clock.getByRole('timer')).toHaveText('۰۰:۰۰');
});
