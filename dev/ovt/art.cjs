const fs=require('fs');const enc=s=>"url(\"data:image/svg+xml,"+s.replace(/"/g,"'").replace(/#/g,'%23').replace(/</g,'%3C').replace(/>/g,'%3E')+"\")";
const PC=['#bff5e6','#58c9c6','#d7c6f2','#7fe0c0','#f3c9d8','#6fc0de','#a8e6cf','#e9f3c9'];
let r=77777;const R=()=>(r=(r*9301+49297)%233280)/233280;
const W=48,H=33,nx=4,ny=3,V=[];for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++)V.push([i*12+(i&&i<nx?Math.round((R()-.5)*8):0),j*11+(j&&j<ny?Math.round((R()-.5)*7):0)]);
let s='';for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=j*(nx+1)+i,P=[V[a],V[a+1],V[a+nx+2],V[a+nx+1]];[[0,1,2],[0,2,3]].forEach(t=>s+='<path d="M'+t.map(q=>P[q].join(' ')).join('L')+'Z" fill="'+PC[Math.floor(R()*8)]+'"/>')}
const shard=enc('<svg xmlns="http://www.w3.org/2000/svg" width="48" height="33"><g stroke="#0c0a0c">'+s+'</g></svg>');
const cn=t=>enc('<svg xmlns="http://www.w3.org/2000/svg" width="26" height="26" viewBox="0 0 40 40"><g transform="'+t+'" fill="none" stroke="#e9cf8c" stroke-width="3"><path d="M2 38V14q0-5 5-5 3-7 10-7H38"/><path d="M8 38V20q0-5 5-5 2-6 8-6H38"/></g></svg>');
const C=[cn('scale(1)'),cn('matrix(-1 0 0 1 40 0)'),cn('matrix(1 0 0 -1 0 40)'),cn('matrix(-1 0 0 -1 40 40)')];
const petals=(x,y,i)=>'<g transform="translate('+x+' '+y+') rotate('+i*23+')'+(i%2?'':' scale(.8)')+'">'+[0,1,2,3,4].map(a=>'<ellipse cy="-12" rx="8.500" ry="11" transform="rotate('+a*72+')" fill="'+PC[(i+a)%8]+'" stroke="#0c0a0c"/>').join('')+'<circle r="4" fill="#e9cf8c"/></g>';
const plum=enc('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 260 300"><g fill="none" stroke="#d9b765" stroke-width="5" stroke-linecap="round"><path d="M250 300C215 230 236 170 178 120S96 60 60 20"/><path d="M205 150c-30 6-60 0-92 24M160 105c6-30 30-46 34-80" stroke-width="3"/></g>'+[[60,24],[118,172],[194,28],[176,118],[92,58],[232,214]].map((p,i)=>petals(p[0],p[1],i)).join('')+'</svg>');
const spray=enc('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 40"><path d="M118 34C90 30 70 14 30 20M80 22c-8-10-18-12-26-12" fill="none" stroke="#d9b765" stroke-width="2.500"/>'+[[26,20],[54,11],[86,26]].map((p,i)=>'<g transform="translate('+p+') scale(.5)">'+petals(0,0,i)+'</g>').join('')+'</svg>');
let t=fs.readFileSync(process.argv[2],'utf8');const m={SHARD:shard,CA:C[0],CB:C[1],CC:C[2],CD:C[3],PLUM:plum,SPRAY:spray};for(const k in m)t=t.split('@'+k+'@').join(m[k]);fs.writeFileSync(process.argv[3],t);
