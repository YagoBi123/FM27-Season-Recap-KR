// 방 지도 (rooms-map-v1): 탭마다 이름과 자리가 하나, 옛 주소는 새 자리로, 찾기는 옛 이름으로도.
// usage: node roomsmap_test.js <live dir> [port] → exit 0 = all pass
const { chromium } = require('playwright'); const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const LIVE = path.resolve(process.argv[2]), PORT = +(process.argv[3] || 27311), U = 'http://127.0.0.1:' + PORT;
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'roomsmap-')), SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const BASE = JSON.parse(fs.readFileSync(require('./r12_fixtures.cjs').file('v52'), 'utf8'));
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', t0: Date.now() / 1000, speed: 5, start: 5, club: BASE.club }));
const sleep = ms => new Promise(r => setTimeout(r, ms)); let bad = 0; const ok = (id, c, t) => { if (!c) bad++; console.log((c ? '✅ ' : '❌ ') + id + ' · ' + t); };
const OLD = { trophy: 'trophy@room', 'trophy@cmp': 'trophy@year', 'trophy@gone': 'trophy@legend', 'trophy@wall': 'ach', pledge: 'ach', yach: 'ach', desk: 'desk@check', 'squad@list': 'squad@list', stand: 'story', 'desk@value': 'desk@alert', xfer: 'scout', 'trophy@stat2': 'trophy@legend', 'trophy@chron': 'mcard', 'trophy@book': 'mcard', 'trophy@lives': 'mcard' };
const FIND = { '여름 계획': '보강 계획', '시즌 리캡': '시즌 결산', '클럽 위키': '구단 위키', '스쿼드 플랜': '뎁스 · 나이', '감독 인생': '감독 커리어', '이적 일기': '스카우팅', '가판대': '신문', '통산 순위': '레전드관', '팔 선수': '계약 · 주급' };
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { env: {...process.env, MOCK_LIVE: require('./r12_fixtures.cjs').file('v52')}, windowsHide:true, stdio: 'ignore' }); await sleep(1500); const b = await chromium.launch();
  try {
    const p = await b.newPage({ viewport: { width: 1600, height: 900 } }), er = []; p.on('pageerror', e => er.push(e.message));
    await p.addInitScript(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); });
    await p.goto(U); await p.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.mods.rooms, null, { timeout: 20000 });
    const keys = await p.evaluate(() => YG.mods.rooms.ROOMS.flatMap(YG.mods.rooms.flat).map(t => t[0]).filter(k => k !== 'shop' && k !== '@report' && k !== 'recap'));
    const go = async k => { await p.evaluate(k => YG.navGo(k), k); await sleep(250); return p.evaluate(() => YG.mods.rooms.curKey()); };
    const miss = []; for (const k of new Set(keys)) { const c = await go(k); if (c !== k) miss.push(k + '→' + c); }
    ok('tabs', !miss.length, new Set(keys).size + '개 탭이 자기 자리에서 켜짐 ' + miss.join(', '));
    const old = []; for (const k in OLD) { const c = await go(k); if (c !== OLD[k]) old.push(k + '→' + c); }
    ok('old', !old.length, '옛 주소 ' + Object.keys(OLD).length + '개 ' + old.join(', '));
    await p.evaluate(() => document.querySelector('#yfBtn').click()); await sleep(900);
    const f = []; for (const q in FIND) { await p.keyboard.press('Control+A'); await p.keyboard.type(q); await sleep(700); if (!(await p.evaluate(t => [...document.querySelectorAll('[class*="yf-"]')].some(e => e.offsetWidth && e.innerText.replace(/\s+/g, ' ').includes('▦ ' + t + ' ')), FIND[q]))) f.push(q); }
    ok('find', !f.length, '옛 이름으로 찾기 ' + f.join(', '));
    ok('errors', !er.length, er.slice(0, 3).join(' | '));
  } finally { await b.close(); srv.kill(); fs.rmSync(RUN, { recursive: true, force: true }); }
  process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
