// lead-hide-v1: 시즌 프리뷰 지켜볼 선수 shows no '작년' leader from FM's PlayerStats (it returns this season whatever the Year).  node leadhide_test.js <live dir>
const fs=require('fs'),s=fs.readFileSync(process.argv[2]+'/mod-prs.js','utf8');let ok=true;const is=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)ok=false;};
function grab(src,head){const i=src.indexOf(head);let d=0,j=src.indexOf('{',i);for(let k=j;k<src.length;k++){if(src[k]==='{')d++;else if(src[k]==='}'){d--;if(!d)return src.slice(i,k+1);}}}
const env={moves:()=>null,teamIn:()=>true,same:(a,b)=>a===b,jo:(a)=>a,cn:a=>a,ln:a=>a,teamsNow:()=>[],leadOf:new Function('return ('+grab(s,'function leadOf(J, re, not)')+')')(),Y:{}};
let watch;try{watch=new Function(...Object.keys(env),'return ('+grab(s,'function watch(d, J)')+')')(...Object.values(env));}catch(e){}
const J={lead:[{title:'평균 평점',rows:[{name:'Milambo',team:'A',value:7.82},{name:'B',team:'B',value:7.5}]},{title:'골',rows:[{name:'X',team:'A',value:24}]}]};
const d={club:'버밍엄',squad:[],stats:{}};
let a=null,b=null;try{a=watch(d,J);}catch(e){a={err:String(e)}};try{b=watch(d,Object.assign({leadPast:true},J));}catch(e){b={err:String(e)}};
is(a&&Array.isArray(a.lead)&&a.lead.length===0,'boards FM gave for a past year are not shown as 작년 '+(a&&a.err||''));
is(b&&b.lead&&b.lead.length===2,'they come back once the plugin says the read is of a past season '+(b&&b.err||''));
console.log(ok?'ALL OK':'FAILED');process.exit(ok?0:1);
