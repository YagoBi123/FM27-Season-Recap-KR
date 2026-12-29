/* node dev/checks/side_regression.cjs [live-dir]
   Offline. Real modules, synthetic clubs, and a minimal document/host. */
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict');
const roots = process.argv[2] ? [path.resolve(process.argv[2])] :
  ['ai/SeasonRecapAI', 'basic/SeasonRecap'].map(x => path.resolve(__dirname, '../..', x, 'live'));
const noop = () => {};
const day = '2031-10-20';
const team = (club = '별숲', career = '창공') => ({
  club, career, version: 1, gameDate: day, season: '2031/32', squad: [],
  status: {}, next: [], log: [], archiveRows: [], todo: club + '의 할 일'
});
const result = { date: day, opp: '이슬', home: false, gf: 2, ga: 1, res: 'W', comp: '은하 컵', lg: false };
const report = (club, form) => ({
  id: form, date: day, home: result.opp, away: club, mineHome: false,
  hs: 1, as: 2, form, comp: result.comp, season: '2031/32'
});

function windowFor(read) {
  let current = { k: 't', t: 0 }, checks = 0, measures = 0, sends = 0;
  const cfg = { size: 'full', last: 'full', place: 'right' };
  const listeners = {}, pending = {}, errors = [];
  const root = { innerHTML: '', firstElementChild: {
    style: {}, getBoundingClientRect() { measures++; return { height: cfg.size === 'fold' ? 60 : 500 }; }
  }};
  const document = {
    hidden: false, body: { classList: { toggle: noop } },
    getElementById: () => true,
    createElement: () => ({get textContent() { return this.innerHTML.replace(/<[^>]+>/g, ''); }}),
    addEventListener(n, f) { (listeners[n] ||= []).push(f); }
  };
  const YG = { mods: {}, sched: { check(d) { checks++; return [{ lv: 'warn', t: d.todo }]; } } };
  const H = {
    state: {}, $: () => root, sideCfg: () => cfg, sideSet: x => Object.assign(cfg, x), sideAsk() { sends++; },
    xiNow: d => ({...d, xiSrc:'season'}), formNow: d => d.formation || '', formLabel: x => x,
    scModel: d => ({all:d.candidates, mine:[]}), scBlocked: () => false,
    scStore: d => ({board: structuredClone(d.board)}), scSave(d,s) { d.board = s.board; d.writes++; },
    faceHtml: () => '', fm642: String,
    fm: () => current, matchOnNow: () => false, teamLogo: () => '', coachDayTips: () => [],
    recordMatches: d => d.log, mcStore: d => ({list: d.archiveRows}), mcReview: (d, r) => [r.form],
    mcSt: () => null, matchId: r => r.id, hhRows: (x, n) => x.slice(0, n), loadMod(n, done, fail) { pending[n] = { done, fail }; },
    topDate: d => d.gameDate, daysBetween: (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000),
    isFriendlyComp: () => false, num: (x, n) => Number(x).toFixed(n), cdItems: () => [],
    md: String, esc: String, cleanName: String, lastName: String, jos: (s, part) => s + part
  };
  const env = vm.createContext({document, window: { YG, scrollTo: noop, console: { error: (...xs) => errors.push(xs.join(' ')) }}});
  const load = name => vm.runInContext(read('mod-' + name + '.js'), env);
  load('sidewin');
  const pane = YG.mods.sidewin(H);
  const fire = (name, e) => (listeners[name] || []).forEach(f => f(e));
  function click(sd, v) {
    const b = { dataset: { sd, v }};
    fire('click', {target:{closest: () => b}});
    return b;
  }
  function draw(d, fm) {
    if (fm) current = fm;
    H.state.data = d;
    pane.draw(d);
    assert.deepEqual(errors, []);
    return root.innerHTML;
  }
  return { draw, click, cfg, YG, root, document, listeners, fire,
    counts: () => [checks, measures, sends],
    paper() { load('sidepaper'); click('paper'); return root.innerHTML; },
    finish(cancel) { pending.paper.done(); if (cancel) assert.equal(pending.sidepaper, undefined);
      else { load('sidepaper'); pending.sidepaper.done(); } }
  };
}

