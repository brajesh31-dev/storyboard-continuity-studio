import assert from "node:assert/strict";
import{test}from "node:test";
import{SEQUENCES,initial,timeline,locate,move,edit,normalize,createHistory}from "../site/model.mjs";
function perms(a){
  if(a.length===0)return [[]];
  return a.flatMap((v,i)=>perms(a.filter((_,j)=>j!==i)).map(p=>[v,...p]));
}
// Independent oracle expands each half-second tick into an ordered token.
function oracle(shots){
  return shots.flatMap(s=>Array.from({length:s.duration*2},(_,i)=>
    ({id:s.id,elapsed:i/2,duration:s.duration})));
}
test("all sequence orders and every single bounded duration edit",()=>{
  for(const name of Object.keys(SEQUENCES)){
    for(const order of perms(initial(name).shots)){
      for(let i=0;i<4;i++)for(let duration=1;duration<=8;duration++){
        const shots=order.map((v,j)=>j===i?{...v,duration}:{...v});
        const m=timeline({sequence:name,shots}),flat=oracle(shots);
        assert.equal(m.total,flat.length/2);
        m.rows.forEach((r,j)=>{
          assert.equal(r.start,flat.findIndex(x=>x.id===r.id)/2);
          assert.equal(r.end,r.start+shots[j].duration);
        });
        flat.forEach((x,i)=>assert.deepEqual(locate(m,i/2),{...x,time:i/2}));
        const last=shots.at(-1);
        assert.deepEqual(locate(m,m.total),{id:last.id,time:m.total,
          elapsed:last.duration,duration:last.duration});
      }
    }
  }
});
test("normalized state, boundary handling and history",()=>{
  const base=initial(),m=timeline(base);
  assert.equal(locate(m,3).id,"drift");assert.equal(locate(m,3).elapsed,0);
  assert.equal(locate(m,100).id,"rest");assert.equal(locate(m,-5).id,"rise");
  const h=createHistory(),next=edit(move(base,"rest",-1),"rest",8);
  assert.equal(h.apply(base),false);assert.equal(h.apply(next),true);
  assert.equal(h.undo(),true);assert.deepEqual(h.current,base);
  const invalid=normalize({sequence:"dawn",shots:[{id:"turn",duration:99},
    {id:"turn",duration:2},{id:"bad",duration:1}]});
  assert.deepEqual(invalid.shots.map(x=>x.id),["turn","rise","drift","rest"]);
  assert.equal(invalid.shots[0].duration,8);
  h.apply(next);h.reset();assert.equal(h.canUndo,false);
});
