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
