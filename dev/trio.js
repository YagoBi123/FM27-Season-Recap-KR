// Drawing helpers of 구단 다큐 (docu), 카드 섹션 (tifo) and 입장권 (tick), jacob 12-27. Shared by goalfx/art-trio.js and momentfx/art-trio.js.
// NP = the night photos of live/np-*.webp as data links, set by build.js. They are loaded before anything is drawn (CMP.PRE).
const SHOT={};for(const n in NP){const i=new Image();SHOT[n]=i;i.src=NP[n];CMP.PRE.push(i.decode())}
// A photo on the ground of the set: dark, few tones, so that the pack stays small. fade = [from, to] in parts of the width, where it comes out of the ground.
const night=(x,n,X,Y,w,h,o={})=>{const q=o.q||.5,c=document.createElement('canvas'),W=c.width=Math.round(w*q),H=c.height=Math.round(h*q),g=c.getContext('2d',{willReadFrequently:true}),i=SHOT[n],z=Math.max(W/i.width,H/i.height)*(o.zoom||1);
 g.filter='blur('+(o.blur??.6)+'px)';g.drawImage(i,(W-i.width*z)*(o.ax??.5),(H-i.height*z)*(o.ay??.5),i.width*z,i.height*z);const d=g.getImageData(0,0,W,H),G=[13,12,15],K=o.dim||.4;
 for(let y=0;y<H;y++)for(let u=0;u<W;u++){const k=(y*W+u)*4,f=o.fade?Math.max(0,Math.min(1,(u/W-o.fade[0])/(o.fade[1]-o.fade[0]))):1,b=o.floor?1-Math.max(0,(y/H-o.floor)/(1-o.floor)):1,a=K*f*Math.max(0,b);for(let j=0;j<3;j++)d.data[k+j]=G[j]+Math.round(d.data[k+j]*a/7)*7;}
 g.putImageData(d,0,0);x.imageSmoothingQuality='high';x.drawImage(c,X,Y,w,h)};
// Turns a drawn letter into small paper cards of the width s, in place. The gaps stay a little open (goal font) or are filled dark (tone given).
function cards(d,W,s,tone){const H=d.length/4/W,a=new Uint8Array(W*H);for(let i=0;i<a.length;i++)a[i]=d[i*4+3];const g=Math.max(.13,1/s),on=(i,j)=>{const x=Math.round((i+.5)*s),y=Math.round((j+.5)*s);return x>=0&&x<W&&y>=0&&y<H&&a[y*W+x]>110};
 const near=(i,j)=>on(i-1,j)||on(i+1,j)||on(i,j-1)||on(i,j+1);
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const p=x/s,q=y/s,i=Math.floor(p),j=Math.floor(q),k=(y*W+x)*4,gap=p-i<g||q-j<g,r=[1,.94,1,.88,.97][Math.floor(rnd(i*7.3+j*131.7)*5)];
  if(!on(i,j)){d[k]=d[k+1]=d[k+2]=16;d[k+3]=tone&&near(i,j)?120:0;continue}
  if(tone){const c=gap?[24,21,26]:tone.map(v=>Math.round(v*r));d[k]=c[0];d[k+1]=c[1];d[k+2]=c[2];d[k+3]=255}else{d[k]=d[k+1]=d[k+2]=255;d[k+3]=gap?0:Math.round(255*r)}}}
// A stand full of cards in one colour: only the shades and the dark gaps, over whatever is there.
const stand=(x,X,Y,w,h,s=12,seed=0)=>{x.save();x.beginPath();x.rect(X,Y,w,h);x.clip();const g=Math.max(1,s*.14);for(let j=0;j*s<h;j++)for(let i=0;i*s<w;i++){const r=rnd(i*3.7+j*97.3+seed),l=X+i*s,t=Y+j*s;x.fillStyle=r<.2?'rgba(0,0,0,.34)':r<.45?'rgba(0,0,0,.18)':r>.9?'rgba(255,255,255,.14)':'rgba(0,0,0,.04)';x.fillRect(l+g,t+g,s-g,s-g);x.fillStyle='rgba(12,8,12,.72)';x.fillRect(l,t,s,g);x.fillRect(l,t+g,g,s-g)}x.restore()};
// White waves of cards, as when a stand turns them over.
const waves=(x,X,Y,w,h,s,c)=>{for(let j=0;j*s<h;j++)for(let i=0;i*s<w;i++){const v=(i*.62+j+Math.sin(i*.21)*3.2)/12;if(v-Math.floor(v)<.46){x.fillStyle=c;x.fillRect(X+i*s,Y+j*s,s,s)}}};
// The fine lines of printed paper, and the holes of the tear line.
const print=(x,X,Y,w,h,c,n=9,A=.24)=>{x.save();x.beginPath();x.rect(X,Y,w,h);x.clip();x.strokeStyle=c;x.lineWidth=1.3;for(let k=0;k<n;k++){x.beginPath();for(let u=0;u<=w;u+=6){const y=Y+h*.5+Math.sin(u/w*TAU*1.5+k*TAU/n)*h*A*(1+.25*Math.sin(u/w*3));u?x.lineTo(X+u,y):x.moveTo(X,y)}x.stroke()}x.restore()};
const holes=(x,X,Y,h,c,s=12,r=2.6)=>{x.fillStyle=c;for(let y=Y+s;y<Y+h-s/2;y+=s){x.beginPath();x.arc(X,y,r,0,TAU);x.fill()}};
