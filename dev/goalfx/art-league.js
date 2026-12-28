// goal-bar-v1 (jacob 12-28 '오 이런식이야 이런식으로 더 다듬어바', '대회마다 다 만들자'): the 16 leagues and cups. Each scene is one flat bar that is painted anew for every
// frame by GoalBar.cs + GoalBar.Scenes.cs; a pack here says only which letters it needs, where the bar's foot stands and how large it is, and holds our own drawing of
// the competition for people without a logo of it in their FM folder. The scorer's row under the bar (ROW) is drawn as before. Everything is our own drawing.
{const EMBL=CMP.EMB,box=(x,X,Y,w,h,f)=>{x.fillStyle=f;x.fillRect(X,Y,w,h)},
 grad=(x,X0,X1,st)=>{const g=x.createLinearGradient(X0,0,X1,0);st.forEach((c,i)=>g.addColorStop(i/(st.length-1),c));return g},
 under=(c,h=6)=>(q,x,y,X,Y)=>{q.fillStyle=Array.isArray(c)?grad(q,x,X,c):c;q.fillRect(x,Y-h,X-x,h)},
 // id, its emblem (none: the scene writes its name itself), the bar's letters, the row's figures and how far they lean, the row
 bar=(id,mark,fonts,nf,sk,w)=>{const p=mark&&CMP.pic(id+'bar',-3,-3,106,106,()=>EMBL[mark]());
  FX[id]={bar:[w.y-10,1.05],fonts:[...new Set([...fonts,'p'])],pad:6,tint:[['C','D'],['C','D'],['#4a5168','#2b3142']],word:{fl:fonts[0],fh:'p'},num:{fl:fonts[0],fh:'p'},art:p?{em:q=>q.drawImage(p,0,0,200,200)}:{},nodes:[]};
  ROW[id]={y:w.y,gap:10,shape:w.round?HOLE.round:HOLE.sq(w.r||0),ring:[w.bg,0],name:w.name,sub:w.sub,no:[nf,sk,w.name],chip:[w.sub,w.bg],
   cell:(q,x,y,X,Y,C,D,main)=>{rr(q,x,y,X-x,Y-y,w.r||0,w.bg);q.save();q.beginPath();q.roundRect(x,y,X-x,Y-y,w.r||0);q.clip();box(q,x,y,RCELL+(main?6:-8),Y-y,C);if(w.line)w.line(q,x+RCELL+(main?6:-8),y,X,Y);q.restore()}}};

bar('isle','epl',['of'],'ss',0,{y:440,r:14,bg:'#f3eff7',name:'#2a0838',sub:'#6a1fc0',line:(q,x,y,X,Y)=>{q.fillStyle=grad(q,x,x+16,['#05e3ff','#a24dff']);q.fillRect(x,y,12,Y-y)}});
bar('nova','ucl',['o6'],'of',0,{y:404,bg:'#070c47',name:'#fff',sub:'#7ff0ff',line:under(['#19e0ff','#ff1fb4','#ffe14a','#19f0ff'],5)});
bar('roar','uel',['of'],'bs',0,{y:404,bg:'#1a1a1b',name:'#fff',sub:'#ff7a1a',line:under('#ff7a1a',5)});
bar('road','ecl',['of'],'fg',0,{y:404,r:8,bg:'#1a1d1b',name:'#fff',sub:'#2bea5e',line:under('#2bea5e',5)});
bar('liga','liga',['fg'],'fg',0,{y:414,bg:'#fff',name:'#14121f',sub:'#cf2a23',line:under('#ff4b44',5)});
bar('sce','sce',['ub'],'ub',0,{y:414,bg:'#fff',name:'#14121f',sub:'#b00a1b',line:under('#ffc400',5)});
bar('bund','bund',['mo','fg'],'b9',0,{y:420,bg:'#ececee',name:'#141414',sub:'#bd0010',line:under('#d3010c',6)});
bar('dsc','',['ub'],'bo',0,{y:420,bg:'#14110a',name:'#f7efdc',sub:'#d8b56a',line:under('#d8b56a',6)});
bar('seri','seri',['ss'],'mo',0,{y:404,bg:'#fff',name:'#0a1a3c',sub:'#1a4fd0',line:under('#19d5f5',5)});
bar('coppa','cit',['of'],'b9',0,{y:404,bg:'#fff',name:'#0a1a3c',sub:'#00713a',line:under(['#008c45','#008c45','#cd212a'],5)});
bar('sci','sci',['ss'],'mo',0,{y:404,bg:'#fff',name:'#0a1a3c',sub:'#8a6a22',line:under('#dcc38a',5)});
bar('facup','fa',['mo'],'b9',0,{y:440,bg:'#f6f7f8',name:'#1a1416',sub:'#c8102e',line:under('#c8102e',5)});
bar('shield','shield',['mo'],'fg',0,{y:440,r:6,bg:'#f6f7f8',name:'#1a1416',sub:'#b84a00',line:under('#e8640a',5)});
bar('lcup','lc',['mo'],'b9',.16,{y:404,bg:'#fff',name:'#0a1a33',sub:'#0b6b3a',line:under('#34d870',6)});
bar('copa','cdr',['b8'],'ao',0,{y:434,bg:'#fff',name:'#17163d',sub:'#c4001f',line:under('#e4082f',5)});
bar('pokal','dfb',['b8'],'ub',0,{y:414,bg:'#012023',name:'#f4faf6',sub:'#a8e6c8',line:under('#a8926a',6)});
}
