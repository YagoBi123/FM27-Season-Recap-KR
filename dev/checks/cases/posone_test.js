// pos-one-v1: '이기면 몇 위' is counted with one tie rule (승점 → 골득실, a win +1 → 다득점) in 경기 날 창, 이야기 줄 and the pre-match card
// ft-say-v1: the new-look home says 경기 종료 once FM's period is full time.  node posone_test.js <live dir>
const fs=require('fs'),L=process.argv[2];let ok=true;const is=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)ok=false;};
function grab(src,head){const i=src.indexOf(head);if(i<0)throw new Error(head);let d=0,j=src.indexOf('{',i);for(let k=j;k<src.length;k++){if(src[k]==='{')d++;else if(src[k]==='}'){d--;if(!d)return src.slice(i,k+1);}}}
const T=[{team:'A',points:60,gd:9,gf:60},{team:'B',points:57,gd:-5,gf:50},{team:'C',points:57,gd:-9,gf:70},{team:'D',points:57,gd:-9,gf:66},{team:'E',points:56,gd:0,gf:40},{team:'us',mine:true,points:54,gd:-10,gf:66,played:44}];
T.forEach((r,i)=>r.pos=i+1);const d={table:T};
{ const me=d=>d.table.filter(r=>r.mine)[0];const same=(a,b)=>a===b;const Y={};
  const md=fs.readFileSync(L+'/mod-matchday.js','utf8'),pl=fs.readFileSync(L+'/mod-plot.js','utf8'),app=fs.readFileSync(L+'/app.js','utf8');
  const a=eval('('+grab(md,'function posIf(d, addPts, addGd, addGf)')+')'),b=eval('('+grab(pl,'function posIf(d, add)')+')');
  const i=app.indexOf('var posIf = function (add) { var np = me.points + add, ng');const c=(()=>{const me=T.filter(r=>r.mine)[0],others=T.filter(r=>!r.mine);return eval('('+app.slice(i+12,app.indexOf('};',i)+1)+')');})();
  // win: 57, gd -9, gf 67 → above D (gf 66), level C on gd but behind on gf (70) → A, B, C above = 4th
  is(a(d,3,1,1)===4&&b(d,3)===4&&c(3)===4,'win: all three say 4위 ('+[a(d,3,1,1),b(d,3),c(3)]+')');
  is(a(d,0,-1,0)===b(d,0)&&b(d,0)===c(0),'loss: all three agree ('+[a(d,0,-1,0),b(d,0),c(0)]+')');
  is(a(d,1,0,0)===b(d,1)&&b(d,1)===c(1),'draw: all three agree ('+[a(d,1,0,0),b(d,1),c(1)]+')'); }
{ const w=fs.readFileSync(L+'/mod-claude-white.js','utf8');const ftOver=eval('('+grab(w,'function ftOver(m)')+')');
  is(ftOver({period:'FullTime'})&&ftOver({period:'Full Time'})&&ftOver({done:true})&&!ftOver({period:'SecondHalf',time:"90:00'"})&&!ftOver(null),'full time is read from done or the period');
  is(/ftOver\(lm\)\) return '오늘 경기가 끝났어요\.'/.test(w)&&/ftOver\(m\) \? '경기 종료'/.test(w),'home title and hero use it');
  is(/full\\s\*-\?\\s\*time[^\n]{0,80}경기 종료/.test(fs.readFileSync(L+'/mod-claude-note.js','utf8')),'감독 수첩 hero too'); }
{ const w=fs.readFileSync(L+'/mod-claude-white.js','utf8');const Y={cleanName:x=>x},esc=x=>x,josa=(w,a)=>w+a;const pitch=eval('('+grab(w,'function pitch(d, me, T, nx)')+')');
  const T2=T.map(r=>Object.assign({},r)).sort((a,b)=>b.points-a.points||b.gd-a.gd||b.gf-a.gf);T2.forEach((r,i)=>r.pos=i+1);const me=T2.filter(r=>r.mine)[0];
  const t=pitch({club:'us'},me,T2,{opp:'A',league:true});is(/이기면 4위까지/.test(t),'깔끔 화이트 홈 says the same place: '+t); }
{ const app=fs.readFileSync(L+'/app.js','utf8');const state={},careerKey=()=>'k',saveJson=()=>{},diagNote=()=>{};let store={level:7,title:'촉망받는 신예',progress:.9,xp:'누적 620 XP',next:'Lv.8까지 55 XP'};const loadJson=()=>store;
  const levelHold=eval('('+grab(app,'function levelHold(d)')+')');const l=levelHold({level:{level:4,levelText:'Lv.4',title:'촉망받는 신예',progress:.1}});
  is(l.level===7&&l.levelText==='Lv.7','held level and its text agree: '+l.level+' '+l.levelText); }
console.log(ok?'ALL OK':'FAILED');process.exit(ok?0:1);
