import { test,expect } from 'vitest';
import { decimalInput,platePlan } from '../../src/features/training/platePlan';
import { choices,movementNames } from '../../src/features/training/discovery';
import { findArt } from '../../src/features/training/atlas';
import foods from '../../src/features/training/foods.json';
import manifest from '../../vendor/gymmane/manifest.json';

test('equipment choices and food names point to shipped images',()=>{
  const seen=new Set<string>();
  for(const options of Object.values(choices)){
    const ids=Object.values(options).flat();
    expect(new Set(ids).size).toBe(ids.length);
    for(const slug of ids){
      expect(findArt(slug)).toBe(slug);
      expect(movementNames[slug]).toMatch(/[آ-ی]/);
      seen.add(slug);
    }
  }
  expect([...seen].sort()).toEqual(Object.keys(movementNames).sort());
  expect(Object.keys(manifest)).toHaveLength(1015);
  for(const slug of foods) expect('food/'+slug+'.webp' in manifest).toBe(true);
});
test('plates balance symmetrically and respect minimum increments',()=>{
  expect(platePlan(82.5,20)?.exact).toEqual([15,15,1.25]);
  expect(platePlan(20,20)?.exact).toEqual([]);
  expect(platePlan(19,20)).toBeUndefined();
  expect(platePlan(81,20)?.exact).toBeUndefined();
});

test('limited pairs can require skipping a larger plate and never reuse a pair',()=>{
  expect(platePlan(80,20,[1,0,2,0,0,0,0])?.exact).toEqual([15,15]);
  expect(platePlan(80,20,[1,0,1,0,0,0,0])).toEqual({exact:undefined,lower:70,higher:100});
  expect(platePlan(42.5,20,[0,0,0,1,0,0,0])).toEqual({exact:undefined,lower:40,higher:undefined});
  expect(platePlan(81,20)).toMatchObject({lower:80,higher:82.5});
  expect(platePlan(25.1,20.1)?.exact).toEqual([2.5]);
});
test('localized decimal input rejects ambiguous and non-numeric entries',()=>{
  expect(decimalInput('۸۲٫۵')).toBe(82.5);
  expect(decimalInput('١٢.٢٥')).toBe(12.25);
  for(const raw of ['','-1','1e2','1.2.3','۲۵٫۰۰۱'])expect(decimalInput(raw)).toBeNaN();
});
