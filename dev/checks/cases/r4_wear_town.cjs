'use strict';
// Real shop, synthetic wallet and local browser in isolation. No backend.
const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict');
const LIVE=process.env.LIVE=path.resolve(process.argv[2]), CASES=path.resolve(LIVE,'../../../dev/checks/cases');
const { chromium } = require('playwright');
const s2=fs.readFileSync(path.join(CASES,'shop2_test.js'),'utf8');
const { fixture, open }=new Function('require','__dirname','LIVE','fs','path','assert',s2.slice(s2.indexOf('async function fixture('),s2.indexOf('async function benchmark('))+'return {fixture,open};')(require,CASES,LIVE,fs,path,assert);
const read=n=>fs.readFileSync(path.join(LIVE,n),'utf8');
const data={career:'시험 구단|2026-07-01',club:'시험 구단', season:'2027/28',squad:Array.from({length:16},(_,i)=>({name:'가상 선수'+(i+1),pos:'MC',goals:i,apps:i+4}))};
async function run(browser) {
const p=await fixture(browser,{data});
const clip=(s,a,b)=>{const i=s.indexOf(a),j=s.indexOf(b,i+1);assert(i>=0&&j>i,a);return s.slice(i,j)};

const townCode=read('mod-pixel-town.js');
const result=await p.evaluate(async src=>{
  const T = new Function('Y',
    'const by=id=>document.getElementById(id),S=Y.state,root=document.createElement("div"),city={value:{park:"standard"}},red9=()=>false,world={weather13:()=>({s:"summer",hour:"day"})};\n'
    +src+';return coinStudio(Y)')(YG);
  const row={avg:3544,cap:4800,club:'시험 구단',col:'#8a1538',date:'2027-10-20'};
  function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
  const hash=(c)=>{
    const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    let h=0,n=0;for(let i=0;i<d.length;i++){h=(Math.imul(h,31)+d[i])|0;if((i%4)===3&&d[i]>0)n++}
    if(n<10)throw Error('empty '+n);return [h,n];
  };
  async function print(cat,id){
    if(cat==='ptknit'){
      const wide=canvas(1200,202),mini=canvas(400,118);
      T.pcfScarf(wide.getContext('2d'),75,38,1050,116,row,id,false);
      T.pcfScarf(mini.getContext('2d'),30,22,300,49,row,id,true);
      return [hash(wide),hash(mini)];
    }
    const size=canvas(640,360);
    await T.pcfCard(size,row,id,'base',{showClub:true,showDate:true});
    return [hash(size)];
  }
  const articles=[];
  for(const o of T.coinGoods){
    if(o.id==='base'&&o.cat!=='ptdeco')continue;
    const {cat,id,name}=o,item={cat,id,name};
    try{
      if(cat==='ptdeco'){
        const dep=T.dep(id);
        if(dep){item.dep=dep;item.gate=T.craftBlock9(o);articles.push(item);continue}
        const spot=T.spot(o),icon=canvas(64,64);
        T.piece(icon.getContext('2d'),id,0,0,64);
        const tile=T.tile8(id,spot,'standard','day',false,false).tile;
        item.draw=[hash(icon),hash(tile)];
      }else item.draw=await print(cat,id);
    }catch(e){item.err=e.message+' '+String(e.stack).slice(0,94);}
    articles.push(item);
  }
  return {articles,base:[await print('ptknit','base'),await print('pfin','base')]};
},clip(townCode,'    const kitRGB=c=>','    // gfx8: projected')+clip(townCode,'    function townScope(x)','    // pt-season-127.').replace('return {sync,open,pause,stop,crestReady8,reseat9,crowded9,occupied11,stamp10};',`
  d=Y.state.data;failed10=true;craftBad9=true;
  drawScene=async(g,row,x,y,w,h)=>{g.fillStyle='#8a1538';g.fillRect(x,y,w,h);return true};
  return {coinGoods,craftBlock9,piece,tile8,pcfScarf,pcfCard,dep:id=>useSheet10(id)?'pt-deco10.webp':craftIndex9.has(id)?'pt-crafts9.webp':'',spot:o=>(mounts8[o.id]||locations[o.group])[0]};
`));
if(process.env.YG_RUN)fs.writeFileSync(path.join(process.env.YG_RUN,'town.json'),JSON.stringify(result));
const errors=result.articles.filter(x=>x.err);
console.log('total',result.articles.length,'errors',errors.length,errors.slice(0,3),'dependencies',result.articles.filter(x=>x.dep).length);


assert.deepEqual(errors,[]);
assert.equal(result.articles.length,126);
const catalog=result.articles.filter(x=>x.cat==='ptdeco'&&x.id!=='base');
assert.equal(catalog.length,119);
const missing=result.articles.filter(x=>x.dep);
assert.equal(missing.filter(x=>x.dep==='pt-deco10.webp').length,17);
assert.equal(missing.filter(x=>x.dep==='pt-crafts9.webp').length,7);
for(const x of missing)assert.match(x.gate,/그림을 읽지 못했어요/,x.id);
for(const [i,cat] of ['ptknit','pfin'].entries()){
  const items=result.articles.filter(x=>x.cat===cat);
  assert.equal(items.length,[2,4][i]);
  for(const x of items)x.draw.forEach(([finger],j)=>assert.notEqual(finger,result.base[i][j][0],x.id));
}
for(const i of [0,1]){
 const v=result.articles.filter(x=>x.draw&&x.cat==='ptdeco');
 assert.equal(v.length,96);
 assert.equal(new Set(v.map(x=>x.draw[i][0])).size,96,'distinct procedural town art including default');
}
assert.deepEqual(await p.evaluate(()=>TEST_ERRORS),[]);
console.log('PASS artwork for 95 decorations + 2 scarf styles + 4 postcard finishes. Missing-sheet gate only for 24.');


}
(async()=>{const browser=await chromium.launch({headless:true,executablePath:process.env.YG_CHROME, args:['--disable-breakpad','--disable-crash-reporter','--disable-background-networking','--disable-sync','--no-first-run','--disable-default-apps','--noerrdialogs']});try{await run(browser);}finally{await browser.close()}})().catch(e=>{console.error(e);process.exitCode=1;});
