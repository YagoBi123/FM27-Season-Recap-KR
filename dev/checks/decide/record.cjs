// Run with Node from the patched source root, or pass that directory as argv[2].
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(process.argv[2] || '.');
const esc = text => String(text).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const games = results => [...results].map(res => ({ res }));

for (const dir of ['ai/SeasonRecapAI/live', 'basic/SeasonRecap/live']) {
  const input = fs.readFileSync(path.join(root, dir, 'mod-decrecord.js'), 'utf8');
  const listeners = {}, elements = {
    'view-records': { addEventListener: (name, fn) => { listeners[name] = fn; } }
  };
  const document = {
    getElementById: id => elements[id], createElement: () => ({}),
    head: { appendChild: el => { elements[el.id] = el; } }
  };
  const d = { career: 'test', club: 'A', season: '2027/28' };
  const state = { data: d, view: 'records' };
  const event = {
    id: 'in:"test"', title: 'A<&">' + 'long'.repeat(40), date: '2027-11-11',
    before: games('WDLWDLWWDW'), after: games('LW')
  };
  const first = { games: event.before.concat(event.after), events: [event] };
  const past = { games: games('D'), events: [{ ...event, title: '새 주전', before: [], after: games('D') }] };
  const seasons = { '2027/28': first, '2026/27': past, '2025/26': { games: games('W'), events: [] }, '2024/25': { games: [], events: [] } };
  let loads = 0, reads = 0, focused = false, jump, ready;
  const M = {
    seasons: () => Object.keys(seasons),
    read(data, year) { assert.equal(data, state.data); reads++; return seasons[year]; },
    open: (...args) => { jump = args; }
  };
  const YG = { state, esc, mods: { decide: M }, loadDecide(done) { loads++; done(M); } };
  const body = { innerHTML: '', querySelector: () => ({ focus() { focused = true; } }) };
  const box = { matches: c => c === 'details.dcr', isConnected: true, querySelector: () => body };
  const toggle = open => { box.open = open; listeners.toggle({ target: box }); };
  const select = value => listeners.change({ target: { value, matches: c => c === '[data-dcr-year]', closest: () => box } });
  const text = () => body.innerHTML.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
  vm.runInNewContext(input, { window: { YG }, document });
  const card = YG.mods.decrecord.card;
  const closed = card(d);
  assert.match(closed, /결정으로 나눈 성적/);
  assert.doesNotMatch(closed, / open>/);
  assert.equal(loads, 0, 'closed card must not load comparison code');
  toggle(true);
  assert.equal(loads, 1);
  assert.equal(reads, 1);
  assert.match(card(d), / open>/);
  assert.match(text(), /10경기 5승 3무 2패 후 · 2경기 1승 0무 1패/);
  assert.ok(body.innerHTML.includes(esc(event.title)) && body.innerHTML.includes(esc(event.id)));
  assert.doesNotMatch(body.innerHTML, /승률|때문에|덕분에|효과/);
  select('2026/27');
  assert.equal(focused, true);
  // A decision before the first match of the season cannot split anything: it is left out.
  assert.match(text(), /이 시즌에는 기록에서 찾은 결정이 없어요/);
  listeners.click({ target: { closest: () => ({ getAttribute: () => event.id }) } });
  assert.deepEqual(jump, ['2026/27', event.id]);
  select('2025/26');
  assert.match(text(), /결정이 없어요/);
  select('2024/25');
  assert.match(text(), /기록이 없어요/);

  // A rewind removes the picked season. Never paint old rows while hidden or after closing.
  delete seasons['2024/25'];
  toggle(false);
  assert.doesNotMatch(card(d), / open>/);
  toggle(true);
  assert.ok(body.innerHTML.includes(esc(event.title)));
  YG.loadDecide = done => { ready = done; };
  const before = reads;
  toggle(false); toggle(true); toggle(false); ready(M);
  assert.equal(reads, before);
  toggle(true); state.view = 'now'; ready(M);
  assert.equal(reads, before);
  assert.equal(state.dirty.records, true);
  state.view = 'records';
  YG.loadDecide = (_, fail) => fail();
  toggle(false); toggle(true);
  assert.match(text(), /다시 펼쳐/);
  assert.doesNotMatch(card({ ...d, season: '2028/29' }), / open>/);
  console.log(dir + ' · record OK');
}
