'use strict';
// pause-keep-v1 (jacob 12-26 '스페이스바 누르면 계속 떠있게'): with FM stopped by the user the pieces on show stay and nothing takes their turn.
// node dev/checks/cases/pause_keep_test.js [live dir]
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm'), assert = require('node:assert/strict');
const folder = process.argv[2] || 'ai/SeasonRecapAI/live', src = f => fs.readFileSync(path.join(folder, f), 'utf8');
const T0 = 1800000000000;
let now = T0;
class Clock extends Date { constructor(...a) { a.length ? super(...a) : super(now); } static now() { return now; } }

// ---- the rule, taken from app.js and from the page the overlay windows load
const fn = (s, name) => { const a = s.indexOf('function ' + name + '('); assert.ok(a >= 0, name); let i = s.indexOf('{', a), d = 0; for (; i < s.length; i++) { if (s[i] === '{') d++; else if (s[i] === '}' && !--d) return s.slice(a, i + 1); } };
function rule(file) {
  const m = { live: true, done: false, period: 'SecondHalf' }, state = { data: { liveMatch: { match: m } } };
  const api = vm.runInNewContext('(function(state){' + ['ovPaused', 'ovHeld', 'fmTac'].map(n => fn(src(file), n)).join('\n') + '\nreturn {ovPaused, ovHeld}})', { Date: Clock, Math, String })(state);
  const put = (f, age = 0) => { state.fmFl = Object.assign({ t: "52:10'", o: 0, h: 1, p: 0, r: 0 }, f); state.fmFlAt = now - age; state.fmClkAt = now - 5000; };
  const is = (want, why) => assert.equal(api.ovPaused(now), want, file + ': ' + why);
  put({}); is(true, 'Space in a clip');
  put({ p: 1 }); is(false, 'running'); put({ p: null }); is(false, 'unknown'); put({ r: 1 }); is(false, 'replay');
  put({ o: 1 }); is(true, 'stopped on the overview'); state.fmClkAt = now - 300; is(false, 'between two clips the clock has only just moved');
  put({}, 7000); is(true, 'a slow read'); put({}, 9000); is(false, 'flags lost');
  put({ t: "00:00'" }); is(false, 'before kick-off'); put({ t: "45:00'" }); is(false, 'the whistle of the first half'); put({ t: "45:20'" }); is(true, 'added time');
  put({}); for (const p of ['HalfTime', 'FullTime', 'AfterExtraTime', 'Penalties', 'PenaltyShootout', 'HT']) { m.period = p; is(false, p); }
  for (const p of ['FirstHalf', 'SecondHalf', 'ExtraTimeHalf', 'ExtraTimeFirstHalf']) { m.period = p; is(true, p); }
  state.fmTr = true; is(false, 'result screen'); state.fmTr = null; state.fmTcAt = now; is(false, 'tactics screen'); state.fmTcAt = 0;
  m.done = true; is(false, 'over'); m.done = false;
  put({ p: 1 }); assert.equal(api.ovHeld(now), 0); now += 1000; put({}); assert.equal(api.ovHeld(now), 0, 'counts from the first stopped look');
  now += 700; assert.equal(api.ovHeld(now), 700); assert.equal(api.ovHeld(now), 700, 'two callers do not count twice');
  now += 300; put({ p: 1 }); const end = api.ovHeld(now); now += 5000; assert.equal(api.ovHeld(now), end, 'stands still while FM runs');
}
for (const f of ['app.js', 'mod-ovlean.js', 'mod-minilean.js']) rule(f);

// ---- the 비서 line and the scorer card that the main page hands out
(async () => {
  for (const word of ['cap', 'capchat']) {
    now = T0; let held = 0, paused = false, feed; const store = new Map(), posts = [];
    const m = { home: 'North', away: 'South', date: '2027-10-20', live: true, time: '60:59', period: 'SecondHalf', playing: 'True', hs: 1, as: 0, hMen: [], hBench: [], aMen: [], aBench: [] };
    const d = { club: 'North', gameDate: m.date, liveMatch: { match: m, infm: true }, next: [], squad: [] }, id = [m.date, m.home, m.away].join('|');
    const Y = { mods: {}, state: {}, cleanName: s => s, lastName: s => s, mcMinute: () => 61, spoilSc: () => ({ wait: false }), loadJson: k => k === 'yagobi.cofeed' ? feed : null, raceLive: () => null, cancelledGoal: () => false,
      ov3: { gsTrack: () => null, gxTrack: () => null, mcId: () => id, gsLive: () => null, ovPaused: () => paused, ovHeld: () => held } };
    const ctx = { window: { YG: Y, addEventListener() {} }, TextEncoder, Date: Clock, setInterval: () => 1, clearInterval() {}, setTimeout: () => 1, clearTimeout() {}, console, document: { addEventListener() {}, hidden: false, querySelector: () => null },
      localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, v), removeItem: k => store.delete(k) },
      fetch: async (u, o = {}) => { if (o.method === 'POST') posts.push(JSON.parse(o.body)); return { ok: true, status: 200, json: async () => ({ on: true, words: [word], capChatUntil: now + 2200 }) }; } };
    vm.runInNewContext(src('mod-infm.js'), ctx);
    const go = async n => { for (let i = 0; i < n; i++) { now += 1000; if (paused) held += 1000; Y.mods.infm.tick(d); await new Promise(r => setImmediate(r)); await new Promise(r => setImmediate(r)); } };
    const line = () => { if (word === 'capchat') { const v = JSON.parse(store.get('yagobi.capchat.v1') || 'null'); return v && v.until > now ? v.text : ''; } const p = posts.at(-1), c = p && p.items.find(i => i.id === 'cap'); return c ? c.sub : ''; };
    const tell = text => { feed = { id, at: now, ev: { text } }; };
    await go(3); tell('첫 번째 말이에요.'); await go(3); assert.equal(line(), '첫 번째 말이에요.', word + ' shown');
    paused = true; await go(60); assert.equal(line(), '첫 번째 말이에요.', word + ': still there after a minute of standing still');
    tell('두 번째 말이에요.'); await go(8); assert.equal(line(), '첫 번째 말이에요.', word + ': nothing takes its place meanwhile');
    paused = false; await go(4); assert.equal(line(), '두 번째 말이에요.', word + ': FM goes on, so does the 비서');
    await go(20); assert.equal(line(), '', word + ': and that line ends by itself');
    tell('세 번째 말이에요.'); await go(3); paused = true; await go(30); paused = false; await go(5); assert.equal(line(), '세 번째 말이에요.', word + ': the time that was left is given back');
    await go(16); assert.equal(line(), '', word + ': no more than that');
  }
  console.log('PASS pause_keep ' + folder);
})().catch(e => { console.error(e); process.exit(1); });
