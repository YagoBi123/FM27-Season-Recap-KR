// 응원 머플러 (knit-set-v1): knitted letters and cloth for the goal scene (goalfx/art-knit.js) and the big scenes (momentfx/art-knit.js).
// Turns a drawn letter into V stitches of the width w, in place: a stitch is there when its middle lies on the letter.
function stitch(d,W,w){const h=w*.875,H=d.length/4/W,a=new Uint8Array(W*H);for(let i=0;i<a.length;i++)a[i]=d[i*4+3];const on=(i,j)=>{const x=Math.round((i+.5)*w),y=Math.round((j+.5)*h+h*.32);return x>=0&&x<W&&y>=0&&y<H&&a[y*W+x]>110};
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){const p=(x+.5)/w,i=Math.floor(p),u=Math.abs(p-i-.5),q=(y+.5)/h-(.5-u)*1.3,j=Math.floor(q),v=q-j,k=(y*W+x)*4;d[k]=d[k+1]=d[k+2]=255;d[k+3]=on(i,j)?v<.17?110:u<.05||u>.46?170:255:0}}
// The same stitches as fine shade over whatever is there.
const cloth=(x,X,Y,w,h,s=9,a=.22)=>{x.save();x.beginPath();x.rect(X,Y,w,h);x.clip();x.strokeStyle='rgba(0,0,0,'+a+')';x.lineWidth=s*.2;x.beginPath();for(let r=-1;r*s*.875<h+s;r++){const y=Y+r*s*.875;for(let i=0;i*s<w;i++){const l=X+i*s;x.moveTo(l,y);x.lineTo(l+s/2,y+s*.56);x.lineTo(l+s,y)}}x.stroke();x.restore()};
