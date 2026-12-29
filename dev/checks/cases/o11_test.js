// PC 6.0.8 O11 fixes: opp-time-v1 (the other side's goal minutes from the live record; the column tells the known goals instead of
// '골 시간 기록이 없어'), sc-first-v1 (an old AI piece of a replayed match with another score is not reused), name-mark-v1 (stray marks
// after Latin-Ext names: 'Bašić✓'). usage: node o11_test.js <live dir>
const { withCase } = require('./r2_mock.cjs');
const LIVE = process.argv[2];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
withCase(LIVE, async ({ browser: b, url: U, ctl }) => {
  ctl({ mode: 'idle' });
  const pg = await b.newPage({ viewport: { width: 1600, height: 1100 } });
  const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto(U + '/api/version');
  await pg.evaluate(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); });
  await pg.goto(U + '/'); await sleep(5000);
  await pg.evaluate(() => new Promise(r => YG.loadMod('olcol', () => YG.loadMod('oltoon', () => YG.loadMod('outlets', () => YG.loadMod('ai', r)))))); await sleep(300);
  const F = await pg.evaluate(() => {
    const d = YG.data(), g = d.recent[0], H = window.YG_FM(), S = H.mcStore(d), us = (d.squad || [])[0] || { name: 'Iovu' };
    g.gf = 1; g.ga = 1; g.res = 'D';
    const rec = { date: g.date, home: g.home ? d.club : g.opp, away: g.home ? g.opp : d.club, mineHome: !!g.home, hs: 1, as: 1, scorers: g.home ? us.name + ' 41' : '; ' + us.name + ' 41', hMen: [], aMen: [],
      ev: [{ t: 41, k: 'goal', home: !!g.home, who: us.name }, { t: 45, k: 'goal', home: !g.home, who: 'Kieron Dowell' }] };
    S.list = S.list.filter(r => String(r.date || '').slice(0, 10) !== String(g.date).slice(0, 10)); S.list.unshift(rec);
    const f = YG.mods.outlets.facts(d, 0);
    return { osc: (f.osc || []).map(x => x.n + ' ' + x.m), sc: (f.sc || []).map(x => x.n + ' ' + x.m) };
  });
  ok('opp', F.osc.join() === 'Kieron Dowell 45' && F.sc.length === 1, 'FM result line without the other side: the live record gives Dowell 45′ ' + JSON.stringify(F));
  const C = await pg.evaluate(() => { const O = YG.mods.olcol, out = [];
    for (let i = 0; i < 12; i++) { const c = { id: 't' + i, md: '3월 18일', club: '아름', opp: '가온', home: true, gf: 1, ga: 1, res: 'D', comp: '리그', goals: [{ m: 41, us: true, n: 'Iovu', og: false }], st: {}, rows: [], scorers: [{ n: 'Iovu', season: 1 }], recent: [], squad: [], table: {} };
      try { const s = O.story(c, { n: 0 }); const fl = (s.S || s).filter ? (s.S || s).filter(x => x.k === 'flow')[0] : null; out.push(fl ? fl.p.join(' ') : JSON.stringify(s).slice(0, 300)); } catch (e) { out.push('ERR ' + e.message); } }
    return out; });
  ok('flow', C.every(t => /41분|41/.test(t) && !/골 시간 기록이 없어/.test(t)), 'column flow names the known goal (41′) and never says 골 시간 기록이 없어: ' + C[0]);
  const A = await pg.evaluate(() => {
    const d = YG.data(), g = d.recent[0]; g.gf = 0; g.ga = 1; d.ai = Object.assign({}, d.ai || {}, { edition: 'ai' });
    const base = 'paper.' + g.date + '.' + String(g.opp || '').replace(/[^\w가-힣]/g, '').slice(0, 12), s = {};
    s[base] = { at: '', en: 'codex', t: Date.now(), raw: JSON.stringify({ column: { title: 'OLD', lead: '1대 2로 끝났다', paragraphs: ['친구가 0-1이면 뒤집는다'] } }) };
    localStorage.setItem(YG.careerKey(d, 'aipc'), JSON.stringify(s)); const p1 = YG.mods.ai.paperPiece(d);
    s[base].raw = JSON.stringify({ column: { title: 'RIGHT', lead: '0-1 패배', paragraphs: ['x'] } }); localStorage.setItem(YG.careerKey(d, 'aipc'), JSON.stringify(s)); const p2 = YG.mods.ai.paperPiece(d);
    return { p1: p1 && p1.title, p2: p2 && p2.title }; });
  ok('stale', !A.p1, 'an old piece whose first score is another (1대 2) is not reused for the 0-1 replay ' + JSON.stringify(A));
  const N = await pg.evaluate(() => { const H = window.YG_FM(); return ['Bašić✓', 'Stankovic´', 'Franjicˈ', 'N’Golo Kanté', 'Maʼafu', '김민수', 'Hojbjerg-Ø'].map(n => H.cleanName(n) + '|' + H.lastName(n)); });
  ok('names', N[0] === 'Bašić|Bašić' && N[1].indexOf('Stankovi') === 0 && !/[´ˈ✓]/.test(N.join()) && N[3] === 'N’Golo Kanté|Kanté' && N[4] === 'Maʼafu|Maʼafu' && N[5] === '김민수|김민수', 'Latin-Ext names lose the stray mark, apostrophes · Hangul · Ø stay: ' + N.join(' / '));
  const S = await pg.evaluate(() => { const f = YG.aiScoreOk; return [f({ text: 'AS 가온에 0-1로 패했다' }, { gf: 2, ga: 4 }), f({ text: '2-4 패배, 4월 4일' }, { gf: 2, ga: 4 }), f({ text: '점수 이야기 없음' }, { gf: 2, ga: 4 }), f({ title: '가온전 4대 2' }, { gf: 2, ga: 4 })]; });
  ok('aisc', S.join() === 'false,true,true,true', 'AI match article of an earlier run (0-1) is not shown for the 2-4 replay; its own score or none is fine: ' + S.join());
  // YgIco is first, but only for symbols. The first face covering each Latin Extended code point must still be YgLatin.
  const FF = await pg.evaluate(() => {
    const fam = getComputedStyle(document.body).fontFamily.split(',').map(s => s.trim().replace(/"/g,''));
    const faces = [...document.fonts];
    const covers = (face,code) => face.unicodeRange.split(',').some(part => {
      const [lo, hi = lo] = part.trim().replace(/^U\+/i,'').split('-');
      return parseInt(lo,16) <= code && code <= parseInt(hi,16);
    });
    const first = code => fam.find(name => {
      const local = faces.filter(f => f.family.replace(/"/g,'') === name);
      return !local.length || local.some(f => covers(f,code));
    });
    return { fam:fam.slice(0,3), latin:[[0x100,0x24f],[0x1e00,0x1eff]].every(([lo,hi]) =>
      Array.from({length:hi-lo+1},(_,i) => lo+i).every(code => first(code)==='YgLatin')),
      face:faces.some(f => f.family.replace(/"/g,'')==='YgLatin' && covers(f,0x107) && !covers(f,0x41)) };
  });
  ok('font', FF.fam[0] === 'YgIco' && FF.fam[1] === 'YgLatin' && FF.latin && FF.face, 'Latin Extended letters use the first matching face: ' + JSON.stringify(FF));
  // Keep the exact exception in the source contract. The browser fixture uses imaginary clubs throughout.
  const js = require('node:fs').readFileSync(require('node:path').join(LIVE,'app.js'),'utf8');
  ok('alias', /SBX_KO_FIX = \{ '맨체스터유나이티드': '맨유'/.test(js) && js.includes('if (SBX_KO_FIX[j]) return SBX_KO_FIX[j];'), 'Korean exception table and lookup');
  const K = await pg.evaluate(() => { const c = YG.sbxCode; const r = ['노을마을', 'AS 가온', '새벽하늘빛 시티', '샛별 유나이티드', 'Moonlight City'].map(c);
    const d = document.createElement('div'); d.className = 'gm-bug'; d.style.cssText = 'position:fixed;left:0;top:0;width:1920px'; d.innerHTML = '<span class="sbx"><div class="sbx-bug"><span class="bt h">' + r[0] + '</span><b class="bs">0</b><span class="bl"></span><b class="bs">1</b><span class="bt a">' + r[1] + '</span></div></span>'; document.body.appendChild(d);
    const cut = [].some.call(d.querySelectorAll('.bt'), e => e.scrollWidth > e.clientWidth + 1 || e.getClientRects().length !== 1 || e.offsetHeight > 40); d.remove(); return { r, cut }; });
  ok('koname', K.r.join() === '노을마을,가온,새벽하늘빛,샛별,MCI' && !K.cut, 'slim bug keeps Korean club names readable on one line (not 노을마/A가): ' + JSON.stringify(K));
  ok('errors', !errs.length, 'page errors: ' + errs.slice(0, 3).join(' | '));
  rows.forEach(r => console.log((r[1] ? '✅ ' : '❌ ') + r[0] + ' · ' + r[2]));
  console.log(rows.filter(r => r[1]).length + '/' + rows.length);
  process.exitCode = rows.every(r => r[1]) ? 0 : 1;
}).catch(e => { console.error(e); process.exitCode = 2; });
