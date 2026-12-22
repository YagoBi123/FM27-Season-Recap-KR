// full-card-v1 / one-story-v1: node dev/checks/cases/full_card_test.js <live dir>
const fs=require('fs'),vm=require('vm'),assert=require('assert/strict'),L=process.argv[2]||'ai/SeasonRecapAI/live';
const src=f=>fs.readFileSync(L+'/'+f,'utf8'); let n=0; const ok=(v,t)=>{assert(v,t);console.log('ok',++n,t)};
const cleanName=s=>String(s??'').trim(), lastName=s=>cleanName(s).split(' ').pop();
const LEY='레이턴 오리엔트',CRY='크리스탈 팰리스',N='Manfred Ugalde',A='Casper Kristiansen';
const Y={mods:{},fjH:{cleanName,lastName,esc:s=>String(s),faceHtml:()=>'',loadJson:()=>null}};
const box={window:{YG:Y},localStorage:{getItem:()=>null,setItem(){}},document:{addEventListener(){},getElementById:()=>null},fetch:()=>Promise.resolve(),console,setTimeout};
box.window.window=box.window; vm.createContext(box); vm.runInContext(src('mod-fjcard.js'),box);
const M=Y.mods.fjcard;
function make(o){
  const me={name:N,id:9,no:10,goals:1,shots:o.sh,xg:o.xg,rating:o.r,passes:14,passesOk:11,km:5.6,keyPasses:1,cond:81};
  const match={live:true,date:'2029-08-18',home:CRY,away:LEY,hs:1,as:3,league:true,mineHome:false,hMen:[],aMen:[me],hInc:[],aInc:[{type:'1',time:"49'",p:N,p2:A}]};
  const d={club:LEY,season:'2029/30',gameDate:'2029-08-18',squad:[{name:N,id:9,goals:0,apps:o.rows?1:0,assists:0},{name:A,id:2,goals:0,apps:1,assists:0}],liveMatch:{match}};
  box.window.YG_COH=()=>({lgAll:()=>o.rows?[{n:N,id:9,apps:31,goals:12,rows:o.rows}]:[]}); Y.fjH.mcStore=()=>({list:o.arch||[]});
  const sh={mid:'2029-08-18|'+CRY+'|'+LEY,t:49,min:"49'",mean:'추가골',side:'a',home:CRY,away:LEY,hs:1,as:3,fjIn:{who:N,ast:A,tdy:1,tdyA:1,sh:o.sh,xg:o.xg,r:o.r,r0:o.r0,opp:CRY}},c={};
  M.data(d,sh,c); const card=M.goalModel(d,sh,c), html=M.labLease(card,d,sh,o.still).split('</style>')[1];
  return {card,html,rows:(html.match(/<div(?: class="tx")?><span>/g)||[]).length};
}
let q=make({sh:0,xg:0,r:6.6,rows:{'2028/29':[31,12,4,7.12]}});
ok(q.rows===4,'first goal of the season: four rows'); ok(!/6\.6/.test(q.html),'a rating from before the goal stays off the card');
ok(/지난 시즌.*?12골/.test(q.html)&&/구단 통산.*?13골/.test(q.html),'his past fills in'); ok(q.html.includes('>'+N+'<'),'full name');
ok(!JSON.stringify(q.card).includes('"lab"'),'the FM packet is unchanged');
q=make({sh:0,xg:0,r:6.6}); ok(q.rows===4&&!/지난 시즌|통산/.test(q.html),'no past known: his match so far, nothing invented');
q=make({sh:2,xg:.31,r:7.4,r0:6.6,still:true}); ok(q.rows===4&&/6\.6<br>7\.4/.test(q.html),'the caught-up rating climbs from the old one');
q=make({sh:0,xg:0,r:6.6,arch:[{date:'2029-02-10',home:LEY,away:'X',mineHome:true,hInc:[{p:N,p2:A},{p:N,p2:'Z'}],aInc:[]}]}); ok(/콤비.*?2골째/.test(q.html),'same assister before: counted from filed matches');
// the figures count today, and a graph only where there is one
q=make({sh:0,xg:0,r:6.6,rows:{'2028/29':[31,12,4,7.12]}});
ok(/지난 시즌<\/span><s><i style="width:8%/.test(q.html),'last season: measured against now (1 of 12)'); ok(/fl-g/.test(q.html)&&!/fl-c/.test(q.html.split('fl-L')[1]),'under four ratings: the goals on the 90 minutes');
q=make({sh:0,xg:0,r:6.6,arch:[5,4,3,2,1].map(n=>({date:'2029-05-0'+n,home:LEY,away:'X',mineHome:true,hMen:[{name:N,id:9,rating:6.5+n/10,goals:0}],aMen:[],hInc:[],aInc:[]}))});
ok((q.html.match(/class="old"/g)||[]).length===4&&!/fl-g/.test(q.html),'last season\'s last matches stand in, dimmed'); ok(!/시즌 출전<\/span><s>/.test(q.html),'no bar for a figure with nothing to measure against');
const inf=src('mod-infm.js'), i=inf.indexOf('var SCORER_UP'), j=inf.indexOf('function scorerChatLook');
const cut=new Function('cn','ln','SCORER_MS',inf.slice(i,j)+';return {scorerUp,scorerSame,scorerCut}')(cleanName,lastName,+/SCORER_MS = (\d+)/.exec(inf)[1]), now=Date.now();
const deck=[{key:'star',main:'Ugalde'},{key:'rank',main:'2위'}];
ok(cut.scorerCut(deck,now).length===2,'no goal card: board as it was'); cut.scorerUp(N);
ok(cut.scorerCut(deck,now).map(c=>c.key).join()==='rank','goal card up: his board card steps aside'); ok(cut.scorerCut([deck[0]],now).length===1,'never an empty board');
ok(cut.scorerCut(deck,now+12500).length===1,'still aside at 12.5 s'); ok(cut.scorerCut(deck,now+13500).length===2,'back after the goal card');
