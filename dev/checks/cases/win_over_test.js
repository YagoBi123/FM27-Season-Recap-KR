// win-over-v1: the window buttons work while a popup's dark sheet covers them, and the popup stays open.
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const L=process.argv[2],PORT=+process.argv[3]||27994;
const T={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const s=http.createServer((q,r)=>{const u=q.url.split('?')[0];if(u.startsWith('/api/')){r.statusCode=503;return r.end();}
  const f=path.join(L,u==='/'?'index.html':decodeURIComponent(u));fs.readFile(f,(e,b)=>{if(e){r.statusCode=404;return r.end();}r.setHeader('content-type',T[path.extname(f)]||'application/octet-stream');r.end(b);});}).listen(PORT);
(async()=>{const b=await chromium.launch();let bad=0;const ok=(n,v)=>{console.log(v?'ok  ':'FAIL',n);if(!v)bad++;};
  for(const [w,h] of [[1600,900],[2203,1390]]){const p=await b.newPage({viewport:{width:w,height:h}});
    await p.addInitScript(()=>{window.__yagobiFrameless=true;window.__sent=[];window.chrome=window.chrome||{};window.chrome.webview={postMessage:m=>__sent.push(m),addEventListener(){}};});
    await p.goto('http://127.0.0.1:'+PORT+'/');await p.waitForSelector('#overlay:not([hidden]) .winbtns');
    await p.evaluate(()=>{document.getElementById('overlay').hidden=true;document.getElementById('overlay').style.display='none';
      window.__closed=0;const o=document.createElement('div');o.id='tsheet';o.style.cssText='position:fixed;inset:0;z-index:80;background:#0009';
      o.innerHTML='<div id="tpop" style="position:absolute;left:40%;top:40%;width:200px;height:100px;background:#333"></div>';
      for(const k of ['pointerdown','click'])o.addEventListener(k,e=>{if(e.target===o)__closed++;});document.body.append(o);});
    const at=async k=>{const r=await p.locator('#winBtns [data-win='+k+']').boundingBox();return [r.x+r.width/2,r.y+r.height/2];};
    const sent=()=>p.evaluate(()=>__sent.filter(m=>/^win:(min|max|close)$/.test(m)).splice(0));
    for(const k of ['min','max','close']){await p.evaluate(()=>{__sent.length=0;});await p.mouse.click(...await at(k));
      ok(w+' '+k+' once under the sheet',JSON.stringify(await sent())===JSON.stringify(['win:'+k]));}
    ok(w+' popup was not closed',await p.evaluate(()=>__closed)===0);
    await p.evaluate(()=>{__sent.length=0;});await p.mouse.click(200,h-100);
    ok(w+' the sheet elsewhere still closes the popup',await p.evaluate(()=>__closed)===2&&(await sent()).length===0);
    const [x,y]=await at('min');await p.evaluate(([x,y])=>{const q=document.getElementById('tpop');q.style.left=x-60+'px';q.style.top=y-8+'px';},[x,y]);
    await p.mouse.click(x,y);ok(w+' a popup standing there keeps its press',(await sent()).length===0);
    await p.evaluate(()=>document.getElementById('tsheet').remove());await p.mouse.click(x,y);ok(w+' plain press once',JSON.stringify(await sent())==='["win:min"]');
    await p.close();}
  await b.close();s.close();console.log(bad?'FAILED':'ALL OK');process.exit(bad?1:0);})();
