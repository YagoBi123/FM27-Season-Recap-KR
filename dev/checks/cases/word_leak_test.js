// plan-short-v1 (jacob PC 12-26 48': '(late-gear-v1 막판 운영표)' in the 비서's words): no work name (xxx-v1, qa522) may stand in a
// Korean sentence the user can read, and the half-time plan fits two rows over FM.
// node dev/checks/cases/word_leak_test.js [edition]
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..'), ED = process.argv[2] ? [process.argv[2].replace(/\/live\/?$/, '')] : ['ai/SeasonRecapAI', 'basic/SeasonRecap'];
const TAG = /(?:^|[^\w-])(?:[a-z][a-z0-9]*(?:-[a-z0-9]+)*-v\d+|qa\d{3}[a-z]?|jacob|TODO|FIXME)(?![\w-])/;
let bad = 0, files = 0; const is = (ok, m) => { if (!ok) { bad++; console.log('FAIL ' + m); } };
// every string literal of a script, with its line; comments and regular expressions are passed over
function strings(s) {
  const out = []; let i = 0, line = 1, last = '(';
  while (i < s.length) {
    const c = s[i], d = s[i + 1];
    if (c === '/' && d === '/') { while (i < s.length && s[i] !== '\n') i++; continue; }
    if (c === '/' && d === '*') { let e = s.indexOf('*/', i + 2); if (e < 0) e = s.length; line += s.slice(i, e).split('\n').length - 1; i = e + 2; continue; }
    if (c === '"' || c === "'" || c === '`') {
      let j = i + 1; while (j < s.length && s[j] !== c) { if (s[j] === '\\') j++; else if (s[j] === '\n' && c !== '`') break; j++; }
      const t = s.slice(i + 1, j); out.push([line, t]); line += t.split('\n').length - 1; i = j + 1; last = 'x'; continue;
    }
    if (c === '/' && /[=(,:;!&|?{}[]/.test(last)) {
      let j = i + 1, cl = false; while (j < s.length && s[j] !== '\n') { if (s[j] === '\\') j++; else if (s[j] === '[') cl = true; else if (s[j] === ']') cl = false; else if (s[j] === '/' && !cl) break; j++; }
      if (s[j] === '/') { i = j + 1; last = 'x'; continue; }
    }
    if (c === '\n') line++; if (!/\s/.test(c)) last = c; i++;
  }
  return out;
}
const leaks = s => strings(s).map(([l, t]) => [l, t.replace(/\/\*[\s\S]*?(?:\*\/|$)/g, ' ')]).filter(([, t]) => /[가-힣]/.test(t) && !/[{};]\s*$/.test(t) && TAG.test(t));
is(leaks("add('더 먹어요 (late-gear-v1 막판 운영표).')").length === 1, 'the scan sees the reported line');
is(!leaks("add('막판'); // late-gear-v1 막판").length, 'comments are allowed');
for (const e of ED) {
  const dir = path.join(ROOT, e, 'live');
  for (const f of fs.readdirSync(dir).filter(f => /\.js$/.test(f))) { files++; for (const [l, t] of leaks(fs.readFileSync(path.join(dir, f), 'utf8'))) is(false, e + '/live/' + f + ':' + l + ' ' + t.slice(Math.max(0, t.search(TAG) - 30), t.search(TAG) + 40)); }
  const a = fs.readFileSync(path.join(dir, 'app.js'), 'utf8'), i = a.indexOf('  function planShort('), planShort = new Function(a.slice(i, a.indexOf('  function htDeep(', i)) + ';return planShort')();
  const h = fs.readFileSync(path.join(dir, 'mod-htcheck.js'), 'utf8'), two = /'(두 골 이상 차이[^']+)'/.exec(h)[1];
  is(planShort(two) === '플레이 성향은 그대로 두고, 한 골 따라가면 그때 한 단계 올려요.', e + ' two down: ' + planShort(two));
  is(planShort('내용은 우리가 좋아요. 바꾸지 말고 마무리에만 집중해요.') === '내용은 우리가 좋아요. 바꾸지 말고 마무리에만 집중해요.', 'a short plan stays whole');
  for (const m of h.matchAll(/'((?:[^'\\\n]|\\.){28,}요\.)'/g)) { const r = planShort(m[1]); is(r && r.length <= 72 && /[.!?]$/.test(r), 'fits: ' + r); }
}
console.log((bad ? 'FAIL' : 'PASS') + ' word_leak ' + files + ' files'); process.exit(bad ? 1 : 0);
