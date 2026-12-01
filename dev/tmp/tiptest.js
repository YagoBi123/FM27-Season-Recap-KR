const fs=require('fs');
const src=fs.readFileSync('/tmp/claude-0/coach2.js','utf8');
const app=fs.readFileSync('/home/claude/src_ai/SeasonRecapAI/live/app.js','utf8');
const grab=n=>{const i=app.indexOf('  function '+n+'(');return app.slice(i,app.indexOf('\n',i));};
let tone='calm';
const pre=`var esc=s=>String(s);var cleanName=n=>n;var posName=p=>p;function coachCfg(){return {tone:tone}};
${grab('num')}\n${grab('jos')}\n${grab('lastName')}\n${grab('mcMinute')}\n${grab('mcSt')}\n${grab('mnMineHome')}
var MC_BITS = [[1, 'GK'], [2, 'SW'], [4, 'RB'], [8, 'LB'], [16, 'CB'], [32, 'RWB'], [64, 'LWB'], [128, 'CDM'], [256, 'RM'], [512, 'LM'], [1024, 'CM'], [2048, 'RW'], [4096, 'LW'], [8192, 'CAM'], [16384, 'ST']];
function mcBitPos(p){var n=p&&p.x?+p.x.Position:0;if(!(n>0))return '';n=n%32768;for(var i=0;i<MC_BITS.length;i++)if(n&MC_BITS[i][0])return MC_BITS[i][1];return '';}
`;
eval(pre+src+';globalThis.T=coachTips;globalThis.W=coachWrap;');
const P=(name,pos,o)=>Object.assign({name,rating:6.8,passes:30,passesOk:25,lost:5,fouls:0,shots:1,dribbles:1,goals:0,assists:0,keyPasses:0,cond:85,x:{Position:pos,AerialDuelsAttempted:3,AerialDuelsCompleted:1}},o||{});
const mine=[P('Kim Beadle',1),P('Lee Gray',8,{passes:12}),P('Fry Klarer',16,{yellow:true,fouls:3}),P('Jo Cochrane',16),P('An Neumann',4,{passes:40}),P('Seo Solis',128,{cond:58}),P('Min Bird',1024,{rating:5.8,lost:12,passes:20,passesOk:11}),P('Ha Vicente',4096,{lost:13,passes:8}),P('Do Gray',2048,{passes:35}),P('Yu Stansfield',16384,{shots:0,passes:6}),P('Park 백승호',8192)];
const opp=[P('A Vitek',1),P('B Tanner',4,{rating:5.9}),P('C Dickie',16,{yellow:true}),P('D Knight',8192,{rating:8.4,goals:1,keyPasses:3})];
const d={club:'버밍엄',squad:[],gameDate:'2026-08-22',next:[{date:'2026-08-22',opp:'브리스틀 시티'},{date:'2026-08-25',opp:'노리치'}]};
const st=(o)=>Object.assign({TotalPossession:50,TotalShots:10,ShotsOnTarget:4,ExpectedGoals:1,PassCompletionPercentage:80},o);
const cases=[
 ['losing 80',{hs:0,as:1,time:"80'",hStats:st({TotalPossession:66,TotalShots:12,ShotsOnTarget:2,LongShots:7,CrossAttempts:14,CrossesCompleted:2,Offsides:5,Corners:8,ShotHitWoodwork:2,PassCompletionPercentage:70,TackleAttempts:14,TackleCompleted:6,FoulsMade:13,YellowCards:3}),aStats:st({ShotsBlockedDefending:5,ShotsOnTarget:7,Corners:8,RedCards:1})}],
 ['leading 2 at 70',{hs:3,as:1,time:"70'",hStats:st({}),aStats:st({})}],
 ['lead 1 at 80, pinned',{hs:1,as:0,time:"80'",hStats:st({TotalPossession:35,TotalShots:4,RedCards:1}),aStats:st({TotalShots:14})}],
 ['draw 75 on top, sterile',{hs:0,as:0,time:"75'",hStats:st({TotalPossession:64,TotalShots:5,ExpectedGoals:1.6}),aStats:st({ExpectedGoals:.4})}],
];
for(const [n,m] of cases){Object.assign(m,{home:'버밍엄',away:'X',mineHome:true,date:'2026-08-22',hMen:mine,aMen:opp});console.log('\n== '+n);
 for(const t of T(d,m)) console.log(t.pr,'['+t.title+']',t.text,' || ',t.short,' || ',t.chips.join(','));}
for(const tn of ['fire','mentor','short','cheer']){tone=tn;const t=T(d,cases[1][1])[0];console.log(tn,':',W(t,1));}
