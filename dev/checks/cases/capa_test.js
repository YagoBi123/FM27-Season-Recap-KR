// 🧪 CA/PA 보기 (capa-scout-v1, jacob 12-09 '실험버전으로 야고비에 볼수있게'): the hidden CA/PA chips beside players in 이적시장 lists
// only while the opt-in is on; never in the career stores (scpool / scworld); squad table columns; fit at 1280/1600/1920; no page errors.
// usage: node capa_test.js <live dir> [port] [shot dir] → exit 0 = all pass.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27269), SHOTS = process.argv[4] || '';
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'capa-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
const POS = ['GK', 'D (C)', 'D (R)', 'D (L)', 'DM', 'M (C)', 'AM (C)', 'AM (RL)', 'ST (C)'];
const NAMES = ['마르코 비안키', '루카 페라리', '알레시오 콘티', '다비데 로시', '안드레아 갈리', '시모네 마리니', '파비오 코스타', '마테오 리치', '조르조 바르비', '니콜로 산티'];
const world = n => { const out = []; for (let i = 0; i < n; i++) out.push({ id: 910000 + i, name: NAMES[i % 10] + (i >= 10 ? ' ' + i : ''), age: 19 + i % 13, pos: POS[i % POS.length], club: ['아탈란타', '볼로냐', '토리노', '제노아', '우디네세'][i % 5], clubId: 7100 + (i % 5), nation: '이탈리아',
  apps: 12 + i % 18, starts: 10 + i % 16, goals: i % 7, assists: i % 5, rating: 6.6 + (i % 10) / 10, minutes: 900 + (i * 37) % 1700, contract: '2029-06-30', valueMin: '€2M', valueMax: '€' + (4 + i % 9) + 'M', lvl: 1, lg: '세리에 A', world: true,
  ca: 118 + (i * 7) % 45, pa: 135 + (i * 11) % 50 }); return out; };
