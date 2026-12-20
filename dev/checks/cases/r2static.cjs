// node dev/checks/cases/r2static.cjs
// This is a source contract check. A PC build is still required for the C# assemblies.
'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),a=require('node:assert/strict');
const root=path.resolve(__dirname,'../../..');
const editions=['ai/SeasonRecapAI','basic/SeasonRecap'];
const read=(ed,f)=>fs.readFileSync(path.join(root,ed,f),'utf8').replace(/\r\n/g,'\n');
function parser(){
  try { return require('acorn'); } catch (_) {
    const js=process.binding('natives')['internal/deps/acorn/acorn/dist/acorn'];
    const mod={exports:{}};
    vm.runInThisContext('(function(module,exports){'+js+'\n})')(mod,mod.exports);
    return mod.exports;
  }
}
const acorn=parser();
const names=fs.readdirSync(path.join(root,editions[0],'live')).filter(f=>/^(mod|v6)-(round2|r2(?:judge|watch|puzzle|cup|signal))\./.test(f));
a.equal(names.length,11);
for(const file of names) a.equal(read(editions[0],'live/'+file),read(editions[1],'live/'+file),file);
for (const ed of editions) {
  const source=f=>read(ed,'src/SeasonReview.Core/'+f+'.cs');
  for (const f of ['app.js','mod-ovlean.js','mod-minilean.js','mod-yg5match.js',...names.filter(n=>n.endsWith('.js'))]) {
    acorn.parse(read(ed,'live/'+f),{ecmaVersion:2020});
  }
  const spec=source('SeasonSpec'),m=source('LiveMatch'),hub=source('LiveHub');
  for(const name of ['PlayerMatchStatsOnPitch','PlayerMatchStats']) {
    a.ok(spec.includes('.List("'+name+'", new Spec { PlayerPath = "Player" }.Context("isHomeTeam", home).Value(MatchPlayerAll())'));
  }
  a.ok(read(ed,'src/SeasonReview/GameReader.cs').includes('player + "." + playerId, null, MatchLineups.PersonId'));
  a.ok(source('MatchLineups').includes('uint? ReadPersonId(string raw)'));
  for (const token of ['public uint? id;', 'public int? cross;', 'public string menPeriod;',
    'MatchLineups.ReadPersonId(p.Get(MatchLineups.PersonId))','cross = Whole(p.Get("CrossAttempts"))',
    'det.menPeriod = det.period','best.date == m.date ? m.menPeriod : null']) a.ok(m.includes(token),token);
  a.ok(source('YouthAdvisor').includes('Foot = p.Foot'));
  a.ok(hub.includes('foot = p.Foot, cohortGuess = p.Book?.CohortGuess'));
  a.ok(read(ed,'live/mod-ovlean.js').includes('r2signal'));
  console.log('PASS',ed,'ES2020, shared modules and C# field contract');
}
