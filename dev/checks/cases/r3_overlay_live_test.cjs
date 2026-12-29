// node dev/checks/cases/r3_overlay_live_test.cjs <live dir>
// Current match calculations and record placement. The old ov3, ov6 and pm windows are separate contracts.
'use strict';
const assert = require('node:assert/strict');
const {fixture} = require('./ovm_test.js');
const {withCase} = require('./r2_mock.cjs');

async function positions() {
  const x = await fixture({cfg:{on:true,pieces:{board:{on:true},info:{on:false},pp:{on:false}}}});
  for (const piece of ['info','pp']) {
    for (const to of ['solo','off','chat']) {
      x.click('rec',piece,to);
      await x.advance();
      const selected = [...x.html().matchAll(/data-ovkrec="(\w+)" data-v="(\w+)" class="on" aria-pressed="true"/g)]
        .filter(m => m[1]===piece).map(m => m[2]);
      assert.deepEqual(selected,[to]);
      assert.equal(x.cfg().pieces[piece].on,to==='solo');
      assert.equal(x.cfg().pieces.board.on,true);
      const chat=JSON.parse(x.storage.get('yagobi.fanchat'));
      assert.equal(chat[piece==='pp'?'pp':'rec'],to==='chat');
    }
  }
  console.log('PASS placement · 경기 기록, 선수 기록 × 따로, 끄기, 채팅 위');
}

withCase(process.argv[2],async ({context,url})=>{
  const ctx=await context({viewport:{width:1920,height:1080}}), pg=await ctx.newPage(), errs=[];
  pg.on('pageerror',e=>errs.push(e.message));
  await pg.addInitScript(()=>{
    localStorage.setItem('yagobi.whatsnew','9.9.9');
    localStorage.setItem('yagobi.v6.tour','1');
  });
  await pg.goto(url+'/');
  await pg.waitForFunction(()=>window.YG?.ov3 && YG.state.data);
  const r=await pg.evaluate(()=>{
    const O=YG.ov3;
    const team=bits=>bits.map((Position,i)=>({name:'태양'+i,x:{Position}}));
    const a=team([1,4,16,16,8,256,1024,1024,512,16384,16384]);
    const b=team([1,4,16,16,8,128,128,2048,8192,4096,16384]);
    const c=team([1,4,16,16,8,1024,1024,2048,4096,16384,16384]);
    const shape=[O.shapeOf(a)?.s,O.shapeOf(b)?.s,O.shapeOf(a.slice(0,10)),O.shapeOf(a.map((p,i)=>i===5?{}:p))];
    const match={live:true,home:'해솔',away:'노을빛',mineHome:false,time:'71:10',hs:1,as:2,
      hMen:a.slice(),aMen:b.slice(),hInc:[],aInc:[],hStats:{},aStats:{}};
    const d={club:'노을빛',liveMatch:{match}};
    const first=O.gxTrack(d);
    match.hMen[3]={...a[3],red:true};
    const theirs=O.gxTrack(d);
    match.aMen[6]={...b[6],red:true};
    const ours=O.gxTrack(d);
    const tags=['subtime','tired:Kim','protect','chase2','red-them','oppshape:4-2-4','pinned','corner','wood'].map(O.cat);
    const gs={season:'2027/28',squad:[{name:'Day Spring',goals:8}]};
    const m={comp:'가온 리그',date:'2027-10-20',home:'여울',away:'하늘'};
    const goals=[O.gwCtx(gs,m,true,'Day Spring','Sun Fall',1),O.gwCtx(gs,m,true,'Day Spring','Day Spring',2)];
    const gist=['요약하자면, 운영진은 당신이 일을 매우 잘하고 있다고 생각합니다.',
      '운영진은 당신이 일을 잘하고 있지 않다고 생각합니다.','운영진은 당신의 일자리가 위태롭다고 느끼고 있습니다.'].map(YG.boardGist);
    const real=Date.now, start=real(), tips=[];
    let offset=0;
    try {
      Date.now=()=>start+offset;
      for(let i=0;i<4;i++){tips.push(O.shapeTip(m,a,10));offset+=8000;}
      tips.push(O.shapeTip(m,c,60));offset+=3000;
      tips.push(O.shapeTip(m,a,60));offset+=3000;
      for(let i=0;i<4;i++){tips.push(O.shapeTip(m,c,62));offset+=8000;}
      tips.push(O.shapeTip(m,c,70));
    } finally { Date.now=real; }
    return {shape,tags,goals,gist,tips,first,theirs,ours};
  });
  assert.deepEqual(r.shape,['4-4-2','4-2-3-1',null,null]);
  assert.deepEqual(r.tips.slice(0,9),Array(9).fill(null));
  assert.deepEqual(r.tips[9],{from:'4-4-2',to:'4-2-2-2',atk:2,def:0});
  assert.equal(r.tips[10],null);
  assert.equal(r.first,null);
  for(const [ev,ours,club,player] of [[r.theirs,false,'해솔','태양3'],[r.ours,true,'노을빛','태양6']]) {
    assert.deepEqual([ev.kind,ev.ours,ev.team,ev.who,ev.n,ev.rest],['red',ours,club,player,10,18]);
  }
  assert.deepEqual(r.tags,['sub','sub','flow','flow','bad','flow','flow','flow','flow']);
  assert.deepEqual(r.gist,['매우 만족','불만','매우 불만']);
  assert.deepEqual(r.goals.map(g=>[g.n,g.ast,g.cn,g.tag]),[[9,'Fall',0,''],[10,'',0,'멀티골']]);
  assert.deepEqual(errs,[]);
  console.log('PASS live · formation, change, dismissals, categories, board, goals');
  await positions();
}).catch(e=>{console.error(e);process.exitCode=1;});
