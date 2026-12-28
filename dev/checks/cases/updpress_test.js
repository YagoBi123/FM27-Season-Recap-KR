// upd-press-v1: '설치' hands the update to Yagobi.exe (no console window); a browser, an older exe or a refusal uses /api/update/install.  node updpress_test.js <live dir>
const fs=require('fs'),s=fs.readFileSync(process.argv[2]+'/app.js','utf8');let ok=true;const is=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)ok=false;};
const i=s.indexOf('    function install(old) {'),src=s.slice(i,s.indexOf("    $('updateGo').onclick = function () { install(false); };",i));
function run(auto){const el={updateGo:{},updateStatus:{}},sent=[],posts=[],w={__yagobiAuto:auto};
  const install=new Function('$','window','autoUpdHost','hostMessage','api','watchUpdate','setTimeout','clearTimeout',src+';return install;')(k=>el[k],w,()=>!!auto,m=>sent.push(m),(u)=>{posts.push(u);return Promise.resolve({});},()=>{},()=>1,()=>{});
  install(false);return{el,sent,posts,w};}
let r=run({press:1});is(r.sent[0]==='update:press'&&!r.posts.length,'the app does it itself');
r.w.yagobiPressed('hot');is(/끄지 않아도/.test(r.el.updateStatus.textContent)&&r.el.updateGo.disabled,'says FM can stay on');
r=run({press:1});r.w.yagobiPressed('close');is(/FM27을 끄면/.test(r.el.updateStatus.textContent),'says it goes in when FM closes');
r=run({press:1});r.w.yagobiPressed('no');r.w.yagobiPressed('no');is(r.posts.length===1,'a refusal uses the old way once');
r=run({});is(!r.sent.length&&r.posts.length===1,'an older Yagobi.exe keeps the old way');
r=run(null);is(!r.sent.length&&r.posts.length===1,'a browser keeps the old way');
console.log(ok?'ALL OK':'FAILED');process.exit(ok?0:1);
