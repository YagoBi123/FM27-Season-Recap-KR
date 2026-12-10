// form-why-v1 (GPT 2차 ③-4): '최근 5경기 폼' says which games: 리그·컵, 교체로 뛴 경기, 실제 출전분. usage: node fw5_test.js <live dir> [port]. Mock only.
const { chromium } = require('playwright'); const fs = require('fs'); const cp = require('child_process');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27272); const RUN = fs.mkdtempSync('/tmp/fm-'); const sleep = ms => new Promise(r => setTimeout(r, ms));
fs.writeFileSync(RUN + '/ctl.json', JSON.stringify({ mode: 'idle' }));
(async () => {
  const srv = cp.spawn('python3', ['' + require('path').resolve(__dirname, '../../perf/mock/srv.py') + '', String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1600, height: 1000 } }); const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto('http://127.0.0.1:' + PORT + '/api/version'); await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.v6', '1'); });
  await pg.goto('http://127.0.0.1:' + PORT + '/'); for (let i = 0; i < 40; i++) { await sleep(500); if (await pg.evaluate(() => !!(window.YG && YG.state && YG.state.data && YG.state.data.club)).catch(() => false)) break; }
  // five games of history: 3 league, 2 cup; the archive says who came on
  await pg.evaluate(() => { const d = YG.state.data, sq = d.squad.slice(0, 11), k = YG.careerKey ? null : null;
    const games = [0, 1, 2, 3, 4].map(i => ({ id: 'g' + i, date: '2027-10-' + (10 + i * 2), opp: 'X' + i, res: 'W', gf: 1, ga: 0, home: true, comp: i % 2 ? 'EFL 컵' : '리그 원', league: !(i % 2), ps: sq.map((p, j) => ({ n: YG.cleanName(p.name), m: j === 0 && i < 2 ? 25 : 90, r: 7 + j / 10 })) }));
    const pk = Object.keys(localStorage).find(x => /perf/.test(x)); const key = pk || ('yagobi.perf.' + d.career);
    window.__pk = key; });
  const out = await pg.evaluate(() => { const d = YG.state.data, sq = d.squad.filter(p => !p.keeper).slice(0, 10);
    const pk = Object.keys(localStorage).find(x => /^yagobi\.perf\./.test(x)); const P = JSON.parse(localStorage.getItem(pk));
    P.games = [0, 1, 2, 3, 4].map(i => ({ id: 'g' + i, date: '2028-10-' + (20 - i * 2), opp: 'X' + i, res: 'W', gf: 1, ga: 0, home: true, comp: i % 2 ? 'EFL 컵' : '리그 투', league: !(i % 2), ps: sq.map((p, j) => ({ n: YG.cleanName(p.name), m: j === 0 && i < 2 ? 25 : 90, r: j === 0 ? 8.5 : 6.5 + j / 20 })) }));
    localStorage.setItem(pk, JSON.stringify(P));
    const mk = YG.careerKey(d, 'matches'), S = JSON.parse(localStorage.getItem(mk) || '{"list":[]}'); S.list = (S.list || []).concat(P.games.map(g => ({ date: g.date, home: d.club, away: g.opp, mineHome: true, hMen: sq.map((p, j) => ({ name: p.name, on: j === 0 && (g.id === 'g0' || g.id === 'g1') ? 65 : null })) })));
    localStorage.setItem(mk, JSON.stringify(S)); YG.cdReset && YG.cdReset(); return pk; });
  await pg.evaluate(() => YG.navGo('squad')); await sleep(2000); 
  const t = await pg.evaluate(() => { const c = [...document.querySelectorAll('.t3-cd')].find(x => /최근 5경기 폼/.test(x.textContent)); const r = c && { innerText: [...c.querySelectorAll('.t3-p')].map(x => x.innerText.replace(/\s+/g, '') + '\n' + (x.title || '')).join('\n') }; const pk = Object.keys(localStorage).find(x => /^yagobi\.perf\./.test(x)); const P = JSON.parse(localStorage.getItem(pk)); return r ? r.innerText : 'games=' + P.games.length + ' ' + JSON.stringify(P.games.slice(0,2).map(g=>[g.id,g.date,(g.ps||[]).length])) + ' no row: ' + [...document.querySelectorAll('.t3-t span')].map(x => x.textContent).join('|'); });
  const ok1 = /Beckles8\.50\n리그 3·컵 2 · 교체 2 · 320분/.test(t), ok2 = /모두 선발 · 450분/.test(t);
  console.log((ok1 ? 'ok   ' : 'FAIL ') + 'sub+minutes · ' + t.split('\n').slice(0, 3).join(' / '));
  console.log((ok2 ? 'ok   ' : 'FAIL ') + 'starter line');
  console.log((!errs.length ? 'ok   ' : 'FAIL ') + 'errors ' + errs.join(' | '));
  const n = [ok1, ok2, !errs.length].filter(Boolean).length; console.log('fw5: ' + n + '/3 pass');
  await b.close(); srv.kill(); process.exit(n === 3 ? 0 : 1);
  await b.close(); srv.kill(); process.exit(0);
})();
