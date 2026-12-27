// node dev/checks/cases/recap_pictures_test.js <live directory>
// big-pic-v1: every picture a recap page asks for is a file, is not named in a page that opens without it, and off means nothing is read. No browser, no FM.
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const live = path.resolve(process.argv[2]), read = f => fs.readFileSync(path.join(live, f), 'utf8'), css = n => path.join(live, 'v6-art-' + n + '.css');

const awards = read('mod-awards.js'), odd = [...awards.matchAll(/O\.push\(\{ k: '(\w+)'/g)].map(m => m[1]);
assert.ok(odd.length >= 9, 'the odd awards are found in the code');
const names = ['aw-stage', 'aw-conf', 'fate-champ', 'fate-up', 'fate-down', ...odd.map(k => 'odd-' + k)];
for (const n of names) {
  const t = fs.readFileSync(css(n), 'utf8');
  assert.ok(t.includes(':root{--mga-' + n + ':url("data:image/webp;base64,'), n);
  assert.ok(/^\/v6-[a-z0-9-]{1,30}\.css$/.test('/v6-art-' + n + '.css'), n + ' is a name the server sends');
  assert.ok(t.length < 90000, n + ' stays small');
}

const src = read('mod-seasonpages.js'), from = src.indexOf('  function rvPic('), body = src.slice(from, src.indexOf('\n  }\n', from) + 4), asked = [];
const pic = off => new Function('window', 'localStorage', 'loadMod', body + ';return rvPic')({YG: {art: {pic: n => asked.push(n)}}}, {getItem: () => off ? 'off' : null}, () => assert.fail('already loaded'));
assert.equal(pic(true)('aw-stage'), ''); assert.deepEqual(asked, []);
assert.equal(pic(false)('fate-up'), ' data-mga="fate-up"'); assert.deepEqual(asked, ['fate-up']);

// a saved picture: sizes of the window are filled in, the letters of a picture are left alone
const shot = read('mod-recapshot.js'), px = new Function(/const px = f => [^\n]+/.exec(shot)[0] + ';return px')()({vw: 1000, vh: 500});
assert.equal(px('a{height:50vh;--p:url("data:image/webp;base64,A4vh/9vw+=");width:10vw}'), 'a{height:250.00px;--p:url("data:image/webp;base64,A4vh/9vw+=");width:100.00px}'.replace(/\.00/g, ''));
console.log('recap pictures ok (' + names.length + ')');
