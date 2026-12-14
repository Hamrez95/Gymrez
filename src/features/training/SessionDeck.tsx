import type {RoutinePreview} from './useRoutineDefaults';
import { Link } from 'react-router-dom';
import { Icon } from '../../shared/design/Icon';
import { faNumber, type TrainingPlan } from './trainingModel';

export function SessionDeck({plan,featured=false,previews}:{plan:TrainingPlan;featured?:boolean;previews?:(RoutinePreview|null)[]}){
  return <div className="pulse-deck">
    {plan.days.map((d,i)=><Link className="pulse-folder" key={i} to={'/workout/?preview=1&day='+i+(featured?'&plan=three':'')}>
      <span><b>{featured?['شنبه','دوشنبه','چهارشنبه'][i]:'جلسه '+faNumber.format(i+1)}</b><Icon name="arrow" size={18}/></span>
      <strong>{d.title.replace(/^[A-Z] · /,'')}</strong>
      <small><Icon name="dumbbell" size={16}/> {faNumber.format(d.exercises.length)} حرکت {previews?.[i]?' · '+faNumber.format(previews[i].rounds)+' نوبت':featured?' · ۹۰ دقیقه':''}</small>
      {previews?.[i] && <small>شروع با {previews[i].first}</small>}
    </Link>)}
  </div>;
}
