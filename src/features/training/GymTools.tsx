import { useState } from 'react';
import { plates } from './discovery';
import { faNumber, type Workout } from './trainingModel';
import { workoutAnalytics } from './workoutAnalytics';

const number = new Intl.NumberFormat('fa-IR',{maximumFractionDigits:2}).format;
const root = import.meta.env.BASE_URL+'illustrations/';
export function Awards({ history }: {history: Workout[]}) {
  const stats = workoutAnalytics(history);
  const goals: [string,number,string,number][] = [
    ['firstWorkout',1,'جلسه',stats.sessions],
    ...[10,50,100,365,500,1000].map(n=>['workouts'+n,n,'جلسه',stats.sessions] as [string,number,string,number]),
    ...[100,1000,10000].map(n=>['sets'+n,n,'ست',stats.sets] as [string,number,string,number]),
    ...[10,50,100,500].map(n=>['hours'+n,n,'ساعت',Math.floor(stats.minutes/60)] as [string,number,string,number]),
    ...[1,10,100,1000].map(n=>[n===1?'tonne1':'tonnes'+n,n,'تن حجم تمرین',Math.floor(stats.volume/1000)] as [string,number,string,number]),
  ];
  return <details id="awards" className="pace-training-panel"><summary>مدال‌های من · {number(goals.filter(([,goal,,value])=>value>=goal).length)} از {number(goals.length)}</summary>
    <div className="gym-awards">{goals.map(([key,target,unit,value])=><figure key={key}>
      <img loading="lazy" alt={value>=target?'کسب شده':'قفل'} src={root+'badges/'+key+(value>=target?'':'_off')+'.webp'}/>
      <figcaption>{number(target)} {unit}</figcaption>
      <progress aria-label={unit} max={target} value={Math.min(target,value)}/>
      <small>{value>=target?'کسب شد':number(target-value)+' '+unit+' تا مدال'}</small>
    </figure>)}</div>
    <small>Based on GymMane by InlitX · <a href={root+'NOTICE.txt'}>منابع تصاویر</a> · <a href={root+'LICENSE'}>GPL-3.0</a></small>
  </details>;
}

export function LoadTools() {
  const [total,setTotal]=useState('');
  const [bar,setBar]=useState('20');
  const [reps,setReps]=useState('1');
  const weight = Number(total);
  const side = plates(weight,Number(bar));
  return <details className="pace-training-panel atlas">
    <summary>محاسبهٔ وزنه، صفحه‌ها و رکورد تخمینی</summary>
    <div className="pace-log-form">
      <label>وزن کل با میله (کیلوگرم)<input type="number" step="any" min="0" max="1000" inputMode="decimal" value={total} onChange={e=>setTotal(e.target.value)}/></label>
      <label>وزن میله<input type="number" step="any" min="0" inputMode="decimal" value={bar} onChange={e=>setBar(e.target.value)}/></label>
      <label>تعداد تکرار<select value={reps} onChange={e=>setReps(e.target.value)}>{Array.from({length:10},(_,i)=><option key={i} value={i+1}>{number(i+1)}</option>)}</select></label>
    </div>
    {weight>0 && weight<=1000 && <div aria-live="polite">
      <p>صفحه‌های هر سمت از داخل به بیرون · {side ? side.length ? side.map(number).join(' + ')+' کیلوگرم':'فقط میله':'با صفحه‌های ۱٫۲۵ تا ۲۰ کیلوگرمی قابل چیدن نیست.'}</p>
      <p>حجم ست · {number(weight*Number(reps))} کیلوگرم</p>
      <p>معادل پوند · {number(weight*2.2046226)}</p>
      <p>یک تکرار بیشینهٔ تخمینی (Epley) · {faNumber.format(Number(reps)===1?weight:weight*(1+Number(reps)/30))} کیلوگرم</p>
    </div>}
  </details>;
}
