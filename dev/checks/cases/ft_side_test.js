// ft-side-v1: on the last match's board a goal, a card and an own goal stand under the right side (PC 12-28, 맨시티 3-1 본머스: every name stood under the other club).
// usage: node ft_side_test.js [live dir]
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'../../..');let n=0,bad=0;const is=(c,t,x)=>{n++;if(!c){bad++;console.log('FAIL',t,x===undefined?'':JSON.stringify(x));}};
const grab=(s,name)=>{const i=s.indexOf('  function '+name+'(');if(i<0)throw Error(name);return s.slice(i,s.indexOf('\n  }',i)+4);};
for(const L of process.argv[2]?[process.argv[2]]:['ai/SeasonRecapAI/live','basic/SeasonRecap/live'].map(p=>path.join(R,p))){
  const s=fs.readFileSync(L+'/app.js','utf8'),b=fs.readFileSync(L+'/mod-sbslim.js','utf8');let got=null;
  const w={YG:{sbSlim:{ft:r=>{got=r;return'x';}}}},ft=new Function('window','YG','state','document',grab(s,'gxFtBoard')+'\nreturn gxFtBoard;')(w,w.YG,{},{getElementById:()=>null});
  // the board's own reader: an own goal listed under one side counts for the other
  const goalsOf=new Function("function kind(t){return t==='OwnGoal'?'og':t;}function minute(i){return parseInt(i.time,10);}var Y={};"+grab(b,'goalsOf')+'\nreturn goalsOf;')();
  ft({hs:3,as:2,ev:[{k:'goal',home:true,t:42,who:'Cherki'},{k:'goal',home:true,t:45,who:'Haaland'},{k:'goal',home:false,t:54,who:'Scott'},{k:'goal',home:true,t:60,who:'Senesi',og:true},{k:'goal',home:false,t:70,who:'Dias',og:true},{k:'yellow',home:true,t:29,who:'Guéhi'},{k:'yellow',home:false,t:14,who:'Tavernier'}]},900);
  const g=goalsOf(got),of=x=>g.filter(v=>v.side===x).map(v=>v.p+(v.og?'(og)':'')).join();
  is(of('h')==='Cherki,Haaland,Senesi(og)','our goals under us',of('h'));is(of('a')==='Scott,Dias(og)','their goals under them',of('a'));
  is(got.hInc.filter(e=>e.type==='yellow').map(e=>e.p).join()==='Guéhi'&&got.aInc.filter(e=>e.type==='yellow').map(e=>e.p).join()==='Tavernier','cards',got);
}
console.log((bad?'FAILED '+bad+' of ':'PASS ft_side ')+n);process.exit(bad?1:0);
