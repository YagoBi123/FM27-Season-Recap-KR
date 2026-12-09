// 이적시장 › 다음 시즌 준비 (nsp-v1, jacob 12-09) 경우의 수. usage: node nsp_test.js <live dir> [port] → exit 0 = all pass.
// Formations (every shape in the list: 11 spots, no two cards overlap, all inside the pitch at 1280/1600/1920), odd data (no squad, no market,
// no dates/ages, back three with wing-backs, mid-season, pre-season), and the manager's own moves (pin, reset, keep, sell, loan, add, done).
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27267);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'nsp-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', gdate: '2027-06-02', season: '2026/27', patch: { seasonComplete: true } }));
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const errs = [];
  for (const W of [1280, 1600, 1920]) {
    const pg = await b.newPage({ viewport: { width: W, height: 1000 } }); pg.on('pageerror', e => errs.push(String(e)));
    await pg.goto('http://127.0.0.1:' + PORT + '/api/version');
    await pg.evaluate(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.v6', '1'); });
    await pg.goto('http://127.0.0.1:' + PORT + '/');
    let ready = false; for (let i = 0; i < 40 && !ready; i++) { await sleep(500); ready = await pg.evaluate(() => !!(window.YG && YG.state && YG.state.data && YG.state.data.club)).catch(() => false); }
    ok('setup' + W, ready, 'data loaded');
    await pg.evaluate(() => { document.querySelectorAll('.celebrate,.modal').forEach(x => x.remove()); YG.navGo('nsp'); });
    for (let i = 0; i < 20; i++) { await sleep(300); if (await pg.evaluate(() => !!document.querySelector('#view-nsp .ns-pitch'))) break; }
    ok('open' + W, await pg.evaluate(() => !!document.querySelector('#view-nsp .ns-pitch')), 'board drawn');
    const forms = await pg.evaluate(() => ['auto'].concat(YG.SC_FORM_LIST || []));
    ok('forms' + W, forms.length >= 20, forms.length + ' shapes');
    for (const f of forms) {
      await pg.evaluate(f => { const s = document.getElementById('nsForm'); s.value = f; s.dispatchEvent(new Event('change', { bubbles: true })); }, f);
      const r = await pg.evaluate(() => { const pt = document.querySelector('#view-nsp .ns-pitch').getBoundingClientRect(); const R = [...document.querySelectorAll('#view-nsp .ns-slot')].map(x => x.getBoundingClientRect()); let ov = 0, out = 0;
        for (let i = 0; i < R.length; i++) { const a = R[i]; if (a.left < pt.left - 1 || a.right > pt.right + 1 || a.top < pt.top - 1 || a.bottom > pt.bottom + 1) out++; for (let j = i + 1; j < R.length; j++) { const c = R[j]; if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) ov++; } }
        return { n: R.length, ov, out }; });
      ok('form ' + W + ' ' + f, r.n === 11 && !r.ov && !r.out, JSON.stringify(r));
    }
    if (W !== 1600) { await pg.close(); continue; }
    await pg.evaluate(() => { const s = document.getElementById('nsForm'); s.value = 'auto'; s.dispatchEvent(new Event('change', { bubbles: true })); });
    // odd data never breaks the board
    const C = await pg.evaluate(() => { const R = {}, base = YG.state.data, cl = x => JSON.parse(JSON.stringify(x)), m = YG.mods.nsp;
      const run = (k, f) => { try { const d = cl(base); f(d); const h = m.html(d); R[k] = { slots: (h.match(/class="ns-slot /g) || []).length, err: /그리지 못했/.test(h) }; } catch (e) { R[k] = { err: e.message }; } };
      run('base', d => { }); run('empty', d => { d.squad = []; d.lineup = []; }); run('nomarket', d => { delete d.market; delete d.youth; delete d.training; delete d.injuries; });
      run('wb', d => { d.formation = '3-4-3'; d.lineup = ['GK', 'CB', 'CB', 'CB', 'RWB', 'LWB', 'CM', 'CM', 'RW', 'LW', 'ST'].map(p => ({ pos: p })); });
      run('mid', d => { d.gameDate = '2027-01-10'; d.seasonComplete = false; }); run('pre', d => { d.gameDate = '2027-07-20'; d.seasonComplete = false; });
      run('nodate', d => { delete d.gameDate; }); run('badform', d => { d.formation = 'weird'; d.lineup = []; }); run('noage', d => { (d.squad || []).forEach(p => { delete p.age; delete p.contract; delete p.card; delete p.rating; }); });
      run('noname', d => { d.squad = (d.squad || []).concat([{ pos: 'CB' }, { name: '', pos: 'ST' }]); });
      YG.mods.nsp.paint(base); return R; });
    Object.keys(C).forEach(k => ok('data ' + k, C[k].slots === 11 && !C[k].err, JSON.stringify(C[k])));
    // the manager's own moves
    const M = await pg.evaluate(() => { const q = s => document.querySelector('#view-nsp ' + s), clk = e => e && e.dispatchEvent(new MouseEvent('click', { bubbles: true })), o = {};
      const chip = q('.ns-chips [data-nsn]') || q('.ns-prs [data-nsn]'); const n = chip && chip.getAttribute('data-nsn'); o.n = n;
      clk(chip); clk(q('[data-nsslot="GK1"][data-nsj="1"]')); o.pin = (q('[data-nsslot="GK1"][data-nsj="1"]') || {}).textContent || '';
      clk(q('[data-nsreset]')); o.reset = !q('[data-nsreset]');
      const k = q('[data-nskeep]'); o.kept = k && k.getAttribute('data-nskeep'); clk(k); o.keepOn = !!q('.ns-tg.on[data-nskeep]');
      clk(q('[data-nsadd]')); const a = document.getElementById('nsAddN'); if (a) { a.value = '테스트 선수'; document.getElementById('nsAddK').value = 'ST'; clk(q('[data-nsaddok]')); } o.add = !!q('[data-nsn="테스트 선수"]');
      clk(q('[data-nsn="테스트 선수"]')); clk(q('[data-nsslot="ST1"][data-nsj="0"]')); o.addPin = !!q('[data-nsslot="ST1"][data-nsj="0"] [data-nsn="테스트 선수"]');
      clk(q('[data-nsdone]')); o.done = !!q('.ns-td.ok');
      const S = JSON.parse(localStorage.getItem(Object.keys(localStorage).filter(x => /nsplan/.test(x))[0]) || '{}'); o.saved = !!(S.add && S.add.length && S.done);
      return o; });
    ok('pin', M.n && M.pin.indexOf(M.n.split(' ').slice(-1)[0]) >= 0, 'pinned ' + M.n + ' → ' + M.pin);
    ok('reset', M.reset, 'reset clears the pins'); ok('keep', !M.kept || M.keepOn, 'keep toggles ' + M.kept); ok('add', M.add && M.addPin, 'own entry added and pinned');
    ok('done', M.done, 'to-do ticks'); ok('saved', M.saved, 'plan stored per career');
    await pg.close();
  }
  ok('errors', !errs.length, errs.slice(0, 3).join(' | '));
  await b.close(); srv.kill();
  const bad = rows.filter(r => !r[1]); rows.filter(r => !r[1] || process.env.V).forEach(r => console.log((r[1] ? 'ok  ' : 'FAIL') + ' ' + r[0] + ' · ' + r[2]));
  console.log('nsp: ' + (rows.length - bad.length) + '/' + rows.length + ' pass'); process.exit(bad.length ? 1 : 0);
})();
