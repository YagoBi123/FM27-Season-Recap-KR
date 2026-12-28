// past-only-v1: 비서 '지난 맞대결', 이야기 줄 and the chat's 단골 기억 leave out a match dated after the game's date (records untouched)
const fs=require('fs'),L=process.argv[2];let ok=true;const is=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)ok=false;};
function grab(src,head){const i=src.indexOf(head);if(i<0)throw new Error(head);let d=0,j=src.indexOf('{',i);for(let k=j;k<src.length;k++){if(src[k]==='{')d++;else if(src[k]==='}'){d--;if(!d)return src.slice(i,k+1);}}}
const app=fs.readFileSync(L+'/app.js','utf8'),pl=fs.readFileSync(L+'/mod-plot.js','utf8'),fc=fs.readFileSync(L+'/mod-fanchat.js','utf8');
const LOG=[{date:'2026-11-01',opp:'웨스트햄',res:'W',gf:3,ga:2,home:true,club:'버밍엄'},{date:'2027-04-28',opp:'웨스트햄',res:'L',gf:0,ga:3,home:false,club:'버밍엄'}];
{ const cleanName=x=>x,loadJson=()=>LOG,matchLogKey=()=>'k',coTalkX=v=>v!=null,esc=x=>x,jos=(w)=>w,lastName=x=>x,rnd=a=>a[0],coachEmo=()=>'',coachVoice=x=>x,coachCfg=()=>({}),coJ=(w)=>w,coVary=x=>x,coachSay=x=>x,num=(v)=>String(v);
  let coachH2H;try{coachH2H=eval('('+grab(app,'function coachH2H(d, m, mh)')+')');}catch(e){}
  let r=null,err='';try{r=coachH2H({gameDate:'2027-04-26',club:'버밍엄'},{date:'2027-04-26',home:'웨스트햄',away:'버밍엄'},false);}catch(e){err=String(e).slice(0,80);}
  const t=r?JSON.stringify(r):'';is(!/0-3/.test(t)&&/3-2/.test(t),'비서 remembers 3-2, not the 0-3 of 4/28 '+(t.slice(0,90)||err)); }
{ const Y={recordMatches:()=>LOG},isFriendly=()=>false;const mlog=eval('('+grab(pl,'function mlog(d)')+')');
  const a=mlog({gameDate:'2027-04-26',club:'버밍엄'}),b=mlog({gameDate:'2027-04-29',club:'버밍엄'}),c=mlog({club:'버밍엄'});
  is(a.length===1&&a[0].gf===3&&b.length===2&&c.length===2,'이야기 줄: '+a.length+' before 4/28, '+b.length+' after, '+c.length+' with no date'); }
is(/lg = lg\.filter\(past\); ml = ml\.filter\(past\); bl = bl\.filter\(past\);/.test(fc)&&!/s\.log = lg/.test(fc),'chat memory filters its copy only');
is(LOG.length===2,'records untouched');
console.log(ok?'ALL OK':'FAILED');process.exit(ok?0:1);
