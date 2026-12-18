'use strict';
// Inert CDP fixture. No browser, network, host, or game.
const assert = require('node:assert/strict');
const cdp = new (require('node:events').EventEmitter)();
const origin = 'http://127.0.0.1:27181';
const sample = require('./entry_probe.cjs').track(cdp, origin);

function send(id, at, endpoint, n, status = 200, done = true) {
  cdp.emit('Network.requestWillBeSent', {
    requestId: id, timestamp: 100 + at, type: id === '0' ? 'Document' : 'Script',
    request: { url: new URL(endpoint, origin).href }
  });
  cdp.emit('Network.responseReceived', { requestId: id, response: { status } });
  cdp.emit('Network.dataReceived', { requestId: id, dataLength: 2 });
  cdp.emit('Network.dataReceived', { requestId: id, dataLength: n - 2 });
  if (done) cdp.emit('Network.loadingFinished', { requestId: id });
}
send('0', 0, '/?overlay=1&cap=1', 100);
send('1', 0.2, '/mod-ovlean.js?b=1', 2000);
send('2', 1, '/api/live?token=hidden', 80);
send('3', 2, '/mod-ovlean.js?b=2', 2000);
send('4', 3, '/mod-plugins.js', 42);
send('5', 29.99, '/v6-test.css', 16);
send('6', 30, '/mod-post.js', 50);
send('7', 1, 'http://localhost:9876/unrelated.js', 999);
const early = sample(3000), late = sample(30000);
assert.deepEqual(early.modules['index.html'], [100, 1]);
assert.deepEqual(early.modules['mod-ovlean.js'], [4000, 2]);
assert.deepEqual(early.api['api/live'], [80, 1]);
assert.equal(Object.keys(early.modules).length, 2);
assert.equal(JSON.stringify(early).includes('hidden'), false);
assert.deepEqual(late.modules['mod-plugins.js'], [42, 1]);
assert.deepEqual(late.modules['v6-test.css'], [16, 1]);
assert.equal(late.modules['mod-post.js'], undefined);
assert.equal(late.errors.length, 0);
send('8', 7, '/missing.js', 404, 404);
send('9', 9, '/partial.css', 9, 200, false);
assert.deepEqual(sample(30000).errors, ['missing.js 404', 'partial.css incomplete']);
console.log('PASS B4 · CDP fixture, decoded chunks, repeated requests, boundaries, failures, query redaction');
