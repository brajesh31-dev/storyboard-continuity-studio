import{SEQUENCES,initial,timeline,locate,move,edit,createHistory}from "./model.mjs";
const $=id=>document.getElementById(id);
const query=new URLSearchParams(location.search).get("study");
const history=createHistory(initial(query));
const sequence=$("sequence"),shot=$("shot"),duration=$("duration"),scrub=$("scrub");
let draft=history.current;
const ns="http://www.w3.org/2000/svg";
function node(tag,attrs){
  const e=document.createElementNS(ns,tag);
  for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));
  return e;
}
function options(selected){
  shot.replaceChildren();
  for(const x of draft.shots){
    const o=document.createElement("option");o.value=x.id;o.textContent=x.id;
    shot.append(o);
  }
  shot.value=draft.shots.some(x=>x.id===selected)?selected:draft.shots[0].id;
  const index=draft.shots.findIndex(x=>x.id===shot.value);
  duration.value=String(draft.shots[index].duration);
  $("up").disabled=index===0;$("down").disabled=index===draft.shots.length-1;
}
function paintDraft(){
  $("draft-order").textContent=draft.shots.map(x=>x.id+":"+x.duration+"s").join(" · ");
  $("draft-status").textContent=JSON.stringify(draft)===JSON.stringify(history.current)?
    "Applied settings":"Draft differs from applied settings";
}
function showTime(){
  const m=timeline(history.current),p=locate(m,scrub.value);
  $("playhead").setAttribute("x1",String(20+360*p.time/m.total));
  $("playhead").setAttribute("x2",String(20+360*p.time/m.total));
  $("time").textContent=p.time.toFixed(1);
  $("active").textContent=p.id;$("elapsed").textContent=p.elapsed.toFixed(1);
  $("shot-duration").textContent=String(p.duration);
  const img=$("frame");img.src="art/"+m.state.sequence+"-"+p.id+".svg";
  img.alt="Original geometric storyboard frame "+p.id;
}
function paint(){
  const m=timeline(history.current),bars=$("bars"),rows=$("rows");
  bars.replaceChildren();rows.replaceChildren();
  m.rows.forEach((r,i)=>{
    const x=20+360*r.start/m.total,w=360*r.duration/m.total;
    bars.append(node("rect",{x,y:25,width:w,height:50,"data-shot":r.id,
      "data-start":r.start,"data-end":r.end,class:"bar-"+i}));
    const tr=document.createElement("tr");
    for(const v of [r.id,r.start,r.end,r.duration]){
      const td=document.createElement("td");td.textContent=String(v);tr.append(td);
    }
    rows.append(tr);
  });
  $("applied").textContent=m.state.sequence;$("total").textContent=String(m.total);
  scrub.max=String(m.total);scrub.value=String(Math.min(Number(scrub.value),m.total));
  $("undo").disabled=!history.canUndo;showTime();
}
function sync(resetTime=false){
  draft=history.current;sequence.value=draft.sequence;options(shot.value);
  if(resetTime)scrub.value="0";paintDraft();paint();
}
sequence.addEventListener("change",()=>{draft=initial(sequence.value);options("");paintDraft();});
shot.addEventListener("change",()=>options(shot.value));
duration.addEventListener("input",()=>{
  draft=edit(draft,shot.value,duration.value);paintDraft();
});
$("up").addEventListener("click",()=>{
  const id=shot.value;draft=move(draft,id,-1);options(id);paintDraft();
});
$("down").addEventListener("click",()=>{
  const id=shot.value;draft=move(draft,id,1);options(id);paintDraft();
});
$("apply").addEventListener("click",()=>{history.apply(draft);sync();});
$("undo").addEventListener("click",()=>{history.undo();sync();});
$("reset").addEventListener("click",()=>{history.reset();sync(true);});
scrub.addEventListener("input",showTime);sync(true);
