// sce3-glass-v1: the goal-scorer card in the web looks S1 (방송 유리판) / S2 (유리 알약), its lease and its reader.
// usage: node dev/checks/cases/sce3_glass_test.js [repo root | live]
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert');
const root=require('./r13_case.cjs').paths().root;
for (const tree of ['ai/SeasonRecapAI','basic/SeasonRecap']) {
  const live=path.join(root,tree,'live');
  const store={}, ls={getItem:k=>k in store?store[k]:null,setItem:(k,v)=>{store[k]=String(v);},removeItem:k=>{delete store[k];}};
  const YG={mods:{},fjH:{faceHtml:(id,name,cls)=>'<img class="'+cls+'" src="/face/1">'}};
  const ctx={window:{YG},YG,localStorage:ls,console}; ctx.window.window=ctx.window;
  vm.runInNewContext(fs.readFileSync(path.join(live,'mod-fjcard.js'),'utf8'),ctx);
  const fj=YG.mods.fjcard;
  const card={score:{home:'A<b>',away:'B',hs:1,as:0,min:"41'",side:'h',comp:'EPL'},col:'#c8102e',who:{},
    easy:{name:'Al "x" <i>',number:'22',how:'41′',tags:['선제골'],ribbon:'',record:'시즌 첫 골 & <more>',
      tiles:[{label:'시즌 골',value:'1'},{label:'팀 득점',value:'공동 4위'},{label:'오늘',value:'1골',sub:'슈팅 2'}],
      matches:[{g:0,sh:2,xg:.11,r:7},{g:1,sh:2,xg:.24,r:7.3}],race:null}};
  const s1=fj.glass(card,'w1',{squad:[]},{}), s2=fj.glass(card,'w2',{squad:[]},{});
  assert.match(s1,/^<div class="fjg s1" style="--club:#[0-9a-f]{6}">/i);
  assert.match(s2,/^<div class="fjg s2"><div class="fjg-pill">/);
  for (const html of [s1,s2]) {
    assert.doesNotMatch(html,/"x" <i>|<more>|A<b>/,'card text is escaped');
    assert.match(html,/41′/); assert.match(html,/시즌 첫 골 &amp; &lt;more&gt;/);
    assert.doesNotMatch(html,/<button|<script|onerror|javascript:/i,'static markup only');
  }
  assert.match(s1,/<b>7\.3<\/b><span>오늘 평점<\/span><em class="td">슈팅 2 · xG 0\.24<\/em>/,'today tile gives way to the rating');
  assert.match(s1,/class="fjg-chips"><i>7\.0<\/i><i class="on" data-g="1">7\.3<\/i>/,'two rated games = chips');
  assert.doesNotMatch(s1,/fjg-rank|<svg/,'no league board, no line chart without the data');
  // sce4-panel-v1: league board around the scorer, rating line, today's shots and xG
  const rich=JSON.parse(JSON.stringify(card)); rich.easy.how='41′ 오른발 · 도움 <W>';
  rich.rank={cup:false,league:'EPL',g:[{rk:'1',n:'A King',team:'QPR',v:15},{rk:'=2',n:'B Fox',team:'WBA',v:13},{rk:'=2',n:'Al Fade',team:'L<Y',v:13,me:true},{rk:'4',n:'C Low',v:11},{rk:'5',n:'D Far',v:9}]};
  rich.easy.tiles[2]={label:'리그 득점',value:'공동 2위',sub:'1위와 2골 차'};
  rich.easy.matches=[{g:0,sh:1,xg:.1,r:6.9},{g:1,sh:3,xg:.5,r:null},{g:0,sh:0,xg:0,r:6.8},{g:2,sh:4,xg:1.1,r:8.6},{g:1,sh:2,xg:.24,r:7.3}];
  rich.graphs={shots:2,goals:1,xg:.24,onTarget:1,rate:7.3};
  const r1=fj.glass(rich,'w1',{squad:[]},{});
  assert.match(r1,/class="fjg-how"><i class="fjg-ic"><svg viewBox="0 0 14 14"><path [^>]+><\/svg><\/i><span class="k">오른발<\/span><span>도움 &lt;W&gt;<\/span><\/div>/,'kind drawing; no face without a known assister');
  assert.equal(r1.split('class="fjg-row').length-1,4,'leader + rows around the scorer, four at most');
  assert.match(r1,/class="fjg-row me"><i>2<\/i><span>Fade<small>L&lt;Y<\/small>/);
  assert.match(r1,/EPL 득점 순위<\/span><b>1위와 2골 차<\/b>/,'the gap moves to the board head');
  assert.doesNotMatch(r1,/<span>리그 득점<\/span>/,'rank is not shown twice');
  assert.match(r1,/<svg viewBox="0 0 372 82"/); assert.equal(r1.split('<circle').length-1,4,'unrated game leaves a gap');
  assert.match(r1,/4골 · 평균 7\.4/); assert.match(r1,/직전 ⚽⚽/);
  assert.match(r1,/class="fjg-dots"><i class="g"><\/i><i class=""><\/i><\/div>/);
  assert.match(r1,/기대보다 0\.76골 더 넣음/);
  assert.doesNotMatch(r1,/<i>\s*"|<W>|L<Y/);
  // sce5: rank move, assister face, count-up, goal minutes strip, folded tile, big moment
  assert.doesNotMatch(r1,/▲|▼|fjg-av| mv| big/,'no move without proof, no face without card.ast, ordinary goal');
  assert.match(s1,/class="hl fl"><b class="fjg-cnt"><i>0<\/i><i>1<\/i><\/b><span>시즌 골/,'season count rolls from the old number');
  const up=JSON.parse(JSON.stringify(rich)); up.easy.rankLive=true; up.easy.up=1; up.ast={name:'Wy <W>'}; up.rank.g[3].v=12;
  const u1=fj.glass(up,'w1',{squad:[]},{});
  assert.match(u1,/class="fjg-row me mv"><i>2<\/i><span>Fade<small>L&lt;Y<\/small><\/span><em>▲1<\/em>/);
  assert.match(u1,/<span>Low<\/span><em class="dn">▼1<\/em>/,'the row one goal behind was level before');
  assert.equal(u1.split('▼').length-1,1); assert.match(u1,/<i class="fjg-av"><img class="fjg-img" src="\/face\/1"><\/i><span>도움 &lt;W&gt;/);
  const dash=JSON.parse(JSON.stringify(card)); dash.easy.tiles[1].value='—';
  const d1=fj.glass(dash,'w1',{squad:[]},{});
  assert.doesNotMatch(d1,/—|팀 득점/,'an empty tile is left out'); assert.match(d1,/grid-template-columns:repeat\(2,/);
  const tri=JSON.parse(JSON.stringify(rich)); tri.easy.ribbon='⚽⚽⚽ 해트트릭 · 오늘 12′ 34′ 90+3′'; tri.easy.record='해트트릭'; tri.easy.matches[4].g=3; tri.graphs.shots=5; tri.graphs.onTarget=4;
  const t1=fj.glass(tri,'w1',{squad:[]},{});
  assert.match(t1,/^<div class="fjg s1 big"/); assert.match(t1,/class="fjg-rib">⚽⚽⚽ 해트트릭<span class="fjg-rt"> · 오늘 12′ 34′ 90\+3′<\/span>/);
  assert.match(t1,/class="fjg-tl"><u style="left:50%"><\/u><i style="left:13%">12<\/i><i style="left:38%">34<\/i><i style="left:100%">90<\/i>/);
  assert.doesNotMatch(t1,/fjg-dots/,'the strip takes the place of the shot dots');
  const cup=JSON.parse(JSON.stringify(rich)); cup.rank.cup=true; assert.doesNotMatch(fj.glass(cup,'w1',{},{}),/fjg-rank/);
  assert.match(fj.glass(rich,'w2',{},{}),/fjg-p3"><small>오른발 · 도움 &lt;W&gt;<\/small>/);
  assert.match(s2,/<b>7\.3<\/b><small>평점<\/small>/);
  const hat=JSON.parse(JSON.stringify(card)); hat.easy.ribbon='해트트릭 · 12′ 34′ 88′'; hat.easy.matches[1].g=3;
  assert.match(fj.glass(hat,'w1',{},{}),/class="fjg-rib">해트트릭 · 12′ 34′ 88′<.*· 해트트릭</s);
  assert.match(fj.glass(hat,'w2',{},{}),/<small>해트트릭 · 12′ 34′ 88′<\/small>/);
  assert.equal(fj.glass({},'w1'),''); assert.equal(fj.glassLease(null,'w1'),'');
  const lease=fj.glassLease(card,'w1',{squad:[]},{});
  assert.ok(lease.startsWith('<style>#ovBoard .fjg') && lease.length<16000,'lease carries its own scoped style');
  const sheet=lease.split('<style>')[1].split('</style>')[0].replace(/@keyframes [^{]+\{(?:[^{}]*\{[^{}]*\})*\}/g,'').replace(/@media[^{]+\{([^{}]*\{[^{}]*\})\}/g,'$1');
  for (const rule of sheet.split('}').filter(r=>r.trim())) for (const sel of rule.split('{')[0].split(/,(?![^(]*\))/))
    assert.match(sel,/#ovBoard \.(fjg|s1 \.fjg)/,'every rule stays inside the card: '+sel);
  ls.setItem('yagobi.fj.glassflat','1'); assert.match(fj.glass(card,'w1',{},{}),/class="fjg s1 flat"/); ls.removeItem('yagobi.fj.glassflat');

  // reader: mod-chatboard.js shows a fresh lease for its match and drops it at its end time
  let now=1e12, handlers={}, nodes=[];
  const mk=()=>({style:{},className:'',innerHTML:'',remove(){this.gone=true;},set id(v){this._id=v;}});
  const hostParent={insertBefore(n){nodes.push(n);n.parentNode=hostParent;}};
  const host={firstElementChild:{},parentNode:hostParent};
  const Y2={mods:{}}, st2={}, ls2={getItem:k=>k in st2?st2[k]:null,setItem:(k,v)=>{st2[k]=String(v);},removeItem:k=>{delete st2[k];}};
  const ctx2={window:{YG:Y2,addEventListener:(t,f)=>{handlers[t]=f;}},localStorage:ls2,console,
    document:{hidden:false,head:{appendChild(){}},createElement:mk,addEventListener(){}},
    Date:Object.assign(function(){},{now:()=>now}),setTimeout:()=>1,clearTimeout(){},Number,JSON,String,Object,Math,parseInt};
  vm.runInNewContext(fs.readFileSync(path.join(live,'mod-chatboard.js'),'utf8'),ctx2);
  const cb=Y2.mods.chatboard; cb.sync(host,'d|H|A');
  assert.equal(nodes.length,0,'nothing without a lease');
  ls2.setItem('yagobi.fjchat.v1',JSON.stringify({mid:'d|H|A',at:now,until:now+8000,html:'<p>CARD</p>'}));
  handlers.storage({key:'yagobi.fjchat.v1'});
  assert.equal(nodes.length,1); assert.match(nodes[0].innerHTML,/<div class="cx"><p>CARD<\/p><\/div>/);
  now+=8001; handlers.storage({key:'yagobi.fjchat.v1'}); assert.ok(nodes[0].gone,'gone at its end time');
  ls2.setItem('yagobi.fjchat.v1',JSON.stringify({mid:'other',at:now,until:now+8000,html:'<p>X</p>'}));
  handlers.storage({key:'yagobi.fjchat.v1'}); assert.equal(nodes.length,1,'another match is ignored');
  ls2.setItem('yagobi.fjchat.v1',JSON.stringify({mid:'d|H|A',at:now,until:now+999999,html:'<p>X</p>'}));
  handlers.storage({key:'yagobi.fjchat.v1'}); assert.equal(nodes.length,1,'an end time too far ahead is ignored');

  // goal-stay-v4: the reader's limit must let the writer's own end time through, from the first moment
  { const src=fs.readFileSync(path.join(live,'mod-infm.js'),'utf8'), ms=+/function scorerMs\(\) \{ return ovTime\('scorer', (\d+), 5, 30\) \* 1000; \}/.exec(src)[1]*1000; assert.equal(ms,15000);   // ov-time-v1: the user's time, 15 s unless set (same as the in-FM card)
    ls2.setItem('yagobi.fjchat.v1',JSON.stringify({mid:'d|H|A',at:now,until:now+ms,html:'<p>FULL</p>'}));
    handlers.storage({key:'yagobi.fjchat.v1'}); assert.equal(nodes.length,2,'a full-length card shows at once');
    now+=ms-100; handlers.storage({key:'yagobi.fjchat.v1'}); assert.ok(!nodes[1].gone,'still up just before its end');
    now+=101; handlers.storage({key:'yagobi.fjchat.v1'}); assert.ok(nodes[1].gone);
    assert.match(src,/'cancelled'\);[\s\S]{0,160}relayScorerChat\(\);/,'a goal taken back drops its web card'); }

  // wiring: page words and settings
  const infm=fs.readFileSync(path.join(live,'mod-infm.js'),'utf8'), ovck=fs.readFileSync(path.join(live,'mod-ovck.js'),'utf8');
  assert.match(infm,/hasWord\('scorerchat'\)\) \{ if \(mod\.glassLease\) relayScorerChat\(m, /);
  assert.match(infm,/function fjWanted\(\) \{[^}]*scorerchat/);
  assert.match(ovck,/scorer: \{ web: true \}/); assert.match(ovck,/op\.scorer\) cfg\.pieces\.scorer/);
  const cs=fs.readFileSync(path.join(root,tree,'src/SeasonReview/ReportPanel.InFmGoal.cs'),'utf8');
  assert.match(cs,/InFmCfg\.WebSides\(webDef, boardOn, scorerOn, ref capWhere, out bool boardChat, out bool scorerChat\);[\s\S]{0,900}?if \(scorerChat\) scorerOn = false;/);
  assert.match(cs,/AddW\(_scorerChat, "scorerchat"\)/);
  console.log('PASS sce3-glass '+tree);
}
