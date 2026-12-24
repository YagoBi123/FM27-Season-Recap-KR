// half-side-v1 (H48): away at half time the 경기 기록 page is turned home first like the 전반 요약 page.  node halfside_test.js <live dir>
const fs=require('fs'),L=process.argv[2];let ok=true;const is=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)ok=false;};
const cb=fs.readFileSync(L+'/mod-chatboard.js','utf8'),inf=fs.readFileSync(L+'/mod-infm.js','utf8');
const i=cb.indexOf('if (c.hf && !c._sw) {'),j=cb.indexOf('const t = d.tm || {},',i);is(i>0&&j>i,'the turn is the first thing statHtml does');
const f=new Function('c','d',cb.slice(i,j)+';return {c:c,d:d};');
const c0={k:'stat',key:'stat',hf:true,top:'버밍엄 / 웨스트햄',a:'0.42',b:'1.10',c1:'#00f',c2:'#800',rows:[{a:'38%',k:'점유율',b:'62%',p:38},{a:'3',k:'슈팅',b:'9',p:25},{a:'',k:'줄',b:''}]};
const d0={min:45,tm:{lu:'/us.png',lt:'/th.png',nu:'버밍엄',nt:'웨스트햄',sc:[0,1],top:{f:'x'}}};
const r=f(c0,d0);
is(r.c.top==='웨스트햄 / 버밍엄'&&r.c.a==='1.10'&&r.c.b==='0.42'&&r.c.c1==='#800'&&r.c.c2==='#00f','names, headline figures and colours swap together');
is(r.c.rows[0].a==='62%'&&r.c.rows[0].b==='38%'&&r.c.rows[0].p===62&&r.c.rows[1].p===75,'rows and bar shares swap');
is(r.d.tm.lu==='/th.png'&&r.d.tm.nt==='버밍엄'&&r.d.tm.sc[0]===1&&r.d.tm.top===null,'crests, names and score of the stage swap; our top man photo is not put on their side');
is(c0.a==='0.42'&&d0.tm.lu==='/us.png','the pushed card itself is not changed');
const r2=f(Object.assign({},c0,{hf:false}),d0);is(r2.c.a==='0.42'&&r2.d===d0,'home match / rest of the match: untouched');
const r3=f(r.c,r.d);is(r3.c.a==='1.10','never turned twice');
is(/if \(by\.half1 && by\.stat && mh === false\) by\.stat = Object\.assign\(\{\}, by\.stat, \{ hf: true \}\);/.test(inf),'only with the half-time page, only away');
console.log(ok?'ALL OK':'FAILED');process.exit(ok?0:1);
