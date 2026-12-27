/* comp-lux-v1 (jacob 12-26 23:24 KST "전부 이대로 만들기"): the calmer looks of all sets. One deep matte ground, one fine symbol of the competition in lines or
   in a tone of the ground, one accent, plain plates with a hairline. The older busy grounds of lib3.js to lib7.js are replaced here; emblems and cups stay.
   LX: g ground, on words on it, soft small words on it, line hairline on it, acc the one accent on the ground, slab the plate, ink and mu its words,
   ac2 the accent on the plate, r corner, al where the words stand (l c r = the player or the cup on the other side), wo strength of the symbol behind the figures of a win, so in the other scenes. */
ribbon=()=>'';
const MOW=1600,MOH=420,rgm=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
// a symbol drawn in 1600 x 420 fills any box; ax = the part that stays in a narrow one (0 left, 1 right)
const AX={uel:.7,liga:1,sce:1,dsc:1,duel:.82,debut:.95,frost:.95},fillBox=(w,h,i,ax=.5)=>{const s=Math.max(w/MOW,h/MOH);return `<g transform="translate(${n1((w-MOW*s)*ax)} ${n1((h-MOH*s)/2)}) scale(${(s).toFixed(4)})">${i}</g>`};
const ARCHL='<g fill="none" stroke="#f2dfcf"><path stroke-width="3" d="M40 520C300-60 1300-60 1560 520M75 520C322-20 1278-20 1525 520"/><path stroke-width="1.8" d="M75 520L55 489L104 464L88 432L138 412L126 379L177 365L169 330L220 321L217 285L267 282L268 245L318 247L322 210L371 216L380 179L427 189L440 152L486 166L502 130L546 148L567 112L608 133L632 99L672 123L699 90L736 117L766 86L800 115L834 86L864 117L901 90L928 123L968 99L992 133L1033 112L1054 148L1098 130L1114 166L1160 152L1173 189L1220 179L1229 216L1278 210L1282 247L1332 245L1333 282L1383 285L1380 321L1431 330L1423 365L1474 379L1462 412L1512 432L1496 464L1545 489L1525 520"/></g>';
const zig='M1010-20 940 92l70 34-84 104 62 38-92 172';
const STARP='M-4.9 -90.7Q0 -100 4.9 -90.7L23.8 -54.8Q30.6 -42.1 44.8 -39.6L84.8 -32.7Q95.1 -30.9 87.8 -23.4L59.5 5.7Q49.5 16.1 51.5 30.3L57.3 70.5Q58.8 80.9 49.4 76.3L12.9 58.4Q0 52-12.9 58.4L-49.4 76.3Q-58.8 80.9 -57.3 70.5L-51.5 30.3Q-49.5 16.1 -59.5 5.7L-87.8 -23.4Q-95.1 -30.9 -84.8 -32.7L-44.8 -39.6Q-30.6 -42.1 -23.8 -54.8z';
// 유럽 대항전 중계 (nova) is drawn with the others now: one white star, its outline fading out in five fine lines, and a cup with wide ears
K.ucl={n:'챔피언스리그',f:'Montserrat',fw:900,k:'P',kw:900,tro:'ucl',tc:SIL};
EMB.ucl=()=>`<path fill="#fff" transform="translate(50 56) scale(.5)" d="${STARP}"/>`;
TR.ucl=(cx,by,h)=>`<linearGradient id="nvc" gradientUnits="userSpaceOnUse" x1="58" x2="162" y1="0" y2="0">${[[0,'#8d96ab'],[.24,'#e6eaf2'],[.42,'#f7f8fb'],[.62,'#c0c7d6'],[.86,'#7a849b'],[1,'#a5adbf']].map(q=>`<stop offset="${q[0]}" stop-color="${q[1]}"/>`).join('')}</linearGradient><g transform="translate(${n1(cx-110*h/196)} ${n1(by-238*h/196)}) scale(${(h/196).toFixed(4)})"><path d="M66 60C8 40 4 118 78 134M154 60c58-20 62 58-12 74" fill="none" stroke="url(#nvc)" stroke-width="8"/><path d="M62 50h96l-3 34c-3 40-19 62-37 68v26h-16v-26C84 146 68 124 65 84zM58 46h104v7H58zM100 176h20c2 12 10 17 24 21v7H76v-7c14-4 22-9 24-21z" fill="url(#nvc)"/><path d="M64 78h92M66 92h88" stroke="#5d6780" stroke-width=".9" opacity=".7" fill="none"/><path d="M74 204h72v34H74z" fill="#03061f"/><path d="M92 215h36v11H92z" fill="none" stroke="#c9cfdd" stroke-width=".9"/></g>`;
const SY={
 ucl:`<radialGradient id="nvg" cx=".5" cy=".42" r=".5"><stop offset="0" stop-color="#1c2fb4"/><stop offset=".5" stop-color="#101a78"/><stop offset="1" stop-color="#070c33"/></radialGradient><rect x="330" y="-160" width="940" height="700" fill="url(#nvg)"/><g fill="none" stroke-width=".5" transform="translate(800 205) scale(3)">${[1,.93,.86,.79,.72].map((k,i)=>`<path transform="scale(${k})" stroke="${['#8ea2ff','#7fd4ff','#dfe6ff','#b79cff','#6f86ff'][i]}" d="${STARP}"/>`).join('')}</g>`,
 uel:'<path fill="#c94400" d="M1080-20h540v460h-690l130-210z"/><path fill="#a83700" d="M1360-20h260v460h-150l50-240z"/><path fill="none" stroke="#ff7a2b" stroke-width="1.6" opacity=".6" d="M640 330l90-46 70 40 90-52 80 46 90-54 40 24"/>',
 ecl:`<g fill="none" stroke="#00d65b" stroke-width="1.7">${rgm(11,i=>`<path d="M-20 ${150+i*13}C260 ${-10+i*30} 420 ${420-i*12} 760 ${250+i*4}S1240 ${10+i*26} 1640 ${230+i*7}"/>`)}</g>`,
 liga:'<g fill="#d23a33"><path d="M940 0a420 420 0 0 1 420 420H940z"/><path d="M1360 0h260v420a420 420 0 0 1-260-420z"/></g><path fill="#f5b32c" d="M1360 0h210a210 210 0 0 1-210 210z"/>',
 bund:`<g stroke="#9d0711" stroke-width="2">${rgm(17,i=>`<path d="M${i*100} 0v420"/>`)}</g>`,
 seri:'<path fill="#0c479b" d="M0-10h640l-150 440H0z"/><path fill="#1259b8" d="M640-10h330l160 440H490z"/><path fill="#0e4da6" d="M970-10h640v440h-480z"/>',
 fa:ARCHL,
 lc:`<g fill="#0c6a4a">${rgm(8,r=>rgm(30,c=>`<circle cx="${c*56+(r%2)*28}" cy="${r*56+20}" r="${n1(2+c*.22)}"/>`))}</g>`,
 cdr:`<g fill="none" stroke="#d9ab4a" stroke-width="1.5">${rgm(4,i=>`<circle cx="800" cy="-60" r="${250+i*34}" opacity="${n1(.8-i*.16)}"/>`)}</g><circle cx="800" cy="-60" r="224" fill="#8e0f2c"/>`,
 dfb:`<g fill="none" stroke="#1f7a55" stroke-width="1.6">${rgm(9,i=>`<path d="M${-40+i*4} ${40+i*44}q400 ${-50+i*6} 820 6t860 -20"/>`)}</g>`,
 cit:`<g fill="none" stroke-width="1.8"><g stroke="#2aa263">${rgm(3,i=>`<circle cx="800" cy="185" r="${240+i*9}"/>`)}</g><g stroke="#e0585e">${rgm(3,i=>`<circle cx="800" cy="185" r="${274+i*9}"/>`)}</g></g>`,
 shield:`<g fill="none" stroke="#b9c4da" stroke-width="1.6"><circle cx="800" cy="180" r="330"/><circle cx="800" cy="180" r="205"/>${rgm(24,i=>{const a=i*Math.PI/12;return`<path d="M${(800+205*Math.cos(a)).toFixed(0)} ${(180+205*Math.sin(a)).toFixed(0)}L${(800+330*Math.cos(a+.1)).toFixed(0)} ${(180+330*Math.sin(a+.1)).toFixed(0)}"/>`})}</g>`,
 sce:'<circle cx="1384" cy="210" r="204" fill="none" stroke="#e8b321" stroke-width="2"/><circle cx="1384" cy="210" r="188" fill="#d92a0c"/>',
 dsc:`<g fill="none" stroke="#c9a45c" stroke-width="1.4" opacity=".75">${rgm(8,i=>`<path d="M${1250+i*26} 440C${1390+i*22} 380 ${1410+i*20} ${140+i*10} 1640 ${10+i*26}"/>`)}</g>`,
 sci:'<path fill="#d3b678" d="M0-10h640l-150 440H0z"/><path fill="#e6d2a0" d="M640-10h330l160 440H490z"/><path fill="#d3b678" d="M970-10h640v440h-480z"/>',
 duel:`<path fill="#17294f" d="${zig}H1640V-20z"/><path fill="none" stroke="#e9e6e1" stroke-width="3" d="${zig}"/>`,
 frost:`<g fill="none" stroke="#7fb2dc" stroke-width="1.6" stroke-linecap="round">${rgm(2,k=>{const[X,Y,R]=[[1330,170,205],[1060,372,64]][k];return rgm(6,i=>`<g transform="rotate(${i*60+k*14} ${X} ${Y})"><path d="M${X} ${Y}V${Y-R}M${X} ${n1(Y-R*.42)}l${n1(R*.17)} ${n1(-R*.12)}M${X} ${n1(Y-R*.42)}l${n1(-R*.17)} ${n1(-R*.12)}M${X} ${n1(Y-R*.68)}l${n1(R*.2)} ${n1(-R*.15)}M${X} ${n1(Y-R*.68)}l${n1(-R*.2)} ${n1(-R*.15)}"/></g>`)})}</g>`,
 medal:`<g fill="#123c2b">${[[180,520],[620,330],[1000,1270],[1440,1080]].map(q=>`<path d="M${q[0]-14}-10h28L${q[1]+150} 430H${q[1]-150}z" opacity=".75"/>`).join('')}</g>`,
 debut:`<g fill="#e9b03f">${rgm(9,i=>{const a=-Math.PI+(i+.25)*Math.PI/9,b=a+Math.PI/18,R=1700;return`<path d="M1240 470L${(1240+Math.cos(a)*R).toFixed(0)} ${(470+Math.sin(a)*R).toFixed(0)}L${(1240+Math.cos(b)*R).toFixed(0)} ${(470+Math.sin(b)*R).toFixed(0)}z"/>`})}</g><circle cx="1240" cy="470" r="250" fill="#e8562f"/>`};
