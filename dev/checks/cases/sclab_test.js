// sc-lab-pair-v1 (jacob 12-11): when the 영입 target board uses the 전술 연구실 plan, slot chips and the role head show the lab's FM27
// in/out-of-possession pair like FM's tactics screen (e.g. CHF/TAM), not single FM24-looking names (CF, SS, B2B).
// usage: node sclab_test.js <live dir> [port]
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27286);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'sclab-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms)); let pass = 0, n = 0; const ok = (id, c, t) => { n++; if (c) pass++; console.log((c ? '✅ ' : '❌ ') + id + ' · ' + t); };
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle' }));
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' }); process.on('exit', () => { try { srv.kill(); } catch (e) { } });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1600, height: 900 } }); const errs = []; pg.on('pageerror', e => errs.push(String(e)));
  await pg.addInitScript(() => { try { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); } catch (e) { } });
  await pg.goto('http://127.0.0.1:' + PORT + '/'); await pg.waitForFunction(() => window.YG && YG.state && YG.state.data && YG.loadMod, null, { timeout: 60000 }); await sleep(3000);
  const r = await pg.evaluate(async () => {
    const d = YG.state.data, sl = ms => new Promise(r => setTimeout(r, ms));
    localStorage.setItem(YG.careerKey(d, 'tactic'), JSON.stringify({ cur: { name: '연구실 계획', form: '4-2-3-1', st: 'press', roles: { GK_C: { ip: 'n_nngk', oop: 'n_skp' }, D_L: { ip: 'n_wbip', oop: 'n_fb' }, D_LC: { ip: 'n_bpcb', oop: 'n_ccb' }, D_RC: { ip: 'n_nncb', oop: 'n_scb' }, D_R: { ip: 'n_ifb', oop: 'n_fb' }, DM_LC: { ip: 'n_dlp', oop: 'n_sdm' }, DM_RC: { ip: 'n_chm', oop: 'n_pdm' }, AM_L: { ip: 'n_if', oop: 'n_twg' }, AM_C: { ip: 'n_amip', oop: 'n_tam' }, AM_R: { ip: 'n_wgip', oop: 'n_wowg' }, ST_C: { ip: 'n_chf', oop: 'n_tcf' } } } }));
    await new Promise(res => YG.loadMod('tactic', res)); await new Promise(res => YG.loadMod('scoutx', res)); await sl(300);
    const L = YG.mods.scoutx.lab(d); return { st: L.ab('ST'), lw: L.ab('LW'), cdm: L.ab('CDM', 1), head: L.head('ST').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(), exp: typeof YG.mods.tactic.roleAb };
  });
  ok('L1', r.exp === 'function', 'mod-tactic exports roleAb');
  ok('L2', r.st === 'CHF/TCF' && /\//.test(r.lw) && /\//.test(r.cdm), '자리 칩 = 공 있을 때/없을 때: ST ' + r.st + ' · LW ' + r.lw + ' · CDM(2) ' + r.cdm);
  ok('L3', /CHF/.test(r.head) && /TCF/.test(r.head) && /FM 전술 화면과 같은 표기/.test(r.head), '역할 머리말: ' + r.head.slice(0, 120));
  ok('L4', errs.length === 0, '페이지 오류 ' + errs.length + (errs[0] ? ' · ' + errs[0].slice(0, 100) : ''));
  console.log(pass + '/' + n); await b.close(); process.exit(pass === n ? 0 : 1);
})();
