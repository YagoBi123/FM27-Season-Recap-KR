// brief channel end-to-end, auto-follow caps/expiry, scout@follow nav, ★ in 리그 이적시장
const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1280,height:1000}});const errs=[];pg.on('pageerror',e=>errs.push(String(e).slice(0,200)));
await pg.addInitScript("try{localStorage.setItem('yagobi.whatsnew','9.9.9')}catch(e){}");
await pg.goto('http://127.0.0.1:27027/');await pg.waitForTimeout(2500);
await pg.evaluate(()=>Promise.all(['follow','brief'].map(n=>new Promise(r=>window.YG.loadMod(n,r)))));
const r=await pg.evaluate(()=>{var Y=window.YG,S=Y.state,F=Y.mods.follow,d0=JSON.parse(JSON.stringify(S.data)),out={};d0.liveMatch=null;S.data=d0;var toasts=[];var t0=Y.toast;Y.toast=function(i,t){toasts.push(t);};
 localStorage.removeItem(Y.careerKey(d0,'follow'));S.fwF=null;S.fwD=null;
 var M=Y.scModel(d0),x=M.pool[0];
 // auto-follow 12 → 10 kept
 var ok=0;M.pool.slice(0,12).forEach(function(p){if(Y.follow.auto(d0,p.key,{name:p.name,club:p.club},{why:'안 산 후보'}))ok++;});out.autoOk=ok;
 var FF=F._get(d0);out.autoCount=Object.keys(FF.p).filter(function(k){return FF.p[k].auto;}).length;
 // manual follow of an auto one clears auto
 F.follow(d0,'p',M.pool[0].key,{name:M.pool[0].name});out.manualClears=!F._get(d0).p[M.pool[0].key].auto;
 F.follow(d0,'c',d0.table[0].team,{name:d0.table[0].team});
 // a big event: club change for pool[1]
 var d1=JSON.parse(JSON.stringify(d0));d1.gameDate='2028-10-28';var p1=d1.scouting.filter(function(p){return Y.cleanName(p.name)===M.pool[1].name;})[0];if(p1)p1.club='Northgate FC';S.scM=null;S.data=d1;F.tick(d1);
 out.pend=F._get(d1).pend.length;
 // our match ends → brief builds from providers
 var d2=JSON.parse(JSON.stringify(d1));d2.gameDate='2028-10-29';d2.recent=[{date:'2028-10-29',comp:'프리미어 리그',opp:'첼시',home:false,league:true,res:'W',gf:2,ga:0}].concat(d1.recent);
 Y.mods.brief.tick(d1);S.data=d2;Y.mods.brief.tick(d2);
 var bs=JSON.parse(localStorage.getItem(Y.careerKey(d2,'brief'))||'{}');out.briefTop=(bs.cur&&bs.cur.top||[]).map(function(x){return x.ic+' '+x.h.replace(/<[^>]+>/g,'')+' | '+x.s;});out.briefMore=(bs.cur&&bs.cur.more||[]).map(function(x){return x.ic+' '+x.h.replace(/<[^>]+>/g,'');});
 out.pendAfter=F._get(d2).pend.length;out.toasts=toasts;
 // expiry after a year
 var d3=JSON.parse(JSON.stringify(d2));d3.gameDate='2029-10-30';S.scM=null;S.data=d3;F.tick(d3);var F3=F._get(d3);out.autoAfterYear=Object.keys(F3.p).filter(function(k){return F3.p[k].auto;}).length;out.manualKept=!!F3.p[M.pool[0].key];
 Y.toast=t0;S.data=d2;return out;});
// nav from briefing
await pg.evaluate(()=>{window.YG.state.scTab='rank';});
await pg.evaluate(()=>{var b=document.querySelector('#yb-wrap [data-ybgo="scout@follow"]');if(b)b.click();else window.YG.navGo&&window.YG.navGo('scout@follow');});await pg.waitForTimeout(600);
r.navTab=await pg.evaluate(()=>window.YG.state.scTab+' / '+!!document.querySelector('#view-scout .fw-cols'));
// league window stars
await pg.evaluate(()=>{var Y=window.YG,S=Y.state,F=Y.mods.follow,d=S.data;F.follow(d,'c',d.stats.transfers[2].team,{name:d.stats.transfers[2].team});});
await pg.evaluate(()=>{var b=document.querySelector('[data-view="market"]');if(b)b.click();});await pg.waitForTimeout(800);
r.stars=await pg.evaluate(()=>document.querySelectorAll('.fw-mk').length);
await pg.addStyleTag({content:'#toasts{display:none!important}'});
const lw=await pg.$('.lwindow');if(lw)await lw.screenshot({path:'/tmp/fw/lwindow.png'});
await pg.evaluate(()=>{var b=document.querySelector('[data-view="now"]');if(b)b.click();});await pg.waitForTimeout(800);
const yb=await pg.$('#yb-wrap');if(yb)await yb.screenshot({path:'/tmp/fw/brief.png'});
console.log(JSON.stringify(r,null,1),'errors',JSON.stringify(errs));await b.close();})();
