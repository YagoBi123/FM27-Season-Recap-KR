// Builds a realistic 야고비 localStorage (a career with 60 played matches + other careers' leftovers, about 6.7 MB,
// shaped like jacob's real store from the v5.21.7 audit). Run against the OLDER build, so the newer one also has to
// read/migrate old data, as on a real update.
// usage: node mkseed.js <port> <run dir> <out seed.json>
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path');
const [PORT, RUN, OUT] = [process.argv[2], process.argv[3], process.argv[4]];
const ctl = o => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(o)); const sleep = ms => new Promise(r => setTimeout(r, ms));
const CAREER = 'Test|2026-07-01', TARGET_KB = 6700, N_MATCHES = 60;
const OPP = ['밀월', '선덜랜드', '리즈', '노리치', '왓포드', '스토크', '헐 시티', '코번트리', '블랙번', '프레스턴', '카디프', '스완지', 'QPR', '브리스틀 시티', '미들즈브러', '셰필드 웬즈데이', '플리머스', '포츠머스', '더비', '옥스퍼드'];
(async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1600, height: 1000 } });
  await pg.addInitScript("try{localStorage.setItem('yagobi.whatsnew','9.9.9')}catch(e){}");
  // 1) let the app itself play one match and file the report, so every key has the shape this build writes
  ctl({ mode: 'live', t0: Date.now() / 1000, speed: 0.05, start: 0 });
  await pg.goto('http://127.0.0.1:' + PORT + '/'); await sleep(9000);
  ctl({ mode: 'idle', res: [2, 1] }); await sleep(7000);
  for (const v of ['matches', 'squad', 'cards', 'story', 'now']) { await pg.evaluate(v => { const e = document.querySelector('[data-view="' + v + '"]'); if (e) e.click(); }, v); await sleep(700); }
  const ls = await pg.evaluate(() => { const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; });
  // since 7 the match reports live in the app's record store (IndexedDB), not in localStorage: read this one back through the app
  const mkey = 'yagobi.matches.' + CAREER;
  if (!ls[mkey]) { const v = await pg.evaluate(async k => { const R = window.YG && YG.records; if (!R) return null; await R.need(k); return R.get(k) || null; }, mkey); if (v) ls[mkey] = typeof v === 'string' ? v : JSON.stringify(v); }
  await b.close();
  // 2) the active career gets 60 full match reports (per-minute points, events, line-ups)
  const mk = 'yagobi.matches.' + CAREER, S = JSON.parse(ls[mk] || '{"list":[]}'); const r0 = S.list[0];
  if (!r0) { console.error('mkseed: the app did not file a match report'); process.exit(2); }
  const list = []; const d0 = new Date('2027-10-13T12:00:00Z');
  for (let i = 0; i < N_MATCHES; i++) {
    const r = JSON.parse(JSON.stringify(r0)), dt = new Date(d0 - i * 4 * 864e5).toISOString().slice(0, 10), opp = OPP[i % OPP.length];
    const hs = (i * 7) % 4, as = (i * 5) % 3; Object.assign(r, { id: dt + '|' + r.home + '|' + opp, date: dt, away: opp, hs: String(hs), as: String(as) });
    let hx = 0, ax = 0, hh = 0, ah = 0; r.pts = [];
    for (let t = 0; t <= 94; t++) { hx += ((i + t) % 7) * 0.006; ax += ((i * 3 + t) % 5) * 0.006; if (t % 6 === 0) hh++; if (t % 9 === 0) ah++;
      r.pts.push({ t, hs: t >= 60 ? hs : Math.min(hs, 1), as: t >= 70 ? as : 0, hx: +hx.toFixed(2), ax: +ax.toFixed(2), hh, ah, hp: 50 + (i % 12), hc: hh >> 1, ac: ah >> 1 }); }
    list.push(r);
  }
  S.list = list; delete S.live; ls[mk] = JSON.stringify(S);
  // 3) leftovers of other careers / saves, sized like the real store (AUDIT-v5217-storage.txt top keys)
  const pads = [['cards', 571], ['matches', 556], ['scpool', 345], ['matches', 338], ['aipc', 315], ['matches', 264], ['cards', 256], ['matches', 207], ['press', 149], ['cards', 148],
    ['perf', 147], ['training', 131], ['aipc', 130], ['fanvote', 90], ['sgrow', 82], ['diary', 81], ['sgrow', 79], ['sgrow', 79], ['rvsnaps', 70], ['cards', 69], ['aipc', 63], ['fanclub', 63], ['training', 60], ['cards', 60], ['perf', 57]];
  let kb = Object.entries(ls).reduce((a, [k, v]) => a + (k.length + v.length) * 2 / 1024, 0), n = 0;
  for (let i = 0; kb < TARGET_KB && i < 400; i++) {
    const [fam, sz] = pads[i % pads.length]; const k = 'yagobi.' + fam + '.Other ' + (i % 7) + '|2026-07-0' + (1 + (i % 9)) + (i >= pads.length ? '#' + i : '');
    const body = fam === 'matches' ? JSON.stringify({ list: [{ id: 'old' + i, date: '2026-08-01', home: 'A', away: 'B', hs: '1', as: '0', pad: 'x'.repeat(sz * 512) }] }) : JSON.stringify({ pad: 'x'.repeat(sz * 512) });
    ls[k] = body; kb += (k.length + body.length) * 2 / 1024; n++;
  }
  fs.writeFileSync(OUT, JSON.stringify(ls));
  console.log('seed: ' + Object.keys(ls).length + ' keys, ~' + Math.round(kb) + ' KB (UTF-16), ' + N_MATCHES + ' match reports, ' + n + ' other-career keys -> ' + OUT);
})().catch(e => { console.error(e); process.exit(1); });
