import {test,expect} from 'vitest';
import {starter} from '../../src/features/training/routine';
import {sessionDay,alternative} from '../../src/features/training/substitutions';
import {trainingTasks} from '../../src/features/training/trainingModel';
import {findArt} from '../../src/features/training/atlas';

test('equipment alternatives preserve rounds and leave the template untouched',()=>{
  const snapshot=structuredClone(starter);
  let count=0;
  for(const day of starter.training.days){
    const changed=sessionDay(day,day.exercises.map((_,i)=>i));
    expect(trainingTasks(changed).map(t=>t.round)).toEqual(trainingTasks(day).map(t=>t.round));
    changed.exercises.forEach((item,i)=>{
      const source=day.exercises[i];
      if(source.label==='Leg extension'){expect(item).toEqual(source);return;}
      expect(item.label).not.toBe(source.label);
      expect(findArt(item.label)).toBeTruthy();
      expect(item).toMatchObject({sets:source.sets,unit:source.unit,rest:source.rest});
      count++;
    });
  }
  expect(count).toBe(25);
  expect(starter).toEqual(snapshot);
  expect(alternative({...starter.training.days[0].exercises[0],label:'unknown'})).toBeUndefined();
});
