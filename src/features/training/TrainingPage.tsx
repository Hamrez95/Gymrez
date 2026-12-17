import { Awards, LoadTools } from "./GymTools";
import { Notebook } from "./Notebook";
import { MovementAtlas, useEquipment } from './MovementAtlas';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { findArt } from './atlas';
import {routineSlot, useRoutineDefaults} from './useRoutineDefaults';
import { resetAdjustment, adjust, alternative, gearSuggestion, routineOrder, sessionDay } from './substitutions';
import { starter } from './routine';
import { Icon } from '../../shared/design/Icon';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { Button, SegmentProgress } from '../../shared/design/components';
import { archiveKey, cancelEmptyWorkout, readArchive, readWorkouts, readSavedWorkouts, startWorkout, updateWorkout, workoutKey } from '../programs/localProgramArchive';
import { ExerciseDemo } from './ExerciseDemo';
import { previousPerformance, priorRound } from './workoutAnalytics';
import { SuccessMark } from '../../shared/design/SuccessMark';
import { useShellProfile } from '../../app/shellContext';
import { ProfileAvatar } from '../../shared/design/ProfileAvatar';
import { MuscleMap } from './MuscleMap';
import { faDate, faNumber, trainingTasks, type Exercise, type Workout } from './trainingModel';
import './training.css';

const currentTimestamp = () => Date.now();
const number = (n: number) => faNumber.format(n);
const restLabel = (exercise: Exercise) => exercise.restTo ? `${number(exercise.rest)} تا ${number(exercise.restTo)} ثانیه` : exercise.rest ? `${number(exercise.rest)} ثانیه` : 'بدون استراحت';

export function TrainingPage({ profileId }: { profileId: string }) {
  const { activeProfile,userId } = useShellProfile();
  const storageKey='gymrez-atlas-gear:'+JSON.stringify([userId??'guest',activeProfile?.householdId,profileId]);
  return <ScopedTraining key={storageKey} storageKey={storageKey} profileId={profileId}/>;
}

