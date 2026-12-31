// ti-clash-v1 + sit-v1 (jacob 12-10 FM 마스터 툴킷 ①②): 전술 연구실 warns about team instructions that pull against each other
// (never on the FMAX top mix), and the half-time check adds ONE situation card from the first-half numbers (뒷공간 · 크로스 ·
// 빌드업 · 두 줄 수비). usage: node sit_test.js <live dir> [port]
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), path = require('path'), os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27461), RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'sit-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, n = 0; const ok = (id, c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + id + ' · ' + t); };
// This scenario needs a specific synthetic squad and no imported save.
const base12=require('./r2_mock.cjs').fixture();
const fields12='Acceleration AerialReach Aggression Agility Anticipation Balance Bravery CommandOfArea Communication Composure Concentration Crossing Decisions Dribbling Finishing FirstTouch Flair Handling Heading JumpingReach Kicking LongShots Marking Movement OneOnOnes Pace Passing Positioning Reflexes RushingOut Stamina Strength Tackling Teamwork Technique Throwing Vision WorkRate Corners'.split(' ');
base12.squad.forEach((p,i)=>{
  p.attrs=Object.fromEntries(fields12.map((k,j)=>[k,9+(i*3+j*5)%9]));
  p.injured=false;
});
// The mock lineup otherwise has two strikers. The tested fallback has one.
base12.lineup[8].pos='AM (R)';
base12.formation='4-2-3-1';
const file12=path.join(RUN,'club12.json');
fs.writeFileSync(file12,JSON.stringify(base12),{flag:'wx'});
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 1, start: 45, date: '2027-10-20', flip: 1 }));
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
  await p.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.navGo, null, { timeout: 60000 }).catch(() => { });
  await sleep(4000);
  const go = async () => { for (let i = 0; i < 30; i++) { await p.evaluate(() => YG.navGo('tactic')); await sleep(700); if (await p.evaluate(() => !!document.querySelector('#view-tactic .tl-pcap'))) break; await p.evaluate(() => YG.navGo('home')); } await sleep(400); };
  await go(); await p.waitForFunction(() => YG.mods.tactic && YG.mods.tactic.tiClash, null, { timeout: 30000 }).catch(() => { });
  // ① rules: every clash fires on its own, the FMAX top mix stays quiet
  const R = await p.evaluate(() => { const C = YG.mods.tactic.tiClash, T = (ip, tr, oop, mind) => C({ mind: mind }, { ip: ip, tr: tr, oop: oop }).map(x => x.h);
    return { gap: T([], [], [['수비 라인', '약간 높게'], ['압박 기준선', '낮게']]), cross: T([['공격 폭', '아주 좁게'], ['크로스', '자주 · 높게']], [], []), cp: T([], [['수비 전환', '역압박']], [['수비 형태', '낮은 블록']]),
      slow: T([['템포', '약간 느리게']], [['공격 전환', '역습']], []), mind: T([], [], [['수비 라인', '높게'], ['압박 기준선', '높게']], '신중형'), trap: T([], [], [['수비 라인', '낮게'], ['오프사이드 트랩', '쓰기']]),
      meta: T([['빌드업', '압박 뚫고 나가기'], ['패스 방식', '더 직선적으로'], ['템포', '아주 빠르게'], ['공격 폭', '아주 좁게']], [['수비 전환', '재정비'], ['공격 전환', '진형 유지']], [['압박 기준선', '높게'], ['수비 라인', '낮게'], ['압박 강도', '훨씬 더 자주']], '공격형') }; });
  ok('C1', R.gap.length === 1 && R.cross.length === 1 && R.cp.length === 1 && R.slow.length === 1 && R.mind.length === 1 && R.trap.length === 1, '상충 6종 각각 1줄: ' + [R.gap, R.cross, R.cp, R.slow, R.mind, R.trap].map(x => x.join('')).join(' / '));
  ok('C2', R.meta.length === 0, 'FMAX 상위 조합(공격형 · 높은 압박 · 낮은 라인 · 재정비)은 경고 없음: ' + JSON.stringify(R.meta));
  // ① on screen: a lab tactic with a clash shows the chip under the pitch; the chip opens 팀 지침 전체 with the list on top
  // Open and save a real recommendation first. A generated plan is not a saved plan.
  await p.evaluate(()=>document.querySelector('#view-tactic [data-tlpg="new"]').click());
  await p.waitForSelector('#view-tactic [data-tlrec]:not(:disabled)',{state:'attached'});
  await p.evaluate(()=>{
    const v=document.getElementById('view-tactic');
    v.querySelector('[data-tlrec]:not(:disabled)').click();
    v.querySelector('[data-tlpg="tune"]').click();
  });
  const set = await p.evaluate(() => { const d = YG.state.data, k = YG.careerKey(d, 'tactic'); let s = null; try { s = YG.loadJson(k,null); } catch (e) { } if (!s || !s.cur) return 'no saved tactic';
    s.cur.own = 1; s.cur.ti = { ip: [['템포', '보통'], ['공격 폭', '아주 좁게'], ['크로스', '자주 · 높게']], tr: [['수비 전환', '복귀'], ['공격 전환', '진형 유지']], oop: [['수비 형태', '중간 블록'], ['압박 기준선', '낮게'], ['수비 라인', '약간 높게']] }; if(!YG.saveJson(k,s))return 'write failed'; return 'ok'; });
  await p.evaluate(() => YG.navGo('home')); await sleep(500); await go();
  const chip = await p.evaluate(() => { const e = document.querySelector('#view-tactic .tl-clash button'); if (!e) return null; const r = e.getBoundingClientRect(), c = getComputedStyle(e); return { t: e.textContent, w: Math.round(r.width), f: parseFloat(c.fontSize) }; });
  ok('C3', set === 'ok' && chip && /2곳/.test(chip.t) && chip.f >= 11 && chip.w < 600, '피치 밑 경고 칩: ' + JSON.stringify(chip) + ' (' + set + ')');
  if (chip) { await p.click('#view-tactic .tl-clash button'); await sleep(1500); }
  const box = await p.evaluate(() => { const f = document.querySelector('#view-tactic .tl-pg-tune'), x = f && f.querySelector('.tl-clbox'); if (!x) return null; const r = x.getBoundingClientRect(); return { open: !!f.querySelector('[data-tlsub="ti"].on') && x.getClientRects().length>0, n: x.querySelectorAll(':scope>div').length, w: Math.round(r.width), fm: /FM: 팀 지침/.test(x.textContent), minF: Math.min.apply(null, [...x.querySelectorAll('b,p,small,h4')].map(e => parseFloat(getComputedStyle(e).fontSize))) }; });
  ok('C4', box && box.open && box.n === 2 && box.fm && box.w <= 830 && box.minF >= 11, '누르면 팀 지침 전체가 열리고 맨 위에 2줄 + FM 경로: ' + JSON.stringify(box));
  // sp-corner-v1: 🎯 세트피스 tab opens with one corner routine from our own players (distinct men, no GK), and it compares the lab's corner keyword
  await p.evaluate(() => document.querySelector('#view-tactic [data-tlpg="prep"]').click()); await sleep(1200);
  await p.evaluate(() => { const b = document.querySelector('#view-tactic [data-tltab="set"]'); if (b) b.click(); }); await sleep(1200);
  const K = await p.evaluate(() => { const c = document.querySelector('#view-tactic .tl-cn'); if (!c) return null; const cells = [...c.querySelectorAll('.tl-cn-g>div')]; const names = cells.flatMap(x => [...x.querySelectorAll('span b')].map(b => b.textContent));
    const gk = (YG.state.data.squad || []).filter(p => /^GK|골키퍼/.test(p.pos || '')).map(p => String(p.name).split(' ').pop());
    return { h: c.querySelector('h4').textContent, n: cells.length, names: names, dup: names.length !== new Set(names).size, gk: names.some(n => gk.indexOf(n) >= 0), w: Math.round(c.getBoundingClientRect().width), minF: Math.min.apply(null, [...c.querySelectorAll('small,span,i,p,b')].map(e => parseFloat(getComputedStyle(e).fontSize))), sets: !!document.querySelector('#view-tactic .tl-sets') }; });
  ok('K1', K && K.n >= 5 && !K.dup && !K.gk && K.sets && K.w <= 990 && K.minF >= 11, '코너킥 루틴: ' + JSON.stringify(K));
  const K2 = await p.evaluate(() => { const T = YG.mods.tactic, d = YG.state.data; const L = T.cornerPlan ? 1 : 0; return L; });
  ok('K2', K2 === 1, 'cornerPlan 내보냄');
  // ② situation cards from first-half numbers
  await p.evaluate(() => { try { YG.loadMod ? YG.loadMod('htcheck') : null; } catch (e) { } if (!YG.mods.htcheck) { const sc = document.createElement('script'); sc.src = 'mod-htcheck.js'; document.head.appendChild(sc); } });
  await p.waitForFunction(() => YG.mods.htcheck, null, { timeout: 30000 }).catch(() => { });
  const X = await p.evaluate(() => {
    try { YG.saveJson(YG.careerKey(YG.state.data, 'tactic'),{}); } catch (e) { } const H = YG.mods.htcheck, d0 = JSON.parse(JSON.stringify(YG.state.data)); d0.table = []; const m = (d0.liveMatch && d0.liveMatch.match) || { home: d0.club, away: 'Opp', mineHome: true, hMen: [], aMen: [] }, mh = !!m.mineHome, us = mh ? 'hStats' : 'aStats', th = mh ? 'aStats' : 'hStats';
    (m.hMen || []).forEach(x => { x.red = false; }); (m.aMen || []).forEach(x => { x.red = false; });
    const run = (U, O, gf, ga) => { m[us] = U; m[th] = O; m.hs = mh ? gf : ga; m.as = mh ? ga : gf; const c = H.build(d0, m, mh); return (c && c.tips || []).map(x => (x.sit ? '#' : '') + x.c + ':' + x.h + ' | ' + x.p); };
    const base = { TotalPossession: 50, TotalShots: 6, ShotsOnTarget: 2, ExpectedGoals: 0.6, ChancesCreated: 3, Corners: 2, TackleCompleted: 8 };
    return {
      behind: run(Object.assign({}, base), Object.assign({}, base, { TotalShots: 3, ShotsOnTarget: 2, ExpectedGoals: 1.1, Offsides: 4 }), 0, 0),
      cross: run(Object.assign({}, base, { ExpectedGoals: 0.5 }), Object.assign({}, base, { ExpectedGoals: 0.7, CrossAttempts: 13 }), 0, 0),
      build: run(Object.assign({}, base, { TotalPossession: 40, PassCompletionPercentage: 68 }), Object.assign({}, base, { TotalPossession: 60, PassCompletionPercentage: 84 }), 0, 0),
      block: run(Object.assign({}, base, { TotalPossession: 66, TotalShots: 5, ExpectedGoals: 0.35 }), Object.assign({}, base, { TotalPossession: 34, TotalShots: 2, ExpectedGoals: 0.15 }), 0, 0),
      basic: run({ TotalPossession: 66, TotalShots: 5, ShotsOnTarget: 1, ExpectedGoals: 0.35 }, { TotalPossession: 34, TotalShots: 2, ShotsOnTarget: 0, ExpectedGoals: 0.15 }, 0, 0),
      calm: run(Object.assign({}, base, { ExpectedGoals: 1.2, TotalShots: 9 }), Object.assign({}, base, { ExpectedGoals: 0.3, TotalShots: 4 }), 1, 0),
      chase: run(Object.assign({}, base), Object.assign({}, base, { TotalShots: 3, ShotsOnTarget: 2, ExpectedGoals: 1.1 }), 0, 1)
    }; });
  const one = L => L.filter(x => x[0] === '#').length;
  ok('S1', one(X.behind) === 1 && /^#bad:🧭 .*뒷공간/.test(X.behind[0]) && /오프사이드 4번/.test(X.behind[0]), '상대 슈팅 3 · xG 1.10 → 맨 위 🧭 뒷공간: ' + (X.behind[0] || '').slice(0, 120));
  ok('S2', one(X.cross) === 1 && /^#warn:🧭 상대 크로스 13개/.test(X.cross[0]), '상대 크로스 13 → 🧭 측면 ("비슷한 흐름"보다 위): ' + X.cross.join(' // ').slice(0, 200));
  ok('S3', one(X.build) === 1 && X.build.some(x => /^#warn:🧭 패스 성공 68%/.test(x)), '점유 40 · 패스 68% → 🧭 빌드업: ' + X.build.join(' // ').slice(0, 200));
  ok('S4', one(X.block) === 1 && /^#warn:🧭 점유 66%에 xG 0.35 · 두 줄/.test(X.block[0]) && one(X.basic) === 1, '점유 66 · xG 0.35 → 🧭 두 줄 수비 (경기 중 기본 숫자만 있어도): ' + X.block.join(' // ').slice(0, 200) + ' || basic: ' + X.basic.join(' // ').slice(0, 200));
  ok('S5', one(X.calm) === 0, '앞서고 xG도 앞서면 상황 카드 없음: ' + X.calm.join(' // ').slice(0, 160));
  ok('S6', one(X.chase) === 1 && /따라가야/.test(X.chase.filter(x => x[0] === '#')[0] || '') && !/라인을 한 칸 내리/.test(X.chase.filter(x => x[0] === '#')[0] || ''), '0-1 지는 중 뒷공간: 라인 내리기 대신 따라가는 법 (ht-chase 같은 말): ' + (X.chase.filter(x => x[0] === '#')[0] || '').slice(0, 160));
  ok('S7', Object.keys(X).every(k => X[k].length <= 3), '조언은 늘 3개까지: ' + Object.keys(X).map(k => k + ' ' + X[k].length).join(' · '));
  ok('ERR', errs.length === 0, '화면 오류 ' + errs.join(' | '));
  console.log(pass + '/' + n); await b.close(); srv.kill(); process.exit(pass === n ? 0 : 1);
})();
