'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const base=require('../../livetest/live_desk8_bfd.json');
for(const dir of ['ai/SeasonRecapAI','basic/SeasonRecap']){
  const Y={mods:{}};
  global.window={YG:Y};
  require(path.resolve(__dirname,'../../..',dir,'live/mod-matchquiet.js'));
  const {toggle,pick,update,muted}=Y.mods.matchquiet;
  const [a,b]=base.next;
  const m={date:a.date,home:base.club,away:a.opp,mineHome:true,comp:a.comp,live:true};
  const playing={...base,gameDate:a.date,liveMatch:{match:m}};
  const changed=x=>({...playing,liveMatch:{match:{...m,...x}}});
  assert.equal(pick(base).following,b);
  assert.equal(pick({...base,next:[]}).match,undefined);
  toggle(base);
  assert.equal(muted('market'),false);
  update(playing);
  for(const v of ['market','cards','club','fans','market@news'])assert.equal(muted(v),true);
  for(const v of ['result','coach','fans2','',false,null])assert.equal(muted(v),false);
  update(changed({period:'HalfTime'}));
  assert.equal(muted('club'),true);
  update(changed({period:'FullTime'}));
  assert.equal(muted('club'),false);
  update(playing);
  assert.equal(muted('club'),false);
  for(const x of [changed({done:true}),changed({away:'다른 팀'}),changed({date:b.date}),
    changed({comp:'컵'}),{...playing,career:'다른 감독'},base,{...playing,club:'이적'},null]){
    toggle(playing);
    assert.equal(muted('cards'),true);
    update(x);
    assert.equal(muted('cards'),false);
    update(playing);
    assert.equal(muted('cards'),false);
  }
  toggle(base);
  update({...base,next:[b]});
  update(playing);
  assert.equal(muted('cards'),false);
  const away=changed({date:b.date,home:b.opp,away:base.club,mineHome:false});
  toggle(away);
  assert.equal(muted('market'),true);
  toggle(away);
  assert.equal(muted('market'),false);
  console.log('PASS 03',dir);
}
delete global.window;
