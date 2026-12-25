// GPT-143 · node dev/checks/cases/ovm_test.js <live dir>
// Node only. Exercise the shipped checklist through its gear event and rendered buttons.
// Load only the storage bridge from app.js. No app startup, network, game or real clock.
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict');
const live = process.argv[2] || path.resolve(__dirname, '../../../ai/SeasonRecapAI/live');
const source = name => fs.readFileSync(path.join(live, name), 'utf8');
const app = source('app.js'), moduleJs = source('mod-ovck.js');
const start = app.indexOf('var OVCK_W ='), end = app.indexOf('// end ovck bridge', start);
assert(start >= 0 && end > start, 'locate YG.ovck bridge');
const bridge = app.slice(start, end);
const webKeys = ['on'];
const fmKeys = 'board info cap pp goal scorer subcard pktrack mcard notice recap'.split(' ');
const bits = (keys, selected) => Object.fromEntries(keys.map(k => [k, selected.includes(k)]));
const copy = x => JSON.parse(JSON.stringify(x));
const flush = () => new Promise(resolve => setImmediate(resolve));

async function fixture(opts = {}) {
  let now = 100000, serial = 0, version = 1, conflicts = opts.conflicts || 0;
  const timers = new Map(), handlers = {}, storage = new Map(opts.storage), posts = [], calls = [], errors = [];
  const tag = () => version.toString(16).padStart(64, '0');
  const fm = Object.fromEntries(fmKeys.map(k => [k, { on: (opts.fm || []).includes(k), alpha: 2 }]));
  // web-default-v1: an unset board is the web look now, so the FM-side cases start from a saved 'FM 안' pick.
  if (fm.board && !opts.fresh) fm.board.web = false;
  let cfg = { on: opts.master !== false, webMode: 'both', pieces: fm, goallook: 'e',
    ui: { thin: true, quick: true }, extra: opts.large ? '한'.repeat(3000) : 'keep' };
  if (opts.cfg) cfg = copy(opts.cfg);
  if (!opts.legacy) { storage.set('yagobi.ovOne.v1', '1'); storage.set('yagobi.ovOne.info2', '1'); storage.set('yagobi.ovOne.board3', '1'); }   // ov-info2-v1 has its own case in ov_one_test
  if (opts.fj) storage.set('yagobi.fjmode','all');
  if (opts.legacy !== 'empty') storage.set('yagobi.overlay', JSON.stringify(opts.legacy || bits(webKeys, opts.web || [])));
  if (opts.prev) storage.set('yagobi.ovckprev', JSON.stringify(opts.prev));

  const localStorage = {
    getItem: k => storage.get(k) ?? null,
    setItem(k, v) { storage.set(k, String(v)); },
    removeItem: k => storage.delete(k)
  };
  const loadJson = (k, def) => storage.has(k) ? JSON.parse(storage.get(k)) : def;
  const saveJson = (k, v) => localStorage.setItem(k, JSON.stringify(v));
  const overlay = () => loadJson('yagobi.overlay', {});
  const reply = body => ({ ok: true, status: 200, json: async () => copy(body) });
  // Same response envelope as InFmCfg.ReadHttpJson / SaveHttpJson, including HTTP 200 conflicts.
  async function fetch(url, req = {}) {
    const method = req.method || 'GET';
    calls.push(method);
    if (url !== '/api/infm/config' || !['GET', 'POST'].includes(method)) errors.push(method + ' ' + url);
    if (opts.offline) return reply({ ok: false, cfg: null });
    if (method === 'POST') {
      const body = JSON.parse(req.body);
      posts.push(body);
      if (Buffer.byteLength(req.body) > 8192) errors.push('oversize POST');
      if (body.baseCfgTag !== tag()) errors.push('wrong baseCfgTag');
      if (conflicts-- > 0) {
        cfg.ui.thin = false; // independent edit that a blind retry would erase
        version++;
        return reply({ ok: false, conflict: true });
      }
      cfg = copy(body);
      for (const key of ['baseCfgTag', 'resetPlace', 'resetSize']) delete cfg[key];
      version++;
    }
    return reply({ startFm: opts.startFm, cfg, cfgTag: tag(), moved: opts.moved || [], sizes: {}, txt: opts.txt || '' });
  }
  async function advance(ms = 1000) {
    const until = now + ms;
    await flush();
    for (let n = 0; ; n++) {
      const next = [...timers].sort((a, b) => a[1].at - b[1].at)[0];
      if (!next || next[1].at > until) break;
      assert(n < 100, 'unexpected timer loop');
      timers.delete(next[0]);
      now = next[1].at;
      next[1].fn();
      await flush();
    }
    now = until;
    assert.deepEqual(errors, []);
  }
  function listen(type, fn) { (handlers[type] ||= []).push(fn); }
  function fire(type, event) { (handlers[type] || []).forEach(fn => fn(event)); }
  const noop = () => {};
  const root = { innerHTML: '', querySelector: () => null, offsetWidth: 360, offsetHeight: 640 };
  const document = {
    head: { appendChild: noop }, body: { appendChild: noop }, createElement: () => ({ style: {} }),
    documentElement: { getAttribute: () => null, addEventListener: noop },
    addEventListener: listen, getElementById: k => k === 'ovRoot' ? root : null,
    querySelectorAll: () => [], querySelector: () => null
  };
  const YG = { mods: {}, state: { data: {} }, ovRedraw: () => YG.mods.ovck.ovTick(true, noop) };
  const ctx = vm.createContext({
    YG, state: YG.state, document, location: { search: '?overlay=1&ck=1' }, isOverlay: true,
    localStorage, loadJson, saveJson, fetch, TextEncoder, addEventListener: listen,
    Date: class extends Date { static now() { return now; } },
    setTimeout(fn, ms) { timers.set(++serial, { fn, at: now + ms }); return serial; },
    clearTimeout: id => timers.delete(id),
    // Only dependencies outside YG.ovck are stubbed. The actual set/allOff/back code runs.
    ovChatLines: () => 17, overlayHostTick: noop, ovCfg: overlay,
    ovSet: (k, v) => saveJson('yagobi.overlay', { ...overlay(), [k]: v }),
  });
  ctx.window = ctx;
  if (opts.host) ctx.chrome = { webview: {} };
  vm.runInContext(bridge, ctx, { filename: 'app.js (YG.ovck)' });
  await advance(0);
  vm.runInContext(moduleJs, ctx, { filename: 'mod-ovck.js' });
  YG.ovRedraw();
  await advance(5000);
  assert.deepEqual(calls, [], 'closed list did I/O');
  async function open() {
    fire('storage', { key: 'yagobi.ovckask', newValue: JSON.stringify({ k: '', at: now }) });
    await advance(0);
    assert(YG.mods.ovck.isOpen(), 'gear did not open list');
  }
  function click(action, value, side) {
    const attr = 'data-ovk' + action;
    const button = (root.innerHTML.match(/<button\b[^>]*>/g) || []).find(tag =>
      tag.includes(attr + '="' + value + '"') && (!side || tag.includes('data-v="' + side + '"')));
    assert(button, 'missing ' + [attr, value, side].join(' '));
    assert(!/\sdisabled\b/.test(button), 'disabled ' + value);
    const attrs = Object.fromEntries([...button.matchAll(/([\w-]+)="([^"]*)"/g)].map(m => [m[1], m[2]]));
    const target = { getAttribute: k => attrs[k] ?? null,
      closest: selector => selector === 'button' || selector === '[' + attr + ']' ? target : null };
    fire('click', { target, preventDefault: noop, stopPropagation: noop });
  }
  await open();
  return { YG, click, advance, open, calls, posts, storage, html: () => root.innerHTML,
    cfg: () => cfg, web: () => Object.fromEntries(webKeys.map(k => [k, YG.ovck.is(k)])) };
}

const cases = [];
function test(name, fn) { cases.push({ name, fn }); }

test('6줄 + 접힌 두 묶음 · 접기 기억 · 닫은 동안 요청 없음', async () => {
  const x = await fixture();
  assert(x.html().includes('👁 오버레이 설정'), 'title');
  assert.doesNotMatch(x.html(), /ovk-tag|개 중|data-ovkstage|data-ovkscorer|data-ovkwhere|data-ovkblook/);
  assert.deepEqual([...x.html().matchAll(/data-ovkk="([^"]+)"/g)].map(m => m[1]), ['on','board','cap','scorer','info','pp','goal']);
  x.click('fold', '1'); x.click('fold', '2');
  const ids = page => [...page.html().matchAll(/data-ovkk="([^"]+)"/g)].map(m => m[1]);
  const order = ['on','board','cap','scorer','info','pp','goal','subcard','pktrack','mcard','notice','recap'];
  assert.deepEqual(ids(x), order);
  x.click('x', '1');
  const count = x.calls.length;
  await x.advance(60000);
  assert.equal(x.calls.length, count);
  const reopened = await fixture({ storage: x.storage });
  assert.deepEqual(ids(reopened), order);
});

test('비서 자막 · 선수 기록 판 · 골 연출은 FM 설정으로만 변경', async () => {
  const x = await fixture({ web: ['on'] });
  assert.doesNotMatch(x.html(), /data-ovkside|ovk-switch/);
  const original = x.storage.get('yagobi.overlay');
  for (const on of [true,false]) {
    for (const k of ['cap','goal']) x.click('k', k);
    await x.advance();
    for (const k of ['cap','goal']) assert.equal(x.cfg().pieces[k].on, on);
    assert.equal(x.storage.get('yagobi.overlay'), original);
  }
});

test('전부 끄기 → 다시 켜기 · 양쪽과 접힌 항목 포함', async () => {
  const web = ['on'], fm = fmKeys.filter(k => k !== 'cap');
  const x = await fixture({ web, fm });
  const before = copy(x.cfg());
  x.click('all', 'off');
  await x.advance();
  assert.deepEqual(x.web(), bits(webKeys, []));
  assert(fmKeys.every(k => !x.cfg().pieces[k].on));
  assert(x.storage.has('yagobi.ovckprev'));
  x.click('all', 'on');
  await x.advance();
  assert.deepEqual(x.web(), bits(webKeys, web));
  assert.equal(x.cfg().on, before.on);
  assert.deepEqual(x.cfg().pieces, before.pieces);
  assert.deepEqual(x.cfg().ui, before.ui);
  assert.equal(x.cfg().extra, before.extra);
});

test('기존 6개 키 ovckprev 읽기', async () => {
  const x = await fixture({ prev: { on: false, cap: true, pp: true, gslive: false, goal: false, gstrip: true } });
  x.click('all', 'on');
  await x.advance();
  assert.deepEqual(x.web(), {on:false});
  assert.deepEqual(fmKeys.filter(k => x.cfg().pieces[k].on), ['cap','pp']);
});

test('FM 안 다섯 번 클릭 · 마지막 입력 후 400ms 이상 · POST 한 번', async () => {
  const x = await fixture({ master: false });
  x.click('fold', '1');
  const keys = ['goal', 'cap', 'scorer', 'subcard', 'pktrack'];
  for (const key of keys) { x.click('k', key); await x.advance(50); }
  await x.advance(349);
  assert.equal(x.posts.length, 0);
  await x.advance();
  assert.equal(x.posts.length, 1);
  assert.equal(x.cfg().on, true);
  assert(keys.every(k => x.cfg().pieces[k].on));
});

test('충돌 뒤 한 번만 다시 읽기 · 다른 변경 보존 · 재충돌 중단', async () => {
  for (const conflicts of [1, 2]) {
    const x = await fixture({ conflicts });
    x.click('k', 'goal');
    await x.advance(5000);
    assert.deepEqual(x.calls.slice(x.calls.indexOf('POST')), ['POST', 'GET', 'POST']);
    assert.equal(x.cfg().ui.thin, false);
    assert.equal(x.cfg().pieces.goal.on, conflicts === 1);
  }
});

test('득점자 카드 자리 · 기존 이동값 해제', async () => {
  const x = await fixture({ fm: ['scorer'], moved: ['scorer'] });
  x.click('d', 'scorer');
  x.click('tab', 'place'); x.click('pl', 'scorer', 'bl');   // ov-set-wide-v1: places live on the 자리 · 크기 page
  await x.advance();
  assert.equal(x.cfg().pieces.scorer.place, 'bl');
  assert.equal(x.cfg().pieces.scorer.place7, 'bl');
  assert.equal(x.posts[0].resetPlace, 'scorer');
});

test('FM 연결이 없을 때 창은 계속 사용', async () => {
  const x = await fixture({ offline: true });
  assert(x.html().includes('경기 중 FM 연결 필요'), 'connection guidance');
  x.click('k', 'on');
  await x.advance();
  assert.equal(x.web().on, true);
  assert.equal(x.posts.length, 0);
});

test('8 KB 한도는 UTF-8 바이트 기준', async () => {
  const x = await fixture({ large: true });
  x.click('fold', '1'); x.click('k', 'subcard');
  await x.advance();
  assert.equal(x.posts.length, 0);
});

test('한 묶음에서 두 번 전환 · 자리 두 곳 · 중계 스타일', async () => {
  const x = await fixture({ web: ['on'], fm: ['scorer', 'info'], moved: ['scorer', 'info'] });
  x.click('k', 'cap'); x.click('k', 'cap');
  x.click('tab', 'place'); x.click('pl', 'scorer', 'tc'); x.click('pl', 'info', 'tr');
  x.click('tab', 'look'); x.click('st', 'c');   // style-4-v1: four styles; ov-set-wide-v1: places on 자리 · 크기, the style chips on 테마 · 장면
  await x.advance();
  assert.equal(x.posts.length, 1);
  assert.deepEqual(x.posts[0].resetPlace, ['scorer', 'info']);
  assert(x.web().on && !x.cfg().pieces.cap.on);
  assert.equal(x.cfg().pieces.info.place, 'tr');
  assert.equal(x.cfg().pieces.scorer.place7, 'tc');
  assert.equal(x.cfg().goallook, 'c');
  assert.doesNotMatch(x.html(), /data-ovkst="[bdfg]"/);
  x.click('st', 'e'); await x.advance();
  assert.equal(x.cfg().goallook, 'e');
});

test('마스터가 꺼져 있어도 항목별 기억 · 숨은 정보판 설정', async () => {
  const x = await fixture({ master: false, fm: ['cap', 'notice'], web: ['on'] });
  x.click('fold', '1'); x.click('board', 'gsq', '1'); await x.advance();
  x.click('all', 'off'); await x.advance();
  x.click('all', 'on'); await x.advance();
  assert.equal(x.cfg().on, false);
  assert(x.cfg().pieces.cap.on && x.cfg().pieces.notice.on);
  assert.equal(x.cfg().pieces.board.gsq, true);
  assert(x.web().on);
});

test('저장 대기 중 닫기 · 한 번만 저장하고 대기 종료', async () => {
  const x = await fixture();
  x.click('k', 'goal');
  x.click('x', '1'); await x.advance();
  assert.equal(x.posts.length, 1);
  assert(x.cfg().pieces.goal.on && !x.web().goal);
  const n = x.calls.length;
  await x.advance(60000); assert.equal(x.calls.length, n);
});

test('활성 전부 포함 · 접힌 묶음 3/3 표시 · 즉시 복원', async () => {
  const x = await fixture({ web: webKeys, fm: fmKeys });
  assert(x.html().includes('>2/2<') && x.html().includes('>3/3<'));   // rec-3way-v1: the records box left the first fold
  x.click('all', 'off'); x.click('all', 'on');
  await x.advance();
  assert.equal(x.posts.length, 1);
  assert(x.html().includes('>2/2<') && x.html().includes('>3/3<'));   // rec-3way-v1: the records box left the first fold
  assert(x.html().includes('data-ovkall="off"'));
  assert(!x.storage.has('yagobi.ovckprev'));
});

test('FM에만 저장한 선택은 연결이 끊겨도 복원용으로 보존', async () => {
  const x = await fixture({ fm: ['notice'] });
  x.click('all', 'off'); await x.advance();
  const prev = x.storage.get('yagobi.ovckprev');
  const y = await fixture({ offline: true, storage: x.storage });
  assert(/data-ovkall="on"[^>]*disabled/.test(y.html()));
  assert.equal(y.storage.get('yagobi.ovckprev'), prev);
});

test('모양 스위치 · 한 번에 세 조각 · POST 한 번 · 되돌리기', async () => {
  const x = await fixture({ web: ['on'], fm: ['board', 'cap', 'scorer', 'info'] });
  assert.match(x.html(), /data-ovkmode="fm" class="on"/);
  x.storage.set('yagobi.stage.where', 'chat'); x.storage.set('yagobi.boardchat.look', 'w2');
  x.click('mode', 'web'); await x.advance();
  assert.equal(x.posts.length, 1);
  let p = x.cfg().pieces;
  assert(p.board.web === true && p.scorer.web === true && p.cap.where === 'board' && p.info.on === false);
  assert(p.board.on !== false && p.cap.on && p.scorer.on);
  assert(!x.storage.has('yagobi.stage.where') && !x.storage.has('yagobi.boardchat.look'));
  assert.match(x.html(), /data-ovkmode="web" class="on"/);
  assert.doesNotMatch(x.html(), /조각마다 따로/);
  assert.doesNotMatch(x.html(), /data-ovkd="scorer"/);
  x.click('mode', 'fm'); await x.advance();
  p = x.cfg().pieces;
  assert(p.board.web === false && p.scorer.web === false && p.cap.where === 'board');
  assert.match(x.html(), /data-ovkd="scorer"/);
});

test('조각마다 창 / FM · 하나씩 따로 · 정보판을 옮겨도 나머지는 제자리 · 그림에서 켜고 끄기', async () => {
  const x = await fixture({ web: ['on'], fm: ['board', 'cap', 'scorer'] });
  const tag = (k, v) => (x.html().match(new RegExp('<button[^>]*data-ovkpc="' + k + '" data-v="' + v + '"[^>]*>')) || [''])[0];
  const sides = () => ['board', 'cap', 'scorer'].map(k => /class="on"/.test(tag(k, 'web')) ? 'w' : 'f').join('');
  assert.equal(sides(), 'fff');
  for (const k of ['board', 'cap', 'scorer']) assert.doesNotMatch(tag(k, 'web'), /disabled/);
  // per-piece-v2: one piece on the window while the board stays in FM
  x.click('pc', 'scorer', 'web'); await x.advance();
  assert.equal(x.cfg().pieces.scorer.web, true); assert.equal(sides(), 'ffw');
  assert.match(x.html(), /조각마다 따로/);
  assert.doesNotMatch(x.html(), /data-ovkmode="(web|fm)" class="on"/);
  x.click('pc', 'cap', 'web'); await x.advance();
  assert.equal(x.cfg().pieces.cap.where, 'chat'); assert.equal(sides(), 'fww');
  x.click('d', 'cap');
  assert.match(x.html(), /data-ovkcap="board"[^>]*disabled/, 'no board on its side to sit under');
  assert.match(x.html(), /data-ovkm="cap"[^>]*top:78%/);
  // the board joins them: the caption switches to the form the core can bring back to FM
  x.click('pc', 'board', 'web'); await x.advance();
  let p = x.cfg().pieces;
  assert(p.board.web === true && p.cap.where === 'board' && p.scorer.web === true);
  assert.match(x.html(), /data-ovkmode="web" class="on"/);
  // one piece back to FM, the others stay
  x.click('pc', 'scorer', 'fm'); await x.advance();
  assert.equal(sides(), 'wwf');
  assert.match(x.html(), /data-ovkd="scorer"/, 'FM scorer card gets its place buttons back');
  x.click('pc', 'cap', 'fm'); await x.advance();
  assert.equal(x.cfg().pieces.cap.where, 'solo'); assert.equal(sides(), 'wff');
  // only the board moves: pinned pieces do not follow it
  x.click('pc', 'cap', 'web'); await x.advance(); assert.equal(sides(), 'wwf');
  x.click('pc', 'board', 'fm'); await x.advance();
  p = x.cfg().pieces;
  assert(p.board.web === false && p.cap.where === 'chat' && p.scorer.web === false);
  assert.equal(sides(), 'fwf');
  const fresh = await fixture({ web: ['on'], fm: ['board', 'cap', 'scorer'] });
  fresh.click('pc', 'board', 'web'); await fresh.advance();
  p = fresh.cfg().pieces;
  assert(p.board.web === true && p.scorer.web === false && p.cap.where === 'solo', 'unset pieces are pinned, not dragged along');
  fresh.click('rec', 'pp', 'solo'); await fresh.advance();
  assert.equal(fresh.cfg().pieces.pp.on, true);
});

test('정보판에 합치기 · FM 안에서만 고를 수 있고 기본은 정보판 아래', async () => {
  const x = await fixture({ web: ['on'], fm: ['board', 'cap', 'scorer'] });
  x.cfg().pieces.board.web = false;
  x.click('x', '1'); await x.advance(100); await x.open(); x.click('d', 'cap');
  assert.match(x.html(), /data-ovkcap="board" class="on"/); assert.match(x.html(), /data-ovkcap="one" class=""/);
  x.click('cap', 'one'); await x.advance();
  assert.equal(x.cfg().pieces.cap.where, 'one'); assert.equal(x.cfg().pieces.board.web, false);
  assert.match(x.html(), /data-ovkcap="one" class="on"/); assert.match(x.html(), /data-ovkcap="board" class=""/); assert.match(x.html(), /data-ovkcap="solo" class=""/);
  assert.match(x.html(), /data-ovkm="cap"[^>]*top:19%/);
  x.click('mode', 'fm'); await x.advance(); assert.equal(x.cfg().pieces.cap.where, 'one', 'pressing the look it already has keeps it');
  x.click('mode', 'web'); await x.advance();
  assert.equal(x.cfg().pieces.cap.where, 'board'); assert.doesNotMatch(x.html(), /data-ovkcap="one"/, 'the web look has no joined plate');
  x.click('mode', 'fm'); await x.advance(); x.click('cap', 'one'); await x.advance(); x.click('cap', 'board'); await x.advance();
  assert.equal(x.cfg().pieces.cap.where, 'board'); assert.match(x.html(), /data-ovkcap="board" class="on"/);
});

test('비서 자리 · 두 모양에서 정보판 아래 / 따로 · 모양을 바꿔도 따라감', async () => {
  const x = await fixture({ web: ['on'], fm: ['board', 'cap', 'scorer'] });
  x.cfg().pieces.board.web = false;
  x.click('x', '1'); await x.advance(100); await x.open();
  x.click('d', 'cap');
  assert.match(x.html(), /data-ovkcap="board" class="on"/);
  x.click('cap', 'solo'); await x.advance();
  assert.equal(x.cfg().pieces.cap.where, 'solo');
  assert.match(x.html(), /data-ovkcap="solo" class="on"/);
  assert.match(x.html(), /data-ovkm="cap"[^>]*top:78%/);
  x.click('mode', 'web'); await x.advance();
  assert.equal(x.cfg().pieces.cap.where, 'board');
  assert(!x.storage.has('yagobi.stage.cap'));
  assert.match(x.html(), /data-ovkcap="solo" class="on"/);
  const posts = x.posts.length;
  x.click('cap', 'board'); await x.advance();
  assert.equal(x.storage.get('yagobi.stage.cap'), 'board');
  assert.equal(x.posts.length, posts, 'web place is a window setting, no FM save');
  assert.match(x.html(), /data-ovkm="cap"[^>]*top:23.5%/);
  x.click('mode', 'fm'); await x.advance();
  assert.equal(x.cfg().pieces.cap.where, 'board');
});

test('모양 스위치는 기다리지 않고 저장 · 창이 숨겨져도 대기 중인 저장은 나감', async () => {
  const x = await fixture({ web: ['on'], fm: ['board', 'cap', 'scorer'] });
  x.cfg().pieces.board.web = false;
  x.click('x', '1'); await x.advance(100); await x.open();
  x.click('mode', 'web'); await x.advance(50);
  assert.equal(x.posts.length, 1, 'no 450 ms wait');
  x.click('k', 'goal');
  x.YG.mods.ovck.ovTick(false, () => {});
  assert(x.YG.mods.ovck.isOpen(), 'list in use stays while a save waits');
  await x.advance(50);
  assert.equal(x.posts.length, 2, 'flushed at hide');
  assert.equal(x.cfg().pieces.goal.on, true);
});

// rec-3way-v1 (jacob 12-23 "지금이 디폴트로 하고(야고비) 원하면 다 따로 뺄 수도 있게")
test('경기 기록 · 선수 기록: 채팅 위(기본) / 따로 / 끄기', async () => {
  const x = await fixture({ web: ['on'], fm: ['board', 'cap', 'scorer'] });
  const fc = () => JSON.parse(x.storage.get('yagobi.fanchat') || '{}');
  const cur = k => (x.html().match(new RegExp('data-ovkrec="' + k + '" data-v="(\\w+)" class="on"')) || [])[1];
  assert.equal(cur('info'), 'chat'); assert.equal(cur('pp'), 'chat');           // nothing saved = on top of the chat
  x.click('rec', 'info', 'solo'); await x.advance();
  assert.equal(fc().rec, false); assert.equal(x.cfg().pieces.info.on, true); assert.equal(cur('info'), 'solo');
  x.click('rec', 'info', 'chat'); await x.advance();
  assert.equal(fc().rec, true); assert.equal(x.cfg().pieces.info.on, false, 'the FM box is switched off, so closing the chat pops nothing up');
  x.click('rec', 'pp', 'off'); await x.advance();
  assert.equal(fc().pp, false); assert.notEqual(x.cfg().pieces.pp.on, true); assert.equal(cur('pp'), 'off');
  x.click('k', 'pp'); await x.advance();                                         // the row itself: off ↔ on top of the chat
  assert.equal(fc().pp, true); assert.equal(cur('pp'), 'chat');
  const kept = await fixture({ web: ['on'], fm: ['board', 'pp'], storage: new Map([['yagobi.fanchat', '{"pp":false}']]) });
  assert.match(kept.html(), /data-ovkrec="pp" data-v="solo" class="on"/, 'a saved 따로 stays');
});

// start-fm-v1: the core names the pieces that start inside FM; a saved side always wins
test('처음 자리 · 조각마다 FM 안 / 야고비 창 · 고른 것은 그대로 · 어느 조합에서도 누른 쪽으로', async () => {
  const T = ['board', 'cap', 'scorer'];
  const on = { on: true, pieces: { board: { on: true }, cap: { on: true }, scorer: { on: true } } };
  const tag = (x, k, v) => (x.html().match(new RegExp('<button[^>]*data-ovkpc="' + k + '" data-v="' + v + '"[^>]*>')) || [''])[0];
  const sides = x => T.map(k => /class="on"/.test(tag(x, k, 'web')) ? 'w' : 'f').join('');
  for (let m = 0; m < 8; m++) {
    const startFm = T.filter((k, i) => m >> i & 1), first = T.map((k, i) => m >> i & 1 ? 'f' : 'w').join('');
    for (let i = 0; i < 3; i++) {
      const x = await fixture({ host: true, web: ['on'], cfg: on, startFm });
      assert.equal(sides(x), first, 'start ' + startFm);
      const to = first[i] === 'w' ? 'fm' : 'web', want = T.map((k, n) => n === i ? to[0] : first[n]).join('');
      x.click('pc', T[i], to); await x.advance();
      assert.equal(sides(x), want, startFm + ' press ' + T[i]);
      x.click('pc', T[i], to === 'fm' ? 'web' : 'fm'); await x.advance();
      assert.equal(sides(x), first, startFm + ' back ' + T[i]);
    }
  }
  const all = await fixture({ host: true, web: ['on'], cfg: on, startFm: T });
  for (const k of T) { assert.match(tag(all, k, 'fm'), /FM 안 · 기본/); assert.doesNotMatch(tag(all, k, 'web'), /· 기본/); }
  const none = await fixture({ host: true, web: ['on'], cfg: on, startFm: [] });
  for (const k of T) { assert.match(tag(none, k, 'web'), /야고비 창 · 기본/); assert.doesNotMatch(tag(none, k, 'fm'), /· 기본/); }
  const web = copy(on); web.pieces.board.web = web.pieces.scorer.web = true; web.pieces.cap.where = 'board';
  assert.equal(sides(await fixture({ host: true, web: ['on'], cfg: web, startFm: T })), 'www', 'who pressed 전부 야고비 창 keeps it');
  const top = await fixture({ host: true, web: ['on'], cfg: on, startFm: T, storage: [['yagobi.stage.cap', 'chat']] });
  assert.equal(sides(top), 'fwf', '비서 on top of the fan chat stays there');
  top.click('pc', 'cap', 'fm'); await top.advance();
  assert.equal(sides(top), 'fff');
});

module.exports = { fixture, fmKeys, source, live };
if (require.main === module) (async () => {
  let pass = 0;
  for (const { name, fn } of cases) {
    try { await fn(); pass++; console.log('✅ ' + name); }
    catch (err) { console.error('❌ ' + name, err); process.exitCode = 1; }
  }
  console.log('ovm ' + pass + '/' + cases.length);
})();
