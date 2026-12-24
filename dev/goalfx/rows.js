// The scorer and assister cells under a goal scene (goal-pair-v1, jacob 12-23 "우리 goal에 골 넣은 선수랑 어시 선수 나오는방식으로",
// "테마마다 어울리게", "이런식으로가고"). One plate per cell with a hole in the photo's shape: the photo lies under it, so FM needs no odd clipping.
// Main cell 676 x 130, helper cell 472 wide (it ends 1214 with the scene's gap). build.js writes infm/goalfx-row-<id>.bin.
const po=(g,p,f,s,l)=>{poly(g,p);if(f){g.fillStyle=f;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=l||2;g.lineJoin='round';g.stroke()}};
const RCELL=130,RMAIN=676,RLEFT=66,RRIGHT=1214;
// the photo's shape inside a square of side d
const HOLE={
 round:(g,x,y,d)=>{g.beginPath();g.arc(x+d/2,y+d/2,d/2,0,7)},sq:r=>(g,x,y,d)=>{g.beginPath();g.roundRect(x,y,d,d,r)},

 slant:(g,x,y,d)=>{g.beginPath();[[.2,0],[1.1,0],[.9,1],[0,1]].forEach((q,i)=>g[i?'lineTo':'moveTo'](x+q[0]*d,y+q[1]*d));g.closePath()},
 oct:(g,x,y,d)=>{const c=d*.24;g.beginPath();[[c,0],[d-c,0],[d,c],[d,d-c],[d-c,d],[c,d],[0,d-c],[0,c]].forEach((q,i)=>g[i?'lineTo':'moveTo'](x+q[0],y+q[1]));g.closePath()},
 jag:(g,x,y,d)=>{g.beginPath();[[.02,.06],[.5,-.03],[1.03,.02],[.97,.5],[1.02,1],[.5,.95],[-.03,1.02],[.04,.5]].forEach((q,i)=>g[i?'lineTo':'moveTo'](x+q[0]*d,y+q[1]*d));g.closePath()},
 px:(g,x,y,d)=>{g.beginPath();g.rect(x,y,d,d)}};
