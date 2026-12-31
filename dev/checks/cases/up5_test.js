// 팬 채팅 · 비서 말 업그레이드 (jacob 12-08 '다섯 개 모두'): fc-club-v2 닉네임 정리 · al-row-v1 알림 줄 · chat-read-v1 · say-who-v1 · tail-act-v1 · gs-flat-v1 · big-quiet-v1
// usage: node up5_test.js <live dir> [port]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
// The historical WebView assertions remain accessible in a separate run.
// A current pass does not cover the removed windows or native FM rendering.
const retired=process.env.YAGOBI_TEST_PART==='retired-overlay';
console.log(retired?'RETIRED overlay checks requested':'CURRENT · 닉네임·비서 조언·골·알림·채팅·화면 전환·휴식 / retired-overlay 별도');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27421);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'up5-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
const U = 'http://127.0.0.1:' + PORT;
(async () => {
  fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: retired ? 3.0 : 300, start: 60, date: '2027-10-20' }));
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const errs = [];
  const open = async (url, init) => { const ctx = await b.newContext({ viewport: { width: 1600, height: 900 }, screen: { width: 1920, height: 1080 } }); const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(String(e))); await pg.goto(U + '/api/version'); await pg.evaluate(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.uiskin', 'default'); }); /* sk-def-v1: these overlay checks compare the old default palette (먹빛 is the default skin now) */ if (init) await init(pg); await pg.goto(U + url); return pg; };
  const pg = await open('/');
  await pg.waitForFunction(() => window.YG && YG.ov3 && YG.mods && YG.mods.fanchat && YG.mods.fanchat._debug && YG.mods.fanchat._debug() && YG.state && YG.state.data && YG.state.data.liveMatch, null, { timeout: 30000 });
  // ② 닉네임
  const N = await pg.evaluate(() => {
    const F = YG.mods.fanchat, d = { club: '블랙번', table: [{ team: '버밍엄' }, { team: '블랙번' }, { team: '사우샘프턴' }], recent: [{ opp: '밀월' }] };
    const fc = { fans: { '버밍엄팬48': { n: 3 }, '1998부터버밍엄2': { n: 9 }, '블랙번팬7': { n: 2 }, '치킨사랑': { n: 4 }, '조용한팬': { n: 1 }, '나는솔로': { n: 1 }, '밀월직관러': { n: 1 } }, bj: '버밍엄공식TV', bjPR: 1 };
    F._sweep(fc, d);
    const fc2 = { fans: { '블랙번팬7': { n: 2 } }, bj: '블랙번공식TV', bjPR: 1 }; F._sweep(fc2, d);
    return { left: Object.keys(fc.fans).sort().join(','), old: Object.keys(((fc.byClub || {})._old || {}).fans || {}).sort().join(','), bj: fc.bj, bj2: fc2.bj, keep2: Object.keys(fc2.fans).join(',') };
  });
  ok('N1', N.left === ['나는솔로', '블랙번팬7', '조용한팬', '치킨사랑'].sort().join(',') && /버밍엄팬48/.test(N.old) && /1998부터버밍엄2/.test(N.old) && /밀월직관러/.test(N.old), '다른 클럽 이름이 든 단골은 빠지고(보관), 클럽 이름이 아닌 닉네임은 그대로: 남음 ' + N.left + ' / 보관 ' + N.old);
  ok('N2', N.bj === null && N.bj2 === '블랙번공식TV' && N.keep2 === '블랙번팬7', '예전 클럽 공식TV는 새로 뽑고, 지금 클럽 것은 그대로');
  // ④ 비서 한 문장
  const W = await pg.evaluate(() => {
    const O = YG.ov3, out = {}; localStorage.setItem('yagobi.coach', JSON.stringify({ tone: 'cheer' }));
    const t = { text: 'Cantwell 빼고 Gallagher 넣을 때예요. 체력이 58%까지 떨어졌어요.', short: 'x' }, tails = /너라면 잘 풀 거야|끝까지 응원할게|할 수 있어|내가 옆에 있잖아|화이팅/;
    let a = 0, g = 0, o = 0; for (let s = 0; s < 10; s++) { if (tails.test(O.wrap(Object.assign({ id: 'tired:Cantwell' }, t), s))) a++; if (tails.test(O.wrap(Object.assign({ id: 'chase' }, t), s))) g++; if (tails.test(O.wrap(Object.assign({ id: 'corner' }, t), s))) o++; }
    out.a = a; out.g = g; out.o = o; out.s = O.wrap(Object.assign({ id: 'poor:Cantwell' }, t), 2); localStorage.removeItem('yagobi.coach');
    // 실제 경기 자료: 체력이 떨어진 선수 → 누구를 넣을지까지
    const d = JSON.parse(JSON.stringify(YG.state.data)), m = d.liveMatch.match, mine = m.mineHome ? m.hMen : m.aMen; let p = null;
    (mine || []).slice(0, 11).forEach(function (x, i) { if (i === 7) { x.cond = 52; x.pos = 'M (C)'; p = x; } });
    const pick = function () { let tips = []; try { tips = O.tips(d, m) || []; } catch (e) { out.err = String(e); } const tt = tips.filter(function (x) { return /^tired:/.test(x.id); })[0]; return tt ? { text: tt.text, short: tt.short, chips: tt.chips } : null; };
    m.hBench = []; m.aBench = []; out.tip0 = pick();   // 벤치가 비면 예전 문장 그대로
    const bench = [{ name: 'Tom Keeper', pos: 'GK', cond: 100 }, { name: 'Wide Two', pos: 'D (R)', cond: 99 }, { name: 'Sub One', pos: 'M (C)', cond: 96 }]; m.hBench = bench; m.aBench = bench; out.tip = pick(); out.who = p && p.name; out.cat = O.cat('poor:X');
    return out;
  });
  ok('W1', W.a === 0 && W.g === 0 && W.o > 0, '할 일(교체 · 기어) 조언 끝에는 응원 말이 안 붙고, 다른 말에는 그대로 (교체 ' + W.a + ' · 기어 ' + W.g + ' · 그 밖 ' + W.o + '/10): ' + W.s);
  ok('W2', W.tip && /빼고 One 넣을 때예요\. 체력이 52%/.test(W.tip.text) && / → One\. 체력 52%/.test(W.tip.short) && W.tip.chips.some(c => /One 같은 자리 · 컨디션 96%/.test(c)), '체력 교체 조언은 같은 자리 벤치 선수 이름까지: ' + (W.tip ? W.tip.text + ' | ' + W.tip.short + ' | ' + W.tip.chips.join(', ') : '없음 ' + (W.err || '')));
  ok('W2b', W.tip0 && /교체하거나/.test(W.tip0.text) && !/넣을 때/.test(W.tip0.text), '벤치에 맞는 선수가 없으면 이름 없이 예전 문장: ' + (W.tip0 ? W.tip0.text : '없음'));
  ok('W3', W.cat === 'sub', '경기력 교체도 🔁 교체 신호 꼬리표');
  // ⑤ 골 띠
  const source=fs.readFileSync(path.join(LIVE,'app.js'),'utf8').replace(/\r\n/g,'\n');
  const from=source.indexOf('\n  function gsHtml('), to=source.indexOf('\n  }',from);
  const pct=source.match(/\n  function gsPct\([^\n]+/);
  if(from<0||to<0||!pct)throw Error('매치센터 득점 띠 함수를 찾지 못함');
  const G = await pg.evaluate(({render,pct}) => {
    const strip=Function('esc','lastName',pct+'\n'+render+'\nreturn gsHtml;')(YG.esc,YG.lastName);
    const tx = h => h.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(), c = { ours: false, home: '사우샘프턴', away: '블랙번', hs: 3, as: 0, mean: '3골 차', who: 'A. Armstrong', min: "50'", p0: 0.01, p1: 0.01 };
    return { flat: tx(strip(c)), mv: tx(strip(Object.assign({}, c, { hs: 1, as: 1, p0: 0.31, p1: 0.52, ours: true, n: 4 }))), late: tx(strip(Object.assign({}, c, { min: "90+2'" }))) };
  }, {render:source.slice(from,to+4),pct:pct[0]});
  ok('G1', !/승리 확률/.test(G.flat) && /Armstrong · 남은 40분$/.test(G.flat), '안 바뀐 확률은 빼고 남은 시간만: ' + G.flat);
  ok('G2', !/승리 확률/.test(G.mv) && /남은 \d+분/.test(G.mv) && !/승리 확률|남은/.test(G.late), 'gs-nowp-v1: 확률 없이 남은 시간만, 90분 뒤엔 없음: ' + G.mv + ' / ' + G.late);
  // ③ 큰 장면 뒤 20초
  const B = await pg.evaluate(() => {
    const F = YG.mods.fanchat, C = F._debug(), out = {}; if (!C) return { none: 1 };
    C.q = []; F._burst('idleD', {}, 1); out.pre = !(C.bigTo > Date.now()); C.q = [];
    F._burst('goal', { g: 'Cantwell' }, 12); out.to = Math.round((C.bigTo - Date.now()) / 1000); out.sit = C.bigSit; out.n = C.q.length;
    C.q = []; F._burst('goal', { g: 'Cantwell' }, 1); out.one = Math.round((C.bigTo - Date.now()) / 1000);
    return out;
  });
  ok('B1', B.pre && B.to >= 19 && B.to <= 20 && B.sit === 'goal' && B.n >= 5, '골 뒤 20초 동안은 그 장면 얘기만: ' + JSON.stringify(B));
  for(const [id,pass,msg] of rows)console.log('main',id,pass?'PASS':'FAIL',msg);
  ok('main-errors',!errs.length,errs.join(' | '));
  // 알림 줄 · 읽기 쉬운 채팅 (오버레이 창)
  const d0 = await (await fetch(U + '/api/live')).json(), m0 = d0.liveMatch.match, id = [m0.date || '', m0.home || '', m0.away || ''].join('|');
  const row = (n, t, bd) => ({ at: Date.now() + 5e5, html: '<div class="fc-m">' + (bd || '') + '<b class="fc-n" style="--nc:hsl(20 72% 66%)">' + n + '</b> <span class="fc-t">' + t + '</span></div>' });
  const feed = { id, at: Date.now() + 5e5, viewers: '3,214', mood: '🔥', hot: 0, al: { html: '<div class="fc-al sub"><i>⭐</i><div><b>로버스1875</b><em>구독 시작!</em><span>새 구독자 환영해요</span></div></div>', until: Date.now() + 5e5 }, rows: ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i', 'j'].map((x, i) => row('팬' + x, '말 ' + i, i === 8 ? '<i class="fc-tier gold">🥇</i><i class="fc-tier old">🧓</i><i class="fc-bd sb">⭐</i><i class="fc-lv l2">12</i>' : '')) };
  const ov = await open('/?overlay=1', async p => { await p.evaluate(f => { localStorage.setItem('yagobi.fanchat', JSON.stringify({cast:false,pp:false,rec:false})); localStorage.setItem('yagobi.overlay', JSON.stringify({ when: 'match', on: true })); localStorage.setItem('yagobi.fcfeed', JSON.stringify(f)); }, feed); await p.addInitScript(() => { const o = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'yagobi.fcfeed') return; return o.call(this, k, v); }; }); });
  await ov.waitForSelector('.ov-fan .ovf-al .fc-al', { timeout: 15000 }).catch(() => { });
  // 기본 방송형은 st에서 별도로 확인. 이 창은 일반형 흰 글씨와 알림을 본다.
  await ov.waitForFunction(() => window.YG?.mods?.ovuni && document.querySelector('#ovFan .ovf-rows'), null,{timeout:5000});
  const A = await ov.evaluate(() => { const f = document.querySelector('.ov-fan'); if (!f) return null; const al = f.querySelector('.ovf-al .fc-al'), ms = [].slice.call(f.querySelectorAll('.ovf-list .fc-m')), ar = al && al.getBoundingClientRect(), cs = getComputedStyle;
    return { alH: ar ? Math.round(ar.height) : -1, n: ms.length, over: ar ? ms.some(x => { const r = x.getBoundingClientRect(); return r.height > 0 && r.top < ar.bottom - 1 && r.bottom > ar.top + 1; }) : true, alTxt: al ? al.innerText.replace(/\s+/g, ' ') : '', tc: cs(ms[0].querySelector('.fc-t')).color, fs: parseFloat(cs(ms[0].querySelector('.fc-t')).fontSize), bd: [].slice.call(f.querySelectorAll('.fc-bd.sb,.fc-lv')).filter(x => cs(x).display !== 'none').length, tier: [].slice.call(f.querySelectorAll('.fc-tier')).filter(x => cs(x).display !== 'none').length, op: YG.ov3.cfg().op }; });
  console.log('plain',JSON.stringify(A));
  ok('A1', A && A.alH > 0 && A.alH <= 44 && !A.over && A.n >= 6, '알림은 채팅 위 한 줄(' + (A && A.alH) + 'px)이고 글을 가리지 않음, 채팅 ' + (A && A.n) + '줄 보임');
  ok('A2', A && /로버스1875/.test(A.alTxt) && /구독 시작/.test(A.alTxt), '알림 줄 글: ' + (A && A.alTxt));
  ok('C1', A && A.tc === 'rgb(255, 255, 255)' && A.fs >= 14 && A.bd === 0 && A.tier === 1, '채팅 글은 흰색 ' + (A && A.fs) + 'px, 닉네임 옆 표시는 하나만 (등급 ' + (A && A.tier) + ' · 그 밖 ' + (A && A.bd) + ')');
  ok('C2', A && A.op === 100, '오버레이 바탕 기본 = 진하게 (' + (A && A.op) + ')');
  if(retired){
  // cap-line-in-v1: 비서 '채팅 한 줄'은 팬 채팅 안의 한 줄
  const capOv = async st => { const p = await open('/?overlay=1', async p => { await p.evaluate(([f, st, id]) => { localStorage.setItem('yagobi.overlay', JSON.stringify({ when: 'match', on: true, cap: true, capStyle: st })); localStorage.setItem('yagobi.fcfeed', JSON.stringify(Object.assign({}, f, { al: null }))); localStorage.setItem('yagobi.cofeed', JSON.stringify({ id: id, seq: 7, at: Date.now() + 3000, ev: { text: '공이 왼쪽으로 잘 안 가요. 왼쪽 측면 선수 패스가 15개, 오른쪽이 48개예요.', k: 'tip', when: "29'" } })); }, [feed, st, id]); await p.addInitScript(() => { const o = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'yagobi.fcfeed') return; return o.call(this, k, v); }; }); });
    await p.waitForSelector(st === 'line' ? '.ov-fan .ovf-capln' : '.ov-fan .ovf-pin', { timeout: 15000 }).catch(() => { });
    return p.evaluate(() => { const f = document.querySelector('.ov-fan'), cl = f && f.querySelector('.ovf-capln'), pin = f && f.querySelector('.ovf-pin'), fr = f && f.getBoundingClientRect(), cr = cl && cl.getBoundingClientRect(), ms = f ? [].slice.call(f.querySelectorAll('.ovf-list .fc-m')) : []; return { line: !!cl, pin: !!pin, inList: !!(cl && cl.parentElement.classList.contains('ovf-list')), last: !!(cl && ms[ms.length - 1] === cl), inside: !!(cr && cr.left >= fr.left && cr.right <= fr.right + 1), h: cr ? Math.round(cr.height) : 0, txt: cl ? cl.innerText.replace(/\s+/g, ' ') : '', n: ms.length, host: YG.ov3.cfg().capStyle }; }); };
  const CL = await capOv('line'), CP = await capOv('pin');
  ok('K1', CL.line && !CL.pin && CL.inList && CL.last && CL.inside && CL.h <= 60 && /비서/.test(CL.txt) && /48개/.test(CL.txt), "'채팅 한 줄'은 채팅 맨 아래 한 줄로, 채팅 창 폭 안에 (" + CL.h + 'px, 채팅 ' + CL.n + '줄): ' + CL.txt.slice(0, 40));
  ok('K2', CP.pin && !CP.line, "'채팅창 고정'은 그대로 맨 위 📌");
  }
  // ov-steady-v1: 새 글이 와도 창 전체를 다시 그리지 않고, 비서 카드 · 알림이 뜨고 져도 창 크기가 그대로
  const st = await open('/?overlay=1', async p => { await p.evaluate(([f]) => { localStorage.setItem('yagobi.overlay', JSON.stringify({ when: 'match', on: true, cap: true, capStyle: 'pin' })); localStorage.setItem('yagobi.fcfeed', JSON.stringify(Object.assign({}, f, { al: null, rows: f.rows.slice(0, 6) }))); localStorage.removeItem('yagobi.cofeed'); }, [feed]); await p.addInitScript(() => { const o = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'yagobi.fcfeed' && !window.__allow) return; return o.call(this, k, v); }; }); });
  await st.waitForSelector('.ov-fan .ovf-list .fc-m', { timeout: 15000 }).catch(() => { });
  const snap = (mark) => st.evaluate(mark => { const f = document.querySelector('#ovFan > .ov-fan'), ms = [].slice.call(f.querySelectorAll('.ovf-list .fc-m')), pin = f.querySelector('.ovf-pin'), av = pin && pin.querySelector('.co-av'); const o = { h: Math.round(f.getBoundingClientRect().height), w: Math.round(f.getBoundingClientRect().width), n: ms.length, kept: ms.filter(x => x.__mk).length, pin: !!pin, avKept: !!(av && av.__mk), box: f.__mk === 1, al: !!f.querySelector('.ovf-al'), bottom: ms.length ? Math.round(f.getBoundingClientRect().bottom - ms[ms.length - 1].getBoundingClientRect().bottom) : -1 }; if (mark) { ms.forEach(x => { x.__mk = 1; }); f.__mk = 1; if (av) av.__mk = 1; } return o; }, mark);
  const put = async (rowsN, al, cap) => { await st.evaluate(([f, n, al, cap, id]) => { window.__allow = 1; localStorage.setItem('yagobi.fcfeed', JSON.stringify(Object.assign({}, f, { al: al ? f.al : null, rows: f.rows.slice(0, n) }))); window.__allow = 0; if (cap) localStorage.setItem('yagobi.cofeed', JSON.stringify({ id: id, seq: cap, at: Date.now(), ev: { text: cap === 1 ? '공이 왼쪽으로 잘 안 가요. 왼쪽 측면 선수 패스가 15개, 오른쪽이 48개예요.' : '상대가 4-2-4로 바꿨어요.', k: 'tip', when: "29'" } })); }, [feed, rowsN, al, cap, id]); await sleep(2600); };
  const s0 = await snap(1); await put(8, 0, 0); const s1 = await snap(1); await put(9, 0, 1); const s2 = await snap(1); await put(10, 0, 2); const s3 = await snap(1); await put(10, 1, 0); const s4 = await snap(0);
  const hs = [s0, s1, s2, s3, s4].map(x => x.h);
  if(retired){
  ok('T1', hs.every(h => h === hs[0]) && [s0, s1, s2, s3, s4].every(x => x.w === s0.w) && s2.pin && s4.al, '줄이 늘고 · 비서 카드가 뜨고 · 말이 바뀌고 · 알림이 떠도 창 크기 그대로: ' + hs.join(', ') + 'px');
  }
  ok('T1-current',hs.every(h=>h===hs[0])&&[s0,s1,s2,s3,s4].every(x=>x.w===s0.w)&&
    s0.n===6&&s1.n===8&&s2.n===9&&s3.n===10&&s4.al,
    '채팅 줄과 알림이 바뀌어도 창 크기는 유지 '+JSON.stringify([hs,s0.n,s1.n,s2.n,s3.n]));
  ok('T2', s1.box && s1.kept === s0.n && s1.n === 8 && s2.kept === s1.n && s3.kept >= s2.n - 1, '새 글이 오면 새 줄만 덧붙임 (있던 줄은 그대로 둠): ' + [s1.kept + '/' + s0.n, s2.kept + '/' + s1.n, s3.kept + '/' + s2.n].join(' · '));
  if(retired){
  ok('T3', s3.pin && s3.avKept, '비서 말이 바뀌어도 사진은 다시 그리지 않음');
  }
  ok('T4', [s0, s1, s2, s3].every(x => x.bottom >= 0 && x.bottom <= 20), '글은 늘 창 아래쪽에 붙어 있음 (아래 빈 공간 ' + [s0, s1, s2, s3].map(x => x.bottom).join(', ') + 'px)');
  // 방송형 기본 배색과 알림. overflow:hidden 밖의 잘린 옛 줄 대신 실제로 그려진 줄의 영역을 잰다.
  const liveChat = await st.evaluate(() => {
    const fan=document.querySelector('#ovFan > .ov-fan.ygcast'), row=fan?.querySelector('.ovf-rows'),
      alert=fan?.querySelector('.ovf-al .fc-al')?.getBoundingClientRect(), rect=row?.getBoundingClientRect();
    if(!alert || !rect)return {};
    const lines=[...row.querySelectorAll('.ovf-rl > .fc-m')].map(e=>e.getBoundingClientRect());
    const text=getComputedStyle(row.querySelector('.fc-m .fc-t'));
    return {ink:text.color,size:parseFloat(text.fontSize),paper:getComputedStyle(fan).backgroundColor,
      n:lines.length,clip:getComputedStyle(row).overflowY,
      full:lines.filter(r=>r.height>0 && r.top>=rect.top-1 && r.bottom<=rect.bottom+1).length,
      clear:rect.top>=alert.bottom-1 && lines.every(r=>Math.max(rect.top,r.top)>=alert.bottom-1),
      h:Math.round(alert.height)};
  });
  ok('A1-cast',liveChat.n===8 && liveChat.clip==='hidden' && liveChat.full>=6 && liveChat.clear &&
    liveChat.h>0 && liveChat.h<=44,'방송형 알림과 채팅 표시 영역 '+JSON.stringify(liveChat));
  ok('C1-cast',liveChat.ink==='rgb(244, 246, 249)' && liveChat.paper==='rgb(16, 18, 24)' && liveChat.size>=14,
    '방송형 기본 바탕과 글씨 '+JSON.stringify(liveChat));
  // al-slim-v1: 큰 후원(레전더리 등급)도 오버레이에서는 얇은 한 줄
  const alH = await st.evaluate(() => { const a = document.querySelector('#ovFan .ovf-al'); if (!a) return [-1]; const out = []; ['yt5', 'yt4', 'yt3', 'ach ac3'].forEach(c => { a.innerHTML = '<div class="fc-al don ' + c + '"><u class="ysh"></u><u class="yrn"><i class="ycn"></i></u><i class="ycn ybig"></i><div><small>LEGENDARY</small><b>real퇴근하자마자달려옴ㅠ</b><em>421</em><span>가자</span></div></div>'; out.push(Math.round(a.getBoundingClientRect().height)); }); return out; });
  ok('A5', alH.length === 4 && alH.every(h => h > 20 && h <= 34), '큰 후원 · 업적 알림도 채팅 위 얇은 한 줄 (' + alH.join(', ') + 'px)');
  if(retired){
  // ov-one-v1: '한 창으로 합치기' → 정보판이 채팅 창 맨 아래, 숫자 줄이 켜져 있으면 기대 득점 쪽은 뺌, 위쪽 창은 정보판을 안 그림
  const one = await open('/?overlay=1', async p => { await p.evaluate(([f]) => { localStorage.setItem('yagobi.overlay', JSON.stringify({ when: 'match', on: true, cap: true, capStyle: 'pin', one: true, oneb: true, strip: true })); localStorage.setItem('yagobi.fcfeed', JSON.stringify(Object.assign({}, f, { al: null }))); }, [feed]); await p.addInitScript(() => { const o = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'yagobi.fcfeed') return; return o.call(this, k, v); }; }); });
  await one.waitForSelector('#ovOne .gs', { timeout: 15000 }).catch(() => { });
  const oneR = await one.evaluate(async () => { const b = document.querySelector('#ovOne .gs'), f = document.querySelector('#ovFan > .ov-fan'); if (!b || !f) return { no: 1 }; const d = await (await fetch('/api/live')).json(), sh = YG.ov3.gsLive(d, Date.now(), true), sep = YG.ov3.gsLive(d, Date.now()); return { below: b.getBoundingClientRect().top >= f.getBoundingClientRect().bottom - 1, h: Math.round(b.getBoundingClientRect().height), stat: sh.pages.some(x => x.t === 'stat'), sepStat: !!sep && sep.pages.some(x => x.t === 'stat'), nav: [].slice.call(b.querySelectorAll('.gn')).some(x => getComputedStyle(x).display !== 'none') }; });
  ok('O1', !oneR.no && oneR.below && oneR.h === 82 && !oneR.stat && !oneR.nav, '한 창으로 합치기: 정보판이 채팅 바로 아래 (' + oneR.h + 'px), 위 숫자 줄과 겹치는 기대 득점 쪽은 빠짐 ' + JSON.stringify(oneR));
  // one-hot-v1: 클릭을 받을 줄 아는 프로그램에서는 합친 창의 ‹ › 가 보이고, 누르면 쪽이 넘어가며, 정보판 자리를 프로그램에 알려 줌
  const hot = await open('/?overlay=1', async p => { await p.evaluate(([f]) => { localStorage.setItem('yagobi.overlay', JSON.stringify({ when: 'match', on: true, cap: true, capStyle: 'pin', one: true, oneb: true })); localStorage.setItem('yagobi.fcfeed', JSON.stringify(Object.assign({}, f, { al: null }))); }, [feed]); await p.addInitScript(() => { window.__ovHot = 1; window.__msgs = []; window.chrome = window.chrome || {}; window.chrome.webview = { postMessage: m => window.__msgs.push(String(m)), addEventListener() { } }; const o = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'yagobi.fcfeed') return; return o.call(this, k, v); }; }); });
  await hot.waitForSelector('#ovOne .gs .gn', { timeout: 15000 }).catch(() => { });
  const hotR = await hot.evaluate(async () => { const b = document.querySelector('#ovOne .gs'); if (!b) return { no: 1 }; const r = b.getBoundingClientRect(), on0 = [].slice.call(b.querySelectorAll('.pg i')).findIndex(x => x.classList.contains('on')), nv = b.querySelector('.gn.r'), vis = nv && getComputedStyle(nv).display !== 'none'; if (nv) nv.click(); await new Promise(z => setTimeout(z, 300)); const b2 = document.querySelector('#ovOne .gs'), on1 = [].slice.call(b2.querySelectorAll('.pg i')).findIndex(x => x.classList.contains('on')), msg = window.__msgs.filter(m => /^ov:hot:/.test(m)).pop() || ''; return { vis, on0, on1, n: b2.querySelectorAll('.pg i').length, msg, bw: Math.round(r.width) }; });
  ok('O3', !hotR.no && hotR.vis && hotR.n > 1 && hotR.on1 === (hotR.on0 + 1) % hotR.n && /^ov:hot:\d+:\d+:\d+:\d+(;\d+:\d+:\d+:\d+){1,3}$/.test(hotR.msg) && hotR.msg.slice(7).split(';').every(q => +q.split(':')[2] <= 160 && +q.split(':')[2] < hotR.bw / 2 && +q.split(':')[3] <= 60), '합친 창에서도 ‹ › 로 쪽 넘김 (' + hotR.on0 + ' → ' + hotR.on1 + '), 프로그램에 누를 자리 알림 ' + hotR.msg);
  const noteOne = await open('/?overlay=1&note=1', async p => { await p.evaluate(() => { localStorage.setItem('yagobi.overlay', JSON.stringify({ when: 'match', on: true, one: true, oneb: true })); window.__up = setInterval(() => localStorage.setItem('yagobi.ovoneup', String(Date.now())), 500); localStorage.setItem('yagobi.ovoneup', String(Date.now())); }); await p.addInitScript(() => { const g = Storage.prototype.getItem; Storage.prototype.getItem = function (k) { if (k === 'yagobi.ovoneup' && window.__stale) return '0'; return g.call(this, k); }; setInterval(() => { if (!window.__stale) localStorage.setItem('yagobi.ovoneup', String(Date.now())); }, 500); }); });
  await sleep(5000); const nb = await noteOne.evaluate(() => !!document.querySelector('.gs.gs-live'));
  await hot.close().catch(() => { });
  await noteOne.evaluate(() => { window.__stale = 1; clearInterval(window.__up); }); await sleep(6500); const nb2 = await noteOne.evaluate(() => !!document.querySelector('.gs.gs-live'));
  ok('O4', nb2, '채팅 창이 정보판을 못 그리면 (채팅 끔 · 상자 없음) 위쪽 창이 다시 정보판을 그림');
  ok('O2', !nb, '합친 동안 위쪽 창은 정보판을 따로 그리지 않음 (골 · 퇴장 띠만)');
  // board-top-v1 (jacob 12-09 "비서+채팅으로 가고 상단은 따로 빼자"): 기본은 채팅 창에 정보판 없음, 위쪽 창이 정보판을 그림
  await noteOne.close().catch(() => { }); await one.close().catch(() => { });
  const topC = await open('/?overlay=1', async p => { await p.evaluate(([f]) => { localStorage.setItem('yagobi.overlay', JSON.stringify({ when: 'match', on: true, cap: true, capStyle: 'pin' })); localStorage.setItem('yagobi.fcfeed', JSON.stringify(Object.assign({}, f, { al: null }))); }, [feed]); await p.addInitScript(() => { const o = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'yagobi.fcfeed') return; return o.call(this, k, v); }; }); });
  const topN = await open('/?overlay=1&note=1', async p => { await p.evaluate(() => { localStorage.setItem('yagobi.overlay', JSON.stringify({ when: 'match', on: true })); }); });
  await topN.waitForSelector('.gs.gs-live', { timeout: 15000 }).catch(() => { }); await sleep(2500);
  const topR = { chat: await topC.evaluate(() => ({ fan: !!document.querySelector('#ovFan > .ov-fan'), board: !!document.querySelector('#ovOne .gs') })), note: await topN.evaluate(() => !!document.querySelector('.gs.gs-live')) };
  ok('O5', topR.chat.fan && !topR.chat.board && topR.note, '기본: 채팅 창은 비서 + 채팅만, 정보판은 위쪽 창에 ' + JSON.stringify(topR));
  await topC.close().catch(() => { }); await topN.close().catch(() => { });
  }
  const bd = await st.evaluate(() => { const h = document.createElement('div'); h.className = 'ov-fan'; h.innerHTML = '<i class="fc-mo">3개월</i><i class="fc-bd bj">BJ</i>'; document.querySelector('#ovFan').appendChild(h); const r = [].slice.call(h.children).map(x => parseFloat(getComputedStyle(x).fontSize)); h.remove(); return r; });
  ok('B12', bd.every(x => x >= 12), '채팅 배지 글자 12px 이상 (' + bd.join(', ') + ')');
  // chat-b-v1: 방송 채팅 모양 (개월 배지 보임, 매니저 글은 상자 없이 한 줄, 후원은 두 줄 높이 카드)
  const cb = await st.evaluate(retired => { const rl = document.querySelector('#ovFan .ovf-rl'); if (!rl) return { no: 1 }; const t = document.createElement('div'); t.innerHTML = '<div class="fc-m"><i class="fc-mo">3개월</i><b class="fc-n">팬</b> <span class="fc-t">말</span></div><div class="fc-m st-mgr"><i class="fc-bd mgr">매니저</i><b class="fc-n st-mgr">매니저1</b> <span class="fc-t">도배는 자제</span></div><div class="fc-m don big"><div class="fc-dh">🎁 <b class="fc-n">아주아주아주아주아주아주아주긴닉네임의팬</b> <em>30,000</em></div><span class="fc-t">아주 긴 후원 메시지 아주 긴 후원 메시지 아주 긴 후원 메시지 아주 긴 후원 메시지 아주 긴 후원 메시지</span></div>'; const els = [].slice.call(t.children); els.forEach(x => rl.appendChild(x)); const mo = getComputedStyle(els[0].querySelector('.fc-mo')), mg = getComputedStyle(els[1]), dn = els[2].getBoundingClientRect(), em = els[2].querySelector('em').getBoundingClientRect(); const o = { mo: mo.display, moFs: parseFloat(mo.fontSize), mgBg: mg.backgroundColor, mgH: Math.round(els[1].getBoundingClientRect().height), dnH: Math.round(dn.height), emIn: em.right <= dn.right + 1 && em.width > 20, tFs: parseFloat(getComputedStyle(els[2].querySelector('.fc-t')).fontSize) }; const lg = document.createElement('div'); lg.className = 'fc-m'; lg.innerHTML = '<b class="fc-n">팬</b> <span class="fc-t">' + '아주 긴 채팅 글 '.repeat(14) + '</span>'; rl.appendChild(lg);
    o.latest=Math.round(lg.getBoundingClientRect().height); o.fit=lg.scrollHeight<=lg.clientHeight+1;
    o.latestClamp=getComputedStyle(lg).webkitLineClamp;
    if(!retired) rl.appendChild(els[0]); // 새 글이 도착하면 방금 전 긴 글이 두 줄로 접힌다.
    o.clamp=getComputedStyle(lg).webkitLineClamp; o.w2 = Math.round(lg.getBoundingClientRect().height); lg.remove(); els.forEach(x => x.remove()); return o; },retired);
  ok('C2', !cb.no && cb.mo !== 'none' && /rgba\(0, 0, 0, 0\)/.test(cb.mgBg) && cb.mgH <= 27 && cb.dnH >= 44 && cb.dnH <= 84 && cb.w2 >= 40 && cb.w2 <= 56 && cb.emIn && cb.tFs >= 14, '방송형 채팅: 개월 배지 보임 · 매니저 글은 상자 없이 한 줄 (' + cb.mgH + 'px) · 후원 카드 (' + cb.dnH + 'px) · 긴 채팅 글은 두 줄까지 (' + cb.w2 + 'px, wrap2-v1), 긴 이름 · 긴 말도 안 넘침');
  if(!retired)ok('C2-reflow',cb.latest>56 && cb.latestClamp==='100' && cb.fit && cb.clamp==='2' && cb.latest>cb.w2,
    '최신 긴 말은 전부 보이고 다음 글이 오면 두 줄 '+JSON.stringify(cb));
  // 웹 비서 말은 이제 capStyle 대신 capchat.v1에서 온다. 실제 창에서 두 자리를 차례로 확인.
  if(!retired){
    const caption=async(top,text,urgent=false)=>{
      await st.evaluate(({top,id,text,urgent})=>{
        const key='yagobi.stage.cap'; if(top)localStorage.setItem(key,'chat'); else localStorage.removeItem(key);
        localStorage.setItem('yagobi.capchat.v1',JSON.stringify({mid:id,text,minute:'29:00',urgent,until:Date.now()+2180}));
      },{top,id,text,urgent});
      await st.waitForFunction(({top,text})=>{
        const p=document.querySelector('#ovFan .ovf-capln');
        return p && p.classList.contains('top')===top && p.querySelector('.ovf-say')?.textContent===text;
      },{top,text},{timeout:3200}).catch(()=>{});
      return st.evaluate(()=>{
        const f=document.querySelector('#ovFan > .ov-fan'), cl=f?.querySelector('.ovf-capln');
        if(!cl)return {};
        const r=f.getBoundingClientRect(), b=cl.getBoundingClientRect(), head=f.querySelector(':scope > .ovf-h'),
          rows=f.querySelector('.ovf-rows').getBoundingClientRect(), say=cl.querySelector('.ovf-say');
        return {one:f.querySelectorAll('.ovf-capln').length===1,txt:cl.innerText,
          line:cl.matches('.ovf-list > .ovf-capln:last-child') && b.top>=rows.bottom-1,
          top:cl.parentElement===f && cl.previousElementSibling===head && b.bottom<=rows.top+1,
          urgent:cl.classList.contains('urgent'),inside:b.left>=r.left-1 && b.right<=r.right+1 && b.top>=r.top-1 && b.bottom<=r.bottom+1,
          w:r.width,h:r.height,ch:b.height,readable:!!say && parseFloat(getComputedStyle(say).fontSize)>=14 && say.offsetHeight>=16};
      });
    };
    const line=await caption(false,'오른쪽이 48개예요.'), top=await caption(true,'상대가 전술을 바꿨어요.',true);
    ok('K1-current',line.one && line.line && !line.top && line.inside && line.readable && line.ch>=48 && line.ch<=60 &&
      /비서/.test(line.txt) && /48개/.test(line.txt),'채팅 아래 비서 한 줄 '+JSON.stringify(line));
    ok('K2-current',top.one && top.top && !top.line && top.inside && top.readable && top.urgent && top.ch>=52 &&
      /비서/.test(top.txt) && /전술을 바꿨어요/.test(top.txt),'채팅 위 고정 비서 긴급 줄 '+JSON.stringify(top));
    ok('T1-cap',Math.round(top.w)===s0.w && Math.round(line.w)===s0.w && Math.round(top.h)===s0.h && Math.round(line.h)===s0.h,
      '비서 줄 위치와 내용이 바뀌어도 외곽 유지');
    await st.evaluate(()=>{localStorage.removeItem('yagobi.stage.cap');localStorage.removeItem('yagobi.capchat.v1');});
    await st.waitForFunction(()=>!document.querySelector('#ovFan .ovf-capln'),null,{timeout:3500});
  }
  // hide-fast-v1: FM이 경기 화면을 떠나면(장면 없음 + 멈춤) 바로 숨고, 돌아오면 바로 나옴
  const vis = () => ov.evaluate(() => !!document.querySelector('#ovFan .ov-fan .fc-m'));
  // 정보판은 신호가 끊기는 순간에, 채팅은 잠깐의 깜박임을 거른 뒤에 내려간다.
  const board=()=>ov.evaluate(()=>!!YG.ov3.gsLive(YG.state.data,Date.now()));
  const leave=async()=>{
    if(!retired)await ov.waitForFunction(()=>!document.querySelector('#ovFan .ov-fan .fc-m'),null,
      {timeout:9600,polling:120}).catch(()=>{});
    return vis();
  };
  await ov.evaluate(async () => { const d = await (await fetch('/api/live')).json(); YG.ov3.gsLive(d, Date.now()); });   // a clip was on just now
  // app.js reads tc before flags from the same version response. First, pure pause with no tc.
  if(!retired){
    const pause=await ov.evaluate(()=>{
      const api=YG.ov3, seen=()=>!!document.querySelector('#ovFan .ov-fan .fc-m');
      const v0=seen(), f1=api.fl({n:8998,t:'69:08',o:0,h:0,r:0,p:0}), v1=seen(),
        f2=api.fl({n:8999,t:'69:08',o:0,h:0,r:0,p:0}), onPause=seen(), board=!!api.gsLive(YG.state.data,Date.now());
      const run=api.fl({n:9000,t:'69:09',o:0,h:0,r:0,p:1}); // running outside a clip resets the stop counter
      return {v0,f1,v1,f2,onPause,board,back:!run.away && seen()};
    });
    ok('F1-pause',pause.v0 && !pause.f1.away && pause.v1 && pause.f2.away && pause.onPause && !pause.board && pause.back,
      '경기 중 계속에서 일시정지 두 신호는 정보판만 숨기고 채팅은 유지 '+JSON.stringify(pause));
  }
  // Now a distinct stop. Keep tc and its second flag in one turn so the lab's next version
  // response cannot clear tc between them. No elapsed-time allowance for hiding.
  const {v0,f1,v1,f2,v2}=await ov.evaluate(retired=>{
    const api=YG.ov3, seen=()=>!!document.querySelector('#ovFan .ov-fan .fc-m');
    const v0=seen(), f1=api.fl({n:9001,t:'69:10',o:0,h:0,r:0,p:0}), v1=seen();
    if(!retired)api.tc(1);
    const f2=api.fl({n:9002,t:'69:10',o:0,h:0,r:0,p:0}), v2=seen();
    return {v0,f1,v1,f2,v2};
  },retired);
  const gsAway = await ov.evaluate(async () => { const d = await (await fetch('/api/live')).json(), now = Date.now(), a = YG.ov3.gsLive(d, now); return [a ? 1 : 0, document.querySelector('#ovFan .ovf-chip') ? 1 : 0]; });
  if(!retired)await ov.evaluate(()=>YG.ov3.tc(0));
  const f3 = await ov.evaluate(() => YG.ov3.fl({ n: 9003, t: '69:10', o: 0, h: 1, r: 0, p: 1 })), v3 = await vis();
  ok('F1', v0 && !f1.away && v1 && f2.away && !v2 && gsAway[0] === 0 && gsAway[1] === 0, '두 번째 멈춤 신호와 전술창 열림이 함께 오면 채팅 · 위쪽 정보창 · 안내 띠 모두 숨음 (한 번 깜박인 신호로는 안 숨음) ' + JSON.stringify(gsAway));
  ok('F2', !f3.away && f3.on3d && v3, '경기 화면으로 돌아오면 기다리지 않고 바로 다시 나옴');
  // flag-stale-v1 (PC 6.0.5 AB4: first visit to FM's tactics screen, the flags went quiet and the panels stayed 6+ s): flags quiet 1.8 s while FM still answers → hidden; new flags → back
  await sleep(2600); const held4 = await vis(), g4 = await ov.evaluate(async () => { const d = await (await fetch('/api/live')).json(); return YG.ov3.gsLive(d, Date.now()) ? 1 : 0; });
  const v4=await leave();
  if(!retired)ok('F3-hold',held4 && !g4 && !v4,'짧은 신호 끊김에 정보판 먼저 숨김, 채팅은 잠시 유지한 뒤 숨김');
  const f5 = await ov.evaluate(() => YG.ov3.fl({ n: 9004, t: '69:30', o: 0, h: 1, r: 0, p: 1 })); await sleep(300); const v5 = await vis();
  ok('F3', !v4 && g4 === 0 && !f5.away && v5, 'FM 신호가 1.8초 넘게 끊기면(처음 여는 전술 화면) 정보판 먼저, 이어 채팅이 숨고, 신호가 다시 오면 바로 나옴 ' + JSON.stringify([v4, g4, v5]));
  // flag-busy-v1 (jacob 12-11 '계속 한번씩 없어져'): quiet flags while the core says another read holds the reader ('rb') keep the panels up

  // flag-busy-v1 (jacob 12-11 '계속 한번씩 없어져 · 잠깐잠깐'): flags quiet while the core says another read holds the reader ('rb') keep the panels up; without it the old hide still works
  await ov.evaluate(() => { YG.ov3.fl({ n: 9005, t: '69:40', o: 0, h: 1, r: 0, p: 1 }); YG.ov3.rb(); window.__rbI = setInterval(() => YG.ov3.rb(), 400); }); await sleep(2600); const v6 = await vis();
  const b6=await board();
  await ov.evaluate(() => clearInterval(window.__rbI)); await sleep(1900); const held7 = await vis(), b7=await board(), v7=await leave();
  if(!retired)ok('F4-hold',b6 && held7 && !b7 && !v7,'읽기가 끝난 뒤 정보판·채팅이 순서대로 숨음 '+JSON.stringify([b6,held7,b7,v7]));
  await ov.evaluate(() => YG.ov3.fl({ n: 9006, t: '69:50', o: 0, h: 1, r: 0, p: 1 })); await sleep(300); const v8 = await vis();
  ok('F4', v6 && !v7 && v8, '야고비가 다른 걸 읽느라 FM 신호가 잠깐 늦을 때(20초마다 순위표 · 골 직후)는 채팅 · 위쪽 정보창이 안 깜박임 (진짜 다른 화면이면 그대로 숨음) ' + JSON.stringify([v6, v7, v8]));
  // rb-cap-v1/v2 (PC 6.0.8 O1: FM's in-match 전술 screen, other reads kept 'rb' on and the panels stayed 12 s+): 'rb' excuses quiet flags for 7 s at most
  await ov.evaluate(() => { YG.ov3.fl({ n: 9007, t: '70:00', o: 0, h: 1, r: 0, p: 1 }); YG.ov3.rb(); window.__rbI = setInterval(() => YG.ov3.rb(), 400); }); await sleep(2600); const v9 = await vis(); const b9=await board();
  await sleep(3300); const beforeCap=await board(), earlyChat=await vis();
  await sleep(1900); const afterCap=await board(), held10=await vis(), v10=await leave();   // rb-cap-v2: 7 s
  if(!retired)ok('F5-cap',b9 && beforeCap && earlyChat && !afterCap && held10 && !v10,
    '다른 읽기가 계속돼도 5.9초에는 둘 다 유지, 7.8초에는 정보판 숨김, 이어 채팅도 숨김 '+
    JSON.stringify([b9,beforeCap,earlyChat,afterCap,held10,v10]));
  await ov.evaluate(() => { clearInterval(window.__rbI); YG.ov3.fl({ n: 9008, t: '70:10', o: 0, h: 1, r: 0, p: 1 }); }); await sleep(300); const v11 = await vis();
  ok('F5', v9 && !v10 && v11, 'FM 전술 화면처럼 오래 신호가 끊기면 다른 읽기 중이어도 7초 상한 뒤 정보판, 이어 채팅이 숨고, 신호 오면 바로 나옴 ' + JSON.stringify([v9, v10, v11]));
  // tac-hide-v1 (PC 6.0.8 O1): FM's in-match 전술 screen keeps the match playing (flags h1 p1); the core's "tc" (FM's own tactics-screen events) hides the panels, and they come back when it closes
  await ov.evaluate(() => { YG.ov3.fl({ n: 9090, t: '70:00', o: 0, h: 1, r: 0, p: 1 }); window.__tcI = setInterval(() => { YG.ov3.fl({ n: (window.__tcN = (window.__tcN || 9100) + 1), t: '70:00', o: 0, h: 1, r: 0, p: 1 }); YG.ov3.tc(1); }, 150); }); await sleep(900); const t9 = await vis();
  const g9 = await ov.evaluate(async () => { const d = await (await fetch('/api/live')).json(); return YG.ov3.gsLive(d, Date.now()) ? 1 : 0; });
  await ov.evaluate(() => { clearInterval(window.__tcI); YG.ov3.tc(0); YG.ov3.fl({ n: 9200, t: '70:10', o: 0, h: 1, r: 0, p: 1 }); }); await sleep(300); const t10 = await vis();
  ok('F6', !t9 && g9 === 0 && t10, 'FM 경기 중 전술 화면(경기는 계속 흐름)을 열면 채팅 · 위쪽 정보창이 숨고, 닫으면 바로 다시 나옴 ' + JSON.stringify([t9, g9, t10]));
  // chat-glide-v1: 새 줄은 한 줄씩, 띠 전체가 부드럽게 밀려 올라감 (깜박임 없음)
  const GL = await st.evaluate(async () => { const mk = n => { let h = ''; for (let i = 0; i < n; i++) h += '<div class="fc-m"><b class="fc-n">팬' + i + '</b> <span class="fc-t">말 ' + i + '</span></div>'; return '<div class="ov-fan" style="--ovn:21"><div class="ovf-h"></div><div class="ovf-row ovf-alrow"><div class="ovf-list"><div class="ovf-rows"><div class="ovf-rl">' + h + '</div></div></div></div></div>'; };
    const fe = document.createElement('div'); fe.style.cssText = 'position:fixed;left:0;top:0;width:300px;height:300px;display:block'; (document.getElementById('ovRoot') || document.body).appendChild(fe); window.__dbg = [getComputedStyle(fe).display, fe.offsetHeight]; const nRows = () => fe.querySelectorAll('.ovf-rl .fc-m').length, rl = () => fe.querySelector('.ovf-rl'), w = ms => new Promise(r => setTimeout(r, ms));
    YG.ov3.fanSet(fe, mk(3)); const first = rl().getAnimations().length; const keepEl = rl().firstElementChild; YG.ov3.fanSet(fe, mk(6)); const n1 = nRows(), an = rl().getAnimations(), tf = an.length ? JSON.stringify(an[0].effect.getKeyframes().map(k => Object.keys(k).filter(x => !/^(offset|easing|composite|computedOffset)$/.test(x)))) : '', dur = an.length ? an[0].effect.getTiming().duration : 0; await w(260); const early=nRows(); await w(300); const n2 = nRows(); await w(545); const n3 = nRows(), same = rl().firstElementChild === keepEl;
    YG.ov3.fanSet(fe, mk(14)); const n4 = nRows(), an4 = rl().getAnimations().length; fe.remove();
    const row = document.querySelector('#ovFan .ovf-rl .fc-m'), cs = row ? getComputedStyle(row) : null;
    return { first, n1, early, tf, dur, n2, n3, same, n4, an4, rowAnim: cs ? cs.animationName : '?', dbg: window.__dbg.concat([document.documentElement.className, matchMedia('(prefers-reduced-motion: reduce)').matches]), inRl: !!row, ovn:+document.querySelector('#ovFan .ov-fan').style.getPropertyValue('--ovn'),
      saved:YG.ovck.lines(YG.loadJson('yagobi.fanchat',{})) }; });
  ok('S1-delay',GL.early===4,'밀림 효과가 끝나는 시점에도 두 번째 줄은 대기 '+GL.early);
  ok('S1', GL.first === 0 && GL.n1 === 4 && GL.n2 === 5 && GL.n3 === 6 && GL.same, '새 글 3개가 한꺼번에 와도 한 줄씩 들어옴 (' + [GL.n1, GL.n2, GL.n3].join(' → ') + '줄), 있던 줄은 그대로');
  ok('S2', GL.tf === '[["transform"],["transform"]]' && GL.dur > 0 && GL.dur <= 200 && GL.inRl && GL.rowAnim === 'none', '움직임은 위로 미는 것 하나뿐 (' + GL.dur + 'ms), 줄마다 번쩍이는 효과 없음 (' + GL.rowAnim + ')' + (GL.tf ? '' : JSON.stringify(GL.dbg)));
  ok('S3', GL.n4 === 14 && GL.an4 === 0, '처음 채울 때나 한꺼번에 많이 올 때는 움직임 없이 바로');
  ok('S4', GL.ovn === 24, '채팅 줄 수 기본 24 (21에서 3줄 더): ' + GL.ovn);
  ok('S4-setting',GL.saved===24&&GL.ovn===GL.saved,'저장한 줄 수 또는 기본값을 그대로 렌더링');
  if(retired){
  const CRT = await st.evaluate(() => YG.ov3.gsLiveHtml({ pages: [{ mid: { a: 1.2, b: 0.4, k: '기대 득점', d: 2, cells: [] }, cls: '' }], i: 0, tm: { us: '블랙번', th: '사우샘프턴', lu: '/img/club/12', lt: 'javascript:alert(1)' } }));
  ok('I1', (CRT.match(/class="gm-cr"/g) || []).length === 1 && CRT.indexOf('src="/img/club/12"') > 0 && CRT.indexOf('javascript') < 0, '위쪽 정보창 구단 이름 옆 엠블럼 (우리 그림 주소만 받음)');
  // gs-graph-v1 · gs-dot-v1 · gs-name-v1: 막대 그래프 쪽, 점을 누르면 그 쪽, 긴 이름, 0분 점유
  const GR = await st.evaluate(() => { const O = YG.ov3, tm = { us: '브래드포드 시티', th: '셰필드 웬즈데이', cu: '#f59e0b', ct: '#2563eb', lu: '/img/club/1', lt: '/img/club/2' };
    const P = [{ bar: { k: '승리 확률', a: '33%', b: '38%', seg: [.33, .29, .38], mid: '무 29%', sp: [.3, .31, .33, .36] }, cls: '' }, { mid: { a: 0, b: 0, k: '기대 득점', d: 2, cells: [{ a: '–', b: '–', k: '점유', u: '' }] }, cls: '' }, { chips: [{ k: '이기면', v: '3위' }, { k: '이대로 끝나면', v: '5위', on: 1 }, { k: '지면', v: '8위' }], cls: '' }];
    const h = P.map((x, i) => O.gsLiveHtml({ pages: P, i: i, tm: tm })), box = document.createElement('div'); box.innerHTML = h[0]; const seg = [].slice.call(box.querySelectorAll('.gb i')).map(x => Math.round(parseFloat(x.style.width)));
    return { seg, mid: (box.querySelector('.gb .d') || {}).textContent, svg: !!box.querySelector('.gm-k svg polyline'), names: [].slice.call(box.querySelectorAll('.gm-tm u')).map(x => x.textContent).join('|'), dots: box.querySelectorAll('.pg i[data-gp]').length, sty: box.firstElementChild.getAttribute('style'), dash: /–<\/b><em>점유<\/em><b[^>]*>–/.test(h[1]), chips: (h[2].match(/gm-chip[ "]/g) || []).length, on: /gm-chip on"><em>이대로 끝나면/.test(h[2]) }; });
  ok('R1', GR.seg.join('/') === '33/29/38' && GR.mid === '무 29%' && GR.svg && /--cu:#f59e0b;--ct:#2563eb/.test(GR.sty || ''), '승리 확률 쪽은 승 · 무 · 패 막대(' + GR.seg.join('/') + ', 구단 색) + 킥오프부터 흐름 선');
  ok('R2', GR.names === '브래드포드 시티|셰필드 웬즈데이' && GR.dash && GR.chips === 3 && GR.on, '긴 팀 이름이 다 나오고, 자료가 없는 점유는 –, 순위 쪽은 칸 3개: ' + GR.names + ' ' + [GR.dash, GR.chips, GR.on].join('/'));
  const gw = await open('/?overlay=1&note=1', async p => { await p.evaluate(() => localStorage.setItem('yagobi.overlay', JSON.stringify({ when: 'match', on: true }))); });
  // top-skin-v1: 위쪽 창은 방송 자막 모양 (탭 · 큰 한 줄 · 작은 그림), ‹ › 로 쪽 넘김, 누르면 고정
  await gw.waitForSelector('#ovRoot .gt .gt-nv [data-gnav]', { timeout: 20000 }).catch(() => { });
  const DT = await gw.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)), cur = () => { const e = document.querySelector('#ovRoot .gt-nv em'); return e ? e.textContent.split('/').map(Number) : [0, 0]; }; const n = cur()[1]; if (n < 2) return { n }; const c0 = cur()[0], to = c0 % n + 1; document.querySelector('#ovRoot .gt-nv [data-gnav="1"]').click(); await w(150); const c1 = cur()[0]; await w(7000); const c2 = cur()[0]; const hs = new Set(), ws = new Set(), fs = []; for (let i = 0; i < n; i++) { document.querySelector('#ovRoot .gt-nv [data-gnav="1"]').click(); await w(120); const g = document.querySelector('#ovRoot .gs').getBoundingClientRect(); hs.add(Math.round(g.height)); ws.add(Math.round(g.width)); [].forEach.call(document.querySelectorAll('#ovRoot .gt *'), x => { if (x.children.length === 0 && x.textContent.trim() && x.getBoundingClientRect().width) { fs.push(parseFloat(getComputedStyle(x).fontSize)); const r = x.getBoundingClientRect(); if (r.right > g.right + 1 || r.bottom > g.bottom + 1) fs.push(0); } }); } return { n, to, c1, c2, hs: [...hs], ws: [...ws], minF: Math.min.apply(null, fs), tab: !!document.querySelector('#ovRoot .gt .gt-tab b') }; });
  ok('D1', DT.n >= 2 && DT.c1 === DT.to && DT.c2 === DT.to && DT.hs.length === 1 && DT.ws.every(w => w >= 300 && w <= 780) && DT.minF >= 12 && DT.tab, '› 를 누르면 다음 쪽이 뜨고 7초 뒤에도 그대로, 쪽마다 높이 같음 · 가로는 내용만큼 (hug-v1), 글자 12px 이상 · 상자 밖으로 안 나감 ' + JSON.stringify(DT));
  const NV = await gw.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)), cur = () => +document.querySelector('#ovRoot .gt-nv em').textContent.split('/')[0], n = +document.querySelector('#ovRoot .gt-nv em').textContent.split('/')[1]; const gk0 = () => document.querySelector('#ovRoot .gt').getAttribute('data-gk'); const c0 = gk0(); document.querySelector('#ovRoot .gt-nv [data-gnav="1"]').click(); await w(150); const c1 = gk0(); document.querySelector('#ovRoot .gt-nv [data-gnav="-1"]').click(); await w(150); const c2 = gk0(); document.querySelector('#ovRoot .gt-mid').click(); await w(150); const gkOf = () => document.querySelector('#ovRoot .gt').getAttribute('data-gk'), pin = !!document.querySelector('#ovRoot .gt.pin'), cp = gkOf(); YG.ov3.gsLive; await w(14000); const c3 = gkOf(), still = !!document.querySelector('#ovRoot .gt.pin'); document.querySelector('#ovRoot .gt-mid').click(); await w(150); const off = !document.querySelector('#ovRoot .gt.pin'); const g = document.querySelector('#ovRoot .gs'), b = document.querySelector('#ovRoot .gt-nv i').getBoundingClientRect(); return { n, c0, c1, c2, cp, c3, pin, still, off, bg: getComputedStyle(g).backgroundColor, bw: Math.round(b.width), bh: Math.round(b.height) }; });
  ok('V1', NV.c1 !== NV.c0 && NV.c2 === NV.c0 && NV.bw >= 18 && NV.bh >= 24, '‹ › 버튼으로 다음 · 이전 쪽 (' + [NV.c0, NV.c1, NV.c2].join(' → ') + ')');
  ok('P1', NV.pin && NV.still && NV.c3 === NV.cp && NV.off, '쪽을 누르면 고정 (14초 뒤에도 그 쪽), 다시 누르면 풀림 ' + JSON.stringify([NV.pin, NV.still, NV.cp, NV.c3, NV.off]));
  const gqq = await open('/?overlay=1&note=1', async p => { await p.evaluate(() => localStorage.setItem('yagobi.overlay', JSON.stringify({ when: 'match', on: true, gsq: true }))); });
  await sleep(6000); const QR = await gqq.evaluate(() => ({ board: !!document.querySelector('#ovRoot .gs-live'), pages: (YG.ov3.gsLive(window.__d || null, Date.now()) || {}).pages }));
  ok('Q0', !QR.board, '조용히 모드: 골 · 교체 · 경고가 없으면 정보판이 안 뜸');
  await gqq.close().catch(() => { });
  }
  const currentBoard=await st.evaluate(()=>{
    const home='브래드포드 시티',away='셰필드 웬즈데이',comp='연습 리그';
    const m={home,away,comp,date:'2028-01-06',mineHome:true,time:'20:10',live:true,hs:0,as:0,
      hStats:{ExpectedGoals:.6,TotalPossession:0},aStats:{ExpectedGoals:.4,TotalPossession:0},
      hMen:[],aMen:[],hInc:[],aInc:[],highlight:'True',overview:'False'};
    const d={club:home,division:comp,liveMatch:{match:m},
      table:['일위팀',home,away,'사위팀'].map((team,i)=>({team,mine:i===1,pos:i+1,points:20-i,gf:20-i,ga:i}))};
    const b=YG.ov3.gsLive(d,Date.now(),'infm'), stat=b.pages.find(x=>x.t==='stat');
    return {names:[b.tm.us,b.tm.th].join('|'),dash:stat?.mid?.cells.find(x=>x.k==='점유'),
      chips:b.pages.find(x=>x.t==='rank')?.chips,noWin:b.pages.every(x=>x.t!=='win')};
  });
  ok('R2-current',currentBoard.names==='브래드포드 시티|셰필드 웬즈데이'&&currentBoard.dash?.a==='–'&&
    currentBoard.dash.b==='–'&&currentBoard.chips?.length===3&&currentBoard.chips.map(c=>c.on).join('')==='010'&&
    currentBoard.noWin,'팀 긴 이름·점유 결측·현재 무승부·승률 없음 '+JSON.stringify(currentBoard));
  const SK = await ov.evaluate(() => getComputedStyle(document.getElementById('ovRoot')).backgroundColor);
  if(retired){
  ok('V2', SK === 'rgb(22, 18, 31)', '팬 채팅 창 바탕도 같은 색: ' + SK);
  }else ok('V2-current', SK==='rgb(22, 22, 22)', '팬 채팅 창 기본 바탕 '+SK);
  // glass-v1: 진하기 '유리처럼' = 새 exe(__ovGlass)에서만, 바탕을 안 칠함
  const gl = await open('/?overlay=1', async p => { await p.evaluate(f => { localStorage.setItem('yagobi.overlay', JSON.stringify({ when: 'match', on: true, op: 1 })); localStorage.setItem('yagobi.fcfeed', JSON.stringify(f)); }, feed); await p.addInitScript(() => { window.__ovGlass = 1; const o = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'yagobi.fcfeed') return; return o.call(this, k, v); }; }); });
  await gl.waitForSelector('.ov-fan .ovf-list .fc-m', { timeout: 15000 }).catch(() => { });
  const old = await open('/?overlay=1', async p => { await p.evaluate(f => { localStorage.setItem('yagobi.overlay', JSON.stringify({ when: 'match', on: true, op: 1 })); localStorage.setItem('yagobi.fcfeed', JSON.stringify(f)); }, feed); await p.addInitScript(() => { const o = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (k === 'yagobi.fcfeed') return; return o.call(this, k, v); }; }); });
  await old.waitForSelector('.ov-fan .ovf-list .fc-m', { timeout: 15000 }).catch(() => { });
  const gq = p => p.evaluate(() => ({ cls: document.documentElement.classList.contains('ov-glass'), body: getComputedStyle(document.body).backgroundColor, root: getComputedStyle(document.getElementById('ovRoot')).backgroundColor, op: YG.ov3.cfg().op, glass: YG.ov3.cfg().glass }));
  const G1 = await gq(gl), G0 = await gq(old);
  ok('Q1', G1.cls && G1.body === 'rgba(0, 0, 0, 0)' && G1.root === 'rgba(0, 0, 0, 0)' && G1.op === 100, "'유리처럼': 창 바탕을 칠하지 않음 (글씨는 그대로 진하게) " + JSON.stringify(G1));
  if(retired){
  ok('Q2', !G0.cls && G0.root === 'rgb(22, 18, 31)' && G0.op === 100, "예전 Yagobi.exe에서는 '유리처럼'을 골라도 진하게로 보임 (바탕이 사라지지 않음)");
  }else ok('Q2-current', !G0.cls && G0.glass && G0.root==='rgb(22, 22, 22)' && G0.op===100,
    '유리 지원 신호 없는 창은 같은 진한 바탕 '+JSON.stringify(G0));
  // ov-rest-v1: 아무것도 안 보이는 창은 쉼
  const rs = retired ?
    await openRetired() : await open('/?overlay=1',p=>p.evaluate(()=>localStorage.setItem('yagobi.overlay',
      JSON.stringify({when:'3d',on:false}))));
  async function openRetired(){
    return await open('/?overlay=1&cap=1', async p => { await p.evaluate(() => localStorage.setItem('yagobi.overlay', JSON.stringify({ when: '3d', on: true, cap: true }))); });
  }
  let nl = 0, cnt = false; rs.on('request', r => { if (cnt && /\/api\/live/.test(r.url())) nl++; }); await sleep(5000); cnt = true; await sleep(10000); cnt = false;
  const RS = await rs.evaluate(() => ({ r: YG.ov3.rest(), cls: document.documentElement.classList.contains('ov-rest') })), RV = await (retired?ov:old).evaluate(() => ({ n:document.querySelectorAll('#ovFan .fc-m').length, h:document.querySelector('#ovFan > .ov-fan')?.offsetHeight, r: YG.ov3.rest(), cls: document.documentElement.classList.contains('ov-rest') }));
  ok('Z1', RS.r.rest === true && RS.cls && nl >= 2 && nl <= 6, '안 보이는 창은 쉼: 큰 자료 읽기 10초에 ' + nl + '번 (쉬지 않으면 20번쯤)');
  ok('Z2', RV.r.rest === false && !RV.cls, '보이는 창은 그대로 빠르게');
  if(!retired)ok('Z2-visible',RV.n>=6 && RV.h>0 && RV.r.vis && !RV.r.rest && !RV.cls,
    '대조 창에 실제 채팅이 보임 '+JSON.stringify(RV));
  ok('ERR', !errs.length, '화면 오류 ' + errs.slice(0, 2).join(' | '));
  await b.close(); srv.kill();
  let bad = 0; rows.forEach(r => { if (!r[1]) bad++; console.log((r[1] ? '✅' : '❌') + ' ' + r[0] + ' · ' + r[2]); });
  console.log((rows.length - bad) + '/' + rows.length); process.exit(bad ? 1 : 0);
})();
