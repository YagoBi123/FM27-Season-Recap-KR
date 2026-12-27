// node dev/ovt/build.cjs [live dir …] : writes v6-ovt.css and v6-ovt-<id>.css. '@font NAME a b' at the top of a theme puts fonts/a.woff2
// (Hangul) and fonts/b.woff2 (Latin, figures) in as data URIs, because LiveServer.cs serves no font files of its own. Licences: fonts/LICENSES.md.
const fs = require('fs'), path = require('path'), here = __dirname, root = path.join(here, '..', '..');
const dirs = process.argv.length > 2 ? process.argv.slice(2) : ['ai/SeasonRecapAI/live', 'basic/SeasonRecap/live'].map(d => path.join(root, d));
// a theme's own rule always beats the shared one: its attribute is written twice
const tight = s => s.replace(/\[data-ovt=(\w+)\]/g, '[data-ovt=$1][data-ovt]').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n+/g, '\n').trim() + '\n';
const face = (name, file, range) => '@font-face{font-family:' + name + ';font-display:swap;src:url(data:font/woff2;base64,' + fs.readFileSync(path.join(here, 'fonts', file + '.woff2')).toString('base64') + ') format("woff2")' + (range ? ';unicode-range:' + range : '') + '}';
const LAT = 'U+0-24FF,U+25A0-27FF', KO = 'U+3000-D7FF';
const COMP = ['note', 'pixel', 'knit', 'docu', 'tifo', 'tick', 'seri', 'liga', 'bund', 'roar', 'road', 'facup', 'lcup', 'copa', 'pokal', 'coppa', 'shield', 'sce', 'dsc', 'sci', 'term', 'duel', 'frost', 'medal', 'debut'];   // comp.py
const out = { 'v6-ovt.css': '/* made by dev/ovt/build.cjs */\n' + tight(fs.readFileSync(path.join(here, 'skeleton.css'), 'utf8')) };
for (const id of ['manga', 'arcade', 'depart', 'najeon', 'jersey', 'alley', 'snack', 'bill', 'groovy', 'crst', 'hanji', 'pure', 'dlab', 'metro', 'isle', 'nova', 'fcut', ...COMP]) {
  const f = path.join(here, id + '.css'); if (!fs.existsSync(f)) continue;
  out['v6-ovt-' + id + '.css'] = '/* made by dev/ovt/build.cjs */\n' + tight(fs.readFileSync(f, 'utf8').replace(/^@font (\S+) (\S+)(?: (\S+))?$/gm, (m, n, a, b) => b ? face(n, a, KO) + '\n' + face(n, b, LAT) : face(n, a)));
}
for (const d of dirs) for (const n in out) fs.writeFileSync(path.join(d, n), out[n]);
console.log(Object.keys(out).map(n => n + ' ' + Math.round(out[n].length / 1024) + ' KB').join(' · '));