// per scene: y in scene space, cell(canvas, x0, y0, x1, y1, club, shade, main?, calm?), shape and ring of the photo, name, season line, number [font, slant, colour], chip [plate, letters]
const ROW={
 manga:{y:496,shape:HOLE.jag,ring:['#141414',6],name:'#141414',sub:'C',no:['p',0,'C'],chip:['#ffe14a','#141414'],
  cell:(g,x,y,X,Y,C,D,m,cm)=>{po(g,m?[[x+14,y+6],[X-4,y-4],[X-18,Y-2],[x,Y+4]]:[[x-4,y-4],[X,y+4],[X-6,Y],[x-18,Y-2]],'#fff','#141414',7);g.save();g.clip();g.fillStyle=C;g.globalAlpha=.18;for(let i=0;i<14;i++)for(let j=0;j<6;j++){g.beginPath();g.arc(X-20-i*13-(j%2)*6,Y-6-j*12,Math.max(0,5.4-i*.36),0,7);g.fill()}g.restore()}},
 arcade:{y:466,shape:HOLE.px,ring:['#fff',6],name:'#fff',sub:'#ffe95c',no:['bh',0,'#ff8ac4'],chip:['#37e08a','#0b0d2a'],
  cell:(g,x,y,X,Y,C,D,m,cm)=>{const q=8,b=(a,b2,c,d,f)=>{g.fillStyle=f;g.fillRect(a+q,b2,c-2*q,d);g.fillRect(a,b2+q,c,d-2*q)};b(x,y,X-x,Y-y,'#fff');b(x+8,y+8,X-x-16,Y-y-16,'#0b0d2a');g.fillStyle=m?'#ffd21f':'#5663b8';g.fillRect(x+18,Y-17,X-x-36,4)}},
 depart:{y:466,shape:HOLE.sq(8),ring:['#ffcc00',0],name:'#fff',sub:'#ffcc00',no:['p',0,'#ffcc00'],chip:['#ffcc00','#111'],
  cell:(g,x,y,X,Y,C,D,m,cm)=>{rr(g,x,y,X-x,Y-y,10,'#141518');rr(g,x+8,y+8,X-x-16,(Y-y)/2-9,6,'#25282e');rr(g,x+8,(y+Y)/2+1,X-x-16,(Y-y)/2-9,6,'#1b1d21');if(m){g.fillStyle='#ffcc00';g.fillRect(x+8,y,X-x-16,5)}}},
 najeon:{y:466,shape:HOLE.oct,ring:['#d9a84a',5],name:'#ffe9bd',sub:'#8fe6da',no:['se',0,'#f0c566'],chip:['#d9a84a','#241013'],
  cell:(g,x,y,X,Y,C,D,m,cm)=>{const o=(e,f,s,l)=>{const c=18;po(g,[[x+c+e,y+e],[X-c-e,y+e],[X-e,y+c+e],[X-e,Y-c-e],[X-c-e,Y-e],[x+c+e,Y-e],[x+e,Y-c-e],[x+e,y+c+e]],f,s,l)};const f=g.createLinearGradient(0,y,0,Y);f.addColorStop(0,'#3a1013');f.addColorStop(1,'#120709');o(0,f,'#d9a84a',4);o(9,null,'#d9a84a',1.4);const N=['#7fe8dc','#c9b8ff','#ffc4e4','#b7f5c9'];for(let i=0;i<(m?9:6);i++)po(g,[[X-34-i*17,Y-20],[X-26-i*17,Y-28-rnd(i)*6],[X-20-i*17,Y-18]],N[i%4])}},
 jersey:{y:466,shape:HOLE.round,ring:['#fffaf0',4,[9,6]],name:'#fffaf0',sub:'#ffd257',no:['sl',0,'#ffd257'],chip:['#fffaf0','#14182b'],
  cell:(g,x,y,X,Y,C,D,m,cm)=>{rr(g,x,y,X-x,Y-y,14,m?C:'#14182b');g.save();g.beginPath();g.roundRect(x,y,X-x,Y-y,14);g.clip();g.globalAlpha=.14;g.fillStyle='#000';for(let i=x;i<X;i+=56)if(m)g.fillRect(i,y,28,Y-y);g.globalAlpha=.08;g.fillStyle='#fff';for(let j=y;j<Y;j+=4)g.fillRect(x,j,X-x,1.3);g.restore();g.setLineDash([11,7]);rr(g,x+9,y+9,X-x-18,Y-y-18,9,null,'#fff',2.6);g.setLineDash([])}},
 glass:{y:466,shape:HOLE.slant,ring:['rgba(255,255,255,.95)',4],name:'#fff',sub:'#ffe27a',no:['p',.2,'#ffe27a'],chip:['#e2f0f8','#0b1220'],
  cell:(g,x,y,X,Y,C,D,m,cm)=>{rr(g,x,y,X-x,Y-y,10,m?C:'#0b1220');g.save();g.beginPath();g.roundRect(x,y,X-x,Y-y,10);g.clip();for(let i=0;i<(m?6:4);i++){const u=i%2,a=x+(X-x)*(u?.3+i*.13:.74+i*.05),w=60+rnd(i)*60,h=12+rnd(i+4)*16;po(g,u?[[a,y],[a+w,y],[a+w*.4,y+h]]:[[a,Y],[a+w,Y],[a+w*.6,Y-h]],'rgba(226,240,248,.5)','rgba(255,255,255,.9)',1.5)}g.restore();rr(g,x,y,X-x,Y-y,10,null,'rgba(255,255,255,.85)',3)}},
 grass:{y:466,shape:HOLE.round,ring:['#fff',5],name:'#fff',sub:'#f4ff9b',no:['p',0,'#fff'],chip:['#fff','#1f5420'],
  cell:(g,x,y,X,Y,C,D,m,cm)=>{const s=m?[14,0]:[0,14];const p=[[x+s[0],y],[X-s[1],y],[X,Y],[x,Y]];po(g,p,'#2c6a2a');g.save();g.clip();g.fillStyle='#347a31';for(let i=x;i<X;i+=116)g.fillRect(i,y,58,Y-y);g.restore();g.globalAlpha=.95;po(g,p,null,'#fff',5);g.globalAlpha=1}},
 block:{y:486,shape:HOLE.sq(4),ring:['#fff',0],name:'#14161b',sub:'C',no:['p',0,'C'],chip:['C','#fff'],
  cell:(g,x,y,X,Y,C,D,m,cm)=>{const a=14,b=-14,f=m?C:'#7a8294',e=m?D:'#4d5362';X-=a;po(g,[[x,y],[x+a,y+b],[X+a,y+b],[X,y]],f);po(g,[[X,y],[X+a,y+b],[X+a,Y+b],[X,Y]],e);rr(g,x,y,X-x,Y-y,2,'#fff')}},
 pulse:{y:466,shape:HOLE.slant,ring:['#ff3b55',4],name:'#fff',sub:'#ff8d9c',no:['p',.2,'#ff3b55'],chip:['#ffc83d','#080b12'],
  cell:(g,x,y,X,Y,C,D,m,cm)=>{const p=[[x+14,y],[X,y],[X-14,Y],[x,Y]];po(g,p,'#080b12');g.save();g.clip();g.strokeStyle='#182234';g.lineWidth=1.5;g.beginPath();for(let i=x;i<X;i+=31){g.moveTo(i,y);g.lineTo(i,Y)}for(let j=y;j<Y;j+=31){g.moveTo(x,j);g.lineTo(X,j)}g.stroke();g.strokeStyle=m?'#ff3b55':'#6d7c98';g.lineWidth=3;g.beginPath();const b=Y-24,q=X-(m?170:96);g.moveTo(x,Y-10);g.lineTo(q,Y-10);[[14,-8],[26,6],[38,-50],[52,12],[64,-10],[78,0],[170,0]].forEach(v=>g.lineTo(q+v[0],Y-10+v[1]));g.globalAlpha=.75;g.stroke();g.restore()}},
 brush:{y:476,shape:HOLE.round,ring:['#fff',4],name:'#fff',sub:'#ffd257',no:['p',0,'#ffd257'],chip:['#fff','#121212'],
  cell:(g,x,y,X,Y,C,D,m,cm)=>{const n=44;g.fillStyle=m?C:'#121212';for(let i=0;i<n;i++){const v=i/n-.5,e=Math.abs(v)*2,a=x+rnd(i+(m?1:9))*18+Math.pow(e,5)*50,b=X-rnd(i*3+5)*60*(.3+rnd(i))-Math.pow(e,6)*40;g.fillRect(a,y+i*(Y-y)/n,b-a,(Y-y)/n+1)}}},
 alley:{y:466,shape:HOLE.sq(24),ring:['#4fdcff',4,null,'#4fdcff'],name:'#fff',sub:'#ffc93d',no:['p',0,'#ff5fab'],chip:['#ffc93d','#120d19'],
  cell:(g,x,y,X,Y,C,D,m,cm)=>{rr(g,x,y,X-x,Y-y,24,'#120d19');const c=m?'#ff5fab':'#4fdcff';g.save();g.shadowColor=c;g.shadowBlur=18;rr(g,x+9,y+9,X-x-18,Y-y-18,17,null,c,5);g.restore();rr(g,x+9,y+9,X-x-18,Y-y-18,17,null,'#fff',1.6)}},
 snack:{y:474,shape:HOLE.sq(10),ring:['#1b1b1b',4],name:'#1b1b1b',sub:'#c3170f',no:['bh',0,'#c3170f'],chip:['#c3170f','#fff'],
  cell:(g,x,y,X,Y,C,D,m,cm)=>{rr(g,x,y,X-x,Y-y,12,'#c9ccd1');rr(g,x+6,y+6,X-x-12,Y-y-12,8,'#fbfaf4');g.fillStyle='#c3170f';g.fillRect(x+6,Y-14,X-x-12,8);for(let i=0;i<(m?20:13);i++){g.beginPath();g.arc(x+24+i*33,Y-10,2.6,0,7);g.fillStyle='#ffe75e';g.fill()}}},
 bill:{y:466,gap:0,shape:HOLE.sq(4),ring:['#161616',2],name:'#161616',sub:'#c4161c',no:['p',0,'#161616'],chip:['#161616','#f4f1e8'],
  cell:(g,x,y,X,Y,C,D,m,cm)=>{const p=[],n=Math.round((X-x)/24);p.push([x,y],[X,y]);for(let i=n;i>=0;i--)p.push([x+(X-x)*i/n,i%2?Y+8:Y-4]);po(g,p,'#f4f1e8');g.setLineDash([9,7]);g.strokeStyle='#8d887c';g.lineWidth=2.5;g.beginPath();g.moveTo(x+18,y+6);g.lineTo(X-18,y+6);if(!m){g.moveTo(x,y+22);g.lineTo(x,Y-16)}g.stroke();g.setLineDash([])}},
 groovy:{y:470,shape:HOLE.round,ring:['#f0a51f',7],ring2:'#d9501e',name:'#4a1d0c',sub:'#d9501e',no:['bh',0,'#1f6f6b'],chip:['#1f6f6b','#fff1cf'],
  cell:(g,x,y,X,Y,C,D,m,cm)=>{rr(g,x,y,X-x,Y-y,(Y-y)/2,'#fff1cf');rr(g,x+7,y+7,X-x-14,Y-y-14,(Y-y)/2-7,null,m?'#f0a51f':'#1f6f6b',5)}},
 net:{y:470,shape:HOLE.round,ring:['#fff',5],name:'#fff',sub:'#b9f0c4',no:['p',0,'#fff'],chip:['#fff','#0f2a20'],
  cell:(g,x,y,X,Y,C,D,m,cm)=>{rr(g,x,y,X-x,Y-y,10,'#0c2119');g.save();g.beginPath();g.roundRect(x,y,X-x,Y-y,10);g.clip();g.strokeStyle='rgba(255,255,255,.13)';g.lineWidth=2;g.beginPath();for(let i=x-150;i<X+150;i+=26){g.moveTo(i,y);g.lineTo(i+112,Y);g.moveTo(i,y);g.lineTo(i-112,Y)}g.stroke();g.fillStyle=m?C:'#1d5a2c';g.fillRect(x,Y-10,X-x,10);g.restore();rr(g,x+2,y+2,X-x-4,Y-y-4,8,null,'#fff',4)}},
 flood:{y:468,shape:HOLE.sq(12),ring:['#ffe7a0',4],name:'#fffef6',sub:'#ffe08a',no:['p',0,'#ffe08a'],chip:['#ffe7a0','#05070d'],
  cell:(g,x,y,X,Y,C,D,m,cm)=>{rr(g,x,y,X-x,Y-y,8,'#080c17');const f=g.createLinearGradient(0,y,0,Y);f.addColorStop(0,'rgba(255,246,205,.24)');f.addColorStop(1,'rgba(255,246,205,0)');rr(g,x,y,X-x,Y-y,8,f);g.fillStyle=m?C:'#3c4964';g.fillRect(x,Y-8,X-x,8)}},
 mosaic:{y:464,shape:HOLE.px,ring:['#fff',5],name:'#fff',sub:'#ffe9a8',no:['bh',0,'#fff'],chip:['#fff','#141824'],
  cell:(g,x,y,X,Y,C,D,m,cm)=>{rr(g,x,y,X-x,Y-y,4,'#0c101b');const c=m?C:'#3a4560';for(let i=0;i<(X-x-8)/25-.5;i++)for(let j=0;j<5;j++){const a=x+5+i*25,b=y+5+j*24,v=rnd(i*7+j*3+(m?1:60));g.globalAlpha=1;g.fillStyle=c;const w=Math.min(23,X-5-a);g.fillRect(a,b,w,22);g.globalAlpha=.06+v*.14;g.fillStyle='#000';g.fillRect(a,b,w,22)}g.globalAlpha=1}},
 smoke:{y:468,shape:HOLE.round,ring:['#fff',4],name:'#fff',sub:'#ffe0b0',no:['p',0,'#fff'],chip:['#fff','#0a0c14'],
  cell:(g,x,y,X,Y,C,D,m,cm)=>{rr(g,x,y,X-x,Y-y,12,'#12151f');g.save();g.beginPath();g.roundRect(x,y,X-x,Y-y,12);g.clip();const c=m?C:'#5c6a86';for(let i=0;i<9;i++){const a=x+(X-x)*(.05+i*.12),r=60+rnd(i+(m?2:30))*46,f=g.createRadialGradient(a,Y+8,0,a,Y+8,r);f.addColorStop(0,c);f.addColorStop(1,c+(c.length>5?'00':'0'));g.globalAlpha=.6;g.fillStyle=f;g.fillRect(a-r,Y-r,r*2,r)}g.restore()}},
 shutter:{y:468,shape:HOLE.sq(4),ring:['#ffb52e',4],name:'#fff',sub:'#ffc24a',no:['bh',0,'#ffb52e'],chip:['#ffb52e','#12151d'],
  cell:(g,x,y,X,Y,C,D,m,cm)=>{rr(g,x,y,X-x,Y-y,5,'#12151d');for(let j=0;j<5;j++){g.fillStyle='#262b37';g.fillRect(x,y+4+j*25,X-x,2.5);g.fillStyle='#07090e';g.fillRect(x,y+26+j*25,X-x,3)}rr(g,x+2,y+2,X-x-4,Y-y-4,4,null,'#4b5260',4);g.fillStyle=m?'#ffb52e':'#4b5260';g.fillRect(x+4,y+4,8,Y-y-8)}},
 chant:{y:474,shape:HOLE.round,ring:['#fff',5],name:'#fff',sub:'#ffe9a8',no:['bh',0,'#fff'],chip:['#fff','#141824'],
  cell:(g,x,y,X,Y,C,D,m,cm)=>{const c=m?C:'#3a4560';g.fillStyle=c;g.fillRect(x+12,y,X-x-24,Y-y);g.fillStyle='rgba(0,0,0,.1)';for(let i=x+12;i<X-14;i+=6)for(let j=0;j<11;j++)g.fillRect(i,y+j*12+(i/6%2|0?0:4),3,5);g.fillStyle='#fff';g.fillRect(x+12,y+6,X-x-24,4);g.fillRect(x+12,Y-10,X-x-24,4);for(let j=0;j<12;j++){g.fillStyle=j%2?'#fff':c;g.fillRect(x,y+2+j*10.7,12,7);g.fillRect(X-12,y+2+j*10.7,12,7)}}},
 sea:{y:468,shape:HOLE.round,ring:['#7ff0c3',4],name:'#fff',sub:'#a8f5d8',no:['p',0,'#7ff0c3'],chip:['#7ff0c3','#06291f'],
  cell:(g,x,y,X,Y,C,D,m,cm)=>{const f=g.createLinearGradient(x,0,X,0);f.addColorStop(0,'#0b4a37');f.addColorStop(1,'#06291f');rr(g,x+2,y+2,X-x-4,Y-y-4,18,f,'#7ff0c3',3.5);g.fillStyle=m?C:'#2c5a4a';g.beginPath();g.roundRect(x+16,Y-15,X-x-32,6,3);g.fill()}}};
