// sess-pics-v1: '오늘 한 판' opens when FM is gone, and still shows the opponent's crest and the faces.
// usage: node dev/checks/cases/sess_pics_test.js [live | repo root] [port] [shot.png]
'use strict';
const main = require('./r13_case.cjs');
const fs=require('node:fs'), SHOT=main.extra;
const club=require('./r2_mock.cjs').fixture();
main.run(async ({dir:RUN,port:PORT,browser:b})=>{
  const recent=club.recent.map((g,i)=>({...g,logo:61100+i}));
  fs.writeFileSync(RUN + '/applog.txt', ''); fs.writeFileSync(RUN + '/ctl.json', JSON.stringify({ mode: 'idle', patch:{recent} }));
  const errs = []; let bad = 0; const ok = (c, t) => { if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + t); };
  try {
    const pg = await b.newPage({ viewport: { width: 1500, height: 1000 } }); pg.on('pageerror', e => errs.push(String(e)));
    // An empty report made every([]) pass even if no face had been cached.
    await pg.addInitScript(d=>{
      localStorage.setItem('yagobi.whatsnew','9.9.9');
      const g=d.recent[0], team=d.squad.slice(0,11);
      const report={id:g.date+'|'+d.club+'|'+g.opp,date:g.date,comp:g.comp,home:d.club,
        away:g.opp,mineHome:true,hs:g.gf,as:g.ga,potm:team[9].name,
        hMen:team.map((p,i)=>({...p,rating:i===9?8.5:6.8})),aMen:[]};
      localStorage.setItem('yagobi.matches.'+d.career,JSON.stringify({list:[report]}));
    },club);
    await pg.goto('http://127.0.0.1:' + PORT + '/'); await pg.waitForFunction(() => window.YG && YG.qol && YG.qol._ss().start && YG.state.data, null, { timeout: 40000 });
    const n = await pg.evaluate(() => { const s = YG.qol._ss(), d = YG.state.data, r = d.recent[0]; s.start.gd = r.date; window.__opp = r.opp; return r.logo; }); ok(n != null, 'the last match has a crest id ' + n);
    fs.writeFileSync(RUN + '/ctl.json', JSON.stringify({ mode: 'idle', bump: 9, patch:{recent} }));
    const kept = await pg.waitForFunction(() => { const p = YG.qol._ss().pic; return p && ['club','face'].every(kind =>
      Object.keys(p).some(k=>k.startsWith('/img/'+kind+'/') && p[k])) && Object.keys(p).length; }, null, { timeout: 30000 }).then(h => h.jsonValue(), () => 0); ok(kept > 0, 'pictures kept while FM is on: ' + kept);
    await pg.route('**/img/**', r => r.abort()); await pg.evaluate(() => YG.qol.session()); await pg.waitForFunction(() => {
      const imgs=document.querySelectorAll('#yqSess .yq-gcm img.logo,#yqSess img.face');
      return imgs.length>1 && [...imgs].every(i=>i.complete);
    });
    const g = await pg.evaluate(() => [...document.querySelectorAll('#yqSess .yq-gcm .logo')].map(i => i.tagName + (i.naturalWidth || 0))); ok(g.length && g.every(x => /^IMG[1-9]/.test(x)), 'opponent crests with FM gone: ' + g.join(' '));
    const f = await pg.evaluate(() => [...document.querySelectorAll('#yqSess .face')].filter(i => i.tagName === 'IMG').map(i => i.naturalWidth)); ok(f.length>0 && f.every(x => x > 0), 'faces with FM gone: ' + (f.join(' ') || 'no report here')); ok(!errs.length, 'no page errors ' + errs.slice(0, 2).join(' | '));
    if (SHOT) await pg.screenshot({ path: SHOT });
  } catch (e) { ok(false, String(e).slice(0, 300)); }
  process.exitCode=bad ? 1 : 0;
},{data:club}).catch(main.fail);