function ScopedTraining({profileId,storageKey}:{profileId:string;storageKey:string}){
  const {activeProfile,userId}=useShellProfile();
  const equipment=useEquipment(storageKey);
  const [savedAction, setSavedAction] = useState(0);
  const [finishedId, setFinishedId] = useState<string>();
  const archive = useQuery({ queryKey: archiveKey(profileId), queryFn: () => readArchive(profileId) });
  const workouts = useQuery({ queryKey: workoutKey(profileId), queryFn: () => readWorkouts(profileId) });
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const { hash } = useLocation();
  const requestedDay = Number(params.get('day') ?? 0);
  const builtIn = params.get('plan') === 'three';
  const [focus, setFocus] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const imported = archive.data?.documents.find(item => item.id === archive.data?.currentId);
  const current = builtIn || !imported?.training ? starter : imported;
  const plan = current?.training;
  const day = plan?.days[requestedDay] ? requestedDay : 0;
  const source = plan?.days[day] ?? plan?.days[0];
  const slot=routineSlot(userId,activeProfile?.householdId,profileId,day);
  const defaults=useRoutineDefaults(slot,current===starter);
  const {indices,changes,order}=defaults.current;
  const locked=busy||defaults.writing||defaults.loading;
  const layout=current===starter && source ? routineOrder(source,order) : undefined;
  const adjusted=layout && source ? sessionDay(source,indices,changes) : undefined;
  const selected=layout && adjusted ? {...adjusted,exercises:layout.positions.map(i=>adjusted.exercises[i])} : source;
  const position=layout?.positions[focus]??layout?.positions[0]??focus;
  const original=source?.exercises[position];
  const option=current===starter && original ? alternative(original) : undefined;
  const replaced=indices.includes(position);
  const suggested = !activeProfile || !layout || !source ? [] : layout.positions.flatMap((id,index)=>{
    const candidate=gearSuggestion(source.exercises[id],equipment.inventory,indices.includes(id));
    return candidate ? [{id,index,...candidate}] : [];
  });
  const exercise = selected?.exercises[focus] ?? selected?.exercises[0];
  const active = workouts.data?.active;
  const preview = params.has('day') && params.get('preview') === '1';
  const reduce = useReducedMotion();

  useEffect(()=>{
    if(!hash || workouts.isPending) return;
    const target = document.getElementById(hash.slice(1));
    if(target instanceof HTMLDetailsElement) target.open=true;
    target?.scrollIntoView({block:'start'});
  },[hash,workouts.isPending,active?.id]);

  async function commit(action: () => Promise<unknown>) {
    setBusy(true);
    setSavedAction(previous=>-Math.abs(previous));
    setError('');
    try {
      const finishing = Boolean(active?.sets.length);
      await action();
      setSavedAction(previous=>Math.abs(previous)+1);
      if(!active) {
        defaults.discard();
        setParams(prev=>{prev.delete('preview');return prev;},{replace:true});
        window.scrollTo({top:0});
      }
      if (finishing && active) setFinishedId(active.id);
      const key = workoutKey(profileId);
      await queryClient.cancelQueries({ queryKey:key });
      queryClient.setQueryData(key,await readSavedWorkouts(profileId));
    } catch (cause) {
      await queryClient.invalidateQueries({ queryKey: workoutKey(profileId) });
      setError(cause instanceof Error ? cause.message : 'ذخیرهٔ جلسه ممکن نبود.');
    } finally {
      setBusy(false);
    }
  }

  const completed=!active && workouts.data?.history.find(record=>record.id===finishedId);
  if(completed && params.get('watch')==='1'){
    return <section className="pace-training">
      <div className="pulse-live" data-watch="true">
        <div className="pace-training-panel">
          <strong role="status">جلسه روی دستگاه ثبت شد</strong>
          <p>{completed.day.title}</p>
          <p>{number(completed.sets.length)} ست و نوبت · {number(Math.max(0,Math.round(((completed.finished??completed.started)-completed.started)/60000)))} دقیقه</p>
          {userId && <p>وضعیت ارسال را در بخش همگام‌سازی بررسی کن.</p>}
          <Button variant="secondary" onClick={()=>setParams(prev=>{prev.delete('watch');return prev;},{replace:true})}>خروج از نمای ساعت</Button>
        </div>
      </div>
    </section>;
  }
  if(!builtIn && !active && (archive.isPending || workouts.isPending) && !hash) {
    return <section className="pace-training"><h1>تمرین من</h1>
      <div role="status" className="pulse-loading">در حال بازیابی برنامه و جلسهٔ قبلی…</div>
      <Link className="pulse-extra" to="/workout?plan=three&day=0&preview=1">دیدن برنامهٔ سه‌روزه بدون انتظار ←</Link>
    </section>;
  }
  return <section className="pace-training">
    <header className="pace-training-hero pace-training-hero--personal"><div><h1>تمرین من</h1>{current && <p>{active && !preview ? active.day.title : current.title}{!active && current!==starter && plan && <> · {number(plan.weeks)} هفته</>}</p>}</div>{activeProfile && <ProfileAvatar profile={activeProfile} hero />}</header>

    {error && <p role="alert">{error}</p>}
    {(archive.isError || workouts.isError) && <p role="alert">بخشی از داده‌ها دریافت نشد. <button onClick={()=>{void archive.refetch();void workouts.refetch();}}>تلاش دوباره ↻</button></p>}
    {completed && <motion.div className="pace-workout-success" role="status" initial={reduce ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}><SuccessMark /><div><strong>تمرینت ثبت شد</strong><p>جزئیات در سابقهٔ دستگاه قرار گرفت. وضعیت ارسال به سرور در بخش همگام‌سازی است.</p></div></motion.div>}
    {active && !preview ? <WorkoutPlayer key={active.id} workout={active} history={workouts.data?.history ?? []} savedAction={savedAction} busy={busy} commit={commit} /> :
      selected && plan && current && exercise ? <>
        <div className="pace-workout-tabs" role="group" aria-label="انتخاب جلسه">
          {plan.days.map((option, i) => <Button key={option.title} disabled={defaults.writing} variant={day === i ? 'primary' : 'secondary'} aria-pressed={day === i} onClick={() => { setParams(prev=>{prev.set('day',String(i));return prev;},{replace:true}); setFocus(0); }}><span>{current.id===starter.id?['شنبه','دوشنبه','چهارشنبه'][i]:option.title}</span></Button>)}
        </div>
        <div className="pulse-start">
          <div><h2>{selected.title}</h2><small>{number(selected.exercises.length)} حرکت · {number(trainingTasks(selected).length)} نوبت {current===starter && (defaults.dirty||defaults.hasSaved)?' · تنظیم‌شده':current.id===starter.id?' · ۹۰ دقیقه':''}</small></div>
          {active ? <Link className="pace-button pace-button--primary" to="/workout">ادامهٔ تمرین</Link> : <Button disabled={locked || !workouts.isSuccess || (!builtIn && archive.isPending)} loading={busy} onClick={() => void commit(() => startWorkout(profileId, current.id, selected))}><span aria-hidden="true">▶</span> شروع تمرین</Button>}
        </div>
        {!active && current===starter && <div className="gym-defaults">
          {defaults.loading && <small role="status">بررسی تنظیمات این روز…</small>}
          {defaults.issue && <p role="alert">{defaults.issue} <button type="button" onClick={defaults.reload}>کنار گذاشتن تغییرات و خواندن دوباره</button></p>}
          {defaults.ready && (defaults.dirty||defaults.hasSaved) && <>
            <small role="status">{defaults.dirty?'تغییرات فعلاً فقط برای همین جلسه است.':'تنظیمات ذخیره‌شدهٔ این روز فعال است.'} ذخیره فقط برای این پروفایل در همین مرورگر است.</small>
            {defaults.dirty && <Button disabled={locked} onClick={()=>void defaults.save(defaults.current)}>ذخیره برای دفعات بعد</Button>}
            {defaults.dirty && <Button disabled={locked} variant="secondary" onClick={defaults.discard}>لغو تغییرات این روز</Button>}
            {defaults.hasSaved && !defaults.dirty && <Button disabled={locked} variant="secondary" onClick={()=>{if(window.confirm('تنظیمات ذخیره‌شدهٔ این روز پاک شود؟'))void defaults.save(null);}}>بازگشت به برنامهٔ اصلی</Button>}
          </>}
        </div>}
        {workouts.isPending && <p role="status">بررسی جلسهٔ ناتمام…</p>}
        <div className="pace-training-grid pulse-preview">
          <div className="pace-training-panel">
            <details><summary>گرم‌کردن</summary><p>{selected.warmup}</p></details>
            {!active && suggested.length>0 && <details className="gym-adjust gym-suggestions">
              <summary>پیشنهاد براساس تجهیزات من · {number(suggested.length)}</summary>
              <p>وسیلهٔ اصلی بررسی شده است. پیش از شروع، لوازم جانبی و دستگاه دقیق را هم بررسی کن.</p>
              {suggested.map(({id,index,from,to,gear})=><div key={id}>
                <span>{from} · {gear}</span>
                <Button variant="secondary" disabled={locked} onClick={()=>{
                  defaults.edit({indices:indices.includes(id)?indices.filter(i=>i!==id):[...indices,id]});
                  setFocus(index);
                }}>انتخاب {to}</Button>
              </div>)}
            </details>}
            <ol id="pulse-list" className="pace-exercise-list">
              {selected.exercises.map((item, i) => <li key={item.name}>
                <button aria-pressed={i === focus} onClick={() => {setFocus(i);if(matchMedia('(max-width: 760px)').matches) document.getElementById('pulse-demo')?.scrollIntoView({block:'start'});}} type="button">
                  <span className="pulse-thumb">{findArt(item.label)?<img alt="" loading="lazy" width="50" height="50" src={import.meta.env.BASE_URL+'illustrations/poses/'+findArt(item.label)+'.svg'}/>:<Icon name="dumbbell"/>}</span>
                  <strong>{item.name}{current===starter && indices.includes(layout?.positions[i]??i) && <small> · جایگزین</small>}</strong>
                  <small>{number(item.sets)} {item.unit === 'seconds' ? 'نوبت' : 'ست'} · {item.target}</small>
                  {item.group && <bdi className="pace-exercise-group">{item.group}</bdi>}
                </button>
              </li>)}
            </ol>

          </div>
          <div id="pulse-demo"><AnimatePresence mode="wait" initial={false}>
            <motion.div className="pace-training-panel pace-inspector" key={original?.label??exercise.label} initial={reduce ? false : { opacity: 0, x: 8 }} animate={{ opacity: 1, x: 0 }} exit={reduce ? undefined : { opacity: 0 }} transition={{ duration: 0.16 }}>
              {!active && option && original && <div className="pulse-swap">
                <small>حرکت جایگزین را پیش از شروع انتخاب کن.</small>
                <Button disabled={locked} variant="secondary" onClick={()=>defaults.edit({indices:replaced?indices.filter(i=>i!==position):[...indices,position]})}>
                  {replaced?'بازگرداندن '+original.name:'جایگزینی با '+option.name}
                </Button>
              </div>}
              {!active && current===starter && source && original && <details className="gym-adjust">
                <summary>تنظیم همین جلسه · {number(exercise.sets)} نوبت · {restLabel(exercise)}</summary>
                <p>برای استفادهٔ دوباره، بالای فهرست حرکت‌ها «ذخیره برای دفعات بعد» را بزن.</p>
                {exercise.group && <p>ترتیب و تعداد ست برای هر دو حرکت سوپرست تغییر می‌کند.</p>}
                <p role="status">حرکت {number(focus+1)} از {number(selected.exercises.length)}</p>
                <div>{([-1,1] as const).map(step=>{
                  const destination=layout?.move(position,step);
                  return <Button key={step} disabled={locked||!destination} variant="secondary" onClick={()=>{
                    if(!destination)return;
                    defaults.edit({order:destination.order});
                    setFocus(destination.focus);
                  }}>{step===-1?'یک جایگاه بالاتر':'یک جایگاه پایین‌تر'}</Button>;
                })}</div>
                <div>{(['sets','rest'] as const).map(field=>changes[position]?.[field]!==undefined &&
                  <Button key={field} type="button" disabled={locked} variant="secondary"
                    onClick={()=>defaults.edit({changes:resetAdjustment(source,changes,position,field)})}>
                    {field==='sets'?'بازنشانی تعداد نوبت‌ها':'بازنشانی استراحت'}
                  </Button>)}</div>
                <div>{(['sets','rest'] as const).map(field=>{
                  const label=field==='sets'?'تعداد نوبت‌ها':'استراحت (ثانیه)';
                  const values=field==='sets'?Array.from({length:10},(_,i)=>i+1):[...new Set([0,15,20,30,45,60,75,90,120,150,180,240,300,original.rest])].sort((a,b)=>a-b);
                  return <label key={field}>{label}
                    <select aria-label={label} disabled={locked} value={exercise[field]} onChange={event=>{
                      const value=Number(event.target.value);
                      defaults.edit({changes:adjust(source,changes,position,field,value)});
                    }}>{values.map(value=><option key={value} value={value}>{number(value)}</option>)}</select>
                  </label>;
                })}</div>
                {exercise.unit==='reps' && <div><label>هدف تکرار هر ست
                  <select disabled={locked} value={changes[position]?.reps??''} onChange={event=>{
                    const raw=event.target.value;
                    defaults.edit({changes:raw ? {...changes,[position]:{...changes[position],reps:Number(raw)}} : resetAdjustment(source,changes,position,'reps')});
                  }}>
                    <option value="">هدف اصلی حرکت</option>
                    {Array.from({length:50},(_,i)=><option key={i} value={i+1}>{number(i+1)} تکرار</option>)}
                  </select>
                </label></div>}
                {Object.keys(changes).length>0 && <Button variant="secondary" disabled={locked} onClick={()=>defaults.edit({changes:{}})}>
                  {Object.values(changes).some(change=>change.reps!==undefined)?'بازنشانی ست، تکرار و استراحت کل جلسه':'بازنشانی ست و استراحت کل جلسه'}
                </Button>}
              </details>}
              <ExerciseDetails exercise={exercise} />
            </motion.div>
          </AnimatePresence><a className="pulse-back" href="#pulse-list">بازگشت به فهرست ↑</a></div>
        </div>
        {plan.guide.length > 0 && <details className="pace-training-panel"><summary>راهنمای اجرای برنامه</summary><ul>{plan.guide.map(step => <li key={step}>{step}</li>)}</ul></details>}
      </> : archive.isSuccess && workouts.isSuccess && <div className="pace-training-panel"><p>برنامه‌ای برای نمایش وجود ندارد.</p><Link to="/programs">رفتن به برنامه‌ها</Link></div>}
    {!(active && !preview && params.get('watch')==='1') && <>
    <MovementAtlas {...equipment} />
    <LoadTools />
    <Notebook />
    {workouts.isSuccess && <Awards history={workouts.data.history} />}
    <section className="pace-training-panel" aria-labelledby="gymrez-training-history">
      <h2 id="gymrez-training-history">سابقهٔ تمرین</h2>
      {workouts.isSuccess && !workouts.data.history.length && <p>هنوز جلسه‌ای ثبت نشده است.</p>}
      {workouts.data?.history.length ? <SessionHistory key={profileId} records={workouts.data.history} /> : null}
    </section>
    </>}
  </section>;
}

