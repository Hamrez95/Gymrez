export const plateSizes=[25,20,15,10,5,2.5,1.25];

export function decimalInput(raw:string){
  const value=raw.trim().replace(/[۰-۹٠-٩]/g,d=>String(d.charCodeAt(0)%16)).replace('٫','.');
  return /^\d+(?:\.\d{1,2})?$/.test(value)?Number(value):NaN;
}

// One unit is one pair of 1.25 kg plates. Store the shortest arrangement
// for each reachable total. Descending iteration uses each pair only once.
export function platePlan(total:number,bar:number,counts:(number|undefined)[]=[]){
  if(!Number.isFinite(total+bar)||bar<=0||total<bar||total>1000)return;
  const limit=Math.floor((100000-Math.round(bar*100))/250);
  const target=(Math.round(total*100)-Math.round(bar*100))/250;
  const best:(number[]|undefined)[]=Array(limit+1);
  best[0]=[];
  for(const [index,size] of plateSizes.entries()){
    const step=size/1.25;
    const available=counts[index]??Math.floor(limit/step);
    if(!Number.isInteger(available)||available<0)return;
    if(available>=Math.floor(limit/step)){
      for(let i=step;i<=limit;i++){
        const prev=best[i-step];
        if(prev&&prev.length+1<(best[i]?.length??Infinity))best[i]=[...prev,size];
      }
      continue;
    }
    for(let pair=0;pair<Math.min(available,Math.floor(limit/step));pair++){
      for(let i=limit;i>=step;i--){
        const prev=best[i-step];
        if(prev&&prev.length+1<(best[i]?.length??Infinity))best[i]=[...prev,size];
      }
    }
  }
  let lower:number|undefined,higher:number|undefined;
  for(let i=0;i<=limit;i++){
    if(!best[i])continue;
    const weight=(Math.round(bar*100)+250*i)/100;
    if(i<target)lower=weight;
    if(i>target){higher=weight;break;}
  }
  return {exact:best[target],lower,higher};
}
