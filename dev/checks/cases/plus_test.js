// plus-v1 (6.0.0 port): 🧱 뎁스 차트 (선수단 › 스쿼드 플랜 · 계약 › 스쿼드 진단), 🎚 만약에 (기록실 › 시즌 전망),
// 📊 평소 대비 (경기 리포트 › 우리 선수 평점), and 다음 시즌 준비 › 할 일 rows that came from the old off-season card.
// usage: node plus_test.js <live dir> [legacy port, ignored]
const { withCase } = require('./r2_mock.cjs');
const path = require('node:path');
withCase(process.argv[2], async ({ browser:b, ctl:send, url:origin, dir:RUN }) => {
  const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, n = 0; const ok = (id, c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + id + ' · ' + t); };
  send({ mode: 'idle', date: '2027-10-20' });
  const errs = [];
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); } catch (e) { } });
  await p.goto(origin + '/');
  await p.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.state.data.squad, null, { timeout: 60000 }).catch(() => { });
  const go = async (v, prep) => { await p.evaluate(([v, prep]) => { if (prep === 'check') YG.state.dkTab = 'check'; YG.navGo(v); }, [v, prep]); await sleep(2500); };
  // ① depth chart
  await go('desk', 'check');
  const D = await p.evaluate(() => { const c = document.querySelector('#view-desk .ypl-card'), dg = document.querySelector('#view-desk details.dk-diag'); return { card: !!c, rows: c ? c.querySelectorAll('.ypl-dp').length : 0, st: c ? c.querySelectorAll('.ypl-ch.st').length : 0, diag: !!dg, diagOpen: dg ? dg.open : null, diagRows: dg ? dg.querySelectorAll('.dk-row').length : 0 }; });
  ok('P1', D.card && D.rows >= 6 && D.st >= 8, '뎁스 차트: 자리 ' + D.rows + '줄 · 주전 칩 ' + D.st);
  ok('P2', D.diag && D.diagOpen === false && D.diagRows === D.rows, '포지션별 진단 = 아래 접힌 칸, 같은 자리 수 (' + D.diagRows + ')');
  await p.screenshot({ path: path.join(process.env.PLUS_SHOTS || RUN, 'plus-depth.png') });
  // ③ what-if
  await go('predict');
  const W0 = await p.evaluate(() => { const b = document.querySelector('#view-predict [data-yplwi]'); return { box: !!document.getElementById('ypl-wib'), btn: document.querySelectorAll('#view-predict [data-yplwi]').length, txt: (document.getElementById('ypl-wib') || {}).textContent || '' }; });
  ok('P3', W0.box && W0.btn >= 3, '만약에 계산기: 고를 버튼 ' + W0.btn);
  if (W0.btn) {
    await p.evaluate(() => { [].slice.call(document.querySelectorAll('#view-predict [data-yplwi][data-r="L"]')).forEach(function (b) { b.click(); }); }); await sleep(2500);
    const W1 = await p.evaluate(() => ({ on: document.querySelectorAll('#view-predict [data-yplwi].on').length, txt: (document.getElementById('ypl-wib') || {}).textContent || '' }));
    ok('P4', W1.on >= 1 && W1.txt !== W0.txt, '다 지면 숫자가 바뀜 (고른 ' + W1.on + '경기)');
  } else ok('P4', false, '고를 경기가 없음');
  // A report plus the three prior fixtures required by caUsual.
  await p.evaluate(() => {
    const d=YG.state.data, home=d.club, away=d.recent[0].opp;
    const list=['2027-10-13','2027-10-06','2027-09-29','2027-09-22'].map((date,i)=>({
      id:[date,home,away].join('|'),home,away,date,comp:d.division,season:d.season,mineHome:true,
      hs:1,as:0,ev:[],done:true,hStats:{},aStats:{},aMen:[],
      hMen:d.squad.slice(0,11).map((p,j)=>({...p,goals:+(j===10),rating:i?7:j===1?8:j===2?6:7}))
    }));
    YG.saveJson(YG.careerKey(d,'matches'),{list});
  });
  // In 6, match642 owns the archive. The default Match Centre -> Last Match
  // screen shows each rating minus caUsual in mod-cast's comparison column.
  const report = async () => {
    await go('matches');
    await p.locator('#view-matches [data-md642="open"]').first().waitFor({state:'attached'});
    await go('game');
    await p.locator('#view-game [data-gx="last"]').click();
    const head=p.locator('#view-game .cst-row.th').filter({hasText:'평소 대비'});
    await head.waitFor({state:'visible',timeout:5000});
    return head.textContent();
  };
  const U=await report();
  ok('P5', /선수.*평점.*평소 대비/.test(U), '경기 리포트에 평소 대비: ' + U);
  // ② off-season items now on 다음 시즌 준비 › 할 일 (not a second card on 홈)
  await p.evaluate(() => { const d = YG.state.data; d.injuries = [{ player: (d.squad[3] || {}).name, days: 70 }]; d.youth = Object.assign({}, d.youth || {}, { intakeDays: 40 }); d.seasonComplete = true; d.market = {...d.market, transferDeadline:'2028-08-31'}; YG.state.dirty = YG.state.dirty || {}; YG.state.dirty.nsp = true; YG.state.dirty.now = true; });
  await go('nsp');
  await p.locator('#view-nsp [data-nstab="next"]').click();
  await p.locator('#view-nsp [data-sp-tools="pitch"]').click();
  const N = await p.evaluate(() => { const t = [].map.call(document.querySelectorAll('#view-nsp .ns-td b'), b => b.textContent); return t; });
  // Confirmed transfer deadlines moved to the calendar.
  await p.locator('#view-nsp [data-sp-page="calendar"]').click();
  const closing=await p.locator('#view-nsp .sp-road > div').filter({hasText:'시장 마감'}).textContent({timeout:5000});
  ok('P6', N.some(t => /오래 쉬는 부상/.test(t)) && N.some(t => /유스 인테이크 D-40/.test(t)) && closing==='08.31시장 마감확인된 날짜', '준비판 할 일: ' + N.filter(t => /부상|유스/.test(t)).concat(closing).join(' / '));
  await go('now');
  const H = await p.evaluate(() => ({ off: !!document.querySelector('#view-now .ypl-off'), todo: /시즌 사이 할 일/.test(document.getElementById('view-now').textContent) }));
  ok('P7', !H.off && !H.todo, '홈에 시즌 사이 할 일 카드 없음 (준비판과 중복 X)');
  // fable-delta: text ≥12px in the plus cards
  await go('desk', 'check');
  const F = await p.evaluate(() => { let m = 99, w = ''; document.querySelectorAll('#view-desk .ypl-card *').forEach(e => { if (!e.childNodes.length || ![].some.call(e.childNodes, c => c.nodeType === 3 && c.textContent.trim())) return; const f = parseFloat(getComputedStyle(e).fontSize); if (f < m) { m = f; w = e.className || e.tagName; } }); return { m, w }; });
  ok('P9', F.m >= 12, '뎁스 차트 가장 작은 글자 ' + F.m + 'px (' + F.w + ')');
  // fable-delta ④: only the next match picked = the shared whatIf, run count in the text
  await go('predict');
  await p.evaluate(() => { const r = document.querySelector('#view-predict [data-yplwireset]'); if (r) r.click(); }); await sleep(1200);
  const S = await p.evaluate(() => { const b = document.querySelector('#view-predict [data-yplwi][data-r="W"]'); if (!b) return null; b.click(); return true; }); await sleep(1500);
  const S1 = await p.evaluate(() => { const t = (document.getElementById('ypl-wib') || {}).textContent || ''; const d = YG.state.data, IN = window.YG_IN(); const g = YG.mods.plus._wi; return { t: t.slice(0, 400), runs: /3,000번/.test(t), same: g.res && g.res.runs === 3000 }; });
  ok('P10', S && S1.runs && S1.same, '다음 경기 하나만 고르면 한 계산기(whatIf 3,000번): ' + (S1.runs ? '문구 OK' : S1.t.slice(0, 80)));
  // fable-delta ③: 평소 대비 uses the report's caUsual
  await report();
  const C = await p.evaluate(() => {
    const d=YG.state.data, r=YG.state.mcS.list[0], U=YG.caUsual(d,r);
    const up=r.hMen[1], down=r.hMen[2];
    const cell=man=>[...document.querySelectorAll('#view-game .cst-row[data-pid]')].find(a=>a.dataset.pid===man.name)?.querySelector('.dv');
    const correct=(man,text)=>U[YG.cleanName(man.name)]===7 && cell(man)?.textContent===text && cell(man).title==='평소 7.0';
    const box=document.createElement('div');
    box.innerHTML=YG.mods.plus.usual(d,r,true);
    return {up:correct(up,'▲1.0'),down:correct(down,'▼1.0'),summary:box.querySelector('.ypl-us')?.textContent};
  });
  ok('P11', C.up && C.down && /평소 대비 요약/.test(C.summary), '평소 대비 = 리포트 caUsual 공유 ' + JSON.stringify(C));
  // fable-delta ①②: mini window has content · a deck-background skin draws nothing under other rooms
  const DK = await p.evaluate(() => { document.body.classList.add('ysk-dbg-gold'); const v = document.getElementById('view-deck'); const h = v ? v.getBoundingClientRect().height : 0; document.body.classList.remove('ysk-dbg-gold'); return { on: v && v.classList.contains('on'), h }; });
  ok('P12', !DK.on && DK.h === 0, '덱 배경 스킨: 숨은 덱 방 높이 ' + DK.h + 'px');
  const pm = await b.newPage({ viewport: { width: 560, height: 900 } }); pm.on('pageerror', e => errs.push(String(e)));
  await pm.goto(origin + '/?mini=1'); await sleep(6000);
  const MH = await pm.evaluate(() => { const v = document.getElementById('view-mini'); return v ? Math.round(v.getBoundingClientRect().height) : -1; });
  ok('P13', MH > 100, '미니 창 내용 높이 ' + MH + 'px');
  ok('P8', errs.length === 0, '페이지 오류 ' + errs.length + (errs.length ? ': ' + errs[0].slice(0, 160) : ''));
  console.log(pass + '/' + n);
   process.exitCode = pass === n ? 0 : 1;
}).catch(e => { console.error(e); process.exitCode = 2; });
