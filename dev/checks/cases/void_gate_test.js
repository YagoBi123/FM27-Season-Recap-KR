// void-gate-v1 + dip-next-v1: a cancelled goal FM keeps listed is left out of the incident lists, and the next goal at the other end settles it.
// usage: node dev/checks/cases/void_gate_test.js <live dir>
const fs = require('fs'), src = fs.readFileSync(process.argv[2] + '/app.js', 'utf8');
function grab(name) { const i = src.indexOf('  function ' + name + '('); if (i < 0) throw new Error(name); let d = 0; for (let k = src.indexOf('{', i); k < src.length; k++) { if (src[k] === '{') d++; else if (src[k] === '}' && !--d) return src.slice(i, k + 1); } }
const make = () => new Function('fs0', `var state={},log=[],isOverlay=false,window={YG:{mods:{}}},CUT=[],NOW=1e6;Date={now:function(){return NOW}};
  function incLog(t){log.push(t)} function mcId(m){return m.date} function mcMinute(m){return m.mn} function mcIncKind(t){return t} function mcIncMin(i){return parseInt(i.time,10)}
  function mnMineHome(){return true} function spoilSc(m){return {hs:m.hs,as:m.as}} function cleanName(s){return String(s||'').trim()} function isFriendlyComp(){return false}
  function gsSus(){return false} function gwAgain(){return false} function gwIncKeys(){return ''} function fjCut(){} function fjIncident(){return null} function fjCounts(a,b){return b} function gwIncGoal(){return null}
  function flOddsFor(){return function(){return {w:0}}} function gsMean(){return ''} function goalCut(G,m,ours){CUT.push([ours,G.u,G.t])} function gsWho(){} function gsGoalMins(){return []} function modDiag(){} function diagNote(){}
  ${grab('mcIncAbs')}${grab('voidGate')}${grab('goalOffSaid')}${grab('gsTrack')}
  return {voidGate:voidGate,gsTrack:gsTrack,state:state,log:log,CUT:CUT,at:function(s){NOW+=s*1000}};`)();
