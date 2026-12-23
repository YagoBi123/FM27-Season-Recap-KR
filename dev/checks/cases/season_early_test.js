// season-early-v1 + season-zero-v1: cards for the first league games, built only from values the page holds
const fs=require('fs'),L=process.argv[2],src=fs.readFileSync(L+'/mod-infm.js','utf8');
function grab(name){const i=src.indexOf('  function '+name+'(');if(i<0)throw new Error(name);let d=0,j=src.indexOf('{',i);for(let k=j;k<src.length;k++){if(src[k]==='{')d++;else if(src[k]==='}'){d--;if(!d)return src.slice(i,k+1);}}}
let ok=true;const is=(c,t)=>{if(!c){ok=false;console.log('FAIL',t);}};
let clock=5,half='1h';const Y={mcMinute:()=>clock,mcHalf:()=>half},cn=s=>String(s||'').trim(),ln=s=>cn(s).split(' ').pop(),boardText=(s,n)=>String(s||'').slice(0,n),boardColour=c=>c||'';
var MEN={of:null,by:{}};eval(grab('squadMan')+grab('faceOf')+grab('findRow')+grab('seasonEarlyCards'));
const men=[];const squad=[];for(let i=0;i<11;i++){men.push({name:'P'+i+' Kim'+i,rating:6.5+i/10,goals:i===10?1:0});squad.push({name:'P'+i+' Kim'+i,id:100+i,age:20+i,apps:i===10?0:1});}
const d={club:'레이턴',season:'2029/30',division:'프리미어 리그',table:[{team:'레이턴',mine:true,played:1}],squad,careerSeasons:[{season:'2025/26',club:'레이턴',position:'9위'},{season:'2026/27',club:'레이턴',position:'5위'},{season:'2027/28',club:'레이턴',position:'2위',outcome:'승격',division:'챔피언십'},{season:'2028/29',club:'레이턴',position:'12위',division:'프리미어 리그'},{season:'2029/30',club:'레이턴',position:'3위'}]};
const m={home:'레이턴',away:'번리',mineHome:true,hMen:men,aMen:[]};
let c=seasonEarlyCards(d,m);is(c.length===1&&c[0].key==='lastyr'&&c[0].big.v===12&&c[0].path.join()==='9,5,2,12'&&c[0].main==='지난 시즌 최종 순위','last season '+JSON.stringify(c));
clock=16;c=seasonEarlyCards(d,m);is(c.length===1&&c[0].key==='xiage'&&c[0].main==='선발 평균 25.0세'&&c[0].face==='/img/face/100'&&c[0].stats.length===3,'xi age '+JSON.stringify(c));
clock=26;c=seasonEarlyCards(d,m);is(c.length===1&&c[0].key==='debut'&&c[0].main==='Kim10'&&/첫 출전에 1골/.test(c[0].sub)&&c[0].face==='/img/face/110','debut '+JSON.stringify(c));
d.table[0].played=0;c=seasonEarlyCards(d,m);is(c.length===0,'no debut card in the very first game');
d.table[0].played=4;clock=5;is(seasonEarlyCards(d,m).length===0,'only the first games');d.table[0].played=1;half='ht';is(seasonEarlyCards(d,m).length===0,'not at half time');
is(/season-zero-v1/.test(src)&&/rank\|xrank\|kick\|stake\|way/.test(src),'zero-played table drops place cards');
console.log(ok?'PASS season_early':'FAIL');process.exit(ok?0:1);
