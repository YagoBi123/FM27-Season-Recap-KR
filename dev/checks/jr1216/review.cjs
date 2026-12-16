// Node.js 18+. Run on a trusted source copy. No network, package installation or FM.
'use strict';
const fs=require('node:fs'), vm=require('node:vm'), path=require('node:path');
if(!process.argv[2]) throw Error('node review.cjs <directory containing app.js, mod-desk8.js and mod-precheck.js>');
const read=f=>fs.readFileSync(path.join(process.argv[2],f),'utf8');
const src=read('app.js'), cases=[];
function check(id,actual,expected){const pass=JSON.stringify(actual)===JSON.stringify(expected);cases.push({id,actual,expected,pass});}
function load(params={}){
 const events={}, messages=[], errors=[];
 const Y={state:{data:{}},mods:{},esc:t=>String(t??''),liveSlot(){},careerKey:(d,k)=>k,saveJson:()=>true,loadJson:()=>null,mcStore:()=>({list:[]}),toast:(i,t)=>messages.push(t),diag:(t,e)=>errors.push([t,String(e)]),...params};
 const document={addEventListener:(k,fn)=>(events[k]??=[]).push(fn),getElementById:()=>({}),querySelector:()=>null,createElement:()=>({firstChild:{}})};
 const ctx=vm.createContext({window:{YG:Y},document}); 
 for(const name of ['mod-desk8.js','mod-precheck.js']) vm.runInContext(read(name),ctx,{timeout:1500,filename:name});
 function click(key,node={}){const target={closest:n=>n===key?node:null};for(const f of events.click)f({target,preventDefault(){}});}
 return {Y,click,errors,messages,desk:Y.mods.desk8,pc:Y.mods.precheck};
}
const plain=h=>h.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
const board=(men,bench=[],open=false,away=false,extra={},opts={})=>{
 const t=load(opts),d={club:'A',squad:[]},m={home:'A',away:'B',date:'2029-04-21',live:true,...extra};
 m[away?'aMen':'hMen']=men;m[away?'aBench':'hBench']=bench;
 if(open)t.click('.d8b summary');
 return plain(t.desk.subsSlot(d,m,!away));
};
const one=(pos,away=false)=>board([{name:'Out',cond:66,pos}],[{name:'Def',cond:96,pos:'CB'},{name:'Mid',cond:93,pos:'CDM'}],true,away).match(/Out → (\w+)/)?.[1];
for(const p of ['DMCL','DM','DMCR','DMC','CDM','CM','MC','CB','RB','LWB','RWB'])check('01 role '+p,one(p,p==='DMCR'),/^(CB|RB|LWB|RWB)$/.test(p)?'Def':'Mid');
for(const p of [{gone:true},{_mtOff:true},{red:true},{off:63}])check('01 omit '+Object.keys(p)[0],board([{name:'Exit',cond:55,...p},{name:'In',cond:85}],[],true).includes('Exit'),false);
check('01 empty',board([]),'');
for(const v of [null,'','  ',undefined,101,-1,false])check('01 missing '+JSON.stringify(v),board([{name:'A',cond:v}]).includes('체력 미확인'),true);
check('01 partial',board([{name:'A',cond:null},{name:'B',cond:'72'},{name:'C',cond:73}]).includes('체력 확인 2명 · 72% 이하 1명'),true);
check('01 eleven',board(Array.from({length:11},(_,i)=>({name:'n'+i,cond:i?73:0}))).includes('체력 72% 이하 1명'),true);
check('01 known zero quota',board([{name:'A',cond:null}],[],false,false,{qsSubs:0,qsStops:'0'}).includes('남은 교체 0명 · 기회 0회'),true);
check('01 old pick',board([{name:'A',cond:80}],[],true,false,{}, {loadJson:()=>({sub:{'A|B|2029-04-21':{A:'Ex'}}})}).includes('벤치 재확인'),true);
function loan(series){
 const a=load(),loans=series.map(v=>typeof v==='object'&&v!==null?v:{Apps:v,Club:'B'});
 return [...a.desk.loan({youth:{players:[{id:1,onLoan:true,loanClub:'B',track:{loans}}]}},'id:1').matchAll(/<b class="(?:unk)?">([^<]+)/g)].map(m=>m[1]);
}
const u='미확인';
check('02 missing loan count',loan([3,null,4,4]),[u,u,u,'0경기']);
check('02 season reset',loan([9,0,1,3]),[u,u,'1경기','2경기']);
check('02 other team in between',loan([1,{Club:'C',Apps:6},3,4,5]),[u,u,'1경기','1경기']);
check('02 regular',loan([0,1,1,3]),[u,'1경기','0경기','2경기']);
function save(mode){
 const t=load({saveJson:()=>{if(mode==='throw')throw Error('test');return mode;}});
 t.Y.state.data={gameDate:'2029-04-21',youth:{players:[{id:1,onLoan:true}]}};
 let replaced=0,focused=false;
 const card={querySelector:()=>({value:'keep this',focus:()=>{focused=true;}}),replaceWith(){replaced++;}};
 t.click('[data-d8lsave]',{getAttribute:()=>'id:1',closest:()=>card});
 return [t.messages.at(-1),replaced,focused];
}
for(const v of [false,'throw'])check('02 save '+v,save(v),['저장 실패 · 입력한 메모를 복사하거나 다시 저장해 주세요',0,true]);
check('02 save true',save(true),['점검 메모를 저장했어요',1,false]);
const g={opp:'QPR',date:'2029-04-26',league:true},squad=Array.from({length:11},(_,i)=>({name:'P'+i})),d={gameDate:'2029-04-21',club:'Bradford',squad};
const inj=n=>({players:[{name:'P0',injured:true,returnDays:n}]});
const out=(extra={},settings={},game=g)=>load(settings).pc.outList({...d,...extra},game).map(x=>x.lv+' '+x.why).join(',');
for(const n of [2,5])check('03 recovery in '+n,out({training:inj(n)}),'y 복귀 확인');
check('03 recovery after fixture',out({training:inj(7)}),'r 아픔');
check('03 no date',out({training:inj(2)},{},{opp:'QPR'}),'r 아픔');
const unreg={unregSet:()=>({P0:1})};
check('03 red beats caution',out({},{...unreg,mods:{kit:{checkExtra:()=>[{p:squad[0],lv:'r',t:'퇴장'}]}}}),'r 리그 미등록');
check('03 cup registration',out({},unreg,{...g,league:false}),'');
const past={home:'Old',away:'Town',mineHome:true,hMen:squad},fm={home:d.club,away:'QPR',mineHome:true,hMen:squad,date:g.date};
function render(x={},list=[],pre=false){
 const t=load({loadJson:()=>({club:d.club,xi:squad.map((p,i)=>['slot'+i,'CM',p.name])}),mcStore:()=>({list})});
 const html=t.pc.card({...d,...x},g,pre);if(t.errors.length||!html)throw Error(JSON.stringify(t.errors));return plain(html);
}
check('03 no squad',render({squad:[]}).includes('명단 대기'),true);
check('03 no guarantee',render().includes('모두 뛸 수 있어요'),false);
check('03 previous club',render({},[past]).includes('Town전'),false);
check('03 own history',render({},[past,{...past,home:d.club,away:'Here'}]).includes('Here전'),true);
check('03 no XI during pre',render({liveMatch:{match:{...fm,hMen:[]}}},[],true).includes('선발 대기'),true);
check('03 same names',render({liveMatch:{match:{...fm,hMen:[...squad].reverse()}}},[],true).includes('공통 선발 11명'),true);
for(const [k,v] of [['home','Other'],['date','2029-04-19'],['away','Next']])check('03 stale '+k,render({liveMatch:{match:{...fm,[k]:v}}},[],true).includes('선발 대기'),true);
// Execute the actual functions from app.js, stopping on changed anchors.
function body(n){
 const key='\n  function '+n+'(',at=src.indexOf(key);
 if(at<0||at!==src.lastIndexOf(key))throw Error('ambiguous anchor '+n);
 const i=src.indexOf('\n',at+1),j=src.indexOf('\n  }',i);
 if(i<0||j<0)throw Error('bad source '+n);
 return src.slice(at,n==='raceScore'?i:j+4);
}
const api=vm.createContext({});
vm.runInContext(['raceScore','mcLeagueMatch','gmLiveTable','liveProj'].map(body).join('\n'),api,{timeout:1000});
for(const [comp,v] of [['EFL 챔피언십',true],['EFL 챔피언십 플레이오프',false],['EFL 챔피언십 Play Off',false],['EFL 챔피언십 컵',false],['FA Cup',false],['',false],['EFL 챔피언십 32R',true]])check('04 comp '+comp,api.mcLeagueMatch({division:'EFL 챔피언십'},{comp}),v);
const row=(team,i)=>({team,mine:i===0,points:12-i,played:5,pos:i+1,gf:4,ga:3}),table=['Town','City','Reds','Blues'].map(row);
const game={home:'Town',away:'City',mineHome:true,hs:'1',as:'0',live:true};
for(const [a,p] of [[null,10],['',10],['?',10],[0,13],['1',11],['2',10]]){
 const sc={home:'Reds',away:'Blues',hs:'1',as:a,live:true};
 const D={club:'Town',table,liveMatch:{scores:[sc],match:game}};
 check('04 projected other '+JSON.stringify(a),api.liveProj(D,game,1,0).T.find(t=>t.team==='Reds').points,p);
 D.liveMatch.table=table;check('04 live other '+JSON.stringify(a),api.gmLiveTable(D).find(t=>t.team==='Reds').points,p);
}
check('04 our incomplete',api.gmLiveTable({table,liveMatch:{table,match:{...game,as:null}}}).find(t=>t.mine).points,12);
check('04 baseline untouched',table.map(t=>t.points),[12,11,10,9]);
const pass=cases.filter(t=>t.pass).length;
console.log(JSON.stringify({node:process.version,total:cases.length,pass,fail:cases.length-pass,cases},null,2));
if(pass!==cases.length)process.exitCode=1;
