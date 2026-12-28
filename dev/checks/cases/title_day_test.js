// title-day-v1: the day the league is won (or the promotion is sure) the 정보판 and the 비서 say that first, and only when it became sure with this match.
// usage: node title_day_test.js [live dir]
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'../../..'),L=process.argv[2]||path.join(R,'ai/SeasonRecapAI/live'),app=fs.readFileSync(L+'/app.js','utf8'),infm=fs.readFileSync(L+'/mod-infm.js','utf8');
let n=0,bad=0;const is=(c,t,x)=>{n++;if(!c){bad++;console.log('FAIL',t,x===undefined?'':JSON.stringify(x));}};
const grab=(s,name)=>{const i=s.indexOf('  function '+name+'(');if(i<0)throw Error(name);let e=s.indexOf('\n  }',i),l=s.indexOf('\n',i),one=s.slice(i,l);return one.split('{').length===one.split('}').length?one:s.slice(i,e+4);};
for(const f of ['clinchDay','coachPostLine'])is(grab(fs.readFileSync(R+'/ai/SeasonRecapAI/live/app.js','utf8'),f)===grab(fs.readFileSync(R+'/basic/SeasonRecap/live/app.js','utf8'),f),'both editions: '+f);
const mk0=new Function('state','flPlace',['clinchDay','zoneCuts','jos'].map(f=>grab(app,f)).join('\n')+"\nfunction cleanName(s){return String(s||'').trim();}function mcId(m){return m.date+m.home;}function mcLeagueMatch(d,m){return m.comp!=='FA컵';}\nreturn clinchDay;");
const US='레이턴 오리엔트',rows=(me,others,zone)=>[{team:US,mine:true,pos:1,played:36,won:23,drawn:8,lost:5,points:me,zone:zone||''}].concat(others.map((p,i)=>({team:i?'팀'+i:'아스날',pos:i+2,played:i<19?37:36,points:p,zone:i===0?zone||'':''})),[{team:'미들즈브러',pos:20,played:36,points:30}]);
const rest=n=>Array.from({length:17},(_,i)=>n-i*2);
const run=(T,us,th,o)=>{o=o||{};const st={},f=mk0(st,()=>({pos:1,lead:true,gap:5})),d={club:US,division:'프리미어 리그',table:T,chart:{length:38}},m=Object.assign({date:'2032-05-16',home:'미들즈브러',away:US,mineHome:false,comp:'프리미어 리그'},o.m);
 if(!o.blind)is(f(d,m)===null,'nothing is said during the match');if(o.after)d.table=o.after;return{r:f(d,m,us,th),again:f(d,m,us,th),f,d,m,st};};
let q=run(rows(77,[75].concat(rest(74))),3,0);
is(q.r&&q.r.word==='우승 확정'&&q.r.left===1&&q.r.gap===5,'his title: 80 points, the next side can reach 78',q.r);
is(q.r&&q.r.say[0]==='프리미어 리그 우승 확정이에요! 미들즈브러를 3-0으로 이기고 해냈어요. 정말 축하해요.','the congratulation comes first',q.r&&q.r.say);
is(q.r&&q.r.say[1]==='남은 1경기와 상관없이 1위예요. 올 시즌 리그에서 24승 8무 5패를 거뒀어요.','then the season',q.r&&q.r.say);
is(q.r&&!/다음/.test(q.r.say.join(' ')),'no next match');is(q.again===q.r||q.again.word==='우승 확정','it stays');
{const T=rows(77,[75].concat(rest(74))),A=rows(80,[75].concat(rest(74)));A[0].played=37;A[0].won=24;A[A.length-1].played=37;q=run(T,3,0,{after:A});is(q.r&&q.r.word==='우승 확정'&&q.r.left===1&&q.r.gap===5&&/24승 8무 5패/.test(q.r.say[1]),'the table already has this match: counted once',q.r);}
is(!run(rows(77,[75].concat(rest(74))),0,0).r,'a draw: 78 can still be reached');is(!run(rows(77,[77].concat(rest(74))),3,0).r,'80 can still be drawn level');
is(!run(rows(83,[75].concat(rest(74))),3,0).r,'sure before this match: no news');is(!run(rows(77,[75].concat(rest(74))),3,0,{blind:1}).r,'the table before was not seen: nothing is claimed');
is(!run(rows(77,[75].concat(rest(74))),3,0,{m:{comp:'FA컵'}}).r,'a cup match says nothing about the league');
{const T=rows(77,[75].concat(rest(74)));T.forEach(r=>{r.played-=20;});is(!run(T,3,0).r,'early in the season: never');}
{const T=rows(77,[80].concat(rest(76)),'up');q=run(T,2,1);is(q.r&&q.r.word==='승격 확정'&&q.r.gap===0&&/올라가요/.test(q.r.say[1]),'second place of two that go up',q.r);is(q.r&&/2-1로 이기고/.test(q.r.say[0]),'2-1로',q.r&&q.r.say);}
{const T=rows(79,[77].concat(rest(76)));q=run(T,1,1);is(!q.r,'level points still count against us');T[1].points=76;q=run(T,1,1);is(q.r&&/따라올 팀이 없어요/.test(q.r.say[0])&&!/이기고/.test(q.r.say[0]),'a draw is enough',q.r);}
// the board
const Y={clinchDay:()=>({word:'우승 확정',comp:'프리미어 리그',gap:5,left:1})},S={lastData:{}},card=new Function('Y','window',"var BT={c1:'#a00',c2:'#00a'},KEEP={};function cn(s){return String(s||'');}function ln(s){return cn(s).split(' ').pop();}function boardText(s,n){return String(s==null?'':s).slice(0,n);}function boardColour(c){return c;}function findRow(){return null;}function squadMan(){return null;}function faceOf(){}function matchKey(){return 'm';}function cupOf(){return null;}\n"+['cupEnd','boardEndCard','boardEndFigs','boardFmEnd'].map(f=>grab(infm,f)).join('\n')+'\nreturn{boardEndCard,boardFmEnd};')(Y,{YG_COH:()=>({recordMatches:()=>[]})});
const m={date:'2032-05-16',home:'미들즈브러',away:US,mineHome:false,comp:'프리미어 리그',hs:0,as:3,potm:'C. Woolley',hMen:[],aMen:[{name:'C. Woolley',rating:10}]},d={club:US,table:[]};
let c=card.boardEndCard(m,d);is(c.main==='우승 확정'&&c.sub==='2위와 5점 차 · 남은 경기 1','the web board',c);
c=card.boardFmEnd(m,d).cards[0];is(c.pic.L[0].v==='우승 확정'&&c.pic.L[1].v==='5'&&c.pic.x[0].v==='1'&&c.sc.join()==='0,3'&&!c.rows,'the board inside FM',c);
Y.clinchDay=()=>null;Y.ftPlace=()=>({pos:1,gap:5,lead:true});c=card.boardFmEnd(m,d).cards[0];is(c.pic.L.map(x=>x.k+x.v+x.u).join()==='리그 순위1위,2위와5점 차','an ordinary day: place and gap',c);
console.log((bad?'FAILED '+bad+' of ':'PASS title_day ')+n);process.exit(bad?1:0);
