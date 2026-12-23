// node dev/checks/migrate/speed1-d2.cjs [live-dir]. No site, profile, downloads or real game data.
// Like dev/perf/mkseed.js, but use an isolated origin and exactly 10 MiB of synthetic UTF-16 keys+values.
'use strict';
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const { chromium } = require('playwright');
const live = process.argv[2] || path.join(__dirname, '../../../ai/SeasonRecapAI/live');
const source = fs.readFileSync(path.join(live, 'app.js'), 'utf8');
function block(a,b) {
  const i = source.indexOf(a), j = source.indexOf(b, i);
  assert(i > 0 && j > i, a);
  return source.slice(i,j);
}
const code = [
  "'use strict'; var isOverlay=false, isMini=false, logMemo13, MCC, MD, state = {}, messages = [], notices = [];",
  'function diagNote(s){messages.push(s)} function toast(a,b){notices.push(b)}',
  block('  function careerCanon(c)', '  var CIDM ='),
  block('  function loadJson(key, fallback)', '  var sjDueReport'),
  block('  function mdIsKey(k)', '  // idb-lazy-v1: a chart'),
  'window.YG = {mods:{}, esc:String, records, loadJson, saveJson, data:()=>state.data, loadMod:(n,fn)=>fn(),',
  'store:{sjLog,sjKeys,sjSize,pkReset(){},pkOff(){return true},pkIdx:()=>JSON.parse(localStorage.getItem("yagobi.park.idx")||"{}"),',
  'MD:{ready:true,all:true,ok:{},c:{}},mdSig,mdRecs,mdIsKey}};'
].join('\n');
const feedback = fs.readFileSync(path.join(live, 'mod-feedback.js'), 'utf8');
const backup = fs.readFileSync(path.join(live, 'mod-backup.js'), 'utf8');
const park = fs.readFileSync(path.join(live, 'mod-park.js'), 'utf8');
const url = 'http://127.0.0.1:27189/';
async function run(browser) {
  const context = await browser.newContext();
  await context.route('**/*', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>isolated storage test</title>' }));
  async function tab(c = context,route='') {
    const p = await c.newPage();
    await p.goto(url+route);
    await p.addScriptTag({content: code});
    await p.addScriptTag({content: park});
    await p.addScriptTag({content: backup});
    await p.addScriptTag({content: feedback});

    return p;
  }
  const pg = await tab();
  const first = await pg.evaluate(async () => {
    const id = 'Test|2026-07-01', club = '연습', d = state.data = { career: id, club };
    const names = ['matches','cards','fanclub','training','ygrow','viz','fanvote','aipc','perf','scpool'];
    const k = a => 'yagobi.' + a + '.' + id;
    const seed = {['yagobi.outlets.full.'+id]:JSON.stringify({ text:'column '.repeat(25000) }),
      ['yagobi.outlets.scrap.'+id]:JSON.stringify(['reader choice']),
      ['yagobi.outlets.leads']:JSON.stringify({list:[{src:'fun'}]}) };
    const roster = Array.from({ length: 19 }, (_,i) => ({ id: i, name:'선수'+i, pos:'ST', rating:7.62, minutes:78,
      goals:0, yellow:1, condition:90, history:['g', i], arbitrary:{ unknown:true }, missing:null }));
    const list = Array.from({ length:70 }, (_,i) => ({ id:'game'+i, home:club, away:'QPR', hMen:roster, aMen:roster, pts:[{t:i}], ev:[i] }));
    seed[k('matches')] = JSON.stringify({ list, later:list.slice(0,2).map(r=>({...r,id:'later'+r.id})), live:list[0] });
    const cards = Array.from({length:1500}, (_,i) => ({ id:i, n:'연습'+i, season:'2028/29', extra:'x'.repeat(340) }));
    seed[k('cards')] = JSON.stringify({ list:cards });
    seed[k('fanclub')] = JSON.stringify({ shop:{ earned:823, spent:1 }, fans:{ '선수':{ nick:'x'.repeat(700000) } } });
    seed[k('perf')] = JSON.stringify({ games:Array.from({length:10},(_,i)=>({ date:'2028-01-'+String(i+1).padStart(2,'0'), ps:[i] })) });
    seed[k('scpool')] = JSON.stringify({ p:{old:{ l:'2028-01-01', raw:{ p:'old' } }, fresh:{ l:'2028-01-02', raw:{ p:'new' } }}, log:[1] });
    for (const name of names) if (!seed[k(name)]) seed[k(name)] = JSON.stringify({ key:name, raw:'합성'.repeat(65000) });
    seed['yagobi.coach.photo'] = 'data:image/jpeg;base64,' + 'A'.repeat(180000);
    seed['yagobi.cards.Other|2027-08-01'] = '{ "list" : [1,2], "raw":"😀" }';
    seed['yagobi.training.Other|2027-08-01'] = 'unexpected legacy payload';
    seed['yagobi.aipc.auto.' + id] = '2028-08-09';
    seed['yagobi.viz.ph'] = 'def';
    seed['yagobi.settings'] = '{"mode":"main"}';
    const h = Object.fromEntries(Array.from({length:40000},(_,i)=>['line'+i,i]));
    seed[k('fcused')] = JSON.stringify({ n:40000, ids:{ game:1 }, h });
    const pad = 'yagobi.diary.' + id;
    const size = o => Object.entries(o).reduce((n,[key,value])=>n+key.length+value.length,0);
    seed[pad] = 'x'.repeat(5*1024*1024-size(seed)-pad.length);
    for (const [key,value] of Object.entries(seed)) localStorage.setItem(key,value);
    const t = performance.now();
    await records.ready(d);
    const ms = performance.now() - t;
    let max = records.cacheBytes();
    if(max>64000000) throw Error('initial cache exceeds cap');
    const stored = await records.keys();
    if (records.all) throw Error('whole-store API');
    const oldGet = IDBObjectStore.prototype.get;
    const reads=[];
    IDBObjectStore.prototype.get=function(key){reads.push(key);return oldGet.call(this,key)};
    const gc = JSON.parse(records.get(k('fcused')));
    const cold = loadJson(k('matches')), second = loadJson(k('matches'));
    if (!Object.getOwnPropertyDescriptor(cold.list[2], 'pts').get || reads.length) throw Error('chart not lazy');
    if (cold.list[2].pts !== undefined) throw Error('unexpected sync chart');
    for(let i=0;i<100 && !cold.list[2].pts;i++) await new Promise(r=>setTimeout(r,10));
    if (cold.list[2].pts[0].t !== 2 || reads.length!==1 || reads[0][0]!==2) throw Error('per-chart load '+reads.length);
    cold.list[2].pts[0].t=-1;
    if (second.list[2].pts[0].t!==2) throw Error('mutable chart cache');
    if ((await records.read(k('matches'))) !== seed[k('matches')]) throw Error('chart roundtrip');
    IDBObjectStore.prototype.get=oldGet;
    if (Object.keys(gc.h).length !== 300 || gc.h.line39700 !== 39700 || gc.h.line39699 != null || gc.ids.game !== 1) throw Error('fcused');
    for (const key of Object.keys(seed)) {
      if (key === k('fcused')) continue;
      const actual = await records.read(key,true);
      max=Math.max(max,records.cacheBytes());
      if(max>64000000) throw Error('cache over cap');
      if (actual !== seed[key]) throw Error('byte mismatch: '+key);
      if (stored.includes(key) && localStorage.getItem(key) != null) throw Error('double storage: '+key);
    }
    if (await records.read('yagobi.cards.Other|2027-08-01',true) !== seed['yagobi.cards.Other|2027-08-01']) throw Error('lazy read');
    await records.read(k('cards'));await records.read(k('fanclub'));
    if (records.get(k('cards')) === undefined || records.get(k('fanclub')) === undefined) throw Error('d2-fix-v1: one career rows must stay cached together');
    await records.read(k('cards'),true);
    const req = q => new Promise((res,rej)=>{q.onsuccess=()=>res(q.result); q.onerror=()=>rej(q.error);});
    const db = await req(indexedDB.open('yagobi-park',1));
    const row = n => req(db.transaction('save').objectStore('save').get([1,k(n)]));
    const m = await row('matches'), perf = JSON.parse((await row('perf')).data), pool = JSON.parse((await row('scpool')).data);
    if (m.kind !== 'men' || m.data.length >= seed[k('matches')].length || perf[0].games.length !== 7 ||
        Object.keys(pool[0].p).join() !== 'fresh') throw Error('compact/cache partition failed');
    db.close();
    return { beforeKiB:size(seed)/512, afterKiB:sjSize().kb, keys:Object.keys(seed).length,
      inDB:stored.length, maxCachedBytes:max, migrateMs:Math.round(ms), matchBefore:seed[k('matches')].length*2, matchAfter:m.bytes };
  });
  assert.equal(first.inDB,16);
  assert.equal(first.beforeKiB,10240);
  console.log('PASS seed, count, exact strings, lazy career, lineup round-trip, outlets, lazy charts, LRU <= 64 MB (d2-fix-v1), 300 lines, 7-day cache, latest scan', first);
  await pg.evaluate(async () => {
    const key = 'yagobi.extra';
    localStorage.setItem(key, '0');
    const data = { t:'x'.repeat(5*1024*1024) };
    if (!saveJson(key,data) || loadJson(key,{}).t !== data.t) throw Error('quota retry');
    await records.flush();
    if (localStorage.getItem(key) != null || (await records.read(key,true)) !== JSON.stringify(data)) throw Error('quota fallback');
    if(records.cacheBytes()>64000000) throw Error('oversize quota row retained');
    await records.read('yagobi.cards.Test|2026-07-01');
    for (let i=0;i<50;i++) {
      saveJson('yagobi.cards.Test|2026-07-01',{n:i});
      if (loadJson('yagobi.cards.Test|2026-07-01').n !== i) throw Error('read your writes');
    }
    await records.flush();
  });
  const pg2 = await tab();
  await pg2.evaluate(async () => {
    await records.ready(state.data = {career:'Test|2026-07-01',club:'연습'});
    if (JSON.parse(await records.read('yagobi.extra')).t.length !== 5*1024*1024 || JSON.parse(await records.read('yagobi.cards.Test|2026-07-01')).n !== 49) throw Error('restart');
    await records.apply({'yagobi.cards.Test|2026-07-01':'{"n":73}'}, ['yagobi.extra']);
    if (records.get('yagobi.extra') !== null) throw Error('restore remove');
  });
  await pg.waitForFunction(() => loadJson('yagobi.cards.Test|2026-07-01',{}).n === 73);
  console.log('PASS real quota error, queued writes, reopen, apply, deletion, cross-window invalidation');
  await pg2.evaluate(async () => {
    const p = YG.mods.park, id = 'Park|2028-08-01', k = 'yagobi.matches.'+id;
    const r = { [id]: { items: { [k]:'{"list":[7]}' } } };
    await new Promise(done=>p.importAll(r,done));
    const backup = await new Promise(done=>p.exportAll(done));
    if (Object.keys(backup).length !== 1 || !backup[id]) throw Error('park separation');
    const ok = await new Promise(done=>p.restore({career:id},done));
    if (!ok || records.get(k) !== r[id].items[k] || localStorage.getItem(k) !== null) throw Error('legacy park');
  });
  console.log('PASS park-v1 export separation and legacy save restore');
  await pg2.evaluate(async () => {
    const p = YG.mods.park, b = YG.mods.backup, k = 'yagobi.cards.Test|2026-07-01';
    const park = {'Save|test':{ items:{ 'yagobi.test.Save|test':'ok' } }};
    const imported = await new Promise(done=>p.importAll(park,done));
    if (imported !== 1) throw Error('park import');
    const invalid = {'Other|test':{items:{ 'yagobi.other':'x' }},'Bad|test':{items:{'yagobi.test':null}}};
    if (await new Promise(done=>p.importAll(invalid,done)) !== null) throw Error('malformed park accepted');
    const backup = await b.exportAll(true);
    if (backup.items[k] !== '{"n":73}' || !backup.items['yagobi.coach.photo'] || Object.keys(backup.park).length !== 1 ||
        backup.park['Save|test'].items['yagobi.test.Save|test'] !== 'ok') throw Error('partial export or import');
    const target = { [k]:'{"n":92}', 'yagobi.settings':'{"mode":"new"}' };
    const apply = () => new Promise(done=>b.apply(target,{}, {allSaves:true},done));
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function () { throw Error('injected restore failure'); };
    const failed = await apply();
    IDBObjectStore.prototype.put = put;
    if (failed.ok || records.get(k) !== backup.items[k] || localStorage.getItem('yagobi.settings') !== backup.items['yagobi.settings']) throw Error('partial restore');
    if (!(await apply()).ok || records.get(k) !== target[k] || localStorage.getItem('yagobi.settings') !== target['yagobi.settings']) throw Error('backup apply');
    const cursor = IDBObjectStore.prototype.openCursor;
    IDBObjectStore.prototype.openCursor = function () { throw Error('injected cursor failure'); };
    if (await new Promise(done=>p.exportAll(done)) !== null) throw Error('partial park read');
    let refused = false;
    try { await b.exportAll(true); } catch (_) { refused = true; }
    IDBObjectStore.prototype.openCursor = cursor;
    if (!refused) throw Error('partial backup accepted');
  });
  console.log('PASS backup includes shelf and park, rollback on error, restore, malformed import and partial export refused');
  // Capture the opt-in local download in memory. No diagnostic or other traffic leaves the isolated page.
  await pg2.evaluate(async () => {
    const key = 'yagobi.cards.Test|2026-07-01';
    const marker = 'private sample 421800';
    await records.apply({ [key]:JSON.stringify({ marker }) }, []);
    let blob, filename, body;
    YG.api = (url, opts) => { body = JSON.parse(opts.body); return new Promise(()=>{}); };
    URL.createObjectURL = value => { blob = value; return 'blob:isolated-test'; };
    HTMLAnchorElement.prototype.click = function () { filename = this.download; };
    YG.mods.feedback.open();
    document.querySelector('#fbBackup').checked = true;
    await document.querySelector('#fbSend').onclick();
    const data = JSON.parse(await blob.text());
    if (filename !== 'yagobi-backup.json' || !data.items[key].includes(marker) || !data.park['Save|test'] ||
        !body.page.includes('IndexedDB') || body.page.includes(marker)) throw Error('feedback backup');
    YG.mods.feedback.close();
  });
  console.log('PASS feedback local backup contains raw records, diagnostic summary excludes record values');
  await context.close();
  async function isolated() {
    const c = await browser.newContext();
    await c.route('**/*', r=>r.fulfill({status:200, contentType:'text/html', body:'<!doctype html>'}));
    const p = await tab(c);
    return [c,p];
  }
  const [sourceContext,src] = await isolated();
  const exported = await src.evaluate(async () => {
    const d = state.data = {career:'Team|2028',club:'Team',season:'2028'};
    await records.ready(d);
    const k = 'yagobi.matches.' + d.career;
    await records.apply({ [k]:'{"list":[{"id":"fixture"}]}', 'yagobi.extra':'"quota row"', 'yagobi.coach.photo':'photo bytes' },[]);
    YG.store.MD.c[k] = { fixture:[{t:89}] };
    YG.store.MD.ok[k] = { fixture:mdSig(YG.store.MD.c[k].fixture) };
    const b = YG.mods.backup;
    const snap = await new Promise(done=>b.snap(d,'manual','test',done));
    if (!snap || !snap.n) throw Error('snapshot');
    const data = await b.exportAll(true);
    if (!data.recordKeys.includes('yagobi.extra') || !data.mdet[k].fixture.length) throw Error('export metadata');
    await records.apply({[k]:'{"list":[]}'}, []);
    const box = document.createElement('div');
    b.section(box);
    const btn = box.querySelector('[data-bk="restore"]');
    btn.click(); btn.click();
    for (let n=0;n<150 && !box.querySelector('.diag-out.ok');n++) await new Promise(r=>setTimeout(r,15));
    if (!box.querySelector('.diag-out.ok') || JSON.parse(await records.read(k)).list[0].pts[0].t !== 89) throw Error('snapshot restore '+box.textContent);
    return data;
  });
  await sourceContext.close();
  const [destContext,dest] = await isolated();
  await dest.evaluate(async data => {
    const d = state.data = {career:'Team|2028',club:'Team',season:'2028'};
    await records.ready(d);
    const out = document.createElement('span');
    const file = new File([JSON.stringify(data)],'backup.json',{type:'application/json'});
    YG.mods.backup.fromFile(file,out);
    for (let n=0;n<150 && !out.classList.contains('ok') && !out.classList.contains('bad');n++) await new Promise(r=>setTimeout(r,15));
    if (!out.classList.contains('ok') || records.get('yagobi.coach.photo') !== 'photo bytes' ||
        JSON.parse(await records.read('yagobi.matches.'+d.career)).list[0].pts[0].t !== 89 || loadJson('yagobi.extra') !== 'quota row' ||
        localStorage.getItem('yagobi.extra') != null) throw Error('file restore '+out.textContent);
  },exported);
  await destContext.close();
  console.log('PASS manual snapshot restore and file import into fresh profile, inline chart, photo, unknown quota row');
  for (const mode of ['overlay','mini']) {
    const ctx = await browser.newContext();
    await ctx.route('**/*', r=>r.fulfill({status:200,contentType:'text/html',body:'<!doctype html>'}));
    const side = await tab(ctx,'?'+mode+'=1');
    await side.evaluate(async () => {
      window.opens=0;
      indexedDB.open=()=>{opens++;throw Error('secondary IDB access')};
      localStorage.setItem('yagobi.cards.One','{"k":"one"}');
      localStorage.setItem('yagobi.outlets.full.Two','{"k":"two"}');
      if (records.get('yagobi.cards.One')!=='{"k":"one"}' || opens || records.fill) throw Error('side boot');
      if (records.write('yagobi.cards.One','{}')) throw Error('unconfirmed side write');
      await records.flush();
      if(localStorage.getItem('yagobi.cards.One')!=='{"k":"one"}') throw Error('changed local leftover');
    });
    const main=await tab(ctx);
    await main.evaluate(async () => {
      await records.ready({career:'One'});
      if (localStorage.getItem('yagobi.cards.One')!=null || localStorage.getItem('yagobi.outlets.full.Two')!=null) throw Error('main migration');
    });
    await side.evaluate(async () => {
      if ((await records.read('yagobi.outlets.full.Two'))!=='{"k":"two"}' || opens) throw Error('secondary one-key request');
      if (!records.write('yagobi.outlets.full.Two','{"k":"updated"}')) throw Error('confirmed side write');
      await records.flush();
      if (opens) throw Error('side write opened DB');
    });
    await main.evaluate(async () => {
      if ((await records.read('yagobi.outlets.full.Two',true))!=='{"k":"updated"}') throw Error('not committed by main');
    });
    await ctx.close();
  }
  console.log('PASS overlay + mini: no DB, local leftovers, unconfirmed edit refused, single-key read and confirmed edit via main');
  const edge=await browser.newContext();
  await edge.route('**/*',r=>r.fulfill({status:200,contentType:'text/html',body:'<!doctype html>'}));
  const e=await tab(edge);
  await e.evaluate(async()=>{
    const a='yagobi.matches.A', b='yagobi.matches.B', col='yagobi.outlets.full.big', d={career:'A'};
    const list=[{id:'First',pts:[{t:1}],hMen:[{name:'player',rating:7.5}]}];
    localStorage.setItem(a,JSON.stringify({list}));
    await records.ready(d);
    for (let i=0;i<5;i++) {
      const x=loadJson(a);
      x.live={id:'live',pts:[{t:i}]};
      if(!saveJson(a,x))throw Error('clock refused');
      await records.flush();
      if(await records.read(a,true)!==JSON.stringify({list,live:x.live})) throw Error('live update damaged archive');
    }
    const before=await records.read(a,true);
    if (await records.read(b,true)!==null) throw Error('nonempty destination');
    const after=JSON.stringify({list:[]});
    await records.move(a,before,after,b,null,before);
    if(await records.read(a,true)!==after || await records.read(b,true)!==before)throw Error('shelf did not move');
    let blocked=false;
    try { await records.move(b,before+' ',after,a,after,before); } catch(_){blocked=true;}
    if(!blocked || await records.read(b,true)!==before || await records.read(a,true)!==after) throw Error('stale shelf source');
    const big=JSON.stringify({text:'가'.repeat(1100000)});
    if(!records.write(col,big))throw Error('new column refused');
    await records.flush();
    const original=await records.read(col,true);
    if(original!==big)throw Error('column roundtrip');   // d2-fix-v1: a 2.2 MB column now fits the cache, so a write after this read is a seen write, not blind
    await new Promise(r=>setTimeout(r,50));
    const verified=await records.read(col,true), added=JSON.stringify({...JSON.parse(verified),append:'new'});
    if(!records.write(col,added,verified)) throw Error('oversize column refused');
    await records.flush();
    if(await records.read(col,true)!==added || records.cacheBytes()>64000000)throw Error('large column verification');
    const ambiguous=loadJson(b); ambiguous.list.push({...ambiguous.list[0]});
    if(!saveJson(b,ambiguous)) throw Error('missing edit');
    let aborted=false;
    try {await records.flush();}catch(_){aborted=true;}
    if(!aborted)throw Error('ambiguous edit accepted');
  });
  await e.close();
  const reopened=await tab(edge);
  await reopened.evaluate(async()=>{
    const row=JSON.parse(await records.read('yagobi.matches.B',true));
    if(row.list.length!==1||row.list[0].pts[0].t!==1)throw Error('lost chart');
  });
  await edge.close();
  console.log('PASS live head round-trip, atomic shelf move, stale source and duplicate rejection, >2 MB column append, blind edit refused');
  for (const fault of ['abort','corrupt','changed']) {
    const bad = await browser.newContext();
    await bad.route('**/*', r=>r.fulfill({status:200,contentType:'text/html',body:'<!doctype html>'}));
    const p = await tab(bad);
    await p.evaluate(async fault => {
      const k = 'yagobi.cards.Test', d = {club:'Test'};
      localStorage.setItem(k,'{"list":[1]}');
      const put = IDBObjectStore.prototype.put;
      IDBObjectStore.prototype.put = function (row, key) {
        if (fault === 'abort') { this.transaction.abort(); throw Error('injected abort'); }
        if (fault === 'corrupt') row.data = 'damage';
        const q = put.call(this,row,key);
        if (fault === 'changed') q.onsuccess = () => localStorage.setItem(k, '{"list":[2]}');
        return q;
      };
      try { await records.ready(d); } catch (_) {}
      const want = fault === 'changed' ? '{"list":[2]}' : '{"list":[1]}';
      if (localStorage.getItem(k) !== want) throw Error('deleted unverified source '+fault);
    },fault);
    await bad.close();
  }
  console.log('PASS aborted transaction, bad readback and changed source all retain the local source');
}
(async()=>{
  const browser = await chromium.launch(process.env.CHROME_PATH ? {executablePath:process.env.CHROME_PATH} : {});
  try { await run(browser); } finally { await browser.close(); }
})().catch(e=>{ console.error(e); process.exitCode=1; });
