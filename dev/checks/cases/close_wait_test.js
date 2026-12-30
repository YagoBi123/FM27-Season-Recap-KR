// The waiting page ('FM 연결이 끊겼어요') covers the top bar: it carries the window buttons itself (PC 12-30).
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const L=process.argv[2],PORT=+process.argv[3]||27990;
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const s=http.createServer((q,r)=>{const u=q.url.split('?')[0];if(u.startsWith('/api/')){r.statusCode=503;return r.end();}
  const f=path.join(L,u==='/'?'index.html':decodeURIComponent(u));fs.readFile(f,(e,b)=>{if(e){r.statusCode=404;return r.end();}r.setHeader('content-type',T[path.extname(f)]||'application/octet-stream');r.end(b);});}).listen(PORT);
(async()=>{const b=await chromium.launch();let bad=0;const ok=(n,v)=>{console.log(v?'ok  ':'FAIL',n);if(!v)bad++;};
  for(const [w,h] of [[1600,900],[700,700]]){const p=await b.newPage({viewport:{width:w,height:h}});
    await p.addInitScript(()=>{window.__yagobiFrameless=true;window.__sent=[];window.chrome=window.chrome||{};window.chrome.webview={postMessage:m=>__sent.push(m),addEventListener(){}};});
    await p.goto('http://127.0.0.1:'+PORT+'/');await p.waitForSelector('#overlay:not([hidden]) .winbtns');
    const x=p.locator('#overlay .winbtns [data-win="close"]');await x.click();
    ok(w+' close reaches the program once',(await p.evaluate(()=>__sent.filter(m=>m==='win:close').length))===1);
    ok(w+' one #winBtns',(await p.locator('#winBtns').count())===1);
    const r=await x.boundingBox();ok(w+' inside the window',r.x+r.width<=w&&r.y>=0);
    if(process.env.SHOT)await p.screenshot({path:process.env.SHOT+w+'.png'});await p.close();}
  await b.close();s.close();console.log(bad?'FAILED':'ALL OK');process.exit(bad?1:0);})();
