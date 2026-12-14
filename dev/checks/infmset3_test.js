// node dev/checks/infmset3_test.js
'use strict';
const assert = require('node:assert/strict');
const vm = require('node:vm');
const path = require('node:path');
const fs = require('node:fs');
const settle = () => new Promise(resolve => setImmediate(resolve));

async function check(edition) {
  const live = path.resolve(__dirname, '../..', edition, 'live');
  const values = new Map(), posts = [], listeners = {};
  let clock = 100000, compare = false, saved = null;
  let config = { cfg:{on:false}, txt:'1 goal scorer', moved:['pp'], sizes:{pp:1.5} };
  const host = {
    addEventListener(name,callback) { listeners[name] = callback; },
    closest() { return null; }, querySelector() { return null; }
  };
  const Y = {mods:{}, state:{}};
  const ctx = {
    window:{YG:Y, addEventListener(){}, YgInfmPrev:{draw(){}}},
    document:{addEventListener(){},getElementById(){return true;}},
    Date:{now:()=>clock}, TextEncoder, setInterval:()=>1, clearInterval(){},
    setTimeout(fn) { saved=fn; return 1; }, clearTimeout(){saved=null;},
    localStorage:{getItem:key=>values.get(key), setItem:(key,v)=>values.set(key,v),removeItem:key=>values.delete(key)},
    async fetch(url,req) {
      if (url==='/api/infm') return {ok:true,json:async()=>({on:true,words:['goal','scorer'],compare})};
      if (url==='/api/infm/config' && req.method==='POST') posts.push(JSON.parse(req.body));
      return {ok:true,json:async()=>config};
    }
  };
  for (const file of ['mod-infm.js','mod-infmset.js'])
    vm.runInNewContext(fs.readFileSync(path.join(live,file),'utf8'),ctx);
  for (compare of [false,true,false]) {
    clock+=1100;
    Y.mods.infm.tick({club:'우리 팀'});
    await settle();
    assert.equal(values.get('yagobi.infm.pcs') || '', compare ? '' : ',goal,scorer,');
  }
  const mount = async () => { Y.mods.infmset.mount(host); await settle(); };
  const click = (act,k,v) => listeners.click({target:{closest:()=>({getAttribute:name=>({
    'data-ifs':act,'data-k':k,'data-v':v
  })[name]})}});
  await mount();
  assert.match(host.innerHTML,/ifs-off-note/);
  assert.equal(posts.length,0);
  click('enable'); saved(); await settle();
  assert.equal(posts[0].on,true);
  assert.doesNotMatch(host.innerHTML,/ifs-off-note/);
  click('size','pp'); click('size','pp'); click('size','goal'); click('ui','','compare');
  saved(); await settle();
  assert.deepEqual(posts[1].resetSize,['pp','goal']);
  assert.equal(posts[1].resetPlace,undefined);
  assert.equal(posts[1].ui.compare,true);
  click('ui','','compare'); saved(); await settle();
  assert.equal(posts[2].resetSize,undefined);
  config={cfg:{on:false},txt:'0 goal'}; await mount();
  assert.doesNotMatch(host.innerHTML,/ifs-off-note/);
  config={cfg:{},txt:'1 goal compare'}; await mount();
  assert.match(host.innerHTML,/ifs-ck on" data-ifs="ui" data-v="compare"/);
  assert.doesNotMatch(host.innerHTML,/ifs-off-note/);
  console.log('PASS',edition,'compare toggle, off message, enable, one-shot size requests, txt defaults');
}
(async () => { for (const edition of ['ai/SeasonRecapAI','basic/SeasonRecap']) await check(edition); })()
  .catch(error=>{console.error(error);process.exitCode=1;});
