import {movementNames} from './discovery';
import ids from './atlas.json';

const words: Record<string,string> = {
  dumbbell:'دمبل', barbell:'هالتر', machine:'دستگاه', cable:'سیم کش', kettlebell:'کتل بل',
  band:'کش', banded:'کش', smith:'اسمیت', ring:'حلقه', bench:'نیمکت سینه', press:'پرس',
  curl:'جلو بازو', hammer:'چکشی', squat:'اسکوات', bulgarian:'بلغاری', split:'اسپلیت',
  deadlift:'ددلیفت', romanian:'رومانیایی', lunge:'لانج', row:'پارویی زیربغل', pulldown:'لت زیربغل',
  lateral:'نشر جانب', raise:'بالا آوردن', shoulder:'سرشانه', chest:'سینه', rear:'خلفی', delt:'سرشانه',
  leg:'پا', calf:'ساق', crunch:'کرانچ شکم', plank:'پلانک شکم', glute:'باسن', hip:'لگن',
  triceps:'پشت بازو', tricep:'پشت بازو', pushdown:'پشت بازو', fly:'فلای قفسه', rope:'طناب',
  incline:'شیبدار بالا', decline:'زیر', seated:'نشسته', standing:'ایستاده', lying:'خوابیده',
  assisted:'کمکی', reverse:'معکوس', wrist:'مچ ساعد', grip:'دست', wide:'باز', narrow:'جمع',
};
const phrases: Record<string,string> = {
  'pull-up':'بارفیکس', 'push-up':'شنا', 'leg-extension':'جلو پا', 'leg-curl':'پشت پا',
  'face-pull':'فیس پول', 'hip-thrust':'هیپ تراست', 'pec-deck':'پروانه', 'chin-up':'بارفیکس مچ برعکس',
};
const normalize = (s:string) => s.toLowerCase().replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\s\u200c_-]+/g,'');
export const catalog = ids.map(id => {
  const tokens = id.split('-');
  const tags = tokens.filter(t => t !== 'curl' || !/leg|hamstring|wrist/.test(id)).map(t => words[t]);
  const extra = Object.entries(phrases).filter(([key]) => id.includes(key)).map(([,value]) => value);
  return { id, tokens, name:id.replaceAll('-', ' '), index:normalize([id,movementNames[id],...tags,...extra].join(' ')) };
});
export function findArt(label:string) {
  const id = label.trim().toLowerCase().replace(/[\s_-]+/g,'-');
  return ids.includes(id) ? id : undefined;
}
export function lookup(query:string, gear:string) {
  const terms = query.trim().split(/\s+/).map(normalize);
  return catalog.filter(item => (!gear || item.tokens.includes(gear)) && terms.every(term => item.index.includes(term)));
}
