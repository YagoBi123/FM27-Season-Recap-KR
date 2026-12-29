// 저장공간 가득 시험 (full-storage-v1): localStorage 가 꽉 찬 채로 새 버전을 처음 켰을 때 기록이 그대로 남고, 자리가 나고, 다시 저장되는지.
//   node dev/perf/full_storage.cjs <port> <run dir> <seed.json>     실패하면 exit 1. gate.sh 가 마지막에 새 버전으로 돌린다 (15초쯤).
// 새 임시 프로필에 seed 를 넣고 남은 자리를 다른 커리어의 카드로 끝까지 채운 뒤 앱을 연다.
const { chromium } = require('playwright'); const fs = require('fs'), os = require('os'), path = require('path');
const [PORT, RUN, SEED] = process.argv.slice(2);
const BASE = 'http://127.0.0.1:' + PORT + '/', sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const prof = fs.mkdtempSync(path.join(os.tmpdir(), 'full-')), errs = [], bad = [];
  const ctx = await chromium.launchPersistentContext(prof, { viewport: { width: 1920, height: 1080 } });
  try {
    fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'live', t0: Date.now() / 1000, speed: 1, start: 20 }));
    const seed = JSON.parse(fs.readFileSync(SEED, 'utf8'));
    // 앱이 없는 쪽에서 채운다: 같은 주소의 버전 응답 (스크립트가 돌지 않는다)
    const fill = await ctx.newPage(); await fill.goto(BASE + 'api/version');
    const put = await fill.evaluate(seed => {
      let lost = 0; for (const k in seed) try { localStorage.setItem(k, seed[k]); } catch (e) { lost++; }
      localStorage.setItem('yagobi.whatsnew', '99.9.9'); localStorage.setItem('yagobi.v6.tour', '1');
      const pad = {}; let i = 0;
      for (let size = 200000; size >= 200; size = Math.floor(size / 2)) for (;;) {
        const k = 'yagobi.cards.Pad' + i + '|2025-07-01', v = JSON.stringify({ list: [{ id: 1, n: 'pad', extra: 'x'.repeat(size) }] });
        try { localStorage.setItem(k, v); pad[k] = v.length; i++; } catch (e) { break; }
      }
      let full = false; try { localStorage.setItem('__probe', 'x'.repeat(5000)); localStorage.removeItem('__probe'); } catch (e) { full = true; }
      return { lost, full, pad };
    }, seed);
    if (put.lost || !put.full) throw Error('채우기 실패: 못 넣은 것 ' + put.lost + ', 가득 참 ' + put.full);
    await fill.close();
    const pg = await ctx.newPage();
    pg.on('pageerror', e => errs.push(String(e.message).slice(0, 160)));
    await pg.goto(BASE); await sleep(12000);
    const r = await pg.evaluate(async want => {
      const read = async k => { const s = localStorage.getItem(k); return s != null ? s : window.YG && YG.records ? YG.records.read(k) : null; };
      const lost = []; for (const k in want) { const s = await read(k); if (s == null || s.length < want[k]) lost.push(k); }
      let room = true; try { localStorage.setItem('__probe', 'x'.repeat(300000)); localStorage.removeItem('__probe'); } catch (e) { room = false; }
      let kb = 0; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); kb += (k.length + localStorage.getItem(k).length) * 2 / 1024; }
      return { lost, room, kb: Math.round(kb) };
    }, put.pad);
    // 경기 기록: 넣은 경기 수보다 줄면 안 된다 (줄이 다시 쓰이면서 길이는 달라질 수 있다)
    for (const k of Object.keys(seed).filter(k => k.startsWith('yagobi.matches.'))) {
      const want = (JSON.parse(seed[k]).list || []).length;
      const got = await pg.evaluate(async k => { const s = localStorage.getItem(k) ?? (window.YG && YG.records ? await YG.records.read(k) : null); return s ? (JSON.parse(s).list || []).length : -1; }, k);
      if (got < want) bad.push('경기 기록이 줄었음: ' + want + ' → ' + got);
    }
    if (r.lost.length) bad.push('사라진 기록 ' + r.lost.length + '개: ' + r.lost.slice(0, 2).join(', '));
    if (!r.room) bad.push('연 뒤에도 300 KB를 저장할 자리가 없음');
    if (errs.length) bad.push('페이지 오류 ' + errs.length + '개: ' + errs[0]);
    console.log((bad.length ? '❌ ' + bad.join(' · ') : '✅ 채운 기록 ' + Object.keys(put.pad).length + '개와 경기 기록이 모두 남음') + ' · 연 뒤 localStorage ' + r.kb + ' KB');
  } finally { await ctx.close(); fs.rmSync(prof, { recursive: true, force: true }); }
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.log('❌ 시험이 끝나지 않음: ' + e.message.slice(0, 200)); process.exit(1); });
