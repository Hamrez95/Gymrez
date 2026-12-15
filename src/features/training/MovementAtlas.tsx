import { useShellProfile } from '../../app/shellContext';
import {poseFrames} from './poseFrames';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useReducedMotion } from 'motion/react';
import { catalog, lookup } from './atlas';
import { faNumber } from './trainingModel';
import './atlas.css';
import { choices, movementNames } from './discovery';
import { MuscleMap } from './MuscleMap';
import { muscleLabels, type Muscle } from './trainingModel';

const root = import.meta.env.BASE_URL + 'atlas/';
export function PosePlayer({ id }: { id:string }) {
  const reduced = useReducedMotion();
  const [playing,setPlaying] = useState(!reduced);
  const [frame,setFrame] = useState(0);
  const [slow,setSlow] = useState(false);
  const poses = useQuery({
    queryKey:['public-pose',id], staleTime:Infinity, retry:false,
    queryFn:async ({signal}) => {
      const result = await fetch(root + id + '.txt',{signal});
      const parts=result.ok ? poseFrames(await result.text()) : undefined;
      if(!parts) throw Error('Invalid pose');
      return parts;
    },
  });
  const paths = poses.data;
  if (!paths) return poses.isError ? <button type="button" onClick={() => void poses.refetch()}>تصویر باز نشد · تلاش دوباره</button> : <p role="status">در حال دریافت تصویر…</p>;
  const sequence = paths.length === 3 ? [0,1,2,1] : [0,1];
  return <figure className="atlas-player">
    <svg fillRule="evenodd" viewBox="-8 -8 528 528" aria-label={id.replaceAll('-', ' ')} role="img">
      {playing ? sequence.map((index,i) => <path key={i} d={paths[index]} opacity="0">
        <animate attributeName="opacity" calcMode="discrete" values={sequence.map((_,j) => Number(i === j)).join(';')} dur={slow?'5s':'2.6s'} repeatCount="indefinite"/>
      </path>) : <path d={paths[frame]} />}
    </svg>
    <div>
      <button type="button" onClick={() => setPlaying(!playing)}>{playing?'مکث':'پخش'}</button>
      {paths.map((_,i) => <button type="button" key={i} aria-pressed={!playing && frame === i} onClick={() => {setPlaying(false);setFrame(i);}}>مرحله {faNumber.format(i+1)}</button>)}
      <button type="button" aria-pressed={slow} onClick={() => setSlow(!slow)}>آهسته</button>
    </div>
    <figcaption>تصویر مرحله‌ای · <a href={root+'credits.txt'} target="_blank" rel="noreferrer">GymMane · منابع و مجوز CC BY-SA 4.0</a></figcaption>
  </figure>;
}

const availableGear = [...new Set(Object.values(choices).flatMap(group=>Object.keys(group)))];

function readGear(key:string):string[]{
  try {
    const saved:unknown=JSON.parse(localStorage.getItem(key)??'[]');
    return Array.isArray(saved)?availableGear.filter(item=>saved.includes(item)):[];
  } catch { return []; }
}

export function MovementAtlas(){
  const {activeProfile,userId}=useShellProfile();
  const storageKey='gymrez-atlas-gear:'+JSON.stringify([userId??'guest',activeProfile?.householdId,activeProfile?.id]);
  return <ScopedAtlas key={storageKey} storageKey={storageKey}/>;
}

