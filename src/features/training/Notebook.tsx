import {mealValues} from './portion';
import {openPhoto,sealPhoto,verifiedSeal,type SealedPhoto} from './photoVault';
import Dexie, {type EntityTable} from 'dexie';
import {useMutation,useQuery,useQueryClient} from '@tanstack/react-query';
import {useEffect,useRef,useState,type FormEvent} from 'react';
import {useShellProfile} from '../../app/shellContext';
import {faNumber} from './trainingModel';
import foods from './foods.json';

type Entry = {id:string; revision?:number; scope:string; day:string; title:string; image?:File; sealed?:SealedPhoto; icon?:string; nutrients?:number[]; portion?:{grams:number;per100:number[]}};
const db = new Dexie('gymrez-device-notebook') as Dexie & {entries:EntityTable<Entry,'id'>};
db.version(1).stores({entries:'id,[scope+day]'});
const fields=['کالری','پروتئین (گرم)','کربوهیدرات (گرم)','چربی (گرم)'];
function readMeal(data:FormData){
  return mealValues(fields.map(name=>String(data.get(name))),data.get('basis')==='100'?String(data.get('grams')):undefined);
}

function MealFields({entry}:{entry?:Entry}){
  const [scaled,setScaled]=useState(!!entry?.portion);
  const [preview,setPreview]=useState(entry?.nutrients);
  return <div onInput={event=>setPreview(readMeal(new FormData(event.currentTarget.closest('form')!))?.nutrients)}>
    <label>مبنای ارزش غذایی<select name="basis" defaultValue={scaled?'100':'total'} onChange={event=>setScaled(event.target.value==='100')}>
      <option value="total">کل سهم مصرفی</option><option value="100">هر ۱۰۰ گرم</option>
    </select></label>
    {scaled&&<label>وزن مصرفی (گرم)<input required inputMode="decimal" name="grams" defaultValue={entry?.portion?.grams}/></label>}
    <p>{scaled?'مقادیر روی برچسب برای هر ۱۰۰ گرم را وارد کن.':'مقادیر کل سهم مصرفی را وارد کن.'} انتخاب عکس ارزش غذایی را تعیین نمی‌کند.</p>
    <div className="gym-nutrients">{fields.map((name,i)=><label key={name}>{name}<input defaultValue={(entry?.portion?.per100??entry?.nutrients)?.[i]} required inputMode="decimal" name={name}/></label>)}</div>
    {scaled&&preview&&<output>سهم مصرفی · {preview.map((n,i)=>fields[i]+' '+faNumber.format(n)).join(' · ')}</output>}
  </div>;
}
class StaleEntry extends Error {}
class PhotoDecodeError extends Error {}
function Picture({file}:{file:File}){
  const image=useRef<HTMLImageElement>(null);
  useEffect(()=>{
    const source=URL.createObjectURL(file);
    if(image.current) image.current.src=source;
    return ()=>URL.revokeObjectURL(source);
  },[file]);
  return <img className="gym-photo" ref={image} alt="عکس پیشرفت"/>;
}
const photoChannel='gymrez-notebook-photo-lock';
function ProtectExisting({row}:{row:Entry}){
  const client=useQueryClient();
  const [busy,setBusy]=useState(false);
  const [issue,setIssue]=useState('');
  async function protect(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(busy||!row.image)return;
    const form=event.currentTarget;
    const data=new FormData(form);
    const password=String(data.get('password'));
    if(password.trim().length<12||password!==data.get('confirm')){
      setIssue('رمز باید حداقل ۱۲ نویسه باشد و با تکرار آن یکسان باشد.');
      return;
    }
    setBusy(true);
    setIssue('');
    try{
      const sealed=await verifiedSeal(row,row.image,row.title,password);
      await db.transaction('rw',db.entries,async()=>{
        const latest=await db.entries.get(row.id);
        if(!latest?.image||latest.sealed||latest.scope!==row.scope||latest.day!==row.day||latest.revision!==row.revision)throw new StaleEntry();
        await db.entries.put({id:latest.id,scope:latest.scope,day:latest.day,revision:(latest.revision??0)+1,title:'عکس رمزگذاری‌شده',sealed});
      });
    }catch(error){
      setBusy(false);
      if(error instanceof StaleEntry){
        setIssue('عکس در پنجرهٔ دیگری تغییر کرده است.');
        await client.invalidateQueries({queryKey:['device-notebook',row.scope]});
      }else setIssue('رمزگذاری انجام نشد. عکس قبلی جایگزین نشد.');
      return;
    }
    form.reset();
    await client.invalidateQueries({queryKey:['device-notebook',row.scope]});
    if(typeof BroadcastChannel!=='undefined'){
      const channel=new BroadcastChannel(photoChannel);
      channel.postMessage('refresh');
      channel.close();
    }
  }
  return <details onToggle={event=>{
    if(!event.currentTarget.open&&!busy){event.currentTarget.querySelector('form')?.reset();setIssue('');}
  }}>
    <summary>رمزگذاری این عکس</summary>
    <p>عکس و یادداشت همین مورد با نسخهٔ رمزگذاری‌شده جایگزین می‌شوند. تاریخ قابل مشاهده می‌ماند. رمز قابل بازیابی نیست.</p>
    <form className="pace-log-form" onSubmit={protect}>
      <label>رمز عکس قبلی<input type="password" autoComplete="new-password" name="password" required minLength={12} disabled={busy}/></label>
      <label>تکرار رمز عکس قبلی<input type="password" autoComplete="new-password" name="confirm" required minLength={12} disabled={busy}/></label>
      <button disabled={busy}>{busy?'در حال بررسی نسخهٔ رمزگذاری‌شده…':'رمزگذاری و جایگزینی'}</button>
      {issue&&<p role="alert">{issue}</p>}
    </form>
  </details>;
}
function lockPhotos(){
  window.dispatchEvent(new Event(photoChannel));
  if(typeof BroadcastChannel!=='undefined'){
    const channel=new BroadcastChannel(photoChannel);
    channel.postMessage('lock');
    channel.close();
  }
}

