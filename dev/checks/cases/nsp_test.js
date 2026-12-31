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
  const sample=path.join(RUN,'nsp.json');
  fs.writeFileSync(sample,JSON.stringify(require('./r5_fixture.cjs').data('mid')));
  const srv = cp.spawn(process.env.NSP_PYTHON || 'python3', [SRV, String(PORT), LIVE, RUN], { stdio:'ignore', windowsHide:true, env:{...process.env,MOCK_LIVE:sample} });
  process.once('exit', () => { if (!srv.killed) srv.kill(); });
  for (let i = 0; i < 40; i++) { try { if ((await fetch('http://127.0.0.1:' + PORT + '/api/version')).ok) break; } catch (e) { } await sleep(250); }
  const b = await chromium.launch({channel: process.env.NSP_BROWSER || undefined}); const errs = [];
  for (const W of [1280, 1600, 1920]) {
    const pg = await b.newPage({ viewport: { width: W, height: 1000 } }); pg.on('pageerror', e => errs.push(String(e)));
    await pg.goto('http://127.0.0.1:' + PORT + '/api/version');
    await pg.evaluate(() => { localStorage.setItem('yagobi.whatsnew', '9.9.9'); localStorage.setItem('yagobi.v6.tour', '1'); localStorage.setItem('yagobi.v6', '1'); });
    await pg.goto('http://127.0.0.1:' + PORT + '/');
    let ready = false; for (let i = 0; i < 40 && !ready; i++) { await sleep(500); ready = await pg.evaluate(() => !!(window.YG && YG.state && YG.state.data && YG.state.data.club)).catch(() => false); }
    ok('setup' + W, ready, 'data loaded');
    await pg.evaluate(() => { document.querySelectorAll('.celebrate,.modal').forEach(x => x.remove()); YG.navGo('nsp'); });
    // sp-plan (12-19): 여름 계획 shows the 자리 카드 first; the old pitch board sits in the '전술판' fold → open it once (UI.fold persists).
    for (let i = 0; i < 20; i++) { await sleep(300); if (await pg.evaluate(() => { if (document.querySelector('#view-nsp .ns-pitch')) return true; const t = document.querySelector('#view-nsp [data-sp-tools="pitch"]'); if (t) t.click(); return false; })) break; }
    ok('open' + W, await pg.evaluate(() => !!document.querySelector('#view-nsp .ns-pitch')), 'board drawn');
    // nsp-form-v2: the 전술 연구실's tactics (now + saved, one lopsided) join the picker; every option is drawn below
    await pg.evaluate(() => { const d = YG.state.data, k = YG.careerKey(d, 'tactic'), R = ids => { const o = {}; ids.split(' ').forEach(x => { o[x] = { ip: 'n_x', oop: 'n_x' }; }); return o; };
      localStorage.setItem(k, JSON.stringify({ cur: { name: '내 4-2-3-1 압박', form: '4-2-3-1', st: 'press', roles: R('GK_C D_L D_LC D_RC D_R DM_LC DM_RC AM_L AM_C AM_R ST_C') },
        saved: [{ name: '5-3-2 잠그기', form: '5-3-2', st: 'press', roles: R('GK_C D_L D_LC D_C D_RC D_R M_LC M_C M_RC ST_LC ST_RC') }, { name: '변칙 3-1-3-3', form: '3-4-3', st: 'press', roles: R('GK_C D_LC D_C D_RC DM_L M_LC M_C AM_R AM_LC ST_C ST_RC') }, { name: '깨진 전술', form: '4-4-2', roles: R('GK_C D_L D_LC') }] }));
      YG.mods.nsp.paint(d); });
    const forms = await pg.evaluate(() => [...document.querySelectorAll('#nsForm option')].map(o => o.value));
    ok('labforms' + W, ['lab:내 4-2-3-1 압박', 'lab:5-3-2 잠그기', 'lab:변칙 3-1-3-3'].every(v => forms.indexOf(v) >= 0) && !forms.some(v => /깨진/.test(v)), forms.filter(v => /^lab:/.test(v)).join(' | '));
    ok('forms' + W, forms.length >= 20, forms.length + ' shapes');
    for (const f of forms) {
      await pg.evaluate(f => { const s = document.getElementById('nsForm'); s.value = f; s.dispatchEvent(new Event('change', { bubbles: true })); }, f);
      const r = await pg.evaluate(() => { const pt = document.querySelector('#view-nsp .ns-pitch').getBoundingClientRect(); const R = [...document.querySelectorAll('#view-nsp .ns-slot')].map(x => x.getBoundingClientRect()); let ov = 0, out = 0;
        for (let i = 0; i < R.length; i++) { const a = R[i]; if (a.left < pt.left - 1 || a.right > pt.right + 1 || a.top < pt.top - 1 || a.bottom > pt.bottom + 1) out++; for (let j = i + 1; j < R.length; j++) { const c = R[j]; if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) ov++; } }
        return { n: R.length, ov, out }; });
      ok('form ' + W + ' ' + f, r.n === 11 && !r.ov && !r.out, JSON.stringify(r));
    }
    // 변칙 포메이션 (jacob 12-09): odd FM elevens drawn from FM's own line-up, then kept on the board with '이 모양 저장'
    const ODD = { '3-1-3-3 비대칭': 'GK CB CB CB RWB CDM CM CM LW CAM ST', '2-3-5': 'GK CB CB CDM CDM CDM LW RW CAM ST ST', '4-6-0': 'GK LB CB CB RB CDM CM CM CAM CAM CM', '4-1-2-1-2 좁게': 'GK LB CB CB RB CDM CM CM CAM ST ST',
      '3-3-4': 'GK CB CB CB CDM CM CM LW RW ST ST', '한쪽 윙백': 'GK CB CB CB LB CDM CM CM RW ST ST', '5-0-5': 'GK LB CB CB CB RB LW CAM CAM RW ST', '4-2-4 박스': 'GK LB CB CB RB CDM CDM LW RW ST ST' };
    for (const nm of Object.keys(ODD)) {
      const r = await pg.evaluate(([nm, pos]) => { const d = YG.state.data, k = YG.careerKey(d, 'nsplan'); localStorage.removeItem(k); d._lu0 = d._lu0 || d.lineup; d._fm0 = d._fm0 || d.formation; d.formation = nm; d.lineup = pos.split(' ').map((p, i) => ({ pos: p, index: i, name: (d._lu0[i] || {}).name }));
        YG.mods.nsp.paint(d); const meas = () => { const pt = document.querySelector('#view-nsp .ns-pitch').getBoundingClientRect(); const R = [...document.querySelectorAll('#view-nsp .ns-slot')].map(x => x.getBoundingClientRect()); let ov = 0, out = 0;
          for (let i = 0; i < R.length; i++) { const a = R[i]; if (a.left < pt.left - 1 || a.right > pt.right + 1 || a.top < pt.top - 1 || a.bottom > pt.bottom + 1) out++; for (let j = i + 1; j < R.length; j++) { const c = R[j]; if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) ov++; } } return { n: R.length, ov, out }; };
        const A = meas(); const b = document.querySelector('[data-nsshape="save"]'); if (b) b.dispatchEvent(new MouseEvent('click', { bubbles: true })); const sel = (document.getElementById('nsForm') || {}).value || ''; const B = meas();
        const keep = YG.mods.nsp.formNeed(d, JSON.parse(localStorage.getItem(k) || '{}')).need, live = YG.scAutoNeed(d), same = Object.keys(live).every(x => keep[x] === live[x]);
        localStorage.removeItem(k); return { A, B, sel, same }; }, [nm, ODD[nm]]);
      ok('odd ' + W + ' ' + nm, r.A.n === 11 && !r.A.ov && !r.A.out && /^my:/.test(r.sel) && r.B.n === 11 && !r.B.ov && !r.B.out && r.same, JSON.stringify(r));
    }
    // nsp-drag-v1 (jacob 12-09 '드래그로 포메 변경'): spots dragged / clicked to FM grid cells; 40 random moves stay 11 spots, no overlap, in and out of edit mode
    const DR = await pg.evaluate(() => { const d = YG.state.data, m = YG.mods.nsp, k = YG.careerKey(d, 'nsplan'), q = s => document.querySelector('#view-nsp ' + s), clk = e => e && e.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      localStorage.removeItem(k); m.ui.edit = false; const sel = document.getElementById('nsForm'); sel.value = '4-2-3-1'; sel.dispatchEvent(new Event('change', { bubbles: true }));
      const meas = () => { const pt = q('.ns-pitch').getBoundingClientRect(); const R = [...document.querySelectorAll('#view-nsp .ns-slot')].map(x => x.getBoundingClientRect()); let ov = 0, out = 0;
        for (let i = 0; i < R.length; i++) { const a = R[i]; if (a.left < pt.left - 1 || a.right > pt.right + 1 || a.top < pt.top - 1 || a.bottom > pt.bottom + 1) out++; for (let j = i + 1; j < R.length; j++) { const c = R[j]; if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) ov++; } } return { n: R.length, ov, out }; };
      const o = { bad: [] }; clk(q('[data-nsedit]')); o.form = (document.getElementById('nsForm') || {}).value; o.cells = document.querySelectorAll('#view-nsp .ns-cell').length;
      // click move: a striker to the first free cell of the AM row
      const h = q('[data-nsmv^="ST_"]'), from = h && h.getAttribute('data-nsmv'); clk(h); const cell = q('[data-nscell^="AM_"]'), to = cell && cell.getAttribute('data-nscell'); clk(cell); o.click = !!q('[data-nsmv="' + to + '"]') && !q('[data-nsmv="' + from + '"]');
      // drag move
      const h2 = q('[data-nsmv^="D_"]'), f2 = h2 && h2.getAttribute('data-nsmv'), c2 = q('[data-nscell^="DM_"]'), t2 = c2 && c2.getAttribute('data-nscell'), dt = new DataTransfer();
      h2.dispatchEvent(new DragEvent('dragstart', { bubbles: true, dataTransfer: dt })); c2.dispatchEvent(new DragEvent('dragover', { bubbles: true, cancelable: true, dataTransfer: dt })); c2.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt }));
      o.drag = !!q('[data-nsmv="' + t2 + '"]') && !q('[data-nsmv="' + f2 + '"]');
      o.gk = !q('[data-nsmv^="GK"]') && !q('[data-nscell^="GK"]') && !q('[data-nscell="ST_L"]') && !q('[data-nscell="ST_R"]');
      let seed = 7; const rnd = n => { seed = (seed * 9301 + 49297) % 233280; return Math.floor(seed / 233280 * n); };
      for (let i = 0; i < 40; i++) { const H = [...document.querySelectorAll('#view-nsp [data-nsmv]')], C = [...document.querySelectorAll('#view-nsp [data-nscell]')]; if (!H.length || !C.length) { o.bad.push('none ' + i); break; }
        m.edMove(d, H[rnd(H.length)].getAttribute('data-nsmv'), C[rnd(C.length)].getAttribute('data-nscell')); m.paint(d); const r = meas(); if (r.n !== 11 || r.ov || r.out) o.bad.push(i + ':' + JSON.stringify(r)); }
      clk(q('[data-nsedit]')); const r2 = meas(); if (r2.n !== 11 || r2.ov || r2.out) o.bad.push('after:' + JSON.stringify(r2)); o.kept = (document.getElementById('nsForm') || {}).value === o.form && !q('.ns-cell');
      const S = JSON.parse(localStorage.getItem(k) || '{}'), sh = (S.shapes || [])[0]; o.saved = !!(sh && sh.ids && sh.ids.length === 11 && new Set(sh.ids).size === 11);
      localStorage.removeItem(k); sel.value = 'auto'; sel.dispatchEvent(new Event('change', { bubbles: true })); return o; });
    ok('drag ' + W, /^my:4-2-3-1 변형/.test(DR.form) && DR.cells === 13 && DR.click && DR.drag && DR.gk && !DR.bad.length && DR.kept && DR.saved, JSON.stringify(DR).slice(0, 300));
    await pg.evaluate(() => { const d = YG.state.data; if (d._lu0) { d.lineup = d._lu0; d.formation = d._fm0; delete d._lu0; delete d._fm0; } localStorage.removeItem(YG.careerKey(d, 'nsplan')); YG.mods.nsp.paint(d); });
    if (W !== 1600) { await pg.close(); continue; }
    await pg.evaluate(() => { const s = document.getElementById('nsForm'); s.value = 'auto'; s.dispatchEvent(new Event('change', { bubbles: true })); });
    // odd data never breaks the board
    // bo-now-v1: before season end the board opens on 지금 시즌 · 보강 (mod-nspnow.js, lazy) → load it first, it must hold the same 11 spots
    await pg.evaluate(() => new Promise(r => { if (YG.mods.nspnow) return r(); YG.loadMod('nspnow', r); setTimeout(r, 4000); }));
    const C = await pg.evaluate(() => { const R = {}, base = YG.state.data, cl = x => JSON.parse(JSON.stringify(x)), m = YG.mods.nsp;
      const run = (k, f) => { try { const d = cl(base); f(d); const h = m.html(d); R[k] = { slots: (h.match(/class="ns-slot /g) || []).length, err: /그리지 못했/.test(h) }; } catch (e) { R[k] = { err: e.message }; } };
      run('base', d => { }); run('empty', d => { d.squad = []; d.lineup = []; }); run('nomarket', d => { delete d.market; delete d.youth; delete d.training; delete d.injuries; });
      run('wb', d => { d.formation = '3-4-3'; d.lineup = ['GK', 'CB', 'CB', 'CB', 'RWB', 'LWB', 'CM', 'CM', 'RW', 'LW', 'ST'].map(p => ({ pos: p })); });
      run('mid', d => { d.gameDate = '2027-01-10'; d.seasonComplete = false; }); run('pre', d => { d.gameDate = '2027-07-20'; d.seasonComplete = false; });
      run('nodate', d => { delete d.gameDate; }); run('badform', d => { d.formation = 'weird'; d.lineup = []; }); run('noage', d => { (d.squad || []).forEach(p => { delete p.age; delete p.contract; delete p.card; delete p.rating; }); });
      run('noname', d => { d.squad = (d.squad || []).concat([{ pos: 'CB' }, { name: '', pos: 'ST' }]); });
      YG.mods.nsp.paint(base); return R; });
    Object.keys(C).forEach(k => ok('data ' + k, C[k].slots === 11 && !C[k].err, JSON.stringify(C[k])));
    // Fable 12-09 review: calendar-year leagues, FM's loan flag, English-only rules, home-grown among the 25, promotion, GK age, pinned out of place, one hole line, one calculator
    const F = await pg.evaluate(() => { const R = {}, base = YG.state.data, cl = x => JSON.parse(JSON.stringify(x)), m = YG.mods.nsp, Y = YG;
      const sq = d => (d.squad || []).filter(p => p && p.name);
      try { const d = cl(base); d.season = '2027'; d.gameDate = '2027-12-05'; d.seasonComplete = true; const p = sq(d).filter(p => !p.loanedIn)[0]; p.contract = '2027-12-31'; const L = m.plan(d);
        R.cal = L.P.tg.lab === '2028' && L.P.tg.T === '2028-01-01' && L.P.go.some(x => x.n === Y.cleanName(p.name) && x.kind === 'contract'); R.calI = L.P.tg.lab + ' ' + L.P.go.length; } catch (e) { R.calI = e.message; }
      try { const d = cl(base); d.market = Object.assign({}, d.market, { arrivals: [] }); const ps = sq(d).filter(p => !p.keeper).slice(3, 5); ps.forEach(p => { p.loanedIn = true; p.loanFrom = '테스트 FC'; }); const L = m.plan(d);
        R.loan = ps.every(p => L.P.go.some(x => x.n === Y.cleanName(p.name) && x.kind === 'loanback' && /테스트 FC/.test(x.why) && /임대 끝/.test(x.why))); } catch (e) { R.loan = e.message; }
      R.lg = [Y.regLeague({ division: '스코틀랜드 프리미어십' }), Y.regLeague({ division: 'Scottish Premiership' }), Y.regLeague({ division: '러시아 프리미어 리그' }), Y.regLeague({ division: '프리미어리그' }), Y.regLeague({ division: 'Sky Bet League One' }), Y.regLeague({ division: '리그 투' }), Y.regLeague({ division: 'Premier League', nation: '이집트' })].join(',');
      try { const d = cl(base); d.division = '스코틀랜드 프리미어십'; const h = m.html(d); R.scot = !/리그 명단 25명|자국 육성 8명/.test(h); } catch (e) { R.scot = e.message; }
      try { const d = cl(base); d.division = '프리미어리그'; d.careerSeasons = []; d.table = []; d.training = { players: sq(d).slice(0, 3).map(p => ({ name: p.name, homeGrown: '팀에서 훈련 받은 선수(0-21)' })) }; const h = m.html(d);
        R.hg = /비육성은 늘 17명까지/.test(h) && !/비육성은 \d+명까지/.test(h); } catch (e) { R.hg = e.message; }
      try { const d = cl(base); d.division = '리그 원'; d.careerSeasons = [{ club: d.club, season: d.season, current: true, outcome: '승격' }]; const h = m.html(d);
        R.promo = /다음 시즌 리그/.test(h) && /챔피언십 명단 25명/.test(h); const d2 = cl(base); d2.division = '리그 원'; d2.careerSeasons = []; d2.table = []; R.efl = /리그 원 명단 22명/.test(m.html(d2)); } catch (e) { R.promo = e.message; }
      try { const d = cl(base); const ks = sq(d).filter(p => p.keeper); ks.forEach((p, i) => { p.age = i ? 24 : 32; p.rating = 7.2; p.card = 72; p.contract = '2030-06-30'; p.loanedIn = false; }); const L = m.plan(d), g = L.SP.filter(s => s.k === 'GK')[0];
        R.gk = g && g.lv !== 'bad'; R.gkI = g && (g.lv + ' ' + g.why.join('/')); } catch (e) { R.gk = e.message; }
      try { const d = cl(base), k = Y.careerKey(d, 'nsplan'), cb = m.plan(d).SP.filter(s => s.k === 'CB' && s.st)[0].st.x.n; localStorage.setItem(k, JSON.stringify({ form: 'auto', pins: { auto: { ST1: [cb, null] } } }));
        const L = m.plan(d), st = L.SP.filter(s => s.id === 'ST1')[0]; R.pinOff = st.st.x.n === cb && st.lv !== 'good' && st.why.some(w => /원래 센터백/.test(w)); localStorage.removeItem(k); } catch (e) { R.pinOff = e.message; }
      try { const d = cl(base); d.squad = sq(d).filter(p => Y.dkPos(p.pos) !== 'CB' || p.keeper); d.lineup = []; const h = m.html(d); R.hole = (h.match(/data-nsdone="hole-CB"/g) || []).length === 1 && /센터백 주전감 2명/.test(h); if (!R.hole) R.hole = (h.match(/hole-[A-Z]+/g) || []).join(',') + ' ' + ((h.match(/센터백[^<]{0,20}/g)) || []).join('|') + ' form=' + JSON.stringify(m.formNeed(d, {}).need); } catch (e) { R.hole = e.message; }
      try { const d = cl(base); d.seasonComplete = true; const U = Y.dkUrgent(d), C = Y.dkCheck(d); R.one = U.nsp === 1 && U.rows.length >= C.rows.length; const d2 = cl(base); d2.seasonComplete = false; R.one = R.one && !Y.dkUrgent(d2).nsp; } catch (e) { R.one = e.message; }
      m.paint(base); return R; });
    ok('fable cal', F.cal === true, '캘린더 리그 → 2028, 12월 계약 끝: ' + F.calI); ok('fable loan', F.loan === true, 'loanedIn/loanFrom → 임대 끝 ' + F.loan);
    ok('fable league', F.lg === ',,,pl,l1,l2,', 'regLeague ' + F.lg); ok('fable scot', F.scot === true, 'no English rule in Scotland'); ok('fable hg', F.hg === true, 'non-HG wording ' + F.hg);
    ok('fable promo', F.promo === true && F.efl === true, 'promotion → 챔피언십 · EFL 22 ' + F.promo + ' ' + F.efl); ok('fable gk', F.gk === true, 'GK 33 not red: ' + F.gkI);
    ok('fable pin', F.pinOff === true, 'pinned CB at ST warns ' + F.pinOff); ok('fable hole', F.hole === true, 'one hole line per position ' + F.hole); ok('fable one', F.one === true, 'dkUrgent follows the board after the season ' + F.one);
    // nsp-rec-v1 (jacob 12-09 '스카우팅이랑 연계해서 빈자리 추천'): a red/yellow spot opens the scouting ranking for that place; '계획에 넣기' pins the man there
    // Force a genuine empty position. Keep the rest of this fictional squad
    // intact and restore it before the existing manager-actions scenarios.
    const SCL=Array.from({length:4},(_,i)=>({
      id:55800+i,name:'가상 골키퍼 '+(i+1),club:'하늘 구단',age:23+i,pos:'GK',keeper:true,apps:20,minutes:1800,rating:7,
      valueMin:'£50K',valueMax:'£100K',wage:500,contract:'2028-06-30',
      attrs:Object.fromEntries('AerialReach CommandOfArea Communication Handling Kicking OneOnOnes Reflexes RushingOut Throwing Agility Positioning'.split(' ').map(k=>[k,11+i]))
    }));
    for (const withPool of [false, true]) {
    const RC = await pg.evaluate(async ([withPool,SCL])=>{
      const d=YG.state.data,m=YG.mods.nsp;
      const prior={squad:d.squad,scouting:d.scouting,scouted:d.scouted,scoutSearch:d.scoutSearch};
      d.squad=d.squad.filter(p=>!p.keeper&&!/^GK/.test(p.pos||''));
      d.scouting=withPool?SCL:[];d.scouted=[];d.scoutSearch=[];
      YG.state.scM=null;m.ui.edit=false;m.ui.rec=null;m.paint(d);
      const q = s => document.querySelector('#view-nsp ' + s), clk = e => e && e.dispatchEvent(new MouseEvent('click', { bubbles: true })), o = {};
      o.pool = (d.scouting || []).length + (d.scouted || []).length + (d.scoutSearch || []).length;
      const hd = q('.ns-sp.recb[data-nsrec^="GK"]'); o.has = !!hd; const sid = hd && hd.getAttribute('data-nsrec'); clk(hd); o.open = !!q('.ns-recp'); o.rows = document.querySelectorAll('#view-nsp .ns-rr').length; o.none = !!q('.ns-recp .ns-none');
      const nm = q('.ns-rr .ns-ri2 b'); o.name = nm && nm.textContent; clk(q('[data-nsrecin="0"]')); o.closed = !q('.ns-recp');
      o.pinned = !!(o.name && [...document.querySelectorAll('#view-nsp [data-nsslot="' + sid + '"][data-nsj="0"] [data-nsn]')].some(e => e.getAttribute('data-nsn') === o.name || (e.getAttribute('title') || '').indexOf(o.name) === 0));   // sp-plan: a pinned target is stored by its ref (id/name·club·age), the chip title keeps the name
      const td = q('[data-nsgo^="rec:"]'); clk(td); o.todo = !td || !!q('.ns-recp'); clk(q('.ns-recp [data-nsrec=""]'));
      localStorage.removeItem(YG.careerKey(d, 'nsplan')); Object.assign(d,prior);YG.state.scM=null;m.ui.rec=null;m.paint(d); return o; }, [withPool, SCL]);
    ok('rec ' + (withPool ? 'pool' : 'empty'), RC.has && RC.open && (withPool ? RC.pool > 0 && RC.rows > 0 && RC.closed && RC.pinned : !RC.pool && RC.none) && RC.todo, JSON.stringify(RC));
    }
    // the manager's own moves
    const M = await pg.evaluate(() => { const q = s => document.querySelector('#view-nsp ' + s), clk = e => e && e.dispatchEvent(new MouseEvent('click', { bubbles: true })), o = {};
      // manager-actions-r12. Exactly one spare goalkeeper, a renewable contract and one dated task.
      // Use a private scenario so these inputs cannot change the earlier 11-slot and rec checks.
      const base=YG.state.data,mod=YG.mods.nsp;
      const d={...base,squad:base.squad.map((p,i)=>i===1?{...p,contract:'2027-06-30'}:p),
        youth:{...(base.youth||{}),intakeDays:40}};
      d.squad.push({id:99171,name:'Nero Standby',keeper:true,pos:'GK',age:22,minutes:0,starts:0,apps:0,
        contract:'2029-06-30',card:36,wage:310});
      mod.paint(d);
      const read=()=>YG.loadJson(YG.careerKey(d,'nsplan'),{});
      const chip=q('.ns-chips [data-nsn="Nero Standby"]'),target='[data-nsslot="GK1"][data-nsj="1"]';
      o.n=chip?.dataset.nsn;
      clk(chip);clk(q(target));
      o.pin=q(target)?.textContent||'';
      o.bound=q(target+' .ns-chip.pin')?.dataset.nsn===o.n && read().pins?.auto?.GK1?.[1]===o.n;
      clk(q('[data-nsreset]'));
      o.reset=!q('[data-nsreset]')&&!q(target+' .ns-chip.pin')&&!read().pins?.auto?.GK1?.[1];
      const k=q('[data-nskeep]');o.kept=k?.dataset.nskeep;clk(k);
      o.keepOn=q('.ns-tg.on[data-nskeep]')?.dataset.nskeep===o.kept && !!read().keep?.[o.kept];
      clk(q('[data-nsadd]')); const a = document.getElementById('nsAddN'); if (a) { a.value = '테스트 선수'; document.getElementById('nsAddK').value = 'ST'; clk(q('[data-nsaddok]')); } o.add = !!q('[data-nsn="테스트 선수"]');
      clk(q('[data-nsn="테스트 선수"]')); clk(q('[data-nsslot="ST1"][data-nsj="0"]')); o.addPin = !!q('[data-nsslot="ST1"][data-nsj="0"] [data-nsn="테스트 선수"]');
      const task='yi-'+d.season,button='[data-nsdone="'+task+'"]';
      clk(q(button));
      o.done=!!q('.ns-td.ok '+button) && !!read().done?.[task];
      clk(q(button));
      o.undone=!!q(button)&&!q('.ns-td.ok '+button)&&!read().done?.[task];
      clk(q(button));
      const S=read();o.saved=!!(S.add?.some(x=>x.n==='테스트 선수')&&S.done?.[task]&&S.keep?.[o.kept]);
      mod.paint(base);
      return o; });
    ok('pin', M.bound && M.n && M.pin.indexOf(M.n.split(' ').slice(-1)[0]) >= 0, 'pinned ' + M.n + ' → ' + M.pin);
    ok('reset', M.reset, 'reset clears the pins'); ok('keep', M.kept && M.keepOn, 'keep toggles ' + M.kept); ok('add', M.add && M.addPin, 'own entry added and pinned');
    ok('done', M.done && M.undone, 'to-do ticks and clears'); ok('saved', M.saved, 'plan stored per career');
    await pg.close();
  }
  ok('errors', !errs.length, errs.slice(0, 3).join(' | '));
  await b.close(); srv.kill();
  const bad = rows.filter(r => !r[1]); rows.filter(r => !r[1] || process.env.V).forEach(r => console.log((r[1] ? 'ok  ' : 'FAIL') + ' ' + r[0] + ' · ' + r[2]));
  console.log('nsp: ' + (rows.length - bad.length) + '/' + rows.length + ' pass'); process.exit(bad.length ? 1 : 0);
})();
