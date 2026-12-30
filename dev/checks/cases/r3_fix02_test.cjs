// node dev/checks/cases/r3_fix02_test.cjs <live directory> (Node 22+, no network).
'use strict';
const assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const vm = require('node:vm'), zlib = require('node:zlib');
const source = fs.readFileSync(path.join(process.argv[2], 'mod-goalfx.js'), 'utf8').replace(/\r\n/g, '\n');
function pack(size, n=1) {
  const meta = Buffer.from(JSON.stringify({w:2,h:1,n,rate:10,settle:1,box:[0,0,2,1],crests:[]}));
  const head = Buffer.alloc(7);
  head.write('GB1'); head.writeInt32LE(meta.length,3);
  return Buffer.concat([head,meta,size < 0 ? Buffer.from([255]) : zlib.deflateRawSync(Buffer.alloc(size,37))]);
}
const payloads = {nova:pack(4), roar:pack(8), road:pack(0), isle:pack(-1), lcup:pack(12,2), liga:pack(16,2)};
const requests = [], frames = [];
function canvas(id) {
  const c = {width:2,height:1,draws:0,events:[],isConnected:true,
    getAttribute:k=>k==='data-gx'?id:null, hasAttribute:()=>false,
    getBoundingClientRect:()=>({width:2,height:1}), dispatchEvent:e=>c.events.push(e.type)};
  c.getContext = () => new Proxy({drawImage(){ c.draws++; }},{get:(o,k)=>o[k]||(()=>{})});
  return c;
}
const ctx = {
  window:{YG:{ourCast:()=>({men:[{no:9},{no:8}]})}}, document:{createElement:()=>canvas('scratch')},
  Event, Response, TextDecoder, DecompressionStream, Image:class {}, ImageData:class {
    constructor(w,h){ this.data=new Uint8ClampedArray(w*h*4); }
  },
  setTimeout:fn=>queueMicrotask(fn), requestAnimationFrame:fn=>frames.push(fn),
  async fetch(url) {
    requests.push(url);
    const b = payloads[url.match(/^\/goalbar\/(\w+)-/)?.[1]];
    return b ? new Response(b) : new Response('',{status:404});
  },
  tries:0,reels:[]
};
// Bound the former microtask loop even when testing a broken checkout. No timer can stop it.
const instrumented = source.replace('function first() {', "function first() { if (++tries > 8) throw Error('repeated wait');")
  // Instrument the reel itself. Helpers can sit between it and playBar.
  .replace(/(function reel\(f\) \{[\s\S]*?\n    )return r;/, '$1reels.push(r); return r;')
  .replace('Y.mods.goalfx = {', 'Y.mods.goalfx = {drained:()=>queue,');
assert.match(instrumented,/repeated wait/);
assert.match(instrumented,/reels\.push\(r\); return r;/);
vm.runInNewContext(instrumented,ctx);
const fx = ctx.window.YG.mods.goalfx;
(async()=>{
  const good = canvas('roar');
  await fx.play(good,'roar',{at:3}); assert.equal(good.draws,1);
  for(const id of ['nova','road','isle','facup']) {
    ctx.tries=0;
    const tile=canvas(id);
    await assert.rejects(fx.play(tile,id,{at:3}),id==='facup'?/goalbar facup/:/damaged goalbar/);
    assert(ctx.tries<=2,'do not wait on a completed read');
    assert.equal(tile.draws,0);
    assert.deepEqual(tile.events,[]);
  }
  const tiles = [canvas('nova'), canvas('roar')];
  ctx.tries=0;
  fx.shop({querySelectorAll:()=>tiles},{club:'새봄 시티'},false);
  await Promise.resolve(); await fx.drained();
  assert.deepEqual(tiles.map(c=>c.draws),[0,1]);
  assert.equal(requests.filter(s=>s.startsWith('/goalbar/nova-')).length,2); // one direct, one shop
  assert.equal(frames.length,0);
  for(const id of ['lcup','liga']) {
    const tile=canvas(id);
    ctx.tries=0;
    await fx.play(tile,id,{loop:id==='lcup'});
    await ctx.reels.at(-1).more; // wait for the known two-frame test buffer to be drained
    for(const t of [100,210,330]) frames.shift()?.(t);
    assert.equal(frames.length,0,'a damaged tail must not restart a loop');
    assert.deepEqual(tile.events,id==='liga'?['goalfxend']:[]);
    assert.equal(tile.draws,id==='liga'?1:0);
  }
  console.log('PASS complete, partial, empty, invalid deflate, missing, next tile, damaged tail, clean finish');
})().catch(err=>{console.error(err);process.exitCode=1;});
