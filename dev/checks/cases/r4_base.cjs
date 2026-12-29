// Read the unmodified inputs from the supplied R4 archive in memory, without a second tree.
// Set YG_R4_ZIP and optionally YG_PYTHON. This is used by isolated tests only.
'use strict';
const path=require('node:path'),{execFileSync}=require('node:child_process'),assert=require('node:assert/strict');
const cache=new Map();
function original(live,file) {
  const key=(path.resolve(live).endsWith('SeasonRecapAI'+path.sep+'live')?'ai/SeasonRecapAI':'basic/SeasonRecap')+'/live/'+file;
  assert(!file.includes('/')&&!file.includes('\\'));
  if(!cache.has(key)) {
    assert(process.env.YG_R4_ZIP,'YG_R4_ZIP must point to the R4 input archive');
    cache.set(key,execFileSync(process.env.YG_PYTHON||(process.platform==='win32'?'python':'python3'),
      ['-B','-c','import sys,zipfile;z=zipfile.ZipFile(sys.argv[1]);f,=[n for n in z.namelist() if n.endswith("/소스/"+sys.argv[2])];sys.stdout.buffer.write(z.read(f))',process.env.YG_R4_ZIP,key],
      {windowsHide:true,maxBuffer:16*1024*1024,timeout:12000}));
  }
  return cache.get(key);
}
async function before(page,live,files=['app.js','mod-outlets.js']) {
  for(const file of files) {
    const data=original(live,file);
    await page.route(url=>url.hostname==='127.0.0.1'&&url.pathname.endsWith('/'+file),
      r=>r.fulfill({contentType:'application/javascript; charset=utf-8',body:data}));
  }
}
module.exports={before,original};
