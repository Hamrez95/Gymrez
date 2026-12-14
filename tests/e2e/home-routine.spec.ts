import {test,expect} from '@playwright/test';
test('fresh guest opens each built-in day without an import and resumes',async({page},info)=>{
  await page.goto('/');
  await page.getByRole('button',{name:'ورود به پروفایل hamrez95'}).click();
  await expect(page.locator('.pulse-folder')).toHaveCount(3);
  await page.locator('.pulse-hero img').evaluate((image:HTMLImageElement)=>image.decode());
  await page.screenshot({path:info.outputPath('home.png'),fullPage:true});
  for(let i=0;i<3;i++){
    await page.locator('.pulse-folder').nth(i).click();
    await expect(page.locator('.pace-exercise-list li')).toHaveCount(i===0?8:9);
    await expect(page.locator('.pace-workout-tabs button').nth(i)).toHaveAttribute('aria-pressed','true');
    if(i<2)await page.goBack();
  }
  await page.screenshot({path:info.outputPath('preview.png')});
  await page.getByRole('button',{name:'شروع تمرین',exact:true}).click();
  await page.getByRole('spinbutton',{name:'تکرار',exact:true}).fill('9');
  await page.getByRole('button',{name:'افزایش تکرار'}).click();
  await expect(page.getByRole('spinbutton',{name:'تکرار',exact:true})).toHaveValue('10');
  await page.getByRole('button',{name:'ثبت ست',exact:true}).click();
  await expect(page.getByRole('timer')).toBeVisible({timeout:15000});
  await page.reload();
  await expect(page.getByRole('timer')).toBeVisible({timeout:15000});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});

test('equipment change can be undone and survives a started session',async({page},info)=>{
  await page.goto('/');
  await page.getByRole('button',{name:'ورود به پروفایل hamrez95'}).click();
  await page.locator('.pulse-folder').first().click();
  const swap=page.getByRole('button',{name:'جایگزینی با پرس بالاسینه دستگاه'});
  const first=page.locator('#pulse-list li').first();
  await swap.click();
  await expect(first.locator('img')).toHaveAttribute('src',/incline-chest-press-machine\.svg/);
  await page.getByRole('button',{name:'بازگرداندن پرس بالاسینه دمبل'}).click();
  await expect(first.locator('img')).toHaveAttribute('src',/incline-dumbbell-press\.svg/);
  await swap.click();
  await expect(page.locator('#pulse-demo h2').first()).toHaveText('پرس بالاسینه دستگاه');
  await page.locator('.pulse-swap').screenshot({path:info.outputPath('swap.png')});
  await page.getByRole('button',{name:'شروع تمرین',exact:true}).click();
  await expect(page.locator('.pulse-now strong')).toHaveText('پرس بالاسینه دستگاه');
  await page.reload();
  await expect(page.locator('.pulse-now strong')).toHaveText('پرس بالاسینه دستگاه');
  await expect(page.locator('.pulse-now img')).toHaveAttribute('src',/incline-chest-press-machine\.svg/);
});

test('edit session dose, reset, then resume with one set and no rest',async({page},info)=>{
  await page.goto('/');
  await page.getByRole('button',{name:'ورود به پروفایل Ryxy'}).click();
  await page.locator('.pulse-folder').first().click();
  await page.locator('.gym-adjust summary').click();
  const sets=page.getByLabel('تعداد نوبت‌ها',{exact:true});
  await sets.selectOption('2');
  await page.getByRole('button',{name:'بازنشانی ست و استراحت کل جلسه'}).click();
  await expect(sets).toHaveValue('4');
  await sets.selectOption('1');
  await page.getByLabel('استراحت (ثانیه)',{exact:true}).selectOption('0');
  await page.locator('.gym-adjust').screenshot({path:info.outputPath('adjust.png')});
  await page.getByRole('button',{name:'شروع تمرین',exact:true}).click();
  await expect(page.locator('.pulse-now')).toContainText('ست ۱ از ۱');
  await page.reload();
  await expect(page.locator('.pulse-now')).toContainText('ست ۱ از ۱');
  await page.getByRole('spinbutton',{name:'تکرار',exact:true}).fill('7');
  await page.getByRole('button',{name:'ثبت ست',exact:true}).click();
  await expect(page.locator('.pulse-now img')).toHaveAttribute('src',/assisted-pull-up\.svg/);
  await expect(page.getByRole('timer')).toHaveCount(0);
});

test('day defaults persist locally and reject stale edits',async({page,context},info)=>{
  const other=await context.newPage();
  const open=async(target:typeof page,name:string)=>{
    await target.goto('/');
    await target.getByRole('button',{name:'ورود به پروفایل '+name}).click();
    await target.locator('.pulse-folder').first().click();
    await expect(target.locator('.pulse-swap button')).toBeEnabled();
  };
  await open(page,'hamrez95');
  await open(other,'hamrez95');
  await other.locator('.gym-adjust summary').click();
  await other.locator('.gym-adjust select').first().selectOption('2');
  await page.locator('.pulse-swap button').click();
  await expect(page.getByRole('button',{name:'بازگرداندن پرس بالاسینه دمبل'})).toBeVisible();
  await page.locator('.gym-adjust summary').click();
  await page.locator('.gym-adjust select').first().selectOption('3');
  await page.locator('.gym-adjust select').last().selectOption('90');
  const save={name:'ذخیره برای دفعات بعد',exact:true};
  await context.setOffline(true);
  await page.getByRole('button',save).click();
  await expect(page.getByText(/تنظیمات ذخیره‌شدهٔ این روز فعال است/)).toBeVisible();
  await other.getByRole('button',save).click();
  await expect(other.getByText(/در پنجرهٔ دیگری تغییر کرده/)).toBeVisible();
  await context.setOffline(false);
  await other.close();
  await page.reload();
  await expect(page.locator('#pulse-list li').first()).toContainText('پرس بالاسینه دستگاه');
  await page.locator('.gym-adjust summary').click();
  await expect(page.locator('.gym-adjust select').first()).toHaveValue('3');
  await expect(page.locator('.gym-adjust select').last()).toHaveValue('90');
  await page.locator('.gym-defaults').screenshot({path:info.outputPath('defaults.png')});
  await open(page,'Ryxy');
  await expect(page.locator('#pulse-list li').first()).toContainText('پرس بالاسینه دمبل');
  await open(page,'hamrez95');
  page.once('dialog',dialog=>dialog.accept());
  await page.getByRole('button',{name:'بازگشت به برنامهٔ اصلی'}).click();
  await expect(page.locator('#pulse-list li').first()).toContainText('پرس بالاسینه دمبل');
  await page.reload();
  await expect(page.locator('.pulse-swap button')).toBeEnabled();
  await expect(page.locator('#pulse-list li').first()).toContainText('پرس بالاسینه دمبل');
});