const base = JSON.parse(fs.readFileSync(require('./r12_fixtures.cjs').file('v52'), 'utf8'));
function liveJson(mode) { const d = JSON.parse(JSON.stringify(base)); d.capaMode = mode; d.squad.forEach((p, i) => { if (mode >= 1) p.ca = 120 + (i * 5) % 40; if (mode >= 2) p.pa = 140 + (i * 3) % 30; }); return d; }
(async () => {
  const W = o => fs.writeFileSync(path.join(RUN, 'world.json'), JSON.stringify(o));
  fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', gdate: '2027-08-02', season: '2027/28' }));
  W({ state: 'done', pct: 100, leagues: 3, leaguesDone: 3, kept: 30, seen: 600, at: Date.now(), date: '2027-08-02', players: world(30) });
  const b = await chromium.launch(); const errs = [];
  for (const mode of [2, 0]) {
    const lf = path.join(RUN, 'live' + mode + '.json'); fs.writeFileSync(lf, JSON.stringify(liveJson(mode)));
    const srv = cp.spawn('python3', [SRV, String(PORT + mode), LIVE, RUN], { stdio: 'ignore', env: Object.assign({}, process.env, { MOCK_LIVE: lf }) });
    for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + (PORT + mode) + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
    for (const WD of mode ? [1280, 1600, 1920] : [1600]) {
      for (const theme of mode && WD === 1600 ? ['dark', 'light'] : ['dark']) {
        const pg = await b.newPage({ viewport: { width: WD, height: 1000 } }); pg.on('pageerror', e => errs.push(mode + '/' + WD + ': ' + String(e)));
        await pg.goto('http://127.0.0.1:' + (PORT + mode) + '/api/version');
        await pg.evaluate(t => { localStorage.clear(); localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.v6', '1'); localStorage.setItem('yagobi.sq.capav', '2'); localStorage.setItem('yagobi.theme', t); localStorage.setItem('yagobi.v6.fmt.squad', '1'); }, theme);
        await pg.goto('http://127.0.0.1:' + (PORT + mode) + '/');
        let ready = false; for (let i = 0; i < 40 && !ready; i++) { await sleep(500); ready = await pg.evaluate(() => !!(window.YG && YG.state && YG.state.data && YG.state.data.club)).catch(() => false); }
        if (theme === 'light') await pg.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
        // the walk's rows arrive through mod-world (memory map) and the store
        await pg.evaluate(() => { document.querySelectorAll('.celebrate,.modal').forEach(x => x.remove()); YG.state.scTab = 'world'; YG.navGo('scout'); });   // sc-rooms-v1: 🌍 lives in 찾기 → loads mod-world
        await sleep(2500); await pg.evaluate(() => { YG.state.scTab = 'rank'; YG.navGo('scout'); });
        for (let i = 0; i < 20; i++) { await sleep(400); if (await pg.evaluate(() => !!document.querySelector('#view-scout .sm-table [data-sm-row]')&&YG.scModel(YG.data()).list.some(x=>x.src?.world))) break; }
        await sleep(2500); await pg.evaluate(() => { YG.state.scM = null; YG.renderScout(YG.state.data); }); await sleep(600);
        const worldKey=await pg.evaluate(()=>{
          const player=YG.scModel(YG.data()).list.find(x=>x.src?.world);
          if(!player)throw Error('no world candidate');
          YG.mods.scmap.open(YG.data(),player.key);
          return player.key;
        });
        await pg.waitForFunction(k=>document.querySelector('#view-scout .sm-file')?.dataset.smKey===k,worldKey);
        const r = await pg.evaluate(() => { const ch = [...document.querySelectorAll('#view-scout .capa-pair')], v = document.getElementById('view-scout').getBoundingClientRect();
          const out = ch.filter(c => { const q = c.getBoundingClientRect(); const row = c.closest('.sc-r2,.sc-row,.ra-top,.sx-top') || c.parentElement; const rr = row.getBoundingClientRect(); return q.right > Math.min(v.right, rr.right) + 1; }).length;
          const tiny = ch.filter(c => parseFloat(getComputedStyle(c.querySelector('.capa')).fontSize) < 11).length;
          return { file:!!v&&!!document.querySelector('#view-scout .sm-file .capa-pair'), n: ch.length, out, tiny, txt: ch.slice(0, 2).map(c => c.textContent), ws: JSON.stringify(Object.keys(localStorage).filter(k => /scpool|scworld/.test(k)).map(k => localStorage.getItem(k))) }; });
        const tag = 'mode' + mode + ' ' + WD + ' ' + theme;
        if (mode) {
          ok('chips ' + tag, r.file && r.n > 0 && /CA \d+/.test(r.txt[0] || '') && /PA \d+/.test(r.txt[0] || ''), JSON.stringify(r.txt) + ' n=' + r.n);
          ok('fit ' + tag, r.out === 0 && r.tiny === 0, 'out=' + r.out + ' tiny=' + r.tiny);
          if (SHOTS && WD === 1600) { const el = await pg.$('#view-scout'); await pg.screenshot({ path: path.join(SHOTS, 'scout-' + theme + '.png'), fullPage: false }); }
          if (WD === 1600 && theme === 'dark') {   // contrast of the chip text against the page (WCAG 4.5)
            const con = await pg.evaluate(() => { const c = document.querySelector('#view-scout .capa-pair .capa'); if (!c) return null; const rgb = t => (t.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
              const L = x => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(x[0]) + 0.7152 * f(x[1]) + 0.0722 * f(x[2]); };
              let e = c, bg = null; while (e) { const k = getComputedStyle(e).backgroundColor; const a = (k.match(/[\d.]+/g) || []); if (a.length === 3 || (a.length === 4 && +a[3] > 0.9)) { bg = rgb(k); break; } e = e.parentElement; }
              const fg = rgb(getComputedStyle(c).color); if (!bg) return null; const A = L(fg), Z = L(bg); return Math.round((Math.max(A, Z) + 0.05) / (Math.min(A, Z) + 0.05) * 10) / 10; });
            ok('contrast ' + tag, con != null && con >= 4.5, String(con));
            // capa-qa-v1: the QA object + the [capa-qa] event-log lines
            const qa = await pg.evaluate(() => { const q = YG.capaQa(YG.state.data); return q && { spots: q.spots.length, k: q.spots.map(s => s.k), nowKnown: q.spots.reduce((a, s) => a + s.now.known, 0), keys: Object.keys(q.spots[0] || {}) }; });
            ok('qa object', qa && qa.spots > 0 && qa.nowKnown > 0 && ['now', 'future', 'resale', 'st'].every(k => qa.keys.includes(k)), JSON.stringify(qa));
            await sleep(2500); const lg = fs.existsSync(path.join(RUN, 'applog.txt')) ? fs.readFileSync(path.join(RUN, 'applog.txt'), 'utf8').split('\n').filter(l => l.includes('[capa-qa]')) : [];
            ok('qa log', lg.length >= 2 && lg.length <= 25 && /now avgCA vs best starter/.test(lg[0]) && lg.every(l => l.length < 1500), lg.length + ' lines · ' + (lg[1] || '').slice(0, 160));
            // squad table columns (existing v5.17.5 view)
            await pg.evaluate(() => { YG.state.sqTab = 'list'; YG.navGo('squad'); }); await sleep(1500);   // the FM-order table lives in the squad 'list' tab

            const sq = await pg.evaluate(() => ({ fmt: [...document.querySelectorAll('.fmt-sq th')].map(t => t.textContent).filter(t => t === 'CA' || t === 'PA'), cells: document.querySelectorAll('.fmt-sq .capa').length }));
            ok('squad columns (6 표)', sq.fmt.length === 2 && sq.cells > 10, JSON.stringify(sq));
            if (SHOTS) await pg.screenshot({ path: path.join(SHOTS, 'squad-dark.png') });
          }
        } else { ok('no chips when off', r.n === 0, 'n=' + r.n); ok('no qa when off', await pg.evaluate(() => YG.capaQa(YG.state.data) === null), 'null'); }
        ok('not stored ' + tag, !/"ca"|"pa"/.test(r.ws) && !/CA \d/.test(r.ws), r.ws.length + ' chars');
        if(mode){
          await pg.evaluate(()=>YG.navGo('scout@rank'));
          await pg.waitForSelector('#view-scout .sm-file');
          const snapshots=await pg.evaluate(()=>{
            const d=YG.data(),M=YG.scModel(d);
            const read=()=>YG.mods.freeag.model(d,M,YG.scSlots(d)).rows.map(x=>[x.pl.key,x.s.v]);
            const before=JSON.stringify(read()),key=YG.scModel(d).list.find(x=>x.src?.world).key;
            YG.capaSet(0);YG.renderScout(d);
            const hidden=!document.querySelector('#view-scout .capa-pair');
            YG.capaSet(1);YG.renderScout(d);YG.mods.scmap.open(d,key);
            const only=Array.from(document.querySelectorAll('#view-scout .capa-pair'),n=>n.innerText);
            const after=JSON.stringify(read());
            YG.capaSet(2);YG.renderScout(d);
            return {hidden,ca:only.some(s=>s.includes('CA '))&&only.every(s=>!s.includes('PA ')),same:before===after};
          });
          ok('off and CA only, ratings unchanged '+tag,snapshots.hidden&&snapshots.ca&&snapshots.same,JSON.stringify(snapshots));
        }
        await pg.close();
      }
    }
    srv.kill();
  }
  await b.close();
  ok('no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
  let fail = 0; rows.forEach(r => { if (!r[1]) fail++; console.log((r[1] ? '✅' : '❌') + ' ' + r[0] + ' — ' + r[2]); });
  console.log(rows.length - fail + '/' + rows.length + ' passed'); process.exit(fail ? 1 : 0);
})();
