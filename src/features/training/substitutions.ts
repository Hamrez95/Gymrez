import {findArt} from './atlas';
import type {Exercise,TrainingDay} from './trainingModel';

// Only reviewed pairs from the built-in routine. Never infer a replacement
// from a muscle overlap or transfer technique notes to different equipment.
const pairs:Record<string,[string,string,string?]>={
  'Incline dumbbell press':['Incline chest press machine','پرس بالاسینه دستگاه'],
  'Assisted pull up':['Lat pulldown','لت از بالا با سیم‌کش'],
  'Leg press':['Goblet squat','اسکوات گابلت با دمبل'],
  'Seated leg curl':['Lying leg curl','پشت پا خوابیده دستگاه'],
  'Reverse pec deck':['Cable rear delt fly','نشر معکوس سیم‌کش'],
  'Hammer curl':['Rope hammer curl','جلو بازو چکشی سیم‌کش با طناب'],
  'Dumbbell overhead tricep extension':['Barbell seated overhead triceps extension','پشت بازو بالای سر نشسته با هالتر'],
  'Treadmill incline walk':['Cycling','دوچرخه‌سواری'],
  'Dumbbell romanian deadlift':['Romanian deadlift','ددلیفت رومانیایی با هالتر'],
  'Machine shoulder press':['Seated dumbbell press','پرس سرشانه دمبل نشسته'],
  'Seated row':['Machine row','پارویی دستگاه'],
  'Cable lateral raise':['Machine lateral raise','نشر جانب دستگاه','۱۲–۱۶'],
  'Standing calf raise':['Leg press calf raise','ساق پا با دستگاه پرس پا'],
  'Dumbbell reverse curl':['Reverse curl','جلو بازو دست برعکس با هالتر'],
  'Pallof press':['Banded pallof press','پرس پالوف با کش'],
  'Assault bike':['Elliptical','الپتیکال'],
  'Chest supported row':['Machine row','پارویی دستگاه'],
  'Incline chest press machine':['Incline dumbbell press','پرس بالاسینه دمبل'],
  'Hack squat':['Leg press','پرس پا دستگاه'],
  'Straight arm pulldown':['Dumbbell pullover','پول‌اور دمبل'],
  'Cable fly':['Dumbbell fly','قفسه سینه دمبل'],
  'Cable rear delt fly':['Reverse pec deck','پروانه معکوس دستگاه'],
  'Cable curl':['Machine biceps curl','جلو بازو دستگاه'],
  'Rope tricep pushdown':['Machine triceps extension','پشت بازو دستگاه'],
};
export function alternative(item:Exercise):Exercise|undefined{
  const pair=pairs[item.label];
  if(!pair||!findArt(pair[0]))return;
  const [label,name,target=item.target]=pair;
  return {...item,label,name,target,note:'جایگزین این جلسه برای '+item.name};
}
export type Adjustments=Record<number,{sets?:number;rest?:number;reps?:number}>;
export function resetAdjustment(day:TrainingDay,changes:Adjustments,index:number,field:'sets'|'rest'|'reps'){
  const group=day.exercises[index]?.group?.[0];
  const next={...changes};
  day.exercises.forEach((item,i)=>{
    if(i!==index && !(field==='sets' && group && item.group?.[0]===group)) return;
    if(!next[i]) return;
    const remaining={...next[i]};
    delete remaining[field];
    if(Object.keys(remaining).length) next[i]=remaining;
    else delete next[i];
  });
  return next;
}

