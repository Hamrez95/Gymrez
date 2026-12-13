import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { motion, useReducedMotion } from 'motion/react';
import { readWorkouts, workoutKey } from '../programs/localProgramArchive';
import { muscleLabels, faDate, faNumber, trainingTasks, type Muscle } from './trainingModel';
import { workoutAnalytics, workoutDays } from './workoutAnalytics';
import { Icon } from '../../shared/design/Icon';
const dayMs = 86400000;
const jalali = new Intl.DateTimeFormat('fa-IR', { year: 'numeric', month: 'long', timeZone: 'UTC' });
const persianDay = new Intl.DateTimeFormat('fa-IR', { day: 'numeric', timeZone: 'UTC' });
const localDay = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tehran'});
const dayKey = (time:number)=>localDay.format(time);
const clock = new Intl.DateTimeFormat('fa-IR',{timeZone:'Asia/Tehran',timeStyle:'short'});
export function TrainingInsights({ profileId }: { profileId: string }) {
  const query = useQuery({ queryKey: workoutKey(profileId), queryFn: () => readWorkouts(profileId) });
  const [today] = useState(() => dayKey(Date.now()));
  const [monthAnchor, setMonthAnchor] = useState(() => Date.parse(dayKey(Date.now()) + 'T12:00:00Z'));
  const reduce = useReducedMotion();
  const history = query.data?.history ?? [];
  const stats = workoutAnalytics(history);
  const month = jalali.format(monthAnchor);
  const dates = Array.from({ length: 91 }, (_, i) => monthAnchor + (i - 45) * dayMs).filter(time => jalali.format(time) === month);
  const first = dates[0];
  const last = dates.at(-1)!;
  const offset = (new Date(first).getUTCDay() + 1) % 7;
  const completed = workoutDays(history);
  const [picked,setPicked]=useState('');
  const sessions=completed.get(picked);
  function choose(date:string){
    setPicked(date);
    setMonthAnchor(Date.parse(date+'T12:00:00Z'));
  }
  const distribution = Object.entries(stats.muscles).sort((a, b) => b[1] - a[1]) as [Muscle, number][];
  const largest = Math.max(1, ...distribution.map(([,count]) => count));
  return <section className="pace-insights" aria-labelledby="insights-title">
    <header className="pace-section-title"><h2 id="insights-title">مسیر قدرت تو</h2><Icon name="chart" /></header>
    {query.isError && <p role="alert">دریافت آمار تمرین انجام نشد. <button type="button" onClick={()=>void query.refetch()}>دریافت دوبارهٔ آمار</button></p>}
    {query.isPending && <p role="status">در حال دریافت سوابق تمرین…</p>}
    {query.data && <>
    <div className="pace-insight-metrics">{[
      ['جلسهٔ تکمیل‌شده', stats.sessions, ''], ['ست ثبت‌شده', stats.sets, ''], ['حجم وزنهٔ ثبت‌شده', stats.volume, 'کیلوگرم'], ['زمان جلسه‌ها', stats.minutes, 'دقیقه'],
    ].map(([label,value,unit]) => <div key={label}><span>{label}</span><strong>{faNumber.format(Number(value))}</strong><small>{unit}</small></div>)}</div>
    <div className="pace-training-grid">
      <div className="pace-training-panel pace-calendar">
        <header><button type="button" aria-label="ماه قبل" onClick={() => {setPicked('');setMonthAnchor(first - dayMs);}}>‹</button><h3>{month}</h3><button type="button" aria-label="ماه بعد" onClick={() => {setPicked('');setMonthAnchor(last + dayMs);}}>›</button></header>
        <div className="pace-calendar-grid" aria-label="تقویم جلسات ثبت‌شده">
          {['ش','ی','د','س','چ','پ','ج'].map((d,i) => <small key={i}>{d}</small>)}
          {Array.from({ length: offset },(_,i) => <span key={'empty'+i} />)}
          {dates.map(time=>{
            const key=dayKey(time);
            return completed.has(key)
              ? <button key={key} type="button" data-completed="true" data-today={key===today} aria-pressed={key===picked} aria-label={'نمایش تمرین‌های '+faDate.format(time)} onClick={()=>choose(key)}>{persianDay.format(time)}</button>
              : <span key={key} data-today={key===today}>{persianDay.format(time)}</span>;
          })}
        </div>
        {completed.size>0 && <div className="gym-day-history">
          <label>روزهای تمرین
            <select aria-label="روزهای تمرین" value={sessions?picked:''} onChange={event=>choose(event.target.value)}>
              <option value="" disabled>انتخاب روز از سوابق</option>
              {Array.from(completed,([date,items])=><option key={date} value={date}>{faDate.format(items[0].started)} · {faNumber.format(items.length)} جلسه</option>)}
            </select>
          </label>
          <div aria-live="polite">
            {sessions?.map(w=>{
              const tasks=trainingTasks(w.day);
              return <article key={w.id}>
                <h4>{w.day.title} · {clock.format(w.started)}</h4>
                <ol>{w.sets.map(log=>{
                  const task=tasks[log.task];
                  if(!task)return null;
                  return <li key={log.task}><strong>{task.exercise.name}</strong>
                    <small>ست {faNumber.format(task.round)} · {faNumber.format(log.amount)} {task.exercise.unit==='seconds'?'ثانیه':'تکرار'}
                      {log.weight!==undefined && <> · {faNumber.format(log.weight)} کیلوگرم</>}
                      {log.rir!==undefined && <> · تکرار مانده {faNumber.format(log.rir)}</>}
                    </small></li>;
                })}</ol>
              </article>;
            })}
          </div>
        </div>}
      </div>
      <div className="pace-training-panel"><h3>توزیع ست‌ها بین عضلات</h3>
        {!distribution.length && <p>پس از اولین جلسه، عضلات تمرین‌داده‌شده اینجا نمایش داده می‌شوند.</p>}
        <ul className="pace-muscle-distribution">{distribution.map(([muscle,count]) => <li key={muscle}><div><span>{muscleLabels[muscle]}</span><b>{faNumber.format(count)} ست</b></div><div className="pace-distribution-track"><motion.span initial={reduce ? false : { scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: .3 }} style={{ width: count / largest * 100+'%' }} /></div></li>)}</ul>
        {distribution.length > 0 && <small>بر اساس عضلات اصلی هر ست؛ یک ست می‌تواند چند عضلهٔ اصلی داشته باشد.</small>}
      </div>
    </div>
    {stats.records.length > 0 && <div className="pace-training-panel"><h3><Icon name="trophy" /> بهترین وزنه‌های ثبت‌شده</h3><div className="pace-records">{stats.records.slice(0,6).map(record => <div key={record.name}><span>{record.name}</span><strong>{faNumber.format(record.weight)} <small>کیلوگرم × {faNumber.format(record.amount)}</small></strong><small>{faDate.format(record.date)}</small></div>)}</div></div>}
    {query.isSuccess && !stats.sessions && <p className="pace-empty-copy">با پایان اولین تمرین، آمار و تقویم تو شروع می‌شود.</p>}
    </>}
  </section>;
}
