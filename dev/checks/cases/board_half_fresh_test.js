// half-fresh-v1: at the break the 기대 득점 card shows the figures of the match as they stand, for the web board and the board in FM
const fs=require('fs'),L=process.argv[2]||__dirname+'/../../../ai/SeasonRecapAI/live',src=fs.readFileSync(L+'/mod-infm.js','utf8');
function grab(name){const i=src.indexOf('  function '+name+'(');if(i<0)throw new Error(name);let d=0;for(let k=src.indexOf('{',i);k<src.length;k++){if(src[k]==='{')d++;else if(src[k]==='}'){d--;if(!d)return src.slice(i,k+1);}}}
let ok=true;const is=(c,t)=>{if(!c){ok=false;console.log('FAIL',t);}};
let over=false,half='ht',now=10000;const Y={mcMinute:()=>46,mcHalf:()=>half},cn=s=>String(s||''),matchKey=()=>'m',hasWord=()=>true,boardWord=()=>true,liveMatchOf=d=>d.m,isFtPeriod=()=>over,ntSpoilHolding=()=>false,pnWinProb=()=>false;
const S={},boardColour=()=>'#123456',boardText=s=>String(s||''),keepDeck=()=>({id:'board',base:true,cards:[card()]});let KEEP={},end={tag:'경기 결과',main:'4위로 올라가요',sub:'MOM 아담스 8.4'};
var BT={},FMD={src:null,min:-1,deck:null},PN={mid:'m'};
// the other card builders have tests of their own
const clubLine=()=>{},finalBoard=()=>null,said7Turn=()=>null,boardDeepCards=()=>[],boardPlusCards=()=>[],bootCard=()=>null,boardEndCard=()=>end,boardWebCards=()=>[],boardNewCards=(m)=>[{k:'half1',key:'half1',xg:m.hStats.ExpectedGoals}],cupOf=()=>null,window={YG_COH:()=>({recordMatches:()=>[{date:'2028-01-01',res:'W'},{date:'2028-01-08',res:'D'},{date:'2028-01-15',res:'W'}]})},fmCard=(d,c)=>Object.assign({main:''},c),boardWho=(d,c)=>c,boardRest=c=>c;
eval(['stVal','boardLate','boardHalfFresh','boardFmDeck','breakDeck','boardEndFigs','boardFmEnd','collectNotes'].map(grab).join('\n'));
const card=()=>({k:'stat',tag:'경기 기록',top:'t',main:'기대 득점',sub:'',a:'1.52',b:'0.40',rows:[{a:'55%',k:'점유율',b:'45%',p:55},{a:'9',k:'슈팅',b:'4',p:69},{a:'4',k:'유효 슛',b:'1',p:80}]});
const mk=(o={})=>({club:'버밍엄',m:Object.assign({home:'번리',away:'버밍엄',mineHome:false,hs:0,as:1,ev:[],hStats:{ExpectedGoals:.4,TotalShots:4,ShotsOnTarget:1,TotalPossession:45},aStats:{ExpectedGoals:1.54,TotalShots:10,ShotsOnTarget:4,TotalPossession:55}},o)});
const run=d=>{const out=[];collectNotes(d,now,out);return out[0]&&out[0].cards.find(c=>c.k==='stat');};
const start=()=>{PN.deck={id:'board',cards:[card(),{k:'rank',main:'x'}]};FMD.src=null;};
{start();const d=mk(),c=run(d);is(c&&c.a==='1.54'&&c.b==='0.40'&&c.rows[1].a==='10'&&c.rows[1].b==='4','the last shot of the half reaches FM');
 is(PN.deck.cards[0].a==='1.54'&&PN.deck.cards[1].main==='x','and the web board');
 const p=PN.deck,f=FMD.deck;run(d);is(PN.deck===p&&FMD.deck===f,'nothing is built again while the figures stand');
 d.m.aStats.ExpectedGoals=1.6;is(run(d).a==='1.60','figures that come later still count');}
{start();const d=mk({as:2});d.m.aStats.TotalShots=1;run(d);is(PN.deck.cards[0].a==='1.52','figures that are not ready are left alone');}
{start();PN.deck.cards[0]=Object.assign(card(),{main:'점유율',a:'55%',b:'45%',rows:[card().rows[0]]});is(run(mk()).main==='기대 득점','a card held back after a late goal is filled');}
{start();const d=mk();delete d.m.hStats.ExpectedGoals;is(run(d).a==='1.52','no figure, no change');}
// break-back-v1: FM's report came up before the period changed, so the deck and the pitch flag were already empty
{start();const d=mk(),k=PN.deck;KEEP={mid:'m',deck:k,min:45,sc:'0-1'};PN.deck=null;S.capField=false;run(d);is(PN.deck&&PN.deck.cards.length===2&&S.capField===true,'the board and the 비서 box are back at the break');
 PN.deck=null;KEEP.sc='0-0';run(d);is(PN.deck&&PN.deck.base,'after a goal in between the plain figures stand in');
 PN.deck=null;KEEP={mid:'other',deck:k,min:45,sc:'0-1'};run(d);is(PN.deck&&PN.deck.base,'never another match');}
// end-fm-v1: after the whistle FM gets one card, 경기 결과, home side first
{start();over=true;half='ft';const all=d=>{const o=[];collectNotes(d,now,o);return o;},d=mk(),o=all(d),c=o[0]&&o[0].cards[0];
 is(o.length===1&&o[0].id==='board'&&o[0].mid==='m'&&o[0].cards.length===1&&c.key==='end'&&c.main==='4위로 올라가요','one board with one card after the whistle');
 is(c&&c.sc.join()==='0,1'&&c.away===true&&!c.rows&&c.pic.t==='figs'&&!/기대 득점|슈팅|점유/.test(JSON.stringify(c)),'the score home side first, ours marked away; no figure that FM has beside it');
 is(all(mk({mineHome:true}))[0].cards[0].away===undefined,'at home nothing is marked');
 const w=mk({date:'2028-01-22'});is(all(w)[0].cards[0].pic.x.map(r=>r.v+r.k).join()==='2연승,4경기 무패','the run we are on');
 Y.ftPlace=()=>({pos:4,gap:2,lead:false});const r=all(mk())[0].cards[0];is(r.pic.L.map(x=>x.k+x.v+x.u).join()==='리그 순위4위,바로 위와2점 차'&&r.tag==='경기 결과 · 4위로 올라가요','our place and the gap');
 end=null;is(all(mk()).length===0,'a level cup tie that may go on: nothing');over=false;half='ht';}
console.log(ok?'PASS board_half_fresh':'FAILED');process.exit(ok?0:1);
