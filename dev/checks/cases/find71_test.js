'use strict';
// Node only. Simulate independent lazy script callbacks and key events in the dialog.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs'),path=require('node:path');
const data=require('../../livetest/live_desk8_bfd.json');
for(const root of ['ai/SeasonRecapAI','basic/SeasonRecap']){
  const noop=()=>{}, calls=[], queue={}, timers=new Set(), win={};
  let active,ov;
  function node(tag){
    return {tagName:tag.toUpperCase(),setAttribute:noop,querySelector:noop,append:noop,before:noop,closest:()=>null,
      addEventListener(type,fn){this[type]=fn;},
      focus(){active=this;},remove(){this.isConnected=false;input.isConnected=false;}};
  }
  const input=node('input'),last=node('button'),origin=node('button');
  origin.isConnected=true;
  const document={
    addEventListener:noop,querySelectorAll:()=>[],getElementById:()=>({}),activeElement:origin,
    body:{classList:{contains:()=>true},appendChild(el){ov=el;ov.isConnected=input.isConnected=true;}},
    createElement(tag){
      if(tag!=='div' || ov?.isConnected)return node(tag);
      ov=node('div');ov.contains=()=>true;
      ov.querySelector=k=>k==='input'?input:node('div');
      ov.querySelectorAll=()=>[last];return ov;
    }
  };
  const rooms={season:'시즌 데이터',rec:'결산·커리어',team:'팀'}, order={season:['lab'],rec:['lobby'],team:['nsp']};
  const title=k=>({lab:'데이터 랩',lobby:'기록 홈',nsp:'보강 계획'})[k];
  const YG={state:{data},esc:String,esCss:noop,navGo:k=>calls.push(k),loadMod:(k,ok,fail)=>{queue[k]={ok,fail};},
    mods:{rooms:{ROOMS:[{n:'이적시장',tabs:[['nsp','보강 계획']]}],on:()=>true,
      bridge:{has:()=>true,strip:a=>a,label:t=>t[1]}},
      yg5:{rooms,order,title,route:()=>({}),go:()=>false,beforeLeague:()=>false}}};
  const ctx=vm.createContext({document,window:{YG,addEventListener:(event,fn)=>win[event]=fn},setTimeout:fn=>(timers.add(fn),fn),clearTimeout:fn=>timers.delete(fn)});
  const load=k=>vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../../..',root,'live','mod-'+k+'.js'),'utf8'),ctx);
  const key=(target,k,shiftKey=false)=>({target,key:k,shiftKey,preventDefault:noop,stopPropagation:noop});
  load('find');YG.find.open('5.1');input.keydown(key(input,'Enter'));
  load('findrooms');queue.findrooms.ok();load('matchlinks');queue.matchlinks.ok();
  assert.deepEqual(calls,[]);
  load('fxfind');queue.fxfind.ok();assert.deepEqual(calls,['matches']);assert.equal(timers.size,0);
  const hit=q=>YG.find._search(q)[0];
  for(const [q,id] of [['ㅅㅈㄷㅇㅌ','lab'],['ㄱㅅㅋㄹㅇ','lobby'],['다음 시즌 준비','nsp']])assert.equal(hit(q).id,id,q);
  assert.equal(hit('ㅇㄱ').g,'경기');
  assert.equal(YG.find._search('ㅇㄱ').findIndex(x=>x.g==='상대 전적'),2);
  YG.find.open('');queue.findrooms.fail();
  let stopped=false;
  win.keydown({...key(last,'6'),stopPropagation:()=>stopped=true});assert.ok(stopped);
  ov.keydown(key(input,'Tab',true));assert.equal(active,last);
  ov.keydown(key(last,'Tab'));assert.equal(active,input);
  ov.keydown(key(last,'Escape'));assert.equal(active,origin);assert.equal(input.isConnected,false);
  YG.find.open('');assert.equal(timers.size,1);[...timers][0]();assert.equal(timers.size,0);
  YG.find.close();
  const club=YG.find._search('위건').find(x=>x.g==='상대 전적');
  YG.state.data={...data,career:'changed'};
  YG.toast=(_,msg)=>calls.push(msg);club.go();assert.match(calls.at(-1),/바뀌었어요/);
  YG.state.data={squad:[{name:'이름',rating:'oops'}]};
  assert.doesNotMatch(hit('이름').s,/NaN/);
}
console.log('find71 ok');