// One cell as a sprite: the plate, the hole, the ring round it.
function rowCell(id,main,calm){const o=ROW[id],w=main?RMAIN:RRIGHT-RLEFT-RMAIN-(o.gap??20);return(g,C,D)=>{const d=RCELL-(main?24:40),x=o.x||22,y=(RCELL-d)/2,c=v=>v==='C'?C:v==='D'?D:v;
 g.save();o.cell(g,0,0,w,RCELL,C,D,main,calm);g.restore();g.save();o.shape(g,x,y,d);g.globalCompositeOperation='destination-out';g.fillStyle='#000';g.fill();g.restore();
 if(o.ring[1]){g.save();o.shape(g,x,y,d);if(o.ring[3]){g.shadowColor=o.ring[3];g.shadowBlur=14}if(o.ring[2])g.setLineDash(o.ring[2]);g.strokeStyle=c(o.ring[0]);g.lineWidth=o.ring[1];g.stroke();g.restore()}
 if(o.ring2){g.beginPath();g.arc(x+d/2,y+d/2,d/2-6,0,TAU);g.strokeStyle=o.ring2;g.lineWidth=4;g.stroke()}}}
// The shirt of a player without a photo, 100 x 92, his number is written on it.
const rowShirt=(g,C)=>po(g,[[33,7],[67,7],[92,19],[86,45],[75,40],[75,83],[25,83],[25,40],[14,45],[8,19]],C,'#fff',3);
function rowPack(id){const o=ROW[id],gap=o.gap??20,d=[106,90],x=o.x||22,sl=o.shape===HOLE.slant,jag=o.shape===HOLE.jag;
 const art={m:rowCell(id,1,0),h:rowCell(id,0,0),shirt:rowShirt};if(o.calm){art.mc=rowCell(id,1,1);art.hc=rowCell(id,0,1)}
 return{fonts:[o.no[0]],pad:2,tint:o.tint||[['C','D'],['C','D'],['#44506a','#323c52']],y:o.y,gap,round:o.shape===HOLE.round?1:0,
  hole:d.map((v,i)=>jag?[x-4,(RCELL-v)/2-4,v+8,v+8]:[x-1,(RCELL-v)/2-1,sl?Math.round(v*1.1)+2:v+2,v+2]),text:d.map(v=>x+v+26+(sl?4:0)),
  ink:{name:o.name,sub:o.sub,chip:o.chip},no:{fl:o.no[0],fh:o.no[0],skew:o.no[1],ink:o.no[2]},art}}
