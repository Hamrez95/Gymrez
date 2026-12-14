import {useEffect,useRef,useState} from 'react';
import {Button} from '../../shared/design/components';
import {starter} from '../training/routine';
import {alternative} from '../training/substitutions';
import {findArt} from '../training/atlas';
import {faNumber} from '../training/trainingModel';

const ids=new Set(starter.training.days.flatMap(day=>day.exercises.flatMap(item=>{
  const other=alternative(item);
  return [findArt(item.label),other&&findArt(other.label)].filter((id):id is string=>!!id);
})));
const base=import.meta.env.BASE_URL;
const files=[...ids].flatMap(id=>[base+'atlas/'+id+'.txt',base+'illustrations/poses/'+id+'.svg']);
files.push(base+'atlas/credits.txt');

async function cacheName(){
  const names=(await caches.keys()).filter(name=>name.startsWith('gymrez-shell-v4-'));
  if(names.length!==1)throw Error('Updating');
  return names[0];
}

export function RoutineMedia(){
  const [count,setCount]=useState(0);
  const [state,setState]=useState<'idle'|'busy'|'ready'|'partial'|'unavailable'>('idle');
  const controller=useRef<AbortController|null>(null);
  useEffect(()=>()=>controller.current?.abort(),[]);
  async function prepare(){
    if(controller.current)return;
    const run=new AbortController();
    controller.current=run;
    setState('busy');
    setCount(0);
    try{
      if(!navigator.serviceWorker?.controller)throw Error('Not controlled');
      const name=await cacheName();
      const cache=await caches.open(name);
      const queue=files.slice();
      let done=0;
      async function worker(){
        while(!run.signal.aborted){
          const path=queue.shift();
          if(!path)return;
          try{
            if(!await cache.match(path)){
              const signal=AbortSignal.any([run.signal,AbortSignal.timeout(30000)]);
              const response=await fetch(path,{signal,cache:'reload'});
              if(!response.ok)continue;
              await response.arrayBuffer();
              if(!await cache.match(path))continue;
            }
            setCount(++done);
          }catch{ /* Keep going so one failed poster cannot block other movements. */ }
        }
      }
      await Promise.all([worker(),worker(),worker()]);
      if(name!==await cacheName())throw Error('Updated');
      setState(done===files.length?'ready':'partial');
    }catch{setState('unavailable');}
    finally{controller.current=null;}
  }
  if(!import.meta.env.PROD)return null;
  return <section className="gym-media-pack" aria-label="تصاویر آفلاین برنامه">
    <div><strong>تصاویر تمرین بدون اینترنت</strong>
      <p>تصاویر و مراحل اجرای {faNumber.format(ids.size)} حرکت برنامه و جایگزین‌ها روی همین دستگاه ذخیره می‌شود.</p>
      {state!=='idle'&&<progress aria-label="تعداد فایل‌های آماده" max={files.length} value={count}/>}
      <small role="status">{state==='ready'?'تصاویر هر سه جلسه آماده‌اند.':state==='unavailable'?'برنامه را یک بار آنلاین بازخوانی کن و فضای مرورگر را بررسی کن.':state==='idle'?'پس از به‌روزرسانی برنامه دوباره بررسی کن.':
        faNumber.format(count)+' از '+faNumber.format(files.length)+' فایل آماده است.'+(state==='partial'?' دریافت کامل نشد.':'')}</small>
    </div>
    {state==='busy'?<Button variant="secondary" onClick={()=>controller.current?.abort()}>توقف دریافت</Button>:
      <Button onClick={()=>void prepare()}>{state==='ready'?'بررسی دوباره':state==='partial'?'دریافت باقی‌مانده':'دریافت تصاویر آفلاین'}</Button>}
  </section>;
}
