'use strict';
// No app startup. Evaluate the exact functions from a patched checkout, using a manual clock.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const live = path.resolve(process.argv[2] || '.', 'ai/SeasonRecapAI/live');
const read = file => fs.readFileSync(path.join(live, file), 'utf8').replace(/\r\n/g, '\n');
const app = read('app.js'), mod = read('mod-fanchat.js');
for (const s of [app,mod]) new vm.Script(s);
const memo = new Map();
function code(name, src=app) {
  const key=(src===app?'app':src===mod?'mod':'baseline')+':'+name;
  if (memo.has(key)) return memo.get(key);
  const start = src.indexOf('  function '+name+'(');
  assert.ok(start >= 0, 'missing function '+name+' (apply ovtime-v1 first)');
  let end=start;
  for(let n=0; n<400; n++) {
    end=src.indexOf('\n',end+1);
    if(end<0) break;
    if(!src.slice(src.lastIndexOf('\n',end-1),end).includes('}')) continue;
    try {
      const fn=new vm.Script('('+src.slice(start,end)+'\n)',{filename:name+'.js'});
      memo.set(key,fn); return fn;
    } catch(e) { if (!(e instanceof SyntaxError)) throw e; }
  }
  throw Error('could not extract '+name);
}
const noop=()=>{}, no=()=>false, yes=()=>true;
const flags={h:1,o:0,p:1,r:0,t:'00:00'};
const overview={h:0,o:1,p:0,r:0,t:'05:00'};
const stop={h:0,o:0,p:0,r:0,t:'05:00'};
const room='2026-12-16|A|B';
function setup(kind='chat',when='3d') {
  let now=100000, seq=0, fans='', strip='', pp=false;
  const posts=[], sent=[], data={}, m={date:'2026-12-16',home:'A',away:'B',time:'00:00',
    period:'FirstHalf',live:true,done:false,highlight:'False',overview:'False',playing:'False'};
  const d={club:'A',liveMatch:{match:m}}, state={data:d,lastOk:now,ovSeen:now};
  const style={getPropertyValue:()=>'',setProperty:noop}, classes={add:noop,remove:noop,toggle:noop};
  const el=()=>({style,children:[],classList:classes,offsetHeight:100,offsetWidth:240,innerHTML:'',
    addEventListener:noop,querySelector:no,appendChild:noop,getBoundingClientRect:()=>({width:240,height:100,left:0,top:0})});
  const dom={ovRoot:el(),ovHead:el(),ovStrip:el(),ovChat:el(),ovFan:el()};
  const YG={state,mods:{pptab:{ovTick:(_,show)=>{pp=show;}}},saveJson:(k,v)=>{data[k]=v; return true;}};
  const cfg={when,on:true,cap:true,strip:true,dir:'up',style:'panel',capStyle:'pin'};
  const ctx=vm.createContext({
    state, Date:{now:()=>now}, fetch:(url,p)=>{posts.push(p.body);return Promise.resolve();},
    isOverlay:true,isCap:kind==='cap',isPP:kind==='pp',isNoteW:kind==='note',isFjW:false,
    isGoalW:false,isCK:false,isRepW:false,location:{search:'?overlay=1&'+kind+'=1'},
    document:{getElementById:yes,documentElement:el(),querySelector:no}, window:{YG}, YG,
    localStorage:{getItem:()=>null,setItem:noop},loadJson:(k,b)=>data[k]??b,
    $:k=>dom[k], hostMessage:s=>sent.push(s), ovSent:'', ovCfg:()=>cfg, ovAllows:yes,
    ovLook:()=> 'a', ovChatLines:()=>12, sh3:()=>({}), ovlRace:()=>'',ovGripHtml:()=>'',ovlNick:s=>s,
    ovFanSet:(_,h)=>{fans=h;}, ovStripSync:(_,h)=>{strip=h;}, ovStripHtml:()=> 'NUMBERS',
    stripFitCss:noop,ovFanBeat:noop,ovChatWhy:noop,esc:String,capPinHtml:()=>'<p>PIN</p>',
    cancelledGoal:no, ovGlassSync:noop,coBreak:no,coachMatchTick:no,spoilHt:no,ovOneOn:no,capPinHost:yes,
    capAlive:no,capOffX:no,ppOn:yes,ppAside:no,ppMerge:()=> 'off',ppMergeOn:no,ifPc:no,
    gsLiveOn:yes,gsOn:yes,gsSkinOn:no,gsQuiet:no,gsTrack:no,gwOn:no,fjWinUp:no,gwUpTl:no,
    fjPre:noop,fjCheckOwner:noop,gsNoteMod:no,gs4View:no,gsZoom:()=>1,gsMax:()=>380,
    gsLiveHtml:()=> 'CARD',ovGearHtml:()=> '',ysMark:noop,gsOp:()=>100,PENDING:{},PANES:{},
    raceLive:yes,racePage:()=>({kind:'live',pages:[1],i:0}),mnMineHome:yes,spoilSc:()=>({hs:0,as:0}),
    labOn:no,modDiag:(_,e)=>{throw e;},S:state,IS_OV:true,Y:YG,LEAD:true,FEED_AT:0,
    C:{id:room,viewers:1,msgs:[{at:now}]},cfg:()=>({on:true,ov:true}),moodLabel:()=>['',''],
    roomDbg:no,alertNow:no,pxPinHtml:no,goalMeta:no,msgHtml:()=> 'REAL'
  });
  for (const name of ('fmResetView fmFlFresh fmFlStale fmFlStale0 fmViewFlags fmOverview fmKick fmBreakScreen fm2dView '+
    'fmTac fmAway fmOn3d fmPause3d fmFlTick gmBreak gmPaused mcId mcMinute mcSt gsPreko gsLive gsWinTick gsHide '+
    'ovFeedReady ovFanSteady fanOvHtml overlayTick ppTick pnTick capTick sendCaption').split(' '))
    ctx[name]=code(name).runInContext(ctx);
  ctx.feed=code('feed',mod).runInContext(ctx);
  const paint=()=>ctx.overlayTick(d);
  const feed=()=>data['yagobi.fcfeed']={id:room,at:now,rows:[{at:now,html:'REAL'}]};
  function advance(ms){ now+=ms; state.lastOk=state.ovSeen=now; }
  function tick(f, tc=false, rb=false) {
    state.fmTcAt=tc?now:0;
    if(rb)state.fmRbAt=now;
    if(f){state.fmFl={...f,n:++seq};state.fmFlN=seq;state.fmFlAt=now;}
    ctx.fmFlTick(f?0:1);
  }
  return {ctx,state,m,d,cfg,data,tick,feed,paint,advance,posts,sent,now:()=>now,
    chat:()=>fans.includes('REAL'),html:()=>fans,strip:()=>strip,pp:()=>pp,
    shown:()=>/^ov:show:/.test(sent.filter(s=>/^ov:(show|hide)/.test(s)).at(-1)||'')};
}
let passed=0;
function check(name,run) { run(); console.log('ok',++passed,'-',name); }

