'use strict';
// One manager, one in-memory store. Keep older years accessible in an explicit
// review without turning their answers or another team's changes into new ones.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const assert=require('node:assert/strict'), live=path.resolve(process.argv[2]);
const read=f=>fs.readFileSync(path.join(live,f+'.js'),'utf8');
const failed=[], check=(name,ok)=>{if(!ok)failed.push(name);};
const db=new Map(), state={view:'now',mode:'live'}, mods={}, reports=[];
const careerKey=(d,k)=>'yagobi.'+k+'.'+d.career, mcStore=()=>({list:reports});
const loadJson=(k,f)=>db.has(k)?JSON.parse(db.get(k)):f;
const saveJson=(k,o)=>{db.set(k,JSON.stringify(o));return true;};
const Y={state,mods,esc:String,lastName:String,cleanName:v=>String(v||'').trim(),
 careerKey,loadJson,saveJson,mcStore,recordMatches:()=>[],perfAll:()=>({games:[]}),
 isFriendlyComp:()=>false,formNow:()=>'',navGo(){},reviewFinal:d=>d.seasonComplete};
const ctx=vm.createContext({window:{YG:Y},document:{addEventListener(){},querySelector(){},getElementById(){return true;}},
 careerKey,mcStore,loadJson});
const run=(s,filename)=>new vm.Script(s,{filename}).runInContext(ctx,{timeout:1800});
for(const n of ['recq','oneq','seasonask','decide','tacscore','fcyearlife','match642'])run(read('mod-'+n),n);
const app=read('app'),start=app.indexOf('window.YG.storyPick ='),end=app.indexOf('window.YG.potmResume',start);
assert(start>0&&end>start);run(app.slice(start,end),'storyPick');
const Q=mods.oneq,D=mods.decide,F=mods.fcyearlife, review=mods.seasonask({state,esc:String,sum:{css:()=>''}});
const A='한울',B='초원',nt='한별 대표',opp='해솔',comp='햇살 리그';
let d;
function use(props){d=state.data={...d,...props};return d;}
const put=(k,v)=>saveJson(careerKey(d,k),v), get=k=>loadJson(careerKey(d,k));
const fixture=date=>({date,opp,comp,home:true,league:true});
const report=(date,home=A,hs=0,as=1)=>({id:[date,home,opp].join('|'),date,home,away:opp,mineHome:true,hs,as,comp,season:d.season,done:true,ev:[]});
const saveChange=tag=>{
 const e={target:{closest:s=>s==='[data-tscdone]'?{getAttribute:()=>tag+'\u0001빠르게'}:null}};
 const api={save:(x,s)=>put('tactic',s),redraw(){}};
 assert(mods.tacscore.click(api,e,d,get('tactic')||{},null));D.changed(careerKey(d,'tactic'));
};
const decisions=()=>D.read(d).events.map(e=>e.title).join('/');
const scores=()=>mods.tacscore.html({current:()=>({name:'기본'}),matchList:()=>[]},d,get('tactic'),null);
const FC={fans:{단골:{reg:true}}}, fan={nick:'단골'};
const room=(club=A)=>({id:[d.gameDate,club,opp].join('|'),ctx:{club},prev:{}});
const speak=(c=room(d.club))=>F.speak(d,c,{min:15,scoreOK:true},FC,[fan]);
const pick=(id)=>{let active=false;mods.match642.openPick9(d,id,()=>{active=true;});return active;};

use({career:'가상|2026-07-01',club:A,division:comp,season:'2026/27',gameDate:'2027-06-29',
 next:[fixture('2027-06-30')],cupRuns:[{status:'out',games:[{date:'2027-06-27'}]}]});
for(const date of ['2026-10-02','2027-01-15','2027-04-22'])reports.unshift(report(date));
saveChange('첫해');assert.match(decisions(),/첫해/);
assert.match(Q.card(d),/오늘의 질문/);assert.equal(Q.current(d).opp,opp);
const pending=get('oneq');
check('current season cup exit',F.reason(d).kind==='out');
const oldPlan=F.plan(d,FC,room())[0];
assert(F.heard(d,{...oldPlan,scope:careerKey(d,'fcyearlife')+'.'+encodeURIComponent(A),i:3,t:d.gameDate,y:2026}));
use({gameDate:'2027-06-30'});
const last=report(d.gameDate,A,2,0);
reports.unshift(last);
use({next:[],recent:[{...fixture(last.date),gf:2,ga:0,res:'W'}]});
const a=Q.result(d,last);assert.equal(a.st,'win');
assert.match(Q.card(d),/지난 질문의 답/);assert.match(review.page(d),/첫 승/);
assert(pick(last.id));
const chosen={w:last.date,o:opp,c:comp,h:true,id:last.id,gf:2,ga:0,at:d.gameDate};
put('memo',{picks:{[JSON.stringify([A,d.season])]:chosen}});
assert(Y.storyPick(d));
const old=d,saved=get('oneq');
use({gameDate:'2027-07-01',season:'2027/28',recent:[],next:[]});
assert(!Y.storyPick(d)&&!pick(last.id));assert(!decisions());
check('no last-year answer on home',!Q.card(d));
check('no last-year answer on new result',!Q.result(d,last));
check('no old cup reason',F.reason(d).kind!=='out');
assert.match(review.page(d),/아직 없어요/);
assert.match(review.page({...old,_rvArchived:true}),/첫 승/);
// Delayed last-day evidence is filed to the old review, not shown on today's home.
put('oneq',pending);Q.changed(careerKey(d,'oneq'));
check('pending lock respects season',!Q.current(d));
check('delayed answer not promoted',!Q.card(d));
assert.equal(Q.history(d,old.season).length,1);
assert.equal(Q.history(d).length,0);
// The report may arrive one refresh after the empty result was filed.
put('oneq',pending);reports.shift();mods.recq.invalidate?.();Q.changed(careerKey(d,'oneq'));
assert(!Q.card(d));assert.equal(get('oneq').log[0].st,'missing');
reports.unshift(last);mods.recq.invalidate?.();Q.changed(careerKey(d,'matches'));
check('late correction stays in the old review',!Q.card(d)&&Q.history(d,old.season)[0]?.st==='win');
put('oneq',saved);Q.changed(careerKey(d,'oneq'));
const next=speak();assert.equal(next.length,1);
assert.equal(next[0][2].i,4);assert(F.heard(d,next[0][2]));
assert.match(F.table(d,FC,room()),/지난 시즌/);
assert(!F.plan(d,FC,room())[0].steps.length);

