// end-draw-v2: a part asked Y.ov3 for a helper that only Y has; the guard in front of it hid that, so a league draw never got its
// 경기 결과 card. Every name a part reads from Y.ov3 has to be there.  node ov3_handles_test.js <live dir>
const fs=require('fs'),L=process.argv[2],app=fs.readFileSync(L+'/app.js','utf8');
const i=app.indexOf('window.YG.ov3 = {');let d=0,k=app.indexOf('{',i);const from=k;for(;k<app.length;k++){if(app[k]==='{')d++;else if(app[k]==='}'&&!--d)break;}
const own=app.slice(from,k),parts=fs.readdirSync(L).filter(f=>/^mod-.*\.js$/.test(f)&&!/lean/.test(f)).map(f=>[f,fs.readFileSync(L+'/'+f,'utf8')]);
const given=n=>new RegExp('\\b'+n+'\\b').test(own)||[['',app],...parts].some(p=>new RegExp('ov3\\.'+n+'\\s*=[^=]').test(p[1]));
const bad=[];for(const [f,t] of parts)for(const n of new Set([...t.matchAll(/\bov3\.([A-Za-z_]\w*)/g)].map(m=>m[1])))if(!given(n))bad.push(f+': Y.ov3.'+n);
if(i<0||!parts.length)bad.push('nothing to check in '+L);
bad.forEach(b=>console.log('FAIL',b));console.log(bad.length?'FAILED':'PASS ov3_handles');process.exit(bad.length?1:0);
