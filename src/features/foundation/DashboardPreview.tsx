import { useRoutinePreviews } from '../training/useRoutineDefaults';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useShellProfile } from '../../app/shellContext';
import { archiveKey, measurementKey, readArchive, readMeasurements, readWorkouts, workoutKey } from '../programs/localProgramArchive';
import { Icon } from '../../shared/design/Icon';
import { faNumber, trainingTasks } from '../training/trainingModel';
import { starter,nextDay } from '../training/routine';
import { SessionDeck } from '../training/SessionDeck';
import { workoutAnalytics } from '../training/workoutAnalytics';
const runner = import.meta.env.BASE_URL+'illustrations/img/runner.png';

const num=faNumber.format;
const dateKey = new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tehran'});
export function DashboardPreview() {
  const { activeProfile: profile } = useShellProfile();
  const enabled = Boolean(profile);
  const archive = useQuery({ queryKey: archiveKey(profile?.id), queryFn: () => readArchive(profile!.id), enabled });
  const measurements = useQuery({ queryKey: measurementKey(profile?.id ?? ''), queryFn: () => readMeasurements(profile!.id), enabled });
  const workouts = useQuery({ queryKey: workoutKey(profile?.id ?? ''), queryFn: () => readWorkouts(profile!.id), enabled });
  const current = archive.data?.documents.find(p => p.id === archive.data.currentId);
  const plan=current?.training??starter.training;
  const featured=!current?.training;
  const previews=useRoutinePreviews(featured);
  const history=workouts.data?.history??[];
  const active=workouts.data?.active;
  const day=nextDay(history,featured?starter.id:current!.id,plan.days.map(d=>d.title));
  const selected=active?.day??plan.days[day];
  const today=new Date();
  const todayKey=dateKey.format(today);
  const noon=Date.parse(todayKey+'T12:00Z');
  const start=noon-((new Date(noon).getUTCDay()+1)%7)*86400000;
  const dates=Array.from({length:7},(_,i)=>dateKey.format(start+i*86400000));
  const week=history.filter(w=>dates.includes(dateKey.format(w.started)));
  const stats=workoutAnalytics(week);
  const latest=measurements.data?.at(-1);
  const failed=[archive,workouts,measurements].filter(q=>q.isError);
  const label=new Intl.DateTimeFormat('fa-IR',{weekday:'long',day:'numeric',month:'long',timeZone:'Asia/Tehran'}).format(today);
  return <section className="pulse-home" aria-labelledby="dashboard-title">
    <header className="pulse-title"><div><p>{label}</p><h1 id="dashboard-title">سلام، {profile?.displayName}</h1></div>
      <Link to="/progress" aria-label="پیشرفت من"><Icon name="chart"/>{workouts.isPending?'…':num(week.length)} جلسه این هفته</Link>
    </header>
    {failed.length>0&&<p role="alert">بخشی از اطلاعات به‌روز نشد. <button onClick={()=>failed.forEach(q=>void q.refetch())}>تلاش دوباره ↻</button></p>}
    <div className="pulse-top">
      <div className="pulse-hero">
        <img src={runner} alt=""/>
        <small><Icon name="dumbbell"/> {active?'در حال اجرا':featured?'برنامهٔ آماده · ۵ هفته':'جلسهٔ بعدی'}</small>
        <h2>{selected.title.replace(/^[A-Z] · /,'')}</h2>
        <p>{active?num(active.sets.length)+' از '+num(trainingTasks(selected).length)+' نوبت':num(selected.exercises.length)+' حرکت'+(previews?.[day]?' · '+num(previews[day].rounds)+' نوبت':featured?'  ·  ۹۰ دقیقه':'')}</p>
        <Link aria-label={active?'ادامهٔ تمرین':'شروع تمرین'} to={active||archive.isPending?'/workout':'/workout?day='+day+(featured?'&plan=three':'')}><span aria-hidden="true">▶</span>{active?'ادامهٔ تمرین':'شروع تمرین'}</Link>
      </div>
      <div className="pulse-week">
        <header><strong>این هفته</strong><Link to="/workout#gymrez-training-history">تاریخچه جلسه‌ها</Link></header>
        <div className="pulse-days">{dates.map((dt,i)=><div key={dt} aria-current={dt===todayKey?'date':undefined}><small>{['ش','ی','د','س','چ','پ','ج'][i]}</small><b>{week.some(w=>dateKey.format(w.started)===dt)?<Icon name="check" size={17}/>:new Intl.DateTimeFormat('fa-IR',{day:'numeric',timeZone:'Asia/Tehran'}).format(start+i*86400000)}</b></div>)}</div>
        <div className="pulse-stats">{[[stats.sets,'ست'],[stats.minutes,'دقیقه'],[stats.volume,'کیلو حجم']].map(([value,title])=><div key={title}><b>{workouts.isPending||workouts.isError?'—':num(Number(value))}</b><small>{title}</small></div>)}</div>
      </div>
    </div>
    {current && !current.training && <Link className="pulse-pdf" to="/programs"><Icon name="download"/><span>فایل برنامهٔ فعلی</span><strong>{current.title}</strong></Link>}
    <div className="pulse-heading"><h2>{featured?'جلسه‌های هفته':current?.title}</h2><Link to="/programs">دیدن برنامه‌ها</Link></div>
    <SessionDeck previews={previews} plan={plan} featured={featured}/>
    {!featured&&<Link className="pulse-extra" to="/workout?plan=three&preview=1&day=0">مشاهدهٔ برنامهٔ سه‌روزهٔ قدرت و عضله ←</Link>}
    <div className="pulse-links">
      <Link to="/workout#atlas"><Icon name="dumbbell"/>بانک حرکات</Link>
      <Link to="/workout#diary"><Icon name="calendar"/>دفتر روزانه</Link>
      <Link to="/workout#awards"><Icon name="trophy"/>مدال‌ها</Link>
      <Link to="/progress"><Icon name="chart"/><span>دیدن روند و اندازه‌ها</span>{latest&&<small>{num(latest.weight)} کیلو</small>}</Link>
    </div>
    <small className="pulse-credit">Based on GymMane by InlitX · <a href={import.meta.env.BASE_URL+'illustrations/NOTICE.txt'}>منابع تصاویر</a></small>
  </section>;
}
