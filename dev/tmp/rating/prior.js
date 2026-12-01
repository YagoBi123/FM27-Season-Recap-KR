const {load}=require('./harness.js');
const M=JSON.parse(require('fs').readFileSync('/tmp/claude-0/matches.json','utf8'));
const all=[].concat(...Object.values(M).map(v=>v.list));
const N=load('/home/user/repo/ai/SeasonRecapAI/live/app.js',[]); const acc={};
for(const r of all) for(const [men,c,s] of [[r.hMen,+r.as,+r.hs],[r.aMen,+r.hs,+r.as]]) for(const m of men||[]){const role=N.MR_ROLE[N.mcBitPos(m)]; if(!role||!(m.rating>0)||N.mrMins(m)<20) continue; const q=N.mrRaw(m,role,c,s); (acc[role]=acc[role]||[0,0]); acc[role][0]++; acc[role][1]+=q.s;}
console.log(Object.entries(acc).map(([r,a])=>`${r}: [${a[0]}, ${(a[1]/a[0]).toFixed(3)}]`).join(', '));