check('kick-off live card on the first play flag with a lagging 00:00 snapshot',()=>{
  const x=setup('note'); x.tick(stop); assert.ok(!x.shown());
  x.tick(flags); assert.ok(x.shown());
  x.m.time='00:04'; x.paint(); assert.ok(x.shown());
  x.m.time='-00:10'; x.tick({...stop,t:'-00:10'}); assert.equal(x.ctx.gsLive(x.d,x.now()),null);
  x.tick({...flags,t:'00:02'}); assert.ok(x.shown()); assert.equal(x.m.time,'-00:10');
});
check('ready chat and pin at KO, no minute or chip wait',()=>{
  const x=setup(); x.feed(); x.tick(flags);
  assert.ok(x.shown() && x.chat() && x.html().includes('PIN'));
});
for (const kind of ['chat','note','pp']) {
  check(kind+' holds over 1.8 / 2.5 / 5.653 / 7 s, returns on first confirmed frame',()=>{
    const x=setup(kind); x.feed(); x.tick(flags);
    const visible=()=>kind==='pp'?x.pp():x.shown();
    assert.ok(visible());
    for(const age of [1799,1800,2500,4000,5653,7000,7999]) {
      x.advance(age-(x.now()-100000)); x.tick(null); x.paint(); assert.ok(visible(),kind+' @'+age);
    }
    x.tick(flags); assert.ok(visible());
    assert.ok(x.posts.some(p=>p.includes('[ovstale]') && !p.includes('hid all')));
    assert.ok(!x.sent.includes('ov:hide'));
    x.tick(null,true); assert.ok(!visible());
    x.advance(5653); x.tick(null,true); x.paint(); assert.ok(!visible());
    x.tick(flags); assert.ok(visible());
  });
}
check('stopped overview stays eligible in both modes and strip still yields after >1200 ms',()=>{
  for(const mode of ['3d','match']) {
    const c=setup('chat',mode), b=setup('note',mode);
    for(const x of [c,b]) {
      x.m.time='05:00'; x.feed(); x.tick(flags); x.tick(overview);
      for(const ms of [200,1300,7000,1000]) {x.advance(ms);x.tick(overview);x.paint();assert.ok(x.shown());}
      assert.equal(x.state.fmAwN,0); assert.equal(x.ctx.fm2dView(x.now(),x.m),true);
      x.tick(null,true); assert.equal(x.shown(),false);
      x.tick(overview); assert.equal(x.shown(),true);
    }
    assert.ok(c.chat()); assert.equal(c.strip(),'');
  }
});
check('an opted-in merged PP can still own overview info; standalone 3D PP stays off',()=>{
  const x=setup('pp'); x.m.time='05:00'; x.tick(overview); assert.ok(!x.pp());
  x.ctx.ppMerge=()=> 'line'; x.paint(); assert.ok(x.pp());
  x.tick(null,true); assert.ok(!x.pp());
});
check('same n cannot invent stopped samples; a confirmed stop survives a hitch and rejects holds',()=>{
  const x=setup('chat','match'); x.m.time='05:00'; x.feed(); x.tick(flags); x.tick(stop);
  x.advance(2000); x.tick(null); assert.equal(x.state.fmAwN,1);
  x.tick(stop); assert.ok(!x.shown() && !x.chat() && !x.strip());
  x.advance(5653); x.tick(null,false,true); x.paint(); assert.ok(!x.shown());
  x.tick(overview); assert.ok(x.chat());
});
check('Space on 3D, replay and direct tc open/close without n change',()=>{
  const x=setup(); x.feed(); x.tick(flags); x.tick({...flags,p:0}); x.tick({...flags,p:0});
  assert.ok(x.chat() && x.ctx.fmPause3d(x.now()));
  x.tick(null,true); assert.ok(!x.shown());
  x.tick(null); assert.ok(x.shown());
  x.tick({...stop,r:1}); x.tick({...stop,r:1}); assert.equal(x.state.fmAwN,0);
});
check('known FM screens suppress even stale 3D, live overview, fallback chip and PP',()=>{
  for(const kind of ['chat','note','pp']) for(const period of ['HalfTime','HT','TeamTalk','DressingRoom','FullTimeTeamTalk','FullTime','Penalties','Shootout','PK','Pens','PSO','ModalDialog','Tactics']) {
    const x=setup(kind,'match'); x.m.time='05:00'; x.feed(); x.tick(flags);
    x.m.period=period; x.tick(overview); x.paint();
    assert.ok(!x.shown() && !x.pp() && !x.html() && !x.strip(),kind+' '+period);
  }
  for(const type of ['7',8]) {
    const x=setup(); x.feed(); x.tick(flags); x.m.hInc=[{type}]; x.tick(overview); x.paint(); assert.ok(!x.shown());
  }
});

