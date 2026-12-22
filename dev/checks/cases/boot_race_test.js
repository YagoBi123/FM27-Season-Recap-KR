// boot-race-v1: the race card is built only from the scorer card's checked league rows, for four match minutes after our goal
const fs=require('fs'),L=process.argv[2],src=fs.readFileSync(L+'/mod-infm.js','utf8');
function grab(name){const i=src.indexOf('  function '+name+'(');if(i<0)throw new Error(name);let d=0,j=src.indexOf('{',i);for(let k=j;k<src.length;k++){if(src[k]==='{')d++;else if(src[k]==='}'){d--;if(!d)return src.slice(i,k+1);}}}
let ok=true;const is=(c,t)=>{if(!c){ok=false;console.log('FAIL',t);}};
let clock=1;const Y={mcMinute:()=>clock},cn=s=>String(s||'').trim(),ln=s=>cn(s).split(' ').pop(),boardText=(s,n)=>String(s||'').slice(0,n);
var BOOT=null,BOOTQ=null;var S={lastData:{}};eval(grab('bootKeep')+grab('bootCard'));
const m={date:'2027-03-01',home:'첼시',away:'레이턴 오리엔트',mineHome:false,aMen:[{name:'Che Adams',goals:1,id:'x'}]},d={club:'레이턴 오리엔트',squad:[{name:'Che Adams',id:12}]};
const g=[{rk:1,n:'Haaland',team:'MCI',v:20},{rk:2,n:'Dowman',team:'ARS',v:17},{rk:2,n:'Roque',team:'BHA',v:17},{rk:2,n:'Che Adams',team:'LEY',v:17,me:true},{rk:5,n:'Isak',team:'LIV',v:15}];
is(bootCard(d,m,'#111111','#222222')===null,'no card before a goal');
Y.mods={fjcard:{race:()=>({g:g.slice(0,3),league:'EPL'})}};
bootKeep({rank:{cup:true,race:{g}}},m);is(BOOT===null,'not in a cup');bootKeep({rank:{race:{g:g.slice(0,2)}}},m);is(BOOT===null,'not without our player');
bootKeep({rank:{league:'EPL',race:{g}}},m);const c=bootCard(d,m,'#111111','#222222');
is(c&&c.k==='boot'&&c.boot.length===5&&c.boot[0].gap===0&&c.boot[3].gap===3&&c.boot[3].me&&c.boot[3].today===1&&c.boot[3].v===17&&!c.added&&c.boot[3].f==='/img/face/12','rows, same-day board shown as read '+JSON.stringify(c&&c.boot[3]));
is(c.tag==='EPL 득점왕 레이스'&&/Adams 17골 · 2위/.test(c.main)&&c.sub==='1위와 3골 차'&&c.rows.length===3,'fallback words '+c.main);
clock=6;is(bootCard(d,m)===null,'gone after four minutes');clock=15;const q=bootCard(d,m);is(q&&q.boot.length===3&&/Haaland 20골로 선두/.test(q.main),'quiet spell card without our man');clock=19;is(bootCard(d,m)===null,'quiet card ends at 19');
const fj=fs.readFileSync(L+'/mod-fjcard.js','utf8');is(/race: raceRows/.test(fj)&&/boardsFor\(d,''\)\.filter\(current\)/.test(fj),'race reads the checked board');clock=3;is(bootCard(d,Object.assign({},m,{away:'x'}))===null,'another match');
is(/rank\.race=rank\.race\|\|\{\}/.test(fs.readFileSync(L+'/mod-fjcard.js','utf8')),'rows come from the scorer card board');
BOOT=null;clock=1;S.lastData={stats:{date:'2027-02-27'}};bootKeep({rank:{league:'EPL',race:{g}}},m);const c2=bootCard(d,m,'#111111','#222222');
is(c2&&c2.pre===true&&c2.added===true&&c2.boot[1].n==='Che Adams'&&c2.boot[1].v===18&&c2.boot[1].rk===2&&c2.boot[1].gap===2&&c2.boot[2].rk===3,'older board: today goal added once, order again '+JSON.stringify(c2&&c2.boot.slice(0,3).map(r=>[r.n,r.v,r.rk])));
console.log(ok?'PASS boot_race':'FAIL');process.exit(ok?0:1);
