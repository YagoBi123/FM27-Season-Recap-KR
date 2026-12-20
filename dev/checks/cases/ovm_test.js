// GPT-143 · node dev/checks/cases/ovm_test.js <live dir>
// Node only. Exercise the shipped checklist through its gear event and rendered buttons.
// Load only the storage bridge from app.js. No app startup, network, game or real clock.
'use strict';
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const assert = require('node:assert/strict');
const live = process.argv[2] || path.resolve(__dirname, '../../../ai/SeasonRecapAI/live');
const source = name => fs.readFileSync(path.join(live, name), 'utf8');
const app = source('app.js'), moduleJs = source('mod-ovck.js');
const start = app.indexOf('var OVCK_W'), end = app.indexOf('var isCap', start);
assert(start >= 0 && end > start, 'locate YG.ovck bridge');
const bridge = app.slice(start, end);
const webKeys = 'on cap gslive pp goal gstrip fj gsq'.split(' ');
const fmKeys = 'cap pp bar info goal scorer subcard othergoal pktrack lineup mcard ht ft notice note coin month recap'.split(' ');
const twins = ['cap', 'pp', 'goal'];
const bits = (keys, selected) => Object.fromEntries(keys.map(k => [k, selected.includes(k)]));
const copy = x => JSON.parse(JSON.stringify(x));
const flush = () => new Promise(resolve => setImmediate(resolve));

async function fixture(opts = {}) {
  let now = 100000, serial = 0, version = 1, conflicts = opts.conflicts || 0;
  const timers = new Map(), handlers = {}, storage = new Map(opts.storage), posts = [], calls = [], errors = [];
  const tag = () => version.toString(16).padStart(64, '0');
  const fm = Object.fromEntries(fmKeys.map(k => [k, { on: (opts.fm || []).includes(k), alpha: 2 }]));
  let cfg = { on: opts.master !== false, webMode: 'both', pieces: fm, goallook: 'e',
    ui: { thin: true, quick: true }, extra: opts.large ? '한'.repeat(3000) : 'keep' };
  const web = bits(webKeys, opts.web || []);
  storage.set('yagobi.fjmode', web.fj ? 'all' : 'off');
  delete web.fj;
  storage.set('yagobi.overlay', JSON.stringify(web));
  if (opts.prev) storage.set('yagobi.ovckprev', JSON.stringify(opts.prev));

  function checkTwins() {
    const o = JSON.parse(storage.get('yagobi.overlay'));
    for (const k of twins) if (cfg.on && cfg.pieces[k].on && o[k]) errors.push(k + ' on twice');
  }
  const localStorage = {
    getItem: k => storage.get(k) ?? null,
    setItem(k, v) { storage.set(k, String(v)); if (k === 'yagobi.overlay') checkTwins(); },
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
      checkTwins();
    }
    return reply({ cfg, cfgTag: tag(), moved: opts.moved || [], sizes: {}, txt: '' });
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
    ppOn: () => overlay().pp !== false, gsOn: () => overlay().gstrip !== false,
    gwOn: () => overlay().goal !== false, gsQuiet: () => overlay().gsq === true,
    fjAll: () => storage.get('yagobi.fjmode') === 'all'
  });
  ctx.window = ctx;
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
  return { click, advance, open, calls, posts, storage, html: () => root.innerHTML,
    cfg: () => cfg, web: () => Object.fromEntries(webKeys.map(k => [k, YG.ovck.is(k)])) };
}

const cases = [];
function test(name, fn) { cases.push({ name, fn }); }

test('23개 항목 · 접기 기억 · 닫은 동안 요청 없음', async () => {
  const x = await fixture();
  assert(x.html().includes('경기 오버레이'), 'combined title');
  assert(x.html().includes('23개'), 'total count');
  x.click('fold', '2');
  x.click('fold', '3');
  const ids = page => [...page.html().matchAll(/data-ovkk="([^"]+)"/g)].map(m => m[1]);
  const order = 'on cap pp gslive bar info goal gstrip scorer subcard othergoal pktrack lineup mcard ht ft notice note coin month recap fj gsq'.split(' ');
  assert.deepEqual(ids(x), order);
  x.click('x', '1');
  const count = x.calls.length;
  await x.advance(60000);
  assert.equal(x.calls.length, count);
  const reopened = await fixture({ storage: x.storage });
  assert.deepEqual(ids(reopened), order);
});

test('비서 자막 · 선수 기록 판 · 골 연출 양방향 이동', async () => {
  const x = await fixture({ web: twins });
  for (const side of ['fm', 'web']) {
    for (const k of twins) x.click('side', k, side);
    await x.advance();
    for (const k of twins) {
      assert.equal(x.cfg().pieces[k].on, side === 'fm', k + ' FM');
      assert.equal(x.web()[k], side === 'web', k + ' web');
    }
  }
});

test('전부 끄기 → 다시 켜기 · 모드 2개와 접힌 항목 포함', async () => {
  const web = ['on', 'cap', 'gslive', 'gstrip', 'fj', 'gsq'];
  const fm = fmKeys.filter(k => !['cap', 'coin', 'ft'].includes(k));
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
  assert.deepEqual(x.cfg().ui, {...before.ui,ovhost:'hybrid'});
  assert.equal(x.cfg().extra, before.extra);
});

