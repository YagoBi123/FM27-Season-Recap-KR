// node dev/singles/tiles.cjs <out.png>: the shop pictures of all single pieces and the four chat windows (mod-shelfart.js). FONT=<Pretendard woff2>
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), live = path.join(__dirname, '../../ai/SeasonRecapAI/live');
(async () => {
  const S = require(path.join(live, 'mod-singles.js')), CAT = { cap: 'cap', pp: 'ovpp', other: 'ovother', top: 'ovtop', fjc: 'ovfjc', frame: 'frame' }, keys = Object.keys(S.P).map(k => CAT[S.P[k].k] + '.' + (S.P[k].k === 'frame' ? k.slice(1) : k)).concat(['phone', 'karaoke', 'stands', 'washline'].map(k => 'ovchat.' + k));
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1840, height: 900 } }); p.on('pageerror', e => console.log(e.message));
  await p.setContent('<style>@font-face{font-family:Pretendard;src:url(data:font/woff2;base64,' + (process.env.FONT ? fs.readFileSync(process.env.FONT).toString('base64') : '') + ');font-weight:45 920}body{margin:0;background:#14171c;color:#fff;font:14px Pretendard;display:grid;grid-template-columns:repeat(8,1fr);gap:10px;padding:10px}svg{display:block;width:100%}</style>');
  await p.evaluate(() => { window.YG = { mods: {}, single: (c, v) => c === 'ovchat' ? '' : 'x' + v }; }); for (const f of ['singles', 'shelfart']) await p.addScriptTag({ content: fs.readFileSync(path.join(live, 'mod-' + f + '.js'), 'utf8') });
  const none = await p.evaluate(keys => keys.filter(k => { const h = YG.shelfArt(k, { c: '#1d4fa8', men: [{ n: '김민수', no: 9 }, { n: '홍시우', no: 7 }, { n: '설영우', no: 22 }, { n: '이호', no: 4 }] }); document.body.insertAdjacentHTML('beforeend', '<div><svg viewBox="0 0 300 180" preserveAspectRatio="xMidYMid slice">' + h + '</svg>' + k + '</div>'); return !h; }), keys);
  console.log(keys.length + ' pictures, missing: ' + (none.join(' ') || 'none')); await p.waitForTimeout(200); await p.screenshot({ path: process.argv[2], fullPage: true }); await b.close();
})();
