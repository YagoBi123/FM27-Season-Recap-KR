'use strict';
// under-v1: the small second row of the thin lines inside FM. Real page module, made-up match.
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const folder = process.argv[2] || 'ai/SeasonRecapAI/live';
async function start(words, m, d, more) {
  let now = 1800000000000; const posts = [], store = new Map();
  const id = [m.date, m.home, m.away].join('|');
  const Y = Object.assign({ mods:{}, state:{ mcS:{ live:{ id, pts:[] } } }, cleanName:s=>s, lastName:s=>String(s).split(' ').pop(), jos:(w,a)=>w + a, mcMinute:x=>parseInt(x.time,10), mcHalf:x=>/Half/.test(x.period) && /^HalfTime/.test(x.period) ? 'ht' : parseInt(x.time,10) <= 45 ? '1h' : '2h',
    spoilSc:()=>({wait:false}), loadJson:(k,v)=>store.has(k) ? JSON.parse(store.get(k)) : v === undefined ? null : v, saveJson:(k,v)=>store.set(k,JSON.stringify(v)), mcIncKind:t=>t === '6' ? 'inj' : '', ov3:{ mcId:()=>id } }, more);
  const ctx = { window:{ YG:Y, addEventListener(){} }, TextEncoder, Date:class extends Date { static now() { return now; } }, setInterval:()=>1, clearInterval(){}, console,
    localStorage:{ getItem:k=>store.get(k) ?? null, setItem:(k,v)=>store.set(k,String(v)), removeItem:k=>store.delete(k) },
    fetch:async(url,o={})=>{ if (o.method === 'POST') posts.push(JSON.parse(o.body)); return { ok:true, status:200, json:async()=>({ on:true, words }) }; } };
  ctx.window.YG.ro = w => w + '로'; vm.runInNewContext(fs.readFileSync(path.join(folder,'mod-infm.js'),'utf8'), ctx);
  const next = async (dt = 1000) => { now += dt; Y.mods.infm.tick(d); await new Promise(r=>setImmediate(r)); };
  const seen = kind => posts.flatMap(p=>p.items || []).filter(i=>i.kind === kind && i.line);
  return { Y, next, seen, posts };
}
const squad = [{ name:'A Lund', pos:'DL', rating:6.9, apps:20, line:1 }, { name:'B Laird', pos:'DL', rating:6.88, apps:12, line:1 }, { name:'C Buch', pos:'DL', rating:7.4, apps:1, line:1 }, { name:'T Tomoki', pos:'AMR', rating:7.03, apps:15 }];
const match = (o) => Object.assign({ home:'North', away:'South', date:'2027-10-20', live:true, time:'60:10', period:'SecondHalf', playing:'True', hs:1, as:1, mineHome:true }, o);
(async () => {
  // ten minutes after a substitution: once, both windows of ten minutes from the minute series
  { const m = match({ time:'74:05', hMen:[{ name:'T Tomoki', on:64, rating:7.12 }, { name:'A Lund', rating:6.5 }] }), d = { club:'North', gameDate:'2027-10-20', squad, liveMatch:{ match:m, infm:true } };
    const s = await start(['notice'], m, d); s.Y.state.mcS.live.pts = [{ t:1, hh:0, ah:0 }, { t:54, hh:4, ah:3 }, { t:64, hh:5, ah:6 }, { t:74, hh:10, ah:7 }];
    for (let i = 0; i < 8; i++) await s.next();
    const L = s.seen('notice').map(i=>i.line); assert(L.length); assert.equal(new Set(L.map(x=>JSON.stringify(x))).size, 1);
    assert.deepEqual({ ...L[0] }, { tab:'74′', name:'Tomoki', note:'투입 10분 7.1', under:'투입 뒤 슈팅 *5:1*|그 전 10분 1:3' });
    for (let i = 0; i < 30; i++) await s.next(); const n = s.seen('notice').length; m.time = '75:20'; for (let i = 0; i < 25; i++) await s.next(); assert.equal(s.seen('notice').length, n, 'told once'); }
  // joined late: the minutes before are not known, nothing is said
  { const m = match({ time:'74:05', hMen:[{ name:'T Tomoki', on:64, rating:7.12 }] }), d = { club:'North', gameDate:'2027-10-20', squad, liveMatch:{ match:m, infm:true } };
    const s = await start(['notice'], m, d); s.Y.state.mcS.live.pts = [{ t:70, hh:9, ah:6 }, { t:74, hh:10, ah:7 }]; for (let i = 0; i < 6; i++) await s.next(); assert.equal(s.seen('notice').length, 0); }
  // a goal elsewhere: only where no board stands
  for (const words of [['notice'], ['notice','board']]) {
    const m = match(), d = { club:'North', gameDate:'2027-10-20', squad, liveMatch:{ match:m, infm:true } };
    const ev = { key:'x', title:'61′ East 1–0 West', rank:'→ 우리 2위 ▼1', race:'우승', nk:{ id:'othergoal', kind:'sit', tag:'타구장', t:'61′ East 1–0 West', l1:'→ 우리 <em>2위 ▼1</em>', pic:{ type:'ladder', rows:[{ pos:1, name:'East', pts:41 }, { pos:2, name:'North', pts:40, me:true }, { pos:3, name:'West', pts:38 }] } } };
    const s = await start(words, m, d, { raceLive:()=>ev }); for (let i = 0; i < 6; i++) await s.next();
    const L = s.seen('notice').map(i=>i.line);
    if (words.length > 1) assert.equal(L.length, 0); else assert.deepEqual({ ...L[0] }, { tab:'타구장', name:'61′ East 1–0 West', note:'', under:'이대로면 *2위* ▼1|1위와 *1점* 차' });
  }
  // an injury between matches: matches missed and the man for the same place (one game is too few to be named)
  { const m = match({ live:false }), d = { club:'North', gameDate:'2027-10-20', squad, injuries:[], liveMatch:{ match:null, infm:true }, fixtures:[{ d:'2027-10-20', o:'a' }, { d:'2027-10-23', o:'b' }, { d:'2027-10-27', o:'c' }, { d:'2027-11-02', o:'d' }, { d:'2027-11-20', o:'e' }] };
    const s = await start(['notice'], m, d); await s.next(); await s.next(); d.injuries = [{ player:'A Lund', what:'햄스트링', duration:'2 주', days:14 }]; for (let i = 0; i < 40; i++) await s.next();
    const L = s.seen('notice').map(i=>i.line); assert.equal(L[0].under, '*3경기* 결장|같은 자리 *Laird* 시즌 *6.88*'); assert.equal(L[0].note, '햄스트링, 2주 결장');
    const bare = { ...d, squad:[], fixtures:undefined, injuries:[] }, t = await start(['notice'], m, bare); await t.next(); await t.next(); bare.injuries = [{ player:'A Lund', what:'햄스트링' }]; for (let i = 0; i < 40; i++) await t.next();
    assert.equal(t.seen('notice')[0].line.under, '', 'nothing known, no row'); }
  // before the kick-off
  { const m = match({ time:'0:20', period:'FirstHalf', hs:0, as:0 }), d = { club:'North', gameDate:'2027-10-20', squad, table:[{ team:'South', pos:8, form:'LWWDW', points:20 }, { team:'North', pos:3, points:25, mine:true }], next:[{ opp:'South', home:true, date:'2027-10-20', meetings:[{ date:'2026-01-01', gf:0, ga:3 }, { date:'2027-02-01', gf:1, ga:1 }] }], liveMatch:{ match:m, infm:true } };
    const s = await start(['mcard'], m, d, { ftPlace:(a,b,c,u,t)=>({ pos:u > t ? 2 : 3 }) }); for (let i = 0; i < 4; i++) await s.next();
    assert.equal(s.seen('card')[0].line.under, '오늘 이기면 *2위*|지난 맞대결 *1:1*'); }
  console.log('line under: ok');
})().catch(e=>{ console.error(e); process.exit(1); });
