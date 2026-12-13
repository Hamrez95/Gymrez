import { trainingSchema, type Workout } from './trainingModel';
import threeDay from './threeDay.json';
export const starter = {
  id: 'gymrez-three-day-v1',
  title: 'قدرت و عضله · پنج هفته',
  training: trainingSchema.parse(threeDay),
};
export function nextDay(history: Workout[], id:string, titles:string[]) {
  const latest = history.find(w=>w.documentId===id && titles.includes(w.day.title));
  if(latest) return (titles.indexOf(latest.day.title)+1)%titles.length;
  if(id!==starter.id) return 0;
  const weekday = new Intl.DateTimeFormat('en-US',{weekday:'short',timeZone:'Asia/Tehran'}).format(new Date());
  return (['Sun','Mon'].includes(weekday)?1:['Tue','Wed'].includes(weekday)?2:0);
}
