import {decimalInput} from './platePlan';

export function mealValues(raw:string[],weight?:string){
  const values=raw.map(decimalInput);
  const valid=(n:number)=>Number.isFinite(n)&&n>=0&&n<=100000;
  if(values.length!==4||!values.every(valid))return;
  if(weight===undefined)return {nutrients:values,portion:undefined};
  const grams=decimalInput(weight);
  if(!valid(grams)||grams===0)return;
  // Both inputs have at most two decimal places. Round only the final serving.
  const nutrients=values.map(n=>Math.round(Math.round(n*100)*Math.round(grams*100)/10000)/100);
  if(nutrients.every(valid))return {nutrients,portion:{grams,per100:values}};
}
