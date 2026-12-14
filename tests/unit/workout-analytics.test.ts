import { describe, it, expect } from 'vitest';
import { trainingAwards, workoutAnalytics, workoutDays, previousPerformance } from '../../src/features/training/workoutAnalytics';
import type { Workout } from '../../src/features/training/trainingModel';
const workout: Workout = { id: 'synthetic', profileId: 'profile', documentId: 'doc', started: 1000, finished: 121000,
  day: { title: 'Synthetic session', warmup: '', exercises: [
    { name: 'Curl', label: 'curl', sets: 2, target: '8', rest: 60, unit: 'reps', muscles: ['biceps'], assists: [] },
    { name: 'Plank', label: 'plank', sets: 1, target: '30', rest: 0, unit: 'seconds', muscles: ['abs'], assists: [] },
  ] }, sets: [{ task: 0, amount: 8, weight: 10 }, { task: 1, amount: 6, weight: 12 }, { task: 2, amount: 30, weight: 50 }] };
describe('workout analytics', () => {
  it('excludes timed exercises from lifting volume and excludes unfinished sessions', () => {
    const stats = workoutAnalytics([workout, { ...workout, id: 'active', finished: undefined }]);
    expect(stats.volume).toBe(152);
    expect(stats.sessions).toBe(1);
    expect(stats.minutes).toBe(2);
    expect(stats.muscles).toEqual({ biceps: 2, abs: 1 });
    expect(stats.records).toHaveLength(1);
    expect(stats.records[0].weight).toBe(12);
  });
  it('looks up performance by exercise identity, not task position', () => {
    expect(previousPerformance([workout], 'curl')?.weight).toBe(12);
    expect(previousPerformance([workout], 'unlogged')).toBeUndefined();
  });
});

it('groups finished sessions at Tehran midnight without mutating history',()=>{
  const start=Date.parse('2026-12-13T20:30:00Z');
  const row=(id:string,offset:number)=>({...workout,id,started:start+offset,finished:start+offset+60000});
  const history=[row('before',-1),row('midnight',0),row('later',3600000),{...workout,finished:undefined}];
  const days=workoutDays(history);
  expect([...days.keys()]).toEqual(['2026-12-14','2026-12-13']);
  expect(days.get('2026-12-14')?.map(w=>w.id)).toEqual(['later','midnight']);
  expect(history[0].id).toBe('before');
});

it('unlocks on the first qualifying completion without rounding or counting empty sessions',()=>{
  const start=Date.parse('2026-12-10T20:30:00Z');
  const day=86400000;
  const session=(i:number)=>({...workout,id:String(i),started:start+day*i,finished:start+day*i+60000});
  const first={...session(0),finished:start+36000000-1};
  const early=trainingAwards([first,{...workout,sets:[]},{...workout,finished:undefined}]);
  expect(early.find(g=>g.key==='hours10')?.earnedAt).toBeUndefined();
  expect(early.find(g=>g.key==='firstWorkout')).toMatchObject({value:1,earnedAt:first.finished});
  const second=session(1),third=session(2);
  const awards=trainingAwards([third,first,session(6),second,{...second,id:'same-day'}]);
  expect(awards.find(g=>g.key==='streak3')).toMatchObject({value:3,earnedAt:third.finished});
  expect(awards.find(g=>g.key==='hours10')?.earnedAt).toBe(second.finished);
  expect(awards.find(g=>g.key==='exercises75')?.value).toBe(2);
  expect(awards.find(g=>g.key==='tonne1')?.earnedAt).toBeUndefined();
});
