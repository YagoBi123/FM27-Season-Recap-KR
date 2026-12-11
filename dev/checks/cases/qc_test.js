// yc-quiet-v1 Y코인 조용히: 경기가 끝나도 코인 · 정산 팝업 · 알림 없음, 그 경기 값은 시즌 항아리로, 시즌이 끝나면 절반이 한 번 들어옴,
// 비서 보너스 없음, 카드 새 소식은 클럽하우스 배지로. usage: node qc_test.js <live dir> [port]
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), path = require('path'), os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27433), RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'qc-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, n = 0; const ok = (id, c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + id + ' · ' + t); };
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 0.4, start: 70, date: '2027-10-20' }));
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), errs = [];
  const p = await b.newPage({ viewport: { width: 1600, height: 900 } }); p.on('pageerror', e => errs.push(String(e)));
  await p.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); } catch (e) { } });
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
  fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'done', t0: Date.now() / 1000, speed: 0.4, start: 93, date: '2027-10-20' }));
  for (let k = 0; k < 12; k++) { await sleep(1000); const o = await p.evaluate(() => !!document.getElementById('ysk-settle')); seen.settle += o ? 1 : 0; }
  const S1 = await p.evaluate(() => { const X = YG.shop.__x, s = X.shop(); return { ap: Math.round(((s.ach && s.ach.paid) || 0) / X.CUR.per), w: YG.shop.wallet(), pot: s.pot || {}, last: s.last && s.last.id, log0: (s.log || [])[0] || null, sea: String(YG.state.data.season || '').slice(0, 9) }; });
  ok('Q2', seen.al === 0 && seen.settle === 0 && seen.toastCoin === 0, '경기 중 · 끝난 뒤 코인 알림 ' + seen.al + ' · 정산 팝업 ' + seen.settle + ' · 코인 토스트 ' + seen.toastCoin);
  const potV = Object.keys(S1.pot).reduce((t, k) => t + S1.pot[k], 0);
  // coin-bal-v1 (12-12): under QUIET each match's pay goes straight to the wallet (no pop-up); the jar keeps a 25% season-end bonus
  ok('Q3', S1.w - w0 > S1.ap - ap0 && (potV > 0 || !S1.last), '경기 끝: 지갑에 경기 수입이 조용히 들어옴 (' + w0 + ' → ' + S1.w + ', 업적 +' + (S1.ap - ap0) + ') · 시즌 항아리 ' + JSON.stringify(S1.pot) + (S1.last ? '' : ' (이 목업에선 정산이 안 일어남)'));
  // season over → half of the jar, once
  fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', t0: Date.now() / 1000, date: '2027-10-21' })); await sleep(4000);
  const S2 = await p.evaluate(async () => { const X = YG.shop.__x, s = X.shop(), sea = String(YG.state.data.season || '').slice(0, 9) || '시즌'; X.potAdd(s, sea, 1000000); const w1 = YG.shop.wallet(); YG.state.data.seasonComplete = true; X.potPay();   /* the 1.5 s loop calls this once FM is off the match (the mock keeps the last match 'live') */ const w2 = YG.shop.wallet(), ap2 = (s.ach && s.ach.paid) || 0; await new Promise(r => setTimeout(r, 3500)); const mm = YG.state.data.liveMatch && YG.state.data.liveMatch.match; return { dbg: { np: X.noPay(), live: mm && mm.live, done: mm && mm.done, sc: YG.state.data.seasonComplete, pot: s.pot, pp: s.potPaid }, w1: w1, w2: w2, w3: YG.shop.wallet(), apd: Math.round((((s.ach && s.ach.paid) || 0) - ap2) / X.CUR.per), log0: (s.log || [])[0], fresh: YG.shop.achFresh(), per: X.CUR.per }; });
  const expY = Math.round((1000000 + potV) * 0.5 / 1000) * 1000 / S2.per;
  ok('Q4', S2.w2 - S2.w1 === expY && S2.w3 - S2.w2 === S2.apd && Object.keys(S2.dbg.pot).every(k => S2.dbg.pot[k] === S2.dbg.pp[k]) && S2.log0 && S2.log0.pot === 1 && /시즌 기록 보상|시즌 끝 보너스/.test(S2.log0.comp) && S2.fresh >= 1, JSON.stringify(S2.dbg) + ' 시즌 끝: 항아리 절반 +' + (S2.w2 - S2.w1) + 'Y (기대 ' + expY + ') 한 번만 (그 뒤 지갑 +' + (S2.w3 - S2.w2) + ' = 업적 +' + S2.apd + ') · 기록 "' + (S2.log0 && S2.log0.comp) + '" · 클럽하우스 배지 ' + S2.fresh);
  // shop: quiet income panel, no "N경기 뒤"
  await p.evaluate(() => { YG.state.data.seasonComplete = false; YG.shop.open(''); }); await sleep(1500);
  const sh = await p.evaluate(() => { const e = document.querySelector('.sh-inc'); return { inc: e ? e.textContent.replace(/\s+/g, ' ') : '', wait: /경기 뒤|다음 경기면/.test(document.body.textContent) }; });
  ok('Q5', /시즌 기록 보상|시즌 끝 보너스/.test(sh.inc) && !/기본 수입/.test(sh.inc) && !sh.wait, '상점 위 칸 = 지갑 + 시즌 기록 보상 · "N경기 뒤" 없음: ' + sh.inc.slice(0, 90));
  await p.screenshot({ path: path.join(process.env.QC_SHOTS || RUN, 'qc-shop.png') });
  // cards: quiet badge on 클럽하우스 › 카드 (a fresh window between matches)
  await p.close(); const p2 = await b.newPage({ viewport: { width: 1600, height: 900 } }); p2.on('pageerror', e => errs.push(String(e))); await p2.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); } catch (e) { } }); await p2.goto('http://127.0.0.1:' + PORT + '/'); await sleep(8000);
  const cb = await p2.evaluate(async () => { const d = YG.state.data, k = 'yagobi.cards.' + (d.career || d.club || ''); if (!k) return { k: null }; localStorage.setItem('yagobi.cqnew', JSON.stringify({ k: k, n: 3 })); await new Promise(r => setTimeout(r, 3000));
    const dot = document.querySelector('#subs .sub[data-view="cards"] .nv-new'); return { k: k, dot: dot ? dot.textContent : '', cls: document.body.className.slice(0, 120), view: (document.querySelector('#subs .sub.active, #subs .sub.on') || {}).outerHTML, cq: localStorage.getItem('yagobi.cqnew') }; });
  ok('Q6', cb.dot === '3', '새 카드 3장 → 클럽하우스 › 카드 배지 "' + cb.dot + '"' + (cb.dot === '3' ? '' : ' ' + JSON.stringify(cb)));
  const cb2 = await p2.evaluate(async () => { YG.navGo ? YG.navGo('cards') : null; await new Promise(r => setTimeout(r, 1500)); const dot = document.querySelector('#subs .sub[data-view="cards"] .nv-new'); return { dot: dot ? dot.textContent : '', v: localStorage.getItem('yagobi.cqnew') }; });
  ok('Q7', !cb2.dot && (cb2.v == null || cb2.v === 'null'), '카드 탭을 열면 배지가 사라짐');
  ok('Q8', !errs.length, 'JS 에러 ' + errs.length + (errs.length ? ': ' + errs.slice(0, 2).join(' / ') : ''));
  await b.close(); srv.kill(); console.log((pass === n ? '✅' : '❌') + ' qc ' + pass + '/' + n); process.exit(pass === n ? 0 : 1);
})();
