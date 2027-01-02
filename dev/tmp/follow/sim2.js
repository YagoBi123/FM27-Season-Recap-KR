const {chromium}=require('playwright');const fs=require('fs');
const SIM=`
() => {
  var Y = window.YG, S = Y.state, d0 = S.data, F = Y.mods.follow, toasts = [];
  var t0 = Y.toast; Y.toast = function (i, t, x, v) { toasts.push([S._day, i, t, x]); };
  localStorage.removeItem(Y.careerKey(d0, 'follow')); S.fwF = null; S.fwD = null;
  var sc = d0.scouting.slice(0, 5).map(function (p) { return p.name; });
  var start = new Date('2028-09-20T00:00:00Z');
  function dayStr(i) { var t = new Date(start.getTime() + i * 864e5); return t.toISOString().slice(0, 10); }
  var clubs = [d0.table[1].team, d0.table[6].team];
  var st = { P: {}, C: {} };
  d0.scouting.slice(0, 5).forEach(function (p) { st.P[p.name] = { apps: 4, goals: 1, assists: 0, rating: 6.9, club: p.club, clubId: p.clubId, vmin: 8e6, vmax: 12e6, contract: '2030-06-30', inj: false, injDays: null, injText: null }; });
  clubs.forEach(function (c, i) { var r = d0.table.filter(function (x) { return x.team === c; })[0]; st.C[c] = { pos: r.pos, played: 5, points: 8, form: 'WDWLD', gd: 2 }; });
  var out = [];
  for (var i = 0; i <= 75; i++) {
    S._day = dayStr(i);
    var d = JSON.parse(JSON.stringify(d0)); d.gameDate = dayStr(i); d.liveMatch = null;
    var A = st.P[sc[0]], B = st.P[sc[1]], C = st.P[sc[2]], D = st.P[sc[3]];
    if (i % 4 === 1) { var r = 6.6 + (i % 7) * 0.25, g = i % 12 === 1 ? 1 : 0; if (i === 13) { g = 3; r = 9.4; } A.rating = (A.rating * A.apps + r) / (A.apps + 1); A.apps++; A.goals += g; A.assists += (i % 8 === 1 ? 1 : 0); }
    if (i % 5 === 2) { var rb = 6.8 + (i % 3) * 0.3; B.rating = (B.rating * B.apps + rb) / (B.apps + 1); B.apps++; }
    if (i === 22) { B.club = 'Northgate FC'; B.clubId = 777; B.vmin = 15e6; B.vmax = 19e6; }
    if (i === 15) { C.inj = true; C.injDays = 25; C.injText = '햄스트링 염좌'; }
    if (i === 41) { C.inj = false; C.injDays = null; C.injText = null; }
    if (i === 30) { D.vmin = 11e6; D.vmax = 15.5e6; }
    if (i === 36) { D.contract = '2029-03-31'; }
    if (i >= 8 && i % 7 === 1) { clubs.forEach(function (c, j) { var x = st.C[c]; x.played++; var o = j === 0 ? 'W' : (i < 40 ? 'L' : 'D'); x.form += o; x.points += o === 'W' ? 3 : o === 'D' ? 1 : 0; if (j === 0 && x.pos > 1) x.pos--; if (j === 1 && i < 40) x.pos = Math.min(20, x.pos + 2); }); }
    d.scouting.forEach(function (p) { var s = st.P[p.name]; if (!s) return; p.apps = s.apps; p.goals = s.goals; p.assists = s.assists; p.rating = Math.round(s.rating * 100) / 100; p.club = s.club; p.clubId = s.clubId; p.valueMin = '£' + (s.vmin / 1e6).toFixed(1) + 'M'; p.valueMax = '£' + (s.vmax / 1e6).toFixed(1) + 'M'; p.contract = s.contract; p.inj = s.inj; p.injDays = s.injDays; p.injText = s.injText; });
    d.table.forEach(function (r) { var c = st.C[r.team]; if (!c) return; r.pos = c.pos; r.played = c.played; r.points = c.points; r.form = c.form; r.zone = c.pos >= 18 ? 'down' : r.pos === 1 ? 'champion' : ''; });
    S.scM = null; S.data = d;
    if (i === 0) { var M = Y.scModel(d); [0, 1, 2, 3].forEach(function (j) { var x = M.all.filter(function (y) { return y.name === Y.cleanName(sc[j]); })[0]; F.follow(d, 'p', x.key, { name: x.name, id: x.raw.id, club: x.club, clubId: x.clubId, pos: x.pos }); }); clubs.forEach(function (c) { F.follow(d, 'c', c, { name: c }); }); var FF = F._get(d); Object.keys(FF.p).forEach(function (k, j) { if (j === 1) FF.p[k].lvl = 'max'; if (j === 3) FF.p[k].lvl = 'min'; }); }
    F.tick(d);
  }
  Y.toast = t0; var pend = F._get(S.data).pend.slice(); var brief = F._brief(S.data);
  var FF = F._get(S.data);
  return { pend: pend.map(function(e){return [e.t,e.k,e.n,e.x];}), brief: brief, toasts: toasts, log: FF.log.map(function (e) { return [e.t, e.k, e.n, e.x, e.big]; }), dg: FF.dg, size: JSON.stringify(FF).length, names: sc };
}
`;
(async()=>{const W=+(process.argv[2]||1280), theme=process.argv[3]||'dark';const b=await chromium.launch();const pg=await b.newPage({viewport:{width:W,height:1000},deviceScaleFactor:1});
const errs=[];pg.on('pageerror',e=>errs.push(String(e).slice(0,200)));
await pg.addInitScript(`try{localStorage.setItem('yagobi.whatsnew','9.9.9');localStorage.setItem('yagobi.theme','${theme}')}catch(e){}`);
await pg.goto('http://127.0.0.1:27027/');await pg.waitForTimeout(2500);
await pg.evaluate(()=>new Promise(r=>window.YG.loadMod('follow',r)));await pg.waitForTimeout(300);
const res=await pg.evaluate('('+SIM+')()');fs.writeFileSync('/tmp/fw/res.json',JSON.stringify(res,null,1));
await pg.evaluate(()=>{var b=document.querySelector('[data-view="scout"]');if(b)b.click();});await pg.waitForTimeout(500);
await pg.evaluate(()=>{var Y=window.YG;Y.state.scTab='follow';Y.renderScout(Y.state.data);});await pg.waitForTimeout(700);
await pg.addStyleTag({content:'#toasts{display:none!important}'});const v=await pg.$('#view-scout');await v.screenshot({path:`/tmp/fw/follow_${W}_${theme}.png`});
const ov=await pg.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth);
console.log('errors',JSON.stringify(errs),'hscroll',ov);await b.close();})();