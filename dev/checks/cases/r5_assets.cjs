'use strict';
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
// Read the supplied unified patch backwards in memory. Never modify the checkout.
function versions(live,patch){
  live=path.resolve(live);
  const rel=f=>path.relative(path.resolve(live,'../../..'),f).split(path.sep).join('/');
  const files=new Map();
  for(const part of fs.readFileSync(patch,'utf8').replace(/\r\n/g,'\n').split(/^diff --git /m).slice(1)){
    const key=part.split('\n',1)[0].split(' b/')[1];
    if(!key.startsWith(rel(live)+'/')&&key!=='skins/claude-white/skin.css')continue;
    const target=path.resolve(live,'../../..',key);
    assert.equal(rel(target),key);
    const after=fs.readFileSync(target,'utf8').replace(/\r\n/g,'\n');
    const lines=after.split('\n'),hunks=part.split(/^@@ /m).slice(1);
    assert.ok(hunks.length);
    for(const h of hunks.reverse()){
      const [head,...body]=h.split('\n'),m=/ \+(\d+)(?:,(\d+))? @@/.exec(head);
      assert.ok(m,head);
      const index=+m[1]-(m[2]==='0'?0:1);
      const get=sign=>body.filter(t=>t.startsWith(' ')||t.startsWith(sign)).map(t=>t.slice(1));
      const current=get('+');
      assert.deepEqual(lines.slice(index,index+current.length),current,key);
      lines.splice(index,current.length,...get('-'));
    }
    files.set(path.basename(key),{before:lines.join('\n'),after});
  }
  assert.ok(files.size);
  return files;
}
const cache=new Map();
function skinCSS(live,css){
  const k=css||'default';
  if(!cache.has(k)){
    const program=[
      'import sys,runpy,pathlib','sys.stdout.reconfigure(encoding="utf8",newline="\\n")',
      'live=pathlib.Path(sys.argv[1]).resolve()','root=live.parents[2]',
      'M=runpy.run_path(str(root/"tools/skins.py"))','s,e,w=M["load"](str(root/"skins/claude-white"))',
      'assert not e,e','override=sys.stdin.buffer.read().decode("utf8")',
      'if override:s["_css"]=override','print(M["build_css"](s,str(live)),end="")'
    ].join('\n');
    cache.set(k,execFileSync(process.env.YG_PYTHON||'python','-B -c'.split(' ').concat([program,path.resolve(live)]),
      {input:css||'',windowsHide:true,timeout:30000,encoding:'utf8',maxBuffer:2000000}));
  }
  return cache.get(k);
}
async function intercept(page,url,items){
  const map=new Map(items);
  await page.route('**/*',r=>{
    const u=new URL(r.request().url()),key=u.pathname.split('/').pop();
    if(u.origin!==url||!map.has(key))return r.fallback();
    return r.fulfill({status:200,contentType:(key.endsWith('.css')?'text/css':'text/javascript')+'; charset=utf-8',body:map.get(key)});
  });
}
async function white(page,url,live,skin){
  if(skin==='claude-white')await intercept(page,url,[['v6-uiskin-claude-white.css',skinCSS(live)]]);
}
module.exports={versions,skinCSS,intercept,white};
