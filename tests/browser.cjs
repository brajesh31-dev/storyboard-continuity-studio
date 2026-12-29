const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const http=require("node:http");
const {chromium}=require("playwright");
const root=path.resolve(__dirname,"../site");
const prefix="/storyboard-continuity-studio/";
const files=fs.readdirSync(root,{recursive:true});
const known=new Set(files.filter(f=>fs.statSync(path.join(root,f)).isFile()));
const mime={".html":"text/html",".mjs":"text/javascript",".css":"text/css",
  ".svg":"image/svg+xml",".xml":"application/xml",".txt":"text/plain"};
const server=http.createServer((req,res)=>{
  const u=new URL(req.url,"http://localhost");
  let file=u.pathname===prefix?"index.html":
    u.pathname.startsWith(prefix)?u.pathname.slice(prefix.length):"";
  const ok=known.has(file);
  if(!ok) file="404.html";
  res.writeHead(ok?200:404,{"Content-Type":mime[path.extname(file)]||"text/plain"});
  res.end(fs.readFileSync(path.join(root,file)));
});
async function fit(page,width,motion) {
  const f=await page.evaluate(()=>{
    const offenders=[...document.querySelectorAll("body *")].filter(e=>{
      const r=e.getBoundingClientRect();
      return r.width>0&&r.height>0&&r.right>innerWidth+.5;
    }).slice(0,10).map(e=>({tag:e.tagName,id:e.id,
      right:Math.round(e.getBoundingClientRect().right)}));
    return {ok:document.documentElement.scrollWidth<=innerWidth,
      viewport:innerWidth,scroll:document.documentElement.scrollWidth,offenders};
  });
  assert.equal(f.ok,true,"Viewport "+width+" "+motion+" "+JSON.stringify(f));
}
async function journey(browser,url,width,motion) {
  const ctx=await browser.newContext({
    viewport:{width,height:850},hasTouch:width<=390,reducedMotion:motion
  });
  const page=await ctx.newPage(),errors=[];
  page.on("pageerror",e=>errors.push(e.message));
  for(const route of ["","work.html","method.html","studio.html","privacy.html"]) {
    assert.equal((await page.goto(url+route)).status(),200);
    assert.equal(await page.locator("main h1").count(),1);
    await fit(page,width,motion);
    for(const img of await page.locator("main img").all()){
      await img.waitFor({state:"visible"});
      assert.ok(await img.evaluate(x=>x.complete&&x.naturalWidth>0));
    }
  }
  assert.equal((await page.goto(url+"bench.html")).status(),200);
  const l=id=>page.locator("#"+id);
  const text=async(id,x)=>assert.equal(await l(id).textContent(),String(x));
  const bars=async(ids,durations)=>{
    const actual=await l("bars").locator("rect").evaluateAll(es=>es.map(e=>({
      shot:e.dataset.shot,start:Number(e.dataset.start),end:Number(e.dataset.end),
      x:Number(e.getAttribute("x")),width:Number(e.getAttribute("width")),
      fill:getComputedStyle(e).fill
    })));
    const total=durations.reduce((a,b)=>a+b,0);let t=0;
    assert.equal(actual.length,4);
    actual.forEach((a,i)=>{
      assert.equal(a.shot,ids[i]);assert.equal(a.start,t);
      assert.ok(Math.abs(a.x-(20+360*t/total))<1e-8);
      t+=durations[i];assert.equal(a.end,t);
      assert.ok(Math.abs(a.width-360*durations[i]/total)<1e-8);
      assert.notEqual(a.fill,"none");
    });
  };
  const frame=async(id,elapsed,time)=>{
    await text("active",id);await text("elapsed",elapsed);await text("time",time);
    await l("frame").waitFor({state:"visible"});
    await page.waitForFunction(id=>{
      const x=document.getElementById("frame");
      return x.complete&&x.naturalWidth>0&&x.src.endsWith("-"+id+".svg");
    },id);
    assert.ok((await l("frame").getAttribute("src")).endsWith("-"+id+".svg"));
    const total=Number(await l("total").textContent());
    assert.ok(Math.abs(Number(await l("playhead").getAttribute("x1"))-
      (20+360*Number(time)/total))<1e-8);
  };
  const ticks=async(n)=>{
    await l("scrub").focus();await page.keyboard.press("Home");
    for(let i=0;i<n;i++)await page.keyboard.press("ArrowRight");
  };
  await text("applied","dawn");await text("total",12);
  await bars(["rise","drift","turn","rest"],[3,4,2,3]);await frame("rise","0.0","0.0");
  await ticks(6);await frame("drift","0.0","3.0");
  await l("shot").selectOption("rest");await l("up").click();await l("duration").fill("8");
  await text("draft-order","rise:3s · drift:4s · rest:8s · turn:2s");
  await text("total",12);
  if(width<=390)await l("apply").tap();else await l("apply").click();
  await text("total",17);await bars(["rise","drift","rest","turn"],[3,4,8,2]);
  await ticks(14);await frame("rest","0.0","7.0");
  await l("scrub").focus();await page.keyboard.press("End");
  await frame("turn","2.0","17.0");
  await l("undo").click();await text("total",12);await frame("rest","3.0","12.0");
  await l("reset").click();await frame("rise","0.0","0.0");
  assert.equal(await l("undo").isDisabled(),true);await fit(page,width,motion);
  assert.equal((await page.goto(url+"work.html")).status(),200);
  await page.locator('a[href="bench.html?study=afterlight"]').click();
  await text("applied","afterlight");await text("total",14);
  await bars(["glow","shade","trace","fade"],[3,2,4,5]);await frame("glow","0.0","0.0");
  await l("shot").selectOption("glow");await l("down").click();
  await l("duration").fill("1");await l("apply").click();
  await text("total",12);await bars(["shade","glow","trace","fade"],[2,1,4,5]);
  await frame("shade","0.0","0.0");await fit(page,width,motion);
  assert.equal((await page.goto(url+"missing")).status(),404);
  assert.equal(await page.locator("main h1").count(),1);
  await fit(page,width,motion);assert.deepEqual(errors,[]);
  await ctx.close();
}
(async()=>{
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,
    headless:true,args:["--no-sandbox"]});
  try{
    const url="http://127.0.0.1:"+server.address().port+prefix;
    for(const width of [320,390,768,1440])
      for(const motion of ["reduce","no-preference"])await journey(browser,url,width,motion);
    console.log("Eight hosted storyboard journeys passed.");
  }finally{await browser.close();server.close();}
})().catch(e=>{console.error(e);server.close();process.exitCode=1;});
