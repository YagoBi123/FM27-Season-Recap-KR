// FM 위 모양 A + C (ov-look-v1, jacob 12-12 'A + C 둘 다'): A 또렷하게 (기본) · C 작게 + 순간 카드
// usage: node ovl_test.js <live dir> [port]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27431);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'ovl-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms)); const rows = []; const ok = (id, c, m) => rows.push([id, !!c, m]); const U = 'http://127.0.0.1:' + PORT;
(async () => {
  fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 8, start: 64, date: '2029-04-21', opp: '옥스포드' }));
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore', env: Object.assign({}, process.env, { MOCK_LIVE: path.resolve(__dirname, '../../livetest/live_desk8_bfd.json') }) });
  for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(), errs = [];
  const run = async (ov, fn) => {   // one context = one shared localStorage: main page writes the chat feed, overlay pages read it
    const ctx = await b.newContext({ viewport: { width: 1600, height: 900 }, screen: { width: 1920, height: 1080 } });
    await ctx.addInitScript(o => { if (!sessionStorage.getItem('ovli')) { sessionStorage.setItem('ovli', '1'); localStorage.setItem('yagobi.overlay', JSON.stringify(o)); } }, ov);
    const main = await ctx.newPage(); main.on('pageerror', e => errs.push('main ' + e)); await main.goto(U + '/');
    await main.waitForFunction(() => { try { const f = JSON.parse(localStorage.getItem('yagobi.fcfeed') || 'null'); return f && (f.rows || []).length >= 4; } catch (e) { return false; } }, null, { timeout: 60000 }).catch(() => { });
    const pg = async q => { const p = await ctx.newPage(); p.on('pageerror', e => errs.push(q + ' ' + e)); await p.goto(U + q); await sleep(6000); return p; };
    const r = await fn(pg, main); await ctx.close(); return r;
  };
  const A = await run({ when: 'match', on: true }, async pg => { const p = await pg('/?overlay=1'); await p.waitForSelector('.ov-fan .fc-m', { timeout: 20000 }).catch(() => { });
    return p.evaluate(() => { const ms = [...document.querySelectorAll('.ov-fan .ovf-rl .fc-m')], cols = new Set(ms.map(x => { const n = x.querySelector('.fc-n:not([class*="st-"])'); return n ? n.getAttribute('style') : ''; }).filter(Boolean)), rc = document.querySelector('.ov-fan .ovf-race');
      return { cls: document.documentElement.className, n: ms.length, cols: [...cols], fs: ms[0] ? parseFloat(getComputedStyle(ms[0]).fontSize) : 0, race: rc ? rc.textContent : '', hd: !!document.querySelector('.ov-fan .ovf-h') && getComputedStyle(document.querySelector('.ov-fan .ovf-h')).display }; }); });
  ok('A1', /\bovl-a\b/.test(A.cls) && A.n >= 5 && A.fs >= 16, 'A 기본: 채팅 ' + A.n + '줄, 글씨 ' + A.fs + 'px');
  ok('A2', A.cols.length >= 1 && A.cols.every(s => /--nc:#(ffd27a|9fd3ff|ff9d8f)/.test(s)), '닉네임 색은 세 가지뿐: ' + A.cols.join(' '));
  ok('A3', /이대로면 \d+위/.test(A.race) && A.hd !== 'none', '채팅 머리에 리그 "이대로면 N위": ' + A.race);
  const C = await run({ when: 'match', on: true, look: 'c' }, async (pg, main) => { const p = await pg('/?overlay=1'), n = await pg('/?overlay=1&note=1');
    await n.waitForSelector('#ovRoot .ovc-pill', { timeout: 20000 }).catch(() => { });
    const chat = await p.evaluate(() => { const f = document.querySelector('.ov-fan'), h = f && f.querySelector('.ovf-h'); return { cls: document.documentElement.className, n: f ? f.querySelectorAll('.ovf-rl .fc-m').length : -1, hd: h ? getComputedStyle(h).display : 'none', coach: document.querySelectorAll('#ovChat .ov-coach, .ov-fan .ovf-pin').length, h: document.getElementById('ovRoot').offsetHeight }; });
    const pill = await n.evaluate(() => { const e = document.querySelector('#ovRoot .ovc-pill'); return e ? { t: e.textContent, w: e.getBoundingClientRect().width, sw: e.scrollWidth } : null; });
    const d0 = await (await fetch(U + '/api/live')).json(), m0 = d0.liveMatch.match, id = [m0.date || '', m0.home || '', m0.away || ''].join('|');
    await n.evaluate(id => localStorage.setItem('yagobi.cofeed', JSON.stringify({ id, src: 't', seq: 's' + Date.now(), at: Date.now(), ev: { k: 'tip', text: 'Neufville 오늘 발이 가벼워요. 왼쪽으로 더 몰아줘도 좋아요.', when: '70:05' } })), id);
    await n.waitForSelector('#ovRoot .ovc-mo', { timeout: 6000 }).catch(() => { });
    const mo = await n.evaluate(() => { const e = document.querySelector('#ovRoot .ovc-mo'); return e ? e.textContent : ''; });
    const chat2 = await p.evaluate(() => document.querySelectorAll('#ovChat .ov-coach, .ov-fan .ovf-pin, .ov-fan .ovf-capln').length);
    await sleep(9500); const back = await n.evaluate(() => ({ mo: !!document.querySelector('#ovRoot .ovc-mo'), pill: !!document.querySelector('#ovRoot .ovc-pill') }));
    return { chat, pill, mo, chat2, back }; });
  ok('C1', /\bovl-c\b/.test(C.chat.cls) && C.chat.n > 0 && C.chat.n <= 2 && C.chat.hd === 'none' && C.chat.h <= 110, 'C: 채팅은 머리 없이 ' + C.chat.n + '줄, 창 높이 ' + C.chat.h + 'px');
  ok('C2', C.pill && /\d+'/.test(C.pill.t) && /xG/.test(C.pill.t) && C.pill.sw <= C.pill.w + 1, 'C: 위쪽 창은 작은 한 줄 (안 잘림): ' + (C.pill && C.pill.t));
  ok('C3', /Neufville/.test(C.mo) && C.chat.coach === 0 && C.chat2 === 0, 'C: 비서 새 한마디는 위쪽 카드로만 (채팅 창엔 없음): ' + C.mo.slice(0, 40));
  ok('C4', !C.back.mo && C.back.pill, 'C: 8초 뒤 카드가 들어가고 다시 한 줄');
  const K = await run({ when: 'match', on: true, look: 'c', cap: true, capStyle: 'c' }, async pg => { const n = await pg('/?overlay=1&note=1'); await n.waitForSelector('#ovRoot .ovc-pill', { timeout: 20000 }).catch(() => { });
    const d0 = await (await fetch(U + '/api/live')).json(), m0 = d0.liveMatch.match, id = [m0.date || '', m0.home || '', m0.away || ''].join('|');
    await n.evaluate(id => localStorage.setItem('yagobi.cofeed', JSON.stringify({ id, src: 't', seq: 'k' + Date.now(), at: Date.now(), ev: { k: 'tip', text: '말풍선 자막 창이 따로 있어요.', when: '71:00' } })), id); await sleep(3000);
    return n.evaluate(() => !!document.querySelector('#ovRoot .ovc-mo')); });
  ok('C5', !K, 'C + 비서 자막 창(오른쪽 위 카드)을 따로 쓰면 위쪽 카드는 안 겹쳐 나옴');
  const S = await run({}, async (pg, main) => { const r = await main.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)); await w(3000); YG.openSettings('match'); await w(1200); const bs = [...document.querySelectorAll('[data-stov="look"]')]; const c = bs.find(x => x.getAttribute('data-v') === 'c'); if (c) c.click(); await w(200); return { n: bs.length, txt: bs.map(x => x.textContent).join('|'), saved: (JSON.parse(localStorage.getItem('yagobi.overlay') || '{}')).look }; }); return r; });
  ok('S1', S.n === 2 && S.saved === 'c', '설정 › 경기 중 › FM 위 모양 두 칸 (' + S.txt + ') · 누르면 저장: ' + S.saved);

  // Fable 검수 고침: 카드 동안 다시 그리지 않음 · 자막 끔 · 위쪽 창 끔 · 밝은 세트 순위 칩
  const R = await run({ when: 'match', on: true, look: 'c' }, async pg => { const n = await pg('/?overlay=1&note=1'); await n.waitForSelector('#ovRoot .ovc-pill', { timeout: 20000 }).catch(() => { });
    const d0 = await (await fetch(U + '/api/live')).json(), m0 = d0.liveMatch.match, id = [m0.date || '', m0.home || '', m0.away || ''].join('|');
    await n.evaluate(() => { window.__mut = 0; new MutationObserver(() => window.__mut++).observe(document.getElementById('ovRoot'), { childList: true }); });
    await n.evaluate(id => localStorage.setItem('yagobi.cofeed', JSON.stringify({ id, src: 't', seq: 'r' + Date.now(), at: Date.now(), ev: { k: 'tip', text: '카드 동안 다시 그리기 점검이에요.', when: '70:00' } })), id); await sleep(7000);
    return n.evaluate(() => window.__mut); });
  ok('F1', R <= 3, 'C 카드가 떠 있는 7초 동안 위쪽 창을 ' + R + '번만 다시 그림');
  const F2 = await run({ when: 'match', on: true, look: 'c', cap: false }, async pg => { const n = await pg('/?overlay=1&note=1'); await n.waitForSelector('#ovRoot .ovc-pill', { timeout: 20000 }).catch(() => { });
    const d0 = await (await fetch(U + '/api/live')).json(), m0 = d0.liveMatch.match, id = [m0.date || '', m0.home || '', m0.away || ''].join('|');
    await n.evaluate(id => localStorage.setItem('yagobi.cofeed', JSON.stringify({ id, src: 't', seq: 'f' + Date.now(), at: Date.now(), ev: { k: 'tip', text: '자막을 끈 사람에겐 안 보여요.', when: '70:00' } })), id); await sleep(3000);
    return n.evaluate(() => !!document.querySelector('#ovRoot .ovc-mo')); });
  ok('F2', !F2, '비서 자막을 직접 끄면 C에서도 카드가 안 나옴');
  const F3 = await run({ when: 'match', on: true, look: 'c', cap: true, capStyle: 'pin', gslive: false }, async pg => { const p = await pg('/?overlay=1'); await sleep(4000);
    return p.evaluate(() => { const f = document.querySelector('.ov-fan'), rs = f && f.querySelector('.ovf-rows'); return { n: f ? f.querySelectorAll('.ovf-rl .fc-m').length : -1, rh: rs ? rs.offsetHeight : 0, fh: f ? f.offsetHeight : 0, sh: f ? f.scrollHeight : 0 }; }); });
  ok('F3', F3.n > 0 && F3.rh >= 50 && F3.sh <= F3.fh + 2, 'C + 위쪽 정보창 끔: 비서는 채팅으로 돌아오고 채팅 줄도 보임, 상자 안 잘림 ' + JSON.stringify(F3));
  const F4 = await run({ when: 'match', on: true }, async (pg, main) => { await main.evaluate(() => localStorage.setItem('yagobi.ovset', 'paper')); const p = await pg('/?overlay=1'); await p.waitForSelector('.ov-fan .ovf-race .rk', { timeout: 15000 }).catch(() => { });
    return p.evaluate(() => { const e = document.querySelector('.ov-fan .ovf-race .rk'); return e ? getComputedStyle(e).color : ''; }); });
  ok('F4', F4 === 'rgb(255, 209, 102)', '밝은 세트(종이)에서도 순위 숫자는 금색: ' + F4);

  const F5 = await run({ when: 'match', on: true }, async pg => { const p = await pg('/?overlay=1'); await sleep(1500);
    return p.evaluate(() => { const rl = document.querySelector('.ov-fan .ovf-rl'); if (!rl) return ''; const d = document.createElement('div'); d.className = 'fc-m'; d.innerHTML = '<b class="fc-n st-mgr">매니저</b> <span class="fc-t">x</span>'; rl.appendChild(d); return getComputedStyle(d.querySelector('.fc-n')).color; }); });
  ok('F5', F5 && F5 !== 'rgb(201, 209, 221)', 'A: 매니저 · BJ 닉네임은 자기 색 그대로: ' + F5);
  ok('E0', !errs.length, '페이지 오류 없음 ' + errs.slice(0, 3).join(' / '));
  rows.forEach(r => console.log((r[1] ? '✅ ' : '❌ ') + r[0] + ' · ' + r[2])); console.log(rows.filter(r => r[1]).length + '/' + rows.length);
  await b.close(); srv.kill(); process.exit(rows.every(r => r[1]) ? 0 : 1);
})();
