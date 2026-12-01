const {load}=require('./harness.js');
const OLD=load('/tmp/claude-0/rt/old_app.js',[]), NEW=load('/home/user/repo/ai/SeasonRecapAI/live/app.js',[]);
const base={passes:40,passesOk:33,rating:6.8};
const C=[
 ['ST 해트트릭 (FM 9.4)','ST',{...base,goals:3,shots:6,onTarget:4,xg:2.1,rating:9.4},1,4],
 ['ST 무득점 조용한 경기 (FM 6.4)','ST',{...base,shots:1,xg:0.1,lost:12,rating:6.4},1,1],
 ['CB 무실점 + 걷어내기 9, 가로채기 4 (FM 7.4)','CB',{...base,interceptions:4,tackles:2,rating:7.4,x:{Clearances:9,AerialDuelsCompleted:5,AerialDuelsAttempted:7,ShotsBlockedDefending:2}},0,1],
 ['CB 0-3 패배, 실수로 실점 (FM 5.6)','CB',{...base,interceptions:1,rating:5.6,x:{GoalMistakes:1,Clearances:3}},3,0],
 ['GK 선방 8, 1실점 승 (FM 7.8)','GK',{passes:30,passesOk:22,saves:8,rating:7.8},1,2],
 ['GK 0-0 선방 1 (FM 6.9)','GK',{passes:25,passesOk:20,saves:1,rating:6.9},0,0],
 ['CM 1도움 키패스 3 패스 92% (FM 7.5)','CM',{passes:70,passesOk:64,assists:1,keyPasses:3,xa:0.6,tackles:2,interceptions:2,rating:7.5,x:{ProgressivePasses:9}},1,2],
 ['DM 태클 5 가로채기 4, 1-1 (FM 7.0)','DM',{passes:55,passesOk:48,tackles:5,interceptions:4,rating:7.0,x:{PossessionWon:11}},1,1],
 ['W 퇴장 (FM 5.0)','W',{...base,red:true,rating:5.0},2,1],
 ['교체 15분 아무것도 없음 (FM 6.6)','ST',{passes:5,passesOk:4,rating:6.6,x:{MatchTime:75}},0,1],
 ['FB 0-0 무실점 평범 (FM 7.0)','FB',{...base,tackles:2,interceptions:2,rating:7.0,x:{Clearances:3}},0,0],
];
for(const [t,r,p,c,s] of C){console.log(t.padEnd(44),'구',OLD.mrScore(p,r,c).s.toFixed(1),'→ 새',NEW.mrScore(p,r,c,s).s.toFixed(1));}