// Same opponent, score, date and venue. The home side alone is different.
use({gameDate:'2027-07-15',next:[fixture('2027-07-15')]});
const locked={...pending,q:{...pending.q,date:d.gameDate,season:d.season,at:d.gameDate},log:saved.log,gd:d.gameDate};
put('oneq',locked);Q.changed(careerKey(d,'oneq'));
assert(Q.current(d));saveChange('우리팀');
assert.match(decisions(),/우리팀/);
const foreign=report(d.gameDate,nt,1,0);
use({liveMatch:{match:{...foreign,live:true,done:false}}});
reports.unshift(foreign);assert(!pick(foreign.id));assert.equal(D.read(d).all.length,0);
check('no club story during national match',!speak(room(nt)).length);
check('no club answer to national match',!Q.feAsk(d,foreign));
assert(Q.current(d));
use({liveMatch:{},next:[],gameDate:'2027-07-16'});
state.noClub={noClub:true};
check('no current lock while jobless',!Q.current(d));
check('no home question while jobless',!Q.card(d));
check('jobless keeps the last notebook intact',JSON.stringify(get('oneq'))===JSON.stringify(locked));
check('no regulars while jobless',!speak().length);
assert.match(review.page({...old,_rvArchived:true}),/첫 승/);
state.noClub=null;

// Untagged records from an older release predate the move. A tagged change
// from the morning of the move must not appear at the new club that evening.
use({gameDate:'2027-08-02'});
const changes=get('tactic');
changes.chg.push({d:'2027-07-18',w:'옛기록',to:'기본'});
put('tactic',changes);saveChange('이직전');
check('legacy history at the existing club',decisions().includes('옛기록'));
const nonLocal=room();
use({club:B,clubJoined:d.gameDate,clubJoinSea:1});
assert(!Y.storyPick(d)&&!pick(last.id));
assert(!Q.current(d)&&!Q.card(d));assert.match(review.page(d),/아직 없어요/);
check('no manual changes from previous club',!decisions());
check('no previous club comparison on tactics',!/옛기록|우리팀|이직전/.test(scores()));
check('discard stale chat at handover',!speak(nonLocal).length);
check('no earlier club fan story',!F.table(d,FC,room(B)).includes('지난 시즌'));
assert(speak(room(B)).length);
saveChange('이직후');
check('new club has its own comparison',/이직후/.test(scores())&&!/이직전/.test(scores()));
check('two clubs on one date',/이직후/.test(decisions())&&!/이직전/.test(decisions()));
assert.match(review.page({...old,_rvArchived:true}),/첫 승/);
assert.equal(Y.storyPick(old).p.id,last.id);
// Older question records had no club. Filing them must not assign them
// to the first club that happens to reopen this career after a transfer.
const legacy={date:'2027-07-13',home:true,opp,name:'한 가람',st:'on',n:4,g:1,gf:2,ga:0,ev:[]};
put('oneq',{a:legacy});Q.changed(careerKey(d,'oneq'));
check('no unowned legacy answer before appointment',!Q.card(d));
check('no unowned legacy answer in new review',!Q.history(d).length);
put('oneq',{a:{...legacy,club:A}});Q.changed(careerKey(d,'oneq'));
check('honor club on migration',!Q.card(d)&&Q.history({...d,club:A}).length===1);
// A January league has no overlap with the cup exit in December.
use({season:'2028',gameDate:'2028-01-05',cupRuns:[{status:'out',games:[{date:'2027-12-30'}]}]});
check('calendar season reset',F.reason(d).kind!=='out');
console.log('Scope checks',failed);
assert.deepEqual(failed,[]);
console.log('PASS year, late filing, dual role, no club, same-day transfer and explicit archive');