let failed = 0;
async function check(name, fn) {
  try { await fn(); console.log('PASS', name); }
  catch (err) { failed++; console.error('FAIL', name, String(err.message).slice(0, 180)); }
}
async function test(dir) {
  console.log(dir);
  const read = name => fs.readFileSync(path.join(dir, name), 'utf8');
  const window = () => windowFor(read);
  const app = read('app.js');
  function code(from, to) {
    const i = app.indexOf(from), j = app.indexOf(to, i);
    assert(i >= 0 && j > i, from);
    return app.slice(i, j);
  }
  await check('new save, same version and club', () => {
    const w = window(), a = team(), b = team(a.club, '새 저장');
    b.todo = '새 주장 뽑기';
    assert(w.draw(a).includes(a.todo));
    assert(w.draw(b).includes(b.todo));
  });
  await check('club change releases old pin', () => {
    const w = window(), a = team(), b = team('해돋이');
    w.draw(a, {k:'t', t:2}); w.click('pin');
    assert(w.draw(a, {k:'t', t:0}).includes('고정 풀기'));
    assert(w.draw(b).includes(b.todo));
  });
  await check('tactics excludes old club, pre-join and future fixtures', () => {
    const w = window(), d = team(); d.clubJoined = '2031-10-10';
    d.archiveRows = [report('달샘', '옛 전술'), report(d.club, '새 전술'),
      {...report(d.club, '부임 전'), date:'2031-10-08'}, {...report(d.club, '미래 전술'), date:'2031-11-01'}];
    const html = w.draw(d, {k:'t', t:2});
    assert(html.includes('새 전술') && !/옛 전술|부임 전|미래 전술/.test(html));
  });
  await check('match and paper select our club AND opponent', () => {
    const w = window(), d = team();
    d.log = [result]; d.archiveRows = [report('달샘','옛 기록'), {...report(d.club,'다른 상대'), home:'잎새'}, report(d.club,'새 기록')];
    const match = w.draw(d, {k:'m', n:result.opp, a:d.club, d:day});
    w.draw(d, {k:'t', t:0});
    for (const html of [match, w.paper()]) assert(html.includes('새 기록') && !/옛 기록|다른 상대/.test(html));
  });
  await check('no former-club scouting summary from shared newspaper builder', () => {
    const w = window(), d = team();
    d.next = [{date:day, opp:result.opp}];
    w.YG.mods.paper = {build: () => ({oppInfo: {rec:report('달샘','옛 기록'), strong:['옛 강점'], weak:[], men:[]}})};
    assert(!w.draw(d, {k:'c', n:result.opp}).includes('옛 강점'));
    w.draw(d, {k:'t', t:0});
    assert(!w.paper().includes('옛 강점'));
  });
  await check('same-day cup win neither yesterday nor league points', () => {
    const w = window(), d = team(); d.log = [result]; w.draw(d);
    const html = w.paper();
    assert(html.includes('오늘 경기') && !/어제 경기|승점 3점|지난 경기/.test(html));
    const yesterday = w.draw({...d, log: [{...result, lg:true, date:'2031-10-19'}]});
    assert(yesterday.includes('어제 경기') && yesterday.includes('승점 3점'));
  });
  await check('stale shortlist click does not undo another page, priority survives re-add', () => {
    const w = window(), d = team(), key = 'i17';
    d.candidates = [{key, name:'나래', raw:{id:17}, groups:['ST']}];
    d.board = {}; d.writes = 0;
    assert(w.draw(d,{k:'p',id:17}).includes('관심 목록에 넣기'));
    // A second page updates the row before this click.
    d.board[key] = {st:'watch', pr:3, name:'나래', own:1};
    w.click('watch', key);
    assert.equal(d.writes, 0); assert.equal(d.board[key].st, 'watch');
    assert(w.root.innerHTML.includes('관심 목록에 있음'));
    w.click('watch', key); assert.equal(d.board[key].st, 'drop');
    w.click('watch', key); assert.equal(d.board[key].st, 'watch');
    assert.equal(d.board[key].pr, 3); assert.equal(d.board[key].own, 1);
    d.board[key].st = 'talk'; w.click('watch', key);
    assert.equal(d.writes, 2); assert.equal(d.board[key].st, 'talk');
  });
  await check('paper survives redraw while loading, Escape still cancels', () => {
    for (const cancel of [false,true]) {
      const w = window(), d = team(); w.draw(d); w.click('paper');
      if (cancel) w.fire('keydown', {key:'Escape'});
      w.draw({...d, version:2}); w.finish(cancel);
      assert.equal(w.root.innerHTML.includes('class="sd paper"'), !cancel);
    }
  });
  await check('hidden updates coalesce, folded tabs skip layout', () => {
    const w = window(), d = team(); w.draw(d); w.document.hidden = true;
    const before = w.counts();
    for (let i=2; i<=1002; i++) w.draw({...d, version:i, todo:'요청 ' + i});
    assert.deepEqual(w.counts(), before);
    w.document.hidden = false; w.fire('visibilitychange');
    assert(w.root.innerHTML.includes('요청 1002'));
    w.click('size','fold');
    const folded = w.counts();
    for (let i=0; i<1000; i++) w.draw({...d, version:1002}, {k:'t', t:i%5});
    assert.deepEqual(w.counts(), folded);
    assert(Object.values(w.listeners).every(xs => xs.length === 1));
  });
  await check('main window handoff bound to career and club, consumed once', () => {
    const values = new Map(), events = [], state = {data:team()};
    const ctx = { state, hostMessage: () => true, openPlayer: x => events.push(x),
      localStorage: { getItem:k=>values.get(k), setItem:(k,v)=>values.set(k,v), removeItem:k=>values.delete(k) }};
    vm.runInNewContext(code('  function sideLeave(', '  function renderSide('), ctx);
    for (const dest of [team('새 팀'), team('별숲','새 저장'), team()]) {
      state.data = team(); ctx.sideLeave({player:{id:9,name:'온새미'}});
      state.data = dest; ctx.sideArrive(); ctx.sideArrive();
    }
    assert.equal(events.length, 1);
  });
  await check('a side window beside a main page reads migrated history without becoming a writer', async () => {
    const text = JSON.stringify({list:[report('별숲','새 기록')]}), key = 'yagobi.matches.창공';
    let hash = 2166136261;
    for (let i=0; i<text.length; i++) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
    const row = {data:text, sig:text.length + '/' + (hash >>> 0)};
    const perfKey = 'yagobi.perf.창공|별숲|2031/32', perf = { games:[{date:'2031-08-04'}, {date:day}] };
    const packed = JSON.stringify([{games:[perf.games[1]]}, [[0,perf.games[0]]]]);
    let closes = 0;
    const db = { close() { closes++; }, transaction(store, mode) {
      accesses.push([store,mode]);
      const tx = {objectStore: () => ({get(id) {
        const q = {result:id[0] === 1 ? rows.get(id[1]) : null};
        queueMicrotask(() => { tx.oncomplete(); }); return q;
      }})};
      return tx;
    }};
    const accesses = [], ctx = {isSide:true, isHelper:true, state:{}, location:{search:'?mini=1&side=1'},
      window:{YG:{mods:{}}}, localStorage:{getItem:()=>null},
      indexedDB:{open() { const q = {result:db}; queueMicrotask(() => q.onsuccess()); return q; }},
      // Opened in a browser and its main page closed since. In Yagobi.exe the window keeps the records itself (small_window_solo.cjs).
      BroadcastChannel:class { postMessage() {} },
      setTimeout:f => queueMicrotask(f), clearTimeout:noop
    };
    vm.runInNewContext(read('mod-sidewin.js'), ctx);
    vm.runInNewContext(code('  function loadJson(key, fallback)', '  var sjDueReport'), ctx);
    const rows = new Map([[key, row]]);
    assert.equal(ctx.records.prepare, undefined);
    assert.equal(await ctx.records.read(key), text);
    assert.equal(ctx.records.get(key), text);
    assert.equal(ctx.records.write(key, '{}'), false);
    assert.equal(await ctx.records.read('yagobi.cards.창공'), null);
    assert.deepEqual(accesses, [['save','readonly']]);
    const sig = ctx.recordCodec().hash(JSON.stringify(perf));
    rows.set(perfKey, {kind:'perf', data:packed, sig});
    assert.deepEqual(JSON.parse(await ctx.records.read(perfKey)), perf);
    rows.set(perfKey, {kind:'perf', data:packed, sig:'invalid'});
    assert.equal(await ctx.records.read(perfKey,true), null);
    assert.equal(closes, 3);
    assert(accesses.every(([store,mode]) => store === 'save' && mode === 'readonly'));
  });
  await check('folded or hidden side skips follow heartbeat', () => {
    let calls = 0, folded = true;
    const ctx = { isSide:true, isMini:true, isOverlay:false, state:{data:team()},
      FML:{k:'',at:0}, matchOnNow:()=>false, location:{search:'?mini=1&side=1'},
      document:{hidden:false, body:{classList:{contains:name => name === 'sd-folded' && folded}}},
      fmFollowAsk:()=>calls++ };
    const start = app.indexOf('  function fmLinkTick(v)');
    vm.runInNewContext(app.slice(start, app.indexOf('\n  }',start) + 4), ctx);
    ctx.fmLinkTick({version:1}); folded = false;
    ctx.document.hidden = true; ctx.fmLinkTick({version:2}); assert.equal(calls,0);
    ctx.document.hidden = false; ctx.fmLinkTick({version:3}); assert.equal(calls,1);
  });
}
(async () => {
  for (const dir of roots) await test(dir);
  if (failed) process.exitCode = 1;
})().catch(e => { console.error(e); process.exitCode = 1; });
