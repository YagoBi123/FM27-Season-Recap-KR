// A made-up career store for nextstep_test.js: 43 league matches with expected goals, two older seasons, three best elevens, three past choices.
const d=require('../../livetest/live_nextstep.json'),K='Test|2026-07-01',C='브래드포드 시티',L='EFL 챔피언십';
let r=7;const R=()=>(r=(r*16807)%2147483647)/2147483647;
const T=d.table.map(t=>t.team).filter(t=>t!==C);
const names=d.squad.filter(p=>p.name).slice(1,12).map(p=>p.name);
const last6=[['2029-03-10','더비',1,1,1,1.7,.8],['2029-03-17','옥스포드',0,0,1,.9,1.1],['2029-03-31','플리머스',1,1,2,1.6,.9],['2029-04-07','미들즈브러',1,2,0,1.8,.7],['2029-04-14','블랙번',0,0,2,1.3,1.2],['2029-04-18','스토크',0,1,1,1.4,1]];
const games=[];
for(let i=0;i<37;i++){const dt=new Date(Date.UTC(2028,7,5)+i*5.8*864e5).toISOString().slice(0,10),h=i%2,x=.9+R()*1.3,y=.5+R()*1.1,g=l=>{let k=0,p=Math.exp(-l),s=p,u=R();while(u>s&&k<6){k++;p*=l/k;s+=p}return k};games.push([dt,T[i%T.length],h,g(x+.35),g(y-.1),x,y])}
last6.forEach(g=>games.push(g));
const men=(us,i)=>{const late=i>=37;return names.map((n,j)=>({name:n,goals:/Kavanagh/.test(n)&&(late?i===40:i%2===0)?1:0,assists:0,shots:/Kavanagh/.test(n)?(late?3:3):/Neuf/.test(n)?1:0,rating:+(6.6+((i*7+j*3)%9)/10-(late&&/Sarcevic/.test(n)?.5:0)).toFixed(2)}))};
const list=games.map((g,i)=>{const mh=!!g[2],a={ExpectedGoals:+g[5].toFixed(2),TotalShots:12,TotalPossession:52},b={ExpectedGoals:+g[6].toFixed(2),TotalShots:9,TotalPossession:48};return {id:g[0]+'|'+g[1],date:g[0],home:mh?C:g[1],away:mh?g[1]:C,hs:mh?g[3]:g[4],as:mh?g[4]:g[3],comp:L,season:'2028/29',mineHome:mh,done:true,hStats:mh?a:b,aStats:mh?b:a,hMen:mh?men(g[3],i):[],aMen:mh?[]:men(g[3],i)}}).reverse();
const log=[];const add=(dt,opp,h,a,b,s,comp)=>log.push({date:dt,opp,gf:a,ga:b,res:a>b?'W':a===b?'D':'L',home:!!h,comp,club:C,season:s,lg:true});
[['2026',3],['2027',1]].forEach(([y,m])=>{for(let i=0;i<44;i++){const dt=new Date(Date.UTC(+y,7,8)+i*6*864e5).toISOString().slice(0,10);let a=Math.floor(R()*3.4),b=Math.floor(R()*2.6);if(y==='2027'&&i>=12&&i<18){a=[1,0,1,2,0,1][i-12];b=[1,1,2,0,2,1][i-12]}add(dt,T[i%T.length],i%2,a,b,y+'/'+(+y.slice(2)+1),'EFL 리그 원')}});
games.forEach(g=>add(g[0],g[1],g[2],g[3],g[4],'2028/29',L));
const X=(rows)=>rows.map(([n,pos,line,side,id])=>({n,id:id||null,r:7.1,pos,line,side}));
const xi=(gk,rb,c1,c2,lb,d1,m1,rw,am,lw,st)=>X([[gk,'GK',0,0],[rb,'RB',1,2],[c1,'CB',1,-1],[c2,'CB',1,1],[lb,'LB',1,-2],[d1,'CDM',2,-1],[m1,'CM',2,1],[rw,'RW',3,2],[am,'CAM',3,0],[lw,'LW',3,-2],[st,'ST',4,0]]);
const mu={seasons:[
 {id:C+'|2025/26',season:'2025/26',club:C,pos:1,form:'4-2-3-1',top:'Andy Cook 21골',xi:xi('Sam Walker','Lewis Denby','Aden Baldwin','Henry Cartwright','Ciaran Kelly','Antoni Sarcevic','Jenson Metcalfe','Joe Marlow','Bobby Pointon','Tom Quill','Andy Cook')},
 {id:C+'|2026/27',season:'2026/27',club:C,pos:8,form:'4-2-3-1',top:'Andy Cook 15골',xi:xi('Sam Walker','Lewis Denby','Aden Baldwin','Henry Cartwright','Ciaran Kelly','Antoni Sarcevic','Jenson Metcalfe','Adam Phillips','Bobby Pointon','Mark Denham','Andy Cook')},
 {id:C+'|2027/28',season:'2027/28',club:C,pos:2,form:'4-2-3-1',top:'Andy Cook 17골',xi:xi('Sam Walker','Brad Halliday','Aden Baldwin','Matty Platt','Ciaran Kelly','Antoni Sarcevic','Jenson Metcalfe','Adam Phillips','Bobby Pointon','Will Swan','Andy Cook')}],caps:{}};
const paths={v:1,list:[
 {k:'DM|2028-06',slot:'DM',name:'수비형 미드',way:'buy',who:'Antoni Sarcevic',at:'2028-07-04',win:'2028년 여름',season:'2028/29',club:C},
 {k:'LW|2028-06',slot:'LW',name:'왼쪽 윙',way:'stay',who:'Josh Neufville',at:'2028-06-20',win:'2028년 여름',season:'2028/29',club:C},
 {k:'ST|2027-06',slot:'ST',name:'스트라이커',way:'grow',who:'Matty Platt',at:'2027-06-20',win:'2027년 여름',season:'2027/28',club:C,done:{v:'ok',t:'31경기 평점 7.02'}}]};
const S=module.exports={};S['yagobi.matches.'+K]=JSON.stringify({list});S['yagobi.matchlog.'+K]=JSON.stringify(log.sort((a,b)=>a.date.localeCompare(b.date)));S['yagobi.museum.'+K]=JSON.stringify(mu);S['yagobi.paths.'+K]=JSON.stringify(paths);
