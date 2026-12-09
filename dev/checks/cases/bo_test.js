// 이적시장 › 스쿼드 보강판 › 지금 시즌 · 보강 (bo-now-v1, GPT 개선안 + Fable 12-09) 경우의 수. usage: node bo_test.js <live dir> [port] → exit 0 = all pass.
// Same rows as 스쿼드 진단 (dkCheck), no overflow / <12px text / overlapping cards at 1280/1600/1920, 가정 add·sell·undo (max 2, store),
// 두 자리 결장 fold, odd shapes (3-back, 5-back, 9 men, one GK), never drawn during a live match, next-season tab still works.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27268);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'bo-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', gdate: '2027-10-20', season: '2027/28', patch: { seasonComplete: false } }));
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const errs = [];
  for (const W of [1280, 1600, 1920]) {
    const pg = await b.newPage({ viewport: { width: W, height: 1000 } }); pg.on('pageerror', e => errs.push(W + ' ' + String(e)));
    await pg.goto('http://127.0.0.1:' + PORT + '/api/version');
    await pg.evaluate(() => { localStorage.clear(); localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.v6', '1'); });
    await pg.goto('http://127.0.0.1:' + PORT + '/');
    let ready = false; for (let i = 0; i < 40 && !ready; i++) { await sleep(500); ready = await pg.evaluate(() => !!(window.YG && YG.state && YG.state.data && YG.state.data.club)).catch(() => false); }
    ok('setup' + W, ready, 'data loaded');
    await pg.evaluate(() => { document.querySelectorAll('.celebrate,.modal').forEach(x => x.remove()); YG.state.data.seasonComplete = false; YG.navGo('nsp'); });
    for (let i = 0; i < 30; i++) { await sleep(300); if (await pg.evaluate(() => !!document.querySelector('#view-nsp .nw-main'))) break; }
    const probe = () => pg.evaluate(() => { const v = document.getElementById('view-nsp'), r = v.getBoundingClientRect();
      const over = [...v.querySelectorAll('*')].filter(x => { const q = x.getBoundingClientRect(); return q.width && q.right > r.right + 1; }).length;
      const tiny = [...v.querySelectorAll('*')].filter(x => x.childElementCount === 0 && x.textContent.trim() && x.offsetParent && parseFloat(getComputedStyle(x).fontSize) < 12).map(x => x.textContent.trim().slice(0, 15));
      const S = [...v.querySelectorAll('.ns-slot')], ov = []; for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) { const a = S[i].getBoundingClientRect(), c = S[j].getBoundingClientRect(); if (a.left < c.right - 2 && c.left < a.right - 2 && a.top < c.bottom - 2 && c.top < a.bottom - 2) ov.push(i + '/' + j); }
      return { over, tiny: tiny.slice(0, 5), slots: S.length, ov, tab: (v.querySelector('.ns-tabs .on') || {}).textContent || '', cands: v.querySelectorAll('[data-nwadd]').length, main: (v.querySelector('.nw-main') || {}).className || '' }; });
    const p0 = await probe(); if (process.env.BO_DBG) console.log(JSON.stringify(p0), await pg.evaluate(() => (document.getElementById("view-nsp")||{}).innerText.slice(0, 400)));
    ok('tab ' + W, /지금 시즌/.test(p0.tab), p0.tab);
    ok('layout ' + W, p0.slots === 11 && !p0.ov.length && !p0.over && !p0.tiny.length, JSON.stringify(p0));
    ok('bucket ' + W, W === 1280 ? /n1|n2/.test(p0.main) : W === 1920 ? /n3/.test(p0.main) : /n2|n3/.test(p0.main), p0.main);
    // same answer as 스쿼드 진단: every red/yellow spot of dkCheck is red/yellow on the board
    const same = await pg.evaluate(() => { const d = YG.state.data, C = YG.dkCheck(d), bad = []; const S = [...document.querySelectorAll('#view-nsp .ns-slot')].map(x => ({ k: (x.querySelector('.ns-sp b') || {}).textContent, lv: (x.className.match(/lv-(\w+)/) || [])[1] }));
      (C.rows || []).forEach(r => { if (r.lv === 'red' && !S.some(s => s.k === r.k && s.lv === 'red')) bad.push(r.k); }); return { bad, n: (C.rows || []).length }; });
    ok('same-as-dk ' + W, !same.bad.length, JSON.stringify(same));
    // pick the reddest spot, then hypotheses
    await pg.evaluate(() => { const s = document.querySelector('#view-nsp .ns-slot.lv-red[data-nwsel]') || document.querySelector('#view-nsp [data-nwsel]'); s.click(); }); await sleep(300);
    const p1 = await probe(); ok('compare ' + W, await pg.evaluate(() => !!document.querySelector('#view-nsp .nw-cmp')), 'compare card');
    if (p1.cands) {
      await pg.evaluate(() => document.querySelector('#view-nsp [data-nwadd="0"]').click()); await sleep(300);
      const h1 = await pg.evaluate(() => ({ n: document.querySelectorAll('#view-nsp .nw-hl').length, dis: !!document.querySelector('#view-nsp [data-nwadd="0"][disabled]') }));
      ok('add ' + W, h1.n === 1 && h1.dis, JSON.stringify(h1));
    }
    await pg.evaluate(() => { const x = document.querySelector('#view-nsp [data-nwsell]:not([disabled])'); x && x.click(); }); await sleep(300);
    await pg.evaluate(() => { const x = document.querySelector('#view-nsp [data-nwsell]:not([disabled])'); x && x.click(); }); await sleep(300);
    const h2 = await pg.evaluate(() => ({ n: document.querySelectorAll('#view-nsp .nw-hl').length }));
    ok('max2 ' + W, h2.n <= 2 && h2.n >= 1, JSON.stringify(h2));
    const lay2 = await probe(); ok('layout-hypo ' + W, !lay2.over && !lay2.tiny.length && !lay2.ov.length, JSON.stringify(lay2));
    await pg.evaluate(() => { const x = document.querySelector('#view-nsp [data-nwmiss]'); x && x.click(); }); await sleep(300);
    const miss = await pg.evaluate(() => document.querySelectorAll('#view-nsp .ns-fold.open tr').length);
    ok('miss ' + W, miss >= 2, miss + ' rows');
    await pg.evaluate(() => document.querySelector('#view-nsp [data-nwundo="all"]').click()); await sleep(300);
    const und = await pg.evaluate(() => { const d = YG.state.data, s = JSON.parse(localStorage.getItem(YG.careerKey(d, 'nsplan')) || '{}'); return { n: document.querySelectorAll('#view-nsp .nw-hl').length, add: ((s.now || {}).add || []).length, sell: ((s.now || {}).sell || []).length }; });
    ok('undo ' + W, !und.n && !und.add && !und.sell, JSON.stringify(und));
    await pg.evaluate(() => document.querySelector('#view-nsp [data-nstab="next"]').click()); await sleep(800);
    const nx = await pg.evaluate(() => ({ tab: (document.querySelector('#view-nsp .ns-tabs .on') || {}).textContent || '', n: document.querySelectorAll('#view-nsp .ns-pitch .ns-slot').length }));
    ok('next ' + W, /다음 시즌/.test(nx.tab) && nx.n === 11, JSON.stringify(nx));
    if (W === 1600) {
      const C = await pg.evaluate(() => { const R = {}, base = YG.state.data, cl = x => JSON.parse(JSON.stringify(x)), m = YG.mods.nspnow;
        const run = (k, f) => { try { const d = cl(base); f(d); const h = m.html(d); R[k] = { slots: (h.match(/class="ns-slot /g) || []).length, err: /그리지 못했/.test(h), h: h.length }; } catch (e) { R[k] = { err: e.message }; } };
        const L = s => s.split(' ').map((p, i) => ({ name: (base.lineup[i] || {}).name, id: (base.lineup[i] || {}).id, pos: p }));
        run('352', d => { d.formation = '3-5-2'; d.lineup = L('GK CB CB CB WBL CM CM WBR CAM ST ST'); });
        run('541', d => { d.formation = '5-4-1'; d.lineup = L('GK RWB CB CB CB LWB CM CM RM LM ST'); });
        run('nine', d => { d.lineup = (d.lineup || []).slice(0, 9); });
        run('gk1', d => { var g = 0; d.squad = (d.squad || []).filter(p => !(p.keeper || p.pos === 'GK') || !g++); });
        run('empty', d => { d.squad = []; d.lineup = []; }); run('nomarket', d => { delete d.market; delete d.scouting; });
        run('live', d => { d.liveMatch = { match: { live: true, done: false, minute: 30 } }; });
        return R; });
      ['352', '541', 'gk1', 'nomarket'].forEach(k => ok('data ' + k, C[k].slots === 11 && !C[k].err, JSON.stringify(C[k])));
      ok('data nine', C.nine.slots >= 9 && !C.nine.err, JSON.stringify(C.nine));
      ok('data empty', !C.empty.err || C.empty.err === false, JSON.stringify(C.empty));
      ok('data live', C.live.slots === 0 && !C.live.err, JSON.stringify(C.live));
    }
    await pg.close();
  }
  ok('errors', !errs.length, errs.slice(0, 3).join(' | '));
  rows.forEach(r => { if (!r[1]) console.log('FAIL ' + r[0] + ' · ' + r[2]); });
  console.log('bo: ' + rows.filter(r => r[1]).length + '/' + rows.length + ' pass');
  await b.close(); srv.kill(); process.exit(rows.every(r => r[1]) ? 0 : 1);
})();
