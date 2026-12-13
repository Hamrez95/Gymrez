import { test,expect } from 'vitest';
import { choices,plates } from '../../src/features/training/discovery';
import { findArt } from '../../src/features/training/atlas';
import foods from '../../src/features/training/foods.json';
import manifest from '../../vendor/gymmane/manifest.json';

test('equipment choices and food names point to shipped images',()=>{
  for(const options of Object.values(choices)) for(const slug of Object.values(options)) expect(findArt(slug)).toBe(slug);
  expect(Object.keys(manifest)).toHaveLength(1015);
  for(const slug of foods) expect('food/'+slug+'.webp' in manifest).toBe(true);
});
test('plates balance symmetrically and respect minimum increments',()=>{
  expect(plates(82.5,20)).toEqual([20,10,1.25]);
  expect(plates(20,20)).toEqual([]);
  expect(plates(19,20)).toBeUndefined();
  expect(plates(81,20)).toBeUndefined();
});
