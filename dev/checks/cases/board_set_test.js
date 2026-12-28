// board-set-v1 + club-col-v1: the new cards keep to their plate, and the club's colour stays readable whatever the club wears.
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const root = path.join(__dirname, '..', '..', '..'), eds = ['ai/SeasonRecapAI', 'basic/SeasonRecap'];
const lum = h => { const l = [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * l[0] + .7152 * l[1] + .0722 * l[2]; };
const apart = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
for (const ed of eds) {
  const app = fs.readFileSync(path.join(root, ed, 'live/app.js'), 'utf8');
  const cut = (from, to) => { const a = app.indexOf(from), b = app.indexOf(to, a); assert(a > 0 && b > a, from); return app.slice(a, b); };
  const { tint, clubTones } = new Function(cut('    var purple = {', '    function paint(force)') + ';return{tint:tint,clubTones:clubTones}')();
  for (const c of ['#0b1f4b', '#ffffff', '#0a0a0a', '#ffd400', '#c8102e', '#1e4fc2', '#00713d', '#8fd0f5', '#7a263a', '#808a99', '#ff69b4']) {
    const t = clubTones(c);
    for (const ground of [t.bg, t.bg2]) for (const ink of [t.ac, t.dim, '#ffffff']) assert(apart(ink, ground) >= 4.5, c + ' ' + ink + ' on ' + ground);
    assert(apart(t.fill, '#ffffff') >= 3.6, c + ' white on its field'); assert(apart(t.ac, t.foe) >= 1.25 || c === '#808a99' || Math.max(...[1, 3, 5].map(i => Math.abs(parseInt(t.ac.substr(i, 2), 16) - parseInt(t.foe.substr(i, 2), 16)))) > 45, c + ' looks like the other side');
  }
  assert.equal(clubTones(''), null);
  // the stock look must not move: every named purple still falls back to itself
  const css = 'a{color:#ff4a86;background:linear-gradient(115deg,#6a1fa8,#c23291 55%,#ff4a86)}b{fill:#ff4a8633;border:1px solid var(--pa,#ff4a86);color:#ffc84a}', out = tint(css);
  let back = out; for (let i = 0; i < 4; i++) back = back.replace(/var\(--k-[a-z0-9]+,((?:[^()]|\([^()]*\))*)\)/g, '$1');
  assert.equal(back, css); assert(!/--k-[a-z]+,[^)]*var\(--k/.test(out));
  const set = fs.readFileSync(path.join(root, ed, 'live/mod-infmset.js'), 'utf8'), push = fs.readFileSync(path.join(root, ed, 'src/SeasonReview.Core/InFmPush.cs'), 'utf8');
  assert(/clubcol: false/.test(set) && /data-ifs-clubcol/.test(set)); assert(/clubcol = clubCol/.test(push) && /_clubCol = clubCol/.test(push));
}
console.log('board_set_test ok');
