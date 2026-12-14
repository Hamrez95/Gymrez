import { useState } from 'react';
import { plates } from './discovery';
import { faDate, faNumber, type Workout } from './trainingModel';
import { trainingAwards } from './workoutAnalytics';

const number = new Intl.NumberFormat('fa-IR',{maximumFractionDigits:2}).format;
const root = import.meta.env.BASE_URL+'illustrations/';
export function Awards({ history }: {history: Workout[]}) {
  const goals=trainingAwards(history);
  const [filter,setFilter]=useState('همه');
  const earned=goals.filter(goal=>goal.earnedAt!==undefined).length;
  const visible=goals.filter(goal=>filter==='همه'||(filter==='کسب‌شده')===(goal.earnedAt!==undefined));
  return <details id="awards" className="pace-training-panel"><summary>مدال‌های من · {number(earned)} از {number(goals.length)}</summary>
    <div role="group" aria-label="فیلتر مدال‌ها" className="gym-award-tabs">
      {['همه','کسب‌شده','در مسیر'].map(label=><button type="button" key={label} aria-pressed={filter===label} onClick={()=>setFilter(label)}>{label}</button>)}
    </div>
    <p>مبنای محاسبه، جلسه‌های پایان‌یافته با ست ثبت‌شده است. روزهای پیاپی از طولانی‌ترین زنجیرهٔ روزهای تمرین به وقت تهران به دست می‌آید.</p>
    {!visible.length&&<p role="status">{filter==='کسب‌شده'?'هنوز مدالی کسب نشده است.':'همهٔ مدال‌ها را کسب کرده‌ای.'}</p>}
    <div className="gym-awards">{visible.map(({key,target,unit,value,earnedAt})=><figure key={key}>
      <img loading="lazy" alt={earnedAt!==undefined?'کسب شده':'قفل'} src={root+'badges/'+key+(earnedAt!==undefined?'':'_off')+'.webp'}/>
      <figcaption>{number(target)} {unit}</figcaption>
      <progress aria-label={number(target)+' '+unit} max={target} value={Math.min(target,value)}/>
      <small>{earnedAt!==undefined?'کسب شد · '+faDate.format(earnedAt):number(value)+' از '+number(target)}</small>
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
