import {test,expect} from 'vitest';
import {starter} from '../../src/features/training/routine';
import {sessionDay,alternative,adjust} from '../../src/features/training/substitutions';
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

test('paired rounds stay aligned and rest belongs to one exercise only',()=>{
  const day=starter.training.days[0];
  const changes=adjust(day,adjust(day,{},5,'sets',2),6,'rest',30);
  const revised=sessionDay(day,[5],changes);
  expect(revised.exercises.slice(5,7).map(e=>[e.sets,e.rest])).toEqual([[2,15],[2,30]]);
  expect(trainingTasks(revised).filter(t=>t.exercise.group).map(t=>t.exercise.group)).toEqual(['A1','A2','A1','A2']);
  expect(day.exercises[6].rest).toBe(75);
  expect(adjust(day,changes,5,'sets',0)).toBe(changes);
  expect(adjust(day,changes,5,'rest',601)).toBe(changes);
});
