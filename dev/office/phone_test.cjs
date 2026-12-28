// 감독 휴대폰 검사 (FM 모의 서버만, dotnet 없이): 경기 중에도 메시지가 보이고, 경기 자료가 와도 다시 계산하지 않는다.
// usage: node dev/office/phone_test.cjs <live dir> [port] → exit 0 = all pass
const { chromium } = require('playwright'); const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const LIVE = path.resolve(process.argv[2]), PORT = +(process.argv[3] || 27511), RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'phone-')), BASE = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../livetest/live_v52.json'), 'utf8'));
const sleep = ms => new Promise(r => setTimeout(r, ms)); let bad = 0; const ok = (id, c, t) => { if (!c) bad++; console.log((c ? '✅ ' : '❌ ') + id + ' · ' + t); };
const mode = m => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: m, t0: Date.now() / 1000, speed: 30, start: 3, club: BASE.club, career: 'phone', gdate: '2028-10-24' }));
const box = (state, items) => fs.writeFileSync(path.join(RUN, 'inbox.json'), JSON.stringify({ state, date: '2028-10-24', at: Date.now(), tasks: true, items }));
const MAIL = [{ id: 'a', title: '구단주 면담 요청', from: '구단주', body: '이번 시즌 목표', deadline: '2028-10-26', respond: true, must: true }, { id: 'b', title: '새 보고서', from: '수석 스카우트', body: '3건' }, { id: 'c', title: '읽은 보고서', from: '수석 코치', body: '긴 글 '.repeat(200), read: true }];
(async () => {
  mode('live'); box('ok', MAIL); const srv = cp.spawn('python3', [path.resolve(__dirname, '../perf/mock/srv.py'), String(PORT), LIVE, RUN], { stdio: 'ignore' }); await sleep(1500); const b = await chromium.launch();
  const open = async () => { const p = await (await b.newContext({ viewport: { width: 1600, height: 900 } })).newPage(); p.errs = []; p.posts = 0; p.on('pageerror', e => p.errs.push(e.message)); p.on('request', r => { if (r.url().endsWith('/api/inbox') && r.method() === 'POST') p.posts++; });
    await p.addInitScript(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); }); await p.goto('http://127.0.0.1:' + PORT); await p.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.mods.rooms, null, { timeout: 30000 }); await sleep(800); await p.evaluate(() => document.querySelector('#phoneOn').click()); await p.waitForSelector('#ofPhone'); await sleep(1500); return p; };
  try {
    const p = await open(), t = () => p.innerText('#ofPhone'), T = await t();
    ok('P1', await p.evaluate(() => YG.matchOn()) && /구단주 면담 요청/.test(T) && /경기 전까지 온 메시지/.test(T), '경기 중에도 경기 전 메시지가 보인다');
    ok('P2', !(await p.$('#ofPhone [data-p="go"]')), '경기 중에는 쉬는 감독실로 보내는 단추가 없다');
    const same = await p.evaluate(async () => { const S = YG.mods.office._test.S, h = S.hold, d = YG.state.data; for (let i = 0; i < 40 && YG.state.data === d; i++) await new Promise(r => setTimeout(r, 250)); YG.mods.office.tick(YG.state.data); await new Promise(r => setTimeout(r, 200)); return [YG.state.data !== d, !!h && S.hold === h]; });
    ok('P3', same[1], '경기 자료가 와도 묶음을 다시 만들지 않는다 (새 자료 ' + same[0] + ')');
    await p.click('#ofPhone [data-v="staff"]'); await sleep(300); const F = await t(); ok('P4', /새 보고서/.test(F) && /…/.test(F), '대화를 열면 내용이 있고 긴 글은 … 로 끝난다'); await p.click('#ofPhone [data-p="back"]'); await sleep(300);
    ok('P5', p.posts === 0, '경기 중 FM 받은 편지함을 새로 읽지 않는다');
    ok('P6', !(await p.$('#ofPhone [data-v="staff"] em')), '연 대화의 안 읽은 수가 사라지고, FM 에서 읽은 것은 세지 않는다'); ok('P7', !p.errs.length, '오류 없음 ' + p.errs.join()); await p.close();
    mode('idle'); box('empty', []); const q = await open(); ok('P8', !/새 보고서|구단주 면담/.test(await q.innerText('#ofPhone')), '아직 못 읽은 편지함'); box('ok', MAIL);
    await q.waitForFunction(() => /구단주 면담 요청/.test(document.querySelector('#ofPhone').innerText), null, { timeout: 9000 }).then(() => ok('P9', true, '감독실이 아닌 방에서도 늦게 온 편지함이 저절로 들어온다'), () => ok('P9', false, '늦게 온 편지함'));
    ok('P10', !!(await q.$('#ofPhone [data-p="go"]')), '경기가 없을 때는 수신함 단추가 있다');
  } finally { await b.close(); srv.kill(); fs.rmSync(RUN, { recursive: true, force: true }); }
  console.log(bad ? bad + '개 실패' : '모두 통과'); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
