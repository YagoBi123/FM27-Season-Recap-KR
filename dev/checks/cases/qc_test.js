// yc-quiet-v1 경기 수입은 지갑에 바로, 알림 없이. 항아리의 절반은 시즌 끝 보너스로 한 번 지급.
// 비서 보너스 없음, 카드 새 소식은 클럽하우스 배지로. usage: node qc_test.js <live dir>
const { withCase } = require('./r2_mock.cjs');
const LIVE = process.argv[2];
const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, n = 0; const ok = (id, c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + id + ' · ' + t); };
withCase(LIVE, async ({ctl,browser:b,port:PORT}) => {
  ctl({ mode: 'live', t0: Date.now() / 1000, speed: 0.4, start: 70, date: '2027-10-20' });
  const errs = [];
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); } catch (e) { } });
  // Expose the actual match-result click handler only in this intercepted mock page.
  const app = require('node:fs').readFileSync(require('node:path').join(LIVE, 'app.js'), 'utf8');
  const src = app.replace('window.YG.ftLook = feLook;', 'window.YG.ftLook = feLook; window.qcClick = feClick;');
  await p.route('http://127.0.0.1:' + PORT + '/app.js*', r=>r.fulfill({body:src, contentType:'application/javascript; charset=utf-8'}));
  await p.goto('http://127.0.0.1:' + PORT + '/');
  await p.waitForFunction(() => window.YG && YG.shop && YG.shop.__x && YG.state && YG.state.data, null, { timeout: 60000 }).catch(() => { });
  const w0 = await p.evaluate(() => { try { return YG.shop.__x.ensure() && YG.shop.wallet(); } catch (e) { return null; } }), ap0 = await p.evaluate(() => { const X = YG.shop.__x, s = X.shop(); return Math.round(((s.ach && s.ach.paid) || 0) / X.CUR.per); });
  ok('Q0', typeof w0 === 'number' && (await p.evaluate(() => YG.shop.__x.quiet === true)), '조용한 모드 켜짐 · 시작 지갑 ' + w0);
  ok('Q1', (await p.evaluate(() => window.yagobiCoins && window.yagobiCoins.add(100, 'test'))) === false, '비서 조언 보너스 같은 덤 코인은 안 들어옴');
  // play to full time and a bit more (settle + the 1.5 s pop-up loop)
  const seen = { al: 0, settle: 0, toastCoin: 0 };
  for (let k = 0; k < 40; k++) { await sleep(1000);
    const o = await p.evaluate(() => ({ al: document.querySelectorAll('.fc-al.ach, .fc-al.don').length, settle: !!document.getElementById('ysk-settle'), t: [...document.querySelectorAll('.toast, .toasts > *')].map(x => x.textContent).join('|') }));
    seen.al += o.al; seen.settle += o.settle ? 1 : 0; if (/Y코인|코인/.test(o.t)) seen.toastCoin++; }
  ctl({ mode: 'done', t0: Date.now() / 1000, speed: 0.4, start: 93, date: '2027-10-20' });
  for (let k = 0; k < 12; k++) { await sleep(1000); const o = await p.evaluate(() => !!document.getElementById('ysk-settle')); seen.settle += o ? 1 : 0; }
  const S1 = await p.evaluate(() => { const X = YG.shop.__x, s = X.shop(); return { ap: Math.round(((s.ach && s.ach.paid) || 0) / X.CUR.per), w: YG.shop.wallet(), pot: s.pot || {}, last: s.last && s.last.id, log0: (s.log || [])[0] || null, sea: String(YG.state.data.season || '').slice(0, 9) }; });
  ok('Q2', seen.al === 0 && seen.settle === 0 && seen.toastCoin === 0, '경기 중 · 끝난 뒤 코인 알림 ' + seen.al + ' · 정산 팝업 ' + seen.settle + ' · 코인 토스트 ' + seen.toastCoin);
  const potV = Object.keys(S1.pot).reduce((t, k) => t + S1.pot[k], 0);
  // coin-bal-v1 (12-12): under QUIET each match's pay goes straight to the wallet (no pop-up); the jar keeps a 25% season-end bonus
  ok('Q3', S1.w - w0 > S1.ap - ap0 && potV > 0 && S1.last && S1.pot[S1.sea] === potV, '경기 끝: 지갑에 경기 수입이 조용히 들어옴 (' + w0 + ' → ' + S1.w + ', 업적 +' + (S1.ap - ap0) + ') · 시즌 항아리 ' + JSON.stringify(S1.pot));
  // 경기 결과 › 더 보기 › 코인과 YagoBet. 경기 날짜·점수가 다른 영수증은 보이면 안 된다.
  const receipt = await p.evaluate(pot => {
    const X = YG.shop.__x, prev = YG.shop.wallet(), g = { date: '2027-10-20' };
    const [gf,ga] = X.shop().last.sc.split('-').map(Number);
    Object.assign(g, {gf,ga,opp:'바람 FC',home:true,comp:'가상 리그',res:gf>ga?'W':gf<ga?'L':'D'});
    const e = document.createElement('section'), d = YG.state.data;
    YG.ftLook(e,d,g); e._fe = {d,g}; e.onclick = evt => window.qcClick(e,evt);
    const more = e.querySelector('[data-fe-more]');
    more.click();
    const bet = e.querySelector('[data-fe-x="bet"]'), opened = !e.querySelector('.fe-menu').hidden;
    bet.click();
    const path = opened && more.textContent === '더 보기' && bet.textContent === '코인과 YagoBet' &&
      e.querySelector('.fe-menu').hidden && !e.querySelector('.fe-x.is-bet').hidden;
    const due = Math.round(pot * 0.5 / 1000) * 1000 / X.CUR.per;
    return { path, pay: e.querySelector('.mr-coin .mrc-pay b')?.textContent,
      txt: e.querySelector('.mr-coin .mrc-jar .mrc-s')?.textContent, due: due.toLocaleString('ko-KR'),
      quiet: YG.fcCoinLine({date: '2027-10-21'}) === '' && YG.fcCoinLine({...g, gf: 99, ga: 99}) === '' && YG.shop.wallet() === prev };
  }, potV);
  ok('Q3b', receipt.path && /bet:\s*get\([^\n]*fcCoinLine\(g\)/.test(app) && app.includes("x('bet', '코인과 YagoBet')") &&
    /^\+/.test(receipt.pay) && receipt.txt === '시즌 끝에 받아요 · 모인 ' + receipt.due && receipt.quiet, '경기 수입과 시즌 보너스 · ' + JSON.stringify(receipt));
  // season over → half of the jar, once
  ctl({ mode: 'idle', t0: Date.now() / 1000, date: '2027-10-21' }); await sleep(4000);
  const S2 = await p.evaluate(async () => { const X = YG.shop.__x, s = X.shop(), sea = String(YG.state.data.season || '').slice(0, 9) || '시즌'; X.potAdd(s, sea, 1000000); const w1 = YG.shop.wallet(); YG.state.data.seasonComplete = true; const paid = X.potPay(), again = X.potPay();   /* the 1.5 s loop calls this once FM is off the match (the mock keeps the last match 'live') */ const w2 = YG.shop.wallet(), ap2 = (s.ach && s.ach.paid) || 0; await new Promise(r => setTimeout(r, 3500)); const mm = YG.state.data.liveMatch && YG.state.data.liveMatch.match; return { paid, again, dbg: { np: X.noPay(), live: mm && mm.live, done: mm && mm.done, sc: YG.state.data.seasonComplete, pot: s.pot, pp: s.potPaid }, w1: w1, w2: w2, w3: YG.shop.wallet(), apd: Math.round((((s.ach && s.ach.paid) || 0) - ap2) / X.CUR.per), log0: (s.log || [])[0], fresh: YG.shop.achFresh(), per: X.CUR.per }; });
  const expY = Math.round((1000000 + potV) * 0.5 / 1000) * 1000 / S2.per;
  ok('Q4', S2.paid === expY * S2.per && S2.again === 0 && S2.w2 - S2.w1 === expY && S2.w3 - S2.w2 === S2.apd && Object.keys(S2.dbg.pot).every(k => S2.dbg.pot[k] === S2.dbg.pp[k]) && S2.log0 && S2.log0.pot === 1 && S2.log0.comp === '🏁 ' + S1.sea + ' 시즌 끝 보너스' && S2.fresh >= 1, JSON.stringify(S2.dbg) + ' 시즌 끝: 항아리 절반 +' + (S2.w2 - S2.w1) + 'Y (기대 ' + expY + ') 한 번만 (그 뒤 지갑 +' + (S2.w3 - S2.w2) + ' = 업적 +' + S2.apd + ') · 기록 "' + (S2.log0 && S2.log0.comp) + '" · 클럽하우스 배지 ' + S2.fresh);
  // 상점 2의 지갑 칸과 퇴역한 저금통 4종. 시즌 보너스 문구는 현재 경기 결과 영수증에서 검증한다.
  await p.evaluate(() => { YG.state.data.seasonComplete = false; YG.shop.open(''); }); await sleep(1500);
  const sh = await p.evaluate(() => {
    const X = YG.shop.__x, e = document.querySelector('.ys2-wallet'), jar = X.cat('jar');
    return { text: e?.textContent.trim(), visible: !!e?.getClientRects().length, wallet: YG.shop.wallet().toLocaleString('ko-KR') + ' Y',
      title: e?.title, hidden: !!X.hide.jar, note: jar.note, ids: jar.items.filter(r => r[2] > 0).map(r => r[0]).join(','),
      wait: /경기 뒤|다음 경기면/.test(document.body.textContent) };
  });
  ok('Q5', sh.visible && sh.text.endsWith(sh.wallet) && sh.title.includes('코인 내역') && sh.hidden && sh.ids === 'glass,tin,ceramic,gold' &&
    sh.note === '판매 종료 · 보너스는 경기 결과 › 더 보기 › 코인과 YagoBet' && !/기본 수입/.test(sh.text) && !sh.wait,
    '상점 지갑, 미판매 저금통, 대기 문구 없음 · ' + JSON.stringify(sh));
  if (process.env.QC_SHOTS) await p.screenshot({ path: require('node:path').join(process.env.QC_SHOTS, 'qc-shop.png') });
  // cards: quiet badge on 클럽하우스 › 카드 (a fresh window between matches)
  await p.close(); const p2 = await b.newPage({ viewport: { width: 1600, height: 900 } }); p2.on('pageerror', e => errs.push(String(e))); await p2.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); } catch (e) { } }); await p2.goto('http://127.0.0.1:' + PORT + '/'); await sleep(8000);
  const cb = await p2.evaluate(async () => { const d = YG.state.data, k = 'yagobi.cards.' + (d.career || d.club || ''); if (!k) return { k: null }; localStorage.setItem('yagobi.cqnew', JSON.stringify({ k: k, n: 3 })); await new Promise(r => setTimeout(r, 3000));
    const dot = document.querySelector('#subs .sub[data-view="cards"] .nv-new'); return { k: k, dot: dot ? dot.textContent : '', cls: document.body.className.slice(0, 120), view: (document.querySelector('#subs .sub.active, #subs .sub.on') || {}).outerHTML, cq: localStorage.getItem('yagobi.cqnew') }; });
  ok('Q6', cb.dot === '3', '새 카드 3장 → 클럽하우스 › 카드 배지 "' + cb.dot + '"' + (cb.dot === '3' ? '' : ' ' + JSON.stringify(cb)));
  const cb2 = await p2.evaluate(async () => { YG.navGo ? YG.navGo('cards') : null; await new Promise(r => setTimeout(r, 1500)); const dot = document.querySelector('#subs .sub[data-view="cards"] .nv-new'); return { dot: dot ? dot.textContent : '', v: localStorage.getItem('yagobi.cqnew') }; });
  ok('Q7', !cb2.dot && (cb2.v == null || cb2.v === 'null'), '카드 탭을 열면 배지가 사라짐');
  ok('Q8', !errs.length, 'JS 에러 ' + errs.length + (errs.length ? ': ' + errs.slice(0, 2).join(' / ') : ''));
  console.log((pass === n ? '✅' : '❌') + ' qc ' + pass + '/' + n); if (pass !== n) throw Error('qc');
}).catch(e => { console.error(e); process.exitCode = 1; });
