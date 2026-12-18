/* Yagobi TLX / optional 2D reference • G4
 * Adapted from Yagobi_Lab_10.11.0.zip / YagobiLab/Yagobi_Lab_10110.html,
 * SHA-256 0ecdcc0b15462eb1309287bf9a28ca5532226b953bb131a44d6480e24d40c39c
 * functions calcRun, baseline, run, arenaMeasure, arenaScore and arenaSweep.
 * Only local simulated scenes. Load on request, then await YG.mods.tlsim.score(t).
 * Show the small “참고 · 2D 모의” chip with “FM 경기 결과 아님” as tooltip.
 */
(function(root) {
'use strict';
const Y = root.YG;
if (!Y) return;
Y.mods = Y.mods || {};

const note = '참고 · 2D 모의 · FM 경기 결과 아님';
const noScore = reason => ({v:null, note:note+' · '+reason});
const invalid = () => noScore('두 대형의 11명과 역할, 성향을 확인해 주세요.');
const unavailable = () => noScore('모의 계산을 실행할 수 없어요.');

// The order of each row follows G1 tiOptions; the numbers are the Lab's scene flags.
// Unrecognised FM options do not acquire a made-up value.
const teamChoices = {
 PassingDirectness:[4,3,0,2,1], Tempo:[49,48,0,47,46], TacticWidth:[53,52,0,51,50],
 AttackingTransition:[55,0,54], Patience:[9,0,17], ShotsFromDistance:[16,0,15],
 CrossingStyle:[0,10,11,12], Dribbling:[14,0,13],
 SupportingRuns:[0,26,27,25,29,30,28,[26,30],[27,29]],
 PassReception:[6,0,5], DefensiveLine:[59,58,0,57,56], DefensiveTransition:[71,0,70]
};

const playerNames='기본|짧은 패스|직접 패스|위험 감수|위험 최소화|크로스 자주|크로스 적게|후방 크로스|끝선 크로스|가까운 포스트|먼 포스트|중앙 크로스|타깃맨에게 크로스|드리블 자주|드리블 적게|측면 돌파|안으로 침투|공 지키기|슈팅 자주|슈팅 적게|창의적 플레이|조직적 플레이|전진 횟수를 늘려라|전진 횟수를 줄여라|자유 이동|넓게 위치|좁게 위치|채널 침투|위치 교환|압박 강하게|압박 약하게|강한 태클|서서 수비|밀착 마크|선수 전담 마크|위치 전담 마크|박스 중앙|박스 왼쪽|박스 오른쪽|가까운 포스트 공격|먼 포스트 공격|수비 라인 공격|박스 안으로 늦게 침투'.split('|');

function position(value) {
 const s = String(value || '').toUpperCase().replace(/[()_\s]/g, '');
 if (/^GKC?$/.test(s)) return 'GK';
 const m = /^(WB|DM|AM|ST|D|M)(L|R|C|CL|CR|LC|RC)$/.exec(s);
 if (!m) return '';
 const lane = m[2].replace('LC','CL').replace('RC','CR');
 const row = m[1]==='DM' && /^[LR]$/.test(lane) ? 'WB' : m[1];
 return row+'('+lane+')';
}
function prepare(t, tlx) {
 if (!Array.isArray(t?.slots) || t.slots.length !== 11) return null;
 const mental = tlx.mentalityOptions().findIndex(x=>x.key===t.mentality)+1;
 if (mental < 1) return null;
 const slots = t.slots.slice(), gk = slots.findIndex(p => position(p.ipPos)==='GK');
 if (gk < 0 || position(slots[gk].oopPos)!=='GK') return null;
 if (gk) slots.unshift(...slots.splice(gk,1));
 let omitted = false;
 const phases = ['ip','oop'].map((phase,k) => slots.map(p => {
  const pos = position(p[phase+'Pos']), role = tlx.roleEnglish(p[phase+'Role']);
  const pi = [];
  if (typeof tlx.roleOptions === 'function' && !tlx.roleOptions(t,p.key || p.ipPos,phase).some(r=>r.key===p[phase+'Role'])) return null;

  for (const tag of Array.isArray(p.pi) ? p.pi : []) {
   const id = playerNames.indexOf(tag);
   if (id < 1) { omitted = true; continue; }
   if ((id >= 29 && id <= 35) === Boolean(k)) pi.push(id);
  }
  return {pos,role,pi};
 }));
 for (const phase of phases) {
  if (phase.some(p=>!p || !p.pos || typeof p.role!=='string' || !p.role) ||
      new Set(phase.map(p=>p.pos)).size!==11) return null;
 }
 const team=[];
 for (const [field,flags] of Object.entries(teamChoices)) {
  const chosen=t.ti?.[field];
  if (chosen==null || chosen==='') continue;
  const ix=tlx.tiOptions(field).findIndex(v => v.key===chosen);
  if (flags[ix]==null) { omitted=true; continue; }
  if (flags[ix]) team.push(...[flags[ix]].flat());
 }
 const hints=[];
 if (Object.keys(t.ti||{}).some(f=>!Object.prototype.hasOwnProperty.call(teamChoices,f))) hints.push('모의에 쓰지 않는 팀 지침 제외');
 if (slots.some(s => s.oopGuess)) hints.push('미소유 역할 추정');
 if (omitted) hints.push('확인되지 않은 지침 제외');
 return {data:{mental,team,phases}, hints};
}

// Isolate the entire simulation. No timer, polling, game bridge or synchronous fallback.
function workerMain() {
'use strict';
let route,lane,ph,model,recover;
const coords={L:13,CL:36,C:50,CR:64,R:87},depth={GK:91,D:74,WB:57,DM:57,M:42,AM:25,ST:9};
function point(r,athletes){
 const pos=r.pos,zone=pos.split('(')[0],col=pos.split('(')[1]?.slice(0,-1)||'C';
 let x=coords[col],y=depth[zone];
 const peers=athletes.filter(q=>depth[q.pos.split('(')[0]]===y);
 if(peers.some(q=>q.pos.endsWith('(C)'))){if(col==='CL')x=31;if(col==='CR')x=69}
 return [x,y]
}
const clip=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const mix=(a,b,t)=>a+(b-a)*t,smooth=t=>t*t*(3-2*t);
const fieldPoint=(x,y)=>({x:clip(x,34,1246),y:clip(y,24,796)});
const clone=x=>structuredClone(x);
const traits={
 'Goalkeeper':[38,0,.035,0,1],'Ball-Playing Goalkeeper':[76,0,.1,0,1],'No-Nonsense Goalkeeper':[16,0,.035,0,1],
 'Centre-Back':[116,0,.10,0,1],'Advanced Centre-Back':[224,30,.16,20,1],'Ball-Playing Centre-Back':[139,6,.16,-18,1],'Wide Centre-Back':[146,-76,.09,22,1],'Overlapping Centre-Back':[274,-139,.15,50,1.3],'No-Nonsense Centre-Back':[82,0,.055,0,1],
 'Full-Back':[182,18,.05,-10,1.1],'Inside Full-Back':[95,150,.05,-36,.9],'Wing-Back':[321,-25,.04,12,1.1],'Inside Wing-Back':[204,176,.1,-34,.8],'Playmaking Wing-Back':[237,104,.18,-43,.95],'No-Nonsense Full-Back':[88,19,.05,0,1],'Advanced Wing-Back':[369,-27,.03,18,1.3],
 'Defensive Midfielder':[86,10,.12,0,1],'Central Midfielder':[136,7,.15,0,1],'Wide Midfielder':[129,-23,.1,15,1],
 'Winger':[157,-40,.04,22,1],'Inside Forward':[184,191,.02,-32,.72],'Inside Winger':[81,156,.08,39,1.12],'Wide Forward':[213,138,.02,64,1.58],'Playmaking Winger':[44,143,.14,7,.78],
 'Attacking Midfielder':[86,4,.19,22,1],'Channel Midfielder':[177,-117,.14,12,1.22],'Wide Central Midfielder':[115,-158,.22,8,1],'Deep-Lying Playmaker':[52,4,.18,0,1],
 'Ball Winning Midfielder':[98,8,.31,0,.9],'Box-To-Box Midfielder':[261,30,.16,27,1.38],'Mezzala':[162,-100,.18,24,1.2],'Segundo Volante':[236,17,.25,14,1.35],'Advanced Playmaker':[59,18,.28,0,.9],'Free Role':[64,0,.42,-64,.93],
 'Anchor':[24,25,.05,0,1],'Half Back':[-81,75,.03,0,1],'Regista':[86,18,.27,13,1],'Enganche':[8,0,.12,0,1],'Midfield Playmaker':[111,15,.21,0,1],'Box-To-Box Playmaker':[212,38,.25,-26,1],
 'Deep-Lying Forward':[-83,0,.21,0,1],'Centre Forward':[76,0,.17,0,1],'Target Forward':[18,24,.12,0,1],'Poacher':[83,22,.06,18,1.6],'Complete Forward':[47,10,.29,12,1.15],
 'Defensive Winger':[67,-12,.14,19,1],'Channel Forward':[61,-72,.28,15,1.05],'Wide Target Forward':[103,-36,.03,9,1.15],'False Nine':[-176,0,.23,0,.82],'Second Striker':[208,28,.16,12,1.49]
};
function make(t,phase){
 let a=t.data.phases[phase];
 const players=a.map((r,i)=>{let [x,y]=point(r,a);return {id:'p'+i,num:String([1,2,4,5,3,6,8,11,10,7,9][i]),name:'',team:0,...clone(r),...fieldPoint(50+(100-y)*10.85,38+x*7.44)}});
 const red=[[1194,410],[1040,111],[1040,305],[1040,515],[1040,709],[806,122],[810,310],[810,511],[806,698],[642,325],[642,501]];
 red.forEach(([x,y],i)=>players.push({id:'r'+i,num:String(i+1),name:'',team:1,x,y,role:'',pos:''}));
 players.push({id:'ball',ball:true,x:387,y:421});
 return {players,marks:[],frames:[],title:t.name,flags:[...t.data.team],phase}
}
// Local illustration engine. Parameters are authored and have no dependency on the game simulator.
const curve=(v,a,b)=>smooth(clip((v-a)/(b-a),0,1));
const bends=(s,a,b)=>Math.sin(clip((s-a)/(b-a),0,1)*Math.PI);
const playbook=()=>ph?'defend':route;
const activeDuration=()=>({side:15600,switch:17000,loss:15200,through:14800,defend:15800})[playbook()];
const homeList=players=>players.filter(p=>!p.team&&!p.ball);
const flankSign=p=>/\(L\)$/.test(p.pos)?-1:/\(R\)$/.test(p.pos)?1:0;
const sideFoot=p=>p.foot==='L'?-1:p.foot==='R'?1:0;
const personalFields=[
 ['패스 길이',[1,2]],['패스 위험도',[3,4]],['크로스 빈도',[5,6]],['크로스 위치',[7,8]],['크로스 목표',[9,10,11,12]],['드리블 빈도',[13,14]],['드리블 방향',[15,16]],['공 지키기',[17]],['슈팅 빈도',[18,19]],['창의성',[20,21]],
 ['전진',[22,23]],['위치 자유도',[24]],['공격 폭',[25,26,27]],['박스 침투 목표',[36,37,38,39,40]],['박스 진입 시점',[41,42]],
 ['압박 빈도',[29,30]],['태클',[31,32]],['대인 마크',[33]]
];
const rules27=[
{
 "GK":{"Goalkeeper":{"lock":[],"can":[1,2,3,4,13,14],"verified":true},"Ball-Playing Goalkeeper":{"lock":[3],"can":[1,2,13,14],"verified":true},"No-Nonsense Goalkeeper":{"lock":[4,14],"can":[1,2],"verified":true}},
 "D(R)":{"Full-Back":{"lock":[],"can":[1,2,3,4,7,8,9,10,11,12,13,14,15,16,18,19,22,23,25,26],"verified":true},"Wing-Back":{"lock":[22],"can":[1,2,3,4,7,8,9,10,11,12,13,14,15,16,18,19,25,26],"verified":true},"Inside Wing-Back":{"lock":[],"can":[1,2,3,4,7,8,13,14,15,16,18,19,22,23,25,26],"verified":true},"Inside Full-Back":{"lock":[],"can":[1,2,3,4,7,8,9,10,11,12,13,14,15,16,18,19,22,23,25,26],"verified":true},"Playmaking Wing-Back":{"lock":[24],"can":[1,2,3,4,7,8,9,10,11,12,13,14,15,16,18,19,22,23,25,26],"verified":true}},
 "D(L)":{"Full-Back":{"lock":[],"can":[1,2,3,4,7,8,9,10,11,12,13,14,15,16,18,19,22,23,25,26],"verified":true},"Wing-Back":{"lock":[22],"can":[1,2,3,4,7,8,9,10,11,12,13,14,15,16,18,19,25,26],"verified":true},"Inside Wing-Back":{"lock":[],"can":[1,2,3,4,7,8,13,14,15,16,18,19,22,23,25,26],"verified":true},"Inside Full-Back":{"lock":[],"can":[1,2,3,4,7,8,9,10,11,12,13,14,15,16,18,19,22,23,25,26],"verified":true},"Playmaking Wing-Back":{"lock":[24],"can":[1,2,3,4,7,8,9,10,11,12,13,14,15,16,18,19,22,23,25,26],"verified":true}},
 "D(C)":{"Centre-Back":{"lock":[23],"can":[1,2,3,4,14,18,19],"verified":true},"Advanced Centre-Back":{"lock":[23],"can":[],"verified":false},"Ball-Playing Centre-Back":{"lock":[3,23],"can":[1,13,14,18,19],"verified":true},"No-Nonsense Centre-Back":{"lock":[2,4,14,23],"can":[18,19],"verified":true}},
 "D(CL)":{"Centre-Back":{"lock":[23],"can":[1,2,3,4,14,18,19,25],"verified":true},"Advanced Centre-Back":{"lock":[23],"can":[],"verified":false},"Ball-Playing Centre-Back":{"lock":[3,23],"can":[1,13,14,18,19,25],"verified":true},"No-Nonsense Centre-Back":{"lock":[2,4,14,23],"can":[18,19,25],"verified":true},"Wide Centre-Back":{"lock":[],"can":[1,2,3,4,7,8,9,10,11,12,13,14,18,19,23,25],"verified":true},"Overlapping Centre-Back":{"lock":[22],"can":[],"verified":false}},
 "D(CR)":{"Centre-Back":{"lock":[23],"can":[1,2,3,4,14,18,19,25],"verified":true},"Advanced Centre-Back":{"lock":[23],"can":[],"verified":false},"Ball-Playing Centre-Back":{"lock":[3,23],"can":[1,13,14,18,19,25],"verified":true},"No-Nonsense Centre-Back":{"lock":[2,4,14,23],"can":[18,19,25],"verified":true},"Wide Centre-Back":{"lock":[],"can":[1,2,3,4,7,8,9,10,11,12,13,14,18,19,23,25],"verified":true},"Overlapping Centre-Back":{"lock":[22],"can":[],"verified":false}},
 "WB(R)":{"Wing-Back":{"lock":[22],"can":[1,2,3,4,7,8,9,10,11,12,13,14,15,16,18,19,25,26],"verified":true},"Advanced Wing-Back":{"lock":[22],"can":[1,2,3,4,8,9,10,11,12,13,14,15,16,18,19,25,26],"verified":true},"Inside Wing-Back":{"lock":[],"can":[],"verified":false},"Playmaking Wing-Back":{"lock":[24],"can":[],"verified":false}},
 "WB(L)":{"Wing-Back":{"lock":[22],"can":[1,2,3,4,7,8,9,10,11,12,13,14,15,16,18,19,25,26],"verified":true},"Advanced Wing-Back":{"lock":[22],"can":[1,2,3,4,8,9,10,11,12,13,14,15,16,18,19,25,26],"verified":true},"Inside Wing-Back":{"lock":[],"can":[],"verified":false},"Playmaking Wing-Back":{"lock":[24],"can":[],"verified":false}},
 "DM(C)":{"Defensive Midfielder":{"lock":[14,23],"can":[1,2,3,4,18,19],"verified":true},"Deep-Lying Playmaker":{"lock":[3,23],"can":[1,2,13,14,18,19],"verified":true},"Half Back":{"lock":[23],"can":[],"verified":false}},
 "DM(CL)":{"Defensive Midfielder":{"lock":[14,23],"can":[1,2,3,4,18,19,25],"verified":true},"Deep-Lying Playmaker":{"lock":[3,23],"can":[1,2,13,14,18,19,25],"verified":true},"Box-To-Box Midfielder":{"lock":[],"can":[1,2,3,4,13,14,18,19,22,23,24,25,27,36,37,41,42],"verified":true},"Half Back":{"lock":[],"can":[],"verified":false},"Box-To-Box Playmaker":{"lock":[42],"can":[1,2,4,13,14,18,19,22,23,27,36,37],"verified":true}},
 "DM(CR)":{"Defensive Midfielder":{"lock":[14,23],"can":[1,2,3,4,18,19,25],"verified":true},"Deep-Lying Playmaker":{"lock":[3,23],"can":[1,2,13,14,18,19,25],"verified":true},"Box-To-Box Midfielder":{"lock":[],"can":[1,2,3,4,13,14,18,19,22,23,24,25,27,36,38,41,42],"verified":true},"Half Back":{"lock":[],"can":[],"verified":false},"Box-To-Box Playmaker":{"lock":[42],"can":[1,2,4,13,14,18,19,22,23,27,36,38],"verified":true}},
 "M(R)":{"Wide Midfielder":{"lock":[],"can":[1,2,3,4,7,8,9,10,11,12,13,14,15,16,18,19,22,23,24,25,26,41,42],"verified":true},"Winger":{"lock":[],"can":[1,2,3,4,7,8,9,10,11,12,13,14,15,16,17,18,19,22,23,24,25,26,41,42],"verified":true},"Playmaking Winger":{"lock":[],"can":[],"verified":false},"Inside Winger":{"lock":[],"can":[],"verified":false}},
 "M(L)":{"Wide Midfielder":{"lock":[],"can":[1,2,3,4,7,8,9,10,11,12,13,14,15,16,18,19,22,23,24,25,26,41,42],"verified":true},"Winger":{"lock":[],"can":[1,2,3,4,7,8,9,10,11,12,13,14,15,16,17,18,19,22,23,24,25,26,41,42],"verified":true},"Playmaking Winger":{"lock":[],"can":[],"verified":false},"Inside Winger":{"lock":[],"can":[],"verified":false}},
 "M(C)":{"Central Midfielder":{"lock":[],"can":[],"verified":false},"Attacking Midfielder":{"lock":[],"can":[],"verified":false},"Advanced Playmaker":{"lock":[],"can":[],"verified":false},"Channel Midfielder":{"lock":[27],"can":[],"verified":false},"Midfield Playmaker":{"lock":[],"can":[],"verified":false}},
 "M(CL)":{"Central Midfielder":{"lock":[],"can":[1,2,3,4,9,10,11,12,13,14,15,18,19,22,23,24,25,27],"verified":true},"Attacking Midfielder":{"lock":[],"can":[1,2,3,4,9,10,11,12,13,14,15,18,19,22,23,24,25,27,36,37,41,42],"verified":true},"Advanced Playmaker":{"lock":[3,42],"can":[1,2,9,10,11,12,13,14,15,18,19,22,23,24,25,36,37],"verified":true},"Wide Central Midfielder":{"lock":[25],"can":[1,2,3,4,9,10,11,12,13,14,15,18,19,22,23,24],"verified":true},"Channel Midfielder":{"lock":[27],"can":[1,2,3,4,9,10,11,12,13,14,15,18,19,22,23,24,41,42],"verified":true},"Midfield Playmaker":{"lock":[3],"can":[1,2,9,10,11,12,13,14,15,18,19,22,23,24,25],"verified":true}},
 "M(CR)":{"Central Midfielder":{"lock":[],"can":[1,2,3,4,9,10,11,12,13,14,15,18,19,22,23,24,25,27],"verified":true},"Attacking Midfielder":{"lock":[],"can":[1,2,3,4,9,10,11,12,13,14,15,18,19,22,23,24,25,27,36,38,41,42],"verified":true},"Advanced Playmaker":{"lock":[3,42],"can":[1,2,9,10,11,12,13,14,15,18,19,22,23,24,25,36,38],"verified":true},"Wide Central Midfielder":{"lock":[25],"can":[1,2,3,4,9,10,11,12,13,14,15,18,19,22,23,24],"verified":true},"Channel Midfielder":{"lock":[27],"can":[1,2,3,4,9,10,11,12,13,14,15,18,19,22,23,24,38,41,42],"verified":true},"Midfield Playmaker":{"lock":[3],"can":[1,2,9,10,11,12,13,14,15,18,19,22,23,24,25],"verified":true}},
 "AM(R)":{"Winger":{"lock":[],"can":[1,2,3,4,7,8,9,10,11,12,13,14,15,16,17,18,19,22,23,24,25,26,41,42],"verified":true},"Inside Forward":{"lock":[22,41],"can":[1,2,3,4,7,8,9,10,11,12,13,14,15,16,17,18,19,24,25,26,36,38],"verified":true},"Playmaking Winger":{"lock":[3,24,26,42],"can":[],"verified":false},"Wide Forward":{"lock":[1,22,41],"can":[3,4,7,8,13,14,15,16,17,18,19,24,25,26],"verified":true},"Inside Winger":{"lock":[],"can":[1,2,3,4,7,8,9,10,11,12,13,14,15,16,17,18,19,22,23,24,25,26,36,38,41,42],"verified":true}},
 "AM(L)":{"Winger":{"lock":[],"can":[1,2,3,4,7,8,9,10,11,12,13,14,15,16,17,18,19,22,23,24,25,26,41,42],"verified":true},"Inside Forward":{"lock":[22,41],"can":[1,2,3,4,7,8,9,10,11,12,13,14,15,16,17,18,19,24,25,26,36,37],"verified":true},"Playmaking Winger":{"lock":[3,24,26,42],"can":[],"verified":false},"Wide Forward":{"lock":[1,22,41],"can":[3,4,7,8,13,14,15,16,17,18,19,24,25,26],"verified":true},"Inside Winger":{"lock":[],"can":[1,2,3,4,7,8,9,10,11,12,13,14,15,16,17,18,19,22,23,24,25,26,36,37,41,42],"verified":true}},
 "AM(C)":{"Attacking Midfielder":{"lock":[],"can":[1,2,3,4,9,10,11,12,13,14,17,18,19,22,23,24,27,36,37,38,39,40,41,42],"verified":true},"Advanced Playmaker":{"lock":[3,42],"can":[1,2,9,10,11,12,13,14,17,18,19,22,23,24,27,36,37,38,39,40],"verified":true},"Free Role":{"lock":[3,13,24],"can":[1,2,9,10,11,12,17,18,19,22,27,36,37,38,39,40,41,42],"verified":true},"Second Striker":{"lock":[22,41],"can":[1,2,3,4,9,10,11,12,13,14,17,18,19,24,27,36,37,38,39,40],"verified":true},"Channel Midfielder":{"lock":[27],"can":[1,2,3,4,9,10,11,12,13,14,17,18,19,22,23,24,36,37,38,39,40,41,42],"verified":true}},
 "AM(CL)":{"Attacking Midfielder":{"lock":[],"can":[1,2,3,4,9,10,11,12,13,14,15,17,18,19,22,23,24,25,27,36,37,41,42],"verified":true},"Advanced Playmaker":{"lock":[3,42],"can":[1,2,9,10,11,12,13,14,15,17,18,19,22,23,24,25,27,36,37],"verified":true},"Free Role":{"lock":[3,13,24],"can":[],"verified":false},"Second Striker":{"lock":[22,41],"can":[],"verified":false},"Channel Midfielder":{"lock":[27],"can":[1,2,3,4,9,10,11,12,13,14,15,17,18,19,22,23,24,36,37,41,42],"verified":true}},
 "AM(CR)":{"Attacking Midfielder":{"lock":[],"can":[1,2,3,4,9,10,11,12,13,14,15,17,18,19,22,23,24,25,27,36,38,41,42],"verified":true},"Advanced Playmaker":{"lock":[3,42],"can":[1,2,9,10,11,12,13,14,15,17,18,19,22,23,24,25,27,36,38],"verified":true},"Free Role":{"lock":[3,13,24],"can":[],"verified":false},"Second Striker":{"lock":[22,41],"can":[],"verified":false},"Channel Midfielder":{"lock":[27],"can":[1,2,3,4,9,10,11,12,13,14,15,17,18,19,22,23,24,36,38,41,42],"verified":true}},
 "ST(C)":{"Deep-Lying Forward":{"lock":[17],"can":[1,2,3,4,13,14,18,19,23,24,27,36,37,38,39,40,41,42],"verified":true},"Centre Forward":{"lock":[],"can":[1,2,3,4,13,14,17,18,19,23,24,27,36,37,38,39,40,41,42],"verified":true},"Target Forward":{"lock":[17],"can":[1,2,3,4,13,14,18,19,23,24,27,36,37,38,39,40,41,42],"verified":true},"Poacher":{"lock":[],"can":[],"verified":false},"Channel Forward":{"lock":[27,41],"can":[1,2,3,4,13,14,18,19,22,23,24,36,37,38,39,40],"verified":true},"False Nine":{"lock":[],"can":[],"verified":false}},
 "ST(CL)":{"Deep-Lying Forward":{"lock":[17],"can":[1,2,3,4,13,14,15,18,19,23,24,25,27,36,37,41,42],"verified":true},"Centre Forward":{"lock":[],"can":[1,2,3,4,13,14,15,17,18,19,23,24,25,27,36,37,41,42],"verified":true},"Target Forward":{"lock":[17],"can":[1,2,3,4,13,14,15,18,19,23,24,25,27,36,37,41,42],"verified":true},"Poacher":{"lock":[41],"can":[1,2,3,4,13,14,15,17,18,19,23,25,27,36,37],"verified":true},"Channel Forward":{"lock":[27,41],"can":[1,2,3,4,13,14,15,18,19,22,23,24,36,37],"verified":true},"False Nine":{"lock":[],"can":[],"verified":false}},
 "ST(CR)":{"Deep-Lying Forward":{"lock":[17],"can":[1,2,3,4,13,14,15,18,19,23,24,25,27,36,38,41,42],"verified":true},"Centre Forward":{"lock":[],"can":[1,2,3,4,13,14,15,17,18,19,23,24,25,27,36,38,41,42],"verified":true},"Target Forward":{"lock":[17],"can":[1,2,3,4,13,14,15,18,19,23,24,25,27,36,38,41,42],"verified":true},"Poacher":{"lock":[41],"can":[1,2,3,4,13,14,15,17,18,19,23,25,27,36,38],"verified":true},"Channel Forward":{"lock":[27,41],"can":[1,2,3,4,13,14,15,18,19,22,23,24,36,38],"verified":true},"False Nine":{"lock":[],"can":[],"verified":false}}
},
{
 "GK":{"Goalkeeper":{"lock":[],"can":[31,32],"verified":true},"Sweeper Keeper":{"lock":[],"can":[31,32],"verified":true},"Line-Holding Goalkeeper":{"lock":[],"can":[31,32],"verified":true}},
 "D(R)":{"Full-Back":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Pressing Full-Back":{"lock":[29],"can":[31,32,33],"verified":true},"Holding Full-Back":{"lock":[30],"can":[31,32,33],"verified":true}},
 "D(L)":{"Full-Back":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Pressing Full-Back":{"lock":[29],"can":[31,32,33],"verified":true},"Holding Full-Back":{"lock":[30],"can":[31,32,33],"verified":true}},
 "D(C)":{"Centre-Back":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Stopping Centre-Back":{"lock":[],"can":[],"verified":false},"Covering Centre-Back":{"lock":[30],"can":[31,32,33],"verified":true}},
 "D(CL)":{"Centre-Back":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Stopping Centre-Back":{"lock":[29],"can":[31,32,33],"verified":true},"Covering Centre-Back":{"lock":[30],"can":[31,32,33],"verified":true},"Wide Centre-Back":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Stopping Wide Centre-Back":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Covering Wide Centre-Back":{"lock":[],"can":[],"verified":false}},
 "D(CR)":{"Centre-Back":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Stopping Centre-Back":{"lock":[29],"can":[31,32,33],"verified":true},"Covering Centre-Back":{"lock":[30],"can":[31,32,33],"verified":true},"Wide Centre-Back":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Stopping Wide Centre-Back":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Covering Wide Centre-Back":{"lock":[],"can":[],"verified":false}},
 "WB(R)":{"Wing-Back":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Pressing Wing-Back":{"lock":[29],"can":[31,32,33],"verified":true},"Holding Wing-Back":{"lock":[30],"can":[31,32,33],"verified":true}},
 "WB(L)":{"Wing-Back":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Pressing Wing-Back":{"lock":[29],"can":[31,32,33],"verified":true},"Holding Wing-Back":{"lock":[30],"can":[31,32,33],"verified":true}},
 "DM(C)":{"Defensive Midfielder":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Dropping Defensive Midfielder":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Pressing Defensive Midfielder":{"lock":[],"can":[],"verified":false},"Screening Defensive Midfielder":{"lock":[30],"can":[31,32,33],"verified":true}},
 "DM(CL)":{"Defensive Midfielder":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Dropping Defensive Midfielder":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Pressing Defensive Midfielder":{"lock":[29],"can":[31,32,33],"verified":true},"Screening Defensive Midfielder":{"lock":[30],"can":[31,32,33],"verified":true},"Wide Covering Defensive Midfielder":{"lock":[],"can":[29,30,31,32,33],"verified":true}},
 "DM(CR)":{"Defensive Midfielder":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Dropping Defensive Midfielder":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Pressing Defensive Midfielder":{"lock":[29],"can":[31,32,33],"verified":true},"Screening Defensive Midfielder":{"lock":[30],"can":[31,32,33],"verified":true},"Wide Covering Defensive Midfielder":{"lock":[],"can":[29,30,31,32,33],"verified":true}},
 "M(R)":{"Wide Midfielder":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Tracking Wide Midfielder":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Wide Outlet Wide Midfielder":{"lock":[],"can":[29,30,31,32,33],"verified":true}},
 "M(L)":{"Wide Midfielder":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Tracking Wide Midfielder":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Wide Outlet Wide Midfielder":{"lock":[],"can":[29,30,31,32,33],"verified":true}},
 "M(C)":{"Central Midfielder":{"lock":[],"can":[],"verified":false},"Pressing Central Midfielder":{"lock":[29],"can":[],"verified":false},"Screening Central Midfielder":{"lock":[],"can":[],"verified":false}},
 "M(CL)":{"Central Midfielder":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Pressing Central Midfielder":{"lock":[29],"can":[31,32,33],"verified":true},"Screening Central Midfielder":{"lock":[30],"can":[31,32,33],"verified":true},"Wide Covering Central Midfielder":{"lock":[],"can":[29,30,31,32,33],"verified":true}},
 "M(CR)":{"Central Midfielder":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Pressing Central Midfielder":{"lock":[29],"can":[31,32,33],"verified":true},"Screening Central Midfielder":{"lock":[30],"can":[31,32,33],"verified":true},"Wide Covering Central Midfielder":{"lock":[],"can":[29,30,31,32,33],"verified":true}},
 "AM(R)":{"Winger":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Tracking Winger":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Inside Outlet Winger":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Wide Outlet Winger":{"lock":[],"can":[29,30,31,32,33],"verified":true}},
 "AM(L)":{"Winger":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Tracking Winger":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Inside Outlet Winger":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Wide Outlet Winger":{"lock":[],"can":[29,30,31,32,33],"verified":true}},
 "AM(C)":{"Attacking Midfielder":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Tracking Attacking Midfielder":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Central Outlet Attacking Midfielder":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Splitting Outlet Attacking Midfielder":{"lock":[],"can":[],"verified":false}},
 "AM(CL)":{"Attacking Midfielder":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Tracking Attacking Midfielder":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Central Outlet Attacking Midfielder":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Splitting Outlet Attacking Midfielder":{"lock":[],"can":[29,30,31,32,33],"verified":true}},
 "AM(CR)":{"Attacking Midfielder":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Tracking Attacking Midfielder":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Central Outlet Attacking Midfielder":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Splitting Outlet Attacking Midfielder":{"lock":[],"can":[29,30,31,32,33],"verified":true}},
 "ST(C)":{"Centre Forward":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Tracking Centre Forward":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Central Outlet Centre Forward":{"lock":[],"can":[29,30,31,32,33],"verified":true}},
 "ST(CL)":{"Centre Forward":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Tracking Centre Forward":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Central Outlet Centre Forward":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Splitting Outlet Centre Forward":{"lock":[],"can":[29,30,31,32,33],"verified":true}},
 "ST(CR)":{"Centre Forward":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Tracking Centre Forward":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Central Outlet Centre Forward":{"lock":[],"can":[29,30,31,32,33],"verified":true},"Splitting Outlet Centre Forward":{"lock":[],"can":[29,30,31,32,33],"verified":true}}
}
];
function policyForPlayer(player,k,strict=false){
 const profile=(rules27[k][player.pos][player.role]||{lock:[],can:[],verified:false}),fixed=profile.lock;
 const stored=[],removed=[];
 for(const v of player.pi||[]){
  const group=personalFields.find(g=>g[1].includes(v));
  if([34,35].includes(v)){removed.push(v);continue}
  if(fixed.includes(v))continue;
  if(group?.[1].some(i=>fixed.includes(i))||((profile.verified||strict)&&!profile.can.includes(v))){removed.push(v);continue}
  if(!group){if(!strict)stored.push(v);continue}
  const i=stored.findIndex(id=>group[1].includes(id));if(i>=0)removed.push(...stored.splice(i,1));
  stored.push(v)
 }
 const unique=items=>[...new Set(items)].sort((a,b)=>a-b);
 return {profile,stored:unique(stored),fixed,removed,effective:unique([...stored,...fixed])}
}
function effectivePlayer(p,k){
 if(p.team||p.ball)return p;
 let {profile,fixed,effective}=policyForPlayer(p,k);
 const timing=({early:41,late:42})[p.timing],finish=({middle:36,left:37,right:38,near:39,far:40})[p.finish];
 return {...p,pi:effective,timing:profile.can.includes(timing)?p.timing:undefined,finish:profile.can.includes(finish)?p.finish:undefined}
}
function playerPress(p){return /Pressing|Stopping/.test(p.role)||p.pi?.includes(29)}
function finishOf(p){
 if(p.finish)return p.finish;
 let pi=p.pi||[];
 return pi.includes(39)?'near':pi.includes(40)?'far':pi.includes(36)?'middle':pi.includes(37)?'left':pi.includes(38)?'right':'auto'
}
function calcRun(players,ph,route,lane,flags){
 if(ph)route='defend';
 players=players.map(a=>effectivePlayer(a,ph));
 // All positions use a 1200 by 768 pitch starting at (40,26). Speeds are in virtual m/s.
 const duration=activeDuration()/1000, N=Math.ceil(duration*20),dt=duration/N;
 const frameSeq=[],summary={},own=players.filter(p=>!p.team&&!p.ball),foes=players.filter(p=>p.team);
 const flank=lane||1, swing=route==='switch',loss=route==='loss',central=lane===0||route==='through';
 const counter=recover==='press'||recover==='auto'&&flags.includes(70);
 const neutral=recover==='auto'&&!flags.includes(71)&&!flags.includes(70);
 const flag=n=>flags.includes(n);
 const width=flag(50)?34:flag(51)?19:flag(52)?-18:flag(53)?-32:0;
 const tempo=flag(46)?.055:flag(47)?.028:flag(48)?-.025:flag(49)?-.044:0;
 const distance=(a,x,y)=>Math.hypot(a.x-x,a.y-y);
 const at=(list,x,y,avoid=[])=>list.filter(p=>!avoid.includes(p.id)).sort((a,b)=>distance(a,x,y)-distance(b,x,y))[0]?.id;
 const fw=at(own,1080,410),wing=at(own,875,410+flank*274,[fw]),back=at(own,365,410+flank*282,[wing,fw]),
 weak=at(own,870,410-flank*274,[wing,fw,back]),pivot=at(own,516,410+flank*79,[wing,fw,back,weak]),cb=at(own,345,410+flank*80,[wing,fw,back,weak,pivot]),
 ten=at(own,796,408,[wing,fw,back,weak,pivot,cb]),oppCB=at(foes,1030,410+flank*92),oppMid=at(foes,810,410+flank*125),oppWide=at(foes,840,410+flank*292),oppST=at(foes,640,410+flank*70);
 const backRole=own.find(p=>p.id===back)?.role||'';
 const overlap=/Wing-Back/.test(backRole)&&!/Inside/.test(backRole)||flag(25)||flag(flank===1?27:26);
 const kick=central?ten:overlap?back:wing;
 let sequence=ph?[[0,oppCB],[.24,oppMid],[.43,oppWide],[.68,oppST],[.89,oppMid]]:
 loss?[[0,cb],[.19,pivot],[.37,wing],[.46,oppMid],[.69,oppWide],[.88,oppST]]:
 swing?[[0,weak],[.21,ten],[.365,pivot],[.58,wing],[.79,kick],[.94,fw]]:
 central?[[0,cb],[.225,pivot],[.42,ten],[.63,wing],[.81,fw]]:
 [[0,cb],[.2,pivot],[.38,wing],[.64,kick],[.88,ten]];
 sequence=sequence.filter(([time,id],i,a)=>id&&(!i||id!==a[i-1][1]));
 const ballObj=players.find(p=>p.ball)||{id:'ball',ball:true};
 const spacing=new Map();
 const actors=players.filter(p=>!p.ball).map((p,i)=>{
  const a={...p,x:p.x-(p.team?0:p.pos==='GK'?50:94),y:p.y,vx:0,vy:0,od:0};
  if(p.team&&p.id!=='r0')a.x-=ph?0:85;
  spacing.set(a.id,a);summary[p.id]=[0,0];return a
 });
 const target=(p,t)=>{
  const r=p.role||'',pi=p.pi||[],id=p.id,sgn=Math.sign(p.y-410)||flank,keeper=p.pos==='GK',zone=(p.pos||'').split('(')[0];
  const direction=flank*(swing?2*curve(t,.22,.56)-1:1),strong=sgn*direction;
  const rise=curve(t,.06,.84),forward=curve(t,.28,.9),release=curve(t,.5,.94);
  const lose=loss?curve(t,.455,.72):0;
  const lateral=(central?.26:1)*direction*(1-.78*curve(t,.78,.98));
  if(p.team){
   if(id==='r0')return {x:1158+rise*43,y:410+24*lateral};
   const block=(p.x>=990?1:p.x>730?.78:.48),sx=p.x-85;
   let x=sx+rise*(117+block*34),y=p.y+58*lateral-(p.y-410)*.13*rise;
   return {x,y}
  }
  const [dx,inside,pull,bow,power]=traits[r]||[111,10,.13,10,1];
  const stage=curve(t+tempo,.045,.82);
  const control=pi.includes(23)?.46:1;
  let x=p.x-94+(dx+74)*Math.pow(stage,power)*control;
  let y=p.y+(-sgn*inside+pull*(410-p.y)+sgn*width*.6)*stage + lateral*190*pull + sgn*bow*bends(t,.12,.81);
  if(keeper)return {x:100+rise*(/Ball-Playing/.test(r)?94:/No-Nonsense/.test(r)?32:55)-lose*40,y:410+33*lateral};
  if(id===back&&overlap&&!/Inside/.test(r)){
   x+=126*curve(t,.22,.61)+162*curve(t,.54,.88);
   y=mix(y,410+sgn*(309+width*.35),curve(t,.18,.55))
  }
  if(/Inside Wing-Back|Inside Full-Back/.test(r)){
   y=mix(p.y,410+sgn*(r==='Inside Full-Back'?99:71),curve(t,.13,.62));
   x=p.x-94+curve(t,.09,.74)*(r==='Inside Full-Back'?170:284)
  }
  if(!/Inside/.test(r)&&/Wing-Back/.test(r)&&strong<0)x-=52*rise;
  if(/Channel Midfielder/.test(r))y+=sgn*45*curve(t,.25,.74);
  if(/Channel Forward/.test(r))y=410+flank*(158*curve(t,.13,.54)-78*release);
  if(/Free Role/.test(r))y+=flank*64*Math.sin(t*7.3);
  if(/False Nine|Deep-Lying Forward/.test(r))x-=52*bends(t,.12,.63);
  if(/Forward|Striker|Poacher/.test(r)&&zone==='ST')x-=68*bends(t,.28,.61);
  if(id===wing&&overlap)y-=sgn*45*curve(t,.3,.64);
  if(id===wing){
   const dribble=pi.includes(13)?1:pi.includes(14)?-1:flag(13)?.6:flag(14)?-.6:0;
   x+=dribble*46*bends(t,.3,.85);y+=sgn*dribble*16*bends(t,.28,.55)
  }


  if(pi.includes(18)&&/Forward|Striker/.test(r))y-=sgn*30*bends(t,.4,.83);
  if(pi.includes(3)&&/Playmaker/.test(r))x+=24*rise;
  if(id===kick&&!central)x=Math.max(x,670+442*curve(t,.45,.82))+(pi.includes(8)?28:pi.includes(7)?-70:0)*rise;
  if(pi.includes(22))x+=rise*55;
  if(pi.includes(15))y+=sgn*52*rise;
  if(pi.includes(17))x-=49*bends(t,.28,.72);
  if(flankSign(p)&&sideFoot(p)){
   const bias=flankSign(p)*sideFoot(p),w=curve(t,.21,.55)*(1-.76*curve(t,.71,.96));
   y+=sgn*bias*w*(pi.includes(15)||pi.includes(16)?21:id===wing?68:38);
   x+=bias*w*(id===wing?24:12)
  }
  if(id===back&&(flag(28)||flag(flank===1?30:29))){x+=124*rise;y=mix(y,410+sgn*115,stage)}
  if(zone!=='D'){x+=((model?.plan?.mental??4)-4)*9*stage;if(flag(54))x+=32*stage;if(flag(55))x-=35*stage}
  if(flag(5)&&/Forward|Striker/.test(r))x+=27*bends(t,.22,.77);
  if(flag(6))x-=17*bends(t,.19,.7);
  if(pi.includes(25))y+=sgn*45*rise;
  if(pi.includes(26)||pi.includes(16))y-=sgn*60*rise;
  if(pi.includes(27))y+=sgn*39*rise;
  if(pi.includes(24))y+=40*Math.sin(t*Math.PI*2.7)*stage;
  const boxRun=pi.includes(41)||pi.includes(42)||p.timing==='late'||p.timing==='early'||finishOf(p)!=='auto'||!pi.includes(23)&&(/Forward|Striker|Poacher|Attacking Midfielder|Free Role|Box-To-Box/.test(r)||id===weak&&/Winger/.test(r));
  if(!loss&&boxRun&&id!==kick){
   const late=p.timing==='late'||!p.timing&&!pi.includes(41)&&(/Box-To-Box|Free Role/.test(r)||pi.includes(42));
   const early=p.timing==='early'||!p.timing&&pi.includes(41);
   let fin=finishOf(p);
   if(fin==='auto')fin=id===fw?'near':id===weak?'far':id===wing?'middle':'edge';
   const dy=({left:-130,right:130,near:flank*69,far:-flank*96,middle:0,edge:flank*15})[fin]??0;
   // A running player's reaction and lateral choice remain conditional on the incident.
   const read=(clip(+(p.anticipate||12),1,20)-12)/10;
   const off=(clip(+(p.offball||12),1,20)-12)/10;
   const f=curve(t+tempo+read*.042,late?.716:early?.43:id===weak?.53:.59,late?.975:early?.78:.91);
   let finalX=fin==='edge'?999:early?1172:fin==='middle'?1085:1140;
   if(/Inside Forward/.test(r))finalX+=28;
   if(r==='Channel Forward')y+=flank*33*bends(t,.48,.735);
   let aimY=410+dy;
   const options=[0,36,-36,69,-69].map(n=>aimY+n);
   const score=yy=>{
    let room=132;
    for(const q of spacing.values())if(q.id!==id&&!q.ball&&q.id!=='r0')room=Math.min(room,Math.hypot(q.x-finalX,q.y-yy)*(q.team?1:1.18));
    return room-Math.abs(yy-aimY)*.3
   };
   let best=aimY,high=score(aimY);
   if(f>0)for(const candidate of options.slice(1)){const scoreHere=score(candidate);if(scoreHere>high){high=scoreHere;best=candidate}}
   aimY=mix(aimY,best,clip(.38+off*.4,.06,.78)*(finishOf(p)==='auto'?1:.26));
   x=mix(x,finalX,f);y=mix(y,aimY,f);
  }
  return {x,y}
 };
 let ball={x:328,y:418},lastCarrier='';
 function getBall(t){
  let j=0;while(j<sequence.length-1&&sequence[j+1][0]<=t)j++;
  const from=spacing.get(sequence[j][1]),next=sequence[j+1],to=next&&spacing.get(next[1]);
  let lead=from.team?-32:32,foot={x:from.x+lead,y:from.y+13*flank};
  let air=0;
  if(to){
   let passTime=clip(distance(from,to.x,to.y)/(duration*265),.043,(next[0]-sequence[j][0])*.84);
   let q=clip(1-(next[0]-t)/passTime,0,1);
   if(q>0){
    const bend=Math.sin(q*Math.PI),travel=q*(1.18-.18*q);
    foot.x=mix(foot.x,to.x+(to.team?-32:32),travel);
    foot.y=mix(foot.y,to.y+13*flank,travel)+bend*flank*(swing?27:9);
    air=bend*(from.id===kick?(flag(12)?.08:flag(10)?1:flag(11)?.56:.37):swing?1:.28)
   }
  }
  lastCarrier=from.id;
  return {...ballObj,...fieldPoint(foot.x,foot.y),air}
 }
 for(let step=0;step<=N;step++){
  const u=step/N;
  ball=getBall(u);
  const attacking=!ph&&(!loss||u<.46);
  const pressInfo=a=>a;
  const pressCost=a=>dist(a,ball)-(playerPress(pressInfo(a))?55:0)+(pressInfo(a).pi?.includes(30)?50:0);
  const pressers=actors.filter(a=>!!a.team===attacking&&a.id!=='r0'&&a.pos!=='GK'&&!/Outlet/.test(pressInfo(a).role))
     .sort((a,b)=>pressCost(a)-pressCost(b));
  const selectedPress=attacking?1:loss?(counter&&u<.72?3:neutral&&u<.59?1:0):(flag(61)?3:flag(63)?1:2);
  const next=[];
  for(const a of actors){
   const p=players.find(p=>p.id===a.id),aim=target(p,u);
   let index=pressers.indexOf(a),tx=aim.x,ty=aim.y;
   if(index>=0&&index<selectedPress){
    const weight=(attacking?.56:loss?.94:flag(65)?.94:flag(66)?.79:flag(67)?.54:flag(68)?.37:.67)*(index===0?1:.73);
    const gap=attacking?66:index===0?(flag(72)||pressInfo(a).pi?.includes(31)?32:flag(73)||pressInfo(a).pi?.includes(32)?57:44):87;
    tx=mix(tx,ball.x+(attacking?1:-1)*gap,weight);
    ty=mix(ty,ball.y+(index===0?0:index===1?71:-71),weight)
   }
   if(a.team&&attacking&&a.id!=='r0'){
    const threat=actors.filter(x=>!x.team).sort((x,y)=>dist(x,a)-dist(y,a))[0];
    if(threat&&dist(a,threat)<174&&dist(a,ball)<431&&index>0){
     tx=mix(tx,threat.x+60,.35);ty=mix(ty,threat.y,.37)
    }
   }
   let sepX=0,sepY=0;
   for(const b of actors)if(a!==b){
    let dx=a.x-b.x,dy=a.y-b.y,d=Math.hypot(dx,dy)||.05;
    const gap=a.team===b.team?93:72;
    if(d<gap){
     const mag=(gap-d)*1.65/(d||1);
     sepX+=dx*mag;sepY+=dy*mag
    }
   }
   tx=clip(tx,78,1202);ty=clip(ty,70,743);
   const speed=(a.pace||15)*.175+5.5,accel=2.4+(a.burst||14)*.124;
   const tired=(a.energy==='low'?.74:a.energy==='mid'?.88:1)*(1-.10*clip(a.od/86,0,1));
   const cap=speed*11.38*tired,acc=accel*11.38*tired;
   const dx=tx-a.x,dy=ty-a.y,d=Math.hypot(dx,dy)||1;
   const desired=Math.min(cap,d*1.38,Math.sqrt(2*acc*d));
   let vx=dx/d*desired+sepX*1.95,vy=dy/d*desired+sepY*1.95;
   const norm=Math.max(1,Math.hypot(vx,vy)/cap);vx/=norm;vy/=norm;
   const change=Math.hypot(vx-a.vx,vy-a.vy)||1;
   const v=clip(acc*dt*(vx*a.vx+vy*a.vy<0?1.38:1)/change,0,1);
   next.push([a,mix(a.vx,vx,v),mix(a.vy,vy,v)])
  }
  frameSeq.push({players:actors.slice(0,11).map(({x,y})=>({x,y}))});
  for(const [a,vx,vy] of next){
   a.vx=vx;a.vy=vy;a.x=clip(a.x+vx*dt,66,1214);a.y=clip(a.y+vy*dt,55,759);
   a.od+=Math.hypot(vx,vy)*dt/11.38;
  }
 }
 return {frames:frameSeq,summary,times:[0,...sequence.slice(1,5).map(q=>q[0])]}
}
const R=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),D=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const pin=(x,y)=>({x:R(x,0.6,104.4),y:R(y,.6,67.4)});
const metre=p=>pin((p.x-40)*.0875,(p.y-26)*68/768);
const coord=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
const avg=a=>a.reduce((s,n)=>s+n,0)/(a.length||1),sum=a=>a.reduce((s,n)=>s+n,0),fmt=x=>x.toFixed(1);
const rank=(a,fun)=>a.map((p,i)=>({p,i,v:fun(p,i)})).sort((a,b)=>b.v-a.v);
const aKeys=['pace','burst','anticipate','offball','decision','vision','pass','dribble','finishSkill','stamina','agility','firstTouch','composure','marking','tackling'];
const oppNames=['4-4-2  두 줄 수비','5-4-1  낮은 블록','4-2-3-1  전방 압박','4-3-3  중원 압박','4-4-2  대인 압박','4-2-3-1  집중 견제'];
const layouts=[[[90,4],[76,4],[62,2]],[[95,5],[84,4],[66,1]],[[80,4],[66,2],[52,3],[39,1]],[[86,4],[70,3],[53,3]],[[88,4],[73,4],[57,2]],[[88,4],[73,2],[63,3],[47,1]]];
function random(seed){let x=seed|0;return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/4294967296}}
function oppSet(n){
 const out=[{x:102,y:34}];
 for(const [x,count] of layouts[n])for(let j=0;j<count;j++)out.push({x,y:count===1?34:34+(j/(count-1)-.5)*(count===2?20:count===3?38:51)});
 return out
}
function lineInfo(a,b,foes,speed=17){
 const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy);
 let slack=9,who=-1,hit=.5,space=50;
 for(let i=0;i<foes.length;i++){
  const q=foes[i],t=R(((q.x-a.x)*dx+(q.y-a.y)*dy)/(len*len||1),.08,1);
  const gap=Math.hypot(q.x-a.x-dx*t,q.y-a.y-dy*t);
  const travel=Math.max(0,gap-.9);
  const time=(travel<4?(Math.sqrt(4+9*travel)-2)/4.5:.96+(travel-4)/6.7)+.16-len*t/speed;
  if(time<slack){slack=time;who=i;hit=t;space=gap}
 }
 return {slack,who,hit,space,len,risk:R((.33-slack)*1.12),grade:slack<-.15?2:slack<.28?1:0}
}
const fact=(p,id)=>p.pi?.includes(id);
// A legal plan and its original two-phase identities stay together, including asymmetric shapes.
function baseline(s){
 const {data:d,cfg:c,atts:at}=s,scene=['side','side','through','switch','through','side','side','side'][c.scene],dir=c.scene===1||c.scene===7?-1:c.scene===2?0:1;
 const m=make({data:d,name:'분석'},0),old=[route,lane,ph,model,recover];
 const opp=oppSet(c.opp);
 homeList(m.players).forEach((p,i)=>{for(const k of ['foot','pace','burst','offball','anticipate'])if(at[i][k])p[k]=at[i][k]});
 m.players.filter(p=>p.team).forEach((p,i)=>{p.x=40+opp[i].x/.0875;p.y=26+opp[i].y*768/68});
 let result;
 try{
  [route,lane,ph,model,recover]=[scene,dir,0,{...m,plan:d,baseData:d},'auto'];
  result=calcRun(m.players,0,scene,dir,d.team)
 }finally{[route,lane,ph,model,recover]=old}
 return result.frames
}
function makeChoices(ps,os,id,s,players,rng,last,dribbles){
 const a=ps[id],att=s.atts[id],role=players[id],flag=z=>s.data.team.includes(z),pi=z=>fact(role,z);
 const pressure=Math.min(...os.map(q=>D(a,q))),goal={x:105,y:34},g=D(a,goal),angle=1-Math.abs(a.y-34)/38;
 const risk=(pi(3)?1:pi(4)?-1:0)+(att.trait==='through'?.45:0);
 const wing=/Wing|Wide/.test(role.role),isF=/Forward|Striker|Poacher/.test(role.role);
 const noise=()=> (rng()-.5)*(9-(att.decision-10)*.54);
 const options=[],offside=os.map(q=>q.x).sort((a,b)=>b-a)[1];
 for(let j=0;j<11;j++){
  if(j===id)continue;
  const p=ps[j],dx=p.x-a.x,len=D(a,p),tag=players[j],width=Math.abs(p.y-a.y);
  if(len>51+att.vision*.72||len<2||p.x>Math.max(a.x,offside,52.5)+.1)continue;
  const lead=dx>1&&p.x<96&&(flag(5)||risk>0)&&!flag(6)?R(1.7+risk*1.9+(s.atts[j].offball-10)*.14,.5,5.4):0;
  const to=pin(p.x+lead,p.y+(p.y>34?-1:1)*lead*.36);
  const cross=Math.abs(a.y-34)>15&&a.x>78&&p.x>83&&Math.abs(p.y-34)<16;
  const speed=(cross?21:15.7)+att.pass*.19;
  const li=lineInfo(a,to,os,speed);
  const space=Math.min(...os.map(q=>D(q,p)));
  const isBox=p.x>88.5&&Math.abs(p.y-34)<20.16;
  let score=32+R(dx,-18,23)*(.55+.36*risk)+R(space,0,10)*1.35-(li.risk*(28-risk*9))-(len>24?(len-24)*(.52-(att.vision-11)*.029):0)
   +(lead?risk*5+2:0)+(dx>5&&risk<0?risk*11:0)+(j===last?-12:0)+(isBox?9:0)+(p.x>85&&/Forward|Striker|Poacher/.test(tag.role)?5:0)
   +(cross?(pi(5)?11:pi(6)?-9:4)+(flag(10)?2:flag(12)?3:0):0)+(width>26&&s.cfg.scene===3?9:0)
   +(cross?((pi(9)?Math.abs(p.y-(34+Math.sign(a.y-34)*5))<5:pi(10)?Math.abs(p.y-(34-Math.sign(a.y-34)*5))<5:pi(11)?Math.abs(p.y-34)<6:pi(12)?tag.pos.startsWith('ST'):false)?8:0)+(pi(7)&&a.x<89||pi(8)&&a.x>96?6:0):0)
   +(pi(1)||flag(3)||flag(4)?(18-len)*.53:pi(2)||flag(1)||flag(2)?(len-16)*.44:0)
   +(j===0?-17:0)+(pressure<3?4:0)+noise();
  options.push({k:cross?'크로스':lead>1?'침투 패스':'패스',type:'pass',j,to,li,speed,score,why:[(dx>=0?'전진 ':'후방 ')+fmt(Math.abs(dx))+'m', '받을 공간 '+fmt(space)+'m',['열린 패스 길','경합 가능','차단 위험'][li.grade],risk>0?'위험 감수':risk<0?'안전 우선':'균형']})
 }
 const inv=att.foot==='L'&&a.y>39||att.foot==='R'&&a.y<29;
 const shotBias=(pi(18)?26:pi(19)?-25:0)+(flag(15)?6:flag(16)?-7:0)+(att.trait==='shoot'?15:0);
 if(g<39&&a.x>=68){
  const to={x:105,y:34+((rng()-.5)*(6.4+R((g-10)*.17,0,4)+R(3-pressure)*1.8-(att.composure-12)*.14))},li=lineInfo(a,to,os.slice(1),24);
  const score=67-(g-10)*1.57-14*(1-angle)-li.risk*11+shotBias+(isF?7:0)-R(3.4-pressure,0,3)*(1.85-(att.composure-12)*.11)+(inv?3:0)+(att.finishSkill-11)*.94+(flag(17)&&g>17?-14:0)+noise();
  options.push({k:'슈팅',type:'shot',j:-1,to,li,speed:24,score,why:['골문 '+fmt(g)+'m',pi(19)?'적게 슈팅':pi(18)?'자주 슈팅':'보통 빈도',li.grade===2?'앞선 수비 존재':'슈팅 각도 반영','결정력 '+att.finishSkill]})
 }
 const sign=Math.sign(34-a.y)||1,cut=pi(16)||inv||att.trait==='cut'||/Inside Forward/.test(role.role);
 const yd=pi(15)||att.trait==='wide'?-2:cut?5:wing?1.5:2.2;
 const to=pin(Math.min(101.5,a.x+5.8),a.y+R(sign*yd,-Math.abs(a.y-34)-2,Math.abs(a.y-34)+2));
 const room=Math.min(...os.map(p=>D(p,to)));
 const score=32+R(room,0,10)*1.47+(att.dribble-11)*1.55+(pi(13)?13:pi(14)?-18:flag(13)?6:flag(14)?-5:0)+(att.trait==='carry'?10:0)+(wing?3:0)+(pressure<2?-8:0)-dribbles*13-(a.x>97?35:0)-(id===0?70:0)+noise();
 options.push({k:'드리블',type:'carry',to,j:id,score,speed:5.6,why:[pi(13)?'자주 드리블':pi(14)?'적게 드리블':'보통 빈도','전방 여유 '+fmt(room)+'m',(to.y-a.y)*sign<-.05?'측면 돌파':cut&&(to.y-a.y)*sign>.05?'안쪽 진입':'전진','드리블 '+att.dribble]});
 return options.sort((a,b)=>b.score-a.score)
}
// Contextual attacking targets for wide players. Coefficients are local assumptions in metres.
function flankTarget(q,role,a,ball,defLine){
 const side=role.pos.endsWith('(R)')?1:role.pos.endsWith('(L)')?-1:0;
 if(!side||!['Winger','Inside Forward','Wide Forward'].includes(role.role))return q;
 const pi=n=>fact(role,n),other=(ball.y-34)*side < -8;
 const high=R((ball.x-56)/25),reaction=(a.anticipate+a.offball-24)*.21;
 const trigger=pi(41)?-6:pi(42)?7:0;
 const timing=R((ball.x+reaction-trigger+(other?6:0)-66)/14);
 const line=Math.max(defLine-.65,ball.x-.6,52.5);
 let x=q.x,y=q.y;
 if(role.role==='Winger'){
  y+=(34+side*(other?22:28)-y)*.5;
  x+=other?0:1.2*high
 }else if(role.role==='Inside Forward'){
  y+=(34+side*(14-8*high)-y)*.52;
  x+=1.8*high
 }else{
  const diagonal=other?.98:Math.abs(ball.y-34)<12?.72:.37;
  const narrow=timing*diagonal;
  y+=(34+side*(26-20*narrow)-y)*.84;
  x+=(line-x)*timing*.65
 }
 if(pi(25))y+=side*3.5;
 if(pi(26))y-=side*3.5;
 if(pi(27))y+=(34+side*13-y)*.55;
 if(pi(23))x-=3;
 if(pi(42))x-=2*(1-timing);
 const dir=ball.y>=34?1:-1;
 const zone=pi(36)?34:pi(37)?25:pi(38)?43:pi(39)?34+dir*5:pi(40)?34-dir*5:null;
 if(zone!==null)y+=(zone-y)*timing*.75;
 return pin(Math.min(x,line),y)
}
function throughRun(q,pos,role,a,b,line){
 // Run timing affects central runners as well as the wide attackers.
 if(!/^(ST|M|AM|DM)\(/.test(role.pos)||['Wide Forward','Winger','Inside Forward'].includes(role.role))return q;
 const pi=v=>fact(role,v),side=b.y>34?1:-1;
 const near=34+5.2*side,far=34-5.2*side;
 const target=pi(36)?34:pi(37)?24:pi(38)?44:pi(39)?near:pi(40)?far:null;
 const intelligence=(a.offball+a.anticipate-24)*.24;
 const late=pi(42),early=pi(41),ready=R((b.x-64+intelligence+(early?7:late?-11:0))/16);
 const run=/Channel Forward|Poacher|Advanced Forward|Shadow Striker|Second Striker/.test(role.role);
 const hold=/False Nine|Deep-Lying Forward|Deep-Lying Playmaker|Holding/.test(role.role);
 let x=q.x,y=q.y;
 if(run||early||late||target!==null||pi(22)){
  if(late&&ready<.5)x=Math.min(x,Math.max(72,b.x-3));
  const limit=Math.max(b.x,line-.6);
  x+=(limit-x)*ready*(run||early?.78:.49);
  if(target!==null)y+=(target-y)*ready*.83;
  else if(/Channel Forward/.test(role.role))y+=(34+side*11-y)*ready*.52;
  x=Math.min(limit,x)
 }
 if(hold&&!early&&b.x<76)x+=R(b.x+6-x,-4,0);
 if(pi(23))x-=1.4;
 return pin(x,y)
}
function motionStep(u,dx,dy,max,acc,agility,dt){
 const speed=Math.hypot(u.x,u.y),length=Math.hypot(dx,dy);
 const alignment=speed>.2&&length>.1?R((u.x*dx+u.y*dy)/(length*speed),-1,1):1;
 const target=Math.min(max,Math.sqrt(2*5.4*length),2.5*length);
 const corner=1-R((1-alignment)*speed*.09,0,.78);
 const m=target*corner/(length||1),ax=dx*m-u.x,ay=dy*m-u.y;
 const braking=(ax*u.x+ay*u.y)<0;
 const grip=1-(1-alignment)*R(speed/8)*(.21-(agility-12)*.008);
 const ratio=Math.min(1,(braking?acc*1.32:acc)*grip*dt/(Math.hypot(ax,ay)||1));
 u.x+=ax*ratio;u.y+=ay*ratio;
 const lim=Math.min(1,max/(Math.hypot(u.x,u.y)||1));u.x*=lim;u.y*=lim
}
function run(s,base){
 const c=s.cfg,d=s.data,at=s.atts,flag=n=>d.team.includes(n);
 const roles=d.phases[0].map(p=>effectivePlayer(p,0)),def=d.phases[1].map(p=>effectivePlayer(p,1));
 const ref=base||baseline(s),n=ref.length-1;
 const start=[.51,.51,.38,.27,.06,.43,.7,.7][c.scene];
 const rng=random(104729*c.seed+2027+371*c.scene);
 function anchor(i,t){
  const frac=R(start+t*.057),q=metre(ref[Math.round(n*frac)].players[i]);
  return pin(q.x,q.y)
 }
 const P=roles.map((_,i)=>anchor(i,0)),O=oppSet(c.opp),initial=clone(O);
 const drop=make({data:d,name:'수비'},1).players.slice(0,11).map(metre);
 const speed=()=>Array.from({length:11},()=>({x:0,y:0})),vp=speed(),vo=speed();
 const findStart=(x,y)=>rank(P,(p,i)=>-D(p,{x,y})+(i===0?-70:0))[0].i;
 let owner=([0,1,3,6,7].includes(c.scene)?roles.findIndex(q=>q.pos==='AM('+(c.scene===0||c.scene===6?'R':'L')+')'):-1);
 if(owner<0)owner=findStart(...[[76,61],[76,7],[68,34],[65,8],[32,39],[71,57],[86,49],[86,19]][c.scene]);
 const fatigue=Array(11).fill(0),frames=[],events=[],passes=[],touches=Array(11).fill(0);
 if(c.scene>=6)P[owner]=pin(86,c.scene===6?48:20);
 let b={...P[owner]},move=null,wait=c.scene===5?1.6:.2,last=-1,dribbles=0,loss=-1,red=-1,finish=-1,whyEnd='시간 종료',peak=b.x;
 // A pass, loose ball, controlled ball and finished shot have distinct states.
 let loose=false,attempt=-1,controlAtTime=-1;
 const toward=(p,q,cap)=>coord(p,q,Math.min(1,cap/Math.max(.0001,D(p,q))));
 const dt=.1,pace=flag(46)?.12:flag(47)?.24:flag(49)?.67:flag(48)?.51:.37;
 const change=(i,k)=>{
  loss=frames.length*dt;red=i;finish=loss+5;move=null;whyEnd=k;loose=true;
  events.push({t:loss,actor:owner,action:'소유권 상실',why:[k,'수비 전환 5초 추적'],op:true});
 };
 const advance=(arr,j,to,v,max,acc,agility=12)=>{
  const a=arr[j],u=v[j],dist=D(a,to)||1;
  let dx=to.x-a.x,dy=to.y-a.y;
  for(let z=0;z<arr.length;z++)if(z!==j){
   const gap=D(a,arr[z]);if(gap<3){dx+=(a.x-arr[z].x)*(3-gap)*1.2;dy+=(a.y-arr[z].y)*(3-gap)*1.2}
  }
  motionStep(u,dx,dy,max,acc,agility,dt);
  const point=pin(a.x+u.x*dt,a.y+u.y*dt);
  u.x=(point.x-a.x)/dt;u.y=(point.y-a.y)/dt;arr[j]=point
 };
 const advanceHome=(i,q)=>{
   const a=at[i];
   const velocity=Math.hypot(vp[i].x,vp[i].y);
   fatigue[i]=R(fatigue[i]+dt*(velocity>5.6?.089*(24-a.stamina)/12:velocity<3?-.033*a.stamina/12:.004));
   const energy=1-.22*fatigue[i]-.045*(c.minute||0)/90*(21-a.stamina)/10;
   advance(P,i,q,vp,(5.18+a.pace*.174)*energy,(2.7+a.burst*.16)*energy,a.agility);
 };
 for(let step=0;step<=260;step++){
  const t=step*dt;
  if(loss<0&&finish<0){
   if(!move)b={...P[owner]};
   if(c.scene===5&&step===15)change(rank(O,(p,i)=>i===0?-500:-D(p,b))[0].i,'설정한 전환 장면');
   else if(!move&&t>=wait&&step<=120){
    const opts=makeChoices(P,O,owner,s,roles,rng,last,dribbles),a=opts[0],distance=D(b,a.to),from={...b};
    const ev={t,actor:owner,action:a.k,why:a.why,options:opts,j:a.j,from,to:a.to};
    events.push(ev);touches[owner]++;
    if(a.type==='shot')attempt=t;
    move={from,...a,start:t,end:t+Math.max(.32,distance/a.speed),ev};
    if(a.type==='pass'){
     const fail=R(.015+a.li.risk*.66+(distance-23)*.003+(11-at[owner].pass)*.013,0,.94);
     if(rng()<fail)move.intercept=a.li.hit;
    }else if(a.type==='carry'){
     const q=rank(O,p=>-D(p,a.to))[0];
     if(-q.v<3.8&&rng()<R(.57+(11-at[owner].dribble)*.035-.08*(-q.v),.06,.8)){move.intercept=.77;move.li={who:q.i}}
    }
   }
  }
  if(move){
   const m=move,u=R((t-m.start)/(m.end-m.start));
   if(m.type==='carry')b={...P[owner]};
   else b=coord(m.from,m.to,u);
   const rival=rank(O,p=>-D(p,b))[0];
   const block=m.type==='shot'&&u>0&&-rival.v<(rival.i===0?1.65:.86);
   if(block||m.type==='shot'&&u>=1){
    whyEnd=block?(rival.i===0?'골키퍼 방어 범위':'수비에 막힘'):Math.abs(b.y-34)>3.66?'골문 밖':'골문 통과 궤적';
    m.ev.why.push(whyEnd+' · 가상 2D 궤적');finish=t+.28;move=null
   }else if(m.intercept!=null&&u>=m.intercept&&-rival.v<(m.type==='carry'?2.12:1.52)){
    m.ev.failed=true;change(rival.i,m.type==='carry'?'드리블 저지':'패스 차단')
   }else if(u>=1){
    {
     if(m.type==='pass'){
      const gap=D(P[m.j],b);
      if(gap>4.6||gap>.8+at[m.j].firstTouch*.018&&t-m.end>.51){m.ev.failed=true;change(rank(O,p=>-D(p,b))[0].i,'수신 거리 초과')}
      else if(gap>.8+at[m.j].firstTouch*.018)m.arrived=true;
      else{passes.push({i:owner,j:m.j,from:m.from,to:m.to,t});last=owner;owner=m.j;dribbles=0}
     }else dribbles++;
     if(loss<0&&(!m.arrived||owner===m.j)){if(m.type==='carry')b={...P[owner]};wait=t+R(pace+(12-at[owner].firstTouch)*.021,.1,.97)+(at[owner].trait==='hold'?.36:0);move=null}
    }
   }
  }else if(loss<0&&finish<0)b={...P[owner]};
  if(loss>=0){
   if(loose){
    const closest=rank(O,p=>-D(p,b))[0];
    if(closest.v>-D(b,O[red])+1.6)red=closest.i;
    if(t>loss)b=toward(b,O[red],.72);
    if(D(b,O[red])<.94){
     loose=false;controlAtTime=t;
     events.push({t,actor:owner,op:true,red,action:'상대 확보',why:['상대 '+(red+1)+'번이 공을 확보','공 상실 후 '+fmt(t-loss)+'초']})
    }
   }else b={...O[red]}
  }else if(attempt<0)peak=Math.max(peak,b.x);
  const close=rank(P,(p,i)=>i===0?-500:-D(p,b)+(fact(def[i],29)?3:fact(def[i],30)?-3:0));
  const pursuers=rank(O,(p,i)=>i===0?-500:-D(p,b));
  const code=loss>=0?(loose?-4:-1):attempt>=0&&t>attempt?-3:move?.type==='pass'&&t>move.start?-2:owner;
  frames.push({p:P.slice(),b:{...b},owner:code});
  if(finish>=0&&t>=finish||finish<0&&t>=12&&!move)break;
  const defLine=O.map(o=>o.x).sort((a,b)=>b-a)[1];
  // Assign each covering defender to one attacker using a common time snapshot.
  const oldP=P.slice(),oldO=O.slice(),oldV=vp.map(v=>({...v})),marked=new Set(),pairs=new Map();
  for(const v of rank(oldP,(p,i)=>i===0?-1e4:p.x-Math.abs(p.y-34)*.23).slice(0,6)){
   const j=rank(oldO,(o,k)=>!k||marked.has(k)||k===pursuers[0].i?-1000:-D(o,v.p))[0];
   if(j.v>-14){marked.add(j.i);pairs.set(j.i,v.i)}
  }
  for(let i=0;i<11;i++){
   const a=at[i],pos=P[i];
   let q=anchor(i,t+dt);
   if(loss>=0){
    const line=flag(58)?-4:flag(59)?-7:flag(57)?3:flag(56)?6:0;
    q=pin(drop[i].x+line+R((b.x-52)*.21,-7,8),drop[i].y+(b.y-34)*.23);
    const pressers=flag(71)?0:flag(70)?3:1;
    if(i!==0&&close.slice(0,pressers).some(x=>x.i===i)&&t-loss<3.2){
     const reach=R((a.tackling-8)*.062+(fact(def[i],31)?.26:fact(def[i],32)?-.17:0),.08,1.1);
     q=pin(b.x-1.5+reach,b.y)
    }else if(i!==0&&fact(def[i],33)){
     const runner=rank(oldO,(o,j)=>!j||j===red?-500:-D(q,o))[0];
     if(runner.v>-13)q=coord(q,pin(runner.p.x-1,runner.p.y),R(.38+a.marking*.025))
    }
   }else if(move?.j===i&&move.type!=='shot')q=move.to;
   else if(i===owner&&!move)q=pin(pos.x+.7,pos.y);
   else if(i!==0){
    const role=roles[i],sign=pos.y<34?-1:1;
    q=pin(q.x+R((b.x-69)*.12,-4,3)+(.2*(a.offball-11))+(fact(role,22)?1.4:0),
     q.y+(b.y-34)*.081+(a.trait==='wide'?3:a.trait==='cut'?-3:0)*sign);
    if(!move&&i!==owner&&Math.min(...O.map(o=>D(o,pos)))<3)q=pin(q.x+1.5,q.y+sign*2);
    q=throughRun(flankTarget(q,role,a,b,defLine),pos,role,a,b,defLine);
   }
   advanceHome(i,q);
   const z=initial[i],threat=c.opp===2?1.4:c.opp===1?.62:1;
   let u=pin(z.x+R((b.x-65)*.30,-16,6),z.y+(b.y-34)*.23);
   if(loss>=0)u=pin(O[i].x-(i===red?8:5),O[i].y+(34-O[i].y)*.22);
   else if(i&&pairs.has(i)){
    const j=pairs.get(i),target=oldP[j],guide=pin(target.x+1.6+oldV[j].x*.28,target.y+(34-target.y)*.065+oldV[j].y*.2);
    u=coord(u,guide,c.opp===4?.85:c.opp===1?.29:.49)
   }
   if(loss<0&&c.opp===5&&i===5)u=pin(oldP[c.target].x+1.2,oldP[c.target].y);
   else if(loss<0&&i>0&&(pursuers[0].i===i||c.opp===2&&pursuers[1].i===i)&&D(O[i],b)<threat*15){
    const gap=D(b,oldO[i]),show=(b.y>34?-1:1);
    u=pin(b.x+(gap<3?1.9:1.1),b.y+show*.75)
   }
   if(i===0)u=pin(102+R((b.x-92)*.19,-3,1),34+(b.y-34)*.13);
   if(i===0&&move?.type==='shot'&&t-move.start>.16)u=pin(103,R(move.to.y,30.2,37.8));
   if(loss>=0&&i===red&&loose)u=b;
   if(loss<0&&move?.intercept!=null&&i===move.li.who)u=coord(move.from,move.to,move.intercept);
   if(i===0&&loss>=0&&i===red&&!loose)u=pin(O[i].x-1.2,O[i].y);
   advance(O,i,u,vo,6.9,4.35)
  }
 }
 const entered=+frames.some(q=>q.owner>=0&&q.b.x>=88.5&&Math.abs(q.b.y-34)<20.16);
 return {frames,events,metrics:{entered,loss:+(loss>=0)}};
}
const initAtt=(p={})=>({...Object.fromEntries(aKeys.map(k=>[k,+p[k]||({pace:15,burst:14,offball:13,anticipate:13}[k]||12)])),name:'',foot:p.foot||'',trait:''});
// Paired local scenario comparisons. Selection and confirmation use separate attack seeds.
const arenaModes=[
 {label:'공수 균형',weights:[30,20,15,20,15]},
 {label:'박스 공략',weights:[45,30,15,5,5]},
 {label:'수비 전환',weights:[10,10,15,35,30]}
];
const arenaMetrics=['박스 안 슈팅','소유한 채 박스 진입','공격 중 소유 유지','상실 후 6명 복귀','중앙 2명 보호'];
const arenaSeeds={selection:[17,39],confirmation:[211,317,419,523]};
const attackScenes=[0,1,2,3,4,6,7];
function arenaMeasure(clip,transition){
 if(transition){
  const end=clip.frames.at(-1),cover=end.p.slice(1).filter(p=>p.x<end.b.x);
  return [+(cover.length>=6),+(cover.filter(p=>Math.abs(p.y-34)<=13.84).length>=2)]
 }
 const shot=clip.events.find(e=>e.action==='슈팅'&&!e.op);
 return [+Boolean(shot&&shot.from.x>=88.5&&Math.abs(shot.from.y-34)<=20.16),clip.metrics.entered,1-clip.metrics.loss]
}
function arenaScore(row,weights){
 return row.counts.reduce((v,n,i)=>v+weights[i]*n/(i<3?row.attacks:row.turnovers),0)
}
function arenaTotal(rows){
 const total={attacks:0,turnovers:0,counts:[0,0,0,0,0]};
 for(const r of rows){total.attacks+=r.attacks;total.turnovers+=r.turnovers;r.counts.forEach((x,i)=>total.counts[i]+=x)}
 return total
}

function scoreAll(data){
 for(const [k,phase] of data.phases.entries()){
  for(const p of phase){
   if(!Object.hasOwn(rules27[k],p.pos))return null;
  }
 }
 const cfg={target:Math.max(1,data.phases[0].findIndex(p=>p.pos==='AM(R)'))};
 const input={data,cfg,atts:Array.from({length:11},()=>initAtt())}, rows=[];
 // arenaSweep, confirmation set. All candidates use the same seeds and opponents.
 for(let opp=0;opp<oppNames.length;opp++){
  const row={attacks:0,turnovers:0,counts:[0,0,0,0,0]};
  for(const scene of [...attackScenes,5]){
   Object.assign(cfg,{opp,scene});
   const ref=baseline(input),transition=scene===5;
   for(const seed of transition?[1]:arenaSeeds.confirmation){
    cfg.seed=seed;
    const values=arenaMeasure(run(input,ref),transition);
    values.forEach((v,i)=>row.counts[(transition?3:0)+i]+=v);
    if(transition)row.turnovers++;else row.attacks++;
   }
  }
  rows.push(row);
 }
 const total=arenaTotal(rows);
 return {v:arenaScore(total,arenaModes[0].weights),counts:total.counts};
}
self.onmessage=({data})=>{
 const result=scoreAll(data);
 self.postMessage(result && result.v);
};

}
const pending = new Map();
let tail = Promise.resolve();
function simulate(data) {
 return new Promise(resolve => {
  let url, worker, closed=false;
  function done(result) {
   if (closed) return;
   closed=true;
   if (worker) worker.terminate();
   if (url) root.URL.revokeObjectURL(url);
   resolve(result);
  }
  try {
   const script = '('+workerMain.toString()+')();';
   url=root.URL.createObjectURL(new root.Blob([script],{type:'text/javascript'}));
   worker=new root.Worker(url);
   worker.onmessage=ev=>done(ev.data);
   worker.onerror=worker.onmessageerror=()=>done(false);
   worker.postMessage(data);
  } catch { done(false); }
 });
}
async function score(t) {
 const tlx=Y.mods.tlx;
 if (typeof tlx?.roleEnglish!=='function' || typeof tlx.tiOptions!=='function' ||
     typeof root.Worker!=='function') return unavailable();
 let input;
 try { input=prepare(t,tlx); } catch { return invalid(); }
 if (!input) return invalid();
 // Equal button clicks can share a running calculation. Keep only one worker alive.
 const key=JSON.stringify(input.data);
 if (!pending.has(key)) {
  const task=tail.then(()=>simulate(input.data)).finally(()=>pending.delete(key));
  tail=task.catch(()=>false);
  pending.set(key,task);
 }
 const v=await pending.get(key);
 if (v===null) return invalid();
 if (!Number.isFinite(v) || v<0 || v>100) return unavailable();
 return {v:Number(v.toFixed(1)), note:[note,...input.hints].join(' · ')};
}
Y.mods.tlsim=Object.freeze({score});
})(typeof window==='undefined' ? globalThis : window);
