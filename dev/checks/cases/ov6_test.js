// 경기 중 채팅 · 비서 · 위쪽 정보창 업그레이드 (jacob 12-11 "더더더 업그레이드 · 내용이나 디자인이나"): goal-ctx-v1 · red-label-v1 · xg-race-v1 ·
// vs-fit-v1 · co-head-v1 · co-around-v1 · co-days-v1 · fc-around-v1
// usage: node ov6_test.js <live dir> [port]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
// The old WebView-only assertions are retained under a separate explicit run.
// A current pass makes no claim about those removed windows or native FM rendering.
const retired = process.env.YAGOBI_TEST_PART === 'retired-overlay';
console.log(retired ? 'RETIRED overlay checks requested' : 'CURRENT · 골·퇴장·보드 요약·xG 흐름·다른 경기장·채팅 세트 / retired-overlay 별도');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27461);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'ov6-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms)); const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
const U = 'http://127.0.0.1:' + PORT;
(async () => {
  fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: retired ? 0.25 : 300, start: retired?1:66, date: '2027-10-20', others: 1, more: 1, bench: 1 }));
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1600, height: 900 }, screen: { width: 1920, height: 1080 } }); const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto(U + '/api/version'); await pg.evaluate(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.overlay', JSON.stringify({ when: 'match', on: true })); });
  await pg.goto(U + '/?overlay=1&note=1');
  await pg.waitForFunction(() => window.YG && YG.ov3 && YG.state && YG.state.data && YG.state.data.liveMatch && YG.state.data.liveMatch.match, null, { timeout: 30000 });
  if(retired)await sleep(17000);   // historical WebView history was clock-driven
  const tx = h => String(h || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  // ① 골 띠 사연
  const src=fs.readFileSync(path.join(LIVE,'app.js'),'utf8').replace(/\r\n/g,'\n');
  const start=src.indexOf('\n  function gsHtml('), end=src.indexOf('\n  }',start),
    pct=src.match(/\n  function gsPct\([^\n]+/);
  if(start<0||end<0||!pct)throw Error('매치센터 골 띠 함수 누락');
  const G = await pg.evaluate(({fn,pct}) => {
    const goal=Function('esc','lastName',pct+'\n'+fn+'\nreturn gsHtml;')(YG.esc,YG.lastName);
    const c = { ours: true, home: 'A', away: 'B', hs: 2, as: 1, mean: '앞서가는 골', who: 'Tom Wood', min: "71'", nowMin: 71 }; return {
    hat: goal(Object.assign({}, c, { today: 3, n: 9, ast: 'Ben Brown' })), sub: goal(Object.assign({}, c, { today: 1, n: 4, sub: 6, ast: 'Ben Brown' })), first: goal(Object.assign({}, c, { today: 1, n: 1, ast: 'Ben Brown' })), them: goal(Object.assign({}, c, { ours: false, today: 2, ast: '' })) }; },{fn:src.slice(start,end+4),pct:pct[0]});
  ok('G1', /해트트릭!/.test(G.hat) && /시즌 9호골/.test(tx(G.hat)), '해트트릭 딱지: ' + tx(G.hat));
  ok('G2', /교체 6분 만에/.test(G.sub) && /도움 Brown/.test(tx(G.sub)), '교체 N분 만에 + 도움: ' + tx(G.sub));
  ok('G3', /시즌 첫 골/.test(tx(G.first)) && !/1호골/.test(G.first), '시즌 첫 골: ' + tx(G.first));
  ok('G4', /멀티골/.test(G.them), '상대 멀티골: ' + tx(G.them));
  if (retired) {
  // ② 퇴장 띠 = 라벨 모양
  const X = await pg.evaluate(() => YG.ov3.gxHtml({ kind: 'red', ours: true, who: 'Sam Kemp', min: "60'", team: 'A', n: 10, rest: 30, y2: true }));
  ok('X1', /class="gs gl gx bad"/.test(X) && /경고 누적/.test(X) && /30분 동안 10명으로/.test(tx(X)), '퇴장 띠: ' + tx(X));
  }
  const card=await pg.evaluate(()=>{
    const O=YG.ov3;
    const d={club:'A',liveMatch:{match:{live:true,home:'A',away:'B',mineHome:true,
      time:'59:20',hs:1,as:1,date:'2028-03-04',hMen:[{name:'Sam Kemp',yellow:true}],aMen:[]}}};
    const before=O.gxTrack(d);
    d.liveMatch.match.hMen[0].red=true;
    return {before,red:O.gxTrack(d)};
  });
  ok('X1-event',card.before===null&&card.red?.ours&&card.red.who==='Sam Kemp'&&card.red.y2===true&&
    card.red.n===10&&card.red.rest===30&&card.red.team==='A','경고 누적 퇴장에 남은 30분과 인원 표시');
  // bd-short-v1 (jacob's photo 12-11 '넘 길당'): FM's board sentences → a short gist; any card's FM text → one short line
  const BD = await pg.evaluate(retired => { const g = YG.boardGist; const nk = { tag: '신문', t: 'Bradford Telegraph', g: '', l1: '<em>브래드퍼드, 홈에서 3연승 질주하며 승격 경쟁에 불을 붙이다 — 감독은 "아직 아무것도 이루지 않았다"</em>', l2: '팬들은 이번 시즌이 다르다고 믿기 시작했고, 시즌권 판매도 지난해보다 크게 늘었다는 소식이 이어졌습니다.' };
    const h = retired && YG.ov3.gsSkinHtml({ pages: [{ t: 'note', nk, cls: '', l1: nk.l1, l2: '' }, { t: 'x', l1: 'x' }], i: 0, tm: {}, pa: 0 }); const d = document.createElement('div'); d.innerHTML = h;
    return { a: g('요약하자면, 운영진은 당신이 보여주고 있는 리더십 역량에 대해 기뻐하고 있습니다. 지난 시즌의 성공이 아직도 기억 속에 생생하며, 당신의 현재 성적을 우려하고 있습니다.'), b: g('운영진은 경기를 더 치러보기 전까지는 판단을 보류할 것입니다.'), c: g('운영진은 당신의 성과에 만족하지 못하고 있습니다.'), w: g('좋음'), v: retired&&d.querySelector('.g2-tx>b').textContent, s: retired&&(d.querySelector('.g2-tx>span') || {}).textContent || '' }; },retired);
  ok('B1', BD.a === '만족' && BD.b === '판단 보류' && BD.c === '불만' && BD.w === '좋음', '보드 요약: ' + [BD.a, BD.b, BD.c, BD.w].join(' / '));
  const BG2 = await pg.evaluate(() => ['요약하자면, 운영진은 당신이 일을 매우 잘하고 있다고 생각합니다.', '운영진은 당신이 일을 잘하고 있지 않다고 생각합니다.', '운영진은 당신의 일자리가 위태롭다고 느끼고 있습니다.'].map(YG.boardGist));
  ok('B3', BG2.join('|') === '매우 만족|불만|매우 불만', '보드 문장 더: ' + BG2.join(' · '));
  if (retired) {
  ok('B2', BD.v.length <= 35 && BD.s.length <= 35 && /…$/.test(BD.v), '긴 글 한 줄: ' + BD.v + ' | ' + BD.s);
  }
  // ③ xG 흐름 쪽
  // gw-ctx-v1 (jacob 12-11 '골 오버레이 어시도 · 시즌 n호골'): season count = squad goals + today's; a competition tag only when the match record adds up
  const GW = await pg.evaluate(retired => { const O = YG.ov3, d = { season: '2027/28', squad: [{ name: 'Will Swan', goals: 8 }] }, m = { comp: 'EFL 챔피언십' };
    const a = O.gwCtx(d, m, true, 'Will Swan', 'Yuki Segawa', 1), b = O.gwCtx(d, m, true, 'Will Swan', 'Will Swan', 2);
    if(!retired)return {a,b};
    const h = O.gwHtml({ side: 'h', who: 'Will Swan', team: 'A', min: "34'", home: 'A', away: 'B', hs: 2, as: 0, cx: { n: 9, cn: 7, ct: '리그', ast: 'Segawa' } }), h0 = O.gwHtml({ side: 'h', who: 'Will Swan', team: 'A', min: "34'", home: 'A', away: 'B', hs: 2, as: 0 });
    return { a, b, h: h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '), cx: /gw-ctx/.test(h), h0: /gw-ctx/.test(h0) }; },retired);
  ok('W1', GW.a.n === 9 && GW.a.ast === 'Segawa' && !GW.a.cn && GW.b.n === 10 && GW.b.ast === '' && GW.b.tag === '멀티골', 'GOAL 연출: 시즌 N호골 · 도움 · 멀티골 ' + JSON.stringify([GW.a, GW.b]));
  if (retired) {
  ok('W2', GW.cx && !GW.h0 && /시즌 9호골/.test(GW.h) && /리그 7호/.test(GW.h) && /도움 Segawa/.test(GW.h), 'GOAL 연출 둘째 줄: ' + GW.h.slice(0, 120));
  }
  // gw-comp-v1 · gw-sctop-v1 · gw-plate-v1 · gw-up-v1 (jacob 12-12: 대회 이름 · 스코어 맨 위 가운데 고정 · 얼굴 · 골 의미 · 골 흐름 줄 끝에 순위)
  const GU = await pg.evaluate(async retired => { const O = YG.ov3, d = { season: '2027/28', squad: [{ name: 'Will Swan', goals: 8, id: 77 }] };
    const c1 = O.gwCtx(d, { comp: 'EFL 리그 원' }, true, 'Will Swan', 'Yuki Segawa', 1), c2 = O.gwCtx(d, { comp: 'UEFA 유로파 리그' }, true, 'Will Swan', '', 1), c3 = O.gwCtx(d, { comp: '프리시즌 친선' }, true, 'Will Swan', '', 1);
    if(!retired)return {cm:[c1.cm,c2.cm,c3.cm],pid:c1.pid};
    localStorage.setItem('yagobi.sb.goalfx', 'pixel'); const o = { side: 'a', who: 'Will Swan', team: 'B', min: "89'", home: 'A', away: 'B', hs: 0, as: 2, cx: c1, mean: '쐐기골', race: '이대로면 <strong class="rk">3위</strong>', tl: [{ p: 40, o: 1 }] };
    const r = document.createElement('div'); r.style.cssText = 'position:fixed;left:0;top:0;width:900px;height:600px'; document.body.appendChild(r); r.innerHTML = O.gwHtml(o);
    const g = r.firstElementChild, sc = g.querySelector('.gw-sc'), sn = sc.querySelector('.gw-sn').getBoundingClientRect(), gb = g.getBoundingClientRect(), tr = g.querySelector('.gw-tr');
    const kids = [...g.children].map(x => x.className.split(' ')[0]);
    const one = O.gwHtml(Object.assign({}, o, { race: '' })); r.innerHTML = O.gwHtml(Object.assign({}, o, { cx: Object.assign({}, c1, { pid: 'x' }) }));
    const nofc = !r.querySelector('.gw-fc'); r.remove(); localStorage.removeItem('yagobi.sb.goalfx');
    return { cm: [c1.cm, c2.cm, c3.cm], pid: c1.pid, kids, mid: Math.abs((sn.left + sn.right) / 2 - (gb.left + gb.right) / 2), on: sc.querySelector('b.on') && sc.querySelector('b.on').textContent, tab: (sc.querySelector('.gw-scc') || {}).textContent,
      row: !!tr && /3위/.test(tr.textContent), mean: /쐐기골/.test(g.querySelector('.gd-nm').textContent), face: !!g.querySelector('.gw-fc img[src="/img/face/77"]'), oneRow: /gw-tr/.test(one), nofc }; },retired);
  if (retired) {
  ok('W3', GU.cm.join('|') === '리그 원|유로파 리그|' && GU.pid === 77 && GU.tab === '리그 원', 'GOAL 연출 대회 이름: ' + JSON.stringify(GU.cm));
  ok('W4', GU.kids[0] === 'gw-sc' && GU.kids[1] === 'gw-tr' && GU.mid < 2 && GU.on === '2', 'GOAL 연출: 스코어 맨 위 · 가운데 고정 (어긋남 ' + GU.mid + 'px) · 득점 쪽 숫자만 켜짐');
  ok('W5', GU.row && GU.mean && GU.face && !GU.oneRow && GU.nofc, 'GOAL 연출: 순위는 골 흐름 줄 끝, 골 하나에 순위 없으면 줄 없음, 쐐기골 · 얼굴 (숫자 아닌 id는 엠블럼) ' + JSON.stringify(GU));
  // 선수 기록 판 is ON by default since 6.0.16 (pp-on-v2): P0/P1 look at the layouts with the panel off; P2 = 배치 C with the panel on
  const ppOff = async off => pg.evaluate(off => { const c = JSON.parse(localStorage.getItem('yagobi.overlay') || '{}'); if (off) { window.__ppWas = c.pp; c.pp = false; } else { if (window.__ppWas === undefined) delete c.pp; else c.pp = window.__ppWas; } localStorage.setItem('yagobi.overlay', JSON.stringify(c)); }, off);
  await ppOff(true);
  { const PB = await pg.evaluate(() => { const r = []; const f = () => (window.__ovPlaces() || '').split('|')[3]; const o = localStorage.getItem('yagobi.ovnote'); localStorage.removeItem('yagobi.ovnote'); localStorage.setItem('yagobi.ovlay', 'b'); r.push(f()); localStorage.setItem('yagobi.ovlay', 'a'); r.push(f()); localStorage.removeItem('yagobi.ovlay'); r.push(f()); if (o != null) localStorage.setItem('yagobi.ovnote', o); return r; });
    ok('P0', PB[0] === 'tl' && PB[1] === 'tc0' && PB[2] === 'tc0', '화면 배치 B 왼쪽 위 · A 위 가운데 · 기본 = A 위 가운데 (goal-only-v1) ' + JSON.stringify(PB)); }
  // gs-tl-v1 (jacob 12-12 photo: 위쪽 정보창은 왼쪽 위 FM 점수판 밑): default place 'tl', 위 가운데 kept as a choice, a dragged place stays
  await pg.evaluate(() => localStorage.setItem('yagobi.ovlay', 'c'));   // P1/P2 look at 배치 C (default until goal-only-v1)
  const PL = await pg.evaluate(() => { const r = []; const f = () => (window.__ovPlaces() || '').split('|')[3]; const k = 'yagobi.ovnote', o = localStorage.getItem(k);
    localStorage.removeItem(k); r.push(f()); localStorage.setItem(k, JSON.stringify({ pl: 'tc' })); r.push(f()); localStorage.setItem(k, JSON.stringify({ fx: 0.2, fy: 0.3 })); r.push(f()); localStorage.setItem(k, JSON.stringify({ fx: 0.36, fy: 0.62, pl: 'bc' })); r.push(f());
    localStorage.removeItem(k); const oc = localStorage.getItem('yagobi.overlay'), c = JSON.parse(oc || '{}'); localStorage.setItem('yagobi.overlay', JSON.stringify(Object.assign({}, c, { on: true, place: 'tl' }))); r.push(f()); localStorage.setItem(k, JSON.stringify({ pl: 'tl' })); r.push(f());
    if (oc == null) localStorage.removeItem('yagobi.overlay'); else localStorage.setItem('yagobi.overlay', oc);
    if (o == null) localStorage.removeItem(k); else localStorage.setItem(k, o); return r; });
  ok('P1', PL[0] === 'bl' && PL[1] === 'tc0' && /^free:0\.2000:0\.3000$/.test(PL[2]) && PL[3] === 'bc' && PL[4] === 'bl' && PL[5] === 'tl', '정보창 자리 (ov-lay-v1 배치 C 기본 = 아래 왼쪽): 기본 아래 왼쪽 · 위 가운데 · 옮긴 자리 · 아래 가운데 · 채팅이 왼쪽 위면 위 가운데 · 고른 왼쪽 위는 그대로 ' + JSON.stringify(PL));
  await ppOff(false);
  { const P2 = await pg.evaluate(() => { const r = [], f = () => (window.__ovPlaces() || '').split('|')[3], keep = ['yagobi.ovnote', 'yagobi.ovlay', 'yagobi.ovblu', 'yagobi.pph', 'yagobi.ovpp'].map(k => [k, localStorage.getItem(k)]);
      ['yagobi.ovnote', 'yagobi.ovpp'].forEach(k => localStorage.removeItem(k)); localStorage.setItem('yagobi.ovlay', 'c'); localStorage.setItem('yagobi.pph', JSON.stringify({ h: 200, dpr: 1, at: Date.now() }));
      localStorage.setItem('yagobi.ovblu', '0'); r.push(f()); localStorage.setItem('yagobi.ovblu', '1'); r.push(f());
      keep.forEach(([k, v]) => v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v)); return r; });
    ok('P2', P2[0] === 'tl' && P2[1] === 'blu:208', '배치 C + 선수 기록 판 켜짐: 옛 exe면 왼쪽 위 · 새 exe(blu=1)면 판 바로 위 ' + JSON.stringify(P2)); }
  await pg.evaluate(() => localStorage.removeItem('yagobi.ovlay'));
  const XR = await pg.evaluate(() => { const C = YG.state.gslC; const p = (C && C.pages || []).filter(x => x.t === 'race')[0]; if (!p) return { none: (C && C.pages || []).map(x => x.t).join(',') }; const h = YG.ov3.gsSkinHtml({ pages: [p, { t: 'x', l1: 'x' }], i: 0, tm: C.tm, pa: 0 }); return { h, n: (h.match(/<polyline/g) || []).length }; });
  ok('R1', XR.h && XR.n === 2 && /XG RACE/.test(XR.h) && /gt-xr/.test(XR.h), 'xG 흐름 쪽: 두 줄 그림 + 한 문장 ' + (XR.h ? tx(XR.h).slice(0, 80) : JSON.stringify(XR)));
  // ④ 우리 vs 상대 카드 (jacob 사진 '오프사이드 0 : 3'): 숫자 줄 + 막대, 제목 한 번
  const V = await pg.evaluate(() => { const nk = { tag: '경기 숫자', t: '오프사이드', g: '<div class="nx-tm"><i></i>브래드</div><b class="nx-big">0</b><div class="nx-bar"><div>반즐리가 자꾸 걸려요</div><p><i style="width:4%;background:#00f"></i><i style="flex:1;background:#999"></i></p></div><b class="nx-big">3</b><div class="nx-tm">반즐리<i></i></div>', l1: '오프사이드 <em>0</em> : 3', l2: '' };
    const h = YG.ov3.gsSkinHtml({ pages: [{ t: 'note', nk, cls: ' even', l1: nk.l1, l2: '' }, { t: 'x', l1: 'x' }], i: 0, tm: YG.state.gslC.tm, pa: 0 }); const r = document.getElementById('ovRoot'); r.className = 'gsroot gt-on'; document.documentElement.classList.add('gswin'); r.innerHTML = h; const g = r.querySelector('.gs'), gr = g.getBoundingClientRect(), side = r.querySelector('.g2-sd');
    const lap = []; const ls = [].slice.call(side.querySelectorAll('b,em')); for (let i = 0; i < ls.length; i++) for (let j = i + 1; j < ls.length; j++) { const a = ls[i].getBoundingClientRect(), c = ls[j].getBoundingClientRect(); if (Math.min(a.right, c.right) - Math.max(a.left, c.left) > 1 && Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top) > 1) lap.push(ls[i].textContent + '/' + ls[j].textContent); }
    return { k: (r.querySelector('.g2-hd>b') || {}).textContent || '', v: r.querySelector('.g2-tx>b').textContent, nxTm: !!side.querySelector('.nx-tm'), lap, out: [].slice.call(side.querySelectorAll('*')).some(x => x.getBoundingClientRect().right > gr.right + 1) }; });
  ok('V1', !V.nxTm && !V.lap.length && !V.out && /반즐리가 자꾸 걸려요/.test(V.k) && !/^오프사이드/.test(V.k), '우리 vs 상대 카드: 이름 대신 엠블럼 숫자 줄, 겹침 없음, 제목 한 번 ' + JSON.stringify(V));
  }
  ok('W3-data',GU.cm.join('|')==='리그 원|유로파 리그|'&&GU.pid===77,'대회별 이름과 득점자 번호');
  const race=await pg.evaluate(()=>{
    const m={live:true,home:'북부',away:'남부',mineHome:false,hs:0,as:0,highlight:'True',
      overview:'False',hInc:[],aInc:[],hMen:[],aMen:[],date:'2028-02-24'};
    const d={club:m.away,liveMatch:{match:m}}, O=YG.ov3;
    const feed=(t,ours,them)=>{
      m.time=String(t-1).padStart(2,'0')+':30';
      m.hStats={ExpectedGoals:them};m.aStats=ours===null?{}:{ExpectedGoals:ours};
      return O.gsLive(d,Date.now(),'infm').pages.find(p=>p.t==='race');
    };
    const pts=[[2,.1,.1],[6,.3,.2],[10,.6,.3],[14,.7,.4],[18,.9,.6],[22,1.2,.7]];
    const early=pts.slice(0,-1).some(p=>feed(...p));
    const row=feed(...pts.at(-1));
    return {early,actual:row?.race?.pts,pts,missing:!!feed(23,null,.8),msg:row?.l1};
  });
  ok('R1-data',!race.early&&!race.missing&&race.msg?.startsWith('xG 흐름')&&
    JSON.stringify(race.actual)===JSON.stringify(race.pts),'원정 경기 xG 두 계열의 6개 표본과 결측 시 생략');
  // ⑤ 비서 한 줄 = 제목 + 이유
  // co-head-v1 is internal: checked through the pinned 비서 card in the chat window
  const chat = await ctx.newPage(); chat.on('pageerror', e => errs.push('chat ' + String(e)));
  await chat.addInitScript(() => { const o = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'yagobi.cofeed' && !window.__allow) return; return o.call(this, k, v); }; });
  await chat.goto(U + '/?overlay=1');
  await chat.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.state.data.liveMatch && YG.state.data.liveMatch.match, null, { timeout: 20000 });
  if (retired) {
  const PIN = await chat.evaluate(async () => { const m = YG.state.data.liveMatch.match, id = YG.ov3.mcId(m); window.__allow = 1; localStorage.setItem('yagobi.overlay', JSON.stringify({ when: 'match', on: true, cap: true, capStyle: 'pin' })); localStorage.setItem('yagobi.fcfeed', JSON.stringify({ id, at: Date.now() + 60000, viewers: 1000, rows: [{ at: Date.now(), html: '<div class="fc-m"><b class="fc-n">팬</b> <span class="fc-t">가자</span></div>' }] })); localStorage.setItem('yagobi.cofeed', JSON.stringify({ id, seq: 99, at: Date.now() + 3000, ev: { text: '지금은 버틸 시간이에요. 라인을 조금 내려도 괜찮아요.', k: 'tip', when: "66'", cat: 'gear' } })); window.__allow = 0;
    for (let i = 0; i < 30; i++) { await new Promise(r => setTimeout(r, 300)); const cl = document.querySelector('.ovf-pin .cl-card'); if (cl) return { cl: 1, tx: ((cl.querySelector('.cl-text') || cl).textContent || '').replace(/\s+/g, ' ').trim(), tag: (cl.querySelector('.cl-tag') || {}).textContent || '' }; const p = document.querySelector('.ovf-pin p'); if (p) return { hl: (p.querySelector('.op-hl') || {}).textContent || '', rs: (p.querySelector('.op-rs') || {}).textContent || '', cat: (document.querySelector('.ovf-pin .op-cat') || {}).className || '' }; } return { none: 1 }; });
  ok('C1', PIN.cl ? (/지금은 버틸 시간이에요/.test(PIN.tx) && /라인을 조금/.test(PIN.tx) && !!PIN.tag.trim()) : (PIN.hl === '지금은 버틸 시간이에요.' && /라인을 조금/.test(PIN.rs) && /c-gear/.test(PIN.cat)), '비서 카드 (cap-look card since c58, or the old pin): 문장 + 이유 + 종류 칩 ' + JSON.stringify(PIN));
  }
  // ⑥ 비서 '다른 경기장' 소식: 다른 경기 점수가 바뀌어 우리 예상 순위가 바뀌면 한 번
  const A = await pg.evaluate(() => { const O = YG.ov3, d0 = YG.state.data, out = { tried: 0 }; const base = JSON.parse(JSON.stringify(d0)), m0 = base.liveMatch.match; m0.time = '66:00';
    Object.assign(m0,{live:true,done:false,period:'SecondHalf',date:'2027-10-24',home:'홈구단',away:'원정구단',
      mineHome:true,comp:'연습 리그',hs:0,as:0,hInc:[],aInc:[]});
    base.club=m0.home;base.division=m0.comp;base.liveMatch.division=m0.comp;
    base.table=[m0.home,'경쟁구단','다른구단',m0.away].map((team,i)=>({
      team,mine:i===0,points:[20,19,10,9][i],played:9,pos:i+1,gf:14,ga:10}));
    base.liveMatch.table=[];base.roundFx=[];
    base.liveMatch.scores=[{home:'경쟁구단',away:'다른구단',live:true,hs:0,as:0}];
    const sc = (base.liveMatch.scores || []).filter(x => !x.mine); O.tips(base, m0);   // first read = recorded silently
    for (let i = 0; i < sc.length && !out.tip; i++) for (const side of ['hs', 'as']) { const d = JSON.parse(JSON.stringify(base)), s = d.liveMatch.scores.filter(x => !x.mine)[i]; s[side] = String((+s[side] || 0) + 3); const T = O.tips(d, d.liveMatch.match) || []; out.tried++; const t = T.filter(x => /^around:/.test(x.id))[0]; if (t) { out.tip = t.text; out.cat = O.cat(t.id); break; } O.tips(base, m0); }
    return out; });
  ok('A1', A.tip && /^이대로면 우리가 \d+위로 (올라가요|내려가요)\. 다른 경기장 소식: .+ \d+-\d+ .+\./.test(A.tip) && (A.cat === 'around' || A.cat === 'flow')   /* biseo-ef-v1: five colour groups, 다른 경기장 = flow colour */, '비서: 다른 경기장 골로 예상 순위가 바뀌면 그 경기와 순위 ' + JSON.stringify(A));
  ok('A1-data',A.cat==='flow'&&A.tip?.includes('2위로 내려가요.')&&A.tip.includes('경쟁구단 3-0 다른구단'),
    '다른 경기로 1위에서 2위로 내려간 점수 확인');
  // ⑦ 채팅: 다른 경기장 반응 줄은 22자 안 (긴 클럽 이름 6자 기준)
  await chat.evaluate(()=>new Promise(resolve=>YG.loadMod('fanchat',resolve)));
  const F = await chat.evaluate(() => { const L = YG.mods && YG.mods.fanchat && YG.mods.fanchat._L; if (!L) return { none: 1 }; const long = []; let n = 0; Object.keys(L).forEach(per => ['osGood', 'osBad'].forEach(k => (L[per][k] || []).forEach(t => { n++; const s = t.replace(/\{n\}/g, '울버햄프턴').replace(/\{\w+\}/g, 'x'); if (s.length > 22) long.push(s); }))); return { n, long }; });
  ok('F1', F.n >= 20 && !F.long.length, '채팅 다른 경기장 반응 ' + F.n + '줄, 22자 넘는 줄 없음 ' + JSON.stringify(F.long));
  if (retired) {
  // ⑨ cap-once-fm-v1: a 비서 line already on the game screen (panel says it is on screen) is left out of the Yagobi strip, and comes back when the panel stops
  { const mp = await ctx.newPage(); mp.on('pageerror', e => errs.push('main: ' + String(e))); await mp.goto(U + '/');
    let has0 = null; for (let i = 0; i < 40 && !has0; i++) { await sleep(1000); has0 = await mp.evaluate(() => { const P = YG.state.coPrev, s = document.querySelector('.mtc-sb .sbx-co, .sbx-co'); return P && P.log && P.log[0] && P.log[0].text && s ? P.log[0].text : null; }); }
    let gone = null, back = null; if (has0) { const beat = () => mp.evaluate(() => { const P = YG.state.coPrev; localStorage.setItem('yagobi.ovcapup', JSON.stringify({ at: Date.now(), t: P.log[0].text })); });
      for (let i = 0; i < 8 && !gone; i++) { await beat(); await sleep(800); gone = await mp.evaluate(() => !document.querySelector('.sbx-co')); }
      await sleep(6500); back = await mp.evaluate(() => !!document.querySelector('.sbx-co')); }
    ok('M1', has0 && gone && back, '비서 말이 경기 화면 자막에 떠 있으면 야고비 점수판 아래 줄은 빠지고, 자막이 사라지면 다시: ' + JSON.stringify({ had: !!has0, gone, back })); await mp.close(); }
  }
  // ⑩ ov-sets-v1: a worn 중계 세트 (yagobi.ovset) dresses the overlay chat; taking it off puts the base look back
  { const cp2 = await ctx.newPage(); cp2.on('pageerror', e => errs.push('set: ' + String(e))); await cp2.goto(U + '/?overlay=1'); await sleep(2500);
    const bg0 = await cp2.evaluate(() => getComputedStyle(document.getElementById('ovRoot')).backgroundColor);
    await cp2.evaluate(() => localStorage.setItem('yagobi.ovset', 'night')); await sleep(2500);
    const on = await cp2.evaluate(() => ({ cls: document.body.classList.contains('ysk-ovset-night'), css: !!document.getElementById('ovSetCss') && /^\/v6-[a-z0-9-]{1,30}\.css$/.test(new URL(document.getElementById('ovSetCss').href).pathname),   /* LiveServer.cs serves only /app.css and /v6-*.css */ bg: getComputedStyle(document.getElementById('ovRoot')).backgroundColor }));
    await cp2.evaluate(() => localStorage.setItem('yagobi.ovset', '')); await sleep(2500);
    const off = await cp2.evaluate(() => ({ cls: /ysk-ovset-/.test(document.body.className), bg: getComputedStyle(document.getElementById('ovRoot')).backgroundColor }));
    await cp2.evaluate(() => localStorage.setItem('yagobi.ovset', 'base')); await sleep(2500);
    const bs = await cp2.evaluate(() => /ysk-ovset-/.test(document.body.className));
    await cp2.evaluate(() => localStorage.setItem('yagobi.ovset', 'terrace')); await sleep(2500);
    const tc = await cp2.evaluate(() => ({ c1: getComputedStyle(document.body).getPropertyValue('--os-c1').trim(), club: String(YG.state.data && YG.state.data.color || '') }));
    await cp2.evaluate(() => localStorage.setItem('yagobi.ovset', '')); await sleep(1500);
    ok('S2', !bs && /^rgb\(/.test(tc.c1) && tc.c1 !== 'rgb(138, 21, 56)', '중계 세트: base는 그대로, 테라스는 클럽 색을 따라감 ' + JSON.stringify({ bs, tc }));
    ok('S1', on.cls && on.css && on.bg !== bg0 && !off.cls && off.bg === bg0, '중계 세트: 입으면 채팅 창 모양이 바뀌고, 벗으면 원래대로 ' + JSON.stringify({ bg0, on, off })); await cp2.close(); }
  ok('E0', !errs.length, '페이지 오류 없음 ' + errs.slice(0, 3).join(' | '));
  await b.close(); srv.kill();
  let bad = 0; rows.forEach(r => { if (!r[1]) bad++; console.log((r[1] ? '✅' : '❌') + ' ' + r[0] + ' ' + r[2]); }); console.log(bad ? 'FAIL ' + bad : 'OK ' + rows.length); process.exit(bad ? 1 : 0);
})();