test('기존 6개 키 ovckprev 읽기', async () => {
  const web = ['cap', 'pp', 'gstrip'];
  const x = await fixture({ prev: bits(webKeys.slice(0, 6), web) });
  x.click('all', 'on');
  await x.advance();
  assert.deepEqual(x.web(), bits(webKeys, web));
  assert(fmKeys.every(k => !x.cfg().pieces[k].on));
});

test('FM 안 다섯 번 클릭 · 마지막 입력 후 350ms 이상 · POST 한 번', async () => {
  const x = await fixture({ master: false });
  const keys = ['bar', 'info', 'scorer', 'subcard', 'othergoal'];
  for (const key of keys) { x.click('k', key); await x.advance(50); }
  await x.advance(299);
  assert.equal(x.posts.length, 0);
  await x.advance(1);
  assert.equal(x.posts.length, 1);
  assert.equal(x.cfg().on, true);
  assert(keys.every(k => x.cfg().pieces[k].on));
});

test('충돌 뒤 한 번만 다시 읽기 · 다른 변경 보존 · 재충돌 중단', async () => {
  for (const conflicts of [1, 2]) {
    const x = await fixture({ conflicts });
    x.click('k', 'bar');
    await x.advance(5000);
    assert.deepEqual(x.calls.slice(x.calls.indexOf('POST')), ['POST', 'GET', 'POST']);
    assert.equal(x.cfg().ui.thin, false);
    assert.equal(x.cfg().pieces.bar.on, conflicts === 1);
  }
});

test('득점자 카드 자리 · 기존 이동값 해제', async () => {
  const x = await fixture({ fm: ['scorer'], moved: ['scorer'] });
  x.click('d', 'scorer');
  x.click('pl', 'scorer', 'bl');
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
  x.click('k', 'info');
  await x.advance();
  assert.equal(x.posts.length, 0);
});

test('한 묶음에서 두 번 이동 · 자리 두 곳 · 중계 스타일 G', async () => {
  const x = await fixture({ web: ['cap'], fm: ['scorer', 'bar'], moved: ['scorer', 'bar'] });
  x.click('side', 'cap', 'fm');
  x.click('side', 'cap', 'web');
  x.click('d', 'scorer'); x.click('pl', 'scorer', 'tc');
  x.click('d', 'bar'); x.click('pl', 'bar', 'tr');
  x.click('st', 'g');
  await x.advance();
  assert.equal(x.posts.length, 1);
  assert.deepEqual(x.posts[0].resetPlace, ['scorer', 'bar']);
  assert(x.web().cap && !x.cfg().pieces.cap.on);
  assert.equal(x.cfg().pieces.bar.place, 'tr');
  assert.equal(x.cfg().pieces.scorer.place7, 'tc');
  assert(x.cfg().setchat && x.cfg().gAuto);
  x.click('st', 'e'); await x.advance();
  assert(!x.cfg().setchat && !x.cfg().gAuto);
});

test('마스터가 꺼져 있어도 항목별 기억 · 숨은 위쪽 정보창 스위치', async () => {
  const x = await fixture({ master: false, fm: ['cap', 'notice'], web: ['on', 'gslive', 'gsq'] });
  x.click('all', 'off'); await x.advance();
  x.click('all', 'on'); await x.advance();
  assert.equal(x.cfg().on, false);
  assert(x.cfg().pieces.cap.on && x.cfg().pieces.notice.on);
  assert.equal(x.web().gslive, false);
  assert.equal(JSON.parse(x.storage.get('yagobi.overlay')).gslive, true);
  assert(x.web().on && x.web().gsq);
});

test('저장 대기 중 닫기 · 한 번만 저장하고 대기 종료', async () => {
  const x = await fixture({ web: ['goal'] });
  x.click('side', 'goal', 'fm');
  x.click('x', '1'); await x.advance();
  assert.equal(x.posts.length, 1);
  assert(x.cfg().pieces.goal.on && !x.web().goal);
  const n = x.calls.length;
  await x.advance(60000); assert.equal(x.calls.length, n);
});

test('활성 23개 전부 포함 · 두 묶음의 4/4 · 5/5 표시 · 즉시 복원', async () => {
  const x = await fixture({ web: webKeys.filter(k => !twins.includes(k)), fm: fmKeys });
  assert(x.html().includes('<em>23개 중 23개</em>'));
  for (const count of ['4/4','5/5']) assert(x.html().includes('>'+count+'<'));
  x.click('all', 'off'); x.click('all', 'on');
  await x.advance();
  assert.equal(x.posts.length, 1);
  assert(x.html().includes('<em>23개 중 23개</em>'));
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

(async () => {
  let pass = 0;
  for (const { name, fn } of cases) {
    try { await fn(); pass++; console.log('✅ ' + name); }
    catch (err) { console.error('❌ ' + name, err); process.exitCode = 1; }
  }
  console.log('ovm ' + pass + '/' + cases.length);
})();
