import { useState } from 'react';
import { platePlan, plateSizes, decimalInput } from './platePlan';
import { faNumber, type Workout } from './trainingModel';
import { trainingAwards } from './workoutAnalytics';

const number = new Intl.NumberFormat('fa-IR',{maximumFractionDigits:2}).format;
const awardDate=new Intl.DateTimeFormat('fa-IR',{dateStyle:'medium',timeZone:'Asia/Tehran'});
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
    <div className="gym-awards">{visible.map(({key,target,unit,value,earnedAt,sessionTitle,remaining,remainingUnit,metric})=><figure key={key}>
      <img loading="lazy" alt={earnedAt!==undefined?'کسب شده':'قفل'} src={root+'badges/'+key+(earnedAt!==undefined?'':'_off')+'.webp'}/>
      <figcaption>{number(target)} {unit}</figcaption>
      <progress aria-label={number(target)+' '+unit} max={target} value={Math.min(target,value)}/>
      {earnedAt!==undefined ? <>
        <small>کسب شد · {awardDate.format(earnedAt)}</small>
        <small style={{overflowWrap:'anywhere'}}>{sessionTitle}</small>
      </> : <small>{metric==='streak'?'بهترین زنجیره · '+number(value)+' روز':number(remaining)+' '+remainingUnit+' مانده'}</small>}
    </figure>)}</div>
    <small>Based on GymMane by InlitX · <a href={root+'NOTICE.txt'}>منابع تصاویر</a> · <a href={root+'LICENSE'}>GPL-3.0</a></small>
  </details>;
}

export function LoadTools() {
  const [total,setTotal]=useState('');
  const [bar,setBar]=useState('20');
  const [reps,setReps]=useState('1');
  const [pairs,setPairs]=useState<Record<number,string>>({});
  const weight=decimalInput(total);
  const barWeight=decimalInput(bar);
  const invalid=Object.values(pairs).some(value=>value!==''&&(!Number.isInteger(decimalInput(value))||decimalInput(value)>100));
  const counts=plateSizes.map(size=>pairs[size]?decimalInput(pairs[size]):undefined);
  const plan=invalid?undefined:platePlan(weight,barWeight,counts);
  const side=plan?.exact;
  const message=invalid?'تعداد جفت‌ها باید عدد صحیح بین صفر و ۱۰۰ باشد.':
    !(barWeight>0&&barWeight<=1000)?'وزن میله را با عدد مثبت تا ۱۰۰۰ کیلوگرم وارد کن.':
    total&&!plan?'وزن کل باید حداقل برابر وزن میله و حداکثر ۱۰۰۰ کیلوگرم باشد.':'';
  return <details className="pace-training-panel atlas">
    <summary>محاسبهٔ وزنه، صفحه‌ها و رکورد تخمینی</summary>
    <div className="pace-log-form">
      <label>وزن کل با میله (کیلوگرم)<input type="text" dir="ltr" inputMode="decimal" value={total} onChange={e=>setTotal(e.target.value)}/></label>
      <label>وزن میله<input type="text" dir="ltr" inputMode="decimal" value={bar} onChange={e=>setBar(e.target.value)}/></label>
      <label>تعداد تکرار<select value={reps} onChange={e=>setReps(e.target.value)}>{Array.from({length:10},(_,i)=><option key={i} value={i+1}>{number(i+1)}</option>)}</select></label>
    </div>
    <details className="gym-plates">
      <summary>صفحه‌های در دسترس</summary>
      <p>تعداد جفت‌ها را وارد کن. صفر یعنی این صفحه را نداری. خالی یعنی نامحدود.</p>
      <div>{plateSizes.map(size=><label key={size}>{number(size)} کیلوگرم
        <input aria-label={'تعداد جفت '+number(size)+' کیلوگرمی'} dir="ltr" inputMode="numeric" placeholder="∞" value={pairs[size]??''} onChange={event=>setPairs({...pairs,[size]:event.target.value})}/>
      </label>)}</div>
      <button type="button" onClick={()=>setPairs({})}>حذف محدودیت صفحه‌ها</button>
    </details>
    {message&&<p role="alert">{message}</p>}
    {plan && <div aria-live="polite">
      <p>صفحه‌های هر سمت از داخل به بیرون · {side ? side.length ? <><bdi dir="ltr">{side.map(number).join(' + ')}</bdi> کیلوگرم</>:'فقط میله':'با صفحه‌های موجود قابل چیدن نیست.'}</p>
      {!side&&<div className="gym-nearest">{[plan.lower,plan.higher].map((candidate,i)=>candidate!==undefined&&
        <button type="button" key={i} onClick={()=>setTotal(String(candidate))}>{i?'سنگین‌تر':'سبک‌تر'} · {number(candidate)} کیلوگرم</button>)}</div>}
      <p>حجم ست · {number(weight*Number(reps))} کیلوگرم</p>
      <p>معادل پوند · {number(weight*2.2046226)}</p>
      <p>یک تکرار بیشینهٔ تخمینی (Epley) · {faNumber.format(Number(reps)===1?weight:weight*(1+Number(reps)/30))} کیلوگرم</p>
    </div>}
  </details>;
}
