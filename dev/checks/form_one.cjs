// form-one-v1: the app's fmShape / xiLayout against dev/checks/form_one.json (FM's own tactics screen). The C# twin: FormationsTests.cs. No browser, no server.
//   node dev/checks/form_one.cjs            both editions; exit 1 on a difference
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '../..');
const table = JSON.parse(fs.readFileSync(path.join(__dirname, 'form_one.json'), 'utf8')); let bad = 0;
const side = { L: -2, R: 2, CL: -1, CR: 1 };
for (const ed of ['ai/SeasonRecapAI', 'basic/SeasonRecap']) {
  const src = fs.readFileSync(path.join(root, ed, 'live/app.js'), 'utf8');
  const need = ['FM_BAND', 'FM_SAID', 'POS', 'posMap', 'LINE_OF', 'posName', 'posSide', 'posLine', 'slotLine', 'sidesOf', 'fmCount', 'fmKey', 'fmShape', 'fmDigits', 'fmLearn', 'xiLayout'];
  const cut = name => {   // one top-level function or var of the app, by its two-space indent
    const at = src.search(new RegExp('^  (function ' + name + '\\(|var ' + name + ' ?=)', 'm')); if (at < 0) return '';
    const line = src.indexOf('\n', at), one = src.slice(at, line); if (/[;}]\s*(\/\/.*)?$/.test(one) && (one.split('{').length === one.split('}').length)) return one;
    const end = /\n  [}\]][^\n]*/g; end.lastIndex = at; const m = end.exec(src); return src.slice(at, m.index + m[0].length);
  };
  const Y = new Function(need.map(cut).join('\n') + '\nreturn {fmShape, fmDigits, fmLearn, xiLayout};')();
  for (const c of table) {
    const men = c.men.split(' ');
    for (const told of [true, false]) {   // with FM's own line and side, and from the code alone
      const slot = m => { const code = m.replace(/^(WB|DM|AM|ST|GK|D|M)/, ''), ln = /^GK/.test(m) ? 0 : /^(WB|DM)/.test(m) ? 2 : /^AM/.test(m) ? 4 : /^ST/.test(m) ? 5 : /^M/.test(m) ? 3 : 1;
        return told ? { pos: m, line: ln, index: side[code] === undefined ? null : side[code] } : { pos: m }; };
      const name = Y.fmShape(men.map(slot)), rows = Y.xiLayout(men, slot).map(r => r.map(p => p.it + '@' + Math.round(p.x) + (p.deep ? 'v' : '')).join(' ')).join(' / ');
      if (name !== c.name || rows !== c.rows) { bad++; console.log(ed, c.say, told, '\n  want', c.name, c.rows, '\n  got ', name, rows); }
    }
  }
}
console.log(bad ? bad + ' differences' : 'form_one: ' + table.length + ' shapes, both editions, same as FM'); process.exit(bad ? 1 : 0);
