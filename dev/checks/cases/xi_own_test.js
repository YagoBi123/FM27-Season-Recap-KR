// xi-own-v1 · xi-gk-v1 (PC 12-28): in the season's best eleven a man's own place comes first (Haaland stood in AM(C), nobody up front), and only a keeper keeps goal.
// usage: node xi_own_test.js [live dir]
const fs=require('fs'),path=require('path'),R=path.join(__dirname,'../../..');let n=0,bad=0;const is=(c,t,x)=>{n++;if(!c){bad++;console.log('FAIL',t,x===undefined?'':JSON.stringify(x));}};
const grab=(s,name)=>{const i=s.indexOf('  function '+name+'(');if(i<0)throw Error(name);const e=s.indexOf('\n  }',i),l=s.indexOf('\n',i),one=s.slice(i,l);return one.split('{').length===one.split('}').length?one:s.slice(i,e+4);};
const slots=['GK','LB','CB','CB','RB','CDM','CDM','CAM','LW','RW','ST'].map(pos=>({pos}));
for(const L of process.argv[2]?[process.argv[2]]:['ai/SeasonRecapAI/live','basic/SeasonRecap/live'].map(p=>path.join(R,p))){
  const s=fs.readFileSync(L+'/app.js','utf8'),X=new Function('mainSlots','posName','formLabel','xiSideFix',grab(s,'xiMinApps')+'\n'+grab(s,'seasonXI')+'\nreturn seasonXI;')(()=>({name:'',games:3,slots}),p=>p,()=>'',(d,xi)=>xi);   // which side of a pair a man stands on is form_pair.cjs' business
  const P=(name,pos,rating,apps=3)=>({name,pos,rating,apps,keeper:pos==='GK'}),at=(o,p)=>o.xi.filter(z=>z.pos===p).map(z=>z.p&&z.p.name).join();
  const Q=[P('Haaland','ST',8.3),P('Foden','LW',7.4),P('Doku','RW',7.2),P('Anderson','CDM',7),P('Enzo','CDM',6.9),P('A','LB',6.8),P('B','CB',6.8),P('C','CB',6.7),P('D','RB',6.6),P('Don','GK',6.5,2)];
  let o=X({squad:Q,status:{played:3}});is(at(o,'ST')==='Haaland','the striker is up front',at(o,'ST'));is(at(o,'GK')==='Don','the keeper with two games keeps goal',at(o,'GK'));is(at(o,'CAM')==='','nobody left for this place',at(o,'CAM'));
  o=X({squad:Q.concat(P('Cherki','RW',7.8)),status:{played:3}});is(at(o,'RW')==='Cherki'&&at(o,'CAM')==='Doku','the spare man of the line steps in',[at(o,'RW'),at(o,'CAM')]);
}
console.log((bad?'FAILED '+bad+' of ':'PASS xi_own ')+n);process.exit(bad?1:0);
