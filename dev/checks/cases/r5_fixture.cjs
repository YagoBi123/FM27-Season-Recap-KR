'use strict';
// No saved game or user profile. Use ctl(control(phase)) before creating a page.
const {fixture,club,comp}=require('./r2_mock.cjs');
const phases=['start','mid','end'],skins=['claude-classic','pixel-town','claude-white'],widths=[1920,1280,420];
const height=w=>w===1920?1080:w===1280?800:900;
const date=i=>new Date(Date.UTC(2027,7,7+10*i)).toISOString().slice(0,10);
function data(phase='mid'){
  if(!phases.includes(phase))throw Error('season phase');
  const d=fixture(),start=phase==='start',end=phase==='end',n=start?0:end?28:12;
  const games=Array.from({length:28},(_,i)=>{
    const g={date:date(i),opp:d.table[1+i%7].team,home:i%2===0,league:true,comp,time:'15:00'};
    if(i>=n)return g;
    const gf=(i*3+2)%5,ga=(i*7)%3;
    return {...g,gf,ga,res:gf>ga?'W':gf<ga?'L':'D'};
  });
  const recent=games.slice(0,n).reverse(),next=games.slice(n);
  const tot=k=>recent.reduce((a,g)=>a+g[k],0),count=r=>recent.filter(g=>g.res===r).length;
  const status={played:n,size:8,remaining:28-n,position:1,points:3*count('W')+count('D'),won:count('W'),lost:count('L'),drawn:count('D'),goalsFor:tot('gf'),goalsAgainst:tot('ga')};
  Object.assign(d,{gameDate:start?'2027-08-03':end?'2028-05-10':'2027-11-28',seasonComplete:end,
    phase:end?'review':'season',status,formation:'4-2-3-1',recent,next,fixtures:next,matches:games.slice(0,n),media:3,leagueObjective:'상위권 진입'});
  d.table.forEach((t,i)=>{
    const won=Math.max(0,status.won-i),drawn=Math.min(n-won,Math.max(0,status.drawn-(i%2))),lost=n-won-drawn;
    const gf=Math.max(0,tot('gf')-i*2),ga=n?tot('ga')+i:0;
    Object.assign(t,{played:n,won,drawn,lost,gf,ga,gd:gf-ga,points:won*3+drawn});
  });
  d.squad.forEach((p,i)=>{
    const apps=n?Math.max(0,n-Math.floor(i/2)):0;
    Object.assign(p,{apps,starts:Math.max(0,apps-i%4),minutes:apps*(90-i%8),goals:apps?i%3:0,assists:apps?i%2:0,rating:apps?p.rating:null,sharp:77+i%12,
      injured:!start&&i===3,contract:i===8?'2028-06-30':'2029-06-30',morale:i%5?'Good':'Poor',nation:'한국',card:69+i%15});
  });
  if(!start){
    d.issues=[{player:d.squad[4].name,text:'출전 시간에 대한 불만'}];
    d.injuries=[{player:d.squad[3].name,what:'발목',days:7}];
    d.market.arrivals=[{name:d.squad[6].name,player:d.squad[6].name,club:d.table[2].team,fee:'2억',date:'2027-08-12',pos:'AM (C)'}];
    d.market.departures=[{name:'서 가람',player:'서 가람',club:d.table[3].team,fee:'1억',date:'2027-08-15',pos:'DM'}];
  }
  d.careerSeasons=[{season:'2026/27',club,position:3,competition:comp,points:49},{season:d.season,club,current:true,position:status.position,competition:comp,points:status.points}];
  return d;
}
function control(phase){
  const d=data(phase);
  return {mode:'idle',date:d.gameDate,patch:{phase:d.phase,seasonComplete:d.seasonComplete}};
}
async function setup(page,skin){
  await page.addInitScript(s=>{
    let r=51217;Math.random=()=>((r=r*16807%2147483647)/2147483647);
    const opts={v6:'1','v6.tour':'1',whatsnew:'9.9.9','v6.aibox':'0',uiskin:s,'own.more':'1'};
    for(const [k,v] of Object.entries(opts))localStorage.setItem('yagobi.'+k,v);
  },skin);
}
async function ready(page,skin){
  await page.waitForFunction(s=>window.YG?.mods?.rooms?.ROOMS?.length&&window.YG.state?.data?.squad?.length&&document.documentElement.dataset.uiskin===s&&(s!=='pixel-town'||window.YgTown),skin,{timeout:20000});
  await page.evaluate(()=>document.fonts.ready);await page.waitForTimeout(550);
}
module.exports={skins,widths,height,phases,data,control,setup,ready};
