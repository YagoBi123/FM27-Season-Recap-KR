// node dev/checks/cases/race.cjs · use the shipped flow, including its four-season decoder.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
for(const ed of ['ai/SeasonRecapAI','basic/SeasonRecap']){
 const read=k=>fs.readFileSync(path.resolve(__dirname,'../../..',ed,'live/mod-'+k+'.js'),'utf8');
 const Y={state:{},mods:{},esc:s=>String(s).replace(/</g,'&lt;')};
 let saved='',reads=0;
 const ctx=vm.createContext({window:{YG:Y},localStorage:{getItem(){reads++;return saved},setItem(k,v){saved=v}},fetch(){throw Error('request')}});
 for(const name of ['seasondata','seasongraph','race'])vm.runInContext(read(name),ctx);
 const {model,view,html,fromReview}=Y.mods.race,kit=Y.mods.seasondata({state:Y.state,final:()=>true});
 assert.ok(model({},[],null).reason);assert.ok(model({},[],{n:2,all:null}).reason);
 const T=[{team:'<솔>',mine:true,pos:1,points:7,played:3,zone:'champion'},{team:'산',pos:2,points:1,played:3,zone:'down'}];
 const d=Y.state.data={career:'a',club:'<솔>',season:'2031',gameDate:'2031-10-22',division:'가상',table:T};
 const teams=[['<솔>',1,true,[[1,1,0,0],[2,0,1,0],[3,1,2,1]]],['산',2,false,[[1,0,0,0],[2,1,0,1],[3,0,1,2]]]];
 assert.ok(fromReview(d).reason);
 const F=kit.flow(d,T[0],T,{teams}),m=fromReview(d);
 assert.equal(m.n,3); assert.equal(m.frames[0].pts,1);assert.equal(m.frames[1].pts,4);assert.equal(m.frames[2].pts,7);
 assert.equal(view(m,2,true)[0].zone,'우승');assert.equal(view(m,1,false)[1].zone,'강등');
 assert.ok(!html(m).includes('<솔>'));
 assert.ok(fromReview({...d,gameDate:'2031-10-23'}).reason);
 assert.ok(model(d,T,{...F,all:{...F.all,2:[1,1,2]}}).reason);
 assert.ok(model(d,T,{...F,cum:{...F.cum,1:[1,null,7]}}).reason);
 assert.ok(model(d,T,{...F,n:1}).reason);
 assert.ok(fromReview({...d,club:'다른 구단'}).reason);
 // Row delimiters and a genuine 86-point character can sit next to one another.
 const pack=values=>String.fromCharCode(...values.map(v=>v+40));
 saved=JSON.stringify([{k:'a|<솔>|2031',t:['<솔>','산'],n:3,p:pack([1,1,1])+'~'+pack([2,2,2]),c:pack([84,85,86])+'~'+pack([0,0,1])}]);
 Y.seasonFlow=null;
 const old=fromReview({...d,_rvArchived:true,table:[{...T[0],points:86},T[1]]});assert.equal(old.frames[2].pts,86);
 const L=Array.from({length:14},(_,j)=>({team:'구단'+j,pos:j+1,mine:j===13,played:52,points:j<7?156:0,zone:j>=12?'down':''}));
 const data=Y.state.data={...d,career:'b',club:'구단13',table:L};
 const rows=L.map((t,j)=>[t.team,j,t.mine,Array.from({length:52},(_,i)=>[i+1,j<7?1:0,j<7?2:0,j<7?0:2])]);
 Y.state.labLeagueDay={key:JSON.stringify(['b','b',data.club,data.division,data.season,data.gameDate,728]),teams:rows};
 const start=performance.now(),full=fromReview(data),first=html(full),v=view(full,0,false),ms=performance.now()-start;
 assert.equal(full.n,52);assert.equal(full.frames[1].rank,14);assert.equal(v.length,10);assert.ok(v[9].us&&v[9].pin);
 for(let i=0;i<52;i++)for(const follow of [false,true])assert.equal(view(full,i,follow).filter(r=>r.us).length,1);
 assert.ok(first.includes('우리 따라가기'));assert.ok(!/NaN|Infinity|undefined/.test(first));
 const before=reads; assert.equal(fromReview(data),full);assert.equal(before,reads);
 assert.doesNotMatch(read('race'),/setInterval|setTimeout|requestAnimationFrame|fetch\(/);
 assert.equal((read('seasonpages').match(/rvRace\(v,S,page\);/g)||[]).length,2);
 console.log(ed,'race 14 teams × 52 rounds / 2 = 364 matches, full flow and first HTML',ms.toFixed(2),'ms');
}
