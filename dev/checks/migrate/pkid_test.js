// pk-id-v1 check: a new career of another club with the same manager name ('<career>#<club>', cid-club-v1) that sits in the
// 세이브 창고 comes back when FM loads it. Before the fix the warehouse was asked with FM's name and the records stayed parked.
// usage: node pkid_test.js <live dir> [port]   → exit 0 = comes back
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27261);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'pkid-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const RAW = '"테스트 A "|잉글랜드 - 2026년/7월/13일', SPLIT = RAW + '#노리치 시티';
const ctl = o => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(Object.assign({ mode: 'idle' }, o)));
(async () => {
  ctl({ career: '"다른 세이브"|잉글랜드 - 2026년/7월/13일', club: '브라이턴' });
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const pg = await b.newPage();
  await pg.goto('http://127.0.0.1:' + PORT + '/api/version');
  // the store: the home career (Birmingham) and the split one (Norwich) both parked, csplit knows the split
  await pg.evaluate(([RAW, SPLIT]) => new Promise(res => {
    localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1');
    localStorage.setItem('yagobi.csplit', JSON.stringify({ [RAW]: { home: '버밍엄', split: { '노리치 시티': 1 } } }));
    const it = (id, n) => { const o = {}; o['yagobi.matches.' + id] = JSON.stringify({ list: Array.from({ length: n }, (_, i) => ({ id: 'm' + i, date: '2026-08-0' + (i % 9 + 1), home: 'X', away: 'Y', hs: '1', as: '0' })) }); o['yagobi.diary.' + id] = JSON.stringify({ list: [{ t: 'kept ' + id }] }); return o; };
    const recs = { [RAW]: it(RAW, 30), [SPLIT]: it(SPLIT, 5) }, idx = {};
    const rq = indexedDB.open('yagobi-park', 1); rq.onupgradeneeded = () => rq.result.createObjectStore('save');
    rq.onsuccess = () => { const tx = rq.result.transaction('save', 'readwrite'), st = tx.objectStore('save');
      for (const id in recs) { st.put({ v: 1, id, items: recs[id], at: Date.now(), n: Object.keys(recs[id]).length }, id); idx[id] = { at: Date.now(), n: 2, kb: 4, name: id.split('|')[0] }; }
      tx.oncomplete = () => { localStorage.setItem('yagobi.park.idx', JSON.stringify(idx)); rq.result.close(); res(); }; };
  }), [RAW, SPLIT]);
  ctl({ career: RAW, club: '노리치 시티', gdate: '2026-08-20', season: '2026/27', bump: 5 });
  await pg.goto('http://127.0.0.1:' + PORT + '/');
  let r = null;
  for (let i = 0; i < 30; i++) { await sleep(1000); r = await pg.evaluate(SPLIT => { const d = window.YG && YG.state && YG.state.data; const m = JSON.parse(localStorage.getItem('yagobi.matches.' + SPLIT) || 'null'); return { id: d && d.career, n: m && m.list ? m.list.length : 0, parked: Object.keys(JSON.parse(localStorage.getItem('yagobi.park.idx') || '{}')) }; }, SPLIT).catch(() => null); if (r && r.id && r.n >= 5 && i > 3) break; }
  try { console.log(fs.readFileSync(path.join(RUN, 'applog.txt'), 'utf8').split('\n').filter(l => /park|창고|csplit|cid/.test(l)).slice(-8).join('\n').slice(0, 1500)); } catch (e) { }
  await b.close(); srv.kill();
  const ok = r && r.id === SPLIT && r.n >= 5;
  console.log((ok ? '✅' : '❌') + ' 다른 클럽 새 커리어가 창고에서 돌아옴: id=' + (r && r.id) + ' · 경기 기록 ' + (r && r.n) + '/5 · 창고에 남은 것 ' + JSON.stringify(r && r.parked));
  process.exit(ok ? 0 : 1);
})().catch(e => { console.error(e); process.exit(2); });
