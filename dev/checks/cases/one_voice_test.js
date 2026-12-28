// one-voice-v1: the 정보판 leaves the 비서's subject alone for four match minutes; counts the overlaps over a 90-minute run
const fs=require('fs'),L=process.argv[2],src=fs.readFileSync(L+'/mod-infm.js','utf8');
function grab(name){const i=src.indexOf('  function '+name+'(');if(i<0)throw new Error(name);let d=0,j=src.indexOf('{',i);for(let k=j;k<src.length;k++){if(src[k]==='{')d++;else if(src[k]==='}'){d--;if(!d)return src.slice(i,k+1);}}}
let ok=true;const is=(c,t)=>{if(!c){ok=false;console.log('FAIL',t);}};
let clock=0,feed=null,words=['capchat','boardchat'];const m={date:'2027-03-01',home:'첼시',away:'레이턴'},mid='2027-03-01|첼시|레이턴';
const Y={mcMinute:()=>clock,loadJson:()=>feed},S={on:true},hasWord=w=>words.indexOf(w)>=0;var VOICE={mid:'',at:0,hold:{}};
eval(['voiceManLine','voiceManCard','voiceGroupOfLine','voiceGroupOfCard','voiceHeld','voiceCut','voiceNoteOff'].map(grab).join('\n'));
const deck=[{k:'stat',tag:'경기 숫자'},{k:'flow',tag:'경기 흐름'},{k:'rank',tag:'실시간 순위'},{k:'card',tag:'경고'},{k:'stake',key:'tired',tag:'선수 상태',rows:[{k:'Solis',b:'68%'}]},{k:'star',key:'star',tag:'오늘의 선수'},{k:'duo',key:'pass',tag:'패스 성공률'},{k:'other',tag:'타구장'}];
const lines=[[28,{id:'cross',text:'크로스 10개 중 1개만 연결됐어.'}],[32,{id:'x',text:'Tristan Crama, 경고가 있어. 협력 수비로 부담을 덜어 줘.'}],[36,{id:'air',text:'공중볼을 38%밖에 못 따내.'}],[47,{id:'y',text:'김민수가 공을 12번 잃었어.'}],[60,{tipId:'rest:1',text:'다음 경기는 11일 뒤야. 체력을 아낄 필요가 없어.'}],[70,{k:'conceded',text:'동점을 내줬어 (1-1).'}],[80,{k:'mdclutch',text:'지금이 승부처야. 이대로면 7위.'}]];
function run(cut){VOICE={mid:'',at:0,hold:{}};let hit=0,shown=0,empty=0;const said={};
  for(let t=0;t<=90*6;t++){clock=t/6;const now=1e12+t*1000;const ln=lines.find(x=>Math.abs(x[0]-clock)<1e-9);if(ln){feed={id:mid,at:now-100,ev:ln[1]};said[voiceGroupOfLine(ln[1])]=clock;}else if(feed&&now-feed.at>15000)feed=null;
    const cards=cut?voiceCut(deck,m,now):deck;if(!cards.length)empty++;const c=cards[Math.floor(t/6)%cards.length];const g=voiceGroupOfCard(c)||(c.key==='tired'?'fit':'');
    shown++;if(g&&said[g]!=null&&clock-said[g]>=0&&clock-said[g]<=4)hit++;}
  return {hit,shown,empty};}
