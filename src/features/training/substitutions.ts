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
export function sessionDay(source:TrainingDay,indices:readonly number[]):TrainingDay{
  return {...source,exercises:source.exercises.map((item,i)=>indices.includes(i)?alternative(item)??item:item)};
}
