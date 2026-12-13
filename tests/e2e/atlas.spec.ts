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
  await expect(bank.locator('.atlas-player svg path')).toHaveCount(1);
  await bank.getByText('مرحله ۲',{exact:true}).click();
  await bank.screenshot({path:info.outputPath('atlas.png')});
  await bank.getByRole('button',{name:'پخش',exact:true}).click();
  await expect(bank.locator('.atlas-player animate').first()).toBeAttached();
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

test('assisted pull-up shows open contours in the poster and all stages',async({page},info)=>{
  await page.goto('/workout/?preview=1&day=0&plan=three');
  const bank=page.locator('#atlas');
  await bank.locator('summary').first().click();
  await bank.getByLabel('جستجوی حرکت').fill('assisted pull up');
  const svg=bank.getByRole('img',{name:'assisted pull up',exact:true});
  await expect(svg).toBeVisible();
  for(const stage of ['۱','۲','۳']){
    await bank.getByText('مرحله '+stage,{exact:true}).click();
    const path=svg.locator('path');
    await expect(path).toHaveCount(1);
    await expect(path).toHaveCSS('fill-rule','evenodd');
    const coverage=await path.evaluate((element:SVGPathElement)=>{
      let hits=0;
      for(let x=0;x<512;x+=16)for(let y=0;y<512;y+=16)
        if(element.isPointInFill(new DOMPoint(x,y)))hits++;
      return hits/1024;
    });
    expect(coverage).toBeGreaterThan(0.01);
    expect(coverage).toBeLessThan(0.2);
    await svg.screenshot({path:info.outputPath('pull-up-'+stage+'.png')});
  }
  const poster=await page.request.get('/illustrations/poses/assisted-pull-up.svg');
  expect(await poster.text()).toContain('fill-rule="evenodd"');
});
