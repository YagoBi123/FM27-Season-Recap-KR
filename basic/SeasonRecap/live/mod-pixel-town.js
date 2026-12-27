(()=>{
'use strict';
function townClub(Y,art){
 let ui=null,ticket=null;
 const identity=d=>JSON.stringify([d.career,d.club]),playing=d=>!d?.career||!d.club||d.archive||!d.gameDate||Y.state.noClub||Y.matchOn?.()||(d.liveMatch?.match?.live&&!d.liveMatch.match.done);
 function load(d){
  let quality='auto';try{const q=clubVault(Y,d,'club13').get();if(q)quality=q.world?.safe?'lite':q.quality}catch(_){}
  return {p:{quality}}
 }
 function close(){ticket=null;ui?.close()}
 function sync(d,hide){if(hide||playing(d)){if(ticket||ui?.active())close();return}ui?.sync(d,false)}
 function open(tab,back){
  const d=Y.state.data;if(ticket||playing(d))return;
  const mark=ticket=[identity(d),d.gameDate,d.season];
  Y.loadMod('townhub',()=>{
    if(ticket!==mark)return;
    ticket=null;const a=Y.state.data;
    if(playing(a)||identity(a)!==mark[0]||mark[1]!==a.gameDate||mark[2]!==a.season||document.documentElement.dataset.uiskin!=='pixel-town')return;
    ui??=Y.mods.townhub.create(Y,art);ui.open(tab,back)
  },()=>{ticket=null;Y.toast?.('📖','구단 본부를 열지 못했어요','잠시 후 다시 열어 주세요.')})
 }
 return {load,open,close,sync,identity,playing,active:()=>!!(ticket||ui?.active())}
}

// Coordinates are contact points, measured on each painting's native grid.
// [x, y, dwell in seconds] -> percentage polyline, arc-length time incl. stops.
// All 8 horizons, hour/season passes & registered stadium plates share the kerbs.
const avenue={
 west:[[-12,335],[42,351],[112,373],[162,390,.65],[240,416],[288,432],[311,433],[306,415]],
 gate:[[660,292],[612,311],[557,343],[492,374,.7],[404,411],[356,431],[332,433],[336,410]],
 plaza:[[729,496],[707,493],[676,483],[642,474,.9],[606,464],[584,457],[568,454]],
 front:[[420,456],[489,479],[578,505,.8],[646,528],[732,553],[779,566]],
 // Tyre centres traced on the 1280 x 720 home plate. The near lane ends
 // before the dock, the far lane never crosses behind the clubhouse facade.
 south:[[-28,415],[0,425],[64,449],[170,489],[246,516],[270,524],[390,554],[420,562]],
 north:[[652,510],[610,524],[560,540],[520,552],[488,560]],
 turn:[[893,393],[858,409],[822,426]],
 rail:[[493,131],[568,132],[656,134],[726,135,1.4],[812,136]],
 ferry:[[0,24.7],[20,25.4],[43,24.7],[63,25.5],[96,24.9]],
 birds:[[-7,14],[21,19],[42,12],[61,15],[85,9],[108,15]]
};
const horizons={hill:['rail',0],port:['ferry',2],coast:['ferry',3],capital:['ferry',4],green:['field',1],metro:['city',-2],mill:['town',4],alps:['peak',-2]};
const commuters={
 // x,y,w,h, nominal width in % of the viewport
 fan:[0,0,12,19,1.13],car:[0,20,36,31,4.3],cab:[36,20,36,31,4.15],
 bus:[72,20,56,45,6.3],coach:[128,20,56,45,6.3],rail:[0,64,120,13,12.5],
 ferry:[122,65,43,14,4.6],gull:[0,82,16,9,1.12],flat:[24,82,32,16,4.7],liner:[60,82,60,21,9.7],
 awning:[0,102,168,26,18.7],fleck:[0,0,1,1,.32]
};
const motionPref=matchMedia('(prefers-reduced-motion: reduce)');
const calm=()=>document.hidden||!document.hasFocus()||Y.matchOn?.()||motionPref.matches;
// One foreground scene. Only trusted clicks or keys can grant a start, including on first mount.
// Changing focus, returning from a match or receiving a fresh snapshot never grants one.
let replayAt=-Infinity; // Fable 6 R-3: a click replays the finished town walk at most every 45 s (new scenes still start)
let epoch=0,motionAt=-Infinity, motionData='', journey=null, wakeFrame=0;
function freezeTown(){
 epoch++;motionAt=-Infinity;journey?.stop();cancelAnimationFrame(wakeFrame);wakeFrame=0
}
function freshTown(d){
 const key=JSON.stringify([d.career,d.club,d.season,d.gameDate,d.version]);
 if(key!==motionData){if(motionData)freezeTown();motionData=key}
}
function wakeTown(e){
 if(!e.isTrusted||e.repeat||calm())return;
 motionAt=performance.now();
 if(!wakeFrame)wakeFrame=requestAnimationFrame(()=>{
  wakeFrame=0;if(journey&&!journey.box.isConnected){journey.stop();journey=null}
  if(journey&&!journey.visible())journey.stop();else if(journey&&performance.now()-replayAt>45000){replayAt=performance.now();journey.play()}
 })
}
const canStart=()=>performance.now()-motionAt<=1500&&!calm();

// Tiny pavement sprites are painted once per mounted actor. Their front faces
// down-right; an east-side approach mirrors the whole vehicle and its shadow.
// Both templates put the middle of the tyre contact patch at (50%,70%).
function roadBody(kind,kit,night){
 const bus=kind==='coach'||kind==='bus',cab=kind==='cab';
 const cv=document.createElement('canvas');cv.width=bus?74:52;cv.height=bus?55:34;
 cv.setAttribute('aria-hidden','true');cv.dataset.vehicle=kind;
 const g=cv.getContext('2d'),l=bus?48:32,w=bus?21:16,base=bus?34:21;
 const black='#151529',tyre='#090f1e',dark='#223346',glass=night?'#d89546':'#467392';
 const stripe=bus&&/^#[a-f0-9]{6}$/i.test(kit)?kit:'#116e77';
 const body=bus?'#d4dfdf':cab?'#e69727':'#ab2944',rim=bus?'#fff2ce':cab?'#ffeb8c':'#ff9a81';
 const hood=bus?'#fffae5':cab?'#ffc638':'#e0484b',light=night?'#fff9a4':'#ffefbd';
 const y=(u,v)=>base+Math.round(.36*(u-v));
 function px(x,t,a,b,c){g.fillStyle=c;g.fillRect(x,t,a,b)}
 function side(a,b,z,h,c){for(let u=a;u<b;u++)px(u+2,y(u,0)-z-h,1,h,c)}
 function nose(a,b,z,h,c){for(let v=a;v<b;v++)px(l+2+v,y(l,v)-z-h,1,h,c)}
 function roof(a,b,c,d,z,col){
  for(let m=a+c;m<b+d-1;m++){
   const p=Math.max(a,m-d+1),q=Math.min(b-1,m-c),t=y(p,m-p);
   px(m+2,t-z,1,y(q,m-q)-t+1,col)
  }
 }
 function wheel(u,v){
  const x=u+2+v,t=y(u,v)-2;
  px(x-2,t-4,5,8,tyre);px(x-3,t-3,7,6,tyre);px(x-2,t-2,4,4,'#72859b');
  px(x-1,t-2,2,1,'#fff3c9');px(x-1,t-1,2,2,dark)
 }
 const h=bus?26:10;
 roof(-1,l+2,0,w,0,'#130e2780');wheel(l-5,w-2);
 side(0,l,1,h,black);nose(0,w,1,h,black);roof(0,l+1,0,w,h+1,black);
 side(1,l-1,4,h-4,body);nose(1,w-1,4,h-4,hood);
 roof(1,l,1,w-1,h+1,hood);roof(2,l-1,w-3,w-2,h+1,rim);
 side(1,l-1,8,1,rim);side(1,4,6,2,'#ed3d32');
 if(bus){
  side(1,l-1,4,4,stripe);nose(1,w-1,4,4,stripe);
  side(1,l-1,11,13,dark);nose(1,w-1,10,14,dark);
  for(let u=2;u<l-4;u+=6){side(u,u+5,13,9,glass);side(u,u+5,20,2,night?light:'#94c5ce');side(u+1,u+2,14,5,'#fff4d645')}
  for(const u of [16,38]){side(u,u+6,3,20,black);side(u+1,u+5,7,14,glass);side(u+2,u+3,7,14,dark)}
  nose(2,w-2,13,8,glass);nose(3,7,14,6,'#b7dbdb70');nose(6,15,22,1,light);
  roof(6,19,5,16,h+2,'#708892');roof(7,19,6,16,h+3,'#e8ecd9');
  for(let j=25;j<38;j+=3)roof(j,j+1,6,16,h+2,'#8a9c9b')
 }else{
  // Stepped bonnet, sloping windscreen and two visible side windows.
  for(let z=0;z<6;z++){
   const a=4+Math.floor(z*.56),b=26-Math.floor(z*.78);
   roof(a,b,2,w-2,11+z,black);
   if(z>0&&z<5){roof(b-3,b-1,3,w-3,11+z,'#507c96');roof(b-2,b-1,5,8,11+z,'#a2cccc')}
  }
  roof(8,22,3,w-3,16,hood);roof(9,20,4,5,16,rim);
  for(let i=0;i<5;i++){
   const a=4+Math.floor(i*.6),b=24-Math.floor(i*.6);
   side(a,b,10+i,1,black);side(a+1,13,10+i,1,glass);side(14,b-1,10+i,1,glass)
  }
  side(5,24,9,1,rim);side(13,14,4,4,black);side(15,18,8,1,black);
  if(cab){roof(11,16,6,11,17,black);roof(12,16,6,10,18,light);for(let i=4;i<28;i+=4)side(i,i+2,6,2,dark)}
 }
 nose(1,5,6,2,light);nose(w-5,w-1,6,2,light);nose(5,w-5,5,2,dark);
 nose(2,w-2,3,1,'#859aad');nose((w>>1)-2,(w>>1)+2,3,1,rim);
 wheel(bus?8:6,0);wheel(l-(bus?8:6),0);
 return cv
}

// A sky pass borrows one slot from the same foreground journey.
// No wake-up timer. An elapsed cooldown never creates its own playback permission.
let skyNext5=0,skyTurn5=0;
function crossSky5(box,v){
 const now=performance.now(),d=Y.state.data;
 if(now<skyNext5||!canStart()||!d?.club||d.archive||v.move==='off'||document.querySelector('dialog[open]')||
   ['rain','snow','mist'].includes(v.effect)||!box.isConnected)return null;
 const balloon=skyTurn5%2===1;
 const craft=document.createElement('div');craft.className='pt-air5 '+(balloon?'hotair':'tow');
 const swatch=(s,f)=>/^#[0-9a-f]{6}$/i.test(s||'')?s:f;
 const c=swatch(d.color||d.clubColor,'#07716d'),alt=swatch(d.color2,'#ffcf61');
 craft.style.setProperty('--pc-team5',c);
 craft.style.setProperty('--pc-trim5',c.toLowerCase()===alt.toLowerCase()?'#ffd471':alt);
 // Rasterize one original sprite at its natural pixel grid. Only its parent transforms.
 const sprite=document.createElement('canvas');sprite.width=balloon?34:57;sprite.height=balloon?46:23;
 const g=sprite.getContext('2d'),edge='#29233e',cream='#fff3d3',sun='#ffd676';
 const rect=(x,y,w,h,fill)=>{g.fillStyle=fill;g.fillRect(x,y,w,h)};
 if(balloon){
  // Silk gores taper into a reinforced throat and wicker basket.
  for(let y=0;y<32;y++){
   const r=y<16?Math.round(Math.sqrt(256-(y-16)**2)):Math.round(16-.025*(y-15)**2-.4*(y-15));
   const k=Math.max(3,r);
   rect(17-k,y,2*k,1,edge);
   if(y<1||y===31)continue;
   for(let x=1-k;x<k-1;x++){
    const z=x/k;
    const band=Math.floor((z+1)*4.5);
    rect(x+17,y,1,1,y===9||y===23||y===24?cream:band%2?alt:c);
    if(z>.31||y>25)rect(x+17,y,1,1,z>.72?'#151a43a8':'#161c463c');
    if(z<-.23&&z>-.6&&y<17)rect(x+17,y,1,1,'#fff5cc55')
   }
  }
  rect(12,31,10,2,edge);rect(13,31,8,1,sun);
  rect(13,32,1,6,edge);rect(20,32,1,6,edge);rect(16,33,2,3,'#f48144');
  rect(12,37,10,3,edge);rect(13,39,8,5,edge);rect(13,38,8,1,sun);rect(14,40,6,3,'#ae633e');rect(14,40,2,2,'#f1b762')
 }else{
  const flag=document.createElement('span');flag.textContent=String(d.club);flag.dir='auto';craft.append(flag);
  const line=document.createElement('i');craft.append(line);
  rect(4,5,4,9,edge);rect(2,4,6,4,edge);rect(3,5,4,2,c);
  for(let j=0;j<6;j++){rect(6+j,6+j,4,2,edge);rect(6+j,7+j,3,1,alt)}
  rect(3,10,43,5,edge);rect(20,8,27,9,edge);rect(30,5,11,5,edge);rect(41,7,2,3,edge);rect(46,10,4,5,edge);
  rect(6,11,41,2,cream);rect(19,13,27,2,c);rect(22,15,22,1,alt);rect(31,6,8,3,'#7dc3de');rect(32,6,2,2,cream);rect(36,6,1,3,edge);rect(40,8,2,2,'#85d5f8');
  for(let j=0;j<7;j++){
   const x=19+j;rect(x,j+1,9,2,edge);rect(x+1,j+2,6,1,j===1?alt:c);
   rect(x,21-j,10,2,edge);rect(x+1,21-j,8,1,j===1?alt:cream)
  }
  rect(28,13,9,3,edge);rect(28,13,7,1,cream);
  rect(48,11,5,3,edge);rect(51,5,1,15,edge);rect(52,6,1,12,cream);rect(50,11,5,3,alt)
 }
 craft.append(sprite);box.append(craft);
 skyTurn5++;skyNext5=now+60000+Math.floor(Math.random()*120001);
 craft.addEventListener('animationend',()=>craft.remove(),{once:true});
 return craft
}


function promenade(host,v,quality,site='city',lots=[]){
 const city=site==='city',town=site==='town',night=v.hour==='night',lite=quality==='lite',still=lite||v.move==='off';
 const [w,h]=city?(v.red9?[1280,720]:[900,563]):town?[576,250]:[704,366];
 const [district,rise]=horizons[v.map]||horizons.hill,flow=[],layers=new Map();let countActors=0;
 const box=document.createElement('div');
 box.className='pt-journey '+site+(night?' afterdark':'');box.setAttribute('aria-hidden','true');
 host.append(box);
 function track(name){
  if(layers.has(name))return layers.get(name);
  const group=document.createElement('div');group.className='pt-track '+name;
  const depth=document.createElement('div');depth.className='pt-depth';group.append(depth);box.append(group);layers.set(name,depth);return depth
 }
 function add(kind,path,seconds,phase=0,lane='street',variant=0,mul=1){
  if(countActors++>=(city?48:49))return;
  const [x,y,cw,ch,width]=commuters[kind],walk=kind==='fan',bird=kind==='gull',fx=kind==='fleck';
  const unit=width*mul/cw,car=['car','cab','bus','coach','flat','liner'].includes(kind);
  const motor=city&&car;
  const e=document.createElement('i'),strip=document.createElement('b'),tile=document.createElement('i');
  e.className='pt-actor '+kind+(car?' motor':'')+(fx?' '+(v.win?'confetti':v.effect):'');
  e.style.cssText='--unit:'+unit+'cqw;--col:'+(-x-(walk?variant%4*48:0))+';--row:'+(-y)+';width:'+(cw*unit)+'cqw;height:'+(ch*unit)+'cqw';
  if(motor){
   const cv=roadBody(kind,v.paint,night),span=(kind==='coach'||kind==='bus')?5.75:3.95;
   e.append(cv);e.style.width=span+'cqw';e.style.height=(span*cv.height/cv.width)+'cqw';
  }else if(fx){e.style.setProperty('--swatch',['var(--shirt)','#ffdc77','#fff7d7','#f06751'][variant%4])}
  else{strip.append(tile);e.append(strip)}
  track(lane).append(e);
  const points=path.map(([a,b,wait=0])=>[100*a/(motor?1280:w),100*b/(motor?720:h),wait]);
  const seg=[];let dist=0,delay=0;
  for(let i=1;i<points.length;i++){
   const a=points[i-1],b=points[i];
   const len=Math.hypot((b[0]-a[0])*w,(b[1]-a[1])*h);
   if(len){seg.push({a,b,len});dist+=len;delay+=b[2]}
  }
  let t=0;
  for(const s of seg){s.t=t;s.end=t+(seconds-delay)*s.len/dist;t=s.end+s.b[2];s.until=t}
  const flip=(points.at(-1)[0]<points[0][0]?-1:1),ground=walk||car;
  const pose=now=>{
   const clock=(phase*seconds+now)%seconds,s=seg.find(z=>clock<z.until)||seg.at(-1);
   const stop=clock>=s.end,f=Math.min(1,(clock-s.t)/(s.end-s.t));
   const X=s.a[0]+f*(s.b[0]-s.a[0]),Z=s.a[1]+f*(s.b[1]-s.a[1]);
   let visible=Math.min(1,clock*3,(seconds-clock)*3);
   // Footprints in the editable village always follow the actual lot placement.
   if(town&&ground&&lots.some(([x,y])=>Z*h/100<y+1&&Z*h/100>y-40&&Math.abs(X*w/100-x)<27))visible=0;
   if(motor){
    visible=Math.max(0,Math.min(1,(clock-.06)*3,(seconds-clock-.06)*3));
    const size=Math.max(.76,Math.min(1.06,.76+(Z-54)*.012));
    return {opacity:visible,transform:'translate('+X.toFixed(3)+'cqw,'+Z.toFixed(3)+'cqh) scale('+(flip*size).toFixed(4)+','+size.toFixed(4)+') translate(-50%,-70%)'}
   }
   const size=ground?(.48+Z*.0069)*(town?1.34:city?1:1.18):bird?.72+Z*.012:1;
   const transform='translate('+X.toFixed(3)+'cqw,'+Z.toFixed(3)+'cqh) scale('+(flip*size)+','+size+') translate(-50%,-100%)'+(fx?' rotate('+(v.effect==='rain'&&!v.win?14:clock*72)+'deg)':'');
   return {opacity:visible,transform}
  };
  Object.assign(e.style,pose(0));
  // Preserve the crowd as scenery. Only foreground silhouettes travel.
  if(!still&&(walk?flow.filter(x=>x.walk).length<3:fx?flow.filter(x=>x.fx).length<4:!bird||flow.filter(x=>x.bird).length<2))
   flow.push({e,tile,walk,bird,fx,unit,pose,seconds,phase})
 }
 const pct=pts=>pts.map(([x,y,t])=>[x*w/100,y*h/100,t]);
 // Season actors share the same finite motion gate, viewport and actor cap.
 const mood=city?v.mood:'',hush=['01','06','down'].includes(mood),rush=['02','05'].includes(mood);
 const ramp=mood==='derby'||mood==='final'?4-v.days:0;
 const pop=({'01':3,'02':19,'03':11,'04':15,'05':15,'06':2,'07':10,'08':9,win:18,rise:15,down:2,safe:6,derby:7+ramp*3,final:8+ramp*3})[mood];
 const count=lite?Math.min(3,pop||3):(pop||(v.match||v.win?16:7))+(quality==='high'&&!hush?5:0);
 function crowd(paths){
  for(let i=0;i<count;i++){
   const path=i===0&&city&&v.to9?
     (v.red9?(v.to9==='train'?[[360,510],[271,537],[176,553],[110,549,.5],[91,540]]:[[432,527],[396,518],[368,514,.4],[358,500]])
             :(v.to9==='train'?avenue.west.slice(0,6).reverse():avenue.west))
     :paths[i%paths.length],rev=!v.win&&!v.match&&Math.floor(i/paths.length)%2;
   const route=(rev?path.slice().reverse():path).map(([x,y,t])=>[x,y+(i%3-1)*(town?1:2.2),t]);
   add('fan',route,(hush?35:rush?11:mood==='03'?14:19)+i%4*2,(.11+i*.381966)%1,'street',i,city?1:1.24)
  }
 }
 if(city){
  if(v.red9){
   // The B+ painting already contains a train and both parked cars.
   // Keep the road crossing clear. No new actor, timer or redraw loop.
   const curb=[[239,545],[269,548],[314,533],[349,520,.4],[377,510]];
   const east=[[598,544],[651,555],[707,572],[783,591],[843,603]];
   const steps=[[1000,553],[1052,572,.5],[1098,570],[1101,546]];
   const gate=[[367,511],[402,518],[449,519],[467,508]];
   crowd(v.match?[gate,east,steps]:[curb,east,steps,gate]);
   if(!hush&&v.route!=='parked')add(v.route==='parade'?'bus':v.route==='coach'?'coach':'cab',[[534,561],[611,588],[688,612]],12,.25,'road')
  }else{
  if(district==='rail'){
   add('rail',avenue.rail,rush?10:hush?32:17,.47,'viaduct');
   const depot=document.createElement('i');depot.className='pt-station';track('depot').append(depot)
  }else if(district==='ferry'&&!lite)add('ferry',pct(avenue.ferry),42,.7,'bay',0,.83);
  // Match traders occupy the east road and part of the south curb.
  // A stationary away coach already occupies the short east lane on finals/derbies.
  if(!hush)add(v.route==='parade'?'bus':'cab',v.match?avenue.south.slice(0,5):avenue.south,v.match?9:14,v.match?.62:.57,'road');
  if(!lite&&!hush&&v.route!=='parked'){
   const away=v.route==='coach';
   add(away?'coach':'car',v.match?avenue.turn:avenue.north,v.match?6:9,away?.56:.42,'road')
  }
  const {west,gate,front,plaza}=avenue;
  crowd(v.match?[west,gate,west,gate,plaza]:[west,gate,plaza,front])
  }
 }else if(town){
  add('rail',[[-65,58],[106,58,.6],[310,58],[637,58]],20,.17,'trestle',0,1.3);
  add('flat',[[-26,150],[152,150,.8],[288,150],[609,150]],16,.22);
  if(!lite){
   add(v.win||v.match?'liner':'flat',[[618,158],[482,158],[316,158,1.25],[20,158],[-40,158]],20,.28);
   add('flat',[[602,219],[455,219,.8],[143,219,.6],[-22,219]],16,.63);
   add('ferry',[[-33,240],[170,241],[332,239],[606,240]],35,.59,'canal',0,1.55)
  }
  crowd([[[-5,141],[145,140],[238,139,.8],[289,134],[289,126]],[[584,139],[415,141],[380,137,.6],[319,135],[319,126]],[[0,204],[139,206,.7],[324,204],[580,206]]])
 }else{
  const l=[[36,183],[111,219,.7],[189,260],[264,297],[344,336]],r=l.map(([x,y,t])=>[704-x,y,t]);
  crowd([l,r]);if(!lite){add('car',l,14,.42);add('cab',r.slice().reverse(),14,.32)}
 }
 if(!lite&&!night&&v.effect!=='rain')for(let i=0;i<(district==='ferry'?5:3);i++){
  const wing=pct(avenue.birds.map(([x,y])=>[x+i*1.37,y+rise+(i%2)*1.25+i*.3]));
  add('gull',wing,35,.48,'sky',i,city?1:1.32)
 }
 const fx=v.win||['snow','rain','leaves','petals'].includes(v.effect);
 if(fx)for(let i=0;i<(lite?3:v.win?20:quality==='high'?18:12);i++){
  const x=(i*47.37+5)%111;
  add('fleck',pct([[x,-3],[x-3,28],[x-(v.effect==='rain'?7:2),60],[x-12,103]]),v.effect==='rain'&&!v.win?1.7+i%3*.24:5+i%6,(i*.617+.17)%1,'air',i)
 }
 const visible=()=>box.isConnected&&(city?!document.querySelector('dialog[open]'):!!box.closest('dialog[open]'));
 let runs=[],timer=0,craft5=null;
 const stop=()=>{craft5?.remove();craft5=null;clearTimeout(timer);for(const a of runs)a.cancel();runs=[]};
 function play(){
  if(runs.length||!flow.length||!visible()||!canStart())return;
  stop();if(city&&!lite&&!still&&!hush&&!mood&&box.closest("[data-scenery]"))craft5=crossSky5(box,v);replayAt=performance.now(); // Fable 7 S-2: every run that starts (opening one too) stamps the 45 s replay gap
  // Six samples per 1.5 s, subdivided into five 50 ms compositor steps each.
  // Split the seam of a loop so a car never flies back through the stadium.
  for(const a of flow){
   const {e,pose,seconds,phase,walk,bird,unit,tile}=a;
   if(!a.frames){
    const frames=[],ticks=290;
    for(let n=0;n<=ticks;){
     const wrap=Math.max(1,Math.ceil(seconds*(1-((phase+n/20/seconds)%1))*20-1e-7));
     const span=Math.min(5,wrap<=5?Math.max(1,wrap-1):5,Math.max(1,ticks-n));
     frames.push({...pose(n/20),offset:n/ticks,easing:'steps('+span+',end)'});n+=span
    }
    a.frames=frames
   }
   runs.push(e.animate(a.frames,14500));
   if(walk||bird){
    const f=bird?[0,1]:[0,1,2,1],period=bird?600:400;
    const frames=f.map(q=>({transform:bird?'translateY('+(-q*10*unit)+'cqw)':'translateX('+(-q*12*unit)+'cqw)',easing:'steps(1,end)'}));
    frames.push(frames[0]);runs.push(tile.animate(frames,{duration:period,iterations:14500/period}))
   }
  }
  const deadline=performance.now()+14500;
  const check=()=>{
   const left=deadline-performance.now();
   if(left<=0||!visible()||calm()){stop();return}
   timer=setTimeout(check,Math.min(left,160))
  };
  timer=setTimeout(check,160)
 }
 journey?.stop();journey={box,visible,play,stop};play()
}


// A painted pixel street. Cached while mounted. Motion uses only CSS transforms.
function townArt13(getView,link){
 const seasons={spring:'봄',summer:'여름',fall:'가을',winter:'겨울'};
 function model(d,m,p){
  const a=getView(),c=d.crowd||{},cup=m.cups.find(x=>x.s===m.season),next=m.next[0],match=!!next&&next.date.slice(0,10)===m.today;
  const run=m.games.slice(0,3),known=m.seasons.find(x=>x.club===d.club&&x.season===d.season)?.outcome;
  const lv=a.story?.stage??Math.min(5,Math.max(1,a.lv||1)+(c.average>=20000?1:0)+(a.wins?.length?1:0));
  const voice=cup?cup.n+' 우승! 우승 버스가 광장을 지나가요.':match?next.opp+'전이 열리는 날이에요. '+(next.home===true?'홈구장으로 함께 가요!':next.home===false?'원정 열차를 타러 가요!':'응원할 준비 됐나요?'): /^(승격|강등)( 확정)?$/.test(known||'')?(known.startsWith('승격')?'승격 기념 깃발을 걸었어요!':'다음 시즌에도 함께 응원해요.'):run.length===3&&run.every(x=>x.res==='W')?'최근 세 경기 모두 승리! 펍에 오늘도 자리가 없겠어요.':run.length===3&&run.every(x=>x.res==='L')?'세 경기 연속 패배해도 우리 응원은 멈추지 않아요.':next?'다음 상대는 '+next.opp+'예요. 주간지 한 부 가져가세요.':'역 앞에서 구단의 지난 발자취를 둘러보세요.';
  return {...a,lv,win:!!cup,match,host:cup?'퍼레이드 진행자':match?'서포터':'가판대 주인',voice,on:[true,lv>=2,lv>=3,lv>=4||!!cup],desc:seasons[a.s]+' · '+({day:'낮',night:'밤',gold:'노을'})[a.hour]+'　/　'+(match?next.opp+'전　/　':'')+'거리와 건물은 테마 연출입니다.'}
 }
 const col=d=>/^#[0-9a-f]{6}$/i.test(d.color||d.clubColor)?d.color||d.clubColor:'#8c284c';
 function draw(c,d,t,p,lots){
  const w=c.width=576,h=c.height=250,g=c.getContext('2d'),night=t.hour==='night',gold=t.hour==='gold',winter=t.s==='winter',holiday=String(d.gameDate).slice(5,7)==='12';
  const k=col(d),ink='#281f3e',cream='#fff0bc',sun='#ffce66',lit=night?'#ffdd83':'#93d3e6',grass=winter?'#c4d9e3':'#669e68',roof=winter?'#fff9ee':'#a33e42';
  let seed=13;for(const s of d.club+t.map)seed=(seed*31+s.charCodeAt(0))>>>0;
  const rnd=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n)};
  const r=(x,y,w,h,f)=>{g.fillStyle=f;g.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))};
  const b=(x,y,w,h,f)=>{r(x-1,y-1,w+2,h+2,ink);r(x,y,w,h,f)};
  const dot=(x,y,s,f)=>{for(let j=-s;j<=s;j++){let n=Math.round(Math.sqrt(s*s-j*j));r(x-n,y+j,n*2+1,1,f)}};
  const fill=(f,a)=>{g.fillStyle=f;g.beginPath();a.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fill()};
  const letters=(x,y,f,n,size=7)=>{g.textAlign='center';g.font='bold '+size+'px monospace';g.fillStyle=f;g.fillText(n,x,y)};
  const sky=g.createLinearGradient(0,0,0,64);
  sky.addColorStop(0,night?'#161935':gold?'#7562ac':'#449be3');sky.addColorStop(.68,night?'#535088':gold?'#ff9072':'#b9e5f7');sky.addColorStop(1,night?'#c76b84':'#ffe2ad');r(0,0,w,70,sky);
  // Canal district. All illumination is baked into the static painting.
  const haze=(x,y,n,f)=>{const a=g.createRadialGradient(x,y,0,x,y,n);a.addColorStop(0,f);a.addColorStop(1,'#ffdb7900');r(x-n,y-n,n*2,n*2,a)};
  haze(night?85:468,19,67,night?'#bde3ff55':'#fff39faa');
  for(let j=0;j<12&&!night;j++){
   const x=j*52-8,y=12+j*13%18;
   for(let i=0;i<5;i++)r(x+i*3,y-i,40-i*7,2,gold?'#ffba91aa':'#ffefdd9c')
  }
  const orb=night?85:468;dot(orb,19,11,night?'#f1f4db':'#ffeba1');if(night)dot(orb+4,16,9,'#353562');
  for(let j=0;j<28;j++){let x=rnd(w),y=5+rnd(25);if(night){r(x,y,1,1,cream);continue}r(x,y,10+rnd(19),2,'#fff2d3a8');r(x+6,y-2,13,2,'#fff9dda8')}
  for(let x=0;x<600;x+=28){const high=t.map==='alps'?8+rnd(16):26+rnd(17);
   fill(night?'#40395b':'#7d98b0',[[x-52,62],[x,high],[x+59,62]]);
   fill(night?'#302951':'#5d83a3',[[x-52,62],[x,high],[x-16,62]]);
   if(t.map==='alps'||winter)fill('#f0f6ff',[[x-11,high+10],[x,high],[x+13,high+10],[x+3,high+7]])
  }
  const sea=['coast','port','capital'].includes(t.map);
  for(let i=0;i<(t.map==='green'?13:36)+t.lv*5;i++){
   const x=rnd(576),n=6+rnd(t.map==='metro'?44:7+t.lv*3),y=65-n;
   if(sea&&x<140)continue;
   r(x,y,13,n,night?'#29294f':['#796780','#c28977','#807694','#657494'][rnd(4)]);
   r(x+2,y-2,6,2,'#554764');for(let j=y+3;j<63;j+=4)for(let u=0;u<3;u++)r(x+1+4*u,j,2,2,rnd(3)===1?lit:'#514660')
  }
  if(sea){
   r(0,49,150,17,'#388bb2');for(let i=0;i<29;i++)r(rnd(140),50+rnd(15),8,1,'#96e5e4');
   if(t.map==='port')for(let i=0;i<3;i++){const x=23+36*i;r(x,23,3,29,'#d65d37');r(x-9,23,34,2,sun);r(x+19,25,1,14,ink);r(x+15,39,9,4,k)}
   if(t.map==='coast'){b(61,21,8,34,cream);for(let j=0;j<4;j++)r(61,24+j*9,8,4,'#dd3948');b(59,17,12,6,sun);r(61,14,8,3,k)}
   if(t.map==='capital'){for(const x of [17,103]){b(x,20,5,38,'#bb5348');r(x-2,24,9,4,sun)}for(let i=0;i<91;i++){let y=26+12*Math.sin(i/90*Math.PI);r(19+i,y,2,2,cream);if(!(i%6))r(19+i,y,1,19-(y-26),cream)}r(0,44,141,3,ink)}
  }
  if(t.map==='mill')for(let x=28;x<114;x+=31){b(x,17,7,43,'#974440');for(let j=0;j<3;j++){r(x,20+j*12,7,5,'#efceb0');dot(x+3+j*5,13-j*4,5,'#d7bfc099')}}
  if(t.map==='green'){b(64,35,12,28,cream);for(let a of [1,-1])for(let i=-17;i<18;i++)r(69+i,38+a*i,3,3,'#965035');dot(70,38,4,sun)}
  if(t.map==='hill'){dot(72,79,48,'#507758');b(69,11,7,23,'#9b675b');b(66,12,13,4,cream);r(72,4,1,8,ink);r(73,4,10,5,k)}
  r(0,65,w,60,grass);r(0,58,w,6,'#695060');r(0,58,w,1,cream);
  for(let x=0;x<576;x+=23)r(x,63,5,20,'#795567');
  for(let i=0;i<w;i+=23){
   r(i,64,23,12,'#6d5161');dot(i+12,76,9,night?'#362b50':'#524257');
   r(i,65,23,1,'#b7816a');r(i,62,4,17,'#d29470');r(i-1,61,6,2,cream)
  }
  const leaves=({spring:['#b44978','#ec7aa1','#ffbbbf','#ffe6ca'],summer:['#154643','#256658','#6cb847','#c1db60'],fall:['#863943','#ce542d','#f69033','#ffe481'],winter:['#486174','#819bb4','#d0e4f0','#fefff9']})[t.s]||['#334','#787','#ad8','#fff'];
  function tree(x,y,n=8){
   r(x-1,y-n,3,n,'#744132');for(let j=0;j<4;j++){const u=x-n+rnd(n*2),v=y-n*1.6+rnd(5);dot(u,v,n,leaves[0]);dot(u,v-2,n-1,leaves[1]);dot(u-2,v-4,n-3,leaves[2]);for(let i=0;i<6;i++)r(u+rnd(n)-n/2,v-rnd(n),2,1,leaves[3])}
  }
  for(let i=0;i<39;i++)tree(rnd(w),80+rnd(20),6+rnd(7));

  // The district extends south of the stadium into a canal and a double promenade.
  const brand=seed%4;
  const metal=['#d69237','#b1d8eb','#fff1c9','#8de7d9'][brand],color2=winter?'#f4fdff':[k,'#485879','#c55536','#327573'][brand];
  const stripe=(x,y,w,n,f)=>{for(let j=x;j<x+w;j+=n*2)r(j,y,n,2,f)};
  const lamp=(x,y)=>{r(x,y-17,2,18,ink);b(x-2,y-21,6,6,sun);r(x-3,y-22,8,1,ink);lantern(x,y);if(night){dot(x,y-18,11,'#ffba531a');dot(x,y-18,7,'#ffba532b')}};
  const lantern=(x,y)=>{
   r(x-1,y-20,3,4,cream);r(x,y-17,2,1,'#d77932');r(x-1,y-24,4,2,ink);r(x-1,y-4,4,5,ink);
   if(t.match||t.win){r(x+2,y-16,7,11,k);r(x+2,y-7,7,2,sun)}
  };
  // Green, cobbles and tree-lined walks.
  r(0,112,w,113,winter?'#c9d6da':night?'#544869':'#ac8e82');
  for(let i=0;i<1160;i++)r(rnd(w),113+rnd(106),4,1,i%2?'#fce3be36':'#56365333');
  function road(y,n){
   r(0,y,w,n,'#5b526a');for(const z of [y,y+n-1]){r(0,z,w,1,'#302b46');r(0,z+(z===y?-1:1),w,1,cream)}
   for(let i=0;i<w;i+=16)r(i,y+n/2,9,1,'#e5b392')
  }
  road(143,17);road(208,14);
  for(const x of [154,302,424])for(let j=0;j<4;j++){
   r(x,144+j*4,12,2,'#f2debaaa');r(x,209+j*3,10,1,'#fcdaae99')
  }
  for(let x=1;x<w;x+=8){
   r(x,140,6,2,x%16===1?cream:'#835563');r(x,162,6,1,cream);
   if(t.effect==='rain')r(x,145+x%13,5,1,'#aecee788')
  }
  r(0,224,w,29,night?'#203e63':'#3d91ad');
  for(let i=0;i<246;i++)r(rnd(w),224+rnd(28),2+rnd(10),1,i%3?'#8de3ef70':'#ffdfa470');
  for(let i=0;i<576;i+=11){r(i,222,2,4,ink);if(night&&i%3===0)for(let j=0;j<9;j++)r(i+rnd(6),227+j*3,rnd(7),1,'#ffa95180')}
  for(const x of [137,436]){
   fill(ink,[[x-16,220],[x+16,220],[x+24,250],[x-24,250]]);
   fill('#ad7365',[[x-12,220],[x+12,220],[x+19,250],[x-19,250]]);
   for(let j=0;j<29;j+=3)r(x-12-j/5,222+j,24+2*j/5,1,'#d7a477')
  }
  for(const x of [137,436])for(const s of [-1,1])for(let j=0;j<3;j++){
   const u=x+s*(15+j*3),v=227+j*11;
   b(u-1,v-9,3,10,'#884d4a');r(u-1,v-8,1,7,metal);r(u-2,v-10,5,2,cream);
   if(j<2)for(let i=0;i<11;i++)r(u+s*i*.26,v-6+i,1,1,ink)
  }
  if(gold||night)for(let j=0;j<25;j++)r(472-j*.75,224+j,8+j*1.1,1,j%2?'#ffc7777a':'#ffe2be59');
  for(let i=0;i<w;i+=16){
   if(Math.abs(i-137)<24||Math.abs(i-436)<24)continue;
   r(i,224,16,4,'#1b294377');b(i,218,2,6,k);r(i-1,217,4,2,cream);r(i,220,16,1,ink)
  }
  for(let i=0;i<w;i+=46){
   if(night||gold){for(let j=0;j<9;j++)r(i+j*17%9,226+j*3,9-j,1,j%2?'#ffca6388':'#ffdeb7b0')}
   const y=167+(i%3)*2;
   r(i,y,35,13,ink);r(i+1,y+1,33,11,winter?'#e2f0e9':'#739054');
   for(let j=4;j<32;j+=5){dot(i+j,y+7,4,winter?'#87acbc':'#30564f');dot(i+j,y+5,3,winter?cream:'#83ad54');r(i+j,y+4,2,2,j%2?sun:'#ff817c')}
  }
  if(t.lv>1)for(const i of [145,277,451]){
   b(i,190,18,7,'#b45f49');r(i,193,18,1,ink);r(i-1,196,20,2,metal);
   for(const j of [i+1,i+15])r(j,194,2,7,ink)
  }
  for(let j=0;j<w;j+=54){tree(j,183+rnd(8),6+rnd(3));lamp(j+21,205)}
  for(const u of [14,59,160,414,516,564])lamp(u,140);
  // Architecture varies by club. Mill, canal warehouse, station, observatory.
  function landmark(x,y){
   b(x-22,y-32,44,33,'#96595b');r(x-24,y-34,49,4,color2);
   for(let u=x-18;u<x+20;u+=9){b(u,y-27,5,8,lit);b(u,y-12,5,8,lit)}
   if(brand===0||brand===2){
    b(x-10,y-57,21,53,brand===0?'#c98356':'#a24b48');r(x-11,y-55,24,2,cream);
    for(let i=0;i<13;i++)r(x-12+i,y-58-i,25-2*i,1,brand===0?'#516c76':k);
    dot(x,y-43,8,ink);dot(x,y-43,7,cream);r(x,y-48,1,6,ink);r(x,y-43,5,1,ink);
    for(let u=-6;u<=6;u+=6)b(x+u-1,y-29,3,17,ink)
   }else{
    for(let j=0;j<3;j++){const z=x+j*14-21;fill('#db9f70',[[z,y-33],[z+14,y-45],[z+14,y-33]]);r(z+10,y-46,4,4,k)}
    if(brand===1){b(x-16,y-65,6,31,'#c57762');r(x-16,y-60,6,3,cream)}
    else{dot(x,y-45,14,'#489399');b(x-14,y-43,28,7,'#c58361');r(x,y-69,2,13,ink);r(x-3,y-65,8,2,sun)}
   }
  }
  landmark(470,99);for(const u of [6,77,122,410,512,562])tree(u,105,8);
  const cap=t.capacity,l=cap>0?clampArt(Math.round(cap/1900),3,29):12,H=45-l*.68,phase=t.phase,neo=t.other;
  function clampArt(x,a,b){return Math.max(a,Math.min(b,x))}
  const flag=(x,y)=>{r(x,y,1,16,ink);r(x+1,y,13,8,k);r(x+1,y+4,13,2,metal);r(x+10,y+2,6,5,k)};
  const truss=neo?'#81ced7':metal;
  for(const x of [178,394]){
   b(x,25,3,76,'#aaa0ad');b(x-9,16,21,10,'#544961');for(let u=0;u<4;u++)for(let j=0;j<2;j++)r(x-8+5*u,17+j*4,4,3,night?'#ffec99':'#eff6ff');
   if(night&&phase===3){fill('#ffe4a11f',[[x-8,22],[x+9,22],[x+74,121],[x-69,121]]);dot(x,21,17,'#ffe8842e')}
  }
  const wide=95+l;
  b(288-wide,H,wide*2,63,'#5b4161');
  for(let j=H+5;j<77;j+=3)for(let i=289-wide;i<287+wide;i+=3)r(i,j,2,2,t.match||t.win?[k,sun,'#fff0d3','#4982b9'][rnd(4)]:Math.floor(i/16)%2?k:'#e69655');
  for(let u=228;u<=348;u+=60){
   for(let j=0;j<9;j++)r(u-1,H+6+j*3,3,2,'#f6d5a7b3')
  }
  for(let j=0;j<3;j++)r(292-wide,H+12+10*j,2*wide-8,1,'#21193899');
  for(let j=0;j<10;j++){
   const left=216-j*3,ww=144+j*6;
   r(left,67+j*3,ww,3,j%2?'#53b378':'#389967')
  }
  r(221,68,134,1,cream);r(287,68,1,25,cream);for(let j=0;j<80;j++){const a=j*Math.PI/40;r(287+Math.cos(a)*14,79+Math.sin(a)*6,1,1,cream)}
  for(const s of [-1,1]){
   const x=288+s*wide;
   fill(k,[[x,H+3],[288+s*74,65],[288+s*91,104],[x+s*13,107]]);
   for(let i=0;i<4;i++){
    const u=x-s*i*7;
    fill(i%2?metal:cream,[[u,H+6+i*6],[u-s*3,H+9+i*6],[u+s*14,98],[u+s*18,98]])
   }
   for(let j=0;j<17;j++)r(288+s*(68+j*.97),68+j,1,1,cream)
  }
  if(phase!==1){
   for(let j=0;j<2*wide;j++){
    const dy=neo?-8*Math.sin(j*Math.PI/(2*wide)):brand===0?Math.abs((j%26)-13)*.31:0;
    r(288-wide+j,H-3+dy,1,8,j%31<4?truss:color2);r(288-wide+j,H-4+dy,1,2,cream)
   }
  }
  if(phase!==1)for(let i=0;i<2*wide;i++){
   const y=H+(neo?-8*Math.sin(i*Math.PI/(2*wide)):0),x=288-wide+i;
   r(x,y+3,1,3,'#21153188');r(x,y-3,1,1,cream);r(x,y+3,1,1,ink);
   r(x,y-2+Math.abs(i%10-5),1,1,metal)
  }
  if(phase===3)for(const s of [-1,1]){
   const x=288+s*wide;
   for(let j=0;j<6;j++)r(x+s*j*1.5,50+j*6,2,6,metal);
   if(t.match||t.win)for(let j=0;j<13;j++){
    const u=288+s*(12+4*j),v=H+9+Math.sin(j*Math.PI/12)*4;
    r(u,v,4,1,ink);r(u,v+1,3,3,j%2?cream:k);r(u+1,v+4,1,1,sun)
   }
  }
  const front=wide+11;
  b(288-front,91,front*2,37,neo?'#396193':'#9c5049');
  for(let x=291-front;x<288+front-12;x+=14){
   b(x,100,10,25,neo?'#368aaf':'#b97254');r(x+1,102,8,8,lit);
   r(x+4,102,1,8,ink);r(x+1,112,8,13,ink);r(x+11,99,2,29,truss);
   r(x+1,113,8,1,cream)
  }
  for(let i=0;i<front*2+6;i++){
   const y=neo?85+Math.sin(i/26)*4:86;
   r(285-front+i,y,1,12,i%36<12?truss:k);r(285-front+i,y,1,2,cream)
  }
  for(let i=0;i<front*2-4;i+=14){
   const x=291-front+i;if(x+10>=288+front)break;
   r(x,101,10,3,'#28144477');r(x+1,105,2,4,cream);r(x+5,114,1,10,'#725778');r(x+1,116,8,2,k);
   if(night)haze(x+5,107,13,'#ffbc4777')
  }
  for(let j=0;j<4;j++){r(227-j*4,129+j*2,122+j*8,2,'#785468');r(227-j*4,129+j*2,122+j*8,1,cream)}
  b(231,83,114,25,cream);b(233,85,110,21,k);
  r(233,85,110,21,'#17193673');for(const u of [238,332])for(let j=0;j<4;j++)r(u,88+j*5,6,2,j%2?cream:sun);
  letters(288,98,cream,t.win?'CHAMPIONS':t.match?'MATCH DAY':neo?'NEW GROUND':'HOME GROUND',10);
  for(let i=0;i<5;i++)flag(204+i*41,H-18);
  if(phase===1||phase===2){
   for(let x=159;x<412;x+=15){
    r(x,phase===1?33:80,2,phase===1?99:52,sun);stripe(x,120,14,4,ink);
    for(let i=0;i<15;i++)r(x+i,109+i,2,2,'#9cacc1')
   }
   r(372,12,6,118,'#e89025');r(305,14,110,4,sun);r(312,17,1,36,ink);b(292,50,40,6,metal);
   b(217,105,146,21,ink);letters(290,120,sun,phase===1?'01   STEEL FRAME':'02   ROOF',11)
  }
  // Each lot is painted at its own coordinates, sorted by ground contact.
  const names=['PUB','CLUB SHOP','HOTEL','FC','ACADEMY','STATION','PRESS','HOME'];
  function shop(x,y,i){
   const high=[29,25,43,26,33,24,34,24][i],top=y-high,face=['#ad5040','#ca8056','#d59f70','#ae8744','#985560','#bc7f5d','#67949e','#d58d67'][i];
   r(x-30,y-1,60,4,'#43234469');r(x-25,y+3,55,2,'#4323444a');
   if(i===3){
    for(let j=0;j<3;j++)b(x-25+j*5,y-5-j*6,50-j*10,6,['#a7785b','#c99769','#ffe49a'][j]);
    for(let j=0;j<13;j++)r(x-12+j/2,y-42+j*1.5,24-j,2,j%3?'#ffbd3d':'#ffdf77');
    for(const u of [x-16,x+11]){b(u,y-41,5,12,sun);r(u+1,y-39,3,7,ink)}
    b(x-3,y-23,6,6,sun);letters(x,y-6,ink,'FC',7);return
   }
   b(x-27,top,46,high,face);
   fill('#6b444f',[[x+19,top],[x+27,top-8],[x+27,y-7],[x+19,y]]);
   for(let j=top+4;j<y-24;j+=9)for(let u=x-23;u<x+16;u+=9){b(u,j,5,6,lit);r(u+2,j,1,6,ink)}
   for(let j=0;j<10;j++)r(x-29+j,top-j,49,1,winter?'#f4f6fb':j%4?i%2?color2:roof:'#d68970');
   r(x-29,top,50,2,cream);
   if([0,7].includes(i))b(x-16,top-14,5,9,face);
   if(i===4||i===5){dot(x-4,top-4,6,ink);dot(x-4,top-4,5,cream);r(x-4,top-7,1,4,ink);r(x-4,top-4,3,1,ink)}
   b(x-25,y-24,42,11,k);r(x-25,y-24,42,11,'#15133073');letters(x-4,y-16,cream,names[i],7);
   b(x-9,y-12,10,12,ink);r(x-7,y-9,1,7,sun);
   for(const u of [-24,4]){b(x+u,y-10,12,8,lit);r(x+u+5,y-10,1,8,ink)}
   for(let j=0;j<12;j++)r(x-28+j*4,y-13,4,3,j%2?(i%2?k:face):cream);
   for(let j=0;j<high-6;j+=7){r(x+21,top+j,2,4,lit);r(x+25,top+j-3,2,4,lit)}
   for(let j=0;j<11;j++)r(x-26+4*j,y-10,3,1,j%2?ink:cream);
   for(const u of [x-23,x+5]){
    r(u,y-8,10,1,ink);r(u,y-7,2,4,cream);b(u,y-1,10,2,'#99513e');
    for(let j=0;j<10;j+=3){r(u+j,y-3,3,2,'#365843');r(u+j,y-4,2,2,j%2?sun:'#ff8a97')}
   }
   r(x-6,y-9,5,6,lit);r(x-9,y,11,2,cream);
   if(i===6){dot(x+12,top-12,5,ink);dot(x+12,top-13,4,lit);r(x+12,top-17,2,7,ink);r(x+10,top-8,5,3,ink)}
   if(i===2){b(x+14,top+2,7,25,k);for(let j=0;j<4;j++)r(x+16,top+5+j*6,3,2,sun)}
   if(i===7){r(x-15,top-12,3,5,ink);r(x-17,top-15,7,2,ink)}
   if(night)haze(x-4,y-7,24,'#ffaa4988');
   if(t.match||t.win)flag(x+12,top-19);
   if(t.lv>=2){r(x-26,y-1,5,2,'#517944');r(x-25,y-3,3,2,'#ff9998')}
   if(t.lv>=3&&i!==3){r(x-27,top+2,46,1,metal);for(const u of [-24,15])r(x+u,y-22,1,2,sun)}
   if(t.lv>=4&&i%2){for(let j=0;j<3;j++)b(x-19+j*11,top-8,7,5,lit)}
   if(t.lv===5)for(let j=0;j<9;j++)r(x-25+j*5,top-1,2,2,j%2?sun:cream)
  }
  lots.map(([x,y],i)=>[x,y,i]).sort((a,b)=>a[1]-b[1]).forEach(z=>shop(...z));
  // Roof seams, cast shadows and brass-lit entrances on the village grid.
  for(let j=0;j<front*2;j+=8){
   const u=288-front+j;if(u<223||u>346){r(u,90,1,6,'#180f3244');r(u,96,7,1,'#fff6c47a')}
   r(u,129,8,1,'#34204472')
  }
  for(let j=0;j<5;j++){
   const x=236+j*24;
   b(x,110,7,16,ink);r(x+1,111,5,4,sun);r(x+1,117,2,9,lit);
   if(night)fill('#ffc64c48',[[x,127],[x+7,127],[x+12,136],[x-5,136]]);
   if(t.match||t.win){r(x-5,104,3,15,k);r(x-5,110,3,2,cream)}
  }
  if(night)r(0,60,w,190,'#1711372a');
  if(gold)r(0,63,w,187,'#fd83241f');
  for(const [x,y] of lots){
   for(let j=-25;j<20;j+=5)r(x+j,y-1,4,1,'#5336448a');
   if(night){dot(x-4,y-8,12,'#ffaa3522');r(x-13,y,19,2,'#ffce7c88')}
  }
  for(let j=0;j<w;j+=46)lamp(j+4,223);
  if(night)r(0,44,w,206,'#07153332');
  if(night||gold){
   for(let x=4;x<w;x+=46)haze(x,205,14,'#ffcb6199');
   for(const x of [178,394])haze(x,21,40,'#fff9bbad')
  }
  if(t.effect==='mist')for(let i=0;i<80;i++)r(0,i+8,w,1,'rgba(217,235,243,'+(.45*Math.sin(i/26))+')');
  if(t.effect==='rain'||t.effect==='snow')for(let j=1;j<125;j++){
   const x=j*149%576,y=j*53%238,snow=t.effect==='snow';
   if(y<50||y>141||x<168||x>410)r(x,y,snow?2:1,snow?2:4,snow?'#fffefaab':'#d4ecff66')
  }
  if(t.win)for(let j=1;j<130;j++){
   const x=j*93%576,y=j*23%124;
   if(x<212||x>364||y<74)r(x,y,2,2,[sun,cream,k,'#ee6075'][j%4])
  }
  if(holiday)for(let x=0;x<w;x+=5){let y=17+Math.sin(x*.04)*6;r(x,y,5,1,ink);r(x,y+1,3,3,[sun,'#ff6660','#9cffe3'][x%3])}
 }

 function scene(el,d,m,p,v,lots,editing){
  const color=col(d),lite=editing||p.quality==='lite'||v.move==='off';
  el.dataset.rest=lite?'1':'0';el.style.setProperty('--shirt',color);
  const c=document.createElement('canvas');el.append(c);draw(c,d,v,p,lots);
  const marker=document.querySelector('#ptBadge img:not([hidden])');
  if(marker?.complete&&marker.naturalWidth){const badge=marker.cloneNode();badge.className='ycrest';el.append(badge)}
  if(!editing)promenade(el,v,p.quality,'town',lots)
 }
 return {scene,model,link,promenade,canStart,epoch:()=>epoch}
}

// careerKey is shared by all clubs of the career. Keep a separate value for each club.
// v14 data is read only as a fallback. The next successful save promotes the data.
function clubVault(Y,d,kind){
 const key=kind==='club13'?Y.careerKey(d,'club13'):Y.careerKey(d,'oppnotes'),club=JSON.stringify([d.career,d.club]);
 const legacy=(kind==='club13'?'yagobi.club13.v1.':'yagobi.opponents.notes.v1.')+club;
 function read(k){
  const v=Y.loadJson(k,null);
  if(v===null&&k in localStorage)throw Error('unreadable');
  return v
 }
 function root(){
  const r=read(key);
  if(r===null)return {v:1,clubs:{}};
  if(r.v!==1||!r.clubs||typeof r.clubs!=='object'||Array.isArray(r.clubs))throw Error('unknown');
  return r
 }
 function get(){const r=root();return Object.hasOwn(r.clubs,club)?r.clubs[club]:read(legacy)}
 function raw(){const x=get();return x===null?null:JSON.stringify(x)}
 function put(value){
  const r=root();r.clubs[club]=value;
  if(!Y.saveJson(key,r))throw Error('storage');
  return true
 }
 return {get,raw,put,key}
}

const Y=window.YG,S=Y.state;
const rooms=()=>Y.mods.rooms,on=()=>rooms()?.on(),openRoom=k=>rooms()?.open(k);
const flat=r=>r.tabs.flatMap(t=>t[3]||[t]);
const go=k=>{if(k==='@report')document.querySelector('.mode[data-mode="report"]')?.click();else Y.navGo(k)};
function curKey(){
 if(S.mode==='report')return '@report';
 switch(S.view){
 case 'desk':return 'desk@'+(['ledger','loan'].includes(S.dkTab)?'ledger':['alert','value'].includes(S.dkTab)?S.dkTab:'check');
 case 'squad':return 'squad@'+(['list','xi','mins','grow'].includes(S.sqTab)?S.sqTab:'now');
 case 'club':return S.chTab==='shirts'?'club@shirts':'club';
 case 'pledge':case 'track':return 'ach';
 default:return S.view
 }
}
function roomOf(k){
 const all=rooms()?.ROOMS||[];
 return all.find(r=>flat(r).some(t=>t[0]===k))||all.find(r=>flat(r).some(t=>t[0].split('@')[0]===String(k).split('@')[0]));
}
let active=false,fail=()=>{},raf=0,style=null,ready=false;
let stamp='';
function tick(d){
 if(!active||!ready||!d||document.hidden)return;
 freshTown(d);if(Y.matchOn?.()&&motionAt!==-Infinity)freezeTown();
 const m=d.liveMatch?.match||{};
 const signal=[!!Y.matchOn?.(),m.live||Y.matchOn?.()?'':pixelTown.seasonStamp(d),d.club,d.career,d.division,d.gameDate,d.season,d.color,d.color2,d.hasCrest,S.noClub,S.view,S.mode,S.rvPage,S.sqTab,S.dkTab,S.chTab,m.home,m.away,String(m.time||'').split(':')[0],m.live,m.done,m.period,m.hs,m.as,m.live?'':[d.version,d.facilities?.training,d.facilities?.youth,d.facilities?.trainingTier,d.facilities?.youthTier,d.crowd?.capacity,d.next?.[0]?.opp,d.next?.[0]?.date,d.next?.[0]?.comp,d.next?.[0]?.home,d.next?.[0]?.stage,d.next?.[0]?.round].join('~')].join('|');
 if(signal!==stamp){stamp=signal;draw()}
}
function draw(){
 if(!active||!ready||raf||document.hidden||/[?&](mini|overlay|note|win)=/.test(location.search))return;
 raf=requestAnimationFrame(()=>{
  raf=0;if(!active||document.hidden)return;
  try{const key=curKey();pixelTown.paint(roomOf(key),key)}catch(e){console.warn('Pixel Town',e);fail()}
 });
}
function moduleLoaded(e){
 if(e.target.tagName==='SCRIPT'&&/\/mod-(dash|rooms|squad|halftime|outlets|olboard|olcol|oltoon)\.js/.test(e.target.src))draw();
}
function visibility(e){
 if(e?.type==='blur'||calm()){freezeTown();pixelTown.pauseCoins()}
 document.documentElement.classList.toggle('pt-pause',calm());
 if(!document.hidden)draw()
}
function attach(method){
 document[method]('load',moduleLoaded,true);
 window[method]('blur',visibility);
 window[method]('focus',visibility);
 document[method]('keydown',wakeTown,true);
 document[method]('click',wakeTown,true);
 window[method]('yagobi:view',draw);
 document[method]('visibilitychange',visibility);
 motionPref[method]('change',visibility);
 document[method]('click',draw);
 window[method]('resize',draw);
}
   /* Pixel Town · uses only the rooms module's current snapshot and navigation.
     No additional data requests, remote images, host messages or changes to match logic. */
  var pixelTown = (function () {
    'use strict';
    const html=document.documentElement, body=document.body;
    const special=/[?&](overlay|note|mini|win)=/.test(location.search);
    const by=id=>document.getElementById(id);
    const set=(id,value)=>{const el=by(id);value=String(value==null?'':value);if(el.textContent!==value){el.textContent=value;el.removeAttribute('data-ytt');if(value.length>12)el.title=value;else el.removeAttribute('title');}};
    const sprite=n=>'<i aria-hidden="true" class="pt-icon p'+n+'"></i>';
    const houses=['today','match','squad','data','buy','rec','play'];
    const names=['홈','매치센터','선수단','분석실','이적시장','기록실','클럽하우스'];
    const scenes=['town-day','stadium-art','rooms-art','rooms-art','rooms-art','rooms-art','stadium-art'];
    const bands=[0,0,0,1,1,2,1];
    const first=['now','game','squad@now','insights','scout','lobby','story'];
    let root=null, overview=false, roomNow='', paintKey='', badgeKey='', lastClub='';
    const button=(action,text,style='',title='')=>'<button type="button" data-pt="'+action+'" class="'+style+'"'+(title?' title="'+title+'" aria-label="'+title+'"':'')+'>'+text+'</button>';
    // Reuse the regular home's kiosk. No subscriptions, news, or match data are written.
    const stand=(()=>{
      let pending='',last='',dialog=null,seen='',lastRows='',past='';
      const markup='<button type="button" id="ptPress" data-pt="press" aria-haspopup="dialog"><i class="pt-seal" style="--cell:6" aria-hidden="true"></i><span><strong>가판대 <em id="ptIssue">새 호</em></strong><span id="ptLead"></span></span></button>';
      const read=k=>{try{return JSON.parse(localStorage.getItem(k)||'{}')||{}}catch(_){return {}}};
      const close=()=>{if(dialog){dialog.close();dialog.remove();dialog=null}};
      function stop(){close();pending=last=seen=lastRows=past=''}
      // Use the same 8-match order as the native rack. Revalidate the chosen match on arrival.
      const games=d=>Array.isArray(d.recent)?d.recent.filter(x=>x&&x.gf!=null).slice(0,8):[];
      const matchKey=g=>JSON.stringify([g.date,g.opp,g.gf,g.ga]);
      function previousGame(d){
       const nx=d.next?.[0];
       if(!nx?.opp||!nx.date||!d.gameDate||day(nx.date)<day(d.gameDate))return;
       return games(d).find(g=>g.opp===nx.opp&&g.date&&day(g.date)<day(nx.date)&&day(g.date)<=day(d.gameDate)&&g.ga!=null);
      }
      function current(d){
       const g=Array.isArray(d.recent)&&d.recent.find(x=>x&&x.gf!=null);
       const id=g&&g.ga!=null&&g.date&&g.opp?[g.date,g.opp,g.gf+'-'+g.ga,d.club].join('|'):'';
       const key='yagobi.pixel-town.issue.'+JSON.stringify([d.career||'',d.club]);
       const cache=id?read('yagobi.kiosk'):{},pf=read('yagobi.outlets');
       let papers=[];
       if(id&&cache.id===id){
        papers=[cache.big,...(Array.isArray(cache.rows)?cache.rows.slice(0,4):[])].filter(r=>r&&/^[a-z]+$/.test(r.k)&&typeof r.n==='string'&&typeof r.h==='string'&&r.h.trim()&&!/&(quot|amp|#39|lt|gt);/.test(r.h)&&pf.sub?.[r.k]!==false);
        papers.sort((a,b)=>Number(b.k===pf.star)-Number(a.k===pf.star));
       }
       return {id,key,papers,game:g,date:id?day(g.date):'',score:id?g.opp+'  '+g.gf+'–'+g.ga+' '+(Number(g.gf)>Number(g.ga)?'승':Number(g.gf)<Number(g.ga)?'패':'무'):''};
      }
      function refresh(f){
       const {key,id,papers,score}=f,head=papers[0]?.h||score||'첫 경기 후 발행';
       const fresh=!!id&&seen!==key+id&&read(key)!==id;
       const signature=JSON.stringify([key,id,head,fresh]);
       if(signature===last)return;
       last=signature;
       set('ptLead',head);set('ptIssue',fresh?'새 호':'');
       by('ptIssue').hidden=!fresh;
       by('ptPress').title=head+' · 가판대 열기';by('ptPress').setAttribute('aria-label','가판대 · '+head+(fresh?' · 새 호':''));
      }
      function sync(d,mode,live){
       if(mode!=='map')close();
       if(S.view==='story'&&pending){
        const shell=by('view-story'),sel=q=>shell?.querySelector(q);
        if(!sel('[data-olmode]'))return;
        const k=pending;pending='';
        const book=sel('[data-olbook]');
        if(book&&book.classList.contains('on')!==(k==='book'))book.click();
        if(k==='book')return;
        if(k==='past'){
         const ix=games(d).findIndex(g=>matchKey(g)===past);past='';
         if(ix>=0){
          sel('[data-oldate="'+ix+'"]')?.click();
          sel('[data-olmode="one"]')?.click();
         }
         return
        }
        sel('[data-oldate="0"]')?.click();
        if(k==='rack')sel('[data-olmode="rack"]')?.click();
        else sel('[data-olpick="'+k+'"]:not(.off)')?.click();
        return
       }
       pending='';
       if(mode!=='map')return;
       const b=by('ptPress');
       if(b.hidden!==live)b.hidden=live;
       if(live){close();return}
       const f=current(d);
       if(dialog&&lastRows!==f.key+f.id)close();
       refresh(f);
      }
      function open(){
       if(dialog||!S.data||by('ptPress').hidden)return;
       const f=current(S.data);
       const follow=k=>{close();pending=k;overview=false;go('stand');draw();window.scrollTo(0,0);const sc=document.querySelector('.layout>.content');if(sc)sc.scrollTop=0};
       if(!f.id){follow('');return}
       lastRows=seen=f.key+f.id;
       try{localStorage.setItem(f.key,JSON.stringify(f.id))}catch(_){}
       refresh(f);
       if(!f.papers.length){follow('rack');return}
       const q=dialog=document.createElement('dialog');q.id='ptPressDesk';q.dataset.cover=root.classList.contains('pt-alt')?'ground':Number(f.game.gf)>Number(f.game.ga)?'win':'venue';
       q.setAttribute('aria-labelledby','ptDeskTitle');
       q.innerHTML='<div class="pt-newshead"><div><strong id="ptDeskTitle">마을 가판대</strong><span></span></div><button type="button" aria-label="닫기" data-issue="exit">×</button></div><div class="pt-newsgrid"></div><div class="pt-newsfoot"><button type="button" data-issue="book">스크랩북</button><button type="button" data-issue="rack">진열대 전체 보기 ▶</button></div>';
       q.querySelector('.pt-newshead span').textContent=f.date+'　·　'+f.score;
       const wrap=q.querySelector('.pt-newsgrid');
       for(const [i,r] of f.papers.entries()){
        const b=document.createElement('button');b.type='button';b.dataset.issue=r.k;
        b.innerHTML=i?'<small></small><b></b>':'<small></small><i aria-hidden="true"></i><b></b><em>1면 읽기 ▶</em>';
        b.querySelector('small').textContent=r.n;b.querySelector('b').textContent=r.h;wrap.appendChild(b);
       }
       const old=previousGame(S.data);
       if(old){
        const ticket=document.createElement('button');ticket.type='button';ticket.dataset.issue='past';
        ticket.innerHTML='<small>지난 맞대결</small><b></b><span>그날 신문 읽기 ▶</span>';
        ticket.querySelector('b').textContent=day(old.date)+'　'+old.opp+'　'+old.gf+'–'+old.ga;
        wrap.after(ticket);
       }
       q.addEventListener('cancel',e=>{e.preventDefault();close()});
       q.onclick=e=>{const a=e.target.closest('button');if(e.target===q||a?.dataset.issue==='exit')close();else if(a){if(a.dataset.issue==='past'&&old)past=matchKey(old);follow(a.dataset.issue)}};
       document.body.appendChild(q);q.showModal();
      }
      return {markup,open,sync,stop};
    })();
        // League, stadium and trophy records are independent. Never infer a win from rank.
    const city=(()=>{
      const maps={hill:['언덕 도시','town-day'],coast:['해안 도시','town-day',5],metro:['야경 도시','town-day',6],port:['무역항','town-day',0],mill:['공업 도시','town-day',1],alps:['설산 도시','town-day',2],green:['전원 마을','town-day',3],capital:['강변 대도시','town-day',4]};
      const levels=['동네 구장','클럽하우스','이적 본부','기념 광장'];
      const list=v=>Array.isArray(v)?v.filter(Boolean):[];
      const num=v=>!['number','string'].includes(typeof v)||!String(v).trim()||!Number.isFinite(+v)||+v<0?null:Math.round(+v);
      const fmt=v=>v==null?'—':v.toLocaleString('ko-KR')+'명';
      const norm=v=>String(v||'').toLowerCase().replace(/[. ·_-]/g,'');
      const tiers=[
       /^(?:epl|(?:english|잉글랜드|잉글리시)?(?:프리미어리그|premierleague)|라리가|laliga|분데스리가|bundesliga|세리에a|seriea|리그앙|ligue1|에레디비시|eredivisie|k리그1|kleague1|j리그1|j1리그|j1league|mls|스코티시프리미어십|scottishpremiership|포르투갈프리메이라리가|primeiraliga)$/,
       /^(?:(?:efl|skybet|스카이벳|잉글랜드|english)?(?:챔피언십|챔피언쉽|championship)|2분데스리가|2bundesliga|세리에b|serieb|리그되|ligue2|세군다디비시온|laliga2|k리그2|kleague2|j2리그|j2league)$/,
       /^(?:(?:efl|skybet|스카이벳|잉글랜드|english)?(?:리그원|leagueone)|3liga|3리가|세리에c|seriec|k3리그|j3리그|j3league)$/,
       /^(?:(?:efl|skybet|스카이벳|잉글랜드|english)?(?:리그투|leaguetwo)|k4리그)$/,
       /^(?:vanarama|바나라마)?(?:내셔널리그|nationalleague)$/,
       /^(?:vanarama|바나라마)?(?:내셔널리그(?:북부|남부|노스|사우스)|nationalleague(?:north|south))$/
      ];
      // Fable 6 R-1 / Fable 7 S-1: leagues outside the list fall back to generic names, anchored at the end; a lower-league
      // marker or a trailing 4+ wins over 'premier/primera/super' (노던 프리미어 리그 프리미어 디비전, Primera RFEF = 0 = unknown).
      function tier(v){const n=norm(v),i=tiers.findIndex(r=>r.test(n))+1;if(i||!n)return i;
       if(/노던|서던|이스미안|northern|southern|isthmian|rfef|페데라시온|federaci[oó]n|regional|reserve|youth|u\d\d|women|여자|디비전(?:원|투|1|2)|division(?:one|two)$|[4-9]$/.test(n))return 0;
       if(/2$|2부|segunda|s[eé]rieb$|세리에b$|2liga|1lig$|second|ligue2$|challenger|primeranacional|primerab$|championship$/.test(n))return 2;
       if(/3$|3부|s[eé]riec$|세리에c$|3liga/.test(n))return 3;
       if(/1부|1stdivision|firstdivision|primeradivisi[oó]n$|premier(?:league|ship)?$|프리미어리그$|superlig$|süperlig$|superliga$|쉬페르리그$|슈퍼리그$|s[eé]riea$|세리에a$|브라질레이라|brasileir[aã]o(?:s[eé]riea)?$|liga1$|1liga$|ekstraklasa|allsvenskan|eliteserien|superligaen|proleague$|jupiler|aleague|ligamx$|ligaprofesional|betplay|bundesliga$|eredivisie$|ligue1$|laliga$|primeira(?:liga)?$|k리그1$|j1리그$/.test(n))return 1;
       return 0}
      const base=t=>Math.max(1,5-t);
      const uid=d=>'yagobi.pixel-town.city.v1.'+JSON.stringify([d.career||'',d.club]);
      let eventProbe=null;
      let id='',opt={},data=null,dlg=null,origin=null,previous=null,prevSig='',asset=null,courts=null;
      function save(){
       try{localStorage.setItem(id,JSON.stringify(opt));return true}catch(_){return false}
      }
      function history(d){
       const club=String(d.club).trim(),records=new Map(),titles=new Set();
       const present=x=>(!x.date||!d.gameDate||String(x.date).slice(0,10)<=String(d.gameDate).slice(0,10))&&
        (!/^\d{4}/.test(d.season)||!/^\d{4}/.test(x.season)||String(x.season).slice(0,4)<=String(d.season).slice(0,4));
       const mine=x=>x.season&&String(x.club||'').trim()===club&&present(x);
       const rows=list(d.careerSeasons).filter(mine);
       const more=list(d.seasonLines).filter(mine),seen=new Set(rows.map(x=>x.season)),unique=new Map();
       for(const x of more)if(!seen.has(x.season))unique.set(x.season,unique.has(x.season)?null:x);
       for(const x of unique.values())if(x)rows.push(x);
       const wins=(season,name)=>{
        if(!season||!name)return;
        const top=tier(name)===1;
        const k=norm(season)+'|'+(top?'top':norm(name));
        if(!records.has(k))records.set(k,{season:String(season),name:String(name),top});
        if(top)titles.add(String(season));
       };
       for(const room of list(d.trophyRooms))for(const sh of list(room.shelves))for(const w of list(sh.wins)){
        if(String(w.club||'').trim()===club&&present(w))wins(w.season,sh.name);
       }
       const known=tier(d.division)||tier(rows.find(x=>x.current||x.season===d.season)?.division);
       let peak=known?base(known):1;
       const ups=new Set();
       for(const x of rows){
        const t=tier(x.division),out=String(x.outcome||'').trim();
        const promoted=/(?:승격(?:\s*(?:확정|성공))?|\bpromoted|\bpromotion)$/i.test(out)&&!/(?:목표|가능|예상|실패|좌절|경쟁|miss|fail|not |no |denied|avoid)/i.test(out);
        if(promoted)ups.add(x.season);
        if(t)peak=Math.max(peak,base(promoted?Math.max(1,t-1):t));
        if(/^(?:리그\s*우승|우승|champions?|league champions?)$/i.test(out)&&x.division)wins(x.season,x.division);
       }
       return {known,peak,ups:ups.size,promotions:[...ups].map(String).sort(),stars:titles.size,wins:[...records.values()].sort((a,b)=>b.season.localeCompare(a.season)||Number(b.top)-Number(a.top))};
      }
      // Visual groupings of public descriptions, not raw database ratings.
      const bands=[
       ['열악함','열악한','열악','매우열악함','형편없음','빈약함','부족함','부족한','미흡함','미흡한','기본','기본적','기본적인','기본수준','최소한의','poor','basic','minimal','inadequate'],
       ['평균이하','평균이하의','보통','평범함','평균','평균적','평균적인','적절함','적절한','준수함','준수한','쓸만함','쓸만한','괜찮음','괜찮은','무난함','무난한','belowaverage','adequate','average','decent','fair'],
       ['평균이상','평균이상의','양호','양호함','좋음','좋은','훌륭함','훌륭한','매우좋음','우수','우수함','우수한','good','verygood','aboveaverage','great','impressive'],
       ['최고','최고급','최상급','최상','최첨단','일류','세계최고','세계적','세계적인','최고수준','훌륭한수준','뛰어남','뛰어난','탁월함','매우우수함','excellent','superb','stateoftheart','top','topclass','outstanding','worldclass']
      ];
      const facMiss=new Set();
      function facility(d,k){
       const src=d.facilities||{},label=typeof src[k]==='string'?src[k].trim().slice(0,80):'';
       const word=norm(label).replace(/(?:1군|유소년|청소년|훈련|youth|training|facilities|facility|시설|수준의|등급|[():：])/g,'');
       const explicit=src[k+'Tier'];
       const step=[1,2,3,4].includes(explicit)?explicit:bands.findIndex(group=>group.includes(word))+1;
       // pt-fac-v1b (Fable 10): log a label we can't place once, so the word list can grow from real saves.
       if(label&&!step&&!facMiss.has(k+label)){facMiss.add(k+label);try{fetch('/api/log',{method:'POST',cache:'no-store',body:'[pt-fac] unmapped '+k+': '+label}).catch(()=>{})}catch(_){}}
       return {label,step};
      }
      // A person is never inferred to be a youth from age, nationality or shirt number.
      // A confirmed shared ID belongs to the youth group. Name-only conflicts stay with the first team.
      function campusSquads(d){
       const group=rows=>{
        const people=[],known=new Set();
        for(const r of list(rows)){
         const name=typeof r.name==='string'?r.name.trim():'';
         if(!name||r.club&&r.club!==d.club||r.clubId!=null&&d.clubId!=null&&String(r.clubId)!==String(d.clubId))continue;
         const raw=r.id??r.uid, id=(typeof raw==='number'||typeof raw==='string')?String(raw).trim():'';
         const key=/^(?:0+|-1)$/.test(id)?'':id;
         if(key&&known.has(key))continue;
         if(key)known.add(key);
         people.push({name,key})
        }
        return people
       };
       const senior=group(d.squad),youth=group(d.youth?.players);
       const youthIds=new Set(youth.map(r=>r.key).filter(Boolean));
       const training=senior.filter(r=>!r.key||!youthIds.has(r.key));
       const allNames=new Set(training.map(r=>r.name)),unknown=new Set(training.filter(r=>!r.key).map(r=>r.name));
       return {training,youth:youth.filter(r=>r.key?!unknown.has(r.name):!allNames.has(r.name))}
      }
      function campusGroup(k,site,players){
       const pin=root.querySelector(k==='training'?'.pt-sq':'.pt-academy'),title=k==='training'?'선수단':'유소년';
       const names=players.slice(0,3).map(p=>p.name),sig=JSON.stringify([names,players.length]);
       if(site._campus===sig)return;
       site._campus=sig;
       const count=pin.querySelector('em'),rack=site.querySelector('.pt-kit-group'),roster=site.querySelector('.pt-campus-names');
       count.textContent=players.length?players.length+'명':'';
       rack.replaceChildren();roster.replaceChildren();
       for(const name of names){
        rack.append(document.createElement('i'));
        const strip=document.createElement('b');strip.textContent=name;roster.append(strip)
       }
       const label=title+(players.length?' '+players.length+'명 · '+names.join(', '):'');
       pin.setAttribute('aria-label',label);site._campusLabel=label
      }
      function syncCampus(d,v){
       const today=/^\d{4}-\d{2}-\d{2}/.test(d.gameDate||'')?Date.parse(String(d.gameDate).slice(0,10)+'T00:00:00Z')/86400000:NaN;
       let changed=false;
       const groups=campusSquads(d);
       for(const [k,label] of [['training','훈련장'],['youth','아카데미']]){
        const b=by('ptSite-'+k),f=v[k];
        campusGroup(k,b,groups[k]);f.figures=Math.min(3,groups[k].length);
        b.hidden=false;
        if(!f.step){
         // The neutral plot is art only. No inferred level, save or improvement event.
         b.classList.remove('up');b.style.setProperty('--plot-x','0%');b.firstElementChild.textContent=label;
         b.setAttribute('aria-label',b._campusLabel+' · '+label);continue;
        }
        let record=opt[k];
        if(!d.archive&&Number.isFinite(today)&&(!record||today>=record.date)){
         if(!record||record.step!==f.step){
          record=opt[k]={step:f.step,date:today,up:!!record&&record.step<f.step};
          changed=true;
         }
        }
        const improved=!!record?.up&&record.step===f.step&&today>=record.date&&today-record.date<7;
        b.classList.toggle('up',improved);b.style.setProperty('--plot-x',((f.step-1)*100/3)+'%');
        const text=label+' '+f.step;
        if(b.firstElementChild.textContent!==text)b.firstElementChild.textContent=text;
        b.setAttribute('aria-label',b._campusLabel+' · '+label+' · '+(f.label||f.step+'단계')+(improved?' · 최근 시설 개선':''));
       }
       for(const [k,pin,tag] of [['training','.pt-sq','first8'],['youth','.pt-academy','academy8']]){
         const hit=by('ptSite-'+k),plate=root.querySelector(pin),step=v[k].step;
         const title=hit.getAttribute('aria-label');
         plate.setAttribute('aria-label',title);
         set(tag,step?String(step):'');by(tag).toggleAttribute('data-up',hit.classList.contains('up'))
       }
       root.toggleAttribute('data-campus',true);
       if(changed)save();
      }
      function model(d){
       const hist=history(d),c=d.crowd||{},cap=num(c.capacity)||null,avg=num(c.average);
       const ratio=cap&&avg!=null?Math.min(100,Math.round(avg/cap*100)):null;
       const park=cap&&cap<15000?'small':cap>=40000?'large':'standard';
       const stage=hist.known?hist.peak:Math.min(4,Math.max(hist.peak,hist.ups+1));
       if(stage>(opt.high||0)&&!d.archive&&d.career){opt.high=stage;opt.highDate=String(d.gameDate||'').slice(0,10);save()}
       const start=hist.known?1:Math.min(4,(opt.start||1)+hist.ups);
       const peak=opt.highDate&&d.gameDate&&d.gameDate<opt.highDate?1:opt.high;
       const lv=Math.min(4,Math.max(stage,peak||1,start));
       return {...hist,lv,cap,avg,ratio,park,stadium:String(c.stadium||'홈구장'),tickets:num(c.tickets),division:String(d.division||'리그 미확인'),map:opt.map||'hill',club:clean(d.club),
        training:facility(d,"training"),youth:facility(d,"youth")};
      }
      function close(back=false){
       if(dlg){if(dlg.open)dlg.close();dlg.remove();dlg=null}
       if(back&&origin?.isConnected)origin.focus({preventScroll:true});
       origin=null;
      }
      function stop(){close();previous=data=asset=courts=eventProbe=null;id=prevSig='';opt={}}
      function update(d,mode){
       const key=uid(d);
       if(key!==id){
        stop();id=key;
        try{
         const x=JSON.parse(localStorage.getItem(id)||'{}');
         if(Object.hasOwn(maps,x.map))opt.map=x.map;
         for(const k of ['training','youth'])if([1,2,3,4].includes(x[k]?.step)&&Number.isInteger(x[k]?.date))opt[k]={step:x[k].step,date:x[k].date,up:x[k].up===true};
         if(/^\d{4}-\d\d-\d\d$/.test(x.highDate))opt.highDate=x.highDate;
         for(const k of ['high','start'])if([1,2,3,4].includes(x[k]))opt[k]=x[k];
        }catch(_){}
       }
       if(mode!=='map'){if(previous!==d)data=null;return}
       if(data&&d.liveMatch?.match?.live&&previous?.gameDate===d.gameDate&&previous?.division===d.division&&previous?.liveMatch?.match?.live)return;
       const sig=[d.division,d.season,d.gameDate,d.version,d.squad?.length,d.youth?.players?.length,d.crowd?.capacity,d.crowd?.average,d.crowd?.tickets,d.crowd?.stadium,d.facilities?.training,d.facilities?.youth,d.facilities?.trainingTier,d.facilities?.youthTier,d.next?.[0]?.opp,d.next?.[0]?.date,d.next?.[0]?.home,fixtureArt(d),d.youth?.intakeDays].join('|');
       if(data&&previous===d&&prevSig===sig)return;
       previous=d;prevSig=sig;
       const v=data=model(d);
       syncCampus(d,v);
       root.dataset.city=v.map;root.dataset.level=v.lv;
       set('ptCityName',maps[v.map][0]);set('ptLevel','');
       const count=v.wins.length;
       set('ptStars',v.stars?(v.stars<5?'★'.repeat(v.stars):'★ × '+v.stars):'');
       by('ptStars').hidden=!v.stars;
       by('ptLand1').hidden=!red9()&&v.lv<2;by('ptLand2').hidden=!red9()&&v.lv<3;
       by('ptLand3').hidden=!red9()&&v.lv<4&&!count;
       by('ptLand3').classList.toggle('locked',!count);
       by('ptLand3').ariaLabel=count?'구단 우승 기록 '+count+'회':'기념 광장 · 우승 기록';
       set('ptCupCount',count?'우승 '+count+'회':'기념 광장');
       if((v.lv>1||count)&&!asset){
        const probe=asset=new Image();probe.onerror=()=>{if(probe===asset&&root)fail()};probe.src='/pt-buildings.webp';
        courts=new Image();courts.src='/pt-courts.webp';
       }
       const next=d.next?.[0],today=!!next?.opp&&!!d.gameDate&&day(next.date)===day(d.gameDate);
       const atHome=today&&yes(next.home);
       const fierce=list(d.rivalsFierce).some(r=>clean(r)===clean(next?.opp));
       const rivalry=today&&next.home===false&&fixtureArt(d)!=='final'&&(fierce||list(d.rivals).some(r=>clean(r)===clean(next.opp)));
       const expected=num(d.crowd?.expected);
       const rush=atHome&&v.cap&&(expected??v.avg)>=v.cap*.95;
       const intake=d.youth?.intakeDays===0;
       if((rush||rivalry||intake)&&!eventProbe){
        const probe=eventProbe=new Image();probe.onerror=()=>{if(probe===eventProbe&&root)fail()};probe.src='/pt-events.webp';
       }
       const rivalBus=by('ptBus');rivalBus.hidden=!rivalry;
       if(rivalry)rivalBus.replaceChildren(roadBody('coach',d.color||d.clubColor,false));
       by('ptQueue').hidden=!rush;by('ptIntake').hidden=!intake;
       by('ptBus').title=fierce?'더비 · '+clean(next?.opp):'라이벌전 · '+clean(next?.opp);
       by('ptQueue').title=expected!=null?'예상 관중 '+fmt(expected):'평균 관중 '+fmt(v.avg);
       v.derby=rivalry?(fierce?'DERBY DAY':'RIVAL DAY'):'';
       const ground=by('ptGround');ground.hidden=!v.cap&&v.stadium==='홈구장'&&v.avg==null;
       set('ptGroundName',v.stadium);
       set('ptAttendance',v.cap&&v.avg!=null?'평균 '+fmt(v.avg)+'  ·  '+v.ratio+'%':v.cap?'수용 '+fmt(v.cap):v.avg!=null?'평균 관중 '+fmt(v.avg):'');
       ground.title=[v.stadium,v.cap?'수용 '+fmt(v.cap):'',v.tickets!=null?'시즌권 '+v.tickets.toLocaleString('ko-KR')+'장':''].filter(Boolean).join(' · ');
       const gate=/^\d+$/.test(String(d.crowd?.capacity))&&/^\d+$/.test(String(d.crowd?.average))&&v.cap>0&&v.avg!=null&&v.avg<=v.cap&&Number.isSafeInteger(v.cap)&&Number.isSafeInteger(v.avg)&&
        !d.archive&&(!d.crowd?.career||d.crowd.career===d.career||d.crowd.career===d.careerRaw)&&(!d.crowd?.club||d.crowd.club===d.club)&&(!d.crowd?.season||d.crowd.season===d.season);
       ground.toggleAttribute('data-gate7',gate);
       if(gate)ground.title+=' · 평균 관중 '+fmt(v.avg)+' · 평균 점유율 '+v.ratio+'%';
       if(v.avg!=null&&v.cap&&!gate&&!d.archive)set('ptAttendance','수용 '+fmt(v.cap));
       by('ptSeats').hidden=!gate;
       by('ptSeats').style.setProperty('--sold',(v.ratio||0)+'%');
      }
      const buildings='<i class="pt-land l1"></i><i class="pt-land l2"></i><i class="pt-land l3"></i>';
      const html=()=>'<button type="button" data-pt="squad" class="pt-site" id="ptSite-training" hidden><span></span><i aria-hidden="true" class="pt-kit-group"></i><i aria-hidden="true" class="pt-campus-names"></i></button><button type="button" data-pt="intake" class="pt-site" id="ptSite-youth" hidden><span></span><i aria-hidden="true" class="pt-kit-group"></i><i aria-hidden="true" class="pt-campus-names"></i></button><button type="button" data-pt="game" id="ptBus"  class="pt-event" hidden aria-label="오늘 라이벌전"></button><button type="button" data-pt="city" id="ptQueue" class="pt-event" hidden aria-label="홈 관중 정보"></button><button type="button" data-pt="intake" id="ptIntake" class="pt-event" title="오늘 유스 입단 · 아카데미" hidden><span>유스 입단</span></button>'+button('city','도시 선택 · <span id="ptCityName"></span><b id="ptLevel"></b> ▾','pt-city pt-frame','도시 선택과 성장 기록').replace('<button ','<button id="ptCityButton" ')+
       '<button type="button" id="ptGround" data-pt="city"><b id="ptGroundName"></b><span id="ptAttendance"></span><span id="h9Gate"></span><span id="h9Form" aria-label="최근 경기"></span><i id="ptSeats"></i></button>'+
       '<button type="button" class="pt-land l1" id="ptLand1" data-pt="play" aria-label="클럽하우스" hidden></button>'+
       '<button type="button" class="pt-land l2" id="ptLand2" data-pt="buy" aria-label="이적 본부" hidden></button>'+
       '<button type="button" class="pt-land l3" id="ptLand3" data-pt="honours" hidden><span id="ptCupCount"></span></button>';
      function open(from,awards){
       if(dlg||!S.data?.club)return;
       const v=model(S.data);
       origin=from;
       const pane=dlg=document.createElement('dialog');pane.id='ptCities';pane.setAttribute('aria-labelledby','ptCityTitle');
       const items=Object.entries(maps).map(([k,[name]])=>'<button type="button" data-city-option="'+k+'">'+world.thumb(k)+'<b>'+name+'</b></button>').join('');
       const steps=levels.map((s,i)=>'<button type="button" data-step="'+(i+1)+'">'+s+'</button>').join('');
       pane.innerHTML='<header><div><small></small><h2 id="ptCityTitle">도시와 구단 시설</h2></div><button data-cancel aria-label="닫기">×</button></header>'+
        '<section class="pt-choices">'+items+'</section><div class="pt-body"><div class="pt-sample"><img alt="선택한 도시 미리보기">'+buildings+'<b></b></div>'+
        '<aside><h3>시설 미리보기</h3><div class="pt-levels">'+steps+'</div><p class="pt-rule"></p>'+
        '<label>시작 시설 <select aria-label="시작 시설">'+levels.map((s,i)=>'<option value="'+(i+1)+'">' +s+'</option>').join('')+'</select></label>'+
        '<h3 class="pt-ground-title"></h3><div class="pt-smallstats"></div><p class="pt-fac"></p></aside></div>'+
        '<details><summary>우승 기록</summary><div class="pt-winners"></div></details>'+
        '<footer><button data-more>명예의 전당</button><span></span><button data-cancel>취소</button><button data-save>도시 적용</button></footer>';
       const q=s=>pane.querySelector(s);
       q('header small').textContent=v.club+'  /  '+v.division+'  ·  '+village4(v);
       q('.pt-rule').textContent=(v.known?'리그와 승격 기록에 따라 성장해요. 강등돼도 시설은 남아요.':'리그 단계를 알 수 없어 시작 시설을 직접 고를 수 있어요.')+' 시설 이름을 눌러 미리 볼 수 있어요.';
       q('label').hidden=!!v.known;
       q('select').value=opt.start||1;
       q('.pt-ground-title').textContent=v.stadium;
       const facts=[['수용 인원',fmt(v.cap)],['평균 관중',fmt(v.avg)],['평균 점유율',v.ratio==null?'—':v.ratio+'%'],['시즌권',fmt(v.tickets)]];
       for(const [k,z] of [['1군 훈련 시설',v.training],['유소년 시설',v.youth]])if(z.label||z.step)facts.push([k,(z.label||'')+(z.step?(z.label?' · ':'')+z.step+'단계':'')]);
       for(const [k,z] of facts){
        const line=document.createElement('div'),b=document.createElement('b');line.textContent=k;b.textContent=z;line.appendChild(b);q('.pt-smallstats').appendChild(line);
       }
       q('.pt-fac').textContent=!v.cap?'수용 인원 미확인 · 기본 구장 표시':(v.park==='large'?'대형 아레나':v.park==='small'?'소형 구장':'일반 구장')+'  ·  수용 인원 기준';
       q('summary').textContent='우승 기록  '+v.wins.length+'회　·　1부 리그 우승  '+v.stars+'회';
       for(const w of v.wins){
        const row=document.createElement('div');row.textContent=w.season+'　'+(w.top?'★  ':'')+w.name;q('.pt-winners').appendChild(row);
       }
       if(!v.wins.length)q('.pt-winners').textContent='이 구단의 우승이 기록되면 여기에 전시해요.';
       q('details').open=awards;
       let choice=v.map,step=v.lv,currentSrc='';
       const plate=v.park==='standard'?null:new Image();
       const photo=q('.pt-sample>img');
       function renderSample(){
        if(dlg!==pane||!photo.complete||!photo.naturalWidth||(plate&&!plate.naturalWidth))return;
        const sample=q('.pt-sample');
        try{
         let art=venue(photo,plate,v.park,v.ratio);
         const color=root.style.getPropertyValue('--shirt');
         if(color)art=townLight(art,{...world.weather13(),map:choice},v.park,color,false,{lv:step,stage:step,section:0,cups:[],debut:[]},v.wins.length);
         sample.querySelector('canvas')?.remove();
         sample.appendChild(art)
        }catch(_){}
       }
       if(plate){plate.onload=renderSample;plate.src='/pt-'+v.park+'.webp'}
       photo.onload=renderSample;
       function preview(){
        const h=q('.pt-sample');h.dataset.step=step;
        world.sky(h,choice);if(currentSrc!==choice){currentSrc=choice;h.querySelector('canvas')?.remove();photo.src='/pt-'+maps[choice][1]+'.webp'}else renderSample()
        h.querySelector('b').textContent=maps[choice][0]+' · '+levels[step-1]+' '+(step===v.lv?'현재':'미리보기');
        for(const b of pane.querySelectorAll('[data-city-option]'))b.setAttribute('aria-pressed',String(b.dataset.cityOption===choice));
        for(const b of pane.querySelectorAll('[data-step]'))b.setAttribute('aria-pressed',String(+b.dataset.step===step));
        h.querySelector('.l1').hidden=step<2;h.querySelector('.l2').hidden=step<3;h.querySelector('.l3').hidden=step<4&&!v.wins.length;
        h.querySelector('.l3').classList.toggle('locked',!v.wins.length);
       }
       q('select').addEventListener('change',()=>{step=Math.min(4,Math.max(opt.high||1,+q('select').value+v.ups));preview()});
       pane.addEventListener('cancel',e=>{e.preventDefault();close(true)});
       pane.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();close(true)}e.stopPropagation()});
       pane.addEventListener('click',e=>{
        const b=e.target.closest('button');if(!b)return;
        if(b.dataset.cityOption){choice=b.dataset.cityOption;preview();return}
        if(b.dataset.step){step=+b.dataset.step;preview();return}
        if(b.hasAttribute('data-save')){
         if(uid(S.data)!==id){close();return}
         opt.map=choice;if(!v.known)opt.start=+q('select').value;
         save();previous=null;close(true);overview=false;go('now');draw();return;
        }
        const more=b.hasAttribute('data-more');close(true);if(more){go('trophy');draw()}
       });
       body.appendChild(pane);preview();pane.showModal();
       if(awards){q('summary').focus();q('details').scrollIntoView({block:'nearest'})}
       else q('[data-city-option][aria-pressed=true]').focus({preventScroll:true});
      }
      return {maps,update,stop,open,html,facility,history,model,get value(){return data},get plates(){return [asset,courts]},get scene(){return maps[data?.map||'hill'][1]}};
    })();

        const world=(()=>{
      const arr=v=>Array.isArray(v)?v.filter(Boolean):[];
      const txt=v=>String(v??'').trim();
      const esc=v=>txt(v).replace(/[&<>"']/g,x=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[x]));
      const int=v=>v!=null&&v!==''&&Number.isFinite(+v)?Math.round(+v):null;
      const fmt=v=>int(v)!=null?int(v).toLocaleString('ko-KR'):'—';
      const dt=s=>/^\d{4}-\d\d-\d\d/.test(s||'')?String(s).slice(0,10):'';
      const identity=d=>JSON.stringify([d.career||'',d.club||'']);let lastCoinOwner='';
      let pendingLoad=false,uid='',host=null,from=null,page='',game=null,busy=false,stamp='',saved=true;
      const tabs={growth:'성장 기록',route:'노선도',walk:'마을 산책',travel:'원정 수첩',events:'광장 소식',hero:'명예의 거리',youth:'유스 앨범',years:'타임머신',annual:'구단 연감',post:'우체국',climate:'풍경',check:'연동 점검'};
      const btn=(k,v,c='')=>'<button type="button" class="'+c+'" data-w="'+esc(k)+'">'+esc(v)+'</button>';
      const stat=(n,v)=>'<div class="wt-stat"><small>'+esc(n)+'</small><b>'+esc(v||'—')+'</b></div>';
      const line=(n,v)=>'<div class="wt-line"><span>'+esc(n)+'</span><b>'+esc(v||'—')+'</b></div>';
      // hub1: one career key, separate townScope (including club ID) per club.
      // Lazy, compare-before-write storage. Do not migrate legacy notes, coins or annuals.
      const hubLimits={shirt:[1,192],talk:[27,4096],tickets:[12,6144],covers:[12,4096],bookmarks:[12,3072]};
      const hubSize=value=>{
       const text=typeof value==='string'?value:JSON.stringify(value);
       return Math.max(text.length*2,new TextEncoder().encode(text).length)
      };
      let hubStore=null;
      function hubState(){
       if(hubStore)return hubStore;
       const h=hubStore={date:bookDay(game?.gameDate),season:game?.season,rows:{},lock:''};
       if(!game?.career||!game.club||!h.date||!h.season||!Y.careerKey){
        h.lock='커리어·구단·시즌·게임 날짜를 확인해 주세요.';return h
       }
       try{
        h.club=townScope(game);h.key=Y.careerKey(game,'pt.hub1.v1');
        if(!h.key||typeof h.key!=='string'||h.key.length>512)throw Error();
        h.raw=localStorage.getItem(h.key);
        if(h.raw!==null&&hubSize(h.key+h.raw)>65536)throw Error();
        const db=h.raw===null?{v:1,clubs:{}}:JSON.parse(h.raw);
        if(db?.v!==1||!db.clubs||Array.isArray(db.clubs)||typeof db.clubs!=='object')throw Error();
        const rows=Object.hasOwn(db.clubs,h.club)?db.clubs[h.club]:{};
        if(!rows||typeof rows!=='object'||Array.isArray(rows)||hubSize({[h.club]:rows})>32768)throw Error();
        for(const [k,list] of Object.entries(rows)){
         if(!Object.hasOwn(hubLimits,k)||!Array.isArray(list)||list.length>hubLimits[k][0]||hubSize(list)>hubLimits[k][1])throw Error();
         for(const x of list){
          if(!x?.date||bookDay(x.date)!==x.date)throw Error();
          if(x.date>h.date)h.lock='이전 날짜에서는 이후 기록을 숨기고 읽기만 할 수 있어요.'
         }
        }
        h.db=db;h.rows=rows
       }catch(_){h.lock='기기 저장소를 확인할 수 없어 원본을 유지했어요.'}
       return h
      }
      function hubRead(k){
       const h=hubState();
       return (h.rows[k]||[]).filter(x=>x.date<=h.date).map(x=>({...x}))
      }
      function hubPaused(d){
       const m=d?.liveMatch?.match;
       return busy||document.hidden||Y.matchOn?.()||!!(yes(m?.live)&&!yes(m?.done))
      }
      function hubLocked(){
       const h=hubState(),d=S.data||game;
       if(h.lock)return h.lock;
       if(!host||!game||!d||hubPaused(d)||replay||game.archive||d.archive||yearLock||townScope(d)!==h.club||
          bookDay(d.gameDate)!==h.date||d.season!==h.season||game!==d&&(townScope(game)!==h.club||game.version!==d.version))
        return '현재 시점에는 읽기만 가능해요. 정보를 확인하고 다시 열어 주세요.';
       return ''
      }
      function hubSave(k,list){
       const reason=hubLocked();if(reason)return reason;
       const h=hubState(),limit=hubLimits[k];
       if(!limit||!Array.isArray(list)||list.some(x=>!x?.date||bookDay(x.date)!==x.date||x.date>h.date))
        return '저장할 날짜나 항목을 확인해 주세요.';
       try{
        if(list.length>limit[0]||hubSize(list)>limit[1])return '보관 한도에 도달했어요. 기존 내용은 유지했어요.';
        const rows={...h.rows,[k]:list.slice()},db={...h.db,clubs:{...h.db.clubs,[h.club]:rows}};
        const full=()=>hubSize({[h.club]:rows})>32768||hubSize(h.key+JSON.stringify(db))>65536;
        // Only disposable dialogue history may be removed, never another club's data.
        if(full()&&rows.talk?.length){
         rows.talk=rows.talk.slice();while(rows.talk.length&&full())rows.talk.pop()
        }
        if(full())return '구단 또는 커리어 보관 한도에 도달했어요. 기존 기록을 유지했어요.';
        if(localStorage.getItem(h.key)!==h.raw)return h.lock='다른 창에서 기록이 바뀌었어요. 본부를 다시 열어 주세요.';
        const next=JSON.stringify(db);
        if(next!==h.raw)localStorage.setItem(h.key,next);
        h.db=db;h.rows=rows;h.raw=next;return ''
       }catch(_){return '저장하지 못했어요. 기기 저장 공간을 확인해 주세요.'}
      }

      // Keep the original route names; only the navigation groups are new.
      const hubGroups=[
       ['광장',['events','growth']],['마을 산책',['walk','tour','route']],['원정 수첩',['travel','question']],
       ['사람들',['hero','youth']],['기록관',['annual','cover','years','post']]
      ];
      const hubLabels={...tabs,walk:'전체 건물',tour:'한 바퀴 산책',travel:'일정과 메모',question:'질문 승차권',cover:'표지 엮기'};
      const hubTools=['climate','check'];
      let hubBack=null,hubTour=null,hubTopic='',hubTopics=[],hubActionFocus='';
      const hubMap=()=>body.dataset.pt==='map';
      function hubAllowed(k){
       return k==='check'||!busy&&(hubMap()||['years','annual','post','ground','tickets'].includes(k))
      }
      function hubReset(){
       routeStop7=1;routeDetail7=false;
       hubShirt.reset();
       hubStore=hubBack=hubTour=null;hubTopic=hubActionFocus='';hubTopics=[];
       hubTicket.reset();hubCover.reset()
      }
      function hubBar(k){
       const leaf=({feed:'events',ground:'years',tickets:'annual',life:lifeFrom==='hero'?'hero':'youth',locker:'check'})[k]||k;
       const groups=hubGroups.map(([name,pages])=>[name,pages.filter(hubAllowed)]).filter(([,pages])=>pages.length);
       const selected=groups.find(([,pages])=>pages.includes(leaf));
       const link=(to,name,on,cls='')=>'<button type="button" class="'+cls+(on?' wt-on':'')+'" data-w="tab:'+to+'"'+(on?' aria-current="page"':'')+'>'+name+'</button>';
       const tools=hubTools.filter(hubAllowed).map(t=>link(t,tabs[t],leaf===t)).join('');
       const top='<div class="wt-bar"><b id="wtLabel" title="'+esc(game.club)+'">'+esc(game.club||'아직 없음')+'</b><small>'+esc(game.season||'아직 없음')+'</small><span class="hub-name">구단 본부</span><div class="hub-tools">'+tools+btn('exit','닫기 ×')+'</div></div>';
       const nav=groups.map(([n,p],i)=>link(p[0],'<i aria-hidden="true"></i>'+n,p===selected?.[1],'hub-g'+i)).join('');
       const back=hubBack?btn('hub:back','◀ 돌아가기'):'';
       const subs=selected?selected[1].map(t=>link(t,hubLabels[t],leaf===t)).join(''):back;
       return top+(nav?'<nav class="hub-main" aria-label="구단 본부 주 메뉴">'+nav+'</nav>':'')+
        (subs?'<div class="hub-sub" role="group" aria-label="하위 메뉴">'+subs+'</div>':'')
      }
      function hubFocus(id){
       if(!host||!id)return;
       const el=[...host.querySelectorAll('[data-w]')].find(b=>b.dataset.w===id&&!b.disabled);
       el?.focus({preventScroll:true})
      }
      function hubTab(to){
       if(!hubAllowed(to))return;
       if(hubTools.includes(to)&&to===page&&hubBack)return hubReturn();
       keepDraft();
       if(hubTools.includes(to)){
        if(!hubTools.includes(page)&&page!=='locker'){
         const el=host.querySelector('.wt-body');
         hubBack={page,roomIndex,answer,scroll:el.scrollTop,chosen:hubActionFocus,
          bookmark:el.querySelector('.hbm-options [aria-pressed=true]')?.dataset.w.slice(9),
          draft:[...el.querySelectorAll('textarea,input[type=text],.wt-save input')].map(t=>t.value)}
        }
       }else if(to!=='locker')hubBack=null;
       if(to==='walk'){roomIndex=-1;answer=0;if(hubTour)hubTour.active=false}
       if(to==='question'&&page==='travel')hubTicket.reset();
       if(to==='events')hubTopic='';
       if(to==='route'){routeDetail7=false;if(page==='walk'&&roomIndex>=0)routeStop7=roomIndex}
       paint(to)
      }
      function hubReturn(){
       if(!hubBack)return;
       const b=hubBack;hubBack=null;
       if(!hubAllowed(b.page))return close(true);
       page=b.page;roomIndex=b.roomIndex;answer=b.answer;paint(page);
       const el=host.querySelector('.wt-body');
       el.querySelectorAll('textarea,input[type=text],.wt-save input').forEach((t,i)=>{if(b.draft[i]!=null)t.value=b.draft[i]});
       if(b.page==='post'){if(b.bookmark)pickBookmark(b.bookmark);countLetter()}
       el.scrollTop=b.scroll;hubFocus(b.chosen)
      }
      function hubKeys(e){
       if(page==='route'&&routeKeys7(e))return;
       if(e.altKey||e.ctrlKey||e.metaKey||!/^Arrow(Left|Right|Up|Down)$/.test(e.key))return;
       const wrap=e.target.closest('.hub-main,.hub-sub,.hub-tools,.hub-all,.hub-themes,.hub-cards,.hub-topics');
       if(!wrap)return;
       const nodes=[...wrap.querySelectorAll('button:not(:disabled)')],i=nodes.indexOf(e.target);
       if(i<0)return;
       const step=wrap.matches('.hub-all')?3:1;
       const offset={ArrowRight:1,ArrowLeft:-1,ArrowUp:-step,ArrowDown:step}[e.key];
       e.preventDefault();nodes[(i+offset+nodes.length)%nodes.length]?.focus()
      }

      // T03A. A route is only a short-lived list of building IDs; a skipped stop is not a visit.
      const hubScope=(x,d)=>x&&scoped(x,d)&&(!x.season||x.season===d.season);
      const hubOpp=x=>typeof x?.opp==='string'&&!/^(?:미수신|아직 없음|미정|—|-)$/.test(x.opp.trim())?x.opp.trim():'';
      function hubFixtures(d){
       const today=bookDay(d.gameDate);
       const next=arr(d.next).filter(x=>hubScope(x,d)&&hubOpp(x)&&(!today||!bookDay(x.date)||bookDay(x.date)>=today));
       return [next.find(x=>x.home===false),next[0]]
      }
      function hubWinText(d,wins){
       if(!wins.length&&!Array.isArray(d.trophyRooms))return '우승 기록 아직 없음';
       return '우승 기록 '+wins.length+'회'
      }
      function hubInjuryText(d){
       return Array.isArray(d.injuries)&&d.injuries.every(x=>typeof x?.player==='string'&&x.player.trim())?'부상 '+d.injuries.length+'명':'부상 명단 아직 없음'
      }
      function hubHints(d){
       const [away,next]=hubFixtures(d);
       const lead=hubShirt.face(d);
       return [txt(d.fans?.label)||'팬 분위기 아직 없음',away?hubOpp(away)+' 원정':'원정 일정 아직 없음',hubInjuryText(d),
        d.youth?.intakeDays===0?'오늘 유스 입단':'아카데미',txt(lead?.name)||'구단 유니폼',hubWinText(d,city.value?.wins||[]),
        next?'다음 상대 · '+hubOpp(next):'다음 상대 아직 없음',txt(d.level?.title)||'감독의 하루','구단 회계']
      }
      function hubAll(d){
       const hints=hubHints(d);
       return '<div class="hub-heading"><h3>'+esc(label(city.value?.map))+' 산책</h3><small>건물을 골라 주민과 이야기해요.</small>'+
         btn('tab:tour','한 바퀴 산책 ▶','hub-green')+'</div><div class="hub-all">'+zones.map((z,j)=>
          '<section><strong><span>0'+(j+1)+'</span>'+z+'</strong>'+[0,1,2].map(t=>{
           const i=j*3+t;
           return '<button type="button" data-w="visit:'+i+'" title="'+esc(roomsData[i][0]+' · '+hints[i])+'">'+district(i)+
            '<span><b>'+roomsData[i][0]+'</b><small>'+esc(hints[i])+'</small></span></button>'
          }).join('')+'</section>').join('')+'</div>'
      }
      function hubCourses(d){
       const [away]=hubFixtures(d),fresh=arr(d.market?.arrivals).some(x=>hubScope(x,d)&&txt(x.player)&&recent(d,x.date));
       const youth=d.youth?.intakeDays===0||arr(d.youth?.players).some(x=>hubScope(x,d)&&recent(d,x.joined||x.track?.joined));
       return [
        {name:'원정 가는 길',ids:[1,6,0],hint:away?hubOpp(away)+' 원정 이야기를 들어 보세요.':'원정 일정 아직 없음 · 역에서 일정을 확인해요.'},
        {name:'새 얼굴',ids:fresh&&!youth?[4,3,7]:[3,4,7],hint:youth?'유소년 학교에서 새 기수 소식을 들어 보세요.':fresh?'상점에서 영입 소식을 확인해요.':'새 소식 아직 없음 · 학교와 상점을 둘러보세요.'},
        {name:'구단 구경',ids:[5,4,7],hint:'박물관부터 감독 자택까지, 구단의 발자취를 따라가요.'}
       ]
      }
      function hubNewTour(route){
       hubTour={name:route.name,ids:route.ids.slice(),seen:[],skip:[],done:false}
      }
      const hubRemaining=t=>t.ids.filter(i=>!t.seen.includes(i)&&!t.skip.includes(i));
      function hubTourPage(d){
       const routes=hubCourses(d);
       if(!hubTour)hubNewTour(routes[hubFixtures(d)[0]?0:2]);
       const t=hubTour,h=hubHints(d),remaining=hubRemaining(t),next=remaining[0];
       const note=routes.find(x=>x.name===t.name)?.hint||'광장에서 고른 창구를 이어서 걸어요.';
       const switcher='<div class="hub-themes">'+routes.map((x,j)=>btn('htr:route:'+j,x.name,x.name===t.name?'wt-on':'')).join('')+'</div>';
       const cards=t.ids.map((i,j)=>{
        const label=t.seen.includes(i)?'다시 듣기':t.skip.includes(i)?'건너뛴 곳':next===i?'여기서 출발':'먼저 들르기';
        return '<article class="'+(i===next?'is-next':'')+'"><button type="button" class="hub-spot" data-w="htr:start:'+i+'"><span class="hub-crop">'+district(i)+'</span>'+
         '<span><b>'+roomsData[i][0]+'</b><small>'+roomsData[i][1]+' · '+esc(h[i])+'</small></span></button>'+
         '<footer>'+btn('htr:start:'+i,label+' ▶',next===i?'hub-green':'')+(remaining.includes(i)?btn('htr:skip:'+i,'건너뛰기'):'')+'</footer></article>'
       }).join('');
       return '<div class="hub-heading"><h3>한 바퀴 산책</h3>'+switcher+'</div>'+
        '<div class="hub-route"><strong>'+esc(t.name)+'</strong><span>'+esc(t.done?'산책을 마쳤어요. 들른 장소를 표지에 남겨 보세요.':note)+'</span><small>방문 '+t.seen.length+' / '+t.ids.length+'</small></div>'+
        '<div class="hub-cards" style="--stops:'+t.ids.length+'">'+cards+'</div>'+
        '<div class="hub-foot"><small>'+(t.seen.length?'다녀온 순서　'+t.seen.map(i=>roomsData[i][0]).join(' → '):'먼저 들를 곳을 고르세요. 건너뛴 곳은 방문에 포함되지 않아요.')+
        '</small>'+btn('htr:restart','다시 걷기')+(t.seen.length?btn('htr:cover','연감 표지로 보내기 ▶','wt-on'):'')+'</div>'
      }
      function hubRepaintRoom(){if(page==='walk')paint('walk')}
      function hubEnter(i,onTour){
       if(!Number.isInteger(i)||!roomsData[i])return;
       const t=onTour?hubTour:null;
       if(!t&&hubTour)hubTour.active=false;
       if(i===0)hubPub.enter(game,t?.seen||[]);
       if(t){
        t.active=true;t.done=false;t.skip=t.skip.filter(n=>n!==i);
        if(!t.seen.includes(i))t.seen.push(i)
       }
       roomIndex=i;answer=0;page='walk';paint('walk')
      }
      function hubRoomNav(i){
       const t=hubTour;
       if(t?.active&&t.ids.includes(i)){
        const left=hubRemaining(t);
        return '<div class="hub-foot"><small>'+esc(t.name)+'　·　방문 '+t.seen.length+' / '+t.ids.length+'</small>'+
         btn('tab:tour','코스 보기')+btn('tab:walk','전체 건물')+
         (left.length?btn('htr:start:'+left[0],roomsData[left[0]][0]+' 방문 ▶','hub-green'):'')+btn('htr:end','산책 마치기','wt-on')+'</div>'
       }
       return '<div class="wt-row">'+btn('visit:'+(i+8)%9,'◀ 이전 건물')+btn('visit:-1','전체 건물')+btn('tab:route','노선도')+btn('coins:F','사진관')+btn('visit:'+(i+1)%9,'다음 건물 ▶')+'</div>'
      }
      function hubTourAct(a){
       const [,op,arg]=a.split(':'),i=Number(arg),t=hubTour;
       if(op==='route'){
        const route=hubCourses(game)[i];if(!route)return;
        if(!t||t.name!==route.name)hubNewTour(route)
       }else if(!t)return;
       else if(op==='restart')hubNewTour(t);
       else if(op==='start'&&t.ids.includes(i))return hubEnter(i,true);
       else if(op==='skip'&&hubRemaining(t).includes(i))t.skip.push(i);
       else if(op==='end'){t.skip.push(...hubRemaining(t));t.done=true}
       else if(op==='cover'&&t.seen.length){
        hubCover.fromWalk(t.seen.slice(),t.name);paint('cover');return
       }else return;
       if(hubTour){hubTour.active=false;hubTour.done=!hubRemaining(hubTour).length}
       paint('tour')
      }

      // T05A. An opponent groups two destinations visually, never two fixture records.
      function hubPlaza(d){
       const sites=season127.list11();
       const [away,next]=hubFixtures(d),h=hubHints(d),list=[];
       function add(key,title,i,role,fact,to){
        let t=list.find(o=>o.key===key);
        if(!t){t={key,title,rows:[]};list.push(t)}
        t.rows.push({i,role,fact,to})
       }
       for(const [x,i,role] of [[away,1,'다음 원정'],[next,6,'다음 경기']]){
        if(!x)continue;
        add('opp:'+norm(x.opp),hubOpp(x),i,role,(bookDay(x.date)||'경기일 아직 없음')+' · '+(txt(x.comp)||'대회 아직 없음'),'visit:'+i)
       }
       if(txt(d.fans?.label))add('fans',h[0],0,'응원석','팬 분위기 · '+h[0],'visit:0');
       if(h[4]!=='구단 유니폼')add('shop',h[4],4,'오늘의 유니폼',h[4],'visit:4');
       if(city.value?.wins?.length)add('cups',h[5],5,'구단 통산',h[5],'visit:5');
       // Keep every old bulletin and its destination reachable, including party, youth and player links.
       const roomFor={'party':5,'tab:youth':3,'tab:travel':1,'go:training':7,'go:youth':3};
       notices.forEach((v,n)=>{
        const i=v.k.startsWith('visit:')?Number(v.k.slice(6)):v.k.startsWith('young:')?3:roomFor[v.k]??5;
        if(v.n==='다음 상대'&&next&&norm(next.opp)===norm(v.v))return;
        add('notice:'+n,v.n,i,roomsData[i][1],txt(v.v)||'아직 없음','bulletin:'+n)
       });
       if(!list.length)add('empty','소식 아직 없음',7,'감독 자택','소식이 오기 전에도 마을을 둘러볼 수 있어요.','tab:walk');
       hubTopics=list;
       const t=list.find(x=>x.key===hubTopic)||list[0];hubTopic=t.key;
       const pair=t.rows.length===2;
       const nav=list.map((x,n)=>'<button type="button" aria-pressed="'+(x===t)+'" data-w="hpl:pick:'+n+'">'+district(x.rows[0].i)+
        '<span><b>'+esc(x.title)+'</b><small>'+x.rows.map(r=>roomsData[r.i][0]).join(' · ')+'</small></span></button>').join('');
       const panes=t.rows.map(({i,role,fact,to})=>'<article><div>'+district(i)+'</div><header><b>'+roomsData[i][0]+'</b><small>'+esc(role)+'</small></header>'+
        '<p>'+esc(fact)+'</p>'+btn(to,(to.startsWith('visit:')?roomsData[i][1]+' 만나기':'자세히 보기')+' ▶')+'</article>').join('');
       return '<div class="hub-heading"><h3>광장 소식</h3><small>'+esc(bookDay(d.gameDate)||'게임 날짜 아직 없음')+'</small>'+
        btn('camp','마을 증축 · 기존 본부')+'</div>'+
        '<nav class="q11Hub" aria-label="마을 바로가기">'+btn('hpl:feed','광장 소식'+(by('q11News').textContent?' '+by('q11News').textContent:''))+
        (by('ptPress').hidden?'':btn('hpl:press','가판대'+(by('ptIssue').hidden?'':' · 새 호')))+btn('go:stand','신문 전체')+
        btn('hpl:growth','성장 기록'+(by('ptProgress').hidden?'':' · '+by('ptStep').textContent))+
        (by('ptLaurels').hidden?'':btn('hpl:medals','기념 배지 · '+by('ptLaurels').querySelector('b').textContent))+
        sites.map(([k,name])=>btn('hpl:season:'+k,'시즌 장소 · '+name)).join('')+'</nav>'+
        '<div class="hub-plaza"><div class="hub-topics" aria-label="주제 고르기">'+nav+'</div><section>'+
        '<header><span>'+(pair?'같은 상대':'마을 이야기')+'</span><b>'+esc(t.title)+'</b></header><div class="hub-panes">'+panes+'</div>'+
        '<div class="hub-foot"><small>'+(pair?'같은 상대의 일정을 각각 표시해요.':'관심 있는 주제를 골라 보세요.')+'</small>'+
        (pair?btn('hpl:pair','두 곳 이어 걷기 ▶','wt-on'):btn('tab:tour','한 바퀴 산책 ▶','wt-on'))+'</div></section></div>'+
        (notices.length?'<div class="hub-foot hub-news"><small>기존 광장 알림</small>'+btn('hpl:feed','알림 전체 보기')+btn('cycle','다음 소식을 홈에')+'</div>':'')
      }
      function hubPlazaAct(a){
       if(a==='hpl:press'){close(true);stand.open();return}
       if(a==='hpl:growth'||a==='hpl:medals'){chapter=a==='hpl:medals'?2:0;block=-1;paint('growth');return}
       if(a.startsWith('hpl:season:')){close();season127.link11(a.slice(11),'',by('ycenter'));return}
       if(a==='hpl:feed'){paint('feed');return}
       if(a==='hpl:pair'){
        const topic=hubTopics.find(x=>x.key===hubTopic);
        if(topic?.rows.length===2){
         hubNewTour({name:topic.title,ids:topic.rows.map(x=>x.i)});paint('tour')
        }
        return
       }
       const topic=hubTopics[Number(a.split(':')[2])];
       if(!topic)return;
       hubTopic=topic.key;paint('events');
       const active=host.querySelector('.hub-topics [aria-pressed=true]');
       active?.focus({preventScroll:true});active?.scrollIntoView({block:'nearest'})
      }
      function hubHandle(a){
       if(a.startsWith('r7:')){routeAct7(a);return true}
       if(a==='hub:back'){hubReturn();return true}
       if(a.startsWith('hs7:')){hubShirt.act(a);return true}
       if(a.startsWith('bookmark:')){pickBookmark(a.slice(9));return true}
       if(a.startsWith('hqt:'))hubTicket.act(a);
       else if(a.startsWith('hcv:'))hubCover.act(a);
       else if(a.startsWith('hpb:'))hubPub.act(a);
       else if(a.startsWith('htr:'))hubTourAct(a);
       else if(a.startsWith('hpl:'))hubPlazaAct(a);
       else return false;
       return true
      }

      // B01A. Only an actual visit or a deliberate question advances a resident's history.
      const hubPub=(()=>{
       let current=null,history=[],session='',notice='';
       const word=v=>typeof v==='string'&&!/^(?:미수신|아직 없음|—|-)$/.test(v.trim())?v.trim():'';
       const scope=d=>JSON.stringify([identity(d),d.season,bookDay(d.gameDate),!!d.archive]);
       function reset(){current=null;history=[];session='';notice=''}
       // Compact, non-reversible repetition hints only. Never use them as match/player keys.
       function token(v){
        let h=2166136261;
        for(const c of JSON.stringify(v))h=Math.imul(h^c.codePointAt(0),16777619);
        return (h>>>0).toString(36)
       }
       const heard=x=>history.some(h=>h.r===x.r&&h.f===x.f);
       function remember(d,x){
        current=x;
        if(!x?.line)return;
        const record={date:bookDay(d.gameDate),r:x.r,q:x.q,f:x.f,s:x.s};
        if(history[0]?.r===x.r&&history[0]?.f===x.f&&history[0]?.s===x.s)return;
        history=[record,...history.filter(h=>h.r!==x.r||h.f!==x.f)].slice(0,27);
        while(history.length&&hubSize(history)>4096)history.pop();
        const problem=hubLocked()||notice||hubSave('talk',history);
        if(problem)notice='이번 창에서만 대화를 기억해요.'
       }
       // Each resident supplies facts, display text, priority and a destination. No generated FM quotes.
       function topic(r,q,fact,line,to,priority=0){
        return {r,q,line,to,priority,f:token([r,q,fact]),s:token(line)}
       }
       function recentForm(d,today){
        const a=[],rows=Array.isArray(d.recent)?d.recent:[];
        for(const g of rows.slice(0,6)){
         const when=bookDay(g?.date);
         if(!when||when>today||!hubScope(g,d)||!word(g.opp)||!validScore(g))break;
         if(a.length&&when>=bookDay(a.at(-1).date)){
          if(when>bookDay(a.at(-1).date))return [];
          a.pop();break
         }
         a.push(g)
        }
        return a.slice(0,5)
       }
       function pub(d){
        const today=bookDay(d.gameDate),past=recentForm(d,today),last=past[0],run=d.status?.winRun;
        const fan=word(d.fans?.label),trends=arr(d.fans?.trends).map(word).filter(Boolean).slice(0,3);
        const pending=x=>hubScope(x,d)&&word(x.opp)&&(!x.date||bookDay(x.date)&&(!today||bookDay(x.date)>=today));
        const next=Array.isArray(d.next)?d.next:[],away=next.find(x=>x?.home===false&&pending(x)),n=next[0];
        const tags=trends.map(t=>t.startsWith('#')?t:'#'+t).join('  ');
        const questions=[
         ['오늘 펍 분위기는 어때요?','팬 분위기',topic(0,0,fan,fan?'지금 응원석은 ‘'+fan+'’예요. 팬 광장도 둘러볼까요?':'','go:fans')],
         ['다음 원정은 어디로 가죠?','원정 일정',topic(0,1,away&&[away.opp,bookDay(away.date),away.comp,ref(away)],away?'다음 원정 상대는 '+word(away.opp)+'입니다. 역장에게 일정을 물어볼까요?':'','visit:1',away&&today&&bookDay(away.date)===today?3:0)],
         ['팬들이 또 무슨 얘기를 해요?','팬 화제',topic(0,2,tags,tags?'요즘 응원석 화제는 '+tags+'입니다. 팬 광장에 가 볼까요?':'','go:fans')]
        ];
        const options=questions.map(row=>row[2]);
        if(pending(n)){
         const listed=a=>arr(a).some(v=>norm(word(v?.name||v))===norm(n.opp));
         const kind=listed(d.rivalsFierce)?'더비':listed(d.rivals)?'라이벌전':'';
         if(kind)options.push(topic(0,3,[n.opp,bookDay(n.date),n.comp,kind],word(n.opp)+'전은 '+kind+'예요. 지난 맞대결을 볼까요?','go:rival',today&&bookDay(n.date)===today?4:1))
        }
        if(Number.isSafeInteger(run)&&run>=3&&(!last||last.res==='W')){
         options.push(topic(0,4,[run,last?.date,last?.opp],run+'연승을 이어 가고 있어요. 응원석에도 들러 볼까요?','go:fans',2))
        }else if(last?.res==='L'&&past[1]?.res==='L'&&!(Number.isSafeInteger(run)&&run>0)){
         options.push(topic(0,5,[last.date,last.opp,past[1].date,past[1].opp],'최근에 받은 두 경기에서 패배가 이어졌어요. 팬들의 이야기를 들어 볼까요?','go:fans',2))
        }
        return {questions,options,fan,past,last}
       }
       const residents={0:pub};
       function enter(d,visited=[]){
        if(busy||document.hidden)return;
        const id=scope(d);
        if(id!==session){reset();session=id}
        if(!notice){
         const stored=hubRead('talk');
         if(stored.every(h=>h&&Number.isInteger(h.r)&&Number.isInteger(h.q)&&typeof h.f==='string'&&typeof h.s==='string'))history=stored.slice(0,27);
         else notice='이번 창에서만 대화를 기억해요.'
        }
        const resident=0,rows=history.filter(h=>h.r===resident),recent=rows.slice(0,3);
        const age=x=>{const n=rows.findIndex(h=>h.q===x.q);return n<0?Infinity:n};
        const fresh=residents[resident](d).options.filter(x=>x.line&&!heard(x)&&!recent.some(h=>h.s===x.s)&&!(x.q===1&&visited.includes(1)));
        fresh.sort((a,b)=>b.priority-a.priority||age(b)-age(a)||a.q-b.q);
        remember(d,fresh[0]||null)
       }
       function act(a){
        if(busy||document.hidden||page!=='walk'||roomIndex!==0||!/^hpb:[0-2]$/.test(a))return;
        if(scope(game)!==session)return;
        remember(game,residents[0](game).questions[+a.slice(-1)][2]);
        hubRepaintRoom();
        host?.querySelector('[data-w="'+a+'"]')?.focus({preventScroll:true})
       }
       function render(d){
        const {questions,options,fan,past,last}=residents[0](d);
        const choice=options.find(x=>x.f===current?.f&&x.q===current?.q);
        const missing=choice&&!choice.line;
        const answer=missing?questions[choice.q][1]+' 아직 없음 · 이 항목은 FM에서 못 받았어요.':
         choice?'“'+choice.line+'”':questions.some(([, ,x])=>x.line&&!heard(x))?'듣고 싶은 질문을 골라 주세요.':
         questions.some(([, ,x])=>x.line)?'새 이야기는 여기까지예요. 질문을 골라 다시 들을 수 있어요.':'아직 없음 · 팬 소식과 원정 일정이 아직 전달되지 않았어요.';
        const actions=[['go:fans','팬 광장'],['go:rival','라이벌 기록'],['visit:1','중앙역으로']];
        return '<section class="hpb-room" aria-label="서포터스 펍"><div class="hpb-portrait">'+district(0)+
         '<div><strong>서포터스 펍</strong><span>'+esc(fan||'분위기 아직 없음')+'</span></div></div><div class="hpb-chat">'+
         '<strong>펍 주인에게 물어보기</strong><div class="hpb-choices">'+questions.map(([label,,x])=>{
          const active=choice===x;
          return '<button type="button" data-w="hpb:'+x.q+'" aria-pressed="'+active+'"><b>'+(active?'›　':'')+label+'</b><span>'+(!x.line?'아직 없음':active?'지금 듣는 중':heard(x)?'다시 듣기':'물어보기')+'</span></button>'
         }).join('')+'</div><div class="hpb-answer" role="status"><b>'+esc(answer)+'</b><span>마을 대사'+(notice?'　·　'+esc(notice):'')+'</span></div>'+
         '<div class="hpb-facts"><span>직전 경기　'+(last?esc(last.opp)+' '+esc(score(last)):'아직 없음')+'</span><span>'+(past.length?'최근 '+past.length+'경기　'+past.filter(g=>g.res==='W').length+'승':'최근 기록　아직 없음')+'</span></div>'+
         '<div class="hpb-links">'+actions.map(([a,n])=>btn(a,n,!missing&&choice?.to===a?'wt-on':'')).join('')+'</div></div></section>'
       }
       return {render,enter,act,reset,recentForm}
      })();

      // T09A. This overlay never rewrites the published yearbook, selected match or FM data.
      const hubCover=(()=>{
       let draft=null,pick=-1,mode='edit',note='',past=null;
       const key=d=>JSON.stringify([identity(d),d.season,d.gameDate,!!d.archive]);
       const place=i=>Number.isInteger(i)&&i>=0&&i<roomsData.length;
       const titleOf=t=>Array.from(String(t??'').replace(/[\u0000-\u001f\u007f]/g,' ')).slice(0,24).join('');
       const valid=r=>r&&typeof r.season==='string'&&txt(r.season)&&!!bookDay(r.date)&&bookDay(r.date)===r.date&&
         typeof r.title==='string'&&titleOf(r.title)===r.title&&Array.isArray(r.ids)&&r.ids.length>=1&&r.ids.length<=3&&r.ids.every(place)&&new Set(r.ids).size===r.ids.length;
       const rowsOk=rows=>Array.isArray(rows)&&rows.length<=12&&rows.every(valid)&&new Set(rows.map(r=>r.season)).size===rows.length;
       const command=(k,t,on=false)=>btn('hcv:'+k,t,on?'wt-on':'');
       function reset(){draft=past=null;pick=-1;mode='edit';note=''}
       function start(d,ids,title){
        reset();
        const rows=hubRead('covers'),old=rowsOk(rows)&&rows.find(r=>r.season===d.season&&r.date<=bookDay(d.gameDate));
        draft={owner:key(d),stamp:JSON.stringify(rows),ids:ids||old?.ids?.slice()||[1,6,0],title:ids?titleOf(title):old?.title??'우리 마을 산책'};
        if(!ids&&old)note='저장한 표지예요. 수정한 뒤 미리 볼 수 있어요.'
       }
       function fromWalk(ids,title){
        const chosen=[...new Set(arrIds(ids))].slice(0,3);
        if(chosen.length)start(game,chosen,title)
       }
       function arrIds(ids){return Array.isArray(ids)?ids.filter(place):[]}
       function picture(r,club,season){
        const caption=txt(r.title)||'구단 연감';
        return '<div class="hcv-book"><div class="hcv-inset"><span>'+esc(club||'아직 없음')+'</span><strong>'+esc(season||'아직 없음')+'</strong>'+
         '<div class="hcv-strip">'+r.ids.map(i=>'<div role="img" aria-label="'+esc(roomsData[i][0])+'">'+district(i)+'</div>').join('')+'</div>'+
         '<b class="hcv-caption">'+esc(caption)+'</b><span>'+r.ids.map(i=>esc(roomsData[i][0])).join(' · ')+'</span></div></div>'
       }
       function face(x){
        if(!x||!game||x.club!==game.club||!x.season)return '';
        const rows=hubRead('covers'),r=rowsOk(rows)&&rows.find(v=>v.season===x.season&&v.date<=bookDay(game.gameDate));
        return r?picture(r,x.club,x.season):''
       }
       function detail(d,i){
        const [away,next]=hubFixtures(d);
        if(i===0)return txt(d.fans?.label)||'아직 없음';
        if(i===1){return away?txt(away.opp)+' 원정':'아직 없음'}
        if(i===6)return txt(next?.opp)?'다음 상대 · '+txt(next.opp):'아직 없음';
        return roomsData[i][1]
       }
       function slot(d,i,k){
        const name=roomsData[i][0],step=(direction,symbol,label)=>'<button type="button" data-w="hcv:'+direction+':'+k+'" aria-label="'+esc(name+' '+label)+'">'+symbol+'</button>';
        return '<div class="hcv-place"><b>0'+(k+1)+'</b>'+district(i)+'<div><strong>'+esc(name)+'</strong><small>'+esc(detail(d,i))+'</small></div>'+
         (k?step('up','↑','위로'):'')+(k+1<draft.ids.length?step('down','↓','아래로'):'')+command('pick:'+k,'바꾸기')+'</div>'
       }
       function choices(){
        const taken=draft.ids,selected=taken[pick];
        return '<strong>어디를 표지에 넣을까요?</strong><div class="hcv-tiles">'+roomsData.map(([name],i)=>{
         const attr=i===selected?'class="wt-on" aria-pressed="true"':taken.includes(i)?'disabled':'';
         return '<button type="button" data-w="hcv:set:'+i+'" '+attr+'>'+district(i)+esc(name)+'</button>'
        }).join('')+'</div><div class="hcv-buttons">'+(taken.length>1&&selected!=null?command('remove','이 장면 빼기'):'')+command('edit','돌아가기')+'</div>'
       }
       function editor(d){
        return '<strong>어떤 장면을 표지에 남길까요?</strong>'+
         '<div class="hcv-list">'+draft.ids.map((i,k)=>slot(d,i,k)).join('')+(draft.ids.length<3?command('pick:'+draft.ids.length,'＋ 장소 추가'):'')+'</div>'+
         '<label class="hcv-title">제목<input id="hcvTitle" autocomplete="off" maxlength="48" placeholder="구단 연감" value="'+esc(draft.title)+'"><span>'+Array.from(draft.title).length+' / 24자</span></label>'+
         '<div class="hcv-buttons">'+command('shelf','보관한 표지')+command('preview','표지 미리보기 ▶',true)+'</div>'
       }
       function shelf(rows){
        return '<strong>보관한 표지</strong><div class="hcv-shelf">'+(rows.length?rows.map((r,k)=>command('read:'+k,r.season,past?.season===r.season)).join(''):'아직 보관한 표지가 없어요.')+'</div>'+
         (past?'<span>'+esc(past.date)+'에 보관한 표지예요.</span>':'')+'<div class="hcv-buttons">'+command('edit','이번 시즌 표지로 돌아가기')+'</div>'
       }
       function render(d){
        if(draft?.owner!==key(d))start(d);
        const rows=hubRead('covers'),ok=rowsOk(rows),lock=hubLocked()||(!ok?'저장된 표지를 확인할 수 없어요.':draft.stamp!==JSON.stringify(rows)?'다른 창에서 표지가 바뀌었어요. 본부를 다시 열어 주세요.':'');
        const old=mode==='shelf'&&ok&&rows.find(r=>r.season===past?.season&&r.date<=bookDay(d.gameDate));
        const visible=old||draft;
        let right;
        if(mode==='shelf')right=shelf(ok?rows.filter(r=>r.date<=bookDay(d.gameDate)):[]);
        else if(mode==='pick')right=choices();
        else if(mode==='edit')right=editor(d);
        else right='<strong>'+(mode==='saved'?'표지를 보관했어요.':'이 모습으로 표지를 남길까요?')+'</strong>'+
         '<span>'+esc(d.season||'아직 없음')+' · '+draft.ids.map(i=>esc(roomsData[i][0])).join(' → ')+'</span>'+
         '<span>선택한 장소와 제목만 이 기기에 남겨요.<br>연감 본문과 대표 경기는 그대로예요.</span>'+
         '<div class="hcv-buttons">'+command('edit','다시 편집')+(mode==='saved'?command('annual','구단 연감 보기 ▶',true):lock?'':command('save',rows.some(r=>r.season===d.season)?'이번 시즌 표지 교체':'이번 시즌 표지 저장',true))+'</div>';
        return '<div class="hcv-layout"><section class="hcv-stage">'+picture(visible,d.club,old?old.season:d.season)+'</section>'+
         '<section class="hcv-panel"><div class="hcv-bar"><h3>연감 표지 엮기</h3>'+command('annual','구단 연감 ▶')+'</div>'+right+
         '<div role="status">'+esc(lock||note||(mode==='edit'?'화살표로 순서를 바꾸고, 한 곳에서 세 곳까지 고르세요.':'표지는 구단마다 최대 12시즌까지 보관해요.'))+'</div></section></div>'
       }
       function post(){
        const input=host.querySelector('#hcvTitle');
        if(!input)return;
        const refresh=()=>{
         draft.title=titleOf(input.value);
         if(input.value!==draft.title)input.value=draft.title;
         input.nextElementSibling.textContent=Array.from(draft.title).length+' / 24자';
         host.querySelector('.hcv-caption').textContent=txt(draft.title)||'구단 연감'
        };
        input.oninput=e=>{if(!e.isComposing)refresh()};
        input.oncompositionend=refresh
       }
       function save(){
        const d=game,rows=hubRead('covers'),lock=hubLocked();
        if(lock)return lock;
        if(key(d)!==draft.owner||!rowsOk(rows)||draft.stamp!==JSON.stringify(rows))return '표지 정보가 달라졌어요. 본부를 다시 열어 주세요.';
        const entry={season:d.season,date:bookDay(d.gameDate),ids:draft.ids.slice(),title:txt(draft.title)};
        if(!valid(entry))return '시즌과 날짜, 장소를 확인해 주세요.';
        const next=rows.filter(r=>r.season!==entry.season).concat(entry);
        if(next.length>12||hubSize(next)>4096)return '표지 보관 한도에 도달했어요. 다시 편집에서 제목을 복사해 주세요.';
        const error=hubSave('covers',next);
        if(error)return error;
        draft.stamp=JSON.stringify(next);mode='saved';return ''
       }
       function act(a){
        if(page!=='cover'||busy||!draft||draft.owner!==key(game))return;
        const [,cmd,arg]=a.split(':'),i=Number(arg),v=draft.ids;
        const input=host.querySelector('#hcvTitle');
        if(input)draft.title=titleOf(input.value);
        note='';
        let focus='';
        if(cmd==='annual'){
         yearSeason=past?.season&&mode==='shelf'?past.season:game.season;yearPage=0;paint('annual');return
        }
        if(cmd==='edit'){mode='edit';past=null}
        else if(cmd==='shelf'){mode='shelf';past=null}
        else if(cmd==='read'&&mode==='shelf'){
         const rows=hubRead('covers');
         if(rowsOk(rows))past=rows.filter(r=>r.date<=bookDay(game.gameDate))[i]||null
        }
        else if(cmd==='preview'&&mode==='edit')mode='preview';
        else if(cmd==='save'&&mode==='preview')note=save();
        else if(cmd==='pick'&&mode==='edit'&&Number.isInteger(i)&&i>=0&&i<=v.length&&i<3){pick=i;mode='pick'}
        else if(cmd==='set'&&mode==='pick'&&place(i)&&(!v.includes(i)||v[pick]===i)){v[pick]=i;focus='pick:'+pick;mode='edit'}
        else if(cmd==='remove'&&mode==='pick'&&v.length>1&&pick<v.length){v.splice(pick,1);mode='edit'}
        else if((cmd==='up'||cmd==='down')&&mode==='edit'){
         const j=i+(cmd==='up'?-1:1);
         if(!Number.isInteger(i)||!place(v[i])||!place(v[j]))return;
         [v[i],v[j]]=[v[j],v[i]];focus='pick:'+j
        }else return;
        paint('cover');
        if(focus)host.querySelector('[data-w="hcv:'+focus+'"]')?.focus({preventScroll:true})
       }
       return {render,act,post,reset,fromWalk,face}
      })();

      // T04A. A question refers to one away fixture. Never store a result or guess from a later opponent.
      const hubTicket=(()=>{
       const questions=['무실점으로 돌아왔을까?','원정에서 골을 넣었을까?','두 팀이 모두 득점했을까?'];
       let past=false,index=0,pick=0,view=null,back='',confirm='',notice='',initial=true;
       const reset=()=>{past=false;index=pick=0;view=null;back=confirm=notice='';initial=true};
       const str=x=>typeof x==='string'&&!/^(?:미수신|아직 없음|미정|—|-)$/.test(x.trim())?x.trim():'';
       const validID=x=>x.matchId==null||typeof x.matchId==='string'&&(!x.matchId.trim()||!!str(x.matchId))||Number.isSafeInteger(x.matchId);
       const flag=v=>v===true||v===1||v==='1'||v==='true';
       const inactive=x=>flag(x.live)||flag(x.cancelled)||flag(x.canceled)||flag(x.postponed);
       const rowOK=t=>!!(t&&bookDay(t.date)&&t.date===bookDay(t.date)&&bookDay(t.fixture)&&t.fixture===bookDay(t.fixture)&&t.fixture>=t.date&&
         str(t.season)&&str(t.opp)&&t.home===false&&typeof t.comp==='string'&&typeof t.matchId==='string'&&validID(t)&&(str(t.comp)||ref(t))&&
         Number.isInteger(t.q)&&t.q>=0&&t.q<questions.length);
       const entry=(x,d)=>({date:bookDay(d.gameDate),season:str(d.season),fixture:bookDay(x.date),opp:str(x.opp),comp:str(x.comp),matchId:ref(x),home:false,q:pick});
       const source=t=>({...t,date:t.fixture});
       // The wider test finds collisions, including changed venue, competition or rescheduled ID.
       const touches=(t,x)=>!!(ref(t)&&ref(x)===ref(t)||t.fixture&&t.fixture===bookDay(x.date)&&norm(t.opp)===norm(str(x.opp)));
       const exact=(t,x)=>!!(x.home===false&&validID(x)&&!x.uncertain&&str(x.opp)&&(x.comp==null||typeof x.comp==='string')&&
         !(norm(t.comp)&&norm(x.comp)&&norm(t.comp)!==norm(x.comp))&&sameGame(source(t),x));
       function state(d){
        const today=bookDay(d.gameDate),season=str(d.season);
        const clubID=x=>x.clubId??x.clubID??x.clubUid??x.teamId??x.teamUid;
        const own=x=>scoped(x,d)&&(clubID(x)==null||clubID(d)==null||String(clubID(x))===String(clubID(d)))&&(x.season==null||x.season===''||str(x.season)===season);
        const next=arr(d.next).filter(own),results=arr(d.recent).filter(own);
        const roster=next.filter(x=>x.home===false&&str(x.opp)&&(!bookDay(x.date)||bookDay(x.date)>=today))
          .sort((a,b)=>{const x=bookDay(a.date)||'9999-99-99',y=bookDay(b.date)||'9999-99-99';return x<y?-1:x>y?1:0});
        const all=hubRead('tickets'),bad=all.length>12||!all.every(rowOK);
        const rows=bad?[]:all.filter(x=>x.date<=today);
        if(initial&&!past&&chosenGame){const i=roster.findIndex(x=>gameId(x)===chosenGame);if(i>=0)index=i}
        initial=false;
        const list=past?rows.slice().reverse():roster;
        index=Math.max(0,Math.min(index,list.length-1));
        const x=list[index],t=past?x:x&&entry(x,d);
        const tag=JSON.stringify([identity(d),season,today,past,index,t,rows]);
        const lock=hubLocked()||(bad||all.length!==rows.length?'보관 목록을 확인해 주세요.':!d.career||!d.club||!season||!today||replay||d.archive?'읽기 전용이에요.':'');
        const s={x,t,rows,tag,lock,len:list.length,error:'',score:null,issue:false};
        if(!t)return s;
        const due=next.filter(z=>touches(t,z)),found=results.filter(z=>touches(t,z));
        const twins=rows.filter(z=>z.season===t.season&&touches(t,source(z)));
        if(!past){
         s.error=lock||(!t.fixture||!t.comp&&!t.matchId?'경기일과 대회명 또는 경기 ID가 필요해요.':
           !rowOK(t)||!exact(t,x)||inactive(x)||flag(x.done)||due.length!==1||found.length?'일정 다시 확인 · 원정 일정 한 건을 확인할 수 없어요.':
           twins.length?'이미 보관한 일정이에요. 보관한 표를 열어 보세요.':
           rows.length>=12||hubSize(rows.concat(t))>6144?'보관 한도에 닿았어요. 보관한 표를 정리해 주세요.':'');
        }else if(t.season===season&&today){
         const r=found[0];
         s.issue=twins.length!==1||due.length>1||due.some(z=>!exact(t,z)||inactive(z))||found.length>1||
           !!r&&(!exact(t,r)||t.fixture>today||!validScore(r))||!r&&(t.fixture<today||!due.length&&next.some(z=>z.home===false&&bookDay(z.date)&&bookDay(z.date)!==t.fixture&&
             norm(t.opp)===norm(str(z.opp))&&norm(t.comp)&&norm(t.comp)===norm(str(z.comp))&&(!ref(t)||!ref(z))));
         if(r&&(inactive(r)||r.done!=null&&!flag(r.done)))s.issue=true;
         if(r&&!s.issue)s.score=[+r.gf,+r.ga];
        }else s.issue=true;
        return s
       }
       const train='<svg class="hqt-train" width="168" height="72" viewBox="0 0 56 24" aria-hidden="true" shape-rendering="crispEdges">'+
        '<path fill="#a4724a" d="M0 21h56v1H0zM2 22h4v2H2zm8 0h4v2h-4zm8 0h4v2h-4zm8 0h4v2h-4zm8 0h4v2h-4zm8 0h4v2h-4zm8 0h4v2h-4z"/>'+
        '<path fill="#45273b" d="M26 0h9v1h-9zM27 1h2v3h-2zM32 1h2v3h-2zM0 20h56v1H0zM5 14h45v2H5z"/>'+
        [1,19,37].map(x=>'<g transform="translate('+x+',0)"><path fill="#45273b" d="M2 4h12v2h2v12h-2v2h-3v-2H5v2H2v-2H0V6h2z"/>'+
        '<path fill="#397483" d="M1 7h14v9H1z"/><path fill="#98dbcb" d="M2 6h12v2H2z"/><path fill="#ffd883" d="M2 9h3v4H2zm5 0h3v4H7zm5 0h2v4h-2z"/><path fill="#dc7560" d="M1 14h14v2H1z"/></g>').join('')+'</svg>';
       const button=(cmd,label,on=false,off=false)=>'<button type="button" data-w="hqt:'+cmd+'"'+(on?' class="wt-on"':'')+(off?' disabled':'')+'>'+esc(label)+'</button>';
       function render(d){
        if(hubPaused(d)){view=null;return ''}
        const s=state(d),t=s.t,now=notice;view=s;notice='';
        const title='<div class="hqt-bar"><h3>질문 승차권</h3><small>경기가 끝나면 표 뒷면에서 답을 확인하세요.</small>'+
          button('next','다가오는 원정',!past)+button('past','보관한 표',past)+'</div>';
        if(!t)return '<section class="hqt-wrap">'+title+'<div class="hqt-empty" role="status">'+esc(now||s.lock||(past?'보관한 표가 없어요.':'원정 일정 아직 없음'))+'</div>'+
           '<div class="hqt-bar">'+btn('go:matches','경기 일정 →')+btn('tab:check','연동 점검')+'</div></section>';
        const open=past&&s.score&&back===JSON.stringify([s.tag,s.score]);
        const yes=open&&[s.score[1]===0,s.score[0]>0,s.score[0]>0&&s.score[1]>0][t.q];
        const detail=!past?'미리보기 · 보관 전':s.issue?'아직 없음 · 일정 다시 확인':!s.score?'결과 대기':open?(yes?'예':'아니요')+'　'+esc(d.club)+'  '+s.score.join('–')+'  '+esc(t.opp):'확정 결과 도착';
        const strip='<div class="hqt-strip"><div><header>원정 수첩　·　'+esc(d.club||'아직 없음')+'<span>'+esc(t.season||'아직 없음')+'</span></header>'+
          '<div class="hqt-stage"><div><small>원정 상대</small><strong>'+esc(t.opp)+'</strong></div>'+train+'</div>'+
          '<footer>경기일　'+esc(t.fixture||'아직 없음')+'　　 대회　'+esc(t.comp||'아직 없음')+'</footer></div>'+
          '<div><header>표 뒷면<span>'+(open?'답 공개':'경기 후 공개')+'</span></header>'+
          '<div class="hqt-ask"><b>'+questions[t.q]+'</b><span aria-live="polite">'+detail+'</span></div>'+
          '<footer>'+(past?'보관일　'+esc(t.date):'같은 경기로 확인되면 열려요.')+'</footer></div></div>';
        const controls='<div class="hqt-bar"><b>'+(past?'보관한 질문':'표에 남길 질문 하나를 골라요')+'</b><small></small>'+
           (s.len>1?button('prev','◀ 이전')+'<span>'+String(index+1)+' / '+s.len+'</span>'+button('more','다음 ▶'):'')+'</div>';
        const options=past?'':'<div class="hqt-list">'+questions.map((q,i)=>'<button type="button" data-w="hqt:pick:'+i+'" aria-pressed="'+(pick===i)+'">'+q+'</button>').join('')+'</div>';
        const prompt=past&&(confirm===s.tag);
        const info=now||(prompt?'이 표를 삭제할까요? 복원할 수 없어요.':!past?s.error||'경기 전에만 선택해요. 보관하면 질문을 바꿀 수 없어요.':
         s.issue?'일정 다시 확인 · 일치하는 결과 한 건이 필요해요.':s.score?'확인된 득점과 실점으로만 답해요.':'경기 종료 후 결과가 전달되면 표를 뒤집을 수 있어요.');
        const actions=!past?button('save',s.error?'보관 대기':'질문 보관',!s.error,!!s.error):prompt?
          button('cancel','취소')+button('remove','삭제 확인',true,!!s.lock):
          button('discard','이 표 삭제',false,!!s.lock)+button('flip',open?'앞면 보기':'표 뒤집기',!!s.score,!s.score);
        return '<section class="hqt-wrap">'+title+strip+controls+options+'<div class="hqt-bar hqt-foot">'+btn('go:matches','경기 일정 →')+
          (!past&&s.error?btn('tab:check','연동 점검'):'')+'<small role="status">'+esc(info)+'</small>'+actions+'</div></section>'
       }
       function act(a){
        if(!game||!view||hubPaused(game)||page!=='question')return;
        const [,k,n]=a.split(':'),s=state(game);
        notice='';
        if(view.tag!==s.tag||JSON.stringify(view.score)!==JSON.stringify(s.score)){
         back=confirm='';notice='일정 다시 확인 · 표시 정보가 바뀌었어요.';
        }else if(k==='past'||k==='next'){
         past=k==='past';index=pick=0;back=confirm='';
        }else if(!s.t)return;
        else if(k==='prev'||k==='more'){
         index=(index+(k==='prev'?-1:1)+s.len)%s.len;pick=0;back=confirm='';
        }else if(!past&&k==='pick'&&/^[012]$/.test(n))pick=+n;
        else if(!past&&k==='save'){
         notice=s.error||hubSave('tickets',s.rows.concat(s.t));
         if(!notice){notice='질문을 보관했어요.';past=true;index=0;back=confirm=''}
        }else if(past&&k==='flip'&&s.score){back=back?'':JSON.stringify([s.tag,s.score]);confirm=''}
        else if(past&&k==='discard'&&!s.lock)confirm=s.tag;
        else if(k==='cancel')confirm='';
        else if(past&&k==='remove'&&confirm===s.tag&&!s.lock){
         notice=hubSave('tickets',s.rows.filter((_,i)=>i!==s.rows.length-index-1))||'선택한 표를 삭제했어요.';
         back=confirm='';
        }else return;
        paint('question');
        const next=host?.querySelector('[data-w="'+(k==='save'&&past?'hqt:past':k==='discard'?'hqt:cancel':a.replace(/[^a-z0-9:]/g,''))+'"]:not(:disabled)');
        next?.focus({preventScroll:true})
       }
       return {render,act,reset}
      })();

      function check(d){
        const f=k=>{const v=city.facility(d,k);return [v.label,v.step?v.step+'단계':v.label?'분류 대기':'아직 없음'].filter(Boolean).join(' · ')};
        return '<div class="wt-head"><span>DATA</span><h3>'+esc(d.club)+'</h3><p>야고비가 마지막으로 전달한 항목을 확인해요.</p></div><div class="wt-grid">'+
         stat('게임 날짜',day(d.gameDate))+stat('시즌',d.season)+stat('커리어 구분',d.career?'확인':'아직 없음')+'</div>'+
         line('리그',d.division)+line('구장',d.crowd?.stadium)+line('1군 훈련 시설',f('training'))+line('유소년 시설',f('youth'))+
         line('통산 기록',Array.isArray(d.legends)?d.legends.length+'명':'아직 없음')+line('유소년 명단',Array.isArray(d.youth?.players)?d.youth.players.length+'명':'아직 없음')+
         (!busy&&body.dataset.pt==='map'?'<div class="wt-row">'+btn('tab:locker','기록 보관소 ▶','wt-on')+'</div>':'')+line('기기 저장',!d.career?'커리어 확인 대기':saved?'사용 가능':'공간 또는 권한 확인')+
         '<p class="wt-tip">아직 없는 항목은 추정하지 않아요. 두 시설의 설명은 야고비의 시설 연동 패치를 적용한 뒤 전체 정보를 갱신하면 확인할 수 있어요.</p>';
      }
      function close(back=false){locker.reset();hubReset();
        keepDraft();
        chapter=0;block=-1;if(host){host.close();host.remove();host=null}
        if(back&&from?.isConnected)from.focus({preventScroll:true});
        from=null;page='';ground=-1;recallIndex=0;recallSeason='';ticketQuery='';pair=[];glassOn=false;split=50;
      }
      function stop(){close();hubPub.reset();pendingLoad=false;uid='';game=null;stamp='';busy=false;saved=true;reset()}
      function goPage(k){close();overview=false;go(k);draw();window.scrollTo(0,0);const box=document.querySelector('.layout>.content');if(box)box.scrollTop=0}
      function paint(k){
       if(!host||!game)return;
       if(k!=='tickets')ticketQuery='';if(k!=='ground')ground=-1;
       if(k!=='locker')locker.reset();if(k!=='years')glassOn=false;
       if(page!==k||k!=='walk')roomIndex=-1;page=k;

       host.dataset.hubPage=k;
       host.innerHTML=hubBar(k)+'<div class="wt-body">'+(k==='check'?check(game):content(k,game))+'</div>';
       host.querySelector('.wt-body').scrollTop=0;
       post(k);
      }
      function open(k,t){
       if(!game||host)return;
       if(!hubAllowed(k))return;
       from=t.closest('#ptMenu')?by('ptMenuButton'):t;chapter=t.id==='ptLaurels'?2:0;block=-1;
       host=document.createElement('dialog');host.id='ptWorldBook';host.setAttribute('aria-labelledby','wtLabel');
       host.addEventListener('cancel',e=>{e.preventDefault();if(page==='route'&&routeDetail7){routeAct7('r7:map');return}if(hubBack)hubReturn();else close(true)});
       host.addEventListener('keydown',hubKeys);
       host.addEventListener('focusin',e=>{if(e.target.closest('.wt-body')&&e.target.dataset.w)hubActionFocus=e.target.dataset.w});
       host.onclick=e=>{
        const match=e.target.closest('[data-w]');
        if(e.target===host){close(true);return}
        if(!match)return;
        const a=match.dataset.w;
        if(a!=='exit'&&(document.hidden||hubPaused(S.data||game)&&a!=='tab:check'))return;
        if(a!=='exit'&&S.data&&(townScope(S.data)!==townScope(game)||S.data.gameDate!==game.gameDate||S.data.season!==game.season||!!S.data.archive!==!!game.archive)){close();return}
        if(hubHandle(a))return;
        if(a.startsWith('log:')||a.startsWith('block:')){
         const n=Number(a.split(':')[1]);
         if(a.startsWith('log:')){chapter=n;block=-1}else block=n;
         paint('growth');
         host.querySelector('[data-w="'+a+'"]')?.focus({preventScroll:true});
         return
        }
        if(a==='camp'){close();centre.open('town',()=>{styleKey=streetKey='';draw()});return}
        if(a==='honor'){close();city.open(by('ptProgress'),true);return}
        if(a==='exit')close(true);
        else if(a.startsWith('tab:'))hubTab(a.slice(4));
        else if(a.startsWith('go:'))goPage(a.slice(3));
        else action(a);
       };
       body.appendChild(host);paint(k);host.showModal()
      }
      function sync(d,mode,live){
       const id=identity(d);
       if(id!==uid||lastCoinOwner!==townScope(d)){stop();uid=id;lastCoinOwner=townScope(d);pendingLoad=true}
       if(!live&&pendingLoad){pendingLoad=false;load(d)}
       if(game&&(game.season!==d.season||game.gameDate!==d.gameDate||!!game.archive!==!!d.archive)){
        if(host)close();
        hubPub.reset();annualStop();routeReset()
       }
       if(host&&!live&&['travel','question'].includes(page)&&game?.next!==d.next&&scheduleKey(game)!==scheduleKey(d)){
        if(page==='travel')close();routeReset()
       }
       const refresh=host&&!live&&mode==='map'&&!document.hidden&&(
        page==='question'&&(game?.next!==d.next||game?.recent!==d.recent||game?.version!==d.version)||
        ['events','tour','walk','route'].includes(page)&&game?.version!==d.version);
       if(host&&(game?.season!==d.season||mode!=='map'&&!['check','years','post','annual','tickets','ground'].includes(page)||live&&!busy||game?.gameDate!==d.gameDate))close();
       if(fest&&game?.gameDate!==d.gameDate)stopFest();
       if(busy!==live)stamp='';
       busy=live;game=d;
       if(live){const summary=by('wtSummary');if(!summary.hidden)summary.hidden=true;if(display!=='off'||fest||!by('wtEvents').hidden)pause();return}
       const key=[d.version,d.gameDate,d.season,d.division,mode,d.phase,fixtureArt(d),d.next?.[0]?.home,city.value?.map,city.value?.lv,d.crowd?.capacity,d.facilities?.training,d.facilities?.youth,d.recent?.[0]?.date,d.next?.[0]?.opp,d.status?.played,d.seasonComplete].join('|');
       if(key===stamp&&!(mode==='map'&&!city.value?.story)){if(refresh)paint(page);return}stamp=key;
       update(d,mode);if(host&&mode==='map'&&(page==='growth'||refresh))paint(page)
      }
      function reset(){ticketFlash=null;ticketDay='';resetTickets();annualStop();routeReset();chronStop();memoryStop();stopFest();shopStop();wipeWeather()}
      function load(d){chronLoad(d);memoryLoad(d);loadWeather(d);try{saved=!!window.localStorage}catch(_){saved=false}}
      function pause(){stopFest();by('wtEvents').hidden=true;stamp='';hideWeather()}
      function markup(){return weatherMarkup()+'<div id="ptRibbon"><button type="button" data-pt="world" data-to="growth" id="ptProgress" hidden>'+sealIcon(8)+'<strong id="ptVillage"></strong><i id="h9Houses" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></i><b id="ptStep"></b><span>성장 기록</span><small id="ptAim"></small></button>'+
       '<button type="button" data-pt="world" data-to="growth" id="ptLaurels" aria-label="기념 배지" hidden></button>'+stand.markup+'<button id="wtEvents" data-pt="world" data-to="events" type="button" hidden></button></div>'}
      function scene(){}
      function content(k,d){
       if(k==='tour')return hubTourPage(d);
       if(k==='question')return hubTicket.render(d);
       if(k==='cover')return hubCover.render(d);
       if(k==='events')return hubPlaza(d);
       if(k==='growth')return chronicle(d);if(k==='ground')return groundPage(d);if(k==='locker'){takeCare();return locker.render()}if(k==='tickets')return tickets(d);if(k==='annual'){takeCare();return showAnnual(d)}if(k==='life')return storyPage(d);if(k==='travel')return drawTravel(d);if(k==='post')return postbox(d);if(k==='years')return timeline(d);if(k==='route')return routes(d);if(k==='feed')return events(d);if(k==='hero'||k==='youth')return gallery(k==='youth',d);if(k==='walk')return streets(d);if(k==='climate')return climate(d);return ''}
      function post(k){if(k==='post'&&by('wtLetter'))by('wtLetter').oninput=countLetter;if(k==='cover')hubCover.post();if(k==='ground')gatePost();if(k==='tickets')wireTickets();if(k==='annual')annualPost();
       if(k==='travel'){
        const el=host.querySelector('.wt-trips .wt-on');if(el&&el.offsetTop>0)el.parentElement.scrollTop=Math.max(0,el.offsetTop-el.parentElement.offsetTop-el.parentElement.clientHeight/2);
        const t=host.querySelector('#wtTravelMemo');
        if(t)t.oninput=()=>{const z=host.querySelector('.wt-write [role=status]');if(z)z.textContent='아직 저장하지 않은 메모예요.'}
       }
       if(k==='growth'&&chapter===4)host.querySelectorAll('[data-wrap]').forEach(el=>{
        const v=city.value,x=el.dataset.wrap==='1'?{...v,train:v.training.step,kids:v.youth.step,trophies:v.wins.length,col:root.style.getPropertyValue('--shirt')}:v.story.prior;
        makePrint(el,x)
       });
       if(k==='years')timePost();decorate(k);if(k==='climate')sky(by('wtWeatherView'),city.value?.map||'hill')}
      function action(a){if(a.startsWith('coins:')){close();coins.open(a.slice(6));return}if(a.startsWith('lock:')){locker.act(a.slice(5));return}if(a.startsWith('ticket:')){ticketAct(a.slice(7));return}if(a.startsWith('annual')){annualAction(a);return}if(a.startsWith('life')){storyAction(a);return}if(a.startsWith('travel')){keepDraft();travelAction(a);return}if(a==='seal'){seal(game);return}chronAction(a);if(a.startsWith('tab:')){paint(a.slice(4));return}if(a.startsWith('go:')){goPage(a.slice(3));return}memories(a);if(a==='talk'||a.startsWith('visit:')){visit(a);return}if(a==='map'){close();city.open(by('ptCityButton'));return}if(a.startsWith('sky:'))weatherChange(a)}
      function update(d,mode){
       if(by('wtSummary').hidden!==busy)by('wtSummary').hidden=busy;
       if(mode==='map'){showWeather(d);prepare(d);record(d,city.value)}
       else{stopFest();hideWeather();if(!d.archive&&d.seasonComplete)record(d,city.model(d))}
      }
            const seasons={auto:'날짜에 맞춤',spring:'봄',summer:'여름',fall:'가을',winter:'겨울'};
      const lights={auto:'도시 기본',day:'낮',gold:'노을',night:'야간'};
      const skies={auto:'계절 효과',clear:'맑음',rain:'비',snow:'눈',mist:'안개'};
      const prefs={season:seasons,hour:lights,weather:skies,move:{auto:'시스템 설정',off:'움직임 끄기'},hemi:{auto:'북반구',south:'남반구'}};
      let settings={},skyProbe=null,skyStamp='',display='',weatherKey='';
      function get(key,def){try{return JSON.parse(localStorage.getItem(key))??def}catch(_){return def}}
      function put(key,obj){try{if(!game?.career)return false;localStorage.setItem(key,JSON.stringify(obj));return true}catch(_){saved=false;return false}}
      function loadWeather(d){
       weatherKey='yagobi.pixel-town.weather.'+uid;
       const x=d.career?get(weatherKey,{}):{};
       for(const [k,v] of Object.entries(prefs))settings[k]=Object.hasOwn(v,x?.[k])?x[k]:'auto'
      }
      function wipeWeather(){skyProbe=null;settings={};weatherKey='';display=skyStamp=''}
      function weatherMarkup(){return '<div aria-hidden="true" id="wtSky"></div><div id="wtAir" aria-hidden="true"></div><div id="yhighstreet" aria-hidden="true"></div><div id="wtRoute"><button type="button" data-pt="world" data-to="events" id="ycenter">구단 본부</button><button type="button" data-pt="world" data-to="walk" id="wtWalk">마을 산책 ▶</button><button type="button" data-pt="world" data-to="climate" id="wtClimate" title="계절과 시간대 연출"></button><button type="button" data-pt="scenery6" title="표지와 메뉴 없이 마을 감상" id="ptCamera6"><i class="g6-mark g6-camera" aria-hidden="true"></i>풍경</button></div>'}
      function ensureSky(){
       if(skyProbe)return;
       const probe=skyProbe=new Image();
       probe.onerror=()=>{if(root&&skyProbe===probe)fail()};
       probe.src='/pt-skylines.webp'
      }
      const bands=Array.from({length:8},(_,i)=>i*100/7);
      function strip(i){
       const a=bands[i]+.45,b=bands[i+1]-.45;
       return '--sh:'+10000/(b-a)+'%;--sy:'+a/(100-(b-a))*100+'%;'
      }
      function thumb(k){
       const m=city.maps[k]||city.maps.hill;
       if(m[2]==null)return '<img alt="" src="/pt-'+m[1]+'.webp">';
       return '<i class="wt-skyline" style="'+strip(m[2])+'" aria-hidden="true"></i>'
      }
      function sky(h,k){
       const i=city.maps[k]?.[2];
       let item=h.querySelector('.wt-horizon');
       if(i==null){item?.remove();return}
       ensureSky();
       if(!item){item=document.createElement('i');item.className='wt-horizon wt-skyline';h.appendChild(item)}
       item.style.cssText=strip(i)
      }
      function season(d){
       let m=Number(dt(d.gameDate).slice(5,7));
       if(settings.season!=='auto')return settings.season;
       if(!m)return 'summer';
       if(settings.hemi==='south')m=(m+5)%12+1;
       return m===12||m<3?'winter':m<6?'spring':m<9?'summer':'fall'
      }
      const label=k=>city.maps[k]?.[0]||'도시';
      function weather(d){
       const map=city.value?.map||'hill',s=season(d);
       const hour=fixtureArt(d)==='europe'?'night':settings.hour==='auto'?(map==='metro'?'night':map==='mill'?'gold':'day'):settings.hour;
       const effect=settings.weather==='auto'?({winter:'snow',fall:'leaves',spring:'petals'}[s]||'clear'):settings.weather;
       return {map,s,hour,effect}
      }
      function climate(d){
       const {map,s,hour}=weather(d);
       const group=(k,n)=>'<div class="wt-option"><strong>'+n+'</strong><div>'+Object.entries(prefs[k]).map(([v,name])=>btn('sky:'+k+':'+v,name,v===settings[k]?'wt-on':'')).join('')+'</div></div>';
       return '<div class="wt-head"><span>SCENERY</span><h3>'+esc(label(map))+'의 '+seasons[s]+' · '+lights[hour]+'</h3><p>계절은 게임 날짜를 따릅니다. 비와 눈, 시간대는 마을에서만 보이는 연출이에요.</p></div>'+
        '<div id="wtWeatherView" data-s="'+s+'" data-time="'+hour+'"><img src="/pt-'+city.maps[map][1]+'.webp" alt=""><div></div></div>'+
        group('season','계절')+group('hemi','위치')+group('hour','빛')+group('weather','날씨')+group('move','효과')+
        '<div class="wt-row">'+btn('map','도시 바꾸기')+btn('sky:reset','기본값')+btn('exit','풍경 보기 ▶','wt-on')+'</div>'
      }
      function weatherChange(a){
       const [,key,v]=a.split(':');
       if(key==='reset')for(const k in prefs)settings[k]='auto';
       else if(Object.hasOwn(prefs,key)&&Object.hasOwn(prefs[key],v))settings[key]=v;
       put(weatherKey,settings);showWeather(game);paint('climate')
      }
      function hideWeather(){
       if(!root||display==='off')return;
       display='off';skyStamp='';
       by('wtAir').replaceChildren();by('wtAir').hidden=true;by('wtSky').hidden=true;by('wtRoute').hidden=true;
       delete root.dataset.time;delete root.dataset.season;
      }
      function weatherFX(h,effect,s,night,d){
       let parts='';
       const holiday=dt(d.gameDate).slice(5,7)==='12';
       if(holiday)parts+='<i class="wt-lights"></i>';
       h.dataset.fx=effect;h.dataset.anim=settings.move;h.innerHTML=parts;
      }
      function showWeather(d){
       const {map,s,hour,effect}=weather(d);
       const key=[map,s,hour,effect,settings.move,dt(d.gameDate).slice(5,7)].join('|');
       if(key===skyStamp)return;
       skyStamp=key;display='on';
       for(const id of ['wtAir','wtSky','wtRoute'])by(id).hidden=false;
       sky(by('wtSky'),map);
       root.dataset.time=hour;root.dataset.season=s;
       const desc=seasons[s]+' · '+lights[hour];
       set('wtClimate',desc+'  ▾');
       weatherFX(by('wtAir'),effect,s,hour==='night',d)
      }

      // B05A. A display preference, never a purchase or a player lookup by name.
      const hubShirt=(()=>{
       let choice=null,preview=null,shown=[],note='';
       const modes=[['r','추천'],['a','새로 온 선수'],['p','직접 고르기']];
       const text=x=>typeof x==='string'&&!/^(?:미수신|아직 없음|미정|—|-)$/.test(x.trim())?x.trim():'';
       const id=v=>Number.isSafeInteger(v)&&v>0?String(v):
        typeof v==='string'&&/^[a-z0-9][\w.:-]*$/i.test(v)&&!/^(?:0+|unknown|null|undefined|NaN)$/i.test(v)?v:'';
       const number=p=>/^[1-9]\d?$/.test(String(p?.number??''))&&['string','number'].includes(typeof p.number)?String(p.number):'';
       function reset(){choice=preview=null;shown=[];note=''}
       function read(){
        if(choice)return choice;
        const x=hubRead('shirt')[0];
        return modes.some(([k])=>k===x?.m)?{m:x.m,i:id(x.i)}:{m:'r',i:''}
       }
       function roster(d){
        const all=arr(d.squad).filter(p=>hubScope(p,d)),counts=new Map();
        for(const p of all){const key=id(p.id);if(key)counts.set(key,(counts.get(key)||0)+1)}
        return all.filter(p=>text(p.name)).map(p=>({p,name:text(p.name),i:counts.get(id(p.id))===1?id(p.id):''}))
       }
       function pick(d,rows,{m,i}){
        if(m==='p')return preview?rows.find(x=>x.p===preview):i&&rows.find(x=>x.i===i);
        if(m==='a'){
         const today=bookDay(d.gameDate);let last;
         if(today&&hubScope(d.market,d))for(const a of arr(d.market.arrivals)){
          const date=bookDay(a.date),name=text(a.player);
          if(hubScope(a,d)&&name&&date&&date<=today&&(!last||date>last.date))last={name,date}
         }
         // An arrival name alone can never identify a squad number.
         return last
        }
        let best=null;
        for(const x of rows)if(scoreOk(x.p.goals)&&+x.p.goals>(best?.p.goals||0))best=x;
        return best
       }
       function face(d){return pick(d,roster(d),read())}
       function act(a){
        if(page!=='walk'||roomIndex!==4||hubPaused(S.data||game)||!/^hs7:(r|a|p|pin)$/.test(a))return;
        const panel=host.querySelector('.hs7-panel');if(!panel)return;
        const op=a.slice(4),prev=read(),rows=roster(game);
        let i=prev.i&&rows.some(x=>x.i===prev.i)?prev.i:'',m=op==='pin'?'p':op;
        preview=null;note='';
        if(op==='pin'){
         const value=panel.querySelector('select')?.value;
         const candidate=value&&shown[+value],now=candidate&&rows.find(x=>x.p===candidate.p);
         if(!now||candidate.i!==now.i||candidate.name!==now.name){
          note=value?'선수 명단이 바뀌었어요. 다시 골라 주세요.':'먼저 선수를 골라 주세요.'
         }else{
          i=now.i;
          if(!i){preview=now.p;note='고유 ID를 확인할 수 없어 지금만 진열해요.'}
         }
        }
        choice={m,i};
        if(!note&&(m!=='p'||i)&&(m!==prev.m||i!==prev.i||op==='pin')){
         const row={date:bookDay(game.gameDate),m};if(i)row.i=i;
         if(hubSave('shirt',[row]))note='저장할 수 없어 이번 창에서만 보여 드려요.'
         else if(op==='pin')note='이 선수를 기억해 뒀어요.'
        }
        panel.innerHTML=display(game,rows);
        if(m==='p'&&(op==='p'||note&&op==='pin'&&!i))panel.querySelector('select:enabled')?.focus({preventScroll:true});
        if(!panel.contains(document.activeElement))hubFocus(a)
       }
       function display(d,rows){
        const sel=read(),m=sel.m,x=pick(d,rows,sel),no=number(x?.p),manual=m==='p';
        shown=manual?rows:[];
        const label=m==='r'?'시즌 득점으로 고른 선수':m==='a'?'최근 합류 기록':'내가 고른 선수';
        const name=x?.name||(manual&&!sel.i?'선수를 골라 주세요':'아직 없음');
        const fact=m==='a'?(x?x.date.replace(/-/g,'.')+' 합류':'날짜가 확인된 영입 기록이 없어요.'):
         m==='r'?(x?'이번 시즌 '+x.p.goals+'골':'득점 기록이 들어오면 추천해 드려요.'):
         x?(no?'등번호 '+no+'번':'등번호 아직 없음'):sel.i?'현재 명단에서 한 명으로 확인되지 않아요.':'선수 명단에서 골라 옷걸이에 걸어 보세요.';
        const picker='<div class="hs7-picker"><select aria-label="진열할 선수"'+(rows.length?'':' disabled')+'><option value="">'+
         (rows.length?'선수 선택':'선수 명단 아직 없음')+'</option>'+shown.map((r,k)=>'<option value="'+k+'"'+(r===x?' selected':'')+'>'+
         esc(r.name)+(number(r.p)?' · '+number(r.p)+'번':'')+'</option>').join('')+'</select>'+
         (rows.length?btn('hs7:pin','걸어 두기','hub-green'):'')+'</div>';
        return '<div class="hs7-modes" role="group" aria-label="옷걸이 선택">'+modes.map(([k,n])=>
          '<button type="button" data-w="hs7:'+k+'" aria-pressed="'+(m===k)+'">'+n+'</button>').join('')+'</div>'+
         '<div class="hs7-ticket" aria-live="polite"><div class="hs7-stage" aria-hidden="true"><div class="hs7-kit"><i></i><b>'+no+'</b></div></div>'+
          '<div class="hs7-tag"><strong>'+label+'</strong><bdi>'+esc(name)+'</bdi><span>'+esc(fact)+'</span></div></div>'+
         (manual?picker:'')+'<small role="status">'+esc(note||'구단색으로 그린 진열용 유니폼이에요.')+'</small>'+
         '<div class="hs7-links">'+btn('go:cards','선수 앨범')+btn('go:club@shirts','등번호 계보 ▶','wt-on')+'</div>'
       }
       function render(d){
        return '<div class="hs7-room" data-place="4"><div class="hs7-photo">'+district(4)+'<div><strong>구단 상점</strong><span>매장 직원</span></div></div>'+
         '<section class="hs7-panel" aria-label="상점의 얼굴">'+display(d,roster(d))+'</section></div>'
       }
       return {reset,render,face,act}
      })();

      const roomsData=[
       ['서포터스 펍','펍 주인','fans','팬 광장','rival','라이벌 기록'],
       ['중앙역','역장','records','팀 기록 · 원정 티켓','matches','경기 일정'],
       ['구단 병원','팀 닥터','desk@check','스쿼드 점검','training','훈련장'],
       ['유소년 학교','유스 코치','youth','아카데미','squad@grow','성장 기록'],
       ['구단 상점','매장 직원','club@shirts','등번호 계보','cards','선수 앨범'],
       ['구단 박물관','학예사','trophy','트로피룸','recap','결산 공유하기'],
       ['축구 방송국','진행자','predict','시즌 전망','lab','데이터 랩'],
       ['감독 자택','수석 코치','mcard','감독 커리어','diary','다이어리'],
       ['재무 사무실','재무 담당자','market','이적시장 한눈에','desk@ledger','이적 장부']
      ];
      let roomIndex=-1,answer=0,shopArt=null;
      function shopStop(){shopArt=null;roomIndex=-1;answer=0}
      function district(i){
       if(!shopArt){const a=shopArt=new Image();a.onerror=()=>{if(shopArt===a&&root)fail()};a.src='/pt-shops.webp'}
       return '<i aria-hidden="true" class="wt-shop" style="--cx:'+(i%3*49.5+.5)+'%;--cy:'+(Math.floor(i/3)*49.5+.5)+'%"></i>'
      }
      const showCount=(v,n)=>int(v)==null?'아직 없음':fmt(v)+n;
      const score=g=>g&&g.gf!=null&&g.ga!=null?g.gf+'–'+g.ga:'—';
      const valid=g=>g?.opp&&g.gf!=null&&g.ga!=null;
      function details(i,d){
       const st=d.status||{},ma=d.market||{},y=d.youth||{},fans=d.fans||{},nx=arr(d.next).filter(x=>hubScope(x,d)&&hubOpp(x)&&(!bookDay(x.date)||bookDay(x.date)>=bookDay(d.gameDate))),past=arr(d.recent).filter(x=>hubScope(x,d)&&valid(x)&&validScore(x)&&bookDay(x.date)&&bookDay(x.date)<=bookDay(d.gameDate)),last=past[0];
       const a=arr(d.injuries).sort((a,b)=>(a.days??9999)-(b.days??9999)),train=nx.find(g=>g.home===false&&g.opp);
       const row=(n,v)=>[n,txt(v)||'아직 없음'];
       const fy=city.facility(d,'youth'),aw=city.history(d).wins;
       switch(i){
       case 0:{
        const run=past.slice(0,5),r=run.filter(g=>g.gf>g.ga).length;
        return [fans.label||'응원석',fans.text||'다음 경기 응원 준비 중이에요.',run.length?'최근 '+run.length+'경기에서 '+r+'승을 거뒀어요.':'첫 경기 소식을 기다리고 있어요.',
         row('팬 분위기',fans.label),row('응원석 화제',arr(fans.trends).slice(0,3).map(k=>'#'+k).join(' ')),row('직전 경기',last&&last.opp+'  '+score(last))]}
       case 1:{
        const prior=past.find(x=>x.home===false&&x.opp===train?.opp);
        return [train?.opp||'운행 안내',train?(bookDay(train.date)?day(train.date)+'에 ':'')+train.opp+' 원정이 있어요.':'다음 원정 일정이 확인되면 알려 드릴게요.',prior?'지난 원정 결과는 '+score(prior)+'였어요.':'기록실의 원정 티켓 여권에서 지난 방문을 볼 수 있어요.',
          ...nx.filter(x=>x.home===false).slice(0,3).map(v=>row(bookDay(v.date)?day(v.date):'경기일 아직 없음',v.opp+' · '+(v.comp||'대회 아직 없음')))]}
       case 2:if(hubInjuryText(d).includes('아직 없'))return ['부상 명단 아직 없음','부상 명단을 확인할 수 없어요.','선수 상태는 스쿼드 점검에서 확인해요.'];return [hubInjuryText(d),a.length?a[0].player+' 선수의 상태부터 확인해 보세요.':'전달된 부상 기록이 없어요.','복귀 기간은 FM에 표시된 예상치예요. 경기 출전 가능 여부는 선수 상태에서 확인해요.',...a.slice(0,4).map(p=>row(p.player,[p.what,p.duration].filter(Boolean).join(' · ')))];
       case 3:return ['아카데미',y.intakeDays===0?'오늘 새 기수가 들어왔어요!':int(y.intakeDays)>0?'새 기수를 만나기까지 '+y.intakeDays+'일 남았어요.':'유스 선수의 첫 출전을 함께 지켜봐요.',y.previewTitle||'선수 성장 기록에서 우리가 함께한 시간을 살펴봐요.',row('유소년 시설',fy.label||(fy.step?fy.step+'단계':'')),row('1군 데뷔',showCount(y.debuts,'명')),row('기록된 유망주',Array.isArray(y.players)?y.players.length+'명':'아직 없음')];
       case 5:return [hubWinText(d,aw),aw.length?aw[0].season+' 시즌의 '+aw[0].name+' 우승 기록이 있어요.':(Array.isArray(d.trophyRooms)?'첫 우승을 기다리며 자리를 비워 두었어요.':'우승 기록 아직 없음'),'우리 팀에서 쌓인 우승 기록만 진열해요.',...aw.slice(0,4).map(w=>row(w.season,w.name))];
       case 6:return [nx[0]?.opp||'경기 브리핑',nx[0]?.opp?'다음 상대는 '+nx[0].opp+'입니다.':'예정된 다음 경기가 아직 없어요.',last?'직전 경기는 '+last.opp+'전 '+score(last)+'로 마쳤습니다.':'첫 경기 이후 결과를 전해 드릴게요.',row('리그 순위',showCount(st.position,'위')),row('승점',showCount(st.points,'점')),row('남은 리그 경기',showCount(st.remaining,'경기'))];
       case 7:return [d.level?.title||'감독의 하루',d.board?.overall?'이사회 평가가 도착했어요. 현재 평가는 ‘'+d.board.overall+'’입니다.':'여기에 이번 시즌의 생각을 남겨 보세요.',st.played!=null?'리그 '+st.played+'경기를 치렀어요. 다음 경기를 위해 기록을 돌아봐요.':'다이어리에 이번 시즌의 계획을 남겨 보세요.',row('시즌',d.season),row('리그',d.division),row('포메이션',d.formation)];
       default:return ['구단 회계',ma.transferBudget?'현재 이적 예산은 '+ma.transferBudget+'예요.':'이적 예산이 아직 전달되지 않았어요.',ma.wageLeft?'주급 여유분은 '+ma.wageLeft+'예요.':'이적 장부에서 우리 팀의 영입 기록을 살펴볼 수 있어요.',row('영입 지출',ma.paid),row('이적 수입',ma.received),row('주급 예산',ma.wageBudget)]
       }
      }
      function streets(d){
       if(roomIndex===4)return hubShirt.render(d)+hubRoomNav(4);
       if(roomIndex<0)return hubAll(d);
       if(roomIndex===0)return hubPub.render(d)+hubRoomNav(0);
       const i=roomIndex,[n,who,k,a,k2,b]=roomsData[i],facts=details(i,d);
       return '<div class="wt-room" style="--seal:'+i+'" data-place="'+i+'"><div class="wt-picture">'+district(i)+'<strong>'+esc(n)+'</strong></div><article><div class="wt-head"><span>'+esc(who)+'</span><h3>'+esc(facts[0])+'</h3></div><div class="wt-speech">'+esc(facts[answer+1])+'</div>'+
       facts.slice(3).map(([n,v])=>line(n,v)).join('')+'<div class="wt-row">'+btn('talk',answer?'처음 대화':'더 듣기 ▸')+btn('go:'+k2,b)+btn('go:'+k,a,'wt-on')+'</div>'+bonus(i,d)+'</article></div>'+
         hubRoomNav(i)
      }
      function bonus(i,d){return ({1:btn('tab:travel','원정 수첩 ▶')+btn('ticket:open','입장권 수첩 ▶'),3:btn('tab:youth','유스 앨범 ▶'),5:btn('tab:hero','명예의 거리 ▶')+btn('tab:annual','구단 연감 ▶'),7:btn('tab:post','시즌 우체국 ▶')+btn('tab:locker','기록 보관소 ▶')})[i]||''}
      function visit(a){
       if(a==='talk'){answer=1-answer;paint('walk');return}
       const i=Number(a.slice(6));if(i===-1){if(hubTour)hubTour.active=false;roomIndex=-1;paint('walk');return}
       hubEnter(i,false)
      }

            let honoree='',reader=0,student=0,album=[],panel=[],memKey='',memo={},souvenir=null,fest=false,spot=0,seenEvent='',notices=[];
      /* pt-shirt-v1 (PC 6.0.32 H4): the keepsake shirt was fixed red/yellow; draw it in the club's own colours */
      function clubShirt(d){const ok=c=>/^#[0-9a-f]{6}$/i.test(c||'')?c:'';const a=ok(d?.color)||ok(d?.clubColor)||'#1e7476',b=ok(d?.color2)||'#f4efe2';
       return '<svg class="wt-gift wt-kit" viewBox="0 0 16 16" aria-hidden="true" shape-rendering="crispEdges"><path fill="#1b1222" d="M4 1h3v1h2V1h3l3 3v1l-2 2h-1v8H4V7H3L1 5V4z"/><path fill="'+a+'" d="M5 2h2v1h2V2h2l3 3-2 1h-1v8H5V6H4L2 5z"/><path fill="'+b+'" d="M7 2h2v1H7zM7 6h2v8H7z"/></svg>'}
      function sticker(i){return '<i class="wt-gift" aria-hidden="true" style="--col:'+((i%3)*50)+'%;--row:'+(Math.floor(i/3)*50)+'%"></i>'}
      function identify(x){return x.id!=null?'id:'+x.id:'nm:'+txt(x.name)+'|'+(dt(x.joined)||txt(x.cohort))}
      const stripDate=g=>dt(g)?.replace(/-/g,'.');
      function memoryLoad(d){
       memKey='yagobi.pixel-town.stories.v1.'+uid;
       const v=d.career?get(memKey,{}):{};
       memo=v&&typeof v==='object'&&!Array.isArray(v)?v:{};
       if(dt(memo.date)>dt(d.gameDate))memo={};
       honoree=typeof memo.pin==='string'?memo.pin:'';
      }
      function memoryStop(){lifeId='';lifeTab='dates';lifeFrom='youth';honoree=memKey=seenEvent='';memo={};reader=student=spot=0;album=[];panel=[];notices=[];souvenir=null;fest=false}
      function takeCare(){
       if(souvenir)return;
       const probe=souvenir=new Image();probe.onerror=()=>{if(souvenir===probe&&root)fail()};probe.src='/pt-keepsakes.webp'
      }
      function getStudents(d){
       const y=d.youth||{},all=new Map();
       function add(r,base={}){
        if(!r?.name||r.club&&r.club!==d.club||base.club&&base.club!==d.club)return;
        const x={...base,...r,name:r.name,id:r.id??base.id,cohort:r.cohort||base.cohort};
        const k=identify(x),old=all.get(k)||{};
        if(!r.cohort&&old.cohort)x.cohort=old.cohort;
        all.set(k,{...old,...Object.fromEntries(Object.entries(x).filter(([,v])=>v!=null&&v!==''))})
       }
       for(const c of arr(y.cohorts))if(!c.guess)for(const u of arr(c.members))add(u,{cohort:c.season});
       for(const t of arr(y.alumni))add(t);
       for(const z of arr(y.players))if(z.track||z.cohort)add(z.track||z,{...z,name:z.name,cohort:z.cohort});
       return [...all.values()].sort((a,b)=>txt(b.cohort).localeCompare(txt(a.cohort))||a.name.localeCompare(b.name));
      }
      function reach(x){
       if(x.goals>=150||x.apps>=300)return '동상';
       if(x.goals>=50||x.apps>=100)return '벽화';
       return '선수 명판'
      }
      function recent(d,date,n=7){
       if(!dt(d.gameDate)||!dt(date))return false;
       const days=(Date.parse(dt(d.gameDate))-Date.parse(dt(date)))/86400000;
       return days>=0&&days<n;
      }
      function pulse(d){
       const out=[],next=d.next?.[0],g=arr(d.recent).find(valid),campus=city.value;
       const add=(icon,n,v,k)=>out.push({icon,n,v,k});
       if(campus?.wins?.some(w=>w.season===d.season))add(4,'우승 기념식',campus.wins.filter(w=>w.season===d.season).map(w=>w.name).join(' · '),'party');
       for(const [j,name] of [['training','훈련장'],['youth','유소년 시설']])if(by('ptSite-'+j).classList.contains('up'))add(3,name+' 개선',campus[j].label||campus[j].step+'단계','go:'+j);
       const flash=flashback(d);if(flash)out.push(flash);
       if(d.youth?.intakeDays===0)add(7,'유스 입단일','새 기수가 도착했어요.','tab:youth');
       if(next?.opp&&dt(d.gameDate)&&dt(next.date)===dt(d.gameDate)&&next.home===false)add(0,'오늘 원정 출발',next.opp+' · '+(next.comp||'원정'),'visit:1');
       const rivals=[...arr(d.rivalsFierce),...arr(d.rivals)];
       if(g&&+g.gf>+g.ga&&recent(d,g.date)&&rivals.some(k=>clean(k)===clean(g.opp)))add(5,arr(d.rivalsFierce).some(k=>clean(k)===clean(g.opp))?'더비 승리':'라이벌전 승리',g.opp+'  '+score(g),'visit:0');
       const arrival=campus?.story?.arrival;
       if(arrival)add(6,'새 영입',arrival.player+' · '+day(arrival.date),'visit:4');
       const youth=album.find(x=>recent(d,x.firstGoal)||recent(d,x.firstApp));
       if(youth)add(7,recent(d,youth.firstGoal)?'첫 골 기념구':'1군 데뷔',youth.name,'young:'+album.indexOf(youth));
       if(+d.status?.winRun>=3)add(5,'응원 열기',int(d.status.winRun)+'연승','visit:0');
       const fav=panel.find(x=>identify(x)===honoree)||panel.find(x=>reach(x)!=='선수 명판');
       if(fav)add(reach(fav)==='동상'?2:6,fav.name+' · '+reach(fav),fmt(fav.apps)+'경기  '+fmt(fav.goals)+'골','hero:'+panel.indexOf(fav));
       if(!out.length&&next?.opp)add(1,'다음 상대',next.opp,'tab:travel');
       return out;
      }
      function badgeEvents(){
       const b=by('wtEvents');if(!b)return;
       b.hidden=busy||!notices.length;
       const n=busy||notices.length===1&&notices[0].k==='tab:travel'?0:notices.length;
       by('q11News').hidden=!n;set('q11News',n?String(n):'');
       if(busy||!notices.length)return;
       takeCare();
       const v=notices[spot%notices.length];
       const sig=[v.icon,v.n,v.v,notices.length].join('~');
       if(sig!==seenEvent){
        seenEvent=sig;b.dataset.occasion=v.k==='visit:4'?'arrival':v.k==='party'?'cup':'town';
        b.title=v.n+' · '+v.v;
        b.setAttribute('aria-label','광장 소식 '+notices.length+'건 · '+b.title);b.innerHTML=sealIcon(7)+'<span><strong>'+esc(v.n)+'</strong><small>'+esc(v.v)+'</small></span>'+ '<em>'+notices.length+'</em>'
       }
      }
      // All thresholds describe the illustration. No predicted FM result or save writes.
      const districts=['동네 거리','역 앞 상권','호텔 거리','구단 광장','기념 지구'];
      function growth(d,v){
       const wins=v.wins,stage=townStage7(v);
       const section=v.cap&&v.avg!=null?[60,80,95].filter(n=>v.avg*100>=v.cap*n).length:null;
       const years=getYears(d).filter(x=>older(x,d));
       const prior=years.at(-1),change=v.avg!=null&&prior?.avg!=null?v.avg-prior.avg:null;
       const debut=album.filter(x=>bookDay(x.firstApp)&&dt(x.firstApp)<=bookDay(d.gameDate)&&(!/^\d{4}/.test(x.debut)||x.debut===d.season||older({season:x.debut},d))&&(!x.club||x.club===d.club)).sort((a,b)=>dt(b.firstApp).localeCompare(dt(a.firstApp)));
       // gfx7. Count distinct dated entries, not assumed squad IDs or shirt numbers.
       const arrivals=[],seen=new Set();
       if(!d.archive&&bookDay(d.gameDate)&&hubScope(d.market,d))for(const x of arr(d.market.arrivals)){
        if(!hubScope(x,d)||!bookDay(x.date)||!recent(d,x.date)||typeof x.player!=='string')continue;
        const name=x.player.trim(),key=JSON.stringify([name,bookDay(x.date)]);
        if(!name||/^(미수신|아직 없음|미정|—|-|N\/A)$/i.test(name)||seen.has(key))continue;
        seen.add(key);arrivals.push({player:name,date:bookDay(x.date)})
       }
       arrivals.sort((a,b)=>b.date.localeCompare(a.date));
       const cups=wins.filter(x=>x.season===d.season);
       const next=[60,80,95][section],cap=v.cap;
       let goal='';
       if(v.avg!=null&&v.avg<20000&&cap>=20000&&stage<5)
        goal='평균 관중 '+fmt(20000-v.avg)+'명 더 → '+districts[stage];
       else if(next&&section!=null)goal='평균 관중 '+fmt(Math.ceil(cap*next/100)-v.avg)+'명 더 → 응원 깃발';
       else if(!wins.length&&d.division)goal='첫 우승  →  광장 트로피';
       else if(stage<5&&v.known>1&&v.known<=4&&v.lv===5-v.known)goal='승격하면 '+districts[stage]+' 개방';
       else if(change)goal=prior.season+' 대비 평균 관중 '+(change>0?'+':'')+fmt(change)+'명';
       else if(wins.length)goal=wins[0].season+'  '+wins[0].name+' 우승';
       else if(debut.length)goal='유스 1군 데뷔  '+fmt(debut.length)+'명';
       else if(v.tickets!=null)goal='시즌권 '+fmt(v.tickets)+'장';
       const nx=d.next?.[0],home=nx?.opp&&yes(nx.home)&&bookDay(nx.date)&&bookDay(nx.date)===bookDay(d.gameDate);
       const a={stage,section,prior,change,debut,rack:arrivals.slice(0,3),arrival:arrivals[0],cups,goal,fans:home?section||0:0};
       a.medals=plaques(d,v,a,years);
       return a
      }
      function milestones(d){
       const v=city.value;if(!v)return;
       const a=v.story=growth(d,v),b=by('ptProgress'),mark=by('ptLaurels');
       const pin=root.querySelector('.pt-buy'),label=a.rack.map(x=>x.player+' · '+day(x.date)).join(' / ');
       const title='이적시장'+(label?' · 최근 7일 영입 진열장 · '+label:'');
       set('ptWindow7',a.arrival?'새 영입 · '+a.arrival.player:'');
       pin.setAttribute('aria-label',title);
       mark.hidden=!a.medals.length;
       if(a.medals.length){
        mark.title='기념 배지 '+a.medals.length+'개 · '+a.medals.map(x=>x.title).join(', ');
        mark.innerHTML=sealIcon(a.medals[0].icon)+'<b>'+a.medals.length+'</b>'
       }
       b.hidden=!a.medals.length&&!a.prior&&!panel.length&&a.section==null&&!a.goal&&!v.known&&!v.wins.length&&!v.training.step&&!v.youth.step&&!v.avg&&!a.arrival&&!a.debut.length;
       set('ptVillage',districts[a.stage-1]);set('ptAim',a.goal);set('ptStep',village4(v));
       const lit=townStage7(v);
       Array.from(by('h9Houses').children).forEach((el,j)=>el.classList.toggle('lit',j<lit));
       b.style.setProperty('--progress',(a.stage*20)+'%');
       b.title='구단 성장 기록 · '+village4(v)+(a.goal?' · '+a.goal:'');
       if(v.stars)by('ptStars').title='1부 리그 우승 '+v.stars+'회';
       const campus=by('ptSite-youth');
       if(v.youth.step&&a.debut.length){
        campus.setAttribute('aria-label',(campus.getAttribute('aria-label')||'').split(' · 유스 데뷔 ')[0]+' · 유스 데뷔 '+a.debut.length+'명');
        const pin8=root.querySelector('.pt-academy');
        pin8.setAttribute('aria-label',campus.getAttribute('aria-label'));
        campus.firstElementChild.textContent='아카데미 '+v.youth.step+' · 데뷔 '+a.debut.length
       }
       root.dataset.district=String(a.stage)
      }
      // The ledger projects public club data only. Rebuild it on demand; no new save keys.
      const sealIcon=n=>'<i aria-hidden="true" class="pt-seal" style="--cell:'+n+'"></i>';
      const whole=n=>/^\d+$/.test(txt(n))&&Number.isSafeInteger(+n)?+n:null;
      const chapterNames=['성장 비교','연표 거리','기념 배지','유스 명판','시즌 결산','응원 거리'];
      let chapter=0,block=-1;
      function pages(d,v){
       const a=v.story;
       return [true,!!d.season,!!a.medals.length,!!a.debut.length,yes(d.seasonComplete)&&!!d.season,a.section!=null]
      }
      function plaques(d,v,a,years){
       const cards=[],put=(icon,title,proof,action)=>cards.push({icon,title,proof,action});
       const dates=v.promotions;
       if(dates.length)put(0,'승격의 날',dates[0]+'부터 승격 '+dates.length+'회','log:1');
       const cup=v.wins.at(-1);
       if(cup)put(1,'첫 트로피',cup.season+' · '+cup.name,'honor');
       const alumni=a.debut;
       if(alumni.length)put(2,'유스 첫걸음',day(alumni.at(-1).firstApp)+'부터 '+fmt(alumni.length)+'명 데뷔','log:3');
       const crowds=years.filter(x=>(x.prior||x.complete)&&whole(x.avg)>0);
       if(yes(d.seasonComplete)&&v.avg>0)crowds.push({avg:v.avg,season:d.season});
       let peak,record;
       for(const x of crowds)if(!peak||x.avg>peak.avg){if(peak)record=x;peak=x}
       if(record)put(3,'관중 신기록',record.season+' · 평균 '+fmt(record.avg)+'명','log:1');
       for(const [n,name,apps,goals] of [[4,'벽화의 주인공',100,50],[5,'광장의 동상',300,150]]){
        const i=panel.findIndex(x=>(!x.club||x.club===d.club)&&(whole(x.apps)>=apps||whole(x.goals)>=goals));
        if(i<0)continue;
        const x=panel[i];
        put(n,name,x.name+' · '+(whole(x.apps)>=apps?fmt(x.apps)+'경기':fmt(x.goals)+'골'),'hero:'+i)
       }
       return cards
      }
      function targets(d,v){
       const a=v.story,goals=[];
       function add(icon,n,x,to,u,k){
        if(whole(x)==null||!(to>x))return;
        goals.push('<button class="pt-target" data-w="'+k+'" type="button">'+sealIcon(icon)+'<span><b>'+esc(n)+'</b><small>'+fmt(x)+' / '+fmt(to)+u+'</small></span><strong>'+fmt(to-x)+u+' 남음</strong><i style="--fill:'+Math.floor(100*x/to)+'%"></i></button>')
       }
       if(v.avg<20000&&v.cap>=20000&&a.stage<5)add(3,'평균 관중 · '+districts[a.stage],v.avg,20000,'명','log:5');
       else if(a.section!=null&&a.section<3){
        const n=[60,80,95][a.section];add(9,'응원 깃발 · '+n+'%',v.avg,Math.ceil(v.cap*n/100),'명','log:5')
       }
       const next=new Map();
       panel.forEach((p,i)=>{
        if(p.club&&p.club!==d.club||reach(p)==='동상')return;
        const step=reach(p)==='벽화';
        for(const [k,target,unit] of [['apps',step?300:100,'경기'],['goals',step?150:50,'골']]){
         const value=whole(p[k]);if(!value||value>=target)continue;
         const ratio=value/target;
         if(!next.has(k)||next.get(k).ratio<ratio)next.set(k,{i,ratio,args:[step?5:4,p.name+' · '+(step?'동상':'벽화'),value,target,unit,'hero:'+i]})
        }
       });
       for(const x of next.values())add(...x.args);
       if(goals.length<3&&a.prior?.avg>v.avg&&v.cap>=a.prior.avg)add(3,'지난 평균 · '+a.prior.season,v.avg,a.prior.avg,'명','log:5');
       return goals.length?'<div class="pt-targets">'+goals.join('')+'</div>':''
      }
      function supporters(v){
       const a=v.story;
       const signs=[60,80,95].map((n,i)=>{
        const to=Math.ceil(v.cap*n/100),left=to-v.avg,met=left<=0;
        return '<div class="pt-stand'+(met?' raised':'')+'"><b>'+n+'% · '+fmt(to)+'명</b><i style="--block:'+(i+1)+'" aria-hidden="true"></i><strong>응원 가게 '+(i+1)+'호</strong><span>'+(met?'홈 경기일에 개점':fmt(left)+'명 남음')+'</span></div>'
       }).join('');
       const share=Math.floor(v.avg*1000/v.cap)/10;
       return '<div class="pt-inscription">'+sealIcon(3)+'<div><b>'+esc(v.stadium)+'　·　평균 '+fmt(v.avg)+'명 / '+fmt(v.cap)+'석</b><span>좌석 점유율 '+share+'%'+(v.tickets!=null?'　·　시즌권 '+fmt(v.tickets)+'장':'')+(a.change!=null?'　·　'+esc(a.prior.season)+' 대비 '+(a.change>0?'+':'')+fmt(a.change)+'명':'')+'</span></div>'+btn('tab:ground','구장 일지 ›')+'</div>'+
        '<div class="pt-stands">'+signs+'</div><p>평균 관중이 각 기준에 닿으면 깃발 한 쌍이 늘어요. 홈 경기일에는 가게마다 응원단 다섯 명이 모여요.</p>'
      }
      function seasonStreet(d,v,mine){
       const prior=getYears(d).filter(x=>older(x,d)),extra=new Map();
       for(const x of arr(d.careerSeasons)){
        if(x.club!==d.club||!older(x,d)||yes(x.current)||prior.some(y=>y.season===x.season))continue;
        extra.set(x.season,extra.has(x.season)?null:x)
       }
       for(const x of extra.values())if(x)prior.push({season:x.season,division:x.division,prior:true,pos:whole(x.pos),points:whole(x.points)});
       prior.sort((a,b)=>txt(a.season).localeCompare(txt(b.season)));
       const list=[...prior,{season:d.season,division:d.division,pos:mine.pos??d.status?.position,points:mine.points??d.status?.points,avg:v.avg,complete:yes(d.seasonComplete)}].slice(-50);
       const at=block<0?list.length-1:Math.min(block,list.length-1),y=list[at];
       const start=Math.min(Math.max(at-2,0),Math.max(list.length-5,0));
       const cell=(x,j)=>{
        const index=start+j,chosen=at===index;
        return '<button type="button" data-w="block:'+index+'" aria-pressed="'+chosen+'"><b>'+esc(x.season)+'</b><i style="--block:'+(index%5)+'" aria-hidden="true"></i><span>'+esc(x.division||'')+'</span><strong>'+(whole(x.pos)>0?fmt(x.pos)+'위':'')+(x.avg>0?'　'+fmt(x.avg)+'명':'')+'</strong></button>'
       };
       const nav=(idx,n)=>idx>=0&&idx<list.length?btn('block:'+idx,n):'<span></span>';
       const wins=v.wins.filter(w=>w.season===y.season).map(w=>w.name+' 우승');
       if(v.promotions.includes(y.season))wins.unshift('승격');
       const top=yearRoster({...d,season:y.season})[0];
       return '<div class="pt-roadnav">'+nav(at-1,'‹ 이전 시즌')+'<b>'+esc(y.season)+'　·　'+(at+1)+' / '+list.length+'</b>'+nav(at+1,'다음 시즌 ›')+'</div>'+
        '<div class="pt-street">'+list.slice(start,start+5).map(cell).join('')+'</div>'+
        '<div class="pt-inscription">'+sealIcon(wins.length?1:9)+'<div><b>'+esc([y.season,y.division,y.prior||y.complete?'시즌 기록':at===list.length-1?'진행 중':day(y.date),whole(y.pos)>0?fmt(y.pos)+'위':'',y.points!=null?'승점 '+fmt(y.points):''].filter(Boolean).join(' · '))+'</b>'+
         '<span>'+esc([...wins,y.avg>0?'평균 관중 '+fmt(y.avg)+'명':'',top&&top.g>0?top.name+' '+fmt(top.g)+'골':'',y.caption].filter(Boolean).join('　·　'))+'</span></div>'+btn('tab:years','타임머신 ›')+'</div>'
      }
      function medalRoom(a){
       return '<div class="pt-awards">'+a.medals.map(x=>'<button type="button" data-w="'+x.action+'">'+sealIcon(x.icon)+'<span><b>'+x.title+'</b><small>'+esc(x.proof)+'</small></span></button>').join('')+'</div><p>이 구단에서 확인한 기록만 전시해요. 관중 기록은 마친 시즌의 평균을 비교해요.</p>'
      }
      function nameplates(a){
       return '<p>1군 첫 출전이 확인된 유스 '+fmt(a.debut.length)+'명 · 명판을 누르면 해당 선수의 앨범이 열려요.</p><div class="pt-awards juniors">'+a.debut.slice(0,50).map(x=>'<button type="button" data-w="young:'+album.indexOf(x)+'">'+sealIcon(2)+'<span><b>'+esc(x.name)+'</b><small>'+day(x.firstApp)+(x.cohort?' · '+esc(x.cohort)+' 기수':'')+'</small></span></button>').join('')+'</div>'+(a.debut.length>50?btn('tab:youth','유스 앨범 전체 보기'):'')
      }
      function wrapYear(d,v,mine){
       const a=v.story,y=a.prior;
       const current={season:d.season,division:d.division,avg:v.avg,pos:mine.pos??d.status?.position,points:mine.points??d.status?.points,lv:v.lv,map:v.map,cap:v.cap,train:v.training.step,kids:v.youth.step,park:v.park,trophies:v.wins.length,col:root.style.getPropertyValue('--shirt'),ratio:v.ratio};
       const shot=(x,n)=>{
        if(!x)return '';
        const picture=x.prior?'<div class="pt-plain">'+sealIcon(8)+'이 시즌은 수치만 남아 있어요.</div>':'<div class="wt-print" data-wrap="'+n+'"><img src="/pt-'+city.maps[x.map][1]+'.webp" alt="'+esc(label(x.map))+'">'+landmarks(x)+'<b>'+village4(x)+'</b></div>';
        return '<div><b>'+esc([x.season,x.division].filter(Boolean).join(' · '))+'</b>'+picture+'<span>'+esc([whole(x.pos)>0?fmt(x.pos)+'위':'',x.points!=null?'승점 '+fmt(x.points):'',x.avg!=null?'평균 관중 '+fmt(x.avg)+'명':''].filter(Boolean).join('　·　'))+'</span></div>'
       };
       const highlights=a.cups.map(x=>x.name+' 우승');
       if(v.promotions.includes(d.season))highlights.push('승격');
       if(a.change!=null)highlights.push('평균 관중 '+(a.change>0?'+':'')+fmt(a.change)+'명');
       const count=a.debut.filter(x=>x.debut===d.season).length;
       if(count)highlights.push('유스 '+fmt(count)+'명 데뷔');
       return '<div class="pt-wrap">'+shot(y,0)+shot(current,1)+'</div><div class="pt-inscription">'+sealIcon(9)+'<b>'+esc(highlights.join('　·　')||d.season+' 시즌 결산')+'</b>'+btn('tab:annual','구단 연감 ›')+'</div>'
      }
      function older(x,d){
       const yr=s=>/^\d{4}/.test(s)?+String(s).slice(0,4):0;
       return yr(x.season)>1800&&yr(x.season)<yr(d.season)&&(!x.date||!!bookDay(x.date)&&bookDay(x.date)<=bookDay(d.gameDate))
      }

      function chronicle(d){
       const v=city.value,a=v.story,p=a.prior,lines=[],facts=[],mine=arr(d.table).find(x=>yes(x.mine))||{};
       const pair=(n,x,y,u='',extra='')=>{
        if(x==null||x==='')return;
        const f=t=>typeof t==='number'?fmt(t)+u:esc(t);
        const delta=y!=null&&typeof x==='number'&&typeof y==='number'&&x!==y?(x>y?'+':'')+fmt(x-y)+u:'';
        lines.push('<div><span>'+n+'</span><span>'+(y!=null&&y!==''?f(y):'')+'</span><b>'+f(x)+'</b><em>'+esc(extra||delta)+'</em></div>')
       };
       pair('리그',d.division,p?.division);
       pair('평균 관중',v.avg,p?.avg,'명');pair('수용 인원',v.cap,p?.cap,'석');
       pair('시즌권',v.tickets,null,'장');
       if(v.training.step)pair('훈련장',v.training.step,p?.train,'단계',v.training.label);
       if(v.youth.step)pair('아카데미',v.youth.step,p?.kids,'단계',v.youth.label);
       if(v.wins.length)pair('누적 우승',v.wins.length,p?.trophies,'회');
       for(const [n,x,k] of [['최근 우승',v.wins[0]&&v.wins[0].season+'  '+v.wins[0].name,'honor'],['유스 데뷔',a.debut.length&&a.debut[0].name+' 외 '+(a.debut.length-1)+'명','tab:youth'],['새 영입',a.arrival?.player,'tab:events']])
        if(x)facts.push(btn(k,n+'  ·  '+String(x).replace(/ 외 0명$/,'')+'  ›'));
       const pos=mine.pos??d.status?.position,pts=mine.points??d.status?.points;
       const league=[pos>0?pos+'위':'',pts!=null&&pts!==''?'승점 '+pts:''].filter(Boolean).join('  ·  ');
       const available=pages(d,v);
       if(!available[chapter])chapter=0;
       const menu=chapterNames.map((name,i)=>available[i]?'<button type="button" data-w="log:'+i+'" aria-pressed="'+(i===chapter)+'">'+name+(i===2?'　'+a.medals.length:'')+'</button>':'').join('');
       const mast='<section class="pt-chron"><header><div><small class="g7-tier">'+village4(v)+'</small><h3>'+districts[a.stage-1]+'</h3></div>'+(league?'<strong>'+esc(league)+'</strong>':'')+'</header><div class="pt-books">'+menu+'</div>';
       if(chapter)return mast+[null,()=>seasonStreet(d,v,mine),()=>medalRoom(a),()=>nameplates(a),()=>wrapYear(d,v,mine),()=>supporters(v)][chapter]()+'</section>';
       const goals=targets(d,v);
       return mast+'<ol>'+districts.map((s,i)=>'<li class="'+(i<a.stage?'built':'')+'" '+(i+1===a.stage?'aria-current="step"':'')+'>'+s+'</li>').join('')+'</ol>'+
        (goals|| (a.goal?'<p>'+esc(a.goal)+'</p>':''))+
        (lines.length?'<article><div><span>구단 기록</span><span>'+esc(p?.season||'')+'</span><span>'+esc(d.season||'현재')+'</span><span>변화 · 시설</span></div>'+lines.join('')+'</article>':'')+
        '<footer>'+facts.join('')+btn('coins:H','마을 타임랩스')+btn('coins:J','관중 직조소')+btn('camp','마을 증축 ›','wt-on')+'</footer>'+
        '<details><summary>성장 기준과 지난 기록</summary><p>리그와 승격 기록에 따라 마을이 자라요. 평균 관중 2만 명과 첫 우승을 달성하면 각각 한 단계씩 올라가요. 마을은 5단계까지 자랍니다. 좌석이 평균 60%, 80%, 95% 찰 때마다 깃발 한 쌍과 홈 경기일 응원 가게 한 곳이 생겨요. 통산 100경기 또는 50골은 벽화, 300경기 또는 150골은 동상으로 기념해요.</p>'+btn('tab:years','시즌 타임머신')+btn('tab:annual','구단 연감')+'</details></section>'
      }

      function prepare(d){
       panel=arr(d.legends).filter(x=>x.name&&int(x.apps)>0).sort((a,b)=>b.goals-a.goals||b.apps-a.apps);
       reader=Math.max(0,panel.findIndex(x=>identify(x)===honoree));
       album=getStudents(d);milestones(d);
       student=Math.max(0,album.findIndex(x=>identify(x)===memo.follow));
       notices=pulse(d);spot=Math.max(0,notices.findIndex(n=>n.k==='hero:'+reader&&honoree));badgeEvents();
      }
      function cardPerson(x,i,young){
       const year=young?(x.cohort||'기수 미확인'):(x.first||'')+(x.last&&x.last!==x.first?' – '+x.last:'');
       const badge=young?'유소년 학교':reach(x);
       const name=arr(game.squad).find(y=>x.id!=null&&String(y.id)===String(x.id))||x;
       return '<div class="wt-photo" data-type="'+badge+'" data-person="'+i+'">'+places.portrait(name)+'<b>'+esc(x.name)+'</b><small>'+esc(year)+'</small><strong>'+esc(badge)+'</strong></div>'
      }
      function youngMoment7(x,d,entries){
       const last=entries.at(-1),when=last&&day(x[last[0]]);
       const caption=last?last[1]+' · '+when:'이정표 아직 없음';
       return '<div class="ya7-last">'+sticker(7)+'<div><small>최근 이정표</small><b>'+esc(caption)+'</b></div></div>'
      }
      function youngClass7(x,d){
       const year=typeof x.cohort==='string'&&x.cohort.trim(),today=bookDay(d.gameDate);
       const rows=album.filter(r=>scoped(r,d)&&(!year||r.cohort===x.cohort));
       const title=year?year+' 기수':'전체 유스';
       const mark=(k,t)=>{
        const count=rows.filter(r=>bookDay(r[k])&&bookDay(r[k])<=today).length;
        return '<div><small>'+t+'</small><b>'+(count?fmt(count)+'명':'아직 없음')+'</b></div>'
       };
       return '<section class="ya7-class" aria-label="유스 기록 요약"><div aria-hidden="true"></div><header><small>앨범에 날짜가 남은 선수</small><b>'+esc(title)+'</b></header>'+
        mark('firstApp','1군 데뷔')+mark('firstStart','첫 선발')+mark('firstGoal','첫 골')+mark('firstAssist','첫 도움')+'</section>'
      }

      function gallery(young,d){
       const list=young?album:panel;
       let index=young?student:reader;
       if(!list[index])index=0;
       const x=list[index],tag=young?'young':'hero';
       const title=young?'유스 졸업앨범':'명예의 거리';
       if(!x&&young)return '<section class="ya7-empty"><div aria-hidden="true"></div><h3>'+title+'</h3><p>이 구단의 유스 이력을 받으면 선수별 첫 경기와 첫 골을 이곳에 기록해요.</p>'+btn('go:youth','아카데미 ▶','wt-on')+'</section>';
       if(!x)return '<h3>'+title+'</h3><p class="wt-tip">아직 이 구단에서 전달된 '+(young?'유스 이력':'통산 선수 기록')+'이 없어요.</p>'+btn('go:'+(young?'youth':'trophy'),young?'아카데미':'트로피룸');
       const fav=young?memo.follow:honoree;
       let lines='',moment='';
       if(young){
        const entries=[['joined','입단'],['firstApp','1군 데뷔'],['firstStart','첫 선발'],['firstGoal','첫 골'],['firstAssist','첫 도움'],['hattrick','첫 해트트릭'],['captain','첫 주장'],['intDebut','국가대표 데뷔'],['left','팀을 떠난 날'],['returned','복귀']].filter(([k])=>bookDay(x[k])&&bookDay(x[k])<=bookDay(d.gameDate)).sort(([a],[b])=>dt(x[a]).localeCompare(dt(x[b])));
        moment=youngMoment7(x,d,entries);
        lines=entries.map(([k,n])=>line(n,day(x[k]))).join('')||'<p>아직 날짜가 남은 이정표가 없어요.</p>';
        if(x.leftTo&&dt(x.left)&&dt(x.left)<=dt(d.gameDate))lines+=line('이적한 구단',x.leftTo);
        if(x.loanClub)lines+=line('임대 구단',x.loanClub);
       }else{
        lines=arr(x.list).map(z=>line(z.s,fmt(z.a)+'경기　'+fmt(z.g)+'골　'+fmt(z.x)+'도움')).join('');
        lines+='<p class="wt-tip">야고비가 기록한 100경기 또는 50골부터 벽화, 300경기 또는 150골부터 동상을 기념관에 전시해요.</p>'
       }
       const listbox='<div class="wt-names">'+list.map((r,i)=>btn(tag+':'+i,(identify(r)===fav?'★ ':'')+r.name+(young?'　'+(r.cohort||''):'　'+showCount(r.apps,'경기')),i===index?'wt-on':'')).join('')+'</div>';
       const studentCard=young?x:playerPair(x,album);
       const number=(r,k)=>showCount(r[k],k==='apps'?'경기':k==='goals'?'골':'도움');
       return '<div class="wt-district"><h3>'+title+'</h3><small>'+list.length+'명 · 야고비 기록 기준</small></div><div class="wt-gal">'+listbox+
        '<div>'+cardPerson(x,index,young)+(young?'':'<div class="wt-decor">'+(reach(x)==='동상'?sticker(2):clubShirt(d))+'</div>')+'</div><article>'+
        '<div class="wt-grid">'+stat('출전',number(x,'apps'))+stat('득점',number(x,'goals'))+stat('도움',number(x,'assists'))+'</div>'+lines+
        moment+'<div class="wt-row">'+btn('pin:'+(young?'y':'p'),identify(x)===fav?'★ 선택 해제':young?'☆ 성장 지켜보기':'☆ 홈에 명판 걸기','wt-on')+(studentCard?btn('life:'+album.indexOf(studentCard),'성장 앨범 ▶'):'')+btn('go:'+(young?'youth':'trophy'),young?'아카데미':'트로피룸')+'</div></article></div>'+(young?youngClass7(x,d):'');
      }
      function events(d){
       return '<div class="wt-district"><h3>광장 소식</h3><small>'+esc(day(d.gameDate))+'</small></div><div class="wt-posts">'+notices.map((r,i)=>'<button data-w="bulletin:'+i+'" type="button">'+sticker(r.icon)+'<span><strong>'+esc(r.n)+'</strong><small>'+esc(r.v)+'</small></span><b>▶</b></button>').join('')+'</div><div class="wt-row">'+btn('cycle','다음 소식을 홈에')+btn('go:stand','가판대 열기')+'</div>'
      }
      function decorate(k){
       if(k!=='hero'&&k!=='youth'&&k!=='life')return;
       const name=host.querySelector('.wt-names .wt-on');if(name)name.parentNode.scrollTop=Math.max(0,name.offsetTop-name.parentNode.offsetTop-40);
       host.querySelectorAll('[data-person] .initials').forEach(n=>places.stamp(n))
      }
      function memories(a){
       const [key,arg]=a.split(':');
       if(key==='hero'){reader=+arg;paint('hero')}
       if(key==='young'){student=+arg;paint('youth')}
       if(key==='bulletin'&&notices[+arg])action(notices[+arg].k);
       if(key==='cycle'&&notices.length){spot=(spot+1)%notices.length;badgeEvents();close(true)}
       if(key==='pin'){
        const y=arg==='y',f=y?'follow':'pin',id=identify(y?album[student]:panel[reader]);
        memo[f]=memo[f]===id?'':id;memo.date=dt(game.gameDate);honoree=memo.pin||'';
        put(memKey,memo);notices=pulse(game);spot=y?0:Math.max(0,notices.findIndex(n=>n.k==='hero:'+reader));badgeEvents();paint(page)
       }
       if(key==='party'&&city.value?.wins.some(w=>w.season===game.season)){
        close();festival();
       }
      }
      function stopFest(){by('wtParade')?.remove();if(fest)streetKey='';fest=false}
      function festival(){
       stopFest();fest=true;
       const n=document.createElement('div');n.id='wtParade';
       n.dataset.anim=settings.move;
       n.innerHTML='<div>'+sticker(4)+sticker(5)+'</div><button type="button" data-pt="endfest">★ '+esc(game.season)+' 우승 축하　×</button>';
       by('pt').appendChild(n);streetKey='';draw()
      }

      // Store compact visual facts, never screenshots, portraits or full game data.
      let decades=[],chronKey='',compare=[],pair=[],lastRecord='',replay=false,zone=0,streetProbe=null;
      let yearRaw=null,yearLock=false;
      function chronLoad(d){
       chronKey='yagobi.pixel-town.years.v1.'+uid;
       yearRaw=null;yearLock=false;
       let rows=[];
       if(d.career&&d.club)try{
        yearRaw=localStorage.getItem(chronKey);
        if(yearRaw!==null)rows=JSON.parse(yearRaw);
         if(Array.isArray(rows)&&rows.some(r=>r?.pcOwner&&r.pcOwner!==townScope(d))){
          chronKey=Y.careerKey(d,'pt.years.v1.'+encodeURIComponent(townScope(d)));yearRaw=localStorage.getItem(chronKey);rows=yearRaw===null?[]:JSON.parse(yearRaw);
          if(!Array.isArray(rows)||rows.some(r=>r?.pcOwner!==townScope(d))){yearLock=true;rows=[]}
         }
       }catch(_){yearLock=true}
       const seen=new Set(),dups=new Set();
       const valid=arr(rows).filter(r=>{
        if(typeof r.season!=='string'||!r.season.trim()||r.club!==d.club||r.career&&r.career!==d.career||
           !bookDay(r.date)||bookDay(r.date)!==r.date||typeof r.map!=='string'||!Object.hasOwn(city.maps,r.map)||
           ['division','stadium','caption','col'].some(k=>r[k]!=null&&typeof r[k]!=='string')||
           ['avg','cap','train','kids','ratio','stars','trophies','pos','points'].some(k=>r[k]!=null&&!Number.isSafeInteger(r[k]))||
           ![1,2,3,4].includes(r.lv)||!['small','standard','large'].includes(r.park))return false;
        if(seen.has(r.season))dups.add(r.season);
        seen.add(r.season);return true
       });
       decades=valid.filter(x=>!dups.has(x.season)).sort((a,b)=>a.date.localeCompare(b.date)).slice(-50);
       if(!Array.isArray(rows)||decades.length!==rows.length)yearLock=true;
       replay=!!(decades.length&&decades.at(-1).date>bookDay(d.gameDate))
      }
      function saveYears(rows){
       if(yearLock)return;
       try{
        if(localStorage.getItem(chronKey)!==yearRaw){yearLock=true;return}
        const raw=JSON.stringify(rows);
        if(raw!==yearRaw)localStorage.setItem(chronKey,raw);
        yearRaw=raw;decades=rows
       }catch(_){yearLock=true;saved=false}
      }
      function chronStop(){yearRaw=null;yearLock=false;ground=-1;decades=[];compare=[];pair=[];lastRecord=chronKey='';replay=false;streetProbe=null;zone=0}
      function record(d,v){
       if(!d.career||!d.club||!d.season||!bookDay(d.gameDate)||d.archive||busy||!v||yearLock)return;
       replay=!!(decades.length&&decades.at(-1).date>dt(d.gameDate));
       if(replay)return;
       const pos=arr(d.table).find(x=>yes(x.mine))?.pos??d.status?.position;
       const row={pcOwner:townScope(d),club:d.club,season:String(d.season),date:dt(d.gameDate),division:d.division||'',map:v.map,lv:v.lv,park:v.park,stadium:v.stadium,cap:v.cap,avg:v.avg,ratio:v.ratio,stars:v.stars,trophies:v.wins.length,train:v.training.step||null,kids:v.youth.step||null,pos:int(pos),points:int(d.status?.points),col:root.style.getPropertyValue('--shirt'),complete:yes(d.seasonComplete)};
       { /* pt-road-v2 (roadmap 5): keep this season's lamp row with the year so the 연감/타임머신 can show it later */
        const c=d.chart,n=+c?.length,res=Array.isArray(c?.rounds)?c.rounds.map(r=>r?.res).filter(x=>/^[WDL]$/.test(x)).join(''):'';
        if(Number.isInteger(n)&&n>=10&&n<=60&&res.length<=n){row.road=res;row.roadN=n}
       }
       const key=JSON.stringify(row);if(key===lastRecord)return;lastRecord=key;
       const i=decades.findIndex(x=>x.season===row.season),old=decades[i];
       if(old?.complete&&!row.complete)return;
       if(old?.caption)row.caption=old.caption;
       const next=decades.map(r=>r.pcOwner?r:{...r,pcOwner:townScope(d)});
       if(old)next[i]=row;else next.push(row);
       saveYears(next.slice(-50))
      }
      function previousLines(d){
       const all=new Map(),firstYear=Number(String(d.season||'').slice(0,4));
       for(const row of arr(d.seasonLines)){
        const yy=Number(String(row.season).slice(0,4));
        if(!d.club||row.club!==d.club||row.clubId!=null&&String(row.clubId)!==String(d.clubId)||!row.season||yes(row.current)||row.date&&(!bookDay(row.date)||bookDay(row.date)>bookDay(d.gameDate))||!(yy>1800&&yy<firstYear&&yy<=Number(dt(d.gameDate).slice(0,4))))continue;
        all.set(row.season,all.has(row.season)?null:row);
       }
       return [...all.values()].filter(Boolean)
      }
      function getYears(d){
       const list=decades.filter(x=>x.date<=bookDay(d.gameDate)).map(x=>({...x}));
       for(const row of previousLines(d)){
        const entry=list.find(x=>x.season===row.season);
        if(entry){
         if(!entry.complete&&(!entry.division||!row.division||entry.division===row.division)&&int(row.pos)>0&&int(row.played)>0){
          entry.final={pos:int(row.pos),points:int(row.points)}
         }
         continue;
        }
        list.push({season:row.season,pos:int(row.pos),points:int(row.points),avg:int(row.crowd),division:row.division,prior:true,played:int(row.played),form:[row.won,row.drawn,row.lost].map(int)});
       }
       return list.sort((x,y)=>String(x.season).localeCompare(String(y.season),undefined,{numeric:true}))
      }
      // Share the same snapshot across the annual, side-by-side and interactive views.
      function road8strip(x){
       const n=x?.roadN,r=x?.road;
       if(!Number.isInteger(n)||n<10||n>60||typeof r!=='string'||!/^[WDL]*$/.test(r)||r.length>n)return '';
       let h='';for(let i=0;i<n;i++)h+='<i'+(r[i]?' data-r="'+r[i]+'"':'')+'></i>';
       const w=(r.match(/W/g)||[]).length,dr=(r.match(/D/g)||[]).length,l=(r.match(/L/g)||[]).length;
       return '<div class="pt8-strip" title="시즌 길 '+r.length+'/'+n+'경기 · '+w+'승 '+dr+'무 '+l+'패"><small>시즌 길</small><span>'+h+'</span></div>'
      }
      function landmarks(x){
       return [1,2,3].filter(n=>x.lv>n||n===3&&int(x.trophies)>0).map(n=>'<i class="wt-monument m'+n+(n===3&&!int(x.trophies)?' locked':'')+'" aria-hidden="true"></i>').join('')+
         [x.train,x.kids].map((s,i)=>[1,2,3,4].includes(s)?'<i aria-hidden="true" class="wt-campus c'+i+'" style="--step:'+((s-1)*100/3)+'%"></i>':'').join('')
      }
      let glassOn=false,split=50;
      function overlayYears(a,b){
       const cut=(x,i)=>'<div class="wt-print" data-print="'+i+'"><img alt="'+esc(x.season+' '+label(x.map))+'" src="/pt-'+city.maps[x.map][1]+'.webp">'+landmarks(x)+'</div>';
       const name=x=>'<span><b>'+esc(x.season)+'</b>　'+esc(label(x.map))+'　'+village4(x)+'</span>';
       const statPair=(k,title,suffix='')=>{
        const av=int(a[k]),bv=int(b[k]);if(av===null&&bv===null)return '';
        const valid=av!==null&&bv!==null;
        const mark=valid&&av!==bv?(av<bv?'up':'down'):'';
        const fmtit=v=>v===null?'미확인':fmt(v)+suffix;
        return '<div class="wt-vs '+mark+'"><small>'+title+'</small><p><span>'+fmtit(av)+'</span><i>→</i><b>'+fmtit(bv)+'</b></p></div>'
       };
       const hint='두 시즌 사이의 선을 좌우로 움직여 보세요.';
       const facts=[['cap','경기장 수용 인원','명'],['avg','평균 관중','명'],['train','1군 훈련장','단계'],['kids','유소년 아카데미','단계'],['trophies','누적 우승','회']].map(x=>statPair(...x)).join('');
       return '<div class="wt-district"><h3>마을의 변천사</h3><small>'+hint+'</small></div>'+
        '<div class="wt-glass"><section><div class="wt-ends">'+name(a)+name(b)+'</div>'+
        '<div id="wtWipe" style="--cut:'+split+'%">'+cut(b,1)+cut(a,0)+'<i class="wt-edge" aria-hidden="true"></i>'+
        '<input type="range" id="wtHandle" min="0" max="100" step="1" value="'+split+'" aria-label="왼쪽 시즌이 차지하는 비율"></div>'+
        '<div class="wt-ends wt-controls">'+btn('reveal:100','◀ '+a.season)+btn('reveal:50','반씩 보기')+btn('reveal:0',b.season+' ▶')+'</div></section>'+
        '<aside><h4>두 시즌의 차이</h4>'+facts+'</aside></div>'+
        '<div class="wt-row">'+btn('glass','◀ 시즌 선택')+btn('swap','앞뒤 바꾸기')+'<strong>'+esc(a.division||'미확인')+' → '+esc(b.division||'미확인')+'</strong></div>'
      }
      function updateCut(n){
       const input=by('wtHandle'),box=by('wtWipe');if(!box||!input)return;
       split=Math.min(100,Math.max(0,Math.round(n)));
       input.value=split;
       input.setAttribute('aria-valuetext','왼쪽 '+split+'%, 오른쪽 '+(100-split)+'%');
       box.style.setProperty('--cut',split+'%');
       box.toggleAttribute('data-edge',split===0||split===100);
       host.querySelectorAll('.wt-controls button').forEach(b=>{const active=b.dataset.w==='reveal:'+split;b.setAttribute('aria-pressed',String(active));b.classList.toggle('wt-on',active)})
      }
      // Changing the range only updates the clipping boundary. No rebuilding or decoding.
      function wireCut(){
       const input=by('wtHandle');
       if(!input)return;
       input.oninput=()=>updateCut(+input.value);updateCut(split)
      }
      function frame(x,slot){
       if(!x)return '';
       const options=compare.map((v,i)=>'<option value="'+i+'" '+(v===x?'selected':'')+'>'+esc(v.season)+(v.prior?' · 기록만':'')+'</option>').join('');
       const pic=x.prior?'<div class="wt-empty">'+sticker(8)+'<span>마을 기록을 시작하기 전이에요.</span></div>':
       '<div class="wt-print" data-print="'+slot+'"><img src="/pt-'+city.maps[x.map][1]+'.webp" alt="'+esc(label(x.map))+'"><b>'+village4(x)+' · '+esc(label(x.map))+'</b>'+
       landmarks(x)+road8strip(x)+'</div>';
       return '<section class="wt-frame"><div class="wt-year"><select aria-label="'+(slot?'오른쪽':'왼쪽')+' 시즌" data-year="'+slot+'">'+options+'</select><small>'+esc(x.prior?'시즌 기록':day(x.date)+(x.complete?' · 결산':''))+'</small></div>'+pic+
        '<p>'+esc([x.division,int(x.pos)>0?fmt(x.pos)+'위':'',int(x.points)!=null?fmt(x.points)+'점':''].filter(Boolean).join('　·　'))+'</p>'+
        (x.final?line('시즌 최종 기록',fmt(x.final.pos)+'위'+(x.final.points!=null?' · '+fmt(x.final.points)+'점':'')):'')+(x.prior&&x.played>0?line('경기 수',fmt(x.played)+'경기'):'')+
        (x.prior&&x.played>0&&Array.isArray(x.form)&&x.form.length===3&&x.form.every(n=>n!=null&&n>=0)&&x.form.reduce((a,b)=>a+b,0)===x.played?line('승 · 무 · 패',x.form.map(fmt).join(' · ')):'')+
        (x.stadium?line('구장',x.stadium):'')+
        (int(x.avg)!=null&&int(x.cap)>0?line('평균 관중 / 수용 인원',fmt(x.avg)+' / '+fmt(x.cap)):int(x.avg)!=null?line('평균 관중',fmt(x.avg)+'명'):int(x.cap)>0?line('수용 인원',fmt(x.cap)+'명'):'')+
        (x.train&&x.kids?line('훈련장 / 아카데미',fmt(x.train)+'단계 / '+fmt(x.kids)+'단계'):x.train?line('훈련장',fmt(x.train)+'단계'):x.kids?line('아카데미',fmt(x.kids)+'단계'):'')+
        (int(x.trophies)!=null?line('누적 우승',fmt(x.trophies)+'회'):'')+(x.caption?'<p class="wt-note">'+esc(x.caption)+'</p>':'')+'</section>'
      }
      // Read only the selected club's dated snapshots, not the undated season lines.
      let ground=-1;
      const seats=(n,min=0)=>Number.isSafeInteger(n)&&n>=min&&n<=1e9?n:null;
      function gates(d){
       const now=bookDay(d.gameDate);
       if(!now||busy||!d.club||!d.career||d.archive)return [];
       return decades.filter(x=>x.date<=now).map(x=>{
        const avg=seats(x.avg),cap=seats(x.cap,1);
        const rate=cap&&avg!=null&&avg<=cap?Math.round(1000*avg/cap):null;
        return {...x,avg,cap,rate}
       })
      }
      function groundPage(d){
       const rows=gates(d),a=rows[0],end=rows.length-1;
       if(!a)return btn('tab:years','타임머신으로');
       if(!rows[ground])ground=end;
       const x=rows[ground],top=Math.max(1,...rows.flatMap(v=>[v.avg,v.cap]));
       const unit=Math.max(2,2*10**(Math.floor(Math.log10(top))-2)),max=Math.ceil(top/unit)*unit;
       const peak=rows.reduce((p,v,i)=>v.avg!=null&&(p<0||v.avg>=rows[p].avg)?i:p,-1);
       const val=(v,k)=>v==null?'—':k==='rate'?(v/10).toFixed(1)+'%':fmt(v)+'명';
       const metric=(k,title)=>{
        const t=x[k],diff=t!=null&&a[k]!=null?t-a[k]:null;
        const delta=diff==null?'비교 못 함':diff===0?'변화 없음':(diff>0?'+':'')+(k==='rate'?(diff/10).toFixed(1)+'%p':fmt(diff)+'명');
        return '<div class="wt-stat"><small>'+title+'</small><b>'+val(t,k)+'</b>첫 기록 '+val(a[k],k)+'　'+delta+'</div>'
       };
       const bars=rows.map((v,i)=>{
        const desc=esc(v.season+' · 평균 관중 '+val(v.avg)+' · 수용 인원 '+val(v.cap));
        const year=i%Math.ceil(rows.length/10)===0?esc(v.season.slice(0,4)):'';
        return '<button type="button" data-w="gate:'+i+'" aria-pressed="'+(i===ground)+'" tabindex="'+(i===ground?0:-1)+'" title="'+desc+'" aria-label="'+desc+'">'+
          [v.avg,v.cap].map(t=>'<i style="height:'+((t||0)/max*100)+'%">'+(t==null?'—':t===0?'0':'')+'</i>').join('')+'<small>'+year+'</small></button>'
       }).join('');
       const info=r=>esc([r.season,r.division,r.stadium].filter(Boolean).join(' · '));
       const facility=r=>[r.train,r.kids].map(v=>[1,2,3,4].includes(v)?v+'단계':'—').join(' / ');
       return '<section id="wtGround"><div class="wt-year"><h3>구장 일지</h3><small>'+rows.length+'개 시즌 · 기록일 순</small>'+
        '<select id="wtGatePick" aria-label="기록 시즌">'+rows.map((r,i)=>'<option value="'+i+'" '+(ground===i?'selected':'')+'>'+esc(r.season)+'</option>').join('')+'</select>'+
        btn('gate:0','처음')+btn('gate:'+end,'최근')+btn('tab:years','◀ 타임머신')+'</div>'+
        '<div class="ga-chart"><div><b>▮ 평균 관중</b>　<span>▮ 수용 인원</span>'+(peak<0?'':btn('gate:'+peak,'최고 평균 관중　'+rows[peak].season+' · '+val(rows[peak].avg,'avg')+' ↗'))+'</div>'+
        '<div class="ga-bars"><div class="ga-axis" aria-hidden="true"><span>'+fmt(max)+'</span><span>'+fmt(max/2)+'</span><span>0</span></div>'+bars+'</div></div>'+
        '<div aria-live="polite"><div class="wt-grid">'+metric('avg','평균 관중')+metric('cap','수용 인원')+metric('rate','수용 인원 대비 평균 관중')+'</div>'+
        '<div class="ga-table"><small>기록일</small><small>시즌 · 리그 · 구장</small><small>훈련장 / 아카데미</small>'+
        [a,x].map((r,i)=>'<span>'+(i?'선택':'최초')+'　'+day(r.date)+'</span><strong>'+info(r)+'</strong><span>'+facility(r)+'</span>').join('')+'</div></div>'+
        '<div class="wt-row"><small>'+(x.avg!=null&&x.cap&&x.avg>x.cap?'관중이 수용 인원보다 많아 비율을 생략했어요.':'시즌별 마지막 기록 · 미확인은 — · 막대는 0명부터')+'</small>'+
        (ground?btn('gateGlass','첫 기록과 겹쳐 보기 ▶','wt-on'):'')+'</div></section>'
      }
      function gatePost(){
       const pick=by('wtGatePick');
       if(!pick)return;
       pick.onchange=()=>selectGate(+pick.value,'#wtGatePick');
       const active=host.querySelector('.ga-bars [aria-pressed=true]');
       active.onkeydown=e=>{
        const i=({ArrowLeft:ground-1,ArrowRight:ground+1,Home:0,End:pick.length-1})[e.key];
        if(!Number.isInteger(i))return;
        e.preventDefault();selectGate(Math.min(pick.length-1,Math.max(0,i)))
       }
      }
      function selectGate(i,focus='.ga-bars [aria-pressed=true]'){
       ground=i;paint('ground');host.querySelector(focus)?.focus({preventScroll:true})
      }
      function timeline(d){
       compare=getYears(d);
       if(!compare.length&&yearLock)return '<h3>시즌 타임머신</h3><p>저장된 기록을 확인할 수 없어 원본을 유지했어요.</p>';
       if(!compare.length)return '<h3>시즌 타임머신</h3><p class="wt-tip">커리어와 구단, 시즌, 게임 날짜가 확인되면 이 기기에 시즌별 풍경을 기록해요.</p>';
       if(!pair.length||pair[0]===pair[1]||!compare[pair[0]]||!compare[pair[1]]){
        const start=Math.max(0,compare.findIndex(x=>!x.prior));
        pair=[start===compare.length-1?0:start,compare.length-1];
       }
       const a=compare[pair[0]],b=compare[pair[1]];
       const canSlide=a!==b&&!a.prior&&!b.prior;
       if(canSlide&&glassOn)return overlayYears(a,b);
       glassOn=false;
       const delta=(k,n)=>{if(int(a[k])==null||int(b[k])==null)return '';const x=b[k]-a[k];return n+' '+(x>0?'+':'')+fmt(x)};
       const change=[delta('avg','관중'),delta('points','승점'),delta('trophies','우승')].filter(Boolean).join('　·　');
       const guide=yearLock?'기록이 손상됐거나 다른 창에서 바뀌어 읽기만 가능해요.':replay?'이전 날짜를 열어 이후 기록은 숨겼어요. 비교 기록은 덮어쓰지 않아요.':compare.length===1&&b.prior?'지난 시즌의 통계를 확인했어요.':compare.length===1?'첫 풍경을 기록했어요. 다음 시즌을 만나면 두 장을 비교할 수 있어요.':'마지막으로 확인한 각 시즌의 풍경입니다. 선택한 오른쪽 시즌과 왼쪽 시즌의 차이를 표시해요.';
       const active=!yearLock&&!replay&&!b.prior&&!d.archive&&d.career;
       return '<div class="wt-district"><h3>시즌 타임머신</h3><small>'+esc(guide)+'</small>'+(gates(d).length>1?btn('gates','구장 일지','wt-on'):'')+(canSlide?btn('glass','겹쳐 보기 ◀▶'):'')+'</div>'+
       '<div class="wt-pair">'+(a===b?'':frame(a,0))+frame(b,1)+'</div>'+
       '<div class="wt-row"><strong>'+esc(a===b?'한 시즌 보기':change)+'</strong>'+(compare.length>1?btn('swap','앞뒤 바꾸기')+btn('resetpair','처음과 최근'):'')+'</div>'+
       (active?'<div class="wt-row wt-save"><input aria-label="이 시즌의 한 줄" placeholder="기억하고 싶은 순간을 남겨 보세요" maxlength="70" value="'+esc(b.caption||'')+'">'+btn('caption','이 시즌에 저장','wt-on')+'</div>':'')+
       '<p class="wt-tip">'+(saved?'각 시즌의 최근 모습만 남겨요. 이전 시즌에 시설 기록이 없으면 표의 수치만 보여요.':'기기 저장에 실패했어요. 현재 창에서만 볼 수 있어요.')+'</p>';
      }
      function makePrint(el,x){
       sky(el,x.map);
       const img=el.querySelector('img'),plate=x.park==='standard'?null:new Image();
       const render=()=>{
        if(!el.isConnected||!img.naturalWidth||plate&&!plate.naturalWidth||el.querySelector('canvas'))return;
        try{
         let town=venue(img,plate,x.park,int(x.ratio));
         if(/^#[0-9a-f]{6}$/i.test(x.col)){
            const stage=townStage7(x);
            const section=x.cap&&x.avg!=null?[60,80,95].filter(n=>x.avg*100>=x.cap*n).length:0;
            town=townLight(town,{...weather(game),map:x.map},x.park,x.col,false,{lv:x.lv,stage,section,cups:[],debut:[]},x.trophies||0)
           }
         el.appendChild(town)
        }catch(_){}
       };
       if(plate){plate.onload=render;plate.src='/pt-'+x.park+'.webp'}
       img.onload=render;render()
      }
      function timePost(){wireCut();
       host.querySelectorAll('[data-print]').forEach(el=>makePrint(el,compare[pair[+el.dataset.print]]));
       host.querySelectorAll('[data-year]').forEach(el=>el.onchange=()=>{
        const s=+el.dataset.year,idx=+el.value;
        if(idx===pair[1-s])pair[1-s]=pair[s];pair[s]=idx;paint('years')
       })
      }
      function chronAction(a){
       if(a==='gates'){
        const input=host.querySelector('.wt-save input');
        if(input&&input.value!==input.defaultValue){input.focus();input.setCustomValidity('작성한 한 줄을 저장하거나 원래대로 돌려주세요.');input.reportValidity();input.oninput=()=>input.setCustomValidity('');return}
        selectGate(-1);return
       }
       if(a.startsWith('gate:')){selectGate(+a.slice(5));return}
       if(a==='gateGlass'){
        const all=gates(game);
        compare=getYears(game);
        pair=[all[0],all[ground]].map(x=>compare.findIndex(c=>!c.prior&&c.season===x?.season));
        glassOn=pair[0]>=0&&pair[1]>=0;split=50;paint('years');by('wtHandle')?.focus({preventScroll:true});return
       }
       if(a==='glass'){glassOn=!glassOn;split=50;paint('years');by('wtHandle')?.focus({preventScroll:true});return}
       if(a.startsWith('reveal:')){updateCut(+a.slice(7));return}
       if(a==='swap'){pair.reverse();paint('years')}
       if(a==='resetpair'){pair=[];paint('years')}
       if(a==='caption'){
        const x=compare[pair[1]],r=decades.find(e=>e.season===x?.season);
        if(r&&!yearLock&&!replay&&!game.archive&&game.career){
         const caption=txt(host.querySelector('.wt-save input')?.value).slice(0,70);
         saveYears(decades.map(item=>item===r?{...item,caption}:item));paint('years')
        }
       }
       if(a.startsWith('zone:')&&page==='route'&&/^zone:[0-2]$/.test(a)){
         zone=+a.slice(5);routeDetail7=true;
         if(Math.floor(routeStop7/3)!==zone)routeStop7=zone*3;
         paint('route');hubFocus('zone:'+zone)
        }
      }
      // Read the existing season forecast and pledge verdict only on demand. No awards or writes to the host.
      function forecast(d){
       let capsule=null,goals=null;
       try{
        const c=Y.capsuleKept?.(d);
        if(c?.y===d.season&&c.picks?.club===d.club&&c.lockedAt&&(!dt(c.lockedAt)||dt(c.lockedAt)<=dt(d.gameDate)))capsule=c;
        if(Y.careerKey)goals=get(Y.careerKey(d,'pledge'),null);
       }catch(_){}
       const verdict=arr(goals?.hist).find(x=>x.club===d.club&&x.season===d.season&&!x.left&&int(x.of)>0);
       const cur=goals?.cur;
       return {pick:int(capsule?.picks?.rank)>0?int(capsule.picks.rank):null,hit:yes(d.seasonComplete)&&int(capsule?.result?.total)>0?fmt(capsule.result.hit)+' / '+fmt(capsule.result.total):'',
        pledge:yes(d.seasonComplete)&&verdict?fmt(verdict.got)+' / '+fmt(verdict.of)+' 달성':cur?.club===d.club&&cur.season===d.season&&arr(cur.list).length?arr(cur.list).length+'개 등록':''}
      }
      const boxKey=()=>'yagobi.pixel-town.post.v1.'+uid;
      const letters=d=>d.career?arr(get(boxKey(),[])).filter(x=>x.club===d.club&&bookDay(x.date)&&typeof x.season==='string'&&typeof x.body==='string').slice(-50):[];
      function canSend(d){
       return !!(d.career&&d.club&&d.season&&bookDay(d.gameDate)&&!busy&&!d.archive&&!yes(d.seasonComplete)&&!replay&&d.phase!=='review'&&!letters(d).some(x=>x.season===d.season||x.date>dt(d.gameDate)));
      }
      // gfx7 T10A. A bookmark lives in the scoped hub store, never in the letter or its backup.
      const markTypes={none:['없음',8],win:['우승',4],fans:['응원',5],player:['선수',2]};
      function bookmarkLine(d,kind){
       const word=s=>typeof s==='string'&&!/^(?:미수신|아직 없음|미정|—|-|N\/A)$/i.test(s.trim())?s.trim().replace(/\s+/g,' '):'';
       const current=x=>hubScope(x,d)&&(!x.date||bookDay(x.date)&&bookDay(x.date)<=bookDay(d.gameDate));
       if(kind==='win'){
        const wins=city.history(d).wins;
        return wins.length?'구단 통산 우승 기록 '+fmt(wins.length)+'회':''
       }
       if(kind==='fans'){
        const label=current(d.fans)&&word(d.fans.label);
        return label?'팬 분위기 · '+label:''
       }
       if(kind==='player'){
        let p=null;
        for(const v of arr(d.squad))if(current(v)&&word(v.name)&&scoreOk(v.goals)&&(!p||+v.goals>+p.goals))p=v;
        return p?word(p.name)+' · '+fmt(p.goals)+'골':''
       }
       return ''
      }
      function markPreview(kind,line){
       const [label,icon]=markTypes[kind];
       return sticker(icon)+'<div><small>'+(kind==='none'?'편지만 봉인':label+' 책갈피')+'</small><b>'+
        (kind==='none'?'오늘의 기억을 골라 보세요':esc(line||'아직 없음'))+'</b></div>'
      }
      function pickBookmark(kind){
       const panel=host?.querySelector('.hbm-options');
       if(!panel||!Object.hasOwn(markTypes,kind))return;
       for(const b of panel.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.w==='bookmark:'+kind));
       const preview=host.querySelector('.hbm-preview'),line=bookmarkLine(game,kind);
       preview.dataset.line=line;preview.innerHTML=markPreview(kind,line);
       host.querySelector('.wt-write [role=status]').textContent=kind!=='none'&&!line?'자료를 받지 못했어요. 다른 책갈피나 ‘없음’을 선택해 주세요.':'이 기기에만 보관해요. 봉인하면 수정할 수 없어요.'
      }
      function countLetter(){
       const input=host?.querySelector('#wtLetter');
       if(input)host.querySelector('.hbm-count').textContent=input.value.length+' / 240자'
      }
      function letterDesk(){
       const opts=Object.entries(markTypes).map(([k,[name]])=>'<button type="button" data-w="bookmark:'+k+'" aria-pressed="'+(k==='none')+'">'+name+'</button>').join('');
       return '<div class="hbm-desk"><section class="wt-write"><div class="hbm-top"><label for="wtLetter">시즌 마지막 날의 나에게</label><span class="hbm-count">0 / 240자</span></div>'+
        '<textarea id="wtLetter" maxlength="240" rows="4" placeholder="올해는 우리 유스가 처음 골을 넣는 순간을 놓치지 말자."></textarea>'+
        '<div class="wt-row"><span role="status">이 기기에만 보관해요. 봉인하면 수정할 수 없어요.</span>'+btn('seal','편지 봉인하기','wt-on')+'</div></section>'+
        '<section class="hbm-panel"><strong>편지에 끼울 책갈피</strong><div class="hbm-options" role="group" aria-label="책갈피 선택">'+opts+'</div>'+
        '<div class="hbm-preview" aria-live="polite" data-line="">'+markPreview('none','')+'</div><small>봉인할 때의 한 줄을 편지와 함께 열어요. 본문 글자 수에는 포함되지 않아요.</small></section></div>'
      }
      function readLetter(x,d,lines,marks){
       const now=x.season===d.season;
       const row=lines.find(v=>v.season===x.season&&int(v.played)>0&&int(v.pos)>0);
       const old=decades.find(v=>v.season===x.season&&v.date<=dt(d.gameDate)&&v.complete);
       const done=now?yes(d.seasonComplete):!!(row||old);
       const finalPos=now?(arr(d.table).find(t=>yes(t.mine))?.pos??d.status?.position):row?.pos??old?.pos;
       const result=done&&int(finalPos)>0?fmt(finalPos)+'위':'기록 대기';
       const rank=int(x.pick)>0?'예상 '+fmt(x.pick)+'위　→　':'';
       const mark=marks.find(m=>m.season===x.season&&m.date===x.date&&m.kind!=='none'&&Object.hasOwn(markTypes,m.kind)&&typeof m.line==='string'&&m.line);
       const inset=mark?'<aside class="hbm-saved">'+sticker(markTypes[mark.kind][1])+'<div><small>'+markTypes[mark.kind][0]+' 책갈피</small><b>'+(done?esc(mark.line):'편지와 함께 개봉')+'</b></div></aside>':'';
       return '<section class="wt-letter'+(done?' open':'')+'"><div class="wt-stamp" aria-hidden="true"><i></i></div><div><b>'+esc(x.season)+'　·　'+esc(day(x.date))+' 발송</b>'+
        (done?'<blockquote>'+esc(x.body)+'</blockquote><strong>'+esc(rank)+'최종 '+result+'</strong>':'<p>봉인 중　·　같은 구단의 시즌 결산이 확인되면 편지가 열려요.</p>')+'</div>'+inset+'</section>';
      }
      function postbox(d){
       const lines=previousLines(d),have=letters(d), rows=have.filter(x=>x.date<=dt(d.gameDate)).reverse();
       const fresh=canSend(d),v=forecast(d),marks=rows.length?hubRead('bookmarks'):[];
       const guide=!d.career||!d.club||!d.season||!dt(d.gameDate)?'커리어와 시즌, 게임 날짜 확인 대기':replay?'이전 날짜에는 이후의 편지를 숨겨요.':fresh?'이번 시즌이 끝날 때 읽을 편지를 한 통 남겨 보세요.':'시즌마다 한 통씩, 이 기기에 최근 50통을 보관해요.';
       return '<div class="wt-district"><h3>시즌 우체국</h3><small>'+esc(guide)+'</small></div>'+
        (!replay&&d.career?'<div class="wt-grid">'+stat('시즌 전 순위 예상',v.pick?fmt(v.pick)+'위':'저장된 예상 없음')+stat('타임캡슐 적중',v.hit||'결과 대기')+stat('감독 공약',v.pledge||'기록 대기')+'</div>':'')+
        (fresh?letterDesk():'')+
        rows.map(x=>readLetter(x,d,lines,marks)).join('')+(rows.length&&!fresh&&!replay?'<div class="hbm-empty hbm-next">'+sticker(8)+'<div><b>'+(rows.some(x=>x.season===String(d.season))?'이번 시즌 편지를 봉인했어요.':'지난 편지를 보관하고 있어요.')+'</b><p>시즌 결산이 확인되면 편지가 열리고, 다음 시즌에 새 편지를 한 통 더 남길 수 있어요. 보관 중인 편지 '+rows.length+'통.</p></div></div>':'')/* pt-post-v2 (Fable 20 S-1) */+(!rows.length&&!fresh?'<div class="hbm-empty">'+sticker(8)+'<div><b>아직 보관한 편지가 없어요.</b><p>시즌 진행 중에 나에게 편지를 남기면 결산 때 열어볼 수 있어요.</p></div></div>':'')+
        '<div class="wt-row">'+btn('tab:years','시즌 타임머신')+(!d.archive&&!replay?btn('go:pledge','감독 공약 보기 ▶'):'')+'</div>';
      }
      function seal(d){
       const input=host?.querySelector('#wtLetter'),status=host?.querySelector('.wt-write [role=status]');
       if(!input||!status||!canSend(d))return;
       const message=txt(input.value).slice(0,240);
       if(!message){status.textContent='편지 내용을 입력해 주세요.';input.focus();return}
       const season=String(d.season),date=bookDay(d.gameDate);let store=[];
       // Don't overwrite unreadable, externally replaced or out-of-scope originals.
       try{
        const raw=localStorage.getItem(boxKey());
        /* pt-post-v2 (Fable 20 S-2): append to the stored list itself; letters() filtering must not block a new letter */
        store=raw===null?[]:JSON.parse(raw);if(!Array.isArray(store))throw Error()
       }catch(_){status.textContent='기존 편지를 확인하지 못했어요. 내용을 복사해 두고 우체국을 다시 열어 주세요.';return}
       const kind=host.querySelector('.hbm-options [aria-pressed=true]')?.dataset.w.slice(9)||'none';
       let next=null;
       if(kind!=='none'){
        const line=bookmarkLine(d,kind);
        if(!line||line!==host.querySelector('.hbm-preview').dataset.line){
         pickBookmark(kind);
         if(line)status.textContent='책갈피 내용이 바뀌었어요. 확인 후 다시 봉인해 주세요.';
         return
        }
        next=[{date,season,kind,line},...hubRead('bookmarks')];
        const reason=hubLocked()||(next.some((x,i)=>i&&x.season===season)?'이 시즌의 책갈피가 이미 있어요.':'')||
         (next.length>hubLimits.bookmarks[0]||hubSize(next)>hubLimits.bookmarks[1]?'책갈피 보관 한도에 도달했어요.':'');
        if(reason){status.textContent=reason+' 편지만 봉인하려면 ‘없음’을 선택하세요.';return}
       }
       store.push({season,date,club:d.club,pick:forecast(d).pick,body:message});
       if(!put(boxKey(),store.slice(-50))){status.textContent='저장하지 못했어요. 내용을 복사해 두고 저장 공간을 확인해 주세요.';return}
       const error=next&&hubSave('bookmarks',next);
       paint('post');
       if(error){
        const notice=document.createElement('p');notice.setAttribute('role','status');
        notice.textContent='편지는 봉인했지만 책갈피를 저장하지 못했어요. '+error;
        host.querySelector('.wt-letter')?.before(notice)
       }
      }
  // Notes share a key across optional ink and town views, but never with a different career or club.
  function bookDay(value){
    if(typeof value!=='string'||!/^\d{4}-\d\d-\d\d(?:$|[T ])/.test(value))return '';
    const iso=value.slice(0,10),y=+iso.slice(0,4),m=+iso.slice(5,7),d=+iso.slice(8);
    if(y<1||m<1||m>12||d<1||d>31)return '';
    if(d<=28)return iso;
    const feb=y%4===0&&(y%100!==0||y%400===0)?29:28;
    const end=m===2?feb:([4,6,9,11].includes(m)?30:31);
    return d<=end?iso:''
  }
  // Same rules in both lazy modules. Never infer aliases or use a different club's log.
  const norm=v=>String(v??'').trim().toLowerCase().replace(/\s+/g,' ');
  const ref=x=>typeof x.matchId==='string'||Number.isSafeInteger(x.matchId)?String(x.matchId).trim():'';
  const sameSide=(a,b)=>typeof a.home!=='boolean'||typeof b.home!=='boolean'||a.home===b.home;
  const sameGame=(a,b)=>!!(sameSide(a,b)&&norm(a.opp)&&norm(a.opp)===norm(b.opp)&&
    ((ref(a)&&ref(b))?ref(a)===ref(b):norm(a.comp)&&norm(a.comp)===norm(b.comp))&&
    bookDay(a.date)&&bookDay(a.date)===bookDay(b.date));
  const scoreOk=v=>typeof v==='number'?Number.isSafeInteger(v)&&v>=0:typeof v==='string'&&/^\d{1,4}$/.test(v);
  const validScore=x=>scoreOk(x.gf)&&scoreOk(x.ga)&&x.res===(+x.gf>+x.ga?'W':+x.gf<+x.ga?'L':'D');
  const scoped=(x,d)=>!!(x&&(!x.club||x.club===d.club)&&(!x.career||x.career===d.career));
  const gameId=x=>JSON.stringify([bookDay(x.date),norm(x.opp),norm(x.comp)]);
  const safeNote=(x,d)=>scoped(x,d)&&typeof x.opp==='string'&&norm(x.opp)&&bookDay(x.date)&&bookDay(x.written)&&
    (x.matchId==null||!!ref(x)&&ref(x).length<=96)&&(x.comp==null||typeof x.comp==='string')&&(x.home==null||typeof x.home==='boolean')&&
    typeof x.note==='string'&&x.note.trim().length>0&&x.note.length<=180;
  function oneNote(x,notes){
    if(!x||x.uncertain)return;
    const candidates=notes.filter(n=>gameId(x)===gameId(n)||ref(x)&&ref(n)===ref(x));
    if(candidates.length===1&&sameGame(x,candidates[0]))return candidates[0]
  }
  function opponentBook(d){
    const text=x=>String(x??'').trim(), day=bookDay, id=gameId;
    const list=x=>Array.isArray(x)?x.filter(Boolean):[];
    const vault=clubVault(Y,d,'oppnotes'),key=vault.key;
    const today=day(d.gameDate), active=!!(today&&d.career&&d.club&&!d.archive);
    const valid=x=>scoped(x,d)&&day(x.date)&&typeof x.opp==='string'&&norm(x.opp)&&(x.home==null||typeof x.home==='boolean')&&(x.comp==null||typeof x.comp==='string');
    const future=today?list(d.next).filter(f=>valid(f)&&day(f.date)>=today).sort((a,b)=>day(a.date).localeCompare(day(b.date))):[];
    function load(k){
      try{const x=k===key?vault.get():Y.loadJson(k,[]);if(x===null)return [];return Array.isArray(x)?x:null}catch(_){return null}
    }
    const rows=active?load(key):null, values=list(rows).filter(x=>safeNote(x,d));
    const notes=values.filter(x=>day(x.written)<=today).sort((a,b)=>day(b.date).localeCompare(day(a.date)));
    const available=!!(rows&&rows.length===notes.length&&rows.length<=120&&new Set(notes.map(id)).size===notes.length);
    const match=x=>oneNote(x,notes);
    const canEdit=x=>available&&ref(x).length<=96&&!!(norm(x.comp)||ref(x))&&future.filter(z=>id(x)===id(z)).length===1&&
      !notes.some(n=>(id(x)===id(n)||ref(x)&&ref(n)===ref(x))&&!sameGame(x,n));
    const earlier=(n,x)=>norm(n.opp)===norm(x.opp)&&day(n.date)<day(x.date)&&day(n.date)<today;
    const lastNote=x=>notes.find(n=>earlier(n,x)&&match(n)===n);
    function past(){
      if(!active)return [];
      const data=new Map();
      const log=list(load('yagobi.matchlog.'+d.career)).filter(x=>x.club===d.club);
      // One observation may be in both feeds. Conflicting rows are not evidence of a result.
      for(const feed of [log,list(d.recent)]){
        const seen=new Set();
        for(const x of feed){
          if(!valid(x)||day(x.date)>today||!validScore(x))continue;
          const k=id(x),prior=data.get(k);
          if(prior===null)continue;
          if(prior&&(!sameSide(prior,x)||+prior.gf!==+x.gf||+prior.ga!==+x.ga||ref(prior)&&ref(x)&&ref(prior)!==ref(x))){data.set(k,null);continue}
          data.set(k,{...x,home:x.home??prior?.home,matchId:ref(x)||ref(prior||{}),uncertain:seen.has(k)||!!prior?.uncertain});
          seen.add(k)
        }
      }
      return [...data.values()].filter(Boolean).sort((a,b)=>day(b.date).localeCompare(day(a.date)));
    }
    const meetings=(x,results=past())=>results.filter(n=>earlier(n,x)).slice(0,5);
    function save(x,note){
      if(!canEdit(x)||!valid(x)||!text(note)||day(x.date)<today)return false;
      try{
        const live=load(key);
        if(!live||JSON.stringify(live)!==JSON.stringify(rows))return false;
        const one={opp:text(x.opp),date:day(x.date),comp:text(x.comp),season:text(d.season),home:x.home,written:today,note:text(note).slice(0,180)};
        if(ref(x))one.matchId=ref(x);
        const out=values.filter(n=>id(n)!==id(x)&&!(ref(x)&&ref(n)===ref(x)));
        out.push(one);vault.put(out.slice(-120));return true;
      }catch(_){return false}
    }
    return {notes,match,lastNote,future,past,save,available,canEdit,meetings,id};
  }
      // Only the notebook looks up prior encounters. Keep the user's draft while switching matches.
      let recallIndex=0,recallSeason='';
      function recall(d,focus,past){
       recallSeason='';
       if(!d.career||!d.club||d.archive||busy)return '';
       const games=routeBook.meetings(focus,past);
       if(!games[recallIndex])recallIndex=0;
       const g=games[recallIndex],exact=routeBook.match(g),other=exact?null:routeBook.lastNote(focus);
       if(!g&&!other)return '';
       const result=x=>({W:'승',D:'무',L:'패'})[x.res];
       const meta=x=>[day(x.date),x.comp||'대회 미확인',x.home===true?'홈':x.home===false?'원정':''].filter(Boolean).join(' · ');
       const score=x=>fmt(x.gf)+'–'+fmt(x.ga)+' '+result(x);
       const chips=games.map((x,i)=>'<button type="button" data-w="travelRecall:'+i+'" aria-label="'+esc(meta(x)+' '+score(x))+'" aria-pressed="'+(i===recallIndex)+'" data-r="'+x.res+'">'+esc(score(x))+'</button>').join('');
       if(g&&!g.uncertain){
        const stubs=collection(d).filter(t=>sameGame(g,t.match)&&validScore(t.match)&&+t.match.gf===+g.gf&&+t.match.ga===+g.ga);
        if(stubs.length===1)recallSeason=stubs[0].season
       }
       const extra=other?'<details class="wt-other"><summary>별도 메모 · '+esc(meta(other))+'</summary><p>'+esc(other.note)+'</p></details>':'';
       return '<section class="wt-recall" aria-label="감독의 기억"><div><b>감독의 기억</b>'+chips+'</div>'+
        (g?'<div aria-live="polite"><span>'+esc((recallIndex?'이전 맞대결':'최근 맞대결')+'　'+meta(g))+'</span>'+(recallSeason?btn('travelStub','입장권 보기 ▶'):'')+'</div>':'')+
        (exact?'<p>'+esc(exact.note)+'</p>':'')+extra+'</section>'
      }
      // All views of this notebook consume a single club's existing snapshots.
      let routeBook=null, chosenGame='', viewTrips='all',tripList=[],drafts=new Map(),tripSaved=false;
      function routeReset(){recallIndex=0;recallSeason='';routeBook=null;chosenGame='';viewTrips='all';tripList=[];drafts.clear();tripSaved=false}
      const scheduleKey=d=>JSON.stringify(arr(d?.next).map(x=>[x.date,x.opp,x.comp,x.home,x.matchId,x.club,x.career]));
      function keepDraft(){
       const input=host?.querySelector('#wtTravelMemo');
       if(input&&chosenGame&&!input.readOnly){
        const memo=routeBook.match(tripList.find(t=>routeBook.id(t)===chosenGame))?.note||'';
        const initial=drafts.get(chosenGame)?.initial??memo;
        if(input.value===initial)drafts.delete(chosenGame);
        else drafts.set(chosenGame,{initial,value:input.value})
       }
      }
      function drawTravel(d){
       routeBook=opponentBook(d);
       const past=routeBook.past(),staff=routeBook.future,places=['홈','원정','미정'];
       const h=x=>places[x.home===true?0:x.home===false?1:2];
       const history=viewTrips==='past';
       tripList=(history?past:viewTrips==='away'?staff.filter(f=>f.home===false):staff).slice(0,history?40:16);
       const focus=tripList.find(x=>routeBook.id(x)===chosenGame)||tripList[0];
       chosenGame=focus?routeBook.id(focus):'';
       const head='<div class="wt-district"><h3>원정 수첩</h3><small>'+esc(d.club)+'　·　지난 상대와 메모를 다시 만나는 곳</small></div>'+
         '<div class="wt-rail">'+[['all','다가오는 경기'],['away','원정만'],['past','지난 경기']].map(([key,l])=>btn('travelMode:'+key,l,key===viewTrips?'wt-on':'')).join('')+'</div>';
       if(!focus)return head+'<div class="wt-travel-blank"><b>확인되는 '+(history?'경기 기록이':viewTrips==='away'?'원정 일정이':'경기 일정이')+' 없어요.</b>'+btn('go:matches','전체 일정 보기 ▶')+'</div>';
       const listHTML=tripList.map((x,i)=>'<button type="button" data-w="travelGame:'+i+'" '+(x===focus?'class="wt-on" aria-current="true"':'')+'><small>'+esc(day(x.date))+'　'+h(x)+(routeBook.match(x)?'　✎':'')+'</small><b>'+esc(x.opp)+'</b></button>').join('');
       const current=routeBook.match(focus);
       const memory=recall(d,focus,past);
       const tag=history?'경기 기록':focus.home===true?'홈 경기':focus.home===false?'원정 티켓':'경기 일정';
       const editable=!history&&!replay&&routeBook.canEdit(focus);
       const write=editable?'<div class="wt-write"><label for="wtTravelMemo">이번 경기 메모</label><textarea id="wtTravelMemo" rows="2" maxlength="180" placeholder="다시 만날 때 기억하고 싶은 점은?">'+esc(drafts.get(chosenGame)?.value??current?.note)+'</textarea>'+
        '<div class="wt-row"><span role="status">'+(tripSaved?'저장했어요.':drafts.has(chosenGame)?'아직 저장하지 않은 메모예요.':'같은 기기의 상대별 수첩과 공유해요.')+'</span>'+btn('travelSave','메모 저장','wt-on')+'</div></div>':current?'<div class="wt-speech"><b>이날의 메모</b><p>'+esc(current.note)+'</p></div>':history?'<p>이 경기에 남긴 메모가 없어요.</p>':'<p>날짜, 일정 또는 메모를 확인할 수 없어 읽기만 가능해요.</p>';
       tripSaved=false;
       return head+'<div class="wt-trip"><div class="wt-trips">'+listHTML+'</div><article><div class="wt-ticket"><div><small>'+esc(day(focus.date))+'　·　'+esc(focus.comp||'대회 미확인')+'</small><strong>'+esc(focus.opp)+'</strong></div><b>'+tag+'<br>'+esc(history?fmt(focus.gf)+'–'+fmt(focus.ga):focus.round?focus.round+'R':day(focus.date).slice(5))+'</b></div>'+
         memory+
         write+'<div class="wt-row">'+btn('visit:1','◀ 중앙역')+(focus.home===false?btn('tab:question','질문 승차권 ›'):'')+btn('go:matches','경기 일정 ▶')+'</div></article></div>';
      }
      function travelAction(a){
       const [k,v]=a.split(':');
       if(!routeBook)return;
       if(k==='travelRecall'){
        recallIndex=Number(v);paint('travel');
        host.querySelector('.wt-recall [aria-pressed=true]')?.focus({preventScroll:true});return
       }
       if(k==='travelStub'&&recallSeason){
        resetTickets();ticketKey=recallSeason;paint('tickets');by('wtTicketChoice')?.focus({preventScroll:true});return
       }
       if(k==='travelSave'){
        const input=host.querySelector('#wtTravelMemo'),status=host.querySelector('.wt-write [role=status]');
        const focus=tripList.find(x=>routeBook.id(x)===chosenGame);
        if(!input||!status||!focus||replay||busy)return;
        if(!input.value.trim()){status.textContent='메모를 입력해 주세요.';input.focus();return}
        if(drafts.has(chosenGame)&&drafts.get(chosenGame).initial!==(routeBook.match(focus)?.note||'')){
         status.textContent='저장된 메모가 바뀌었어요. 초안을 복사한 뒤 새로고침해 주세요.';return
        }
        if(!opponentBook(game).future.some(n=>routeBook.id(n)===chosenGame&&sameGame(n,focus))||!routeBook.save(focus,input.value)){
         status.textContent='저장 실패. 내용과 일정을 확인하고 수첩을 다시 열어 주세요.';return
        }
        drafts.delete(chosenGame);tripSaved=true
       }else if(k==='travelMode'){recallIndex=0;viewTrips=v;chosenGame=''}
       else if(k==='travelGame'&&tripList[+v]){recallIndex=0;chosenGame=routeBook.id(tripList[+v])}
       paint('travel')
      }
      // Player story views use the public youth timeline. A matching name alone cannot join two careers.
      let lifeId='',lifeTab='dates',lifeFrom='youth';
      const milestoneLabels=[['joined','유스 입단',7],['firstTeam','1군 합류',3],['firstApp','1군 데뷔',6],['firstStart','첫 선발',4],['firstGoal','첫 골',0],['firstAssist','첫 도움',7],['hattrick','첫 해트트릭',0],['captain','첫 주장',6],['intDebut','대표팀 데뷔',5],['left','이적',3],['returned','구단 복귀',1]];
      function timelineOf(x,d){
       const rows=[];
       for(const [k,n,icon] of milestoneLabels){
        const t=dt(x[k]);if(!t||t>dt(d.gameDate))continue;
        const extra=k==='firstApp'&&int(x.debutAge)>0?' · '+fmt(x.debutAge)+'세':k==='left'&&x.leftTo?' · '+x.leftTo:'';
        rows.push({date:t,title:n+extra,icon,k})
       }
       for(const z of arr(x.teams)){
        const team={U18:'U18',U19:'U19',U21:'U21',U23:'U23',first:'1군',reserve:'리저브'}[z.T];
        if(!team||!dt(z.D)||dt(z.D)>dt(d.gameDate)||z.T==='first'&&dt(x.firstTeam)===dt(z.D))continue;
        rows.push({date:dt(z.D),title:team+' 합류',icon:4,k:'team'})
       }
       return rows.sort((a,b)=>a.date.localeCompare(b.date))
      }
      function playerPair(x,set){
       if(!x||!x.id)return null;
       const rows=set.filter(v=>v.id&&String(x.id)===String(v.id));
       return rows.length===1?rows[0]:null
      }
      function lifeOpen(i,via){
       const ref=album[i];if(!ref)return;
       lifeId=identify(ref);student=i;lifeTab='dates';lifeFrom=via;paint('life')
      }
      function storyAction(a){
       const [k,arg]=a.split(':');
       if(k==='life')lifeOpen(+arg,page);
       if(k==='lifeTab'&&['dates','stats','keepsake'].includes(arg)){lifeTab=arg;paint('life')}
       if(k==='lifeBack')paint(lifeFrom==='hero'?'hero':'youth');
       if(k==='lifePrev'||k==='lifeNext'){
        const index=album.findIndex(x=>identify(x)===lifeId);
        if(album.length)lifeOpen((index+(k==='lifeNext'?1:-1)+album.length)%album.length,'youth')
       }
       if(k==='lifeHero'){
        const legend=playerPair(album.find(x=>identify(x)===lifeId),panel);
        if(legend){reader=panel.indexOf(legend);paint('hero')}
       }
      }
      function storyPage(d){
       const x=album.find(v=>identify(v)===lifeId);
       if(!x)return '<p>현재 이 선수의 성장 기록을 확인할 수 없어요.</p>'+btn('tab:youth','유스 앨범');
       const legend=playerPair(x,panel),rows=timelineOf(x,d);
       const clubData=legend||x,award=legend?reach(legend):'';
       const first=rows.find(r=>r.k==='firstApp'),goal=rows.find(r=>r.k==='firstGoal'),start=rows.find(r=>r.k==='joined');
       const days=(a,b)=>a&&b&&a.date<=b.date?Math.round((Date.parse(b.date)-Date.parse(a.date))/86400000):null;
       const debut=days(start,first),scored=days(first,goal);
       const place=arr(x.teams).filter(v=>v.T&&dt(v.D)&&dt(v.D)<=dt(d.gameDate)).sort((a,b)=>dt(a.D).localeCompare(dt(b.D))).map(v=>v.T==='first'?'1군':v.T);
       const book=[['dates','성장 일지'],['stats','시즌 기록'],['keepsake','기념품']].map(([k,n])=>btn('lifeTab:'+k,n,k===lifeTab?'wt-on':'')).join('');
       const bar='<div class="wt-district"><h3>한 선수의 발자취</h3><small>'+esc(d.club)+'　·　'+esc(x.cohort||'기수 미확인')+'</small></div>';
       const annual=arr(legend?.list).filter(v=>/^\d{4}/.test(v.s||'')&&Number(String(v.s).slice(0,4))<=Number(String(d.season).slice(0,4))).sort((a,b)=>String(a.s).localeCompare(String(b.s)));
       let inner='';
       if(lifeTab==='dates'){
        const track=rows.map(z=>'<li><time>'+esc(day(z.date))+'</time><b>'+esc(z.title)+'</b></li>').join('');
        inner=(place.length?'<div class="wt-stops">'+place.map(t=>'<span>'+esc(t)+'</span>').join('')+'</div>':'')+
          (track?'<ol class="wt-steps">'+track+'</ol>':'<p class="wt-tip">날짜가 확인된 이정표가 아직 없어요.</p>')+
          (debut!=null||scored!=null?'<div class="wt-byline">'+esc([debut!=null?'입단 후 1군 데뷔까지 '+fmt(debut)+'일':'',scored!=null?scored===0?'데뷔전 득점':'데뷔 후 첫 골까지 '+fmt(scored)+'일':''].filter(Boolean).join('　·　'))+'</div>':'')
       }else if(lifeTab==='stats'){
        inner='<div class="wt-grid">'+stat('구단 출전',showCount(clubData.apps,'경기'))+stat('득점',showCount(clubData.goals,'골'))+stat('도움',showCount(clubData.assists,'도움'))+'</div>';
        if(annual.length){
         const max=Math.max(1,...annual.map(v=>int(v.a)||0));
         inner+='<div class="wt-season-list"><div><b>시즌</b><span>출전</span><span>득점</span><span>도움</span></div>'+
          annual.map(v=>'<div><b>'+esc(v.s)+'</b><span><i style="width:'+Math.min(100,Math.max(0,Math.round(100*(int(v.a)||0)/max)))+'%"></i>'+fmt(v.a)+'</span><span>'+fmt(v.g)+'</span><span>'+fmt(v.x)+'</span></div>').join('')+'</div><p class="wt-tip">이 선수의 최다 출전 시즌을 기준으로 막대 길이를 표시해요.</p>'
        }else inner+='<p class="wt-tip">같은 선수 ID로 확인되는 시즌별 기록이 아직 없어요. 유스 기록에서 확인한 수치만 표시해요.</p>'
       }else{
        const items=[['firstApp','데뷔 유니폼',6],['firstGoal','첫 골 기념구',7],['captain','주장 완장',9],['intDebut','대표팀 데뷔',5]].map(([k,n,i])=>({n,i,r:rows.find(v=>v.k===k)})).filter(o=>o.r).map(o=>[o.n,o.i,day(o.r.date)]);
        if(award)items.push([award,award==='동상'?2:6,showCount(legend.apps,'경기')+' · '+showCount(legend.goals,'골')]);
        inner=items.length?'<div class="wt-shelf">'+items.map(([n,i,t])=>'<section>'+(i===9?'<div class="wt-armband" aria-hidden="true"><span>C</span></div>':sticker(i))+'<b>'+esc(n)+'</b><small>'+esc(t)+'</small></section>').join('')+'</div>':'<p class="wt-tip">1군 데뷔처럼 확인되는 순간부터 이곳에 기념품이 모여요.</p>';
        if(legend)inner+='<div class="wt-row">'+btn('lifeHero','명예의 거리에서 보기 ▶')+'</div>'
       }
       return bar+'<div class="wt-biography"><aside>'+cardPerson(x,album.indexOf(x),true)+'<strong>'+esc(award||'성장 기록')+'</strong><small>'+esc(rows.length+'개의 이정표')+'</small></aside><article><div class="wt-rail">'+book+'</div>'+inner+'</article></div>'+
        '<div class="wt-row">'+btn('lifeBack','◀ 목록으로')+(album.length>1?btn('lifePrev','이전 선수')+btn('lifeNext','다음 선수 ▶'):'')+'</div>'
      }
      // The annual is assembled on demand. Only a user-approved, small summary is kept.
      let yearPage=0,yearSeason='',yearSaved='',bookDraft=null,featuredMatch='';
      function annualStop(){yearPage=0;yearSeason=yearSaved=featuredMatch='';bookDraft=null}
      const archiveKey=()=>'yagobi.pixel-town.annual.v1.'+uid;
      function published(d){
       return d.career?arr(get(archiveKey(),[])).filter(x=>x.club===d.club&&x.season&&dt(x.date)&&typeof x.season==='string'&&Object.hasOwn(city.maps,x.map)&&[1,2,3,4].includes(x.lv)&&['large','standard','small'].includes(x.park)).slice(-50):[];
      }
      function yearMatches(d){
       const date=dt(d.gameDate),after=dt(d.clubJoined);
       const seen=new Map(), id=x=>dt(x.date)+'|'+txt(x.opp).toLowerCase();
       function push(x){
        if(!x||!dt(x.date)||dt(x.date)>date||dt(x.date)<after||!txt(x.opp)||!/^[WLD]$/.test(x.res)||x.friendly||Y.isFriendlyComp?.(x.comp||'')||
         ![x.gf,x.ga].every(q=>int(q)!=null&&int(q)>=0))return;
        seen.set(id(x),{date:dt(x.date),opp:txt(x.opp).slice(0,84),comp:txt(x.comp).slice(0,75),home:x.home,res:x.res,gf:int(x.gf),ga:int(x.ga)})
       }
       const history=d.career?arr(get('yagobi.matchlog.'+d.career,[])):[];
       for(const f of history)if(f.season===d.season&&f.club===d.club)push(f);
       for(const f of arr(d.fixtures))if((!f.season||f.season===d.season)&&(!f.club||f.club===d.club)){
        push({date:f.d,opp:f.o,gf:f.gf,ga:f.ga,comp:f.c,home:f.h,res:f.r,friendly:f.friendly})
       }
       const items=[...seen.values()].sort((a,b)=>b.date.localeCompare(a.date));
       const best=items.filter(x=>x.res==='W').sort((a,b)=>(b.gf-b.ga)-(a.gf-a.ga)||b.gf-a.gf)[0];
       return {items,best:best||items[0]||null}
      }
      function yearRoster(d){
       const season=txt(d.season);
       const list=[];
       for(const x of arr(d.legends)){
        if(x.club&&x.club!==d.club)continue;
        const ln=arr(x.list).filter(z=>z.s===season);
        if(ln.length!==1||!x.name||int(ln[0].a)<=0)continue;
        const row=ln[0];
        list.push({name:txt(x.name).slice(0,64),a:int(row.a),g:int(row.g),x:int(row.x)})
       }
       return list.sort((a,b)=>(b.g??-1)-(a.g??-1)||(b.x??-1)-(a.x??-1)||b.a-a.a).slice(0,3)
      }
      function makeAnnual(d,existing){
       /* pt-annual-v1 (PC 6.0.32 H5): the row for today only exists after a map draw on that exact date; use this season's latest row, record one if missing */
       const pickRow=()=>decades.filter(v=>v.season===String(d.season)&&v.date<=dt(d.gameDate)).at(-1);
       if(!pickRow()&&!replay&&!d.archive){try{record(d,city.value||city.model(d))}catch(_){}}
       const x=pickRow();
       if(!x||!d.career||!dt(d.gameDate)||replay||d.archive)return null;
       const {items,best}=yearMatches(d),id=g=>g&&JSON.stringify([g.date,g.opp]);
       const m=existing?.match;
       if(m&&dt(m.date)&&dt(m.date)<=dt(d.gameDate)&&dt(m.date)>=dt(d.clubJoined)&&txt(m.opp)&&/^[WDL]$/.test(m.res)&&[m.gf,m.ga].every(v=>int(v)!=null&&int(v)>=0)&&!items.some(g=>id(g)===id(m)))items.push(m);
       const pick=items.find(g=>id(g)===featuredMatch)||items.find(g=>id(g)===id(m))||best;
       const full=city.value||city.model(d);
       const cups=full.wins.filter(w=>w.season===d.season).map(w=>txt(w.name).slice(0,72)).slice(0,12);
       const rookies=getStudents(d).filter(z=>z.debut===d.season&&dt(z.firstApp)&&dt(z.firstApp)<=dt(d.gameDate)).map(z=>({name:txt(z.name).slice(0,60),date:dt(z.firstApp)})).sort((a,b)=>a.date.localeCompare(b.date));
       return {entry:{...x,match:pick,roster:yearRoster(d),cups,rookies:rookies.slice(0,4),count:rookies.length},items}
      }
      function showAnnual(d){
       const savedRows=published(d),rows=savedRows.filter(x=>x.date<=dt(d.gameDate)).reverse();
       const now=makeAnnual(d,rows.find(x=>x.season===d.season));
       const locked=savedRows.some(x=>x.date>dt(d.gameDate));
       const all=now?[now.entry,...rows.filter(x=>x.season!==d.season)]:rows;
       bookDraft=null;
       if(!all.length)return '<h3>구단 연감</h3><p class="wt-tip">커리어와 구단, 시즌, 게임 날짜를 확인하면 연감을 만들 수 있어요. 홈 지도에 한 번 들어가 주세요.</p>';
       const x=all.find(z=>z.season===yearSeason)||all[0];
       yearSeason=x.season;
       const active=!!(now&&x===now.entry&&!locked);
       const prev=savedRows.find(z=>z.season===yearSeason);
       bookDraft={x,active,choices:now?.items||[],stamp:JSON.stringify(savedRows)};
       const list=all.map(z=>'<option value="'+esc(z.season)+'" '+(x===z?'selected':'')+'>'+esc(z.season)+(now&&z===now.entry?' · 현재':' · 보관')+'</option>').join('');
       const print=(!yearPage&&hubCover.face(x))||'<div class="wt-print" id="wtAnnualCover"><img src="/pt-'+city.maps[x.map][1]+'.webp" alt="'+esc(label(x.map))+'"><b>'+esc(label(x.map))+'　'+village4(x)+'</b>'+landmarks(x)+road8strip(x)+'</div>';
       const chapters=['표지','한 경기','선수들','기념실'];
       const top='<div class="wt-year"><h3>구단 연감</h3>'+btn('ticket:open','입장권 수첩 ▶')+'<select id="wtAnnualList"  aria-label="연감 시즌 선택">'+list+'</select></div>';
       const row='<div class="wt-chapters">'+chapters.map((s,i)=>btn('annualPage:'+i,'0'+(i+1)+'　'+s,i===yearPage?'wt-on':'')).join('')+'</div>';
       let bodyHTML='';
       if(!yearPage){
        bodyHTML='<article class="wt-cover">'+print+'<div class="wt-cover-text"><small>'+esc(x.division||'')+'</small><h4>'+esc(x.season)+'</h4><b>'+esc(x.club)+'</b>'+
          (int(x.pos)>0||int(x.points)!=null?'<em>'+esc((x.complete?'최종 ':'기록 당시 ')+[int(x.pos)>0?fmt(x.pos)+'위':'',int(x.points)!=null?fmt(x.points)+'점':''].filter(Boolean).join(' · '))+'</em>':'')+
          '<small>'+esc([x.stadium,int(x.avg)!=null?'평균 관중 '+fmt(x.avg)+'명':''].filter(Boolean).join(' · '))+'</small></div></article>'
       }else if(yearPage===1){
        const g=x.match;
        const options=active?bookDraft.choices.map((z,i)=>'<option value="'+i+'" '+(g===z?'selected':'')+'>'+esc(day(z.date)+'　'+z.opp+'　'+z.gf+'–'+z.ga)+'</option>').join(''):'';
        bodyHTML=g?'<article class="wt-highlight"><small>'+esc([day(g.date),g.comp,g.home===true?'홈':g.home===false?'원정':''].filter(Boolean).join('　·　'))+'</small><div><b>'+esc(d.club)+'</b><strong>'+fmt(g.gf)+'–'+fmt(g.ga)+'</strong><b>'+esc(g.opp)+'</b></div><p>'+(g.res==='W'?'승리':g.res==='L'?'패배':'무승부')+'</p></article>'+
          (active?'<div class="wt-choice"><label for="wtMatchList">기억하고 싶은 경기</label><select id="wtMatchList">'+options+'</select></div>':''):'<div class="wt-year-empty">기록된 공식 경기 결과가 아직 없어요.</div>'
       }else if(yearPage===2){
        const players=arr(x.roster).slice(0,3);
        bodyHTML='<section class="wt-stars"><h4>시즌을 빛낸 선수들</h4>'+
          (players.length?players.map((p,i)=>'<div><strong>0'+(i+1)+'</strong><b>'+esc(p.name)+'</b><span>'+fmt(p.a)+'경기</span><span>'+fmt(p.g)+'골</span><span>'+fmt(p.x)+'도움</span></div>').join(''):'<p>시즌별 선수 기록을 기다리고 있어요.</p>')+
          '<small>야고비의 구단 통산 명단에 있는 선수 중 이번 시즌 득점·도움·출전 순으로 최대 3명을 골랐어요.</small></section>';
       }else{
        const cups=arr(x.cups).slice(0,12),young=arr(x.rookies).slice(0,4);
        bodyHTML='<section class="wt-honour"><div>'+sticker(cups.length?4:8)+'<b>우승 기록</b>'+(cups.length?cups.map(n=>'<span>'+esc(n)+'</span>').join(''):'<span>확인된 우승 기록 없음</span>')+'</div><div>'+sticker(7)+'<b>유스 1군 데뷔'+(int(x.count)>0?' · '+fmt(x.count)+'명':'')+'</b>'+(young.length?young.map(z=>'<span>'+esc(z.name)+'　'+esc(day(z.date))+'</span>').join(''):'<span>이 시즌에 확인된 데뷔 기록 없음</span>')+'</div></section>'
       }
       const saveLabel=prev?'현재 내용으로 갱신':'이 시즌 보관';
       return top+row+'<div class="wt-annual">'+bodyHTML+(x.caption?'<p class="wt-hand">'+esc(x.caption)+'</p>':'')+'</div>'+
        '<div class="wt-row">'+btn('annualBack','◀ 앞장')+btn('annualNext','다음 장 ▶')+'<strong id="wtAnnualStatus" role="status">'+esc(yearSaved||(active?(prev?'마지막 보관 '+day(prev.date):'아직 보관 전'):'보관일 '+day(x.date)))+'</strong>'+(active?btn('annualSave',saveLabel,'wt-on'):'')+'</div>'+
        '<p class="wt-tip">'+(active?'보관하면 이 기기에 구단별 최대 50시즌을 남겨요. 대표 경기는 승리 중 점수 차가 가장 큰 경기로 시작하고 직접 바꿀 수 있어요.':(locked?'이전 날짜를 열어 이후의 연감은 숨기고 보관을 잠갔어요.':'지난 시즌 연감은 보관 당시의 모습으로 표시해요.'))+'</p>';
      }
      function annualPost(){
       if(!bookDraft)return;
       const img=by('wtAnnualCover');
       if(img)makePrint(img,bookDraft.x);
       if(by('wtAnnualList'))by('wtAnnualList').onchange=e=>{yearSeason=e.target.value;yearPage=0;featuredMatch=yearSaved='';paint('annual')};
       if(by('wtMatchList'))by('wtMatchList').onchange=e=>{
        const f=bookDraft.choices[+e.target.value];if(!f)return;
        featuredMatch=JSON.stringify([f.date,f.opp]);yearSaved='경기를 골랐어요. 보관하면 다음 시즌에도 남아요.';paint('annual')
       }
      }
      function annualAction(a){
       if(!bookDraft)return;
       yearSaved='';
       if(a==='annualNext')yearPage=(yearPage+1)%4;
       else if(a==='annualBack')yearPage=(yearPage+3)%4;
       else if(a.startsWith('annualPage:'))yearPage=+a.split(':')[1];
       else if(a==='annualSave'&&bookDraft.active&&!replay&&!game.archive&&!busy){
        const rows=published(game),x=bookDraft.x;
        if(x.date!==dt(game.gameDate)||x.club!==game.club||x.season!==game.season||JSON.stringify(rows)!==bookDraft.stamp){
         by('wtAnnualStatus').textContent='정보가 바뀌었어요. 연감을 다시 열어 주세요.';return
        }
        const fresh=rows.filter(v=>v.season!==x.season).concat(x).slice(-50);
        if(!put(archiveKey(),fresh)){by('wtAnnualStatus').textContent='저장 공간을 확인해 주세요.';return}
        ticketDay='';ticketFlash=null;yearSaved='이 기기에 보관했어요.'
       }
       paint('annual')
      }
            // A ticket is a view of the saved annual, not a second copy of the match.
      let ticketKey='',ticketFilter='all',ticketBack=false,ticketQuery='';
      function resetTickets(){ticketQuery='';ticketFilter='all';ticketBack=false;ticketKey=''}
      const ticketFilters={all:'전체',home:'홈',away:'원정'};
      const ticketSide=m=>m.home===true?'home':m.home===false?'away':'';
      function collection(d){
       const today=bookDay(d.gameDate);
       if(!today||!d.club||!d.career||busy)return [];
       return published(d).filter(x=>{
        const m=x.match;
        return scoped(x,d)&&bookDay(x.date)&&bookDay(x.date)<=today&&scoped(m,d)&&bookDay(m.date)&&bookDay(m.date)<=bookDay(x.date)&&txt(m.opp)&&/^[WLD]$/.test(m.res)&&[m.gf,m.ga].every(scoreOk)
       }).sort((a,b)=>b.match.date.localeCompare(a.match.date))
      }
      // Compare calendar days in the save, with no local timezone conversion.
      function validDay(s){
       const iso=dt(s);
       if(!iso)return '';
       const check=new Date(iso+'T00:00:00Z');
       return Number.isFinite(check.getTime())&&check.toISOString().slice(0,10)===iso?iso:''
      }
      function onThisDay(d,all){
       const today=validDay(d.gameDate);
       if(!today||busy||d.archive)return [];
       return all.filter(x=>{
        const then=validDay(x.match.date);
        return then&&then<today&&then.slice(5)===today.slice(5)
       })
      }
      // Read at most once per club and date for the square. Never look up a future result.
      let ticketDay='',ticketFlash=null;
      function flashback(d){
       const t=dt(d.gameDate),k=JSON.stringify([uid,t,d.archive]);
       if(!t||!d.career||d.archive||busy)return null;
       if(k!==ticketDay){
        ticketDay=k;ticketFlash=null;
        const dayTickets=onThisDay(d,collection(d)),x=dayTickets[0];
        if(x)ticketFlash={n:(+t.slice(0,4)-Number(x.match.date.slice(0,4)))+'년 전 오늘',v:x.match.opp+'전 · '+(dayTickets.length>1?'입장권 '+dayTickets.length+'장':'기념 입장권'),k:'ticket:anniversary',icon:5,season:x.season}
       }
       return ticketFlash
      }
      const clubNotes=()=>arr(clubVault(Y,game,'oppnotes').get());
      function ticketMemo(d,m,notes=clubNotes()){
       const today=bookDay(d.gameDate);
       if(!today||!d.career||!d.club||d.archive)return '';
       return oneNote(m,notes.filter(n=>safeNote(n,d)&&bookDay(n.written)<=today))?.note||''
      }
      function tickets(d){
       takeCare();
       const full=collection(d),days=onThisDay(d,full);
       if(ticketFilter==='today'&&!days.length)resetTickets();
       const special=ticketFilter==='today';
       // Only look at this club's published tickets, on explicit search.
       const fold=v=>txt(v).normalize('NFKC').toLowerCase();
       const terms=fold(ticketQuery).split(/\s+/).filter(Boolean);
       const notes=terms.length?clubNotes():null;
       const all=!notes?full:full.filter(x=>{
        const m=x.match, fields=[x.season,dt(m.date),m.opp,m.comp,x.caption,ticketMemo(d,m,notes)].map(fold);
        return terms.every(t=>fields.some(f=>f.includes(t)))
       });
       const filters=days.length?{...ticketFilters,today:'그날의 경기'}:ticketFilters;
       const subset=k=>k==='all'?all:k==='today'?all.filter(x=>days.includes(x)):all.filter(x=>ticketSide(x.match)===k);
       const tabs=Object.entries(filters).map(([k,v])=>btn('ticket:'+k,v+'　'+subset(k).length,ticketFilter===k?'wt-on':'')).join('');
       const today=dt(d.gameDate);
       const desc=special?(+today.slice(5,7))+'월 '+(+today.slice(8,10))+'일에 열린 역대 경기':'구단 연감에서 고른 공식 경기';
       const find=full.length?'<form id="wtFind" role="search" autocomplete="off"><input id="wtQuery" maxlength="60" spellcheck="false" aria-label="시즌, 상대, 대회, 시즌 한 줄 또는 경기 메모 검색" placeholder="시즌 · 상대 · 대회 · 메모" value="'+esc(ticketQuery)+'"><button type="submit">찾기</button>'+(ticketQuery?btn('ticket:clear','지우기'):'')+'</form>':'';
       const head='<div class="wt-district wt-index"><h3>입장권 수첩</h3><small>'+esc(desc)+'</small>'+find+'</div><div class="wt-row wt-filters">'+tabs+btn('tab:annual','구단 연감 ▶')+'</div>';
       const rows=subset(ticketFilter);
       if(!rows.length&&ticketQuery)return head+'<div class="wt-blank-stub" role="status">'+sticker(5)+'<h4>일치하는 입장권이 없어요.</h4><p>'+(all.length?'다른 분류에 '+all.length+'장이 있어요. 전체를 눌러 확인하세요.':'다른 검색어를 쓰거나 지우기를 눌러 보세요.')+'</p></div>';
       if(!rows.length)return head+'<div class="wt-blank-stub">'+sticker(5)+'<h4>'+(all.length?'이 조건의 입장권이 없어요.':'아직 모은 입장권이 없어요.')+'</h4><p>구단 연감의 ‘한 경기’에서 경기 결과를 고르고 그 시즌을 보관하세요.</p></div>';
       const index=Math.max(0,rows.findIndex(x=>x.season===ticketKey)),x=rows[index],m=x.match;
       ticketKey=x.season;
       const seats=ticketFilters[ticketSide(m)]||'장소 미확인';
       const date=dt(m.date);
       const ink=/^#[0-9A-Fa-f]{6}$/.test(x.col)?x.col:'#743646';
       const outcome=m.res==='W'?'승리':m.res==='L'?'패배':'무승부';
       const age=special?(+today.slice(0,4)-Number(date.slice(0,4)))+'년 전 오늘':'';
       const ageHint=age?age+'　·　'+nameDate(date):'';
       function nameDate(s){return s.slice(0,4)+'년 '+Number(s.slice(5,7))+'월 '+Number(s.slice(8,10))+'일'}
       const name=x=>esc(txt(x).slice(0,110));
       const mark=sticker(m.res==='W'?5:7);
       const memo=ticketBack?ticketMemo(d,m,notes||undefined):'';
       const front='<div class="wt-tfront"><div class="wt-tphoto"></div><div class="wt-tcopy"><small>'+name(m.comp||'공식전')+'　/　'+esc(seats)+'</small>'+
        '<h4>'+name(x.club)+'</h4><b>'+fmt(m.gf)+' – '+fmt(m.ga)+'</b><h4>'+name(m.opp)+'</h4></div></div>';
       const back=ticketBack?'<div class="wt-tback"><h4>'+name(m.opp)+'전　·　'+esc(day(date))+'</h4>'+
        (memo?'<strong>경기 메모</strong><p>'+esc(memo)+'</p>':'')+
        (x.caption?'<strong>시즌 한 줄</strong><p>'+esc(x.caption)+'</p>':'')+
        (!memo&&!x.caption?'<p>이 경기에 연결된 메모와 시즌 한 줄이 없어요.</p>':'')+'</div>':'';
       const stub='<div class="wt-tstub"><strong>'+esc(x.season)+'</strong>'+mark+'<span>'+outcome+'</span><b>'+esc(day(date))+'</b><i></i><small>PIXEL TOWN</small></div>';
       const options=rows.map(r=>'<option value="'+esc(r.season)+'" '+(r===x?'selected':'')+'>'+esc(r.season)+'　'+name(r.match.opp)+'</option>').join('');
       return head+'<div class="wt-ticket" style="--ticket-color:'+ink+'">'+(ticketBack?back:front)+stub+'</div>'+
       '<div class="wt-row wt-browse">'+(rows.length>1?btn('ticket:prev','◀'):'')+'<select id="wtTicketChoice" aria-label="보관한 입장권">'+options+'</select>'+(rows.length>1?btn('ticket:next','▶'):'')+
        '<small>'+(index+1)+' / '+rows.length+'</small>'+btn('ticket:flip',ticketBack?'앞면 보기':'뒤집어 보기','wt-on')+btn('ticket:year','이 시즌 연감')+'</div>'+
        '<p class="wt-tip" aria-live="polite">'+(special?esc(ageHint)+'　·　'+name(m.opp)+'전':'한 시즌에 한 장씩 모아요. 연감의 대표 경기를 바꿔 저장하면 해당 입장권도 바뀌어요.')+'</p>'
      }
      function wireTickets(){
       const form=by('wtFind');
       if(form)form.onsubmit=e=>{
        e.preventDefault();
        const q=by('wtQuery');
        if(!q||busy)return;
        ticketQuery=txt(q.value).slice(0,60);
        ticketKey='';ticketBack=false;paint('tickets');
        by('wtQuery')?.focus({preventScroll:true})
       };
       const list=by('wtTicketChoice');
       for(const [k,label] of [['prev','이전 입장권'],['next','다음 입장권']]){
        const b=host.querySelector('[data-w="ticket:'+k+'"]');
        if(b){b.setAttribute('aria-label',label);b.title=label}
       }
       if(list)list.onchange=()=>{ticketKey=list.value;ticketBack=false;paint('tickets')}
      }
      function ticketAct(k){
       const choice=by('wtTicketChoice');
       if(k==='year'&&choice){
        yearSaved=featuredMatch='';yearPage=1;yearSeason=choice.value;paint('annual');return
       }
       if(k==='flip')ticketBack=!ticketBack;
       else{
        ticketBack=false;
        if(k==='clear'){ticketQuery='';ticketKey=''}
        else if(k==='anniversary'||k==='today'){ticketFilter='today';ticketKey=flashback(game)?.season||''}
        else if(k==='open'){resetTickets()}
        else if(Object.hasOwn(ticketFilters,k)){ticketFilter=k;ticketKey=''}
        else if(choice&&(k==='next'||k==='prev')){
         const n=choice.options.length;ticketKey=choice.options[(choice.selectedIndex+(k==='next'?1:-1)+n)%n].value
        }
       }
       paint('tickets');
       if(k==='clear')by('wtQuery')?.focus({preventScroll:true});
       if(k==='next'||k==='prev'||k==='flip')host?.querySelector('[data-w="ticket:'+k+'"]')?.focus({preventScroll:true})
      }

      // Portable device-local records. No file, network, FM or clipboard reads.
      const locker=(()=>{
       const format='yagobi.pixel-town.records/1';
       const kinds=['years','annual','post','notes'];
       const names=['마을 풍경','구단 연감','시즌 편지','경기 메모'];
       const limit=k=>k==='notes'?120:50;
       const current=d=>!!(d?.career&&d.club&&dt(d.gameDate)&&!d.archive&&!busy&&!replay);
       let plan=null;
       function reset(){plan=null}
       const keys=()=>[chronKey,archiveKey(),boxKey(),clubVault(Y,game,'oppnotes').key];
       const base=()=>({format,club:game.club,career:game.career,date:dt(game.gameDate)});
       const want=test=>{if(!test)throw Error('invalid')};
       const object=x=>!!x&&typeof x==='object'&&!Array.isArray(x);
       function text(x,n=180){want(typeof x==='string'&&x.length<=n);return x}
       function num(x){if(x==null)return null;want(Number.isInteger(x)&&x>=0&&x<=1e9);return x}
       function date(x){
        want(typeof x==='string'&&dt(x)===x&&x.length===10&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x);
        return x
       }
       const bool=x=>x===true?true:x===false?false:null;
       const arrMax=(v,n)=>{want(Array.isArray(v)&&v.length<=n);return v};
       const validStep=(n)=>{want(n==null||[1,2,3,4].includes(n));return n??null};
       function cleanRecord(x,k,at){
        want(object(x));
        const season=text(x.season,64),when=date(x.date);
        if(k==='notes'){
         const written=date(x.written);
         want(written<=at&&txt(x.opp)&&txt(x.note));
         return {date:when,opp:text(x.opp),comp:text(x.comp??''),home:bool(x.home),season,written,note:text(x.note,180),...(ref(x)?{matchId:text(ref(x),96)}:{})}
        }
        want(x.club===game.club&&when<=at&&season.length>0);
        const out={season,date:when,club:game.club};
        if(k==='post'){want(txt(x.body));return {...out,pick:num(x.pick),body:text(x.body,240)}}
        want(Object.hasOwn(city.maps,x.map)&&typeof x.map==='string'&&['small','standard','large'].includes(x.park)&&[1,2,3,4].includes(x.lv));
        const row={...out,division:text(x.division??''),map:x.map,lv:x.lv,park:x.park,stadium:text(x.stadium??''),train:validStep(x.train),kids:validStep(x.kids),complete:x.complete===true};
        for(const field of ['avg','cap','ratio','stars','trophies','pos'])row[field]=num(x[field]);
        row.points=x.points!=null&&Number.isInteger(x.points)&&x.points<0&&x.points>=-1e5?x.points:num(x.points);
        if(x.caption)row.caption=text(x.caption,70);
        row.col=typeof x.col==='string'&&/^#[a-f0-9]{6}$/i.test(x.col)?x.col:'';
        if(k==='annual'){
         const m=x.match;
         if(m){
          want(object(m)&&date(m.date)<=when&&/^[WLD]$/.test(m.res)&&typeof m.res==='string'&&txt(m.opp)&&num(m.gf)!=null&&num(m.ga)!=null);
          row.match={date:m.date,opp:text(m.opp),comp:text(m.comp??''),home:bool(m.home),res:m.res,gf:num(m.gf),ga:num(m.ga)}
         }else row.match=null;
         row.roster=arrMax(x.roster||[],3).map(p=>({name:text(p.name),a:num(p.a),g:num(p.g),x:num(p.x)}));
         row.cups=arrMax(x.cups||[],12).map(c=>text(c));
         row.rookies=arrMax(x.rookies||[],4).map(z=>{want(date(z.date)<=when);return {name:text(z.name),date:z.date}});
         row.count=num(x.count)??row.rookies.length
        }
        return row
       }
       function snapshot(){
        want(current(game));
        const raw=keys().map((k,i)=>i===3?clubVault(Y,game,'oppnotes').raw():localStorage.getItem(k));
        const data=base(),existing=[];
        for(const [i,k] of kinds.entries()){
         const values=arrMax(raw[i]==null?[]:JSON.parse(raw[i]),limit(k));
         existing.push(values);
         data[k]=values.map(x=>cleanRecord(x,k,data.date))
        }
        return {raw,existing,data}
       }
       function identifyRow(x,k){
        return k==='notes'?JSON.stringify([x.date,txt(x.opp).toLowerCase().replace(/\s+/g,' '),txt(x.comp).toLowerCase().replace(/\s+/g,' ')]):x.season
       }
       function previewFile(input){
        want(input.length<=1000000);
        const from=JSON.parse(input);want(object(from)&&from.format===format);
        if(from.club!==game.club||from.career!==game.career)throw Error('club');
        if(date(from.date)>dt(game.gameDate))throw Error('future');
        const state=snapshot(),changes=[],items=[];
        for(const [i,k] of kinds.entries()){
         const known=state.existing[i].slice(),map=new Map(known.map((x,j)=>[identifyRow(x,k),j]));
         const incoming=arrMax(from[k],limit(k)).map(x=>cleanRecord(x,k,from.date));
         incoming.sort((a,b)=>(b.written||b.date).localeCompare(a.written||a.date));
         let kept=0,added=0,skipped=0,filled=0;
         for(const x of incoming){
          const id=identifyRow(x,k);
          if(map.has(id)){
           const j=map.get(id),v=known[j];
           if(k==='years'&&x.caption&&!v.caption){known[j]={...v,caption:x.caption};filled++}
           else kept++;
           continue
          }
          if(known.length>=limit(k)){skipped++;continue}
          map.set(id,known.length);known.push(x);added++
         }
         if(added||filled){
          known.sort((a,b)=>(a.written||a.date).localeCompare(b.written||b.date));
          changes.push({i,value:JSON.stringify(known)})
         }
         items.push({name:names[i],added,kept,skipped,filled})
        }
        return {raw:state.raw,identity:uid,when:dt(game.gameDate),input,changes,items}
       }
       function commit(){
        const active=plan;plan=null;
        if(!current(game)||!active||active.identity!==uid||active.when!==dt(game.gameDate)||active.input!==by('wtImport').value)throw Error('changed');
        const names=keys();
        const v=clubVault(Y,game,'oppnotes');
        const readAt=i=>i===3?v.raw():localStorage.getItem(names[i]);
        const same=i=>readAt(i)===active.raw[i];
        if(!names.every((_,i)=>same(i)))throw Error('changed');
        const updated=[];
        try{
         for(const change of active.changes){
          if(!same(change.i))throw Error('changed');
          if(change.i===3)v.put(JSON.parse(change.value));else localStorage.setItem(names[change.i],change.value);
          updated.push(change)
         }
        }catch(e){
         let partial=false;
         for(const {i,value} of updated.reverse())try{
          if(readAt(i)!==value){partial=true;continue}
          if(i===3)v.put(JSON.parse(active.raw[i]||"[]"));else if(active.raw[i]==null)localStorage.removeItem(names[i]);else localStorage.setItem(names[i],active.raw[i])
         }catch(_){partial=true}
         throw Error(partial?'partial':e.message==='changed'?'changed':'storage')
        }
        chronLoad(game);pair=[];lastRecord='';stamp='';ticketFlash=null;ticketDay='';annualStop();resetTickets();
        if(body.dataset.pt==='map')prepare(game);
        return active.items.reduce((n,x)=>n+x.added+x.filled,0)
       }
       function render(){
        reset();
        const head='<div class="wt-district"><h3>기록 보관소</h3><small>'+esc(game.club)+'　·　'+esc(day(game.gameDate))+'</small></div>';
        if(!current(game))return head+'<p class="wt-tip">최근 게임 날짜의 홈에서 커리어와 구단이 확인되면 열 수 있어요.</p>';
        let data;
        try{data=snapshot().data}catch(_){return head+'<p class="wt-tip">기록에 더 나중 날짜가 있거나 저장 내용을 읽지 못했어요. 기기의 기록을 그대로 뒀어요.</p>'}
        return head+'<section class="wt-locker">'+kinds.map((k,i)=>'<div>'+sticker([1,4,6,5][i])+'<span>'+names[i]+'<b>'+data[k].length+' / '+limit(k)+'</b></span></div>').join('')+'</section>'+
          '<div class="wt-row">'+btn('lock:export','백업 만들기','wt-on')+btn('lock:import','백업 가져오기')+btn('tab:check','연동 점검')+'</div>'+
          '<div id="wtTransfer"></div><div id="wtStatus" role="status" aria-live="polite"></div>'+
          '<p class="wt-tip">이 기기에 보관한 기록만 옮겨요. 백업에는 구단과 커리어 정보, 메모, 봉인한 편지 원문이 포함됩니다. 개인 보관용으로만 사용하세요. FM 세이브와 그래픽은 포함되지 않아요.</p>'
       }
       function act(k){
        const area=by('wtTransfer'),status=by('wtStatus');
        if(!area||!status||!current(game))return;
        status.textContent='';
        try{
         if(k==='export'||k==='import')area.classList.remove('wt-preview');
         if(k==='export'){
          reset();const data=JSON.stringify(snapshot().data);
          area.innerHTML='<label for="wtExport">아래 내용을 복사해 개인 문서에 보관하세요.</label><textarea id="wtExport" readonly spellcheck="false"></textarea>'+btn('lock:copy','전체 복사');
          by('wtExport').value=data
         }else if(k==='copy'){
          const box=by('wtExport');box.focus();box.select();
          let copied=false;try{copied=!!document.execCommand('copy')}catch(_){}
          status.textContent=copied?'복사했어요. 개인 문서에 붙여넣고 저장하세요.':'전체를 선택했어요. Ctrl+C로 복사하세요.'
         }else if(k==='edit'){
          reset();area.classList.remove('wt-preview');by('wtReview').replaceChildren();by('wtImport').focus()
         }else if(k==='import'){
          reset();
          area.innerHTML='<label for="wtImport">같은 커리어와 구단의 백업 내용을 붙여넣으세요.</label><textarea id="wtImport" maxlength="1000000" spellcheck="false"></textarea>'+
           btn('lock:review','가져올 기록 확인')+'<div id="wtReview"></div>';
          const input=by('wtImport');input.focus();
          input.oninput=()=>{reset();by('wtReview').replaceChildren();status.textContent=''}
         }else if(k==='review'){
          const target=by('wtReview');reset();target.replaceChildren();
          plan=previewFile(by('wtImport').value);
          area.classList.add('wt-preview');
          target.innerHTML='<div class="wt-row"><strong>복원 전 확인</strong>'+btn('lock:edit','붙여넣은 내용 수정')+'</div>'+plan.items.map(x=>line(x.name,'추가 '+x.added+' · 기존 유지 '+x.kept+(x.filled?' · 빈 한 줄 채우기 '+x.filled:'')+(x.skipped?' · 한도 초과 '+x.skipped:''))).join('')+
           (plan.changes.length?'<p class="wt-tip">기존 기록은 유지하고 빈자리만 채웁니다. 한도를 넘는 기록은 건너뜁니다.</p>'+btn('lock:apply','확인한 기록만 추가','wt-on'):'<p>추가할 기록이 없어요.</p>');
          target.scrollIntoView({block:'nearest'})
         }else if(k==='apply'){
          const n=commit();paint('locker');by('wtStatus').textContent=fmt(n)+'건을 추가했어요.'
         }
        }catch(e){
         reset();area.classList.remove('wt-preview');by('wtReview')?.replaceChildren();
         const message={club:'현재 구단과 커리어에 맞는 백업을 선택해 주세요.',future:'현재 게임 날짜보다 나중에 만든 백업이에요.',changed:'기록이 달라졌어요. 가져올 기록을 다시 확인하세요.',storage:'저장 공간을 확인하세요. 추가한 기록은 되돌렸어요.',partial:'일부 저장을 되돌리지 못했어요. 다시 열어 기기 기록을 확인하세요.'};
         status.textContent=Object.hasOwn(message,e.message)?message[e.message]:'기록 형식과 날짜를 확인해 주세요. 저장된 기록은 바뀌지 않았어요.'
        }
       }
       return {render,act,reset}
      })();
      const zones=['역전 거리','경기장 거리','강변 거리'];
      // T02A. Only the selected stop and the street view live in this dialog.
      let routeStop7=1,routeDetail7=false;
      function routePick7(i){
       const stop=host.querySelector('[data-w="r7:pick:'+i+'"]');
       if(!stop)return;
       host.querySelector('.hr7-stop[aria-pressed="true"]')?.setAttribute('aria-pressed','false');
       routeStop7=i;stop.setAttribute('aria-pressed','true');
       const panel=host.querySelector('.hr7-call');
       panel.innerHTML=routeCall7(i,stop.querySelector('small').textContent);
       stop.focus()
      }
      function routeKeys7(e){
       if(e.ctrlKey||e.altKey||e.metaKey||e.shiftKey||!e.target.matches('.hr7-stop'))return false;
       const i=Number(e.target.dataset.w.slice(8)),col=i%3;
       const n=({ArrowLeft:i-col+(col+2)%3,ArrowRight:i-col+(col+1)%3,ArrowUp:(i+6)%9,ArrowDown:(i+3)%9,Enter:i})[e.key];
       if(!Number.isInteger(n))return false;
       e.preventDefault();
       if(e.repeat&&e.key==='Enter'||hubPaused(S.data||game))return true;
       if(n!==routeStop7)routePick7(n);else e.target.focus();
       if(e.key==='Enter')host.querySelector('.hr7-call button')?.click();
       return true
      }
      function routeAct7(a){
       if(page!=='route')return;
       if(a==='r7:map'){
        routeDetail7=false;paint('route');hubFocus('r7:pick:'+routeStop7)
       }else if(/^r7:pick:[0-8]$/.test(a))routePick7(+a.slice(8))
      }
      function routeCall7(i,hint){
       const [place,who]=roomsData[i];
       return district(i)+'<div role="status"><b>'+zones[Math.floor(i/3)]+'　›　'+place+'</b><span>'+who+'　·　'+esc(hint)+'</span></div>'+
        btn('visit:'+i,place+' 방문 ▶','wt-on')
      }
      function routeOverview7(d){
       const hints=hubHints(d);
       return '<div class="hub-heading hr7-head"><h3>'+esc(label(city.value?.map))+' 노선도</h3>'+
        '<small>정류장을 골라 방문하세요. 거리 이름을 누르면 광장 지름길이 열려요.</small>'+
        btn('tab:tour','한 바퀴 산책 ▶','hub-green')+'</div>'+
        '<div class="hr7-map">'+zones.map((z,j)=>
         '<section role="group" aria-label="'+z+'" style="--ry7:'+(j*49.5+.5)+'%">'+
         '<button type="button" class="hr7-line" data-w="zone:'+j+'"><b>0'+(j+1)+'</b>'+z+'<small>거리 보기 ›</small></button>'+
          [0,1,2].map(c=>{
           const i=j*3+c,n=roomsData[i][0],hint=esc(hints[i]);
           return '<button type="button" data-w="r7:pick:'+i+'" class="hr7-stop" aria-pressed="'+(routeStop7===i)+'" title="'+n+' · '+hint+'" aria-keyshortcuts="Enter" style="--rx7:'+c*50+'%">'+
            '<i aria-hidden="true"></i><span><b>'+n+'</b><small>'+hint+'</small></span></button>'
          }).join('')+'</section>').join('')+'</div>'+
        '<div class="hr7-call">'+routeCall7(routeStop7,hints[routeStop7])+'</div>'
      }
      function routes(d){
       if(!streetProbe){const a=streetProbe=new Image();a.onerror=()=>{if(root&&streetProbe===a)fail()};a.src='/pt-streets.webp'}
       if(!routeDetail7)return routeOverview7(d);
       const k=zone,l=city.value?.lv||1;
       const extra=[['광장 안내소','events'],['선수 기념관','hero'],['유스 기념관','youth'],['도시 사진관','years']];
       return '<div class="wt-district"><h3>'+esc(label(city.value?.map))+' 노선도</h3><small>'+village4(city.value)+'　·　방문할 거리를 고르세요.</small>'+btn('r7:map','◀ 거리별 노선도','hr7-back')+'</div>'+
       '<div class="wt-rail">'+zones.map((z,i)=>btn('zone:'+i,'0'+(i+1)+'　'+z,i===zone?'wt-on':'')).join('')+'</div>'+
       '<div class="wt-view" style="--street:'+k*50+'%">'+[0,1,2].map(i=>btn('visit:'+(k*3+i),roomsData[k*3+i][0]+' ▶')).join('')+'</div>'+
       '<div class="wt-row">'+btn('zone:'+(k+2)%3,'◀ 이전 거리')+'<strong>'+zones[k]+'</strong>'+btn('zone:'+(k+1)%3,'다음 거리 ▶')+'</div>'+
       '<div class="wt-row wt-growth"><strong>광장 지름길</strong>'+extra.slice(0,l).map(([n,t])=>btn('tab:'+t,n)).join('')+'</div>'+
       '<p class="wt-tip">마을 단계가 오를 때마다 광장에 지름길이 생겨요. 모든 기록은 위 메뉴에서도 볼 수 있어요.</p>';
      }

      // gfx8 · use the game calendar, never a selected season, clock or weather effect.
      function fairReady8(d,id){
       const today=bookDay(d?.gameDate);
       if(!today||!d.career||!d.club||d.archive)return false;
       const month=+today.slice(5,7);
       if(id==='springfair')return month>=3&&month<=5;
       if(id==='summerfair')return month>=6&&month<=8;
       if(id==='harvest')return month>=9&&month<=11;
       if(id==='sleigh')return month===12||month<=2;
       const past=x=>!x||/^\d{4}(?:$|[ /–-])/.test(x)&&(x===d.season||older({season:x},d));
       const name=x=>typeof x==='string'&&x.trim()&&!/^(?:미수신|아직 없음|미정|—|-|N\/A)$/i.test(x.trim());
       const source=x=>scoped(x,d)&&!x.guess&&!x.uncertain&&
        (x.clubId==null||d.clubId==null||String(x.clubId)===String(d.clubId))&&
        (!x.date||bookDay(x.date)&&bookDay(x.date)<=today);
       if(id==='firstteam'){
        const y=d.youth;if(!source(y))return false;
        const debut=(p,parent=p)=>source(p)&&source(parent)&&name(p.name||parent.name)&&
         bookDay(p.firstApp)&&bookDay(p.firstApp)<=today&&past(p.debut)&&past(p.cohort)&&past(parent.cohort);
        return arr(y.alumni).some(p=>debut(p))||
          arr(y.cohorts).some(c=>source(c)&&past(c.season)&&arr(c.members).some(p=>debut(p)))||
          arr(y.players).some(p=>(p.track||p.cohort)&&debut(p.track||p,p))
       }
       if(id!=='rise'&&id!=='champions')return false;
       const clubRow=x=>source(x)&&x.club===d.club&&x.season&&past(x.season);
       if(id==='champions'&&arr(d.trophyRooms).some(r=>source(r)&&arr(r.shelves).some(h=>
         source(h)&&name(h.name)&&arr(h.wins).some(clubRow))))return true;
       const match=id==='rise'?/^(?:(?:자동|플레이오프|리그)\s*)?승격(?:\s*(?:확정|성공))?$|^(?:(?:automatic|play[ -]?off)\s+)?(?:promoted|promotion)$/i:
         /^(?:리그\s*우승|우승|champions?|league champions?)$/i;
       return [d.careerSeasons,d.seasonLines].some(rows=>arr(rows).some(x=>clubRow(x)&&match.test(txt(x.outcome))))
      }
      function hudInfo9(d,x,match){
       const today=bookDay(d.gameDate),date=bookDay(x?.date);
       const opp=!match&&hubScope(x,d)&&!x.guess&&!x.uncertain&&!x.predicted&&!x.projected&&!yes(x.cancelled)&&!yes(x.postponed)&&(!date||!today||date>=today)&&hubOpp(x);
       const home=!!(opp&&today&&date&&yes(x.home)&&!yes(x.neutral)&&!yes(x.neutralVenue)&&fixtureArt({gameDate:date,next:[x]})!=='final');
       const form=today&&!match&&!Y.matchOn?.()?hubPub.recentForm(d,today).reverse().map(r=>r.res).join(''):'';
       return {opp,home,date,form}
      }
      function awayBoard(d,x){
       const today=bookDay(d.gameDate),date=bookDay(x?.date);
       return !!(!d.archive&&today&&date&&date>=today&&hubScope(x,d)&&hubOpp(x)&&x.home===false&&
        !yes(x.neutral)&&!yes(x.neutralVenue)&&fixtureArt({gameDate:date,next:[x]})!=='final')
      }
      // deco10 · inscriptions are derived from this club's public snapshot only.
      // A blank plaque is also a valid decoration. Never substitute the local chronicle.
      function inscription10(d,id){
        const today=bookDay(d?.gameDate);
        if(!today||!d.club||!d.career||!d.season||d.archive||d.preview||S.noClub||S.offline||S.fails)return '';
        const valid=x=>scoped(x,d)&&!x.archive&&!x.preview&&!x.guess&&!x.uncertain&&!x.predicted&&!x.projected&&
          x.confirmed!==false&&x.confirmed!==0&&x.confirmed!=='false'&&
          ['clubId','clubID','clubUid','teamId','teamUid'].every(k=>x[k]==null||String(x[k])===String(d[k]));
        if(id==='rail10'){
          let date='',name='';
          for(const x of arr(d.next)){
            if(!valid(x)||x.home!==false||yes(x.cancelled)||yes(x.canceled)||yes(x.postponed)||yes(x.done)||yes(x.live)||x.res)continue;
            const at=bookDay(x.date);
            if(!at||at<today||date&&at>date||!hubScope(x,d)||yes(x.neutral)||yes(x.neutralVenue))continue;
            const opp=hubOpp(x);
            if(fixtureArt({gameDate:at,next:[x]})==='final')continue;
            const confirmed=opp&&norm(opp)!==norm(d.club)&&!/^(?:unknown|tbd|tba|n\/a|없음|미확정|상대 미정|[?–·\s-]+)$/i.test(opp)&&
              !/[\x00-\x1f<>\u202a-\u202e\u2066-\u2069]/.test(opp)&&opp.length<=100?opp:'';
            name=at===date&&name!==confirmed?'':confirmed;date=at
          }
          return name
        }
        if(id!=='stone10')return '';
        let latest=0,label='';
        const accept=(season,pos,played)=>{
          const year=+String(season).slice(0,4);
          if(!['number','string'].includes(typeof pos)||!['number','string'].includes(typeof season))return;
          if(!/^\d{4}(?:[ /–-]\d{2,4})?$/.test(season)||year<1801||year>+today.slice(0,4)||year<latest||
             !/^[1-9]\d{0,2}$/.test(pos)||played!=null&&!/^[1-9]\d*$/.test(played))return;
          const text=season+' · '+pos+'위';
          label=latest===year&&label!==text?'':text;latest=year
        };
        for(const row of [...arr(d.careerSeasons),...arr(d.seasonLines)]){
          if(!valid(row)||row.club!==d.club||[row.complete,row.seasonComplete].some(v=>v===false||v===0||v==='false')||row.date&&(!bookDay(row.date)||bookDay(row.date)>today))continue;
          if(row.season===d.season?yes(d.seasonComplete):!yes(row.current)&&older(row,d))
            accept(row.season,row.pos??row.position,row.played)
        }
        if(yes(d.seasonComplete)){
          const mine=arr(d.table).find(x=>yes(x.mine)&&valid(x)&&hubScope(x,d));
          for(const row of [mine,d.status])if(valid(row)&&hubScope(row,d)&&(!row.date||bookDay(row.date)&&bookDay(row.date)<=today))accept(d.season,row.pos??row.position,row.played)
        }
        return label
      }
      function coinCheck127(){
       if(!game||!bookDay(game.gameDate)||game.archive||replay||busy||host||root?.hasAttribute('data-scenery')||by('ptCities')?.open)
         return '현재 마을에서만 살 수 있어요.';
       if(settings.season!=='auto')return '계절을 날짜에 맞춤으로 바꿔 주세요.';
       return ''
      }
      return {autoLight127:()=>settings.hour==='auto',coinCheck127,fairReady8,awayBoard,hudInfo9,inscription10,coinYears:getYears,coinLandmarks:landmarks,stopFest,markup,open,sync,scene,stop,thumb,sky,festival,weather13:()=>({...weather(game),move:settings.move})};
    })();

    let streetKey='',styleKey='',quality='auto';
    const village=townArt13(()=>({...(city.value||{}),...world.weather13(),name:city.maps[city.value?.map]?.[0]||'구단 도시'}),k=>{
      if(k==='scene')city.open(by('ycenter'));else if(k==='fest')world.festival();
      else world.open(k==='weather'?'climate':k,by('ycenter'))
    });
    const centre=townClub(Y,village);
    function street(d,visible){
      const box=by('yhighstreet'),button=by('ycenter');
      centre.sync(d,!visible);
      if(!visible||centre.playing(d)){
        if(!button.hidden)button.hidden=true;
        if(journey){journey.stop();journey=null}
        if(box.firstChild||streetKey){box.replaceChildren();streetKey=''}
        return
      }
      if(button.hidden)button.hidden=false;
      if(centre.active()){if(streetKey){box.replaceChildren();streetKey=''}return}
      const view=season127.light(world.weather13()),today=String(d.gameDate).slice(0,10),key=centre.identity(d)+today;
      if(styleKey!==key){quality=centre.load(d).p.quality;styleKey=key}
      const day=!!d.next?.[0]?.opp&&!!today&&d.next[0].date?.slice?.(0,10)===today;
      const mood=season127.mood(),win=mood==='win'&&!!by('wtParade'),home=yes(d.next?.[0]?.home);
      const away=day&&d.next[0].home===false,paint=root.style.getPropertyValue('--shirt');
      const route=away?(fixtureArt(d)==='final'||!by('ptBus').hidden?'parked':'coach'):win&&!day?'parade':'';
      const red9=root.dataset.home9==='red',to9=day?(world.awayBoard(d,d.next[0])?'train':world.hudInfo9(d,d.next[0],false).home?'gate':''):'';
      const sig=[key,view.move,quality,day,home,red9,to9,view.map,view.s,view.hour,view.effect,win,route,paint,motionPref.matches,mood,season127.decor().days].join('|');
      root.toggleAttribute('data-fixture',day);root.toggleAttribute('data-restrained',quality==='lite'||view.move==='off');
      if(streetKey===sig)return;streetKey=sig;box.replaceChildren();
      promenade(box,{...view,match:day&&home,route,paint,win,mood,red9,to9,days:season127.decor().days},quality)
    }

    function menu(show) {
      if(show) {
        // 지도와 방에서는 공통 상단이 숨겨진다. 그 버튼의 현재 표시와 동작을 그대로 쓴다.
        for(const id of ['v6Next','yqBell','yfBtn']){
          const src=by(id), dest=by('ptMenu').querySelector('[data-shortcut="'+id+'"]');
          dest.hidden=!src||src.hidden;
          if(!dest.hidden)dest.textContent=id==='yqBell'?'할 일 '+by('v6Tasks').textContent:id==='yfBtn'?'찾기  Ctrl+K':src.textContent;
        }
      }
      by('ptMenu').hidden=!show;
      by('ptMenuButton').setAttribute('aria-expanded',String(show));
      if(show){quiet11.hide();Array.from(by('ptMenu').querySelectorAll('button')).find(b=>b.getClientRects().length)?.focus()}
    }
    function onOutside(e){
      if(!root)return;
      quiet11.outside(e.target);
      if(!by('ptMenu').hidden&&!e.target.closest('#ptMenu,#ptMenuButton'))menu(false)
    }
    // A temporary, local view. Keep the native window buttons and the drag strip.
    let sceneryOwner6='';
    function scenery6(enable,focus=true){
      if(!root)return;
      const data=S.data;
      if(enable&&(!data||body.dataset.pt!=='map'||Y.matchOn?.()||yes(data.liveMatch?.match?.live)&&!yes(data.liveMatch?.match?.done)))return;
      menu(false);
      sceneryOwner6=enable?townScope(data):'';
      root.toggleAttribute('data-scenery',enable);quiet11.hide();
      const places=root.querySelector('.pt-places');
      if(places)places.inert=enable;
      if(focus)by(enable?'ptReturn6':'ptMenuButton')?.focus({preventScroll:true})
    }
    function onKey(e){
      if(root&&e.key==='Escape'&&quiet11.escape()){e.preventDefault();e.stopPropagation();return}
      if(root&&e.key==='Escape'&&root.hasAttribute('data-scenery')){scenery6(false);e.preventDefault();e.stopPropagation();return}
      if(root&&e.key==='Escape'&&!by('ptMenu').hidden){menu(false);by('ptMenuButton').focus();e.stopPropagation();}
    }
    function click(e){
      if(quiet11.click(e))return;
      const t=e.target.closest('[data-pt]'), key=t&&t.dataset.pt;
      if(key==='menu'){menu(by('ptMenu').hidden);return;}
      menu(false);
      if(key==='shortcut'){e.stopPropagation();by(t.dataset.shortcut)?.click();return;}
      if(!key)return;
      if(key==='review'){
        const target=Array.from(document.querySelectorAll('#rsubs button[data-rv]')).find(b=>b.dataset.rv===t.dataset.page);
        if(target)target.click();draw();return;
      }
      if(key==='scenery6'){scenery6(!root.hasAttribute('data-scenery'));return}
      if(key==='mini-shop'){coins.open('M',t);return}
      if(key==='coins'){coins.open('A',by('ptMenuButton'));return}
      if(key==='city'||key==='honours'){city.open(t.closest('#ptMenu')?by('ptMenuButton'):t,key==='honours');return;}
      if(key==='centre'){centre.open('town',()=>{styleKey=streetKey='';draw()});return}
      if(key==='press'){stand.open();return;}
      if(key==='endfest'){world.stopFest();draw();return}
      if(key==='world'){world.open(t.dataset.to||'check',t);return;}
      if(key==='tools'){overview=true;go('now');draw();return;}
      if(key==='face-style'){places.configure(by('ptMenuButton'));return;}
      if(key==='facepack'){if(Y.openFacePack)Y.openFacePack();else by('notiBtn').click();return;}
      if(key==='theme'){if(Y.thQuick)Y.thQuick(by('ptMenuButton'));return;}   // th-quick-v1 (#307)
      if(key==='report'){if(Y.openReport)Y.openReport(by('ptMenuButton'));return;}   // fb-pt-v1 (#307 '오류신고가 화면에 바로'): the top bar (and its 🐞) is hidden in the town
      if(key==='settings'){by('notiBtn').click();return;}
      if(key==='sound'||key==='refresh'||key==='help'){const b=by(key==='refresh'?key:key+'Btn');if(b)b.click();return;}
      if(key==='restore'){
        let prev='claude-classic';
        try{const v=localStorage.getItem('yagobi.uiskin.prev');if(v&&v!=='pixel-town'&&/^[a-z][a-z0-9-]{1,19}$/.test(v))prev=v;}catch(_){}
        Y.uiSkin(prev);return;
      }
      if(key==='win'){by('winBtns').querySelector('[data-win="'+t.dataset.kind+'"]')?.click();return;}
      overview=false;
      if(key==='training-site')go('training');
      else if(key==='intake')go('youth');
      else if(key==='office')go('office');
      else if(key==='hall')go(t.dataset.to);
      else if(key==='game'||key==='today')go(key==='today'?'now':'game');
      else if(houses.includes(key))openRoom(key);
      else if(key==='schedule')go('matches');
      else if(key==='venue')go(first[houses.indexOf(roomNow)]||'now');
      draw();
      window.scrollTo(0,0);
      const content=document.querySelector('.layout>.content');if(content)content.scrollTop=0;
    }
    function fit(){
      if(!root)return;
      const zoom=parseFloat(getComputedStyle(body).zoom)||1;
      root.style.setProperty('--u9',Math.min(window.innerWidth/1280,window.innerHeight/720)/zoom+'px');
      root.style.setProperty('--pt-vh', Math.floor(window.innerHeight/zoom)+'px');
      root.style.setProperty('--ui',Math.max(12,Math.min(38,window.innerWidth*.0175/zoom,window.innerHeight*.028/zoom))+'px');
      root.classList.toggle('pt-narrow',window.innerWidth/zoom<1130);
      root.classList.toggle('pt-tight',window.innerWidth/zoom<880);
    }
    const doors={
      'squad@now':['선수단','라커룸','선수 수첩','squad@list','전술 보드','tactic'],
      scout:['이적시장','스카우트 사무실','이적 시장','market','거래 장부','desk@ledger'],
      lobby:['기록실','구단 박물관','트로피룸','trophy','시즌 결산','@report'],
      story:['클럽하우스','서포터스 펍','응원석','fans','카드 가게','cards']
    };
    function enter(key){
      const data=doors[key],panel=by('ptHall');
      if(!data||panel.dataset.room===key)return;
      panel.dataset.room=key;
      set('ptLocation',data[0]);set('ptBuilding',data[1]);
      panel.querySelectorAll('button').forEach((b,i)=>{b.textContent=data[2+i*2];b.dataset.to=data[3+i*2]});
    }
    // pt-quiet11 · doors and their signs share one focus stop and one card.
    const quiet11=(()=>{
      let box,anchor,pinned=false,swallow=false,returning=false,timer=0,version='',hold=null;
      const signs={sq:'1군 훈련장',academy:'아카데미',buy:'이적시장',pub:'클럽하우스',rc:'기록실',ground:'관중석'};
      const select=t=>t?.closest?.('[data-q11]');
      const canonical=b=>b&&b.dataset.q11!=='event'&&b.dataset.q11!=='ground'?root.querySelector('.pt-pin.pt-'+b.dataset.q11):b?.id==='ptQueue'?by('ptGround'):b;
      function mount(){
        window.addEventListener('resize',resized);
        const home=by('ycenter'),route=by('wtRoute'),cityButton=by('ptCityButton');
        root.querySelector('#ptHud .pt-right').prepend(home);
        home.insertAdjacentHTML('beforeend','<span id="q11News" hidden></span>');
        by('ptStatus').after(route);by('ptCamera6').before(cityButton);
        route.insertAdjacentHTML('afterbegin','<strong>마을 보기</strong><small id="q11Date"></small>');
        by('wtClimate').setAttribute('aria-label','계절과 시간');
        box=document.createElement('section');box.id='q11Detail';box.hidden=true;
        box.setAttribute('role','region');box.setAttribute('aria-labelledby','q11Name');root.append(box);
        for(const [k,query] of Object.entries({sq:'.pt-sq,#ptSite-training',academy:'.pt-academy,#ptSite-youth',buy:'.pt-buy,#ptLand2',pub:'.pt-pub,#ptLand1',rc:'.pt-rc,#ptLand3,.pt-hall',ground:'#ptGround,#ptQueue'})){
          for(const b of root.querySelectorAll(query)){
            b.dataset.q11=k;b.removeAttribute('title');
            if(canonical(b)!==b)b.tabIndex=-1;
            else{b.setAttribute('aria-controls',box.id);b.setAttribute('aria-expanded','false')}
          }
        }
        for(const b of by('ptDock').querySelectorAll('button'))b.setAttribute('aria-label',b.textContent);
        root.addEventListener('pointerover',e=>{
          if(e.pointerType==='touch'||pinned)return;
          if(box.contains(e.target)){clearTimeout(timer);return}
          const b=select(e.target);if(b)show(b)
        });
        root.addEventListener('pointerout',e=>{
          if(!anchor||pinned||e.pointerType==='touch')return;
          if(box.contains(e.relatedTarget)||select(e.relatedTarget))return;
          if(box.contains(e.target)||select(e.target)){
            clearTimeout(timer);timer=setTimeout(()=>{if(!pinned&&!box.contains(document.activeElement))hide()},180)
          }
        });
        root.addEventListener('focusin',e=>{
          if(returning||box.contains(e.target))return;
          const b=select(e.target);
          if(b)show(b);else hide()
        });
        root.addEventListener('focusout',e=>{
          if(anchor&&e.relatedTarget&&!root.contains(e.relatedTarget))hide()
        });
        const dock=by('ptDock');
        dock.addEventListener('pointerdown',e=>{
          hold=e.pointerType==='touch'?{b:e.target.closest('button'),at:performance.now()}:null
        });
        dock.addEventListener('pointercancel',()=>{hold=null});
        dock.addEventListener('contextmenu',e=>{if(hold)e.preventDefault()});
        dock.addEventListener('click',e=>{
          if(hold&&e.detail&&e.target.closest('button')===hold.b&&performance.now()-hold.at>=480){
            e.preventDefault();e.stopPropagation()
          }
          hold=null
        })
      }
      function hide(back=false){
        clearTimeout(timer);
        if(!anchor)return;
        if(box.contains(by('h9Form')))by('ptGround').append(by('h9Form'));
        if(box.contains(by('ptCupCount')))by('ptLand3').append(by('ptCupCount'));
        const old=anchor;anchor=null;pinned=false;box.hidden=true;
        old.setAttribute('aria-expanded','false');
        if(back&&old.isConnected){
          returning=true;old.focus({preventScroll:true});returning=false
        }
      }
      function outside(t){
        swallow=false;
        if(anchor&&!box.contains(t)&&canonical(select(t))!==anchor){
          if(pinned&&!select(t)&&!t.closest?.('#ptHud,#ptDock,#ptMenu'))swallow=true;   /* pt-quiet11-v1b (Fable 27 FIX-1): the click that closes a pinned card must not also open what is under it */
          hide(true)
        }
      }
      function sync(d,mode,busy){
        const sig=[mode,townScope(d),d.gameDate,d.season,d.phase,d.version,season127.mood()].join('|');
        if(anchor&&(busy||mode!=='map'||version!==sig||!anchor.isConnected||document.querySelector('dialog[open]')))hide();
        version=sig
      }
      function show(target,lock=false,keyboard=false){
        if(body.dataset.pt!=='map'||busy9||root.hasAttribute('data-scenery')||!by('ptMenu').hidden||document.querySelector('dialog[open]'))return;
        const b=canonical(target);if(!b)return;
        clearTimeout(timer);
        if(anchor!==b){
          hide();anchor=b;b.setAttribute('aria-expanded','true');fill(b);box.hidden=false;
          const r=root.getBoundingClientRect(),p=b.getBoundingClientRect(),q=box.getBoundingClientRect();
          const x=Math.max(8,Math.min(r.width-q.width-8,(p.left+p.right-q.width)/2-r.left));
          const y=p.top-r.top>q.height+88?p.top-r.top-q.height-6:p.bottom-r.top+6;
          box.style.left=x*100/r.width+'%';box.style.top=Math.max(8,Math.min(r.height-q.height-8,y))*100/r.height+'%'
        }
        if(lock){
          pinned=true;
          if(keyboard)box.querySelector('nav button')?.focus({preventScroll:true})
        }
      }
      function fill(b){
        const k=b.dataset.q11,v=city.value||{},m=(b.querySelector('#sm127Pin')||k==='event')?season127.mood():'';
        const [place,caption,until,left]=m?season127.brief11():[];
        box.replaceChildren();
        function add(tag,text,parent=box){
          const el=document.createElement(tag);el.textContent=text;parent.append(el);return el
        }
        const row=value=>{if(value)add('p',value)};
        const title=k==='ground'?by('ptGroundName').textContent:'';
        add('h3',title||signs[k]||place).id='q11Name';
        const exit=add('button','×');exit.type='button';exit.setAttribute('aria-label','상세 닫기');exit.dataset.qclose='';
        const nav=document.createElement('nav');
        const link=(text,action,path)=>{
          const key=add('button',text,nav);key.type='button';
          if(action)key.dataset.pt=action;
          else{key.dataset.qseason=m;key.dataset.qpath=path||''}
        };
        if(k==='ground'){
          row(by('ptAttendance').textContent);row(by('h9Gate').textContent);
          if(!by('ptSeats').hidden){
            const bar=add('i','');bar.className='q11Meter';
            bar.style.setProperty('--sold',by('ptSeats').style.getPropertyValue('--sold'))
          }
          if(b.dataset.tickets11)row('시즌권 '+b.dataset.tickets11+'장');
          if(fact11(S.data.crowd,S.data)&&!by('ptQueue').hidden)row(by('ptQueue').title);
          const form=by('h9Form');
          if(form.childElementCount){
            const strip=form;strip.className='q11Form';
            strip.setAttribute('aria-label',form.textContent+' · 오른쪽이 최신');box.append(strip);add('small','오른쪽이 최신 경기')
          }
          link('구장과 시설','city');link('매치센터','game')
        }else if(k==='sq'||k==='academy'){
          const u=k==='academy',kind=u?'youth':'training',site=by('ptSite-'+kind),f=v[kind];
          const n=b.querySelector('em').textContent;
          if(n)row((u?'유소년 ':'선수단 ')+n);
          row(Array.from(site.querySelectorAll('.pt-campus-names b'),x=>x.textContent).join(' · '));
          if(f?.step)row('시설 '+(f.label||f.step+'단계')+(site.classList.contains('up')?' · 최근 개선':''));
          if(u&&v.story?.debut?.length)row('유스 데뷔 '+v.story.debut.length+'명');
          if(u&&!by('ptIntake').hidden)row('오늘 입단');
          link(u?'아카데미 열기':'선수단 열기',u?'intake':'squad');
          if(!u)link('훈련장 열기','training-site')
        }else if(k==='rc'){
          if(v.wins?.length||v.lv>=4)box.append(by('ptCupCount'));
          if(v.stars)row('1부 리그 우승 '+v.stars+'회');
          link('기록실 열기','rec');link('우승 기록','honours')
        }else if(k==='pub')link('클럽하우스 열기','play');
        else if(k==='buy'){
          for(const x of v.story?.rack||[])row('새 영입 · '+x.player+' · '+day(x.date));
          link('사무소 열기','buy')
        }
        const work=({sq:'training',academy:'youth',ground:'stadium'})[k];
        if(work)for(const tag of root.querySelectorAll('.pt-work.'+work+' b'))row(tag.textContent);
        if(m){
          if(m==='05'||m==='02'){
            add('strong',caption+(until?'   ·   '+day(until):''));
            link('이적 장부','','desk@ledger');
            if(m==='05')link('보강 계획','','nsp');
            link('구단 재정','','market');
            if(m==='02')link('계약 관리','','desk@alert')
          }else{
            add('strong',caption);
            if(m==='07'&&left)row('● '.repeat(left)+'○ '.repeat(3-left));
            link(k==='event'?'시즌 장소 열기':place)
          }
        }
        box.append(nav)
      }
      function click(e){
        if(swallow){swallow=false;return true}
        const t=e.target,b=select(t);
        if(b){menu(false);show(b,true,!e.detail);return !busy9}
        if(!box.contains(t)){hide();return false}
        const action=t.closest('button');if(!action)return true;
        const from=anchor,{qseason,qpath,pt}=action.dataset;
        hide(true);
        if(qseason)season127.link11(qseason,qpath,from);
        else if(pt==='honours'||pt==='city')city.open(from,pt==='honours');
        else if(pt)return false;
        return true
      }
      function resized(){hide()}
      function stop(){hide();window.removeEventListener('resize',resized);box=hold=null}
      return {mount,stop,click,outside,sync,hide,escape(){if(!anchor)return false;hide(true);return true}}
    })();
    // pt-home9 · Data-only HUD. No geometry reads or independent clocks.
    function fact11(row,d){
      return row&&(!row.club||row.club===d.club)&&(!row.career||row.career===d.career)&&(!row.season||row.season===d.season)&&
        !row.predicted&&!row.guess&&!row.uncertain&&!row.projected&&!row.archive
    }
    function hud9(d,mode,pos,pts,nx,match,away7,opponent){
      if(mode!=='map')return;
      const v=city.value,board=by('ptGround'),ticket=by('ptStage').parentElement;
      const integer=(x,rank)=>/^-?\d+$/.test(String(x??'').trim())&&Number.isSafeInteger(+x)&&(!rank||+x>0);
      const value=(a,b,rank=false)=>integer(a,rank)?+a:integer(b,rank)?+b:null;
      const status=fact11(d.status,d)?d.status:{};
      const rank=value(pos,status.position,true),points=value(pts,status.points);
      const line=[rank!=null?rank+'위':'',points!=null?'승점 '+points:''];
      set('h9League',d.division||d.season||'');
      set('h9Rank',line[0]);set('h9Pts',line[1]);
      const club=by('ptClub').textContent;
      by('ptClub').parentElement.parentElement.toggleAttribute('data-long9',club.length>10);
      const mark=by('ptClub').closest('.pt-id');
      mark.toggleAttribute('data-wide11',club.length>6);mark.title=[club,d.division||d.season,...line,'오늘 요약과 기존 메뉴 열기'].filter(Boolean).join(' · ');
      set('q11Date',[d.division,by('ptDate').textContent].filter(Boolean).join(' · '));
      const c=d.crowd||{},valid=fact11(c,d);
      const cap=valid&&v&&Number.isSafeInteger(v.cap)&&v.cap>0?v.cap:null;
      const stadium=valid?String(c.stadium||'').trim():'';
      const gate=board.hasAttribute('data-gate7')&&cap!=null;
      if(!valid)board.removeAttribute('data-gate7');
      set('ptGroundName',stadium);
      by('ptGroundName').classList.toggle('h9Long',stadium.length>11);
      set('ptAttendance',cap?'수용 '+cap.toLocaleString('ko-KR')+'명':valid&&v?.avg!=null?'평균 관중 '+v.avg.toLocaleString('ko-KR')+'명':'');
      set('h9Gate',gate?'평균 '+v.avg.toLocaleString('ko-KR')+'명 · '+v.ratio+'%':'');
      by('ptSeats').hidden=!gate;
      board.dataset.tickets11=valid&&v?.tickets!=null?v.tickets.toLocaleString('ko-KR'):'';
      board.dataset.scale9=cap?v.park:'neutral';
      const info=world.hudInfo9(d,nx,match);
      const form=by('h9Form');
      if(form.dataset.run!==info.form){
        form.dataset.run=info.form;form.replaceChildren();
        if(info.form)form.append('최근 '+info.form.length+'경기 ');
        for(const letter of info.form){
          const item=document.createElement('span');
          item.dataset.result=letter;item.textContent=({W:'▲ 승',D:'━ 무',L:'◆ 패'})[letter];form.append(item)
        }
      }
      const recent=by('q11Recent');   /* pt-form-under-v2 (jacob 12-18 "간판 밑으로"): same strip stays visible under the club plate */
      if(recent&&recent.dataset.run!==info.form){
        recent.dataset.run=info.form;recent.replaceChildren(...[...form.childNodes].map(n=>n.cloneNode(true)));recent.hidden=!info.form
      }
      board.hidden=false;board.removeAttribute('title');
      board.setAttribute('aria-label',stadium||'관중석');
      if(!match){
        if(!info.opp)set('ptStage','경기 안내');
        else if(info.home&&by('ptStage').textContent==='다음 경기')set('ptStage','다음 홈 경기');
        set('ptOpp',info.opp?opponent:'다음 경기 미정');
        set('ptFixture',info.opp&&info.date?info.date.slice(5).replace('-','.'):'')
      }
      const long=by('ptOpp').textContent.replace(/[a-z\d\s]/ig,'1').length>6;
      by('ptOpp').classList.toggle('pt-long',long);
      ticket.toggleAttribute('data-long9',long);
      ticket.toggleAttribute('data-empty9',!match&&!info.opp);
      ticket.toggleAttribute('data-home-ticket9',!match&&info.home);
      ticket.toggleAttribute('data-rail7',!!(away7&&info.opp));
      if(!match&&!info.opp)ticket.dataset.event6='unknown';
      clearTimeout(day8.t);day8.t=setTimeout(()=>day8(ticket,!!match||!info.opp),60);
      /* pt-dusk-v1 (roadmap 2): home match eve + day turn the town to dusk when the light setting is 자동. Real fixture date only. */
      if(!match){
        const gap=info.home&&info.date&&String(d.gameDate||'').length>=10?Math.round((Date.parse(String(info.date).slice(0,10))-Date.parse(String(d.gameDate).slice(0,10)))/864e5):NaN;
        const dusk=(gap===0||gap===1)&&!d.archive&&world.autoLight127();
        root.toggleAttribute('data-dusk8',dusk);root.dataset.dusk8=dusk?(gap===0?'today':'eve'):'';if(!dusk)root.removeAttribute('data-dusk8');
        std8.note=dusk?(gap===0?'오늘 홈 경기':'내일 홈 경기'):''
      }
      std8(stadium);award8(d);race8(d);road8(d);
      return !!(info.opp||match)
    }
    /* pt-live-v1 (roadmap 4 · 경기 중 마을): stadium scoreboard + one short firework on our goal while the town stays frozen.
       OFF by default (localStorage yagobi.pt.live8='1' turns it on) until the PC fps check. Text only changes when score/minute change. */
    function live8(on,x){
      const places=root?.querySelector('.pt-places');let el=by('pt8Live');
      try{on=on&&localStorage.getItem('yagobi.pt.live8')==='1'}catch{on=false}
      if(!on||!places||!x.score){if(el){el.hidden=true;el.removeAttribute('data-boom')}return}
      if(!el){el=document.createElement('div');el.id='pt8Live';el.setAttribute('aria-hidden','true');el.innerHTML='<small></small><b></b><em></em><i></i>';places.append(el)}
      el.hidden=false;
      const head=x.ht?'HALF TIME':'LIVE'+(x.min!=null?'  '+x.min+'′':''),opp='vs '+(x.opponent||'상대');
      const [h,b,o]=el.children;if(h.textContent!==head)h.textContent=head;if(b.textContent!==x.score)b.textContent=x.score;if(o.textContent!==opp)o.textContent=opp;
      el.toggleAttribute('data-against',!!x.conceded);
      if(x.goal&&el.dataset.goal!==x.score){
        el.dataset.goal=x.score;el.removeAttribute('data-boom');void el.offsetWidth;el.setAttribute('data-boom','');
        clearTimeout(live8.t);live8.t=setTimeout(()=>el.removeAttribute('data-boom'),2600)
      }
    }
    /* pt-award-v1 (office-v1): club memories kept by 감독실 hang on their building's sign. Real FM dates only; nothing is drawn without them. */
    function award8(d){
      const places=root?.querySelector('.pt-places');if(!places)return;
      const v=Y.loadJson(Y.careerKey(d,'officeaw'),null),list=v&&v.club===d.club&&Array.isArray(v.list)?v.list.slice():[],today=day(d.gameDate),gap=x=>(Date.parse(today)-Date.parse(day(x)))/864e5;
      const signed=(d.market?.arrivals||[]).filter(x=>x?.player&&x.date&&gap(x.date)>=0&&gap(x.date)<=14)[0],nx=(d.next||[])[0];
      if(signed)list.push({id:'signing',title:'새 선수 · '+clean(signed.player),at:day(signed.date)});
      let rival='';try{rival=nx?.opp&&-gap(nx.date)<=7&&Y.isRivalOpp&&Y.isRivalOpp(d,nx.opp)?nx.opp:''}catch(e){}
      if(rival)list.push({id:'derby',title:'더비 주간 · '+clean(nx.opp),at:day(nx.date)});
      const key=JSON.stringify(list);
      if(places.dataset.award8===key)return;places.dataset.award8=key;
      places.querySelectorAll('.pt-award8').forEach(e=>e.remove());
      for(const [id,pin] of [['youthDebut','academy'],['youthThree','sq'],['promotion','rc'],['signing','buy']]){
        const a=list.find(x=>x.id===id),at=a&&places.querySelector('.pt-pin.pt-'+pin);if(!at)continue;
        const i=document.createElement('i');i.className='pt-award8 a-'+id;i.title=a.title+' · '+a.at;i.setAttribute('aria-label',i.title);at.append(i)
      }
      const plate=by('pt8Std');if(plate)plate.toggleAttribute('data-derby',!!rival);
    }
    /* pt-std-v1: the stadium gets a plain name plate like every other building (Fable 27 S-1); click passes to the hotspot under it */
    function std8(stadium){
      const places=root?.querySelector('.pt-places');if(!places)return;
      let el=by('pt8Std');if(!el){el=document.createElement('span');el.id='pt8Std';el.setAttribute('aria-hidden','true');places.append(el)}
      const t=std8.note?'경기장 · '+std8.note:'경기장'+(stadium&&stadium.length<=12?' · '+stadium:'');if(el.textContent!==t)el.textContent=t;el.toggleAttribute('data-day8',!!std8.note)
    }
    /* pt-road-v1 (roadmap 3 · 시즌 길): one lamp per league game along the road in front of the stadium; played rounds light in the result colour.
       Source = d.chart (league rounds FM reported). Drawn only when the data changes; nothing moves. */
    const ROAD8=[[2.1,60.2],[15.6,68],[29.2,74.5],[39.6,76.9],[51,74.1],[61.5,71.3],[69.3,70.4]];
    function road8(d){
      const places=root?.querySelector('.pt-places');if(!places)return;
      const c=d.chart,total=+c?.length,rounds=Array.isArray(c?.rounds)?c.rounds.filter(r=>r&&/^[WDL]$/.test(r.res)):[];
      let el=by('pt8Road');
      const ok=!d.archive&&Number.isInteger(total)&&total>=10&&total<=60&&rounds.length<=total;
      if(!ok){if(el)el.hidden=true;return}
      const res=rounds.map(r=>r.res).join(''),key=total+'|'+res;
      if(!el){el=document.createElement('div');el.id='pt8Road';el.setAttribute('aria-hidden','true');places.append(el)}
      el.hidden=false;if(el.dataset.k===key)return;el.dataset.k=key;
      const seg=[];let L=0;for(let i=1;i<ROAD8.length;i++){const l=Math.hypot((ROAD8[i][0]-ROAD8[i-1][0])*16,(ROAD8[i][1]-ROAD8[i-1][1])*9);seg.push(l);L+=l}
      const frag=document.createDocumentFragment();
      for(let k=0;k<total;k++){
        let t=k/(total-1)*L,i=0;while(i<seg.length-1&&t>seg[i]){t-=seg[i];i++}
        const a=ROAD8[i],b=ROAD8[i+1],f=Math.min(1,t/seg[i]),lamp=document.createElement('i');
        lamp.style.left=(a[0]+(b[0]-a[0])*f).toFixed(2)+'%';lamp.style.top=(a[1]+(b[1]-a[1])*f).toFixed(2)+'%';
        if(res[k])lamp.dataset.r=res[k];if(k===res.length-1)lamp.dataset.last='';frag.append(lamp)
      }
      const w=(res.match(/W/g)||[]).length,dr=(res.match(/D/g)||[]).length,l=(res.match(/L/g)||[]).length;
      const plate=document.createElement('b');plate.textContent='시즌 길 · '+res.length+'/'+total+'경기  '+w+'승 '+dr+'무 '+l+'패';frag.append(plate);
      el.replaceChildren(frag)
    }
    /* pt-race-v1: title race pennants, only in the last 10 league games while we are top 3 and within 6 points of the top */
    function race8(d){
      const places=root?.querySelector('.pt-places');if(!places)return;
      const yes=x=>x===true||x===1||/^true$/i.test(String(x));
      const t=(Array.isArray(d.table)?d.table:[]).filter(r=>r&&r.team&&Number.isFinite(+r.points)&&Number.isFinite(+r.played)&&+r.pos>0).sort((a,b)=>a.pos-b.pos);
      const me=t.find(r=>yes(r.mine)),n=t.length,total=n>1?2*(n-1):0,left=me?total-me.played:-1;
      let el=by('pt8Race');
      const on=me&&!d.archive&&n>=10&&left>0&&left<=10&&me.pos<=3&&t[0].points-me.points<=6;
      if(!on){if(el)el.hidden=true;return}
      const rows=t.slice(0,4),key=rows.map(r=>r.team+r.points).join('|')+left;
      if(!el){el=document.createElement('div');el.id='pt8Race';el.setAttribute('aria-label','우승 레이스');places.append(el)}
      el.hidden=false;if(el.dataset.k===key)return;el.dataset.k=key;
      const lead=me.pos===1?t[1]:t[0],gap=Math.abs(lead.points-me.points);
      const top=rows[0].points,low=Math.min(...rows.map(r=>+r.points));
      el.replaceChildren();
      const h=document.createElement('b');h.textContent='우승 레이스 · '+(me.pos===1?'2위와 ':'1위와 ')+gap+'점 · '+left+'경기 남음';el.append(h);
      const row=document.createElement('div');
      for(const r of rows){
        const c=document.createElement('span');c.toggleAttribute('data-me',yes(r.mine));
        c.style.setProperty('--k',(top===low?1:(r.points-low)/(top-low)).toFixed(2));
        const pole=document.createElement('i'),lab=document.createElement('em');
        lab.textContent=r.pos+' '+String(r.team).replace(/\s+(FC|AFC|City|Town|시티|타운)$/,'')+'\n'+r.points+'점';c.append(pole,lab);row.append(c)
      }
      el.append(row)
    }
    /* pt-day-v1 (jacob 12-23 "1·3·4"): the home's D-day + 오늘 볼 것 under the ticket. Reads what the 홈 already drew; no own data. */
    function day8(ticket,off){
      if(!ticket?.isConnected)return;
      let el=ticket.querySelector('#pt8Day');
      const dd=document.querySelector('.ha-dd strong'),todo=document.querySelector('.ha-todo');
      if(off||!dd||!todo){if(el)el.hidden=true;return}
      /* home-ask-v1: the 비서 line may stand in the strip instead */const ask=document.querySelector('.ha-ask:not(.race)>p');
      const rows=[...(ask?[ask]:[]),...todo.querySelectorAll('.ha-bs,.ha-td>span')].map(e=>(e===ask?e.textContent:e.classList.contains('ha-bs')?e.title||e.textContent.replace(/^비서\s*/,''):e.textContent).replace(/[.。]$/,'').trim()).filter(Boolean);
      const more=+(todo.querySelector('.ha-more')?.textContent||'').replace(/\D/g,'')||0;
      const pass=parseFloat(document.querySelector('.ha-dl')?.style.getPropertyValue('--pass'))||0;
      const key=dd.textContent+'|'+rows.join('|')+'|'+more+'|'+Math.round(pass);
      if(!el){el=document.createElement('span');el.id='pt8Day';el.innerHTML='<b></b><span><em></em><i></i></span><u><s></s></u>';ticket.append(el)}
      el.hidden=false;
      if(el.dataset.k===key)return;el.dataset.k=key;
      el.querySelector('b').textContent=dd.textContent.trim();
      el.querySelector('em').textContent=rows.length?'오늘 볼 것 '+(rows.length+more):'오늘 볼 것 없음';
      el.querySelector('i').textContent=rows.length>1&&(rows[0]+rows[1]).length<16?rows[0]+' · '+rows[1]:rows[0]||'';
      el.querySelector('s').style.width=Math.max(0,Math.min(100,pass)).toFixed(1)+'%';
      el.querySelector('u').hidden=!pass
    }
    let stickOff=null,stickPut=null;   /* pt-stick-v1: undo on close, re-measure on zoom */
    function mount(){
      root=document.createElement('section');root.id='pt';root.setAttribute('aria-label','픽셀 타운');
      root.innerHTML='<div id="ptWorld" aria-hidden="true"></div><div id="pcHome" aria-hidden="true"></div>'+
        '<div id="ptHud">'+button('tools','<span id="ptBadge"></span><span class="pt-owner"><strong id="ptClub"></strong><span id="ptRank"></span><span id="h9Byline"><span id="h9League"></span><b id="h9Rank"></b><b id="h9Pts"></b></span></span><b class="pt-brand">YAGOBI</b>','pt-id pt-frame','오늘 요약과 기존 메뉴 열기')+'<span id="q11Recent" hidden></span>'+
        '<div class="pt-right">'+button('office','감독실','pt-office8','감독실 열기')+'<div class="pt-date pt-frame">'+sprite(7)+'<span id="ptDate"></span><button type="button" id="ptMenuButton" data-pt="menu" aria-label="설정과 도구" title="설정과 도구" aria-controls="ptMenu" aria-expanded="false">'+sprite(9)+'</button></div><div id="ptWin">'+['최소화','최대화','닫기'].map((v,i)=>'<button type="button" data-pt="win" data-kind="'+['min','max','close'][i]+'" aria-label="'+v+'">'+['−','□','×'][i]+'</button>').join('')+'</div></div></div>'+
        '<div id="ptMenu" class="pt-frame" hidden><strong id="ptStatus"></strong>'+button('theme','🎨 테마 바꾸기')+button('report','🐞 오류 신고')+button('coins','마을 꾸미기 · 사진관')+button('tools','오늘 요약 · 전체 도구')+button('world','연동 점검')+'<button type="button" data-pt="world" data-to="years">시즌 타임머신</button>'+button('city','도시 배경')+button('settings','설정')+button('face-style','선수 얼굴 표시')+button('facepack','사진 폴더 연결')+button('refresh','지금 갱신')+button('sound','효과음 전환')+button('help','도움말')+button('restore','이전 테마로')+'</div>'+
        '<div class="pt-places">'+city.html()+world.markup()+'<button id="ptStars" data-pt="honours" title="1부 리그 우승 기록" hidden></button>'+button('game','','pt-hit pt-pitch','경기장으로')+button('rec','','pt-hit pt-hall','박물관으로')+
        button('game','<i aria-hidden="true" class="g6-stub"><i class="g6-mark g6-ball"></i></i><span id="ptStage"></span><strong id="ptOpp"></strong><span id="ptFixture"></span><span id="ptKick"></span>','pt-match')+
        button('squad','1군 훈련장<b id="first8" class="facility8"></b><em></em>','pt-pin pt-sq')+button('intake','아카데미<b id="academy8" class="facility8"></b><em></em>','pt-pin pt-academy')+button('data','분석실','pt-pin pt-lab')+button('rec','기록실','pt-pin pt-rc')+button('buy','이적시장<span id="ptWindow7"></span>','pt-pin pt-buy')+button('play','클럽하우스','pt-pin pt-pub')+'</div>'+
        '<div class="pt-heading">'+button('venue','<small id="ptKicker"></small><strong id="ptTitle"></strong>','pt-caption pt-frame','이 방의 첫 화면')+
        button('schedule','<b id="ptGame"></b><small id="ptNext"></small>','pt-game pt-frame','일정과 경기 리포트')+'</div>'+
        '<div id="ptHall"><div class="pt-frame"><small id="ptLocation"></small><strong id="ptBuilding"></strong></div>'+button('hall','','pt-link pt-left')+button('hall','','pt-link pt-rightward')+'</div>'+
        '<nav aria-label="야고비 주요 메뉴" id="ptDock" class="pt-frame">'+houses.map((v,i)=>button(v,sprite([0,1,2,6,3,4,5][i])+'<span>'+names[i]+'</span>','pt-go','')).join('')+button('mini-shop','<i aria-hidden="true"></i><span>마을 상점</span>','pc-shop-entry','마을 상점 열기')+'</nav><button type="button" id="wtSummary" class="wt-summary pt-frame" data-pt="world" data-to="years">타임머신</button>';
      root.querySelector('#ptStatus').after(...['v6Next','yqBell','yfBtn'].map(id=>{
        const b=document.createElement('button');b.type='button';b.dataset.pt='shortcut';b.dataset.shortcut=id;return b;
      }));
      const reports=document.createElement('nav');reports.id='ptReport';reports.hidden=true;
      reports.setAttribute('aria-label','시즌 결산 메뉴');
      for(const old of document.querySelectorAll('#rsubs button[data-rv]')){
        const item=document.createElement('button');item.type='button';item.dataset.pt='review';item.dataset.page=old.dataset.rv;
        item.textContent=old.querySelector('span')?.textContent||old.textContent;reports.appendChild(item);
      }
      root.appendChild(reports);
      const exit=document.createElement('button');
      exit.type='button';exit.id='ptReturn6';exit.dataset.pt='scenery6';exit.textContent='마을로 돌아가기';
      exit.title='감상 끝내기 (Esc)';root.appendChild(exit);
      root.dataset.zoom=body.style.zoom;fit();
      document.querySelector('.layout').before(root);
      /* pt-stick-v1 (#320): the room header sticks with only its bottom strip showing (64px; 112px with the review row); the bar inside
         follows the scroll down into that strip, so it stays on screen on short pages too. --pt-hh = the header's real height (rooms,
         halls and reviews differ). scrollY is unzoomed while the header lives in the zoomed body, hence /zoom (Fable). */
      try{let hh=0,keep=64,sy=-1,raf=0;
        const put=()=>{raf=0;if(!root)return;const z=parseFloat(getComputedStyle(body).zoom)||1,v=Math.max(0,Math.min(scrollY/z,hh-keep))|0;if(v!==sy){sy=v;root.style.setProperty('--pt-sy',v+'px')}};
        const size=()=>{if(!root)return;hh=root.offsetHeight;keep=root.classList.contains('pt-review')?112:64;root.style.setProperty('--pt-hh',hh+'px');sy=-1;put()};
        const onScroll=()=>{if(!raf)raf=requestAnimationFrame(put)},ro=window.ResizeObserver?new ResizeObserver(size):null;
        if(ro)ro.observe(root);addEventListener('scroll',onScroll,{passive:true});
        stickPut=size;stickOff=()=>{if(ro)ro.disconnect();removeEventListener('scroll',onScroll);if(raf)cancelAnimationFrame(raf);stickOff=stickPut=null}}catch(_){}
      quiet11.mount();
      // The kiosk and room art share a sheet. Guard it from the first map
      // and ignore late failures from a previous mount.
      const mounted=root;
      for(const src of ['/pt-atlas.webp','/pt-places.webp']){
        const probe=new Image();
        probe.onerror=()=>{if(root===mounted)fail()};
        probe.src=src;
      }
      places.connect();root.addEventListener('click',click);window.addEventListener('resize',fit);
      document.addEventListener('pointerdown',onOutside,true);document.addEventListener('keydown',onKey,true);
    }
    const places=(()=>{
 const arr=x=>Array.isArray(x)?x.filter(Boolean):[];
 const esc=x=>String(x??'—').replace(/[&<>"']/g,s=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[s]));
 const names=new Map();
 let currentClub='',lastSheet=null;
 function hash(s){
  const key=String(s),d=S.data||{},team=[d.club,d.career].join('|');
  if(currentClub!==team){currentClub=team;names.clear();lastSheet=null}
  if(lastSheet!==d.squad){
   lastSheet=d.squad;
   const taken=new Set(names.values());
   for(const p of arr(d.squad)){
    const nm=clean(p.name);if(!nm||names.has(nm))continue;
    if(taken.size===16)taken.clear();
    let n=seed(nm);while(taken.has(n))n=(n+1)%16;
    taken.add(n);names.set(nm,n);
   }
  }
  return names.get(key)??seed(key);
 }
 function seed(s){return [...s].reduce((a,c)=>(a*31+c.codePointAt(0))%65536,17)%16}

 const pos=n=>'--sx:'+(0.5+33*(n%4))+'%;--sy:'+(0.5+33*Math.floor(n/4))+'%';
 const portrait=p=>'<span class="px-pic" style="'+pos(hash(clean(p.name)))+'">'+Y.faceHtml(/^\d+$/.test(String(p.id))?p.id:null,p.name,'px-img')+'</span>';
 const player=(p,box='',extra='',attr='')=>'<button type="button" class="px-player '+box+'" data-pname="'+esc(p.name)+'" data-puid="'+esc(p.id??'')+'" '+attr+' title="'+esc(clean(p.name))+'">'+portrait(p)+'<b>'+esc(clean(p.name))+'</b>'+extra+'</button>';
 const data=(label,value,unit='')=>'<div class="px-data"><small>'+esc(label)+'</small><strong>'+esc(value==null||value===''?'—':value)+((value!=null&&value!=='')?'<i>'+esc(unit)+'</i>':'')+'</strong></div>';
 const info=(a,b,c)=>'<div class="px-line"><small>'+esc(a)+'</small><b>'+esc(b)+'</b><span>'+esc(c??'')+'</span></div>';
 const action=(k,n,sel=false)=>'<button type="button" class="px-action'+(sel?' chosen':'')+'" data-px="'+esc(k)+'">'+esc(n)+'</button>';
 const wrap=(k,body)=>'<div class="px-'+k+'">'+body+'</div>';
 const dates=s=>day(s).slice(5);
 const roles=['전체','GK','DF','MF','FW'];
 const role=p=>p.keeper||/GK|골키퍼/.test(p.pos)?1:/^(D(?!M)|[RCL]?B|[RL]?WB)|수비/.test(p.pos)?2:/^(ST|FW|CF|[RL]W)|공격수/.test(p.pos)?4:3;
 const ranking=(list,k)=>list.filter(p=>p[k]!=null&&p[k]!==''&&Number.isFinite(+p[k])).sort((a,b)=>b[k]-a[k]);
 const book={
 'squad@now':[1,'라커룸','오늘의 선수단'],'squad@list':[14,'선수 수첩','등록 선수'],'squad@xi':[0,'선발 명단','기록된 라인업'],'squad@mins':[1,'출전 기록','출전 시간'],'squad@grow':[2,'성장 기록','어린 선수'],
 'tactic':[0,'전술 보드','기록된 라인업'],'desk@check':[3,'메디컬 센터','부상자'],'desk@alert':[7,'계약 관리','계약 만료순'],'desk@value':[5,'급여 명세서','주급 현황'],'training':[1,'훈련장','출전 부담'],'youth':[2,'아카데미','유소년 선수'],
 'scout':[4,'스카우트 본부','포지션별 인원'],'market':[5,'이적 사무실','구단 재정'],'nsp':[6,'보강 계획','자리별 준비'],'desk@ledger':[7,'이적 장부','거래 내역'],'xfer':[12,'이적 일지','새로 온 선수'],
 'lobby':[8,'구단 박물관','시즌 기록'],'predict':[9,'순위 예측실','리그 현황'],'stats':[8,'선수 기록실','득점 · 도움'],'records':[7,'팀 기록실','시즌 최고 기록'],'rival':[10,'라이벌 관중석','순위 경쟁'],'lab':[9,'분석 컴퓨터','경기당 기록'],
 'trophy':[8,'트로피룸','트로피 진열장'],'recap':[11,'시즌 상영관','최근 경기'],'diary':[7,'감독 일지','구단 소식'],'mcard':[14,'감독 커리어','감독 프로필'],
 'story':[12,'구단 인쇄소','헤드라인'],'stand':[15,'가판대','구단 소식'],'club':[13,'기자회견장','다음 상대'],'fans':[10,'홈 응원석','서포터스 반응'],'club@shirts':[14,'유니폼 보관실','등번호순'],
 'cards':[14,'카드 가게','선수 앨범'],'deck':[14,'시즌 덱','최다 출전'],'ach':[8,'업적 보관실','수집 현황'],'bingo':[15,'시즌 빙고','이번 시즌 목표'],
 'matches':[6,'원정 노선도','다음 일정'],'comps':[11,'대회 안내소','참가 대회']
 };
 const reviews={home:11,table:10,players:14,market:5,honours:8,club:13,story:12,next:0,timeline:6,recap:14,old:7};
 let host=null,signature='',page='',owner='',filter=0,index=0,sort='goals',focus='',fold=false;
 function stop(){host?.remove();host=null;signature=owner=page='';filter=index=0;focus='';fold=false;delete body.dataset.pxPage}
 function act(e){
  const t=e.target.closest('button');if(!t)return;
  if(t.dataset.rchapter){by('ptReport').querySelector('[data-page="'+t.dataset.rchapter+'"]')?.click();return}
  if(t.dataset.pname){
   if(page==='youth'){
    const who=arr(S.data.youth?.players).find(p=>p.name===t.dataset.pname);
    const box=host.querySelector('.px-young');
    if(who&&box)box.textContent=[who.name,who.pos,who.age?who.age+'세':'',who.apps!=null?who.apps+'경기':'',who.minutes!=null?who.minutes+'분':''].filter(Boolean).join('  ·  ');
    return
   }
   if(t.classList.contains('px-pin')&&focus!==t.dataset.pname){focus=t.dataset.pname;signature='';draw();return}
   Y.openPlayer(t.dataset.puid?{name:t.dataset.pname,id:t.dataset.puid}:t.dataset.pname);return
  }
  const k=t.dataset.px;if(!k)return;
  if(k==='fold')fold=!fold;
  else if(k==='face-style'){configure(t);return}
  else if(k==='facepack'){Y.openFacePack?.();return}
  else if(k.startsWith('filter')){filter=Number(k.slice(6));index=0}
  else if(k==='prev'||k==='next')index+=k==='prev'?-1:1;
  else if(k==='goals'||k==='assists')sort=k;
  else {go(k);draw();return}
  signature='';draw();
 }
 function update({d,key,mode,label,club,col}){
  const rev=key.startsWith('rv-')&&key.slice(3),pages=rev&&Y.reviewChapters(d),ci=rev&&pages.findIndex(p=>p.key===rev);
  const meta=rev?[reviews[rev]??11,pages[ci]?.title||label]:book[key];
  if(mode!=='room'||!meta||key==='trophy'&&S.trTab&&S.trTab!=='room'){if(host)stop();return false}
  if(!host?.isConnected){
   host=document.createElement('section');host.id='pxStage';host.addEventListener('click',act);
   by('view-now').before(host);signature='';
  }
  if(owner!==club||page!==key){owner=club;page=key;filter=index=0;focus='';fold=false;signature='';sort='goals'}
  if(body.dataset.pxPage!==key)body.dataset.pxPage=key;
  const sig=[key,d.version,d.gameDate,d.season,club,col,label,filter,index,sort,fold,focus,arr(d.squad).length].join('|');
  if(sig===signature&&host._data===d)return true;host._data=d;
  const [tile,title,sub]=meta;
  const ps=arr(d.squad).filter(p=>p.name),st=d.status||{},m=d.market||{},y=d.youth||{},fans=d.fans||{},rec=d.records||{},nx=arr(d.next),news=arr(d.news);
  const leaders=(field,count=3)=>ranking(ps,field).slice(0,count);
  const card=(p,v)=>player(p,'px-tile','<em>'+esc(v)+'</em>');
  const bio=p=>player(p,'px-bio','<em>'+esc([p.pos,p.number?'#'+p.number:''].filter(Boolean).join('  '))+'</em>')+wrap('metrics',data('출전',p.apps,'경기')+data('득점',p.goals,'골')+data('도움',p.assists,'개')+data('평점',p.rating)) ;
  const line=p=>player(p,'px-row','<em>'+esc(p.pos)+'</em><strong>'+esc(p.contract?day(p.contract):'—')+'</strong>');
  const table=arr(d.table),mine=table.findIndex(r=>yes(r.mine));
  const featured=ps.length;
  const group=g=>ps.filter(p=>role(p)===g);
  const tag=n=>'<strong class="px-marker">'+esc(n)+'</strong>';

  const back=host.contains(document.activeElement)?document.activeElement.dataset.px:null;
  let main='',tools='',kind='rail',caption=sub||label;
  if(!fold&&!rev)switch(key){
  case 'squad@list':case 'club@shirts':case 'cards':{
    const all=key==='club@shirts'?ps.filter(p=>p.number).sort((a,b)=>a.number-b.number):filter?group(filter):ps;
    const count=Math.max(1,Math.ceil(all.length/8));index=(index+count)%count;
    kind=key==='cards'?'album':key==='club@shirts'?'shirts':'roster';
    caption=all.length+'명  ·  '+(index+1)+' / '+count;
    if(key==='squad@list')tools=roles.map((v,i)=>action('filter'+i,v,i===filter)).join('')+action('face-style','얼굴 표시');
    if(count>1)tools+=action('prev','◀ 이전')+action('next','다음 ▶');
    main=wrap('tiles',all.slice(index*8,index*8+8).map(p=>card(p,key==='club@shirts'?'No. '+p.number:[p.pos,p.number?'#'+p.number:''].filter(Boolean).join(' · '))).join(''));break
  }
  case 'squad@xi':case 'tactic':{
    const xi=arr(d.lineup).filter(p=>p.name&&p.line!=null&&Number.isFinite(+p.line)&&+p.line>=0&&+p.line<=6).slice(0,11);
    if(!xi.length)break;
    const field=[...new Set(xi.map(p=>+p.line))].sort((a,b)=>b-a);
    const chosen=xi.find(p=>p.name===focus)||xi.at(-1);
    const selected=ps.find(p=>p.id!=null&&p.id===chosen.id)||ps.find(p=>p.name===chosen.name)||chosen;
    kind='tactics';caption=(window.YG.formNow?window.YG.formNow(d):d.formation)||sub;
    const pitch=wrap('pitch',field.map(i=>wrap('strip',xi.filter(p=>+p.line===i).sort((a,b)=>(+a.index||0)-(+b.index||0)).map(p=>player(p,'px-pin'+(p===chosen?' chosen':''),'<small>'+esc(p.pos)+'</small>')).join(''))).join(''));
    const side=wrap('dossier',bio(selected)+action('squad@list','선수 수첩 열기 →'));
    main=key==='tactic'?pitch+side:side+pitch;break
  }
  case 'squad@now':
    kind='squad';tools=action('squad@list','선수 수첩')+action('tactic','전술 보드');
    main=wrap('metrics',data('포메이션',window.YG.formNow?window.YG.formNow(d):d.formation))+wrap('stars',['goals','assists','minutes'].map((k,i)=>{const p=leaders(k,1)[0];return p?card(p,['득점 ','도움 ','출전 '][i]+p[k]+['골','개','분'][i]):''}).join(''));break;
  case 'squad@mins':case 'training':case 'deck':{
    const k=key==='deck'?'apps':'minutes',list=leaders(k,5);
    kind=key==='deck'?'album':'minutes';
    main=wrap('bars',list.map(p=>player(p,'px-meter','<span><i style="width:'+Math.max(0,100*p[k]/(list[0][k]||1))+'%"></i></span><strong>'+esc(p[k])+(k==='apps'?'경기':'분')+'</strong>')).join(''));break
  }
  case 'squad@grow':case 'youth':
    kind='academy';main=wrap('tiles',(key==='youth'?arr(y.players):ps.filter(p=>p.age>0).sort((a,b)=>a.age-b.age)).slice(0,6).map(p=>card(p,[p.pos,p.age?p.age+'세':''].filter(Boolean).join(' · '))).join(''));
    if(key==='youth'&&arr(y.players).length)main=wrap('cadets',main+wrap('young',esc(y.previewTitle||'선수 얼굴을 눌러 보세요')));
    if(key==='youth'&&y.intakeDays!=null)caption='신입생 합류까지 '+y.intakeDays+'일';break;
  case 'desk@check':
    kind='medical';main=wrap('notes',arr(d.injuries).slice(0,3).map(p=>info(p.what,p.player,p.duration)).join('')||info('현황','부상 기록 없음',''))+wrap('metrics',[1,2,3,4].map(i=>data(roles[i],group(i).length,'명')).join(''));break;
  case 'desk@alert':
    kind='contracts';main=wrap('notes',ps.filter(p=>p.contract).sort((a,b)=>String(a.contract).localeCompare(b.contract)).slice(0,4).map(line).join(''));break;
  case 'desk@value':case 'market':
    kind='finance';main=wrap('metrics',(key==='market'?data('영입 지출',m.paid)+data('방출 수입',m.received)+data('순지출',m.net):data('주급 합계',m.wages)+data('주급 예산',m.wageBudget)))+
     (m.budgetRaw>0&&m.wagesRaw>=0?wrap('wage','<b>주급 예산 사용률</b><span><i style="width:'+Math.min(100,m.wagesRaw/m.budgetRaw*100)+'%"></i></span>'+tag(Math.round(m.wagesRaw/m.budgetRaw*100)+'%')):'');
    tools=action('desk@ledger','이적 장부')+action('desk@alert','계약 · 주급');break;
  case 'scout':case 'nsp':
    kind=key;main=wrap('depth',[1,2,3,4].map(i=>'<div>'+data(roles[i],group(i).length,'명')+wrap('dots',group(i).slice(0,14).map(p=>'<i title="'+esc(clean(p.name))+'"></i>').join(''))+'</div>').join(''));
    tools=action('nsp','보강 계획')+action('desk@alert','계약 관리');break;
  case 'desk@ledger':case 'xfer':{
    kind='ledger';
    const deals=(rows,t)=>wrap('notes',tag(t)+arr(rows).slice(0,3).map(v=>info(v.club,v.player,v.fee)).join(''));
    main=deals(m.arrivals,'영입')+deals(m.departures,'방출');break
  }
  case 'lobby':case 'stats':{
    kind='podium';tools=action('goals','득점',sort==='goals')+action('assists','도움',sort==='assists');
    const top=leaders(sort),titles=key==='lobby'&&d.trophyTotal==null?city.history(d).wins.length:0;main=wrap('winners',top.map((p,i)=>player(p,'px-winner','<strong>'+esc(p[sort])+(sort==='goals'?'골':'도움')+'</strong>')).join(''))+(key==='lobby'?wrap('metrics',data('리그',st.position,'위')+data('승점',st.points)+(d.trophyTotal!=null?data('트로피',d.trophyTotal,'개'):titles?data('우승 기록',titles,'회'):'')):'');break
  }
  case 'rival':case 'predict':{
    kind='ladder';const ix=mine<0?0:Math.max(0,mine-1);
    main=wrap('notes',table.slice(ix,ix+3).map(t=>wrap(yes(t.mine)?'our':'other',info(t.pos+'위',clean(t.team),t.points+'점'))).join(''))+wrap('metrics',data('남은 경기',st.remaining)+data('선두',st.leader));break
  }
  case 'lab':case 'records':{
    const avg=x=>x!=null&&st.played>0?(+x/st.played).toFixed(2):null;
    main=wrap('metrics',key==='lab'?data('평균 승점',avg(st.points))+data('평균 득점',avg(st.goalsFor))+data('평균 실점',avg(st.goalsAgainst)):data('최다 연승',rec.longestWin,'경기')+data('최다 무패',rec.longestUnbeaten,'경기')+data('무실점',rec.cleanSheets,'경기'));break
  }
  case 'trophy':case 'comps':
    kind='cabinet';main=wrap('shelf',arr(key==='trophy'?d.trophies:d.cups).slice(0,4).map(t=>data(t.name,key==='trophy'?arr(t.seasons).join(' · '):t.outcome)).join(''));break;
  case 'matches':case 'recap':case 'club':
    kind=key==='recap'?'film':'journey';main=wrap('route',arr(key==='recap'?d.recent:nx).slice(0,key==='club'?1:5).map(r=>'<div>'+tag(dates(r.date))+data(clean(r.opp),key==='recap'?[r.gf,r.ga].join(' – '):r.home?'홈':'원정')+'</div>').join(''));tools=action('game','매치센터 열기');break;
  case 'story':case 'stand':case 'diary':
    kind=key;main=wrap('press',news.slice(0,key==='story'?1:3).map(n=>info(n.kicker,n.title,n.text)).join(''));break;
  case 'fans':
    kind='fans';main=wrap('press',info(fans.label,fans.text,arr(fans.trends).slice(0,3).map(n=>'#'+n).join('  ')));break;
  case 'mcard':case 'ach':{
    const lv=d.level||{},a=d.achievements||{};kind='badge';main=wrap('metrics',key==='mcard'?data('레벨',lv.level)+data('칭호',lv.title)+data('특기',lv.specialty):data('점수',a.score)+data('획득',a.codexEarned,'개')+data('전체 업적',a.codexTotal,'개'));break
  }
  case 'bingo':main=wrap('notes',arr(d.missions).slice(0,3).map(a=>info(a.category,a.name,a.status)).join(''));break
  }
  if(rev&&pages.length){kind='review';
   caption=ci<0?'시즌 결산':'시즌 결산  ·  0'+(ci+1)+' / 0'+pages.length;
   const turn=n=>'<button type="button" class="px-action" data-rchapter="'+pages[n].key+'">'+(n<ci?'◀ ':'')+esc(pages[n].title)+(n>ci?' ▶':'')+'</button>';
   tools=(ci>0?turn(ci-1):'')+turn((ci+1)%pages.length);main=''}
  if(key==='squad@now'&&featured)caption=club;
  if(!rev&&(!main||!main.replace(/<[^>]*>/g,'').trim())){kind='brief';main='';caption='아래에서 세부 기록 확인'}
  if(key==='training'||key==='youth'){
   const fac=city.facility(d,key);
   if(fac.label||fac.step)caption=(key==='youth'?'유소년 시설':'1군 훈련 시설')+'  ·  '+(fac.label||'')+(fac.step?'  '+fac.step+'단계':'');
  }
  const art='<div class="px-art"  aria-hidden="true" style="'+pos(tile)+'"><i></i></div>';
  host.dataset.format=kind;host.classList.toggle('folded',fold);host.setAttribute('aria-label',title);
  const markup=art+wrap('stagebody',wrap('title','<h2>'+esc(title)+'</h2><span>'+esc(caption)+'</span>'+wrap('tools',tools)+(rev?'':action('fold',fold?'펼치기':'접기')))+(fold?'':wrap('main',main)));
  if(host._markup!==markup){
   host._markup=markup;host.innerHTML=markup;
   host.querySelectorAll('.px-pic .initials').forEach(n=>stamp(n));
   if(key==='squad@list'&&!fold){
    const totals=document.createElement('span');totals.dataset.photoCount='';totals.className='px-photo-count';totals.setAttribute('role','status');
    host.querySelector('.px-stagebody').appendChild(totals);reportPhotos();
   }
  }
  if(back)[...host.querySelectorAll('[data-px]')].find(b=>b.dataset.px===back)?.focus({preventScroll:true});
  signature=sig;return true
 }
 // Graphics resolver stays native. Only the element revealed by faceHtml is decorated.
 const faceKey='yagobi.pixel-town.missing-face.v1';
 const labels={pixel:'픽셀 초상',shirt:'등번호 유니폼',letters:'이니셜',silhouette:'실루엣'};
 let preference='pixel',modal=null,origin=null,probe=null,photoFrame=0,broken=false;
 const readMode=()=>{try{const v=localStorage.getItem(faceKey);return Object.hasOwn(labels,v)?v:'pixel'}catch(_){return preference}};
 function initials(n){
  const parts=String(n||'').trim().split(/[ .\-]+/).filter(Boolean);
  return (parts.length>1?parts[0][0]+parts.at(-1)[0]:Array.from(parts[0]||'?').slice(0,2).join('')).toUpperCase();
 }
 function loadArt(){
  if(probe||broken)return;
  const img=probe=new Image();
  img.onerror=()=>{
   if(probe!==img)return;
   broken=true;
   if(preference==='pixel')applyMode('shirt',false);
   if(modal){modal.querySelector('[data-choice="pixel"]').disabled=true;modal.querySelector('[data-notice]').textContent='초상 파일을 찾지 못해 유니폼을 사용해요.';choose(preference)}
  };
  img.src='/pt-people.webp';
 }
 function applyMode(k,persist){
  preference=Object.hasOwn(labels,k)?k:'pixel';
  if(preference==='pixel'&&broken)preference='shirt';
  if(persist)try{localStorage.setItem(faceKey,preference)}catch(_){}
  if(html.dataset.ptFace!==preference)html.dataset.ptFace=preference;
  reportPhotos();
 }
 function stamp(face,player){
  if(!face?.classList.contains('initials')||face.hasAttribute('data-px-face'))return;
  const row=face.closest('[data-pname],[data-pid]');
  const nm=clean(player?.name||face.title||row?.dataset.pname||row?.dataset.pid);
  if(!nm)return;
  const uid=row?.dataset.puid||row?.dataset.puid0;
  const roster=S.data?.squad||[];
  const p=player||(uid&&roster.find(p=>String(p.id)===uid))||roster.find(p=>clean(p.name)===nm);
  const n=hash(nm);
  face.dataset.pxFace=String(n);
  const no=String(p?.number??'');
  face.dataset.pxShirt=/^[0-9]{1,3}$/.test(no)&&+no>0?no:'–';
  face.dataset.pxInitials=initials(nm);
  face.style.setProperty('--sx',(0.5+33*(n%4))+'%');
  face.style.setProperty('--sy',(0.5+33*Math.floor(n/4))+'%');
  if(!face.hidden&&preference==='pixel')loadArt();
 }
 function reportPhotos(){
  if(photoFrame||!host||page!=='squad@list'||document.hidden)return;
  photoFrame=requestAnimationFrame(()=>{
   photoFrame=0;
   const summary=host?.querySelector('[data-photo-count]');
   if(!summary)return;
   let actual=0,alt=0;
   for(const pic of host.querySelectorAll('.px-pic')){
    const img=pic.querySelector('img');
    if(img&&!img.hidden&&img.complete&&img.naturalWidth>=8&&img.naturalHeight>=8){actual++;pic.title='그래픽 팩 사진'}
    else if(!img||img.hidden){alt++;pic.title='사진 없음 · '+labels[preference]}
   }
   const str='현재 페이지　사진 '+actual+'명　·　'+labels[preference]+' '+alt+'명';
   if(summary.textContent!==str)summary.textContent=str;
  });
 }
 function sourceEvent(e){
  const img=e.target;
  if(img.tagName!=='IMG'||!img.getAttribute('src')?.startsWith('/img/face/'))return;
  const face=img.nextElementSibling;
  if(!face?.classList.contains('initials'))return;
  if(special&&/^#[0-9a-f]{6}$/i.test(S.data?.color)){
   const c=S.data.color;
   body.style.setProperty('--pt-kit',c);
   const [r,g,b]=c.match(/[0-9a-f]{2}/gi).map(x=>parseInt(x,16));
   body.style.setProperty('--pt-trim-color',r*.299+g*.587+b*.114>148?'#21182e':'#fff7dc');
  }
  if(e.type==='error'||img.naturalWidth<8||img.naturalHeight<8){
   img.hidden=true;face.hidden=false;stamp(face);
   if(preference==='pixel')loadArt();
  }
  if(img.closest('#pxStage'))reportPhotos();
 }
 function faces(live){
  const drawer=by('drawer');
  if(drawer&&!drawer.hidden)drawer.querySelectorAll('.pd-face.initials:not([data-px-face])').forEach(n=>stamp(n,S.player?.row));
  if(live)return;
  by('main')?.querySelector('.view.on')?.querySelectorAll('.jback.initials[title]:not([hidden]):not([data-px-face]),tr[data-pid] .initials:not([hidden]):not([data-px-face])').forEach(n=>stamp(n));
 }
 function choose(k){
  if(!modal)return;
  for(const card of modal.querySelectorAll('[data-choice]')){
   const checked=card.dataset.choice===k;card.setAttribute('aria-pressed',String(checked));
   card.querySelector('.pt-check').textContent=checked?'선택됨':'';
  }
 }
 function dismiss(back=true){
  const pane=modal;modal=null;
  if(pane){if(pane.open)pane.close();pane.remove()}
  if(back&&origin?.isConnected)origin.focus({preventScroll:true});
  origin=null;
 }
 function configure(from){
  if(modal)return;
  origin=from;
  const p=arr(S.data?.squad).find(p=>p.name&&p.number===9)||arr(S.data?.squad).find(p=>p.number&&p.name);
  const sample=p||{name:'김민우',number:9};
  const pane=modal=document.createElement('dialog');
  pane.id='ptPortraits';pane.setAttribute('aria-labelledby','ptPortraitTitle');pane.setAttribute('aria-describedby','ptPortraitDesc');
  pane.innerHTML='<header><div><small>PIXEL TOWN　/　선수 수첩</small><h2 id="ptPortraitTitle">선수 얼굴 표시</h2></div><button type="button" data-dismiss aria-label="닫기">×</button></header>'+
   '<div class="pt-pad"><p id="ptPortraitDesc"><b>그래픽 팩 사진을 먼저 사용해요.</b> 사진이 없는 선수에게 보여 줄 모습을 고르세요.</p>'+
   '<div class="pt-examples">'+Object.entries(labels).map(([k,v])=>'<button type="button" data-choice="'+k+'"><i class="pt-check"></i><span class="initials" aria-hidden="true"></span><b>'+v+'</b></button>').join('')+'</div>'+
   '<p data-notice>예시 선수　'+esc(clean(sample.name))+'　·　등록된 등번호가 없으면 – 로 표시해요.</p></div>'+
   '<footer><button type="button" data-folder>사진 폴더</button><span></span><button type="button" data-dismiss>취소</button><button type="button" data-apply>선택 적용</button></footer>';
  for(const face of pane.querySelectorAll('.initials'))stamp(face,sample);
  choose(preference);
  if(broken){pane.querySelector('[data-choice="pixel"]').disabled=true;pane.querySelector('[data-notice]').textContent='초상 파일을 찾지 못했어요. 다른 모습을 골라 주세요.'}
  pane.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
  pane.addEventListener('keydown',e=>{if(e.key==='Escape'){e.preventDefault();dismiss()}e.stopPropagation()});
  pane.addEventListener('click',e=>{
   const t=e.target.closest('button');
   if(!t)return;
   if(t.dataset.choice){choose(t.dataset.choice);return}
   const k=pane.querySelector('[aria-pressed="true"]')?.dataset.choice;
   if(t.hasAttribute('data-apply')&&k)applyMode(k,true);
   const pack=t.hasAttribute('data-folder');dismiss();
   if(pack)Y.openFacePack?.();
  });
  body.appendChild(pane);pane.showModal();pane.querySelector('[aria-pressed="true"]')?.focus({preventScroll:true});loadArt();
 }
 function storeChanged(e){if(e.key===faceKey)applyMode(readMode(),false)}
 // The scorer renderer sometimes returns initials without a companion IMG.
 // Only decorate these two fallback tags. Native photos, timing and data are left intact.
 const restore=[];
 function patchCard(){
  const api=Y.mods?.fjcard;if(!api||restore.length)return;
  for(const method of ['goal','calm']){
   const prev=api[method];
   if(typeof prev!=='function')continue;
   function show(d,sh){
    const r=prev.apply(this,arguments);
    try{
     if(!r||sh?.photo||!sh?.who||!r.html?.includes('class="initials '))return r;
     const nm=clean(sh.who),p=(d?.squad||[]).find(s=>s&&clean(s.name)===nm);
     const markup=r.html.replace(/<span class="initials (f7face|fjq-img)"[^>]*>/,(tag)=>{
      const face=document.createElement('span');face.className='initials';stamp(face,p||{name:nm});
      const attr=Array.from(face.attributes).filter(a=>a.name.startsWith('data-px-')).map(a=>a.name+'="'+esc(a.value)+'"').join(' ');
      const painted=tag.replace('style="','style="'+face.style.cssText+' ').replace('<span ','<span '+attr+' ');
      return painted;
     });
     return markup===r.html?r:{...r,html:markup};
    }catch(_){return r}
   }
   try{api[method]=show;restore.push(()=>{if(api[method]===show)api[method]=prev})}catch(_){}
  }
 }
 function onCardModule(e){if(e.target.tagName==='SCRIPT'&&/\/mod-fjcard\.js/.test(e.target.src))patchCard()}
 function connect(){
  document.addEventListener('load',onCardModule,true);patchCard();
  applyMode(readMode(),false);
  document.addEventListener('error',sourceEvent,true);document.addEventListener('load',sourceEvent,true);
  window.addEventListener('storage',storeChanged);
 }
 function disconnect(){
  document.removeEventListener('load',onCardModule,true);
  while(restore.length)restore.pop()();
  dismiss(false);
  document.removeEventListener('error',sourceEvent,true);document.removeEventListener('load',sourceEvent,true);window.removeEventListener('storage',storeChanged);
  if(probe)probe.onerror=null;probe=null;broken=false;
  if(photoFrame)cancelAnimationFrame(photoFrame);photoFrame=0;
  document.querySelectorAll('[data-px-face]').forEach(n=>{delete n.dataset.pxFace;delete n.dataset.pxInitials;delete n.dataset.pxShirt;n.style.removeProperty('--sx');n.style.removeProperty('--sy')});
  delete html.dataset.ptFace;body.style.removeProperty('--pt-kit');body.style.removeProperty('--pt-trim-color');
 }
 return {stamp,portrait,update,stop,faces,configure,connect,disconnect};
})();

    function close(){
      quiet11.stop();visitOwner11='';visitRed11=false;
      clearHome9(true);season127.stop();coins.stop();freezeTown();journey=null;centre.close();styleKey=streetKey='';world.stop();city.stop();stand.stop();places.stop();places.disconnect();
      if(stickOff)stickOff();
      if(root){window.removeEventListener('resize',fit);root.remove();root=null;document.removeEventListener('pointerdown',onOutside,true);document.removeEventListener('keydown',onKey,true);}
      document.querySelectorAll('[data-pt-previous]').forEach(b=>delete b.dataset.ptPrevious);
      delete body.dataset.pt;delete body.dataset.ptRoom;delete body.dataset.ptState;delete body.dataset.ptHall;
      paintKey=badgeKey=roomNow=lastClub='';overview=false;townCanvas4=shield4=null;ptJobs={};
    }
    function badge(d,club,col){
      const b=by('ptBadge'), key=[club,d.hasCrest,col].join('|');
      if(key===badgeKey)return;
      badgeKey=key;
      b.replaceChildren();
      const fallback=document.createElement('span');
      {
        const words=club.trim().split(/\s+/);
        fallback.textContent=(/^[A-Za-z]/.test(club)&&words.length>1?words.map(w=>w[0]).slice(0,2).join(''):Array.from(club).slice(0,2).join('')).toUpperCase();
        fallback.className='pt-monogram';
      }
      b.appendChild(fallback);
      if(d.hasCrest){
        const img=new Image();img.alt='';img.hidden=true;
        img.onload=()=>{if(img.isConnected&&badgeKey===key&&img.naturalWidth){img.hidden=false;fallback.hidden=true;coins.crestReady8()}};
        img.onerror=()=>{img.remove();fallback.hidden=false;};
        b.appendChild(img);img.src='/img/crest?v='+encodeURIComponent(d.club);
      }
    }
    // Re-colour red, maroon and amber kit pixels only inside the marked art regions.
    // Never writes the source files or touches FM. Draw once per room/colour, not per tick.
    function uniform(img,scene,band,color){
      const can=document.createElement('canvas'),w=can.width=img.naturalWidth||img.width,h=can.height=img.naturalHeight||img.height;
      const ctx=can.getContext('2d',{willReadFrequently:true});ctx.drawImage(img,0,0);
      const rgb=color.match(/[0-9a-f]{2}/gi).map(v=>parseInt(v,16));
      const ranges=scene==='rooms-art'?[[.32,.052,.391,.222],[.406,.05,.499,.22],[.513,.05,.611,.22],[.62,.05,.72,.22],[.731,.05,.83,.22],[.844,.05,.935,.22],[.294,.70,.38,.803],[.438,.70,.523,.803],[.725,.70,.815,.803],[.868,.70,.956,.803]]:
          [[.83,0,1,.145],[.2,.15,.93,.215],[.15,.36,1,.665],[0,.855,1,1]];
      const frame=ctx.getImageData(0,0,w,h), p=frame.data;
      const denom=Math.max(92,...rgb), pale=rgb[0]*.28+rgb[1]*.62+rgb[2]*.1>175;
      const trim=pale?[49,55,75]:[237,240,252];
      for(const [x1,y1,x2,y2] of ranges)for(let y=Math.floor(y1*h);y<y2*h;y++)
        for(let x=Math.floor(x1*w);x<x2*w;x++){
          const i=(y*w+x)*4,r=p[i],g=p[i+1],b=p[i+2];
          if(scene!=='stadium-art'&&r>154&&g>104&&b<g*.58&&r>g*1.06&&r<g*1.84){
            const t=.38+.62*g/193;
            for(let c=0;c<3;c++)p[i+c]=Math.min(255,Math.round(trim[c]*t));
            continue;
          }
          if(r<44||r<g*1.4||r<b*1.035||g>145||g>69&&b>60)continue;
          if(scene==='stadium-art'&&g>50&&g>b*1.4)continue;
          const light=Math.min(1.32,r/204);
          for(let c=0;c<3;c++)p[i+c]=Math.min(255,Math.round(light*(14+rgb[c]*220/denom)+Math.max(0,r-205)*.4));
        }
      ctx.putImageData(frame,0,0);return can;
    }
    const g6SeatRuns=style=>style==='large'?[[.195,.399,.367,.324,.246,.474,.386,.423],[.38,.324,.57,.353,.386,.423,.50,.45]]:
        style==='small'?[[.429,.388,.517,.402,.428,.417,.515,.433]]:
        [[.181,.434,.36,.368,.218,.479,.369,.428],[.383,.36,.565,.399,.384,.425,.504,.456]];
    // Printed cards sit on the same deterministic seat grid as venue(). The display
    // uses the usual average-occupancy cue, never a count of today's attendance.
    function g6Section(d,v){
      const n=d.next?.[0],iso=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}(?=$|[T ])/.exec(x)?.[0];
      if(d.archive||fixtureHome(n)!==true||!String(n?.opp||'').trim()||!(v?.ratio>0)||v.avg>v.cap)return 0;
      const date=iso(n.date);
      return date&&date===iso(d.gameDate)&&Number.isFinite(Date.parse(date))&&new Date(date).toISOString().slice(0,10)===date?v.ratio:0
    }
    function g6Stand(p,style,ratio,kit,accent,night){
      const dark=[24,24,46],paper=[255,248,218],light=kitLum(kit)>.43;
      const contrast=light?dark:paper,primary=kitRGB(kit),trim=kitRGB(accent);
      const swatch=[primary,contrast,trim,dark,paper,[132,137,143]],lamp=night?.89:1;
      const heart=['..3333...3333..','.344443.344443.','344444434444443','344442444422443',
                   '344422222222443','344222222222443','.3442222222443.','..34422222443..',
                   '...344222443...','....3442443....','.....34443.....','......343......','.......3.......'];
      const ball=['.....33333.....','...333333333...','..34433333443..','.3444445444443.',
                  '.3444445444443.','334444333444433','333553333355333','333443333344333',
                  '334443333344433','344445545544443','.3445444445443.','.3333444443333.',
                  '..33334443333..','...333555333...','.....33333.....'];
      const runs=g6SeatRuns(style);
      for(let k=0;k<runs.length;k++){
        const [a,b,c,d,e,f,i,j]=runs[k],dr=.006/Math.max(.025,f-b),dt=.004/(c-a);
        for(let r=0,ry=0;r<.95;r+=dr,ry++)for(let t=0,tx=0;t<.98;t+=dt,tx++){
          if(t<.028||r<.04)continue;
          const x=(a+(c-a)*t)*(1-r)+(e+(i-e)*t)*r,y=(b+(d-b)*t)*(1-r)+(f+(j-f)*t)*r;
          const h=(Math.floor(x*893)*17+Math.floor(y*1931)*37)%100;
          if(h>=ratio)continue;
          const u=t*2-1,v=r*2-1,sz=style==='small'?4:6;
          const slope=Math.abs(u)*sz-Math.abs(v)*.85;
          const shade=slope<1.7?0:slope<2.35?1:slope<2.8?2:slope<3.55?0:slope<4.25?1:slope<4.8?2:0;
          const col=swatch[shade],l=(.90+(tx*31+ry*13)%10*.014)*lamp;
          const base=(Math.round(y*563)*900+Math.round(x*900))*4;
          for(let by=0;by<3;by++){
            const lum=by===2?l*.76:l,shine=by===0?29:4;
            for(let m=base+by*3600,n=m+12;m<n;m+=4){
              p[m]=col[0]*lum+shine;p[m+1]=col[1]*lum+shine;p[m+2]=col[2]*lum+shine
            }
          }
        }
        // A single centre cloth continuous across the waving cards. Avoid changing
        // sparse terraces or crossing the narrow roof of the community ground.
        if(style==='small'||ratio<60)continue;
        const glyph=k?ball:heart,scale=style==='large'?3:2;
        const cx=(a+c+e+i)*225,cy=(b+d+f+j)*140.75,tilt=(d-b+j-f)*563/((c-a+i-e)*900);
        for(let y=0;y<glyph.length*scale;y++)for(let x=0;x<glyph[0].length*scale;x++){
          const col=swatch[glyph[Math.floor(y/scale)][Math.floor(x/scale)]];
          if(!col)continue;
          const dx=x-(glyph[0].length*scale>>1),dy=y-(glyph.length*scale>>1);
          const m=(Math.round(cy+dy+dx*tilt)*900+Math.round(cx+dx))*4;
          const l=(1.01+((x*7+y*13)%19===0?.05:0)-(x%scale===0||y%scale===0?.12:0))*lamp;
          p[m]=col[0]*l+7;p[m+1]=col[1]*l+7;p[m+2]=col[2]*l+7
        }
      }
    }
    function venue(img,layer,style,occupancy){
      const can=document.createElement('canvas'),w=can.width=img.naturalWidth,h=can.height=img.naturalHeight;
      const g=can.getContext('2d',{willReadFrequently:true});g.drawImage(img,0,0);
      if(layer){
       // Clip the registered stadium plate to the original site, preserving each skyline.
       const pts=style==='large'?[[.047,.596],[.047,.413],[.067,.38],[.103,.348],[.14,.33],[.21,.306],[.285,.28],[.37,.261],[.463,.248],[.531,.26],[.598,.295],[.657,.348],[.684,.402],[.68,.55],[.54,.65],[.36,.777],[.305,.76]]:
        [[.041,.596],[.041,.404],[.129,.333],[.143,.321],[.244,.291],[.364,.273],[.46,.264],[.574,.292],[.606,.32],[.689,.403],[.679,.55],[.54,.65],[.36,.777],[.305,.76]];
       g.save();g.beginPath();
       pts.forEach(([x,y],i)=>i?g.lineTo(w*x,h*y):g.moveTo(w*x,h*y));g.closePath();g.clip();
       g.drawImage(layer,0,h*.2,w*.7,h*.6);g.restore();
       if(style==='small'){
        // Restore the lamp supports where the roof has been replaced with terraces.
        for(const [x,y,y2] of [[.154,.29,.37],[.355,.271,.34],[.58,.263,.375]]){
         g.fillStyle='#524355';g.fillRect(Math.round(x*w),Math.round(y*h),3,Math.round((y2-y)*h));
         g.fillStyle='#e8d4b8';g.fillRect(Math.round(x*w),Math.round(y*h),1,Math.round((y2-y)*h));
        }
       }
      }
      if(occupancy!=null&&occupancy<99){
       // Deterministic seating pattern. The unoccupied fraction never changes match data.
       const runs=g6SeatRuns(style);
       for(const [a,b,c,d,e,f,i,j] of runs){
        for(let r=0;r<1;r+=.006/Math.max(.025,f-b))for(let t=0;t<1;t+=.004/(c-a)){
         const x=(a+(c-a)*t)*(1-r)+(e+(i-e)*t)*r,y=(b+(d-b)*t)*(1-r)+(f+(j-f)*t)*r;
         if((Math.floor(x*893)*17+Math.floor(y*1931)*37)%100<occupancy)continue;
         g.fillStyle='#372839e0';g.fillRect(Math.round(x*w),Math.round(y*h),Math.ceil(.004*w),Math.ceil(.005*h));
        }
       }
      }
      return can;
    }
    // Coordinates are in the original 900 × 563 town plate, including the kerbs.
    const lots4=[[519,442,94,97],[111,513,134,137],[770,499,86,90]];
    function districtBase(g,source,sheet,tiles,lv,wins){
      const restore=pts=>{
        g.save();g.beginPath();for(const [x,y] of pts)g.lineTo(x,y);
        g.closePath();g.clip();g.drawImage(source,0,0,900,563);g.restore()
      };
      for(const [n,[x,y,w,h]] of lots4.entries()){
        if(lv<n+2&&!(n===2&&wins))continue;
        const floor=u=>g.drawImage(tiles,u,n*96,196,96,x-98,y-47,196,96);
        g.imageSmoothingEnabled=false;if(tiles?.naturalWidth)floor(0);
        // A single resampling of the brickwork. Retain the step edges from the original.
        g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
        if(n===2&&!wins)g.filter='grayscale(0.95) sepia(0.18) brightness(0.87)';
        g.drawImage(sheet,n*185,0,185,185,x-w/2,y-h+2,w,h);
        g.filter='none';g.imageSmoothingEnabled=false;if(tiles?.naturalWidth)floor(196);
        if(n===0){
          restore([[414,419],[477,439],[477,380],[485,380],[485,442],[506,449],[502,463],[490,491],[416,459]]);
          restore([[522,454],[620,487],[613,515],[517,482]]);
          // Return the stone gateposts to the near side of the path.
          for(const [a,b] of [[501,446],[522,453]]){
            for(const [dx,dy,l,h,c] of [[-3,0,7,21,'#422538'],[-2,1,5,19,'#a57760'],[-2,2,2,17,'#e0b88b'],[-4,-1,9,3,'#68414a'],[-4,-2,9,2,'#ffdb9e'],[-2,-6,5,4,'#694146'],[-1,-6,3,3,'#fff19d']]){
              g.fillStyle=c;g.fillRect(a+dx,b+dy,l,h)
            }
            for(let i=4;i<19;i+=4){g.fillStyle='#795146';g.fillRect(a-2,b+i,5,1)}
          }
        }else if(n===1){
          restore([[0,440],[27,442],[33,450],[43,450],[51,456],[61,459],[68,469],[73,485],[64,503],[53,514],[0,517]]);
          restore([[0,502],[47,507],[48,498],[55,497],[55,510],[89,520],[109,530],[122,534],[154,550],[156,562],[0,563]]);
        }else{
          restore([[736,517],[799,539],[797,453],[799,451],[799,444],[805,444],[805,451],[840,461],[842,545],[830,563],[732,563]])
        }
      }
    }
    const kitRGB=c=>c.match(/[a-f\d]{2}/ig).map(x=>parseInt(x,16));
    const kitLum=c=>kitRGB(c).reduce((a,v,i)=>a+[.2126,.7152,.0722][i]*(v<=10?v/3294.6:((v+14.025)/269.025)**2.4),0);
    function trimFor(kit,alt){
      if(/^#[a-f\d]{6}$/i.test(alt||''))return alt;
      return kitLum(kit)>.18?'#142137':'#fff5cf'
    }
    // gfx8: projected standing seams follow the roof pitch on each registered plate.
    // Each pair is [primary, trim]; the existing town pass lights the material once.
    function seams8(z,park,rgb,trim,ice){
      const palette=[];
      const shades=tones=>{
        for(const [shade,rim] of tones)for(const c of [rgb,trim]){
          const s=ice?shade*.88:shade,t=ice?rim+17:rim;
          palette.push([Math.min(248,c[0]*s+t),Math.min(246,c[1]*s+t),Math.min(247,c[2]*s+t+4)])
        }
      };
      shades([[.66,18],[.82,21],[.87,24],[.82,47],[.51,12],[.57,18],[.70,12]]); // 8–21: metal and fascia
      palette.push([242,250,255],[186,212,238],[214,231,252],[51,43,65]); // 22–25: snow lip and drip edge
      shades([[.75,34],[.88,42],[.83,71],[.77,17]]); // 26–33: specular bands
      // Pairs of upper and lower contours at the plate's native 900 × 563.
      // Course position is measured along the pitch of the metal sheets.
      const plane=(path,dx,dy,slope,lo,hi,lo2=0,hi2=0,wall=false)=>{
        for(let j=1;j<path.length;j++){
          const [x0,a,b]=path[j-1],[x1,c,d]=path[j],r=1/(x1-x0);
          for(let x=x0;x<x1;x++){
            const t=(x-x0)*r,top=Math.round(a+(c-a)*t),bottom=Math.round(b+(d-b)*t);
            const axis=x+dx+dy*x,cap=ice&&!wall?2+Number((x>>4)%6===2):0;
            for(let y=top;y<=bottom;y++){
              const u=Math.round(axis+slope*y),stripe=+(u>=lo&&u<hi||u>=lo2&&u<hi2);
              const edge=y-top,lip=bottom-y;
              let tone;
              if(ice&&(edge<cap||lip<2&&!wall||wall&&!edge))tone=edge===cap-1?23:lip===1?24:22;
              else if(!edge||!lip)tone=wall?25:8+stripe;
              else if(wall){
                const rim=lip===1||edge===1;
                tone=rim?20+stripe:edge===3?12+(1-stripe):u%19<2?16+stripe:18+stripe
              }else{
                const rib=u%12;
                // Reflected light bleaches the upper part of each rib, down to a dark drip edge.
                tone=(edge===1||lip===1?30:rib===0?8:rib===1?14:edge<4?26:lip<4?32:
                  rib===6?26:edge<lip*.72?28:rib<6?12:10)+stripe
              }
              z[y*900+x]=tone
            }
          }
        }
      };
      if(park==='small'){
        plane([[372,211,212],[383,198,214],[470,207,224],[478,208,214]],-84,-.056,.56,415,435);
        plane([[191,232,234],[207,229,240],[235,224,234],[249,231,231]],252,-.18,-.88,209,221);
        plane([[535,239,241],[561,232,246],[577,238,239]],-198,.16,.46,550,557);
        plane([[408,346,348],[427,339,354],[445,331,347],[457,342,342]],370,-.28,-.75,415,421,428,434)
      }else if(park==='large'){
        // Continuous engineered arc on the silver bowl; ribs remain visible on either side.
        const arc=[[58,234],[85,259],[135,280],[184,297],[240,312],[284,319],[319,320],[357,315],[422,296],[509,264],[567,243],[600,227]];
        plane(arc.map(([x,y])=>[x,y-12,y]),0,0,0,223,251,390,418);
        plane(arc.map(([x,y])=>[x,y-10,y-7]),0,0,0,0,900)
      }else{
        plane([[146,214,236],[303,181,203],[327,196,198]],269,-.23,-1.09,179,202,242,260);
        plane([[334,184,187],[352,169,190],[518,186,207]],-94,-.07,.7,405,426,482,490);
        plane([[75,249,249],[95,243,256],[130,245,266],[151,247,273],[177,254,280],[216,266,269]],-124,-.165,.6,98,117,180,199);
        plane([[359,323,336],[568,251,263],[606,239,250]],0,0,0,412,438,476,507,true);
        plane([[308,309,309],[359,292,324],[565,225,254],[607,238,240]],367,-.3,-.89,384,405,449,477);
        plane([[152,321,334],[237,346,359]],0,0,0,159,165,224,230,true)
      }
      return palette
    }

    function stripes4(z,park,lv,wins){
      const band=(points,type=2)=>{
        for(let i=1;i<points.length;i++){
          const [x,a,b]=points[i-1],[t,c,d]=points[i];
          for(let j=x;j<t;j++){
            const u=(j-x)/(t-x);
            const l=Math.round(a+(c-a)*u),end=Math.round(b+(d-b)*u);
            for(let y=l;y<=end;y++)z[y*900+j]=type
          }
        }
      };
      const patch=(x,y,w,h,type=3)=>band([[x,y,y+h-1],[x+w,y,y+h-1]],type);
      if(park==='large'){
        band([[143,210,234],[157,199,249],[185,189,266],[203,184,278],[271,173,258],[349,167,242],
          [426,170,263],[456,175,260],[517,189,235],[534,205,220]],6);
        band([[183,181,184],[265,161,164],[312,155,158]],4);
        band([[322,154,157],[350,150,153],[420,153,156],[494,163,166],[510,169,172]],4)
      }else if(park==='small'){
        band([[373,198,214],[395,200,218],[485,209,225]],2);
        band([[378,214,239],[476,223,250]],6);
        band([[183,234,249],[228,223,232],[252,232,239]]);
        band([[82,286,297],[143,304,319]],1);band([[510,307,319],[578,281,296]],1);
        band([[406,346,353],[446,333,344],[459,341,346]]);
        patch(16,272,17,27);patch(355,333,19,20)
      }else{
        band([[141,214,239],[325,179,202]]);band([[333,169,190],[523,187,209]]);
        band([[134,235,256],[181,227,281],[332,201,243],[352,192,242],[462,200,264],[520,205,242]],6);
        band([[68,247,254],[106,237,266],[175,253,286],[216,269,279]]);
        band([[306,308,311],[358,291,331],[566,223,262],[607,235,251]]);
        band([[176,299,314],[265,328,344],[309,331,337]],6);
        band([[151,320,335],[254,352,370]],2);patch(17,269,16,24);patch(606,286,14,20)
      }
      if(lv<3)patch(105,449,31,57);if(lv<2)patch(484,388,32,40);patch(802,450,35,43);
      if(lv>=2){patch(519,348,17,16);patch(509,380,19,14)}
      if(lv>=3){patch(78,448,12,35);patch(146,436,12,32)}
      if(lv>=4||wins)patch(765,464,11,15)
    }
    let shield4=null,townCanvas4=null;
    // The existing badge is the only decoder/request. Late load touches just the inset.
    function gate4(canvas,decor,kit,park,night){
      const g=canvas.getContext('2d'),x=park==='large'?320:300,y=park==='small'?382:park==='large'?349:347;
      const trim=decor.accent,paper=kitLum(kit)>.18?'#0b192c':'#fffae9',ink='#231d32';
      const r=(a,b,w,h,c)=>{g.fillStyle=c;g.fillRect(a,b,w,h)};
      const stone=night?'#957670':'#b27452';
      g.save();g.translate(x,y);
      // Masonry arch, deep shadow, metal jambs, bolt caps and a short projecting cornice.
      const ht=park==='small'?40:69,top=ht-24;
      for(const i of [-1,1]){
        const a=i<0?-21:15;
        r(a,top,7,24,ink);r(a+1,top+1,5,22,stone);r(a+1,top+1,2,22,trim);
        r(a+3,top+1,2,20,kit);r(a-1,ht-4,9,4,ink);r(a,ht-4,7,2,stone);
        r(a-2,top,10,3,'#f4c377');r(a+1,top+5,3,5,'#ffe7a1')
      }
      for(let i=-22;i<=22;i++){
        const a=top-Math.floor(Math.sqrt(484-i*i)*.4);
        r(i,a,1,10,ink);r(i,a+1,1,7,kit);r(i,a+6,1,2,trim);
        if(i%7===0)r(i,a+2,1,3,'#ffeba766')
      }
      if(park==='small')g.translate(0,-22);
      g.transform(1,.044,0,1,0,0);
      r(-18,2,39,39,'#180f247e');r(-19,-1,38,39,ink);r(-18,0,36,37,'#ffdc91');
      r(-17,1,34,35,'#5d3a40');r(-16,2,32,32,kit);r(-15,3,30,30,'#171c2cc9');
      for(const a of [-17,15])for(const b of [1,34])r(a,b,2,2,'#fff2ba');
      const pic=decor.badge;
      let ok=false;
      if(pic?.complete&&pic.naturalWidth&&pic.naturalHeight){
        try{
          const c=shield4??=document.createElement('canvas');c.width=c.height=24;
          const ctx=c.getContext('2d'),s=23/Math.max(pic.naturalWidth,pic.naturalHeight);
          const w=Math.max(1,Math.round(pic.naturalWidth*s)),h=Math.max(1,Math.round(pic.naturalHeight*s));
          ctx.imageSmoothingQuality='high';ctx.drawImage(pic,(24-w)>>1,(24-h)>>1,w,h);
          g.imageSmoothingEnabled=false;g.drawImage(c,-15,3,30,30);ok=true
        }catch(_){}
      }
      if(!ok){
        r(-14,4,28,28,kit);r(-13,5,26,1,paper);r(-13,30,26,1,paper);
        g.font='900 14px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=paper;g.fillText(decor.initials||'FC',0,19,26)
      }
      r(-16,2,32,2,'#fffad844');r(-17,32,34,2,'#351a2b50');if(night)r(-15,4,30,27,'#829bde27');
      g.restore()
    }
    function canopy4(g,kit,trim,night){
      // Foreground club pennant. Carry the same seams onto the storefront's fabric.
      for(let i=0;i<18;i++){
        const y=389+Math.round(i*.28+Math.sin(i*.3)*.9);
        for(const [v,h,c] of [[0,22,'#30223b'],[1,20,kit],[8,6,trim],[1,1,'#ffefbaaa'],[18,3,'#220f354a']]){
          g.fillStyle=c;g.fillRect(484+i,y+v,1,h)
        }
        if(i>11){g.fillStyle='#0a123833';g.fillRect(484+i,y,1,22)}
      }
      for(let i=-14;i<=14;i++){
        const x=518+i,t=412+Math.round(i*.105),c=((i+14)/4|0)%2?trim:kit;
        g.fillStyle='#35243c';g.fillRect(x,t,1,9);
        g.fillStyle=c;g.fillRect(x,t+1,1,5);g.fillStyle='#ffeab34d';g.fillRect(x,t+1,1,1);
        g.fillStyle='#35132a63';g.fillRect(x,t+5,1,2);
        g.fillStyle=night?'#ffdf83':'#ffe5b3';if(i%4)g.fillRect(x,t+7,1,1)
      }
    }
    // Only an observed increase for the same job, club and rating scale can open the ribbon.
    let ptJobs={};
    function worksModel(d,v){
      const w=d?.works,arr=x=>Array.isArray(x)?x:[],str=x=>typeof x==='string'?x.trim():'';
      if(!w){if(ptJobs.id)ptJobs={};return []}
      const day=x=>{
        const t=str(x).split(/[T ]/)[0],n=/^\d{4}-\d\d-\d\d$/.test(t)?Date.parse(t):NaN;
        return isFinite(n)&&new Date(n).toISOString().slice(0,10)===t?n/864e5:null
      };
      const now=day(d?.gameDate),id=JSON.stringify([d?.career,d?.club]);
      if(d?.archive||!d?.club||now===null)return [];
      if(ptJobs.id!==id||now<ptJobs.day)ptJobs={id};
      const before=ptJobs.jobs||new Map(),jobs=new Map(),panels={};
      ptJobs={id,day:now,jobs};
      const until=n=>{
        const left=n-now;
        if(!left)return '오늘 완공 예정';
        if(left<30)return '완공까지 '+left+'일';
        const a=new Date(now*864e5),b=new Date(n*864e5);
        const m=(b.getUTCFullYear()-a.getUTCFullYear())*12+b.getUTCMonth()-a.getUTCMonth();
        return '완공까지 '+Math.max(1,m+(b.getUTCDate()>a.getUTCDate()?1:0))+'개월'
      };
      const skip=/취소|거절|반려|보류|철회|중단|검토|거부|기각|대기|중지|부결|cancel|reject|declin|refus|denied|denial|withdraw|hold|pause|pending|suspend|delay|not started|not approved/i;
      const done=/완공|완료|준공|complete|finish/i;
      for(const x of arr(w.stadium)){
        const detail=str(x?.text)||str(x?.short);
        if(detail&&!skip.test(detail)&&!done.test(detail))panels.stadium={kind:'stadium',label:'구장 공사 계획'}
      }
      for(const x of arr(w.board)){
        const kind=x?.kind,name=str(x?.name);
        if(!['training','youth','stadium'].includes(kind)||!name)continue;
        const state=str(x.status)+' '+str(x.outcome),start=day(x.start),end=day(x.end);
        if((x.start&&start===null)||(x.end&&end===null)||(start!==null&&(now<start||end!==null&&start>end))||skip.test(state))continue;
        const running=/진행\s*(중|중인)|공사\s*중|건설\s*중|착공|in[ -]?progress|under[ -]?(construction|way)|ongoing|work started/i.test(state);
        if(!running&&/예정|scheduled|planned/i.test(state))continue;
        if(!running&&!done.test(state)&&!(start!==null&&/승인|수락|approved|accepted|granted/i.test(state)))continue;
        const src=d.facilities||{},raw=src[kind+'Rating']??src[kind]?.rating??src[kind]?.Rating;
        const direct=Number.isFinite(raw)&&raw>0,value=direct?raw:v?.[kind]?.step;
        const key=JSON.stringify([kind,name,start,end,direct]),rec=before.get(key)||{};
        if(value>0&&Number.isFinite(value)){
          if(end!==null){
            if(now>end&&rec.checked==null)rec.checked=now;
            if(now>=end&&rec.active&&rec.value<value&&rec.opened==null&&(rec.checked==null||rec.checked===now))rec.opened=now;
            if(now<=end&&!done.test(state))rec.active=true
          }
          rec.value=value
        }
        jobs.set(key,rec);
        const cut=rec.opened===now&&value>0;
        if(!cut&&(done.test(state)||end!==null&&now>end))continue;
        const prev=panels[kind];
        if(!cut&&prev&&(prev.cut||prev.end!=null&&(end==null||end>=prev.end)))continue;
        panels[kind]={kind,cut,end,label:cut?'완공 · 테이프 커팅':end===null?'공사 중':until(end)}
      }
      return Object.values(panels)
    }
    function siteArt(g,cut,kit,night){
      const ink='#18263a',gold=night?'#ffaf39':'#ffbf3e',rust='#ae4f24',steel='#94b0ba',light=night?'#fff5a1':'#fff3cf',red='#f34146';
      const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)};
      const b=(x,y,w,h,c)=>{r(x-1,y-1,w+2,h+2,ink);r(x,y,w,h,c)};
      const line=(x,y,a,z,c,n=1)=>{
        const d=Math.max(Math.abs(a-x),Math.abs(z-y));
        for(let j=0;j<=d;j++)r(x+(a-x)*j/d,y+(z-y)*j/d,n,n,c)
      };
      if(cut){
        for(let i=0;i<35;i++)r(3+i*17%74,30+i*i*7%38,2,i%3?2:4,[gold,red,kit,light][i%4]);
        for(const [x,y] of [[10,79],[21,80],[38,84],[54,87],[67,91]]){
          r(x-5,y,15,3,'#19243896');b(x-3,y-12,6,13,ink);r(x-1,y-4,2,5,steel);
          b(x-4,y-14,8,9,x===38?kit:'#294664');r(x-2,y-14,4,4,light);r(x,y-13,1,6,red);
          b(x-3,y-20,6,6,x%2?'#bc754d':'#ffce9c');r(x-3,y-20,6,2,ink)
        }
        for(const x of [4,74]){
          const y=x<5?81:95;
          b(x-3,y,7,2,gold);b(x-1,y-18,3,18,gold);b(x-2,y-21,5,4,light)
        }
        for(let x=5;x<74;x++){
          const y=65+x*.19+Math.max(0,7-Math.abs(39-x));
          if(x>36&&x<43)continue;
          r(x,y,1,6,'#791f43');r(x,y,1,4,red);r(x,y,1,1,'#ffba93')
        }
        b(33,65,4,4,gold);b(42,65,4,4,gold);
        line(35,69,43,78,light,2);line(43,69,35,78,light,2);r(39,73,2,2,ink);return
      }
      // Tower crane, braced bays, corrugated fence and tipper on the sloping kerb.
      for(let j=0;j<55;j++)r(7+j,83+j*.25,12,4,'#142b4699');
      b(14,6,7,74,gold);r(16,8,3,70,ink);
      for(let y=10;y<72;y+=10){line(15,y,19,y+4,gold);line(19,y+4,15,y+9,gold)}
      line(17,3,64,15,ink);line(17,3,2,15,ink);
      b(1,15,76,6,gold);r(1,17,76,3,rust);
      for(let x=3;x<75;x+=6){line(x,16,x+3,19,light);line(x+3,19,x+5,16,light)}
      b(1,22,10,7,steel);b(21,22,8,9,gold);r(22,23,6,6,ink);r(22,23,5,3,'#87c9da');
      r(16,1,3,3,red);r(17,1,1,1,light);r(60,21,1,20,ink);b(57,20,7,3,rust);
      line(60,40,51,46,ink);line(60,40,69,46,ink);b(49,46,22,3,gold);
      for(let i=0;i<5;i++){
        const x=9+i*12,y=37+i*3;
        b(x,y,1,44,steel);
        if(i===4)break;
        for(let j=0;j<3;j++){
          const a=y+j*12;
          line(x,a,x+12,a+15,ink,2);line(x,a,x+12,a+15,steel);
          line(x,a+12,x+12,a+3,steel);line(x,a,x+11,a+3,ink,3);line(x,a,x+11,a+3,light)
        }
      }
      for(let i=0;i<60;i++){
        const x=i+4,y=67+(i>>2);
        r(x,y,1,16,ink);r(x,y+1,1,13,i%4?'#407484':'#214459');
        r(x,y+1,1,1,light);r(x,y+10,1,3,(i>>2)%2?gold:ink)
      }
      b(12,73,10,8,kit);r(14,75,6,2,light);
      r(41,103,39,3,'#18314aac');b(42,88,34,12,rust);b(42,86,21,10,gold);
      for(let i=0;i<4;i++)r(44+i*5,87,2,7,rust);
      b(64,80,10,18,gold);b(66,82,8,8,'#35667b');r(70,83,4,4,'#a1dcea');
      b(74,91,4,8,gold);r(76,93,2,3,light);r(66,77,4,2,'#ff832c');r(66,77,2,1,light);
      for(const x of [49,69]){b(x-3,97,7,7,ink);r(x-2,98,5,5,steel);r(x-1,99,3,3,ink)}
    }
    function worksPaint(g,model,kit,night){
      const s=model?.find(x=>x.kind==='stadium');if(!s)return;
      g.save();g.translate(129,238);siteArt(g,s.cut,kit,night);g.restore()
    }
    function worksLabels(model){
      const host=root.querySelector('.pt-places');
      host.querySelectorAll('.pt-work').forEach(el=>el.remove());
      for(const {kind,cut,label} of model||[]){
        const box=document.createElement('div'),tag=document.createElement('b');
        box.className='pt-work '+kind+(cut?' cut':'');
        const site=by('ptSite-'+kind),info=site?.hidden?(kind==='youth'?'유스 · ':'훈련 · '):'';
        tag.textContent=info+label;box.append(tag);
        if(site){
          const c=document.createElement('canvas');c.width=80;c.height=108;
          siteArt(c.getContext('2d'),cut,root.style.getPropertyValue('--shirt'),root.dataset.time==='night');box.append(c)
        }
        host.append(box)
      }
    }

    function fixtureHome(n){return yes(n?.home)?true:n?.home===false?false:null}
    function fixtureArt(d){
      const n=d?.next?.[0],day=x=>typeof x==='string'&&/^\d{4}-\d\d-\d\d(?=$|[T ])/.exec(x)?.[0];
      const date=day(n?.date);
      if(!date||date!==day(d.gameDate)||!String(n.opp||'').trim()||!Number.isFinite(Date.parse(date))||new Date(date).toISOString().slice(0,10)!==date)return '';
      const norm=x=>typeof x==='string'?x.normalize('NFKC').toLowerCase().replace(/[-_–—]+/g,' ').replace(/\s+/g,' ').trim():'';
      const c=norm(n.comp);
      if(!c||/friendly|friendlies|친선|평가전|월드\s*컵|world cup|아시[아안]|아프리카|북중미|\b(?:afc|caf|concacaf|asian|african|fifa|conmebol|international)\b/.test(c))return '';
      const euro=/\b(?:(?:champions|europa|conference) league|uefa super cup|ucl|uel|uecl)\b|챔피언스?\s*리그|유로파|컨퍼런스|uefa 슈퍼컵/.test(c);
      const cup=/\bcup\b|컵|\b(?:copa del rey|dfb pokal|coupe de france|coppa italia|(?:fa|efl) trophy)\b|포칼|코파 델 레이|코파 이탈리아/.test(c);
      if(!euro&&!cup)return '';
      const final=[c,n.stage,n.round,n.stageName,n.roundName,n.phase,n.compStage,n.compRound].some(x=>/결승|\bfinal\b/.test(norm(x)
       .replace(/(?:semi|quarter|eighth|1\/[248]) *finals?|\bfinal (?:round|group|qualif\w*|stage)|(?:준 *|준준 *)결승/g,'')));
      return final?'final':euro?'europe':'cup'
    }
    function fixturePaint(g,kind,kit,accent,night,home,park){
      if(!kind)return;
      const eu=kind==='europe',fin=kind==='final',ink='#17192e',shade='#100e2499',white=eu?'#e3fdff':'#fff4cf';
      const trim=eu?'#65eeff':fin?'#ffe080':'#ffb442',base=eu?'#2d2589':fin?'#432037':'#981f30';
      const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)};
      const halo=(x,y,size,color)=>{
       const a=g.createRadialGradient(x,y,0,x,y,size);
       a.addColorStop(0,color);a.addColorStop(1,color.slice(0,7)+'00');r(x-size,y-size,size*2,size*2,a)
      };
      const star=(x,y)=>{r(x-3,y,7,1,white);r(x,y-3,1,7,white);r(x-1,y-1,3,3,trim)};
      const cup=(x,y)=>{
       r(x-6,y-5,13,4,trim);r(x-5,y-4,11,2,base);r(x-4,y-6,9,6,trim);
       r(x-2,y,5,2,trim);r(x,y+2,1,2,trim);r(x-3,y+4,7,2,trim);
       r(x-4,y-6,9,1,white);r(x-3,y-5,2,4,white)
      };
      for(const [x,y] of [[141,156],[317,143],[520,141]]){
       halo(x,y,eu?62:39,eu?'#48aaffdf':fin?'#ffa238ce':'#ff673591');
       if(eu||fin){
        for(let i=0;i<y;i++)r(x+(x<200?1:-1)*(y-i)*.67,i,2+((y-i)/4|0),1,eu?'#87c6ff44':'#ffe89a55')
       }
       for(let j=0;j<20;j++)r(x-10+4*(j%5),y-7+4*(j/5|0),3,3,j%3?white:trim)
      }
      if(eu)for(let j=0;j<18;j++)star(97+j*29,52+(j*47)%65);
      if(!fin&&!eu)for(const [x,y,w,h] of [[141,156,176,-13],[317,143,203,-2]]){
       for(let i=0;i<w;i++){
        const t=y+h*i/w+17*Math.sin(i*Math.PI/w);
        r(x+i,t,1,1,ink);
        if(i%22===11&&i<w-5){
         r(x+i,t,1,6,ink);r(x+i-3,t+4,7,8,ink);r(x+i-2,t+5,5,6,trim);r(x+i-1,t+6,3,4,white);
         halo(x+i,t+8,night?16:11,'#ffb24bb8')
        }else if(i%22<8)r(x+i,t+1,1,9-Math.abs(4-i%22),i%44<8?kit:base)
       }
      }
      // Two standards support the sloping silk above the right-hand pavement.
      const road=x=>416-(x-345)*.394,top=x=>road(x)-(park==='small'?48:72);
      for(const x of [383,503]){
       const y=top(x),h=Math.round(road(x)-y);
       r(x-2,y-5,5,h+6,ink);r(x-1,y-5,2,h+6,trim);r(x-3,y-7,7,5,ink);
       r(x-2,y-7,5,4,trim);r(x-4,y+h,10,2,shade);r(x-4,y+h-2,8,2,ink);star(x,y-6)
      }
      const y=i=>top(383+i)+Math.sin(i*Math.PI/120)*3;
      for(let i=0;i<=120;i++){
       const x=383+i,t=y(i),j=Math.min(i,120-i);
       r(x,t,1,24,shade);r(x,t,1,21,ink);r(x,t+1,1,19,trim);
       r(x,t+3,1,15,j<14?(j%8<4?kit:accent):base);r(x,t+3,1,2,'#ffffff30');
       if(j%12<9)r(x,t+21,1,6-Math.abs(j%12-4),j%24<10?trim:base)
      }
      const glyph={C:'74447',U:'55557',P:'75744',F:'74744',I:'72227',N:'57775',A:'25755',L:'44447',E:'74747',R:'65765',O:'75557'};
      const text=eu?'EURO':fin?'FINAL':'CUP';
      [...text].forEach((c,j)=>[...glyph[c]].forEach((row,k)=>{
       for(let b=0;b<3;b++)if(row&(4>>b)){
        const x=61-4*text.length+j*8+b*2;r(383+x,y(x)+6+k*2,2,2,white)
       }
      }));
      for(const i of [24,96]){
       const x=383+i,t=y(i)+11;halo(x,t,17,trim+'61');(eu?star:cup)(x,t)
      }
      // A departure coach belongs only to an explicitly away final.
      const fan=(x,y,i)=>{
       const c=i%4===1?base:i%4===2?accent:kit;
       r(x-3,y,9,2,shade);r(x-2,y-5,2,6,ink);r(x+1,y-5,2,6,ink);
       r(x-3,y-10,6,7,ink);r(x-2,y-10,4,6,c);r(x-2,y-9,4,1,trim);
       r(x-2,y-14,4,4,ink);r(x-2,y-12,3,2,i%3?'#ffc893':'#c88454');
       if(i%3===0){
        for(const a of [-4,3])r(x+a,y-15,2,7,ink);
        r(x-5,y-17,11,3,ink);r(x-5,y-16,11,2,c);r(x-3,y-16,2,2,white);r(x+2,y-16,2,2,white)
       }
       if(eu&&i%2)halo(x,y-12,9,'#55ceff9c')
      };
      for(let i=0;i<(fin?6:home?eu?20:13:5);i++){
       const x=fin?352+i*8:368+(i%12)*10+(i>11?6:0);fan(x,road(x)+(fin?8:i>11?10:2)+(i*7)%4,i)
      }
      if(fin&&home===false){
       // Registered at the same curb as #ptBus, facing down the westbound slope.
       g.save();g.translate(422,391);g.scale(-1,1);g.imageSmoothingEnabled=false;
       g.drawImage(roadBody('coach',kit,night),0,0,54,45);g.restore()
      }
      if(home)for(let i=0;i<(eu?7:5);i++)fan(209+i*8,400+i*2.6,i)
    }

    function townStage7(x){return Math.min(5,(x?.lv||1)+Number(x?.avg>=20000)+Number((x?.wins?.length??x?.trophies??0)>0))}
    function village4(x){return '마을 '+townStage7(x)+'/5'}
// One cached lighting pass per plate / kit / weather signature. No per-frame readback.
    function pcMarketDay(d){
      const n=d?.next?.[0];
      if(n?.home!==true||typeof n.date!=='string'||typeof d.gameDate!=='string')return false;
      const day=x=>/^\d{4}-\d\d-\d\d(?=$|[T ])/.exec(x)?.[0],a=day(n.date);
      return !!a&&a===day(d.gameDate)&&Number.isFinite(Date.parse(a))&&new Date(a).toISOString().slice(0,10)===a
    }
    // Home 9. Only arm the current, visible map. No eager image URL, polling or animation loop.
    const siteHome9={
      '01':[813,376,1170,454], '02':[63,350,114,428], '03':[621,339,881,373], '04':[251,381,354,462],
      '05':[136,409,185,500], '06':[674,404,961,493], '07':[357,336,508,406], '08':[816,226,1146,269],
      win:[766,419,1090,518], rise:[319,397,447,482], down:[693,215,973,264], safe:[463,392,652,477],
      derby:[196,428,277,533], final:[395,409,562,508], away:[63,415,103,507]
    };
    const home9Spot=(m,d)=>siteHome9[m==='04'&&d?.next?.[0]?.home===false?'away':m];
    let arm9=null,awake9=false,watch9=false,assets9=Object.create(null),busy9=false,serialHome9=0;
    let visitOwner11='',visitRed11=false; // A loaded plate is eligible only on the next home visit.
    const red9=()=>root?.dataset.home9==='red';
    function watchHome9(on){
      if(watch9===on)return;
      watch9=on;
      for(const name of ['pointerdown','pointermove','keydown','focus','visibilitychange']){
        const owner=name==='visibilitychange'?document:window;
        owner[on?'addEventListener':'removeEventListener'](name,primeHome9,true)
      }
    }
    function clearHome9(all=false){
      arm9=null;watchHome9(false);
      if(all){serialHome9++;awake9=false;busy9=false;assets9=Object.create(null)}
    }
    function available9(plan){
      return plan===arm9&&root?.isConnected&&plan.host===by('ptWorld')&&body.dataset.pt==='map'&&
        plan.key===paintKey&&!busy9&&!document.hidden&&!Y.matchOn?.()&&S.data&&townScope(S.data)===plan.club&&
        !S.data.archive&&S.data.gameDate===plan.date
    }
    function primeHome9(e){
      if(e&&(e.isTrusted===false||e.type==='pointermove'&&!e.movementX&&!e.movementY))return;
      const plan=arm9;if(!plan)return;
      if(!available9(plan)){watchHome9(true);return}
      if(!awake9&&(!e||e.type==='focus'||e.type==='visibilitychange'))return;
      awake9=true;watchHome9(false);
      if(plan.started)return;
      plan.started=true;
      const cache=assets9;
      const read=(name,w,h)=>{
        if(cache[name]!==undefined)return cache[name];
        const img=new Image();
        img.decoding='async';
        return cache[name]=new Promise(resolve=>{
          const done=ok=>{
            img.onload=img.onerror=null;
            const value=ok&&img.naturalWidth===w&&img.naturalHeight===h?img:null;
            cache[name]=value;resolve(value)
          };
          img.onload=()=>done(true);img.onerror=()=>done(false);
          img.src='/pt-'+name+'9.webp'
        })
      };
      // At most one pending read per asset. A changed map, match or club never inherits the old closure.
      Promise.all([plan.red?read('corridor',900,563):null,plan.props?read('street',100,70):null]).then(([plate,sheet])=>{
        if(arm9!==plan)return;
        plan.started=false;
        if(!available9(plan)){watchHome9(true);return}
        clearHome9();
        if(sheet&&plan.props&&pcMarketDay(S.data)){
          paintKey='';art(plan.scene,plan.band,plan.kit)
        }
      })
    }
    function stageHome9(host,key,scene,band,kit,red,props){
      const ready=n=>assets9[n]===null||!!assets9[n]?.naturalWidth;
      if(!red&&!props||(!red||ready('corridor'))&&(!props||ready('street'))){clearHome9();return}
      arm9={host,key,scene,band,kit,red,props,club:townScope(S.data),date:S.data.gameDate};
      if(awake9)primeHome9();else watchHome9(true)
    }
    function switchHome9(red){
      if(red===red9())return;
      if(red)root.dataset.home9='red';else delete root.dataset.home9;
      quiet11.hide();season127.repin();
      if(city.value){
        const v=city.value;
        by('ptLand1').hidden=!red&&v.lv<2;by('ptLand2').hidden=!red&&v.lv<3;
        by('ptLand3').hidden=!red&&v.lv<4&&!v.wins.length
      }
      coins.reseat9();
      if(body.dataset.pt==='map'&&!busy9&&!Y.matchOn?.()){
        streetKey='';street(S.data,!yes(S.data.liveMatch?.match?.live))
      }
    }
    function contact9(g,x,y,w,h,angle){
      g.save();g.translate(x,y);g.transform(1,angle,0,1,0,0);
      for(const [dx,dy,r,alpha] of [[3,1,.49,.28],[0,.2,.43,.56]]){
        g.fillStyle='rgba(49,28,48,'+alpha+')';g.beginPath();g.ellipse(dx,dy,w*r,h*(dx?1:.63),0,0,Math.PI*2);g.fill()
      }
      g.restore()
    }
    function pcMarket(g,d,kit,accent,night,red=false){
      const sheet=assets9.street;
      if(!sheet?.naturalWidth||!pcMarketDay(d))return;
      // The awning and chassis inherit the club fabric. Do not recolour masonry, skin or chrome.
      const tile=document.createElement('canvas');tile.width=100;tile.height=39;
      const t=tile.getContext('2d');t.drawImage(sheet,0,0);
      const rgb=kitRGB(kit),p=t.getImageData(0,0,100,39),a=p.data;
      for(let i=0;i<a.length;i+=4){
        if(!a[i+3]||a[i]<56||a[i]<a[i+1]*1.47||a[i+2]<a[i+1]*.75)continue;
        const l=Math.min(1,a[i]/175),hi=Math.max(0,a[i]-174);
        for(let j=0;j<3;j++)a[i+j]=a[i+j]*.26+(rgb[j]*l+hi)*.74
      }
      t.putImageData(p,0,0);
      const render=(tx,ty,m,sx,w,h)=>{
        g.save();g.translate(tx,ty);g.transform(1,m,0,1,0,0);
        if(!red&&night)g.filter='brightness(.69) saturate(.86)';
        g.drawImage(tile,sx,0,w,h,0,0,w,h);g.restore()
      };
      // Paid items have priority on both plates, at their respective coordinates.
      const [shop,gate]=coins.crowded9(red);
      if(!shop){
        contact9(g,229,394,39,3.7,.24);render(211,363,.118,60,37,31)
      }
      if(!gate){
        const dx=red?0:15,dy=red?0:5;
        contact9(g,365+dx,390+dy,56,4.3,-.34);render(337+dx,360+dy,-.19,0,56,38)
      }
    }
    function pool9(g,x,y,r,a){
      const light=g.createRadialGradient(x,y,0,x,y,r);
      light.addColorStop(0,a);light.addColorStop(1,'#ffc66800');
      g.fillStyle=light;g.fillRect(x-r,y-r,r*2,r*2)
    }
    // Open the ends and lower both terraces without moving the pitch, lamps or street.
    // Reuse rows from this very plate so the trees share the native texture and weather.
    function bowl11(g,img){
      const clip=(points,draw)=>{
        g.save();g.beginPath();for(const [x,y] of points)g.lineTo(x,y);
        g.closePath();g.clip();draw();g.restore()
      };
      g.save();g.imageSmoothingEnabled=false;
      clip([[136,190],[154,188],[192,183],[213,178],[224,164],[253,160],[282,169],[304,172],
        [326,172],[384,166],[400,166],[414,151],[431,158],[462,173],[494,178],[509,177],[509,245],[487,251],[331,231],[195,261],[136,245]],()=>g.drawImage(img,0,10));
      // Tree-lined pedestrian cuts at the corner and either end of the terraces.
      const open=(l,t,w,h,sx,sy)=>{
        clip([[l,t+11],[l+6,t+9],[l+9,t+3],[l+17,t+5],[l+21,t],[l+w-4,t+4],[l+w,t+9],
          [l+w,t+h],[l,t+h]],()=>g.drawImage(img,sx,sy,w,47,l,t,w,h));
      };
      open(149,204,29,47,607,246);
      open(299,182,54,49,636,256);
      open(472,200,27,49,604,249);
      // Concrete parapet and steps, clear of the touchlines.
      const rail=(x,y,w,m)=>{
        g.save();g.translate(x,y);g.transform(1,m,0,1,0,0);
        g.fillStyle='#513c49';g.fillRect(0,-10,w,10);
        g.fillStyle='#a98b82';g.fillRect(0,-7,w,6);
        g.fillStyle='#fff1c8';g.fillRect(0,-10,w,1);g.fillRect(0,-6,w,1);
        for(let i=0;i<w;i+=6){g.fillStyle='#e0b990';g.fillRect(i,-10,1,9)}
        for(let j=0;j<4;j++){
          g.fillStyle=j%2?'#baa898':'#e9dac1';g.fillRect((w>>1)-4-j,-8+j*2,8+2*j,2)
        }
        g.restore()
      };
      rail(149,248,29,.23);rail(299,237,31,-.19);rail(330,231,23,.12);rail(472,249,27,.11);
      // Cap exposed gable ends and the supporting columns.
      for(const [x,y] of [[178,216],[299,198],[353,195],[472,205]]){
        g.save();g.translate(x,y);
        g.fillStyle='#58313d';g.fillRect(-1,-6,3,40);
        g.fillStyle='#ebcfac';g.fillRect(-1,-6,1,40);
        for(const h of [-5,8,23,32]){
          g.fillStyle='#f1d9ae';g.fillRect(-1,h,3,1)
        }
        g.restore()
      }
      g.restore()
    }
    // Keep the native mowing stripes. Cool the yellow clearing and let broken shade
    // reach a little further down the grass from each tree on the north edge.
    function meadow11(p,zones){
      for(let y=299;y<396;y++)for(let x=525;x<704;x++){
        const edge=300+(x-600)*(x<600?-.45:.103),depth=y-edge;
        if(depth<0||y>336+(x-525)*.64||y>390-(x-644)*.41)continue;
        const i=900*y+x,k=i*4,r=p[k],a=p[k+1],b=p[k+2];
        if(a<56||a<r*.87||b>a*.66)continue;
        const dx=(x+4-Math.round(depth*.43))%32-16;
        const shade=depth<20&&depth*depth+dx*dx<276+grain8(x,y)*3.5;
        const f=shade?.76:.93;
        p[k]=r*f*.88;p[k+1]=a*f;p[k+2]=b*f+a*.073;zones[i]=7
      }
    }
    // The building level and the five town stages are separate, just as on the main map.
    function facade11(g,img,kit,decor){
      const town=city.value,stage=town.story?.stage||townStage7(town),lv=decor.lv;
      const brass='#d69a50',bone='#ffeecb',ash='#675059',stone='#b69a8f',deep='#432d3c';
      const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)};
      const slope=(x,y,m,draw)=>{g.save();g.translate(x,y);g.transform(1,m,0,1,0,0);draw();g.restore()};
      const trim=(x,y,m,w,fine)=>slope(x,y,m,()=>{
        r(0,0,w,3,'#51243f9c');r(0,-1,w,2,brass);r(0,-1,w,1,bone);
        if(fine)for(let i=1;i<w-2;i+=6){
          r(i,1,3,4,'#652d3c');r(i,1,2,3,'#c8864a');r(i,1,2,1,bone)
        }
      });
      const canopy=(x,y,m,w)=>slope(x,y,m,()=>{
        r(0,4,w,9,'#361c3a7b');
        for(let i=0;i<w;i++){
          const c=i%8<2?bone:kit,drop=(i%8<2?1:2);
          r(i,0,1,7+drop,c);r(i,6,1,drop+1,'#3416337a');
          r(i,1,1,2,'#ffebae52');r(i,5,1,1,'#ffe4ac78')
        }
        r(0,-1,w,1,brass)
      });
      // Retain the adjoining brickwork and let the arcade gain frames, awnings,
      // threshold stones and finally a continuous cornice.
      if(stage>=2)for(const [x,y] of [[210,356],[241,359],[274,360],[307,359],[335,355]]){
        r(x-1,y,5,27,'#59293790');r(x,y,3,26,'#c78762');r(x,y,1,24,bone);
        for(const h of [0,23]){r(x-1,y+h,5,2,brass);r(x-1,y+h,5,1,bone)}
      }
      if(stage>=3){
        canopy(207,352,.11,66);canopy(274,359,-.04,64)
      }
      if(stage>=4)for(const [x,y,m] of [[212,381,.14],[244,385,.12],[277,389,-.06],[310,387,-.12]]){
        slope(x,y,m,()=>{
          r(-1,1,26,3,ash);r(-1,1,26,2,stone);r(-1,0,26,1,bone);
          for(let i=5;i<25;i+=6)r(i,1,1,2,'#876d6b')
        })
      }
      // Keep the people in front of the new paving.
      if(stage>=4)for(const [x,y,w,h] of [[217,371,14,20],[282,377,20,17]])g.drawImage(img,x,y,w,h,x,y,w,h);
      if(stage>=5)for(const a of [[181,314,.208,106],[287,336,-.19,75],[362,322,-.326,195]])trim(...a,true);
      if(lv>=2){canopy(473,390,.15,24);trim(439,380,.19,32,true);trim(529,391,-.16,60,true)}
      if(lv>=3){trim(74,364,-.115,84,true);trim(74,332,-.115,84,false)}
      if(lv>=4){trim(706,321,.116,50,true);trim(795,332,.145,55,true);canopy(762,374,.1,25)}
      // Recessed arch from the same facade. The raised cup belongs only to clubs
      // with a verified win, never to an unqualified base illustration.
      g.save();g.beginPath();g.moveTo(759,359);g.lineTo(759,342);
      g.bezierCurveTo(761,321,787,323,791,342);g.lineTo(791,363);g.closePath();g.clip();
      g.drawImage(img,759,366,32,32,759,324,32,39);
      trim(759,358,.12,32,false);g.restore();
      if(town.wins.length){
        const x=804,y=431;
        contact9(g,x,y,17,2,.15);
        slope(x,y,.14,()=>{
          r(-8,-3,16,4,ash);r(-8,-4,15,2,bone);r(-7,-2,11,1,stone);
          r(-6,-10,12,7,ash);r(-5,-9,8,5,stone);r(-3,-8,5,3,brass);
          r(-7,-12,14,3,deep);r(-7,-12,13,2,bone);
          r(-4,-14,8,2,brass);r(-1,-19,3,5,'#b37838');r(-1,-19,1,6,bone);
          r(-10,-26,20,7,'#875738');r(-9,-26,18,5,'#ffd479');r(-8,-25,16,3,deep);
          r(-6,-27,12,7,'#774335');r(-5,-26,9,7,'#c27630');r(-3,-20,7,3,'#87442a');
          r(-7,-28,14,2,'#ffd172');r(-6,-28,9,1,bone);r(-4,-26,2,5,bone);r(-2,-21,4,2,'#edb64c');r(-3,-24,3,5,'#ffd667');
          r(-1,-27,2,1,'#fff8da');r(-2,-25,1,4,bone);r(2,-25,1,4,'#e4a044')
        })
      }
      // New arrivals in the west shop and actual academy debuts under the east eaves.
      const rack=(x,y,m,count)=>{
        if(!count)return;
        const n=Math.min(count,3),w=10*n+5;
        slope(x-w/2,y,m,()=>{
          r(-1,-1,w+2,18,ash);r(0,0,w,15,deep);r(1,1,w-2,12,'#223c46');
          r(0,0,w,1,brass);r(-1,14,w+2,1,bone);
          for(let i=0;i<n;i++){
            const u=3+10*i;r(u+3,2,2,3,brass);r(u,5,9,4,kit);r(u+2,5,5,8,kit);
            r(u,5,9,1,'#fff3dc81');r(u+3,5,3,1,decor.accent);r(u+2,11,5,1,decor.accent)
          }
          r(2,2,1,10,'#ecf7ff59')
        })
      };
      rack(119,340,-.09,town.story?.rack?.length);
      rack(814,213,.065,town.story?.debut?.length);
      for(const [x,y,facility] of [[647,202,town.training],[777,213,town.youth]]){
        if(facility?.step>=2)trim(x,y,.06,69,facility.step>=3);
        if(facility?.step===4)trim(x+4,y-8,.06,58,false)
      }
      for(const {kind,cut} of decor.works||[]){
        const [x,y,s]=kind==='stadium'?[146,223,.5]:kind==='training'?[611,198,.33]:[757,208,.33];
        g.save();g.translate(x,y);g.scale(s,s);siteArt(g,cut,kit,false);g.restore()
      }
    }
    // Registered 900 x 563 hill plate. Weather is the same one-time grade as other maps.
    function corridor9(img,v,kit,decor){
      const can=document.createElement('canvas');can.width=900;can.height=563;
      const g=can.getContext('2d',{willReadFrequently:true}),d=S.data;
      const night=v.hour==='night',gold=v.hour==='gold',wet=v.effect==='rain',snow=v.effect==='snow',ice=v.s==='winter'||snow;
      g.drawImage(img,0,0);
      bowl11(g,img);
      facade11(g,img,kit,decor);
      pcMarket(g,d,kit,decor.accent,night,true);
      const pixels=g.getImageData(0,0,900,563),p=pixels.data,primary=kitRGB(kit),secondary=kitRGB(decor.accent);
      const zones=new Uint8Array(900*563);
      meadow11(p,zones);
      // Follow scarlet cloth and seats only. The historic brick, grass, roof highlights and neutral shirts stay intact.
      for(const [l,t,r,b] of [[68,180,541,248],[171,248,293,264],[293,240,568,320],[176,308,514,368],[0,427,899,490]]){
        for(let y=t;y<b;y++)for(let i=y*900+l;i<y*900+r;i++){
          const k=i*4,a=p[k],u=p[k+1],z=p[k+2];
          if(a>=72&&a>u*1.6&&z>u*.99&&a>z*1.3&&u<138)zones[i]=1
        }
      }
      for(let y=0;y<563;y++)grade8(y,p,zones,primary,secondary,[],wet,night,gold,ice,snow,v.s==='fall',v.s==='spring',false);
      g.putImageData(pixels,0,0);
      if(night||gold){
        for(const [x,y] of [[145,160],[309,154],[500,154],[635,190],[760,199],[872,204]])pool9(g,x,y,night?41:21,night?'#fff8d8cd':'#fff8db65');
        for(const [x,y] of [[110,384],[489,409],[772,393],[350,373],[220,370],[516,387],[657,386]])pool9(g,x,y,21,'#ffc57380')
      }
      if(v.effect==='mist'){g.fillStyle='#ccd8ed31';g.fillRect(0,0,900,563)}
      if(wet)rain7(g,night,kit,decor.accent);
      if(decor.mood)season127.ink(g,decor,kit,decor.accent,'small',ice,true);
      const edge=g.createLinearGradient(0,0,0,563);
      edge.addColorStop(0,'#10212b4a');edge.addColorStop(.29,'#0c242700');edge.addColorStop(.7,'#18112400');edge.addColorStop(1,'#1a122a40');
      g.fillStyle=edge;g.fillRect(0,0,900,563);
      // Use the HUD's existing image, including a late load. An older scene must
      // never stamp its crest on the current plate or trigger another art pass.
      const badge=decor.badge,serial=serialHome9,key=paintKey;
      const crest=()=>{
        if(!badge?.naturalWidth||!badge.naturalHeight)return;
        g.save();
        for(const [x,y,w,c] of [[252,337,12,'#372139c9'],[251,335,12,'#653840'],[251,336,11,'#dfae5b'],[251,337,10,'#fff1d1']]){
          g.beginPath();g.moveTo(x-w,y);g.lineTo(x+w,y);g.lineTo(x+w,y+17);
          g.lineTo(x+w-2,y+20);g.lineTo(x,y+23);g.lineTo(x-w+2,y+20);g.lineTo(x-w,y+17);
          g.closePath();g.fillStyle=c;g.fill()
        }
        const f=18/Math.max(badge.naturalWidth,badge.naturalHeight),w=badge.naturalWidth*f,h=badge.naturalHeight*f;
        g.drawImage(badge,251-w/2,347-h/2,w,h);
        if(night){g.fillStyle='#211a435a';g.fillRect(240,335,22,23)}
        g.restore()
      };
      if(badge?.complete)crest();
      else badge?.addEventListener('load',()=>{
        if(serial===serialHome9&&root&&red9()&&paintKey===key&&badge.isConnected&&can.parentNode===by('ptWorld'))crest()
      },{once:true});
      return can
    }



    // gfx7 · a shop window on the facade, or a stand in the same lot before it opens.
    // Only dated signings contribute a shirt. Colours are decorative.
    function window7(g,count,kit,trim,night,lv){
      g.save();g.translate(110,lv>=3?462:455);
      const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
      const iron='#211b35',oak=night?'#743e35':'#ab5341',brass='#e79a47',milk='#fff1c3',aqua='#79e6ce';
      const w=10*count+7;
      if(lv<3){
        for(const x of [-w+3,w-6]){r(x,6,4,17,iron);r(x+1,7,1,14,brass);r(x-3,22,10,2,iron)}
      }
      // A gentle climb echoes the sill behind the jersey rack.
      g.transform(1,-.17,0,1,0,0);
      r(-w-2,-16,2*w+4,34,iron);r(-w,-15,w*2,31,oak);
      r(1-w,-13,w*2-2,28,brass);r(2-w,-12,w*2-4,26,iron);r(3-w,-11,w*2-6,24,night?'#214155':'#355867');
      r(4-w,9,w*2-8,4,'#18243c');r(-w-2,15,w*2+4,1,milk);
      for(let j=0;j<count;j++){
        const x=j*20-10*(count-1),a=j===1?trim:kit,b=j===1?kit:trim;
        r(x-9,-10,18,20,'#10263c');r(x-7,-10,14,1,milk);
        r(x-2,-9,5,1,brass);r(x+1,-8,2,2,brass);r(x,-6,1,2,brass);
        r(x-8,-3,16,6,iron);r(x-6,-5,12,14,iron);
        r(x-7,-3,14,5,a);r(x-5,-4,10,12,a);r(x-3,-4,6,1,milk);
        r(x-2,-3,4,1,b);r(x-7,0,3,2,b);r(x+4,0,3,2,b);
        r(x-5,6,10,2,b);r(x+2,-1,2,2,milk);r(x-5,-3,2,9,'#ffffff32');
        r(x+3,2,2,5,'#180c284a');r(x-5,11,10,1,aqua);
        r(x-9,-7,1,11,'#e3fffe91');r(x-8,-1,1,5,'#e3fffe40');
      }
      r(-w-3,-17,2*w+6,5,iron);r(-w-2,-16,2*w+4,2,milk);
      for(let i=-w;i<w;i+=5){r(i,-15,4,3,((i+w)/5)%2?kit:brass);r(i,-12,4,1,iron)}
      r(-w-4,-18,2*w+8,1,brass);
      for(const x of [-w,w-1]){r(x-1,-12,3,27,iron);r(x,-11,1,24,brass);r(x-1,-9,3,3,milk)}
      g.restore()
    }
    // Static reflections on the 900 × 563 road plate. No actor, filter or readback.
    function rain7(g,night,kit,trim){
      g.save();
      const r=(x,y,w,c)=>{g.fillStyle=c;g.fillRect(x,y,w,1)};
      const blue=night?'#326695':'#92d0df',depth=night?'#111933':'#373450',white=night?'#9debff':'#e3ffff',gold=night?'#ffb545':'#ffda9d';
      for(const [x,y,w,slope] of [[235,435,24,-.04],[277,459,15,.26],[160,404,18,.32],[450,370,16,-.46],[366,401,11,-.4],[705,476,18,.27],[654,540,31,.27],[479,493,19,.24]]){
        for(let j=-4;j<=4;j++){
          const a=Math.round(w*Math.sqrt(1-j*j/21)),x0=x-a+((j+4)*7+x)%5;
          for(let k=x0;k<x+a;k+=4){
            const t=y+j+Math.round((k-x)*slope);
            r(k,t,4,j===-4?depth+'aa':j===4?white+'b2':blue+'ac');
            if(j>-4&&j<4)r(k,t,4,(k+x+j)%7<3?depth+'ad':blue+'8c')
          }
          if(j===-4||j===4)continue;
          const split=j%2;
          r(x+split-3,y+j,5-(j+4)%3,j%3?gold:white);
          r(x+split-8,y+j-Math.round(7*slope),3,j%3?kit:trim);
          r(x+4+split,y+j+Math.round(5*slope),2,j%2?white:gold);
        }
        const dx=x+Math.floor(w*.55),dy=y+Math.round((dx-x)*slope);
        r(dx-4,dy-2,7,white);r(dx-7,dy-1,3,white);r(dx+3,dy-1,3,white);r(dx-4,dy,7,white);
        r(dx,dy-4,1,white);r(dx-1,dy-3,2,white);
        r(x-12,y+2-Math.round(10*slope),5,white)
      }
      g.restore()
    }

    // gfx8: grade rows in source order so the relief reads untouched pixels below.
    // Hash only foliage, exposed ledges and street snow. Covered stands stay dry.
    function grain8(x,y){return ((x>>2)*13+(y>>2)*19+x*y%7)%37}
    function grade8(y,p,zones,rgb,second,panels,wet,night,gold,ice,snow,fall,spring,relief){
      for(let x=0,i=y*3600;x<900;x++,i+=4){
        let r=p[i],a=p[i+1],b=p[i+2];
        const zone=zones[i>>2];
        if(zone>=8){
         const coat=panels[zone-8];r=coat[0];a=coat[1];b=coat[2]
        }else if(zone){
         const amber=r>91&&a>r*.50&&r>a*1.07&&a>b*1.46;
         const red=r>47&&r>a*1.23&&r>b*.97&&a<158&&(b>a*.79||zone===2&&r>a*1.6);
         const weave=zone===4||zone===5;
         if(zone===6&&r>65&&(amber||red||r>a*1.2&&b>a*.82)){
          // Covered terraces. Preserve the source's value range and stair lights;
          // dark empty seats from venue() keep their own neutral shade.
          const aisle=amber&&a>106&&b<a*.67;
          const color=aisle?second:rgb,shade=Math.min(.97,.06+r*.0031+a*.00107);
          const high=Math.max(0,(r+a+b-345)*.39);
          r=(color[0]*.83+22)*shade+high+4;
          a=(color[1]*.80+25)*shade+high;
          b=(color[2]*.78+34)*shade+high+8
         }else if(zone!==6&&(weave||red||amber)){
          const color=zone===5||!weave&&amber?second:rgb;
          // Retain local relief and light across ribs, seats and stitched flags.
          const intensity=weave?(r+a+b)/650:amber?(r+a+b)/513:(r+a+b)/298;
          const shade=Math.min(1.12,.13+.81*intensity),hi=Math.max(0,intensity-.89)*65;
          const rim=zone===1?.87:1;
          r=(color[0]*.94+15)*shade*rim+hi;
          a=(color[1]*.94+11)*shade*rim+hi;
          b=(color[2]*.90+24)*shade*rim+hi
         }
        }
        if(y<86&&!night&&!gold&&b>145&&r>120&&a>119){
         const t=Math.min(.93,Math.max(0,(b-r+23)/56))*Math.min(1,(86-y)/22);
         r+=(65+1.9*y-r)*t;a+=(162+.92*y-a)*t;b+=(220+.36*y-b)*t
        }
        const grass=zone===7||y>176&&y<386&&!zone&&a>r*.89&&a>b*1.1&&(Math.abs((x-321)/210)+Math.abs((y-281+(x-321)*.07)/85)<1.18||
          Math.abs((x-729)/133)+Math.abs((y-251)/39)<1.05);
        const leaves=!grass&&!zone&&a>55&&a>r*.94&&a>b*1.25&&y>63;
        if(leaves){
          if(ice){const f=a>121?.76:a>86?.48:.22;r+=(210-r)*f;b+=(255-b)*f;a+=(234-a)*f}
          else if(fall){r+=a*(grain8(x,y)<20?.46:.24);a*=.94;b*=.91}
          else if(spring&&a>114&&grain8(x,y)<12){r+=69;b+=64}
        }
        if(snow&&!zone&&y>371&&b>r&&b>a&&b>105&&y>362+x*.31){
          const f=.21+grain8(x,y)*.005+(r+a+b)/1610;r+=(229-r)*f;a+=(243-a)*f;b+=(255-b)*f
        }
        if(!zone&&ice&&y>115&&y<532&&a>91&&r>112&&b>78&&p[i+3601]<a-48&&!grass&&grain8(x,y)>8){r=222;a=235;b=255}
        if(wet){
          const m=(r+a+b)/3;r=r*.64+m*.19;a=a*.72+m*.17;b=b*.8+m*.16+7
        }
        // Local relief follows the source pixel, including all park sizes and generated districts.
        // Sample the still untouched pixel below. Keep seams, windows and foliage crisp at 1×.
        if(relief&&zone<8&&y>65&&y<562){
          const l=(r+a+a+b)*.25;
          const below=(p[i+3600]+p[i+3601]*2+p[i+3602])*.25;
          const delta=Math.max(-8,Math.min(9,(l-below)*.095));
          const tilt=delta+(l-122)*.036;
          if(y<150){r+=tilt*.5+2;a+=tilt*.52+2;b+=tilt*.5+4}
          else if(grass){r+=tilt-2;a+=tilt+2;b+=tilt+1}
          else if(r>a*1.17&&r>b*1.04&&!zone){r+=tilt+4;a+=tilt+1;b+=tilt-1}
          else{r+=tilt;a+=tilt;b+=tilt+(l<100?3:0)}
        }

        if(night){
          const light=zone<8&&p[i]>222&&p[i+1]>160&&p[i+2]<p[i+1]*.67&&p[i]>p[i+1]*1.1&&
            (y<164||y>303&&y<428&&x>645&&x<869||y>249&&y<393&&x<604||y>421&&y>378+x*.3&&x<492||y>201&&y<245&&x>651&&x<853);
          const f=light?.96:grass?.84:y<110?.35+y*.00082:zone>=8?.71:zone===2?.61:.43;
          p[i]=r*f+3;p[i+1]=a*f+10;p[i+2]=b*(f+.12)+31
        }else if(gold){
          const f=Math.min(1,(r+a+b)/510);
          p[i]=r*(.92+f*.28)+13;p[i+1]=a*(.71+f*.24)+2;p[i+2]=b*.78+22-f*12
        }else{p[i]=r*.96;p[i+1]=a*1.015;p[i+2]=b*1.035+3}
      }
    }
    // gfx8. One plot on the 900 x 563 plate. Both buildings, paths, players,
    // goals and gateposts use the same ground plane, drawn once before weather.
    function campus8(g,model,v,kit,trim,debuts,match,glow,pixels){
      const t=model.training.step,a=model.youth.step;
      const dark=v.hour==='night',dusk=v.hour==='gold',lamp=dark||dusk||v.effect==='rain';
      const snow=v.effect==='snow',ice=v.s==='winter'||snow,fall=v.s==='fall',bud=v.s==='spring';
      const ink=dark?'#232843':'#524253',shadow='#131c3d63',deep=dark?'#27283e':'#664351';
      const pale=dark?'#a5bcd2':dusk?'#ffe2a6':'#fff3cd',light=lamp?'#ffed9a':'#fff8da';
      const roof=dark?'#344565':'#635b78',metal=dark?'#515d7b':'#aaa3a2';
      const tile=snow?dark?'#738db4':'#d5dfed':dark?'#475a7a':'#a7a3b2',edge=snow?'#e9fbff':pale;
      const brick=dark?'#58344a':dusk?'#b86043':'#b66546',terra=dark?'#774451':'#d18a54';
      const glass=dark?'#ed9b3f':dusk?'#f6b44a':'#586b82',pane=lamp?'#ffdf86':'#a0c4cb';
      const pave=snow?dark?'#647e9d':'#cbcdd5':dark?'#465177':'#bd947b';
      const turf=dark?['#355664','#436864']:ice?['#6f9659','#7ca469']:
        fall||dusk?['#769328','#88a434']:['#558c3c','#6c9f44'];
      const chalk=dark?'#9cbdab':'#e7efba',stripe=dark?'#cee1d1be':'#ffffd9d7',sky=dark?'#52789f':'#3d728c';
      const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)};
      const path=(x,y,X,Y,c,h=1)=>{
        const n=Math.max(1,Math.ceil(Math.max(Math.abs(X-x),Math.abs(Y-y))));
        g.fillStyle=c;
        for(let i=0;i<=n;i++)g.fillRect(Math.round(x+(X-x)*i/n),Math.round(y+(Y-y)*i/n),1,h)
      };
      const plane=(c,...pts)=>{
        g.fillStyle=c;g.beginPath();for(const [x,y] of pts)g.lineTo(Math.round(x),Math.round(y));g.closePath();g.fill()
      };
      const pos=(u,w,h=0)=>[690+u-.83*w,190+.16*u+.385*w-h];
      const line=(u,w,x,y,c,h=1,z=0)=>path(...pos(u,w,z),...pos(x,y,z),c,h);
      const mat=(u,w,b,d,c,z=0)=>plane(c,pos(u,w,z),pos(u+b,w,z),pos(u+b,w+d,z),pos(u,w+d,z));
      const outline=(u,w,b,d,c)=>{
        line(u,w,u+b,w,c);line(u,w,u,w+d,c);line(u,w+d,u+b,w+d,c);line(u+b,w,u+b,w+d,c)
      };
      let seed=675;
      const rnd=n=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return (seed>>>12)%n};
      // Reuse the seasonal leaf colours already computed for this plate. Local
      // silhouettes are 22 x 20 tiles; no additional image readback or download.
      const patches=[[670,269],[719,274],[689,170],[834,248],[608,179],[779,180],[847,173]];
      const atlas=document.createElement('canvas');atlas.width=22*patches.length;atlas.height=20;
      const c=atlas.getContext('2d',{willReadFrequently:true}),data=c.createImageData(atlas.width,20);
      const src=new Uint32Array(pixels.buffer),dst=new Uint32Array(data.data.buffer);
      for(const [j,[u,w]] of patches.entries())for(let y=0;y<20;y++)for(let x=0;x<22;x++){
        const k=(y-10)*.99,b=x-11;
        if(b*b+k*k<101+rnd(27))dst[y*atlas.width+j*22+x]=src[(w+y)*900+u+x]
      }
      c.putImageData(data,0,0);g.save();g.imageSmoothingEnabled=false;
      const crown=(x,y,s,flower=false)=>{
        const j=flower&&bud&&!ice?6:rnd(6);
        r(x-s,y-2,s+5,3,'#1b233e48');r(x-1,y-6,3,8,deep);r(x,y-5,1,6,terra);
        g.drawImage(atlas,j*22,0,22,20,x-s-2,y-s*2-3,s*2+4,s*2+1);
        g.drawImage(atlas,(j+2)%6*22,0,22,20,x-2-s,y-s-2,s+4,s+3)
      };
      g.beginPath();g.rect(616,161,282,126);g.clip();
      // Grade follows the original fence and the stadium lane. No floating slab.
      mat(-10,0,217,141,pave);
      for(const [x,y,b] of [[620,221,9],[632,219,10],[645,207,12],[658,206,11],[670,201,11],[685,201,9],[704,197,7],[743,201,7],[768,202,10],[782,203,9],[801,204,8],[826,208,14],[843,210,10],[859,213,9],[872,219,9],[886,224,9]])crown(x,y,b,x%3===0);
      for(let i=0;i<11;i++){
        const y=i*4+8;
        line(6,y,187,y,i%2?'#fffac237':'#2d29432a')
      }
      for(let i=0;i<15;i++)line(i*12+4,11,i*12+4,52,'#3f31463a');
      mat(-6,52,136,84,turf[0]);mat(140,52,60,84,turf[1]);
      // A mown senior pitch shares a paved diagonal walk with a junior drill yard.
      for(let i=0;i<10;i++)mat(40+i*9,55,9.7,78,turf[(i+1)%2]);
      const wear=g.createLinearGradient(682,216,676,259);
      wear.addColorStop(0,'#17192c75');wear.addColorStop(.33,'#ffda8331');wear.addColorStop(.75,'#15234c00');wear.addColorStop(1,'#16203e48');
      mat(10,52,120,84,wear);mat(140,52,60,84,wear);
      mat(12,55,22,72,'#17254042');
      line(33,60,33,124,'#f3da9a70');
      for(let j=0;j<4;j++){
        const [x,y]=pos(26,68+j*8);
        r(x-3,y,8,2,shadow);r(x,y-3,4,4,deep);r(x,y-3,4,2,trim);r(x-1,y-4,5,1,pale)
      }
      for(let i=0;i<160;i++){
        const x=25+rnd(170),y=55+rnd(77);
        if(x<130||x>143)r(...pos(x,y),2,1,i%4?'#18344132':'#fcf4ad4c')
      }
      outline(45,60,81,66,stripe);line(85,60,85,126,stripe);
      for(let j=0;j<45;j++){
        const rad=j*Math.PI/22;r(...pos(85+9*Math.cos(rad),93+10*Math.sin(rad)),1,1,stripe)
      }
      for(const u of [45,126]){
        const sign=u===45?1:-1;
        outline(u,75,sign*13,36,stripe);outline(u,84,sign*5,18,chalk);
        r(...pos(u+sign*9,93),1,1,pale)
      }
      outline(146,60,49,66,chalk);line(146,95,195,95,chalk);
      for(let i=0;i<4;i++)line(148,68+i*15,194,68+i*15,'#ffffb02f');
      for(let j=0;j<4;j++){
        const w=61+j*21;
        line(131,w,139,w,shadow);line(132,w+1,138,w+1,pale)
      }
      line(130,56,130,135,shadow,2);line(140,56,140,135,shadow,2);
      const goal=(u,w,i,s)=>{
        const [x,y]=pos(u,w),dx=s?7:11,H=s?4:6;
        path(x,y,x-dx,y+dx*.46,shadow,2);
        path(x-i*3,y-H+1,x-dx-i*3,y-H+dx*.46+1,ink,3);
        path(x-i*3,y-H+1,x-dx-i*3,y-H+dx*.46+1,chalk);
        for(let j=0;j<dx;j+=2)r(x-j-i*3,y-H+1+j*.46,1,H-1,chalk);
        for(const b of [0,dx]){r(x-b,y-H+b*.46,2,H,ink);r(x-b,y-H+b*.46,1,H,edge)}
        path(x,y-H,x-dx,y-H+dx*.46,light)
      };
      goal(45,86,1,false);goal(126,86,-1,false);goal(146,108,1,true);
      // Small club drills are emblems for recorded squad members, capped at three.
      const drills=(u,w,n,junior)=>{
        for(let j=0;j<3;j++){
          const [x,y]=pos(u+j*(junior?10:16),w+(j%2?17:2));
          if(n>j){
            const h=junior?4:5;
            r(x-2,y,6,1,shadow);r(x-1,y-h,3,h,ink);r(x-1,y-h,3,h-2,junior?trim:kit);r(x,y-1,1,1,pale);
            r(x-1,y-h-2,2,2,j%2?'#be764b':'#edb984');r(x-1,y-h-2,2,1,ink);r(x+2,y,2,1,light)
          }
          r(x+4,y-1,3,1,'#e85229');r(x+5,y-3,1,2,'#ffca64')
        }
      };
      drills(68,93,model.training.figures,false);drills(156,83,model.youth.figures,true);
      if(a>=2)for(let i=0;i<4;i++)line(166,67+i*4,175,67+i*4,'#f9cb5c');
      // The east facade recedes toward the viaduct, with a warm pool at each door.
      const wall=(u,w,b,d,h,face,side)=>{
        mat(u-4,w+9,b+13,d,'#23263b44');mat(u-2,w+6,b+6,d,shadow);
        plane(side,pos(u+b,w),pos(u+b,w+d),pos(u+b,w+d,h),pos(u+b,w,h));
        line(u,w+d,u+b,w+d,ink,h+1,h);
        line(u+1,w+d,u+b-1,w+d,face,h-2,h-1);
        line(u+1,w+d,u+b,w+d,deep,1,2);
        for(let j=3;j<b-2;j+=5){
          const [x,y]=pos(u+j,w+d);
          r(x,y-5-rnd(h-5),2,1,'#6d364d66');r(x,y-3-rnd(h-3),3,1,'#fff3d365')
        }
        mat(u-1,w-1,b+2,d+2,tile,h);line(u-1,w+d+1,u+b+1,w+d+1,ink,2,h);line(u-1,w+d+1,u+b+1,w+d+1,edge,1,h);
        line(u-1,w-1,u+b+1,w-1,edge,1,h);line(u-1,w-1,u-1,w+d+1,edge,1,h);
        line(u+b+1,w-1,u+b+1,w+d+1,roof,1,h);
        line(u+3,w+d+1,u+b-1,w+d+1,'#28254351',2,h-1)
      };
      const panes=(u,w,b,z,n,h)=>{
        for(let i=0;i<n;i++){
          const [x,y]=pos(u+i*b,w,z);
          r(x,y,b-2,h,ink);r(x+1,y+1,b-4,h-2,glass);r(x+1,y+1,2,h-3,pane);if(i%3===0)r(x+2,y+1,2,h-3,lamp?'#ffbe53':'#fadb8d');
          r(x+1,y+3,b-4,1,deep);if(!lamp)r(x+1,y+1,b-4,1,i%2?pale:light);r(x,y+h,b-2,1,pale);
          if(lamp&&i%3!==1){r(x+1,y+1,2,2,light);glow(x+2,y+4,7,'#fc8a396e')}
        }
      };
      const flag=(u,w,z,c,alt)=>{
        const [x,y]=pos(u,w,z);
        r(x,y-10,2,12,ink);r(x,y-11,1,12,pale);r(x,y-12,2,2,light);
        path(x+1,y-10,x+9,y-8,ink,6);path(x+1,y-10,x+8,y-8,c,5);path(x+1,y-7,x+8,y-5,alt)
      };
      // Senior campus: low metal pavilion, extended glazing, upper gym and solar array.
      const b=[47,56,78,92,101][t],u=61-Math.round(b/2),h=t>=3?19:13;
      wall(u,18,b,31,h,metal,deep);
      line(u+1,49,u+b-1,49,kit,3,h-2);line(u+1,49,u+b-1,49,trim,1,h-1);
      panes(u+4,49,8,9,Math.floor((b-5)/8),6);
      if(t>=3)panes(u+4,49,8,15,Math.floor((b-5)/8),4);
      for(let i=0;i<4;i++)line(u+b,21+i*7,u+b,25+i*7,i%2?glass:pane,h-7,h-4);
      for(let i=0;i<b-2;i+=7){
        line(u+i,18,u+i,47,snow?metal:roof,1,h);line(u+i+1,18,u+i+1,47,'#fff9d977',1,h)
      }
      const [door,base]=pos(58,49);
      if(lamp)glow(door,base,16,'#ff873882');
      r(door-4,base-11,11,12,ink);r(door-3,base-10,9,11,kit);r(door-2,base-7,7,8,deep);
      r(door-1,base-6,2,6,pane);r(door+2,base-6,2,6,glass);
      r(door-5,base-11,13,2,edge);r(door-5,base,12,1,pale);
      if(t>=1)flag(u+4,38,h,kit,trim);
      if(t>=2){
        const x=u+10;
        mat(x,25,31,13,sky,h+1);
        for(let i=0;i<=30;i+=6)line(x+i,25,x+i,38,pale,1,h+1)
      }
      if(t===4){
        for(let i=0;i<4;i++){
          const x=u+53+i*9;
          mat(x,23,8,18,ink,h+2);mat(x,24,7,16,sky,h+3);line(x,32,x+7,32,metal,1,h+3)
        }
        flag(u+b-8,28,h,trim,kit)
      }
      // Academy: brick schoolhouse, slate gable, clock, then a small copper bell tower.
      const width=[33,43,54,65,68][a],U=160-Math.floor(width/2),H=a>=3?21:14;
      wall(U,19,width,28,H,brick,deep);
      panes(U+4,47,9,10,Math.floor((width-3)/9),7);
      if(a>=3)panes(U+4,47,9,19,Math.floor((width-3)/9),6);
      for(let j=0;j<3;j++){
        const [x,y]=pos(U+width,23+j*8,H-4);
        r(x,y,3,6,ink);r(x,y+1,2,4,pane)
      }
      const mid=pos(U+width+2,33,H+9);
      plane(terra,pos(U+width,19,H),pos(U+width,47,H),mid);
      plane(snow?tile:roof,pos(U-2,33,H+9),mid,pos(U+width+2,48,H),pos(U-2,48,H));
      for(let i=1;i<9;i+=2)line(U-1,33+i*1.6,U+width+1,33+i*1.6,snow?'#ffffff66':'#28254555',1,H+9-i);
      line(U-2,33,U+width+2,33,edge,1,H+9);line(U-2,48,U+width+2,48,edge,1,H);
      path(...mid,...pos(U+width+2,48,H),edge);path(...mid,...pos(U+width+2,19,H),deep);
      const [x,y]=pos(160,48),A=a===4?H+9:H+2;
      r(x-8,y-A,16,A+1,ink);r(x-7,y-A,14,A,terra);r(x-5,y-A,10,A,brick);
      for(let i=11;i<A-4;i+=3)r(x-6,y-i,13,1,'#5a223833');
      r(x-4,y-10,8,10,deep);r(x-2,y-9,4,9,kit);r(x-1,y-8,2,7,pane);
      for(let i=0;i<9;i++)r(x-i,y-A+i-8,2*i+1,2,i===8?edge:snow?tile:a===4?'#306a72':i%2?roof:deep);
      path(x-9,y-A,x,y-A-9,edge);path(x,y-A-9,x+9,y-A,edge);
      if(a>=2){
        r(x-3,y-A+1,7,5,ink);r(x-2,y-A,5,7,ink);r(x-2,y-A+1,5,5,light);
        r(x,y-A+2,1,2,deep);r(x,y-A+3,2,1,deep)
      }
      if(a>=1)for(const s of [-7,5]){
        r(x+s,y-8,3,6,kit);r(x+s,y-7,3,2,trim)
      }
      for(let j=5;j<width-2;j+=8){
        const [p,q]=pos(U+j,39,H+5);
        r(p,q,3,1,snow?'#b2bdd288':'#5645637b');
        if(j<width/2-9||j>width/2+9)r(p+3,q+3,2,1,snow?'#ffffffaa':'#b69e9b96')
      }
      if(lamp)glow(x,y,16,'#ff8d2f6b');
      if(a===4)flag(160,48,A+8,kit,trim);
      if(match)for(let i=0;i<3;i++)flag(125+i*8,56,0,i%2?trim:kit,i%2?kit:trim);
      // Clipped hedges, a low fence with masonry piers and a path down to the avenue.
      for(const [x,y,s] of [[620,236,8],[628,226,9],[637,221,10],[646,215,6],[766,225,6],[865,229,8],[880,232,7]])crown(x,y,s,true);
      const fence=(u,w,p,q,n)=>{
        line(u,w,p,q,'#2a254323',5,-1);line(u,w,p,q,ink,3,0);line(u,w,p,q,pave,1,0);
        line(u,w,p,q,'#193d29a9',5,5);
        line(u,w,p,q,ink,1,6);line(u,w,p,q,shadow,1,4);
        for(let j=0;j<=n;j++){
          const [x,y]=pos(u+(p-u)*j/n,w+(q-w)*j/n);
          r(x,y-7,1,9,ink);
          if(j%4===0||j===n){
            r(x-1,y-6,3,8,deep);r(x-1,y-6,2,7,brick);r(x-2,y-7,5,1,ink);r(x-1,y-8,3,1,edge)
          }
        }
      };
      fence(42,141,129,141,12);fence(142,141,206,141,9);fence(206,141,206,8,17);
      for(let i=0;i<Math.min(6,debuts);i++){
        const [x,y]=pos(146+i*8,141);
        r(x,y-7,6,8,ink);r(x+1,y-6,4,6,kit);r(x+2,y-5,2,2,'#ffe084');r(x+2,y-3,1,2,pale)
      }
      const tower=(u,w,h)=>{
        const [x,y]=pos(u,w);
        path(x,y,x+8,y+1,shadow,1);r(x,y-h,2,h,ink);r(x,y-h,1,h,metal);
        r(x-4,y-h-2,9,5,deep);
        for(let j=-3;j<4;j+=2)r(x+j,y-h-1,1,3,lamp?light:pale);
        if(lamp){glow(x,y-h,14,'#ffdf91b9');glow(x-4,y,22,'#ffea7336')}
      };
      if(t>=2)tower(40,121,t===4?32:23);
      if(t>=3)tower(125,63,t===4?32:23);
      if(t===4)tower(129,139,25);
      if(a>=2)tower(201,65,a===4?26:21);
      if(a===4)tower(202,133,25);
      for(const [x,y,s] of [[621,257,8],[631,259,5],[667,266,6],[678,269,7],[695,271,7],[811,271,6],[824,266,7],[838,261,8],[852,254,8],[867,247,6],[880,241,7]])crown(x,y,s);
      // Late sunlight through the trees warms stone and the pitch together.
      if(!dark){
        glow(699,210,71,dusk?'#ff8c4550':'#fffad72a');
        glow(813,242,64,dusk?'#ff964652':'#fff6c72c')
      }
      // Fine, irregular stone and turf grain at the same pixel size as the lane.
      // Reuse the tiny temporary atlas after its crowns have been stamped.
      for(let i=0;i<dst.length;i++){
        const n=rnd(5);dst[i]=n===0?0:n<3?0x12311730:0x0fbde5ff
      }
      c.putImageData(data,0,0);g.globalAlpha=dark?.56:.79;
      g.beginPath();g.moveTo(618,221);g.lineTo(676,174);g.lineTo(880,205);
      g.lineTo(891,236);g.lineTo(776,282);g.lineTo(615,255);g.closePath();g.clip();
      for(let x=616;x<898;x+=atlas.width)for(let y=174;y<279;y+=20)g.drawImage(atlas,x,y);
      g.restore()
    }
    function townLight(source,v,park,kit,match,story,wins,decor=null){
      const can=decor?(townCanvas4??=document.createElement('canvas')):document.createElement('canvas'),w=can.width=900,h=can.height=563;
      const g=can.getContext('2d',{willReadFrequently:true}),night=v.hour==='night',gold=v.hour==='gold',wet=v.effect==='rain';
      const snow=v.effect==='snow',cloud=wet||snow||v.effect==='mist',win=v.s==='winter',fall=v.s==='fall',spring=v.s==='spring';
      const small=park==='small',large=park==='large',cup=decor?decor.mood==='win'&&decor.parade:story?.cups.length>0,level=story?.stage||1;
      g.drawImage(source,0,0,w,h);
      const accent=decor?.accent||trimFor(kit),second=kitRGB(accent),lv=decor?.lv??story?.lv??1;
      const [sheet,tiles]=city.plates;
      can.classList.remove('pt-paved');
      if(lv>1||wins){
        if(sheet?.naturalWidth){
          districtBase(g,source,sheet,tiles,lv,wins);can.classList.add('pt-paved')
        }
      }
      const pixels=g.getImageData(0,0,w,h),p=pixels.data;
      const rgb=kit.match(/[a-f\d]{2}/ig).map(x=>parseInt(x,16));
      // Registered fabric, seating and roof panels share one weather and lighting pass.
      // Existing masonry, truss silhouettes and luminaires stay visible at each park size.
      const zones=new Uint8Array(w*h);
      const strip=(x,y,u,t,a,b=a,k=1)=>{
       for(let j=x;j<=u;j++){
        const q=(j-x)/(u-x),l=Math.round(y+(t-y)*q);
        for(let i=l;i<l+a+(b-a)*q;i++)zones[i*w+j]=k
       }
      };
      const banners=small?[]:large?[[82,302,17,45],[166,329,20,46],[246,349,26,43],[398,343,22,46],[475,318,19,44],[540,296,20,46],[591,276,15,40]]:
       [[71,319,15,31],[113,333,15,31],[256,368,21,37],[387,366,21,37],[433,348,20,36],[477,332,18,35],[555,302,14,30]];
      for(const [x,y,a,b] of banners)strip(x-(a>>1),y-(b>>1),x+(a>>1),y-(b>>1),b);
      strip(106,464,135,451,37);strip(484,389,514,397,31);strip(802,459,834,470,33);
      stripes4(zones,park,lv,wins);
      const panels=seams8(zones,park,rgb,second,win||snow);
      for(let y=0;y<h;y++)grade8(y,p,zones,rgb,second,panels,wet,night,gold,win||snow,snow,fall,spring,!!decor);
      if(decor?.g6Cards)g6Stand(p,park,decor.g6Cards,kit,accent,night);
      g.putImageData(pixels,0,0);
      const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)};
      const glow=(x,y,r,c)=>{
        const a=g.createRadialGradient(x,y,0,x,y,r);a.addColorStop(0,c);a.addColorStop(1,'#ffbf6900');
        g.fillStyle=a;g.fillRect(x-r,y-r,r*2,r*2)
      };
      const ink=night?'#27213e':'#493548',bone=night?'#a3bad3':'#fff1cd',brass=night?'#e9af54':'#daa056',lit='#fff2b4',
       steel=night?'#505e80':'#99a1b7',shadow='#251b397f',star=night?'#fff9de':'#fff9da';
      let z=391;const roll=n=>{z=(Math.imul(z,1664525)+1013904223)>>>0;return Math.floor(z*n/4294967296)};
      const stroke=(x,y,u,t,c,h=1)=>{
       const n=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(t-y))));
       for(let j=0;j<=n;j++)rect(x+(u-x)*j/n,y+(t-y)*j/n,1,h,c)
      };
      const disc=(x,y,r,c)=>{for(let i=-r;i<=r;i++){const k=Math.floor(Math.sqrt(r*r-i*i));rect(x-k,y+i,k*2+1,1,c)}};
      const twinkle=(x,y,c)=>{rect(x-2,y,5,1,c);rect(x,y-2,1,5,c)};
      const cloth=(x,y,k=kit,h=18,w=11)=>{
       rect(x,y,2,h,ink);rect(x,y,1,h,bone);rect(x-1,y-2,3,2,brass);
       for(let i=1;i<=w;i++){
        const b=y+Math.round(Math.sin(i*.49)*1.1);
        rect(x+i,b,1,8,shadow);rect(x+i,b,1,7,k);rect(x+i,b+4,1,2,bone);
        rect(x+i,b,1,7,i%8<3?'#ffedc847':'#2617372d')
       }
      };
      if(night||gold){
        const sky=g.createLinearGradient(0,0,0,156);
        sky.addColorStop(0,night?'#0a174af5':'#824873ac');sky.addColorStop(.48,night?'#3537778c':'#ff995d6b');sky.addColorStop(1,'#ee8f6a00');
        g.fillStyle=sky;g.fillRect(0,0,w,156);
        if(night&&!cloud)for(let i=0;i<63;i++)rect(i*127%900,3+i*37%54,i%9?1:2,1,i%3?'#ffefcdbb':'#f8b794aa');
        if(gold&&!cloud){
         glow(542,57,160,'#ff9329aa');glow(542,57,55,'#ffec86ed');disc(542,57,13,'#fff5c2');
         for(let j=0;j<14;j++)rect(498+roll(44),52+roll(19),24+roll(40),1,'#fff5ca55')
        }
      }
      // Observatory rebuilt around the old monument with lit glazing and a verdigris dome.
      if(v.map==='hill'){
       if(night&&!cloud){glow(707,32,42,'#bccaff60');disc(707,32,13,'#ffe9bf');disc(711,29,11,'#343963');
        for(let j=0;j<9;j++)twinkle(26+roll(853),9+roll(46),bone)}
       if(level>=2){
        rect(638,34,9,23,ink);rect(639,35,6,22,night?'#524368':'#bc764d');rect(639,35,1,21,bone);
        for(let j=0;j<4;j++){rect(641,37+j*5,2,3,night?brass:ink);rect(645,37+j*5,1,3,night?lit:steel);rect(637,40+j*5,11,1,shadow)}
        rect(634,33,17,3,ink);rect(635,34,15,1,brass);rect(636,28,13,5,ink);
        for(let j=0;j<4;j++)rect(637+j*3,28,2,5,night?lit:'#b5dfed');
        for(let j=-8;j<=8;j++){
         const a=Math.floor(Math.sqrt(67-j*j)*.91);
         rect(642+j,28-a,1,a,ink);rect(642+j,28-a,1,a-1,j<-4?'#b5cfba':j<0?'#709589':'#36566a')
        }
        rect(633,26,19,1,brass);rect(641,18,3,3,brass);
        if(level>=4)cloth(642,8,kit,12,9);if(night)glow(643,30,18,'#ffbd459e')
       }
       if(night||gold)for(let j=0;j<184;j++){
        const x=roll(900),y=83+roll(40);
        if(x>562&&x<805&&y<96)continue;
        rect(x,y,2,1,j%3?'#ffd573bd':'#ffe7a69c');if(j%5===0)glow(x,y,6,'#ff953940')
       }
      }
      // Rim lights anchor to the real eaves of the terraces, steel stand and bowl.
      const eaves=small?[[362,212,471,222],[405,345,430,338]]:large?[[61,253,100,278],[100,278,185,303],[185,303,257,321],[257,321,311,326],[311,326,352,322],[352,322,423,303],[423,303,511,270],[511,270,598,234]]:
       [[75,250,176,280],[146,237,326,201],[336,190,519,207],[359,325,603,241]];
      const dim=!decor?.quiet&&(night||gold||wet);
      for(const [x,y,a,b] of eaves){
       stroke(x,y,a,b,snow?'#ecf8ffe0':dim?'#ffc67291':'#ffe1ab86');
       for(let j=2;j<a-x;j+=8){
        const t=y+(b-y)*j/(a-x);
        rect(x+j,t+1,2,1,dim?star:bone);
        if(dim)glow(x+j,t+1,night?6:4,night?'#ffb349a6':'#ffbb5882')
       }
      }
      for(const [x,y,,h] of banners){
       const t=y-(h>>1);
       stroke(x-8,t-1,x+7,t-2,shadow,2);stroke(x-8,t-1,x+7,t-2,brass);
       if(dim)glow(x,t,9,'#ffba5880')
      }
      if(match){
        const rows=small?[[51,320,285,397],[304,397,575,301]]:[[50,285,169,332],[356,360,588,259]];
        for(const [x,y,a,b] of rows)for(let j=0;x+j<a;j++){
          const t=y+(b-y)*j/(a-x)+6*Math.abs(Math.sin(j*Math.PI/56));
          rect(x+j,t,1,1,ink);
          if(j%9<7)rect(x+j,t+1,1,7-2*Math.abs(3-j%9),j%18<9?kit:lit)
        }
      }
      if(dim){
        for(const [x,y] of [[80,135],[528,110],[684,208],[734,216],[801,228],[731,369],[704,403],[782,405],[195,355],[113,336],[471,340],[862,428]]){
          if(small&&x<500&&y>260)continue;
          glow(x,y,x===731?40:20,night?'#ffc44786':'#ffe5a053')
        }
        for(const [x,y] of [[437,420],[544,375],[652,431],[668,436],[802,451],[615,206],[786,198],[824,181],[151,358],[318,395],[467,342]]){
          if(small&&x<500)continue;
          glow(x,y,15,'#ffca6387');rect(x-1,y-1,3,2,star)
        }
        for(const [x,y] of [[141,156],[317,143],[520,141]]){
          glow(x,y,44,'#ffce926d');glow(x,y,21,'#fffbd8b0');
          for(let i=0;i<20;i++)rect(x-10+(i%5)*4,y-7+(i/5|0)*4,3,3,'#fffdeb')
        }
        if(small)for(const [x,y] of [[84,230],[192,201],[307,179],[484,183],[586,214],[461,287],[350,324]]){glow(x,y,13,'#fff5bea8');rect(x-3,y,6,2,star)}
        glow(326,283,115,night?'#fffbb144':'#fff1ac30')
      }
      // Folded market awnings on chamfered shop fronts, goods on the sill, side shutters.
      const booth=(x,y,c,fan=false)=>{
       stroke(x-13,y-2,x+12,y+5,shadow,3);
       for(let i=-12;i<=16;i++){
        const t=y+Math.round(i<=10?i*.25:2.5-(i-10)*.57),s=i>10;
        rect(x+i,t-15,1,16,ink);
        rect(x+i,t-13,1,12,s?'#7a4843':'#b66a47');
        if(s){rect(x+i,t-12,1,10,i%2?shadow:'#915648');continue}
        rect(x+i,t-12,1,7,night?'#af5a35':'#573643');
        if(i%4)rect(x+i,t-7-roll(3),1,4,i%3?brass:bone);
        rect(x+i,t-5,1,2,brass);rect(x+i,t-4,1,1,bone);
        if(!(i%5))rect(x+i,t-3,1,3,shadow)
       }
       for(let j=0;j<8;j++){
        const a=x-13+j*3,b=y-16+j*.75,k=j%2?c:bone;
        stroke(a,b,a+7,b-5,k,4);stroke(a+1,b,a+8,b-5,k,4);
        stroke(a+1,b,a+7,b-5,'#fff2cc40');
        rect(a,b,3,5,ink);rect(a,b,3,4,k);rect(a,b+3,3,1,shadow)
       }
       stroke(x-6,y-21,x+16,y-15,snow?'#e6f4ff':bone);
       if(fan)cloth(x+12,y-27,c,12,8);
       if(dim){glow(x,y-7,16,'#ffad4688');rect(x-9,y-11,16,1,lit)}
      };
      if(level>=2)booth(570,444,kit);
      if(level>=3&&!pcMarketDay(S.data))booth(222,397,accent);
      if(level>=4&&!match&&!story?.fans&&!decor?.curb)booth(614,458,kit);
      // Home fixtures only. Stationary supporters are part of this cached plate.
      for(let j=0;j<Math.min(3,story?.fans||0);j++){
       if(j===0&&decor?.curb||j===2&&decor?.corner)continue;
       const [x,y]=[[614,458],[657,469],[703,481]][j];
       booth(x,y,kit,true);
       for(let i=0;i<5;i++){
        const a=x-15+i*6,t=y+4+i*2+roll(4);
        rect(a-2,t+1,6,2,shadow);rect(a-1,t-5,3,6,ink);
        rect(a-2,t-10,5,6,ink);rect(a-1,t-10,3,5,i%3?kit:brass);
        rect(a-2,t-9,5,1,bone);rect(a-1,t-13,3,3,i%2?'#eab278':'#a86342');
        rect(a-1,t-14,3,2,i%2?kit:ink);rect(a,t,1,2,steel)
       }
      }
      for(let j=0;j<(!decor?.quiet&&story?.section||0);j++){
       cloth(327+j*20,400-j*7,j===1?accent:kit,22);
       cloth(266-j*18,393-j*5,kit,18,10)
      }
      for(let i=0;i<Math.min(1,decor?.quiet||decor?.curb?0:wins);i++){
       const x=538+i*15,y=452+i*5;
       rect(x,y-3,2,28,ink);rect(x,y-3,1,28,bone);rect(x-1,y-5,4,3,brass);
       rect(x+1,y,11,16,ink);rect(x+2,y+1,9,14,kit);rect(x+2,y+13,9,2,accent);
       rect(x+4,y+3,5,4,brass);rect(x+5,y+7,3,1,brass);rect(x+6,y+8,1,2,bone);rect(x+4,y+10,5,1,brass);
       if(night)glow(x,y,8,'#ffca7255')
      }
      if(decor&&story?.rack?.length)window7(g,story.rack.length,kit,accent,night,lv);
      if(decor)campus8(g,city.value,v,kit,accent,story?.debut.length||0,match&&decor.home,glow,p);
      if(match||cup){
       for(let j=0;j<5;j++)cloth(102+j*20,344+j*6,j%2?brass:kit,19);
      }
      if(cup){
       for(const [x,y,r] of [[268,70,46],[572,91,41],[658,75,54]]){
        glow(x,y,r,'#ffb03585');
        for(let j=0;j<22;j++){
         const a=j*Math.PI/11;
         for(let i=0;i<6;i++){
          const len=r*(.34+i*.105)-(j%3)*3;
          rect(x+Math.cos(a)*len,y+Math.sin(a)*len+i*.86,i===5?3:1,2,i>3?brass:star)
         }
        }
       }
      }
      if(lv>=2&&can.classList.contains('pt-paved'))canopy4(g,kit,accent,night);
      if(decor){
        gate4(can,decor,kit,park,night);
        fixturePaint(g,decor.kind,kit,accent,night,decor.home,park);
        worksPaint(g,decor.works,kit,night)
      }
      // Thin surface reflections follow the roadway, clear of roofs and the pitch.
      if(wet){
       for(const [x,y,u,t] of [[18,348,287,437],[336,438,567,335],[439,467,715,555]]){
        for(let j=0;j<94;j++){
         const q=roll(100)/100;
         rect(x+(u-x)*q,y+(t-y)*q+roll(13),2+roll(6),1,j%3?'#c2e7ff5a':'#f9deb64c')
        }
        for(let j=0;j<5;j++)for(let i=0;i<9;i++){
         const q=(j+.5)/5;
         rect(x+(u-x)*q+roll(6)-3,y+(t-y)*q+i*2-4,8-roll(5),1,i%2?'#ffc57180':'#ffdda056')
        }
       }
      }
      if(cloud){
       const haze=g.createLinearGradient(0,0,0,366);
       haze.addColorStop(0,night?'#31447199':wet?'#415672d9':'#d9f2ff98');
       haze.addColorStop(.34,night?'#7b86a152':wet?'#8ca2ba6b':'#dfecff66');haze.addColorStop(1,'#cbe7f200');
       g.fillStyle=haze;g.fillRect(0,0,900,366)
      }
      if(wet||snow)for(let j=0;j<363;j++){
       const x=roll(900),y=roll(563);
       if(wet)stroke(x,y,x-1-roll(2),y+3+roll(6),j%3?'#dfefff4a':'#e5f5ff70');
       else{const a=j%7?1:2;rect(x,y,a,a,'#f4f9ffce');if(j%23===0)twinkle(x,y,'#f4f9ff88')}
      }
      // GFX5. Single cached surface pass, separate from actors and game data.
      if(decor){
        const dusk=night||gold,litPane=dusk?'#ffdb8dd6':'#fff9dcb8';
        // Thin high clouds and occluded horizons. Only place lights in the open sky.
        if(!cloud){
          if(night){
            for(let j=0;j<31;j++){
              const x=(j*191+47)%897,t=(j*13+j*j*5)%53;
              rect(x,t,j%4?1:2,1,j%2?'#c7d6fbb5':'#fff1cfbf')
            }
          }else{
            const fog=gold?'#ffca815c':'#ffedda65';
            for(const [x,t,s] of [[11,32,40],[129,11,51],[283,44,31],[452,19,44],[690,28,36],[821,8,40]]){
              for(let i=0;i<5;i++){
                rect(x+i*4,t-i,Math.max(3,s-i*8),1,fog);
                if(i===2)rect(x+s*.5,t-2,s*.7,1,'#fffcdf72')
              }
              rect(x-9,t+2,s*.72,1,'#ffe5dc83')
            }
          }
        }
        // Sunward parapets and covered arcades, kerb joints and gutter grates.
        const kerb=(x,y,u,t)=>{
          const n=u-x;
          for(let i=0;i<n;i++){
            const top=Math.round(y+i*(t-y)/n),a=x+i;
            rect(a,top,1,1,i%9?'#ffe6b670':'#16213880');rect(a,top+1,1,1,'#1e223d78');
            if(i%32<4)rect(a,top+2,1,1,i%2?'#161c3980':'#99948c99')
          }
        };
        kerb(19,328,115,357);kerb(126,365,270,421);kerb(277,424,317,430);kerb(323,431,461,383);
        kerb(569,335,633,303);
        const lamp=(x,y,s)=>{
          const h=17*s,px=x+1;
          rect(x-4,y,10,2,'#18192a65');rect(x-2,y-2,6,3,ink);rect(x,y-h,2,h,ink);
          rect(x,y-h,1,h-4,'#f6cf77');rect(x-2,y-h-3,6,6,ink);rect(x-1,y-h-2,4,4,litPane);
          rect(x-3,y-h-4,8,1,ink);rect(x-1,y-h-5,4,1,brass);rect(x,y-h-7,2,2,ink);
          if(dusk||wet){glow(px,y-h,13,'#ffd27cb0');rect(x,y-h-2,2,3,'#fff5c0')}
        };
        for(const [x,y,s] of [[27,320,.87],[184,385,1],[427,392,1],[621,302,.79],[697,469,1.06],[853,492,1.06]])lamp(x,y,s);
        // Low masonry planting beds frame the street and museum without taking a slot.
        for(const [x,y,dir] of [[12,411,1],[92,526,-1],[456,451,1],[657,454,-1],[857,458,1],[826,548,1]]){
          for(let j=0;j<25;j++){
            const base=y+dir*j*.26,k=(j*7+x)%11;
            rect(x+j,base-4,1,7,'#342333c4');rect(x+j,base-3,1,4,j%6?'#99614f':'#c88858');
            rect(x+j,base-4,1,1,bone);rect(x+j,base-7-k%3,1,3+k%3,k<4?'#255a4b':'#546931');
            if(k<3)rect(x+j,base-7-k,2,2,snow?'#edf5ff':fall?'#ffa538':spring?'#ffd3dc':j%2?'#ffe073':'#f99277')
          }
        }
        // gfx6 · lamps on the town plate. Painted before the vignette, shared by the postcard.
        if(dusk){
          g.save();
          g.globalAlpha=night?1:.68;
          const g6Rim='#ffbd69ca',g6Hot='#fff2ba';
          const g6Pane=(x,y,u,t,n,h,side=false)=>{
            for(let i=0;i<n;i++){
              const q=i/(n-1),a=Math.round(x+(u-x)*q),b=Math.round(y+(t-y)*q);
              const bright=(a*5+b*7)%11>2,c=bright?g6Hot:'#ffb25a';
              glow(a,b+2,bright?12:8,bright?'#ff98278f':'#ff731d65');
              rect(a-3,b,7,h,'#382039b5');
              rect(a-2,b-2,5,h+1,bright?'#f78a32':'#c95d33');
              rect(a-1,b-3,3,1,g6Rim);
              rect(a-2,b-1,2,h-2,c);rect(a+1,b-1,2,h-2,c);
              rect(a,b-2,1,h,'#6c362c');rect(a-2,b+1,5,1,'#663542');
              if(!side&&bright)rect(a-2,b+4,5,1,'#b25c36');
              rect(a-3,b+h,7,1,'#ffcf71ce')
            }
          };
          // Low, terraced pools with broken vertical reflections. Keep the hard edges of wet cobbles.
          const g6Pool=(x,y,s,blue=false)=>{
            const c=blue?'#7ae4ff':'#ffb349';
            for(let i=0;i<4;i++){
              const w=Math.round((17-i*3)*s),h=Math.round((5-i)*s);
              rect(x-w,y-h+1,2*w,2*h-1,c+'12');
              rect(x-w+3,y-h,2*w-6,1,c+'23');rect(x-w+3,y+h,2*w-6,1,c+'23')
            }
            for(let j=0;j<(wet?14:5);j++){
              const z=(x*7+y*11+j*37)%13;
              rect(x-6+z%6,y-1+j,Math.max(2,12-(z>>1)-(j>>1)),1,blue?(j%2?'#94f3ff73':'#60aff969'):(j%2?'#ffcb677b':'#ffefae8a'))
            }
          };
          // Record hall. Follow the perspective of the two storeys, clock surround, and steps.
          glow(730,381,88,'#ff933d52');glow(728,416,43,'#ffae4473');
          for(const [x,y,a,b] of [[645,334,703,342],[702,342,727,320],[727,320,755,351],[755,351,821,362],[821,362,872,338],[645,375,696,384],[759,393,821,404],[821,404,870,378]]){
            stroke(x,y,a,b,g6Rim);
            for(let i=2;i<(a-x);i+=5)rect(x+i,y+(b-y)*i/(a-x)+1,2,1,g6Hot)
          }
          for(const [a,b,c,d] of [[664,359,692,365],[767,379,798,386],[664,394,692,400],[767,415,798,420]])g6Pane(a,b,c,d,2,11);
          g6Pane(831,381,858,369,3,8,true);
          for(const [x,y] of [[652,383],[678,388],[707,394],[749,400],[781,405],[811,410]]){
            glow(x,y+14,12,'#ff9c327e');rect(x,y,2,27,'#ffc0677c');rect(x-1,y+24,4,2,g6Hot)
          }
          for(let i=0;i<30;i++){
            const a=i*Math.PI*2/30;
            rect(729+Math.cos(a)*13,362+Math.sin(a)*13,1,1,g6Hot)
          }
          glow(729,362,26,'#ffb63051');
          for(let i=0;i<7;i++)stroke(693-i,429+i*4,740-i,438+i*4,i%2?g6Rim:'#ffe994a6');
          if(!can.classList.contains('pt-paved')||lv<3){
            // Original glass-fronted office. Do not draw a replacement facade over the upgraded district.
            for(let i=0;i<2;i++){
              const top=428+i*19;
              stroke(96,top-3,153,top-19,'#76e4ffd5');
              for(let j=0;j<6;j++){
                const x=102+j*9,y=top-j*2.6,c=(i+j)%4?'#ffd17c':'#9ee9ff';
                rect(x,y,6,6,c+'a2');rect(x,y+1,2,4,c);rect(x+3,y,1,6,'#42253ca8')
              }
            }
          }
          // Shopfronts and the row of terraced homes use the original image as a window mask.
          // Use the pixel buffer already held by townLight. No second readback or persistent layer.
          for(const [x,y,r,b] of [[98,412,157,488],[168,466,201,502],[207,490,257,526],[260,508,317,546],[338,527,411,562]]){
            for(let t=y;t<b;t++)for(let j=x,k=(t*w+x)*4;j<r;j++,k+=4){
              const red=p[k],green=p[k+1],blue=p[k+2];
              if(night&&j<168&&t>410&&t<489&&blue>112&&green>76&&green>red*1.08&&blue<green*1.7){
                rect(j,t,1,1,blue>142?'#c2faff9e':'#3acaff6e')
              }else if(red>(night?82:182)&&green>(night?68:119)&&blue<green*(night?1.09:.86)&&green<red*.98){
                rect(j,t,1,1,red>178?'#fffaabdf':'#ffac459e')
              }
            }
          }
          for(const [x,y,r] of [[110,472,31],[139,452,23],[85,434,23],[217,494,17],[244,509,19],[294,526,14],[344,543,14],[399,548,19],[515,406,21],[726,433,25]])glow(x,y,r,'#ff923773');
          // Reflected gaslight along the curb and the square. Avoid the pitch and terraces.
          for(const [x,y,s] of [[29,335,.8],[185,393,1],[430,403,1],[626,309,.74],[699,477,1],[853,491,.9],[109,491,.95],[316,442,1.4],[378,424,.65]]){
            g6Pool(x,y,s,x===109||x===378)
          }
          if(v.map==='hill'){
            // Lit lancets in the west tower, kept below the skyline.
            for(const x of [35,44,53,63,72,82,92,102,111]){
              const t=147-Math.round(Math.abs(x-74)*.08);
              rect(x,t,1,6,'#fff1adbd');rect(x+2,t+1,1,5,g6Rim);
              glow(x,t+1,10,'#ff9d417e')
            }
            glow(78,128,25,'#ff9d417e');rect(78,124,2,9,'#ffe6a9b8');
            // A fine row of warm light across the distant brick viaduct.
            stroke(577,130,898,132,'#eaa56691');
            for(let i=0;i<17;i++){
              const x=584+i*19,y=128+(i>>3);
              rect(x,y,2,2,'#ffe9aca8');if(i%2===0)glow(x,y,8,'#ffc0618c')
            }
          }
          g.restore()
        }
        if(pcMarketDay(S.data))pcMarket(g,S.data,kit,accent,night);
        if(wet)rain7(g,night,kit,accent);
        // Edge treatment is painted once along with the plate, never a CSS screen filter.
        const shade=g.createLinearGradient(0,0,0,h);
        shade.addColorStop(0,night?'#120c2f38':'#1b74b128');shade.addColorStop(.18,'#ffffff00');
        shade.addColorStop(.74,'#160d3100');shade.addColorStop(1,'#100c3328');
        g.fillStyle=shade;g.fillRect(0,0,w,h);
        const rim=g.createLinearGradient(0,0,w,0);
        rim.addColorStop(0,'#1812382e');rim.addColorStop(.065,'#18123800');rim.addColorStop(.935,'#18123800');rim.addColorStop(1,'#1812382e');
        g.fillStyle=rim;g.fillRect(0,0,w,h);
        if(decor.mood)season127.ink(g,decor,kit,accent,park,win)
      }

      return can
    }
    function art(scene,band,kit){
      const map=['town-day','coast','metro'].includes(scene),style=map?city.value?.park:null,occupancy=map?city.value?.ratio:null;
      const view=map?season127.light(world.weather13()):{},match=map&&root.hasAttribute('data-fixture');
      const shirts=scene==='rooms-art'&&band===0?[...new Set((Array.isArray(S.data?.squad)?S.data.squad:[]).map(p=>String(p?.number)).filter(v=>/^[1-9]\d?$/.test(v)))].slice(0,5):[];
      const story=map?city.value?.story:null,wins=map?city.value?.wins.length:0;
      const d=S.data,decor=map?{...season127.decor(),g6Cards:g6Section(d,city.value),kind:fixtureArt(d),home:fixtureHome(d.next?.[0]),works:worksModel(d,city.value),lv:city.value?.lv||1,
        curb:coins.occupied11(3,4),corner:coins.occupied11(0),accent:trimFor(kit,d.color2),badge:by('ptBadge').querySelector('img'),initials:by('ptBadge').querySelector('.pt-monogram')?.textContent}:null;
      const design=map?JSON.stringify([decor.mood,decor.days,decor.left,decor.other,pcMarketDay(d),pcMarketDay(d)?[coins?.crowded9?.(),coins?.crowded9?.(true)]:null,badgeKey,decor.accent,decor.lv,decor.g6Cards,decor.kind,decor.home,decor.works,city.value?.training.step,city.value?.youth.step,city.value?.training.figures,city.value?.youth.figures]):'';
      const key=[map?city.value?.map:'',map?townScope(d):'',map&&busy9,decor?.parade,decor?.curb,decor?.corner,design,scene,kit,style,occupancy,band,shirts,wins,story?.section,story?.fans,story?.stage,story?.debut.length,story?.rack?.length,story?.cups.length,view.hour,view.s,view.effect,view.map,match].join('|'),host=by('ptWorld');
      if(host.style.getPropertyValue('--band')!==String(band))host.style.setProperty('--band',band);
      const eligible9=map&&body.dataset.pt==='map'&&!busy9&&!d.archive&&scene==='town-day';
      const crowd9=d.crowd;
      const verified9=crowd9&&(!crowd9.club||crowd9.club===d.club)&&(!crowd9.career||crowd9.career===d.career)&&
        (!crowd9.season||crowd9.season===d.season)&&!crowd9.guess&&!crowd9.predicted&&!crowd9.uncertain&&!crowd9.projected;
      const hill9=eligible9&&verified9&&city.value?.map==='hill'&&style==='small'&&city.value.cap>0&&city.value.cap<15000;
      const props9=eligible9&&pcMarketDay(d);
      const show11=!!(hill9&&visitRed11&&assets9.corridor?.naturalWidth);
      if(key===paintKey&&show11===red9()){
        if((!arm9||arm9.club!==townScope(d)||arm9.date!==d.gameDate)&&(hill9||props9))stageHome9(host,key,scene,band,kit,hill9,props9);
        return
      }
      paintKey=key;
      const serial9=++serialHome9;
      stageHome9(host,key,scene,band,kit,hill9,props9);
      worksLabels(decor?.works);
      if(show11){
        try{
          const picture=corridor9(assets9.corridor,view,kit||root.style.getPropertyValue('--shirt'),decor);
          picture._pcfPlate=key;townCanvas4=picture;
          host.dataset.art=scene;host.replaceChildren(picture);
          switchHome9(true);world.scene();return
        }catch(_){assets9.corridor=null}
      }
      const plates=map&&(decor.lv>1||wins)?city.plates.filter(Boolean):[];
      // These three local paths are fixed by the skin. Do not synchronously lay out
      // the newly populated scene to fetch its CSS variables on the first frame.
      const src=['town-day','rooms-art','stadium-art'].includes(scene)?'"/pt-'+scene+'.webp"':
        getComputedStyle(host).getPropertyValue('--pt-'+scene).trim();
      host.dataset.art=scene;
      const img=new Image(),layer=map&&style!=='standard'?new Image():null;
      let finished=false;
      const apply=()=>{
        if(finished||serial9!==serialHome9||!root||paintKey!==key||plates.some(a=>!a.complete)||!host.isConnected||!img.naturalWidth||(layer&&!layer.naturalWidth))return;
        try{
          finished=true;
          let picture=map&&(layer||occupancy!=null||decor.quiet)?venue(img,layer,style,decor.quiet?0:occupancy):img;
          if(kit&&!map)picture=uniform(picture,scene,band,kit);
          if(map)picture=townLight(picture,view,style,kit||root.style.getPropertyValue('--shirt'),match,story,wins,decor);
          if(map&&decor.badge&&!decor.badge.complete){
            decor.badge.addEventListener('load',()=>{
              if(serial9===serialHome9&&root&&paintKey===key&&host.firstChild===picture&&decor.badge.isConnected)gate4(picture,decor,kit,style,view.hour==='night')
            },{once:true})
          }
          if(shirts.length){
            if(picture===img){picture=document.createElement('canvas');picture.width=img.naturalWidth;picture.height=img.naturalHeight;picture.getContext('2d').drawImage(img,0,0)}
            const g=picture.getContext('2d');
            g.textAlign='center';g.font='900 17px sans-serif';g.lineWidth=3;
            g.strokeStyle='#172035';g.fillStyle='#fff5d4';
            shirts.forEach((v,i)=>{const x=356+82*i;g.strokeText(v,x,84);g.fillText(v,x,84)})
          }
          if(map&&picture===townCanvas4)picture._pcfPlate=key;
          host.replaceChildren(picture);switchHome9(false);world.scene();
        }catch(_){host.replaceChildren(img);switchHome9(false)}
      };
      const error=()=>{if(serial9===serialHome9&&paintKey===key&&root&&host.isConnected)fail()};
      for(const plate of plates)if(!plate.complete){
        plate.addEventListener('load',apply,{once:true});plate.addEventListener('error',apply,{once:true})
      }
      if(layer){layer.onload=apply;layer.onerror=error;layer.src='/pt-'+style+'.webp'}
      img.onload=apply;img.onerror=error;img.src=src.slice(1,-1);
    }
    const yes=x=>x===true||x===1||/^true$/i.test(String(x));
    const day=x=>String(x||'').slice(0,10).replace(/-/g,'.');
    const clean=x=>x?(Y.cleanName?Y.cleanName(String(x)):String(x)):'';
    // Coin studio. Pictures are static. Only the existing shop can charge for confirmed purchases.
    function townScope(x){return JSON.stringify([x.career,x.club,x.clubId??x.clubID??x.clubUid??x.teamId??x.teamUid??null])}
    function coinStudio(Y){
      let box=null,d=null,tab='A',cfg={},owner='',key='',raw='',locked=false,version='',undo=null,photoRow=null,
          slot=0,pick='base',peek=0,confirmSlot=-1,compare=false,origin=null,homeKey='',visibleMode='',playing=false;
      const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
      const fmt=v=>v!=null&&v!==''&&Number.isFinite(+v)?Number(v).toLocaleString('ko-KR'):'—';
      const titles={A:'마을 꾸미기',I:'풍경 보관함',F:'사진관',J:'관중 직조소',H:'마을 타임랩스'};
      const bt=(a,t,k='')=>'<button type="button" data-pc="'+esc(a)+'" class="pcb '+esc(k)+'">'+esc(t)+'</button>';
      const clone=x=>JSON.parse(JSON.stringify(x));
      const scope=townScope;
      // gfx8 · points in the same 900 × 563 coordinate system as townLight.
      const mounts8={mast8:[10,13],pennant8:[10,13],scarf8:[11],seat8:[11],portal8:[12],corner8:[14]};
      const slots=[['광장',686,474,44],['입구',363,413,31],['가로수길',583,337,33],['공원',642,463,40],
        ['원정로',623,309,30],['거리',71,376,32],['상점',237,421,28],['시장길',138,489,38],['매표소',407,390,32],['기념길',724,488,29],
        ['서쪽 지붕'],['응원석'],['정문'],['동쪽 지붕'],['코너']];
      const stadium8={
        standard:[[207,205,51],[275,248,68],[300,418,66],[471,190,51],[181,300,24]],
        large:[[185,196,49],[277,228,71],[320,420,66],[459,166,48],[200,278,24]],
        small:[[396,205,43],[428,239,54],[300,425,66],[478,214,43],[143,289,24]]
      };
      const sites9=[[730,414,37],[206,403,26],[575,407,28],[680,417,32],[428,373,27],[32,403,29],[165,401,26],[91,470,31],[310,393,25],[847,439,25],
        [209,197,45],[376,229,52],[251,381,51],[450,193,44],[221,300,19]];
      const site8=(i,p=city.value?.park,current=true)=>current&&red9()&&p==='small'?sites9[i]:i>=10?(stadium8[p]||stadium8.standard)[i-10]:slots[i].slice(1);
      // deco10 · positions in the same 900 × 563 plane as the two home plates.
      const pavements10=[
        [[686,465],[355,426],[449,464],[643,465],[600,461],[38,353],[237,412],[131,386],[404,404],[760,491]],
        [[719,427],[224,396],[580,449],[673,441],[446,433],[34,410],[160,425],[83,426],[318,392],[844,447]]
      ];
      // Clear the old pedestrians, steps and foreground roofs on each plate.
      const curbs11=[
        [[685,467],[389,411],[469,471],[626,465],[628,470],[42,348],[248,418],[139,383],[404,404],[759,493]],
        [[720,434],[241,397],[586,468],[663,431],[457,437],[35,419],[157,426],[88,431],[318,392],[795,444]]
      ];
      function point10(n,id,park=city.value?.park,current=true){
        const site=site8(n,park,current);
        if(+n<10&&isDeco11(id)){
          const red=current&&red9()&&park==='small';
          return [...curbs11[red?1:0][n],art11[id][2].length]
        }
        if(+n>=10||!useSheet10(id))return site;
        const red=current&&red9()&&park==='small';
        let [x,y]=pavements10[red?1:0][n];
        // A stain belongs wholly on the paving, never on a wall or a grass verge.
        if(id==='puddle10'){
          const apron=red?{0:[724,426],2:[583,459],3:[678,423],4:[449,435],5:[49,414],7:[86,426],8:[310,396],9:[793,439]}:
            {0:[685,474],2:[407,458],3:[642,457],4:[605,468],5:[36,356],7:[129,390],8:[404,406],9:[742,488]};
          [x,y]=apron[n]||[x,y]
        }
        return [x,y,Math.max(12,40-cells10[id][2])]
      }
      let closeup8=false;
      const zoom8=()=>(tab==='M'||tab==='A')&&closeup8;
      function lens8(m){
        if(tab==='A'&&!zoom8()||tab==='I')return [0,tab==='A'&&slot>=10?106:144,900,373];
        if(!zoom8())return [0,0,900,563];
        const [x,y,s]=point10(slot,pick),w=slot>=10?275:245,h=tab==='A'?w*430/1100:w*9/16;
        return [Math.max(0,Math.min(900-w,Math.round(x-w*.5))),Math.max(0,Math.min(563-h,Math.round(y-s*.45-h*.52))),w,h]
      }
      function badge8(){
        const img=by('ptBadge')?.querySelector('img');
        return img?.isConnected&&img.complete&&img.naturalWidth&&!img.hidden?img:null
      }
      function stadiumPiece8(g,id,size,print=false,park='standard',icon=false){
        const kit=root?.style.getPropertyValue('--shirt')||'#0a7866',alt=trimFor(kit,d.color2),I='#162135',W='#fff4d5',G='#f7c061',C='#d9e7ea',S='#647288';
        const text=kitLum(kit)>.28?I:W,edge=Math.abs(kitLum(kit)-kitLum(alt))<.14?text:alt;
        const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
        const shield=(x,y,w)=>{
          const logo=!print&&badge8();
          r(x-1,y-1,w+2,w+2,I);r(x,y,w,w,W);r(x+1,y+1,w-2,w-2,kit);
          if(logo){
            const ratio=(w-3)/Math.max(logo.naturalWidth,logo.naturalHeight),a=Math.round(ratio*logo.naturalWidth),b=Math.round(ratio*logo.naturalHeight);
            g.drawImage(logo,x+Math.round((w-a)/2),y+Math.round((w-b)/2),a,b)
          }else{
            const name=by('ptBadge')?.querySelector('.pt-monogram')?.textContent||'FC';
            g.fillStyle=text;g.font='900 13px YgLatin,"Malgun Gothic",sans-serif';g.textAlign='center';g.textBaseline='middle';
            g.fillText(name,x+w/2,y+w/2,w-4)
          }
        };
        g.save();g.imageSmoothingEnabled=false;g.scale(size/64,size/64);
        if(id==='mast8'||id==='pennant8'){
          const crest=id==='mast8';
          r(6,59,14,4,I);r(8,58,10,2,G);r(10,5,5,55,I);r(11,6,2,53,C);
          r(9,2,7,6,I);r(10,3,5,4,G);r(10,3,3,2,W);
          if(crest){
            for(let i=0;i<45;i++){
              const x=15+i,y=9+Math.round(2*Math.sin((i-6)*.145));
              r(x,y-1,1,35,I);r(x,y,1,33,kit);r(x,y+1,1,3,edge);r(x,y+29,1,3,edge);
              if(i<6||i>26&&i<32)r(x,y,1,33,'#11223a33');
              if(i>35)r(x,y,1,33,'#fff8ed24')
            }
            shield(24,14,25)
          }else{
            for(let i=0;i<44;i++){
              const y=9+Math.floor(i*.32),h=34-2*Math.floor(i*.32);
              r(15+i,y,1,h,I);r(15+i,y+2,1,h-4,i<11||i>=21&&i<=27?edge:kit)
            }
          }
        }else if(id==='portal8'){
          for(const x of [2,51]){
            r(x,26,11,37,I);r(x+1,26,9,36,kit);r(x+1,27,2,34,edge);
            for(const y of [31,52,56])r(x+1,y,9,2,G);r(x-2,60,15,4,I);r(x-1,60,13,2,S)
          }
          for(let x=0;x<64;x++){
            const y=11+Math.round((x-32)**2*.014);
            r(x,y,1,15,I);r(x,y+1,1,12,kit);r(x,y+1,1,2,edge);r(x,y+11,1,2,G);
            if(x%5===1)r(x,y+6,2,2,W)
          }
          shield(16,0,32)
        }else if(id==='scarf8'||id==='seat8'){
          g.translate(0,icon?-16:0);
          const seats=id==='seat8',h=seats?18:14;
          for(let x=1;x<63;x++){
            const y=42+Math.round((x-32)*(park==='small'?.083:-.18));
            r(x,y,1,h,I);r(x,y+1,1,h-2,kit);r(x,y+1,1,2,edge);r(x,y+h-3,1,2,edge);
            if(!seats){
              if(x%14<6)r(x,y+3,1,h-6,edge);
              if(x%7<4)r(x,y+h,1,3,G);
            }else{
              const col=Math.floor((x-17)/3),glyph=[31,16,30,16,16],letter=[31,16,16,16,31];
              for(let j=0;j<5;j++)if(col>=0&&col<=10&&col!==5&&((col<5?glyph:letter)[j]&(16>>(col%6))))r(x,y+4+2*j,1,2,text)
            }
          }
        }else{
          for(const [x,y] of [[9,16],[33,4]]){
            r(x-4,y+39,11,3,'#12203691');r(x,y,4,40,I);r(x+1,y,2,39,W);
            r(x+3,y,24,17,I);r(x+3,y+1,22,15,kit);r(x+3,y+2,22,4,edge);
            r(x+4,y+9,9,5,edge);r(x+17,y+9,6,5,edge)
          }
        }
        g.restore()
      }
      // deco10 · one lossless sheet, eight columns. [cell, ink left, top, width, height].
      // Native foot (32,40) includes the original material-specific contact shadow.
      const cells10={
        'display10':[0,15,15,35,31],'stone10':[1,15,6,36,40],'turn10':[2,14,9,34,38],
        'rail10':[3,17,9,32,37],'puddle10':[4,15,36,31,9],'mower10':[5,11,19,38,28],
        'medic10':[6,11,17,41,29],'umbrella10':[7,21,11,23,34],'barrel10':[8,23,14,20,31],
        'nest10':[9,19,9,23,36],'chestnut10':[10,14,13,34,34],'gram10':[11,16,4,30,42],
        'kilns10':[12,14,12,36,35],'bridge10':[13,11,16,42,30],'tower10':[14,9,2,42,45],
        'milk10':[15,16,17,36,29],'crossing10':[16,12,6,41,41],'wet10':[17,14,37,35,7],
        'sign':[18,18,14,31,33],'arch':[19,16,7,37,38],'awning':[20,14,8,38,38],
        'base':[21,19,24,31,21],'beacon':[22,24,9,17,35],'bed-fall':[23,19,25,31,20],
        'bed-summer':[24,19,25,31,20],'bed-winter':[25,19,25,31,20],'bed':[26,19,24,31,21],
        'bench':[27,18,24,30,22],'bike':[28,21,23,28,22],'blossom':[29,16,4,32,39],
        'bunting':[30,18,18,33,29],'busstop':[31,12,13,40,34],'drum':[32,25,24,20,19],
        'fir':[33,20,3,25,40],'fountain':[34,17,15,31,30],'gaslamp':[35,29,11,10,33],
        'honey':[36,19,15,27,30],'jerseys':[37,13,7,41,40],'kickball':[38,25,9,15,35],
        'lantern':[39,26,16,13,27],'lights':[40,18,15,33,32],'lime':[41,16,5,33,38],
        'mailbox':[42,28,26,11,18],'maple':[43,18,4,28,39],'mural':[44,16,18,36,28],
        'nightfair':[45,16,12,35,34],'phone':[46,22,14,21,31],'plinth':[47,18,25,29,21],
        'pond':[48,13,27,40,19],'popcorn':[49,18,14,29,32],'pumpkin':[50,17,23,28,20],
        'pup':[51,21,27,28,17],'rocket':[52,24,15,20,30],'soda':[53,23,18,18,27],
        'taco':[54,4,8,55,39],'wheel':[55,15,2,33,45]
      };
      const has10=id=>Object.hasOwn(cells10,id);
      let image10=null,task10=null,failed10=false;
      // A missing sheet must not hide an older owner's procedural artwork.
      const useSheet10=id=>has10(id)&&(!failed10||collection10.some(o=>o.id===id));
      let root10=null;
      function unhook10(){if(root10)for(const type of ['pointerdown','pointermove','keydown'])root10.removeEventListener(type,wake10);root10=null}
      function wake10(ev){if(!ev.isTrusted||document.hidden)return;unhook10();load10()}
      function hook10(){
        if(!root||root===root10)return;
        unhook10();root10=root;
        for(const type of ['pointerdown','pointermove','keydown'])root.addEventListener(type,wake10,{passive:true})
      }
      function load10(){
        if(task10)return task10;
        if(!d||live()||visibleMode!=='map'||!root?.isConnected)return null;
        task10=new Promise(resolve=>{
          const img=new Image();img.decoding='async';
          img.onload=()=>resolve(img.naturalWidth===512&&img.naturalHeight===336?img:null);
          img.onerror=()=>resolve(null);img.src='/pt-deco10.webp'
        }).then(img=>{
          image10=img;failed10=!img;homeKey='';
          if(!d||!root?.isConnected||live()||visibleMode!=='map'||!S.data||scope(S.data)!==owner)return img;
          home();
          if(box?.open&&['A','I','M'].includes(tab))repaint();
          return img
        });
        return task10
      }
      function caption10(id,state=d){
        if(id!=='rail10'&&id!=='stone10'||!state||previewOnly9()||live()||!S.data||scope(state)!==scope(S.data))return '';
        return world.inscription10(state,id)
      }
      function stamp10(data){
        if(!data||visibleMode!=='map'||!cfg.slots||!root||playing)return '';
        const ids=Object.values(cfg.slots);
        if(box?.open)ids.push(tab==='M'?miniId:pick);
        if(!ids.includes('rail10')&&!ids.includes('stone10'))return '';
        return [ids.includes('rail10')?caption10('rail10',data):'',ids.includes('stone10')?caption10('stone10',data):''].join('|')
      }
      function description10(o){
        const text=caption10(o.id);
        return text?(o.id==='stone10'?'시즌 최종 기록 · ':'다음 원정 · ')+text:o.detail
      }
      function variant10(id,v){
        if(id==='puddle10'&&v.effect==='rain')return 'wet10';
        return id==='bed'&&has10('bed-'+v.s)?'bed-'+v.s:id
      }
      // Marker pixels are reserved for woven material. Pull highly saturated colours
      // back to the same neighbourhood as the roofs, preserving hue and lightness.
      function cloth10(col){
        const rgb=kitRGB(col),hi=Math.max(...rgb),lo=Math.min(...rgb),m=(hi+lo)/2;
        const f=hi===lo?1:Math.min(1,1.42*Math.min(m,255-m)/(hi-lo));
        return rgb.map(c=>Math.round(m+(c-m)*f))
      }
      function texture10(id,v,current=true){
        const ref=variant10(id,v),[n]=cells10[ref];
        const tile=document.createElement('canvas');tile.width=64;tile.height=48;
        const g=tile.getContext('2d');g.imageSmoothingEnabled=false;
        g.drawImage(image10,n%8*64,Math.floor(n/8)*48,64,48,0,0,64,48);
        if(['jerseys','bunting','sign','drum','kickball','pup','mural','rocket'].includes(id)){
          const raw=root.style.getPropertyValue('--shirt').trim(),kit=/^#[a-f0-9]{6}$/i.test(raw)?raw:'#b7293c';
          const mid=cloth10(kit),alt=cloth10(trimFor(kit,d.color2));
          const light=mid.map((c,i)=>Math.round(c*.65+[255,238,203][i]*.35)),dark=mid.map((c,i)=>Math.round(c*.63+[58,30,48][i]*.37));
          const pixels=g.getImageData(0,0,64,48),p=pixels.data;
          for(let j=0;j<p.length;j+=4){
            if(p[j+3]!==255)continue;
            const tag=(p[j]<<16)|(p[j+1]<<8)|p[j+2];
            const rgb=tag===0xff00ff?mid:tag===0xff55ff?light:tag===0xaa00aa?dark:tag===0x00ffff?alt:null;
            if(rgb)p.set(rgb,j)
          }
          g.putImageData(pixels,0,0)
        }
        const text=current&&caption10(id);
        if(text){
          g.fillStyle='#ffeecb';
          if(id==='stone10'){
            // A 3×5 engraving of the opening year. The full season and rank are in the shop.
            const digits=[31599,11415,29671,29647,23497,31183,31215,29257,31727,31695];
            for(let i=0;i<4;i++)for(let j=0;j<15;j++)if(digits[+text[i]]&(1<<(14-j)))
              g.fillRect(22+4*i+j%3,24+i+Math.floor(j/3),1,1)
          }else{
            g.save();g.transform(1,-.29,0,1,32,25.5);g.textAlign='center';g.textBaseline='middle';
            g.font='bold 8px YgLatin,"Malgun Gothic",sans-serif';
            const chars=Array.from(text);let name=text;
            if(g.measureText(name).width>24){
              while(chars.length>1&&g.measureText(chars.join('')+'…').width>24)chars.pop();
              name=chars.join('')+'…'
            }
            g.fillText(name,0,0,24);g.restore()
          }
        }
        return tile
      }
      function icon10(g,id,x,y,size){
        if(!task10&&box?.open)load10();
        if(!image10)return;
        const v=world.weather13(),[,l,t,w,h]=cells10[variant10(id,v)],s=(size-6)/Math.max(w,h);
        const width=Math.round(w*s),height=Math.round(h*s);
        g.save();g.imageSmoothingEnabled=false;
        g.drawImage(texture10(id,v),l,t,w,h,Math.round(x+(size-width)/2),Math.round(y+(size-height)/2),width,height);
        g.restore()
      }
      // quiet11 · native 900×563 art. Each row is one pixel high, with separate foot contacts.
      const ink11={c:'#ffeecb',o:'#e6ad62',p:'#ffda95',r:'#ca583c',h:'#b46b42',b:'#7d4938',d:'#53353a',
        m:'#a2ab95',s:'#63756b',w:'#d6dcc5',e:'#95bca0',t:'#487c70',a:'#325c56',i:'#1d4049'};
      const art11={
        chess11:[30,[[1,16,4],[10,16,9],[23,11,5]],[
          '..........ii',
          '..........ii....cc',
          '..........i..wm.cc',
          '.........iiitcc.ocww',
          '.......wccittccococttw..ppooh',
          '......wttcccttccctttte.pooohhb',
          '......mwtttcctttcctss.hhhbbdb',
          '..ppoo.mmwwttcccttsss..bhb.b',
          'ppooohh..mmmmwwssssa...bhb.b',
          'ooohhb.....mmmsaas.....bhb.d',
          'hhhbbd......wmsa.......bdb.d',
          '.bh.b.......wmsa',
          '.bh.b.......wmsa',
          '.bh.b......wmmsas',
          '.bh.b.....wwmmsass',
          '.bd.d....wmmmmmssss',
          '...........mmssss'
        ]],
        scraper11:[18,[[0,7,5],[3,8,4],[6,9,6],[10,9,4],[16,8,2]],[
          '....cco',
          '....oooooo',
          '....pb.bbooopp',
          '....oh....hbboopco',
          '...pphho.....dd.oh',
          '.ohohhooohh.....oh',
          'hhohhhohhhoohh..ob',
          '.bbhhbohhoohhoohdb',
          '....bbhhhohhohb',
          '........bbbbb'
        ]],
        reel11:[20,[[0,15,12],[16,14,4]],[
          '....eeeee.tt',
          '..eettteeeett',
          '.ettaiiiate.aa',
          '.ttaeetteet.ia',
          '.taiettiiattia',
          '.eateiooiaeaia',
          '.tateiooiataia',
          '.taitaaaeteaie',
          '.heattteetaaia',
          '.boaaiiaaaaiiia',
          '.bahattteaa..ia',
          '.booaaaiiaa..ie..po',
          '.h..ae...ie...tttooh',
          'teeetteeeea....iihhb',
          'aaaaaiiiiiii'
        ]],
        hedgehog11:[24,[[0,11,10],[5,12,6],[11,10,5],[15,8,5],[21,7,2],[20,10,2]],[
          '.....pooo',
          '...pohohhohh',
          '..ohhbbbbobhhoh',
          '.oobddddbobhbhohh',
          '.ohdddidbhbbohbhhh',
          'ohbdiiaiddbhbbohbhb..eo',
          'hhdiibdbdddbhbohbbdb.ah',
          'hbdbhbhohbddbhbbbbbd',
          'hdhbohobhohddbbbdd...or',
          'bbhopbopipodbddd....oh',
          'bdbbhbhhppooi........b',
          '...dddddddb'
        ]],
        pump11:[20,[[0,12,11],[13,10,6]],[
          '.........ppp',
          '........hcctb',
          '.eeee...pcich',
          'etttaa...hoh...cccet',
          'taaaaii...b...ccctti',
          '.iiitoh...b..ccttccp',
          '...bitoo..b..ccttcct',
          '.....btoohb..pecceti',
          '....aaiithb...mpettb',
          '.eettttaittthh.hbhb',
          'tttaaaaaaaiiiiiaab',
          'iiiiiiaaaii'
        ]]
      };
      const isDeco11=id=>Object.hasOwn(art11,id);
      let awake11=false;
      function texture11(id){
        const [w,feet,rows]=art11[id],tile=document.createElement('canvas');
        tile.width=64;tile.height=48;
        const g=tile.getContext('2d');g.translate(32-w/2,40-rows.length);
        for(const [x,y,width] of feet){
          g.fillStyle='#472d455e';g.fillRect(x,y,width,1);
          g.fillStyle='#472d4531';g.fillRect(x+2,y+1,width+1,1);
          g.fillStyle='#472d451c';g.fillRect(x+4,y+2,width,1)
        }
        rows.forEach((row,y)=>{
          for(let x=0;x<row.length;x++)if(row[x]!=='.'){
            g.fillStyle=ink11[row[x]];g.fillRect(x,y,1,1)
          }
        });
        g.resetTransform();return tile
      }
      function ground10(g,v,dark,winter){
        g.globalCompositeOperation='source-atop';
        g.fillStyle=dark?'#1e285779':v.hour==='gold'?'#d481383a':winter?'#b9cde52b':'#00000000';
        g.fillRect(0,0,64,48);
        if(v.effect==='rain'||v.effect==='snow'){
          g.fillStyle=v.effect==='rain'?'#2b506e35':'#dbe9f53d';g.fillRect(0,0,64,48)
        }
        g.globalCompositeOperation='source-over'
      }
      // The remaining procedural pieces use their own bottom contour, not a common slab.
      function contact10(g,size,winter){
        const p=g.getImageData(8,8,size,size).data,feet=[];
        let base=0;
        for(let i=0;i<size;i++){
          for(let j=size-1;j>=0;j--)if(p[4*(j*size+i)+3]>180){feet.push([i,j]);base=Math.max(base,j);break}
        }
        g.globalCompositeOperation='destination-over';
        for(const [i,j] of feet){
          if(j>=base-2){
            g.fillStyle='#55294038';g.fillRect(i+11,j+10,3,2);
            g.fillStyle='#48253685';g.fillRect(i+8,j+9,1,1)
          }
          if(winter&&i>0&&i<size-1)for(let k=0;k<size*.72;k++){
            if(p[4*(k*size+i)+3]>200){
              if(p[4*(k*size+i+1)+3]>200){g.fillStyle='#f2f7ff';g.fillRect(8+i,7+k,1,2)}
              break
            }
          }
        }
        g.globalCompositeOperation='source-over'
      }
      // One still tile per occupied position. Shared by scenery, workshop, shop and postcard.
      function tile8(id,n,park,sky,print=false,current=true){
        // Fable FIX-1: the 35 redrawn ids keep their procedural art until the sheet is in; the sheet loads after input (or with the shop open)
        if(useSheet10(id)&&!task10){if(box?.open)load10();else hook10()}
        const native=useSheet10(id)&&(!!image10||collection10.some(o=>o.id===id)),[x,y,size]=native?point10(n,id,park,current):site8(n,park,current),s=+n>=10;
        const v=world.weather13(),dark=sky==='night'||sky!=='day'&&v.hour==='night',winter=v.s==='winter'||v.effect==='snow';
        if(isDeco11(id)){
          const [px,py]=point10(n,id,park,current),tile=texture11(id);
          ground10(tile.getContext('2d'),v,dark,winter);
          return {tile,left:px-32,top:py-40}
        }
        if(native){
          const tile=image10?texture10(id,v,current):document.createElement('canvas');
          if(!image10){tile.width=64;tile.height=48}
          else ground10(tile.getContext('2d'),v,dark,winter);
          return {tile,left:x-32,top:y-40}
        }
        if(id==='corner8'){
          const [u,t]=current&&red9()&&park==='small'?[401,249]:park==='small'?[338,242]:park==='large'?[350,244]:[346,242];
          const tile=document.createElement('canvas');tile.width=u-x+23;tile.height=y-t+27;
          const g=tile.getContext('2d'),kit=root.style.getPropertyValue('--shirt'),accent=trimFor(kit,d.color2);
          for(const [px,py] of [[x,y],[u,t]]){
            const a=px-x+3,b=py-t+24;
            const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
            fill(a-2,b,10,2,'#071c2477');fill(a-1,b-21,3,22,'#342838');fill(a,b-20,1,20,'#fff5d4');
            fill(a+1,b-20,13,10,'#33293c');fill(a+1,b-19,12,8,kit);fill(a+1,b-18,12,2,accent);fill(a+1,b-14,12,2,accent)
          }
          return {tile,left:x-3,top:t-24}
        }
        const tile=document.createElement('canvas');tile.width=size+16;tile.height=size+16;
        const g=tile.getContext('2d');g.imageSmoothingEnabled=false;
        const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
        g.save();g.translate(8,8);
        if(s)stadiumPiece8(g,id,size,print,park);
        else piece(g,id,0,0,size,true);
        g.restore();
        const b=8+size,m=8+Math.floor(size/2);
        if(!s&&!craftIndex9.has(id))contact10(g,size,winter);
        g.globalCompositeOperation='source-atop';
        r(0,0,b+8,b+8,dark?'#1e285760':winter?'#acc4dc39':v.hour==='gold'?'#d4813840':'#88533e1e');
        g.globalCompositeOperation='source-over';
        if(dark&&id==='portal8'){
          const y0=b-Math.floor(size*.32);
          for(const z of [m-Math.round(size*.24),m+Math.round(size*.24)]){
            const a=g.createRadialGradient(z,y0,0,z,y0,Math.round(size*.27));
            a.addColorStop(0,'#ffd17883');a.addColorStop(1,'#ff8a2500');r(z-16,y0-16,32,32,a);
            r(z-1,y0,3,2,'#ffdc8d');r(z,y0,1,1,'#fff6c9')
          }
        }
        return {tile,left:Math.round(x-size/2)-8,top:y-size-8}
      }
      const limit=()=>5+townStage7(city.value);
      const ids=cat=>coinGoods.filter(o=>o.cat===cat).map(o=>o.id);
      function shape(v){
        const slots={},seen=new Set();
        for(let i=0;i<15;i++){
          const id=v?.slots?.[i],good=deco(id);
          if(good&&!seen.has(id)&&(!limited127(id)||locations.fair8.includes(i))&&(good.group==='stadium'?mounts8[id].includes(i):i<10)){seen.add(id);slots[i]=id}
        }
        return {slots,sky:['day','night'].includes(v?.sky)?v.sky:'auto'}
      }
      function sane(s){
        const c={...shape(s),books:[0,1].map(i=>{const b=s?.books?.[i];return b?{...shape(b),name:String(b.name||'풍경 '+(i+1)).trim().slice(0,12)}:null}),
          last:s?.last===1?1:0,finish:ids('pfin').includes(s?.finish)?s.finish:'base',yarn:ids('ptknit').includes(s?.yarn)?s.yarn:'base',
          pair:Array.isArray(s?.pair)?s.pair.filter(v=>typeof v==='string'&&v.length<=32).slice(0,2):[],notice:String(s?.notice||'').slice(0,32),
          stitch:s?.stitch===true,showClub:s?.showClub!==false,showDate:s?.showDate!==false,showCrowd:s?.showCrowd!==false};
        return c
      }
      function read(){
        locked=true;cfg=sane(null);raw='';key='';
        if(!d?.career||!d.club||owner.length>600)return;
        try{
          key=Y.careerKey(d,'ptCoin1');if(!key)return;
          const str=localStorage.getItem(key);
          if(str&&str.length>131072)return;
          const data=str===null?{v:1,clubs:{}}:JSON.parse(str);
          if(data?.v!==1||!data.clubs||typeof data.clubs!=='object'||Array.isArray(data.clubs))return;
          raw=str;cfg=sane(data.clubs[owner]);locked=false
        }catch(_){}
      }
      function commit(){
        try{
          if(previewOnly9()||!S.data||S.data.archive)throw Error();
          if(locked||d.archive||scope(S.data)!==owner||localStorage.getItem(key)!==raw)throw Error();
          const data=raw===null?{v:1,clubs:{}}:JSON.parse(raw);
          data.clubs[owner]=sane(cfg);
          const next=JSON.stringify(data);
          if(Object.keys(data.clubs).length>64||next.length>131072)throw Error();
          if(next!==raw&&!Y.saveJson(key,data))throw Error();
          raw=next;return true
        }catch(_){read();message('저장할 수 없어요. 구단과 저장 공간을 확인해 주세요.');return false}
      }
      function live(){const m=S.data?.liveMatch?.match;return playing||Y.matchOn?.()||yes(m?.live)&&!yes(m?.done)}
      function allowPlay(ongoing=false){return !!box&&!live()&&!calm()&&world.weather13().move!=='off'&&!root?.hasAttribute('data-restrained')&&(ongoing||canStart())}
      function message(t){const m=box?.querySelector('#pcMsg');if(m)m.textContent=t}
      // One local modal: paid items move from preview to confirmation to apply.
      // No background polling or second wallet. The short-lived quote is bound to a club and a good.
      let miniGroup='square',miniId='fountain',offer=null,backTo='A',workGroup='season',miniBusy=false;
      const miniItem=()=>coinGoods.find(o=>o.group===miniGroup&&o.id===miniId);
      function resetOffer(){offer=null;swap11=null}
      function findGroup(key,item){
        miniGroup=key;const goods=byGroup(key);
        const selected=goods.find(o=>o.id===item)||goods[0];
        miniId=selected.id;compare=false;selectSpot(selected);resetOffer()
      }
      function openMini(item=null){
        closeup8=false;
        backTo=tab==='M'?'A':tab;historyStop();photoReset();if(backTo!=='F')photoRow=null;
        tab='M';registerGoods();findGroup(item?.group||'square',item?.id||'fountain');
        repaint()
      }
      function purchase(cat,id){
        const o=coinIndex.get(cat+':'+id);if(o)openMini(o)
      }
      // gfx8 · quotes stay with the existing coin service. Sorting never changes a selection.
      let dearFirst8=false;
      function shelf8(group){
        return byGroup(group).map(item=>({item,price:priceFor(item.cat,item.id)}))
          .sort((a,b)=>a.price==null||b.price==null?Number(a.price==null)-Number(b.price==null):
            dearFirst8?b.price-a.price:a.price-b.price).map(x=>x.item)
      }
      function categories(isShop){
        return '<nav class="mc-groups" aria-label="상품 분류">'+Object.entries(groups).filter(([k])=>isShop||locations[k]).map(([k,label])=>{
          const on=(isShop?miniGroup:workGroup)===k;
          return '<button type="button" data-pc="'+(isShop?'group:':'wk:')+k+'" aria-pressed="'+on+'">'+label+(isShop?'<small>'+byGroup(k).length+'</small>':'')+'</button>'
        }).join('')+'</nav>'
      }
      function slotBar(item){
        return '<div class="mc-seats"><strong>놓을 자리</strong><div>'+validSlots(item).map(n=>'<button type="button" data-pc="slot:'+n+'" aria-pressed="'+(n===slot)+'" title="'+esc(cfg.slots[n]?deco(cfg.slots[n])?.name+(stored127(cfg.slots[n])?' · 보관 중':''):'빈 자리')+'"'+(cfg.slots[n]?' class="mc-used8"':'')+'>'+esc(slots[n][0])+(stored127(cfg.slots[n])?' · 보관 중':'')+'</button>').join('')+'</div></div>'
      }
      function shopScene(o){
        if(o.cat==='pfin')return '<div class="mc-preview paper"><canvas width="864" height="486" data-sample aria-label="엽서 마감 미리 보기"></canvas></div>';
        if(o.cat==='ptknit')return '<div class="mc-preview yarn"><b>이번 시즌의 관중 목도리</b><canvas width="1200" height="202" data-sample aria-label="목도리 끝단 미리 보기"></canvas><span>'+esc(pcfData(currentRow()).problem||'끝단을 바꿔도 관중 비율은 그대로예요.')+'</span></div>';
        return '<div class="mc-preview town">'+scenery(previewModel())+'<div class="mc-scene-tag">'+(compare?'현재 배치':slots[slot][0]+' · 미리 보기')+'</div>'+'<div class="mc-look8">'+bt('zoom8',zoom8()?'전체 보기':'확대 보기',zoom8()?'on':'')+bt('compare',compare?'미리 보기':'원래 모습','mc-compare')+'</div></div>'
      }
      function miniView(){
        const o=miniItem(),goods=shelf8(miniGroup),own=owns(o.cat,o.id),have=balance(),price=priceFor(o.cat,o.id),why=reason127(o,own);
        const on=o.cat==='ptdeco'?cfg.slots[slot]===o.id:cfg[o.cat==='pfin'?'finish':'yarn']===o.id;
        const blocked=!!why||locked||!!d.archive||!S.data||!!S.data.archive||previewOnly9(),amount=price??o.price,isDec=o.cat==='ptdeco';
        const selectedName=isDec&&cfg.slots[slot]&&cfg.slots[slot]!==o.id?deco(cfg.slots[slot])?.name:'';
        const note=(stored127(o.id)?'보관 중 · '+why:why)||(isDec&&selectedName?selectedName+' 대신 놓아요. 기존 장식은 보유함에 남아요.':description10(o)||(
          o.cat==='pfin'?'사진관의 엽서 테두리와 인쇄 질감을 골라 보세요.':
          o.cat==='ptknit'?'목도리 끝에만 입히는 마감이에요.':
          '보유한 장식은 원하는 자리로 다시 옮길 수 있어요.'));
        const grid=goods.map(p=>{
          const here=p.id===miniId,got=owns(p.cat,p.id),wait=restriction(p.id);
          return '<button type="button" class="mc-good" data-pc="goods:'+p.id+'" aria-pressed="'+here+'">'+
            '<canvas width="96" height="96" data-good="'+p.id+'" aria-hidden="true"></canvas><span><b>'+esc(p.name)+'</b>'+
            '<small class="'+(got?'mc-owned':'')+'">'+(wait?'한정 · ':'')+esc(priceLabel(p))+'</small></span></button>'
        }).join('');
        let bar;
        if(offer&&!own&&!blocked){
          bar='<div class="mc-offer" role="group" aria-label="구매 확인"><div'+(fmt(have).length>9?' class="g7-wide"':'')+'><strong>'+esc(o.name)+' 구매 확인</strong><span>'+fmt(have)+' Y → '+fmt(offer.wallet-offer.price)+' Y</span></div>'+bt('confirm',fmt(offer.price)+' Y 구매 확정','primary')+bt('cancel-pay','취소')+'</div>'
        }else{
          let label=own?(on?(stored127(o.id)?'보관 중':'적용 중'):isDec?'바로 놓기':o.cat==='pfin'?'엽서에 적용':'목도리에 적용'):fmt(amount)+' Y 구매';
          if(isDec&&own&&pending11(o))label='교체 확인';
          const small=why?'배치 조건 확인':own?(!o.price?'무료':on?'보유 · 사용 중':'보유'):price==null?'가격 확인 중':have!=null&&have<price?fmt(price-have)+' Y 부족':fmt(price)+' Y';
          const disable=blocked||own&&on||!own&&(price==null||have==null);
          bar='<div class="mc-buy"><div><strong>'+esc(o.name)+'</strong><span class="'+(own?'mc-owned':'')+'">'+esc(small)+'</span></div>'+
            '<button type="button" class="pcb primary" data-pc="'+(own?'install':'buy')+'" '+(disable?'disabled':'')+'>'+label+'</button></div>'
        }
        return categories(true)+'<div class="mc-layout"><section class="mc-left">'+shopScene(o)+
          (isDec?slotBar(o):'<div class="mc-seats mc-plain">'+bt(o.cat==='pfin'?'tab:F':'tab:J',o.cat==='pfin'?'사진관 열기':'관중 직조소 열기')+'</div>')+
          '<div class="mc-about"><i aria-hidden="true"></i><strong>'+esc(o.name)+'</strong><span>'+esc(note)+'</span></div></section>'+
          '<section class="mc-catalogue"><div class="mc-count"><b>'+groups[miniGroup]+'</b><span>보유 '+goods.filter(t=>owns(t.cat,t.id)).length+' / '+goods.length+'</span>'+
          bt('sort8',dearFirst8?'높은 가격순 ↓':'낮은 가격순 ↑','mc-sort8')+'</div><div class="mc-grid" style="--tiers8:'+Math.ceil(goods.length/(o.cat==='ptknit'?1:2))+'">'+grid+'</div>'+bar+'</section></div>'
      }
      function shopIcon(g,o){
        if(o.cat==='ptdeco'){piece(g,o.id,0,0,96);return}
        const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
        const wall='#1a3449',cream='#fff0c5',teal='#14968b',gold='#ffc757';
        r(6,18,84,64,wall);
        if(o.cat==='pfin'){
          const paper={base:cream,matte:'#e2c19a',news:'#e6edf0',prog:'#12656a',holo:'#cca6ff'}[o.id];
          r(9,15,78,62,paper);r(15,21,66,34,'#81c0da');r(15,43,66,12,teal);
          for(let i=0;i<3;i++){const x=23+i*17;r(x,34-i%2*5,13,17+i%2*5,cream);r(x-2,30-i%2*5,17,6,'#ad4340');r(x+3,39,5,12,wall)}
          r(18,61,34,4,wall);r(18,68,23,3,wall);r(68,60,10,10,gold);
          if(o.id==='news')for(let i=0;i<3;i++)r(55,60+5*i,24,2,wall);
          if(o.id==='holo'){r(12,15,31,5,'#8ce9f3');r(43,15,23,5,'#fcf6bb');r(66,15,21,5,'#ffa6db')}
        }else{
          r(8,30,76,32,teal);
          for(let i=0;i<4;i++)r(16+i*18,30,7,32,gold);
          for(const y of [30,58])r(8,y,76,4,cream);
          if(o.id==='fringe')for(let i=0;i<6;i++){r(3,32+i*5,8,3,gold);r(82,32+i*5,10,3,gold)}
          if(o.id==='double'){r(8,36,76,3,cream);r(8,54,76,3,cream)}
        }
      }
      function paintMini(){
        const o=miniItem(),view=box.querySelector('#pcBody'),focused=box.querySelector(':focus')?.dataset.pc;
        const b=balance();box.querySelector('.pc-cash').textContent=b==null?'잔액 확인 중':'잔액  '+fmt(b)+' Y';
        view.dataset.view='M';view.innerHTML=miniView();view.querySelector('.mc-grid').dataset.group=miniGroup;
        view.querySelector('.mc-grid').classList.toggle('mc-full',byGroup(miniGroup).length>8);
        for(const c of view.querySelectorAll('[data-good]')){
          const item=byGroup(miniGroup).find(o=>o.id===c.dataset.good);
          if(item)shopIcon(c.getContext('2d'),item)
        }
        const sample=view.querySelector('[data-sample]');
        if(o.cat==='ptdeco')drawPreviews();
        else if(o.cat==='pfin'){
          pcfCard(sample,photoRow||currentRow(),o.id,pcfOwned('ptknit',cfg.yarn),{...cfg}).catch(()=>{if(sample.isConnected)message('마을 풍경을 준비하고 있어요. 잠시 후 다시 골라 주세요.')})
        }else{
          const row=currentRow();if(!pcfData(row).problem)pcfScarf(sample.getContext('2d'),75,38,1050,116,row,o.id,false);
          else {sample.width=sample.height=96;sample.className='mc-icon';shopIcon(sample.getContext('2d'),o)}
        }
        if(focused)Array.from(box.querySelectorAll('[data-pc]')).find(el=>el.dataset.pc===focused)?.focus({preventScroll:true});
        view.querySelector('.mc-good[aria-pressed=true]')?.scrollIntoView({block:'nearest',inline:'nearest'});
        message(locked?'저장 상태를 확인할 때까지 미리 보기만 가능해요.':offer?'결제 금액과 남을 잔액을 확인해 주세요.':restriction(o.id)||'무료로 미리 보고 골라 보세요. 구매한 상품은 코인 상점에서도 보유로 표시돼요.')
      }
      function miniAction(k,value){
        const item=miniItem();
        if(!item||miniBusy)return;
        if(k==='sort8'){dearFirst8=!dearFirst8;resetOffer();repaint();return}
        if(k==='zoom8'&&item.cat==='ptdeco'){closeup8=!closeup8;resetOffer();repaint();return}
        if(k==='cancel-pay'){resetOffer();repaint();return}
        if(k==='back'){goto(backTo,backTo==='F'?photoRow:null);return}
        if(k==='group'&&Object.hasOwn(groups,value)){findGroup(value);repaint();return}
        if(k==='goods'&&byGroup(miniGroup).some(p=>p.id===value)){findGroup(miniGroup,value);repaint();return}
        if(k==='slot'&&validSlots(item).includes(+value)){manual11=slot=+value;compare=false;resetOffer();repaint();return}
        if(k==='compare'){compare=!compare;resetOffer();repaint();return}
        if(!['buy','confirm','install'].includes(k))return;
        if(d.archive||locked||!S.data||S.data.archive||previewOnly9()||scope(S.data)!==owner||live()){resetOffer();message('이 화면에서는 미리 보기만 가능해요.');return}
        const why=reason127(item,k==='install');if(why){resetOffer();repaint();message(why);return}
        if(item.cat==='ptdeco'&&!validSlots(item).includes(slot)){resetOffer();message('놓을 수 있는 자리를 선택해 주세요.');return}
        const {id,cat}=item;
        if(k==='install'){
          if(!owns(cat,id)){repaint();message('보유 목록을 다시 확인해 주세요.');return}
          if(cat==='ptdeco'){
            if(!place11(item))return;
            compare=false;pick=id;workGroup=item.group;
            replace(previewModel(),slots[slot][0]+'에 '+item.name+' 장식을 놓았어요.');return
          }
          cfg[cat==='pfin'?'finish':'yarn']=id;
          if(commit()){repaint();message(item.name+' 마감을 적용했어요.')}return
        }
        if(owns(cat,id)){resetOffer();repaint();message('이미 보유한 상품이에요.');return}
        const wallet=balance(),price=priceFor(cat,id);
        if(price==null||wallet==null){resetOffer();repaint();message('가격과 잔액을 확인할 수 없어요.');return}
        if(wallet<price){resetOffer();repaint();message(fmt(price-wallet)+' Y 부족해요. 잔액은 그대로예요.');return}
        if(k==='buy'){
          if(offer)return;offer={id,cat,wallet,price,owner,stamp:limited127(id)?saleStamp127():null};repaint();box.querySelector('[data-pc="cancel-pay"]')?.focus({preventScroll:true});return
        }
        const pending=offer;resetOffer();
        if(!pending||pending.id!==id||pending.cat!==cat||pending.owner!==owner)return;
        if(limited127(id)&&pending.stamp!==saleStamp127()){repaint();message('구매 조건이 바뀌었어요. 다시 확인해 주세요.');return}
        if(wallet!==pending.wallet||price!==pending.price){repaint();message('가격 또는 잔액이 바뀌었어요. 다시 확인해 주세요.');return}
        miniBusy=true;
        try{
          const r=charge(cat,id,price,pending.stamp);
          if(box&&owner===pending.owner){repaint();message(r.tip)}
        }finally{miniBusy=false}
      }
      function currentRow(){
        const v=city.value||{},count=x=>x!==null&&x!==undefined&&String(x).trim()!==''&&Number.isSafeInteger(+x)&&+x>=0?+x:null;
        return {pcCurrent:true,club:d.club,season:String(d.season||''),date:day(d.gameDate).replaceAll('.','-'),map:v.map,avg:count(d.crowd?.average),cap:count(d.crowd?.capacity),stadium:d.crowd?.stadium||'',lv:v.lv,park:v.park,trophies:v.wins?.length,complete:yes(d.seasonComplete)}
      }
      function years(){
        const now=currentRow(),all=world.coinYears(d).filter(r=>!r.pcOwner||r.pcOwner===owner);
        const list=all.filter(r=>r.season!==now.season&&(!r.date||r.date<=now.date)&&(!r.prior||!r.clubId||String(r.clubId)===String(d.clubId)));
        if(now.season&&now.date)list.push(now);
        return list.slice(-50)
      }
      function toPostcard(row){goto('F',row?.pcCurrent?null:row)}
      function panorama(row){
        if(row?.prior||!city.maps[row?.map])return '';
        return '<div class="pc-past wt-print"><img src="/pt-'+esc(city.maps[row.map][1])+'.webp" alt="">'+world.coinLandmarks(row)+'</div>'
      }
      function ownedItems(model,selection=false){
        return Object.entries(model?.slots||{}).filter(([n,id])=>(+n<limit()||+n>=10&&mounts8[id]?.includes(+n))&&(selection&&+n===slot||!restriction(id)&&owns('ptdeco',id)))
      }
      function reconcile(){
        if(!key||locked||d.archive)return;
        let changed=false;
        if(shopReady('ptdeco'))for(const [n,id] of Object.entries(cfg.slots)){
          if(!owns('ptdeco',id)){delete cfg.slots[n];changed=true}
        }
        for(const [k,c] of [['finish','pfin'],['yarn','ptknit']])if(cfg[k]!=='base'&&shopReady(c)&&coinCat(Y.shop?.__x,c)&&!owns(c,cfg[k])){cfg[k]='base';changed=true}
        if(changed)commit()
      }
      let shelfState127='';
      function shelf127(data){
        if(!box||!(tab==='M'&&miniGroup==='fair8'||tab==='A'&&workGroup==='fair8'))return '';
        return world.coinCheck127()+'|'+Object.values(fair127).map(([mode])=>+!!season127.available(data,mode)).join('')
      }
      function sync(data,mode,busy){
        const identity=scope(data),v=JSON.stringify([data.gameDate,data.season,data.version,!!data.archive,!!data.preview,
          box&&!busy?stamp10(data):'']);
        const changed=identity!==owner;
        playing=!!busy;visibleMode=mode;
        const entry=root?.querySelector('.pc-shop-entry');if(entry)entry.disabled=playing;
        if(changed||busy||mode!=='map'||d?.gameDate!==data.gameDate||d?.season!==data.season){if(box)dismiss(false)}
        d=data;
        if(changed){owner=identity;read();homeKey='';slot=0;pick='base';workGroup='season';closeup8=false;manual11=-1}
        if(version!==v||box&&!busy&&shelfState127!==shelf127(data)){version=v;resetOffer();if(box){historyStop();repaint()}}
        if(!busy&&mode==='map'){
          if(!changed&&key)try{if(localStorage.getItem(key)!==raw)read()}catch(_){}
          if(Object.keys(cfg.slots).length||cfg.yarn!=='base'||cfg.finish!=='base'){registerGoods();reconcile()}
        }
        home();
      }
      function home(){
        const h=by('pcHome');if(!h||!d)return;
        let list=visibleMode==='map'&&!playing?ownedItems(cfg):[],sky=visibleMode==='map'&&!playing?cfg.sky:'auto';
        if(!awake11&&list.some(([,id])=>isDeco11(id))){
          hookCraft9();list=list.filter(([,id])=>!isDeco11(id))
        }
        const col=root.style.getPropertyValue('--shirt'),v=world.weather13();
        const sig=JSON.stringify([list,sky,list.length?[col,d.color2,city.value?.park,red9(),v.hour,v.s,v.effect,!!badge8(),
          list.map(([,id])=>caption10(id))]:null]);
        if(homeKey===sig)return;homeKey=sig;
        h.replaceChildren();
        if(sky==='auto')root.removeAttribute('data-pc-sky');else root.dataset.pcSky=sky;
        for(const [n,id] of list){
          const {tile:c,left,top}=tile8(id,n,city.value.park,sky);
          c.dataset.piece=id;
          c.style.cssText='left:'+left/9+'%;top:'+top*100/563+'%;width:'+c.width/9+'%;height:'+c.height*100/563+'%';
          h.append(c)
        }
      }
      // Static pixel tiles. These are local drawing instructions, not another animation loop.
      // Coin 2 · 48 px stills. Keep seams on device pixels even on the small shelf.
      function paintExtra(g,id,kit='#0a9186',accent='#ffcd62',street=false){
        const I='#132236',N='#29435b',X='#536f85',S='#94aaba',C='#fff2c2',W='#fffcec',G='#ffc34e',B='#c47b2c',D='#80412e',R='#da4a38',P='#ec8661',A='#0c6464',T='#28a294',M='#80ded2',L='#47ad5d',K='#205442',Y='#a5d667';
        const prev=g.fillStyle,m=g.getTransform?.(),snap=m&&m.a>0&&m.d>0&&!m.b&&!m.c&&g.setTransform;
        if(snap){g.save();g.setTransform(1,0,0,1,Math.round(m.e),Math.round(m.f))}
        const r=(x,y,w,h,c)=>{
          x=Math.round(x);y=Math.round(y);w=Math.round(w);h=Math.round(h);
          if(w<=0||h<=0)return;
          if(snap){w=Math.round((x+w)*m.a)-Math.round(x*m.a);h=Math.round((y+h)*m.d)-Math.round(y*m.d);x=Math.round(x*m.a);y=Math.round(y*m.d)}
          g.fillStyle=c;g.fillRect(x,y,w,h)
        };
        const q=(x,y,w,h,c,k=1)=>{r(x+k,y,w-2*k,h,c);r(x,y+k,w,h-2*k,c);if(k>1)r(x+1,y+1,w-2,h-2,c)};
        const bar=(x,y,w,h,c,hi=C,lo=D)=>{q(x,y,w,h,I);r(x+1,y+1,w-2,h-2,c);r(x+2,y+1,w-4,1,hi);r(x+1,y+h-2,w-2,1,lo)};
        const oval=(x,y,a,b,c)=>{for(let j=-b;j<=b;j++){const n=Math.floor(a*Math.sqrt(1-(j*j)/((b+.4)*(b+.4))));r(x-n,y+j,n*2+1,1,c)}};
        const line=(x,y,a,b,c,n=1)=>{const len=Math.max(1,Math.abs(x-a),Math.abs(y-b));for(let j=0;j<=len;j++)r(x+(a-x)*j/len,y+(b-y)*j/len,n,n,c)};
        const star=(x,y,c=C)=>{r(x-2,y,5,1,c);r(x,y-2,1,5,c);r(x,y,1,1,W)};
        const glow=(x,y)=>{oval(x,y,8,8,'#ffbc4320');oval(x,y,5,5,'#ffd26345')};
        const brass=(x,y,h)=>{r(x-2,y,5,h,I);r(x-1,y,3,h-1,B);r(x-1,y,1,h-1,C);r(x+1,y,1,h-1,D)};
        const foot=(x,y,w=12)=>{bar(x-w/2,y-4,w,5,X,S,N);r(x-w/2+2,y-3,2,1,C)};
        const fleur=(x,y,c)=>{r(x-2,y-1,5,3,c);r(x-1,y-2,3,5,c);r(x,y,1,1,G);r(x-1,y-1,1,1,W)};
        const tuft=(x,y)=>{q(x-4,y-1,9,4,K);r(x-3,y-3,2,4,L);r(x,y-4,2,5,Y);r(x+2,y-2,2,3,L);r(x-1,y+1,2,1,A)};
        const pot=x=>{bar(x-5,33,11,5,P,C,D);r(x-4,38,9,5,I);r(x-3,38,7,4,D);r(x-3,38,2,3,P);r(x,38,2,2,B)};
        const bulb=(x,y,c)=>{q(x-2,y-2,5,5,I);r(x-1,y-1,3,3,c);r(x-1,y-1,1,1,W)};
        const pier=x=>{brass(x,9,33);foot(x,43,10);bar(x-4,8,9,5,B);bulb(x,6,G)};
        const water=(x,y,w)=>{r(x,y,w,1,'#d0ffff');r(x+w,y-1,2,1,'#56e0f8')};
        const block=(x,y,w,h,c)=>{r(x,y,w,h,I);r(x+1,y+1,w-2,h-2,c)};
        const smallLamp=(x,y)=>{
          glow(x,y);r(x-1,y-8,3,4,I);r(x,y-8,1,4,G);bar(x-5,y-6,11,4,B);r(x-4,y-3,9,8,I);r(x-3,y-2,7,6,G);r(x-2,y-2,3,5,C);r(x-1,y-1,1,3,W);r(x+2,y-2,1,6,B);bar(x-4,y+4,9,4,B)
        };
        if(!street){oval(24,43,20,3,'#12192f50');oval(24,43,15,2,'#10182f64')}
        // gfx8 · 골목 상점과 테마 세트. Step-facing highlights and narrow right-hand shadows.
        function ball8(x,y,n=5){
          oval(x,y,n,n,I);oval(x,y,n-1,n-1,W);oval(x,y+1,n-2,n-2,S);
          oval(x-1,y-1,n-2,n-2,W);
          const k=Math.max(2,Math.round(n*.27));
          for(let i=0;i<5;i++){
            const a=i*Math.PI*.4,u=Math.sin(a),v=-Math.cos(a);
            line(x-k*.33,y,x+u*(n-2),y+v*(n-2),'#b1c6cd');
            oval(Math.round(x+u*(n-k*.55)),Math.round(y+v*(n-k*.55)),k-1,k-1,I)
          }
          q(x-k-1,y-k,k*2+1,k*2,I);r(x-1,y-k-1,1,1,I)
        }
        function box8(x,y,w,h,c,t){
          block(x,y,w,h,c);r(x+1,y+1,w-2,1,W);r(x+w-4,y+2,3,h-3,'#1a274950');
          r(x+1,y+3,w-2,2,t);r(x+(w>>1)-1,y+1,2,h-2,t);r(x+(w>>1)-1,y+1,1,h-2,'#fff4c764')
        }
        function bouquet8(x,y){
          for(let j=-1;j<=1;j++)line(x,y+6,x+j*5,y,K,2);
          for(const [u,v,c] of [[-3,-2,G],[1,-5,'#ed6690'],[4,0,W],[-1,1,'#ed624d']])fleur(x+u,y+v,c)
        }
        function wheel8(x,y,n=8){
          for(let i=0;i<48;i++){
            const k=i*Math.PI/24,a=Math.round(Math.cos(k)*n),b=Math.round(Math.sin(k)*n);
            if(i%6===0)line(x,y,x+a,y+b,S);
            r(x+a-1,y+b-1,3,3,I)
          }
          for(let i=0;i<48;i++){
            const k=i*Math.PI/24;r(x+Math.cos(k)*n,y+Math.sin(k)*n,1,1,i<20?X:C)
          }
          bulb(x,y,G)
        }
        switch(id){
        // season127 · Nine fair8 compositions, one static, pixel-snapped tile per bundle.
        case 'bind127':{
          bar(3,34,42,7,B);for(const x of [7,37])block(x,39,4,6,D);
          for(const x of [9,31])brass(x,10,24);
          brass(20,4,19);for(let y=9;y<22;y+=3)r(18,y,5,1,D);
          bar(6,10,29,6,G);bar(10,20,21,5,B);bar(11,24,19,10,kit,accent,I);
          r(12,27,17,4,C);r(13,29,15,1,B);r(24,27,3,10,R);r(24,27,1,10,P);
          bar(9,4,23,4,G);bulb(9,5,B);bulb(32,5,B);star(18,6);
          for(const [x,y,c] of [[34,28,T],[40,28,R],[37,20,G]]){
            block(x,y,6,8,c);r(x,y,6,2,C);r(x,y+6,6,1,B);r(x+1,y+3,3,1,W)
          }break
        }
        case 'fax127':{
          bar(3,35,41,9,D,B,I);block(13,5,22,18,W);r(15,7,3,15,C);r(19,8,13,1,S);r(19,11,9,1,S);
          bar(6,17,34,19,X,S,N);bar(8,15,30,6,N,X,I);
          for(const x of [8,31])q(x,14,7,9,I,2);
          block(10,24,13,6,T);r(12,25,9,2,M);
          for(let x=25;x<37;x+=4)for(let y=24;y<31;y+=4)block(x,y,4,4,y===28&&x===33?R:W);
          r(14,31,19,3,I);block(15,32,14,11,W);bar(13,39,17,6,C,W,S);bar(31,34,13,7,R,C,D);
          q(4,10,3,5,G);line(3,7,6,10,G,2);star(37,7);break
        }
        case 'chalk127':{
          bar(2,39,44,6,L,Y,K);r(3,40,19,3,W);
          line(25,34,38,9,I,4);line(26,34,39,9,S,2);bar(34,7,10,5,kit);
          block(7,17,21,16,T);bar(5,14,25,6,M,W,A);r(10,21,14,4,W);r(10,25,14,2,S);
          for(const x of [11,27]){oval(x,35,7,7,I);oval(x,35,5,5,N);oval(x,35,3,3,S);r(x,34,2,2,W)}
          for(const x of [7,11,16])r(x,10-x%3,3,5,W);
          block(31,26,13,12,L);oval(38,26,6,5,I);oval(38,26,5,4,Y);oval(38,26,3,2,K);r(37,26,3,1,C);
          r(33,36,10,2,K);bar(2,31,8,11,W,S,A);star(27,11);break
        }
        case 'punch127':{
          bar(3,37,42,7,B);block(7,21,7,16,N);bar(4,31,22,7,kit,C,N);
          bar(5,9,25,7,R,P,D);block(9,15,4,9,S);block(20,15,5,9,X);r(21,16,1,6,C);
          bar(5,22,23,6,X,C,N);block(16,27,15,5,W);r(27,29,2,1,R);star(8,10);
          line(31,25,41,15,N,3);line(32,25,42,15,S);bar(29,22,14,6,T,M,A);q(39,9,5,10,D);
          block(29,30,15,12,X);r(30,34,13,5,S);
          for(let i=0;i<12;i++)r(30+(i*7)%11,29+(i*3)%8,2,2,[C,R,M,G][i%4]);break
        }
        case 'luggage127':{
          line(11,36,6,12,I,4);line(12,35,7,13,S,2);bar(3,10,11,5,kit);
          bar(7,33,37,7,N,X,I);for(const x of [13,37]){oval(x,40,4,4,I);oval(x,40,2,2,S)}
          block(18,6,17,11,B);r(21,9,11,7,I);bar(11,16,30,19,B,G,D);
          for(let y=19;y<33;y+=3)for(let x=13;x<38;x+=5)r(x+(y%2),y,3,1,G);
          bar(10,14,32,5,D,B,I);
          for(let i=0;i<5;i++){let x=12+6*i,y=18+i%2*3;line(x+2,15,x+2,y,C);block(x,y,6,9,[R,T,G,P,M][i]);r(x+2,y+2,2,2,W)}
          star(32,8);break
        }
        case 'stove127':{
          for(const x of [10,26])brass(x,35,9);block(8,3,7,19,N);r(9,4,2,17,X);
          bar(5,18,27,20,N,X,I);bar(3,17,31,5,X,S,I);block(9,23,19,11,D);
          for(let i=0;i<6;i++){let h=3+(i*3)%5;r(10+3*i,33-h,2,h,R);r(10+3*i,35-h,2,h-2,G)}
          for(const x of [12,19,25])r(x,23,1,11,N);
          block(18,4,11,9,B);r(20,6,7,6,I);oval(23,13,8,5,I);oval(23,13,7,4,P);
          line(26,14,34,9,B,3);bar(18,7,11,4,G);r(18,12,3,3,C);
          brass(41,13,30);line(31,12,41,12,I,2);
          for(const x of [31,38]){block(x,15,6,12,R);r(x,16,6,3,C);q(x-2,20,4,5,R)}
          glow(20,30);break
        }
        case 'chime127':{
          for(const x of [7,37]){brass(x,7,33);foot(x,43,9)}bar(3,4,42,6,B,G,D);
          for(let i=0;i<5;i++){let x=11+i*4,h=12+i%3*4;line(x+1,8,x+1,14,I);block(x,13,4,h,L);r(x+1,15,1,h-4,Y);r(x+1,17,2,1,K)}
          line(32,8,32,35,I);for(const y of [14,21,28]){q(29,y-2,7,5,D);q(30,y-2,5,4,C);r(32,y,1,2,P)}
          for(const x of [11,21]){q(x,34,9,11,I,2);q(x+1,34,7,10,B,2);r(x+2,36,5,4,G);line(x+1,39,x+4,36,N,2);line(x+4,36,x+7,39,N,2)}
          star(37,7);break
        }
        case 'radio127':{
          line(19,24,10,4,I,3);line(20,24,11,4,S);bulb(11,5,W);
          bar(3,35,42,8,D,B,I);bar(4,17,29,20,kit,accent,N);block(7,20,22,6,N);r(8,22,19,2,C);r(15,21,2,4,R);
          for(let y=27;y<=33;y+=2)r(7,y,13,1,I);bulb(25,30,G);
          oval(29,13,10,9,I);oval(29,14,8,7,X);oval(29,15,7,7,'#355266');
          for(const x of [18,34]){bar(x,11,6,11,N,S,I);r(x+2,13,2,6,T)}
          line(36,20,41,30,I,2);line(42,31,42,39,I,2);line(42,39,32,39,I,2);
          line(34,38,38,30,I,4);line(35,37,39,30,S,2);oval(40,28,5,5,I);oval(40,28,4,4,X);r(38,26,4,1,W);break
        }
        case 'badge127':{
          bar(2,34,44,10,B,G,D);block(4,15,25,20,D);block(6,17,21,14,B);
          for(let i=0;i<3;i++){let x=6+i*7;block(x,19,7,10,C);r(x+1,20,5,3,[R,T,G][i]);r(x+2,26,3,1,B)}
          bar(3,29,27,7,B,G,D);r(14,31,6,2,C);
          block(29,7,14,19,kit);r(31,12,10,12,W);r(34,5,4,4,S);
          brass(34,22,13);oval(34,23,5,5,I);oval(34,23,4,4,R);bar(25,32,18,6,X,W,N);
          block(8,34,15,9,C);r(10,35,11,6,W);r(13,33,4,3,S);star(28,9);break
        }
        case 'pup':{
          // Small corgi, two pointed ears, tied club scarf, ceramic water bowl.
          const fur='#ef9c49',tan='#ae5734';
          q(9,24,26,18,I,4);q(10,24,24,17,tan,4);
          for(const [x,n] of [[10,0],[25,1]]){
            for(let j=0;j<10;j++){
              const a=x+(n?6-j:0);r(a-1,4+j,j+4,1,I);if(j>0)r(a,4+j,j+2,1,fur);
              if(j>3)r(a+1,4+j,j-1,1,'#e78883')
            }
          }
          line(34,35,39,28,I,6);line(34,35,39,28,fur,4);q(39,27,6,5,W);
          q(17,29,11,13,C,3);
          for(const x of [10,23]){q(x,37,10,7,I,2);q(x+1,38,8,5,W);r(x+4,41,1,2,B)}
          q(8,25,27,8,I,2);q(9,26,25,6,kit,2);r(13,30,17,1,accent);
          block(28,30,6,10,kit);r(29,36,4,2,accent);bulb(22,32,G);
          q(6,11,30,17,I,4);q(7,12,28,15,fur,3);r(20,12,3,9,C);
          for(const x of [13,26]){q(x,17,4,5,I);r(x,17,2,2,W);r(x-1,15,3,1,C)}
          q(10,22,22,6,C,2);q(16,20,11,6,W,2);q(18,20,7,4,I);r(21,24,1,2,I);r(20,26,3,2,R);
          q(33,37,13,7,I,2);r(34,38,11,2,M);r(36,38,5,1,W);r(35,40,9,3,A);
          break
        }
        case 'phone':{
          const red='#b62637';
          bar(10,39,29,6,X,S,N);block(12,9,25,33,'#861731');r(13,11,19,30,R);
          for(let i=0;i<4;i++){const n=i*3+5;r(24-n,3+i*2,n*2,3,I);r(25-n,4+i*2,n*2-2,2,i<2?P:R)}
          bar(9,9,30,8,red,P,D);r(13,11,19,4,C);r(20,12,6,1,D);r(18,13,2,2,D);r(26,13,2,2,D);
          for(const [x,w,c] of [[15,15,T],[32,4,N]]){
            block(x,18,w,20,c);r(x+1,19,w-2,4,M);r(x+1,29,w-2,8,A);
            if(x===15){line(x+2,26,x+7,19,W);line(x+5,27,x+10,20,M);r(25,26,1,9,N);r(23,25,3,2,I);r(23,32,3,2,I)}
            for(let j=1;j<=3;j++)r(x,18+j*5,w,1,red);
            if(x===15){r(x+5,18,1,20,red);r(x+10,18,1,20,red)}
          }
          r(13,17,1,24,P);r(28,28,3,2,G);tuft(38,42);break
        }
        case 'bike':{
          wheel8(11,34);wheel8(36,34);
          for(const [x,y,a,b] of [[11,34,17,20],[11,34,23,34],[18,23,30,23],[17,19,23,34],[22,34,31,23],[29,16,36,34]]){
            line(x-1,y-1,a-1,b-1,I,4);line(x,y,a,b,T,2);line(x,y,a,b,M)
          }
          q(12,17,11,4,D);r(14,17,7,1,P);bulb(23,34,S);line(23,34,25,38,N);r(23,38,5,2,I);
          r(26,15,8,2,I);r(25,13,4,3,D);bouquet8(36,10);block(32,15,12,9,B);
          for(let j=0;j<4;j++)r(33+j*3,16,1,6,G);bar(30,14,15,4,B);
          break
        }
        case 'honey':{
          for(const x of [12,30])block(x,32,6,11,D);
          block(9,13,29,24,B);
          for(let j=0;j<4;j++){const y=14+j*6;bar(8,y,30,7,G,C,B);r(31,y+1,5,4,B);r(35,y+1,2,4,D);r(20,y+3,7,2,D)}
          for(let j=0;j<9;j++){
            const n=j*2+3;r(23-n,6+j,n*2+1,2,I);r(24-n,6+j,n*2-2,1,j<2?M:T)
          }
          r(20,32,7,5,I);r(17,37,13,2,D);r(18,37,11,1,C);
          for(const [x,y] of [[7,19],[37,9],[26,32]]){
            q(x-3,y-5,4,5,W);q(x+1,y-5,4,5,M);q(x-4,y-2,9,5,I);r(x-3,y-1,2,3,G);r(x+1,y-1,2,3,G)
          }
          for(const x of [6,40]){tuft(x,41);fleur(x+1,36,P)}
          break
        }
        case 'baguette':{
          block(27,7,10,14,D);r(28,9,5,9,R);bar(25,6,14,5,R,P,D);q(29,1,5,4,C);
          oval(22,28,18,16,I);oval(22,28,17,15,D);oval(21,28,16,15,R);r(4,28,37,14,D);
          for(let j=0;j<4;j++)for(let k=0;k<4;k++){
            const x=10+k*7-(j%2)*4,y=16+j*5;r(x,y-1,6,1,P);r(x+6,y,1,4,D)
          }
          oval(22,31,12,11,C);oval(22,31,10,10,I);r(12,30,21,9,I);
          for(let j=0;j<5;j++){const x=j*3+15,h=[7,11,8,12,9][j];q(x,38-h,4,h,R);q(x,40-h,3,h,G)}
          bar(3,36,39,8,B);r(5,37,34,1,W);q(10,30,14,6,B,2);q(10,30,12,4,G,2);
          for(const x of [13,17,21])line(x,30,x-2,32,C);
          for(const x of [32,37,42]){line(34,36,x,22+x%4,I,5);line(34,36,x,22+x%4,G,3);r(x,25+x%4,2,1,W)}
          block(30,33,14,11,B);bar(29,32,16,4,P);r(34,36,2,7,G);r(40,36,1,7,D);break
        }
        case 'tailor':{
          bar(5,33,38,6,B);for(const x of [9,34])block(x,37,5,7,D);
          q(8,8,23,16,I);r(9,9,21,15,kit);r(11,9,5,15,'#ffffff48');r(26,9,4,14,'#19153355');
          for(let j=0;j<5;j++)line(9,11+j*3,29,9+j*3,j===2?accent:'#ffffdd65');
          for(const y of [5,21])bar(6,y,27,5,B);
          line(29,15,37,26,accent);wheel8(34,25,7);
          block(13,18,18,6,G);block(11,18,6,10,G);r(13,27,1,5,S);r(10,31,6,1,X);
          block(23,19,9,14,B);r(24,20,5,12,G);r(26,23,2,7,C);bar(10,30,24,4,D);
          block(6,33,14,10,kit);r(7,38,12,2,accent);r(10,34,2,8,'#fff3cc55');star(6,18);
          break
        }
        case 'florist':{
          for(const x of [8,36])block(x,28,4,14,D);
          for(let j=0;j<3;j++)for(let k=0;k<3;k++){
            const x=12+k*12+(j%2),y=9+j*8;bouquet8(x,y);block(x-4,y+3,9,6,[T,K,A][j])
          }
          bar(3,29,42,9,'#c84376','#ffafbb','#8b224b');r(9,32,31,2,'#ffc5c4');
          for(const x of [11,37])wheel8(x,38,5);fleur(24,33,W);break
        }
        case 'glasshouse':{
          block(5,20,38,22,A);r(7,22,33,16,'#4ebaae');
          for(const [x,y] of [[14,27],[29,21],[37,30]]){
            line(x,39,x-2,y,D,2);
            for(let i=-1;i<=1;i++){line(x-2,y,x+i*6-2,y-3,K,3);line(x-2,y-2,x+i*5-2,y-4,L,2);r(x+i*5-2,y-4,2,1,Y)}
          }
          for(const x of [10,33]){pot(x);fleur(x,30,x===10?R:G)}
          for(let i=0;i<5;i++){const x=5+i*9;r(x,19,2,22,N);r(x,19,1,22,C)}
          for(const y of [23,32])r(6,y,35,1,C);
          block(18,27,12,15,T);r(20,29,3,11,M);r(24,28,1,12,A);r(26,34,2,1,C);
          for(let i=0;i<15;i++){
            const n=i+7;r(24-n,6+i,2*n,2,I);r(25-n,6+i,2*n-2,1,i%4?T:M);
            for(let j=-2;j<=2;j++)r(24+Math.floor(n*.48*j),6+i,1,1,C)
          }
          bar(2,19,44,4,A,W,K);bar(3,40,42,4,X,S,N);star(15,14);star(35,25);break
        }
        case 'bookshop':{
          block(8,13,32,30,D);r(9,14,27,27,B);
          for(let j=0;j<3;j++){
            const y=j*8+16;block(11,y,23,8,I);r(11,y+7,23,1,G);
            for(let k=0;k<7;k++){
              const x=k*3+12,h=4+(k+j)%3;r(x,y+7-h,2,h,[R,T,M,'#b35a99',C][(k+2*j)%5]);r(x,y+6-h+2,2,1,C)
            }
          }
          bar(5,11,38,6,A,M,I);bar(7,40,34,4,D);
          for(let i=0;i<2;i++){
            const x=i?24:11;q(x,5,14,9,I);r(x+1,5,12,7,W);
            for(const y of [6,9])r(x+3,y,8,1,S);
            r(x+1,12,12,1,G)
          }
          r(23,6,2,8,B);
          for(const x of [26,34]){line(x,20,x+4,42,I,3);line(x+1,20,x+5,42,G)}
          for(let i=0;i<5;i++)r(27+i,22+i*5,9,2,P);
          smallLamp(8,27);break
        }
        case 'cinema':{
          block(6,14,36,29,'#761e45');block(15,6,18,12,N);block(20,3,8,10,X);
          for(const x of [9,34]){
            block(x,9,5,34,D);r(x+1,10,2,31,G);block(x-2,27,10,10,N);r(x-1,28,8,6,G);r(x,28,3,6,C);r(x+1,30,3,4,B);r(x-1,34,7,1,R)
          }
          block(17,20,15,21,R);r(23,22,2,19,D);r(21,32,6,1,G);bar(5,40,38,5,X,S,N);
          bar(2,13,44,12,'#b5244b',P,I);r(5,16,38,6,C);
          for(let i=0;i<9;i++){r(7+i*4,14,2,1,W);r(7+i*4,23,2,1,G)}
          for(const x of [9,37])star(x,18,R);
          for(const x of [16,21,26,31])r(x,17,3,4,D);
          glow(24,10);for(let j=0;j<5;j++){const a=j*2*Math.PI/5;line(22,9,22+Math.sin(a)*8,9-Math.cos(a)*8,G,4)}
          star(24,10);break
        }
        case 'picnic':{
          for(let j=0;j<16;j++){
            const w=13+(j>>1);r(23-w,26+j,2*w+1,2,I);
            for(let k=-w;k<=w;k++)r(23+k,26+j,1,1,[W,P,R][((k+27)/5&1)+(j>>2&1)])
          }
          for(const x of [9,15,21,27,33,39])r(x,42,3,2,R);
          oval(17,22,9,11,I);oval(17,22,8,10,B);oval(17,22,6,8,I);oval(17,22,5,7,'#7c9a53');
          for(const x of [11,19]){line(x,17,x+5,28,I,6);line(x+1,17,x+6,28,G,4);r(x+1,19,3,1,W)}
          q(9,22,20,12,I,2);r(10,23,18,9,B);
          for(let i=0;i<4;i++)for(let j=0;j<3;j++)r(11+4*i,24+3*j,3,1,(i+j)%2?C:G);
          bar(7,21,23,4,G);block(31,22,8,13,'#835a8b');block(33,16,4,8,'#935681');r(32,26,6,5,C);r(33,27,4,3,'#c45aad');r(32,15,6,2,G);
          oval(22,37,7,2,I);oval(22,36,6,2,W);for(const x of [19,22,25])q(x,33,4,4,R);break
        }
        case 'kickoff':{
          for(const x of [8,40])line(x,12,x-3,29,X,2);
          q(3,29,42,14,K,3);q(4,30,40,11,L,3);r(20,30,1,11,Y);
          for(let j=0;j<5;j++)r(9,12+4*j,31,1,S);
          for(let j=0;j<7;j++)line(11+j*4,11,8+j*4,31,S);
          for(const x of [6,39])block(x,10,4,25,C);
          bar(6,9,37,5,W,C,X);
          for(const [x,y] of [[11,38],[36,39]]){
            for(let j=0;j<=8;j++){const w=j>>1;r(x-w-1,y-8+j,2*w+3,2,I);r(x-w,y-8+j,2*w+1,1,j===5||j===4?W:'#f2732f')}
            bar(x-6,y,13,4,R,P,D)
          }
          ball8(24,35,8);break
        }
        case 'springfair':{
          for(const x of [8,15,35,40]){tuft(x,41);fleur(x,36,x%2?P:G)}
          line(14,30,29,24,X);line(29,24,32,12,X);
          for(let j=0;j<20;j++){
            const w=j<8?j:Math.floor((20-j)*.65);r(32-w-1,j+2,w*2+3,2,I);
            r(32-w,j+2,w,1,j<8?G:T);r(32,j+2,w+1,1,j<8?R:P)
          }
          for(const [x,y] of [[31,23],[30,27],[31,31]]){r(x-1,y-1,3,3,R);r(x-1,y-2,3,1,C)}
          for(const x of [12,19]){q(x,14,6,15,I,2);q(x+1,15,4,13,W);r(x+2,17,2,9,'#ea9d9b')}
          oval(16,37,9,7,I);oval(16,37,8,6,C);oval(17,30,10,7,I);oval(17,30,9,6,W);
          r(13,28,2,3,I);r(21,28,2,3,I);r(17,31,2,2,P);q(24,36,6,6,W);
          fleur(17,38,'#f479a1');break
        }
        case 'summerfair':{
          oval(24,38,21,6,B);oval(24,37,21,5,'#f5ca79');
          brass(17,13,25);
          for(let j=0;j<=10;j++){
            const n=3+Math.round(Math.sqrt(j/10)*12);
            r(17-n-1,j+6,2*n+3,2,I);r(17-n,j+6,2*n+1,1,R);
            for(const x of [-1,1])r(17+x*Math.floor(n*.52)-Math.floor(n*.15),j+6,1+Math.floor(n*.3),1,W)
          }
          r(16,3,3,4,I);for(let j=0;j<5;j++)q(2+j*6,16,7,4,j%2?C:R);
          for(const x of [16,35]){line(x,32,x+6,39,D,2);line(x,39,x+5,30,D,2)}
          for(let j=0;j<7;j++)line(15+j*4,33,10+j*4,22,j%2?W:T,4);
          bar(12,32,32,5,M,C,A);ball8(10,37,6);oval(10,37,5,5,W);
          for(const [x,y,c] of [[9,32,R],[14,39,G],[6,40,T]])line(9,36,x-1,y-1,c,3);bulb(10,37,W);break
        }
        case 'harvest':{
          for(const [x,y] of [[5,20],[9,11],[23,16]]){
            q(x,y,19,14,I,2);q(x+1,y+1,17,12,B);r(x+2,y+2,15,7,G);
            for(let i=0;i<6;i++)r(x+2+i*2,y+3+(i%2)*3,5,1,i%2?C:P);
            for(const n of [4,14])r(x+n,y+1,2,12,D)
          }
          bar(26,35,18,8,T);oval(35,31,9,9,I);oval(35,31,8,8,A);oval(35,31,6,6,C);
          line(35,31,38,27,R,2);r(35,26,1,2,I);bar(24,20,22,5,S,W,N);
          for(const [x,y] of [[33,16],[39,16],[13,26],[20,26],[8,32],[15,32],[22,32]]){
            oval(x,y,4,4,'#852e3b');oval(x-1,y-1,3,3,R);r(x-2,y-3,2,2,W);r(x,y-6,1,3,D);r(x+1,y-6,3,2,K)
          }
          block(4,33,24,11,B);bar(3,32,26,4,D);r(6,39,19,1,D);for(const x of [7,22])r(x,36,2,7,G);break
        }
        case 'sleigh':{
          oval(23,41,21,4,S);oval(23,40,21,3,W);
          for(const x of [12,31])brass(x,33,8);bar(6,39,32,5,G);line(36,40,42,34,I,4);line(36,41,42,35,G,2);
          brass(8,11,24);smallLamp(8,12);r(4,5,8,2,W);
          box8(14,17,15,16,T,C);box8(24,11,14,21,R,G);q(25,8,5,5,G);q(31,8,5,5,G);box8(21,25,12,8,G,R);
          for(let j=0;j<10;j++){const w=j<7?j:7;r(4+j,21+w,2,12-w,I);r(4+j,21+w,1,11-w,R)}
          bar(9,30,35,8,R,W,D);q(35,27,9,6,C);r(12,30,21,2,W);star(23,34);star(40,14);break
        }
        case 'firstteam':{
          bar(3,36,42,8,X,C,N);bar(11,32,26,6,G,W,B);ball8(23,15,11);
          for(const [x,y] of [[6,22],[22,26]]){
            block(x,y,10,9,kit);q(x-1,y+5,22,8,I,2);q(x,y+5,20,6,kit);
            r(x+1,y+1,8,2,accent);r(x,y+10,20,1,C);
            for(let i=0;i<4;i++)r(x+2+i*5,y+12,2,2,I);
            for(let i=0;i<3;i++)line(x+9+i*3,y+4,x+7+i*3,y+7,W)
          }
          r(19,38,10,3,G);star(38,15,G);star(8,8);break
        }
        case 'nightfair':{
          block(6,13,36,27,D);r(9,15,30,19,N);
          for(const x of [8,36])block(x,14,4,27,B);
          for(let i=0;i<7;i++){const x=3+i*6;block(x,7,7,9,i%2?R:'#a92544');r(x+1,8,5,2,P);q(x,14,7,i%2?6:5,i%2?R:'#a92544')}
          bar(3,5,42,4,N,S,I);
          for(const x of [8,39]){glow(x,20);q(x-4,13,9,13,I,2);q(x-3,14,7,11,R,2);r(x-2,16,3,7,G);r(x-4,20,9,1,D)}
          for(let j=0;j<4;j++){const x=16+5*j;line(x,29,x-2,21,C);for(let i=0;i<3;i++)q(x-2,21+i*3,4,3,i===1?G:P)}
          bar(3,28,42,7,B);r(8,33,32,2,G);r(12,35,24,5,R);
          for(const x of [7,29]){block(x,37,4,7,D);block(x+8,37,4,7,D);bar(x-1,35,14,5,T,M,A)}
          star(21,12);break
        }
        case 'rise':{
          for(const x of [18,28])line(x,24,x+1,38,D,2);
          for(let j=0;j<30;j++){
            const n=Math.round(3+12*Math.sin(j/30*Math.PI)**.65);
            r(23-n,2+j,n*2+3,2,I);r(24-n,2+j,n*2+1,1,kit);
            for(const t of [-1,1])r(24+t*Math.round(n*.55)-Math.round(n*.13),j+2,1+Math.round(n*.26),1,accent);
            r(25-n,j+2,Math.ceil(n*.12),1,'#fffbe693');r(24+Math.round(n*.75),j+2,Math.ceil(n*.25),1,'#19123770')
          }
          bar(18,29,13,5,G);block(16,36,17,8,B);bar(15,35,19,4,C);for(let i=0;i<3;i++)r(19+i*4,39,2,4,G);
          for(const x of [14,34]){q(x-3,37,6,7,I);q(x-2,37,4,6,C);r(x-2,38,4,2,B)}
          box8(5,36,9,8,R,C);star(23,15);break
        }
        case 'champions':{
          bar(3,38,42,6,X,S,N);bar(10,31,28,9,D,G,I);r(12,33,24,4,kit);r(19,33,10,4,accent);
          for(const x of [5,40]){
            block(x-1,35,6,8,B);r(x,36,4,2,C);
            for(let j=0;j<7;j++){const a=x+2+(x<10?-1:1)*Math.round(2*Math.sin(j/6*3.14)),b=34-j*3;
              q(a-4,b-2,4,5,K);q(a,b-4,4,6,L);r(a+1,b-3,2,2,Y)}
          }
          for(let j=0;j<16;j++){
            const n=14-(j>>2);r(23-n,14+j,2*n+2,2,I);r(24-n,15+j,n*2,1,B);
            if(j<7)r(17+j,13+j,14-2*j,1,N);
            r(25-n,15+j,3,1,G);r(25-n,15+j,1,1,C)
          }
          for(const [x,y] of [[10,12],[24,6],[38,12]]){
            for(let j=0;j<25-y;j++){
              const u=x+(x===24?0:(x<24?1:-1))*(j>>2),w=Math.min(8,j>>1);
              r(u-w-2,y+j,w*2+4,1,I);r(u-w-1,y+j,w*2+2,1,B);r(u-w,y+j,w+1,1,G);r(u-w,y+j,1,1,C)
            }
            bulb(x,y,C)
          }
          r(13,21,22,4,B);r(13,21,22,1,C);r(21,21,6,3,G);r(15,21,2,3,G)
          bar(11,24,26,8,G,C,B);for(const x of [16,24,32])bulb(x,27,x===24?R:T);
          star(18,20);star(32,7);break
        }
        // gfx7 · 별빛 탐험대. One static 48×48 tile per decoration.
        case 'dome':{
          oval(23,23,18,17,I);oval(23,23,17,16,'#5469bf');
          oval(21,23,14,16,'#788ee2');oval(18,23,10,15,'#a5bfff');
          r(13,12,3,3,W);r(10,16,2,4,W);
          for(let i=0;i<8;i++){const x=19+i,y=7+i*2;r(x,y,9,3,I);r(x+2,y+1,6,2,N)}
          line(26,16,37,5,I,8);line(27,16,38,5,W,6);line(30,18,40,8,X,3);
          for(let i=0;i<3;i++)line(32+i,5-i,40+i,13-i,I,3);
          line(34,5,41,12,G,2);line(35,4,42,11,M,2);
          block(6,24,36,18,X);r(7,25,31,16,S);r(8,25,25,16,'#d5e6ec');
          bar(3,21,42,6,'#6574bd',W,N);r(7,24,33,1,M);
          for(const x of [10,16,27,33]){block(x,29,5,7,G);r(x+1,30,2,4,C)}
          q(20,31,8,10,I,2);r(22,33,4,8,T);r(22,33,1,8,M);r(25,36,1,1,G);
          bar(3,40,42,5,X,S,N);bar(17,39,14,6,S,W,X);r(18,42,12,1,X);
          star(6,9);break
        }
        case 'sphere':{
          brass(24,29,12);foot(24,43,24);bar(16,36,16,5,B);
          oval(24,19,16,16,I);oval(24,19,15,15,G);oval(24,19,13,13,I);
          oval(24,19,12,12,'#393b7c');oval(22,17,10,10,'#336ac4');
          oval(20,15,7,7,'#52ade0');r(16,12,4,2,M);r(15,14,2,3,W);
          for(let i=-14;i<=14;i++){
            const a=Math.round(Math.sqrt(196-i*i)*.41),x=24+a+Math.round(i*.39),y=19+i;
            r(x-2,y,4,1,I);r(x-1,y,2,1,i<0?C:G)
          }
          for(let i=-20;i<=20;i++){
            const z=Math.round(Math.sqrt(400-i*i)*.21),x=24+i,y=19+Math.round(i*.42)+z;
            if(Math.abs(i)>15)r(x,y-2*z-1,1,3,B);
            r(x,y-1,1,5,I);r(x,y,1,3,B);r(x,y,1,2,G);r(x,y,1,1,C)
          }
          bulb(17,4,G);bulb(31,33,G);star(8,9);star(37,14);star(20,25);
          break
        }
        case 'cosmo':{
          bar(14,20,24,18,X,W,I);r(35,23,4,9,P);
          for(const x of [15,26]){
            block(x,33,9,10,S);r(x+1,35,5,5,W);
            bar(x-1,39,11,6,S,W,N);r(x+1,37,7,2,'#6574bd')
          }
          bar(13,20,22,16,S,W,X);r(14,24,17,10,W);
          block(18,26,12,7,N);r(20,28,3,3,M);r(24,28,4,1,R);r(24,30,4,1,G);
          bar(33,25,7,12,S,W,X);r(34,27,4,6,W);bar(33,33,8,7,G,C,B);
          line(7,20,14,27,I,6);line(7,21,14,28,W,4);
          q(3,15,10,11,I,2);q(4,16,8,9,G,2);r(5,17,3,2,C);r(10,19,3,4,B);
          q(10,3,28,22,I,4);q(11,4,26,20,S,4);q(12,4,23,18,W,4);
          q(13,7,22,15,I,3);q(14,8,20,13,'#3a3776',3);q(15,8,18,10,'#4671cd',3);
          for(let i=0;i<4;i++)r(16+i*2,16-i,3,2,M);
          r(17,10,5,2,W);r(16,12,2,2,C);star(29,11);
          bar(35,11,5,8,G,C,B);star(6,7);star(41,22,G);break
        }
        case 'rover':{
          brass(17,10,16);bar(7,5,20,12,S,W,X);block(10,7,14,7,N);
          for(const x of [13,20]){q(x-2,8,5,5,I);r(x-1,9,3,3,T);r(x-1,9,2,2,W)}
          r(16,17,2,3,N);r(10,18,1,6,N);bulb(10,18,R);
          block(30,15,4,14,X);q(25,10,16,6,I);r(26,11,14,4,S);r(27,11,10,2,W);r(29,16,7,2,N);
          line(33,14,39,6,I,2);bulb(40,6,G);
          bar(4,23,39,12,B,G,D);bar(5,21,33,11,S,W,X);r(7,25,29,3,G);
          for(let i=0;i<4;i++)r(13+i*3,24,2,5,N);
          bulb(6,26,C);bulb(39,27,R);
          for(const x of [10,24,38]){
            oval(x,37,7,7,I);oval(x,37,5,5,X);oval(x,37,4,4,N);
            q(x-2,35,5,5,G);r(x-1,36,2,2,C);r(x-3,31,5,1,S)
          }
          break
        }
        case 'scope':{
          for(const x of [7,23,38]){
            line(21,24,x,41,I,4);line(22,25,x+1,41,B,2);
            line(22,25,x+1,41,C);q(x-1,41,6,4,I)
          }
          line(6,24,25,13,I,5);line(7,25,26,14,S,3);q(4,24,6,6,I);r(5,25,3,2,G);
          for(let x=11;x<39;x++){
            const y=20-Math.round((x-11)*.55);
            r(x,y-2,1,14,I);r(x,y-1,1,12,'#383c91');r(x,y,1,8,'#4b7cec');r(x,y+1,1,2,M)
          }
          for(const [x,y] of [[10,19],[29,8],[35,5]]){
            line(x-1,y-1,x+6,y+10,I,4);line(x,y,x+6,y+10,B,2);line(x,y,x+5,y+8,G,2);r(x,y,3,3,C)
          }
          line(39,5,45,15,I,2);line(39,6,44,14,M);
          bulb(23,24,G);star(34,6);star(9,10,G);star(37,27);break
        }
        case 'dish':{
          bar(12,38,26,6,X,W,N);bar(16,32,17,9,S,W,X);
          for(const x of [18,22,26])r(x,36,2,3,N);
          block(21,23,8,12,N);r(22,24,3,10,S);
          for(let i=0;i<=32;i++){
            const y=30-i*.76,a=Math.sqrt(256-(i-16)**2),x=i+6;
            r(x,y-1,1,a+3,I);r(x,y,1,a+1,X);
            r(x,y,1,a*.73,S);r(x,y,1,a*.43,W)
          }
          line(4,29,37,4,I,3);line(5,30,38,5,M);
          line(8,28,14,7,N,2);line(14,7,35,7,N,2);line(14,7,21,18,I,3);line(15,8,21,17,G);
          bulb(13,6,R);star(7,9,G);star(39,30);break
        }
        case 'saturn':{
          brass(24,30,11);foot(24,43,22);bar(17,38,14,4,B);
          oval(24,19,15,15,I);oval(24,19,14,14,'#643781');oval(22,17,12,12,'#9366e0');
          for(let i=-13;i<=13;i++){
            const x=24+i,y=19-i*.36;
            r(x,y-5,1,3,'#e899e1');r(x,y-2,1,2,'#ffd3dd');r(x,y+1,1,2,'#5045a1')
          }
          for(let i=-21;i<=21;i++){
            const x=24+i,h=Math.round(Math.sqrt(441-i*i)*.29),y=Math.round(19-i*.38);
            if(Math.abs(i)>14){r(x,y-h-2,1,5,I);r(x,y-h-1,1,3,B);r(x,y-h-1,1,1,G)}
            r(x,y+h-2,1,6,I);r(x,y+h-1,1,4,B);r(x,y+h-1,1,3,G);r(x,y+h,1,1,C)
          }
          star(17,11);star(10,28);star(40,6,G);star(37,34,M);break
        }
        case 'saucer':{
          for(let i=0;i<9;i++){
            r(16-i,25+2*i,17+2*i,3,'#5afedb52');r(21-i,25+2*i,7+2*i,3,'#8ffffa91')
          }
          oval(24,42,17,2,T);oval(24,42,13,1,M);water(16,42,10);
          oval(24,24,17,7,I);oval(24,24,16,6,'#64429c');
          oval(24,17,13,13,I);oval(24,17,12,12,T);oval(23,16,10,11,M);
          r(15,11,2,5,W);r(17,9,3,2,W);
          line(24,15,26,9,K,2);q(24,7,5,4,K);r(25,8,3,2,Y);
          q(18,12,13,9,K,2);q(19,13,11,8,Y,2);
          for(const x of [21,26]){r(x,14,2,4,I);r(x,14,1,1,W)}
          oval(24,23,22,6,I);oval(24,23,21,5,'#7460be');oval(24,22,19,3,'#b7b1ff');
          for(const x of [7,15,24,33,41])bulb(x,x<10||x>38?23:25,x===24?R:G);
          star(8,10,G);star(40,14);star(16,36);star(30,33);break
        }
        case 'dipper':{
          foot(24,43,32);bar(14,34,20,7,T,M,A);bar(3,6,42,31,'#514795',M,N);
          block(6,9,36,24,'#182953');r(8,10,32,2,'#344178');r(7,12,2,18,'#344178');
          r(37,30,3,2,'#475dac');r(39,26,2,4,'#475dac');
          const stars=[[11,14],[17,15],[22,19],[27,20],[37,17],[36,25],[29,27]];
          for(let i=0;i<stars.length;i++){
            const [x,y]=stars[i],[a,b]=stars[i===6?3:i+1];
            line(x,y,a,b,'#85ccff')
          }
          for(const [x,y] of stars){q(x-2,y-2,5,5,'#ffc34e52');star(x,y,G)}
          for(const [x,y] of [[11,27],[16,22],[19,29],[26,14],[32,12],[39,28]])r(x,y,1,1,M);
          r(19,38,10,1,G);break
        }
        case 'luna':{
          brass(22,32,10);foot(22,43,22);
          for(const [x,y] of [[15,17],[23,25]]){
            r(x,7,1,y-7,G);glow(x,y);q(x-2,y-2,5,5,B);star(x,y,C)
          }
          for(let i=-17;i<=17;i++){
            const x=21+Math.floor(Math.sqrt(300-i*i)),a=15+Math.round(Math.sqrt(Math.max(0,272-i*i))),y=20+i;
            r(a-2,y,x-a+4,1,I);r(a-1,y,x-a+2,1,B);r(a-1,y,x-a,1,G);r(a-1,y,2,1,C)
          }
          r(12,7,11,1,G);r(14,2,9,1,I);r(14,38,10,1,I);star(36,16);star(41,26,G);star(7,28,M);break
        }
        case 'starcat':{
          oval(24,36,22,8,I);oval(24,36,21,7,'#433974');oval(23,34,20,6,'#7965c7');
          for(const x of [11,23,35])star(x,x===23?40:38,G);
          oval(29,26,14,10,I);oval(29,26,13,9,B);oval(27,25,12,8,G);
          for(const x of [26,31,36]){r(x,18,2,6,B);r(x-1,18,1,3,B)}
          for(const x of [6,18]){
            for(let i=0;i<8;i++){r(x,15+i,i+2,1,I);if(i>1)r(x+1,15+i,i-1,1,P)}
          }
          q(5,21,22,14,I,3);q(6,22,20,12,G,3);r(11,29,12,5,C);
          for(const x of [9,18]){r(x,27,5,1,I);r(x+1,28,3,1,I)}
          r(15,29,2,1,D);r(12,22,2,3,B);r(16,22,2,4,B);r(20,22,2,2,B);
          q(23,29,18,7,I);q(24,30,16,5,B);r(25,30,13,3,G);r(24,30,4,4,C);r(31,30,2,4,B);
          star(10,8);star(31,10,G);star(38,5,M);break
        }
        case 'rocket':{
          bar(6,39,36,5,X,W,N);block(16,33,16,8,N);
          for(const x of [18,23,28])r(x,35,2,5,G);
          for(let i=0;i<11;i++){
            const y=24+i;
            r(13-i*.65,y,22+i*1.3,2,I);r(14-i*.65,y+1,20+i*1.3,2,kit)
          }
          for(const x of [7,35]){block(x,34,6,6,kit);r(x+1,35,4,1,accent)}
          block(14,14,20,22,S);r(15,15,14,19,W);r(16,15,2,18,C);
          for(let i=0;i<7;i++){
            const x=23-Math.round(i*1.5);
            r(x,2+i*2,48-2*x,3,I);r(x+1,3+i*2,46-2*x,2,kit);r(x+2,3+i*2,1,2,accent)
          }
          bar(13,12,22,5,kit,accent,N);r(15,30,18,3,kit);r(15,33,18,1,accent);
          oval(24,23,6,6,I);oval(24,23,5,5,G);oval(24,23,4,4,A);oval(23,22,3,3,T);r(21,20,3,2,W);
          star(9,18,G);star(36,8);break
        }
        // 주말 골목 축제 · 12 static ornaments. Only the visible tiles are painted.
        case 'carousel':{
          brass(24,5,36);bar(5,37,38,7,R,G,D);bar(2,35,44,5,G,C,B);
          for(const x of [4,14,34,42]){r(x,18,2,18,D);r(x,18,1,17,G)}
          for(let i=0;i<2;i++){
            const y=i?19:22;
            const h=(x,b,w,k,c)=>r(i?46-x-w:x,b+y,w,k,c);
            h(6,3,13,5,I);h(14,0,5,6,I);h(17,2,4,3,I);h(16,-1,2,2,I);
            h(7,4,10,3,C);h(15,1,3,5,W);h(16,3,4,1,W);h(17,1,1,1,I);
            h(6,1,5,3,I);h(7,2,3,2,G);h(8,5,2,6,I);h(9,6,1,4,C);h(15,6,2,5,I);h(15,7,1,3,W);
            h(11,3,4,3,B);h(12,3,2,2,R);h(15,5,3,1,P)
          }
          for(let j=0;j<6;j++){
            const x=20-3*j;
            r(x-1,5+j*2,50-2*x,4,I);r(x,6+j*2,48-2*x,3,R);
            r(20-j*2,6+j*2,3+j,3,C);r(25+j,6+j*2,3+j,3,C)
          }
          bar(1,14,46,5,G,W,B);
          for(let i=0;i<7;i++){q(3+i*6,17,6,4,I);r(4+i*6,17,4,3,i%2?W:R)}
          bulb(24,4,G);star(25,3);break
        }
        case 'taco':{
          bar(3,29,43,10,T,M,A);q(28,19,14,18,I,2);q(29,20,12,16,T,2);
          block(30,21,10,8,N);r(32,22,6,5,'#80d6ef');r(33,22,2,4,W);r(37,25,2,3,'#5ab3d0');
          bar(2,14,27,22,T,M,A);block(5,18,21,11,D);r(7,19,17,9,I);
          for(let i=0;i<4;i++){const x=7+i*4;r(x,24,3,4,[R,G,L,P][i]);r(x+1,22,1,3,C)}
          bar(2,27,25,5,C,W,B);bar(1,12,29,6,B,G,D);
          for(let i=0;i<5;i++){q(3+i*5,14,5,6,I);r(4+i*5,13,4,6,i%2?R:C)}
          oval(16,10,11,7,I);oval(16,10,10,6,G);r(5,11,23,3,I);
          for(let i=0;i<6;i++){const x=6+i*3;q(x,i%2?6:7,5,4,i%2?L:R)}
          oval(16,11,9,2,G);r(11,9,7,1,C);r(20,10,2,1,B);r(15,11,2,1,B);
          r(6,32,21,1,C);r(31,30,4,1,D);r(42,30,3,3,G);r(41,35,5,2,S);
          for(const x of [11,36]){oval(x,39,5,5,I);oval(x,39,3,3,S);r(x-1,38,3,3,N);r(x-1,38,1,1,W)}
          break
        }
        case 'soda':{
          bar(10,4,28,40,D,G,I);bar(9,4,25,39,R,P,D);r(11,6,1,32,P);r(35,7,1,30,R);
          block(12,8,20,19,M);r(13,9,18,17,'#e1faff');
          for(let i=0;i<2;i++){
            const y=10+i*8;
            for(let j=0;j<4;j++){
              const x=14+j*4,c=[T,R,B,'#8e51a2',R,L,T,B][j+i*4];
              r(x+1,y,1,2,N);r(x,y+2,3,4,c);r(x+1,y+3,2,1,W)
            }
            r(13,y+6,18,1,N);r(13,y+7,18,1,S)
          }
          r(13,28,8,2,C);r(13,30,4,1,G);block(25,27,7,6,X);r(27,29,3,1,G);r(28,31,2,1,L);
          block(13,34,17,6,N);r(14,35,15,2,I);r(15,38,13,1,X);
          for(let j=0;j<4;j++)r(35,31+2*j,2,1,I);
          star(11,8);break
        }
        case 'vinyl':{
          bar(6,22,36,21,D,G,I);r(10,28,28,11,N);r(13,30,23,8,I);
          for(let i=0;i<8;i++){r(12+i*3,32-i%3,2,6+i%3,[R,G,T,S,'#e680ae'][i%5]);r(12+i*3,34,2,1,C)}
          for(const x of [7,36]){block(x,10,5,31,B);r(x+1,11,1,27,C)}
          bar(5,7,38,7,T,M,A);
          for(const x of [8,37]){r(x,9,3,3,G);r(x,9,2,1,W)}
          oval(24,14,13,13,I);oval(24,14,11,11,N);oval(24,14,10,10,I);oval(24,14,8,8,N);oval(24,14,7,7,I);
          for(let i=0;i<3;i++){line(15+i,10-i,19+i,12-i,X);line(29+i,18-i,32+i,20-i,X)}
          line(17,8,20,10,S);line(30,17,32,18,S);oval(24,14,5,5,R);oval(24,14,3,3,G);r(23,13,3,3,I);star(20,5);
          bar(2,24,44,6,T,M,A);r(7,26,31,1,C);break
        }
        case 'popcorn':{
          block(10,11,26,21,'#8acae4');r(12,14,21,15,'#cce8e3');r(14,14,3,10,W);r(30,14,1,16,W);
          for(let j=0;j<4;j++)for(let i=0;i<6;i++){
            const x=13+i*4+j%2,y=18+j*3+(i-3)**2/3;
            q(x-2,y-2,5,5,B);q(x-1,y-2,4,4,(j+i)%3?G:C);r(x,y-1,1,1,W)
          }
          for(const x of [9,34]){block(x,12,4,20,R);r(x+1,14,1,16,P)}
          bar(7,6,32,8,R,G,D);bar(5,12,36,5,G,C,B);
          for(let i=0;i<5;i++)q(10+i*5,7,3,5,i%2?G:W);
          bulb(23,5,G);r(37,29,8,3,I);r(39,29,5,1,G);
          bar(9,29,29,11,R,G,D);bar(7,28,33,5,G,W,B);
          for(const x of [14,33]){oval(x,40,5,5,I);oval(x,40,3,3,G);r(x-1,39,3,3,D);r(x,40,1,1,W)}
          r(20,34,7,3,C);r(23,34,1,3,P);break
        }
        case 'kickball':{
          foot(24,44,14);line(23,21,27,32,I,2);line(28,32,23,41,I,2);line(27,32,23,39,C);
          const tail=(x,d)=>{line(24,27,x,32,I,6);line(x,32,x+d,36,I,6);line(25,28,x+1,33,kit,4);line(x+1,33,x+d+1,37,kit,4);line(x+2,34,x+d+1,37,accent)};
          tail(15,-6);tail(30,4);q(21,26,8,7,I);q(22,27,6,5,accent);
          oval(24,15,14,14,I);oval(24,15,12,12,S);oval(23,14,11,11,W);
          for(const [x,y] of [[24,5],[13,12],[17,24],[31,24],[35,12]]){
            line(24,15,x,y,I);q(x-3,y-3,7,6,I,2)
          }
          q(19,11,10,9,I,2);r(22,10,4,2,I);r(22,19,4,1,I);r(21,12,4,2,N);
          star(12,8);star(39,25,G);break
        }
        case 'jerseys':{
          for(const x of [5,42]){brass(x,10,31);foot(x,43,8)}
          bar(1,6,46,8,B,G,D);
          for(let i=0;i<7;i++){const x=3+i*6;q(x,8,6,8,I);r(x,7,6,7,i%2?C:kit);r(x+1,8,3,1,i%2?W:accent)}
          for(let j=0;j<2;j++){
            const x=15+18*j,p=j?accent:kit,s=j?kit:accent;
            r(x,15,2,5,I);q(x-6,18,13,8,I);q(x-9,20,19,9,I,2);r(x-6,24,13,12,I);
            r(x-5,20,11,14,p);r(x-7,21,15,6,p);r(x-3,19,7,2,s);r(x-2,19,5,1,I);
            r(x-7,25,2,2,s);r(x+6,25,2,2,s);r(x-5,32,11,2,s);
            if(j){r(x-3,22,2,10,s);r(x+2,22,2,10,s);r(x-4,23,4,2,G)}
            else{line(x-5,23,x,27,s,2);line(x,27,x+5,23,s,2);r(x+2,22,2,2,G)}
          }
          bar(2,36,44,7,B,C,D);r(7,39,34,1,D);break
        }
        case 'drum':{
          line(13,35,9,43,I,3);line(34,35,38,43,I,3);
          oval(26,27,16,16,I);oval(26,27,14,14,kit);r(21,12,10,31,kit);
          for(let i=0;i<4;i++)line(34,17+i*5,40-i,19+i*5,accent,2);
          oval(21,27,16,16,I);oval(21,27,14,14,G);oval(21,27,12,12,D);oval(21,27,11,11,C);oval(20,26,9,9,W);
          for(let i=0;i<3;i++)r(13+i*6,23,4,9-i%2*3,i===1?accent:kit);
          for(const [x,y] of [[21,14],[8,27],[34,27],[21,40]])q(x-1,y-1,3,3,N);
          for(let j=0;j<2;j++){
            const a=j?35:11,b=j?15:31;
            line(a,5,b,18,I,4);line(a+1,5,b+1,19,B,2);line(a+1,5,b+1,19,C);
            oval(a+1,5,4,4,I);oval(a+1,5,3,3,R);r(a,3,2,2,C)
          }
          break
        }
        case 'arcade':{
          const v='#7b56a3',p='#ff84b3',u='#472e6a';
          block(12,6,26,38,u);bar(9,5,24,39,v,p,I);bar(7,3,31,10,u,p,N);r(9,5,27,5,I);
          for(let i=0;i<3;i++){r(12+8*i,7,6,1,i===1?C:p);r(14+8*i,6,2,3,i===1?W:p)}
          block(11,13,21,15,M);r(13,15,17,11,'#113152');
          for(const x of [15,20,25]){r(x,16,3,2,p);r(x-1,17,1,2,p);r(x+3,17,1,2,p)}
          r(21,20,1,4,C);r(20,22,3,3,W);r(18,24,7,1,M);
          r(34,14,2,12,p);r(35,27,1,14,v);bar(6,27,28,7,u,p,I);r(8,29,24,1,M);
          r(13,26,2,5,I);bulb(14,26,R);r(22,30,3,2,G);r(27,30,3,2,P);
          block(15,35,12,7,N);r(17,37,4,1,G);r(23,37,2,3,P);star(34,5);break
        }
        case 'reef':{
          block(4,11,40,31,N);block(6,13,36,24,'#125e9a');
          r(7,14,34,12,'#1c9cc5');r(7,14,34,6,'#42cae3');water(8,16,11);water(24,16,8);
          for(const [x,y] of [[12,31],[35,29]]){
            line(x,y+5,x,y-3,'#e25882',3);line(x+1,y+1,x-3,y-2,'#ff9099',2);
            line(x+1,y+2,x+5,y-2,'#ff9099',2);r(x+4,y-4,2,3,'#ffc4bf');r(x-3,y-3,2,3,'#ffc4bf')
          }
          for(let i=0;i<9;i++){const x=9+i*4;oval(x,35,2,1,i%2?G:C)}
          q(9,20,6,8,I);r(10,21,3,6,P);r(12,23,4,3,R);
          oval(22,24,10,6,I);oval(22,24,9,5,'#ff7c21');
          r(18,20,2,9,W);r(19,23,2,4,W);r(24,20,2,9,W);r(23,22,2,5,W);r(27,22,3,3,I);r(27,22,1,1,W);
          for(const [x,y] of [[33,21],[36,18],[19,31]]){r(x,y,2,2,W);r(x+1,y+1,1,1,T)}
          bar(2,8,44,6,X,M,I);bar(2,36,44,8,N,S,I);r(11,39,26,2,M);star(7,15);break
        }
        case 'pumpkin':{
          // basket arch
          for(let j=0;j<5;j++){
            const a=17-j;
            for(let i=-a;i<=a;i++)r(24+i,25-Math.round(Math.sqrt(a*a-i*i)),2,3,[I,G,C,B,I][j])
          }
          const squash=(x,y,s)=>{
            oval(x,y,s+1,s,I);oval(x,y,s,s-1,R);
            for(let j=-1;j<2;j++){oval(x+j*(s-3),y,3,s-1,D);oval(x-1+j*(s-3),y,2,s-2,'#fa8429');r(x-2+j*(s-3),y-s+3,2,3,G)}
            line(x,y-s+2,x+2,y-s-3,K,3);r(x+1,y-s-2,1,4,L);q(x-6,y-s-2,6,3,Y)
          };
          squash(22,23,8);squash(11,29,7);squash(35,28,7);
          bar(7,31,34,13,B,G,D);
          for(let j=0;j<3;j++)for(let i=0;i<5;i++)r(8+i*6+j%2*3,34+j*3,5,2,j%2?D:G);
          bar(4,30,40,6,D,G,I);tuft(7,40);tuft(40,41);break
        }
        case 'mill':{
          for(let j=0;j<5;j++){r(17-j,15+j*5,15+2*j,6,I);r(18-j,15+j*5,13+2*j,6,C);r(28+j,15+j*5,3,6,B)}
          bar(12,37,25,6,B,C,D);block(19,28,11,12,D);r(21,30,3,9,B);r(26,33,2,2,G);
          for(let j=0;j<6;j++){r(22-2*j,7+2*j,5+4*j,4,I);r(23-2*j,8+2*j,3+4*j,3,R)}
          for(const [a,b] of [[1,1],[-1,1],[-1,-1],[1,-1]]){
            line(24,18,24+a*14,18+b*14,I,2);
            for(let j=0;j<6;j++)line(24+a*5+b*j,18+b*5-a*j,24+a*13+b*j,18+b*13-a*j,j===0||j===5?I:j===1?D:j===3?C:G,2);
            for(const j of [5,9,13])line(24+a*j,18+b*j,24+a*j+b*5,18+b*j-a*5,D)
          }
          oval(24,19,4,4,I);oval(24,19,3,3,G);r(23,18,2,2,D);
          for(const x of [5,10,14,34,39,43]){tuft(x,42);r(x,36,1,6,K);q(x-2,34,5,5,x%2?R:G);r(x-1,35,1,2,C)}
          break
        }
        case 'plinth':
          bar(4,37,40,7,X,S,N);bar(8,32,32,7,S,C,X);
          block(11,18,26,15,X);r(13,18,19,14,S);r(14,19,2,13,C);r(32,19,1,13,N);r(13,19,22,3,'#24254450');
          block(17,23,14,8,D);r(18,24,12,6,G);r(19,24,10,1,C);r(20,26,8,1,B);r(21,28,6,1,B);
          bar(8,15,32,6,B,C,D);bar(5,11,38,7,S,W,X);
          r(8,10,32,2,C);r(11,8,26,2,I);r(10,10,28,1,X);r(12,9,24,1,S);
          tuft(8,41);tuft(39,40);fleur(41,37,R);break;
        case 'bunting':
          pier(5);pier(42);
          for(let j=0;j<2;j++){
            for(let t=0;t<38;t++)r(5+t,10+j*13+Math.sin(t/37*Math.PI)*(6-j*3),1,2,I);
            for(let i=0;i<5;i++){
              const x=8+i*7,y=11+j*13+Math.round(Math.sin((x-2)/37*Math.PI)*(6-j*3)),c=[kit,accent,C][(i+j)%3];
              for(let z=0;z<4;z++){r(x+z,y+z*2,7-z*2,3,I);if(z<3)r(x+z+1,y+z*2,5-z*2,2,c)}
              r(x+1,y,4,1,'#fffffe70')
            }
          }
          break;
        case 'mural':case 'fanwall':{
          const fan=id==='fanwall';
          block(3,11,42,31,D);for(let j=0;j<7;j++)for(let i=0;i<5;i++)r(4+i*8,13+j*4,7,3,(i+j)%3?'#ba5b3e':'#d27751');
          bar(1,8,46,5,B,C,D);bar(2,38,44,6,X,S,N);
          if(!fan){
            block(6,14,36,23,A);r(8,16,32,17,T);r(8,17,32,3,M);
            for(let i=0;i<4;i++){r(8,24+3*i,32,2,i%2?K:kit);r(10,17+i*3,1,3,C);r(37,17+i*3,1,3,C)}
            oval(24,25,10,10,I);oval(24,25,9,9,S);oval(23,24,8,8,W);
            for(const [x,y] of [[22,23],[16,21],[25,16],[30,24],[24,30],[17,29]])q(x,y,5,5,I);
            star(35,20)
          }else{
            r(6,16,36,19,N);
            for(let i=0;i<10;i++){const y=16+i*2;r(8+(i%3)*2,y+2,26-i,2,i%3?kit:accent)}
            for(let i=0;i<2;i++){const c=i?'#ff684b':I,s=i?0:2;
              q(14-s,17-s,9+2*s,8+2*s,c,2);q(25-s,17-s,9+2*s,8+2*s,c,2);
              for(let j=0;j<10;j++)r(14+j-s,23+j,20-2*j+2*s,1+s,c)}
            r(16,19,4,2,C);r(27,19,3,1,P);star(10,28);star(38,23,G);r(24,32,1,3,R)
          }
          tuft(5,41);tuft(41,42);break
        }
        case 'arch':
          for(let i=0;i<2;i++){const x=i?39:9;brass(x,20,18);pot(x)}
          for(let j=0;j<31;j++){const x=9+j,y=22-Math.sqrt(225-(j-15)**2);r(x-2,y,5,5,I);r(x-1,y,3,3,B)}
          for(const [x,y] of [[9,30],[8,22],[11,15],[16,10],[23,7],[30,8],[36,13],[39,20],[39,28]]){
            oval(x,y,6,5,K);oval(x-1,y-1,5,4,L);r(x-3,y-4,3,2,Y);fleur(x-2,y,y%3?'#ff8eaa':C);fleur(x+2,y+2,y%2?W:'#ee4b69')
          }
          bulb(24,14,G);break;
        case 'bench':
          tuft(7,39);tuft(40,40);
          for(const x of [8,34]){block(x,16,5,26,N);r(x+1,17,1,23,S);r(x-2,40,9,3,I)}
          for(const y of [13,20]){bar(5,y,38,7,'#cc7337','#ffd18a',D);r(9,y+3,2,2,I);r(37,y+3,2,2,I)}
          bar(3,28,42,8,B,'#ffc988',D);r(6,31,36,1,D);
          for(const x of [3,39]){block(x,24,6,9,N);r(x+1,25,4,2,G)}
          block(26,12,9,24,kit);r(27,14,7,3,accent);r(27,24,7,3,accent);r(27,30,7,2,accent);for(let i=27;i<=33;i+=2)r(i,35,1,3,C);
          break;
        case 'gaslamp':
          brass(24,8,35);foot(24,44,16);bar(18,34,13,5,B);bar(19,7,11,4,B);bulb(24,5,G);
          for(const x of [10,38]){line(24,30,x,22,I,2);line(24,29,x,21,B);smallLamp(x,15)}
          bar(20,21,9,5,B);break;
        case 'lantern':
          brass(11,8,34);foot(11,44,15);line(11,22,24,9,I,3);line(12,22,25,9,B);
          bar(5,6,35,5,B);bulb(11,4,G);r(29,10,2,7,I);glow(30,25);
          bar(23,14,14,6,B);q(20,17,20,19,I,3);q(21,18,18,17,'#ab2935',3);q(23,18,13,17,R,2);q(25,18,8,17,'#ff8744',2);r(26,20,3,12,G);
          for(let i=20;i<34;i+=4)r(22,i,16,1,'#82223694');
          bar(23,34,14,5,B);for(let i=-2;i<=2;i++)r(30+i,39,1,4-(i%2),i%2?G:R);break;
        case 'beacon':
          for(let i=0;i<2;i++){line(18+i*11,20,15+i*17,41,I,3);line(19+i*11,20,16+i*17,41,S)}
          for(let i=0;i<2;i++){line(18,24+8*i,30,32+8*i,N,2);line(29,24+8*i,17,32+8*i,X)}
          foot(24,44,28);bar(12,21,24,5,X,S,N);q(6,4,36,19,I,2);r(7,5,34,16,N);
          for(let i=0;i<5;i++)for(let j=0;j<3;j++){const x=9+i*6,y=6+j*5;r(x,y,5,4,G);r(x+1,y,3,3,W)}
          star(13,5);star(38,18);break;

        case 'awning':
          for(const x of [9,39])brass(x,13,26);
          bar(7,27,35,13,kit,accent,N);r(10,31,28,5,'#00000045');r(11,32,26,1,accent);r(16,34,16,1,C);
          for(let i=0;i<5;i++)bulb(13+i*5,25,i%2?R:G);
          for(let y=0;y<9;y++){
            const w=12+y;r(23-w,7+y,2*w+2,1,I);
            for(let j=0;j<7;j++)r(24-w+Math.floor(j*2*w/7),7+y,Math.ceil(2*w/7),1,j%2?C:kit)
            if(y===7)r(24-w,7+y,2*w,1,'#1719354c')
          }
          for(let i=0;i<7;i++){const x=3+i*6;q(x,15,6,6,I);r(x+1,16,5,3,i%2?C:kit);r(x+1,17,4,1,'#ffffff65')}
          bar(10,5,28,4,G);
          for(const x of [12,36]){oval(x,40,5,5,I);oval(x,40,3,3,X);r(x-1,39,3,3,C)}break;
        case 'busstop':
          block(4,13,32,30,N);r(6,15,28,23,'#58a9b4');r(6,16,9,22,M);r(18,16,1,22,C);r(30,15,3,23,A);
          for(let j=0;j<3;j++)line(7,22+j*4,11,18+j*4,W);
          bar(1,9,38,7,kit,C,A);bar(7,32,24,6,B);block(20,18,9,12,C);r(22,20,5,2,R);r(22,24,5,1,X);r(22,26,3,1,X);
          brass(40,13,30);foot(40,44,12);oval(39,11,7,7,I);oval(39,11,6,6,C);block(35,7,9,8,kit);r(37,8,5,3,M);r(37,13,1,1,G);r(41,13,1,1,G);break;
        case 'mailbox':
          foot(23,44,29);block(12,12,23,28,'#872137');r(14,13,17,24,R);r(15,14,3,22,P);
          q(12,6,23,8,I,3);q(14,7,19,7,R,2);r(17,8,9,1,'#ffa060');bar(9,11,29,5,R,P,'#872137');
          block(16,18,15,5,I);r(16,18,15,1,G);r(19,25,10,8,C);r(20,26,8,1,R);r(21,28,6,1,X);r(21,30,4,1,X);
          bar(10,36,27,5,R,P,'#872137');tuft(10,41);tuft(37,41);break;
        case 'clock':
          block(15,21,18,20,D);r(17,29,12,12,'#bc5b3c');r(19,29,3,11,P);block(22,32,5,9,N);foot(24,44,26);
          bar(11,25,26,6,B);block(12,11,24,16,'#903e35');r(14,12,18,14,P);
          r(23,1,2,10,I);r(25,2,6,3,kit);r(30,3,3,3,accent);
          for(let i=0;i<=6;i++){r(22-i*2,5+i,4+4*i,1,I);r(23-i*2,5+i,1+2*i,1,T);r(24,5+i,2*i,1,A)}
          bar(9,12,30,4,B);oval(24,20,9,9,I);oval(24,20,8,8,G);oval(24,20,7,7,C);
          r(23,14,2,2,B);r(23,25,2,2,B);r(18,19,2,2,B);r(29,19,2,2,B);
          r(23,16,2,5,I);line(24,19,27,22,I,2);bulb(24,20,B);break;
        case 'jet':case 'cascade':{
          const basin=(x,y,w,b)=>{
            oval(x,y+4,w,b,I);oval(x,y+3,w-1,b,'#72788e');oval(x,y+2,w-1,b,'#ccb28c');
            oval(x,y,w,b,I);oval(x,y,w-1,b-1,C);oval(x,y,w-3,b-2,'#0087b1');oval(x,y+1,w-4,Math.max(1,b-3),'#49d6f9');
            for(let k=-w+5;k<w-3;k+=5)r(x+k,y+b+1,1,2,'#927058');water(x-5,y,4)
          };
          basin(24,35,21,6);
          if(id==='jet'){
            brass(24,20,15);bar(19,28,11,5,B);bar(17,16,15,6,B);
            for(const side of [-1,1])for(const radius of [10,16]){
              for(let j=0;j<=radius;j++){
                const x=23+j*side,y=(radius===10?21:14)-Math.sin(j/radius*Math.PI)*14+j/radius*(radius===10?12:18);
                r(x,y,3,5,'#125089');r(x,y,2,4,'#4de2fb');r(x,y+1,1,3,W)
              }
            }
            bulb(24,14,G);star(24,7);star(11,17)
          }else{
            brass(24,9,28);basin(24,23,15,4);basin(24,12,10,4);bulb(24,6,G);
            for(const [x,y,n] of [[16,14,10],[29,14,11],[11,26,10],[35,26,10],[19,27,11]]){
              r(x,y,3,n,'#39c3e9');r(x,y,1,n-1,W);water(x-1,y+n,4)
            }
          }
          break
        }
        case 'blossom':case 'lime':case 'maple':case 'fir':{
          const pine=id==='fir',colors={blossom:['#923867','#ec77a5','#ffbad2','#fff4ec'],lime:['#19503c','#469744','#91c949','#e6ef86'],maple:['#862d37','#d34823','#ff8e22','#ffde64'],fir:['#124555','#136957','#389772','#dcfaeb']}[id];
          oval(24,42,13,3,K);oval(23,41,12,2,Y);block(20,20,8,23,D);r(22,30,2,10,B);r(25,28,1,12,'#763533');
          for(const s of [-1,1]){line(23,34,23+10*s,24,I,3);line(23,33,23+10*s,23,B,2)}
          if(pine){
            for(let j=2;j>=0;j--){
              const v=23+j*7,u=4+j*7;
              for(let k=0;k<15+2*j;k++){
                const w=Math.round(k*(.63+j*.12));r(23-w,u+k,2*w+2,3,I);
                r(24-w,u+k,2*w,2,colors[0]);r(24-w,u+k,Math.min(2*w,w+4),1,colors[1]);
                if(k>4){r(24-w,u+k,3,1,colors[3]);r(24+w-4,u+k,3,1,colors[2])}
              }
              for(let x=17-j*4;x<=29+j*4;x+=5)r(x,v-5+j,4,2,colors[3])
            }
            oval(15,41,5,1,W);r(22,5,4,3,W)
          }else{
            for(const [x,y,w] of [[24,24,11],[14,24,9],[34,23,9],[16,15,8],[30,15,9],[23,10,8]]){
              oval(x,y,w,w,I);oval(x,y,w-1,w-1,colors[0]);oval(x-1,y-1,w-2,w-2,colors[1]);
              for(let i=0;i<5;i++){
                const a=x-6+i*2,b=y-4+(i*7+x)%4;
                q(a,b,5,4,colors[2]);r(a+1,b,2,2,colors[3]);r(a,b+6,2,1,colors[0])
              }
            }
            for(const x of [11,16,33])r(x,37+x%5,3,2,colors[2])
          }
          break
        }
        case 'snowman':
          for(const s of [-1,1]){line(23+s*8,30,23+s*18,21,D,2);line(23+s*8,30,23+s*18,21,B);r(23+s*15,20,2,6,B)}
          for(const [y,w] of [[33,11],[17,9]]){oval(23,y,w+1,w+1,I);oval(23,y,w,w,'#88bdd9');oval(21,y-1,w-2,w-2,W)}
          bar(12,22,24,6,kit,accent,N);block(26,24,7,13,kit);r(27,33,5,2,accent);
          for(const y of [29,34,39])r(20,y,2,2,N);
          block(15,3,17,9,N);r(16,7,15,3,R);bar(11,10,24,4,I,X,I);
          r(20,15,2,3,I);r(27,15,2,3,I);r(24,18,8,2,'#eb7e20');r(24,18,5,1,G);star(40,12);star(7,33);break;
        case 'xmas':
          pier(5);pier(42);
          for(let t=0;t<37;t++){
            const y=10+Math.round(Math.sin(t*Math.PI/37)*7);
            r(t+5,y-1,1,6,K);r(t+5,y,1,2+(t%3),L)
          }
          for(let i=0;i<7;i++){const x=8+i*5,y=15+Math.round(Math.sin(i*Math.PI/6)*7);glow(x,y);bulb(x,y,[R,G,M][i%3])}
          for(let i=0;i<16;i++){const t=i*Math.PI/8,x=24+Math.cos(t)*10,y=28+Math.sin(t)*10;
            q(x-3,y-3,7,7,I,2);q(x-2,y-2,5,5,i%2?K:L);r(x-1,y-2,2,1,Y);if(i%3===1)r(x,y,2,2,R)}
          q(16,14,8,7,R);q(24,14,8,7,R);bulb(24,18,G);star(24,28,G);break;
        case 'sparks':
          for(const [x,y,w,col] of [[12,23,10,'#ff7258'],[36,20,10,'#6bf6f8'],[24,12,10,G]]){
            glow(x,y);
            for(let j=0;j<8;j++){
              const t=j*Math.PI/4,a=Math.round(Math.cos(t)*w),b=Math.round(Math.sin(t)*w);
              line(x+a*.4-1,y+b*.4-1,x+a*.75-1,y+b*.75-1,I,3);line(x+a*.4,y+b*.4,x+a*.75,y+b*.75,col,2);r(x+a,y+b,2,2,C)
            }
            star(x,y)
          }
          bar(6,37,36,7,kit,G,N);
          for(let i=0;i<3;i++){const x=13+11*i;line(x,37,x+4-i*4,31-i*3,G,2);r(x,39,3,2,accent)}
          break;
        case 'trophy':
          bar(10,37,28,7,D,C,I);bar(14,33,20,6,B);r(20,39,8,3,G);brass(24,23,11);
          for(const x of [11,37]){oval(x,16,8,8,I);oval(x,16,7,7,G);oval(x,16,5,5,D);oval(x,15,4,4,N)}
          for(let i=0;i<21;i++){
            const n=12-Math.floor((i/21)**3*11);
            r(23-n,8+i,n*2+2,3,I);r(24-n,8+i,n*2,1,D);r(24-n,8+i,Math.round(n*1.66),1,B);r(24-n,8+i,Math.round(n*1.16),1,G);r(25-n,8+i,2,1,C)
          }
          bar(9,6,30,5,G,W,B);bar(18,28,12,4,G);star(27,17);star(38,5);star(7,29,G);break;
        case 'pathlights':
          for(let y=0;y<25;y++){
            const w=4+Math.floor(y*.56);r(24-w,19+y,2*w,1,N);r(26-w,19+y,2*w-4,1,y%5?S:X);
            if(y%5)r(21+y%3,19+y,1,1,X)
          }
          for(const x of [15,33]){brass(x,11,15);bulb(x,10,G);glow(x,11)}
          for(const x of [8,39]){brass(x,24,17);foot(x,43,10);smallLamp(x,25)}
          break;
        case 'pond':
          oval(24,33,22,11,I);oval(24,32,21,10,X);oval(24,31,19,9,A);oval(23,32,17,7,'#159dc0');
          for(const x of [5,10,16,31,37,42]){
            const y=x%2?38:24;q(x-3,y-2,7,5,N);r(x-2,y-2,4,2,S);r(x-1,y-2,2,1,C)
          }
          for(const x of [10,15,18,37]){const h=x%3+10;line(x,27,x-2,27-h,K,2);r(x-3,23-h,3,6,D);r(x-3,23-h,1,4,G)}
          tuft(16,25);tuft(37,26);water(11,33,8);water(23,29,8);
          for(const [x,y] of [[28,36],[17,29]]){oval(x,y,5,2,K);oval(x-1,y-1,4,2,Y);fleur(x,y-3,'#fc86af')}
          break;
        case 'stage':
          block(5,12,38,27,N);r(8,14,32,22,I);
          for(let i=0;i<2;i++){
            const x=i?32:7;
            r(x,14,9,22,'#9e213c');r(x+2,14,3,22,R);r(x,24,9,2,G);r(x+5,14,1,10,P)
          }
          bar(2,7,44,8,kit,accent,N);for(let i=0;i<5;i++)bulb(8+i*8,14,G);
          star(25,6);r(23,25,2,10,X);r(19,34,10,2,S);line(22,26,28,21,S,2);bulb(29,21,C);
          bar(2,36,44,8,B,C,D);bar(15,40,18,5,X,S,N);
          for(const x of [5,34]){block(x,28,9,11,N);oval(x+4,34,3,3,I);r(x+3,33,3,3,X);r(x+2,29,5,1,S)}
          break
        }
        if(snap)g.restore();else g.fillStyle=prev
      }

      // home9 · owned decorations are hydrated after input, never on first paint.
      let craftImage9=null,craftTask9=null,craftBad9=false,craftRoot9=null;
      const craftEvents9=['pointerdown','pointermove','keydown'];
      const previewOnly9=()=>!!(d?.preview||S.data?.preview||Y.shop?.__x?.ov);
      function unhookCraft9(){
        if(craftRoot9)for(const type of craftEvents9)craftRoot9.removeEventListener(type,wakeCraft9);
        craftRoot9=null
      }
      function wakeCraft9(ev){
        if(!ev.isTrusted||live()||!d||visibleMode!=='map'||document.hidden)return;
        unhookCraft9();
        const items=ownedItems(cfg);awake11=true;
        if(items.some(([,id])=>craftIndex9.has(id)))loadCraft9();
        if(items.some(([,id])=>isDeco11(id)))home()
      }
      function loadCraft9(){
        if(craftTask9)return craftTask9;
        if(!d||live()||visibleMode!=='map')return null;
        unhookCraft9();
        craftTask9=new Promise(resolve=>{
          const image=new Image();
          image.decoding='async';
          image.onload=()=>resolve(image.naturalWidth===64*craftIndex9.size&&image.naturalHeight===64?image:null);
          image.onerror=()=>resolve(null);
          image.src='/pt-crafts9.webp'
        }).then(image=>{
          craftImage9=image;craftBad9=!image;
          // The sheet has no club data. Refresh only the current club and visible dialog.
          homeKey='';
          if(!d||!root?.isConnected||live()||visibleMode!=='map'||!S.data||scope(S.data)!==owner)return image;
          home();
          if(box?.open&&['A','I','M'].includes(tab))repaint();
          return image
        });
        return craftTask9
      }
      function hookCraft9(){
        if(!root||root===craftRoot9)return;
        unhookCraft9();craftRoot9=root;
        for(const type of craftEvents9)root.addEventListener(type,wakeCraft9,{passive:true})
      }
      function craftPiece9(g,id,size,street){
        if(!craftTask9){
          if(box?.open)loadCraft9();
          else hookCraft9()
        }
        const n=craftIndex9.get(id),w=street?Math.min(size,deco(id).max9):size;
        g.save();g.translate(Math.round((size-w)/2),size-w);
        if(street){
          g.fillStyle='#41283152';g.beginPath();
          g.moveTo(.10*w,.87*w);g.lineTo(.84*w,.84*w);g.lineTo(.99*w,.92*w);
          g.lineTo(.38*w,.98*w);g.closePath();g.fill()
        }
        if(craftImage9){
          g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';
          g.drawImage(craftImage9,n*64,0,64,64,0,0,w,w)
        }else{
          // Temporary parcel with wood grain, not a second permanent stone plinth.
          g.scale(w/32,w/32);
          const face=(color,a,b,c,d)=>{g.fillStyle=color;g.beginPath();g.moveTo(...a);g.lineTo(...b);g.lineTo(...c);g.lineTo(...d);g.closePath();g.fill()};
          face('#d99b63',[3,14],[11,10],[29,13],[21,17]);
          face('#af6446',[3,14],[21,17],[21,30],[3,27]);
          face('#73412f',[21,17],[29,13],[29,26],[21,30]);
          face('#efca91',[9,15],[13,16],[13,28],[9,28]);
          face('#f5dea9',[9,15],[17,11],[21,12],[13,16]);
          face('#87492e',[4,22],[20,25],[20,26],[4,23])
        }
        g.restore()
      }
      function craftBlock9(item){
        if(item.cat==='ptdeco'&&useSheet10(item.id)){
          if(previewOnly9()||d?.archive||S.data?.archive)return '미리 보기에서는 구매하거나 배치할 수 없어요.';
          return image10?'':failed10?'그림을 읽지 못했어요. 상점을 다시 열어 주세요.':'그림을 준비하고 있어요.'
        }
        if(item.cat!=='ptdeco'||!craftIndex9.has(item.id))return '';
        if(previewOnly9())return '미리 보기에서는 구매하거나 배치할 수 없어요.';
        return craftImage9?'':craftBad9?'그림을 읽지 못했어요. 마을 상점을 다시 열어 주세요.':'그림을 준비하고 있어요.'
      }
      function piece(g,id,x,y,size,street=false){
        if(isDeco11(id)){
          const [w,,rows]=art11[id],h=rows.length,s=(size-6)/Math.max(w,h),dw=Math.round(w*s),dh=Math.round(h*s);
          g.save();g.imageSmoothingEnabled=false;
          g.drawImage(texture11(id),32-w/2,40-h,w,h,Math.round(x+(size-dw)/2),Math.round(y+(size-dh)/2),dw,dh);
          g.restore();return
        }
        if(useSheet10(id)){icon10(g,id,x,y,size);return}
        if(craftIndex9.has(id)){
          g.save();g.translate(Math.round(x),Math.round(y));craftPiece9(g,id,size,street);g.restore();return
        }
        const kit=root?.style.getPropertyValue('--shirt')||'#04847f',ink='#15293b',gold='#ffc55c',snow='#fff4cf';
        g.save();g.translate(Math.round(x),Math.round(y));
        if(Object.hasOwn(mounts8,id)){stadiumPiece8(g,id,size,false,'standard',true);g.restore();return}
        if(deco(id)?.detail){g.scale(size/48,size/48);paintExtra(g,id,kit,trimFor(kit,d.color2),street);g.restore();return}
        g.scale(size/32,size/32);
        const r=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)},post=(x,y,w,h)=>{r(x,y,w,h,ink);r(x+1,y+1,1,h-2,'#efab5b')};
        if(!street){r(4,28,24,3,'#08141f83');r(1,27,30,2,'#11192965')}
        if(id==='base'||id==='bed'){
          r(2,20,28,8,ink);r(3,21,26,6,'#91482d');r(3,21,26,2,'#fecc85');r(5,25,23,1,'#ba7446');
          for(let i=0;i<7;i++){
            const a=4+i*4,b=12+(i*7%5);r(a,b,2,21-b,'#064c3b');r(a-2,b+2,6,2,'#238a48');r(a+1,b+1,3,2,'#81c654');
            const f=id==='bed'?({summer:['#feef75','#ff6e41','#ff475c'],fall:['#ff9c45','#ff6e26','#ffc730'],winter:['#e8fafc','#9ed9fa','#ffffff']}[world.weather13().s]||['#ff5f69','#ffb0dc','#de69ef'])[i%3]:i%2?snow:gold;
            r(a-2,b-4,5,3,ink);r(a-1,b-5,3,5,f);r(a-2,b-4,5,3,f);r(a,b-3,1,1,'#ab4629')
          }
        }else if(id==='sign'){
          [5,23].forEach(a=>post(a,5,4,24));r(1,5,30,17,ink);r(2,6,28,15,gold);r(3,7,26,13,kit);
          r(6,10,20,2,snow);r(6,15,7,1,snow);r(19,15,7,1,snow);r(15,13,2,5,gold);r(14,14,4,2,gold)
        }else if(id==='fountain'){
          const stone='#c89868';r(4,21,24,8,ink);r(1,22,30,5,ink);r(3,21,26,5,stone);r(5,25,22,3,stone);r(2,21,28,3,snow);r(5,20,22,3,'#028db7');r(7,20,18,2,'#7af2ff');
          r(13,7,6,15,ink);r(14,6,4,15,stone);r(15,6,2,14,snow);r(8,12,16,4,ink);r(9,13,14,2,stone);r(8,11,16,2,snow);
          for(const h of [5,11])for(const i of [-1,1])for(let t=0;t<9;t++){const x=15+i*(t+(h===11?4:0)),y=h+Math.round(t*t*.13);r(x,y,2,3,'#007fa5');r(x,y,2,1,'#adf7ff')}
          r(14,3,4,3,gold)
        }else if(id==='lights'){
          [1,28].forEach(a=>post(a,3,3,26));
          for(let i=0;i<26;i++)r(i+3,4+Math.round(5*Math.sin(i/26*Math.PI)),1,2,ink);
          for(let i=0;i<5;i++){let a=4+i*5,b=7+Math.round(5*Math.sin(i/4*Math.PI));r(a,b,4,8,ink);r(a,b+1,4,5,i%2?gold:'#ff7650');r(a+1,b+2,2,3,snow)}
        }else if(id==='wheel'){
          for(let i=0;i<=15;i++)for(const sign of [-1,1])r(15+sign*Math.round(i*.55),14+i,3,2,ink);
          for(let i=0;i<64;i++){const a=i*Math.PI/32,p=Math.cos(a),q=Math.sin(a);
            for(let j=i%8?11:0;j<=12;j++)r(15+Math.round(p*j),13+Math.round(q*j),2,2,j===12?ink:snow)}
          for(let i=0;i<8;i++){const a=i*Math.PI/4,b=14+Math.round(Math.cos(a)*12),c=12+Math.round(Math.sin(a)*12);
            r(b,c,4,5,ink);r(b,c+1,4,3,i%2?'#ff7858':gold)}
          r(14,12,5,5,ink);r(15,13,3,3,gold)
        }
        g.restore()
      }
      // Current postcards use the already lit, club-coloured stadium. Never substitute
      // the summer source plate. Older saved seasons still follow the archive path below.
      async function pcfPlate(row){
        const dialog=box,host=by('ptWorld'),stamp=version,club=owner;
        // sync() may repaint an open card just before art() invalidates its old plate.
        await Promise.resolve();
        const key=paintKey;
        const valid=()=>dialog===box&&box?.isConnected&&host?.isConnected&&key&&key===paintKey&&
          stamp===version&&club===owner&&visibleMode==='map'&&!live()&&row.club===d.club;
        if(!valid())return null;
        const current=()=>townCanvas4&&host.firstElementChild===townCanvas4&&townCanvas4._pcfPlate===key;
        if(!current()){
          // A single one-shot wait when the new season/map is still being decoded.
          await new Promise(resolve=>{
            const stop=()=>{watch.disconnect();clearTimeout(timer);resolve()};
            const watch=new MutationObserver(stop),timer=setTimeout(stop,1600);
            watch.observe(host,{childList:true})
          })
        }
        if(!valid()||!current()||!townCanvas4.width||!townCanvas4.height)return null;
        // A cross-origin badge can invalidate a canvas. Fail before the file is written.
        try{townCanvas4.getContext('2d').getImageData(0,0,1,1)}catch(_){return null}
        return townCanvas4
      }
      async function drawScene(g,row,x,y,w,h,model=null,preview=false){
        const token=owner,screen=box,now=row?.pcCurrent;
        if(!screen||!row||row.prior||live())return false;
        const v=city.maps[row.map];if(!v)return false;
        const fromHome=!!now&&!preview;
        if(!preview&&now&&ownedItems(model||cfg).some(([,id])=>useSheet10(id))){
          if(!image10&&!await load10())return false;
          if(!box||screen!==box||token!==owner||live())return false
        }
        if(!preview&&now&&ownedItems(model||cfg).some(([,id])=>craftIndex9.has(id))){
          if(!craftImage9&&!await loadCraft9())return false;
          if(!box||screen!==box||token!==owner||live())return false
        }
        let picture=fromHome?await pcfPlate(row):preview&&now&&by('ptWorld')?.querySelector('canvas,img');
        if(fromHome&&!picture)return false;
        if(!picture||!(picture.width||picture.naturalWidth)){
          const img=new Image();img.src='/pt-'+v[1]+'.webp';
          try{await img.decode();picture=img;
            const overlay=['small','large'].includes(row.park)?new Image():null;
            if(overlay){overlay.src='/pt-'+row.park+'.webp';await overlay.decode()}
            if(overlay||row.cap>0&&row.avg!=null)picture=venue(img,overlay,row.park,row.cap>0&&row.avg!=null?Math.min(100,Math.round(row.avg*100/row.cap)):null);
          }catch(_){return false}
        }
        if(!box||screen!==box||token!==owner||live())return false;
        g.save();g.beginPath();g.rect(x,y,w,h);g.clip();g.imageSmoothingEnabled=false;
        const sw=picture.naturalWidth||picture.width,sh=picture.naturalHeight||picture.height,scale=Math.max(w/sw,h/sh);
        const [vx,vy,vw,vh]=preview?lens8(model):[0,0,900,563];
        const left=preview?vx:(sw-w/scale)/2,top=preview?vy:(sh-h/scale)*.56;
        g.save();
        if(fromHome){
          const filter=getComputedStyle(by('ptWorld')).filter;
          if(filter&&filter!=='none')g.filter=filter+(g.filter&&g.filter!=='none'?' '+g.filter:'')
        }
        g.drawImage(picture,left,top,preview?vw:w/scale,preview?vh:h/scale,x,y,w,h);
        g.restore();
        if(fromHome&&by('ptBadge')?.querySelector('img')){
          // Cover the badge at its actual gate, including the smaller red corridor shield.
          g.save();g.translate(x,y);g.scale(scale,scale);g.translate(-left,-top);
          if(red9()&&row.park==='small'){g.translate(251,337);g.scale(.625,.625)}
          else
            g.translate(row.park==='large'?320:300,row.park==='small'?360:row.park==='large'?349:347);
          g.transform(1,.044,0,1,0,0);g.fillStyle='#142c42';g.fillRect(-16,2,32,32);
          g.fillStyle=pcfThread(row);g.fillRect(-14,4,28,28);g.fillStyle='#142c42';g.fillRect(-12,6,24,24);
          g.font='bold 13px YgLatin,"Malgun Gothic", sans-serif';g.textAlign='center';g.textBaseline='middle';
          g.fillStyle='#fff3d0';g.fillText('FC',0,18);g.restore()
        }
        const style=model||(now?cfg:null);
        if(style?.sky==='night'){g.fillStyle='rgba(12,25,82,.42)';g.fillRect(x,y,w,h)}
        if(style?.sky==='day'){g.fillStyle='rgba(255,222,132,.13)';g.fillRect(x,y,w,h)}
        if(style)for(const [i,id] of ownedItems(style,preview&&(tab==='A'||tab==='M')&&!compare)){
          if(preview&&zoom8()&&+i!==slot)continue;
          const {tile,left:a,top:b}=tile8(id,i,row.park,style.sky,!preview,now);
          const sx=preview?w/vw:scale,sy=preview?h/vh:scale;
          g.drawImage(tile,x+(a-left)*sx,y+(b-top)*sy,tile.width*sx,tile.height*sy)
        }
        g.restore();return true
      }
      // Use one catalog for the workshop, preview, eligibility checks and the existing shop.
      const additions=[
        ['plinth','석조 받침',450,'▥','ground','구장 입구를 다듬은 빈 석재 받침이에요.'],
        ['bunting','구단 깃발 줄',0,'⚑','ground','두 가지 구단색 깃발을 번갈아 걸어요.'],
        ['mural','응원 벽화',1500,'▧','ground','구단색 블록으로 경기장 앞 벽을 채워요.'],
        ['arch','꽃 아치',1500,'❀','square','광장에 꽃길이 시작되는 아치를 세워요.'],
        ['bench','나무 벤치',0,'▤','street','산책길에 한숨 돌릴 자리를 만들어요.'],
        ['gaslamp','황동 가로등',450,'✦','lights','따뜻한 유리 등갓과 황동 기둥을 세워요.'],
        ['lantern','종이 등롱',150,'◉','lights','붉은 등롱 하나로 길모퉁이를 밝혀요.'],
        ['beacon','쌍등 가로등',1500,'✧','lights','두 개의 등불로 넓은 길목을 표시해요.'],
        ['awning','줄무늬 차양',450,'▥','street','작은 가게에 햇빛을 가릴 차양을 달아요.'],
        ['busstop','버스 정류장',1500,'▣','street','비를 피할 수 있는 동네 정류장을 놓아요.'],
        ['mailbox','빨간 우체통',150,'✉','street','엽서 한 장을 보내고 싶은 길목에 놓아요.'],
        ['clock','광장 시계탑',4900,'◷','square','작은 시계탑을 마을의 약속 장소로 삼아요.'],
        ['jet','물기둥 분수',1500,'♒','square','위로 솟은 물줄기를 한 장면에 담았어요.'],
        ['cascade','계단식 분수',7500,'≋','square','층층이 흐르는 물과 석재 수반으로 광장을 꾸며요.'],
        ['blossom','벚꽃나무',450,'❀','season','연분홍 꽃이 만개한 나무를 심어요.'],
        ['lime','여름 느티나무',0,'♣','season','짙은 잎이 무성한 그늘을 만들어요.'],
        ['maple','붉은 단풍나무',450,'♣','season','길가에 붉은 단풍을 더해요.'],
        ['fir','겨울 전나무',450,'▲','season','눈이 살짝 내려앉은 전나무를 심어요.'],
        ['snowman','목도리 눈사람',150,'☃','season','겨울 풍경에서만 눈사람이 나타나요.'],
        ['xmas','성탄 조명',1500,'★','lights','게임 날짜가 12월인 동안에만 켜져요.'],
        ['sparks','우승 불꽃 장식',4900,'✺','ground','이번 시즌에 확정된 우승을 기념하는 고정 장식이에요.'],
        ['fanwall','팬 낙서 벽',450,'▦','street','서포터의 색과 무늬를 벽에 남겨요.'],
        ['trophy','우승 기념 조형물',4900,'♜','ground','실제 우승 기록이 있는 구단만 전시할 수 있어요.'],
        ['pathlights','돌등 산책길',1500,'✦','lights','여러 개의 낮은 등으로 산책길을 따라 빛을 놓아요.'],
        ['pond','수련 연못',1500,'≋','square','돌과 수련 잎으로 작은 연못을 만들어요.'],
        ['stage','광장 음악당',9800,'♫','square','지붕과 작은 무대가 있는 광장의 야외 음악당이에요.'],
        ['carousel','축제 회전목마',4900,'🎠','square','줄무늬 천막 아래에 금빛 안장을 얹은 목마 두 마리가 서 있어요.'],
        ['taco','타코 트럭',1500,'🌮','street','민트색 트럭 옆면에 작은 타코 그림을 그렸어요.'],
        ['soda','소다 자판기',450,'🥤','street','빨간 자판기에 무지개색 병을 줄맞춰 채웠어요.'],
        ['vinyl','레코드 가게',1500,'🎵','street','커다란 검은 레코드 아래에서 형형색색의 음반을 골라 보세요.'],
        ['popcorn','팝콘 수레',450,'🍿','street','빨간 수레 가득 갓 튀긴 팝콘을 쌓았어요.'],
        ['kickball','축구공 풍선',0,'⚽','ground','둥실 뜬 축구공에 구단색 리본을 묶었어요.'],
        ['jerseys','유니폼 노점',1500,'👕','ground','두 가지 구단색으로 맞춘 기념 유니폼을 걸어 둬요.'],
        ['drum','응원 북',150,'🥁','ground','응원석 앞에 구단색 큰북과 한 쌍의 북채를 놓아요.'],
        ['arcade','네온 오락기',1500,'🕹','lights','보랏빛 오락기 화면 속 작은 우주선을 찾아보세요.'],
        ['reef','바다 수족관',4900,'🐠','lights','환한 물빛 속에 흰동가리와 분홍 산호를 담았어요.'],
        ['pumpkin','호박 바구니',150,'🎃','season','바구니에서 삐죽 나온 덩굴과 주황빛 호박을 놓아요.'],
        ['mill','튤립 풍차',1500,'🌷','season','벼랑 끝 풍차 아래 빨강과 노랑 튤립이 피었어요.'],
        // gfx8 · 골목 상점. Each themed set below is a single composition, using one slot and one receipt.
        ['pup','목도리 강아지',0,'🐶','market8','구단색 목도리를 두른 강아지가 물그릇 옆에서 기다려요.'],
        ['phone','공중전화',150,'☎','market8','새빨간 전화 부스의 유리창 너머로 수화기가 보여요.'],
        ['bike','꽃 자전거',450,'🚲','market8','민트빛 자전거의 앞바구니를 들꽃으로 가득 채웠어요.'],
        ['honey','꿀벌통',450,'🐝','market8','노란 벌통과 들꽃 사이로 작은 꿀벌이 모여들어요.'],
        ['baguette','화덕 빵집',1500,'🥖','market8','벽돌 화덕에 빵을 굽고 갓 나온 바게트를 앞에 세웠어요.'],
        ['tailor','재봉 공방',1500,'🧵','market8','커다란 구단색 실타래 아래로 금빛 재봉틀이 보여요.'],
        ['florist','꽃 수레',1500,'💐','market8','분홍색 수레 위에 꽃다발을 세 줄로 나란히 실었어요.'],
        ['glasshouse','유리 온실',4900,'🌿','market8','천창 아래 키 큰 야자수와 작은 화분을 함께 키워요.'],
        ['bookshop','이층 서점',4900,'📚','market8','지붕 위에 펼친 책과 서가를 오르는 사다리를 찾아보세요.'],
        ['cinema','별빛 극장',7500,'🎬','market8','별 모양 전구 아래 양쪽 매표소에 노란 불이 들어와요.'],
        // gfx8 · 테마 세트. Dates follow game data even when a custom backdrop is selected.
        ['picnic','소풍 세트',450,'🧺','fair8','체크 돗자리와 소풍 바구니, 포도 주스를 한 자리에 놓아요.'],
        ['kickoff','경기일 세트',1500,'⚽','fair8','미니 골대와 축구공, 훈련용 고깔 두 개가 한 세트예요.'],
        ['springfair','새봄 세트',1500,'🪁','fair8','3~5월에 토끼와 꽃밭, 긴 꼬리가 달린 연을 함께 놓아요.'],
        ['summerfair','해변 세트',1500,'⛱','fair8','6~8월에 파라솔 아래 선베드와 비치볼을 놓아요.'],
        ['harvest','수확 세트',1500,'🍎','fair8','9~11월에 빨간 사과 상자와 저울, 건초 더미를 놓아요.'],
        ['sleigh','눈썰매 세트',1500,'🛷','fair8','12~2월에 눈 덮인 썰매와 선물 상자, 겨울 등불을 놓아요.'],
        ['firstteam','데뷔 세트',1500,'👟','fair8','유스의 1군 데뷔를 한 쌍의 축구화와 기념 공으로 축하해요.'],
        ['nightfair','야시장 세트',4900,'🍢','fair8','꼬치 포장마차와 붉은 등, 작은 의자를 한 자리에 놓아요.'],
        ['rise','승격 세트',4900,'🎈','fair8','승격을 기념해 구단색 열기구와 모래주머니, 피크닉 짐을 놓아요.'],
        ['bind127','제본사의 작업대',1500,'📚','fair8','황동 압착기와 색실 세 타래, 책갈피를 놓아요.'],
        ['fax127','야근 책상',450,'📠','fair8','감열 팩스에서 길게 말린 무지 전표 옆에 잉크 패드가 있어요.'],
        ['chalk127','첫 줄 긋기',450,'⚪','fair8','흰 선을 긋는 수레에 분필통과 돌돌 만 잔디를 실어요.'],
        ['punch127','입장 도장',150,'🎟','fair8','손잡이 펀치 아래 잉크 롤러와 종이 조각 통을 놓아요.'],
        ['luggage127','짐표 수집가',450,'🧳','fair8','접이식 손수레에 오색 짐표가 달린 등나무 바구니를 실어요.'],
        ['stove127','난롯가 찻물',1500,'🫖','fair8','주철 난로 위 구리 주전자 옆에서 벙어리장갑이 마르고 있어요.'],
        ['chime127','바람 소리',150,'🐚','fair8','대나무 풍경과 조개 모빌 아래 나무 샌들을 벗어 둬요.'],
        ['radio127','골목 중계석',450,'📻','fair8','휴대 라디오 옆에 헤드폰과 줄 달린 마이크가 있어요.'],
        ['badge127','이름표 공방',150,'🏷','fair8','글자 도장 옆 나무 정리함에 무지 명찰을 넣어 둬요.'],
        ['champions','우승 세트',9800,'👑','fair8','우승을 기리는 금빛 왕관과 월계수 두 그루를 함께 세워요.'],
        // gfx8 · stadium anchors are independent of the ten village locations.
        ['pennant8','삼각 깃발',0,'⚑','stadium','구단 두 색을 교차해서 짠 깃발을 지붕 끝에 달아요.'],
        ['corner8','코너 깃발',450,'⚐','stadium','잔디 모서리에 작은 구단색 깃발 한 쌍을 세워요.'],
        ['mast8','문장 깃발',1500,'⚑','stadium','지붕에 구단 문장을 걸어요. 그림이 없으면 구단 이름 첫 글자를 새겨요.'],
        ['scarf8','응원 현수막',1500,'▧','stadium','응원석 난간을 따라 구단색 술 장식이 달린 긴 천을 걸어요.'],
        ['seat8','좌석 문자',4900,'▤','stadium','두 가지 색으로 응원석에 FC 글자를 새겨요.'],
        ['portal8','문장 아치',7500,'♜','stadium','정문 양옆에 금색 장식을 두르고 가운데에 구단 문장을 걸어요.'],
        // home9 · pt-crafts9.webp, left to right. All use the ordinary ptdeco ledger.
        ['boots9','축구화 수선대',150,'🥾','market8','나무 발틀 옆에 구두솔과 작은 스터드 통을 놓아요.',6,28],
        ['darkroom9','경기 사진 암실',1500,'📷','market8','암막 뒤로 인화액 쟁반과 흑백 사진 세 장이 보여요.',5,32],
        ['locker9','원정 보관함',450,'🗝','market8','파란 철제 사물함에 황동 열쇠와 접은 우산을 걸어요.',4,30],
        ['wash9','세탁실 창가',450,'🧺','market8','둥근 세탁기 문 옆에 흰 수건과 빨래 바구니를 놓아요.',2,33],
        ['darts9','펍 뒷마당',1500,'🎯','square','낮은 담에 다트판과 작은 분필판을 나란히 걸어요.',3,40],
        ['timber9','구장 목공소',1500,'🪚','market8','판재 두 장과 대패 아래로 대팻밥이 말려 있어요.',7,38],
        ['referee9','라인 심판 도구함',150,'🚩','market8','접은 체크 깃발과 시계 케이스를 나무 상자에 담아요.',1,31],
        // gfx7 · 별빛 탐험대 / all items use the existing ptdeco slots.
        ['dome','별빛 천문대',4900,'🌌','square','둥근 지붕 사이로 은빛 망원경이 밤하늘을 향해요.'],
        ['sphere','황금 천구의',1500,'🌐','square','푸른 구슬 둘레에 황금빛 고리 세 개를 엇걸었어요.'],
        ['cosmo','꼬마 우주인',1500,'🧑‍🚀','square','노란 장갑을 낀 우주인이 손을 들어 인사해요.'],
        ['rover','달 탐사차',1500,'🤖','street','울퉁불퉁한 달 표면도 거뜬한 작은 탐사차예요.'],
        ['scope','별 망원경',150,'🔭','street','세 발 받침 위에 파란 망원경을 올려놓았어요.'],
        ['dish','전파 안테나',450,'📡','street','은빛 접시를 하늘로 기울여 먼 별의 신호를 기다려요.'],
        ['saturn','고리 행성',450,'🪐','lights','보랏빛 행성을 빙 둘러싼 금빛 고리를 밝혀요.'],
        ['saucer','비행접시',1500,'🛸','lights','초록 외계인이 탄 비행접시 아래로 민트빛이 퍼져요.'],
        ['dipper','북두칠성',450,'✨','lights','일곱 개의 별을 이은 밤하늘을 유리판에 새겼어요.'],
        ['luna','초승달',150,'🌙','lights','금빛 초승달에 작은 별 두 개를 매달았어요.'],
        ['starcat','별잠 고양이',0,'🐈','season','별무늬 방석에 웅크린 고양이가 여름밤의 꿈을 꿔요.'],
        ['rocket','구단색 로켓',450,'🚀','ground','로켓 모형에 구단색 날개와 둥근 창을 달았어요.']
      ].map(([id,name,price,icon,group,detail,spot9,max9])=>({id,name,price,icon,group,detail,spot9,max9}));
      const craftIndex9=new Map(additions.filter(o=>o.spot9!=null).map((o,n)=>[o.id,n]));
      // Keep crafts9 at seven cells. These are ordinary, unrestricted ptdeco items.
      const collection10=[
        ['display10','이적시장 진열장',1500,'🗂','ground','유리문 안에 스카우트의 서류와 색색의 집게를 모아 뒀어요.',6],
        ['stone10','시즌 기념석',4900,'🪨','ground','구단의 시즌 최종 순위가 확인되면 기념석에 그 시즌을 새겨요.',0],
        ['turn10','관중 개찰구',1500,'🎫','ground','줄무늬 지붕 아래 황동 회전봉이 달린 출입구를 세워요.',1],
        ['rail10','원정 기차 행선판',450,'🚂','street','다음 원정 상대가 정해지면 행선판에 이름이 올라와요.',4],
        ['puddle10','비 웅덩이',150,'💧','season','비가 오면 지붕과 하늘이 비치고, 비가 그치면 마른 자국만 남아요.',2],
        ['mower10','잔디 깎는 기계',450,'🌱','ground','운동장 가장자리에 붉은 엔진이 달린 잔디 깎는 기계를 세워요.',6],
        ['medic10','의무실 들것',450,'🩹','ground','접이식 들것 위에 청록색 구급 가방을 올려 둬요.',1],
        ['umbrella10','우산 대여대',450,'☂','season','나무궤에 손잡이가 둥근 장우산을 색깔별로 꽂아 둬요.',5],
        ['barrel10','빗물 저장통',150,'🪣','season','짧은 홈통 아래에 황동 꼭지가 달린 나무통을 받쳐 둬요.',2],
        ['nest10','참새 둥지집',150,'🐦','season','붉은 지붕의 새집 앞에 작은 참새가 앉아 있어요.',3],
        ['chestnut10','군밤 화로',1500,'🌰','market8','벽돌 화로에 밤을 볶아 종이 봉투에 담아 둬요.',7],
        ['gram10','황동 축음기',1500,'🎶','market8','손잡이가 달린 나무 상자 위로 황동 나팔이 활짝 피었어요.',5],
        ['kilns10','도예가의 물레',1500,'🏺','market8','물레 옆에 유약을 입힌 항아리 세 점을 늘어놨어요.',6],
        ['bridge10','개울 돌다리',4900,'🌉','square','얕은 개울에 돌다리를 놓고 붉은 난간을 둘렀어요.',3],
        ['tower10','철길 급수탑',9800,'🚂','square','증기 기관차에 물을 대던 급수탑에 황동 사다리를 달았어요.',0],
        ['milk10','우유 배달 세트',450,'🥛','fair8','청록색 배달 수레에 유리병을 싣고 우유통도 함께 놓아요.',7],
        ['crossing10','건널목 차단기 세트',4900,'🚧','fair8','줄무늬 차단기와 두 눈처럼 생긴 철도 경고등을 세워요.',3]
      ].map(([id,name,price,icon,group,detail,spot9])=>({id,name,price,icon,group,detail,spot9}));
      additions.push(...collection10);
      additions.push(...[
        ['chess11','광장 체스판',1500,'♟','square','돌 탁자 위에 말 두 개가 남았어요. 마주 앉을 의자도 놓았어요.',0],
        ['scraper11','축구화 흙털이',150,'♒','ground','황동 가로대와 야자 매트에 축구화 밑창의 흙을 털어요.',1],
        ['reel11','정원 호스 릴',450,'◎','street','돌돌 감은 호스 끝의 짧은 황동 노즐이 화단을 향해요.',2],
        ['hedgehog11','고슴도치 쉼터',1500,'🦔','square','버들가지 굴 그늘에 고슴도치 한 마리가 웅크리고 있어요.',3],
        ['pump11','축구공 펌프',450,'⚽','street','작은 압력계가 달린 발펌프 곁에 공 한 개를 두었어요.',4]
      ].map(([id,name,price,icon,group,detail,spot9])=>({id,name,price,icon,group,detail,spot9})));
      const groups={square:'광장',street:'거리',ground:'구장 앞',lights:'조명',season:'계절',market8:'골목 상점',fair8:'테마 세트',stadium:'구장 꾸미기',finish:'엽서 마감',knit:'목도리 끝단'};
      const locations={stadium:[10,11,12,13,14],market8:[1,2,4,5,6,7],fair8:[0,3,7,9],square:[0,3,7,9],street:[1,2,4,5,6,7],ground:[0,1,6,9],lights:[0,1,2,3,4,5,6,7,8,9],season:[0,2,3,4,5,7,8,9]};
      const fairLocks8={springfair:'게임 날짜 3~5월',summerfair:'게임 날짜 6~8월',harvest:'게임 날짜 9~11월',sleigh:'게임 날짜 12~2월',
        firstteam:'유스 1군 데뷔 필요',rise:'구단 승격 기록 필요',champions:'구단 우승 기록 필요'};
      const awardNames={snowman:'겨울 풍경 전용',xmas:'게임 날짜 12월 전용',sparks:'이번 시즌 우승 필요',trophy:'구단 우승 기록 필요'};
      // season127 · availability is based on the current save, never the shop preview.
      const fair127={
        bind127:['01','결산 완료 후'],fax127:['02','마감 당일'],chalk127:['03','프리시즌'],
        punch127:['04','리그 개막'],luggage127:['05','마감 주간'],stove127:['05','마감 주간'],
        chime127:['06','시즌 휴식기'],radio127:['07','리그 막판'],badge127:['08','유스 입단 직전']
      };
      const limited127=id=>Object.hasOwn(fair127,id);
      const stored127=id=>limited127(id)&&!!restriction(id)&&Object.values(cfg.slots).includes(id);
      function occupied127(item){
        const prior=cfg.slots[slot];
        if(item.cat!=='ptdeco'||!prior||prior===item.id||!limited127(item.id)&&!limited127(prior))return '';
        return (stored127(prior)?'보관 중인 자리예요. ':'이미 장식이 있어요. ')+'빈 자리를 골라 주세요.'
      }
      function sale127(item){
        if(!limited127(item.id))return '';
        const now=S.data;
        if(live())return '경기 중에는 살 수 없어요. 경기가 끝나면 다시 눌러 주세요.';
        if(!active||!root||html.dataset.uiskin!=='pixel-town'||visibleMode!=='map'||!box?.open||tab!=='M'||miniItem()!==item||
           locked||!key||!now||!now.career||!now.club||!now.season||now.archive||!d||d.archive||
           scope(now)!==owner||now.gameDate!==d.gameDate||now.season!==d.season||S.noClub||S.offline||S.fails)
          return '현재 구단의 마을 상점에서만 살 수 있어요.';
        try{
          if(localStorage.getItem(key)!==raw||Y.careerKey(now,'ptCoin1')!==key)return '배치가 바뀌었어요. 상점을 다시 열어 주세요.'
        }catch(_){return '저장 상태를 확인해 주세요.'}
        return world.coinCheck127()||restriction(item.id)||(!validSlots(item).includes(slot)?'열린 자리를 골라 주세요.':occupied127(item))
      }
      function reason127(item,own){
        return restriction(item.id)||occupied127(item)||craftBlock9(item)||(!own?sale127(item):'')
      }
      function saleStamp127(){
        const x=S.data;
        return x&&JSON.stringify([scope(x),x.gameDate,x.season,x.phase,slot])
      }
      function restriction(id){
        if(limited127(id)){
          const [mode,name]=fair127[id],x=S.data;
          return d&&x&&!d.archive&&!x.archive&&scope(x)===owner&&d.gameDate===x.gameDate&&d.season===x.season&&
            season127.available(x,mode)?'':name+' 한정'
        }
        if(Object.hasOwn(fairLocks8,id))return world.fairReady8(d,id)&&
          (S.data===d||S.data&&scope(S.data)===owner&&world.fairReady8(S.data,id))?'':fairLocks8[id];
        if(!Object.hasOwn(awardNames,id))return '';
        const wins=city.value?.wins||[],s=String(d?.season||'');
        const pass=id==='snowman'?world.weather13()?.s==='winter':
          id==='xmas'?/^\d{4}-12-\d{2}/.test(String(d?.gameDate||'')):
          id==='sparks'?s&&wins.some(w=>String(w.season)===s):wins.length>0;
        return pass?'':awardNames[id]
      }
      function validSlots(item){return item?.group==='stadium'?mounts8[item.id]||[]:(locations[item?.group]||[]).filter(n=>n<limit())}
      const deco=id=>coinIndex.get('ptdeco:'+id);
      // Retain the user's explicit choice across goods within this dialog only.
      let manual11=-1,swap11=null;
      const pending11=item=>swap11?.item===item&&swap11.slot===slot&&swap11.prior===cfg.slots[slot]&&swap11.tab===tab;
      function place11(item){
        const prior=cfg.slots[slot];
        if(!prior||prior===item.id||pending11(item)){swap11=null;return true}
        swap11={item,slot,prior,tab};repaint();
        message(slots[slot][0]+'의 '+deco(prior).name+' 대신 '+item.name+' 장식을 놓을까요? 기존 장식은 보유함에 남아요.');
        return false
      }
      function selectSpot(item){
        if(item?.cat!=='ptdeco')return;
        const ok=validSlots(item),used=ok.find(n=>cfg.slots[n]===item.id);
        if(ok.includes(manual11))slot=manual11;
        else if(used!=null)slot=used;
        else if(item.spot9!=null&&ok.includes(item.spot9)&&!cfg.slots[item.spot9])slot=item.spot9;
        else slot=ok.find(n=>!cfg.slots[n])??ok[0]??0;
        pick=item.id
      }
      const byGroup=(g,only=false)=>coinGoods.filter(o=>o.group===g&&(!only||owns(o.cat,o.id)));
      function priceLabel(item){
        const amount=priceFor(item.cat,item.id);
        return !item.price?'무료':owns(item.cat,item.id)?(stored127(item.id)?'보관 중':'보유'):amount===null?'가격 확인 중':fmt(amount)+' Y'
      }

  // Only catalog data is local. The existing shop owns the balance, paid receipts and refunds.
  const coinGoods=[
    ['ptdeco','base','기본 화단',0,'🌼','season'],
    ['ptdeco','bed','계절 화단',150,'🌷','season'],
    ['ptdeco','sign','구단색 간판',450,'🪧','ground'],
    ['ptdeco','fountain','돌 분수',1500,'⛲','square'],
    ['ptdeco','lights','등불 줄',1500,'🏮','lights'],
    ['ptdeco','wheel','관람차',4900,'🎡','square'],
    ['ptknit','base','기본 실',0,'🧶','knit'],
    ['ptknit','fringe','술 장식',150,'🧣','knit'],
    ['ptknit','double','두 겹 테두리',450,'🧵','knit'],
    ['pfin','base','기본 용지',0,'📸','finish'],
    ['pfin','matte','매트 인쇄',150,'📄','finish'],
    ['pfin','news','신문 1면',450,'📰','finish'],
    ['pfin','prog','매치데이 프로그램',1500,'📖','finish'],
    ['pfin','holo','홀로 포일 테두리',4900,'🌈','finish']
  ].map(([cat,id,name,price,icon,group])=>({cat,id,name,price,icon,group}))
   .concat(additions.map(o=>({...o,cat:'ptdeco'})));
  const coinIndex=new Map(coinGoods.map(o=>[o.cat+':'+o.id,o]));
  let coinAdding=false,coinPaying=false;
  function coinCat(x,cat){return x?.cat?.(cat)||x?.SHOP?.find(g=>g.cat===cat)}
  function registerGoods(){
    const shop=Y.shop,x=shop?.__x,per=x?.CUR?.per;
    if(coinAdding||!Array.isArray(x?.SHOP)||x.ov||!Number.isSafeInteger(per)||per<=0)return false;
    coinAdding=true;
    try{
      let changed=false;
      for(const cat of ['ptdeco','ptknit','pfin']){
        const list=coinGoods.filter(o=>o.cat===cat),base=list[0];
        let g=coinCat(x,cat);
        if(!g){
          // mod-shop10 lazy-loads on first shop open and also checks X.cat before registration.
          // Match its pfin identifiers and prices exactly, never replace a loaded category.
          g=cat==='pfin'?{cat,name:'📸 포스터 마감',
             note:'영입 · 작별 포스터의 종이와 마감 · 좋은 영입이든 아쉬운 영입이든 모양은 같아요',
             items:list.map(o=>[o.id,o.id==='base'?'기본':o.name,o.price*per,o.icon])}:
            {cat,name:cat==='ptdeco'?'⛲ 마을 꾸미기':'🧶 관중 직조소',multi:true,
             note:'구매한 장식은 픽셀 타운에서 자유롭게 바꿀 수 있어요.',
             items:[['base',base.name,0,base.icon]]};
          x.SHOP.push(g);changed=true
        }
        // Never offer the built-in free pieces as purchasable/refundable goods.
        // add() applies a floor + rounding. Normalize only rows inserted by this call.
        if(cat!=='pfin'){
          if(cat==='ptdeco'){
            const offers=list.filter(o=>limited127(o.id)&&!g.items.some(row=>row[0]===o.id))
              .map(o=>[o.id,o.name,o.price,o.icon,'pt127:'+o.id]);
            if(offers.length){
              if(typeof shop.addReq==='function')shop.addReq(cat,offers);
              else for(const [id,name,price,icon,req] of offers)g.items.push([id,name,price*per,icon,req]);
              changed=true
            }
          }
          const fresh=list.filter(o=>o.price>0&&!limited127(o.id)&&!g.items.some(row=>row[0]===o.id));
          if(fresh.length&&typeof shop.add==='function'){
            try{
              shop.add(cat,fresh.map(o=>{
                const v=o.price*per;
                return [o.id,o.name,(v<=11250000?v/.45:25000000+(v-11250000)/.08)/100,o.icon];
              }));
            }finally{
              for(const o of fresh){
                const row=g.items.find(r=>r[0]===o.id);
                if(row&&row[2]!==o.price*per){row[2]=o.price*per;changed=true}
              }
            }
          }
        }
        const group=shop.__x3?.grp?.find(t=>t[0]==='col')?.[2];
        if(Array.isArray(group)&&!group.includes(cat)){
          const idx=group.indexOf('cpack');
          if(cat==='pfin'&&idx>=0)group.splice(idx+1,0,cat);else group.push(cat)
        }
      }
      if(changed&&x.isOpen?.())x.draw?.();
      return true
    }catch(_){return false}finally{coinAdding=false}
  }
  function shopReady(cat='ptdeco'){
    // shOwn('base') returns false before the career's shop is ready.
    try{return !!Y.shop?.owns?.(cat,'base')}catch(_){return false}
  }
  function owns(cat,id){
    const item=coinIndex.get(cat+':'+id);
    if(!item)return false;
    if(item.price===0)return true;
    try{return !!Y.shop?.owns?.(cat,id)}catch(_){return false}
  }
  function balance(){
    try{const n=Y.shop?.wallet?.();return Number.isFinite(n)&&n>=0?n:null}catch(_){return null}
  }
  function priceFor(cat,id){
    const item=coinIndex.get(cat+':'+id);
    if(!item)return null;
    if(item.price===0)return 0;
    try{
      const x=Y.shop?.__x,per=x?.CUR?.per,row=coinCat(x,cat)?.items?.find(r=>r[0]===id);
      if(!row||!Number.isSafeInteger(per)||per<1)return null;
      const raw=typeof x.price==='function'?x.price(cat,id):row[2];
      return Number.isSafeInteger(raw)&&raw>0&&raw%per===0?raw/per:null
    }catch(_){return null}
  }
  function charge(cat,id,expected,checkout){
    const deny=tip=>({ok:false,tip}),item=coinIndex.get(cat+':'+id);
    if(!item)return deny('상품을 확인할 수 없어요.');
    if(previewOnly9()||S.data?.archive||d?.archive)return deny('미리 보기에서는 구매할 수 없어요.');
    if(coinPaying)return deny('구매를 확인하고 있어요.');
    if(item.price===0)return deny('무료로 사용할 수 있어요.');
    coinPaying=true;
    try{
      const shop=Y.shop,x=shop?.__x;
      if(!x||x.ov||Y.state?.data?.archive||Y.matchOn?.())return deny(Y.matchOn?.()?'경기 중에는 살 수 없어요. 경기가 끝나면 다시 눌러 주세요.':'지금은 구매할 수 없어요.');
      if(x.ensure?.()===false||!registerGoods()||!shopReady(cat))return deny('상점이 준비되면 다시 시도해 주세요.');
      if(owns(cat,id))return deny('이미 보유한 상품이에요.');
      const amount=priceFor(cat,id),have=balance();
      if(amount===null||have===null)return deny('현재 가격과 잔액을 확인할 수 없어요.');
      if(amount!==expected)return deny('가격이 바뀌었어요. 금액을 다시 확인해 주세요.');
      if(have<amount)return deny(amount.toLocaleString('ko-KR')+'Y · '+(amount-have).toLocaleString('ko-KR')+'Y 부족해요.');
      // Exactly one synchronous call. No fallback retry if a payment branch fails.
      // Fable 13 S-1: only the public, category-limited Y.shop.buy (pt-buy-v1).
      if(typeof shop.buy!=='function')return deny('마을 상점 구매 연결이 필요해요. 무료·보유 상품을 이용해 주세요.');
      if(owns(cat,id))return deny('이미 보유한 상품이에요.');
      if(cat==='ptdeco'&&Object.hasOwn(fairLocks8,id)&&!world.fairReady8(Y.state?.data,id))return deny(fairLocks8[id]);
      let result,row;
      if(cat==='ptdeco'&&limited127(id)){
        row=coinCat(x,cat)?.items?.find(r=>r[0]===id);
        const why=sale127(item);
        if(why||checkout!==saleStamp127()||row?.[4]!=='pt127:'+id)return deny(why||'한정 상품 등록을 확인해 주세요.');
        // The shared shelf checks the same requirement synchronously. Never leave permission open.
        row.allow127=()=>coinPaying&&miniBusy&&checkout===saleStamp127()&&!sale127(item);
      }
      try{result=shop.buy(cat,id)}finally{if(row)delete row.allow127}
      if(result===false||!owns(cat,id))return deny('구매가 확인되지 않았어요. 잔액과 보유 목록을 확인해 주세요.');
      try{x.apply?.();if(x.isOpen?.())x.draw?.()}catch(_){}
      return {ok:true,tip:item.name+' 구매 완료 · 보유 목록에 담았어요.'}
    }catch(_){return deny('상점 내역을 다시 확인해 주세요.')}finally{coinPaying=false}
  }
      // H · Never copy the current club, map, decorations or level into an older season.
let hPlay=null,hTimer=0,hCut=50;
function historyActive(){return !!hTimer}
function historyStop(reset=true){
 clearTimeout(hTimer);hTimer=0;
 if(reset){hPlay=null;hCut=50}
 else if(hPlay)hPlay.paused=true;
}
function hRows(){
 const rows=years().filter(x=>typeof x?.season==='string'&&x.season.trim()&&x.season.length<=64);
 const seen=new Set(),dup=new Set();
 for(const r of rows){if(seen.has(r.season))dup.add(r.season);seen.add(r.season)}
 return rows.filter(r=>!dup.has(r.season)).slice(-50)
}
function hPair(rows){
 const indices=(Array.isArray(cfg.pair)?cfg.pair:[]).slice(0,2).map(s=>rows.findIndex(x=>x.season===s));
 if(indices.length===2&&indices[0]>=0&&indices[1]>indices[0])return indices;
 const last=rows.length-1;
 const earlier=rows.slice(0,last).map(r=>!r.prior&&!!r.map).lastIndexOf(true);
 return [earlier>=0?earlier:Math.max(last-1,0),last]
}
function hSequence(rows,a,b){
 const ids=rows.slice(a,b+1).filter(r=>!r.prior&&r.map).map(r=>r.season);
 return ids.length<=6?ids:Array.from({length:6},(_,i)=>ids[Math.round(i*(ids.length-1)/5)])
}
function hQueue(){
 const p=hPlay;
 hTimer=setTimeout(()=>{
  if(p!==hPlay)return;
  hTimer=0;
  if(!box?.querySelector('.pch-view')){historyStop();return}
  if(!allowPlay(true)||performance.now()>=p.until){historyStop(false);repaint();return}
  if(p.index+1<p.ids.length){p.index++;hQueue()}
  repaint()
 },Math.max(1,Math.min(2000,p.until-performance.now())))
}
function hStat(a,b){
 const fields=[['avg','평균 관중','명'],['cap','수용 인원','석'],['train','훈련장','단계'],['kids','아카데미','단계'],['trophies','누적 우승','회']];
 const valid=(r,k)=>Number.isSafeInteger(r[k])&&r[k]>=0&&(k!=='cap'||r[k]>0);
 const same=a===b;
 const [k,name,unit]=fields.find(([k])=>valid(a,k)&&valid(b,k)&&a[k]!==b[k])||
  fields.find(([k])=>valid(a,k)&&valid(b,k))||fields.find(([k])=>valid(a,k)||valid(b,k))||fields[0];
 const both=valid(a,k)&&valid(b,k),diff=both?b[k]-a[k]:null;
 const top=Math.max(1,valid(a,k)?a[k]:0,valid(b,k)?b[k]:0);
 const detail=r=>'<div class="pch-line"><span>'+esc(r.season)+'</span><i>'+
  (valid(r,k)?'<i style="width:'+(r[k]/top*100)+'%"></i>':'')+'</i><b>'+(valid(r,k)?fmt(r[k])+unit:'미확인')+'</b></div>';
 const title=same?'첫 시즌의 기록':!both?'비교할 수치가 부족해요':diff===0?name+' 변동 없음':name+' '+fmt(Math.abs(diff))+unit+(diff>0?' 증가':' 감소');
 const hint=same?'다음 시즌이 기록되면 나란히 비교할 수 있어요.':
  !both?'두 시즌에서 모두 확인한 수치만 비교해요.':
  !b.prior&&k==='avg'&&b.avg<20000&&b.lv>=1&&b.lv<=4?'평균 관중 2만 명까지 '+fmt(20000-b.avg)+'명이 남았어요.':
  '두 시즌을 같은 시간대의 기본 풍경으로 비교해요.';
 return '<div class="pch-stat"><div><strong>'+name+'</strong>'+detail(a)+(same?'':detail(b))+'</div>'+
  '<div><strong>'+title+'</strong><span>'+hint+'</span></div></div>'
}
function historyView(){
 const rows=hRows();
 if(!rows.length){historyStop();return '<div class="pch-empty"><strong>아직 기록된 풍경이 없어요.</strong><span>시즌과 게임 날짜가 확인되면 첫 풍경을 남겨요.</span></div>'}
 const [a,b]=hPair(rows),l=rows[a],r=rows[b],ids=hSequence(rows,a,b);
 let item=hPlay&&rows.find(x=>x.season===hPlay.ids[hPlay.index]);
 if(hPlay&&(!item||item.prior||!item.map)){historyStop();item=null}
 const dual=!item&&a!==b&&!l.prior&&!r.prior&&l.map&&r.map,one=item||(!r.prior&&r.map?r:l);
 const picture=(x,cls='')=>'<div class="pch-art '+cls+'">'+panorama(x)+'</div>';
 const tag=x=>x.prior?'기록만':x.complete?'시즌 결산':'중간 집계';
 const pick=(side,idx)=>'<label class="pch-pick"><select aria-label="'+(side?'끝':'시작')+' 시즌" data-hside="'+side+'">'+
  rows.map((x,i)=>'<option value="'+i+'"'+(idx===i?' selected':'')+(a!==b&&(side?i<=a:i>=b)?' disabled':'')+'>'+esc(x.season)+'</option>').join('')+
  '</select><span>'+tag(rows[idx])+'</span></label>';
 const poster=one&&!one.prior&&one.map;
 const pic=dual?picture(r)+picture(l,'pch-left')+'<span class="pch-handle" aria-hidden="true"></span>'+
  '<input type="range" class="pch-split" min="0" max="100" value="'+hCut+'" aria-label="이전 풍경이 차지하는 비율">':
  poster?picture(one):'<div class="pch-empty"><strong>이 시점에는 풍경 기록이 없어요.</strong><span>확인된 시즌 수치만 보여 드려요.</span></div>';
 const picks=item?'<span class="pch-now">'+esc(item.season)+'　·　'+tag(item)+'　　'+(hPlay.index+1)+' / '+hPlay.ids.length+'</span>':pick(0,a)+(a===b?'':pick(1,b));
 const canPlay=ids.length>1;
 const playText=historyActive()?'Ⅱ  일시 정지':hPlay?.paused&&hPlay.index+1<hPlay.ids.length?'▶  이어 보기':'▶  '+ids.length+'장 재생';
 return '<section class="pch-view"><div class="pch-scene" style="--pcx:'+hCut+'%">'+pic+'<div class="pch-head">'+picks+'</div>'+
  (poster?'<span class="pch-note">'+(dual?'선을 좌우로 움직여 비교하세요':esc(one.season)+'  ·  '+tag(one))+'</span>':'')+'</div>'+
  hStat(l,r)+'<div class="pch-controls">'+(canPlay?bt('h-play',playText,'primary'):'')+
  (hSequenceAll(rows).length>1?bt('h-prev','◀ 이전 시즌')+bt('h-next','다음 시즌 ▶'):'')+(rows.length>1?bt('h-pair',item?'비교로 돌아가기':'처음과 최근'):'')+
  '<span>기본 풍경  ·  장식 숨김</span>'+(poster?bt('h-card',dual?'오른쪽 시즌 엽서':'엽서로 남기기','on'):'')+'</div></section>'
}
function historyInput(e){
 if(!e.target?.matches('.pch-split'))return false;
 hCut=Math.max(0,Math.min(100,Number(e.target.value)||0));
 e.target.closest('.pch-scene')?.style.setProperty('--pcx',hCut+'%');return true
}
function historyChange(e){
 if(historyInput(e))return true;
 if(!e.target?.matches('select[data-hside]'))return false;
 const rows=hRows(),ids=hPair(rows),side=Number(e.target.dataset.hside);
 if(side!==0&&side!==1)return true;
 ids[side]=Number(e.target.value);
 if(rows[ids[0]]&&rows[ids[1]]&&ids[0]<ids[1]){
  historyStop();cfg.pair=ids.map(i=>rows[i].season);commit();repaint()
 }
 return true
}
function historyAction(action){
 if(!action.startsWith('h-'))return false;
 const rows=hRows();if(!rows.length)return true;
 const [a,b]=hPair(rows),ids=hSequence(rows,a,b),all=hSequenceAll(rows);
 const shown=hPlay?.ids[hPlay.index]||(!rows[b].prior&&rows[b].map?rows[b].season:rows[a].season);
 if(action==='h-card'){
  const row=rows.find(r=>r.season===shown);
  if(row&&!row.prior&&row.map){historyStop();toPostcard(row)}
  return true
 }
 if(action==='h-play'){
  if(historyActive()){historyStop(false);repaint();return true}
  if(ids.length<2)return true;
  if(!allowPlay()){message('재생이 꺼져 있어요. 이전·다음 시즌으로 직접 넘겨 보세요.');return true}
  const idx=hPlay?.paused?ids.indexOf(shown):-1;
  const now=performance.now();
  hPlay={ids,index:idx>=0&&idx<ids.length-1?idx:0,until:hPlay?.paused&&hPlay.until>now?hPlay.until:now+14500};
  hQueue()
 }else if(action==='h-pair'){
  const reset=!hPlay;historyStop();
  if(reset&&rows.length>1){cfg.pair=[rows[0].season,rows.at(-1).season];commit()}
 }else if(action==='h-next'||action==='h-prev'){
  if(!all.length){message('저장된 풍경이 없어 수치로만 비교할 수 있어요.');return true}
  historyStop();
  const i=all.indexOf(shown);
  hPlay={ids:all,index:(i+(action==='h-next'?1:-1)+all.length)%all.length}
 }else return false;
 repaint();return true
}
function hSequenceAll(rows){return rows.filter(r=>!r.prior&&r.map).map(r=>r.season)}


        // The studio stores style choices only. A preview never grants ownership.
  let pcfTry='',pcfBusy=false,pcfEpoch=0;
  function photoReset(){pcfEpoch++;pcfTry='';pcfBusy=false}
  const pcfInt=x=>(typeof x==='number'||typeof x==='string'&&/^\d+$/.test(x.trim()))&&Number.isSafeInteger(+x)&&+x>=0?+x:null;
  const pcfHas=(cat,id)=>id==='base'||!!(id&&coinGoods.some(o=>o.cat===cat&&o.id===id)&&owns(cat,id));
  const pcfOwned=(cat,id)=>pcfHas(cat,id)?id:'base';
  const pcfText=x=>String(x??'').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,96);
  function pcfData(row){
    const avg=pcfInt(row?.avg),cap=pcfInt(row?.cap);
    const problem=avg==null?'평균 관중을 기다리고 있어요.':!cap?'수용 인원이 확인되면 목도리를 짤 수 있어요.':
      avg>cap?'평균 관중이 수용 인원을 넘었어요. 원래 수치를 확인해 주세요.':'';
    const ratio=problem?null:avg/cap;
    return {avg,cap,problem,ratio,pct:ratio==null?'확인 대기':+(ratio*100).toFixed(1)+'%'};
  }
  function pcfGoods(cat,chosen){
    const letter=cat==='pfin'?'f':'j';
    return coinGoods.filter(o=>o.cat===cat).map(o=>{
      const have=pcfHas(cat,o.id),checked=(pcfTry||chosen)===o.id;
      const label=esc(o.name),price=esc(priceLabel(o));
      return '<div class="pcf-option'+(checked?' pcf-picked':'')+'">'+
        '<button type="button" data-pc="'+letter+'-use-'+o.id+'" aria-pressed="'+checked+'"'+(have?'':' title="견본 보기"')+'>'+
        '<i aria-hidden="true" class="pcf-sw pcf-'+o.id+'">'+(checked?'✓':'')+'</i><b>'+label+'</b>'+
        (have?'<small>'+(o.price?'보유':'무료')+'</small>':'')+'</button>'+
        (have?'':'<button class="pcf-price" type="button" data-pc="'+letter+'-buy-'+o.id+'" aria-label="'+label+' '+price+' 마을 상점 열기">'+price+'</button>')+'</div>';
    }).join('');
  }
  function photoView(){
    const row=photoRow||currentRow(),m=pcfData(row),which=pcfOwned('pfin',cfg.finish);
    const sample=pcfTry&&!pcfHas('pfin',pcfTry);
    const toggle=(k,label,off=false)=>'<button type="button" data-pc="f-toggle-'+k+'" aria-pressed="'+(!!cfg[k]&&!off)+'"'+(off?' disabled':'')+'>'+label+'<i aria-hidden="true">'+(cfg[k]&&!off?'✓':'')+'</i></button>';
    return '<section class="pcf-photo"><div class="pcf-left">'+
      '<div class="pcf-meta"><strong>'+esc(photoRow?pcfText(row.season)+'  ·  기록 풍경':'지금 우리 마을')+'</strong>'+
      (photoRow?bt('f-now','현재 풍경으로'):'<span>1280 × 720　PNG</span>')+'</div>'+
      '<div class="pcf-paper"><canvas width="960" height="540" aria-label="저장할 엽서 미리 보기"></canvas>'+
      (sample?'<em>견본 · 저장 시 기본 용지</em>':'')+'</div>'+
      '<div class="pcf-caption">'+(sample?'마감 이름을 누르면 견본을 보고, 가격을 누르면 상점을 열어요.':'메뉴와 알림, 선수 이름은 사진에 담기지 않아요.')+'</div></div>'+
      '<div class="pcf-panel"><h3>인쇄 마감 <small>포스터와 함께 사용</small></h3>'+
      '<div class="pcf-finishes">'+pcfGoods('pfin',which)+'</div>'+
      '<h3 class="pcf-gather" lang="ko"><span>엽서에 담기</span></h3><div class="pcf-flags">'+toggle('showClub','구단명',!row.club&&!d.club)+toggle('showDate','날짜',!row.date)+
      toggle('showCrowd',m.avg==null?'관중 미확인':'평균 관중',m.avg==null)+toggle('stitch',m.problem?'직조 대기':'관중 목도리',!!m.problem)+'</div>'+
      '<div class="pcf-save">'+bt('f-save',sample?'기본 용지로 PNG 저장':'PNG로 저장하기','primary')+
      '<small>저장 무료　·　'+(m.problem?esc(m.problem):'가격을 누르면 마을 상점이 열려요.')+'</small></div></div></section>';
  }
  function knitView(){
    const row=currentRow(),m=pcfData(row),which=pcfOwned('ptknit',cfg.yarn),sample=pcfTry&&!pcfHas('ptknit',pcfTry);
    const prev=years().filter(r=>r.season&&row.season&&String(r.season).localeCompare(String(row.season),undefined,{numeric:true})<0).at(-1);
    const p=pcfData(prev),diff=m.avg!=null&&p.avg!=null?m.avg-p.avg:null;
    const delta=diff==null?'비교 기록 대기':diff===0?'같은 평균 관중':fmt(Math.abs(diff))+'명 '+(diff>0?'증가':'감소');
    const extra=prev?esc(pcfText(prev.season))+' 대비'+(p.ratio!=null&&m.ratio!=null?'　'+p.pct+' → '+m.pct:''):'기록이 쌓이면 비교해요.';
    const change=prev&&p.cap&&m.cap&&p.cap!==m.cap?'수용 인원 변경　'+fmt(p.cap)+'석 → '+fmt(m.cap)+'석':'';
    const stat=(name,value,desc)=>'<div><span>'+name+'</span><strong>'+value+'</strong><small>'+desc+'</small></div>';
    return '<section class="pcf-loom"><div class="pcf-cloth"><div class="pcf-title"><div>'+
      '<h3>'+esc(pcfText(row.season))+' 시즌 목도리</h3><span>좌석의 4%마다 한 칸씩 구단색을 짜요.</span></div>'+
      '<strong>'+m.pct+'</strong></div>'+
      (m.problem?'<div class="pcf-pending">'+esc(m.problem)+'</div>':
      '<canvas width="1200" height="194" role="img" aria-label="평균 점유율 '+m.pct+', 목도리 25칸"></canvas>')+
      '<div class="pcf-legend"><span>'+(m.problem?'관중 수치가 확인된 시즌에만 직조해요.':Math.floor(m.avg*25/m.cap)+' / 25칸 완성　·　남은 비율도 다음 칸에 표시해요.')+'</span>'+
      '<span>'+(m.problem||p.ratio==null?'':'◆　'+esc(pcfText(prev.season))+'　'+p.pct)+'</span></div></div>'+
      '<div class="pcf-metrics">'+stat('홈 평균 관중',m.avg==null?'미확인':fmt(m.avg)+'명',row.complete?'시즌 결산':'시즌 중간 집계')+
      stat('실제 수용 인원',m.cap?fmt(m.cap)+'석':'미확인',change||'구장 수용 인원 기준')+
      stat('관중 변화',delta,extra)+'</div>'+
      '<div class="pcf-last"><div><h3>끝단 마감 <small>'+(sample?'견본 · 엽서에는 기본 실 적용':'가격을 누르면 마을 상점 열기')+'</small></h3>'+
      '<div class="pcf-ends">'+pcfGoods('ptknit',which)+'</div></div>'+
      '<div class="pcf-take">'+(m.problem?'<span>관중 수치 확인 후 부착 가능</span>':bt('j-paste','엽서에 붙이기','primary'))+
      '<small>끝단을 바꿔도 관중 비율은 같아요.</small></div></div></section>';
  }
  function pcfThread(row){
    const color=row.pcCurrent?(d.color||d.clubColor):row.col;
    return /^#[a-f\d]{6}$/i.test(color||'')?color:'#157472';
  }
  // Stitch cells cover the measured fraction only. Tassels and trim sit outside.
  function pcfScarf(g,x,y,w,h,row,yarn,mini){
    const ratio=pcfData(row).ratio;
    if(ratio==null)return;
    const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
    const gold='#ffcb69',teal='#103b49',trim=Math.round(h*.1),cell=w/25;
    g.save();g.translate(x,y);
    if(yarn==='fringe'){
      for(let k=0;k<2;k++)for(let i=0;i<14;i++){
        const len=w*(.023+.005*(i%3)),py=i*h/14;
        fill(k?w:-len,py,len,h/18,i%2?gold:pcfThread(row));
        fill(k?w:-len,py,len,h/70,'#ffffff77');
      }
    }
    fill(0,0,w,h,'#ebd4a3');fill(0,0,w*ratio,h,pcfThread(row));
    for(let i=0;i<25;i++){
      if(i%2)fill(i*cell,0,cell,h,'#1422341f');
      if(!mini){
        for(let k=0;k<9;k++){
          const s=Math.abs(k-4)*3,px=(i+.5)*cell,py=h/2+(k-4)*4;
          fill(px-s-2,py,4,4,'#f8f2d99c');fill(px+s-2,py,4,4,'#f8f2d99c');
        }
      }
      fill(i*cell,0,1,h,'#10243855');
    }
    if(!mini){
      for(let a=0;a<h-5;a+=7)for(let b=1;b<w-5;b+=6){
        fill(b,a,2,4,'#ffffff32');fill(b+2,a+2,2,4,'#0e1c2836');fill(b+4,a,1,4,'#ffffff27');
      }
    }
    for(const offset of [-trim,h]){
      fill(0,offset,w,trim,teal);fill(0,offset+trim*.33,w,trim*.33,gold);
      if(yarn==='double'){
        fill(0,offset<0?offset-trim*.66:offset+trim,w,trim*.66,gold);
        fill(0,offset<0?offset-trim*.5:offset+trim*1.2,w,trim*.3,teal);
      }
    }
    if(ratio>0&&ratio<1)fill(w*ratio-1,-trim,2,h+trim*2,gold);
    g.restore();
  }
  function pcfLoom(canvas){
    const row=currentRow(),g=canvas.getContext('2d'),x=75,w=1050;
    const p=pcfData(years().filter(r=>r.season&&row.season&&String(r.season).localeCompare(String(row.season),undefined,{numeric:true})<0).at(-1));
    pcfScarf(g,x,35,w,96,row,pcfTry||pcfOwned('ptknit',cfg.yarn),false);
    g.fillStyle='#cadddf';g.textAlign='center';g.font='bold 18px "Segoe UI",sans-serif';
    for(let n=0;n<=5;n++){
      const mark=x+n*w/5;
      g.fillRect(mark,152,2,8);g.fillText(n*20+'%',mark,183);
    }
    if(p.ratio!=null){
      const k=x+w*p.ratio;
      g.strokeStyle='#ffde96';g.lineWidth=3;g.setLineDash([4,4]);
      g.beginPath();g.moveTo(k,15);g.lineTo(k,149);g.stroke();
      g.fillStyle='#ffde96';g.translate(k,11);g.rotate(Math.PI/4);g.fillRect(-7,-7,14,14);
    }
  }
  async function pcfCard(canvas,row,finish,yarn,flags){
    const g=canvas.getContext('2d'),scale=canvas.width/1280;
    const paper={base:'#fff2cf',matte:'#edddbc',news:'#f2eee3',prog:'#0d3441',holo:'#f1ecff'}[finish];
    const c=finish==='prog'?'#fff3cd':'#0e2937',accent=finish==='prog'?'#ffd189':finish==='news'?'#48392e':'#11635f';
    const m=pcfData(row),scarf=flags.stitch&&m.ratio!=null;
    const fill=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
    g.scale(scale,scale);
    fill(0,0,1280,720,paper);
    if(finish==='holo'){
      const foil=g.createLinearGradient(0,0,1280,720);
      ['#ffc0dd','#9afadc','#91c4ff','#ffeabb','#cda7f2','#8ee5fa'].forEach((s,i)=>foil.addColorStop(i/5,s));
      fill(0,0,1280,720,foil);fill(16,16,1248,688,paper);
    }
    if(finish==='matte'){
      for(let i=0;i<3100;i++)fill(i*1879%1280,i*251%719,2,2,i%2?'#4b3d2616':'#ffffff77');
    }
    g.lineWidth=2;g.strokeStyle=finish==='prog'?'#d7b573':'#ba955d';g.strokeRect(16,16,1248,688);
    g.save();g.beginPath();g.rect(35,35,1210,423);g.clip();
    if(finish==='news')g.filter='grayscale(1) contrast(1.12)';
    const ok=await drawScene(g,row,35,35,1210,423);
    g.restore();
    if(!ok)throw Error('picture');
    fill(35,458,1210,6,accent);
    if(finish==='news')fill(35,470,1210,2,c);
    const text=(s,x,y,size,cl,max,align='left')=>{
      g.fillStyle=cl;g.textAlign=align;g.textBaseline='middle';
      g.font='bold '+size+'px '+(finish==='news'?'"Batang",serif':'YgLatin,"Malgun Gothic",sans-serif');
      let v=pcfText(s);
      if(g.measureText(v).width>max){while(v.length&&g.measureText(v+'…').width>max)v=v.slice(0,-1);v+='…'}
      g.fillText(v,x,y,max);
    };
    const name=flags.showClub?row.club||d.club:'';
    const date=flags.showDate&&row.date?String(row.date).slice(0,10).replaceAll('-','. '):'';
    const avg=flags.showCrowd&&m.avg!=null?'평균 관중 '+fmt(m.avg)+'명':'';
    const info=[flags.showClub?row.stadium:'',avg].filter(Boolean).join('   ·   ');
    text('픽셀 타운   /   '+({base:'마을 엽서',matte:'매트 인쇄',news:'신문 1면',prog:'매치데이 프로그램',holo:'홀로 포일'}[finish]),52,506,25,accent,765);
    text(name||'우리 마을',50,568,48,c,770);
    if(info)text(info,53,630,27,c,775);
    if(date||scarf)fill(849,497,2,146,finish==='prog'?'#ffd189':'#b69564');
    if(date)text(date,1053,scarf?529:572,35,c,345,'center');
    if(scarf)pcfScarf(g,903,date?585:548,300,49,row,yarn,true);
    for(let i=0;i<42;i++)fill(52+i*28,673,16,5,i%2?accent:'#d98261');
  }
  function photoAfter(){
    if(tab==='J'){
      const canvas=box.querySelector('.pcf-cloth canvas');if(canvas)pcfLoom(canvas);return;
    }
    if(tab!=='F')return;
    const canvas=box.querySelector('.pcf-paper canvas');
    if(!canvas)return;
    pcfCard(canvas,photoRow||currentRow(),pcfTry||pcfOwned('pfin',cfg.finish),pcfOwned('ptknit',cfg.yarn),{...cfg}).catch(()=>{
      if(canvas.isConnected)message('현재 풍경을 읽을 수 없어요. 마을 그림을 확인한 뒤 다시 열어 주세요.');
    });
  }
  async function pcfSave(e){
    if(!e?.isTrusted||pcfBusy||tab!=='F')return;
    const token=pcfEpoch,owner=box,row={...(photoRow||currentRow())},flags={...cfg};
    const finish=pcfTry?pcfOwned('pfin',pcfTry):pcfOwned('pfin',cfg.finish),yarn=pcfOwned('ptknit',cfg.yarn);
    const sourceVersion=version,plate=paintKey,layout=homeKey,club=scope(d);
    const valid=()=>token===pcfEpoch&&tab==='F'&&owner===box&&owner?.isConnected&&!live()&&
      version===sourceVersion&&scope(S.data)===club&&(!row.pcCurrent||plate===paintKey&&layout===homeKey)&&
      pcfHas('pfin',finish)&&pcfHas('ptknit',yarn);
    pcfBusy=true;
    let canvas=null;
    try{
      const fileName='Yagobi_픽셀타운_엽서.png';
      // pt-save-v1 (PC 12-17): the Windows save dialog could hide behind Yagobi and block every click.
      // Use the app's usual download path (Yagobi saves it, like the other PNG cards).
      if(!valid())return;
      canvas=document.createElement('canvas');canvas.width=1280;canvas.height=720;
      await pcfCard(canvas,row,finish,yarn,flags);
      if(!valid())return;
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      if(!blob)throw Error('png');
      if(!valid())return;
      const url=URL.createObjectURL(blob),a=document.createElement('a');
      try{a.href=url;a.download=fileName;a.click()}finally{setTimeout(()=>URL.revokeObjectURL(url),2000)}
      if(valid())message('엽서 PNG를 다운로드 폴더로 보냈어요.');
    }catch(err){
      if(valid())message('엽서를 저장하지 못했어요. 잠시 후 다시 눌러 주세요.');
    }finally{
      if(canvas)canvas.width=canvas.height=0;
      if(token===pcfEpoch){pcfBusy=false;if(!valid())message('마을이나 보유 정보가 바뀌었어요. 최신 풍경을 확인한 뒤 다시 저장해 주세요.')}
    }
  }
  function photoAction(a,e){
    if(!/^[fj]-/.test(a))return false;
    if((a[0]==='f'&&tab!=='F')||(a[0]==='j'&&tab!=='J')||pcfBusy)return true;
    if(a==='f-save'){void pcfSave(e);return true}
    if(a==='f-now'){photoRow=null;repaint();return true}
    const old={...cfg},k=a.slice(9);
    if(a.startsWith('f-toggle-')&&['showClub','showDate','showCrowd','stitch'].includes(k)){
      cfg[k]=!cfg[k];
    }else if(a==='j-paste'){
      if(pcfData(currentRow()).problem)return true;
      cfg.stitch=true;
      if(pcfTry)cfg.yarn='base';
    }else{
      const cat=a[0]==='f'?'pfin':'ptknit',id=a.slice(6);
      if(!coinGoods.some(o=>o.cat===cat&&o.id===id))return true;
      if(a.slice(2,5)==='buy'){purchase(cat,id);return true}
      if(a.slice(2,5)!=='use')return true;
      if(!pcfHas(cat,id)){pcfTry=id;repaint();return true}
      pcfTry='';
      cfg[cat==='pfin'?'finish':'yarn']=id;
    }
    if(!commit()){Object.assign(cfg,old);message('저장하지 못해 원래 설정을 유지했어요.');return true}
    if(a==='j-paste'){photoRow=null;goto('F')}else repaint();
    return true;
  }

            function previewModel(){
        const m=shape(cfg);
        if(tab==='I')return cfg.books[peek]||m;
        if(compare)return m;
        for(const [n,v] of Object.entries(m.slots))if(v===pick)delete m.slots[n];
        m.slots[slot]=pick;return m
      }
      function scenery(m){
        const marks8=[];
        const markers=(tab==='A'||tab==='M')&&!compare&&!zoom8()?validSlots(deco(pick)).slice().sort((a,b)=>Number(b===slot)-Number(a===slot)).map(n=>{
          const name=slots[n][0],here=n===slot,[px,py,size]=point10(n,pick),[vx,vy,vw,vh]=lens8(m);
          const sx=(px-vx)*100/vw,sy=(py-vy)*100/vh;
          const x=Math.max(here?8:3,Math.min(here?92:97,sx));
          let y=sy-size*100/vh-5;
          if(y<18)y=sy+6;
          y=Math.max(18,Math.min(94,y));
          const width=here?6.4:2.4,used=t=>marks8.some(([a,b,r])=>Math.abs(a-x)<r+width&&Math.abs(b-t)<10);
          if(used(y))y=[y-11,y+11,y-22,y+22,y-33].find(v=>v>=17&&v<=94&&!used(v))??y;
          marks8.push([x,y,width]);
          return '<button type="button" data-pc="slot:'+n+'" style="left:'+x+'%;top:'+y+'%" class="pc-spot '+(here?'here':'')+'" aria-label="'+name+' 자리" aria-pressed="'+here+'">'+(here?name+' ▼':(m.slots[n]?'◆':'+'))+'</button>'
        }).join(''):'';
        return '<div class="pc-land"><canvas '+(tab==='M'?'width="960" height="540"':'width="1100" height="430"')+' data-land aria-label="마을 배치 미리 보기"></canvas>'+markers+'</div>'
      }
      function editView(){
        const model=previewModel(),selected=deco(pick),isMine=owns(selected.cat,pick),n=ownedItems(cfg).length;
        const goods=byGroup(workGroup),reason=restriction(pick)||occupied127(selected),fee=priceLabel(selected);
        const chip=zoom8()?slots[slot][0]+' · '+(compare?'현재 배치':'확대 보기'):'마을 '+(limit()-5)+'/5　·　장식 '+n+' / '+(limit()+5);
        return '<div class="pc-editor"><div class="pc-wide">'+scenery(model)+'<div class="pc-chip">'+chip+'</div>'+
          '<div class="pc-actions">'+bt('zoom8',zoom8()?'전체 보기':'확대 보기',zoom8()?'on':'')+bt('compare',compare?'미리 보기':'원래 모습',compare?'on':'')+bt('undo','되돌리기')+'</div></div>'+
          '<div class="pc-tools">'+categories(false)+bt('shop','마을 상점 열기','pc-goto-shop')+'</div>'+
          '<div class="pc-controls"><div class="pc-wares" style="--pc-cols:'+goods.length+'">'+goods.map(o=>'<button type="button" data-pc="pick:'+o.id+'" class="pc-ware '+(pick===o.id?'pc-selected':'')+'" aria-pressed="'+(pick===o.id)+'"><canvas width="64" height="64" data-icon="'+o.id+'"></canvas><span>'+esc(o.name)+'<small>'+esc(priceLabel(o))+'</small></span></button>').join('')+'</div>'+
          '<div class="pc-apply"><b>'+slots[slot][0]+' · '+esc(selected.name)+'</b><div>'+bt('place',(stored127(pick)?'보관 중':reason?'배치 조건 확인':'')||(isMine?pending11(selected)?'교체 확인':'이 자리에 놓기':fee+' · 마을 상점'),'primary')+bt('remove','이 자리 비우기')+'</div></div></div></div>'
      }
      const skies={auto:'기본',day:'낮빛',night:'밤빛'};
      function bookView(){
        const m=previewModel(),used=cfg.books[peek],count=ownedItems(m).length,skip=Object.keys(m.slots).length-count;
        const save=confirmSlot===peek;
        return '<div class="pc-books"><div class="pc-picture">'+scenery(m)+'<div class="pc-chip">'+(used?'미리 보기':'지금 배치')+'</div>'+
        '<div class="pc-legend"><strong>'+esc(used?.name||'아직 비어 있는 칸이에요')+'</strong><span>'+skies[m.sky]+'　·　장식 '+count+'개'+(skip?'　·　잠김 또는 미보유 '+skip+'개 제외':'')+'</span></div></div>'+
        '<div class="pc-shelf"><strong>보관할 풍경</strong><p>지금 배치의 조명을 골라 두 칸에 번갈아 저장해 보세요.</p><div class="pc-row">'+Object.entries(skies).map(([id,t])=>bt('sky:'+id,t,cfg.sky===id?'on':'')).join('')+'</div>'+
        cfg.books.map((b,i)=>'<section class="'+(peek===i?'chosen':'')+'">'+bt('peek:'+i,'0'+(i+1)+'　'+(b?.name||'빈 보관함'),peek===i?'on':'')+
        '<p>'+(b?skies[b.sky]+'　·　장식 '+Object.keys(b.slots).length+'개':'배치를 저장할 수 있어요.')+'</p>'+
        (save&&i===peek?'<div class="pc-row">'+bt('save:'+i,'덮어쓰기','primary')+bt('abort','취소')+'</div>':'<div class="pc-row"><input aria-label="풍경 '+(i+1)+' 이름" id="pcName'+i+'" maxlength="12" value="'+esc(b?.name||['낮의 광장','해 질 녘 거리'][i])+'">'+bt('save:'+i,'현재 배치 저장')+'</div>')+'</section>').join('')+
        '<div class="pc-row">'+bt('apply','이 풍경으로 바꾸기','primary')+bt('undo','되돌리기')+'</div>'+bt('default','기본 풍경으로 돌아가기')+'</div></div>'
      }
      function drawPreviews(){
        const canvas=byLand();
        if(canvas)drawScene(canvas.getContext('2d'),currentRow(),0,0,canvas.width,canvas.height,previewModel(),true).then(ok=>{if(!ok&&canvas.isConnected)message('풍경을 불러오지 못했어요. 잠시 후 다시 열어 주세요.')});
        for(const c of box.querySelectorAll('[data-icon]'))piece(c.getContext('2d'),c.dataset.icon,0,0,64)
      }
      function byLand(){return box?.querySelector('[data-land]')}
      function repaint(){
        if(!box)return;
        shelfState127=shelf127(d);
        const mini=tab==='M',title=mini?'마을 상점':'마을 공방';
        box.classList.toggle('pc-mini',mini);box.setAttribute('aria-label',title);box.querySelector('.pc-brand span').textContent=title;
        if(mini){paintMini();return}
        const node=box.querySelector('#pcBody'),focus=box.querySelector(':focus')?.dataset.pc;
        box.querySelectorAll('.pc-tabs button').forEach(b=>{const on=b.dataset.pc==='tab:'+tab;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on))});
        const v=balance();
        box.querySelector('.pc-cash').textContent=tab==='A'||tab==='J'||tab==='F'?(v===null?'상점 대기':fmt(v)+' Y'):(d.season||'');
        node.dataset.view=tab;
        node.innerHTML=tab==='A'?editView():tab==='I'?bookView():tab==='F'?photoView():tab==='J'?knitView():historyView();
        if(tab==='A'||tab==='I')drawPreviews();else if(tab==='F'||tab==='J')photoAfter();
        if(tab==='A')box.querySelector('.pc-ware.pc-selected')?.scrollIntoView({block:'nearest',inline:'nearest'});
        if(focus)Array.from(box.querySelectorAll('[data-pc]')).find(el=>el.dataset.pc===focus)?.focus({preventScroll:true});
        message(locked?'구단 또는 저장 상태를 확인할 때까지 미리 보기만 가능해요.':({A:'자리를 고르고 장식을 눌러 보세요. 이미 가진 장식은 무료로 옮길 수 있어요.',I:'저장한 풍경은 이 구단에서만 보여요. 구매 내역과 구단 기록은 바뀌지 않아요.',F:'기본 엽서는 무료예요. 원본 사진과 개인정보는 담지 않아요.',J:'실제 평균 관중으로 짠 무늬예요. 끝단만 꾸밀 수 있어요.',H:'기록이 있는 시즌만 표시해요. 지난 시즌에 지금의 장식을 덧씌우지 않아요.'})[tab]);
      }
      function goto(k,row=null){
        if(k==='M'){openMini();return}
        if(!Object.hasOwn(titles,k))return;
        resetOffer();if(k==='A'){workGroup=deco(pick).group;selectSpot(deco(pick))}
        historyStop();photoReset();tab=k;compare=false;confirmSlot=-1;photoRow=row;
        if(k==='I')peek=cfg.last;
        repaint()
      }
      function replace(model,msg){
        const old=shape(cfg);Object.assign(cfg,shape(model));
        if(!commit())return;undo=old;compare=false;home();repaint();message(msg)
      }
      let pendingName='';
      function action(e){
        const control=e.target.closest('button[data-pc]');if(!control||!box?.contains(control))return;
        const a=control.dataset.pc,[k,value]=a.split(':'),n=Number(value);
        if(k!=='place'&&k!=='install')swap11=null;
        if(a==='close'){dismiss();return}
        if(live()){
          resetOffer();message('경기 중에는 살 수 없어요. 경기가 끝나면 다시 눌러 주세요.');return
        }
        if(!S.data||scope(S.data)!==owner){dismiss(false);return}
        if(k==='tab'){goto(value,tab==='M'&&value==='F'?photoRow:null);return}
        if(tab==='M'){miniAction(k,value);return}
        if(tab==='H'){historyAction(a);return}
        if(tab==='J'||tab==='F'){photoAction(a,e);return}
        if(k!=='save')confirmSlot=-1;
        if(k==='shop'){purchase('ptdeco',pick);return}
        if(k==='wk'&&Object.hasOwn(locations,value)){workGroup=value;selectSpot(byGroup(value)[0]);compare=false}
        else if(k==='pick'&&deco(value)){selectSpot(deco(value));workGroup=deco(value).group;compare=false}
        else if(k==='slot'&&validSlots(deco(pick)).includes(n)){manual11=slot=n;compare=false}
        else if(k==='compare')compare=!compare;
        else if(k==='zoom8'&&tab==='A')closeup8=!closeup8;
        else if(k==='place'){
          if(!owns('ptdeco',pick)){purchase('ptdeco',pick);return}
          if(locked||d.archive||S.data.archive||previewOnly9()){message('이 화면에서는 미리 보기만 가능해요.');return}
          const why=restriction(pick)||occupied127(deco(pick))||craftBlock9(deco(pick));if(why){message(why);return}
          if(!validSlots(deco(pick)).includes(slot)||!place11(deco(pick)))return;
          compare=false;replace(previewModel(),slots[slot][0]+'에 놓았어요.');return
        }else if(k==='remove'){
          const m=shape(cfg);delete m.slots[slot];compare=true;
          replace(m,'장식을 보유함으로 돌려보냈어요.');compare=true;repaint();message('장식을 보유함으로 돌려보냈어요.');return
        }else if(k==='undo'){
          if(!undo){message('이 창에서 바꾼 배치가 없어요.');return}
          replace(undo,'직전 배치로 돌아왔어요.');undo=null;compare=true;repaint();message('직전 배치로 돌아왔어요.');return
        }else if(k==='peek'){peek=n}
        else if(k==='save'&&(n===0||n===1)){
          if(confirmSlot!==n)pendingName=box.querySelector('#pcName'+n)?.value.trim().slice(0,12)||'풍경 '+(n+1);
          if(cfg.books[n]&&confirmSlot!==n){confirmSlot=peek=n;repaint();message('‘'+cfg.books[n].name+'’에 현재 배치를 덮어쓸까요?');return}
          cfg.books[n]={...shape(cfg),name:pendingName};cfg.last=peek=n;confirmSlot=-1;if(!commit())return;
          repaint();message('‘'+pendingName+'’에 지금 배치를 저장했어요.');return
        }else if(k==='sky'){
          const m=shape(cfg);m.sky=value;replace(m,'지금 배치의 조명만 바꿨어요. 저장하려면 보관함을 선택하세요.');return
        }else if(k==='apply'){
          const m=cfg.books[peek];if(!m){message('먼저 이 칸에 배치를 저장해 주세요.');return}
          if(Object.values(m.slots).some(x=>deco(x)?.price>0)&&!shopReady('ptdeco')){message('장식 보유 여부를 확인하고 있어요.');return}
          const slots=Object.fromEntries(ownedItems(m));
          for(const [n,id] of Object.entries(m.slots))if(limited127(id)&&owns('ptdeco',id))slots[n]=id;
          for(const [n,id] of Object.entries(cfg.slots))if(stored127(id)){
            if(slots[n]&&slots[n]!==id||Object.values(slots).includes(id)&&slots[n]!==id){message('보관 중인 자리와 겹쳐요. 공방에서 그 자리를 먼저 비워 주세요.');return}
            slots[n]=id
          }
          cfg.last=peek;replace({slots,sky:m.sky},'선택한 풍경으로 바꿨어요.');return
        }else if(k==='default'){replace({},'기본 풍경으로 돌아왔어요.');return}
        repaint()
      }
      function pause(){if(box&&historyActive()){historyStop(false);repaint()}}
      function dismiss(back=true){
        resetOffer();historyStop();photoReset();photoRow=null;undo=null;pendingName='';
        manual11=-1;closeup8=false;
        if(box){const el=box;box=null;el.close();el.remove()}
        if(back&&origin?.isConnected)origin.focus({preventScroll:true});origin=null
      }
      function open(k='A',from){
        if(live()){Y.onNote?.('🪙','경기 중에는 살 수 없어요.','경기가 끝나면 다시 눌러 주세요.');return}
        if(!d||visibleMode!=='map'||!root||box)return;
        if(craftBad9){craftTask9=null;craftBad9=false}
        if(failed10){task10=null;failed10=false;homeKey=''}
        awake11=true;
        menu(false);origin=from||by('ptMenuButton');registerGoods();read();reconcile();home();
        tab='A';selectSpot(deco(pick));
        const el=box=document.createElement('dialog');el.id='ptCoins';el.setAttribute('aria-label','마을 공방');
        el.innerHTML='<div class="pc-frame"><header><div class="pc-brand"><span>마을 공방</span><small>'+esc(d.club)+'</small></div>'+
          '<nav class="pc-tabs">'+Object.entries(titles).map(([k,t])=>bt('tab:'+k,t)).join('')+'</nav><b class="pc-cash"></b>'+bt('back','공방으로','mc-back')+bt('close','닫기')+'</header>'+
          '<main id="pcBody"></main><footer id="pcMsg" role="status"></footer></div>';
        el.addEventListener('click',action);
        el.addEventListener('cancel',e=>{e.preventDefault();if(offer||swap11){resetOffer();repaint()}else dismiss()});
        el.addEventListener('change',e=>{if(tab==='H')historyChange(e)});
        el.addEventListener('input',e=>{if(tab==='H')historyInput(e)});
        body.appendChild(el);el.showModal();goto(k);
        if(yes(d.seasonComplete)&&d.season&&cfg.notice!==d.season&&years().length>1&&!locked){
          cfg.notice=d.season;if(commit())message('시즌이 끝났어요. 마을 타임랩스에서 두 시즌을 비교해 보세요.')
        }
      }
      function stop(){unhookCraft9();awake11=false;dismiss(false);d=null;owner=key=version=raw=homeKey='';cfg={};playing=false}
      function crestReady8(){
        if(!d||live()||visibleMode!=='map'||scope(S.data)!==owner)return;
        if(Object.values(cfg.slots||{}).some(id=>id==='mast8'||id==='portal8'))home();
        if(box&&(tab==='M'||tab==='A'||tab==='I'))repaint()
      }
      function reseat9(){homeKey='';home()}
      const occupied11=(...numbers)=>ownedItems(cfg).some(([n])=>numbers.includes(+n));
      function crowded9(red=false){
        const slots=new Set(ownedItems(cfg).map(([n])=>+n));
        if(red)return [slots.has(1)||slots.has(12),slots.has(8)];
        return [slots.has(6),slots.has(1)||slots.has(8)]
      }
      return {sync,open,pause,stop,crestReady8,reseat9,crowded9,occupied11,stamp10};


    }
    // pt-season-127. Transient map state only. The underlying room, archive and shop keep their own owners.
    const season127=(()=>{
      // season127 · public snapshot only. Never infer a result from a rank, a score or a lack of fixtures.
      function evidence127(d){
        const ids=[],out={ids,event:'',days:0,opp:'',awayColor:'',league:'',title:'',matchDay:false,left:0,deadline:''};
        if(!d?.club||d.archive)return out;
        const list=x=>Array.isArray(x)?x:[],str=x=>typeof x==='string'?x.trim():'';
        const word=x=>/^(?:미정|미수신|아직 없음|미확정|—|-|n\/a|tbd|unknown)$/i.test(str(x))?'':str(x);
        const norm=x=>word(x).normalize('NFKC').toLowerCase().replace(/[_–—-]+/g,' ').replace(/\s+/g,' ').trim();
        const uint=x=>typeof x==='number'?Number.isSafeInteger(x)&&x>=0?x:null:typeof x==='string'&&/^\d{1,5}$/.test(x)?+x:null;
        const iso=x=>{
          if(typeof x!=='string'||!/^\d{4}-\d\d-\d\d(?:$|[ T])/.test(x))return '';
          const a=x.slice(0,10),t=Date.parse(a);
          return a.slice(0,4)!=='0000'&&Number.isFinite(t)&&new Date(t).toISOString().slice(0,10)===a?a:''
        };
        const clubId=x=>x.clubId??x.clubID??x.clubUid??x.teamId??x.teamUid;
        const flag=x=>yes(x)||x==='1',no=x=>x===false||x===0||x==='0'||/^false$/i.test(String(x));
        const scope=x=>!!x&&typeof x==='object'&&!x.guess&&!x.uncertain&&!x.predicted&&!x.projected&&!x.archive&&!no(x.confirmed)&&
          (!x.career||x.career===d.career)&&(!x.club||x.club===d.club)&&(!x.season||x.season===d.season)&&
          (clubId(x)==null||clubId(d)==null||String(clubId(x))===String(clubId(d)));
        const today=iso(d.gameDate),review=d.phase==='review',pre=d.phase==='preseason',done=yes(d.seasonComplete);
        if(review)ids.push('01');
        if(!today){if(pre)ids.push('03');return out}
        const now=Date.parse(today),offset=a=>(Date.parse(a)-now)/86400000;
        const league=norm(d.division);
        const st=scope(d.status)&&(!league||!norm(d.status.division)||norm(d.status.division)===league)?d.status:{},played=uint(st.played),remaining=uint(st.remaining);
        const inactive=x=>flag(x.done)||flag(x.cancelled)||flag(x.canceled)||flag(x.postponed)||flag(x.live)||!!x.res;
        const nx=list(d.next),n=nx[0],valid=x=>scope(x)&&word(x.opp)&&norm(x.opp)!==norm(d.club)&&iso(x.date)&&
          !inactive(x);
        let days=valid(n)?offset(iso(n.date)):NaN;
        const comp=norm(n?.comp);
        // The compact schedule can supply stage and flags, never a result for a different fixture.
        const ref=x=>String(x.matchId??'').trim();
        let detail=null;
        if(days>=0&&days<=3){
          const date=iso(n.date),opp=norm(n.opp),id=ref(n);
          for(const f of list(d.fixtures)){
            if(!f||(str(f.d).slice(0,10)!==date&&!(id&&ref(f)===id))||!scope(f))continue;
            const fid=ref(f);
            if(id&&fid&&id!==fid)continue;
            if(id&&fid&&(inactive(f)||f.r)){days=NaN;break}
            if(!iso(f.d)||!norm(f.o))continue;
            if(iso(f.d)!==date||norm(f.o)!==opp||comp&&norm(f.c)&&norm(f.c)!==comp||
               typeof f.h==='boolean'&&typeof n.home==='boolean'&&f.h!==n.home){
              if(id&&fid){days=NaN;break}
              continue
            }
            if(f.r||inactive(f)||detail&&(ref(detail)&&fid&&ref(detail)!==fid||
                norm(detail.s)&&norm(f.s)&&norm(detail.s)!==norm(f.s)||
                typeof detail.h==='boolean'&&typeof f.h==='boolean'&&detail.h!==f.h)){
              days=NaN;break
            }
            if(!detail)detail=f;
            else detail={...detail,matchId:ref(detail)||fid,s:detail.s||f.s,h:detail.h??f.h,
              friendly:flag(detail.friendly)||flag(f.friendly),l:no(detail.l)||no(f.l)?false:detail.l??f.l}
          }
        }
        out.matchDay=days===0;
        // Both helpers may be absent in smaller builds. A day flag alone cannot supply a deadline.
        function marketDay(){
          const market=d.market,windowInfo=d.transferWindow;
          if(market&&(!scope(market)||flag(market.closed))||windowInfo&&typeof windowInfo==='object'&&(!scope(windowInfo)||flag(windowInfo.closed)))return '';
          let value='',due=null,conflict=false;
          function add(v){
            if(v==null||v==='')return;
            const obj=typeof v==='object',date=iso(obj?v.date??v.deadline??v.day:v);
            if(!date||value&&value!==date||obj&&(!scope(v)||flag(v.closed)))conflict=true;
            else value=date
          }
          function check(v){
            if(!flag(v)&&!no(v))return;
            if(due!==null&&due!==flag(v))conflict=true;
            due=flag(v)
          }
          add(market?.deadline);add(d.deadline);add(d.transferDeadline);add(windowInfo?.deadline);
          check(d.deadlineToday);check(market?.deadlineToday);check(windowInfo?.deadlineToday);
          try{
            const dlOf=typeof Y.deadlineOf==='function'?Y.deadlineOf:typeof globalThis.deadlineOf==='function'?globalThis.deadlineOf:null;
            // pt-season-v1b (Fable 25 FIX-1): the app's deadlineOf answers {w:{from,to},left} and only on the last 3 days,
            // so ask it again with the date moved up to 7 days ahead; keep its window only if today is inside it
            if(dlOf&&today){
              for(let k=0;k<=7;k++){
                const g=new Date(Date.parse(today+'T00:00:00Z')+k*864e5).toISOString().slice(0,10),r=dlOf(Object.assign({},d,{gameDate:g}));
                const to=iso(r?.w?.to),from=iso(r?.w?.from);
                if(to&&(!from||from<=today)&&today<=to){add(to);break}
              }
            }
            if(typeof Y.deadlineToday==='function')check(Y.deadlineToday(d));
            else if(typeof globalThis.deadlineToday==='function')check(globalThis.deadlineToday(d))
          }catch(_){return ''}
          return conflict||!value||due!==null&&due!==(value===today)?'':value
        }
        const end=marketDay(),until=offset(end);
        if(until>=0&&until<=7)out.deadline=end;
        if(until===0)ids.push('02');
        const competitive=days>=0&&days<=3&&comp&&!flag(n.friendly)&&!flag(detail?.friendly)&&
          !/friendly|friendlies|친선|평가전|연습\s*경기/.test(comp)&&!Y.isFriendlyComp?.(n.comp);
        if(!review&&!done&&played===0&&competitive&&comp===league&&!no(n.league)&&!no(detail?.l))ids.push('04');
        if(until>=1&&until<=7)ids.push('05');
        const intake=scope(d.youth)?uint(d.youth.intakeDays):null;
        if(intake>=1&&intake<=3)ids.push('08');
        if(!done&&!review&&!pre&&played>0&&remaining>=1&&remaining<=3){ids.push('07');out.left=remaining}
        if(pre)ids.push('03');
        // During review this is an explicit rest choice only. An absent or corrupt feed is never an empty schedule.
        if(done&&d.season&&!pre&&(review||Array.isArray(d.next)&&nx.every(x=>valid(x)&&offset(iso(x.date))>7)))ids.push('06');
        if(days>=1&&days<=3&&competitive){
          const desc=[comp,n.stage,n.round,n.stageName,n.roundName,n.phase,n.compStage,n.compRound,detail?.s].map(norm).join(' ');
          const notFinal=/not (?:a )?final|non final|준\s*(?:준\s*)?결승|[0-9]+\s*강|결승(?:전)?\s*(?:진출|예선|라운드|리그|골|진입)|(?:semi|quarter|eighth|1\/\d+)\s*final|round of|final (?:day|round|group|qualif\w*|stage|four)|최종전|3\s*4?위전|third place|3rd place/.test(desc);
          const final=!notFinal&&fixtureArt({gameDate:iso(n.date),next:[{...n,stageName:[n.stageName,detail?.s].map(norm).join(' ')}]})==='final';
          const rival=list(d.rivalsFierce).find(x=>typeof x==='string'?norm(x)===norm(n.opp):scope(x)&&norm(x.name)===norm(n.opp));
          if(final||rival){
            out.event=final?'final':'derby';out.days=days;out.opp=word(n.opp);
            out.awayColor=[n.oppColor,n.opponentColor,rival?.color].find(c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c))||'';
            return out
          }
        }
        if(!d.season||pre)return out;
        const awards=[],results=new Set();
        // Dated stories have a three-day window. Undated honours appear only in a confirmed season review.
        const fresh=x=>{
          const date=x.confirmedDate||x.wonDate||x.date;
          if(!date)return review&&done?-3:null;
          const t=offset(iso(date));
          return t>=-2&&t<=0?t:null
        };
        const mine=x=>scope(x)&&x.club===d.club&&x.season===d.season;
        function put(x,event,name){
          const t=fresh(x);
          if(t===null)return;
          if(event!=='win')results.add(event);
          awards.push({event,t,name:word(name)})
        }
        const visible=x=>scope(x)&&(!x.date||iso(x.date)&&iso(x.date)<=today);
        for(const room of list(d.trophyRooms))if(visible(room))
          for(const shelf of list(room.shelves))if(visible(shelf)&&word(shelf.name))
            for(const w of list(shelf.wins))if(mine(w))put(w,'win',shelf.name);
        const won=/^(?:(?:리그|컵)\s*)?우승(?:\s*확정)?$|^(?:league |cup )?champions?$|^winners?$/;
        for(const x of list(d.cups))if(scope(x)&&word(x.name)&&won.test(norm(x.outcome)))put(x,'win',x.name);
        function outcome(x){
          if(x.division&&league&&norm(x.division)!==league)return;
          const s=norm(x.outcome);
          if(won.test(s)&&!/^컵|^cup /.test(s))put(x,'win',x.division||d.division);
          else if(/^(?:(?:자동|플레이\s*오프|리그)\s*)?승격(?:\s*(?:확정|성공))?$|^(?:(?:automatic|play ?off)\s+)?(?:promoted|promotion)$/.test(s))
            put(x,'rise',x.nextDivision||x.promotedTo);
          else if(/^(?:강등(?:\s*확정)?|relegated|relegation confirmed)$/.test(s))put(x,'down');
          else if(/^(?:잔류(?:\s*(?:확정|성공))?|survived|survival secured|avoided relegation|stayed up)$/.test(s))put(x,'safe')
        }
        for(const rows of [d.careerSeasons,d.seasonLines])for(const x of list(rows))if(mine(x))outcome(x);
        if(st.outcome)outcome(st);
        const keep=awards.filter(x=>x.event==='win'||results.size===1).sort((a,b)=>b.t-a.t||Number(b.event==='win')-Number(a.event==='win'))[0];
        if(keep){
          out.event=keep.event;
          if(out.event==='rise')out.league=keep.name;
          if(out.event==='win')out.title=keep.name
        }
        return out
      }
      const skins={
        '01':['시즌 결산','광장 제본소','기록관',5,8,85,83,'gold','#592842','#ffe393','#ad3a7773','#ff975427','#401b4c50'],
        '02':['이적시장 마감일','마감 전신국','전신 기사',8,11,11,89,'night','#74243b','#ffc191','#5422605e','#fc513915','#320e3f50'],
        '03':['프리시즌','열린 훈련장','코치',3,2,72,49,'day','#104d49','#a6ffdb','#44d6d485','#ffe89912','#21836520'],
        '04':['리그 개막','첫 경기 개찰구','안내원',0,1,35,84,'day','#77283e','#ffdf82','#ee895e50','#ffe2750f','#9b1f4625'],
        '05':['이적시장','이적시장 환승역','역장',1,3,11,89,'gold','#1f3b63','#acefff','#1d448cd4','#1b507d3f','#1229655c'],
        '06':['오프시즌','나무 그늘 정원','정원지기',7,7,83,83,'gold','#435237','#ffe4a3','#ffb96155','#ffbf7341','#73334132'],
        '07':['리그 막판','세 칸 신호대','중계 기자',6,5,35,84,'night','#41316b','#dfcfff','#1e105676','#37247a17','#3a1e603e'],
        '08':['유스 입단 전','새 기수 맞이방','유스 코치',3,2,91,49,'day','#75395f','#ffcee5','#ff85b960','#fd9eac15','#a2457625'],
        win:['우승 확정','우승 기념 광장','서포터',0,4,35,84,'night','#712844','#ffe574','#50206447','#dc542315','#53113f37'],
        rise:['승격 확정','새 리그로 가는 길','구단 직원',5,5,35,84,'day','#134c68','#aff7ff','#44bcea7f','#edf9b80a','#09578c26'],
        down:['강등 확정','다시 시작','수석 코치',7,0,35,84,'day','#394659','#d8e1f6','#5e789ee3','#26385168','#1a294f83'],
        safe:['잔류 확정','안도의 불빛','서포터',0,7,35,84,'gold','#15534c','#baf7c8','#57bc9a72','#91d7a524','#184b4647'],
        derby:['더비 예고','경계의 거리','중계 기자',6,5,35,84,'gold','#592038','#ffcfab','#73255590','#a4234213','#180d3b55'],
        final:['결승 예고','결승으로 가는 길','중계 기자',6,4,35,84,'night','#1c3269','#feecac','#102f776a','#285dcc18','#122b624b']
      };
      const t=x=>String(x??'').trim(),esc=x=>t(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
      const arr=a=>Array.isArray(a)?a.filter(Boolean):[];
      let mood='',idKey='',session='',focusId='',rest=false,proof=null,choices=[],box=null,origin=null,cardSig='';
      const blocked=d=>!d?.club||!!d.archive||!!S.noClub||Y.matchOn?.()||yes(d.liveMatch?.match?.live)&&!yes(d.liveMatch?.match?.done);
      const scope=d=>JSON.stringify([townScope(d),d.season,d.gameDate,d.phase,!!d.archive]);
      function available(d,id){
        if(!d?.career||blocked(d)||!d.gameDate||!d.season||!evidence127(d).ids.includes(id))return false;
        if(id==='06'&&d.phase==='review'&&(!rest||mood!=='06'))return false;
        return id!=='01'||yes(d.seasonComplete)
      }
      function stamp(d){
        const m=d.market,n=d.next?.[0],s=d.status;
        const mark=x=>x&&[x.outcome,x.confirmedDate,x.wonDate,x.date,x.confirmed,x.nextDivision,x.promotedTo].join('/');
        const current=rows=>Array.isArray(rows)&&rows.filter(x=>x&&x.season===d.season&&x.club===d.club).map(mark).join('/');
        const deadline=x=>x&&typeof x==='object'?[x.date,x.day,x.deadline,x.closed,x.club,x.season].join('/'):x;
        const fixtures=[],titles=[];
        if(n?.date&&Array.isArray(d.fixtures))for(const f of d.fixtures){
          if(f&&(f.d===n.date||n.matchId!=null&&n.matchId===f.matchId))
            fixtures.push(f.o,f.h,f.c,f.l,f.s,f.r,f.done,f.postponed,f.cancelled,f.canceled,f.friendly,f.matchId)
        }
        if(Array.isArray(d.trophyRooms))for(const r of d.trophyRooms)if(Array.isArray(r?.shelves))
          for(const h of r.shelves)if(Array.isArray(h?.wins))for(const w of h.wins)
            if(w&&w.season===d.season&&w.club===d.club)titles.push(h.name,r.date,h.date,mark(w));
        const mine=d.phase==='review'&&Array.isArray(d.table)&&d.table.find(x=>yes(x?.mine));
        // A date can receive a second phase, result or fixture before a new version arrives.
        return [d.archive,d.phase,d.seasonComplete,mark(s),s?.played,s?.remaining,s?.position,s?.points,current(d.careerSeasons),current(d.seasonLines),d.youth?.intakeDays,
          deadline(m?.deadline),deadline(d.deadline),m?.closed,d.deadlineToday,m?.deadlineToday,deadline(d.transferDeadline),
          deadline(d.transferWindow?.deadline),d.transferWindow?.closed,d.transferWindow?.deadlineToday,m?.club,m?.season,
          n?.friendly,n?.league,n?.matchId,n?.res,n?.date,n?.stage,n?.compRound,n?.compStage,n?.phase,n?.done,n?.canceled,
          n?.stageName,n?.roundName,n?.oppColor,n?.cancelled,n?.postponed,d.clubId,
          d.careerSeasons?.length,d.seasonLines?.length,d.trophyRooms?.length,d.cups?.length,d.rivalsFierce?.length,
          Array.isArray(d.cups)&&d.cups.map(mark).join('/'),Array.isArray(d.rivalsFierce)&&d.rivalsFierce.map(x=>x?.name||x).join('/'),
          fixtures.join('/'),titles.join('/'),mine?.pos,mine?.points,d.squad?.length,m?.arrivals?.length,m?.departures?.length].join('~')
      }
      function caption(k,d,a){
        if(k==='01')return yes(d.seasonComplete)&&d.season?d.season+' 결산':'결산 준비 중';
        if(k==='02')return '오늘 마감';
        if(k==='05')return '마감 '+Math.round((Date.parse(a.deadline)-Date.parse(t(d.gameDate).slice(0,10)))/86400000)+'일 전';
        if(k==='07')return '리그 '+a.left+'경기 남음';
        if(k==='08')return '유스 입단 '+Number(d.youth.intakeDays)+'일 전';
        if(k==='derby'||k==='final')return (k==='derby'?'더비':'결승')+' D−'+a.days;
        return skins[k][0]
      }
      function stop(){
        dismiss(false);
        if(root){
          by('sm127Pin')?.remove();delete root.dataset.sm127;
          for(const name of ['--sm-ink','--sm-trim'])root.style.removeProperty(name)
        }
        mood=idKey=session=focusId=cardSig='';rest=false;proof=null;choices=[]
      }
      function dismiss(back=true){
        if(box){const q=box;box=null;q.close();q.remove()}
        if(back&&origin?.isConnected)origin.focus({preventScroll:true});
        origin=null;focusId=cardSig=''
      }
      function repin(){
        by('sm127Pin')?.remove();
        if(!mood||!root)return;
        const k=mood,d=S.data;
        const tag=({'01':'rc','02':'buy','03':red9()?'':'sq','05':'buy','08':'academy',win:'rc',down:'sq',safe:'pub'})[k];
        const pin=document.createElement(tag?'i':'button');
        pin.id='sm127Pin';pin.dataset.sm=k;
        if(tag){
          pin.setAttribute('aria-hidden','true');root.querySelector('.pt-'+tag).append(pin);return
        }
        const spot=home9Spot(k,d),away=k==='04'&&d.next?.[0]?.home===false;
        const [x,y]=red9()&&spot?[spot[0]/9,(spot[1]-28.375)/5.0625]:
          away?[12,80]:({derby:[22,82],final:[45,81],'06':[80,81],'07':[40,67]})[k]||skins[k].slice(5,7);
        pin.type='button';pin.className='q11Solo';pin.dataset.q11='event';
        pin.setAttribute('aria-label',skins[k][1]+' · '+skins[k][0]);pin.setAttribute('aria-expanded','false');
        pin.style.left=x+'%';pin.style.top=y+'%';root.querySelector('.pt-places').append(pin)
      }
      function link11(k,p,from){
        const d=S.data;
        if(!root||document.hidden||blocked(d)||scope(d)!==session||!choices.includes(k))return;
        const now=evidence127(d);
        if(!now.ids.includes(k)&&now.event!==k&&!(k==='win'&&by('wtParade')))return;
        if(!p){open(k,from);return}
        if(mood===k&&card(k,d,now).paths.includes(p))navigate(p,d,from)
      }
      function sync(d,mode,busy,finish){
        if(mode!=='map'||busy||blocked(d)){if(idKey||session)stop();return}
        const owner=scope(d);
        if(session!==owner){stop();session=owner}
        const a=proof=evidence127(d),ids=a.ids.slice(),match=a.matchDay||finish;
        if(!ids.includes('06')||match||a.event)rest=false;
        // An explicit replay of the existing trophy parade uses this same celebration.
        const event=by('wtParade')&&city.value?.story?.cups?.length?'win':a.event;
        if(event&&!match)ids.unshift(event);
        if(rest&&ids[0]==='01'&&ids.includes('06'))ids.unshift(...ids.splice(ids.indexOf('06'),1));
        mood=match?'':ids[0]||'';
        const exposed=match?ids.filter(k=>['01','02','04'].includes(k)):ids;
        choices=exposed;
        const key=JSON.stringify([owner,mood,ids,match,a.days,a.left,a.deadline,a.title,a.opp,a.league,a.awayColor,d.seasonComplete,d.youth?.intakeDays,city.value?.park]);
        if(box&&(!choices.includes(focusId)||match&&key!==idKey))dismiss(false);
        if(key!==idKey){
          idKey=key;repin();
          if(mood){
            root.dataset.sm127=mood;root.style.setProperty('--sm-ink',skins[mood][8]);root.style.setProperty('--sm-trim',skins[mood][9])
          }else{delete root.dataset.sm127;root.style.removeProperty('--sm-ink');root.style.removeProperty('--sm-trim')}
          if(box&&origin&&!origin.isConnected)origin=by('ycenter')
        }
        if(box)fill();
      }
      function light(v){
        if(!mood||!world.autoLight127())return v;
        return {...v,hour:skins[mood][7]}
      }
      function ink(g,model,kit,accent,park,winter,corridor=false){
        const k=model.mood,skin=skins[k];if(!skin)return;
        g.save();
        const wash=g.createLinearGradient(0,0,0,563);
        wash.addColorStop(0,skin[10]);wash.addColorStop(.42,skin[11]);wash.addColorStop(1,skin[12]);
        if(k==='derby'&&/^#[0-9a-f]{6}$/i.test(model.other||'')){
          const tint=g.createLinearGradient(0,0,900,0);
          tint.addColorStop(0,kit+'22');tint.addColorStop(.5,'transparent');tint.addColorStop(1,model.other+'22');
          g.fillStyle=tint;g.fillRect(0,0,900,563)
        }
        if(corridor)g.globalAlpha=.29;
        g.fillStyle=wash;g.fillRect(0,0,900,563);
        g.restore()
      }
      function decor(){
        return {mood,parade:!!by('wtParade'),days:proof?.days||0,left:proof?.left||0,other:proof?.awayColor||'',quiet:['01','06','down'].includes(mood)}
      }
      const buttons={
        report:'시즌 결산 열기',timeline:'시즌 연표',annual:'구단 연감',compare:'시즌 결산',years:'타임머신 열기',rest:'쉬어 가기',back:'결산으로',
        'desk@ledger':'이적 장부 보기',market:'구단 재정','desk@alert':'계약 관리','squad@list':'선수 수첩','squad@mins':'출전 시간',
        matches:'다음 일정',game:'매치센터 열기',nsp:'보강 계획',landscape:'풍경 보기',predict:'리그 현황 보기',rival:'순위 경쟁',
        album:'유스 앨범 열기',youth:'아카데미',debut:'1군 데뷔',parade:'우승 퍼레이드',trophy:'트로피룸',growth:'성장 기록',club:'다음 상대',comps:'참가 대회'
      };
      function card(k,d,a){
        const v=city.value?.story,n=d.next?.[0],report=document.querySelector('.mode[data-mode="report"]');
        const complete=yes(d.seasonComplete)&&!!d.season;
        const mine=r=>r&&(!r.club||r.club===d.club)&&(!r.season||r.season===d.season)&&(!r.career||r.career===d.career)&&!r.predicted&&!r.projected&&!r.guess&&!r.uncertain;
        const record=arr(d.table).find(r=>yes(r.mine)&&mine(r))||(mine(d.status)?d.status:{});
        const counts=(value,zero)=>/^\d+$/.test(String(value))&&Number.isSafeInteger(+value)&&(zero||+value>0);
        const review=complete&&choices.includes('01'),mayRest=review&&!a.event&&!a.matchDay&&!by('wtParade')&&choices.includes('06');
        const row=(text,detail,...paths)=>({text,detail,paths:paths.filter(Boolean)});
        const finalFacts=[counts(record.pos??record.position)?'리그 '+(record.pos??record.position)+'위':'',counts(record.points,true)?'승점 '+record.points:''].filter(Boolean).join(' · ');
        const meeting=n?.opp&&n?.date?[day(n.date),n?.home===true?'홈':n?.home===false?'원정':'',t(n.opp)].filter(Boolean).join(' · '):'';
        const ledgers=Array.isArray(d.market?.arrivals)||Array.isArray(d.market?.departures);
        const clock=a.deadline?day(a.deadline)+' 마감':'';
        switch(k){
          case '01':
            if(!complete)return row('시즌 기록을 정리하고 있어요.','결산이 준비되면 이곳에서 펼쳐 보세요.','growth','years');
            return row(d.season+' 시즌 결산이 준비됐어요.',finalFacts||'어느 장부터 펼쳐 볼까요?',report&&!report.disabled?'report':'compare',
              report&&!report.disabled&&by('rsubs')?.querySelector('[data-rv="timeline"]')?'timeline':'','annual',mayRest&&!rest?'rest':'');
          case '02':return row('오늘은 이적시장 마감일이에요.',clock+(!ledgers?' · 거래 기록 아직 없음':''),'desk@ledger','market','desk@alert');
          case '03':return row('훈련장 문을 활짝 열었어요.',arr(d.squad).length?'새 시즌을 함께할 얼굴을 볼까요?':'선수 명단을 기다리고 있어요.',
             ...(arr(d.squad).length?['squad@list','squad@mins','matches']:['matches','squad@list']));
          case '04':return row(n?.home===false?'첫 리그 경기로 떠나는 길이에요.':'우리 팀의 첫 리그 경기예요.',meeting,'game','matches','squad@list');
          case '05':return row('마감이 가까워졌어요.',clock+(!ledgers?' · 거래 기록 아직 없음':''),'desk@ledger','nsp','market');
          case '06':return row('그늘에서 잠깐 쉬어 가세요.','조용한 거리에서 지난 시즌을 돌아봐요.',
             ...(world.coinYears(d)?.some(y=>y?.season&&y.season!==d.season)?['years','annual','landscape']:['landscape','annual','years']),mayRest?(rest?'back':'rest'):'');
          case '07':return row('리그 '+a.left+'경기가 남았어요.',arr(d.table).some(x=>yes(x.mine))?'주변 팀과 승점을 비교해 보세요.':'다음 경기 일정을 확인해 보세요.',
             ...(arr(d.table).some(x=>yes(x.mine))?['predict','matches','rival']:['matches']));
          case '08':return row('새 기수를 맞을 준비를 하고 있어요.',caption(k,d,a),...(v?.debut?.length?['album','youth','debut']:['youth','album']));
          case 'win':return row((a.title||d.season)+' 우승을 축하해요!','기념 광장에 응원단이 모였어요.','parade','trophy',review?'report':'growth');
          case 'rise':return row('한 단계 더 높은 무대로 올라갑니다.',a.league?'다음 리그 · '+a.league:'새 시즌을 준비해요.','growth','years',review?'report':'predict');
          case 'down':return row('우리의 응원은 계속됩니다.','한 걸음씩, 이곳에서 다시 시작해요.','annual','growth',review?'report':'squad@list');
          case 'safe':return row('잔류가 확정됐어요.','마을 사람들이 안도의 한숨을 돌려요.','predict','growth',review?'report':'annual');
          case 'derby':return row('더비를 앞두고 있어요.',meeting,'game','club','matches');
          case 'final':return row('결승으로 가는 길에 불이 켜졌어요.',meeting,'game','matches','comps')
        }
      }
      function fill(){
        const k=focusId,d=S.data,s=skins[k];if(!box||!s)return;
        const data=card(k,d,proof),items=data.paths,colors=world.weather13();
        const sig=JSON.stringify([idKey,k,data,colors.s]);if(sig===cardSig)return;
        cardSig=sig;const last=box.querySelector(':focus')?.dataset;
        const theme=k==='05'||k==='02'?(colors.s==='winter'?' · 겨울':colors.s==='summer'?' · 여름':''):'';
        const pos=(s[3]%3*50)+'% '+(Math.floor(s[3]/3)*50)+'%';
        const act=(p,i)=>'<button type="button" data-path="'+p+'"'+(!i?' class="sm-main"':'')+'>'+buttons[p]+(!i?'　▶':'')+'</button>';
        box.style.setProperty('--panel127',s[8]);box.style.setProperty('--tone127',s[9]);
        box.innerHTML='<div class="sm-title">'+sprite(s[4])+'<div><small>'+s[0]+theme+'</small><strong id="sm127Name">'+s[1]+'</strong></div><button type="button" aria-label="닫기" data-exit>×</button></div>'+
          (choices.length>1?'<nav aria-label="함께 열리는 장소">'+choices.map(n=>'<button type="button" data-open="'+n+'" aria-pressed="'+(n===k)+'">'+skins[n][0]+'</button>').join('')+'</nav>':'')+
          '<div class="sm-story" aria-hidden="true" style="background-position:'+pos+'"></div>'+
          '<div class="sm-voice"><i aria-hidden="true" style="background-position:'+pos+'"></i><div><b>'+s[2]+'</b><p>'+esc(data.text)+'</p><p>'+esc(data.detail)+'</p></div></div>'+
          '<div class="sm-actions">'+items.map(act).join('')+'</div>';
        if(last)box.querySelector(last.open?'[aria-pressed=true]':last.path?'.sm-main':'[data-exit]')?.focus({preventScroll:true})
      }
      function open(k,from){
        if(!choices.includes(k)||box||!root||scope(S.data)!==session||document.querySelector('dialog[open]'))return;
        origin=from;focusId=k;
        const q=box=document.createElement('dialog');q.id='sm127Panel';q.setAttribute('aria-labelledby','sm127Name');
        q.className=skins[k][5]>55?'sm-left':'sm-right';root.append(q);
        q.addEventListener('cancel',e=>{e.preventDefault();dismiss()});
        q.addEventListener('click',e=>{
          const b=e.target.closest('button');
          if(e.target===q||b?.hasAttribute('data-exit')){dismiss();return}
          if(!b)return;
          const d=S.data;
          if(!d||document.hidden||blocked(d)||scope(d)!==session){dismiss(false);return}
          const now=evidence127(d),allowed=n=>now.ids.includes(n)||now.event===n||n==='win'&&!!by('wtParade');
          if(!allowed(focusId)){dismiss();draw();return}
          if(b.dataset.open){
            if(!allowed(b.dataset.open)){dismiss();draw();return}
            focusId=b.dataset.open;proof=now;fill();return
          }
          const path=b.dataset.path;
          if(!path||!card(focusId,d,now).paths.includes(path)){dismiss();draw();return}
          const from=origin;dismiss(false);navigate(path,d,from)
        });
        fill();q.showModal();q.querySelector('.sm-main')?.focus({preventScroll:true})
      }
      function navigate(p,d,from){
        if(p==='rest'||p==='back'){rest=p==='rest';idKey='';draw();return}
        if(p==='landscape'){scenery6(true);return}
        if(p==='parade'){world.festival();return}
        if(['report','timeline'].includes(p)){
          if(!yes(d.seasonComplete)||!d.season)return;
          const button=document.querySelector('.mode[data-mode="report"]');
          if(button&&!button.disabled){
            overview=false;go('@report');
            by('rsubs')?.querySelector('[data-rv="'+(p==='report'?'home':'timeline')+'"]')?.click();draw();return
          }
          p='compare'
        }
        if(['compare','growth','debut','years','album','annual'].includes(p)){
          const page=({compare:'growth',debut:'growth',album:'youth'})[p]||p;
          world.open(page,from);
          if(p==='compare'||p==='debut')by('ptWorldBook')?.querySelector('[data-w="log:'+(p==='debut'?3:4)+'"]')?.click();
          return
        }
        overview=false;go(p);draw()
      }
      return {sync,available,decor,light,ink,stop,stamp,mood:()=>mood,repin,link11,
        list11:()=>choices.map(k=>[k,skins[k][1]]),
        brief11:()=>mood&&proof?[skins[mood][1],caption(mood,S.data,proof),proof.deadline,proof.left]:[]}

    })();
    const coins=coinStudio(Y);



    function render(r,key){
      const d=S.data;
      if(special||html.dataset.uiskin!=='pixel-town'||!d||!d.club||S.noClub||!r||!on()){
        if(root)close();return;
      }
      freshTown(d);
      if(!root)mount();
      roomNow=r.k;
      const n=houses.indexOf(r.k);
      const report=key==='@report';
      const reviewMenu=by('ptReport'), selectedPage=S.rvPage||'home';
      if(reviewMenu.hidden!==!report)reviewMenu.hidden=!report;
      if(report)for(const item of reviewMenu.children)item.classList.toggle('sel',item.dataset.page===selectedPage);
      const reportLabel=report?reviewMenu.querySelector('button.sel')?.textContent:'';
      if(root.classList.contains('pt-review')!==!!report){root.classList.toggle('pt-review',!!report);if(stickPut)stickPut();}   /* pt-stick-v1b: re-read the kept strip */
      if(n<0){close();return;}
      const club=clean(d.club);
      if(lastClub!==club){overview=false;lastClub=club;menu(false);if(by('ftip')&&root.matches(':hover'))by('ftip').style.display='none';}
      document.querySelectorAll('.celebrate.matchres .mr-team.me b').forEach(t=>{
        const box=t.closest('.celebrate.matchres');
        box.toggleAttribute('data-pt-previous',!!t.textContent&&clean(t.textContent)!==club);
      });
      if(n)overview=false;
      if(root.dataset.zoom!==body.style.zoom){root.dataset.zoom=body.style.zoom;fit();if(stickPut)stickPut();}
      const mode=n?'room':overview||d.archive||key==='office'?'summary':'map';
      const owner11=mode==='map'?townScope(d):'';
      if(owner11!==visitOwner11){visitOwner11=owner11;visitRed11=!!(owner11&&assets9.corridor?.naturalWidth)}
      // deco10 · leave actors in their starting poses until wakeTown grants a real input.
      city.update(d,mode);
      const col=/^#[0-9a-f]{6}$/i.test(d.color||d.clubColor)?d.color||d.clubColor:'#526391';
      if(root.style.getPropertyValue('--shirt')!==col){
        root.style.setProperty('--shirt',col);
        body.style.setProperty('--pt-kit',col);
        const [red,green,blue]=col.match(/[a-f0-9]{2}/gi).map(x=>parseInt(x,16));
        body.style.setProperty('--pt-trim-color',red*.299+green*.587+blue*.114>148?'#21182e':'#fff7dc');
        const hue=Math.round(Math.atan2(Math.sqrt(3)*(green-blue),2*red-green-blue)*180/Math.PI);
        root.style.setProperty('--pt-filter',Math.max(red,green,blue)-Math.min(red,green,blue)<24?'grayscale(1)':'hue-rotate('+hue+'deg)');
      }
      root.classList.add('pt-alt');
      const me=(Array.isArray(d.table)?d.table:[]).find(row=>row&&yes(row.mine)&&(mode!=='map'||fact11(row,d)))||{};
      const status=mode==='map'&&!fact11(d.status,d)?{}:d.status||{};
      const pos=me.pos||status.position, pts=me.points??status.points;
      const desc=[pos?('리그 '+pos+'위'):'',pts!=null&&pts!==''?'승점 '+pts:''].filter(Boolean).join('  ·  ')||d.division||d.season||'오늘 요약';
      const nx=(d.next||[])[0]||{},candidate=d.liveMatch?.match||{};
      const m=candidate.home&&candidate.away&&candidate.mineHome==null&&![clean(candidate.home),clean(candidate.away)].includes(club)?{}:candidate;
      const ft=Y.mcOver?Y.mcOver(m):/full[ -]?time/i.test(m.period||'')||yes(m.done);
      const active=yes(m.live)&&!ft,ht=active&&/half[ -]?time/i.test(m.period||'');
      const match=active||ft&&m.home&&m.away&&(!m.date||day(m.date)===day(d.gameDate));
      const home=m.mineHome==null?clean(m.home)===club:yes(m.mineHome);
      const opponent=clean(match?(home?m.away:m.home):nx.opp);
      const safe=match&&Y.spoilSc?Y.spoilSc(m,1):null;
      const score=safe&&safe.hs!=null&&safe.as!=null?(home?safe.hs+' : '+safe.as:safe.as+' : '+safe.hs):'';
      const stage=ht?'HALF TIME':active?'LIVE'+(m.time?'  '+(Y.mcMinute?Y.mcMinute(m):String(m.time).split(':')[0])+'′':''):match?'FULL TIME':nx.opp&&day(nx.date)&&day(nx.date)===day(d.gameDate)?'MATCH DAY':nx.opp?'NEXT MATCH':'MATCH CENTER';
      const min=parseInt(m.time,10), goalTime=inc=>Math.max(-100,...(Array.isArray(inc)?inc:[]).filter(e=>e&&String(e.type)==='1').map(e=>parseInt(e.time,10)).filter(v=>v<=min));
      const a=goalTime(home?m.hInc:m.aInc), b=goalTime(home?m.aInc:m.hInc);
      const goal=active&&!ht&&safe&&!safe.wait&&(home?safe.hs:safe.as)>0&&a>b&&min-a<=4;
      const conceded=active&&!ht&&safe&&!safe.wait&&(home?safe.as:safe.hs)>0&&b>a&&min-b<=4;
      const state=ht?'ht':goal?'goal':active?'live':match?'ft':'pre';
      stand.sync(d,mode,!!(active||safe?.wait||(yes(candidate.live)&&!yes(candidate.done)&&!/^full[ -]?time$/i.test(candidate.period||''))));
      if(active||Y.matchOn?.())freezeTown();
      html.classList.toggle('pt-pause',calm()||active);
      world.sync(d,mode,!!(Y.matchOn?.()||active||safe?.wait||yes(candidate.live)&&!yes(candidate.done)&&!/^full[ -]?time$/i.test(candidate.period||'')));
      const smBusy127=!!(Y.matchOn?.()||active||safe?.wait||yes(candidate.live)&&!yes(candidate.done)&&!ft);
      busy9=smBusy127;
      if(mode!=='map'||busy9)clearHome9();
      season127.sync(d,mode,smBusy127,match);
      street(d,mode==='map'&&!Y.matchOn?.()&&!active&&!safe?.wait&&!yes(candidate.live));
      const at=rooms().curKey(),tag=flat(r).find(t=>t[0]===key)||flat(r).find(t=>t[0]===at);
      const label=String(tag?tag[1]:r.n).replace(/^[^가-힣A-Za-z0-9]+/u,'');
      set('ptClub',club);set('ptRank',d.division&&pos?d.division+' '+desc.replace(/^리그 /,''):desc);set('ptDate',day(d.gameDate)||d.season||'야고비');
      set('ptStatus',by('liveText')?.textContent||'야고비');
      badge(d,club,col);
      const occasion=!match&&mode==='map'&&fixtureArt(d);
      const matchLabel6=occasion?({cup:'컵 경기',final:'결승전',europe:'유럽 대회'})[occasion]:
        !match&&mode==='map'&&city.value?.derby?(city.value.derby==='DERBY DAY'?'더비 경기':'라이벌전'):
        ({'HALF TIME':'하프타임','FULL TIME':'경기 종료','MATCH DAY':'오늘 경기','NEXT MATCH':'다음 경기','MATCH CENTER':'경기 안내'})[stage]||stage.replace(/^LIVE/,'경기 중');
      const away7=!match&&mode==='map'&&!Y.matchOn?.()&&world.awayBoard(d,nx);
      set('ptStage',away7&&!occasion&&!city.value?.derby?(stage==='MATCH DAY'?'오늘의 원정':'다음 원정'):matchLabel6);set('ptOpp',opponent?(score?score+'  ':'vs ')+opponent:'다음 경기 미정');
      by('ptOpp').classList.toggle('pt-long',by('ptOpp').textContent.replace(/[A-Za-z0-9 ]/g,'').length>6||by('ptOpp').textContent.length>12);
      set('ptFixture',!match&&nx.opp&&day(nx.date)?day(nx.date).slice(5)+(occasion==='final'?(fixtureHome(nx)?' 홈 관중 입장':fixtureHome(nx)===false?' 응원단 출발':' 결승전'):yes(nx.home)?' 홈':nx.home===false?' 원정':''):'');
      const ticket6=by('ptStage').parentElement;
      // A route motif, never a guessed town, venue or departure time.
      ticket6.toggleAttribute('data-rail7',away7);
      ticket6.dataset.event6=match?(active?'live':'result'):!nx.opp?'unknown':day(nx.date)&&day(nx.date)===day(d.gameDate)?fixtureHome(nx)===true?'home':fixtureHome(nx)===false?'away':'today':'next';
      const hudKnown9=hud9(d,mode,pos,pts,nx,match,away7,opponent);
      live8(mode==='map'&&active,{score,min:Y.mcMinute?Y.mcMinute(m):Number.isFinite(min)?min:null,ht,goal,conceded,opponent});
      quiet11.sync(d,mode,smBusy127);
      ticket6.title=[by('ptStage').textContent,by('ptOpp').textContent,by('ptFixture').textContent,hudKnown9===false?'':clean(match?m.comp:nx.comp)].filter(Boolean).join(' · ');
      set('ptKick',match&&ft?'경기 결과  ▶':'매치센터  ▶');
      ticket6.setAttribute('aria-label',ticket6.title+' · '+(match&&ft?'경기 결과':'매치센터'));
      set('ptKicker',report?'시즌 결산':n===1?stage:['오늘','중계석','라커룸','분석실','이적 사무실','구단 박물관','서포터스 펍'][n]);
      set('ptTitle',report?reportLabel||'시즌 결산':key!=='game'?label:goal?'우리 팀 득점!':conceded?'상대 팀 득점':ht?'하프타임':active?'경기 중':match?'경기 종료':'다음 경기');
      set('ptGame',opponent?(score?score+'  ':'vs ')+opponent:desc);
      set('ptNext',match?[m.comp,ht?'하프타임':ft?'경기 종료':m.time].filter(Boolean).join(' · '):[day(nx.date),nx.comp||d.division].filter(Boolean).join(' · '));
      if(mode==='map'&&!smBusy127&&world.autoLight127()){
        const v=season127.light(world.weather13());
        root.dataset.time=v.hour;set('wtClimate',({winter:'겨울',spring:'봄',summer:'여름',fall:'가을'})[v.s]+' · '+({gold:'노을',night:'야간',day:'낮'})[v.hour]+'  ▾')
      }
      const hasWin=by('winBtns')&&!by('winBtns').hidden;
      const win=by('ptWin');if(win.hidden!==!hasWin)win.hidden=!hasWin;root.classList.toggle('pt-has-win',!!hasWin);

      for(const btn of by('ptDock').children){
        const sel=btn.dataset.pt===r.k&&mode!=='summary';btn.classList.toggle('sel',sel);
        if(sel&&!btn.hasAttribute('aria-current'))btn.setAttribute('aria-current','page');else if(!sel&&btn.hasAttribute('aria-current'))btn.removeAttribute('aria-current');
      }
      if(root.hasAttribute('data-scenery')&&(mode!=='map'||active||Y.matchOn?.()||sceneryOwner6!==townScope(d)))scenery6(false,false);
      if(body.dataset.pt!==mode)body.dataset.pt=mode;if(body.dataset.ptRoom!==r.k)body.dataset.ptRoom=r.k;if(body.dataset.ptState!==state)body.dataset.ptState=state;
      let show=false;
      try{show=places.update({d,key:report?'rv-'+selectedPage:key,mode,label:report?reportLabel:label,state,match,club,col});}
      catch(err){console.warn('Pixel Town pages fallback',err);fail();return;}
      coins.sync(d,mode,!!(Y.matchOn?.()||active||safe?.wait||yes(candidate.live)&&!yes(candidate.done)&&!ft));
      places.faces(active);
      const entrance=show&&!report&&Object.hasOwn(doors,key);
      body.toggleAttribute('data-pt-hall',entrance);
      if(entrance){
        enter(key);
        const hall=by('ptHall'),light=world.weather13().hour;
        if(hall.dataset.light!==light)hall.dataset.light=light
      }
      if(show&&!entrance&&paintKey){paintKey='';by('ptWorld').replaceChildren()}
      if(mode!=='summary'&&(!show||entrance))art(n?scenes[n]:city.scene,n===1&&goal?2:bands[n],col);
    }
    function paint(r,key){
      try{render(r,key);}catch(err){console.warn('Pixel Town fallback',err);fail();}
    }
    return {paint,close,connectFaces:places.connect,pauseCoins:coins.pause,seasonStamp:d=>season127.stamp(d)+'~'+coins.stamp10(d)};
  })();

window.YgTown={
 draw,tick,
 start(recover){
  if(active)return;
  motionAt=-Infinity;motionData='';
  active=true;fail=()=>{const st=window.YG&&YG.state;if(st&&(st.fails||st.offline)){stamp='';return}if(active){window.YgTown.stop();recover()}};   // fable 9.3 S-2: FM away/restarting = keep the theme, retry on next tick
  const css=style=document.createElement('link');css.rel='stylesheet';css.href='/v6-pixel-town.css?v=7025';
  css.onerror=()=>{if(style===css)fail()};
  css.onload=()=>{
   if(!active||style!==css)return;
   if(getComputedStyle(document.documentElement).getPropertyValue('--pt-ready').trim()!=='7025'){fail();return}
   ready=true;
   if(!/[?&](mini|overlay|note|win)=/.test(location.search)){attach('addEventListener');draw()}else pixelTown.connectFaces()
  };
  document.head.appendChild(css);
 },
 stop(){if(!active)return;active=false;ready=false;stamp='';attach('removeEventListener');cancelAnimationFrame(raf);raf=0;pixelTown.close();style?.remove();style=null;document.documentElement.classList.remove('pt-pause')}
};
})();