function searchText(text:string) {
  return text.toLowerCase().replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\s\u200c-]+/g,'');
}

function SessionHistory({records}:{records:Workout[]}) {
  const [query,setQuery]=useState('');
  const needle=searchText(query);
  const sessions=useMemo(()=>records.map(record=>{
    const tasks=trainingTasks(record.day);
    const rows=record.sets.flatMap(log=>{
      const task=tasks[log.task];
      if(!task)return [];
      return [{log,task,names:[searchText(task.exercise.name),searchText(task.exercise.label)]}];
    });
    return {record,rows,total:tasks.length};
  }),[records]);
  const matches=sessions.flatMap(session=>{
    if(!needle)return [session];
    const rows=session.rows.filter(row=>row.names.some(name=>name.includes(needle)));
    return rows.length?[{...session,rows}]:[];
  });
  return <>
    <div className="pace-log-form">
      <label>جست‌وجوی حرکت در سوابق
        <input type="search" autoComplete="off" placeholder="نام فارسی یا انگلیسی حرکت" value={query} onChange={event=>setQuery(event.target.value)} />
      </label>
      {query && <Button variant="quiet" onClick={()=>setQuery('')}>نمایش همهٔ جلسه‌ها</Button>}
    </div>
    {needle && <p role="status">{matches.length
      ? number(matches.reduce((sum,item)=>sum+item.rows.length,0))+' ست و نوبت در '+number(matches.length)+' جلسه'
      : 'برای این حرکت ستی ثبت نشده است.'}</p>}
    {matches.length>0 && <WorkoutChart records={matches.map(({record,rows})=>({...record,sets:rows.map(row=>row.log)}))} />}
    {matches.map(({record,rows,total},index)=><details key={record.id+Boolean(needle)} open={Boolean(needle)&&index===0}>
      <summary>{record.day.title} · {faDate.format(record.started)} · {number(rows.length)}{!needle && ' از '+number(total)} ست و نوبت</summary>
      <ul>{rows.map(({log,task})=><li key={log.task}>{task.exercise.name} · ست {number(task.round)} · {number(log.amount)} {task.exercise.unit === 'seconds' ? 'ثانیه' : 'تکرار'}{log.weight !== undefined && <> · {number(log.weight)} کیلوگرم</>}{log.rir !== undefined && <> · RIR {number(log.rir)}</>}</li>)}</ul>
    </details>)}
  </>;
}

