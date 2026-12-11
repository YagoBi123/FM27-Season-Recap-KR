// LiveServer serves only ^/mod-[a-z0-9-]{1,40}\.js$ (LiveServer.cs). A lazy module named otherwise works in the mock but 404s on a real PC
// (Fable 608 FIX-T: mod-oltart-homeLoss.js). usage: node route_test.js <live dir>
const fs = require('fs'), path = require('path'); const L = process.argv[2];
const bad = fs.readdirSync(L).filter(f => /^mod-.*\.js$/.test(f) && !/^mod-[a-z0-9-]{1,40}\.js$/.test(f));
console.log((bad.length ? '❌' : '✅') + ' route · every mod-*.js matches the LiveServer rule' + (bad.length ? ': ' + bad.join(', ') : ''));
process.exit(bad.length ? 1 : 0);