const LX={
 ucl:{g:'#070c33',on:'#fff',soft:'#b6c1f2',line:'#46508c',acc:'#fff',slab:'#0a1150',ink:'#fff',mu:'#aab5ea',ac2:'#9fd8ff',ac:'#7f9bff',r:0,al:'c',wo:.4,so:.6},
 uel:{g:'#120c09',on:'#fff4ea',soft:'#d9c3b4',line:'#6b5344',acc:'#ff8a3c',slab:'#17100c',ink:'#fff4ea',mu:'#c0aa9c',ac2:'#ff9a55',ac:'#ff5a00',r:0,al:'r',wo:.3},
 ecl:{g:'#06281a',on:'#fff',soft:'#bfe8d0',line:'#3f7a5b',acc:'#00d65b',slab:'#fff',ink:'#062015',mu:'#55705f',ac2:'#007a38',ac:'#00a848',r:14,al:'c',wo:.3,so:0.45},
 liga:{g:'#e5463e',on:'#1b1210',soft:'#3a1512',line:'#a8332c',acc:'#1b1210',slab:'#fff',ink:'#1b1210',mu:'#75605a',ac2:'#c02018',ac:'#1b1210',r:10,al:'l',wo:.55},
 bund:{g:'#b90914',on:'#fff',soft:'#ffd5d5',line:'#dc7a80',acc:'#fff',slab:'#fff',ink:'#141414',mu:'#66635f',ac2:'#b90914',ac:'#141414',r:0,al:'l',wo:1},
 seri:{g:'#0a3f8c',on:'#fff',soft:'#c6dcf8',line:'#5d85bd',acc:'#fff',slab:'#fff',ink:'#0a1a3c',mu:'#5a6a88',ac2:'#0560b4',ac:'#0a62bd',r:0,al:'c',wo:1},
 fa:{g:'#850f16',on:'#fbf4ea',soft:'#efd8cb',line:'#b4686a',acc:'#fbf4ea',slab:'#fbf7f1',ink:'#2b0f10',mu:'#7a5f5a',ac2:'#8e1118',ac:'#8e1118',r:0,al:'l',wo:.3,so:0.3},
 lc:{g:'#064a34',on:'#fff',soft:'#c4e6d6',line:'#5a8a78',acc:'#ffd21f',slab:'#fff',ink:'#0b1a12',mu:'#576b60',ac2:'#c11a12',ac:'#e2231a',r:0,al:'r',wo:.7},
 cdr:{g:'#221c35',on:'#fff',soft:'#d5cce6',line:'#7a6a5c',acc:'#e3bd6a',slab:'#fff',ink:'#221c35',mu:'#6b647c',ac2:'#b0122f',ac:'#d9ab4a',r:8,al:'c',wo:.3,so:0.85},
 dfb:{g:'#07351f',on:'#f4f1e8',soft:'#c3d9cc',line:'#4d6f5d',acc:'#f4f1e8',slab:'#fff',ink:'#0a1f16',mu:'#5d6d62',ac2:'#5a14cc',ac:'#8f55ff',r:0,al:'l',wo:.7,so:0.9},
 cit:{g:'#16233f',on:'#fff',soft:'#c5cede',line:'#53607a',acc:'#fff',slab:'#fff',ink:'#16233f',mu:'#5d6880',ac2:'#0e6b3a',ac:'#2aa263',r:0,al:'c',wo:.45,so:0.55},
 shield:{g:'#0c1a40',on:'#fff',soft:'#c3cce2',line:'#4d5a80',acc:'#ff8f3f',slab:'#fff',ink:'#0b1b45',mu:'#5a6788',ac2:'#b84a00',ac:'#ff7a1a',r:6,al:'l',wo:.22,so:0.3},
 sce:{g:'#0f0d0d',on:'#fff',soft:'#cfc6c0',line:'#514b48',acc:'#e8b321',slab:'#fff',ink:'#15110f',mu:'#6d625c',ac2:'#bb2206',ac:'#d92a0c',r:0,al:'r',wo:0},
 dsc:{g:'#0e0e10',on:'#f7efdc',soft:'#cfc2a4',line:'#635738',acc:'#d8b56a',slab:'#fff',ink:'#14110a',mu:'#6d6450',ac2:'#8a6418',ac:'#c9a45c',r:0,al:'r',wo:.6,so:0.8},
 sci:{g:'#dcc38a',on:'#0a1a3c',soft:'#39466a',line:'#998d72',acc:'#0a1a3c',slab:'#fff',ink:'#0a1a3c',mu:'#5f6476',ac2:'#8a6a22',ac:'#0a1a3c',r:0,al:'c',wo:1},
 duel:{g:'#6f1020',on:'#fff',soft:'#ecd3d6',line:'#a4707a',acc:'#fff',slab:'#fff',ink:'#15161b',mu:'#63656d',ac2:'#a3142a',ac:'#c4122b',r:0,al:'l',wo:.5,so:1},
 frost:{g:'#0c2444',on:'#fff',soft:'#c2d8ec',line:'#456487',acc:'#bfe0fb',slab:'#fff',ink:'#0d2238',mu:'#566a80',ac2:'#0a5fa8',ac:'#5fa6d8',r:10,al:'r',wo:.5,so:0.7},
 medal:{g:'#0a2419',on:'#fff3cf',soft:'#d2c9a4',line:'#6d6741',acc:'#e2b85a',slab:'#0d1f17',ink:'#fff3cf',mu:'#c8c0a0',ac2:'#e2b85a',ac:'#e2b85a',r:0,al:'l',wo:1,so:1},
 debut:{g:'#f2bf55',on:'#16233f',soft:'#3b4256',line:'#b08d49',acc:'#16233f',slab:'#fffaf0',ink:'#16233f',mu:'#666a72',ac2:'#b93515',ac:'#e8562f',r:8,al:'r',wo:.75,so:1}};
