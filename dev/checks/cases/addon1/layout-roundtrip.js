// node tests/layout-roundtrip.js [repo-or-src-root] · No app, host or filesystem writes.
'use strict';
const fs = require('node:fs'), path = require('node:path');
const assert = require('node:assert/strict');
const base = path.resolve(process.argv[2] || '.');
const rel = 'ai/SeasonRecapAI/live/mod-addonlayout.js';
const filename = [rel, 'src/' + rel, 'live/mod-addonlayout.js', 'mod-addonlayout.js']
  .map(f => path.resolve(base,f)).find(f => fs.existsSync(f));
assert.ok(filename, 'Give the directory containing ai/SeasonRecapAI as argument');
const {session,legacy,decode,rect,snap,update,persist,reset,collisions,near} = require(filename);
const key = 'yagobi.addon.layout.Leyton|A', other = 'yagobi.addon.layout.Leyton|B';
const db = new Map([['yagobi.ovzoom','{"chat":0.85}'],[other,'{}']]);
const store = {getItem:k=>db.get(k)??null, setItem:(k,v)=>db.set(k,v), removeItem:k=>db.delete(k)};
function view(w,h,scale=1) {
  return {w,h,scale,key:w+'x'+h+'@'+Math.round(scale*100),windows:{
    chat:{x:.98,y:.8,w:340,h:460,zoom:1,visible:true,baseX:.1,baseY:.2,baseZoom:.85},
    ck:{x:.93,y:.05,w:190,h:60,zoom:1,visible:false}
  }};
}
const a=view(1920,1080), b=view(2560,1440), c=view(1920,1080,1.25);
function start(screen) {return session(screen,decode(store.getItem(key))[screen.key]||{},{places:{ck:'free:0.2500:0.1000'}});}
function save(s) {return persist(store,key,store.getItem(key),s);}
const legacyData = {'yagobi.ovlay':'b','yagobi.ovcap':'{"at":"tl"}','yagobi.ovpp':'{"fx":0.6,"fy":0.8}','yagobi.ovnote':'{"pl":"tc"}','yagobi.overlay':'{"place":"free","fx":0.1,"fy":0.2}'};
let writes=0;
global.localStorage={getItem:k=>legacyData[k]??null,setItem(){writes++},removeItem(){writes++}};
const old=legacy();
delete global.localStorage;
assert.equal(writes,0);
assert.equal(old.places.chat,'free:0.1:0.2');
assert.deepEqual(Object.keys(old.places),['chat','ck']);
const point = {x:.25,y:.1,zoom:1};
assert.deepEqual(decode(JSON.stringify({[a.key]:{pp:point,goal:point,rep:point,chat:point}})), {[a.key]:{chat:point}});
const first=start(a);
assert.deepEqual(first.ids,['chat','ck']);
assert.equal(first.win.ck.visible,false);
assert.ok(Math.abs(rect(session({...a,windows:{}},{},{places:{ck:'free:0.25:0.1'}}),'ck').x-480)<.01);
assert.equal(snap(8,1300,true),0);
assert.equal(snap(648,1300,true),650);
assert.equal(snap(1298,1300,true),1300);
assert.equal(snap(165,1300,true),160);
assert.equal(snap(165,1300,false),165);
for (const id of first.ids) {
  const before=first.draft[id];
  update(first,id,1900,1000,2,true);
  assert.equal(before,first.draft[id]); // locked
  first.edit[id]=true;
  update(first,id,99999,-1000,3,false);
  const r=rect(first,id);
  assert.equal(first.draft[id].zoom,2);
  assert.equal(r.x+r.w,1920);
  assert.equal(r.y,0);
}
assert.equal(store.getItem(key),null,'cancelled draft wrote data');
const s=start(a);s.edit.chat=true;
update(s,'chat',201,191,1.19,true);
assert.equal(s.draft.chat.zoom,1.2);
assert.ok(Math.abs(rect(s,'chat').x-208)<.01);
assert.ok(Math.abs(rect(s,'chat').y-192)<.01);
const lockA=save(s)[a.key];
assert.deepEqual(Object.keys(lockA),['chat']);
const q=start(b);assert.equal(q.pin.chat,false);
q.edit.chat=true;update(q,'chat',1666,222,.82,false);
const lockB=save(q)[b.key];
assert.notDeepEqual(lockA,lockB);
const dpi=start(c);assert.equal(dpi.pin.chat,false);
dpi.edit.ck=true;update(dpi,'ck',80,40,.81,false);
assert.equal(rect(dpi,'ck').w,152); // host-reported 190 device pixels at .8 zoom
const fallback=session({...c,windows:{}},{},{});
fallback.edit.chat=true;update(fallback,'chat',80,40,.81,false);
assert.equal(rect(fallback,'chat').w,330); // 330 CSS px * 125% DPI * .8 zoom
const lockC=save(dpi)[c.key];
const restored=start(a);
assert.deepEqual(restored.draft.chat,lockA.chat);
assert.equal(restored.pin.chat,true);
assert.equal(restored.edit.chat,false);
assert.deepEqual(restored.win.chat.base,{x:.1,y:.2,zoom:.85});
reset(restored,restored.ids);
assert.equal(restored.draft.chat.zoom,.85);
assert.deepEqual(start(a).draft.chat,lockA.chat,'reset is pending until save');
assert.deepEqual(save(restored),{[b.key]:lockB,[c.key]:lockC});
assert.equal(store.getItem(other),'{}');
assert.equal(store.getItem('yagobi.ovzoom'),'{"chat":0.85}');
assert.throws(()=>persist(store,key,'{}',restored)); // concurrent update
assert.throws(()=>persist(store,'yagobi.ovzoom',store.getItem('yagobi.ovzoom'),restored));
const before=store.getItem(key);
assert.throws(()=>persist({...store,setItem(){throw Error('quota');}},key,before,restored));
assert.equal(store.getItem(key),before);
const edge=start(a);
edge.edit.ck=true;
update(edge,'ck',rect(edge,'chat').x,rect(edge,'chat').y,1,false);
assert(collisions(edge,'ck',rect(edge,'ck'),true).includes('팬 채팅'));
const options=near(edge,'ck',true);
assert.equal(options.length,2);
for(const p of options) assert.deepEqual(collisions(edge,'ck',{...rect(edge,'ck'),...p},true),[]);
for(const raw of ['[]','null','{','{"__proto__":{}}','{"1x1@1":{}}','{"1920x1080@100":{"pp":{"x":-1,"y":0,"zoom":1}}}',
  '{"1920x1080@100":{"pp":{"x":0,"y":0,"zoom":1,"action":"foo"}}}','{"1920x1080@100":{"evil":{"x":0,"y":0,"zoom":1}}}']) {
  assert.throws(()=>decode(raw));
}
console.log('PASS layout: chat + ck, legacy anchors, grid/resize/locks, cancel, FHD/QHD/DPI round-trip, reset, scope, collision, data validation');