function WorkoutChart({ records }: { records: Workout[] }) {
  const reduced = useReducedMotion();
  const recent = records.slice(0, 8).reverse();
  const most = Math.max(1, ...recent.map(record => record.sets.length));
  return <figure className="pace-session-chart">
    <figcaption>ست‌ها و نوبت‌های ثبت‌شده در {number(recent.length)} جلسهٔ اخیر</figcaption>
    <ol>{recent.map(record => <li key={record.id} title={record.day.title}>
      <strong>{number(record.sets.length)}</strong>
      <div><motion.span initial={reduced ? false : { scaleY: 0 }} animate={{ scaleY: 1 }} style={{ height: record.sets.length / most * 100 + '%' }} /></div>
      <small>{faDate.format(record.started)}</small>
    </li>)}</ol>
  </figure>;
}

function ExerciseDetails({ exercise }: { exercise: Exercise }) {
  return <>
    <h2>{exercise.name}</h2>
    <p lang="en" dir="ltr" className="pace-exercise-en">{exercise.label}</p>
    <ExerciseDemo key={exercise.label} exercise={exercise} />
    <details className="pace-anatomy-details" open><summary>عضلات درگیر</summary><MuscleMap primary={exercise.muscles} assists={exercise.assists} /></details>
    <p className="pace-exercise-prescription">{exercise.target} · {restLabel(exercise)}</p>
    {exercise.note && <p>{exercise.note}</p>}
  </>;
}

