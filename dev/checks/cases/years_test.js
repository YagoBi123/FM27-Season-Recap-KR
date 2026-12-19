'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const sample = require('../../livetest/live_desk8_bfd.json');
for (const edition of ['ai/SeasonRecapAI','basic/SeasonRecap']) {
  global.window = {YG:{mods:{}}};
  require(path.resolve(__dirname,'../../..',edition,'live/mod-years.js'));
  const {timeline} = window.YG.mods.years;
  const d = structuredClone(sample), p = d.past.players[0], rows = () => timeline(d,1008).rows;
  assert.deepEqual(rows().map(y=>y.numbers), [[34,4,5],[32,5,6],[36,7,9],[38,8,7]]);
  assert.deepEqual(rows().slice(-2).map(y=>y.result), ['자동 승격','진행 중']);
  assert.deepEqual(timeline({},1008).rows,[]);
  assert.equal(timeline({...d,phase:'preseason'},1008).rows.at(-1).numbers,null);
  assert.equal(timeline({...d,phase:'pre'},1008).rows.at(-1).numbers,null);
  assert.equal(timeline({...d,pastOff:true},1008).rows[0].numbers,null);
  const archive=structuredClone(d);
  archive.careerSeasons.push(
    {club:d.club,season:'2028/2029',current:true,outcome:'자동 승격',position:'2위'},
    {club:d.club,season:'2029/30',position:'7위'});
  const season=()=>timeline(archive,1008).rows;
  assert.equal(season().length,4);
  assert.equal(season().at(-1).result,'진행 중');
  archive.phase='review';
  archive.status={};
  assert.deepEqual([season().at(-1).result,season().at(-1).position],['자동 승격','2위']);
  const history=archive.past.players[0].c;
  const transfer=history.at(-1);
  transfer[0]='2027/2028';
  assert.deepEqual(season()[2].numbers,[36,7,9]);
  transfer[3]=300;
  history.push(['2027/28',2027,d.club,300,5,2,null,7,'',1]);
  assert.deepEqual(season()[2].numbers,[41,9,null]);
  history.at(-1)[9]=0;
  assert.equal(season()[2].numbers,null);
  archive.past.career='Another';
  assert.equal(season()[1].numbers,null);
  p.c.at(-1)[2] += ' U21';
  assert.equal(rows()[2].numbers,null);
  p.c = null; // A club-only snapshot may omit the full career.
  assert.deepEqual(rows()[2].numbers,[36,7,9]);
  p.s[1][4] = null;
  assert.deepEqual(rows()[0].numbers,[34,4,null]);
  p.name += ' B';
  assert.equal(rows()[0].numbers,null);
  p.name = sample.past.players[0].name;
  d.past.club = 'Other';
  assert.equal(rows()[0].numbers,null);
  d.past.club = d.club;
  d.squad.push({...d.squad.find(v=>v.id===1008)});
  assert.ok(rows().every(y=>y.numbers==null));

  let opened;
  const select={value:'0'}, body={querySelector:()=>({focus(){}})}, button={};
  const el={setAttribute(){},addEventListener(){},showModal(){},close(){this.onclose()},remove(){},
    querySelector:s=>s==='select'?select:s==='.yr-body'?body:button};
  global.document={getElementById:()=>null,querySelector:()=>({getClientRects:()=>[1]}),
    createElement:()=>el,body:{appendChild(){}}};
  Object.assign(window.YG,{state:{data:sample},esc:String,esCss(){},reviewOpen:(page,key)=>{opened=key}});
  window.YG.mods.years.open(()=>'<i></i>');
  try {
    const click=dataset=>body.onclick({target:{closest:()=>({dataset,hasAttribute:k=>k==='data-year'&&'year'in dataset})}});
    click({year:'1'});
    select.value='1';select.onchange();
    assert.match(body.innerHTML,/data-year="1" aria-pressed="true"/);
    click({yr:'season'});
    assert.equal(opened,'past|'+sample.club+'|2026/27');
  } finally {el.close()}
}
console.log('years OK');
