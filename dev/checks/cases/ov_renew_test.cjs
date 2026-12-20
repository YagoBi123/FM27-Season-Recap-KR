'use strict';
// node dev/checks/cases/ov_renew_test.cjs   (no host, network, profile or game)
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const vm = require('node:vm');
for (const edition of ['ai/SeasonRecapAI', 'basic/SeasonRecap']) {
  const dir = path.resolve(__dirname, '../../..', edition, 'live');
  const read = file => fs.readFileSync(path.join(dir,file), 'utf8').replace(/\r\n/g,'\n');
  const Y = {mods:{},esc:String}, mem = new Map(), match = {home:'A',away:'B'};
  const scope = vm.createContext({
    window:{YG:Y}, state:{data:{liveMatch:{match}}},
    loadJson:(k,d) => mem.get(k) ?? d, saveJson:(k,v) => mem.set(k,v)
  });
  const app = read('app.js');
  vm.runInContext(app.match(/function mcId\(m\).*$/m)[0] + '\n' +
    app.slice(app.indexOf('let lastFixture,'),app.indexOf('function ovRenew(')), scope);
  Y.ovck = {lane:scope.ovLane};
  vm.runInContext(read('mod-talk3.js'),scope);
  const turns = ['open','lead','equal','caught','sub','risk','red','first','shot','multi','xg','pos','top','rival','sterile','even'];
  const emitted = [];
  for (let game=0;game<3;game++) {
    match.date = '2030-01-0' + (game+1);
    assert.equal(scope.ovLane(),game);
    for (const key of turns) {
      const word = Y.mods.talk3.cardWord(key,4);
      assert(word);
      assert.equal(Y.mods.talk3.cardWord(key,4),word);
      emitted.push(word);
    }
  }
  assert(1-new Set(emitted).size/emitted.length < .3);
  match.date = '2030-01-01';
  assert.equal(scope.ovLane(),0);
  const lookup = key => mem.get(key) ?? null;
  scope.localStorage = {getItem:lookup};
  const settings = read('mod-ovck.js');
  const start = settings.indexOf('function renew(');
  const end = settings.indexOf('function listHtml(',start);
  assert(start>0 && end>start);
  vm.runInContext(settings.slice(start,end),scope);
  const cfg = {ui:{other:true},pieces:{pp:{on:true},scorer:{time:8}}};
  for (const ovhost of ['hybrid','web','hybrid']) {
    scope.renew(cfg,{ovhost});
    for (const k of ['bar','scorer','ht','ft']) assert.equal(cfg.pieces[k].on,ovhost==='hybrid');
    assert.equal(cfg.pieces.scorer.time,8);
    assert.equal(cfg.ui.other,true);
    assert.equal(cfg.pieces.pp.on,true);
    assert.equal(cfg.webMode,'both');
  }
  assert.equal(cfg.board,'combo');
  for (const ovlook of ['a','b','c','auto']) {
    scope.renew(cfg,{ovlook});
    assert.equal(cfg.ui.ovlook,ovlook);
    assert.equal(cfg.ui.panelFamily,false);
  }
  console.log(edition, 'OK', emitted.length, 'ticker turns, settings and renderer ownership');
}