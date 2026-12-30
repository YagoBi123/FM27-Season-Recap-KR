// First look on the PC (12-30): the last page of the season film said "5th" beside the record of every
// competition, the chat row lost its right end to FM, and an offered line was cut after five letters.
// usage: node r11_fix_test.js <live dir>
const fs=require('fs'),path=require('path'),L=process.argv[2];if(!L){console.log('usage: node r11_fix_test.js <live dir>');process.exit(2);}
let all=true;const ok=(c,t)=>{if(!c)all=false;console.log((c?'ok   ':'FAIL ')+t);},src=f=>fs.readFileSync(path.join(L,f),'utf8');
const Y={mods:{},esc:String,cleanName:String,reviewFinal:()=>false,isFriendlyComp:()=>false,seasonOfDate:()=>'2026/27'};
const win={YG:Y,addEventListener(){},__ovHot:3},doc={head:{appendChild(){}},createElement:()=>({getContext(){return null}}),documentElement:{}};
new Function('window','document','localStorage',src('mod-seasonreel.js'))(win,doc,{getItem(){return null},setItem(){}});
const M=Y.mods.seasonreel._.model,g=(d,o,gf,ga,lg)=>({date:'2026-08-'+d,opp:o,gf,ga,lg,comp:lg?'리그':'컵',season:'2026/27',club:'우리'});
const log=[g(10,'가',2,1,true),g(14,'나',0,1,false),g(17,'다',1,1,true),g(20,'라',0,3,false),g(24,'마',3,0,true),g(28,'바',0,2,true)];
const S=st=>({club:'우리',season:'2026/27',gameDate:'2026-09-01',division:'리그',status:{position:5,played:4,...st}});
const a=M(S({}),S({}),[],log),b=M(S({won:2,drawn:1,lost:1}),S({won:2,drawn:1,lost:1}),[],log);
ok(a&&a.pos===5&&a.leagueWdl.join()==='2,1,1','순위 옆 성적은 리그만: '+(a&&a.leagueWdl));ok(b&&b.leagueWdl.join()==='2,1,1'&&b.results.length===6,'FM의 순위표 성적이 있으면 그대로, 모든 대회 기록은 그대로 여섯');
ok(/M\.pos\?M\.leagueWdl/.test(src('mod-seasonreel.js')),'마지막 장면이 그 성적을 써요');
ok(/__ovHot >= 3 \? 900 : 480/.test(src('app.js')),'넓은 채팅 창에서도 줄 끝까지 눌려요');
const cs=fs.readFileSync(path.join(L,'../src/Yagobi/Overlay.cs'),'utf8');ok(/__ovHot=3;/.test(cs)&&/\? 1400 : 900,/.test(cs)&&/\? 900 : 120,/.test(cs),'실행 파일도 같은 너비를 받아요');
new Function('window','document','localStorage',src('mod-chatsay.js'))(win,doc,{getItem(){return null},setItem(){}});
const now=Date.now(),J={id:'m',m:'pick',at:now,until:now+9e4,d:{r:[['a','하나'],['b','둘'],['c','셋']]}},H=w=>(Y.mods.chatsay._html({id:'m',at:now,left:5,b:[]},w,now,J).match(/j:p:/g)||[]).length;
ok(H(500)===2&&H(700)===3,'고를 팬 말은 읽히게 둘, 아주 넓으면 셋');
// test build 3: weight and look
{const q=src('mod-fcmission.js');ok(/Math\.floor\(x\.p\/5\)\*5/.test(q)&&/chipMission\?\.\(x\.cid/.test(q)&&/k==='p'\|\|k==='shown'\?undefined:v/.test(q),'후원 미션의 진행만 바뀔 땐 채팅을 다시 저장하지 않아요');
ok(/chipMission: function/.test(src('mod-fanchat.js'))&&/state\.fcF = loadJson\('yagobi\.fcfeed'/.test(src('app.js'))&&/\.fcF \|\| Y\.loadJson/.test(src('mod-chatfx.js')),'채팅 창은 채팅을 한 번만 읽어요');
ok(/toDataURL\('image\/webp'/.test(src('mod-fcemo.js')),'이모티콘은 한 번만 그려 둬요');
ok(/scenes\[j\]\.min===scenes\[i\]\.min&&scenes\[j\]\.side===scenes\[i\]\.side/.test(src('mod-spacemap.js')),'같은 분, 같은 편의 장면은 하나로 묶어요');}
(async()=>{const box=(k,...b)=>{const d=Buffer.concat(b),h=Buffer.alloc(8);h.writeUInt32BE(d.length+8);h.write(k,4);return Buffer.concat([h,d]);},hd=(n,sc,at)=>{const b=Buffer.alloc(n);if(sc)b.writeUInt32BE(sc,at);return b;};
const film=Buffer.concat([box('ftyp',hd(8)),box('moov',box('mvhd',hd(100,1000,12)),box('trak',box('tkhd',hd(84)),box('mdia',box('mdhd',hd(24,30000,12))))),box('moof',hd(40)),box('mdat',hd(70000))]);
const st=Y.mods.seasonreel._.stamp,o=await st(new Blob([film],{type:'video/mp4'}),53),b=Buffer.from(await o.arrayBuffer()),at=(k,n)=>b.readUInt32BE(b.indexOf(k)+4+n);
ok(b.length===film.length&&at('mvhd',16)===53000&&at('tkhd',20)===53000&&at('mdhd',16)===1590000,'영상 파일에 길이 53초가 적혀요');
const bad=new Blob([hd(300)],{type:'video/mp4'}),web=new Blob([film],{type:'video/webm'});ok(await st(bad,53)===bad&&await st(web,53)===web,'모르는 파일은 그대로 둬요');
console.log(all?'OK r11_fix':'FAIL r11_fix');process.exit(all?0:1);})();
