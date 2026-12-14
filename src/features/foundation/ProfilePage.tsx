import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { useShellProfile } from '../../app/shellContext';
import { ProfileAvatar } from '../../shared/design/ProfileAvatar';
import { Icon, type IconName } from '../../shared/design/Icon';
import { measurementKey, readMeasurements, readWorkouts, workoutKey } from '../programs/localProgramArchive';
import { faNumber, faDate, trainingTasks } from '../training/trainingModel';
import { workoutAnalytics } from '../training/workoutAnalytics';

const links: [IconName,string,string][]=[
  ['calendar','/programs','برنامه‌های من'],
  ['chart','/progress','اندازه‌ها و نمودار بدن'],
  ['dumbbell','/workout#gymrez-training-history','سابقهٔ تمرین'],
  ['trophy','/workout#awards','مدال‌های من'],
  ['user','/workout#diary','دفتر تغذیه و عکس'],
];

export function ProfilePage() {
  const { activeProfile: profile, userId } = useShellProfile();
  const id=profile?.id??'';
  const measurements=useQuery({queryKey:measurementKey(id),queryFn:()=>readMeasurements(id),enabled:!!id});
  const sessions=useQuery({queryKey:workoutKey(id),queryFn:()=>readWorkouts(id),enabled:!!id});
  if (!profile) return null;
  const latest=measurements.data?.at(-1);
  const active=sessions.data?.active;
  const stats=sessions.data && workoutAnalytics(sessions.data.history);
  const total=active ? trainingTasks(active.day).length : 0;
  return <section className="gym-profile" aria-label="خلاصهٔ پروفایل">
    <header>
      <ProfileAvatar profile={profile} hero />
      <div><small>{userId?'فضای خصوصی':'حالت مهمان'}</small><h1><bdi>{profile.displayName}</bdi></h1>
        {measurements.isPending && <span role="status">بررسی اندازه‌ها…</span>}
        {latest && <p>آخرین وزن ثبت‌شده · <strong>{faNumber.format(latest.weight)} کیلوگرم</strong> · {faDate.format(new Date(latest.date))}</p>}
        {measurements.isSuccess&&!latest&&<Link to="/progress">ثبت اولین اندازه‌گیری</Link>}
        {measurements.isError&&<button onClick={()=>void measurements.refetch()}>تلاش دوباره برای دریافت اندازه‌ها</button>}
      </div>
    </header>
    {sessions.isPending&&<p role="status">در حال خواندن تمرین‌ها…</p>}
    {sessions.isError&&<p role="alert">تمرین‌ها دریافت نشد. <button onClick={()=>void sessions.refetch()}>دریافت دوبارهٔ تمرین‌ها</button></p>}
    {active&&<Link className="gym-resume" to="/workout">
      <strong>ادامهٔ تمرین · {active.day.title}</strong>
      <span>{faNumber.format(active.sets.length)} از {faNumber.format(total)} نوبت</span>
      <progress aria-label="نوبت‌های ثبت‌شده" value={active.sets.length} max={total}/>
    </Link>}
    {stats&&<dl aria-label="تمرین‌های تکمیل‌شده">
      <div><dt>جلسه</dt><dd>{faNumber.format(stats.sessions)}</dd></div>
      <div><dt>ست</dt><dd>{faNumber.format(stats.sets)}</dd></div>
      <div><dt>دقیقه</dt><dd>{faNumber.format(stats.minutes)}</dd></div>
    </dl>}
    <nav aria-label="دسترسی‌های پروفایل">{links.map(([icon,to,label])=>
      <Link key={to} to={to}><Icon name={icon}/>{label}<Icon name="arrow" size={18}/></Link>
    )}</nav>
    <details><summary>اطلاعاتم کجا ذخیره می‌شود؟</summary>
      <p>{userId?'جلسه‌ها و اندازه‌ها پس از تأیید سرور در فضای خصوصی مشترک ثبت می‌شوند. وضعیت ارسال را در بخش همگام‌سازی ببین.':'در حالت مهمان اطلاعات فقط در همین مرورگر است. هر کسی با دسترسی به مرورگر می‌تواند پروفایل مهمان را باز کند.'}</p>
      <p>دفتر غذا، عکس‌های پیشرفت و تنظیمات روزهای برنامه فقط روی همین مرورگر می‌مانند. پاک کردن داده‌های سایت آن‌ها را حذف می‌کند.</p>
    </details>
  </section>;
}