function LockedPicture({row}:{row:Entry}){
  const [visible,setVisible]=useState<{title:string;file:File}>();
  const [busy,setBusy]=useState(false);
  const [failed,setFailed]=useState(false);
  const request=useRef(0);
  const unlockForm=useRef<HTMLFormElement>(null);
  useEffect(()=>{
    if(!visible)return;
    const timeout=window.setTimeout(()=>setVisible(undefined),120000);
    return ()=>window.clearTimeout(timeout);
  },[visible]);
  useEffect(()=>{
    function lock(){
      request.current++;
      unlockForm.current?.reset();
      setFailed(false);
      setVisible(undefined);
      setBusy(false);
    }
    function hide(){if(document.hidden)lock();}
    document.addEventListener('visibilitychange',hide);
    window.addEventListener('pagehide',lock);
    window.addEventListener(photoChannel,lock);
    return ()=>{
      request.current++;
      document.removeEventListener('visibilitychange',hide);
      window.removeEventListener('pagehide',lock);
      window.removeEventListener(photoChannel,lock);
    };
  },[]);
  async function unlock(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    if(!row.sealed||busy)return;
    const token=++request.current;
    const password=String(new FormData(event.currentTarget).get('pass'));
    event.currentTarget.reset();
    setBusy(true);
    setFailed(false);
    try{
      const data=await openPhoto(row,row.sealed,password);
      if(token===request.current&&!document.hidden)setVisible(data);
    }catch{if(token===request.current)setFailed(true);}
    finally{if(token===request.current)setBusy(false);}
  }
  return visible?<div><strong>{visible.title}</strong><Picture file={visible.file}/>
    <button type="button" onClick={lockPhotos}>قفل کردن عکس‌های رمزدار</button>
    <small>این عکس پس از دو دقیقه خودکار قفل می‌شود.</small></div>:
    <form ref={unlockForm} className="pace-log-form" onSubmit={unlock}>
      <input type="password" name="pass" autoComplete="off" aria-label="رمز باز کردن عکس" required/>
      <button disabled={busy}>باز کردن عکس</button>
      {failed&&<p role="alert">رمز درست نیست یا فایل آسیب دیده است.</p>}
    </form>;
}
function PhotoInput(){
  const [protect,setProtect]=useState(true);
  return <>
    <input aria-label="تصویر پیشرفت" type="file" name="image" required accept="image/jpeg,image/png,image/webp"/>
    <label>حفاظت از عکس و یادداشت<select name="protection" value={protect?'locked':'plain'} onChange={event=>setProtect(event.target.value==='locked')}>
      <option value="locked">رمزگذاری عکس جدید</option>
      <option value="plain">ذخیره بدون رمز</option>
    </select></label>
    {protect?<><p>رمز را نگه دار. بازیابی آن ممکن نیست. تاریخ ثبت قابل مشاهده می‌ماند. عکس‌های قبلی تغییر نمی‌کنند.</p>
      <label>رمز عکس جدید (حداقل ۱۲ نویسه)<input name="password" type="password" autoComplete="new-password" minLength={12} required/></label>
      <label>تکرار رمز عکس<input name="confirm" type="password" autoComplete="new-password" required/></label></>:
      <p>عکس و یادداشت بدون رمز در این مرورگر قابل مشاهده خواهند بود.</p>}
  </>;
}
function notebookToday(){
  return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Tehran'}).format(new Date());
}