let bad = 0; const is = (c, t) => { if (!c) { bad++; console.log('FAIL ' + t); } };
const G = (p, t, k) => ({ type: k || 'goal', p, time: String(t) }), M = (n, g) => ({ name: n, goals: g });
const read = (hs, as, h, a, hm, am, mn) => ({ liveMatch: { match: { date: 'x', live: true, mn, hs: String(hs), as: String(as), hInc: h.slice(), aInc: a.slice(), hMen: hm, aMen: am } } });
const names = d => d.liveMatch.match.hInc.map(i => i.p + i.time).join() + '/' + d.liveMatch.match.aInc.map(i => i.p + i.time).join();
{ // the real one: 3-1 ruled out at 80', 2-2 at 83'
  const T = make(), S1 = G('S', 28), S2 = G('S', 73), V = G('V', 80), D = G('D', 7), H = G('H', 83), run = d => { T.voidGate(d); T.gsTrack(d); return names(d); };
  run(read(2, 1, [S1, S2], [D], [M('S', 2), M('V', 0)], [M('D', 1), M('H', 0)], 79));
  is(run(read(3, 1, [S1, S2, V], [D], [M('S', 2), M('V', 1)], [M('D', 1), M('H', 0)], 80)) === 'S28,S73,V80/D7', 'the goal is listed while it counts');
  T.at(20); is(run(read(2, 1, [S1, S2, V], [D], [M('S', 2), M('V', 0)], [M('D', 1), M('H', 0)], 81)) === 'S28,S73/D7', 'taken back: record left out');
  T.at(20); is(T.CUT.length === 0, 'not called cancelled within 40 s');
  is(run(read(2, 2, [S1, S2, V], [D], [M('S', 2), M('V', 0)], [M('D', 1), M('H', 1)], 83)) === 'S28,S73/D7', 'their goal before its record');
  is(JSON.stringify(T.CUT) === '[[true,2,1]]', 'their goal settles the cancelled one: ' + JSON.stringify(T.CUT));
  T.at(1); run(read(2, 2, [S1, S2, V], [D, H], [M('S', 2), M('V', 0)], [M('D', 1), M('H', 1)], 83));
  const c = T.state.gs; is(c.u === 2 && c.t === 2 && c.cur && !c.cur.var && !c.cur.ours, 'then their goal is a goal of its own');
  is(run(read(3, 2, [S1, S2, V], [D, H], [M('S', 2), M('V', 0), M('X', 1)], [M('D', 1), M('H', 1)], 88)) === 'S28,S73/D7,H83', 'our next goal never borrows the cancelled name');
  is(run(read(3, 2, [S1, S2, V, G('X', 88)], [D, H], [M('S', 2), M('V', 0), M('X', 1)], [M('D', 1), M('H', 1)], 89)) === 'S28,S73,X88/D7,H83', 'and is named by its own record');
}
{ // cancelled at 1', the same man scores at 38'
  const T = make(), A = G('A', 1), A2 = G('A', 38), run = d => { T.voidGate(d); return names(d); };
  run(read(0, 1, [], [A], [], [M('A', 1)], 1)); is(run(read(0, 0, [], [A], [], [M('A', 0)], 3)) === '/', 'cancelled');
  is(run(read(0, 1, [], [A], [], [M('A', 1)], 38)) === '/', 'his later goal does not bring it back'); is(run(read(0, 1, [], [A, A2], [], [M('A', 1)], 39)) === '/A38', 'his later goal stands');
}
{ // a misread score: down and straight back
  const T = make(), A = G('A', 60), run = d => { T.voidGate(d); return names(d); };
  run(read(1, 0, [A], [], [M('A', 1)], [], 60)); run(read(0, 0, [A], [], [M('A', 0)], [], 60)); is(run(read(1, 0, [A], [], [M('A', 1)], [], 61)) === 'A60/', 'straight back: listed again');
  is(run(read(1, 0, [A, G('O', 70, 'og')], [], [M('A', 1), M('O', 0)], [], 71)) === 'A60,O70/', 'an own goal read before the score touches nothing');
}
{ // opened after it happened, scorer already substituted off the list
  const T = make(), run = d => { T.voidGate(d); return names(d); };
  is(run(read(1, 0, [G('A', 10), G('B', 50)], [], [M('A', 1)], [], 70)) === 'A10/', 'no tally: the newest goes'); is(run(read(1, 1, [G('A', 10)], [G('C', 20)], [M('A', 1)], [M('C', 1)], 70)) === 'A10/C20', 'nothing to do: untouched');
}
{ // void-now-v1: ruled out at 42', FM's caption said so 2 s before the score went down
  const go = off => { const T = make(), run = d => { d.liveMatch.match.home = 'H'; d.liveMatch.match.away = 'A'; if (off) d.liveMatch.goalOff = off; T.gsTrack(d); };
    run(read(1, 0, [], [], [], [], 41)); run(read(2, 0, [], [], [], [], 42)); T.at(4); run(read(1, 0, [], [], [], [], 42)); T.at(3); run(read(1, 0, [], [], [], [], 43)); return T; };
  const T = go('x|H|A|' + (1e6 + 2000)); is(T.CUT.length === 1 && T.state.gs.cur.min === "42'", 'called within 3 s, at the minute it happened');
  is(go('').CUT.length === 0, 'no caption: still 40 s'); is(go('x|H|B|' + (1e6 + 2000)).CUT.length === 0, 'another match'); is(go('x|H|A|' + (1e6 - 60000)).CUT.length === 0, 'an old caption');
}
{ // inc-off-v1: no caption, but FM's list has the goal taken back (41) at that minute
  const go = off => { const T = make(), run = d => { d.liveMatch.match.home = 'H'; d.liveMatch.match.away = 'A'; T.gsTrack(d); };
    run(read(1, 0, [], [], [], [], 72)); run(read(2, 0, [], [], [], [], 73)); T.at(4); run(read(1, 0, off, [], [], [], 73)); T.at(3); run(read(1, 0, off, [], [], [], 74)); return T.CUT.length; };
  is(go([G('A', 73, '41')]) === 1, 'taken back in the list: called at once'); is(go([G('A', 20, '41')]) === 0, 'an earlier one says nothing about this'); is(go([G('A', 73, '1')]) === 0, 'a plain goal neither');
}
{ // void-gate-v2 (버밍엄 2-0 번리): their 42' goal ruled out and kept listed, then our real goal at 61'
  const T = make(), Gr = G('Gray', 14), Da = G('Danns', 42), Fr = G('Fry', 61), run = d => { T.voidGate(d); return names(d); };
  run(read(1, 1, [Gr], [Da], [M('Gray', 1), M('Fry', 0)], [M('Danns', 1)], 42));
  is(run(read(1, 0, [Gr], [Da], [M('Gray', 1), M('Fry', 0)], [M('Danns', 0)], 43)) === 'Gray14/', 'their cancelled goal is left out');
  run(read(1, 0, [Gr, Fr], [Da], [M('Gray', 1), M('Fry', 0)], [M('Danns', 0)], 61));   // the record before the score and the tally
  is(run(read(2, 0, [Gr, Fr], [Da], [M('Gray', 1), M('Fry', 1)], [M('Danns', 0)], 61)) === 'Gray14,Fry61/', 'our real goal after it is listed');
  is(run(read(2, 0, [Gr, Fr], [Da], [M('Gray', 1), M('Fry', 1)], [M('Danns', 0)], 90)) === 'Gray14,Fry61/', 'and stays listed, the cancelled one stays out');
  const U = make(), run2 = d => { U.voidGate(d); return names(d); };
  run2(read(1, 1, [Gr], [Da], [M('Gray', 1), M('Fry', 0)], [M('Danns', 1)], 42)); run2(read(1, 0, [Gr], [Da], [M('Gray', 1), M('Fry', 0)], [M('Danns', 0)], 43));
  is(run2(read(2, 0, [Gr, Fr], [Da], [M('Gray', 1), M('Fry', 0)], [M('Danns', 0)], 61)) === 'Gray14,Fry61/', 'score first, tally late: nothing new is struck');
}
console.log(bad ? 'FAIL void_gate ' + bad : 'PASS void_gate'); process.exit(bad ? 1 : 0);
