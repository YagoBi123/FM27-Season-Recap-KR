// 스카우팅 › 🌍 전체 선수 훑기 (world-v1, jacob 12-09 "영입 AI") 경우의 수. usage: node world_test.js <live dir> [port] → exit 0 = all pass.
// The strip in every state (never run, running, paused for a match, stopped by the freeze guard, done, old), at 1280/1600/1920;
// the walk's candidates joining the scouting pool (own source, league chip, league level, our own club never, the source switch,
// the career store surviving a reload), the live-match lock, and no page errors.
const { chromium } = require('playwright'); const fs = require('fs'); const path = require('path'); const cp = require('child_process'); const os = require('os');
const LIVE = process.argv[2], PORT = +(process.argv[3] || 27268);
const RUN = fs.mkdtempSync(path.join(os.tmpdir(), 'world-')); const SRV = path.resolve(__dirname, '../../perf/mock/srv.py');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const rows = []; const ok = (id, cond, msg) => { rows.push([id, !!cond, msg]); };
const W = o => fs.writeFileSync(path.join(RUN, 'world.json'), JSON.stringify(o));
const CTL = o => fs.writeFileSync(path.join(RUN, 'ctl.json'), JSON.stringify(Object.assign({ mode: 'idle', gdate: '2027-08-02', season: '2027/28' }, o || {})));
const POS = ['GK', 'D (C)', 'D (R)', 'D (L)', 'DM', 'M (C)', 'AM (C)', 'AM (RL)', 'ST (C)'];
function players(n, clubId) {
  const out = [];
  for (let i = 0; i < n; i++) out.push({ id: 900000 + i, name: '월드 선수 ' + i, age: 18 + i % 15, pos: POS[i % POS.length], club: '월드 FC ' + (i % 30), clubId: 7000 + (i % 30), nation: '잉글랜드',
    apps: 10 + i % 20, starts: 8 + i % 18, goals: i % 7, assists: i % 5, rating: 6.4 + (i % 12) / 10, minutes: 800 + (i * 37) % 1800, contract: '2029-06-30', valueMin: '£1M', valueMax: '£' + (2 + i % 9) + 'M', lvl: i % 3 === 0 ? 0.5 : i % 3 === 1 ? 1 : 1.4, lg: ['리그 원', '챔피언십', '프리미어 리그'][i % 3], world: true });
  // twins: same numbers, different league level → the stronger league ranks higher
  out.push(Object.assign({}, out[8], { id: 990001, name: '쌍둥이 약한리그', lvl: 0.5, lg: '리그 투' }));
  out.push(Object.assign({}, out[8], { id: 990002, name: '쌍둥이 강한리그', lvl: 1.4, lg: '프리미어 리그' }));
  return out;
}
(async () => {
  CTL(); W({ state: 'idle', pct: 0, leagues: 0, kept: 0, seen: 0, at: 0 });
  const srv = cp.spawn('python3', [SRV, String(PORT), LIVE, RUN], { stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch(); const errs = [];
  const open = async (W_) => {
    const pg = await b.newPage({ viewport: { width: W_, height: 1000 } }); pg.on('pageerror', e => errs.push(W_ + ': ' + String(e)));
    await pg.goto('http://127.0.0.1:' + PORT + '/api/version');
    await pg.evaluate(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.v6', '1'); });
    await pg.goto('http://127.0.0.1:' + PORT + '/');
    let ready = false; for (let i = 0; i < 40 && !ready; i++) { await sleep(500); ready = await pg.evaluate(() => !!(window.YG && YG.state && YG.state.data && YG.state.data.club)).catch(() => false); }
    await pg.evaluate(() => { document.querySelectorAll('.celebrate,.modal').forEach(x => x.remove()); YG.state.scTab = 'world'; YG.navGo('scout'); });
    for (let i = 0; i < 20; i++) { await sleep(300); if (await pg.evaluate(() => !!document.querySelector('#view-scout .wd-strip'))) break; }
    return pg;
  };
  const fit = pg => pg.evaluate(() => { const s = document.querySelector('#view-scout .wd-strip'); if (!s) return { ok: false, why: 'no strip' }; const r = s.getBoundingClientRect(), v = document.getElementById('view-scout').getBoundingClientRect();
    const kids = [...s.querySelectorAll('*')].filter(x => { const q = x.getBoundingClientRect(); return q.width && (q.right > r.right + 1 || q.left < r.left - 1); });
    const tiny = [...s.querySelectorAll('*')].filter(x => x.childElementCount === 0 && x.textContent.trim() && parseFloat(getComputedStyle(x).fontSize) < 12);
    return { ok: r.width > 200 && r.right <= v.right + 1 && !kids.length && r.height < 140 && !tiny.length, w: Math.round(r.width), h: Math.round(r.height), out: kids.length, tiny: tiny.map(x => x.textContent.trim().slice(0, 20)) }; });
  for (const WD of [1280, 1600, 1920]) {
    CTL(); W({ state: 'idle', pct: 0, leagues: 0, kept: 0, seen: 0, at: 0 });
    const pg = await open(WD);
    const t0 = await pg.evaluate(() => { const s = document.querySelector('#view-scout .wd-strip'); return s ? { txt: s.textContent, go: !!s.querySelector('[data-wdgo]:not([disabled])') } : null; });
    ok('idle ' + WD, t0 && /전체 선수에서도 찾기/.test(t0.txt) && t0.go, t0 && t0.txt.slice(0, 80));
    ok('idle fit ' + WD, (await fit(pg)).ok, JSON.stringify(await fit(pg)));
    // Fable #5: the main button's text must be readable (WCAG 4.5:1 against its own background)
    const con = await pg.evaluate(() => { const b2 = document.querySelector('#view-scout .wd-strip [data-wdgo]'); if (!b2) return null; const cs = getComputedStyle(b2);
      const rgb = t => (t.match(/[\d.]+/g) || []).slice(0, 4).map(Number), L = c => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
      const fg = rgb(cs.color), bg = rgb(cs.backgroundColor); if (bg.length === 4 && bg[3] === 0) return { r: 0, bg: cs.backgroundColor };
      const a = L(fg), z = L(bg); return { r: Math.round((Math.max(a, z) + 0.05) / (Math.min(a, z) + 0.05) * 10) / 10, fg: cs.color, bg: cs.backgroundColor }; });
    ok('button contrast ' + WD, con && con.r >= 4.5, JSON.stringify(con));
    // scope switch is remembered
    await pg.evaluate(() => document.querySelector('[data-wdscope="cont"]').click()); await sleep(150);
    ok('scope ' + WD, await pg.evaluate(() => localStorage.getItem('yagobi.world.scope') === 'cont' && !!document.querySelector('[data-wdscope="cont"].on')), 'cont on');
    await pg.evaluate(() => document.querySelector('[data-wdscope="nation"]').click());
    // press → running with a progress bar
    W({ state: 'idle', pct: 0, leagues: 6, leaguesDone: 2, cur: '챔피언십', kept: 120, seen: 900, at: 0 });
    await pg.evaluate(() => document.querySelector('#view-scout [data-wdgo]').click()); await sleep(600);
    W({ state: 'scan', pct: 42.5, leagues: 6, leaguesDone: 2, cur: '챔피언십', kept: 120, seen: 900, at: 0 });
    let run = null; for (let i = 0; i < 12 && !(run && run.bar === '43%'); i++) { await sleep(500); run = await pg.evaluate(() => { const s = document.querySelector('#view-scout .wd-strip.run'); return s ? { bar: (s.querySelector('.wd-bar i') || {}).style && s.querySelector('.wd-bar i').style.width, txt: s.textContent } : null; }); }
    ok('run ' + WD, run && run.bar === '43%' && /챔피언십/.test(run.txt) && /멈추기/.test(run.txt), JSON.stringify(run));
    ok('run fit ' + WD, (await fit(pg)).ok, JSON.stringify(await fit(pg)));
    // paused for a match
    W({ state: 'pause', why: 'match', pct: 50, leagues: 6, leaguesDone: 3, kept: 200, seen: 1200, at: 0 }); await sleep(3600);
    ok('pause ' + WD, await pg.evaluate(() => /경기 중이라 쉬는 중/.test((document.querySelector('#view-scout .wd-strip') || {}).textContent || '')), 'pause text');
    // the freeze guard stopped it
    W({ state: 'stop', why: 'slow', pct: 55, leagues: 6, leaguesDone: 3, kept: 0, seen: 1300, at: Date.now() }); await sleep(3600);
    const sl = await pg.evaluate(() => (document.querySelector('#view-scout .wd-strip') || {}).textContent || '');
    ok('slow ' + WD, /멈춤 지킴이/.test(sl) && /천천히 이어서/.test(sl), sl.slice(0, 90));
    await pg.close();
  }
  // Fable #3: an answer for another career is never saved or shown
  { const px = players(20); W({ state: 'done', pct: 100, leagues: 2, leaguesDone: 2, kept: px.length, seen: 400, at: Date.now(), started: 1, date: '2027-08-01', c: 'yagobi.scworld.other|career', players: px }); CTL();
    const pgx = await open(1600); await sleep(2500);
    const x = await pgx.evaluate(() => { const m = YG.scWorldMeta(YG.state.data); return { m: m ? m.kept : 0, txt: (document.querySelector('#view-scout .wd-strip') || {}).textContent || '' }; });
    ok('other career', !x.m && /전체 선수에서도 찾기/.test(x.txt), JSON.stringify(x).slice(0, 120));
    await pgx.evaluate(() => { const k = YG.careerKey(YG.state.data, 'scworld'); localStorage.removeItem(k); }); await pgx.close(); }
  // done: candidates join the pool
  const ps = players(300); const AT = Date.now();
  W({ state: 'done', pct: 100, leagues: 6, leaguesDone: 6, kept: ps.length, seen: 5400, at: AT, date: '2027-08-01', players: ps });
  CTL();
  let pg = await open(1600);
  let got = null; for (let i = 0; i < 20 && !(got && got.n); i++) { await sleep(500); got = await pg.evaluate(() => { const m = YG.scWorldMeta(YG.state.data); return m ? { n: m.kept, at: m.at } : null; }); }
  ok('stored', got && got.n === 302 && got.at === AT, JSON.stringify(got));
  const pool = await pg.evaluate(() => { YG.state.scM = null; const M = YG.scModel(YG.state.data); const w = M.pool.filter(x => x.src.world); return { all: M.list.length, w: w.length, lvl: w.filter(x => x.lvl != null).length }; });
  ok('pool', pool.w === 302 && pool.lvl === 302, JSON.stringify(pool));
  const rk = await pg.evaluate(() => { const d = YG.state.data, sl = YG.scSlots(d), st = sl.filter(s => s.group === 'ST')[0] || sl[sl.length - 1]; const r = YG.scRank(d, st, 'resale'); const n = r.map(x => x.pl.name);
    return { slot: st.k, n: r.length, world: r.filter(x => x.pl.src.world).length, weak: n.indexOf('쌍둥이 약한리그'), strong: n.indexOf('쌍둥이 강한리그') }; });
  ok('rank', rk.world > 0, JSON.stringify(rk));
  ok('league level', rk.strong >= 0 && rk.weak >= 0 && rk.strong < rk.weak, JSON.stringify(rk));
  // Fable #6: without attributes a 🌍 player never claims a role fit, never passes '지켜볼 만', never fills the spot next door,
  // and in '지금 주전감' comes after the rated candidates under its own header
  const wb = await pg.evaluate(() => { const d = YG.state.data, out = { slots: 0, over: 0, near: 0, order: 0, fitTxt: 0, rated: 0, wb: 0 };
    YG.scSlots(d).forEach(s => { const r = YG.scRank(d, s, 'now'); out.slots++; let seenWb = false;
      r.forEach(x => { const w = !x.pl.attrs && x.pl.src.world; if (w) { out.wb++; seenWb = true; if (x.ev.total > 61.5) out.over++; if (x.pl.groups.indexOf(s.group) < 0) out.near++; if (x.up != null) out.fitTxt++; } else { out.rated++; if (seenWb) out.order++; } }); });
    return out; });
  ok('blind world', wb.wb > 0 && !wb.over && !wb.near && !wb.order && !wb.fitTxt, JSON.stringify(wb));
  // r12-world. Wait for the lazy map before examining visible rows.
  await pg.evaluate(()=>{YG.state.scSlot='';YG.state.scPurpose='now';YG.navGo('scout@rank');});
  await pg.locator('#view-scout [data-sm-list=rec] [data-sm-row]').first().waitFor();
  const wbh=await pg.locator('#view-scout .sc-wbh').count();
  ok('blind header', wbh <= 1, wbh + ' header(s)');
  // sc-review-v1 (PC 베네치아): unrated 🌍 rows never lead 미래 유망주 · 되팔기용 when rated men exist; a 매각 불가 / long-injured man goes after the rest
  const rv = await pg.evaluate(() => { const d = YG.state.data, out = { fut: 0, res: 0, blk: 0 };
    YG.scSlots(d).forEach(s => { ['future', 'resale'].forEach(pu => { const r = YG.scRank(d, s, pu); const iw = r.findIndex(x => x.ev.wb), ir = r.map(x => !x.ev.wb).lastIndexOf(true); if (iw >= 0 && ir > iw) out[pu === 'future' ? 'fut' : 'res']++; }); });
    const sl = YG.scSlots(d).filter(s => YG.scRank(d, s, 'now').filter(x => !x.ev.wb).length >= 2)[0];
    if (sl) { const r = YG.scRank(d, sl, 'now'), rated = r.filter(x => !x.ev.wb), t = rated[0].pl; t.raw.injDays = 82; const r2 = YG.scRank(d, sl, 'now').filter(x => !x.ev.wb); out.blk = r2[0].pl === t ? 1 : 0; delete t.raw.injDays; }
    return out; });
  ok('review order', !rv.fut && !rv.res && !rv.blk, JSON.stringify(rv));
  // rc-blk-v1 (PC 베네치아 12-09: 비서 추천 1순위 = 매각 불가 Simeone): 비서 추천 uses the same 'blocked' rule and puts those men last
  const rcb = await pg.evaluate(() => { const t = { mine: false, raw: { valueMin: '매각 불가' } }, u = { mine: false, raw: { injDays: 40 } }, ok = { mine: false, raw: {} }; return { f: typeof YG.scBlocked === 'function' && typeof YG.scNoSale === 'function', a: YG.scBlocked(t), b: YG.scBlocked(u), c: !YG.scBlocked(ok), n: YG.scNoSale(t) }; });
  const rcSrc = fs.readFileSync(path.join(LIVE, 'mod-recruit.js'), 'utf8');
  ok('recruit blocked last', rcb.f && rcb.a && rcb.b && rcb.c && rcb.n && /blkLast\(SQ\.run\(d, M2, q\)\)/.test(rcSrc) && /filter\(function \(r\) \{ return !blk\(r\.pl\); \}\)\.slice\(0, 2\)/.test(rcSrc), JSON.stringify(rcb));
  async function expandRows(page){
    await page.evaluate(()=>{
      const rows=()=>[...document.querySelectorAll('#view-scout .sm-table [data-sm-row]')].map(x=>x.dataset.smRow);
      for(let i=0;i<5;i++){
        const more=document.querySelector('#view-scout .sm-table [data-sm-expand]:not([disabled])');
        if(!more)return;
        const old=rows();more.click();
        const next=rows();
        if(next.length<=old.length||next.length>Math.min(60,old.length+12)||old.some((k,j)=>k!==next[j]))
          throw Error('목록을 펼칠 때 앞선 후보나 순서가 바뀌었어요.');
      }
      throw Error('한 지도에서 60명을 넘게 펼치고 있어요.');
    });
  }
  // The same provisional recommendation must appear in the file, map and table.
  // The reach axis, unlike price, includes players with unknown valuations.
  const target=await pg.evaluate(()=>{
    const d=YG.data(), M=YG.scModel(d);
    return YG.mods.freeag.model(d,M,YG.scSlots(d)).rows.find(r=>r.pl.src.world&&!r.pl.attrs)?.pl.key;
  });
  await pg.evaluate(k=>YG.mods.scmap.open(YG.data(),k),target);
  await pg.locator('#view-scout .sm-file[data-sm-key="'+target+'"]').waitFor();
  await pg.locator('#view-scout .sm-axes [data-sm-axis=base]').click();
  await expandRows(pg);
  const wg=await pg.evaluate(()=>{
    const d=YG.data(), M=YG.scModel(d), root=document.querySelector('#view-scout [data-sm-list=rec]');
    const results=YG.mods.freeag.model(d,M,YG.scSlots(d)).rows;
    const by=new Map(results.filter(r=>r.pl.src.world&&!r.pl.attrs).map(r=>[r.pl.key,r.s.v]));
    const rows=Array.from(root.querySelectorAll('[data-sm-row]')).filter(row=>by.has(row.dataset.smRow));
    function good(n,k){return n?.querySelector('.sm-score')?.textContent===String(by.get(k))&&n.innerText.includes('잠정');}
    const file=root.querySelector('.sm-file');
    return {n:rows.length,g:rows.filter(row=>{
      const k=row.dataset.smRow;
      return good(row,k)&&root.querySelector('[data-sm-dot="'+k+'"]')?.textContent===String(by.get(k));
    }).length,file:good(file,file.dataset.smKey)};
  });
  ok('blind grade',wg.n>0 && wg.g===wg.n && wg.file,JSON.stringify(wg));
  // sc-tune-2/3: 미래 유망주 = 24세까지; a weak young man (score < 50, or ≤17 with fit < 45 unless 🎯) goes after the stronger ones
  const ft = await pg.evaluate(() => { const d = YG.state.data, o = { old: 0, weakFirst: 0 }; YG.scSlots(d).forEach(s => { const r = YG.scRank(d, s, 'future'); o.old += r.filter(x => x.pl.age > 24).length; const low = x => x.ev.total < 50 || (x.pl.age && x.pl.age <= 17 && (x.ev.fit == null || x.ev.fit < 45) && !(x.pl.src && x.pl.src.focus)); const m = YG.scShownOrder(d, r, 'future').filter(x => !x.ev.wb); const iw = m.findIndex(low), is = m.map(x => !low(x)).lastIndexOf(true); if (iw >= 0 && is > iw) o.weakFirst++; }); return o; });
  ok('future rules', !ft.old && !ft.weakFirst, JSON.stringify(ft));
  // Fable 3차 #6: the release mod-world.js carries no dump / replay; the dev file brings them
  const relW = fs.readFileSync(path.join(LIVE, 'mod-world.js'), 'utf8');
  ok('release has no dev tools', !/clipboard|Ctrl\+Alt\+Shift|function dump\(/.test(relW) && !fs.existsSync(path.join(LIVE, 'mod-worlddev.js')), 'mod-world.js');
  await pg.addScriptTag({ path: path.resolve(__dirname, '../scout-dev/mod-worlddev.js') });
  const dmp = await pg.evaluate(() => { if (!YG.mods.worlddev) return { skip: 1 }; const o = YG.mods.worlddev.dump(YG.state.data); const sl = YG.scSlots(YG.state.data)[0], shown = YG.scShownOrder(YG.state.data, YG.scRank(YG.state.data, sl, 'now'), 'now').slice(0, 10).map(x => x.pl.name), dm = o.rows.filter(r => r.slot === sl.k && r.purpose === 'now').map(r => r.name);
    return { n: o.rows.length, pu: [...new Set(o.rows.map(r => r.purpose))].length, keys: Object.keys(o.rows[0] || {}).length, ca: o.rows.every(r => r.CA === null), same: JSON.stringify(shown) === JSON.stringify(dm), basis: o.basis, pitch: o.pitch.length }; });
  ok('dump', dmp.skip || dmp.n > 20 && dmp.pu === 3 && dmp.ca && dmp.same && dmp.basis, JSON.stringify(dmp));
  const snp = await pg.evaluate(() => { const o = YG.mods.worlddev.dump(YG.state.data); if (!o.stages) return { skip: 1 }; const g = o.stages.filter(x => x.purpose === "now"); return { n: o.stages.length, elig: g.reduce((a, x) => a + Object.keys(x.elig || {}).length, 0), top5: g.every(x => x.top5.length <= 5 && x.top5.every(id => id == null || (id in x.elig))), st: g.filter(x => x.starter != null).length, gs: g.length }; });
  ok("snapshot", snp.skip || (snp.n > 0 && snp.elig > 0 && snp.top5 && snp.st > 0), JSON.stringify(snp));
  // Two-digit ranks and visible map labels stay single-line at every width.
  for (const WD of [1280, 1600, 1920]) { await pg.setViewportSize({ width: WD, height: 1000 });
    await pg.evaluate(()=>{YG.state.scTab='rank';YG.state.scPurpose='now';YG.renderScout(YG.data());});
    await pg.locator('#view-scout .sm-axes [data-sm-axis=base]').click();
    await expandRows(pg);
    await pg.locator('#view-scout .sm-map .sm-name').first().waitFor();
    await pg.evaluate(()=>document.fonts.ready);
    const wr=await pg.evaluate(()=>{
      const lh = el => parseFloat(getComputedStyle(el).lineHeight) || parseFloat(getComputedStyle(el).fontSize) * 1.3;
      const no = [...document.querySelectorAll('#view-scout [data-sm-row] .sm-no')], nm = [...document.querySelectorAll('#view-scout .sm-map .sm-name')];
      const r = { rows: no.length, big: no.filter(x => parseInt(x.textContent)>=10).length, noWrap: no.filter(x => x.getBoundingClientRect().height > lh(x) * 1.5).length, names: nm.length, nmWrap: nm.filter(x => x.getBoundingClientRect().height > lh(x) * 1.5).length };
      return {...r,visible:no.concat(nm).every(x=>x.getBoundingClientRect().width>0&&x.scrollWidth<=x.clientWidth+1)}; });
    ok('wrap ' + WD, wr.visible && wr.big > 0 && !wr.noWrap && wr.names > 0 && !wr.nmWrap, JSON.stringify(wr)); }
  const strip = await pg.evaluate(() => { YG.state.scTab = 'world'; YG.renderScout(YG.state.data); return (document.querySelector('#view-scout .wd-strip') || {}).textContent || ''; });
  ok('done strip', /반영 중/.test(strip) && /후보 302명/.test(strip) && /다시 훑기/.test(strip), strip.slice(0, 100));
  await pg.evaluate(()=>{YG.state.scTab='rank';YG.renderScout(YG.data());});
  await expandRows(pg);
  const chip=await pg.evaluate(()=>{
    const by=new Map(YG.scModel(YG.data()).list.map(x=>[x.key,x]));
    for(const row of document.querySelectorAll('#view-scout .sm-table [data-sm-row]')){
      const k=row.dataset.smRow,p=by.get(k),lg=p?.lg||p?.raw.division;
      if(!p?.src.world||!/리그 원|챔피언십|프리미어 리그|리그 투/.test(lg))continue;
      row.querySelector('[data-sm-pick]').click();
      const file=document.querySelector('#view-scout .sm-file');
      return Number(file?.dataset.smKey===k&&file.innerText.includes(lg));
    }
    return 0;
  });
  ok('league chip', chip > 0, chip + ' selected player file shows the matching league');
  // our own club never; the source switch takes them out
  const mine = await pg.evaluate(() => { const d = YG.state.data, M = YG.scModel(d), mn = {}; M.mine.forEach(x => mn[x.name] = 1); return M.list.filter(x => mn[x.name]).length; });
  ok('no own', mine === 0, mine + ' of ours in the pool');
  const off = await pg.evaluate(() => { const o = YG.scSrcOn(); o.world = 0; YG.saveJson('yagobi.scsrc', o); YG.state.scM = null; const n = YG.scModel(YG.state.data).list.filter(x => x.src.world && !x.src.list && !x.src.search && !x.src.scouted && !x.src.focus).length; o.world = 1; YG.saveJson('yagobi.scsrc', o); YG.state.scM = null; return n; });
  ok('switch', off === 0, off + ' world-only left with 🌍 off');
  // a restarted 야고비 (DLL memory empty) keeps the stored list
  W({ state: 'idle', pct: 0, leagues: 0, kept: 0, seen: 0, at: 0 }); await pg.reload();
  for (let i = 0; i < 30; i++) { await sleep(400); if (await pg.evaluate(() => !!(window.YG && YG.state && YG.state.data && YG.state.data.club)).catch(() => false)) break; }
  await pg.evaluate(() => { YG.state.scTab = 'world'; YG.navGo('scout'); }); await sleep(1500);
  const kept = await pg.evaluate(() => { YG.state.scM = null; return YG.scModel(YG.state.data).pool.filter(x => x.src.world).length; });
  ok('reload keeps', kept === 302, kept + ' after restart');
  // world-attr-v1: a save that shows attributes (masking off) keeps them for 🌍 men → rated, not 성적만
  const wa = await pg.evaluate(() => { const d = YG.state.data, k = YG.careerKey(d, 'scworld'), A = JSON.parse(localStorage.getItem(k));
    const ak = ['Finishing', 'Composure', 'OffTheBall', 'Pace', 'Acceleration', 'Dribbling', 'Technique', 'FirstTouch', 'Passing', 'Vision', 'Decisions', 'Anticipation'];
    A.ak = ak; A.p.forEach((r, i) => { r[20] = i % 2 ? ak.map(() => String.fromCharCode(64 + 10 + i % 7)).join('') : null; }); localStorage.setItem(k, JSON.stringify(A));
    YG.state.scWorld = null; YG.state.scM = null; const pool = YG.scModel(d).pool.filter(x => x.src.world);
    const withA = pool.filter(x => x.attrs), blind = pool.filter(x => YG.scWBlind ? YG.scWBlind(x) : !x.attrs);
    return { n: pool.length, withA: withA.length, blindOfRated: withA.filter(x => blind.indexOf(x) >= 0).length, val: withA[0] && withA[0].attrs.Pace, att: (YG.scWorldMeta(d) || {}).att }; });
  ok('world attrs', wa.withA > 0 && wa.withA < wa.n && !wa.blindOfRated && wa.val >= 10 && wa.att === wa.withA, JSON.stringify(wa));
  // sl-all-v1 + stats-probe-v1: FM's 영입 명단 tick (any list) → 📋 source too; visible season numbers decode by key
  const ws = await pg.evaluate(() => { const d = YG.state.data, k = YG.careerKey(d, 'scworld'), A = JSON.parse(localStorage.getItem(k));
    A.p.forEach((r, i) => { while (r.length < 21) r.push(null); if (i % 5 === 0) { r[21] = 1; r[22] = [12, 71.5, null, 40, 25, 30, 22, 18, 55, 9, 60]; } }); localStorage.setItem(k, JSON.stringify(A));
    YG.state.scWorld = null; YG.state.scM = null; const pool = YG.scModel(d).pool.filter(x => x.src.world);
    const sl = pool.filter(x => x.src.list), st = pool.filter(x => x.raw && x.raw.st);
    return { sl: sl.length, st: st.length, svp: st[0] && st[0].raw.st.svp, xgp: st[0] ? ('xgp' in st[0].raw.st) : null, meta: (YG.scWorldMeta(d) || {}).sl, want: A.p.filter((r, i) => i % 5 === 0).length }; });
  // sc-tune-7: GK numbers count — same rating, better goals prevented per 90 → better perf; no numbers → rating only as before
  const gk7 = await pg.evaluate(() => { const d = YG.state.data, M = YG.scModel(d), g = M.list.filter(x => x.groups.indexOf('GK') >= 0 && x.minutes >= 450 && x.rating != null);
    if (g.length < 4 || !YG.scPerf) return { skip: g.length };
    const base = g[0], mk = (v) => Object.assign({}, base, { svp: v }); g.forEach((x, i) => { x.svp = 60 + i; }); M.pct = {};
    const hi = YG.scPerf(M, mk(90), 'GK').perf, lo = YG.scPerf(M, mk(55), 'GK').perf, none = YG.scPerf(M, mk(null), 'GK').perf; g.forEach(x => { delete x.svp; }); M.pct = {};
    return { hi: Math.round(hi), lo: Math.round(lo), none: Math.round(none), n: g.length }; });
  ok('gk numbers', gk7.skip != null || (gk7.hi > gk7.lo && gk7.hi > gk7.none && gk7.none != null), JSON.stringify(gk7));
  // wd-filter-v1: 🌍 men narrowed by age / nationality; men on our 영입 명단 stay; the strip shows the filter row
  // attr-range-v1 (PC 가림 시험: FM '13-17' shown as 15): ranged 🌍 men keep the range in text and get a '추정' grade
  const ar = await pg.evaluate(async () => { const d = YG.state.data, k = YG.careerKey(d, 'scworld'), A = JSON.parse(localStorage.getItem(k)), ak = A.ak;
    A.p.forEach((r, i) => { if (r[20] && i % 4 === 1) r[20] = ak.map(() => 'K').join('') + '|' + ak.map(() => 'IM').join(''); }); localStorage.setItem(k, JSON.stringify(A));
    YG.state.scWorld = null; YG.state.scM = null; const pool = YG.scModel(d).pool.filter(x => x.src.world && x.attrR);
    let est = 0, rows = 0, sure = 0; YG.scSlots(d).forEach(s => YG.scRank(d, s, 'now').forEach(r => { if (r.pl.attrR && r.ev.fit != null && r.up != null && r.ev.estLo != null && ((r.up >= 12 && r.up + (r.ev.estLo - r.ev.total) < 11.5) || (r.up <= -12 && r.up + (r.ev.estHi - r.ev.total) > -11.5))) sure++; if (r.pl.attrR && r.ev.fit != null) { rows++; if (r.ev.estLo != null && r.ev.estLo <= r.ev.total + 0.05 && r.ev.estHi >= r.ev.total - 0.05) est++; } }));
    const t = pool[0] ? YG.scAttrT(pool[0], ak[0]) : null; const sl = YG.scSlots(d).find(s => YG.scRank(d, s, 'now').some(r => r.pl.attrR && r.ev.fit != null)); YG.state.scTab = 'rank'; YG.state.scPurpose = 'now'; YG.state.scSlot = sl && sl.k; YG.state.scMore = true; YG.renderScout(d); await new Promise(r => setTimeout(r, 600));
    const html = document.querySelector('#view-scout') ? document.querySelector('#view-scout').innerHTML : ''; YG.state.scMore = false; YG.state.scSlot = null;
    return { n: pool.length, t, mid: pool[0] && pool[0].attrs[ak[0]], rows, est, sure, mark: /sc-estm|≈ 범위 안|<small>추정/.test(html), shown: /추정/.test(html), rangeTxt: /9-13/.test(html) }; });
  ok('attr ranges', ar.n > 0 && ar.t === '9-13' && ar.mid === 11 && ar.rows > 0 && ar.est === ar.rows && ar.shown && !ar.sure, JSON.stringify(ar));
  // wd-filter-v2 (Fable 3차 #1 #4): per career; narrows only the scouting room's lists; one man keeps one grade; unknown values dropped
  const wf = await pg.evaluate(() => { const d = YG.state.data, k = YG.careerKey(d, 'worldf'), S = YG.state, sl = YG.scSlots(d)[0];
    const tot = () => { const o = {}; YG.scRank(d, sl, 'now').forEach(r => { o[r.pl.key] = r.ev.total; }); return o; };
    S.scM = null; const all = YG.scModel(d).pool.filter(x => x.src.world).length, t0 = tot();
    localStorage.setItem('yagobi.world.f', JSON.stringify({ age: 21 })); const legacy = YG.scWorldF(d) == null ? 1 : 0;
    localStorage.setItem(k, JSON.stringify({ age: 21 })); S.scM = null; const all2 = YG.scModel(d).pool.filter(x => x.src.world).length;
    S.scWfOn = true; let r1; try { r1 = YG.scRank(d, sl, 'now'); } finally { S.scWfOn = false; }
    const wo = r1.filter(r => r.pl.src.world && Object.keys(r.pl.src).length === 1), bad = wo.filter(r => !(r.pl.age <= 21)).length;
    const regrade = r1.filter(r => t0[r.pl.key] != null && Math.abs(t0[r.pl.key] - r.ev.total) > 0.05).length, others = YG.scRank(d, sl, 'now').length;
    localStorage.setItem(k, JSON.stringify({ lg: '없는 리그 XYZ' })); const drop = YG.scWorldF(d) == null && localStorage.getItem(k) == null ? 1 : 0;
    localStorage.removeItem(k); localStorage.removeItem('yagobi.world.f'); S.scM = null;
    return { n: wo.length, bad, all, all2, regrade, others, r1: r1.length, legacy, drop, row: !!(YG.mods.world && YG.mods.world.bar && /data-wdf="nat"/.test(YG.mods.world.bar(d))) }; });
  const wt = await pg.evaluate(async () => { const d = YG.state.data, out = []; for (const s of YG.scSlots(d)) { const so = YG.scShownOrder(d, YG.scRank(d, s, 'now'), 'now'), top = YG.scTop5(so, 'now', s); out.push(top.length && top.every(r => r.ev.wb) ? 0 : so.filter(r => r.ev.wb && top.indexOf(r) < 0 && !(YG.scBlocked && YG.scBlocked(r.pl))).length); }
    YG.state.scTab = 'rank'; YG.navGo('scout'); YG.state.scM = null; YG.renderScout(d); await new Promise(r => setTimeout(r, 800)); const w = document.querySelector('#view-scout .sc-watch'); return { need: out, shown: !!w && w.getBoundingClientRect().width>0 && !!w.querySelector("li"), li: w ? w.querySelectorAll('li').length : 0, small: w ? [...w.querySelectorAll('li')].filter(x => parseFloat(getComputedStyle(x).fontSize) < 12).length : 0 }; });
  ok('watch list', (wt.need.every(n => !n) || wt.shown) && wt.li <= 3 && !wt.small, JSON.stringify(wt));
  if (process.env.SHOTS) for (const w of [1280, 1600, 1920]) { await pg.setViewportSize({ width: w, height: 1100 }); await new Promise(r => setTimeout(r, 500)); await (await pg.$('#view-scout')).screenshot({ path: process.env.SHOTS + '/rank-' + w + '.png' }); }
  ok('world filter', wf.n > 0 && !wf.bad && wf.all === wf.all2 && !wf.regrade && wf.others > wf.r1 && wf.legacy && wf.drop && wf.row, JSON.stringify(wf));
  // sc-one-score-v1 (Fable 3차 #2): 지금 주전감 — grade = bar = the ▲/≈/▼ split's score, so a ▲ row never has a lower score than an ≈ row below it
  const one = await pg.evaluate(() => { const d = YG.state.data, o = { bad: 0, rows: 0 }; YG.scSlots(d).forEach(s => { const so = YG.scShownOrder(d, YG.scRank(d, s, 'now'), 'now').filter(r => !r.ev.wb && !YG.scBlocked?.(r.pl) && !r.pl.attrR); const up = so.filter(r => r.up != null && r.up >= 12), dn = so.filter(r => r.up != null && r.up < 12); o.rows += so.length; if (up.length && dn.length && Math.min(...up.map(r => r.ev.total)) < Math.max(...dn.map(r => r.ev.total)) - 0.05) o.bad++; }); return o; });
  ok('one score', one.rows > 0 && !one.bad, JSON.stringify(one));
  ok('world shortlist + stats', ws.sl > 0 && ws.st === ws.sl && ws.svp === 71.5 && ws.xgp === false && ws.meta === ws.want, JSON.stringify(ws));
  // old walk: strip says so
  await pg.evaluate(() => { const d = YG.state.data, k = YG.careerKey(d, 'scworld'), A = JSON.parse(localStorage.getItem(k)); A.date = '2027-05-01'; localStorage.setItem(k, JSON.stringify(A)); YG.state.scWorld = null; YG.state.scM = null; YG.state.scTab = 'world'; YG.renderScout(d); });
  await sleep(300);
  const old = await pg.evaluate(() => (document.querySelector('#view-scout .wd-strip') || {}).textContent || '');
  ok('old', /지났어요/.test(old), old.slice(0, 120));
  // 120+ days old: not used
  await pg.evaluate(() => { const d = YG.state.data, k = YG.careerKey(d, 'scworld'), A = JSON.parse(localStorage.getItem(k)); A.date = '2027-01-01'; localStorage.setItem(k, JSON.stringify(A)); YG.state.scWorld = null; YG.state.scM = null; });
  ok('stale unused', await pg.evaluate(() => YG.scModel(YG.state.data).pool.filter(x => x.src.world).length) === 0, 'rows older than 120 days ignored');
  await pg.close();
  // during a live match the button waits
  CTL({ mode: 'live', t0: Date.now() / 1000, speed: 30 }); W({ state: 'idle', pct: 0, leagues: 0, kept: 0, seen: 0, at: 0 });
  pg = await open(1600);
  const lv = await pg.evaluate(() => { const b2 = document.querySelector('#view-scout .wd-strip [data-wdgo]'); return b2 ? { dis: b2.disabled, t: b2.textContent } : null; });
  ok('live lock', lv && lv.dis && /경기 끝나고/.test(lv.t), JSON.stringify(lv));
  await pg.close();
  ok('no page errors', !errs.length, errs.slice(0, 3).join(' | '));
  await b.close(); srv.kill();
  const bad = rows.filter(r => !r[1]);
  rows.forEach(r => console.log((r[1] ? '✅' : '❌') + ' ' + r[0] + ' — ' + r[2]));
  console.log(bad.length ? bad.length + ' ❌ / ' + rows.length : 'ALL ' + rows.length + ' ✅');
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
