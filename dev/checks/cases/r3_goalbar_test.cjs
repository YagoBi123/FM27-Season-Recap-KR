// Regression check with browser decompression and canvas. Run from the source root.
'use strict';
const {withCase}=require('./r2_mock.cjs'), live=process.argv[2], assert=require('node:assert/strict');
const fs=require('node:fs'), path=require('node:path'), zlib=require('node:zlib');
function film(length) {
  const note=Buffer.from(JSON.stringify({w:2,h:1,n:1,rate:10,settle:1,box:[0,0,1280,500],crests:[]}));
  const header=Buffer.alloc(7);header.write('GB1');header.writeInt32LE(note.length,3);
  return Buffer.concat([header,note,zlib.deflateRawSync(Buffer.alloc(length,255))]);
}
withCase(live,async ({url,context})=>{
  const page=await (await context()).newPage();
  const errors=[], calls=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url+'/api/version');
  await page.route('**/goalfx-*.bin',r=>r.fulfill({status:404,body:''}));
  await page.route('**/goalbar/*',r=>{
    const id=r.request().url().split('/').pop().split('-')[0];
    calls.push(id);
    return r.fulfill({contentType:'application/octet-stream',body:film(id==='nova'?4:8)});
  });
  await page.evaluate(()=>{
    document.body.innerHTML='<canvas data-gx="nova"></canvas><canvas data-gx="roar"></canvas>';
    window.YG={ourCast:()=>({men:[{no:9},{no:8}]})};
    window.calls=0;
  });
  const source=fs.readFileSync(path.join(live,'mod-goalfx.js'),'utf8');
  const test=source.replace('function first() {',"function first() { if (++window.calls>8) throw Error('repeated wait');")
    .replace('Y.mods.goalfx = {','Y.mods.goalfx = {drained:()=>queue,');
  assert.match(test,/repeated wait/);
  await page.addScriptTag({content:test});
  const result=await page.evaluate(async ()=>{
    const mod=YG.mods.goalfx;
    mod.shop(document.body,{club:'한솔 시티'},false);
    await Promise.resolve();await mod.drained();
    return {tries:window.calls,pixels:[...document.querySelectorAll('canvas')].map(c=>c.getContext('2d').getImageData(80,55,1,1).data[3])};
  });
  console.log(result);
  assert.deepEqual(result.pixels,[0,255]);
  assert(result.tries>0 && result.tries<=4);
  assert.deepEqual(calls,['nova','roar']);assert.deepEqual(errors,[]);
  console.log('PASS truncated first tile, healthy second tile (browser)');
},{timeout:20000}).catch(e=>{console.error(e);process.exitCode=1;});