function WorkoutPlayer({ workout, history, savedAction, busy, commit }: { workout: Workout; history: Workout[]; savedAction: number; busy: boolean; commit: (action: () => Promise<unknown>) => Promise<void> }) {
  const tasks = trainingTasks(workout.day);
  const task = tasks[workout.sets.length];
  const clockPrefix='gymrez-clock:'+JSON.stringify([workout.profileId,workout.id,workout.started])+':';
  const loggedCount=workout.sets.length;
  useEffect(()=>{
    if(loggedCount>0){
      try { sessionStorage.removeItem(clockPrefix+(loggedCount-1)); } catch { /* Storage unavailable */ }
    }
  },[clockPrefix,loggedCount]);
  const reference = task ? priorRound(history, workout, task) : undefined;
  const previous = reference ?? (task ? previousPerformance([workout], task.exercise.label) : undefined);
  const [params,setParams]=useSearchParams();
  const compact=params.get('watch')==='1';
  const [confirmFinish,setConfirmFinish]=useState(false);
  function finish(){
    if(busy||!workout.sets.length)return;
    void commit(() => updateWorkout(workout, { finished: Date.now(), restUntil: undefined, restPaused: undefined }));
  }
  const {activeProfile,userId}=useShellProfile();
  const [now, setNow] = useState(() => Date.now());
  const reduce = useReducedMotion();
  const restUntil = workout.restUntil;
  useEffect(()=>{
    if(compact)window.scrollTo(0,0);
  },[compact,workout.sets.length]);
  useEffect(()=>{
    const refresh=()=>setNow(Date.now());
    window.addEventListener('pageshow',refresh);
    document.addEventListener('visibilitychange',refresh);
    return ()=>{
      window.removeEventListener('pageshow',refresh);
      document.removeEventListener('visibilitychange',refresh);
    };
  },[]);
  const rest = workout.restPaused ?? (restUntil ? Math.max(0, Math.ceil((restUntil - now) / 1000)) : 0);
  useEffect(() => {
    if (!restUntil) return;
    const id = window.setInterval(() => {
      const current = Date.now();
      setNow(current);
      if (current >= restUntil) window.clearInterval(id);
    }, 250);
    return () => window.clearInterval(id);
  }, [restUntil]);

  function setRest(change: Pick<Workout, 'restUntil' | 'restPaused' | 'restDuration'>) {
    setNow(Date.now());
    void commit(() => updateWorkout(workout, change));
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!task || busy || rest>0) return;
    const data = new FormData(event.currentTarget);
    const amount = Number(data.get('amount'));
    const weight = data.get('weight');
    const rir = data.get('rir');
    const logged = { task: workout.sets.length, amount, ...(weight ? { weight: Number(weight) } : {}), ...(rir ? { rir: Number(rir) } : {}) };
    const timestamp = currentTimestamp();
    const nextRest = task.exercise.rest && workout.sets.length + 1 < tasks.length ? timestamp + task.exercise.rest * 1000 : undefined;
    setNow(timestamp);
    void commit(() => updateWorkout(workout, { sets: [...workout.sets, logged], restUntil: nextRest, restPaused: undefined, restDuration: task.exercise.rest }));
  }

  return <div className="pace-training-grid pulse-live" data-watch={compact}>
    {compact && <div className="gym-watch-id"><bdi>{activeProfile?.displayName}</bdi> · {userId?'خصوصی':'محلی'}</div>}
    <div className="pace-training-panel">
      <h2><Icon name="dumbbell"/> {workout.day.title}</h2>
      {!compact && <Button variant="secondary" onClick={()=>setParams(prev=>{prev.set('watch','1');return prev;},{replace:true})}>نمای ساعت</Button>}
      {savedAction > 0 && <motion.p key={savedAction} className="pace-save-confirmation" role="status" initial={reduce ? false : { opacity: 0, scale: .98 }} animate={{ opacity: 1, scale: 1 }}><span aria-hidden="true">✓</span> تغییرات ذخیره شد</motion.p>}
      <p>{number(workout.sets.length)} از {number(tasks.length)} ست و نوبت ثبت شده</p>
      <SegmentProgress label="پیشرفت جلسه" value={workout.sets.length} max={tasks.length} />
      {task && <div className="pulse-now">{findArt(task.exercise.label)&&<img className="pulse-mini" src={import.meta.env.BASE_URL+'illustrations/poses/'+findArt(task.exercise.label)+'.svg'} alt="" width="62" height="62"/>}<strong>{task.exercise.name}</strong><span>ست {number(task.round)} از {number(task.exercise.sets)} · {task.exercise.target}</span></div>}
      {rest > 0 && <div className="pace-rest-panel"><p>استراحت</p>
        <motion.strong key={rest} initial={reduce ? false : { opacity: 0.7 }} animate={{ opacity: 1 }} role="timer">
          <bdi>{number(Math.floor(rest / 60)).padStart(2, '۰')}:{number(rest % 60).padStart(2, '۰')}</bdi>
        </motion.strong>
        <SegmentProgress label="زمان باقی‌ماندهٔ استراحت" value={Math.ceil(rest / (workout.restDuration || rest) * 12)} max={12} />
        <div className="pace-train-actions">
          <Button variant="secondary" disabled={busy} onClick={() => setRest(workout.restPaused !== undefined ? { restPaused: rest + 15, restDuration: (workout.restDuration ?? rest) + 15 } : { restUntil: (restUntil ?? Date.now()) + 15000, restDuration: (workout.restDuration ?? rest) + 15 })}>۱۵ ثانیه بیشتر</Button>
          <Button variant="secondary" disabled={busy} onClick={() => setRest(workout.restPaused !== undefined ? { restUntil: Date.now() + rest * 1000, restPaused: undefined } : { restUntil: undefined, restPaused: rest })}>{workout.restPaused !== undefined ? 'ادامهٔ تایمر' : 'مکث تایمر'}</Button>
          <Button variant="quiet" disabled={busy} onClick={() => setRest({ restUntil: undefined, restPaused: undefined })}>رد کردن استراحت</Button>
        </div>
      </div>}
      {compact && !task && workout.sets.length>0 && (confirmFinish ? <>
        <p>جلسه تمام شود؟ پس از پایان نمی‌توانی ست دیگری ثبت کنی.</p>
        <Button disabled={busy} onClick={()=>setConfirmFinish(false)} variant="secondary">انصراف</Button>
        <Button loading={busy} onClick={finish}>تأیید پایان جلسه</Button>
      </> : <Button disabled={busy} onClick={()=>setConfirmFinish(true)}>پایان جلسه روی ساعت</Button>)}
      {task && <form hidden={compact&&rest>0} className="pace-log-form" key={[workout.sets.length, previous?.amount, previous?.weight, workout.sets.at(-1)?.amount, workout.sets.at(-1)?.weight].join(':')} onSubmit={save}>

        {previous && <p className="pace-previous-set">{reference ? 'ست ' + number(task.round) + ' در ' + faDate.format(reference.started) : 'ست قبلی همین جلسه'} · {number(previous.amount)} {task.exercise.unit === 'seconds' ? 'ثانیه' : 'تکرار'}{task.exercise.unit === 'reps' && previous.weight !== undefined && <> × {number(previous.weight)} کیلوگرم</>}</p>}
        <Counter label={task.exercise.unit==='seconds'?'زمان (ثانیه)':'تکرار'} name="amount" clockKey={clockPrefix+loggedCount} target={task.exercise.unit==='reps'?task.exercise.target:undefined} value={previous?.amount} />
        {task.exercise.unit === 'reps' && <>
          <Counter label="وزنه (کیلوگرم)" name="weight" value={previous?.weight} />
          <label>تکرار مانده (RIR)<SetInput name="rir" min={0} max={10} /></label>
        </>}
        <Button type="submit" disabled={rest > 0} loading={busy}>ثبت ست</Button>
      </form>}
      {compact && <Button variant="secondary" onClick={()=>{setConfirmFinish(false);setParams(prev=>{prev.delete('watch');return prev;},{replace:true});}}>خروج از نمای ساعت</Button>}
      {!compact && (workout.sets.length ? <Button variant={task ? 'secondary' : 'primary'} disabled={busy} onClick={finish}>پایان و ذخیرهٔ جلسه</Button>
        : <Button variant="quiet" disabled={busy} onClick={() => void commit(() => cancelEmptyWorkout(workout))}>لغو جلسه</Button>)}
    </div>
    {!compact && task && <motion.div key={task.exercise.label} className="pace-training-panel" initial={reduce ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: .18 }}><ExerciseDetails exercise={task.exercise} /></motion.div>}
  </div>;
}

