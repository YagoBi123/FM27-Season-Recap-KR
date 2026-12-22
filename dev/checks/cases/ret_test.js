// shop-tidy-v2 (jacob 12-12 "패치하면서 없어지면 산 사람들 코인 돌려줘"): wave 2 refunds once, in full, incl. skin levels; folded look-alikes → kept one free.
// usage: node ret_test.js <live dir> [port]
const { chromium } = require('playwright'); const fs = require('fs'), cp = require('child_process'), path = require('path'), os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27481), RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'ret-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, n = 0; const ok = (id, c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + id + ' · ' + t); };
const U = 'http://127.0.0.1:' + PORT;
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', date: '2027-10-19', t0: Date.now() / 1000, speed: 1 }));
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), ctx = await b.newContext({ viewport: { width: 1600, height: 900 } }), errs = [];
  await ctx.addInitScript(() => { try { localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.whatsnew', '9.9.9'); } catch (e) { } });
  const open = async (q) => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(String(e))); await p.goto(U + '/' + (q || ''));
    await p.waitForFunction(() => window.YG && YG.shop && YG.shop.__x && YG.state && YG.state.data, null, { timeout: 60000 }).catch(() => { }); await p.evaluate(() => YG.shop.__x.ensure()); return p; };
  const p = await open(); await sleep(1500);
  // a shop as an old 6.0.7 user left it: never ran wave 1, owns a retired chat skin, a speech pack, two look-alike scoreboards (one levelled + 2 branches, one worn), a set-bought item, a saved look
  await p.evaluate(() => { const X = YG.shop.__x, s = X.shop(); delete s.ret1; delete s.ret2;
    const pr = (c, id) => (X.item(c, id) || [0, 0, 0])[2]; const RC = ['chat', 'flag', 'mascot', 'alert', 'gear', 'entry', 'boost'].filter(c => X.cat(c) && X.cat(c).items.some(i => i[0] !== 'base' && i[2] > 0))[0], chat = X.cat(RC).items.filter(i => i[0] !== 'base' && i[2] > 0)[0][0], sp = X.cat('speech').items.filter(i => i[0] !== 'base' && i[2] > 0)[0][0];
    Object.assign(s.own, { [RC + '.' + chat]: 1, ['speech.' + sp]: 1, 'sbst.gloss': 1, 'sbst.slim': 1, 'sbst.split': 1 }); delete s.own['sbst.flat'];
    s.paid = s.paid || {}; s.paid['sbst.gloss'] = [pr('sbst', 'gloss'), Date.now() - 9e5]; s.paid['sbst.split'] = [Math.round(pr('sbst', 'split') * 0.8 / 1000) * 1000, Date.now() - 8e5, 'setX'];
    s.eq.sbst = 'slim'; s.lvx = s.lvx || { pc: {}, sk: {} }; s.lvx.sk['sbst.gloss'] = { m: 12, w: 7, buy: 3, brs: { a: 1, b: 1 }, br: 'b' };
    s.looks = { cur: 'n', L: { n: { eq: { sbst: 'split' } }, b: null, a: null } }; s.rev = Date.now(); // store-v2 (12-22): the shop is kept in the records store now (not localStorage) → strip the wave marks from the stored copy there, or the save below takes the store's older shop back as a whole (shMerge: 'this copy predates the refund')
    try { const K = X.bridge.key(), o = YG.loadJson(K, null), q = K === 'yagobi.shopall' ? o : o && o.shop; if (q) { delete q.ret1; delete q.ret2; YG.saveJson(K, o); } } catch (e) { } X.save();
    window.__F = { sp0: s.spent, w0: s.earned - s.spent, rev0: s.rev || 0, exp0: [RC, chat, sp] }; return 1; });
  const ov = await open('?overlay=1'); await sleep(2500);   // a stale window that loaded before the refund
  const r = await p.evaluate(() => { const X = YG.shop.__x, s = X.shop.__raw ? null : null; const pr = (c, id) => (X.item(c, id) || [0, 0, 0])[2]; const [RC, chat, sp] = window.__F.exp0, { sp0, w0, rev0 } = window.__F; const psp = Math.round(pr('sbst', 'split') * 0.8 / 1000) * 1000;
    const exp = pr(RC, chat) + pr('speech', sp) + pr('sbst', 'gloss') + psp + pr('sbst', 'slim') + Math.max(10000, Math.round(pr('sbst', 'gloss') * 0.04 / 10000) * 10000) + Math.max(10000, Math.round(pr('sbst', 'gloss') * 0.05 / 10000) * 10000) + Math.max(10000, Math.round(pr('sbst', 'gloss') * 0.25 / 10000) * 10000);
    X.shop(); const s2 = X.shop();
    return { w0, w1: X.wallet(), exp, sp0, sp1: s2.spent, r1: s2.ret1, r2: s2.ret2, own: Object.keys(s2.own).filter(k => /^(sbst|speech)\./.test(k)), eq: s2.eq.sbst, pk: s2.paid['sbst.flat'], look: s2.looks.L.n.eq.sbst, lv: s2.lvx.sk['sbst.flat'], lvg: s2.lvx.sk['sbst.gloss'], rev: (s2.rev || 0) >= rev0 && s2.rev > 0, hid: !!(YG.shop.__x.SHOP && true) }; });
  await ov.evaluate(() => { try { YG.shop.__x.save(); } catch (e) { } }); await sleep(800);   // the stale overlay saves after the refund
  ok('R1', r.r1 && r.r1.n >= 1 && r.r2 && r.r2.n === 4, '정리 1차 ' + (r.r1 && r.r1.n) + '개 · 2차 ' + (r.r2 && r.r2.n) + '개');
  ok('R2', Math.abs((r.w1 - r.w0) - Math.ceil(r.exp / 1000) * 1000) <= 2000, '돌려받은 돈 ' + (r.w1 - r.w0) + ' (기대 ' + r.exp + ', 레벨·갈래 포함)');
  ok('R3', r.own.indexOf('sbst.flat') >= 0 && !r.own.some(k => /gloss|slim|split|speech/.test(k)) && r.eq === 'flat', '남은 것 ' + r.own.join(',') + ' · 입은 것 ' + r.eq);
  ok('R4', r.pk && r.pk[0] === 0, '대신 받은 플랫 미니멀은 0원 → 되팔기 없음 ' + JSON.stringify(r.pk));
  ok('R5', r.look === 'flat' && r.lv && r.lv.m === 12 && r.lv.buy === 1 && !r.lvg, '내 룩 ' + r.look + ' · 미션 기록 옮김 ' + JSON.stringify(r.lv));
  ok('R6', r.rev, 'rev 갱신 (다른 창이 덮어쓰지 않게)');
  // once only: reload → nothing more
  const w1 = r.w1; await p.reload(); await p.waitForFunction(() => window.YG && YG.shop && YG.shop.__x && YG.state && YG.state.data, null, { timeout: 60000 }); await p.evaluate(() => YG.shop.__x.ensure()); await sleep(1500);
  const z2 = await p.evaluate(() => { const s = YG.shop.__x.shop(); return { w: YG.shop.__x.wallet(), n: s.ret2 && s.ret2.n, pk: s.paid && s.paid['sbst.flat'], lv: !!(s.lvx && s.lvx.sk['sbst.flat']) }; }), w2 = z2.w; ok('R7', w2 === w1 && z2.n === 4 && z2.pk && z2.pk[0] === 0 && z2.lv, '오래된 창이 저장하고 다시 켜도 한 번만 · 그대로 (' + w1 + ' → ' + w2 + ' · ' + JSON.stringify(z2) + ')');
  // two windows: an overlay page open with the older copy saves → refund stays
  const o = await open('?overlay=1'); await sleep(2500); await o.evaluate(() => { try { YG.shop.__x.save(); } catch (e) { } }); await sleep(1000);
  await p.evaluate(() => YG.shop.__x.save()); const w3 = await p.evaluate(() => YG.shop.__x.wallet()); ok('R8', w3 === w1, '창 두 개 저장 뒤에도 그대로 (' + w3 + ')');
  // banner
  // notice: the new shop (mod-shop2) lists refunds under 정리 내역 from s.rlog, so each wave's line must carry its reason in words
  const ban = await p.evaluate(() => (YG.shop.__x.shop().rlog || []).filter(r => r.k === 'retire').map(r => (r.why || r.k) + ' ' + r.v)); await sleep(200);
  ok('R9', ban.length >= 1 && ban.every(t => /꾸미기/.test(t)), '정리 내역 ' + JSON.stringify(ban));
  ok('Z', errs.length === 0, 'JS 에러 ' + errs.length + (errs.length ? ' ' + errs.slice(0, 3).join(' | ') : ''));
  console.log((pass === n ? '✅' : '❌') + ' ret ' + pass + '/' + n); await b.close(); srv.kill(); process.exit(pass === n ? 0 : 1);
})();
