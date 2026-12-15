import { trainingTasks, type Muscle, type Workout } from './trainingModel';
export function workoutAnalytics(workouts: readonly Workout[]) {
  const finished = workouts.filter(w => w.finished !== undefined);
  let volume = 0, minutes = 0, sets = 0;
  const muscles: Partial<Record<Muscle, number>> = {};
  const records = new Map<string, { name: string; weight: number; amount: number; date: number }>();
  for (const workout of finished) {
    minutes += Math.max(0, (workout.finished! - workout.started) / 60_000);
    const tasks = trainingTasks(workout.day);
    for (const log of workout.sets) {
      const exercise = tasks[log.task]?.exercise;
      if (!exercise) continue;
      sets++;
      for (const muscle of exercise.muscles) muscles[muscle] = (muscles[muscle] ?? 0) + 1;
      if (exercise.unit === 'seconds' || log.weight === undefined) continue;
      volume += log.weight * log.amount;
      const best = records.get(exercise.label);
      if (!best || log.weight > best.weight || (log.weight === best.weight && log.amount > best.amount)) {
        records.set(exercise.label, { name: exercise.name, weight: log.weight, amount: log.amount, date: workout.started });
      }
    }
  }
  return { sessions: finished.length, sets, volume, minutes: Math.round(minutes), muscles, records: [...records.values()].sort((a, b) => b.date - a.date) };
}
export function previousPerformance(workouts: readonly Workout[], exerciseLabel: string) {
  for (const workout of workouts) {
    const tasks = trainingTasks(workout.day);
    const matches = workout.sets.filter(log => tasks[log.task]?.exercise.label === exerciseLabel);
    if (matches.length) return matches.at(-1);
  }
  return undefined;
}

const tehranDay = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tehran'});
export function workoutDays(history:readonly Workout[]){
  const days=new Map<string,Workout[]>();
  const finished=history.filter(w=>w.finished!==undefined).sort((a,b)=>b.started-a.started);
  for(const workout of finished){
    const key=tehranDay.format(workout.started);
    const entries=days.get(key)??[];
    entries.push(workout);
    days.set(key,entries);
  }
  return days;
}

export function trainingAwards(history:readonly Workout[]){
  const goals=[
    ...[1,10,50,100,365,500,1000].map(target=>({key:target===1?'firstWorkout':'workouts'+target,target,unit:'جلسه',metric:'sessions' as const})),
    ...[3,7,30,100,365].map(target=>({key:'streak'+target,target,unit:'روز پیاپی',metric:'streak' as const})),
    {key:'exercises75',target:75,unit:'حرکت متفاوت',metric:'moves' as const},
    ...[100,1000,10000].map(target=>({key:'sets'+target,target,unit:'ست',metric:'sets' as const})),
    ...[10,50,100,500].map(target=>({key:'hours'+target,target,unit:'ساعت',metric:'hours' as const})),
    ...[1,10,100,1000].map(target=>({key:target===1?'tonne1':'tonnes'+target,target,unit:'تن حجم تمرین',metric:'tonnes' as const})),
  ];
  const values={sessions:0,sets:0,hours:0,tonnes:0,moves:0,streak:0};
  const earned=new Map<string,Workout>();
  const moves=new Set<string>();
  const runs=new Map<number,number>();
  let duration=0,volume=0;
  // Merge adjacent day ranges in completion order, including late finishes.
  const sorted=history.filter(w=>w.finished!==undefined).sort((a,b)=>a.finished!-b.finished!);
  for(const w of sorted){
    const tasks=trainingTasks(w.day);
    const before=values.sets;
    for(const log of w.sets){
      const exercise=tasks[log.task]?.exercise;
      if(!exercise||log.amount<=0)continue;
      values.sets++;
      moves.add(exercise.label.trim().toLowerCase().replace(/[\s_-]+/g,' '));
      if(exercise.unit==='reps'&&log.weight!==undefined)volume+=Math.round(log.weight*10)*log.amount;
    }
    if(values.sets===before)continue;
    values.sessions++;
    duration+=Math.max(0,w.finished!-w.started);
    values.hours=duration/3600000;
    values.tonnes=volume/10000;
    values.moves=moves.size;
    const day=Date.parse(tehranDay.format(w.started))/86400000;
    if(!runs.has(day)){
      const left=runs.get(day-1)??0,right=runs.get(day+1)??0;
      const length=left+right+1;
      runs.set(day,length).set(day-left,length).set(day+right,length);
      values.streak=Math.max(values.streak,length);
    }
    for(const goal of goals){
      if(!earned.has(goal.key)&&values[goal.metric]>=goal.target)earned.set(goal.key,w);
    }
  }
  return goals.map(goal=>{
    const session=earned.get(goal.key);
    const value=values[goal.metric];
    // Use source units so a rounded display cannot unlock a badge early.
    const remaining=goal.metric==='hours' ? Math.ceil((goal.target*3600000-duration)/60000)
      : goal.metric==='tonnes' ? (goal.target*10000-volume)/10 : goal.target-value;
    const remainingUnit=goal.metric==='hours'?'دقیقه':goal.metric==='tonnes'?'کیلوگرم':goal.unit;
    return {...goal,value,remaining:Math.max(0,remaining),remainingUnit,
      earnedAt:session?.finished,sessionTitle:session?.day.title};
  });
}

// Resolve against each historical snapshot, since substitutions and order can change.
export function priorRound(history: readonly Workout[], active: Workout, task: ReturnType<typeof trainingTasks>[number]) {
  const candidates = history.filter(w => w.profileId === active.profileId && w.finished !== undefined &&
    w.id !== active.id && w.started < active.started).sort((a,b) => b.started - a.started);
  for (const session of candidates) {
    const tasks = trainingTasks(session.day);
    const log = session.sets.find(entry => {
      const prior = tasks[entry.task];
      return prior?.round === task.round && prior.exercise.label === task.exercise.label &&
        prior.exercise.unit === task.exercise.unit;
    });
    if (log) return { ...log, started: session.started };
  }
}
