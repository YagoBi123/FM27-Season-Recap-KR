// 방 6개 다 돌아보기 (12-14 밤 "야고비 기능들 확인"): every room → every tab / sub chip → open, not blank, no errors,
// then press the harmless buttons inside the tab (tabs, filters, folds, sort, pickers) and watch for errors / a blank screen.
// Buttons that buy, delete, reset, save, send, apply, install or leave the app are never pressed here.
const { sleep } = require('./lib');
const UNSAFE = /삭제|지우|초기화|리셋|reset|환불|팔기|판매|구매|사기|살래|사요|걸기|걸게|베팅|내보내|다운|저장|백업|복원|불러오|업데이트|설치|신고|보내|적용|FM에|에펨에|복사|공유|가져오|파일|열기 ↗|새 창|인쇄|print|키 입력|API|로그|모두 닫기|끄기|켜기|교체|되돌|취소|확인 후/i;
async function tabs(h) { return h.pg.evaluate(() => [...new Set([...document.querySelectorAll('[data-v6tab]')].filter(e => e.offsetParent).map(e => e.dataset.v6tab))]); }
async function view(h) { return h.pg.evaluate(() => { const v = [...document.querySelectorAll('#main > section, #main > div, [id^="view-"]')].filter(e => e.offsetParent && e.getBoundingClientRect().height > 40); const t = v.map(e => e.innerText).join(' ').replace(/\s+/g, ' '); return { id: v.map(e => e.id).filter(Boolean).join(','), len: t.length, txt: t.slice(0, 80) }; }); }
async function poke(h, key, max) {
  // press up to max harmless buttons inside the visible view; returns [label, error] pairs
  const out = []; let pressed = 0;
  for (let i = 0; i < max; i++) {
    const tgt = await h.pg.evaluate(({ i, re }) => {
      const R = new RegExp(re, 'i');
      const L = [...document.querySelectorAll('#main button, #main [role=tab], #main summary, #main [data-tab], #main [data-sort], #main [data-f], #main .chip')].filter(e => { const r = e.getBoundingClientRect(); return e.offsetParent && r.width > 4 && r.height > 4 && !e.disabled && !e.closest('[data-v6tab]') && !e.hasAttribute('data-v6tab') && !e.closest('a[href^="http"]') && !R.test((e.innerText || '') + ' ' + (e.title || '') + ' ' + (e.getAttribute('aria-label') || '')) && ![...e.attributes].some(a => /buy|del|reset|sell|bet|apply|send|save|pay|refund|ach-cl|import|export/i.test(a.name)); });
      const e = L[i]; if (!e) return null; e.setAttribute('data-poke', '1'); return (e.innerText || e.title || e.className || '').replace(/\s+/g, ' ').slice(0, 30);
    }, { i, re: UNSAFE.source });
    if (tgt == null) break;
    const n = h.errs.length;
    try { await h.pg.click('[data-poke="1"]', { timeout: 1500 }); } catch (e) { }
    await h.pg.evaluate(() => { const e = document.querySelector('[data-poke]'); if (e) e.removeAttribute('data-poke'); });
    await sleep(250); pressed++;
    // a popup that opened → close it with Escape so the next press hits the tab again
    await h.pg.keyboard.press('Escape'); await sleep(80);
    if (h.errs.length > n) out.push([tgt, h.errs.slice(n).join(' | ').slice(0, 200)]);
    const cur = await h.pg.evaluate(() => { const b = document.querySelector('[data-v6tab].on'); return b && b.dataset.v6tab; });
    if (cur !== key) await h.pg.evaluate(k => { const b = document.querySelector('[data-v6tab="' + k + '"]'); if (b) b.click(); }, key), await sleep(300);
  }
  return { out, pressed };
}
function walk(id, title, setup, opt) {
  opt = opt || {};
  return { fam: '방 6개', name: title, async run(h) {
    await h.open(opt.open); if (setup) await setup(h);
    const rooms = await h.pg.evaluate(() => [...document.querySelectorAll('[data-v6room]')].map(e => e.dataset.v6room));
    h.ok(id + '-0', '방 버튼 6개 이상 보임 (7.0 = 7개)', rooms.length >= 6, rooms.join(','));
    let nTab = 0, nPress = 0; const blank = [], terr = [], perr = [].filter(s => FULL || /세이브 안 불러온|작은 창/.test(s.name));
    for (const r of rooms) {
      await h.pg.evaluate(r => document.querySelector('[data-v6room="' + r + '"]').click(), r); await sleep(600);
      const seen = new Set(); let q = await tabs(h);
      while (q.length) {
        const k = q.shift(); if (seen.has(k)) continue; seen.add(k);
        const n = h.errs.length;
        const okc = await h.pg.evaluate(k => { const b = document.querySelector('[data-v6tab="' + k + '"]'); if (!b) return false; b.click(); return true; }, k); if (!okc) continue;
        await sleep(700); nTab++; h.harvest();
        const v = await view(h); if (v.len < 15) blank.push(r + '›' + k + ' (' + v.len + '자)');
        if (h.errs.length > n) terr.push(r + '›' + k + ': ' + h.errs.slice(n).join(' | ').slice(0, 160));
        if (!opt.nopoke) { const P = await poke(h, k, opt.max || 14); nPress += P.pressed; P.out.forEach(x => perr.push(r + '›' + k + ' [' + x[0] + '] ' + x[1])); h.harvest(); }
        (await tabs(h)).forEach(t => { if (!seen.has(t)) q.push(t); });
      }
    }
    h.ok(id + '-1', '모든 탭이 열리고 빈 화면 없음 (' + nTab + '개 탭)', blank.length === 0, blank.join(' · '));
    h.ok(id + '-2', '탭 열 때 오류 없음', terr.length === 0, terr.slice(0, 4).join(' ‖ '));
    if (!opt.nopoke) h.ok(id + '-3', '탭 안 버튼 ' + nPress + '개 눌러도 오류 없음', perr.length === 0, perr.slice(0, 4).join(' ‖ '));
    h.errs = []; h.noErr(id + '-4', '끝까지 오류 없음');
  } };
}
// R01–R03 press hundreds of buttons (~25 min) → only with CASES_ROOMS=1; the gate runs the quick R04/R05 walks.
const FULL = process.env.CASES_ROOMS === '1';
module.exports = [
  walk('R01', '평소 (시즌 중, 경기 없는 날) 방 6개 × 탭 전부 + 버튼', null),
  walk('R02', '경기 중 방 6개 × 탭 전부', async h => { h.ctl({ mode: 'live', t0: Date.now() / 1000, speed: 0.5, start: 30 }); await sleep(4000); }, { max: 8 }),
  walk('R03', '시즌 끝난 날 방 6개 × 탭 전부', async h => { h.ctl({ mode: 'idle', gdate: '2028-05-20', patch: { seasonComplete: true } }); await sleep(5000); }, { max: 6 }),
  walk('R04', '세이브 안 불러온 상태 (FM 메인 메뉴) 방 6개', async h => { h.ctl({ mode: 'idle', patch: { career: '', club: '', squad: [], table: [], recent: [], next: [], status: null } }); await sleep(5000); }, { nopoke: true }),
  walk('R05', '작은 창 (1280×720) 방 6개 × 탭 전부', null, { nopoke: true, open: { viewport: { width: 1280, height: 720 } } }),
].filter(s => FULL || /세이브 안 불러온|작은 창/.test(s.name));