const a=run(false),b=run(true);console.log('same subject on board and 비서 (ticks of 10 s over 90 min): before '+a.hit+', after '+b.hit);
is(a.hit>0&&b.hit===0&&b.empty===0,'no overlap after, never empty');
// the screenshot: a booking note while the 비서 talks about a booking
VOICE={mid:'',at:0,hold:{}};clock=32;feed={id:mid,at:1e12,ev:lines[1][1]};
is(voiceNoteOff({kind:'note',tag:'경고',title:'두 번째 경고 주의'},m,1e12+500)===true,'booking note steps aside');
is(voiceNoteOff({kind:'note',tag:'선제골',major:true},m,1e12+500)===false,'a goal note stays');
clock=37;is(voiceNoteOff({kind:'note',tag:'경고'},m,1e12+9e5)===false,'back after four minutes');
clock=32;VOICE={mid:'',at:0,hold:{}};words=['boardchat'];is(voiceCut(deck,m,1e12+500).length===deck.length,'caption off: nothing is left out');words=['capchat','boardchat'];
VOICE={mid:'',at:0,hold:{}};is(voiceCut([{k:'card',tag:'경고'}],m,1e12+500).length===1,'never an empty board');
VOICE={mid:'',at:0,hold:{}};clock=46;feed={id:mid,at:1e12,ev:{k:'goal',text:'리드를 잡았네요 (1-2).'}};
is(voiceNoteOff({kind:'note',tag:'흐름',lines:[{t:'앞서 나가는 우리 팀'}]},m,1e12+500)===true,'lead note steps aside after the goal line');is(voiceNoteOff({kind:'note',tag:'선제골',lines:[{t:'균형을 깬 한 방'}]},m,1e12+500)===false,'scorer note stays');
eval(grab('minuteLabel')+grab('minuteShown'));let half='1h';Y.mcHalf=()=>half;
is(minuteShown({time:"45:40'"})==="45+1'"&&minuteShown({time:"44:10'"})==="44:10'"&&minuteShown({time:"45:00'"})==="45:00'",'first-half added time');half='2h';is(minuteShown({time:"45:40'"})==="45:40'"&&minuteShown({time:"92:05'"})==="90+3'"&&minuteShown({time:"95:00'",period:'ExtraTimeFirstHalf'})==="95:00'",'second half and extra time');
is(/one-voice-v1: the board no longer jumps/.test(src),'lead jump off while the caption is on');
// one-voice-v2: a line about one man holds his own card only; the subject stays away three match minutes; a small deck tops up to two
{ let ok2=true;const is2=(c,t)=>{if(!c){ok2=false;console.log('FAIL v2',t);}};
  const d2=[{k:'stat',tag:'경기 기록'},{k:'rank',tag:'실시간 순위'},{k:'stake',key:'slump',tag:'안 풀리는 선수',main:'Happe 평점 5.8'},{k:'stake',key:'star',tag:'MOM',main:'Wood'},{k:'other',tag:'타구장'}];
  const tags=c=>c.map(x=>x.tag).join(',');
  VOICE={mid:'',at:0,hold:{}};clock=51;feed={id:mid,at:2e12,ev:{k:'tip',tipId:'poor:Rob Happe',text:'<b>Happe</b>는 오늘 안 풀려요. 교체를 추천해요.'}};
  let c=voiceCut(d2,m,2e12+500);is2(tags(c).indexOf('안 풀리는 선수')<0&&tags(c).indexOf('MOM')>=0,'his card steps aside, the other man stays: '+tags(c));
  feed=null;clock=53.5;c=voiceCut(d2,m,2e12+60000);is2(tags(c).indexOf('안 풀리는 선수')<0,'still away 60 s later while under three minutes');
  clock=54.1;c=voiceCut(d2,m,2e12+61000);is2(c.length===d2.length,'back after three minutes');
  VOICE={mid:'',at:0,hold:{}};clock=51;feed={id:mid,at:3e12,ev:{k:'tip',tipId:'poor:Rob Happe',text:'Happe 평점 5.8'}};voiceCut(d2,m,3e12+500);feed=null;
  clock=51.5;c=voiceCut(d2,m,3e12+151000);is2(c.length===d2.length,'a stopped clock gives it back after 150 s');
  VOICE={mid:'',at:0,hold:{}};clock=19;feed={id:mid,at:4e12,ev:{k:'chat',text:'오늘 Wood 움직임이 살아 있어요. FM 평점도 8.1까지 왔어요.'}};
  c=voiceCut(d2,m,4e12+500);is2(tags(c).indexOf('MOM')<0&&tags(c).indexOf('안 풀리는 선수')>=0,'chat line about Wood holds the MOM card');
  VOICE={mid:'',at:0,hold:{}};clock=3;feed={id:mid,at:5e12,ev:{k:'early',text:'초반 점유율 38%. 한 템포 쉬어 가요.'}};
  const d3=[{k:'stat',tag:'경기 기록'},{k:'flow',tag:'경기 흐름'},{k:'duo',key:'pass',tag:'패스 성공률'},{k:'rank',tag:'실시간 순위'}];
  c=voiceCut(d3,m,5e12+500);is2(c.length===2&&tags(c)==='경기 기록,실시간 순위','small deck tops up to two, not all: '+tags(c));
  VOICE={mid:'',at:0,hold:{}};clock=76;feed={id:mid,at:6e12,ev:{k:'tired',tipId:'tiredmany',text:'체력 65% 이하 12명 (Scarlett 65%).'}};
  c=voiceCut(d2,m,6e12+500);is2(tags(c).indexOf('MOM')>=0&&tags(c).indexOf('안 풀리는 선수')>=0,'a fitness line does not hold form cards');
  VOICE={mid:'',at:0,hold:{}};clock=30;feed={id:mid,at:7e12,ev:{k:'tip',tipId:'oppshape:4-4-2',text:'상대가 4-3-3에서 4-4-2 모양으로 바꿨어요.'}};
  c=voiceCut(d2.concat([{k:'stake',key:'oshape',tag:'상대 전술',main:'4-4-2'},{k:'stake',key:'end',tag:'경기 결과'}]),m,7e12+500);is2(tags(c).indexOf('상대 전술')<0&&tags(c).indexOf('경기 결과')>=0,'상대 전술 card steps aside for the oppshape line');
  VOICE={mid:'',at:0,hold:{}};clock=19;feed={id:mid,at:8e12,ev:{k:'chat',text:'오늘 Wood 몸놀림이 가볍네요. 공을 Wood 쪽으로 더 보내죠.'}};
  c=voiceCut(d2,m,8e12+500);is2(tags(c).indexOf('MOM')<0,'new wording about Wood holds the MOM card');
  console.log(ok2?'PASS one_voice_v2':'FAIL one_voice_v2');if(!ok2)ok=false; }
{ // one-voice-v3: 'red' inside 'tired' must not file a fitness line under bookings
  const g=voiceGroupOfLine;let ok3=true;const is3=(c,t)=>{if(!c){ok3=false;console.log('FAIL v3 '+t);}};
  is3(g({k:'tired',id:'tiredmany',text:'체력 65% 이하 12명'})==='fit','tiredmany is a fitness line: '+g({k:'tired',id:'tiredmany',text:'x'}));
  is3(g({k:'chat',id:'tired:Scarlett',text:'Scarlett 한번 봐야겠어요.'})==='fit','tired:<name> is a fitness line');
  is3(g({k:'chat',id:'card:Kemp',text:'x'})==='card'&&g({k:'chat',id:'card1:Kemp',text:'x'})==='card'&&g({k:'chat',id:'booked:Kemp',text:'x'})==='card'&&g({k:'red',id:'',text:'x'})==='card'&&g({k:'chat',id:'red-them',text:'x'})==='card'&&g({k:'yellow',id:'',text:'x'})==='card','booking lines stay booking lines');
  console.log(ok3?'PASS one_voice_v3':'FAIL one_voice_v3');if(!ok3)ok=false; }
console.log(ok?'PASS one_voice':'FAIL');process.exit(ok?0:1);
