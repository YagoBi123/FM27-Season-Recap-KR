// node dev/singles/web.cjs <out.png> <cap|ovfjc|frame> [club #hex]: the single pieces of one kind on the real web pieces of the stage window (mod-ovstage.js + mod-stwear.js), one under another. FONT=<Pretendard woff2>
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const live = path.join(__dirname, '../../ai/SeasonRecapAI/live'), [, , out, cat, club = '#1d4fa8'] = process.argv, S = require(path.join(live, 'mod-singles.js'));
const kind = { cap: 'cap', ovfjc: 'fjc', frame: 'frame' }[cat], ids = Object.keys(S.P).filter(k => S.P[k].k === kind).map(k => kind === 'frame' ? k.slice(1) : k);
const src = fs.readFileSync(path.join(__dirname, '../ovt/shots.cjs'), 'utf8'), scorer = new Function('fs', 'path', 'live', src.slice(src.indexOf('const fj ='), src.indexOf('const team =')) + ';return scorer')(fs, path, live);
const man = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" width="400" height="400"><g fill="#c5cbd6"><ellipse cx="100" cy="76" rx="36" ry="45"/><path d="M80 105h40v32c34 6 54 24 58 63H22c4-39 24-57 58-63z"/></g></svg>';
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 820 }, deviceScaleFactor: 1.5 }), cells = []; p.on('pageerror', e => console.log(e.message));
  await p.route('**/*', r => {
    const u = new URL(r.request().url()), f = path.join(live, path.basename(u.pathname));
    if (u.pathname === '/') return r.fulfill({ contentType: 'text/html;charset=utf-8', body: '<!doctype html><html lang="ko" class="overlay ovstage"><meta charset="utf-8"><link rel="stylesheet" href="/app.css"><style>@font-face{font-family:Pretendard;src:url(/hangul.woff2);font-weight:45 920}body{background:#2c5c37!important;font-family:Pretendard!important}*{animation-duration:.001s!important;animation-delay:0s!important}</style><body></body></html>' });
    if (/face/.test(u.pathname)) return r.fulfill({ contentType: 'image/svg+xml', body: man });
    if (u.pathname === '/hangul.woff2') return process.env.FONT ? r.fulfill({ body: fs.readFileSync(process.env.FONT) }) : r.abort();
    return fs.existsSync(f) && /\.(js|css|webp)$/.test(f) ? r.fulfill({ contentType: /css$/.test(f) ? 'text/css' : 'text/javascript;charset=utf-8', body: fs.readFileSync(f) }) : r.abort();
  });
  await p.goto('http://shots.test/?overlay=1&st=1');
  await p.evaluate(([club, html]) => {
    window.YG = { mods: {}, state: { data: { color: club } }, single: (c, v) => v ? (c === 'frame' ? 'xf' : 'x') + v : '', coachAv: () => '<span class="co-av co-ph" style="background-image:url(/img/face/1)"></span>', loadMod: (m, ok) => { const s = document.createElement('script'); s.src = '/mod-' + m + '.js'; s.onload = ok; document.head.append(s); } };
    window.__go = (cat, id, n) => { const now = Date.now(), mid = '2026-08-01|우리 팀|상대 팀', set = (k, v) => localStorage.setItem(k, JSON.stringify(v)); localStorage.setItem('yagobi.stage.anim', 'off');
      localStorage.setItem(cat === 'frame' ? 'yagobi.coframe' : 'yagobi.ovparts', cat === 'frame' ? id : cat + '-' + id); window.dispatchEvent(new StorageEvent('storage', { key: 'yagobi.ovparts' }));
      set('yagobi.boardchat.v1', { mid, at: now, min: "63'", cards: [{ k: 'info', key: 'day', tag: '오늘 숫자', main: '오늘 숫자', c1: club, c2: '#b5402b', rows: [{ k: '점유율', a: '58', b: '42' }] }], tm: { nu: '우리 팀', nt: '상대 팀', c1: club, c2: '#b5402b' } });
      set('yagobi.capchat.v1', Object.assign({ mid, until: now + 2200 }, n ? { text: '홍시우의 체력이 58%예요. 오른쪽을 바꿔 줄 때예요.', names: ['홍시우'], minute: "71'", kind: 'sub', who: { n: '홍시우', no: 22 }, hc: [['체력', '58%'], ['평점', '6.4']] } : { text: '김민수가 오른쪽을 계속 뚫고 있어요. 지금은 그쪽으로 더 보내는 게 좋겠어요.', names: ['김민수'], minute: "63'", kind: 'flow' }));
      set('yagobi.fjchat.v1', { mid, at: now, until: now + 14000, html, st: html }); YG.mods.ovstage.tick({ liveMatch: { match: { date: '2026-08-01', home: '우리 팀', away: '상대 팀', live: true, hs: 2, as: 1 } } }, () => { }); };
  }, [club, scorer]);
  for (const f of ['ovstage', 'chatboard', 'singles', 'stwear']) await p.addScriptTag({ url: '/mod-' + f + '.js' });
  for (const n of [0, 1]) for (const id of ids) {
    if (n && cat !== 'cap') continue;
    await p.evaluate(v => __go(...v), [cat, id, n]); await p.waitForTimeout(60); await p.evaluate(v => __go(...v), [cat, id, n]); await p.waitForTimeout(60);
    const l = p.locator(cat === 'ovfjc' ? '#ovScorer' : '#ovCapS').first(); if (await l.isVisible()) cells.push((await l.screenshot()).toString('base64')); else console.log(id, 'not shown');
  }
  await p.setViewportSize({ width: 1900, height: 900 }); await p.unroute('**/*'); await p.setContent('<body style="margin:0;background:#2c5c37;display:grid;grid-template-columns:repeat(3,1fr);gap:12px;padding:12px">' + cells.map(c => '<img style="width:100%" src="data:image/png;base64,' + c + '">').join('')); await p.waitForTimeout(200);
  await p.screenshot({ path: out, fullPage: true }); await b.close();
})();