// The five calm sets that belong to no competition (화이트, 축구 게임 카드, 터미널, 감독 수첩, 픽셀 타운): the same plan with no symbol and no emblem.
const PLAIN={pure:['P',900,SIL,{g:'#fff',on:'#1d1d1f',soft:'#5f5f65',line:'#d2d2d6',acc:'#1d1d1f',slab:'#f2f2f4',ink:'#1d1d1f',mu:'#5f5f65',ac2:'#0066cc',ac:'#d2d2d6',r:8}],
 fcut:['Montserrat',900,GOL,{g:'#0d1113',on:'#fff',soft:'#b6c0c7',line:'#3a444b',acc:'#0fe06a',slab:'#14181b',ink:'#fff',mu:'#b6c0c7',ac2:'#0fe06a',ac:'#0fe06a',r:4}],
 term:['Big Shoulders Display',900,GOL,{g:'#0a0a0a',on:'#f1e6d3',soft:'#b8a98f',line:'#4a3a20',acc:'#ffa726',slab:'#141210',ink:'#f1e6d3',mu:'#b8a98f',ac2:'#ffa726',ac:'#ffa726',r:0}],
 note:['P',900,GOL,{g:'#33271f',on:'#fbf3dc',soft:'#d0c3a8',line:'#6a5a4b',acc:'#fbf3dc',slab:'#fffcf0',ink:'#23252b',mu:'#5f5948',ac2:'#a3272b',ac:'#c8474a',r:3}],
 pixel:['P',900,GOL,{g:'#101d2c',on:'#f3ead6',soft:'#c6c0a9',line:'#4a5a6c',acc:'#ffc94d',slab:'#14253a',ink:'#f3ead6',mu:'#c6c0a9',ac2:'#ffc94d',ac:'#b79a5e',r:0,rim:'#b79a5e'}]};
for(const id in PLAIN){const[f,fw,tc,x]=PLAIN[id];K[id]={id,n:'',f,fw,tro:'slim',tc,plain:1};LX[id]=Object.assign({al:'l',wo:0,so:0},x);SY[id]=''}
// what is left of the older look: the colours the goal scene, the scorer cells and the boards read
for(const id in LX){const x=LX[id],k=K[id==='bund'?'bun':id];
 Object.assign(k,{lx:x,on:x.on,bg:x.g,ac:x.ac,pa:x.slab,paOn:x.ink,hot:x.ac2,em:x.g,emOn:x.on,sk:0,tilt:0,
  sym:(w,h,o=1)=>o?`<g opacity="${o}">${fillBox(w,h,SY[id],AX[id])}</g>`:'',
  back:(w,h)=>RR(0,0,w,h,x.g)+fillBox(w,h,SY[id],AX[id]),
  pl:(X,Y,w,h,f)=>RR(X,Y,w,h,f,x.r?`rx="${n1(Math.min(x.r,h/2))}"`:'')});}