function repChoices(target:string){
  const normalized=target.replace(/[۰-۹٠-٩]/g,d=>String(d.charCodeAt(0)%16)).trim();
  const match=/^(\d+)(?:\s*[-–]\s*(\d+))?(?:\s+تکرار)?$/.exec(normalized);
  if(!match) return [];
  const low=Number(match[1]), high=Number(match[2]??match[1]);
  if(low<1 || high>500 || high<low) return [];
  return low===high?[low]:[low,high];
}

function Counter({label,name,value,target,clockKey}:{clockKey?:string;target?:string;label:string;name:string;value?:number}){
  const weight=name==='weight';
  const min=weight?0:1;
  const max=weight?1000:label==='تکرار'?500:7200;
  return <div className="pulse-counter"><label htmlFor={'pulse-'+name}>{label}</label>
    <SetInput name={name} label={label} min={min} max={max} value={value} target={target} clockKey={clockKey} />
  </div>;
}

function restoreClock(key:string):{start:number|null;elapsed:number}{
  try {
    const saved=JSON.parse(sessionStorage.getItem(key)??'null');
    if(saved && (saved.start===null || (Number.isSafeInteger(saved.start) && saved.start>0 && saved.start<=Date.now()))
      && Number.isSafeInteger(saved.elapsed) && saved.elapsed>=0) return saved;
  } catch { /* Invalid or unavailable session storage */ }
  return {start:null,elapsed:0};
}

