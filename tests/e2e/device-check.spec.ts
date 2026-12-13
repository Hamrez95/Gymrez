import {test,expect} from '@playwright/test';
test('photo stays offline and isolated',async ({page})=>{
  const diary = page.getByText('دفتر روزانه · تغذیه و عکس پیشرفت');
  const enter=async (name:string)=>{
    await page.goto('/');
    await page.getByRole('button',{name:'ورود به پروفایل '+name}).click();
    await page.locator('a[href$="workout"]:visible').first().click();
    await diary.click();
  };
  const writes:string[]=[];
  page.on('request',req=>{if(req.method()==='POST'||req.method()==='PUT')writes.push(req.url())});
  await enter('hamrez95');
  await page.getByText('ثبت عکس پیشرفت').click();
  await page.getByLabel('یادداشت عکس').fill('تست تصویر مصنوعی');
  await page.getByLabel('تصویر پیشرفت').setInputFiles('public/icon-192.png');
  await page.getByRole('button',{name:'ذخیره در دفتر'}).click();
  const img=page.locator('.gym-photo');
  await expect(img).toBeVisible();
  await enter('Ryxy');
  await expect(page.getByText(/مجموع روز/)).toBeVisible();
  await expect(img).toHaveCount(0);
  await enter('hamrez95');
  await expect(img).toBeVisible();
  expect(await img.evaluate((el:HTMLImageElement)=>el.naturalWidth)).toBe(192);
  expect(writes).toEqual([]);
});
