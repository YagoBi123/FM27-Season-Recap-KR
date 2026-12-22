// sce3-glass-v1: the goal-scorer card in the web looks S1 (방송 유리판) / S2 (유리 알약), its lease and its reader.
// usage: node dev/checks/cases/sce3_glass_test.js [repo root]
const fs=require('fs'),vm=require('vm'),path=require('path'),assert=require('assert');
const root=path.resolve(process.argv[2]||'.');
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
    assert.doesNotMatch(html,/<i>|<b>"|<more>|A<b>/,'card text is escaped');
    assert.match(html,/41′/); assert.match(html,/시즌 첫 골 &amp; &lt;more&gt;/);
    assert.doesNotMatch(html,/<button|<script|onerror|javascript:/i,'static markup only');
  }
  assert.match(s1,/<b>7\.3<\/b><span>오늘 평점<\/span>/,'today tile gives way to the rating');
  assert.doesNotMatch(s1,/평점 7\.3/,'rating is not repeated in the footer');
  assert.match(s1,/오늘 슈팅 2 · xG 0\.24/);
  assert.match(s2,/<b>7\.3<\/b><small>평점<\/small>/);
  const hat=JSON.parse(JSON.stringify(card)); hat.easy.ribbon='해트트릭 · 12′ 34′ 88′'; hat.easy.matches[1].g=3;
  assert.match(fj.glass(hat,'w1',{},{}),/class="fjg-rib">해트트릭 · 12′ 34′ 88′<.*· 해트트릭</s);
  assert.match(fj.glass(hat,'w2',{},{}),/<small>해트트릭 · 12′ 34′ 88′<\/small>/);
  assert.equal(fj.glass({},'w1'),''); assert.equal(fj.glassLease(null,'w1'),'');
  const lease=fj.glassLease(card,'w1',{squad:[]},{});
  assert.ok(lease.startsWith('<style>#ovBoard .fjg') && lease.length<8000,'lease carries its own scoped style');
  assert.ok(lease.split('<style>')[1].split('</style>')[0].split('}').filter(Boolean).every(r=>/^(#ovBoard |@keyframes|@media|from\{|to\{|\s*$)/.test(r)||/^#ovBoard/.test(r.trim())||r.includes('opacity')||r.includes('transform')),'every rule stays inside #ovBoard');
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

  // wiring: page words and settings
  const infm=fs.readFileSync(path.join(live,'mod-infm.js'),'utf8'), ovck=fs.readFileSync(path.join(live,'mod-ovck.js'),'utf8');
  assert.match(infm,/hasWord\('scorerchat'\)\) \{ if \(mod\.glassLease\) relayScorerChat\(m, /);
  assert.match(infm,/function fjWanted\(\) \{[^}]*scorerchat/);
  assert.match(ovck,/data-ovkscorer="web"/); assert.match(ovck,/op\.scorer\) cfg\.pieces\.scorer/);
  const cs=fs.readFileSync(path.join(root,tree,'src/SeasonReview/ReportPanel.InFmGoal.cs'),'utf8');
  assert.match(cs,/bool scorerChat = boardChat && scorerOn && InFmCfg\.GetBool\("scorer", "web", false\);\s+if \(scorerChat\) scorerOn = false;/);
  assert.match(cs,/AddW\(_scorerChat, "scorerchat"\)/);
  console.log('PASS sce3-glass '+tree);
}
