import { test,expect } from '@playwright/test';
test('browse illustrated movements without autoplay under reduced motion',async ({page},info)=>{
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/');
  await page.getByRole('button',{name:'ورود به پروفایل hamrez95'}).click();
  await page.locator('a[href$="workout"]:visible').first().click();
  const bank = page.locator('details.atlas').filter({hasText:'بانک حرکات'});
  await bank.locator('summary').first().click();
  await page.getByLabel('جستجوی حرکت').fill('پرس سینه');
  await page.getByLabel('تجهیزات در نام حرکت').selectOption('dumbbell');
  await page.getByRole('button',{name:'dumbbell bench press',exact:true}).click();
  await expect(page.locator('.atlas-player svg path')).toHaveCount(1);
  await page.getByText('مرحله ۲',{exact:true}).click();
  await bank.screenshot({path:info.outputPath('atlas.png')});
  await page.getByRole('button',{name:'پخش',exact:true}).click();
  await expect(page.locator('.atlas-player animate').first()).toBeAttached();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('previously viewed public frames survive a network outage',async ({page,context})=>{
  await page.goto('http://127.0.0.1:4174/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) await new Promise<void>(resolve => navigator.serviceWorker.addEventListener('controllerchange',()=>resolve(),{once:true}));
  });
  const read = () => page.evaluate(async () => (await fetch('/atlas/hammer-curl.txt',{cache:'no-store'})).text());
  const original = await read();
  expect(original).toMatch(/^[Mm]/);
  await context.setOffline(true);
  expect(await read()).toBe(original);
});