function adjacentDay(day:string, offset:number){
  const value=new Date(day+'T00:00:00Z');
  if(!Number.isFinite(value.getTime())) return '';
  value.setUTCDate(value.getUTCDate()+offset);
  return value.getUTCFullYear()>0 && value.getUTCFullYear()<10000 ? value.toISOString().slice(0,10) : '';
}

export function Notebook(){
  const {activeProfile,userId}=useShellProfile();
  const scope=JSON.stringify([userId??'guest',activeProfile?.householdId,activeProfile?.id]);
  return <DeviceLog key={scope} scope={scope}/>;
}
const persianDay=new Intl.DateTimeFormat('fa-IR-u-ca-persian',{dateStyle:'long',timeZone:'UTC'});
function RecordedDays({days,value,onSelect,disabled,label}:{days:string[];value:string;onSelect:(date:string)=>void;disabled:boolean;label:string}){
  if(!days.length)return null;
  return <label>{label}
    <select aria-label={label} disabled={disabled} value={days.includes(value)?value:''} onChange={event=>onSelect(event.target.value)}>
      <option disabled value="">انتخاب روز</option>
      {days.map(date=><option key={date} value={date}>{persianDay.format(new Date(date+'T00:00:00Z'))}</option>)}
    </select>
  </label>;
}
function PhotoCompare({scope,day,current,days}:{scope:string;day:string;current:Entry[];days:string[]}) {
  const [previous,setPrevious]=useState('');
  const [first,setFirst]=useState('');
  const [second,setSecond]=useState('');
  const earlier=useQuery({networkMode:'always',
    queryKey:['device-notebook',scope,previous,'photos'],
    queryFn:async()=>(await db.entries.where('[scope+day]').equals([scope,previous]).toArray()).filter(row=>row.image||row.sealed),
    enabled:Boolean(previous && previous<day),
    gcTime:0,
  });
  const photos=current.filter(row=>row.image||row.sealed);
  if(!photos.length)return null;
  function column(date:string,items:Entry[],selected:string,choose:(key:string)=>void){
    const row=items.find(r=>r.id===selected)??items[0];
    if(!row?.image&&!row?.sealed)return <p>در این تاریخ عکسی ثبت نشده.</p>;
    return <figure>
      <figcaption><bdi>{date}</bdi></figcaption>
      {items.length>1&&<select aria-label={'انتخاب عکس '+date} value={row.id} onChange={e=>choose(e.target.value)}>
        {items.map((entry,i)=><option key={entry.id} value={entry.id}>{i+1} · {entry.title}</option>)}
      </select>}
      {row.image?<Picture key={row.id} file={row.image}/>:<LockedPicture key={row.id} row={row}/>}
      <small>{row.title}</small>
    </figure>;
  }
  return <details className="gym-compare" onToggle={event=>{if(!event.currentTarget.open)window.dispatchEvent(new Event(photoChannel));}}>
    <summary>مقایسهٔ عکس با روزهای قبل</summary>
    <RecordedDays days={days.filter(date=>date<day)} label="روزهای قبلی دفتر" value={previous} onSelect={setPrevious} disabled={false}/>
    <label>تاریخ عکس قبلی <input type="date" max={day} value={previous} onChange={e=>setPrevious(e.target.value)}/></label>
    {previous && (previous>=day?<p>یک تاریخ قبل از روز دفتر انتخاب کن.</p>:earlier.isError?<p role="alert">خواندن عکس قبلی انجام نشد.</p>:earlier.isPending?<p>در حال خواندن…</p>:
      <div className="gym-nutrients">{column(previous,earlier.data,first,setFirst)}{column(day,photos,second,setSecond)}</div>)}
  </details>;
}
async function mealWeek(scope:string,day:string){
  const first=new Date(day+'T00:00:00Z');
  first.setUTCDate(first.getUTCDate()-6);
  const start=first.toISOString().slice(0,10);
  const days=new Set<string>();
  const totals=fields.map(()=>0);
  // Keep only numeric aggregates in the query cache, never photos or notes.
  await db.entries.where('[scope+day]').between([scope,start],[scope,day],true,true).each(row=>{
    const values=row.nutrients;
    if(!values)return;
    days.add(row.day);
    values.forEach((value,i)=>{totals[i]+=value;});
  });
  return {start,count:days.size,totals};
}

