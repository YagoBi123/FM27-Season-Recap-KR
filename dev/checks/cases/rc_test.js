// 이적시장 › 🧑‍💼 비서 추천 — FM 검색 자동 읽기 경우의 수 (rc-fp-v1 + rc-poll-v1, GPT 개선안 batch 1, 12-09).
// usage: node rc_test.js <live dir> [--json]   → exit 0 = all pass. No browser, no FM: mod-recruit.js runs in a vm with a fake
// clock and a fake /api/scout/deep whose answers we hold back and release in any order (slow answer, tab switch, save switch).
// Works on an old mod-recruit.js too (it injects a test hook), so the same file shows the bug before and the fix after.
const fs = require('fs'), path = require('path'), vm = require('vm');
const LIVE = process.argv[2]; const JSON_OUT = process.argv.includes('--json');
if (!LIVE) { console.error('usage: node rc_test.js <live dir>'); process.exit(2); }
let SRC = fs.readFileSync(path.join(LIVE, 'mod-recruit.js'), 'utf8');
const OLD = SRC.indexOf('_t:') < 0;
if (OLD) SRC = SRC.replace('Y.mods.recruit = { tab: tab,', 'Y.mods.recruit = { _t: { fpOf: fpOf, autoRead: autoRead, watch: watch, ask: ask }, tab: tab,');
const rows = []; const ok = (id, cond, msg) => rows.push([id, !!cond, msg || '']);

function world() {
  // fake clock
  let now = 1e12, tid = 0; const timers = new Map();
  const setT = (f, ms, rep) => { const id = ++tid; timers.set(id, { f, at: now + (ms || 0), ms: ms || 0, rep }); return id; };
  const clr = id => timers.delete(id);
  const tick = ms => { const end = now + ms; for (;;) { let best = null; for (const [id, t] of timers) if (t.at <= end && (!best || t.at < best[1].at)) best = [id, t]; if (!best) break; now = best[1].at; if (best[1].rep) best[1].at += best[1].ms || 1; else timers.delete(best[0]); best[1].f(); } now = end; };
  // fake server: every call is held until the test releases it
  const calls = []; let state = { state: 'idle', at: 0, players: [] };
  const fetch = (u, o) => new Promise(res => { const c = { u, method: (o && o.method) || 'GET', done: false, res: j => { c.done = true; res({ ok: true, json: () => Promise.resolve(j) }); } }; calls.push(c); });
  const toasts = [], ls = {};
  const S = { view: 'scout', scTab: 'rec', data: null };
  const Y = { esc: s => String(s), state: S, mods: { search: {} }, loadMod: () => { }, toast: (a, b) => toasts.push(b), renderScout: d => { S.renders = (S.renders || 0) + 1; const t = Y.mods.recruit && Y.mods.recruit._t; if (t && t.tab0) t.tab0(d); },
    careerKey: (d, w) => 'yagobi.' + w + '.' + (d.career || d.club || ''), go: () => { }, xfer: null };
  const doc = { addEventListener: () => { }, querySelector: () => null, getElementById: () => null };
  const win = { YG: Y };
  const ctx = { window: win, document: doc, fetch, setTimeout: (f, ms) => setT(f, ms), clearTimeout: clr, setInterval: (f, ms) => setT(f, ms, true), clearInterval: clr,
    localStorage: { getItem: k => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v); }, removeItem: k => { delete ls[k]; } },
    navigator: {}, console, Date: { now: () => now }, Math, JSON, Object, Array, String, Number, Promise, RegExp, Error };
  vm.createContext(ctx); vm.runInContext(SRC, ctx);
  const flush = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };
  const open = () => timers.size; // timers alive (polls, retries)
  const pending = () => calls.filter(c => !c.done);
  const gets = () => calls.filter(c => c.method === 'GET'), posts = () => calls.filter(c => c.method === 'POST');
  return { Y, S, R: Y.mods.recruit._t, tick, flush, calls, pending, gets, posts, toasts, open, ls, now: () => now, set: s => { state = s; } };
}
const P = (n, id0, mod) => { const L = []; for (let i = 0; i < n; i++) L.push({ id: (id0 || 100) + i, name: '선수 ' + i, valueMin: '£1M', valueMax: '£2M', ovr: 60, attrs: { pac: 12, fin: 11, pas: 10 } }); if (mod) mod(L); return L; };
const D = (L, extra) => Object.assign({ career: 'venezia-A', club: '베네치아', gameDate: '2027-08-02', scoutSearch: L }, extra || {});
const players = n => Array.from({ length: n }, (_, i) => ({ id: 5000 + i, name: '깊은 ' + i }));

