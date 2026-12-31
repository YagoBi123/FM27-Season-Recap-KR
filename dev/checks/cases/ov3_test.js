// 오버레이 3개 다듬기 (ov3-v1, jacob 12-07): 퇴장 띠 · 한 번에 하나 · 비서 할 일 꼬리표 · 상대 변화 · 숫자 줄 기본 끔 · 2560 단계.
// usage: node ov3_test.js <live dir> [port]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
// The old WebView-only assertions are retained under a separate explicit run.
// A current pass makes no claim about those removed windows or native FM rendering.
const retired = process.env.YAGOBI_TEST_PART === 'retired-overlay';
console.log(retired ? 'RETIRED overlay checks requested' : 'CURRENT · 상대 변화·퇴장·비서 분류·경기 중 통계·중계 노트 / retired-overlay 별도');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27268);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'ov3-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
const U = 'http://127.0.0.1:' + PORT;
(async () => {
  fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', date: '2027-10-20' }));
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const errs = [];
  const open = async (w, url) => { const ctx = await b.newContext({ viewport: { width: 900, height: 300 }, screen: { width: w, height: Math.round(w * 9 / 16) } }); const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(String(e))); await pg.goto(U + '/api/version'); await pg.evaluate(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); }); await pg.goto(U + url); await sleep(3000); return pg; };
  const pg = await open(1920, '/?overlay=1&note=1');
  const R = await pg.evaluate(retired => {
    const O = YG.ov3, out = {};
    const man = (n, pos, extra) => Object.assign({ name: n, x: { Position: pos } }, extra || {});
    const P = { GK: 1, DR: 4, DL: 8, DC: 16, DM: 128, MR: 256, ML: 512, MC: 1024, AMR: 2048, AML: 4096, AMC: 8192, ST: 16384 };
    const xi = (list) => list.map((p, i) => man('P' + i, P[p]));
    const s442 = ['GK', 'DR', 'DC', 'DC', 'DL', 'MR', 'MC', 'MC', 'ML', 'ST', 'ST'], s424 = ['GK', 'DR', 'DC', 'DC', 'DL', 'MC', 'MC', 'AMR', 'AML', 'ST', 'ST'], s541 = ['GK', 'DR', 'DC', 'DC', 'DC', 'DL', 'MR', 'MC', 'MC', 'ML', 'ST'];
    out.sh442 = O.shapeOf(xi(s442)); out.sh4231 = O.shapeOf(xi(['GK', 'DR', 'DC', 'DC', 'DL', 'DM', 'DM', 'AMR', 'AMC', 'AML', 'ST']));
    out.sh10 = O.shapeOf(xi(s442).slice(0, 10)); out.shNoPos = O.shapeOf(xi(s442).map((p, i) => i === 5 ? { name: 'x', x: {} } : p));
    // red card
    const mk = (hRed, aRed) => ({ club: '블랙번', liveMatch: { match: { live: true, home: '밀월', away: '블랙번', mineHome: false, time: '71:10', hs: 1, as: 2, hMen: xi(s442).map((p, i) => i === 3 && hRed ? Object.assign(p, { name: 'Jake Cooper', red: true }) : p), aMen: xi(s442).map((p, i) => i === 6 && aRed ? Object.assign(p, { name: 'Adam Montgomery', red: true }) : p), hInc: [], aInc: [], hStats: {}, aStats: {} } } });
    out.r0 = O.gxTrack(mk(false, false)); out.busy0 = O.gsBusy(mk(false, false));
    const r1 = O.gxTrack(mk(true, false)); out.r1 = r1 && { kind: r1.kind, ours: r1.ours, n: r1.n, rest: r1.rest, who: r1.who, team: r1.team }; if(retired)out.h1 = r1 ? O.gxHtml(r1) : '';
    out.busy1 = O.gsBusy(mk(true, false));
    const r2 = O.gxTrack(mk(true, true)); out.r2 = r2 && { ours: r2.ours, n: r2.n, who: r2.who }; if(retired)out.h2 = r2 ? O.gxHtml(r2) : '';
    // categories
    out.cat = ['subtime', 'tired:Montgomery', 'protect', 'chase2', 'red-them', 'oppshape:4-2-4', 'pinned', 'corner', 'wood'].map(O.cat).join(',');
    // Each task chip has its own label. Colour groups now combine several labels.
    out.labels=['subtime','tired:Montgomery','protect','chase2','red-them','oppshape:4-2-4','pinned','corner','wood']
      .map(id=>O.catOf({k:'tip',id})).join(',');
    out.mode=O.cfg().when;
    out.catK = [O.catOf({ k: 'press' }), O.catOf({ k: 'goal' }), O.catOf({ k: 'tip', cat: 'sub' }), O.catOf({ k: 'tip', cat: 'zzz' })].join(',');
  if (retired) {
    out.strip = O.cfg().strip; out.capFs = O.cfg().capFs; out.zoom = O.zoom();
    localStorage.setItem('yagobi.overlay', JSON.stringify({ strip: true, capFs: 's' })); out.strip2 = O.cfg().strip; out.capFs2 = O.cfg().capFs; localStorage.removeItem('yagobi.overlay');
  }
    return out;
  },retired);
  ok('S1', R.sh442 && R.sh442.s === '4-4-2' && R.sh4231 && R.sh4231.s === '4-2-3-1', '포메이션 세기: ' + JSON.stringify([R.sh442, R.sh4231]));
  ok('S2', R.sh10 === null && R.shNoPos === null, '10명(퇴장 · 부상)이거나 자리를 모르는 선수가 있으면 세지 않음');
  ok('R0', R.r0 === null && R.busy0 === false, '처음 본 경기: 띠 없음');
  ok('R1', R.r1 && R.r1.kind === 'red' && R.r1.ours === false && R.r1.n === 10 && R.r1.rest === 18 && /Cooper/.test(R.r1.who) && R.r1.team === '밀월', '상대 퇴장을 잡음: ' + JSON.stringify(R.r1));
  if (retired) {
  ok('R1b', /🟥 퇴장 · 밀월 10명/.test(R.h1) && /수적 우세/.test(R.h1) && /남은 18분/.test(R.h1) && !/class="gs bad"/.test(R.h1), '띠 글: ' + R.h1.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));
  }
  ok('R1c', R.busy1 === true, '띠가 떠 있는 동안 비서는 기다림');
  if (retired) {
  ok('R2', R.r2 && R.r2.ours === true && R.r2.n === 10 && /Montgomery/.test(R.r2.who) && /class="gs gl gx bad"/.test(R.h2) && /수적 열세/.test(R.h2), '우리 퇴장은 빨간 띠 · 수적 열세 (red-label-v1: 골 띠와 같은 라벨 모양)');
  ok('C1', R.cat === 'sub,sub,gear,gear,gear,opp,flow,,', '할 일 꼬리표 분류: ' + R.cat);
  }
  ok('R2-event', R.r2?.ours===true && R.r2.n===10 && /Montgomery/.test(R.r2.who),'우리 퇴장도 진영과 선수·남은 인원을 확인');
  ok('C1-labels',R.labels==='sub,sub,gear,gear,gear,opp,flow,flow,flow' &&
    R.cat==='sub,sub,flow,flow,bad,flow,flow,flow,flow','할 일 꼬리표와 색 분류를 각각 검사');
  ok('D-mode',R.mode==='match','기본 노출은 경기 중 계속');
  ok('C2', R.catK === 'flow,,sub,', '흐름 주의는 흐름 꼬리표, 골 · 모르는 값은 꼬리표 없음: ' + R.catK);
  if (retired) {
  ok('D1', R.strip === false && R.strip2 === true, '채팅 위 숫자 줄: 기본 끔, 고른 사람은 그대로');
  ok('D2', R.capFs === 'm' && R.capFs2 === 's' && R.zoom === 1, '1920: 비서 글씨 보통 · 띠 배율 1');
  }
  // 상대 변화: 20초 · 3번 읽힌 뒤에만
  const T = await pg.evaluate(async () => {
    const O = YG.ov3, P = { GK: 1, DR: 4, DL: 8, DC: 16, MR: 256, ML: 512, MC: 1024, AMR: 2048, AML: 4096, ST: 16384 }, xi = l => l.map((p, i) => ({ name: 'Q' + i, x: { Position: P[p] } }));
    const a = xi(['GK', 'DR', 'DC', 'DC', 'DL', 'MR', 'MC', 'MC', 'ML', 'ST', 'ST']), c = xi(['GK', 'DR', 'DC', 'DC', 'DL', 'MC', 'MC', 'AMR', 'AML', 'ST', 'ST']), m = { home: 'A', away: 'B', date: '2027-10-20' };
    const real = Date.now; let off = 0; Date.now = () => real() + off; const out = [];
    for (let i = 0; i < 4; i++) { out.push(O.shapeTip(m, a, 10)); off += 8000; }       // base 4-4-2
    out.push(O.shapeTip(m, c, 60)); off += 3000; out.push(O.shapeTip(m, a, 60)); off += 3000;   // a flicker: back to base
    for (let i = 0; i < 4; i++) { out.push(O.shapeTip(m, c, 62)); off += 8000; }       // a real change
    const late = O.shapeTip(m, c, 70); Date.now = real; return { out, late };
  });
  const tip = T.out[T.out.length - 1];
  ok('O1', T.out.slice(0, 6).every(x => x === null), '처음 모양 잡기 · 잠깐 바뀐 건 알리지 않음');
  ok('O2', tip && tip.from === '4-4-2' && tip.to === '4-2-2-2' && tip.atk === 2, '바뀐 채 20초 · 3번 읽히면 알림: ' + JSON.stringify(tip));
  ok('O3', T.late === null, '6분이 지나면 더 말하지 않음');
  if (retired) {
  // gs-live-v2: 3D 장면 동안 계속 떠 있고 5초마다 무작위로 바뀌는 정보판
  const LV = await pg.evaluate(() => {
    const O = YG.ov3, mk = (time, xu, xt, extra) => ({ club: '블랙번', liveMatch: { match: Object.assign({ live: true, home: '블랙번', away: '선덜랜드', mineHome: true, date: '2027-11-02', time: time, hs: 1, as: 0, highlight: 'True', overview: 'False', hMen: [], aMen: [], hInc: [], aInc: [], hStats: { ExpectedGoals: xu, TotalShots: 9, ShotsOnTarget: 4, TotalPossession: 56 }, aStats: { ExpectedGoals: xt, TotalShots: 4, ShotsOnTarget: 1, TotalPossession: 44 } }, extra || {}) } });
    const out = {}, tx = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(), real = Date.now; let off = 0; Date.now = () => real() + off;
    const a = O.gsLive(mk('20:10', 0.60, 0.30), Date.now()); out.n1 = a ? a.pages.length : -1;
    let b2 = O.gsLive(mk('33:10', 1.24, 0.41), Date.now()); out.n2 = b2 ? b2.pages.length : -1;
    out.pages = b2 ? b2.pages.map((p, i) => tx(O.gsLiveHtml({ pages: b2.pages, i: i }))) : [];
    // clip-pick-v1: one page per highlight, picked by the moment; a new clip = a gap of more than 2.5 s
    const seq = []; let hold = true; for (let k = 0; k < 12; k++) { off += 4000; const c = O.gsLive(mk('33:10', 1.24, 0.41), Date.now()); seq.push(c.i); let c2 = c; for (let q = 0; q < 4; q++) { off += 1300; c2 = O.gsLive(mk('33:10', 1.24, 0.41), Date.now()); } if (c2.i !== c.i) hold = false; }
    const ty = c => c.pages[c.i].t; off += 4000; { const cg = O.gsLive(mk('34:10', 1.30, 0.41, { hs: 2 }), Date.now()); out.goal = ty(cg); out.dbg = cg.pages.map(p => p.t).join(',') + ' i' + cg.i + ' seq' + seq.join(''); } off += 4000; O.gsLive(mk('35:10', 1.30, 0.41, { hs: 2 }), Date.now()); off += 4000; out.chance = ty(O.gsLive(mk('36:10', 1.55, 0.41, { hs: 2 }), Date.now()));
    let cl = O.gsLive(mk('36:10', 1.55, 0.41, { hs: 2 }), Date.now()); const l0 = cl.i; for (let q = 0; q < 11; q++) { off += 1300; cl = O.gsLive(mk('36:10', 1.55, 0.41, { hs: 2 }), Date.now()); } out.long = cl.i !== l0;
    out.hold = hold; out.noRepeat = seq.every((v, k) => !k || v !== seq[k - 1]); out.seen = Array.from(new Set(seq)).length;
    out.info = O.gsLive(mk('34:10', 1.3, 0.5, { highlight: 'False', overview: 'True' }), Date.now() + 5000);
    localStorage.setItem('yagobi.overlay', JSON.stringify({ when: 'match' })); out.infoAll = !!O.gsLive(mk('34:10', 1.3, 0.5, { highlight: 'False', overview: 'True' }), Date.now() + 5000); localStorage.removeItem('yagobi.overlay');
    out.ft = O.gsLive(mk('90:00', 1.3, 0.5, { period: 'FullTime' }), Date.now());
    localStorage.setItem('yagobi.overlay', JSON.stringify({ gslive: false })); out.off = O.gsLive(mk('35:10', 1.3, 0.5), Date.now()); localStorage.removeItem('yagobi.overlay');
    out.pre = O.gsLive(mk('00:05', 0, 0), Date.now()); // ovtime-v1: live board from 00:02 (was null before 00:10)
    Date.now = real; return out;
  });
  const all = LV.pages.join(' | ');
  ok('L1', LV.pre !== null && LV.n1 >= 1 && LV.n2 === LV.n1 + 1, '00:05부터 뜸(ovtime-v1), 3D 장면이면 뜸, 10분이 지나면 "최근 10분" 쪽이 생김 (' + LV.n1 + ' → ' + LV.n2 + '쪽)');
  ok('L2', /1\.24 기대 득점 0\.41/.test(all) && /9 슈팅 4/.test(all) && /4 유효 1/.test(all) && /56% 점유 44%/.test(all) && /최근 10분 기대 득점 · 우리가 밀고 있어요/.test(all) && /0\.64\s*0\.11/.test(all), '쪽마다 글 (gs-mid-v1: 양쪽 숫자가 이름표 좌우에): ' + all);
  const MID = await pg.evaluate(() => { const O = YG.ov3, h = O.gsLiveHtml({ pages: [{ cls: '', mid: { a: 0.1, b: 0, k: '기대 득점', d: 2, cells: [{ a: 1, b: 0, k: '슈팅', u: '' }, { a: 63, b: 37, k: '점유', u: '%' }] } }, { cls: '', l1: 'x' }], i: 0, tm: { us: '블랙번', th: '밀월', cu: '#3b82f6', ct: 'javascript:1' } }); let r = document.getElementById('ovRoot'); if (!r) { r = document.createElement('div'); r.id = 'ovRoot'; document.body.appendChild(r); } r.innerHTML = h; const e = r.querySelector('.gs'), R = e.getBoundingClientRect(), em = e.querySelector('.gm-big em').getBoundingClientRect(), bs = [].slice.call(e.querySelectorAll('.gm-big b')).map(x => parseFloat(getComputedStyle(x).fontSize)), pg2 = e.querySelector('.pg').getBoundingClientRect(); const o = { off: Math.round(em.left + em.width / 2 - (R.left + R.width / 2)), same: bs[0] === bs[1], lo: e.querySelectorAll('.gm-big b.lo').length, names: /블랙번/.test(e.textContent) && /밀월/.test(e.textContent), pgOff: Math.round(pg2.left + pg2.width / 2 - (R.left + R.width / 2)), sty: (h.match(/--gc:[^"]+/g) || []).join('|'), h: Math.round(R.height) }; r.innerHTML = ''; return o; });
  ok('L6', MID.off === 0 && MID.same && MID.lo === 1 && MID.names && Math.abs(MID.pgOff) <= 1 && MID.sty === '--gc:#3b82f6' && MID.h <= 80, '가운데 기준: 이름표가 한가운데(' + MID.off + 'px), 양쪽 숫자 같은 크기, 뒤진 쪽만 흐리게, 양 끝 팀 이름, 쪽 점은 아래 가운데, 높이 ' + MID.h + 'px, 색 값은 색일 때만 (' + MID.sty + ')');
  }
  const board=await pg.evaluate(()=>{
    const O = YG.ov3, mk = (time, xu, xt, extra) => ({ club: '블랙번', liveMatch: { match: Object.assign({ live: true, home: '블랙번', away: '선덜랜드', mineHome: true, date: '2027-11-02', time: time, hs: 1, as: 0, highlight: 'True', overview: 'False', hMen: [], aMen: [], hInc: [], aInc: [], hStats: { ExpectedGoals: xu, TotalShots: 9, ShotsOnTarget: 4, TotalPossession: 56 }, aStats: { ExpectedGoals: xt, TotalShots: 4, ShotsOnTarget: 1, TotalPossession: 44 } }, extra || {}) } });
    const stamp=Date.now(), first=O.gsLive(mk('00:05',0,0,{date:'2027-11-01'}),stamp);
    const start=O.gsLive(mk('00:10',0,0,{date:'2027-11-01'}),stamp+1);
    const a=O.gsLive(mk('20:10',.60,.30),stamp+100);
    const d=mk('30:10',1.24,.41), b=O.gsLive(d,stamp+200);
    const pages=b.pages, stat=pages.find(p=>p.t==='stat'),flow=pages.find(p=>p.t==='flow');
    const num=p=>p?.mid?.cells.map(t=>[t.k,t.a,t.b,t.u].join('/')).join('|');
    const shown=c=>c.pages[c.i]?.t, seq=[shown(b)];
    // Keep the clip continuous. A gap longer than 2.5 seconds is a new one.
    for(const dt of [1000,2000,3000,4000,5001,6000,7000,8000,9000,10002]){
      seq.push(shown(O.gsLive(d,stamp+200+dt)));
    }
    const pgTypes=c=>c.pages.map(x=>x.t);
    const chance=O.gsLive(mk('31:10',1.55,.41),stamp+15500);
    const goal=O.gsLive(mk('32:10',1.55,.41,{hs:2}),stamp+20100);
    const hidden={highlight:'False',overview:'True'};
    YG.saveJson('yagobi.overlay',{when:'3d'});
    const info=O.gsLive(mk('34:10',1.55,.41,hidden),stamp+26000);
    YG.saveJson('yagobi.overlay',{when:'match'});
    const always=O.gsLive(mk('34:10',1.55,.41,hidden),stamp+26000);
    const ft=O.gsLive(mk('90:00',1.55,.41,{period:'FullTime'}),stamp+27000);
    return {early:first===null, start:!!start, before:pgTypes(a),after:pgTypes(b),
      stat:stat?.mid,cells:num(stat),teams:b.tm,flow,seq,info:info===null,always:!!always,ft:ft===null,
      noWin:[...pages,...chance.pages,...goal.pages].every(p=>p.t!=='win'&&!/승리 확률/.test(JSON.stringify(p)))};
  });
  ok('L1-live',board.early && board.start && board.before.includes('stat') && !board.before.includes('flow') &&
    board.after.includes('flow') && board.after.length===board.before.length+1,
    '첫 10초 대기 후 정보판을 열고 10분 차이의 실측치가 생기면 흐름 한 쪽 추가');
  ok('L2-live',board.stat?.k==='기대 득점'&&board.stat.a===1.24&&board.stat.b===.41&&board.stat.d===2&&
    board.cells==='슈팅/9/4/|유효/4/1/|점유/56/44/%' && board.teams.us==='블랙번'&&board.teams.th==='선덜랜드'&&
    board.flow?.sp===10 && board.flow.bar.a==='0.64'&&board.flow.bar.b==='0.11'&&
    board.flow.bar.k.includes('최근 10분 기대 득점') && !board.flow.cls.includes('bad'),
    '팀·기대 득점·슈팅·유효·점유와 10분간의 두 팀 변화량');
  ok('L3-live',board.seq.slice(0,5).every(x=>x&&x===board.seq[0])&&
    board.seq.slice(5,10).every(x=>x&&x===board.seq[5]&&x!==board.seq[0])&&
    board.seq[10]&&board.seq[10]!==board.seq[5],'5초마다 다른 쪽을 보여주고 그사이에는 유지');
  ok('L4-live',board.info&&board.always,'하이라이트만과 경기 중 계속 설정이 구분됨');
  ok('L5-live',board.ft,'종료 뒤 숨김');
  ok('L7-live',board.noWin,'일반 장면·기회·골에서 승률 쪽과 문구가 없음');
  const RK = await pg.evaluate(() => { const O = YG.ov3, tb = ['리즈', '블랙번 로버스', '선덜랜드', '노리치', '왓퍼드', '헐 시티'].map((t, i) => ({ team: t, points: 30 - i * 2, gf: 20 - i, ga: 10 + i, logo: 100 + i }));
    const d = { club: '블랙번로버스', table: tb, liveMatch: { table: [], match: { live: true, comp: '챔피언십', home: '블랙번', away: '선덜랜드', mineHome: true, homeLogo: 101, awayLogo: 102, date: '2027-11-09', time: '40:10', hs: 0, as: 0, highlight: 'True', overview: 'False', hMen: [], aMen: [], hInc: [], aInc: [], hStats: { ExpectedGoals: 0.4, TotalShots: 5 }, aStats: { ExpectedGoals: 0.3, TotalShots: 4 } } } };
    const c = O.gsLive(d, Date.now() + 9e5); const r = c && c.pages.filter(p => p.t === 'rank')[0]; return r ? r.l1.replace(/<[^>]+>/g, '') : (c ? c.pages.map(p => p.t).join(',') : 'null'); });
  ok('L8', /이대로 끝나면 2위/.test(RK), '순위 쪽: 라이브 순위표가 비고, 순위 · 내 팀 표시가 없고, 팀 이름이 달라도 문장이 나옴 (place-pc-v1): ' + RK);
  // note-board-v1: the 62 중계 노트 cards feed the board (situation first, then a random one with something to say, once a match)
  // The real board has time between turns. A tight synchronous loop would
  // exhaust the common cards before the requested rare cards can arrive.
  await pg.evaluate(async () => {
    for (const id of ['pnote','pnoterare','talk3']) {
      if (!YG.mods[id]) await new Promise((ok,bad)=>YG.loadMod(id,ok,()=>bad(Error(id))));
      if (!YG.mods[id]) throw Error('중계 노트 모듈 누락 '+id);
    }
  });
  await pg.waitForFunction(() => YG.mods.pnote.board, null, { timeout: 15000 });
  const NB = await pg.evaluate(async retired => { const O = YG.ov3, M = YG.mods.pnote; if (!M || !M.board) return { no: 1 }; const d = await (await fetch('/api/live')).json(); d.liveMatch = d.liveMatch || {}; d.liveMatch.match = Object.assign({ home: d.club || '우리', away: '상대', mineHome: true, hMen: [], aMen: [], hInc: [], aInc: [], hStats: {}, aStats: {} }, d.liveMatch.match || {}, { live: true, done: false, date: '2027-12-30', time: '50:10', hs: 0, as: 0 });
    const m=d.liveMatch.match;
    m.comp=d.division; m.hMen=(d.squad||[]).slice(0,11);m.aMen=(d.squad||[]).slice(11,22);
    m.hStats={TotalShots:9,ShotsOnTarget:4,TotalPossession:56,ExpectedGoals:1.24,PassesCompleted:201,TotalPasses:245,Corners:5,Fouls:3};
    m.aStats={TotalShots:4,ShotsOnTarget:1,TotalPossession:44,ExpectedGoals:.41,PassesCompleted:135,TotalPasses:196,Corners:1,Fouls:10};
    d.recent=[1,2,3,4,5].map(i=>({res:'W',opp:'상대'+i,gf:2,ga:0,comp:d.division,league:true,date:'2027-12-'+(30-i*4)}));
    d.records={cleanSheets:5,longestWin:5,longestUnbeaten:5,home:{played:3,won:3},away:{played:2,won:2}};
    d.chart={rounds:[5,5,4,4,3,2].map(pos=>({pos}))};d.fans={mood:85};
    const ids = [];
    let bad = 0;
    function record(k) {
      ids.push(k.id);
      if (!k.id || !k.l1 || /^(flow|half|basic|tired|avgr|mini|pnote|with)$/.test(k.id)) bad++;
    }
    // gsLive may already have drawn one of the notes on this very turn.
    const first = O.gsLive(d,Date.now(),'infm')?.pages?.find(p=>p.t==='note')?.nk;
    if (first) record(first);
    for (let i=0;i<80;i++) {
      const k=M.board(d,'any');
      if (!k) break;
      record(k);
    }
    if(!retired)return {n:ids.length,uniq:new Set(ids).size,bad,ids};
    const html = O.gsLiveHtml({ pages: [{ t: 'note', nk: { tag: '시즌', t: '클린시트', l1: '무실점 <em>4</em>경기', l2: '오늘 지키면 5경기' }, cls: ' even' }, { t: 'x', l1: 'x', cls: '' }], i: 0, tm: { us: '블랙번', th: '밀월' } });
    let r = document.getElementById('ovRoot'); if (!r) { r = document.createElement('div'); r.id = 'ovRoot'; document.body.appendChild(r); } r.innerHTML = html; const e = r.querySelector('.gs'), b = e.querySelector('.gm-note b'), i2 = e.querySelector('.gm-note i');
    return { n: ids.length, uniq: new Set(ids).size, bad, h: Math.round(e.getBoundingClientRect().height), fs: parseFloat(getComputedStyle(b).fontSize), fs2: parseFloat(getComputedStyle(i2).fontSize), hide: (window.__msgs || []).length }; },retired);
  ok('N1-live',!NB.no&&NB.n>=8&&NB.uniq===NB.n&&NB.bad===0,'경기 중 중계 노트 여덟 가지 이상, 한 번씩만 제시 '+JSON.stringify(NB));
  if(retired)
  ok('N1', !NB.no && NB.n >= 8 && NB.uniq === NB.n && NB.bad === 0 && NB.h <= 84 && NB.fs >= 15 && NB.fs2 >= 12, '중계 노트 카드가 정보판 쪽으로 나옴: ' + NB.n + '가지, 한 경기 한 번씩, 정보판과 겹치는 것 없음, 높이 ' + NB.h + 'px, 글자 ' + NB.fs + '/' + NB.fs2 + 'px ' + JSON.stringify(NB));
  if (retired) {
  ok('L3', LV.hold === true && LV.noRepeat === true && LV.seen === LV.n2, '한 하이라이트 동안은 같은 쪽, 다음 하이라이트는 다른 쪽 (' + LV.seen + '쪽 모두 나옴)');
  ok('L7', !/win/.test(LV.dbg) && !/승리 확률/.test(all) && LV.goal !== 'win' && LV.chance !== 'win' && LV.long === true, '승리 확률 쪽은 없음 (win-out-v1), 하이라이트마다 다른 쪽, 12초 넘는 긴 장면만 한 번 넘어감 (' + [LV.goal, LV.chance, LV.long, LV.dbg].join(' · ') + ')');
  ok('L4', LV.info === null && LV.infoAll === true, 'FM 정보 화면: 기본은 숨김, "경기 중 계속"이면 보임');
  ok('L5', LV.ft === null && LV.off === null, '경기 종료 화면 · 설정 끔이면 없음');
  const big = await open(2560, '/?overlay=1&note=1');
  const B = await big.evaluate(() => ({ fs: YG.ov3.cfg().capFs, ph: YG.ov3.cfg().capPh, z: YG.ov3.zoom() }));
  ok('D3', B.fs === 'l' && B.ph === 'l' && B.z === 1.25, '2560 화면: 비서 한 단계 크게 · 띠 1.25배 (' + JSON.stringify(B) + ')');
  }
  ok('ERR', !errs.length, '화면 오류 ' + errs.slice(0, 2).join(' | '));
  await b.close(); srv.kill();
  let bad = 0; rows.forEach(r => { if (!r[1]) bad++; console.log((r[1] ? '✅' : '❌') + ' ' + r[0] + ' · ' + r[2]); });
  console.log((rows.length - bad) + '/' + rows.length); process.exit(bad ? 1 : 0);
})();
