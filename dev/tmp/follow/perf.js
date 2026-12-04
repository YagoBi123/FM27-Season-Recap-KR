const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const pg=await b.newPage({viewport:{width:1280,height:900}});
await pg.addInitScript("try{localStorage.setItem('yagobi.whatsnew','9.9.9')}catch(e){}");
await pg.goto('http://127.0.0.1:27027/');await pg.waitForTimeout(2500);
await pg.evaluate(()=>new Promise(r=>window.YG.loadMod('follow',r)));
const r=await pg.evaluate(()=>{var Y=window.YG,S=Y.state,d0=S.data,F=Y.mods.follow;Y.toast=function(){};localStorage.removeItem(Y.careerKey(d0,'follow'));S.fwF=null;
 // fill to the caps: 30 players (scouting repeated with new names), 10 clubs
 var extra=[];for(var i=0;i<30;i++){var p=JSON.parse(JSON.stringify(d0.scouting[i%d0.scouting.length]));p.name=p.name+' '+i;extra.push(p);} d0.scouting=extra; S.scM=null;
 var M=Y.scModel(d0); M.pool.slice(0,30).forEach(function(x){F.follow(d0,'p',x.key,{name:x.name,club:x.club});}); d0.table.slice(0,10).forEach(function(r){F.follow(d0,'c',r.team,{name:r.team});});
 var ts=[];for(var k=1;k<=60;k++){var d=JSON.parse(JSON.stringify(d0));var t=new Date(Date.parse('2028-09-20')+k*864e5);d.gameDate=t.toISOString().slice(0,10);d.liveMatch=null;d.scouting.forEach(function(p,j){if((k+j)%4===0){p.apps++;p.goals+=(j%3===0?1:0);}});d.table.forEach(function(r){if(k%7===0){r.played++;r.form+='W';}});S.scM=null;S.data=d;var t0=performance.now();F.tick(d);ts.push(performance.now()-t0);}
 ts.sort(function(a,b){return a-b;});var st=localStorage.getItem(Y.careerKey(d0,'follow'));
 var t1=performance.now();Y.state.scTab='follow';var h=F.tab(S.data,Y.scModel(S.data));var tr=performance.now()-t1;
 return {median:ts[30].toFixed(2),max:ts[59].toFixed(2),storeKB:(st.length/1024).toFixed(1),tabMs:tr.toFixed(1),logs:F._get(S.data).log.length};});
console.log(JSON.stringify(r));await b.close();})();
