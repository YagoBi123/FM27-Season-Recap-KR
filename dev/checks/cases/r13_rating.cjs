'use strict';
// node dev/checks/cases/r13_rating.cjs ai/SeasonRecapAI/live  (or basic/SeasonRecap/live)
// Use the real recap renderers and date helper, no browser or live data.
const fs=require('node:fs'), path=require('node:path'), vm=require('node:vm'), assert=require('node:assert/strict');
const base=path.resolve(process.argv[2]||'.');
const live=fs.existsSync(path.join(base,'mod-seasonpages.js'))?base:path.join(base,'ai/SeasonRecapAI/live');
const read=file=>fs.readFileSync(path.join(live,file),'utf8').replace(/\r\n/g,'\n');
const source=read('mod-seasonpages.js'), app=read('app.js');
function get(code,re){
  const part=code.match(re);
  assert(part,'missing renderer '+re);
  return part[0];
}
const block=(name,code=source)=>get(code,new RegExp('^  function '+name+'\\([\\s\\S]*?^  \\}','m'));
const names=['rvExpiry','daHero','daLeague','daPlayers','daRoster','meritSquad','daPanel','daWho','daPerson','daPos',
             'reviewTeam','reviewGroup','denseOther'];
const parts=names.map(name=>block(name));
for(const name of ['leadLabel','daNum','daTable']) parts.push(get(source,new RegExp('^  const '+name+'=.*$','m')));
parts.push(block('seasonMvpOf',app),get(app,/^  function dkMonths\(.*$/m),'({daHero,daPlayers,denseOther})');
const text=x=>String(x??'');
const {daHero,daPlayers,denseOther}=vm.runInNewContext(parts.join('\n'),{
  window:{YG:{reviewFinal:s=>!!s.seasonComplete,fmRank642:()=>12}},state:{data:{club:'다른 구단',squad:[]}},innerWidth:1456,
  esc:text,cleanName:text,lastName:text,posName:text,matchOnNow:()=>false,meritCurrent:()=>null,
  daList:()=>'',faceHtml:()=>''
});
const body=(html,name)=>html.split('class="da-box '+name+'"')[1]?.split('</section>')[0]||'';
const plain=s=>s.replace(/<[^>]*>/g,'');
const player=(name,apps,rating,extra={})=>({name,apps,rating,pos:'ST',goals:0,assists:0,...extra});
function podium(squad,want,cut,extra={}){
  const S={club:'샛별',squad,...extra}, info=daPlayers(S), html=daHero(S,'players',info);
  assert(html,'평점 외에 득점이나 도움만 있어도 머리 카드 유지');
  const places=[...html.matchAll(/<span>평점 1위<\/span><b title="([^"]+)"/g)].map(m=>[1,m[1]]);
  for(const m of html.matchAll(/<small>평점 (\d+)위 ([^<]+)<\/small>/g)) places.push([+m[1],m[2]]);
  assert.deepEqual(places,want.map((p,i)=>[i+1,p]),'1위와 나머지 순위에 중복·누락이 없어야 함');
  if(want.length) assert(html.includes('>'+cut+'경기 이상</small>'),'최소 출전을 밝힘');
  return {info,html};
}
// 3~4경기 출전도 평점 1위 기준을 만족한다. 기존 2~4위는 5경기 이상에서 1명을 더 빼 버렸다.
const early=[player('하루',1,9.7),player('세별',3,9),player('다섯',5,8.7),player('네별',4,8.5),
             player('열둘',12,7.6,{goals:2}),player('여섯',6,7.1,{assists:3})];
const a=podium(early,['세별','다섯','네별','열둘'],3,{seasonMvp:'여섯',seasonMvpMin:6});
assert.match(a.html,/득점 1위<\/span><b title="열둘"/);
assert.match(a.html,/도움 1위<\/span><b title="여섯"/);
assert.match(a.html,/1경기 이상 · 하루/);
assert(a.info.stats.some(([k,v])=>k==='최고 평점(전체)'&&v==='9.70'));
assert.match(plain(body(a.info.html,'da-rates')),/출전 1경기 이상.*하루19\.70/);
assert.match(plain(body(a.info.html,'da-award')),/6경기 이상.*여섯/);
// 최다 38경기 → 8경기. 동점이면 출전 많은 순, 출전도 같으면 명단 순.
const late=[player('일곱',7,9.4),player('여덟',8,8.9),player('주전',38,8.9),player('먼저',21,8.9),
            player('나중',21,8.9),player('무평점',35,null),player('잘못',0,10)];
const b=podium(late,['주전','먼저','나중','여덟'],8,{_rvArchived:true,status:{played:38}});
assert.match(plain(body(b.info.html,'da-award')),/11경기 이상.*주전/);
podium([player('한명',3,7),player('두명',2,8)],['한명'],3);
podium([player('첫골',1,8,{goals:1}),player('미정',4,null)],[],3);
podium([...Array.from({length:102},(_,i)=>player('교체'+i,1,8.8)),player('가',4,7.3),player('나',4,7.1)],['가','나'],3);

function schedule(S) {
  const info=denseOther(S,'next'), html=daHero(S,'next',info);
  assert(html,'다음 일정 머리');
  return {info,html,bar:html.split('<div class="dh-k">')[1]||''};
}
for (const date of ['2029-01-04','2029-12-05']) {
  const short=date.slice(5).replace('-','.');
  const meetings=[{date:'2027-11-01',gf:0,ga:2,res:'L'},{date:'2028-09-01',gf:3,ga:1,res:'W'}];
  if(date.endsWith('05')) meetings.reverse();
  const S={club:'샛별',gameDate:'2029-01-01',status:{remaining:12},squad:[
    player('정상',7,7.2,{contract:'2030-02-01'}),player('기간밖',8,7,{contract:'2030-02-02'}),
    player('오류',2,6,{contract:'미정'}),player('종료',6,7.1,{contract:'2028-12-01'})],
    next:[{opp:'지난팀',date:'2028-10-01'},{opp:'나중팀',date:'2029-12-25'},
          {opp:'먼저팀',date,home:false,meetings},{opp:'미정팀'}]};
  const {info,html,bar}=schedule(S);
  assert(html.includes('다음 공식전은 <em>먼저팀</em>'));
  assert(bar.includes('<span>다음 공식전</span><strong class="dh-v"><b>'+short+'</b></strong>'),'날짜는 처음부터 끝까지 원문으로 표시');
  assert.match(bar,/남은 리그<\/span><strong class="dh-v"><b data-cu="12"/,'일반 수치는 계속 카운트업');
  // The count and list are now one block. Exercise the actual deadline,
  // keep the inclusive cut and reject a duplicate summary in the KPI row.
  assert.equal((plain(html).match(/13개월 내 계약 만료 1명/g)||[]).length,1);
  assert.doesNotMatch(bar,/13개월/);
  assert(plain(html).includes('2030.02.01'));
  assert.match(html,/title="정상 · 2030-02-01"/);
  assert.doesNotMatch(html,/지난팀|기간밖|오류|종료/);
  assert.match(plain(html),/지난번 3–1 승/);
  assert.match(plain(info.html),/먼저팀.*3–1.*나중팀/);
  assert.match(info.html,/data-da-game="2"/,'정렬해도 경기 카드에 원본 인덱스 전달');
  assert.equal(S.next[0].opp,'지난팀');
}
const end=schedule({gameDate:'2029-01-01',seasonComplete:true,next:[],
  squad:[player('재계약',4,7,{contract:'2029-07-01'}),player('미확인',1,8,{contract:'미정'})]});
assert.equal((plain(end.html).match(/13개월 내 계약 만료 1명/g)||[]).length,1);
assert.match(end.html,/재계약 · 2029-07-01/);assert(plain(end.html).includes('2029.07.01'));
assert.doesNotMatch(end.bar,/13개월/);
assert.doesNotMatch(end.html,/미확인|다음 공식전/);
console.log('r13_rating OK · 결산 평점, 다음 공식전, 계약 기준');
