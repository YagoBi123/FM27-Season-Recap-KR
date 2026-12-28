// The pieces of live/mod-singles.js as JSON for build.py: their whole line of colours and their two layers.  node dump.js
const s = require('../../basic/SeasonRecap/live/mod-singles.js'), { P, SIZE, mix, con, lum } = s, out = [], bad = [];
const TAIL = { pp: [0, 0, 840, 84], other: null, top: [0, 0, 150, 104], fjc: [0, 0, 244, 310] };
for (const id in P) {
  const p = P[id], c = p.c || { bg: '#ffffff', ink: '#111111', hot: '#111111', soft: '#111111' }, club = /^#01020/.test(c.bg);
  const m = (b, t) => club ? '#01020' + (t < .1 ? 4 : t < .25 ? 5 : 6) : mix(c.bg, b, t), light = !club && lum(c.bg) > .3, dark = ink => con(ink, '#ffffff') >= con(ink, '#111111') ? '#ffffff' : '#111111';
  const fill = c.fill || c.bar || c.hot, look = { Bg: c.bg, Bg2: c.bg, Head: c.head || m(c.ink, .06), Tag: c.tag || c.soft, Cell: m(c.ink, .06), Line: m(c.ink, .22), Ink: c.ink, Soft: c.soft, Dim: c.soft, Hot: c.hot, Mark: c.mark || c.hot, Bad: light ? '#a8200f' : '#ff9a86',
    Fill: fill, FillInk: dark(fill), Track: m(c.ink, .15), Row: club ? m(c.ink, .06) : mix(c.bg, c.hot, light ? .16 : .24), Theirs: c.theirs || m(c.ink, .5), Low: c.low || (club ? '#010205' : light ? '#14161a' : mix(c.bg, '#000000', .4)), Side: c.side || c.bg, Rule: c.rule || c.hot, Num: c.hot, Ring: c.ring || c.hot };
  if (p.c && !club) for (const k of ['ink', 'hot', 'soft']) { if (id === 'ticker' && k === 'soft') continue; const v = con(c[k], c.bg); if (v < 4.5) bad.push(`${id} ${k} ${v.toFixed(2)}`); }
  if (c.head && con(c.tag, c.head) < 4.5) bad.push(`${id} tag ${con(c.tag, c.head).toFixed(2)}`);
  out.push({ id, k: p.k, look, light, round: c.round || 0, club: club || JSON.stringify([s.svg(p.bg), s.svg(p.tail)]).includes('#01020'), tl: p.tl || 0, tw: p.tw || 0, p: p.p || [0, 0, 0],
    bg: { box: SIZE[p.k], svg: s.svg(p.bg) }, tail: { box: p.k === 'cap' ? [p.tl - 60, 0, 700 - p.tl, 120] : p.k === 'other' ? [0, 0, p.tw, 42] : TAIL[p.k] || SIZE[p.k], svg: s.svg(p.tail) } });
}
if (bad.length) { console.error('too little contrast:\n' + bad.join('\n')); process.exitCode = 1; }
process.stdout.write(JSON.stringify(out));
