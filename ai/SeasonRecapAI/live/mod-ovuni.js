(function(){
'use strict';
var Y=window.YG=window.YG||{},sent='',at=0;
const ov='html.overlay',chat=ov+'.chatwin',root=ov+' body #ovRoot.gsroot';
const fan=chat+' #ovFan',strip=chat+' #ovStrip';
const feed=`${fan}>.ov-fan:not(.ovf-chip,.ov-fan-sample)`,caption=ov+'.capwin.ov-bw #ovRoot.cap';
var st=document.getElementById('ovuni-css');
if(!st)try{
const v0='var(--uin8,#16121f)',v1='var(--uin18,#5a556a)',v2='var(--uic10_14_2,#c77dff)',v3='var(--uin10,#211b2e)',v4='var(--uin38,#e8ecf4)',host=ov+'.ovuni',panel=host+':not(.capwin):not(.notewin)';
const pin=host+' .ovf-pin:not(.skn)',cap=host+' #ovRoot.cap';
const line=cap+'.st-line:not(.skn)';
st=document.createElement('style');
st.id='ovuni-css';
st.textContent=`
${panel}, ${panel} body{background:${v0}!important}
${panel} #ovRoot:not(.cap){background:${v0}!important;box-shadow:inset 0 0 0 1px ${v1}}
${panel} #ovRoot:not(.cap):before{background:${v2}!important}
${host} #ovRoot.pop #ovStrip{background:${v0}!important}
${pin}{background:${v3}!important;border-color:${v1}!important;border-left-color:${v2}!important}
${pin} .co-av{box-shadow:0 0 0 2px ${v3}, 0 0 0 3.5px ${v2}!important}
${pin} .op-h,${pin} p .con,${line} p .con{color:${v2}!important}
${pin} p,${line} p{color:${v4}!important}
${line} .cap-row{background:${v0}!important;border-color:${v1}!important;border-left-color:${v2}!important}
${line} .cap-ph .co-av{box-shadow:0 0 0 2px ${v0}, 0 0 0 4px ${v2}!important}
${line} .cap-nm b{background:${v2}!important}
${host} #ovRoot.cap:not(.skn) p.cap-o{background:${v3}!important;border-color:${v3}!important;color:var(--uin33, #b9c4da)!important}
.cappv.uni.st-a:not(.skn) p, .cappv.uni.st-c:not(.skn) p{background:${v0}!important;color:${v4}!important;border-color:${v1}!important}
${ov} #ovRoot :is(.ov-move,.ov-lines,.gs-mv,button[data-ovundo],button[data-ovdone],.ov-lines button,#ovEditSize){font-size:13px!important}
${root} .pn4 .pn4-main em:not(.gold,.cool){background:var(--yg-inset,#12382f)!important;color:var(--yg-ink,#fff)!important}
${ov} body:not(.ysw-ovset,.ysw-ovtop,[data-ys-top],[data-ys-other]) #ovRoot.gsroot .pn4-tag{background:var(--pn-lead,var(--yg-key,#243755))!important;color:var(--pn-on-lead,var(--yg-inv,#fff))!important}
${root} .pn4-tag :is(b,small,i){color:inherit!important}
${root} .pn4[data-kind=goal] :is(.pn4-main em,.pn4-list b){font-size:13px!important}
${ov} #ovRoot .ov-move{flex-wrap:wrap;gap:4px!important;
& button{padding-inline:4px!important;margin-inline:0!important}
.ov-lines button{height:24px;line-height:16px;padding-block:3px}
>span:first-child{flex:1 0 140px;word-break:keep-all}}
${chat} #ovRoot #ovStrip.ov-strip{display:grid;grid-template-columns:58px repeat(auto-fit,minmax(122px,1fr))}
${strip} .ov-tag{grid-row:span 2;min-width:0!important;padding-inline:2px;gap:3px}
${strip} .ov-st{padding:3px 5px}
${strip} .ov-st small{font-size:13px;color:#d6e0f3}
${strip} .ov-st>div{gap:3px}${strip} .ov-st em{min-width:8px}
${strip} .ov-st :is(b,span){min-width:max-content}
@container(max-width:400px){${strip} .ov-st{padding-block:1px;line-height:16px}}

#ovRoot .ht-box p{font-size:13px}
#ovRoot .fjq .r i{color:inherit!important}
html[data-y7skin=split-time] body:not(.ysw-ovset,.ysw-ovtop,[data-ys-top]) #ovRoot .pn4-ctx{background:#182865}
html[data-y7skin=yagobi-seven] body:not(.ysw-ovset,.ysw-ovchat,.ysw-ovtop,.ysw-cap,.ysw-ovgoal,[class*="ysk-ovset-"],[data-ys-top],[data-ys-other],[data-ys-cap],[data-ys-goal]) #ovRoot{
:is(.ovf-h,.pn4-tag,.gw-band,.ov-coach:not(.skn)){box-shadow:inset 3px 0 #ffbd26}
.ov-fan:not(.ovf-chip,.ov-fan-sample){background:#141b27;border-radius:3px}
.ovf-h,.pn4-head{background:var(--y7-w-band)}
.ovf-rl .fc-m:not(.don,.sys):nth-child(even){background:#ffffff07}
.ovf-pin:not(.skn){border-left-color:#ffbd26}
.pn4-list b,.gw-sc b,.cl-card .cl-top{font-variant-numeric:tabular-nums}
.pn4-tag{border-radius:0;box-shadow:inset -4px 0 #ffbd26}
.pn4-list>*:nth-child(even){background-color:#fff1}
.cl-card:not(.cl-c){border-radius:3px;box-shadow:inset 4px 0 #ffbd26}
.gw-sc b{color:#ffda75}
.gw-concede b{color:#ffde87}
.gw-concede span{color:#edf2ff}
.gw-concede{background:linear-gradient(110deg,#6d2638 38%,#142035 38%)!important;box-shadow:inset 4px 0 #ff827f}
}
html.y7-window[data-y7skin=yagobi-seven] body:not(.ysw-ovset,.ysw-ovchat,[data-ys-top],.ysw-ovtop) #ovRoot #ovStrip.ov-strip{
background:#161b25!important;color:#f6f8fc!important;font-variant-numeric:tabular-nums;border:0;box-shadow:inset 0 -1px #394354;
 .ov-tag{background:var(--y7-w-band)!important;color:#ffce55!important;justify-content:center;font-weight:850;padding-right:5px;clip-path:polygon(0 0,100% 0,85% 100%,0 100%)}
 .ov-tag i{width:5px;height:5px;background:#ff8a91}
 .ov-st{border-color:#354154}
 .ov-st small{font-size:12px;color:#cbd7e5!important;letter-spacing:0}
 .ov-st em{background:#658bc5;border-radius:1px}
 .ov-st em u{background:#ffbf38;border-radius:0}
 .ov-st b{color:#ffce55!important}
 .ov-st span{color:#c4dffc!important}
 }
`;
document.head.appendChild(st);
}catch(e){}
var doc=document.documentElement;
const has=c=>doc.classList.contains(c),chatWindow=has('chatwin');
if(chatWindow||(has('capwin')&&!has('goalwin'))){
var fitScale=function(){
var px=Math.floor(900/Math.max(1,window.devicePixelRatio||1))+'px';
if(doc.style.getPropertyValue('--ov-limit')!==px)doc.style.setProperty('--ov-limit',px);
};
fitScale();
window.addEventListener('resize',fitScale,{passive:true});
var fit=document.createElement('style');
fit.textContent=`
${chat}.ov-bw #ovRoot{width:clamp(240px,var(--ovbw),var(--ov-limit))!important}
${ov}.capwin.ov-bw body #ovRoot#ovRoot.cap:not(.cl-active){width:clamp(280px,var(--ovbw),var(--ov-limit))!important;min-width:0!important}
${caption} .cap-row{width:100%!important;min-width:0!important}
${caption} .cap-bd{min-width:0!important;overflow-wrap:anywhere}
${caption} .cap-nm{flex-wrap:wrap!important;white-space:normal!important}
${fan} .ov-fan .ovf-h{flex-wrap:wrap!important;height:auto!important;row-gap:4px}
${fan} .ov-fan,${fan} .ov-fan .ovf-h :is(b,span,small){font-size:13px}
${fan} .ov-fan :is(.fc-mo,.fc-bd.bj,.fc-bd.mgr){font-size:13px!important}
html[data-y7skin=season-pass] #ovRoot #ovChat .ov-ch .co-cat{color:#1c180e!important}
body.ysk-ovset-paper #ovRoot #ovChat .ov-coach.good{--ovc:#136439}
${chat}.ov-bh #ovRoot:has(#ovFan>.ov-fan:not(.ovf-chip,.ov-fan-sample)){max-height:none!important;overflow:hidden!important}
${chat}.ov-bh #ovFan>.ov-fan:not(.ovf-chip,.ov-fan-sample){height:min(var(--ovbh),var(--ovmx,400px))}
${feed},
${feed} :is(.ovf-row,.ovf-list){min-height:min-content!important}
${feed} .ovf-rows{
contain:size;contain-intrinsic-height:var(--ov-now,88px);min-height:var(--ov-now,88px)!important
}
${fan} .ov-fan .ovf-rl .fc-m:last-child{
&,&.don .fc-t{
-webkit-line-clamp:unset!important;white-space:normal!important;overflow-wrap:anywhere
}}
`;
document.head.appendChild(fit);
}
var chatWatch;
function watchLatest(){
var pane=document.getElementById('ovFan');
if(!pane||chatWatch||!window.ResizeObserver)return;
var latest,sizes=new ResizeObserver(function(){
if(latest)pane.style.setProperty('--ov-now',Math.ceil(latest.offsetHeight+17)+'px');
});
function follow(){
var row=pane.querySelector('.ovf-rl > :last-child');
if(row===latest)return;
sizes.disconnect();
if((latest=row))sizes.observe(row);
else pane.style.removeProperty('--ov-now');
}
chatWatch=new MutationObserver(follow);
chatWatch.observe(pane,{childList:true,subtree:true});
follow();
}
function sync(host,op){if(chatWindow&&!chatWatch)queueMicrotask(watchLatest);if(window.__pnFade)return;var now=Date.now(),msg='ov:op:'+op;if(sent!==msg||now - at>15000){sent=msg;at=now;host(msg);}}
var gauge,watched,watching;
function preview(){
if(!chatWindow||!st||document.getElementById('ovChatEdit'))return;
const link=document.createElement('link');
link.id='ovChatEdit';
link.rel='stylesheet';
link.href='/v6-ovchat-edit.css?b='+encodeURIComponent(Y.state?.data?.version||'');
link.onload=()=>{if(Y.state?.ovMove)window.__y7Source?.paint();};
st.after(link);
}
if(Y.state?.ovMove)preview();
function edit(moving,edge,barH){
if(moving)preview();
var root=document.getElementById('ovRoot');
if(!root)return;
var bar=moving&&root.querySelector('#ovHead>.ov-move,:scope.gsroot>.gs-mv');
if(!moving&&!edge){
gauge?.remove();
watching?.disconnect();
watched=null;
root.style.removeProperty('--ov-edit-h');
return;
}
if(!gauge){
gauge=document.createElement('output');
gauge.id='ovEditSize';
gauge.setAttribute('aria-label','본문 크기');
}
if(bar){
if(gauge.parentElement!==bar)bar.insertBefore(gauge,bar.querySelector('button.ov-undo,[data-ovdone]'));
root.style.setProperty('--ov-edit-h',barH+'px');
}else if(edge){
if(gauge.parentElement!==document.body)document.body.appendChild(gauge);
}else{
gauge.remove();
return;
}
function draw(){
var r=root.getBoundingClientRect(),h=bar?Math.ceil(bar.getBoundingClientRect().height):0;
if(bar&&h!==barH){barH=h;root.style.setProperty('--ov-edit-h',h+'px');}
var str=Math.round(r.width)+' × '+Math.max(0,Math.round(r.height - h))+' px';
if(gauge.textContent!==str)gauge.textContent=str;
if(!bar){
var y=r.top>=27?r.top - 27:r.bottom+3;
gauge.hidden=y+24>innerHeight||innerWidth<132;
gauge.style.top=y+'px';
gauge.style.left=Math.max(0,Math.min(r.left,innerWidth - 132))+'px';
}else{
gauge.hidden=false;
if(bar.scrollWidth>bar.clientWidth+1)gauge.hidden=true;
}
}
draw();
var node=bar||root;
if(node!==watched&&typeof ResizeObserver!=='undefined'){
watching?.disconnect();
watched=node;
watching=new ResizeObserver(draw);
watching.observe(root);
if(bar)watching.observe(bar);
}
}
Y.mods=Y.mods||{};Y.mods.ovuni={sync,edit};
})();
