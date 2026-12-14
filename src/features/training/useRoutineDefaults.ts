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
      discard();
    }catch(error){
      setIssue(error instanceof Conflict?'این روز در پنجرهٔ دیگری تغییر کرده است.':'ذخیره انجام نشد. فضای مرورگر را بررسی کن.');
    }finally{setWriting(false);}
  }
  return {current,edit,save,writing,discard,dirty:Boolean(drafts[slot]),hasSaved:Boolean(saved.data?.options),
    ready:!!saved.data,loading:enabled&&saved.isPending,issue:saved.isError?'خواندن تنظیمات این دستگاه ممکن نشد.':issue,
    reload:()=>{discard();void saved.refetch();}};
}
