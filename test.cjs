const {test}=require("node:test"),assert=require("node:assert/strict")
const vm=require("node:vm")
const script=require("node:fs").readFileSync(__dirname+"/index.html","utf8").split("<script>")[1].split("</script>")[0]
test("timing windows include their final millisecond on either side",()=>{
 for(const [error,points] of [[70,100],[71,60],[160,60],[161,0]]){
  for(const sign of [-1,1]){
   const {ctx,advance,read}=booth()
   ctx.play()
   const first=read("notes[0]")
   advance(first.at+sign*error);ctx.hit(first.lane)
   assert.equal(read("score"),points)
  }
 }
})
test("wrong taps lose 80 but scores never become negative",()=>{
 const {ctx,advance,read}=booth()
 ctx.play();advance(1800);ctx.hit(0);ctx.hit(1)
 assert.equal(read("score"),20)
 ctx.hit(1);ctx.hit(1);assert.equal(read("score"),0)
})
test("ties prefer pair count, then the earlier round",()=>{
 const {read}=booth()
 read("score=300;pairs=0;completeRound();pairs=1;completeRound();completeRound()")
 assert.equal(read("board.top.map(item=>item.id).join(',')"),"2,3,1")
})
test("a failed write keeps completed rounds in this tab",()=>{
 const {ctx,advance,read}=booth()
 ctx.localStorage.setItem=()=>{throw Error("full")}
 ctx.play();advance(30000);ctx.play();advance(30000)
 assert.equal(read("permanent"),false)
 assert.equal(read("board.round"),2)
})
test("returning from the scoreboard allows a fresh round",()=>{
 const {ctx,events,frames}=booth({wall:true})
 ctx.play();assert.equal(frames.size,0)
 ctx.location.hash="";events.hashchange()
 ctx.play();assert.equal(frames.size,1)
})
function booth({blocked=false,storage=new Map(),wall=false}={}){
 let time=0,seq=0
 const frames=new Map(),nodes={},events={}
 function node(){return {children:[],classList:{add(){},remove(){},toggle(){}},style:{},
  replaceChildren(){this.children=[]},append(x){this.children.push(x)}}}
 const find=k=>nodes[k]??=node()
 Object.assign(find("canvas"),{clientWidth:640,clientHeight:360,getContext:()=>new Proxy({},{get:()=>()=>{}})})
 const ctx={document:{querySelector:find,querySelectorAll:()=>Array.from({length:4},node),body:node(),createElement:node},
  location:{hash:wall?"#scores":""},devicePixelRatio:1,performance:{now:()=>time},
  addEventListener:(key,fn)=>events[key]=fn,setInterval(){},cancelAnimationFrame:id=>frames.delete(id),
  requestAnimationFrame:fn=>{frames.set(++seq,fn);return seq},
  localStorage:{getItem(k){if(blocked)throw Error();return storage.get(k)},setItem(k,v){storage.set(k,v)}}}
 vm.runInNewContext(script,ctx)
 function advance(ms){time+=ms;const jobs=[...frames.values()];frames.clear();jobs.forEach(f=>f())}
 return {ctx,advance,find,events,frames,read:code=>vm.runInNewContext(code,ctx)}
}
test("every note and pair, then rematch and reset",()=>{
 const {ctx,advance,find,read}=booth()
 ctx.play()
 let t=0
 for(const {at,lane} of read("notes")){advance(at-t);t=at;ctx.hit(lane)}
 advance(30000-t)
 assert.equal(find("output").value,"8300");assert.equal(read("board.top[0].pairs"),24)
 ctx.play();ctx.reset();advance(30001)
 assert.equal(read("board.round"),1);assert.equal(find("output").value,"0000")
})
test("100 successive games leave one bounded leaderboard and no stale frames",()=>{
 const {ctx,advance,frames,read}=booth()
 for(let i=0;i<100;i++){
  ctx.play();ctx.play();assert.equal(frames.size,1)
  if(i%2===0){advance(1800);ctx.hit(0);ctx.hit(2)}
  advance(30000);assert.equal(frames.size,0)
 }
 assert.equal(read("board.round"),100);assert.equal(read("board.top.length"),5)
 assert.equal(read("board.top.map(x=>x.id).join(',')"),"1,3,5,7,9")
})
test("storage unavailable, corrupt or from another day",()=>{
 const {ctx,advance,find,read}=booth({blocked:true})
 ctx.play();advance(30000);ctx.play();advance(30000)
 assert.equal(read("board.round"),2);assert.match(find("#storage").textContent,/only in this tab/)
 assert.equal(ctx.cleanBoard("bad").round,0)
 assert.equal(ctx.cleanBoard('{"day":"yesterday","round":8,"top":[]}').round,0)
})
test("wall receives a score without starting a game",()=>{
 const storage=new Map(),p=booth({storage}),wall=booth({wall:true,storage})
 p.ctx.play();p.advance(30000);wall.events.storage({key:"signal-duet-board-v1"})
 assert.equal(wall.find("#leaders").children.length,1)
 wall.ctx.play();assert.equal(wall.frames.size,0)
})
test("holding a key cannot earn or subtract points repeatedly",()=>{
 const {ctx,advance,read}=booth()
 ctx.play();advance(1800);ctx.onkeydown({key:"a"});ctx.onkeydown({key:"a",repeat:true});ctx.onkeydown({key:"a"})
 assert.equal(read("score"),100);ctx.onblur();assert.equal(read("held.size"),0)
})
test("Space respects focused controls and R discards a round without posting a score",()=>{
 const {ctx,frames,read}=booth()
 let handled=false
 const space={key:" ",target:{closest:()=>true},preventDefault:()=>handled=true}
 ctx.onkeydown(space);assert.equal(handled,false);assert.equal(frames.size,0)
 ctx.onkeydown({...space,target:{closest:()=>false}});assert.equal(handled,true);assert.equal(frames.size,1)
 ctx.onkeydown({key:"r"});assert.equal(frames.size,0);assert.equal(read("board.round"),0)
})
test("a held key cannot cross a rematch and both players see their points and rank",()=>{
 const {ctx,advance,find,read}=booth()
 ctx.play();advance(1800);ctx.onkeydown({key:"a"});ctx.hit(2);advance(28200)
 assert.match(find("#result1").textContent,/100 hit points/)
 assert.match(find("#result2").textContent,/100 hit points/)
 assert.match(find("#rank").textContent,/#1 .*bonus \+50 .*Team 250/)
 assert.equal(find("#finish").hidden,false);ctx.play()
 assert.equal(find("#finish").hidden,true);advance(1800)
 ctx.onkeydown({key:"a",repeat:true});ctx.onkeydown({key:"a"})
 assert.equal(read("score"),0);assert.equal(read("board.round"),1)
 ctx.onkeyup({key:"a"});ctx.onkeydown({key:"a"});assert.equal(read("score"),100)
})
test("blur cancels scoring and a hidden game cannot post an unfinished round",()=>{
 const {ctx,advance,read,find,frames,events}=booth()
 ctx.play();advance(1800);ctx.hit(0);ctx.onblur();ctx.hit(2);advance(35000)
 assert.equal(read("board.round"),0);assert.equal(frames.size,0);assert.equal(read("score"),0)
 assert.match(find("#msg").textContent,/No score saved/)
 ctx.play();ctx.document.hidden=true;events.visibilitychange();advance(31000)
 assert.equal(read("board.top.length"),0)
})
test("all four monochrome lane symbols differ and match the touch controls",()=>{
 const cues=booth().read("laneCues")
 assert.equal(new Set(cues.map(t=>t[0])).size,4)
 const page=require("node:fs").readFileSync(__dirname+"/index.html","utf8")
 for(const cue of cues)assert.ok(page.includes("<button>"+cue+"</button>"))
})
test("daily export counts one cancelled run once, even after two focus events",()=>{
 const {ctx,events,advance}=booth()
 ctx.play();ctx.onblur();ctx.document.hidden=true;events.visibilitychange();ctx.document.hidden=false
 for(let n=0;n<2;n++){ctx.play();advance(30000)}
 const text=ctx.rankings()
 assert.match(text,/Completed rounds · 2\nCancelled rounds excluded · 1/)
 assert.equal((text.match(/Duo /g)||[]).length,2)
 assert.ok(text.includes(ctx.dayId()));assert.match(text,/70 ms.*160 ms.*50 per pair/)
})