function ExerciseStopwatch({apply,clockKey}:{apply:(seconds:number)=>void;clockKey:string}){
  const [{start,elapsed},setClock]=useState(()=>restoreClock(clockKey));
  const [now,setNow]=useState(()=>Date.now());
  function update(start:number|null,elapsed:number){
    setClock({start,elapsed});
    try {
      if(start===null && !elapsed) sessionStorage.removeItem(clockKey);
      else sessionStorage.setItem(clockKey,JSON.stringify({start,elapsed}));
    } catch { /* The stopwatch remains usable without storage. */ }
  }
  useEffect(()=>{
    if(start===null) return;
    const id=window.setInterval(()=>setNow(Date.now()),250);
    return ()=>window.clearInterval(id);
  },[start]);
  const total=elapsed+(start===null?0:Math.max(0,now-start));
  const seconds=Math.floor(total/1000);
  return <section aria-label="کرنومتر حرکت" style={{gridColumn:'1 / -1',textAlign:'center'}}>
    <strong role="timer" dir="ltr">{number(Math.floor(seconds/60)).padStart(2,'۰')}:{number(seconds%60).padStart(2,'۰')}</strong>
    <div className="pace-train-actions">
      <Button type="button" variant="secondary" onClick={()=>{
        const time=Date.now();
        if(start===null){setNow(time);update(time,elapsed);}
        else {update(null,elapsed+Math.max(0,time-start));}
      }}>{start!==null?'مکث کرنومتر':elapsed?'ادامهٔ کرنومتر':'شروع کرنومتر'}</Button>
      <Button type="button" variant="secondary" disabled={start!==null || seconds<1 || seconds>7200} onClick={()=>apply(seconds)}>انتقال زمان به ست</Button>
      <Button type="button" variant="quiet" disabled={start!==null || !elapsed} onClick={()=>update(null,0)}>صفر کردن کرنومتر</Button>
    </div>
    {seconds>7200 && <small>حداکثر زمان ثبت هر ست ۷۲۰۰ ثانیه است.</small>}
  </section>;
}

