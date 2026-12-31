// chat-swap-v1 (jacob 12-11 '3d하이라이트에 채팅 켜놓은사람은 다른정보로 바꿀수있게' · '순위표같은거', picked ①②③ + 채팅):
// the 매치센터 desk's left column = 순위표 · 다른 경기 · 비서 · 채팅 tabs; automatic pick follows the FM overlay chat.
// usage: node cs_test.js <live dir> [port] [shot dir]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27491), SHOT = process.argv[4] || '';
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'cs-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms)); const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
const U = 'http://127.0.0.1:' + PORT;
(async () => {
  fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 0.5, start: 1, date: '2027-10-20', others: 1, more: 1, bench: 1, patch:{division:'프리미어 리그'} }));
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch(U + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const errs = [];
  const ctx = await b.newContext({ viewport: { width: 1920, height: 1080 } }); const pg = await ctx.newPage(); pg.on('pageerror', e => errs.push(String(e)));
  await pg.goto(U + '/api/version'); await pg.evaluate(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); // The cast layout owns a different right column. Choose the normal desk.
    localStorage.setItem('yagobi.v6.mclay2','');
    localStorage.setItem('yagobi.install7','old');
    localStorage.setItem('yagobi.v6.tour', '1'); });
  await pg.goto(U + '/'); await sleep(4000);
  await pg.evaluate(() => { const g = document.querySelector('[data-go="game"]'); if (g) g.click(); });
  try { await pg.waitForSelector('.mtc-desk .dk-d', { timeout: 30000 }); } catch (e) { }
  await sleep(6000);
  const st = () => pg.evaluate(() => { const c = document.querySelector('.mtc-desk .dk-d'); if (!c) return { none: 1 }; const on = c.querySelector('.dk-ltab button.on'); return { tabs: [].map.call(c.querySelectorAll('.dk-ltab button'), x => x.firstChild ? x.firstChild.textContent : ''), on: on ? on.getAttribute('data-lcol2') : '', tbl: !c.querySelector('.dk-oth') && !!c.querySelector('.dk-tbl:not(.dk-colog)'), oth: !!c.querySelector('.dk-oth'), co: !!c.querySelector('.dk-colog'), chat: !!c.querySelector('[data-fc]'), coN: c.querySelectorAll('.dk-co').length }; });
  let s = await st();
  ok('A1', !s.none && s.on === 'table' && s.tbl && !s.chat, '경기 화면 위 채팅 켜짐(기본) → 순위표 ' + JSON.stringify(s));
  ok('A2', s.tabs && s.tabs.indexOf('비서') >= 0 && s.tabs.indexOf('채팅') >= 0, '탭: ' + (s.tabs || []).join(' · '));
  if (SHOT) await pg.screenshot({ path: path.join(SHOT, 'cs-table.png') });
  const click = async k => { await pg.evaluate(k => { const x = document.querySelector('.mtc-desk .dk-d [data-lcol2="' + k + '"]'); if (x) x.click(); }, k); await sleep(1500); return st(); };
  // co-quiet-v1 (jacob 12-11 '비서 말할 때마다 오른쪽 밑에 팝업 올라오자마자 없어진다'): on the live desk no 비서 pop-up, the 비서 tab counts instead
  await pg.evaluate(() => { window.__coT = 0; new MutationObserver(ms => ms.forEach(m => [].forEach.call(m.addedNodes, n => { if (n.classList && n.classList.contains('co-toast')) window.__coT++; }))).observe(document.body, { childList: true, subtree: true }); });
  await sleep(14000); const Q = await pg.evaluate(() => { const t = document.querySelector('.mtc-desk .dk-d [data-lcol2="co"] .dk-new'); return { toasts: window.__coT, badge: t ? +t.textContent : 0, log: (JSON.parse(sessionStorage.getItem('yagobi.colog') || '{}').l || []).length }; });
  ok('Q1', Q.toasts === 0 && Q.badge >= 1, '매치센터에선 비서 팝업 없음, 비서 탭에 새 말 수 ' + JSON.stringify(Q));
  if (SHOT) await pg.screenshot({ path: path.join(SHOT, 'cs-badge.png') });
  s = await click('co'); ok('B1', s.on === 'co' && s.co && !s.chat && !(await pg.evaluate(() => !!document.querySelector('.mtc-desk .dk-d [data-lcol2="co"] .dk-new'))), '비서 탭 ' + JSON.stringify(s));
  await sleep(12000); s = await st(); ok('B2', s.coN >= 1, '비서 말이 쌓임: ' + s.coN + '줄');
  if (SHOT) await pg.screenshot({ path: path.join(SHOT, 'cs-co.png') });
  if ((s.tabs || []).indexOf('다른 경기') >= 0) { s = await click('other'); ok('C1', s.on === 'other' && s.oth, '다른 경기 탭 ' + JSON.stringify(s)); if (SHOT) await pg.screenshot({ path: path.join(SHOT, 'cs-other.png') }); } else ok('C1', true, '다른 경기 없음(목업) → 탭 숨김');
  s = await click('chat'); ok('D1', s.on === 'chat' && s.chat, '채팅 탭 ' + JSON.stringify(s));
  await pg.reload(); await sleep(4000); await pg.evaluate(() => { const g = document.querySelector('[data-go="game"]'); if (g) g.click(); }); await sleep(5000); s = await st();
  ok('D2', s.on === 'chat', '고른 탭 기억 ' + s.on);
  await pg.evaluate(() => { localStorage.removeItem('yagobi.v6.lcol2'); const f = JSON.parse(localStorage.getItem('yagobi.fanchat') || '{}'); f.ov = false; localStorage.setItem('yagobi.fanchat', JSON.stringify(f)); });
  await pg.evaluate(() => { const g = document.querySelector('[data-go="game"]'); if (g) g.click(); }); await sleep(2500); s = await st();
  ok('E1', s.on === 'chat' && s.chat, '경기 화면 위 채팅 끔 + 고른 것 없음 → 채팅 ' + JSON.stringify(s));
  ok('E0', !errs.length, '페이지 오류 없음 ' + errs.slice(0, 3).join(' | '));
  rows.forEach(r => console.log((r[1] ? '✅ ' : '❌ ') + r[0] + ' ' + r[2])); console.log(rows.every(r => r[1]) ? 'OK ' + rows.length : 'FAIL');
  await b.close(); srv.kill();
})();