function MealWeek({scope,day}:{scope:string;day:string}){
  const [open,setOpen]=useState(false);
  const [average,setAverage]=useState(false);
  const query=useQuery({
    queryKey:['device-notebook',scope,'meal-week',day],enabled:open,networkMode:'always',gcTime:0,
    queryFn:()=>mealWeek(scope,day),
  });
  const result=query.data;
  return <details className="gym-meal-week" onToggle={event=>setOpen(event.currentTarget.open)}>
    <summary>تغذیه در هفت روز منتهی به تاریخ دفتر</summary>
    {open && (query.isError?<button type="button" onClick={()=>void query.refetch()}>خواندن دوبارهٔ گزارش تغذیه</button>
      :!result?<p>در حال محاسبه…</p>
      :!result.count?<p>در این هفت روز وعده‌ای ثبت نشده است.</p>
      :<>
        <p>{persianDay.format(new Date(result.start))} تا {persianDay.format(new Date(day))} · {faNumber.format(result.count)} روز دارای وعده</p>
        <div className="atlas-fields">
          <button type="button" aria-pressed={!average} onClick={()=>setAverage(false)}>مجموع هفت روز</button>
          <button type="button" aria-pressed={average} onClick={()=>setAverage(true)}>میانگین روزهای ثبت‌شده</button>
        </div>
        <dl className="diary-totals" aria-live="polite">{fields.map((field,i)=>
          <div key={field}><dt>{field}</dt><dd>{faNumber.format(result.totals[i]/(average?result.count:1))}</dd></div>
        )}</dl>
      </>)}
  </details>;
}