function SetInput({name,label,min,max,value,target,clockKey}:{clockKey?:string;target?:string;name:string;label?:string;min:number;max:number;value?:number}){
  const [raw,setRaw]=useState(value?.toString()??'');
  const weight=name==='weight';
  const valid=(weight ? /^\d+(?:\.\d)?$/ : /^\d+$/).test(raw) && Number(raw)>=min && Number(raw)<=max;
  const invalid=raw!==''&&!valid;
  const message='عدد ' + number(min) + ' تا ' + number(max) + (weight?' با حداکثر یک رقم اعشار':' بدون اعشار') + ' وارد کن.';
  function adjust(sign:number){
    const step=weight?2.5:max===7200?15:1;
    const start=valid ? Number(raw) : 0;
    setRaw(String(Math.min(max,Math.max(min,Math.round((start+step*sign)*10)/10))));
  }
  const input=<input id={'pulse-'+name} name={name} type="text" role="spinbutton" dir="ltr"
    aria-valuemin={min} aria-valuemax={max} aria-valuenow={valid?Number(raw):undefined}
    aria-invalid={invalid} aria-describedby={invalid?'error-'+name:undefined}
    required={name==='amount'} inputMode={weight?'decimal':'numeric'} value={raw}
    ref={node=>{node?.setCustomValidity(invalid?message:'');}}
    onKeyDown={event=>{
      if(event.key==='ArrowUp'||event.key==='ArrowDown'){
        event.preventDefault();
        adjust(event.key==='ArrowUp'?1:-1);
      }
    }}
    onChange={event=>setRaw(event.target.value.replace(/[۰-۹٠-٩]/g,d=>String(d.charCodeAt(0)%16)).replace(/٫/g,'.'))}/>;
  return <>
    {label?<div dir="ltr"><button type="button" aria-label={'کاهش '+label} onClick={()=>adjust(-1)}>−</button>
      {input}
      <button type="button" aria-label={'افزایش '+label} onClick={()=>adjust(1)}>+</button></div>:input}
    {target && repChoices(target).map(count=><button type="button" key={count}
      style={{minHeight:44,paddingInline:12}} aria-pressed={valid && Number(raw)===count}
      onClick={()=>setRaw(String(count))}>انتخاب {number(count)} تکرار</button>)}
    {name==='amount' && max===7200 && clockKey && <ExerciseStopwatch key={clockKey} clockKey={clockKey} apply={seconds=>setRaw(String(seconds))}/>}
    {invalid&&<small role="alert" id={'error-'+name}>{message}</small>}
  </>;
}