function ScopedAtlas({storageKey}:{storageKey:string}) {
  const [inventory,setInventory]=useState(()=>readGear(storageKey));
  const [combined,setCombined]=useState(inventory.length>0);
  const [saveError,setSaveError]=useState(false);
  function updateInventory(next:string[]){
    setInventory(next);
    try {
      if(next.length)localStorage.setItem(storageKey,JSON.stringify(next));
      else localStorage.removeItem(storageKey);
      setSaveError(false);
    } catch { setSaveError(true); }
  }
  const [open,setOpen] = useState(false);
  const [query,setQuery] = useState('');
  const [gear,setGear] = useState('');
  const [selected,select] = useState('bulgarian-split-squat');
  const [muscle,pick] = useState<Muscle | ''>('');
  const [equipment,equip] = useState('');
  const options = muscle ? Object.entries(choices[muscle]) : [];
  const matches = options.filter(([key]) => combined ? inventory.includes(key) : !equipment || key === equipment).flatMap(([,value])=>value);
  const results = muscle ? catalog.filter(item=>matches.includes(item.id)) : lookup(query,gear);
  function choose(value:Muscle|'') {
    pick(value);
    if(!value||!choices[value][equipment])equip('');
    setQuery('');
    setGear('');
  }
  const current = results.find(item => item.id === selected) ?? results[0];
  return <details id="atlas" className="pace-training-panel atlas" onToggle={e => setOpen(e.currentTarget.open)}>
    <summary>بانک حرکات · {faNumber.format(catalog.length)} تصویر آموزشی</summary>
    {open && <>
      <details className="atlas-map">
        <summary>انتخاب از روی نقشهٔ عضلات</summary>
        <MuscleMap primary={muscle?[muscle]:[]} assists={[]} onPick={choose}/>
      </details>
      <div className="atlas-fields">
        <select aria-label="عضلهٔ هدف" value={muscle} onChange={e=>choose(e.target.value as Muscle|'')}>
          <option value="">همهٔ عضلات</option>
          {Object.entries(muscleLabels).map(([id,name])=><option key={id} value={id}>{name}</option>)}
        </select>
        {muscle && !combined && <select aria-label="وسیلهٔ در دسترس" value={equipment} onChange={e=>equip(e.target.value)}>
          <option value="">همهٔ پیشنهادها</option>
          {options.map(([key])=><option key={key}>{key}</option>)}
        </select>}
      </div>
      {muscle && <>
        <button type="button" aria-pressed={combined} onClick={()=>setCombined(!combined)}>تجهیزات من · {faNumber.format(inventory.length)}</button>
        {combined && <div role="group" aria-label="انتخاب چند وسیله">
          <p>وسایل در دسترس را انتخاب کن. فهرست برای همین پروفایل در این مرورگر می‌ماند.</p>
          {availableGear.map(item=><button type="button" key={item} aria-pressed={inventory.includes(item)}
            onClick={()=>updateInventory(inventory.includes(item)?inventory.filter(key=>key!==item):[...inventory,item])}>{item}</button>)}
          {saveError && <p role="alert">ذخیره در مرورگر ممکن نشد. انتخاب فعلی موقت است.</p>}
        </div>}
      </>}
      {!muscle && <div className="atlas-fields">
        <input type="search" aria-label="جستجوی حرکت" placeholder="نام انگلیسی یا کلیدواژه فارسی" value={query} onChange={e => setQuery(e.target.value)}/>
        <select aria-label="تجهیزات در نام حرکت" value={gear} onChange={e => setGear(e.target.value)}>
          <option value="">همه تجهیزات</option>
          {Object.entries({dumbbell:'دمبل',barbell:'هالتر',cable:'سیم‌کش',machine:'دستگاه',smith:'اسمیت',kettlebell:'کتل‌بل',ring:'حلقه'}).map(([id,title]) => <option key={id} value={id}>{title}</option>)}
        </select>
      </div>}
      <small role="status">{faNumber.format(results.length)} نتیجه · {muscle?'پیشنهادهای منتخب برای این عضله، برای جست‌وجوی کامل «همهٔ عضلات» را بزن.':'فیلتر تجهیزات بر اساس نام حرکت است'}</small>
      {current ? <div className="pace-training-grid">
        <div>{movementNames[current.id]&&<h3>{movementNames[current.id]}</h3>}<h3 dir="ltr">{current.name}</h3><PosePlayer key={current.id} id={current.id}/></div>
        <div className="atlas-list" key={[gear,query,muscle,equipment,combined?inventory.join(','):''].join(':')} dir={muscle?'rtl':'ltr'}>{results.map(item => <button type="button" key={item.id} aria-pressed={current === item} onClick={() => select(item.id)}>{muscle&&<><strong>{movementNames[item.id]}</strong><small>{options.find(([,ids])=>ids.includes(item.id))?.[0]}</small></>}<bdi dir="ltr">{item.name}</bdi></button>)}</div>
      </div> : muscle && combined ? <p>{inventory.length?'برای این عضله با وسایل انتخابی پیشنهادی نداریم.':'حداقل یک وسیله یا وزن بدن را انتخاب کن.'}
        <button type="button" onClick={()=>{equip('');setCombined(false);}}>نمایش همهٔ پیشنهادهای این عضله</button>
      </p> : <button type="button" onClick={() => {setGear('');setQuery('');}}>پاک کردن فیلترها</button>}
    </>}
  </details>;
}
