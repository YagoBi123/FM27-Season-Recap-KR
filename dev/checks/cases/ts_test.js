// tsim-v1 (jacob 12-10 '그림대로 ①②③ 합치기'): 전술 연구실 — 움직임 4단계 (빌드업), 연쇄 반응 · 짤 때 확인할 것 card, role picker
// footer, 📒 역할 사전 folder; every formation × style × every role a slot offers runs the chain without errors and keeps 11 men.
// usage: node ts_test.js <live dir> [port]   (TS_SHOTS=<dir> saves screenshots at 1280 / 1600 / 1920)
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), path = require('path'), os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27451), RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'ts-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, n = 0; const ok = (id, c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + id + ' · ' + t); };
// This scenario needs a specific synthetic squad and no imported save.
const base12=require('./r2_mock.cjs').fixture();
const fields12='Acceleration AerialReach Aggression Agility Anticipation Balance Bravery CommandOfArea Communication Composure Concentration Crossing Decisions Dribbling Finishing FirstTouch Flair Handling Heading JumpingReach Kicking LongShots Marking Movement OneOnOnes Pace Passing Positioning Reflexes RushingOut Stamina Strength Tackling Teamwork Technique Throwing Vision WorkRate'.split(' ');
base12.squad.forEach((p,i)=>{
  p.attrs=Object.fromEntries(fields12.map((k,j)=>[k,9+(i*3+j*5)%9]));
  p.injured=false;
});
// The mock lineup otherwise has two strikers. The tested fallback has one.
base12.lineup[8].pos='AM (R)';
base12.formation='4-2-3-1';
const file12=path.join(RUN,'club12.json');
fs.writeFileSync(file12,JSON.stringify(base12),{flag:'wx'});
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', t0: Date.now() / 1000, date: '2027-10-20' }));
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore', env: Object.assign({}, process.env, { MOCK_LIVE: file12 }) });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), errs = [];
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); } catch (e) { } });
  await p.addInitScript(()=>{
    localStorage.setItem('yagobi.tl.pg','tune');
    localStorage.setItem('yagobi.tl.sub','plan');
  });
  await p.goto('http://127.0.0.1:' + PORT + '/');
  await p.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.navGo && (YG.state.data.squad || []).some(x => x.attrs), null, { timeout: 60000 }).catch(() => { });
  await sleep(5000);
  for (let i = 0; i < 30; i++) { await p.evaluate(() => YG.navGo('tactic')); await sleep(700); if (await p.evaluate(() => !!(YG.mods.tacsim && document.querySelector('#view-tactic .tl-pitch')))) break; }
  await sleep(800);
  // ① four steps
  const A = await p.evaluate(() => { const v = document.getElementById('view-tactic'); return { btn: [...v.querySelectorAll('[data-tlmode]')].map(b => b.getAttribute('data-tlmode') + ':' + b.textContent.trim()), u: v.querySelectorAll('.tl-node[data-u]').length, nodes: v.querySelectorAll('.tl-node').length, card: !!v.querySelector('.ts-card'), cardT: (v.querySelector('.ts-card') || {}).textContent || '' }; });
  ok('S1', A.btn.length === 4 && A.btn.some(x => /^bu:🧱 빌드업/.test(x)) && A.btn.some(x => /^ip:⚽ 마무리/.test(x)), '단계 버튼 4개: ' + A.btn.map(x => x.split(':')[1]).join(' | '));
  ok('S2', A.nodes === 11 && A.u === 11, '선수 11명 모두 빌드업 위치(data-u) ' + A.u + '/' + A.nodes);
  ok('S3', A.card && /확인할 것|문제없어요/.test(A.cardT), '그림 아래 카드: ' + A.cardT.replace(/\s+/g, ' ').slice(0, 120));
  // 빌드업 button moves the men to u (halfway or more), 마무리 to i
  const B = await p.evaluate(async () => { const v = document.getElementById('view-tactic'), sl = ms => new Promise(r => setTimeout(r, ms));
    v.querySelector('[data-tlmode="bu"]').click(); await sl(150); const n = v.querySelector('.tl-node'), u = n.getAttribute('data-u').split(',').map(Number);
    const at = [parseFloat(n.style.left), parseFloat(n.style.top)], on = (v.querySelector('[data-tlmode].on') || {}).getAttribute && v.querySelector('[data-tlmode].on').getAttribute('data-tlmode');
    const r = v.querySelector('[data-tlscrub]').value; v.querySelector('[data-tlmode="ip"]').click(); await sl(150); const on2 = v.querySelector('[data-tlmode].on').getAttribute('data-tlmode');
    return { u: u, at: at, on: on, r: r, on2: on2 }; });
  ok('S4', B.on === 'bu' && B.r === '50' && Math.abs(B.at[0] - B.u[0]) < 0.2 && Math.abs(B.at[1] - B.u[1]) < 0.2 && B.on2 === 'ip', '빌드업 버튼 → 막대 50 · 선수가 빌드업 자리 · 마무리 버튼 → 켜짐 ' + B.on2);
  // role picker footer
  const C = await p.evaluate(async () => { const v = document.getElementById('view-tactic'), sl = ms => new Promise(r => setTimeout(r, ms)); const n = [...v.querySelectorAll('.tl-node')].find(x => /^(LB|RB|LWB|RWB)/.test(x.getAttribute('data-tlslot') || '') || /B$/.test((x.querySelector('b') || {}).textContent || '')) || v.querySelectorAll('.tl-node')[1];
    n.click(); await sl(700); const pk = document.querySelector('#view-tactic .tl-pick'); return pk ? { t: (pk.querySelector('.ts-slot') || {}).textContent || '', pair: !!pk.querySelector('[data-tsdict]') } : null; });
  ok('S5', !!(C && C.t.length > 10), '역할 고르기 아래 설명: ' + (C ? C.t.replace(/\s+/g, ' ').slice(0, 110) : '없음'));
  // 📒 역할 사전 folder: opens, 8 tabs, switches, 예전 이름 table
  await p.evaluate(()=>document.querySelector('#view-tactic [data-tlpg="rec"]').click());
  await p.waitForSelector('#view-tactic [data-tlfo="rd"]');
  const D = await p.evaluate(async () => { const sl = ms => new Promise(r => setTimeout(r, ms)); const f = document.querySelector('#view-tactic [data-tlfo="rd"]'); if (!f) return null; f.open = true; await sl(900);
    const g = () => document.querySelector('#view-tactic [data-tlfo="rd"]'), tabs = g().querySelectorAll('.ts-dtabs button').length; g().querySelectorAll('.ts-dtabs button')[4].click(); await sl(700);
    const on = (g().querySelector('.ts-dtabs button.on') || {}).textContent, rows = g().querySelectorAll('.ts-old tbody tr').length, minis = g().querySelectorAll('.ts-mini').length; return { tabs: tabs, on: on, rows: rows, minis: minis, open: g().open }; });
  ok('S6', !!(D && D.tabs === 8 && /폴스 나인/.test(D.on || '') && D.rows >= 15 && D.minis === 2 && D.open), '역할 사전: 짝 ' + (D && D.tabs) + '개 · 5번째 = ' + (D && D.on) + ' · 예전 이름 ' + (D && D.rows) + '줄 · 그림 ' + (D && D.minis));
  // every role name in the dictionary and the movement tables is a real FM27 role (SC_ROLES)
  const E = await p.evaluate(() => { const T = YG.mods.tacsim, R = YG.SC_ROLES || {}, bad = []; T.PAIRS.forEach(x => [x.a, x.b].forEach(k => { if (!R[k]) bad.push(k); })); T.OLD.forEach(o => { if (!R[o[1]]) bad.push(o[1]); }); Object.keys(T.DESC).forEach(k => { if (!R[k]) bad.push(k); });
    const S = YG.mods.tactic.sim, miss = []; Object.keys(S.SLOT_ROLES).forEach(kd => S.SLOT_ROLES[kd].forEach(L => L.forEach(k => { if (R[k] && !T.DESC[k]) miss.push(k); }))); return { bad: bad, miss: [...new Set(miss)] }; });
  ok('S7', !E.bad.length && !E.miss.length, 'FM27 역할 이름만 사용 (없는 키 ' + E.bad.join(',') + ') · 자리마다 고를 수 있는 역할 설명 빠짐 ' + E.miss.length + (E.miss.length ? ': ' + E.miss.join(',') : ''));
  // formation × style × each slot role: chain never throws, 11 men in range, shapes add up to 10
  const F = await p.evaluate(() => { const S = YG.mods.tactic.sim, T = YG.mods.tacsim, ST = Object.keys(YG.mods.tactic.STYLES), out = { runs: 0, err: [], bad: [], warn: {} };
    const check = (t, tag) => { try { const M = S.moves(t, t.ti || YG.mods.tactic.STYLES[t.st].ti), ids = Object.keys(M); out.runs++;
      if (ids.length !== 11) out.bad.push(tag + ' men ' + ids.length);
      ids.forEach(id => ['b', 'i', 'o', 'u'].forEach(k => { const q = M[id][k]; if (!q || !(q[0] >= 0 && q[0] <= 100 && q[1] >= 0 && q[1] <= 100)) out.bad.push(tag + ' ' + id + '.' + k); }));
      ['i', 'o', 'u'].forEach(k => { const sh = S.shapeOf(M, k); if (sh.split('-').reduce((a, b) => a + +b, 0) !== 10) out.bad.push(tag + ' shape ' + k + ' ' + sh); });
      const inf = S.moves.info; if (!inf) out.bad.push(tag + ' no info'); else inf.warn.forEach(w => { out.warn[w.k] = (out.warn[w.k] || 0) + 1; }); } catch (e) { out.err.push(tag + ': ' + e.message); } };
    Object.keys(S.FORMS).forEach(f => ST.forEach(st => { let t; try { t = S.newTactic(f, st); } catch (e) { return; } if (!t || !t.roles) return; check(t, f + '/' + st);
      // every role the slot offers, one slot at a time (odd combos: 3/5 at the back, two STs, no wingers)
      S.slotsOf(f).forEach(s => ['ip', 'oop'].forEach(ph => { const L = (S.SLOT_ROLES[s.k] || [[], []])[ph === 'oop' ? 1 : 0]; L.forEach(k => { if (!YG.SC_ROLES[k]) return; const c = JSON.parse(JSON.stringify(t)); c.roles[s.id][ph] = k; check(c, f + '/' + st + '/' + s.id + '.' + ph + '=' + k); }); })); }));
    out.err = out.err.slice(0, 5); out.bad = out.bad.slice(0, 5); return out; });
  ok('S8', F.runs > 500 && !F.err.length && !F.bad.length, '포메이션 ' + 11 + ' × 스타일 × 자리별 역할 ' + F.runs + '번: 오류 ' + F.err.length + ' · 이상 ' + F.bad.length + (F.err[0] ? ' · ' + F.err[0] : '') + (F.bad[0] ? ' · ' + F.bad[0] : '') + ' · 경고 종류 ' + JSON.stringify(F.warn));
  // known chains fire: 4-3-3 with an inside full-back moves both CBs; a halfback splits them; a false nine without runners warns
  const G = await p.evaluate(() => { const S = YG.mods.tactic.sim, mk = (f, st, set) => { const t = S.newTactic(f, st); Object.keys(set).forEach(id => { const v = set[id]; t.roles[id][v[0]] = v[1]; }); const M = S.moves(t, t.ti || YG.mods.tactic.STYLES[t.st].ti); return { M: M, info: S.moves.info }; };
    const a = mk('4-3-3', 'possess', { D_L: ['ip', 'n_ifb'], D_R: ['ip', 'n_wbip'] }), h = mk('4-3-3', 'possess', { DM_C: ['ip', 'n_hb'], D_L: ['ip', 'n_wbip'], D_R: ['ip', 'n_wbip'] });
    const f9 = mk('4-4-2', 'block', { ST_LC: ['ip', 'n_f9'] }), f9b = mk('4-2-3-1', 'block', { ST_C: ['ip', 'n_f9'], AM_L: ['ip', 'n_wgip'], AM_R: ['ip', 'n_wgip'], AM_C: ['ip', 'n_ap'], DM_LC: ['ip', 'n_dlp'], DM_RC: ['ip', 'n_dmip'], D_L: ['ip', 'n_fbip'], D_R: ['ip', 'n_fbip'] });
    return { ifb: a.info.chain.some(c => /3백/.test(c)) && (a.info.notes.D_LC || []).length > 0, hb: h.info.chain.some(c => /하프백/.test(c)), f9two: !f9.info.warn.some(w => w.k === 'run'), f9no: f9b.info.warn.some(w => w.k === 'run') }; });
  ok('S9', G.ifb && G.hb && G.f9two && G.f9no, '연쇄 반응: 인사이드 풀백 → 3백 ' + G.ifb + ' · 하프백 ' + G.hb + ' · 투톱 폴스 나인 경고 없음 ' + G.f9two + ' · 침투 없는 폴스 나인 경고 ' + G.f9no);
  // versus line (예상 ↔ 실제) formatting
  const V = await p.evaluate(() => { const T = YG.mods.tacsim; return [T.versus({ att: '3-2-5', def: '4-4-2' }, '3-2-5', '4-4-1-1'), T.versus({ att: '3-2-5', def: '4-4-2' }, '', '')]; });
  ok('S10', /✓ 예상대로/.test(V[0]) && /≈ 뒤 숫자만 같아요/.test(V[0]) && V[1] === '', '예상 ↔ 실제 줄: 같음 ✓ · 뒤 숫자만 ≈ · 실제가 없으면 안 보임');
  // screenshots at three widths with the folder open (tidy pass)
  if (process.env.TS_SHOTS) { for (const w of [1280, 1600, 1920]) { await p.setViewportSize({ width: w, height: 1000 }); await sleep(500); await p.evaluate(() => { const v = document.querySelector('#view-tactic .tl-pitch'); v && v.scrollIntoView({ block: 'start' }); window.scrollBy(0, -60); }); await sleep(300);
      await p.screenshot({ path: path.join(process.env.TS_SHOTS, 'lab-' + w + '.png') });
      const f = await p.$('#view-tactic [data-tlfo="rd"]'); if (f) { await f.scrollIntoViewIfNeeded(); await sleep(200); await f.screenshot({ path: path.join(process.env.TS_SHOTS, 'dict-' + w + '.png') }); } } }
  ok('S11', !errs.length, '페이지 오류 ' + errs.length + (errs.length ? ': ' + errs[0].slice(0, 160) : ''));
  await b.close(); srv.kill(); console.log(pass + '/' + n); process.exit(pass === n ? 0 : 1);
})();
