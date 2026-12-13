import type { Muscle } from './trainingModel';

// Only curated movement/gear pairs may be suggested. More specific variants
// remain discoverable by name without guessing equipment from a substring.
export const choices: Record<Muscle, Record<string,string>> = {
  chest:{'دمبل':'dumbbell-bench-press','دستگاه':'machine-chest-press','وزن بدن':'push-up','هالتر':'bench-press'},
  shoulder:{'دمبل':'standing-dumbbell-press','دستگاه':'machine-shoulder-press'},
  rearDelt:{'دستگاه':'reverse-pec-deck','سیم‌کش':'cable-rear-delt-fly'},
  upperBack:{'دمبل':'dumbbell-bent-over-row','دستگاه':'machine-row','هالتر':'barbell-row'},
  lats:{'بارفیکس':'pull-up','سیم‌کش':'lat-pulldown','دمبل':'one-arm-dumbbell-row'},
  biceps:{'دمبل':'hammer-curl','دستگاه':'machine-biceps-curl','سیم‌کش':'single-arm-cable-curl'},
  triceps:{'سیم‌کش':'rope-tricep-pushdown','هالتر':'close-grip-bench-press'},
  forearm:{'دمبل':'dumbbell-reverse-curl','هالتر':'reverse-curl'},
  abs:{'وزن بدن':'crunch','سیم‌کش':'cable-crunch','بارفیکس':'hanging-knee-raise'},
  obliques:{'وزن بدن':'bicycle-crunch','سیم‌کش':'pallof-press'},
  glutes:{'دمبل':'dumbbell-sumo-deadlift','هالتر':'sumo-deadlift'},
  quads:{'دمبل':'dumbbell-squat','دستگاه':'leg-extension','هالتر':'front-squat'},
  hamstrings:{'دمبل':'dumbbell-romanian-deadlift','دستگاه':'lying-leg-curl','وزن بدن':'bodyweight-romanian-deadlift'},
  calves:{'دستگاه':'leg-press-calf-raise','دمبل':'dumbbell-seated-one-leg-calf-raise'},
};

export function plates(total:number,bar:number) {
  if (!Number.isFinite(total+bar) || total < bar || bar <= 0 || total > 1000 || !Number.isInteger((total-bar)/2.5)) return;
  let left = (total-bar)/2;
  return [20,10,5,2.5,1.25].flatMap(weight=>{
    const count = Math.floor(left/weight);
    left -= weight*count;
    return Array<number>(count).fill(weight);
  });
}
