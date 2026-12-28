// money-text-v1 (jacob 12-26: 쓴 돈 10808305): FM may send a league club's money as a bare number. Every place that shows it writes it short, with its unit.
// usage: node dev/checks/cases/money_text_test.js [live dir]   OUT=<file> writes the two board cards for a drawing
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'../../..'),L=process.argv[2]||R+'/ai/SeasonRecapAI/live',app=fs.readFileSync(L+'/app.js','utf8'),infm=fs.readFileSync(L+'/mod-infm.js','utf8');
function grab(src,name){const i=src.indexOf('  function '+name+'(');if(i<0)throw new Error(name);let d=0;for(let k=src.indexOf('{',i);k<src.length;k++){if(src[k]==='{')d++;else if(src[k]==='}'){d--;if(!d)return src.slice(i,k+1);}}}
let ok=0,bad=0;const eq=(a,b,t)=>{if(a===b)ok++;else{bad++;console.log('FAIL',t,JSON.stringify(a),'wanted',JSON.stringify(b));}};
const state={},esc=s=>String(s),cleanName=s=>String(s||'').trim(),logoSrc=()=>'',clubLogo=()=>'',fwMarks=()=>({p:{},c:{}}),fwStar=()=>'';
eval(['moneyNum','moneyRate','moneyFmt','moneyRaw','moneyShown','moneyText','parseMoney','leagueWindowCard'].map(n=>grab(app,n)).join('\n'));
const gb={market:{transferBudget:'£12.4M',transferBudgetRaw:12.4e6}},kr={market:{transferBudget:'248억 원',transferBudgetRaw:12.4e6}};
eq(moneyText(gb,'10808305',10808305.4),'£11M','bare');eq(moneyText(gb,'5761702',5761702),'£5.8M','bare small');eq(moneyText(kr,'10808305',10808305),'216.17억 원','bare, 원');eq(moneyText(kr,'10808305',null),'216.17억 원','bare without raw, 원');
eq(moneyText(gb,'£42.3M',42.3e6),'£42.3M','kept');eq(moneyText(gb,'-£11.2M',-11.2e6),'-£11.2M','minus kept');eq(moneyText(kr,'82.41억 원',4e6),'82.41억 원','억 kept');eq(moneyText(gb,'£800K',8e5),'£800K','K kept');
eq(moneyText(gb,'£10,808,305',10808305),'£11M','every digit');eq(moneyText(kr,'£10,808,305',10808305),'216.17억 원','every digit, 원');eq(moneyText(kr,'21,616,610,000원',null),'216.17억 원','every digit, already 원');
eq(moneyText(gb,'-46808716',-46808716),'-£47M','bare minus');eq(moneyText(gb,'0',0),'£0','zero');eq(moneyText(gb,null,null),'','nothing');eq(moneyText(gb,'무료',0),'무료','words');
const tr=[{team:'번리',inCount:3,outCount:4,spent:'10808305',spentRaw:10808305,received:'57617021',receivedRaw:57617021,net:'-46808716',netRaw:-46808716,topSigning:'Marcus Edwards',topSigningFee:'7125000',topSigningRaw:7125000,topSale:'Josh Brownhill',topSaleFee:'31000000',topSaleRaw:31e6}];
for(const [n,d] of [['£',gb],['원',kr]]){const h=leagueWindowCard({...d,stats:{transfers:tr}}).replace(/<[^>]*>/g,' ');eq(/\d{5,}/.test(h),false,'league table '+n);eq(tr[0].spent,'10808305','the data itself is not touched');}
// the board
let half='';const Y={state:{},mcHalf:()=>half,dealsLeft:()=>({days:5,in:3,out:2}),moneyText},cn=cleanName,ln=s=>cn(s).split(' ').pop(),boardText=(s,n)=>String(s||'').slice(0,n),matchKey=m=>m.date;var MEN={of:null,by:{}};
function pnFaceSpec(){return 'none'}
eval(['squadMan','faceOf','picMan','picSolo','findRow','boardClub','boardFarCards'].map(n=>grab(infm,n)).join('\n'));
const T={us:'버밍엄',th:'번리',c1:'#1c4fd6',c2:'#7a263a'},m={date:'2027-01-26',home:'버밍엄',away:'번리',mineHome:true,hs:0,as:0,live:true,hMen:[{name:'Jan Lund',number:9}],aMen:[]},out={};
for(const [n,d] of [['gb',gb],['kr',kr]]){const D={club:'버밍엄',gameDate:'2027-01-26',squad:[{name:'Jan Lund',id:5,apps:28,goals:8}],table:[{team:'버밍엄',pos:5,played:20},{team:'번리',pos:9,played:20}],stats:{transfers:tr},market:{...d.market,arrivals:[{player:'Jan Lund',club:'번리',fee:'6000000',amount:6e6,date:'2026-07-10'}]}};
  if(n==='gb')D.market.transferBudget='£12,400,000';
  for(const [min,key] of [[15,'fdeal'],[8,'fexc'],[5,'fwin']]){const c=boardFarCards(m,D,true,min,T).find(x=>x.key===key);eq(!!c,true,key+' '+n);if(!c)continue;eq(/\d{5,}|\d,\d{3},/.test(JSON.stringify([c.main,c.sub,c.fmr,c.pic.L,c.pic.tail,c.pic.v,c.pic.u])),false,key+' '+n+' long number');out[key+n]={min,c};}}
eq(out.fdealkr.c.main,'쓴 돈 216억 원, 번 돈 1152억 원','원 card');eq(out.fdealgb.c.main,'쓴 돈 £11M, 번 돈 £58M','£ card');
if(process.env.OUT)fs.writeFileSync(process.env.OUT,JSON.stringify(out));
console.log(bad?'FAIL '+bad:'PASS money_text '+ok);process.exitCode=bad?1:0;
