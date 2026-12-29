// mini-top-v1 — node dev/checks/cases/minitop_test.js <live dir>. The strip of the match centre never stands in the small window.
'use strict';
const assert = require('node:assert/strict'), s = require('node:fs').readFileSync(require('node:path').join(process.argv[2], 'app.js'), 'utf8');
const a = s.indexOf('  function gmFirstPut('), b = s.indexOf('\n', s.indexOf("mn.insertBefore(host", a)); assert(a > 0 && b > a);
function run(isMini) { const main = { firstChild: null, kids: 0, insertBefore() { this.kids++; } };
  new Function('isMini', '$', 'state', 'document', s.slice(a, b) + '\n}; gmFirstPut("<b>0-0</b>");')(isMini, id => id === 'main' ? main : null, { view: 'game' }, { createElement: () => ({}) });
  return main.kids; }
assert.equal(run(true), 0, 'small window'); assert.equal(run(false), 1, 'big window');
console.log('PASS minitop');
