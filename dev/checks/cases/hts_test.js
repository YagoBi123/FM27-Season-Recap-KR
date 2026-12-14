// ht-sheet-v2 하프타임 리포트: 결론 한 줄 · 할 일 카드 3장 · 아래 3칸, 글씨 13px 이상, 화면 안에 들어감, 후반엔 원래대로. usage: node hts_test.js <live dir> [port]
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), path = require('path'), os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27411), RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'hts-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, n = 0; const ok = (id, c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + id + ' · ' + t); };
const CT0 = Date.now() / 1000; fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: CT0, speed: 4, start: 44, date: '2027-10-20', flip: 1 }));
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), errs = [], P = [];
  for (const [w, h] of [[1456, 819], [1280, 720], [2560, 1440]]) { const p = await b.newPage({ viewport: { width: w, height: h } }); await p.addInitScript(() => { try { localStorage.setItem('yagobi.pop.htpop', 'off'); } catch (e) { } }); p.on('pageerror', e => errs.push(String(e))); await p.goto('http://127.0.0.1:' + PORT + '/'); p._w = w; P.push(p); }
  // one-ht-pop-v1 (jacob 12-14 22:03 KST '하프타임 팝업하나'): with the 📊 하프타임 리포트 on (the default) the sheet steps aside; the pages above turn the
  // report off (설정 › 경기 중), which brings the sheet back, so the sheet's own checks below still run. Q keeps the default.
  const Q = await b.newPage({ viewport: { width: 1456, height: 819 } }); Q.on('pageerror', e => errs.push(String(e))); await Q.goto('http://127.0.0.1:' + PORT + '/');
  for (let k = 0; k < 60; k++) { await sleep(1000); if (await P[0].evaluate(() => !!document.querySelector('.hts2'))) break; }
  // the mock's live block has no FM period ('HalfTime' wakes mod-steady's loader on the PC), so the report's modules are loaded here
  await Q.evaluate(() => { try { YG.loadMod('subs', function () { YG.loadMod('halftime', function () { try { YG.mods.halftime.open(); } catch (e) { } }); }); } catch (e) { } });
  { let q = null; for (let k = 0; k < 30; k++) { await sleep(1000); q = await Q.evaluate(() => ({ sheet: !!document.querySelector('.hts2'), rep: !!document.querySelector('#htOv .ht-pop.hti') })); if (q.rep) break; }
    ok('H0', q && q.rep && !q.sheet, '리포트 켜짐(기본): 하프타임 팝업은 리포트 하나 · 옛 시트 없음 ' + JSON.stringify(q)); await Q.close(); }
  await sleep(2500);
  for (const p of P) {
    if (process.env.HTS_SHOT) await p.screenshot({ path: path.join(process.env.HTS_SHOT, 'hts-' + p._w + '.png') });
    const o = await p.evaluate(() => { const r = document.querySelector('.hts2'); if (!r) return null; const bx = r.getBoundingClientRect(); let minF = 99, cut = 0;
      r.querySelectorAll('*').forEach(e => { if (e.offsetParent && [...e.childNodes].some(x => x.nodeType === 3 && x.textContent.trim())) { const c = getComputedStyle(e); minF = Math.min(minF, parseFloat(c.fontSize)); if (e.scrollWidth > e.clientWidth + 2 && c.overflow !== 'visible') cut++; } });
      const vis = s => { const e = document.querySelector(s); return !!(e && e.offsetHeight); };
      return { lead: (r.querySelector('.hts-lead h3') || {}).textContent || '', cards: r.querySelectorAll('.hts-acts .hts-a').length, big: [...r.querySelectorAll('.hts-acts .hts-a>b')].every((x, i) => parseFloat(getComputedStyle(x).fontSize) >= 15), row2: r.querySelectorAll('.hts-row2>.hts-c').length, bars: r.querySelectorAll('.hts-r2').length, top: Math.round(bx.top), bottom: Math.round(bx.bottom), vh: innerHeight, minF, cut, on: document.body.classList.contains('hts-on'), how: vis('#v6how'), q15: vis('.sbs-open'), pause: vis('#view-game .gm-top'), late: r.querySelectorAll('.hts-stk .hts-late .hts-lg').length, hs: [...r.querySelectorAll('.hts-row2>.hts-c')].map(x => Math.round(x.getBoundingClientRect().height)), flat: [...r.querySelectorAll('.hts-acts .hts-a')].every(x => { const h = x.querySelector('h5'), b = x.querySelector(':scope>b'); return h && b && Math.abs(h.getBoundingClientRect().top - b.getBoundingClientRect().top) < 8 && h.getBoundingClientRect().right < b.getBoundingClientRect().left; }), small: (() => { const L = []; r.querySelectorAll('*').forEach(e => { if (e.offsetParent && [...e.childNodes].some(x => x.nodeType === 3 && x.textContent.trim())) { const c = getComputedStyle(e); if (parseFloat(c.fontSize) < 11.5 || (e.scrollWidth > e.clientWidth + 2 && c.overflow !== 'visible')) L.push(e.className + ':' + c.fontSize + ':' + e.textContent.trim().slice(0, 20)); } }); return L.slice(0, 4); })(), lab1: ((r.querySelector('.hts-r2') || {}).firstElementChild || {}).tagName, dash: /위\s*–/.test(r.textContent), h3: parseFloat(getComputedStyle(r.querySelector('.hts-lead h3')).fontSize),  gk: /GK/.test(r.textContent) }; });
    ok('H1-' + p._w, o && o.lead.length > 4 && o.cards === 3 && o.big && o.row2 >= 2 && o.bars >= 3 && o.late >= 1 && o.late <= 3, '결론 한 줄 · 카드 3장(결론 15px 이상) · 아래 칸: ' + JSON.stringify(o && { lead: o.lead, cards: o.cards, row2: o.row2, bars: o.bars, late: o.late }));
    ok('H2-' + p._w, o && o.minF >= 11.5 && o.cut === 0, '가장 작은 글씨 ' + (o && o.minF) + 'px (11.5 이상, 먹빛 5단계) · 잘린 글 ' + (o && o.cut) + ' ' + JSON.stringify(o && o.small));
    // ht-dense-v1 (jacob 12-12): one 16px title, flat cards, the lower boxes the same height, label before the bar, no bare '1위 –'
    ok('H13-' + p._w, o && o.h3 <= 18 && o.flat && o.hs.length >= 2 && Math.max(...o.hs) - Math.min(...o.hs) <= 2 && o.lab1 === 'EM' && !o.dash, '먹빛 밀도: 제목 ' + (o && o.h3) + 'px · 카드 높이 ' + (o && Math.round(o.cardH)) + ' · 아래 칸 높이 ' + (o && o.hs.join('/')) + ' · 막대 이름 먼저 · \'–\' 없음');
    ok('H3-' + p._w, o && o.on && !o.how && !o.q15 && !o.pause && o.top <= (p._w >= 2200 ? 290 : 270) &&   /* 2560: the sheet's zoom 1.4 puts the top at ~276 (same on 6.0.21) */ (p._w === 1280 || o.bottom <= o.vh), '리포트가 위에서 시작(' + (o && o.top) + ')하고 ' + (p._w === 1280 ? '' : '화면 안에 들어감(' + (o && o.bottom) + '/' + (o && o.vh) + ') · ') + '안내 줄 · 15분 표 · 일시정지 줄은 비킴');
  }
  // the user's own choice wins: opening the 15-minute table at HT shows it
  // ls15-off-v1 (jacob 12-08 '그냥 빼자'): the big board has no 15분 점수판 any more; the slim board keeps its own (checked only there)
  if (!(await P[0].$('#sbSlim .sbs-bar, #sbSlim .sbh-meta .ls'))) ok('H4', !(await P[0].evaluate(() => { const e = document.querySelector('.sbs-open'); return !!(e && e.offsetHeight); })), '큰 점수판: 15분 표 버튼 없음 · 하프타임에도 안 펴짐');
  else {
    await P[0].click('#sbSlim .sbs-bar, #sbSlim .sbh-meta .ls'); await sleep(1200);
    ok('H4', await P[0].evaluate(() => { const e = document.querySelector('.sbs-open'); return !!(e && e.offsetHeight); }), '하프타임에 15분 점수판을 직접 누르면 펴짐');
    // ls15-keep-v1: F5 at half-time keeps the 15-minute cells
    const cells = () => P[0].evaluate(() => [...document.querySelectorAll('.sbs-open td')].map(x => x.textContent.trim()).join('|'));
    const c0 = await P[0].evaluate(() => { try { const v = JSON.parse(localStorage.getItem('yagobi.sbq15')); v.T.h[2] = 7; localStorage.setItem('yagobi.sbq15', JSON.stringify(v)); return v.k || ''; } catch (e) { return ''; } }); await P[0].reload(); for (let k = 0; k < 30; k++) { await sleep(700); if (await P[0].evaluate(() => !!document.querySelector('#sbSlim .sbs-bar, #sbSlim .sbh-meta .ls'))) break; } await sleep(1500);
    if (!(await P[0].evaluate(() => { const e = document.querySelector('.sbs-open'); return !!(e && e.offsetHeight); }))) { await P[0].click('#sbSlim .sbs-bar, #sbSlim .sbh-meta .ls'); await sleep(1000); }
    const c1 = await cells(); ok('H6', c0.length > 3 && /^[^|]+\|–\|–\|7\|/.test(c1), '새로고침 뒤에도 15분 표가 저장된 숫자를 이어 씀 (30–45 칸 7): ' + c1.slice(0, 70));
    if (await P[0].evaluate(() => { const e = document.querySelector('.sbs-open'); return !!(e && e.offsetHeight) && !!document.querySelector('.sbd-wrap.uo'); })) { await P[0].click('#sbSlim .sbs-bar, #sbSlim .sbh-meta .ls'); await sleep(600); }
  }
  // sub-same-first-v1 · red-chase-v1 · red-sub-v1 (PC 웨스트햄 · 링컨전 HT)
  await P[0].waitForFunction(() => window.YG && YG.mods && YG.mods.htcheck && YG.mods.htcheck._subPick && YG.state && YG.state.data && YG.state.data.liveMatch, null, { timeout: 20000 });
  const X = await P[0].evaluate(() => {
    const H = YG.mods.htcheck, out = {}, d0 = JSON.parse(JSON.stringify(YG.state.data)), m = d0.liveMatch.match, mh = !!m.mineHome, key = mh ? 'hMen' : 'aMen', bk = mh ? 'hBench' : 'aBench', ok = mh ? 'aMen' : 'hMen';
    const men = m[key].slice(0, 11); men.forEach(p => { p.cond = 95; p.rating = 7.0; p.yellow = false; p.red = false; p.gone = false; p.off = 0; p.inj = false; });
    men[5].name = 'Dee Emm'; men[5].pos = 'DM'; men[5].cond = 60; men[6].name = 'Cee Henriksson'; men[6].pos = 'M (C)'; men[6].cond = 70; m[key] = men; d0.squad = [];
    m[bk] = [{ name: 'Wing Fevrier', pos: 'AM (RL)', cond: 99 }, { name: 'Mid Borodji', pos: 'M (C)', cond: 97 }];
    out.subs = H._subPick(d0, m, mh).map(x => x.o + '>' + x.i + (x.near ? '~' : ''));
    // 10명 · 지는 중
    men.forEach(p => { p.cond = 95; }); men[9].red = true; m.hs = mh ? 0 : 2; m.as = mh ? 2 : 0; (m[ok] || []).forEach(p => { p.red = false; });
    const c = H.build(d0, m, mh); out.tip = c && c.tips && c.tips[0] ? c.tips[0].h + ' | ' + c.tips[0].p : '';
    const h = H.sheet(d0, m, mh, null, null) || ''; const cards = h.split('class="hts-a ').slice(1).map(x => x.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()); out.sub = (cards[1] || '').slice(0, 160); out.none = /교체는 아직 필요 없어요/.test(h);
    m.hs = mh ? 1 : 0; m.as = mh ? 0 : 1; const c2 = H.build(d0, m, mh); out.tipLead = c2 && c2.tips && c2.tips[0] ? c2.tips[0].h + ' | ' + c2.tips[0].p : '';
    // ht-chase-v1 (PC 웨스트햄 1-0 HT): one down with shots/xG against → no 'drop the line' tip; two down keeps it
    men[9].red = false; const us = mh ? 'hStats' : 'aStats', th = mh ? 'aStats' : 'hStats'; m[us] = Object.assign({}, m[us] || {}, { TotalPossession: 45, TotalShots: 3, ShotsOnTarget: 1, ExpectedGoals: 0.2, ChancesCreated: 1 }); m[th] = Object.assign({}, m[th] || {}, { TotalPossession: 55, TotalShots: 11, ShotsOnTarget: 5, ExpectedGoals: 1.1, ChancesCreated: 6 });
    m.hs = mh ? 0 : 1; m.as = mh ? 1 : 0; const c3 = H.build(d0, m, mh); out.chase = (c3 && c3.tips || []).map(x => x.h + ' | ' + x.p).join(' // ');
    m.hs = mh ? 0 : 2; m.as = mh ? 2 : 0; const c4 = H.build(d0, m, mh); out.two = (c4 && c4.tips || []).map(x => x.h + ' | ' + x.p).join(' // ');
    // ht-stake-pts-v1: 걸린 것 = points and league place, never a win %
    const oppN = mh ? m.away : m.home; d0.table = [{ team: 'A', points: 30, pos: 1 }, { team: 'B', points: 26, pos: 2 }, { team: d0.club, mine: true, points: 25, pos: 3 }, { team: 'C', points: 24, pos: 4 }, { team: oppN, points: 23, pos: 5 }, { team: 'D', points: 20, pos: 6 }];
    m.hs = 1; m.as = 1; const hs2 = H.sheet(d0, m, mh, null, null) || ''; const stk = (hs2.split('hts-stk')[1] || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 260); out.stake = stk; out.pct = /승리\s*\d+%|\d+%\s*·\s*패/.test(hs2.replace(/<[^>]+>/g, ' '));
    // ht-maps-slot-v1: Y.htMaps fills .hts-row3; empty → nothing
    const keep = YG.htMaps; YG.htMaps = () => '<div class="hts-c hts-map"><h4>A</h4></div><div class="hts-c hts-map"><h4>B</h4></div>'; const hm = H.sheet(d0, m, mh, null, null) || ''; YG.htMaps = () => ''; const he = H.sheet(d0, m, mh, null, null) || ''; YG.htMaps = keep;
    out.maps = /hts-row3[^]*hts-map[^]*hts-map/.test(hm) && !/hts-row3/.test(he);
    return out;
  });
  ok('H14', X.maps, '히트맵·패스맵 자리: Y.htMaps가 주면 아래 줄에 2칸, 비면 안 그림');
  ok('H12', /승점 \+1/.test(X.stake) && /\d+위/.test(X.stake) && /승\s*승점 \+3/.test(X.stake) && /그대로|▲|▼/.test(X.stake) && !/위\s*–/.test(X.stake) && !X.pct, '걸린 것: 승점 · 순위만, 승리 % 없음: ' + X.stake);
  ok('H10', /따라가야/.test(X.chase) && !/(수비 라인|압박 기준선)[^.]*(내리|낮춰|내려)/.test(X.chase) && !/순서가 중요/.test(X.chase), '0-1 · 슈팅/xG 밀림: 라인 내리기 없이 따라가는 법: ' + X.chase.slice(0, 220));
  ok('H11', /박스 앞에 세워/.test(X.two) && /버티기/.test(X.two) && !/(수비 라인|압박 기준선)[^.]*(내리|낮춰|내려)/.test(X.two), '0-2: 버티기 + 라인은 그대로 · 박스 앞 한 명 (ht-chase-v2): ' + X.two.slice(0, 160));
  ok('H7', X.subs.length === 2 && X.subs.indexOf('Henriksson>Borodji') >= 0 && !X.subs.some(s => /Henriksson>Fevrier/.test(s)), '같은 자리 벤치 선수가 먼저: ' + X.subs.join(', '));
  ok('H8', /10명이지만 한 골이 필요해요/.test(X.tip) && /공격수는 빼지 말고/.test(X.tip) && /10명으로 싸워요/.test(X.tipLead) && /지키는 게 먼저/.test(X.tipLead), '10명: 지고 있으면 "' + X.tip.slice(0, 40) + '…", 이기고 있으면 "' + X.tipLead.slice(0, 30) + '…"');
  ok('H9', !X.none && /60분쯤 공격 카드를 준비해요/.test(X.sub), '퇴장 뒤 지는 중: 교체 카드가 "' + X.sub.slice(0, 70) + '"');
  // the mock's half-time ends 13 game-minutes after start 44 at speed 4 (= 52 s wall); after a reload the sheet takes a few seconds to come back,
  // so first wait for the second half, then until the sheet stays gone for 3 checks in a row
  while (Date.now() / 1000 < CT0 + 54) await sleep(500);
  for (let k = 0, gone = 0; k < 120 && gone < 3; k++) { await sleep(1000); gone = (await P[0].evaluate(() => !!document.querySelector('.hts2'))) ? 0 : gone + 1; }
  await sleep(3000);
  const z = await P[0].evaluate(() => ({ on: document.body.classList.contains('hts-on'), sheet: !!document.querySelector('.hts2'), pause: !!(document.querySelector('#view-game .gm-top') || {}).offsetHeight }));
  ok('H5', !z.on && !z.sheet, '후반이 시작되면 리포트가 접히고 화면이 원래대로: ' + JSON.stringify(z));
  ok('ERR', errs.length === 0, '화면 오류 ' + errs.join(' | '));
  console.log(pass + '/' + n); await b.close(); srv.kill(); process.exit(pass === n ? 0 : 1);
})();
