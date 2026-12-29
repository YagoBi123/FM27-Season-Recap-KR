// fcp-v1 (6.0.9 · jacob 12-11 card "①②③ + ④"): mod-fcplus.js — YagoBet 반응 · 누르는 투표 · 다른 경기 속보 · 응원가 떼창.
// A whole mock match (2-1) in the 매치센터 채팅 tab + the overlay window. usage: node fcp_test.js <live dir> [unused-port] [shot dir]
const { withCase } = require('./r2_mock.cjs');
const path = require('path'), SHOT = process.argv[4] || '';
withCase(process.argv[2], async ({url: U, ctl: send, browser: b}) => {
  const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, n = 0; const ok = (id, c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + id + ' · ' + t); };
  const play = (start, speed, period) => send({ mode: 'live', whistle: true, t0: Date.now() / 1000, speed, start, date: '2027-10-20', others: 1, period });
  play(1, 1e6);  // keep the score still through the bet and chant checks
  const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1600, height: 900 } });
  await ctx.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.lcol2', 'chat'); if (!localStorage.getItem('yagobi.fanchat')) localStorage.setItem('yagobi.fanchat', JSON.stringify({ sys: false, peek: false }));   /* chat-peek-v1 holds our room 20 s after a goal (chatpeek_test.js) · sys-v1: the regular's promise box ('나도') would sit in the pinned slot these poll checks read */ if (!localStorage.getItem('yagobi.overlay')) localStorage.setItem('yagobi.overlay', JSON.stringify({ when: 'match', on: true })); } catch (e) { } });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e)));
  await p.goto(U + '/');
  await p.waitForFunction(() => window.YG && YG.state && YG.state.data, null, { timeout: 60000 });
  await p.evaluate(() => { const g = document.querySelector('[data-go="game"]'); if (g) g.click(); });
  await p.waitForSelector('.card.fc[data-fc]', { timeout: 30000 });
  await p.waitForFunction(() => window.YG && YG.fcPlus && YG.fcBet, null, { timeout: 25000 });
  const L0 = await p.evaluate(() => ({ plus: !!YG.fcPlus, bet: typeof YG.fcBet, ov: [...document.scripts].some(s => /mod-fcplus/.test(s.src)) }));
  ok('L1', L0.plus && L0.bet === 'function' && L0.ov, '경기가 열리면 mod-fcplus.js를 그때 불러요 (YG.fcBet 준비) ' + JSON.stringify(L0));
  const A = () => p.evaluate(() => !!YG.fcPlus.A);
  ok('L2', await A(), '채팅 방이 모듈과 연결됨');
  // ① YagoBet — pin-v1: these sit in ONE slot on top of the chat (not chat lines), newest first
  const pinTxt0 = () => p.evaluate(() => { const x = document.querySelector('.card.fc .fc-pxpin .fc-m.px'); return x ? x.className.replace(/.*pxc-(\w+).*/, '$1') + '|' + x.textContent.trim() : ''; });
  const pinTxt = async category => {
    await p.waitForSelector('.card.fc .fc-pxpin .fc-m.px.pxc-' + category, { timeout: 6400 });
    return pinTxt0();
  };
  // Include replies that name only a club. Check each full queued message against actual chat.
  await p.evaluate(() => {
    window.betReplies = [];
    window.bet = (kind, data) => {
      const C = YG.fcPlus.A.C(), before = new Set(C.q);
      if (!YG.fcBet(kind, data)) throw Error('bet: ' + kind);
      for (const m of C.q) if (!before.has(m) && m.who && m.tpl) betReplies.push(m.tpl);
    };
  });
  await p.evaluate(() => bet('upset', { home: '별빛', away: '은하', hs: 0, as: 2, min: 61, legNo: 2 })); const b1 = await pinTxt('warn');
  ok('B1', /^warn\|📢 이변 경보 · 별빛 0-2 은하 \(61'\) · 내 YagoBet 2번째 경기/.test(b1), '이변 경보 = 위 고정 칸 ' + JSON.stringify(b1));
  await p.evaluate(() => bet('cashout', { odds: 2.4, coins: 96 })); const b2 = await pinTxt('cash');
  ok('B2', /^cash\|💸 조기 정산 · ×2\.4에서 멈췄어요 \(\+96 Y\)/.test(b2), '조기 정산이 칸을 이어받아요 ' + JSON.stringify(b2));
  await p.evaluate(() => bet('hit', { legs: 3, odds: 5.4, coins: 270, picks: ['노을 승', '다솜 무', '온누리 승'] })); const b3 = await pinTxt('hit');
  ok('B3', /^hit\|.*3경기 다 맞힘 ×5\.4 · \+270 Y.*다솜 무/.test(b3), '적중 인증 블록 ' + JSON.stringify(b3));
  await p.waitForFunction(() => YG.mods.fanchat._debug().msgs.filter(m => m.who && betReplies.some(t => (m.html || '').includes(t))).length >= 3, null, { timeout: 14000 });
  const B = await p.evaluate(() => { const C = YG.mods.fanchat._debug(); return { slots: document.querySelectorAll('.card.fc .fc-pxpin .fc-m.px').length, inRows: document.querySelectorAll('.card.fc .fc-rows .fc-m.px:not(.pxc-ch)').length, fans: C.msgs.filter(m => m.who && betReplies.some(t => (m.html || '').includes(t))).length, pop: document.querySelectorAll('.fc-al').length }; });
  ok('B4', B.slots === 1 && B.inRows === 0 && B.fans >= 3 && !B.pop, '고정 칸은 하나 · 채팅 줄엔 안 섞임 · 팬 답은 채팅에 (' + B.fans + '줄) · 팝업 0 ' + JSON.stringify(B));
  // ③ 다른 경기 속보
  await p.evaluate(() => { const F = YG.fcPlus, d = YG.state.data, m = d.liveMatch.match, mh = m.mineHome != null ? !!m.mineHome : m.home === d.club, sn = F.A.C().snap;
    F.run('os', F.A, { home: '다솜', away: '해돋이', h: 1, a: 1, time: '78:12', d, m, mh, us: sn.us, ts: sn.ts }); });
  await sleep(1500); const O1 = await p.evaluate(() => { const C = YG.mods.fanchat._debug(), x = C.msgs.filter(m => m.px && m.px.pin && /다솜/.test(m.px.tx || '')).pop(), d = document.createElement('div'); if (!x) return ''; d.innerHTML = YG.fcPlus.row(x); return 'news|' + d.textContent.trim(); });
  ok('O1', /^news\|⚡ 다른 경기 · 다솜 1-1 해돋이 \(78'\)/.test(O1), '다른 경기 속보 = 고정 칸 (리그면 이대로 순위까지) ' + JSON.stringify(O1));
  // ④ 응원가: one row, × N counts up
  await p.evaluate(() => { const F = YG.fcPlus, C = F.A.C(); C.pxd = C.pxd || {}; C.pxd.chM = -99; C.pxd.ch = 0; F._chant(F.A, Object.assign({}, C.snap, { min: 30 }), 'ch', { cs: F.A.cs() }); });
  await sleep(1400); const c1 = await p.evaluate(() => { const r = [...document.querySelectorAll('.card.fc .fc-rows .pxc-ch')].pop(); return r ? r.textContent.trim() : ''; });
  await sleep(6000); const c2 = await p.evaluate(() => { const r = [...document.querySelectorAll('.card.fc .fc-rows .pxc-ch')].pop(); return r ? r.textContent.trim() : ''; });
  const nOf = t => +((t.match(/×\s*([\d,]+)/) || [0, '0'])[1].replace(/,/g, ''));
  ok('C1', c1 && /^♪ /.test(c1) && nOf(c2) > nOf(c1) && nOf(c2) >= 12, '응원가 한 줄 · 참여 수가 올라가요 ' + JSON.stringify([c1, c2]));
  const cRows = await p.evaluate(() => { const C = YG.mods.fanchat._debug(), last = C.msgs.filter(m => m.px && m.px.c === 'ch').pop(); return C.msgs.filter(m => m.who && last && m.html.indexOf(last.px.tx) >= 0).length; });
  ok('C2', cRows === 0, '같은 응원가 말을 여러 줄로 도배하지 않아요');
  // 🛍 코인샵 '🎵 응원가 한 곡' (YG.fcUse('chant'))
  const own = await p.evaluate(() => { const F = YG.fcPlus, C = F.A.C(); let used = 0; const old = YG.fcUse; YG.fcUse = k => k === 'chant' && !used++ ? true : false; C.pxd.mine = 0; C.pxd.chM = -99; C.pxd.ch = 0; F._chant(F.A, Object.assign({}, C.snap, { min: 40 }), 'ch', { cs: F.A.cs() }); YG.fcUse = old; return used; });
  await sleep(1200); const ownRow = await p.evaluate(() => { const r = [...document.querySelectorAll('.card.fc .fc-rows .pxc-ch.pxmine')].pop(); return r ? r.textContent.trim() : ''; });
  ok('C3', own === 1 && /우리 응원가/.test(ownRow), '코인샵 응원가를 샀으면 그 경기 첫 응원가가 "🎵 우리 응원가" ' + JSON.stringify(ownRow));
  // ② 투표: the half-time poll is a box with buttons (wait for FM's half time)
  // A 31' equaliser can post a league position pin 2.5 s later. Let the
  // first half finish, then use the real half-time hook and hold the clock there.
  play(5, 0.3);
  await p.waitForFunction(() => { const s = YG.fcPlus.A.C().snap; return s.us === 1 && s.ts === 1 && s.min >= 41; });
  play(46, 1e6, 'HalfTime');
  await p.waitForFunction(() => document.querySelector('.card.fc .fc-pxpin .pxc-poll button.pxo'), null, { timeout: 20000 });
  const v0 = await p.evaluate(() => { const r = document.querySelector('.card.fc .fc-pxpin .pxc-poll'); return r ? { q: r.querySelector('.pxq').textContent, n: r.querySelectorAll('button.pxo').length, f: r.querySelector('.pxf').textContent } : null; });
  ok('V1', v0 && v0.n >= 2 && /감독 투표/.test(v0.q) && /누르면 내 표도/.test(v0.f), '하프타임 투표 = 채팅 안 버튼 ' + JSON.stringify(v0));
  await p.evaluate(() => { const r = document.querySelector('.card.fc .fc-pxpin .pxc-poll'); const bt = r && r.querySelectorAll('button.pxo')[0]; if (bt) bt.click(); });
  await sleep(2500);
  const v1 = await p.evaluate(() => { const r = document.querySelector('.card.fc .fc-pxpin .pxc-poll'); const C = YG.mods.fanchat._debug(), m = C.msgs.filter(x => x.px && x.px.c === 'poll').pop(); return r ? { me: !!r.querySelector('.pxo.me'), mark: (r.querySelector('.pxo.me span') || {}).textContent || '', tot: m.px.v.reduce((a, b) => a + b, 0), meI: m.px.me, f: r.querySelector('.pxf').textContent } : null; });
  ok('V2', v1 && v1.me && /^✓ /.test(v1.mark) && v1.meI === 0 && v1.tot > 1 && /내 표 들어갔어요/.test(v1.f), '누르면 내 표 ✓ + 막대가 차요 ' + JSON.stringify(v1));
  if (SHOT) { const el = await p.$('.card.fc'); if (el) await el.screenshot({ path: path.join(SHOT, 'fcp-panel-ht.png') }); }
  // The overlay stays out of the way on the half-time screen. Resume at
  // 45:00 without crossing the poll's closing minute while opening the overlay.
  play(57, 1e6, 'SecondHalf');
  await p.waitForFunction(() => YG.state.data.liveMatch.match.period === 'SecondHalf');
  // the overlay window shows the same rows; the poll there has bars, no buttons
  const ov = await ctx.newPage(); ov.on('pageerror', e => errs.push('ov ' + String(e))); await ov.setViewportSize({ width: 520, height: 760 }); await ov.goto(U + '/?overlay=1');
  await ov.waitForFunction(() => /📊/.test(document.querySelector('#ovFan .ovf-px .fc-m.px')?.textContent || ''), null, { timeout: 20000 });
  const OV = await ov.evaluate(() => { const x = document.querySelector('#ovFan .ovf-px .fc-m.px'); return { one: !!(x && x.classList.contains('pxone')), btn: document.querySelectorAll('#ovFan button.pxo').length, h: x ? Math.round(x.getBoundingClientRect().height) : 0, full: x ? x.scrollHeight <= x.clientHeight + 1 : false, t: x ? x.textContent : '', inRows: document.querySelectorAll('#ovFan .ovf-rl .fc-m.px:not(.pxc-ch)').length }; });
  ok('W1', OV.one && !OV.btn && OV.h > 0 && OV.h <= 56 && OV.full && /📊 .*%$/.test(OV.t.trim()) && !OV.inRows, '게임 위에서는 고정 칸이 한 줄, 길면 두 줄까지 · 마지막 % 까지 보여요 (poll-pin-v1) ' + JSON.stringify(OV));
  if (SHOT) { await sleep(800); await ov.screenshot({ path: path.join(SHOT, 'fcp-overlay.png') }); }
  play(57, 0.45);
  // result after the whistle
  await p.waitForFunction(() => { const C = YG.mods.fanchat._debug(); return C && C.over && C.snap.us === 2 && C.snap.ts === 1; }, null, { timeout: 90000 });
  await sleep(12000);
  const R = await p.evaluate(() => { const C = YG.mods.fanchat._debug(), ps = C.msgs.filter(m => m.px && m.px.c === 'poll'); return { polls: ps.map(m => m.px.k + ':' + m.px.res), foot: ps.map(m => { const d = document.createElement('div'); d.innerHTML = YG.fcPlus.row(m); return (d.querySelector('.pxr') || {}).textContent || ''; }) }; });
  ok('V3', R.polls.length >= 1 && R.polls.every(x => !/:null$/.test(x)) && R.foot.every(t => /^✅ (결과 .+ · 맞힌 사람 \d+%|MOM은)/.test(t)), '경기 끝나면 투표 칸 아래에 결과 (맞힌 사람 %, 내 표) ' + JSON.stringify(R));
  if (SHOT) { const el = await p.$('.card.fc'); if (el) await el.screenshot({ path: path.join(SHOT, 'fcp-panel-ft.png') }); }
  // mt-v1 (jacob 12-11 'ㅇㅇ' to A+C): kinds of match + the stakes slot
  const MT = await p.evaluate(() => { const F = YG.fcPlus, A = F.A, C = A.C(), d0 = YG.state.data, out = {};
    const mk = f => { const d = JSON.parse(JSON.stringify(d0)); f(d); return d; }, m0 = d0.liveMatch.match, mh = m0.mineHome != null ? !!m0.mineHome : m0.home === d0.club;
    const T = d0.table || [], me = T.filter(r => r.mine)[0], i = T.indexOf(me), nb = T[i + 1] || T[i - 1];
    const six = mk(d => { const m = d.liveMatch.match; if (mh) m.away = nb.team; else m.home = nb.team; d.table.forEach(r => { if (r.team === nb.team) r.points = me.points - 1; }); d.status.played = 12; d.status.remaining = 20; });
    const o1 = F._mt(A, C.snap, six); out.six = o1.main; F._stake(A, Object.assign({}, C.snap, { us: 0, ts: 0 }), six, 'kick');
    const lastD = mk(d => { d.status.remaining = 1; d.status.played = 37; }); out.last = F._mt(A, C.snap, lastD).main;
    const revD = mk(d => { const opp = mh ? d.liveMatch.match.away : d.liveMatch.match.home; d.next = [{ opp, date: d.liveMatch.match.date || '2099-01-01', meetings: [{ date: '2000-01-01', res: 'L', gf: 1, ga: 2 }] }]; }); const o3 = F._mt(A, C.snap, revD); out.rev = o3.rev;
    const rm = YG.recordMatches; YG.recordMatches = () => new Array(99).fill({ date: '1999-01-01', opp: 'x' }); out.mile = F._mt(A, C.snap, d0).mile; YG.recordMatches = rm;
    F._mt(A, C.snap, d0); out.lines = Object.keys(F.MT).reduce((n, k) => n + Object.keys(F.MT[k]).reduce((a, s) => a + F.MT[k][s].length, 0), 0);
    out.badJosa = []; Object.keys(F.MT).forEach(k => Object.keys(F.MT[k]).forEach(s => F.MT[k][s].forEach(t => { if (/\{o\}(이|가|을|를|은|는|과|와|랑|이랑|으로|로)(\s|$)/.test(t) || t.length > 24) out.badJosa.push(t); }))); return out; });
  await sleep(4500); const stTxt = await p.evaluate(() => { const C = YG.mods.fanchat._debug(), x = C.msgs.filter(m => m.px && /승점 6점짜리/.test(m.px.tx || '')).pop(); return x ? x.px.tx : ''; });
  ok('M1', MT.six === 'six' && MT.last === 'last' && MT.rev && MT.rev.ga === 2 && MT.mile === 100, '경기 성격: 승점 6점짜리 · 최종전 · 복수전 · 감독 100번째 경기 ' + JSON.stringify(MT));
  ok('M2', /^⚖️ 승점 6점짜리 · (이기면 \d+위 · 비기면 \d+위 · 지면 \d+위|이기거나 비기면 \d+위 · 지면 \d+위|이기면 \d+위 · 비기거나 지면 \d+위|어떻게 끝나도 \d+위)$/.test(stTxt), '고정 칸: 이기면 · 비기면 · 지면 순위 ' + JSON.stringify(stTxt));
  ok('M3', MT.lines >= 150 && !MT.badJosa.length, '전용 대사 ' + MT.lines + '줄 · 이름 뒤 조사 없음 · 24자 안 ' + JSON.stringify(MT.badJosa));
  // repeat bar (jacob: 10 matches, worst < 50%): the new lists over 10 matches, a typical match's draws
  const RP = await p.evaluate(() => { const F = YG.fcPlus, D = { upRe: 2, cashRe: 1, hitRe: 2, pvSay: 8, pvWin: 2, pvLose: 1, osUp: 1, osDn: 1, ch: 2, pl: 1, chase: 1, hold: 1, goal: 1 }, M = [];
    localStorage.removeItem('yagobi.fcplus.r'); for (let k = 0; k < 10; k++) { F._new('rep' + k); const o = []; Object.keys(D).forEach(key => { for (let i = 0; i < D[key]; i++) o.push(F.line(key, { w: 'A', l: 'B', o: 'X', n: 3, cs: 'C', p: 'P', g: 'G' })); }); M.push(o); }
    let worst = 0; for (let i = 1; i < M.length; i++) { const S = new Set(); M.slice(Math.max(0, i - 2), i).forEach(a => a.forEach(t => S.add(t))); worst = Math.max(worst, M[i].filter(t => S.has(t)).length / M[i].length); } return { worst: Math.round(worst * 100), per: M[0].length }; });
  ok('R1', RP.worst < 50, '새 줄끼리만 3경기 기준 겹침 최대 ' + RP.worst + '% (기준 < 50%) · 경기당 ' + RP.per + '줄 · 10경기 전체는 fv_test가 이 줄까지 넣고 봐요');
  ok('E1', !errs.length, '오류 없음 ' + JSON.stringify(errs.slice(0, 3)));
  console.log(pass + '/' + n); process.exitCode = pass === n ? 0 : 1;
}, { timeout: 140000 }).catch(e => { console.error(e); process.exitCode = 2; });
