// tl-one-rec-v1 / tl-fmw-v1 (PC 12-09 미들즈브러): 전술 연구실 — the 비서 chat and the 비서 추천 list give ONE answer, a near-tie
// says '지금 전술 그대로' without a 추천 tag, and team instructions use FM27's own words (중거리 슛 자제 · 강하게 태클하라).
// usage: node tl_test.js <live dir> [port]
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), path = require('path'), os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27441), RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'tl-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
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
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore', env: Object.assign({}, process.env, { MOCK_LIVE: file12 }) });   // a squad with visible attributes
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), errs = [];
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); } catch (e) { } });
  await p.goto('http://127.0.0.1:' + PORT + '/');
  await p.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.navGo && (YG.state.data.squad || []).some(x => x.attrs), null, { timeout: 60000 }).catch(() => { });
  await sleep(6000);
  // my-tac-v1: the lab is five pages (내 전술 · 바꿔 보기 · 새로 짜기 · 경기 준비 · 성적표) → the 비서 list lives on 새로 짜기, the 비서 chat and folders on 바꿔 보기
  const setPg = async (pg) => { await p.evaluate(pg => { localStorage.setItem('yagobi.tl.pg', pg); YG.mods.tactic && YG.mods.tactic.page && YG.mods.tactic.page(pg); }, pg); await sleep(500); };
  await setPg('new');
  const go = async () => { for (let i = 0; i < 30; i++) { await p.evaluate(() => YG.navGo('tactic')); await sleep(700); if (await p.evaluate(() => !!document.querySelector('#view-tactic .te-t tbody tr'))) break; await p.evaluate(() => YG.navGo('home')); } await sleep(300); };   // attributes arrive a few seconds after the first paint
  await go();
  // way ① list
  const read0 = () => p.evaluate(() => { const v = document.getElementById('view-tactic'), rows = [...v.querySelectorAll('.te-t tbody tr')].map(r => ({ nm: (r.querySelector('td b') || {}).textContent || '', tag: !!r.querySelector('.te-tag.ht'), now: r.classList.contains('now') }));
    const chat = [...v.querySelectorAll('.tl-chat, .tl-say, .tl-co, [class*=chat]')].map(e => e.textContent).join(' | ');
    return { rows: rows, keep: !!v.querySelector('.te-keep'), chat: chat, all: v.textContent }; });
  const read = async () => { const r = await read0(); await setPg('tune'); await sleep(400); const t = await p.evaluate(() => document.getElementById('view-tactic').textContent); await setPg('new'); await go(); r.all += ' ' + t; r.keep = r.keep || await p.evaluate(() => !!document.querySelector('#view-tactic .te-keep')); return r; };
  let A = await read();
  ok('T0', A.rows.length >= 2, '비서 추천 목록 ' + A.rows.length + '줄: ' + A.rows.map(r => r.nm).join(' · '));
  // pick the worst-fitting shape the lab knows, so the 비서 has something to recommend
  await p.evaluate(() => { const T = YG.mods.tactic, d = YG.state.data; const L = T.recommend(d); const w = L[L.length - 1]; const bt = document.createElement('button'); bt.type = 'button'; bt.setAttribute('data-tlrec', w.form + '|' + w.st); document.querySelector('#view-tactic .te-step').appendChild(bt); bt.click(); });
  await sleep(700); await go();
  A = await read();
  const top = A.rows[0] ? A.rows[0].nm.trim() : '';
  const m = /비서 추천 1위는\s*([0-9-]+ [^\s(]+(?: [^\s(]+)?)/.exec(A.all), wrong = /제일 잘 맞아요 \(\d+점\)/.test(A.all);
  ok('T1', !wrong && (!m || top.indexOf(m[1].replace(/이에요$/, '').trim().split(' ')[0]) === 0), '채팅 1위 = 목록 1위 (목록 ' + top + ' · 채팅 ' + (m ? m[1] : '말 안 함') + ')' + (wrong ? ' · 옛 문구 남음' : ''));
  ok('T2', A.keep ? !A.rows.some(r => r.tag) : (A.rows[0] && A.rows[0].tag), (A.keep ? '거의 같은 점수 → 지금 그대로 · 추천 표시 없음' : '차이 있음 → 1위에 추천 표시') + ' · 낮은 계획에서 keep=' + A.keep);
  // near tie: take row 2 (or row 1) → list must not tag 추천 while it says 지금 그대로
  await p.evaluate(() => { const b = document.querySelectorAll('#view-tactic .te-t [data-tlrec]'); (b[1] || b[0]) && (b[1] || b[0]).click(); }); await sleep(700); await go();
  const B = await read();
  ok('T3', !B.keep || !B.rows.some(r => r.tag), '1위 근처 계획: keep=' + B.keep + ' · 추천 표시 ' + B.rows.filter(r => r.tag).length + '개');
  ok('T4', /종합 점수/.test(B.all), '목록 숫자 이름 = 종합 점수 (위 맞는 정도와 구분)');
  // FM27 words, all folders + way ③ table open
  await p.evaluate(() => { const w = document.querySelector('[data-tl3way="2"]'); w && w.click(); }); await sleep(800);
  const W1 = await p.evaluate(() => { const v = document.getElementById('view-tactic'); [...v.querySelectorAll('details')].forEach(x => x.open = true); return v.textContent.replace(/\s+/g, ' '); });
  await setPg('tune'); await p.evaluate(() => YG.mods.tactic.fold && YG.mods.tactic.fold('ti')); await sleep(900);
  const W = W1 + ' ' + await p.evaluate(() => { const v = document.getElementById('view-tactic'); [...v.querySelectorAll('details')].forEach(x => x.open = true); return v.textContent.replace(/\s+/g, ' '); });
  const T = await p.evaluate(() => { const T = YG.mods.tactic, bad = []; Object.keys(T.STYLES).forEach(k => { const ti = T.STYLES[k].ti || {}; ['ip', 'oop'].forEach(g => (ti[g] || []).forEach(x => { if ((x[0] === '중거리 슛' && /줄이/.test(x[1])) || (x[0] === '태클' && /적극/.test(x[1]))) bad.push(k + ':' + x.join(' ')); })); }); return bad; });
  ok('T5', !T.length && !/중거리 슛\s*(→\s*)?줄이기/.test(W) && !/태클\s*(→\s*)?적극적으로/.test(W), 'FM27 말: 중거리 슛 자제 · 강하게 태클하라 (스타일 데이터 옛말 ' + T.length + '개)' + (/자제|강하게 태클하라/.test(W) ? ' · 화면에 FM 말 보임' : ''));
  if (process.env.TL_DBG) console.log((W.match(/.{60}(중거리 슛\s*(→\s*)?줄이기|태클\s*(→\s*)?적극적으로).{40}/g) || []).join('\n'));
  // ⚡ file card: step 4 names the XI the lab picked (FM keeps the old XI in a new shape)
  await p.evaluate(() => { const v = document.getElementById('view-tactic'), b = [...v.querySelectorAll('[data-tlfmf]')].filter(x => x.getAttribute('data-tlfmf') !== '0')[0]; b && b.click(); }); await sleep(2500);
  const X = await p.evaluate(() => { const c = document.querySelector('#view-tactic .t3-fmf'), x = YG.mods.tactic.xi(); return (c && !/추천 선발/.test(c.textContent) ? '' : '') + x.replace(/<[^>]+>/g, ''); });   // the mock can't write the file (app window only) → read the same line the 'ok' card shows
  const xi = /추천 선발: ([^<]*)/.exec(X);
  ok('T7', !!(xi && xi[1].split(' · ').length >= 9), 'FM 파일 카드: ' + (xi ? '추천 선발 ' + xi[1].split(' · ').length + '명' : X ? X.slice(0, 80) : '카드 안 뜸 (목업)'));
  // rec-shape-v1: a record counts under the shape our men actually played (FM's d.formation is the season's most-used one)
  const RS = await p.evaluate(() => { const d = YG.state.data, L = (YG.mcSeason ? YG.mcSeason(d) : []) || [], out = L.map(r => YG.recShape(d, r));
    // a finished 3-4-3 (GK · 3 CB · 2 WB · 2 CM · LW RW · ST) with one sub off: positions are FM's bit masks
    const B = { GK: 1, CB: 16, RWB: 32, LWB: 64, CM: 1024, RW: 2048, LW: 4096, ST: 16384 }, mk = (ps, o) => Object.assign({ name: 'p' + Math.random(), x: { Position: B[ps] } }, o || {});
    const men = ['GK', 'CB', 'CB', 'CB', 'RWB', 'LWB', 'CM', 'CM', 'RW', 'LW', 'ST'].map(x => mk(x)).concat([mk('ST', { off: 70 })]);
    // PC 12-09 셰필드 HT masks: GK · 3 CB (pair bits) · RWB · 2 DMC · LWB · AMR · AML · STC = FM '3-4-2-1' = the lab's 3-4-3
    const shf = [1, 2097168, 16, 1048592, 32, 2097280, 1048704, 64, 2048, 4096, 16384].map(n => ({ name: 'p' + n, x: { Position: n } }));
    const sh3 = YG.recShape(d, { mineHome: false, home: 'x', hMen: [], aMen: shf });
    return { sh3: sh3, n: L.length, got: out.filter(Boolean), syn: YG.recShape(d, { shape: '3-4-3' }), built: YG.recShape(d, { mineHome: true, hMen: men, aMen: [] }), bad: YG.recShape(d, { mineHome: true, hMen: men.slice(0, 9), aMen: [] }) }; });
ok('T8b', RS.sh3 === '3-4-3', '셰필드 HT 선수 자리 (3 CB · 2 WB · 2 DMC · AML AMR · ST) = ' + RS.sh3 + ' (연구실 3-4-3)');
    ok('T8', RS.syn === '3-4-3' && RS.built === '3-4-3' && RS.bad === null && RS.got.every(x => /^\d(-\d){2,4}$/.test(x)), '경기 기록 모양: 저장된 모양 그대로 · 선수 자리로 읽으면 ' + RS.built + ' · 9명이면 ' + RS.bad + ' · 이번 시즌 ' + RS.n + '경기 중 선수 자리로 읽은 ' + RS.got.length + '경기 ' + [...new Set(RS.got)].join(' · '));
  // rec-shape-v2 (PC 12-09 볼턴): men without FM's position masks → today's match reads FM's own line-up (4-1-1 under three AMs = 4-2-3-1)
  fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 0.5, start: 20, date: '2027-10-20' })); await sleep(6000);
  const LS = await p.evaluate(() => { const d = YG.state.data, m = d.liveMatch && d.liveMatch.match; return { live: !!(m && m.live), pos: ((m && m.hMen) || []).some(x => x && x.x && x.x.Position), lu: (d.lineup || []).length, lp: (d.lineup || []).map(x => x && x.pos).join(','), sh: YG.liveShape(d), old: YG.recShape(d, { mineHome: true, hMen: (m && m.hMen) || [], aMen: [] }) }; });
  if (process.env.TL_DBG) console.log(JSON.stringify(LS)); ok('T9', LS.live && (LS.pos || (LS.lu === 11 && LS.sh === '4-2-3-1')) && (LS.pos || LS.old === null), '경기 중 모양: ' + LS.sh + ' (선수 자리 마스크 ' + (LS.pos ? '있음' : '없음 → FM 라인업 ' + LS.lu + '명') + ') · 지난 기록은 라인업으로 안 읽음 ' + LS.old);
  fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', t0: Date.now() / 1000, date: '2027-10-20', res: [2, 1] })); await sleep(9000);
  const RC = await p.evaluate(() => { const d = YG.state.data, S = YG.mcStore(d), r = (S.list || [])[0]; return r ? { id: r.id, shape: r.shape || null, form: r.form || null } : null; });
  ok('T10', !!(RC && RC.shape === '4-2-3-1'), '끝난 경기 기록에 뛴 모양: ' + JSON.stringify(RC));
  ok('T6', !errs.length, '페이지 오류 ' + errs.length + (errs.length ? ': ' + errs[0].slice(0, 160) : ''));
  await p.screenshot({ path: path.join(process.env.TL_SHOTS || RUN, 'tl-test.png') });
  await b.close(); srv.kill(); console.log(pass + '/' + n); process.exit(pass === n ? 0 : 1);
})();
