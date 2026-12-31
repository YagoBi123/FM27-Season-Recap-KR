// 이적시장 › 스쿼드 보강판 › 지금 시즌 · 보강 (bo-now-v1, GPT 개선안 + Fable 12-09) 경우의 수. usage: node bo_test.js <live dir> [port] → exit 0 = all pass.
// Same rows as 스쿼드 진단 (dkCheck), no overflow / <12px text / overlapping cards at 1280/1600/1920, 가정 add·sell·undo (max 2, store),
// 두 자리 결장 fold, odd shapes (3-back, 5-back, 9 men, one GK), never drawn during a live match, next-season tab still works.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27268);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'bo-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
// Fable 2nd ⑨: the mock squad has no attributes and no scouting list → give both (fixed numbers) so cards, grades, 가정 and budget really run
const BASE = JSON.parse(fs.readFileSync(require('./r12_fixtures.cjs').file('v52'), 'utf8'));
const AK = ['Pace', 'Acceleration', 'Stamina', 'WorkRate', 'Tackling', 'Marking', 'Positioning', 'Anticipation', 'Concentration', 'Crossing', 'Passing', 'Decisions', 'Composure', 'FirstTouch', 'Vision', 'Technique', 'Dribbling', 'Heading', 'JumpingReach', 'Strength', 'Bravery', 'Teamwork', 'Movement', 'Finishing', 'Reflexes', 'Handling', 'OneOnOnes', 'AerialReach', 'CommandOfArea', 'Agility', 'Kicking', 'Communication', 'Aggression', 'LongShots', 'Flair', 'Balance', 'NaturalFitness', 'Leadership', 'Determination', 'RushingOut', 'Throwing'];
const AT = (b, i) => { const o = {}; AK.forEach((k, j) => { o[k] = Math.max(3, Math.min(20, b + ((i * 7 + j * 3) % 5) - 2)); }); return o; };
const SQ = BASE.squad.map((p, i) => Object.assign({}, p, { attrs: AT(10, i), wage: 3000 + i * 100 }));
// bo-live-list-r12. Mixed ratings and minutes, rather than two equally
// experienced XIs. Two starters should need attention by different amounts.
// A third RB remains outside the board, so its prospect row is not vacuous.
SQ.forEach((p,i)=>{
  Object.assign(p,{starts:i<11?9:1,minutes:i<11?800-i*5:144-i*3,card:i<11?72:63});
});
Object.assign(SQ[1],{age:34,rating:6.1});
SQ[4].rating=6.25;
SQ.push({...SQ[12],id:990099,name:'한 새봄',age:19,apps:1,starts:0,minutes:21,card:56});
const CG = [['D (R)', 'FB'], ['D (L)', 'FB'], ['D (C)', 'CB'], ['DM', 'DM'], ['M (C)', 'CM'], ['AM (C)', 'AM'], ['AM (L)', 'W'], ['AM (R)', 'W'], ['ST (C)', 'ST'], ['GK', 'GK']];
const SCO = []; CG.forEach(([pos, g], i) => { [['Strong', 17], ['Weak', 6]].forEach(([t, b], j) => SCO.push({ id: 990000 + i * 2 + j, name: t + ' ' + pos.replace(/\W/g, '') + ' Test', club: 'Test FC', nation: '잉글랜드', division: '리그 원', pos, group: g, age: 24 + j, apps: 9, starts: 8, goals: 0, assists: 1, minutes: 700, rating: 6.9 - j * 0.4, valueMin: '£300K', valueMax: '£500K', contract: '2029-06-30', wage: 3500, attrs: AT(b, i) })); });
fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify({ mode: 'idle', gdate: '2027-10-20', season: '2027/28', patch: { seasonComplete: false, squad: SQ, scouting: SCO } }));
(async () => {
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { env: {...process.env, MOCK_LIVE: require('./r12_fixtures.cjs').file('v52')}, windowsHide:true, stdio: 'ignore' });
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
      const box=v.querySelector('.nw-main');
      return { room:v.clientWidth, cols:box?getComputedStyle(box).gridTemplateColumns.trim().split(/\s+/).length:0, over, tiny: tiny.slice(0, 5), slots: S.length, ov, tab: (v.querySelector('.ns-tabs .on') || {}).textContent || '', cands: v.querySelectorAll('[data-nwadd]').length, main: (v.querySelector('.nw-main') || {}).className || '' }; });
    const p0 = await probe(); if (process.env.BO_DBG) console.log(JSON.stringify(p0), await pg.evaluate(() => (document.getElementById("view-nsp")||{}).innerText.slice(0, 400)));
    ok('tab ' + W, /지금 시즌/.test(p0.tab), p0.tab);
    ok('layout ' + W, p0.slots === 11 && !p0.ov.length && !p0.over && !p0.tiny.length, JSON.stringify(p0));
    // v6-base.css centres the main column at 69.4%. The board's breakpoint
    // is the room width, not the monitor width. Check the rendered tracks too.
    const sized=q=>{
      const expected=q.room>1500?3:q.room>=1100?2:1;
      return q.room>0&&q.cols===expected&&q.main.split(' ').includes('n'+expected);
    };
    ok('bucket ' + W, sized(p0),JSON.stringify(p0));
    // same answer as 스쿼드 진단: every red/yellow spot of dkCheck is red/yellow on the board
    const same = await pg.evaluate(() => { const d = YG.state.data, C = YG.dkCheck(d), bad = []; const S = [...document.querySelectorAll('#view-nsp .ns-slot')].map(x => ({ k: (x.querySelector('.ns-sp b') || {}).textContent, lv: (x.className.match(/lv-(\w+)/) || [])[1] }));
      (C.rows || []).forEach(r => { if (r.lv !== 'good' && !S.some(s => s.k === r.k && s.lv === r.lv)) bad.push(r.k + ':' + r.lv); }); return { bad, levels:C.rows.map(r=>r.lv), n: (C.rows || []).filter(r => r.lv !== 'good').length }; });
    // bo-cover-v1: one stand-in for one place only (CB and WB never share the same spare man)
    const cv = await pg.evaluate(() => [...document.querySelectorAll('#view-nsp .nw-cv')].map(x => x.textContent.replace(/^급하면 /, '').replace(/ \(.*$/, '')));
    ok('cover-unique ' + W, new Set(cv).size === cv.length, JSON.stringify(cv));
    ok('same-as-dk ' + W, !same.bad.length && same.n >= 2 && same.levels.includes('warn') && same.levels.includes('bad'), JSON.stringify(same));
    // pick the reddest spot, then hypotheses
    await pg.evaluate(() => { const s = document.querySelector('#view-nsp .ns-slot.lv-bad[data-nwsel]') || document.querySelector('#view-nsp [data-nwsel]'); s.click(); }); await sleep(300);
    const p1 = await probe(); ok('compare ' + W, await pg.evaluate(() => !!document.querySelector('#view-nsp .nw-cmp')), 'compare card');
    ok('cands ' + W, p1.cands >= 1, p1.cands + ' candidates');
    // ① a clearly better signing becomes the starter; the list and the table say so
    const st1 = await pg.evaluate(() => { const c = [...document.querySelectorAll('#view-nsp .nw-r.k-cand')].find(x => /Strong/.test(x.textContent)); return c ? c.querySelector('[data-nwadd]').getAttribute('data-nwadd') : null; });
    ok('strong row '+W,st1!=null,'fit above the starter');
    if (st1 != null) { await pg.evaluate(i => document.querySelector('#view-nsp [data-nwadd="' + i + '"]').click(), st1); await sleep(300);
      const r1 = await pg.evaluate(() => ({ list: [...document.querySelectorAll('#view-nsp .nw-hl')].map(x => x.textContent).join(' | '), tbl: [...document.querySelectorAll('#view-nsp .nw-hy tr')].map(x => x.textContent).join(' | ') }));
      ok('strong-starts ' + W, /주전\)/.test(r1.list) && /주전/.test(r1.tbl), JSON.stringify(r1).slice(0, 300));
      ok('budget ' + W, /이적 예산.*\(−/.test(r1.tbl), r1.tbl.slice(0, 300));
      const fol = await pg.evaluate(() => { const on = document.querySelector('#view-nsp .ns-slot.nw-on'); return on ? on.textContent : ''; }); ok('follow ' + W, /가정/.test(fol), fol.slice(0, 80));   // Fable 3rd ③
      await pg.evaluate(() => document.querySelector('#view-nsp [data-nwundo="all"]').click()); await sleep(300); }
    // ⑧ a man from the place next door carries scouting's tag
    const fl = await pg.evaluate(() => [...document.querySelectorAll('#view-nsp .nw-r.k-cand')].filter(x => /원래|반대쪽/.test(x.textContent) || x.querySelector('.nw-flag')).map(x => !!x.querySelector('.nw-flag')));
    ok('flags ' + W, fl.every(Boolean), JSON.stringify(fl));
    // ④ the prospect card never shows a man the board already uses
    const pro = await pg.evaluate(() => { const c = document.querySelector('#view-nsp .nw-r.k-pro'); const n = c?.querySelector('.nw-rn b[data-pid]')?.textContent; const onB = [...document.querySelectorAll('#view-nsp .ns-slot .ns-chip b')].map(b => b.textContent); return { n, clash: !!n && onB.some(b => n.split(' ').slice(-1)[0] === b) }; });
    ok('prospect ' + W, pro.n==='한 새봄'&&!pro.clash, JSON.stringify(pro));
    if (p1.cands) {
      await pg.evaluate(() => document.querySelector('#view-nsp [data-nwadd="0"]').click()); await sleep(300);
      const h1 = await pg.evaluate(() => ({ n: document.querySelectorAll('#view-nsp .nw-hl').length, dis: !!document.querySelector('#view-nsp [data-nwadd="0"][disabled]') }));
      ok('add ' + W, h1.n === 1 && h1.dis, JSON.stringify(h1));
    }
    await pg.evaluate(() => { const x = document.querySelector('#view-nsp [data-nwsell]:not([disabled])'); x && x.click(); }); await sleep(300);
    await pg.evaluate(() => { const x = document.querySelector('#view-nsp [data-nwsell]:not([disabled])'); x && x.click(); }); await sleep(300);
    const h2 = await pg.evaluate(() => ({ n: document.querySelectorAll('#view-nsp .nw-hl').length }));
    ok('max2 ' + W, h2.n <= 2 && h2.n >= 1, JSON.stringify(h2));
    const lay2 = await probe(); if (process.env.BO_DBG) console.log(await pg.evaluate(() => { const v = document.getElementById('view-nsp'), r = v.getBoundingClientRect(); return [...v.querySelectorAll('*')].filter(x => { const q = x.getBoundingClientRect(); return q.width && q.right > r.right + 1; }).slice(0, 6).map(x => x.className + ':' + x.tagName + ':' + Math.round(x.getBoundingClientRect().right) + '/' + Math.round(r.right) + ':' + x.textContent.slice(0, 40)); })); ok('layout-hypo ' + W, !lay2.over && !lay2.tiny.length && !lay2.ov.length, JSON.stringify(lay2));
    await pg.evaluate(() => { const x = document.querySelector('#view-nsp [data-nwmiss]'); x && x.click(); }); await sleep(300);
    const miss = await pg.evaluate(() => document.querySelectorAll('#view-nsp .ns-fold.open tr').length);
    ok('miss ' + W, miss >= 2, miss + ' rows');
    await pg.evaluate(() => document.querySelector('#view-nsp [data-nwundo="all"]').click()); await sleep(300);
    const und = await pg.evaluate(() => { const d = YG.state.data, s = JSON.parse(localStorage.getItem(YG.careerKey(d, 'nsplan')) || '{}'); return { n: document.querySelectorAll('#view-nsp .nw-hl').length, add: ((s.now || {}).add || []).length, sell: ((s.now || {}).sell || []).length }; });
    ok('undo ' + W, !und.n && !und.add && !und.sell, JSON.stringify(und));
    // ⑤ a 가정 FM has made real drops out: a 'signing' already in the squad, a 'sale' of a man no longer there
    const st5 = await pg.evaluate(() => { const d = YG.state.data, k = YG.careerKey(d, 'nsplan'), s = JSON.parse(localStorage.getItem(k) || '{}'); s.now = { add: [{ n: d.squad[3].name, k: 'CB' }], sell: ['Nobody Here'] }; localStorage.setItem(k, JSON.stringify(s)); YG.mods.nsp.paint(d);
      const t = JSON.parse(localStorage.getItem(k)); return { n: document.querySelectorAll('#view-nsp .nw-hl').length, add: t.now.add.length, sell: t.now.sell.length }; });
    ok('stale ' + W, !st5.n && !st5.add && !st5.sell, JSON.stringify(st5));
    // ③ a window resize re-lays the board
    if (W === 1920) {
      // Give the room itself 1500+ px as well. Do not let the wide branch disappear.
      await pg.setViewportSize({width:2560,height:1000});
      await pg.waitForSelector('#view-nsp .nw-main.n3',{timeout:4000});
      const wide=await probe();
      ok('wide 3 columns',sized(wide)&&wide.room>1500&&wide.cols===3&&wide.slots===11&&!wide.over&&!wide.ov.length&&!wide.tiny.length,JSON.stringify(wide));
      await pg.setViewportSize({width:1280,height:1000});
      await pg.waitForSelector('#view-nsp .nw-main:is(.n1,.n2)',{timeout:4000});
      const rz=await probe();
      ok('resize',sized(rz)&&rz.cols<=2&&!rz.over&&!rz.ov.length&&rz.slots===11,JSON.stringify(rz));
    }
    await pg.evaluate(() => document.querySelector('#view-nsp [data-nstab="next"]').click()); await sleep(800);
    // The summer plan starts on position cards. Open its real tactics fold.
    await pg.locator('#view-nsp [data-sp-tools="pitch"]').waitFor({timeout:5000});
    if(!await pg.locator('#view-nsp .ns-pitch').count())await pg.locator('#view-nsp [data-sp-tools="pitch"]').click({timeout:3000});
    await pg.waitForSelector('#view-nsp .ns-pitch .ns-slot',{timeout:4000});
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
        R.spare = (() => { try { const d = cl(base); const lu = d.lineup.map(x => x.name); const keep = d.squad.filter(p => lu.indexOf(p.name) >= 0); const extra = d.squad.filter(p => lu.indexOf(p.name) < 0 && /^(D|CB|RB|LB)/.test(p.pos || '')).slice(0, 1); d.squad = keep.concat(extra); const SP = m._.board(d, m._.check(d)); const cov = SP.filter(s => s.cover).map(s => s.cover.name);
          const L = m._.missing(d, SP); const twice = L.filter(x => extra[0] && x.fill.split(extra[0].name.split(' ').slice(-1)[0]).length > 2); return { cov, twice: twice.length, extra: extra.map(p => p.name) }; } catch (e) { return { err: e.message }; } })();
        run('live', d => { d.liveMatch = { match: { live: true, done: false, minute: 30 } }; });
        // Fable 3rd ⑤: no FM line-up → a 2순위 signing still stands behind the starters
        R.bkNoXi = (() => { try { const d = cl(base); d.lineup = []; const C0 = m._.check(d); const row = C0.rows.filter(r => r.k === 'CB')[0]; const d2 = m._.applied(d, null, { sell: [], add: [{ n: 'Plan Back', k: 'CB', role: 'bk', age: 25, rt: 0, fit: 60 }] }); const C = m._.check(d2); const r2 = C.rows.filter(r => r.k === 'CB')[0];
          return { st: r2.st.map(p => p.name), bk0: (r2.bk[0] || {}).name, was: row.st.map(p => p.name) }; } catch (e) { return { err: e.message }; } })();
        // bo-inj2-v1: an injured man (7+ days) is never named as a stand-in in the two-out check; an injured 2순위 carries 🩹
        R.hurt = (() => { try { const d = cl(base); const SP0 = m._.board(d, m._.check(d)); const all = []; SP0.forEach(s => { if (s.bk) all.push(s.bk.name); }); const who = all[0]; d.injuries = (d.injuries || []).concat([{ player: who, days: 28 }]);
          const SP = m._.board(d, m._.check(d)); const L = m._.missing(d, SP); const last = who.split(' ').slice(-1)[0]; const named = L.filter(x => x.fill.indexOf(last) >= 0).length; const h = m.html(d); return { who, named, mark: /🩹4주/.test(h) }; } catch (e) { return { err: e.message }; } })();
        return R; });
      ['352', '541', 'gk1', 'nomarket'].forEach(k => ok('data ' + k, C[k].slots === 11 && !C[k].err, JSON.stringify(C[k])));
      ok('data nine', C.nine.slots >= 9 && !C.nine.err, JSON.stringify(C.nine));
      ok('data empty', !C.empty.err || C.empty.err === false, JSON.stringify(C.empty));
      ok('data spare', !C.spare.err && new Set(C.spare.cov).size === C.spare.cov.length && !C.spare.twice, JSON.stringify(C.spare));
      ok('data live', C.live.slots === 0 && !C.live.err, JSON.stringify(C.live));
      ok('data bk no XI', !C.bkNoXi.err && C.bkNoXi.st.indexOf('Plan Back') < 0 && C.bkNoXi.bk0 === 'Plan Back' && JSON.stringify(C.bkNoXi.st) === JSON.stringify(C.bkNoXi.was), JSON.stringify(C.bkNoXi));
      ok('data hurt', !C.hurt.err && !C.hurt.named && C.hurt.mark, JSON.stringify(C.hurt));
    }
    await pg.close();
  }
  ok('errors', !errs.length, errs.slice(0, 3).join(' | '));
  rows.forEach(r => { if (!r[1]) console.log('FAIL ' + r[0] + ' · ' + r[2]); });
  console.log('bo: ' + rows.filter(r => r[1]).length + '/' + rows.length + ' pass');
  await b.close(); srv.kill(); process.exit(rows.every(r => r[1]) ? 0 : 1);
})();