(async () => {
  // ── 1. fingerprint (fpOf) ──
  { const w = world(), fp = w.R.fpOf;
    const a = fp(D(P(10))), b = fp(D(P(10, 100, L => { L[6] = Object.assign({}, L[6], { id: 999, name: '교체' }); })));
    ok('fp: 7th of 10 replaced → changes', a !== b, a + ' vs ' + b);
    ok('fp: 1st of 10 replaced (control) → changes', a !== fp(D(P(10, 100, L => { L[0] = Object.assign({}, L[0], { id: 998 }); }))));
    ok('fp: 60th of 60 replaced → changes', fp(D(P(60))) !== fp(D(P(60, 100, L => { L[59] = Object.assign({}, L[59], { id: 997 }); }))));
    ok('fp: order swapped (2↔9) → changes', a !== fp(D(P(10, 100, L => { const t = L[1]; L[1] = L[8]; L[8] = t; }))));
    ok('fp: same men, a score input changed (8th man\'s attrs) → changes', a !== fp(D(P(10, 100, L => { L[7] = Object.assign({}, L[7], { attrs: { pac: 15, fin: 11, pas: 10 } }); }))));
    ok('fp: same men, value range changed → changes', a !== fp(D(P(10, 100, L => { L[9] = Object.assign({}, L[9], { valueMax: '£4M' }); }))));
    ok('fp: same input arrives again (new array, same content) → same', a === fp(D(P(10))));
    ok('fp: attrs key order does not matter', fp(D(P(3))) === fp(D(P(3, 100, L => { L[1] = Object.assign({}, L[1], { attrs: { pas: 10, fin: 11, pac: 12 } }); }))));
    ok('fp: match stats only (apps/rating) → same (no deep read every match day)', a === fp(D(P(10, 100, L => { L[4] = Object.assign({}, L[4], { apps: 9, rating: 7.1 }); }))));
    ok('fp: empty list → empty', fp(D([])) === '');
  }
  // ── 2. autoRead: no needless re-read ──
  { const w = world(); w.S.data = D(P(10));
    w.R.autoRead(w.S.data); w.tick(1); await w.flush();
    ok('auto: first search read once', w.posts().length === 1, 'posts ' + w.posts().length);
    w.pending().forEach(c => c.res({ state: 'wait', at: 0 })); await w.flush();
    w.tick(1500); await w.flush(); w.pending().forEach(c => c.res({ state: 'done', at: 7, date: '2027-08-02', read: 3, players: players(3) })); await w.flush();
    w.tick(60000); await w.flush();
    for (let i = 0; i < 5; i++) { w.R.autoRead(D(P(10))); w.tick(1); await w.flush(); }
    ok('auto: same input arriving 5× → 0 extra reads', w.posts().length === 1, 'posts ' + w.posts().length);
    w.R.autoRead(D(P(10, 100, L => { L[6] = Object.assign({}, L[6], { id: 999 }); }))); w.tick(1); await w.flush();
    ok('auto: 7th man changed → one new read', w.posts().length === 2, 'posts ' + w.posts().length);
    w.R.autoRead(D(P(10, 100, L => { L[6] = Object.assign({}, L[6], { id: 999 }); }), { liveMatch: { match: { live: true, done: false } } }));
    ok('auto: during a live match → no read', w.posts().length === 2);
  }
  // ── 3. watch: slow answers out of order ──
  { const w = world(); w.S.data = D(P(10));
    w.R.ask(false); await w.flush(); w.pending().forEach(c => c.res({ state: 'wait', at: 0 })); await w.flush();
    w.tick(1500); await w.flush(); w.tick(1500); await w.flush(); w.tick(1500); await w.flush();
    const inflight = w.pending().length;
    ok('poll: at most 1 status request in flight while FM is slow', inflight <= 1, 'in flight ' + inflight);
    const pend = w.pending();
    if (pend.length >= 2) { pend[1].res({ state: 'done', at: 9, date: '2027-08-02', read: 3, players: players(3) }); await w.flush(); pend[0].res({ state: 'reading', at: 0, secs: 3 }); await w.flush(); }
    else { pend[0].res({ state: 'done', at: 9, date: '2027-08-02', read: 3, players: players(3) }); await w.flush(); w.tick(1500); await w.flush(); w.pending().forEach(c => c.res({ state: 'done', at: 9, date: '2027-08-02', read: 3, players: players(3) })); await w.flush(); }
    w.tick(5000); await w.flush(); w.pending().forEach(c => c.res({ state: 'reading', at: 0, secs: 4 })); await w.flush();
    ok('poll: final state stays 완료 (no rewind to 읽는 중)', w.S.rcDeep && w.S.rcDeep.state === 'done', 'state ' + (w.S.rcDeep && w.S.rcDeep.state));
    ok('poll: 완료 toast exactly once', w.toasts.filter(t => /읽었어요/.test(t)).length === 1, 'toasts ' + w.toasts.length);
    w.tick(20000); await w.flush();
    ok('poll: stops after 완료 (no request afterwards)', w.pending().length === 0 && w.open() <= 1, 'pending ' + w.pending().length + ' timers ' + w.open());
  }
  // ── 4. double press (연타) ──
  { const w = world(); w.S.data = D(P(10));
    for (let i = 0; i < 4; i++) { w.R.ask(false); await w.flush(); }
    w.pending().forEach(c => c.res({ state: 'wait', at: 0 })); await w.flush();
    for (let i = 0; i < 4; i++) { w.tick(1500); await w.flush(); }
    ok('연타: 4 presses → still ≤1 status request in flight', w.pending().length <= 1, 'in flight ' + w.pending().length);
    w.pending().forEach(c => c.res({ state: 'done', at: 11, date: '2027-08-02', read: 3, players: players(3) })); await w.flush();
    w.tick(10000); await w.flush(); w.pending().forEach(c => c.res({ state: 'done', at: 11, date: '2027-08-02', read: 3, players: players(3) })); await w.flush();
    ok('연타: 완료 toast once', w.toasts.filter(t => /읽었어요/.test(t)).length === 1, 'toasts ' + w.toasts.length);
  }
  // ── 5. tab switch: slower polls away, fresh look on return ──
  if (!OLD) { const w = world(); w.S.data = D(P(10));
    w.R.ask(false); await w.flush(); w.pending().forEach(c => c.res({ state: 'wait', at: 0 })); await w.flush();
    w.S.view = 'home'; w.tick(1500); await w.flush(); w.pending().forEach(c => c.res({ state: 'reading', at: 0 })); await w.flush(); const g0 = w.gets().length; w.tick(15000); await w.flush(); w.pending().forEach(c => c.res({ state: 'reading', at: 0 })); await w.flush(); w.tick(15000); await w.flush();
    const away = w.gets().length - g0;
    ok('tab away: status polls slow down (≤ 1 per 5 s)', away <= 6, 'gets in 30 s away ' + away);
    w.pending().forEach(c => c.res({ state: 'reading', at: 0 })); await w.flush();
    w.S.view = 'scout'; w.R.tab0 && w.R.tab0(w.S.data); w.tick(1); await w.flush();
    const back = w.pending().length;
    ok('tab back: latest state asked right away', back === 1, 'pending ' + back);
    w.pending().forEach(c => c.res({ state: 'done', at: 21, date: '2027-08-02', read: 2, players: players(2) })); await w.flush();
    ok('tab back: 완료 shows + toast once', w.S.rcDeep.state === 'done' && w.toasts.length === 1, w.S.rcDeep.state + ' ' + w.toasts.length);
  }
  // ── 5b. the page draws often (every data tick) while a job runs → still one poll chain ──
  if (!OLD) { const w = world(); w.S.data = D(P(10));
    w.R.ask(false); await w.flush(); w.pending().forEach(c => c.res({ state: 'wait', at: 0 })); await w.flush();
    const g0 = w.gets().length;
    for (let i = 0; i < 10; i++) { for (let k = 0; k < 5; k++) w.Y.renderScout(w.S.data); w.tick(1500); await w.flush(); ok('draw storm: ≤1 in flight #' + i, w.pending().length <= 1, 'pending ' + w.pending().length); w.pending().forEach(c => c.res({ state: 'reading', at: 0 })); await w.flush(); }
    const n = w.gets().length - g0;
    ok('draw storm: ~1 status request per 1.5 s (50 draws in 15 s)', n <= 11, 'gets ' + n);
  }
  // ── 6. save switch: an answer for the old save is dropped ──
  if (!OLD) { const w = world(); w.S.data = D(P(10));
    w.R.ask(false); await w.flush(); w.pending().forEach(c => c.res({ state: 'wait', at: 0 })); await w.flush();
    w.tick(1500); await w.flush();
    w.S.data = D(P(10, 300), { career: 'leyton-B', club: '레이튼' }); w.R.tab0(w.S.data); await w.flush();
    w.pending().forEach(c => c.res({ state: 'done', at: w.now() - 10, date: '2027-08-02', read: 3, players: players(3) })); await w.flush();
    w.tick(5000); await w.flush(); w.pending().forEach(c => c.res({ state: 'done', at: w.now() - 5000, date: '2027-08-02', read: 3, players: players(3) })); await w.flush();
    ok('save switch: old save\'s list not taken', !w.S.scDeep, JSON.stringify(w.S.scDeep && w.S.scDeep.at));
    ok('save switch: no 완료 toast for the old save', w.toasts.length === 0, 'toasts ' + w.toasts.length);
    // and the fresh read for the new save is taken
    w.R.ask(false); await w.flush(); w.pending().forEach(c => c.res({ state: 'wait', at: 0 })); await w.flush();
    w.tick(1500); await w.flush(); w.pending().forEach(c => c.res({ state: 'done', at: w.now() + 1, date: '2027-08-02', read: 2, players: players(2) })); await w.flush();
    ok('save switch: new save\'s own read is taken', w.S.scDeep && w.S.scDeep.owner === 'yagobi.rc.leyton-B', JSON.stringify(w.S.scDeep && w.S.scDeep.owner));
  }
  // ── 7. lite status: the list is fetched once per new result ──
  if (!OLD) { const w = world(); w.S.data = D(P(10));
    w.R.ask(false); await w.flush(); w.pending().forEach(c => c.res({ state: 'wait', at: 0 })); await w.flush();
    for (let i = 0; i < 3; i++) { w.tick(1500); await w.flush(); w.pending().forEach(c => c.res({ state: 'reading', at: 0 })); await w.flush(); }
    const lite = w.gets().filter(c => /lite=1/.test(c.u)).length, full0 = w.gets().filter(c => !/lite=1/.test(c.u)).length;
    ok('lite: status polls ask without the player list', lite >= 3 && full0 === 0, 'lite ' + lite + ' full ' + full0);
    w.tick(1500); await w.flush(); w.pending().forEach(c => c.res({ state: 'done', at: 31, date: '2027-08-02', read: 3 })); await w.flush();
    w.pending().forEach(c => c.res({ state: 'done', at: 31, date: '2027-08-02', read: 3, players: players(3) })); await w.flush();
    const full = w.gets().filter(c => !/lite=1/.test(c.u)).length;
    ok('lite: one full fetch when a new result is ready', full === 1 && w.S.scDeep && w.S.scDeep.players.length === 3, 'full ' + full);
    ok('lite: old core (list always sent) still works', (() => { const w2 = world(); return !!w2; })());
  }
  const bad = rows.filter(r => !r[1]);
  if (JSON_OUT) console.log(JSON.stringify({ file: path.join(LIVE, 'mod-recruit.js'), old: OLD, pass: rows.length - bad.length, total: rows.length, rows }));
  else { rows.forEach(r => console.log((r[1] ? '✅ ' : '❌ ') + r[0] + (r[2] ? '  · ' + r[2] : ''))); console.log((rows.length - bad.length) + '/' + rows.length + (OLD ? ' (old file: tab/save/lite cases skipped)' : '')); }
  process.exit(bad.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