check('chat first feed wakes on publication by either writer; no polling or chip dependency',()=>{
  for(const own of [true,false]){
    const x=setup(); x.cfg.strip=false; x.tick(flags);
    assert.ok(!x.shown() && x.state.ovFeedWake);
    if(own) x.ctx.feed();
    else {
      let handler;
      x.ctx.window.addEventListener=(key,h)=>{if(key==='storage')handler=h;};
      const block=app.slice(app.indexOf("  if (isOverlay) window.addEventListener('storage'",app.indexOf('  function ovFeedReady(')),app.indexOf('  function overlayTick('));
      vm.runInContext(block,x.ctx);
      x.feed(); handler({key:'unrelated',newValue:'1'}); assert.ok(!x.shown());
      handler({key:'yagobi.fcfeed',newValue:'1'});
    }
    assert.ok(x.chat() && x.shown()); assert.equal(x.state.ovFeedWake,null);
  }
});
check('bad feeds never create rows or pins; chip expires and blocked surfaces stay empty',()=>{
  const x=setup(); x.m.time='10:00'; x.tick(flags);
  const f=x.feed(); f.id='other'; x.paint(); assert.equal(x.html(),'');
  f.id=room; f.at=x.now()-20001; x.paint(); assert.equal(x.html(),'');
  f.at=x.now(); f.rows[0].at=x.now()-240000; x.paint();
  assert.ok(x.html().includes('ovf-chip') && !x.html().includes('PIN'));
  x.advance(8000); x.paint(); assert.equal(x.html(),'');
  x.feed(); x.paint(); assert.ok(x.chat());
  x.tick(null,true); x.ctx.feed(); assert.equal(x.html(),'');
  x.data['yagobi.fanchat']={ov:false}; x.tick(flags); assert.equal(x.html(),'');
  x.data['yagobi.fanchat']={on:false}; x.paint(); assert.equal(x.html(),'');
  x.data['yagobi.fanchat']={}; x.ctx.cancelledGoal=yes; x.paint(); assert.ok(!x.chat());
});
check('only soft loss gets the 2.5 s chat hold',()=>{
  const x=setup(), S=x.ctx.ovFanSteady;
  assert.ok(S(true,true,false,x.now(),x.m,{}));
  x.advance(2499);assert.ok(S(false,true,false,x.now(),x.m,{}));
  x.advance(1);assert.ok(!S(false,true,false,x.now(),x.m,{}));
  for(const why of [{away:true},{talk:true}]) {assert.ok(!S(true,true,false,x.now(),x.m,why));}
});
check('standalone caption loads asynchronously, rechecks the screen and never mutates the slow match',()=>{
  const x=setup('cap'); let complete,view;
  x.ctx.captionView=fn=>{complete=fn;};
  x.tick(flags); x.tick(null,true);
  x.ctx.PANES.captionview={capTick:d=>{view=d.liveMatch.match;x.ctx.sendCaption('ov:show:200x50');}};
  complete();assert.ok(!x.shown());
  x.tick(null);assert.ok(x.shown());assert.equal(view.playing,'True');assert.equal(view.highlight,'True');
  assert.equal(x.m.playing,'False'); assert.equal(x.m.highlight,'False');
  x.advance(5653); x.tick(null); x.paint(); assert.ok(x.shown());
  x.tick(null,true); x.ctx.sendCaption('ov:show:200x50');assert.ok(!x.shown());
  x.tick(flags); assert.ok(x.shown());
  x.state.data={};x.ctx.sendCaption('ov:show:200x50');assert.ok(!x.shown());
});
check('rb excuses the old threshold until 7 s; it cannot suppress a real tc event',()=>{
  const x=setup(); x.feed();x.tick(flags);
  x.advance(5653);x.tick(null,false,true);assert.equal(x.ctx.fmFlStale0(x.now()),false);
  x.advance(1347);x.tick(null,false,true);assert.equal(x.ctx.fmFlStale0(x.now()),true);
  assert.ok(x.shown()); x.tick(null,true,true);assert.ok(!x.shown());
});
check('observed h=1 and o=1 is overview, not a 3D strip; null o defers to the snapshot',()=>{
  const x=setup('chat','match');x.m.time='38:14';x.m.overview='True';x.feed();
  x.tick({...flags,o:1,t:'38:14'}); x.advance(1201);x.paint();
  assert.ok(x.chat() && !x.strip());
  for(let i=0;i<3;i++)x.tick({...stop,o:null});
  assert.ok(x.chat() && !x.ctx.fmAway(x.now()));
});
check('a lagging 45:00 read does not invent HT after 4 s of a playing hitch',()=>{
  for(const kind of ['chat','note','pp']){
    const x=setup(kind);x.m.time='45:00';x.feed();x.tick({...flags,t:'45:07'});
    x.advance(5653);x.tick(null);x.paint();
    assert.ok(kind==='pp'?x.pp():x.shown(),kind);
    x.m.period='HalfTime';x.paint();assert.ok(!x.pp()&&!x.shown());
  }
});
check('normal version contact differs from loss of contact, and fixture reset drops old grace',()=>{
  const x=setup();x.feed();x.tick(flags);assert.ok(x.chat());
  x.state.ovSeen=x.state.lastOk=x.now()-8001;x.paint();assert.ok(!x.shown());
  x.ctx.fmResetView();assert.equal(x.state.fmFl,null);assert.equal(x.state.fmFlN,null);
  assert.equal(x.state.fanSt,null);assert.equal(x.state.fmAwN,0);assert.equal(x.state.ov3dAt,0);
});
check('when only slow data advances, fall back and wake on the next identical 3D flags',()=>{
  const x=setup('note');x.m.time='15:00';x.feed();x.tick(flags);assert.ok(x.shown());
  x.advance(8100);x.m.time='15:03';x.tick(null);x.paint();
  assert.equal(x.ctx.fmViewFlags(x.now()),null);assert.ok(!x.shown());
  x.tick(flags);assert.ok(x.shown());
});
check('turning auto-arrangement off preserves host messages',()=>{
  const x=setup(), raw=[], ctx=x.ctx;
  ctx.localStorage.getItem=k=>k==='yagobi.autoarr'?'0':null;
  ctx.window.chrome={webview:{postMessage:m=>raw.push(m)}};
  ctx.OVR={vis:0}; ctx.OVW=null; ctx.setInterval=()=>1;ctx.ovFitLearn=noop; ctx.OVK={x:1,y:1};
  for(const name of ['aaOn','ovArrangeMsg','ovFitMsg','ovrNote','hostMessage'])ctx[name]=code(name).runInContext(ctx);
  const messages=['overlay:on:br','pnote:on:tl','ov:show:200x50','ov:hide','caption:off'];
  for(const m of messages)ctx.hostMessage(m);
  assert.deepEqual(raw,messages);
});
check('while tactics are open, goal window still tracks both scores but sends no show',()=>{
  const x=setup();let tracked=0;
  Object.assign(x.ctx,{isGoalW:true,gwTick:code('gwTick').runInContext(x.ctx),fjCardOn:no,gwIncKeys:()=>[],
    fjCounts:()=>({}),gsTrack:()=>{tracked++;},spoilSc:()=>({hs:0,as:1})});
  x.tick(flags,true);
  assert.equal(tracked,1);assert.equal(x.state.gw.id,room);assert.equal(x.state.gwSent,'ov:hide');
  assert.ok(!x.shown());
});
check('the fit timer cannot undo a hide',()=>{
  const x=setup();const c=x.ctx;
  Object.assign(c,{OVR:{vis:0},OVK:{x:1,y:1},OVW:{w:200,h:100,at:1,pw:200,ph:100},ovFitLearn:code('ovFitLearn').runInContext(c)});
  c.window.innerWidth=150;c.window.innerHeight=80;
  c.ovFitLearn();assert.equal(x.sent.length,0);
  c.OVR.vis=1;c.ovFitLearn();assert.ok(x.shown());
});
if(process.argv[3]) {
  const base=fs.readFileSync(path.join(process.argv[3],'ai/SeasonRecapAI/live/app.js'),'utf8').replace(/\r\n/g,'\n');
  function original(x) {
    for(const name of ('fmFlTick fmAway fmFlStale fmFlStale0 fmTac fmPause3d fmOn3d fm2dView gsLive gsWinTick '+
      'gmBreak gmPaused overlayTick ovFanSteady ovArrangeMsg').split(' ')) x.ctx[name]=code(name,base).runInContext(x.ctx);
    return x;
  }
  check('baseline reproduces the 00:02 board gap, then shows the same card at 00:10',()=>{
    const b=original(setup('note')); b.m.time='00:02';b.tick({...flags,t:'00:02'});assert.ok(!b.shown());
    b.m.time='00:10';b.paint();assert.ok(b.shown());
  });
  check('baseline reproduces the common stale gate on a fresh connection, without any host-off message',()=>{
    const c=original(setup('chat','match')), b=original(setup('note','match'));
    for(const x of [c,b]) {
      x.m.time='20:18';x.feed();x.tick(flags);assert.ok(x.shown());
      x.advance(1800);x.tick(null);assert.equal(x.ctx.fmAway(x.now()),true);
      x.advance(3853);x.tick(null);x.paint();assert.ok(!x.shown());assert.ok(!x.sent.includes('overlay:off'));
      x.tick(flags);assert.ok(x.shown());
    }
  });
  check('baseline drops live info on sustained overview and loses messages with auto-arrangement off',()=>{
    const b=original(setup('note','match'));b.m.time='38:14';b.tick({...flags,o:1,t:'38:14'});
    assert.ok(b.shown());b.advance(1201);b.paint();assert.ok(!b.shown());
    b.ctx.aaOn=no;assert.equal(b.ctx.ovArrangeMsg('ov:show:200x50'),undefined);
  });
}
console.log(passed+' cases passed. No FM, host, browser, network or real timers.');