export function adjust(day:TrainingDay,changes:Adjustments,index:number,field:'sets'|'rest',value:number){
  const source=day.exercises[index];
  if(!source || !Number.isInteger(value) || (field==='sets'?value<1||value>10:value<0||value>600)) return changes;
  const next={...changes};
  day.exercises.forEach((item,i)=>{
    const paired=field==='sets'&&source.group&&item.group?.[0]===source.group[0];
    if(i===index||paired) next[i]={...next[i],[field]:value};
  });
  return next;
}
export function sessionDay(source:TrainingDay,indices:readonly number[],changes:Adjustments={}):TrainingDay{
  return {...source,exercises:source.exercises.map((item,i)=>{
    const base=indices.includes(i)?alternative(item)??item:item;
    const {reps,...dose}=changes[i]??{};
    const edited={...base,...dose};
    if(edited.sets!==item.sets){
      if(base.label==='Incline dumbbell press') edited.note='ست اول ۶ تا ۸ تکرار.'+(edited.sets>1?' ست‌های بعدی ۸ تا ۱۰ تکرار.':'');
      if(base.label==='Assisted pull up') edited.note='بدون تاب.';
      if(item.label==='Incline dumbbell press'&&edited.sets===1) edited.target='۶–۸';
    }
    if(base.unit==='reps' && reps!==undefined && Number.isInteger(reps) && reps>=1 && reps<=50){
      edited.target=reps.toLocaleString('fa-IR')+' تکرار';
      if(base.label==='Incline dumbbell press') edited.note='هدف یکسان برای همهٔ ست‌ها.';
      if(base.label==='Assisted pull up') edited.note='بدون تاب.';
    }
    return edited;
  })};
}

// Store block IDs separately from the original indices used for dose and equipment.
export function routineOrder(day:TrainingDay, saved?:number[]){
  const blocks:number[][]=[];
  day.exercises.forEach((item,index)=>{
    if(item.group?.endsWith('2') && index && day.exercises[index-1].group===item.group[0]+'1'){
      blocks[blocks.length-1].push(index);
    }else blocks.push([index]);
  });
  const ids=blocks.map((_,i)=>i);
  const order=saved && saved.length===ids.length && ids.every(id=>saved.includes(id)) ? saved : ids;
  const expand=(sequence:number[])=>sequence.flatMap(id=>blocks[id]);
  function move(index:number,step:-1|1){
    const from=order.findIndex(id=>blocks[id].includes(index));
    const to=from+step;
    if(from<0||to<0||to>=order.length)return;
    const next=[...order];
    [next[from],next[to]]=[next[to],next[from]];
    return {order:next,focus:expand(next).indexOf(index)};
  }
  return {positions:expand(order),move};
}

// Primary equipment only. Skip pairs that need the same category, ambiguous
// equipment or cardio machines that the inventory cannot distinguish.
const pairGear:Record<string,[string,string]>={
  'Incline dumbbell press':['دمبل','دستگاه'],
  'Incline chest press machine':['دستگاه','دمبل'],
  'Leg press':['دستگاه','دمبل'],
  'Reverse pec deck':['دستگاه','سیم‌کش'],
  'Cable rear delt fly':['سیم‌کش','دستگاه'],
  'Hammer curl':['دمبل','سیم‌کش'],
  'Dumbbell overhead tricep extension':['دمبل','هالتر'],
  'Dumbbell romanian deadlift':['دمبل','هالتر'],
  'Machine shoulder press':['دستگاه','دمبل'],
  'Cable lateral raise':['سیم‌کش','دستگاه'],
  'Dumbbell reverse curl':['دمبل','هالتر'],
  'Straight arm pulldown':['سیم‌کش','دمبل'],
  'Cable fly':['سیم‌کش','دمبل'],
  'Cable curl':['سیم‌کش','دستگاه'],
  'Rope tricep pushdown':['سیم‌کش','دستگاه'],
};

export function gearSuggestion(item:Exercise,inventory:string[],swapped:boolean){
  const pair=pairGear[item.label];
  if(!pair||!inventory.length)return;
  const [current,gear]=swapped?[pair[1],pair[0]]:pair;
  if(inventory.includes(current)||!inventory.includes(gear))return;
  const other=alternative(item);
  if(!other)return;
  return {from:swapped?other.name:item.name,to:swapped?item.name:other.name,gear};
}
