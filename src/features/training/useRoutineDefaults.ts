import {starter} from './routine';
import {useShellProfile} from '../../app/shellContext';
import Dexie, {type EntityTable} from 'dexie';
import {useQuery,useQueryClient} from '@tanstack/react-query';
import {useState} from 'react';
import {type Adjustments} from './substitutions';

type Options={order?:number[];indices:number[];changes:Adjustments};
type Saved={slot:string;revision:number;options:Options|null};
const db=new Dexie('gymrez-device-routines') as Dexie & {days:EntityTable<Saved,'slot'>};
db.version(1).stores({days:'slot'});
class Conflict extends Error {}

export function useRoutineDefaults(slot:string,enabled:boolean){
  const client=useQueryClient();
  const key=['routine-defaults',slot];
  const saved=useQuery({
    queryKey:key,enabled,networkMode:'always',retry:false,staleTime:Infinity,gcTime:0,
    queryFn:async()=>await db.days.get(slot)??{slot,revision:0,options:null},
  });
  const [drafts,setDrafts]=useState<Record<string,Options & {base:number}>>({});
  const [writing,setWriting]=useState(false);
  const [issue,setIssue]=useState('');
  const current=drafts[slot]??saved.data?.options??{indices:[],changes:{}};
  function edit(patch:Partial<Options>){
    setDrafts(prev=>({...prev,[slot]:{...(prev[slot]??current),...patch,base:prev[slot]?.base??saved.data?.revision??0}}));
  }
  function discard(){
    setDrafts(prev=>{const next={...prev};delete next[slot];return next;});
    setIssue('');
  }
  async function save(options:Options|null){
    if(!saved.data||writing)return;
    const expected=drafts[slot]?.base??saved.data.revision;
    const record={slot,revision:expected+1,options:options?{order:options.order,indices:options.indices,changes:options.changes}:null};
    setWriting(true);
    try{
      await db.transaction('rw',db.days,async()=>{
        const latest=await db.days.get(slot);
        if((latest?.revision??0)!==expected)throw new Conflict();
        await db.days.put(record);
      });
      client.setQueryData(key,record);
      void client.invalidateQueries({queryKey:['routine-previews']});
      discard();
    }catch(error){
      setIssue(error instanceof Conflict?'این روز در پنجرهٔ دیگری تغییر کرده است.':'ذخیره انجام نشد. فضای مرورگر را بررسی کن.');
    }finally{setWriting(false);}
  }
  return {current,edit,save,writing,discard,dirty:Boolean(drafts[slot]),hasSaved:Boolean(saved.data?.options),
    ready:!!saved.data,loading:enabled&&saved.isPending,issue:saved.isError?'خواندن تنظیمات این دستگاه ممکن نشد.':issue,
    reload:()=>{discard();void saved.refetch();}};
}

export function routineSlot(userId:string|null,householdId:string|undefined,profileId:string,day:number){
  return JSON.stringify([userId??'guest',householdId,profileId,starter.id,day]);
}

export type RoutinePreview={first:string;rounds:number};
export function useRoutinePreviews(enabled:boolean){
  const {activeProfile,userId}=useShellProfile();
  const slots=starter.training.days.map((_,i)=>routineSlot(userId,activeProfile?.householdId,activeProfile?.id??'',i));
  const result=useQuery({
    queryKey:['routine-previews',slots],enabled:enabled&&!!activeProfile,networkMode:'always',retry:false,gcTime:0,
    queryFn:async()=>{
      const rows=await db.days.bulkGet(slots);
      if(!rows.some(row=>row?.options))return [];
      // Keep the movement catalog off the initial load of unmodified routines.
      const {routineOrder,sessionDay}=await import('./substitutions');
      return rows.map((row,i)=>{
        if(!row?.options)return null;
        const {indices,changes,order}=row.options;
        const day=starter.training.days[i];
        const {exercises}=sessionDay(day,indices,changes);
        const first=exercises[routineOrder(day,order).positions[0]].name;
        return {first,rounds:exercises.reduce((total,item)=>total+item.sets,0)};
      });
    },
  });
  return enabled ? result.data : undefined;
}
