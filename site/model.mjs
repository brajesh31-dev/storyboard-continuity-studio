const freeze=a=>Object.freeze(a.map(x=>Object.freeze(x)));
export const SEQUENCES=Object.freeze({
  dawn:freeze([["rise",3],["drift",4],["turn",2],["rest",3]]),
  crossing:freeze([["gate",2],["approach",3],["cross",5],["leave",2]]),
  orbit:freeze([["mark",4],["arc",3],["pulse",2],["return",4]]),
  afterlight:freeze([["glow",3],["shade",2],["trace",4],["fade",5]])
});
export function initial(sequence="dawn"){
  const name=Object.hasOwn(SEQUENCES,sequence)?sequence:"dawn";
  return {sequence:name,shots:SEQUENCES[name].map(([id,duration])=>({id,duration}))};
}
function bound(n,min,max,fallback){
  const x=Number(n);
  return Number.isFinite(x)?Math.max(min,Math.min(max,Math.round(x))):fallback;
}
export function normalize(s){
  const base=initial(s.sequence),allowed=new Map(base.shots.map(x=>[x.id,x.duration]));
  const seen=new Set(),shots=[];
  for(const shot of Array.isArray(s.shots)?s.shots:[]){
    if(!shot||!allowed.has(shot.id)||seen.has(shot.id))continue;
    seen.add(shot.id);
    shots.push({id:shot.id,duration:bound(shot.duration,1,8,allowed.get(shot.id))});
  }
  for(const shot of base.shots)if(!seen.has(shot.id))shots.push({...shot});
  return {sequence:base.sequence,shots};
}
export function timeline(state){
  const s=normalize(state);let total=0;
  const rows=s.shots.map(shot=>{
    const start=total;total+=shot.duration;return {...shot,start,end:total};
  });
  return {state:s,rows,total};
}
export function locate(model,time){
  const n=Number(time),t=Number.isFinite(n)?Math.max(0,Math.min(model.total,n)):0;
  const row=model.rows.find(r=>t<r.end)||model.rows.at(-1);
  return {id:row.id,time:t,elapsed:t-row.start,duration:row.duration};
}
export function move(state,id,delta){
  const s=normalize(state),i=s.shots.findIndex(x=>x.id===id),j=i+delta;
  if(i>=0&&j>=0&&j<s.shots.length&&Math.abs(delta)===1){
    [s.shots[i],s.shots[j]]=[s.shots[j],s.shots[i]];
  }
  return s;
}
export function edit(state,id,duration){
  const s=normalize(state);
  const shot=s.shots.find(x=>x.id===id);
  if(shot)shot.duration=bound(duration,1,8,shot.duration);
  return s;
}
export function createHistory(base=initial()){
  let current=normalize(base),past=[];
  return{
    get current(){return normalize(current);},
    get canUndo(){return past.length>0;},
    apply(next){
      next=normalize(next);
      if(JSON.stringify(next)===JSON.stringify(current))return false;
      past=[...past,current].slice(-30);current=next;return true;
    },
    undo(){if(!past.length)return false;current=past.pop();return true;},
    reset(){past=[];current=initial();}
  };
}
