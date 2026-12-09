// 이적시장 › 스카우팅 목록이 새 데이터로 다시 그려질 때 (GPT 2차 ①-3): 보던 선수(UID)·스크롤 유지, 누르려던 순간 순서가 바뀌어 다른 선수가 열리지 않기.
// usage: node sh_test.js <live dir> [port] → exit 0 = all pass. Mock data only (FM not touched).
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27269);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'sh-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
const BASE = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../livetest/live_v52.json'), 'utf8'));
const AK = ['Pace', 'Acceleration', 'Stamina', 'WorkRate', 'Tackling', 'Marking', 'Positioning', 'Anticipation', 'Concentration', 'Crossing', 'Passing', 'Decisions', 'Composure', 'FirstTouch', 'Vision', 'Technique', 'Dribbling', 'Heading', 'JumpingReach', 'Strength', 'Bravery', 'Teamwork', 'Movement', 'Finishing', 'Agility', 'Aggression', 'LongShots', 'Flair', 'Balance', 'NaturalFitness', 'Determination'];
const AT = b => { const o = {}; AK.forEach((k, j) => { o[k] = Math.max(3, Math.min(20, b + (j % 3) - 1)); }); return o; };
const SQ = BASE.squad.map((p, i) => Object.assign({}, p, { attrs: AT(10) }));
// 14 right-backs, strength 6..19; "flip" reverses who is strong → the whole list re-sorts
const mk = flip => Array.from({ length: 14 }, (_, i) => ({ id: 970000 + i, name: 'Back ' + String.fromCharCode(65 + i) + ' Test', club: 'Test FC', nation: '잉글랜드', division: '리그 원', pos: 'D (R)', group: 'FB', age: 24, apps: 9, starts: 8, goals: 0, assists: 1, minutes: 700, rating: 6.8, valueMin: '£300K', valueMax: '£500K', contract: '2029-06-30', wage: 3500, attrs: AT(flip ? 19 - i : 6 + i), arng: i === 0 ? { Crossing: [9, 13] } : undefined }));
const ctl = (flip, n) => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', bump: n, gdate: '2027-10-2' + n, season: '2027/28', patch: { seasonComplete: false, squad: SQ, scouting: mk(flip) } }));
ctl(false, 0);
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const errs = [];
  const pg = await b.newPage({ viewport: { width: 1600, height: 900 } }); pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto('http://127.0.0.1:' + PORT + '/api/version');
  await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.v6', '1'); });
  await pg.goto('http://127.0.0.1:' + PORT + '/');
  for (let i = 0; i < 40; i++) { await sleep(500); if (await pg.evaluate(() => !!(window.YG && YG.state && YG.state.data && YG.state.data.club)).catch(() => false)) break; }
  await pg.evaluate(() => { document.querySelectorAll('.celebrate,.modal').forEach(x => x.remove()); YG.navGo('scout'); });
  await sleep(1500);
  // the right-back spot, '지금 주전감' list
  await pg.evaluate(() => { const s = [...document.querySelectorAll('#view-scout [data-scslot]')].find(x => x.getAttribute('data-scslot') === 'RB'); s && s.click(); }); await sleep(600);
  const L0 = await pg.evaluate(() => [...document.querySelectorAll('#view-scout [data-scp]')].map(x => x.getAttribute('data-scp')).filter((k, i, a) => a.indexOf(k) === i));
  ok('list', L0.length >= 4, L0.length + ' rows');
  // scroll the page so the 4th row sits under the pointer, hover it
  const tgt = await pg.evaluate(() => { const r = [...document.querySelectorAll('#view-scout [data-scp]')]; const ks = []; const el = r.filter(x => { const k = x.getAttribute('data-scp'); if (ks.indexOf(k) >= 0) return false; ks.push(k); return true; })[3]; el.scrollIntoView({ block: 'center' }); const q = el.getBoundingClientRect(); return { k: el.getAttribute('data-scp'), x: q.left + Math.min(40, q.width / 2), y: q.top + q.height / 2, sy: window.scrollY }; });
  await pg.mouse.move(tgt.x, tgt.y); await pg.mouse.move(tgt.x + 2, tgt.y);
  // new data from FM: everything re-sorts
  ctl(true, 1); let changed = false;
  for (let i = 0; i < 30 && !changed; i++) { await sleep(300); await pg.mouse.move(tgt.x + (i % 2), tgt.y); changed = await pg.evaluate(() => YG.state.data.gameDate === '2027-10-21'); }
  ok('new data', changed, 'gameDate moved');
  await sleep(1200);
  const under = await pg.evaluate(({ x, y }) => { const e = document.elementFromPoint(x, y); const r = e && e.closest('[data-scp]'); return { k: r && r.getAttribute('data-scp'), sy: window.scrollY }; }, tgt);
  ok('hover-hold', under.k === tgt.k, 'aimed ' + tgt.k + ' · under pointer now ' + under.k);
  ok('scroll', Math.abs(under.sy - tgt.sy) < 2, tgt.sy + ' → ' + under.sy);
  // click: the player who opens is the one aimed at
  await pg.mouse.click(tgt.x, tgt.y); await sleep(600);
  const opened = await pg.evaluate(() => { const o = document.querySelector('.sc-ov'); return o ? o.textContent.slice(0, 80) : ''; });
  const nm = await pg.evaluate(k => { const x = (YG.scModel(YG.state.data).all || []).filter(p => p.key === k)[0]; return x ? x.name : ''; }, tgt.k);
  ok('opens aimed', !!opened && opened.indexOf(nm) >= 0, nm + ' · popup: ' + opened.slice(0, 60));
  await pg.keyboard.press('Escape'); await sleep(300);
  // after the pointer leaves, the list catches up with the new order
  await pg.mouse.move(5, 5); await sleep(2500);
  const L1 = await pg.evaluate(() => [...document.querySelectorAll('#view-scout [data-scp]')].map(x => x.getAttribute('data-scp')).filter((k, i, a) => a.indexOf(k) === i));
  ok('catches up', JSON.stringify(L1) !== JSON.stringify(L0), 'order ' + L0.slice(0, 4).join(',') + ' → ' + L1.slice(0, 4).join(','));
  // attr-range-v1 (scouting thread): a man FM shows with a scouted range keeps that range on the card (scores use the middle)
  const rg = await pg.evaluate(() => { YG.scOpen('i970000'); const o = document.querySelector('.sc-ov'); const t = o ? o.innerText : ''; if (o) o.remove(); return /9[~-]13/.test(t); });
  ok('range shown', rg, 'card shows 9~13');
  ok('errors', !errs.length, errs.slice(0, 2).join(' | '));
  rows.forEach(r => console.log((r[1] ? 'ok   ' : 'FAIL ') + r[0] + ' · ' + r[2]));
  console.log('sh: ' + rows.filter(r => r[1]).length + '/' + rows.length + ' pass');
  await b.close(); srv.kill(); process.exit(rows.every(r => r[1]) ? 0 : 1);
})();
