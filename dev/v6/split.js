/* 야고비 6 · 6.2 나누기 도구 (v6-split-v1)
 * node dev/v6/split.js <live dir> [--dry]
 * app.js 의 큰 IIFE 안 함수 가운데 한 방(또는 눌러야 뜨는 창)에서만 쓰는 것을 mod-room-<방>.js 로 옮긴다.
 * 옮긴 함수 자리에는 같은 이름의 짧은 대리 함수가 남아, 처음 불릴 때 그 파일을 읽어 (같은 스코프에서 direct eval) 진짜 함수로 넘긴다.
 * 같은 스코프라 state·esc·$ 같은 바깥 변수를 그대로 쓴다. 손으로 자르지 않으므로 최신 app.js 에 언제든 다시 돌릴 수 있다.
 * 결과 app.js 는 원본과 같은 동작이어야 한다: dev/checks/screens.py · numcheck.py · dev/perf/gate.sh 로 확인.
 */
'use strict';
const fs = require('fs'), path = require('path');
const NM = path.join(__dirname, 'node_modules');
const acorn = require(path.join(NM, 'acorn')), walk = require(path.join(NM, 'acorn-walk'));
const dir = process.argv[2], dry = process.argv.includes('--dry');
const file = path.join(dir, 'app.js'), src = fs.readFileSync(file, 'utf8');
if (src.indexOf('v6-split-v1') >= 0) { console.error('이미 나눈 app.js 예요. 원본에 돌려 주세요.'); process.exit(2); }
const ast = acorn.parse(src, { ecmaVersion: 'latest', sourceType: 'script' });
let iife = null; walk.simple(ast, { FunctionExpression(n) { if (!iife || n.body.body.length > iife.body.body.length) iife = n; } });
const body = iife.body.body;
const F = {}, other = [];
for (const s of body) { if (s.type === 'FunctionDeclaration') F[s.id.name] = { node: s, size: s.end - s.start, refs: new Set() }; else other.push(s); }
const names = new Set(Object.keys(F));
function refsOf(node) { const r = new Set(); walk.full(node, n => { if (n.type === 'Identifier' && names.has(n.name)) r.add(n.name); }); return r; }
for (const k in F) { F[k].refs = refsOf(F[k].node.body); F[k].refs.delete(k); }
// names that must stay: written to, given properties, or compared by identity
const pinned = new Set();
walk.full(ast, n => {
  if (n.type === 'AssignmentExpression' && n.left.type === 'Identifier' && names.has(n.left.name)) pinned.add(n.left.name);
  if (n.type === 'AssignmentExpression' && n.left.type === 'MemberExpression' && n.left.object.type === 'Identifier' && names.has(n.left.object.name)) pinned.add(n.left.object.name);
  if (n.type === 'MemberExpression' && n.object.type === 'Identifier' && names.has(n.object.name) && !n.computed && /^(prototype|length|name)$/.test(n.property.name)) pinned.add(n.object.name);
  if (n.type === 'BinaryExpression' && /^[!=]==?$/.test(n.operator)) for (const s of [n.left, n.right]) if (s.type === 'Identifier' && names.has(s.name)) pinned.add(s.name);
  if (n.type === 'CallExpression' && n.callee.type === 'MemberExpression' && /^(removeEventListener)$/.test(n.callee.property.name || '')) for (const a of n.arguments) if (a.type === 'Identifier' && names.has(a.name)) pinned.add(a.name);
});
const vr = src.match(/function viewRenderers\(\) \{ return (\[[\s\S]*?\]\]); \}/);
if (!vr) { console.error('viewRenderers 를 못 찾았어요'); process.exit(2); }
const views = [...vr[1].matchAll(/\['(\w+)', (\w+),/g)].map(m => [m[1], m[2]]);
const ROOM = { now: 'today', game: 'match', matches: 'match', squad: 'squad', tactic: 'squad', desk: 'squad', training: 'squad', youth: 'squad', scout: 'buy', market: 'buy', predict: 'rec', stats: 'rec', records: 'rec', lab: 'rec', trophy: 'rec', recap: 'rec', review: 'rec', story: 'play', club: 'play', fans: 'play', cards: 'play', deck: 'play', ach: 'play', yach: 'play', diary: 'play' };
// rooms that draw during our match stay in app.js (no file read mid-match)
const KEEP_ROOMS = new Set(['today', 'match']);
const renderers = new Set(views.map(v => v[1]).concat(['viewRenderers']));
function reach(roots, stop) { const seen = new Set(), st = [...roots]; while (st.length) { const x = st.pop(); if (seen.has(x) || !F[x]) continue; seen.add(x); for (const y of F[x].refs) if (!stop.has(y)) st.push(y); } return seen; }
const bootRefs = new Set(); for (const s of other) refsOf(s).forEach(x => bootRefs.add(x));
const core = reach([...bootRefs].filter(x => !renderers.has(x)), renderers);
const owner = {};
for (const [v, fn] of views) { const r = ROOM[v]; if (!r) continue; for (const f of reach([fn], new Set([...renderers].filter(x => x !== fn)))) { if (core.has(f)) continue; (owner[f] = owner[f] || new Set()).add(r); } }
const groups = {};
for (const f in owner) { if (owner[f].size !== 1 || pinned.has(f)) continue; const r = [...owner[f]][0]; if (KEEP_ROOMS.has(r)) continue; (groups[r] = groups[r] || []).push(f); }
// a renderer must not move if something it needs stayed pinned... (pinned ones simply stay in app.js; moved code still sees them in scope)
let out = src, moved = 0, stubs = [];
const edits = [];
for (const r in groups) for (const f of groups[r]) { const n = F[f].node; edits.push({ s: n.start, e: n.end, r, f }); }
edits.sort((a, b) => b.s - a.s);
const files = {};
for (const ed of edits) {
  const code = src.slice(ed.s, ed.e);
  (files[ed.r] = files[ed.r] || []).unshift(code);
  out = out.slice(0, ed.s) + 'function ' + ed.f + '() { return v6L(\'' + ed.r + '\', \'' + ed.f + '\', this, arguments); }' + out.slice(ed.e);
  moved += ed.e - ed.s;
}
// the loader sits at the top of the IIFE (after 'use strict'), so direct eval sees the IIFE's scope
const LOADER = "\n  // v6-split-v1: functions of one room live in mod-room-<room>.js and are read on first use (same scope, direct eval)\n" +
  "  var V6R = {};\n" +
  "  function v6Room(r) { if (V6R[r]) return V6R[r]; var x = new XMLHttpRequest(); x.open('GET', '/mod-room-' + r + '.js?b=' + encodeURIComponent(typeof BUILD_TAG === 'string' ? BUILD_TAG : ''), false); x.send(null); if (x.status !== 200) throw new Error('mod-room-' + r + ' ' + x.status); V6R[r] = eval(x.responseText + '\\n//# sourceURL=mod-room-' + r + '.js'); return V6R[r]; }\n" +
  "  function v6L(r, f, self, args) { v6Css(r); return v6Room(r)[f].apply(self, args); }\n" +
  "  function v6Css(r) { if (V6R['c' + r]) return; V6R['c' + r] = 1; var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = '/room-' + r + '.css?b=' + encodeURIComponent(typeof BUILD_TAG === 'string' ? BUILD_TAG : ''); document.head.appendChild(l); }\n" +
  "  function v6Warm(r) { try { v6Room(r); } catch (e) { } }\n";
const us = out.indexOf("'use strict';", iife.body.start); if (us < 0 || us > iife.body.start + 200) { console.error('use strict 자리를 못 찾았어요'); process.exit(2); }
out = out.slice(0, us + 13) + LOADER + out.slice(us + 13);
const kb = x => (Buffer.byteLength(x) / 1024).toFixed(0) + 'KB';
console.log('app.js', kb(src), '→', kb(out));
for (const r in files) {
  const fns = groups[r];
  const txt = '/* 야고비 6 · ' + r + ' 방 코드 (v6-split-v1, dev/v6/split.js 가 app.js 에서 자동으로 옮김 — 직접 고치지 말 것) */\n(function () {\n' + files[r].join('\n') + '\nreturn { ' + fns.map(f => f + ': ' + f).join(', ') + ' };\n})()';
  console.log('mod-room-' + r + '.js', kb(txt), fns.length + '개');
  if (!dry) fs.writeFileSync(path.join(dir, 'mod-room-' + r + '.js'), txt);
}
console.log('pinned (그대로 둔 것)', [...pinned].filter(f => owner[f] && owner[f].size === 1).length);
if (!dry) fs.writeFileSync(file, out);
// ── CSS: a rule moves to room-<r>.css only when EVERY class it names appears in that room's moved code and nowhere else
// (not in the rest of app.js, other mod-*.js, index.html). Words are taken loosely, so anything doubtful stays in app.css.
const cssFile = path.join(dir, 'app.css');
// CSS 나누기는 V6CSS=1 일 때만 (기본 꺼짐): 규칙 순서가 바뀌면 글씨 크기·줄 높이가 1~2px 달라지는 곳이 생겨서 6.0.0 에선 안전하게 app.css 통째로 둔다.
if (process.env.V6CSS === "1" && fs.existsSync(cssFile) && Object.keys(files).length) {
  const postcss = require(path.join(NM, 'postcss'));
  const words = t => new Set((t.match(/[A-Za-z_][A-Za-z0-9_-]*/g) || []));
  const core = words(out);
  for (const f of fs.readdirSync(dir)) if ((/^mod-.*\.js$/.test(f) && !/^mod-room-/.test(f)) || /\.html$/.test(f)) words(fs.readFileSync(path.join(dir, f), 'utf8')).forEach(w => core.add(w));
  const roomW = {}; for (const r in files) roomW[r] = words(files[r].join('\n'));
  const css = postcss.parse(fs.readFileSync(cssFile, 'utf8')), outR = {}; let movedC = 0;
  // 1) 어느 방 것인지 정하기 (클래스가 전부 한 방 코드에만 있을 때)
  const all = [];
  css.walkRules(rule => {
    if (rule.parent && rule.parent.type === 'atrule' && /keyframes/i.test(rule.parent.name)) return;
    const it = { rule, home: null, props: new Set(), tail: null };
    rule.walkDecls(d => it.props.add(d.prop.replace(/^-(webkit|moz|ms)-/, '')));
    // 오른쪽 끝 조각들 (콤마마다): 그 조각에 붙은 태그·클래스
    const spec = sel => { const t = sel.replace(/::[a-z-]+/gi, ' ').replace(/:(not|is|where|has)\(/gi, ' ('); return [(t.match(/#[\w-]+/g) || []).length, (t.match(/\.[\w-]+|\[[^\]]*\]|:[a-z-]+/gi) || []).length, (t.match(/(^|[\s>+~(])[a-z][a-z0-9]*/gi) || []).length]; };
    it.spec = rule.selectors.map(spec).reduce((m, x) => (x[0] - m[0] || x[1] - m[1] || x[2] - m[2]) > 0 ? x : m, [0, 0, 0]);
    it.lo = rule.selectors.map(spec).reduce((m, x) => (x[0] - m[0] || x[1] - m[1] || x[2] - m[2]) < 0 ? x : m, [99, 99, 99]);
    it.tail = rule.selectors.map(sel => { const last = sel.trim().split(/\s*[\s>+~]\s*/).pop().replace(/::?[a-z-]+(\([^)]*\))?/gi, '');
      return { tag: (last.match(/^[a-z][a-z0-9]*/i) || [null])[0], cls: [...last.matchAll(/\.([A-Za-z_][A-Za-z0-9_-]*)/g)].map(m => m[1]) }; });
    all.push(it);
    const cls = [...rule.selector.matchAll(/\.([A-Za-z_][A-Za-z0-9_-]*)/g)].map(m => m[1]); if (!cls.length) return;
    let home = null;
    for (const c of cls) { if (core.has(c)) return; const rs = Object.keys(roomW).filter(r => roomW[r].has(c)); if (rs.length !== 1) return; if (home && home !== rs[0]) return; home = rs[0]; }
    it.home = home;
  });
  // 2) 순서 지키기: 방 CSS 는 app.css 뒤에 붙으니, 원래 그 규칙보다 "뒤에" 있던 남는 규칙이
  //    같은 속성을 덮어쓸 수 있으면 옮기지 않는다 (예: 맨 뒤 '글씨 최소 11px' 규칙). 뒤에서부터 정한다.
  const ge = (a, b) => (a[0] - b[0] || a[1] - b[1] || a[2] - b[2]) >= 0;
  const shell = new Set(); for (const f of fs.readdirSync(dir)) if (/\.html$/.test(f)) words(fs.readFileSync(path.join(dir, f), 'utf8')).forEach(w => shell.add(w));
  ['light', 'dark', 'v6', 'yl', 'sbslim', 'compact', 'big', 'wide'].forEach(w => shell.add(w));
  // 남은 규칙이 방 화면에 닿으려면 그 선택자의 클래스가 전부 그 방 코드(또는 바깥 틀)에 있어야 한다
  const reach = (c, r) => [...c.rule.selector.matchAll(/\.([A-Za-z_][A-Za-z0-9_-]*)/g)].every(m => roomW[r.home].has(m[1]) || shell.has(m[1]));
  const may = (c, r) => ge(c.spec, r.lo) && reach(c, r) && c.tail.some(x => r.tail.some(y => {
    if (x.tag && y.tag && x.tag.toLowerCase() !== y.tag.toLowerCase()) return false;
    // 남은 규칙이 겨누는 클래스가 그 방 코드에 하나라도 없으면 그 방 화면에는 안 닿는다
    return true;
  }));
  const byProp = {};
  let kept = 0;
  for (let i = all.length - 1; i >= 0; i--) {
    const it = all[i];
    if (it.home) {
      let clash = false;
      for (const pr of it.props) { for (const c of (byProp[pr] || [])) if (may(c, it)) { clash = true; it.blk = pr + ' ← ' + c.rule.selector.slice(0, 60); break; } if (clash) break; }
      if (clash) { it.home = null; kept++; if (process.env.V6DBG) { const k = it.blk; (global.BLK = global.BLK || {})[k] = (global.BLK[k] || 0) + 1; } }
    }
    if (!it.home) it.props.forEach(pr => (byProp[pr] = byProp[pr] || []).push(it));
  }
  for (const it of all) {
    if (!it.home) continue; const rule = it.rule;
    let txt = rule.toString(); if (rule.parent && rule.parent.type === 'atrule') txt = '@' + rule.parent.name + ' ' + rule.parent.params + ' { ' + txt + ' }';
    (outR[it.home] = outR[it.home] || []).push(txt); movedC += txt.length; rule.remove();
  }
  console.log('순서 때문에 남긴 규칙', kept);
  if (process.env.V6DBG) console.log(Object.entries(global.BLK || {}).sort((a, b) => b[1] - a[1]).slice(0, 15));
  css.walkAtRules(a => { if (a.nodes && !a.nodes.length) a.remove(); });
  console.log('app.css', kb(fs.readFileSync(cssFile, 'utf8')), '→', kb(css.toString()));
  for (const r in files) { const t = (outR[r] || []).join('\n'); console.log('room-' + r + '.css', kb(t)); if (!dry) fs.writeFileSync(path.join(dir, 'room-' + r + '.css'), '/* 야고비 6 · ' + r + ' 방 CSS (v6-split-v1 자동) */\n' + t); }
  if (!dry) fs.writeFileSync(cssFile, css.toString());
}
