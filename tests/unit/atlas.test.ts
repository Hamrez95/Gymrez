import { expect,test } from 'vitest';
import { readFileSync } from 'node:fs';
import { catalog,findArt,lookup } from '../../src/features/training/atlas';

test('every indexed illustration contains two or three path frames', () => {
  expect(new Set(catalog.map(x=>x.id)).size).toBe(473);
  for (const {id} of catalog) {
    expect(id).toMatch(/^[a-z0-9-]+$/);
    const frames = readFileSync('public/atlas/'+id+'.txt','utf8').trim().split(/\r?\n/);
    expect([2,3]).toContain(frames.length);
    expect(frames.every(path=>/^[Mm]/.test(path))).toBe(true);
  }
});
test('search accepts Persian while automatic matching preserves variants', () => {
  expect(lookup('پرس سینه','dumbbell').map(x=>x.id)).toContain('dumbbell-bench-press');
  expect(findArt('  Hammer Curl ')).toBe('hammer-curl');
  expect(findArt('Unknown machine hammer curl')).toBeUndefined();
  expect(findArt('../credits')).toBeUndefined();
});
