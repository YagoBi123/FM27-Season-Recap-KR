'use strict';
// node dev/checks/cases/r5_prune_test.cjs <edition/live> [before]
// "before" inspects an unpatched checkout. No browser, asset generation, server or user profile.
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const {block} = require('../../ov/build.cjs');
const overlayCss = require('../../ov/css.cjs');
const live = path.resolve(process.argv[2]), before = process.argv[3] === 'before';
const read = f => fs.readFileSync(path.join(live, f), 'utf8');
const groups = {
  'app.js': 'poisson fjLook fjSzSet gwCalm pmSettle missionsCard toonAiOn windowCard scTodayRoom scTodo labInfmSet capHead coMuteBtn sbxHlStyle gcStrip bxiBlock caCard gameLine',
  'mod-continue.js': 'cname stuckLine setTitle',
  'mod-fanchat.js': 'ysRefund shWornAny shIncome shCard shHidIt fjcOff shGroups shTags sdChat ysUpgrade shSideHtml shMarkCss shopHtml stgPitch',
  'mod-halftime.js': 'bodyFace curMod moodAfter crGuide crApply',
  'mod-paper.js': 'manCard',
  'mod-pitch.js': 'inlineTeams',
  'mod-seasonpages.js': before?'chartSvg R3_LABELS rvLeft':'R3_LABELS rvLeft'
};
// The season reel now uses exactly one chart helper. Keep the other
// retired identifiers under the original no-reference check.
if (!before) {
  const pages = read('mod-seasonpages.js');
  assert.equal((pages.match(/function chartSvg[(]/g)||[]).length,1);
  assert.match(pages,/seasonreel[?][.]mount[(]place,S,rvFilmKit,chartSvg[)]/);
  assert.equal((pages.match(/chartSvg/g)||[]).length,2);
}
const retired = new Set((
  'ca-wrap ch-clubs ch-none db-d db-dot gm-idle mini-form mini-head mini-now mini-op now-brief ' +
  'rvx-ach rvx-flow rvx-hl rvx-kick rvx-pos sg-head sg-quip sg-stat sg-top sr-awards sr-matches sr-note sr-two ' +
  'tr-cabinet tr-career tr-cclub tr-chances tr-div tr-empty tr-empty-shelf tr-item tr-medals tr-plank tr-pos tr-shelf ' +
  'tr-shelfcard tr-tro tr-yclub tr-yearsec tr-yhead tr-yitem tr-ylist tr-yseason tr-ytro ' +
  'tw-extra tw-fan tw-guess tw-head tw-kick tw-main tw-note tw-pundit tw-ratio tw-spots tw-v2 tw-vs ' +
  'wn-box wn-dacts wn-detail wn-dno wn-fix wn-g wn-head wn-list wn-pic'
).split(' '));

function walk(n, visit) {
  if (!n || typeof n.type !== 'string' || visit(n) === false) return;
  for (const v of Object.values(n)) {
    if (Array.isArray(v)) v.forEach(c => walk(c, visit));
    else if (v && typeof v === 'object') walk(v, visit);
  }
}

const extracted = {};
for (const [file, list] of Object.entries(groups)) {
  const src = read(file), body = block(src), names = new Set(list.split(' '));
  const key = file === 'mod-fanchat.js' ? ['SH_SUBR', 'FJC_OFF'] : [];
  const found = new Set(), sought = new Set([...names, ...key]);
  // No identifier outside a retired subtree may mention its bindings, even as an object key.
  // No string or template (including inside those subtrees) may name a retired binding.
  for (const stmt of body) {
    walk(stmt, n => {
      if (n.type === 'FunctionDeclaration' && names.has(n.id.name) ||
          n.type === 'VariableDeclarator' && key.includes(n.id?.name)) {
        assert(!found.has(n.id.name), file + ': duplicate ' + n.id.name);
        found.add(n.id.name);
        return false;
      }
      if (n.type === 'Identifier') assert(!sought.has(n.name), file + ': still references ' + n.name);
    });
    walk(stmt, n => {
      const value = n.type === 'Literal' ? n.value : n.type === 'TemplateElement' ? n.value.cooked : null;
      if (typeof value === 'string') {
        for (const k of value.match(/[a-zA-Z_$][\w$]*/g) || []) assert(!sought.has(k), file + ': string lookup ' + k);
      }
      if (n.type === 'CallExpression' || n.type === 'NewExpression') {
        assert(!['eval', 'Function'].includes(n.callee.name), file + ': review dynamic code');
      }
    });
    if (stmt.type === 'FunctionDeclaration' &&
        ['renderGame', 'gsLine', 'gsHtml', 'shOpen', 'shDraw'].includes(stmt.id.name)) {
      extracted[stmt.id.name] = src.slice(stmt.start, stmt.end);
    }
  }
  assert.deepEqual(found, before ? sought : new Set(), file);
}

function probe(names, sandbox, expr) {
  return vm.runInNewContext('"use strict";\n' + names.map(k => extracted[k]).join('\n') + '\n' + expr,
    sandbox, {timeout: 2000});
}
assert.match(extracted.renderGame, /\bgsLine\(d\)/);
function goal(entry, done = false) {
  const data = {liveMatch: {match: {live: true}}};
  return probe(['gsLine', 'gsHtml'], {
    data, esc: String, lastName: String, GS_KEEP: 1000, Date: {now: () => 1000},
    mcMinute: () => 44, mcIsFT: () => done,
    gsTrack: () => ({at: 1000, ours: true, home: '가상 홈', away: '가상 원정', min: '44', ...entry})
  }, 'gsLine(data)');
}
assert.match(goal({hs: 1, as: 0, who: '가상 선수'}), /가상 홈 1–0 가상 원정.*가상 선수/);
assert.match(goal({var: true, hs: 0, as: 0}), /득점 취소.*0 – 0/);
assert.match(goal({var: true}), /득점 취소.*확인 중/);
assert.equal(goal({old: true}), '');
assert.equal(goal({}, true), '');
assert.match(read('mod-goalclip.js'), /gc-strip/);
assert.match(read('mod-scoutplan.js'), /pages:\{empty:scEmptyHtml/);
assert.match(read('mod-scmap.js'), /function mount\([\s\S]*function graph\([\s\S]*function file\([\s\S]*m\.scmap=\{mount,open\}/);
assert.match(read('mod-scmap.js'), /Y\.mods\.smpitch=\{render,click\}/);
assert.match(read('mod-fanchat.js'), /Y\.shop\.__x3\s*=[^\n]*\bshWornHtml\(/);
assert.match(read('mod-shop2.js'), /S\.shop2\s*=\s*\{open:mount,close:unmount,refresh:draw,/);
const calls = [], callbacks = [];
const shop2 = {open: k => calls.push(k), refresh: () => calls.push('refresh'), close: () => calls.push('close')};
const open = probe(['shOpen', 'shDraw'], {
  IS_OV: false, SH_OPEN: false, SH_PEEK: false, SH_PRE: null, STG_KEEP: null, shRequest: 0,
  location: {search: ''}, document: {getElementById: () => true},
  Y: {shop: {shop2}, loadMod: (k, cb) => { if (k === 'shop2') callbacks.push(cb); }}
}, '({shOpen, shDraw})');
open.shOpen(true, 'first'); open.shOpen(true, 'second');
callbacks[0](); callbacks[1]();
open.shDraw(); open.shOpen(false); open.shDraw();
assert.deepEqual(calls, ['second', 'refresh', 'close']);

// Only entire flat lines. Every selector in every comma group needs a missing positive class.
// Skip logical pseudo-class arguments, partial matches, mixed live groups and complex at-rules.
function countRules(line) {
  const media = /^\s*@media\s*\(max-width:\s*\d+px\)\s*\{\s*([^{}]+\{[^{}]+\})\s*\}\s*$/.exec(line);
  if (media) line = media[1];
  if (!/^(?:[^{}]+\{[^{}]+\})+\s*$/.test(line) || /\/\*|\*\//.test(line)) return 0;
  let count = 0;
  for (const [, group] of line.matchAll(/([^{}]+)\{[^{}]+\}/g)) {
    for (const part of group.split(',')) {
      const match = /^(?:(?:\.signings|\.tr-season\.tone-champ|body\.zoom-narrow|\.rvx-card|\.now-side >) )?\.([\w-]+)/.exec(part.trim());
      if (!match || !retired.has(match[1])) return 0;
    }
    count++;
  }
  return count;
}
assert.equal(countRules('.kept:not(.mini-head){height:0}'), 0);
assert.equal(countRules('.mini-head,.kept{height:0}'), 0);
assert.equal(countRules('.mini-head2{height:0}'), 0);
const css = read('app.css');
const counts = css.split(/\r?\n/).map(countRules).filter(Boolean);
assert.deepEqual([counts.length, counts.reduce((a,b) => a+b, 0)], before ? [104, 144] : [0, 0]);
assert(overlayCss(css).length > 0);

// Check both native callers and the original skin definitions. Output-only overlay CSS is stale
// until release packaging and is never an emitter. Only the theme sources override app.css.
const token = new RegExp('(?<![\\w-])(' + [...retired].join('|') + ')(?![\\w-])');
const prefixes = [...new Set([...retired].map(k => k.split('-')[0]))];
const dynamic = new RegExp('(?<![\\w-])(?:' + prefixes.join('|') + ')-(?=[\\x22\\x27\\x60]|\\$\\{)');
const csName = new RegExp('\\b(' + Object.values(groups).join(' ').split(' ').join('|') + '|SH_SUBR|FJC_OFF)\\b');
function checkDir(dir) {
  for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory() && !['bin','obj','node_modules'].includes(entry.name)) checkDir(file);
    if (!entry.isFile() || !/\.(?:js|cjs|cs|css|json|html|py)$/.test(entry.name)) continue;
    if (dir === live && ['app.css','v6-ovlean.css'].includes(entry.name)) continue;
    const text = fs.readFileSync(file, 'utf8');
    for (const pattern of [token, dynamic, ...(/\.cs$/.test(file) ? [csName] : [])]) {
      const hit = pattern.exec(text);
      assert(!hit, entry.name + ': review ' + hit?.[0]);
    }
  }
}
for (const dir of [live, path.join(live, '../src'), path.join(live, '../infm'), path.resolve(__dirname, '../../skins/comp')]) checkDir(dir);
console.log('PASS', path.basename(path.dirname(live)), before ? 'before' : 'after',
  'retired bindings, 144 CSS rules, goals, VAR, shop, scouting, host and skins');