function DeviceLog({scope}:{scope:string}){
  const [day,setDay]=useState(notebookToday);
  const yesterday=adjacentDay(day,-1);
  const tomorrow=adjacentDay(day,1);
  const [open,setOpen]=useState(false);
  const [preparing,setPreparing]=useState(false);
  const [photo,setPhoto]=useState(false);
  const [icon,setIcon]=useState('');
  const [issue,setIssue]=useState('');
  const [editing,setEditing]=useState<Entry>();
  const formRef=useRef<HTMLFormElement>(null);
  useEffect(()=>{
    if(editing)formRef.current?.scrollIntoView({block:'center'});
  },[editing]);
  const queryKey=['device-notebook',scope,day];
  const client=useQueryClient();
  useEffect(()=>{
    if(typeof BroadcastChannel==='undefined')return;
    const channel=new BroadcastChannel(photoChannel);
    channel.onmessage=event=>{
      if(event.data==='lock')window.dispatchEvent(new Event(photoChannel));
      else void client.invalidateQueries({queryKey:['device-notebook',scope]});
    };
    return ()=>channel.close();
  },[client,scope]);
  // Read only distinct index keys, never blobs from other days.
  const dates=useQuery({networkMode:'always',
    queryKey:['device-notebook',scope,'days'],enabled:open,gcTime:0,
    queryFn:async()=>{
      const keys=await db.entries.where('[scope+day]').between([scope,''],[scope,'\uffff']).reverse().uniqueKeys();
      return keys.flatMap(key=>Array.isArray(key)&&typeof key[1]==='string'&&Number.isFinite(Date.parse(key[1]+'T00:00:00Z'))?[key[1]]:[]);
    },
  });
  const rows=useQuery({networkMode:'always',queryKey,enabled:open,queryFn:()=>db.entries.where('[scope+day]').equals([scope,day]).toArray(),gcTime:0});
  // IndexedDB writes must complete even while the browser is offline.
  const change=useMutation({networkMode:'always',mutationFn:async (value:Entry|{before:Entry;after?:Entry})=>{
    if('before' in value) await db.transaction('rw',db.entries,async()=>{
      const {before,after}=value;
      const record=await db.entries.get(before.id);
      if(!record || record.scope!==scope || record.day!==day || record.revision!==before.revision)throw new StaleEntry();
      if(!after)await db.entries.delete(record.id);
      else {
        if(!record.nutrients || record.image || !after.nutrients)throw new StaleEntry();
        await db.entries.put({...record,title:after.title,icon:after.icon,nutrients:after.nutrients,portion:after.portion,revision:(record.revision??0)+1});
      }
    });
    else {
      await db.entries.add(value);
    }
  },onSuccess:()=>client.invalidateQueries({queryKey:['device-notebook',scope]})});
  const [mealKey,setMealKey]=useState(0);
  function leaveEditor(){
    setEditing(undefined);
    setIcon('');
    setIssue('');
    change.reset();
  }
  async function submit(event:FormEvent<HTMLFormElement>){
    event.preventDefault();
    const form=event.currentTarget;
    const data=new FormData(form);
    const title=String(data.get('title')).trim();
    if(!title || !day) return setIssue('عنوان و تاریخ را وارد کن.');
    const item:Entry={id:crypto.randomUUID(),day,scope,title};
    if(photo){
      const file=data.get('image');
      if(!(file instanceof File) || !file.size || file.size>10*1024*1024 || !['image/png','image/jpeg','image/webp'].includes(file.type)) return setIssue('عکس PNG، JPEG یا WebP تا ۱۰ مگابایت انتخاب کن.');
      item.image=file;
    }else{
      const meal=readMeal(data);
      if(!meal)return setIssue('مقادیر باید بین صفر و ۱۰۰٬۰۰۰ با حداکثر دو رقم اعشار باشند. وزن مصرفی باید بیشتر از صفر باشد.');
      Object.assign(item,meal);
      if(foods.includes(icon)) item.icon=icon;
    }
    setIssue('');
    try {
      setPreparing(true);
      if(item.image){
        const url=URL.createObjectURL(item.image);
        try {
          const preview=new Image();
          preview.src=url;
          await preview.decode();
        } catch {
          throw new PhotoDecodeError();
        } finally {
          URL.revokeObjectURL(url);
        }
      }
      if(item.image && data.get('protection')==='locked'){
        const password=String(data.get('password'));
        if(password.trim().length<12 || password!==data.get('confirm'))return setIssue('رمز باید حداقل ۱۲ نویسه باشد و با تکرار آن یکسان باشد.');
        item.sealed=await sealPhoto(item,item.image,title,password);
        delete item.image;
        item.title='عکس رمزگذاری‌شده';
      }
      await change.mutateAsync(editing?{before:editing,after:item}:item);
      form.reset();
      setMealKey(k=>k+1);
      if(photo)setPhoto(false);
      leaveEditor();
    } catch(error) {
      if(error instanceof StaleEntry)return;
      setIssue(error instanceof PhotoDecodeError?'عکس باز نشد. یک تصویر سالم انتخاب کن.':'ذخیره انجام نشد. فضای مرورگر را بررسی کن.');
    }finally{setPreparing(false);}
  }
  const entries=rows.data??[];
  return <details onToggle={event=>setOpen(event.currentTarget.open)} id="diary" className="pace-training-panel atlas">
    <summary>دفتر روزانه · تغذیه و عکس پیشرفت</summary>
    {open && <>
    <p>فقط در همین مرورگر و پروفایل ذخیره می‌شود. در حالت مهمان هرکس به این مرورگر دسترسی دارد می‌تواند پروفایل را باز کند. پاک کردن داده‌های مرورگر، دفتر را پاک می‌کند.</p>
    <div role="group" aria-label="مرور روزهای دفتر" style={{textAlign:'center'}}>
      <strong aria-live="polite">{yesterday || tomorrow ? persianDay.format(new Date(day+'T00:00:00Z')) : 'تاریخ را انتخاب کن'}</strong>
      <div style={{display:'grid',gridTemplateColumns:'repeat(3,minmax(0,1fr))',gap:6,marginBlock:10}}>
        <button type="button" style={{minHeight:44}} disabled={!yesterday||preparing||change.isPending||!!editing} onClick={()=>setDay(yesterday)}>روز قبل</button>
        <button type="button" style={{minHeight:44}} disabled={preparing||change.isPending||!!editing} onClick={()=>setDay(notebookToday())}>امروز</button>
        <button type="button" style={{minHeight:44}} disabled={!tomorrow||preparing||change.isPending||!!editing} onClick={()=>setDay(tomorrow)}>روز بعد</button>
      </div>
    </div>
    <div className="atlas-fields">
      <input aria-label="تاریخ دفتر" type="date" disabled={preparing||change.isPending||!!editing} value={day} onChange={e=>setDay(e.target.value)}/>
      <button type="button" disabled={preparing||change.isPending||!!editing} onClick={()=>{setPhoto(!photo);setIssue('');setIcon('');}}>{photo?'ثبت خوراک':'ثبت عکس پیشرفت'}</button>
    </div>
    <div className="atlas-fields">
      <RecordedDays days={dates.data??[]} label="روزهای ثبت‌شده" value={day} onSelect={setDay} disabled={preparing||change.isPending||!!editing}/>
      {dates.isError&&<button type="button" onClick={()=>void dates.refetch()}>تلاش دوباره برای خواندن روزها</button>}
    </div>
    {rows.isSuccess&&<section aria-label="خلاصهٔ تغذیه" aria-live="polite">
      <h3>مجموع روز</h3>
      <dl className="diary-totals">{fields.map((field,i)=>
        <div key={field}><dt>{field}</dt><dd>{faNumber.format(entries.reduce((sum,row)=>sum+(row.nutrients?.[i]??0),0))}</dd></div>
      )}</dl>
    </section>}
    {day && <MealWeek scope={scope} day={day}/>}
    <form ref={formRef} key={editing?.id??String(photo)+day} className="pace-log-form" onSubmit={submit}>
      {editing&&<strong>ویرایش وعده · {editing.title}</strong>}
      <label>{photo?'یادداشت عکس':'نام غذا و مقدار مصرف'}<input name="title" defaultValue={editing?.title} required maxLength={180}/></label>
      {photo?<PhotoInput/>:<>
        <label>تصویر اختیاری غذا · جست‌وجوی انگلیسی<input list="food-options" value={icon} onChange={e=>setIcon(e.target.value)}/></label>
        <datalist id="food-options">{foods.map(id=><option key={id} value={id}/>)}</datalist>
        {foods.includes(icon)&&<img width="80" alt={icon} src={import.meta.env.BASE_URL+'illustrations/food/'+icon+'.webp'}/>}
        <MealFields key={mealKey} entry={editing}/>
      </>}
      <button disabled={preparing||change.isPending||!day||change.error instanceof StaleEntry}>{editing?'ذخیرهٔ تغییرات وعده':'ذخیره در دفتر'}</button>
      {editing&&<button type="button" disabled={preparing||change.isPending} onClick={leaveEditor}>لغو ویرایش</button>}
    </form>
    {change.error instanceof StaleEntry?<div role="alert">این مورد در پنجرهٔ دیگری تغییر کرده یا حذف شده است.
      <button type="button" onClick={()=>{leaveEditor();void rows.refetch();}}>خواندن نسخهٔ جدید</button>
    </div>:(issue||rows.isError||change.isError)&&<p role="alert">{issue||'دسترسی به دفتر انجام نشد.'}</p>}
    <PhotoCompare days={dates.data??[]} key={day} scope={scope} day={day} current={entries}/>
    {entries.map(row=><article key={row.id} className="pace-training-panel">
      <strong>{row.title}</strong>
      {row.image&&<><Picture file={row.image}/><ProtectExisting row={row}/></>}
      {row.sealed&&<LockedPicture row={row}/>}
      {row.icon&&foods.includes(row.icon)&&<img width="72" alt={row.icon} src={import.meta.env.BASE_URL+'illustrations/food/'+row.icon+'.webp'}/>}
      {row.nutrients&&<small>{row.nutrients.map((n,i)=>fields[i]+' '+faNumber.format(n)).join(' · ')}</small>}
      {row.nutrients&&<button type="button" disabled={preparing||change.isPending||!!editing} onClick={()=>{
        const draft=formRef.current;
        if(draft && Array.from(draft.querySelectorAll('input')).some(input=>input.value) && !window.confirm('ورودی ذخیره‌نشده کنار گذاشته شود؟'))return;
        change.reset();
        setIssue('');
        setPhoto(false);
        setIcon(row.icon??'');
        setEditing(row);
      }}>ویرایش وعده</button>}
      <button type="button" disabled={preparing||change.isPending||!!editing} onClick={()=>{if(window.confirm('این مورد از دفتر حذف شود؟'))change.mutate({before:row})}}>حذف از دفتر</button>
    </article>)}
    <small>Based on GymMane by InlitX · <a href={import.meta.env.BASE_URL+'illustrations/NOTICE.txt'}>منابع و مجوز تصاویر</a></small>
    </>}
  </details>;
}
