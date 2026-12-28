// PC tour 12-24 number mismatches (A2 A6 A7 A13 A15 A18 A19 A25).  node numfix24_test.js <live dir>
const fs=require('fs'),L=process.argv[2];let ok=true;const is=(c,t)=>{console.log((c?'ok   ':'FAIL ')+t);if(!c)ok=false;};
const rd=f=>fs.readFileSync(L+'/'+f,'utf8');
function grab(src,head){const i=src.indexOf(head);if(i<0)throw new Error(head);let d=0,j=src.indexOf('{',i);for(let k=j;k<src.length;k++){if(src[k]==='{')d++;else if(src[k]==='}'){d--;if(!d)return src.slice(i,k+1);}}}
const app=rd('app.js');
// A19: lgAll — a finished season with no assist at the whole club is 'not read', not 0
{
  const env={lgStore:()=>({p:{},g:{},vs:{}}),lgId:(id,n)=>id!=null?'i'+id:'n'+n,pastOf:()=>null,cleanName:s=>String(s||''),seasonSortKey:s=>parseInt(s,10),pastGone:()=>null,pastSea:()=>'',pastJobTrophies:()=>[]};
  const lgAll=new Function(...Object.keys(env),'return ('+grab(app,'function lgAll(d)')+')')(...Object.values(env));
  const men=n=>Array.from({length:n},(_,i)=>i);
  const d={season:'2026/27',club:'버밍엄',squad:[],careerSeasons:[],legends:men(14).map(i=>({id:i,name:'P'+i,list:[{s:'2025/26',a:40,g:i===0?19:1,x:0,r:0},{s:'2026/27',a:20,g:i===0?24:1,x:i===0?5:1,r:7.1}]}))};
  const A=lgAll(d),p0=A.filter(p=>p.id===0)[0];
  is(p0.apps===60&&p0.goals===43&&p0.assists===5,'totals: 60경기 43골 5도움');
  is(p0.xa===20&&p0.rapps===20,'assists and rating stand on the 20 games that have them (xa '+p0.xa+', rapps '+p0.rapps+')');
  is(p0.rows['2025/26'][4]===1&&!p0.rows['2026/27'][4],"the unread season is marked, so tables print '–'");
  const d2=JSON.parse(JSON.stringify(d));d2.legends[3].list[0].x=4;const q=lgAll(d2).filter(p=>p.id===0)[0];
  is(q.xa===60,'a season where somebody has assists is a real 0');
}
is(/q\.nx \? '–' : q\.x/.test(rd('mod-wiki.js')),"위키 season table prints '–' for unread assists");
is(/var base = function \(p\) \{ return c === 'x' && p\.xa != null \? p\.xa : c === 'r' && p\.rapps \? p\.rapps : p\.apps; \}/.test(rd('mod-rec2.js')),'통산 순위: 경기 column is the basis of 도움 · 평점');
// A25: the top count groups like the inbox
{
  // home-tasks-v1: the count, the 홈 card and the 알림함 share homeTasks() in app.js
  const f=G=>new Function('checkRows',grab(app,'function homeTasks(d)')+';return homeTasks({}).filter(t=>!t.now).length;')(()=>({now:G.now,pre:G.pre}));
  const pre=[{n:'a',reason:'FM 선발 · 실전 감각 낮음',lv:'w',go:'squad'},{n:'b',reason:'실전 감각 낮음',lv:'w',go:'squad'},{n:'c',reason:'실전 감각 낮음',lv:'w',go:'squad'},{t:'계약'},{t:'훈련'},{ic:'🩹',t:'x'}];
  is(f({now:[{ic:'🩹'}],pre:pre})===3,'three players with one reason count once; a row already in 지금 처리 is not counted twice');
}
// A18: cup exit day
is(/cday \? String\(cg\.date\)|cday = cg \? String\(cg\.date\)\.slice\(0, 10\)/.test(app)&&/x\.id === 'cupo:' \+ c\.name && String\(x\.date \|\| ''\)\.slice\(0, 10\) > cday\) x\.date = cday/.test(app),'cup exit is dated on the cup\'s last match; a later-dated entry moves back');
// A13
is(/mu\.seasons = mu\.seasons\.filter\(function \(s\) \{ return !\(s\.season === d\.season && s\.club === d\.club\); \}\)/.test(app),'박물관: the season still being played is not shown');
// A15
is(/st0\.goalsFor != null && !lines\.some/.test(rd('mod-fun.js')),'감독 카드: a season without a line counts from the league table');
is(/lw > \(me\.run \? me\.run\.v : 0\)/.test(rd('mod-lives.js')),'내 모든 커리어: FM season records raise 최다 연승 · 가장 큰 승리');
// A2 A6 A7
is(/Math\.max\(seas\.length, fmN\)/.test(rd('mod-insight.js'))&&/지금 부상자 없음/.test(app)&&!/부상 기록 없음'\) : '부상자 명단과 다름'/.test(app),'부상: season count follows FM medical record; wording');
is(/hb && \(!top\.length \|\| \+hb\[key\]>\+top\[0\]\[key\]\)/.test(rd('mod-data642.js')),'기록왕 = same career totals as 역대 선수');
{const s=rd('mod-seasonpages.js');is(/리그 최다 연승/.test(s)&&/최다 연승 · 모든 대회/.test(s),'결산: 연승 · 무패 say league or all competitions');}
console.log(ok?'ALL OK':'FAILED');process.exit(ok?0:1);
