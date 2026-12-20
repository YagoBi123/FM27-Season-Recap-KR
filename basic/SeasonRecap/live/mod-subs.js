/* Yagobi v5.18 — 🔁 Quick Sub+: in-match substitutions from the 지금 평점 table, applied to the real match.
   - Tap a player row (or drag a 후보 onto it) to pick who comes on; tap a 후보 to pick who goes off.
   - 비서 suggests up to three subs from condition, today's rating, bookings, position fit and the score
     (modes: 균형 / 골 필요 / 지키기 / 체력 아끼기). One tap sends one; several can be queued and sent together,
     so they use one stoppage like FM's own "make all changes".
   - Sending goes to the mod (/api/match/sub), which does exactly what FM's own match tactics screen does
     (making changes → swap → confirm). The game brings the player on at the next stoppage.
   Settings (mode) live in this browser only: localStorage 'yagobi.qsub'. */
(function(){
'use strict';
function fmtPos642(p){return window.YG.fm642 ? window.YG.fm642(p):p;}
var Y = window.YG;if(!Y)return;
var esc = Y.esc,cleanName = Y.cleanName;

  var CFG_KEY = 'yagobi.qsub';
function cfg(){var c = Y.loadJson(CFG_KEY,null)||{};return{mode:['bal','goal','hold','rest'].indexOf(c.mode)>= 0 ? c.mode:'bal',max:+c.max > 0 ? +c.max:5};}
function setCfg(k,v){var c = Y.loadJson(CFG_KEY,null)||{};c[k]= v;Y.saveJson(CFG_KEY,c);}

  var S ={queue:[],sending:false,last:null,ctx:null,left:null,stops:null,dismiss:{},pend:[]};

  // ── positions ──
  var GROUP ={GK:0,SW:1,CB:1,LB:1,RB:1,LWB:2,RWB:2,CDM:2,CM:3,LM:3,RM:3,CAM:4,LW:4,RW:4,ST:5};
var GROUP_KO =['골키퍼','수비','수비형 미드', '미드필더', '공격형 미드', '공격수'];
  function posOf(p, sq, bench) {
    // sub-pos-v2 (PC 12-05 프레스턴: "Stansfield ST → Hoorau" DM): a bench man has no spot on the pitch yet, so his match mask says
    // little; his own position from the squad (or the bench list) decides, the mask only when nothing else is known.
    var b = p && p.x && !(bench && sq && (sq.bestPos || sq.pos || p.pos)) ? Y.mcBitPos(p) : '';
    if (b && (b === 'GK' || GROUP[b] != null)) return b;   // sub-gk-v1: a bench man's mask can carry no spot ('?'), then the squad's position decides
    var q = sq || {}, raw = q.bestPos || q.pos || p.pos || '';
    var first = String(raw).split(/[,/]/)[0].trim();
    var n = Y.posName(first.replace(/\s*\(.*\)/, '')) || first;
    if (/^(AM|M|D|WB)\s*\(/.test(first)) { var side = /\((.*)\)/.exec(first)[1]; n = ({ D: side === 'C' ? 'CB' : side === 'L' ? 'LB' : 'RB', WB: side === 'L' ? 'LWB' : 'RWB', M: side === 'C' ? 'CM' : side === 'L' ? 'LM' : 'RM', AM: side === 'C' ? 'CAM' : side === 'L' ? 'LW' : 'RW' })[first.split(/\s*\(/)[0]] || n; }
    if (/^ST/.test(first)) n = 'ST'; if (/^GK/.test(first)) n = 'GK'; if (/^DM/.test(first)) n = 'CDM';
    if (GROUP[n] == null) n = posAll({ pos: raw })[0] || '';   // sub-slash-v1: "D/WB (R)" → RB
    return GROUP[n] != null ? n : '';
  }
  function fit(outPos, inPos) {
    if (!outPos || !inPos) return 0.5;   // sub-pos-v2: unknown position ranks below a known same-line man
    if ((outPos === 'GK') !== (inPos === 'GK')) return -9;
    if (outPos === inPos) return 3;
    var d = Math.abs(GROUP[outPos] - GROUP[inPos]);
    // sub-side-v1 (PC 12-06 Stoke HT: "Neumann DC → Buchanan D(L)" while D(C) Klarer sat on the bench): same line but the other side
    // (CB ↔ LB/RB, LM ↔ CM) is a real step down, so fitness alone can no longer lift a fullback over a centre-back.
    if (d === 0) return SIDE[outPos] === SIDE[inPos] || outPos === 'SW' || inPos === 'SW' ? 2.4 : 1.6;
    return d === 1 ? (SIDE[outPos] && SIDE[outPos] === SIDE[inPos] ? 1.6 : 1.2) : d === 2 ? 0 : -2;
  }
  var SIDE = { LB: 'L', LWB: 'L', LM: 'L', LW: 'L', RB: 'R', RWB: 'R', RM: 'R', RW: 'R', CB: 'C', CDM: 'C', CM: 'C', CAM: 'C', ST: 'C' };
  // sub-side-v1: every spot in the squad text ("D (RLC), DM") so a man who plays both CB and LB counts as a CB for a CB slot.
  function posAll(q) {
    var out = [], raw = String((q && (q.bestPos || q.pos)) || '');
    // sub-slash-v1 (PC 225, Laird '–'): "D/WB (R)" = D (R) + WB (R); the side in brackets is for every role before it.
    var map = { D: { C: 'CB', L: 'LB', R: 'RB' }, WB: { L: 'LWB', R: 'RWB', C: 'CDM' }, M: { C: 'CM', L: 'LM', R: 'RM' }, AM: { C: 'CAM', L: 'LW', R: 'RW' } };
    raw.split(/,\s*/).forEach(function (part) {
      var sm = /\(([RLC]+)\)/.exec(part), sides = (sm ? sm[1] : 'C').split('');
      part.replace(/\(.*?\)/g, '').split('/').forEach(function (r) {
        var m = /^\s*(GK|SW|DM|D|WB|M|AM|ST)\s*$/.exec(r); if (!m) return;
        var role = m[1];
        if (role === 'GK' || role === 'SW' || role === 'ST') out.push(role); else if (role === 'DM') out.push('CDM'); else sides.forEach(function (sd) { var n = map[role][sd]; if (n) out.push(n); });
      });
    });
    return out.filter(function (x, i) { return out.indexOf(x) === i; });
  }

  // sub-drop-v2 (PC 621: a sub FM dropped after 「아니요」 stayed '↑ 대기' for ~45 match minutes): the clean-up ran only inside
  // context(), which the FM-top panel calls only with its picker or 교체 tab open, so the send minute and score were taken late
  // (after that goal). Now: stamped when sent, and the panel runs this every tick while something waits.
  function prune(m, mineHome, played) {
    if (!m) return;
    if (!played) { played = {}; ((mineHome ? m.hMen : m.aMen) || []).forEach(function (p) { if (p && p.name) played[cleanName(p.name)] = 1; }); }
    var mn0 = minute(m), sc0 = (+m.hs || 0) + (+m['as'] || 0);
    S.pend.forEach(function (x) { if (x.m0 == null) { x.m0 = mn0; x.sc0 = sc0; } if (!x.gAt && sc0 > x.sc0 && mn0 != null) { x.gAt = mn0; x.gT = Date.now(); if (!S.askTold) { S.askTold = 1; try { Y.toast('🔁', '골 뒤 FM 확인 창', 'FM이 「전술 변경을 수행할까요?」 물으면 「예」 · 야고비가 보낸 교체예요'); } catch (e) { } } } });
    S.pend = S.pend.filter(function (x) {
      if (played[cleanName(x.in)]) return false;
      var lost = mn0 != null && x.m0 != null && (x.gAt != null ? mn0 - x.gAt >= 2 && Date.now() - (x.gT || 0) >= 15000 : mn0 - x.m0 >= 6);   // sub-drop-v1 (PC 226): with 「예」 FM brings him on at that goal's stoppage, so 2 minutes on he is either on or dropped (「아니요」)
      if (lost) { S.lost = (S.lost || []).filter(function (y) { return y.out !== x.out; }).concat([{ out: x.out, in: x.in, goal: x.gAt != null }]); return false; }
      return Date.now() - x.at < 10 * 60 * 1000;
    });
    if (S.lost) S.lost = S.lost.filter(function (y) { return !played[cleanName(y.in)]; });
    if (S.last && S.last.ok && S.lastAt && Date.now() - S.lastAt > 8000 && ((S.lastIns || []).every(function (n) { return played[cleanName(n)]; }) || Date.now() - S.lastAt > 180000)) { S.last = null; S.lastIns = null; } // qs-done-v1: '투입 준비 ✓' goes once he is on
  }
  // ── the match as the table sees it ──
  function minute(m) { var t = String(m && m.time || ''); var n = parseInt(t, 10); return isNaN(n) ? null : n; }
  function context(d, m, mineHome) {
    var sq = {}; ((d && d.squad) || []).forEach(function (p) { sq[cleanName(p.name)] = p; });
    var men = (mineHome ? m.hMen : m.aMen) || [];
    var played = {}; men.forEach(function (p) { if (p && p.name) played[cleanName(p.name)] = 1; });
    // v5.18.4: the same "who is still on the pitch" as the 지금 평점 rows (an injured man stays on until he is replaced).
    try { if (Y.mcMarkMt) Y.mcMarkMt(men); } catch (e) { }
    var on = men.filter(function (p) { return p && p.name && !(p.off != null && !isNaN(p.off)) && !p.red && p._mtOff !== true; }).map(function (p) {
      var q = sq[cleanName(p.name)] || null; return { name: cleanName(p.name), pos: posOf(p, q), cond: p.cond != null ? +p.cond : q && q.cond != null ? +q.cond : null, rating: p.rating != null ? +p.rating : null, yellow: !!p.yellow, id: q && q.id, goals: p.goals | 0, inj: !!p._inj };
    }).slice(0, 11);
    var bench = ((mineHome ? m.hBench : m.aBench) || []).filter(function (p) { return p && p.name && !played[cleanName(p.name)]; }).map(function (p) {
      var q = sq[cleanName(p.name)] || null; return { name: cleanName(p.name), pos: posOf(p, q, 1), all: posAll(q), cond: p.cond != null ? +p.cond : q && q.cond != null ? +q.cond : null, sharp: p.sharp != null ? +p.sharp : q && q.sharp != null ? +q.sharp : null, id: q && q.id, goals: q ? q.goals | 0 : 0, gk: q ? !!(q.keeper || /^GK/i.test(String(q.bestPos || q.pos || ''))) : /^GK/i.test(String(p.pos || '')) ? true : null };
    }).filter(function (b) { return !S.queue.some(function (x) { return x.in === b.name; }); });
    // v5.18.4: subs FM holds until the next stoppage ("교체 대기 중") stay off the bench and off the pitch list here.
    // sub-ask-v1 (PC 12-05 찰턴전: a goal came while a sent sub waited; FM asked "이 골 이후에 전술 변경을 수행?" and 아니요 dropped it
    // without a word, Yagobi kept '1명 대기'): note the score and minute when the sub was sent. A goal after it = FM will ask → say '예'.
    // Still not on 6 match minutes later (or 4 after that goal) = FM let it go → say so, offer to send again.
    prune(m, mineHome, played);
    var pendIn = {}, pendOut = {}; S.pend.forEach(function (x) { pendIn[cleanName(x.in)] = 1; pendOut[cleanName(x.out)] = 1; });
    bench = bench.filter(function (b) { return !pendIn[b.name]; });
    var used = Math.max(0, men.filter(function (p) { return p && p.name; }).length - 11);
    var gSubs = m.qsSubs != null ? +m.qsSubs : null, gStops = m.qsStops != null ? +m.qsStops : null;
    // sub-count-v1 (PC 226: FT board '0 남음' vs FM 1): FM's count stops coming when its quiet look stops (full time, 45 s old).
    // Keep the last count FM gave for this match and take off only the subs seen since, never our own guess.
    var mk = [m.home, m.away, m.date].join('|');
    if (S.gMemo && (S.gMemo.k !== mk || used < S.gMemo.u)) S.gMemo = null;   // Fable R-1: a replay of the same match starts again
    if (gSubs != null) S.gMemo = { k: mk, g: gSubs, u: used };
    else if (S.gMemo && S.gMemo.k === mk) gSubs = Math.max(0, S.gMemo.g - Math.max(0, used - S.gMemo.u));
    var us = +(mineHome ? m.hs : m['as']) || 0, them = +(mineHome ? m['as'] : m.hs) || 0;
    return { sq: sq, on: on.filter(function (p) { return !pendOut[p.name]; }), bench: bench, used: used, us: us, them: them, min: minute(m), m: m, gSubs: gSubs, gStops: gStops, pend: S.pend.length };
  }

  // How much a player on the pitch needs taking off (0 = none), with the reasons shown as chips.
  function need(p, c, mode) {
    var s = 0, why = [], mn = c.min || 0;
    if (p.inj) return { s: 20, why: [['d', '✚ 부상 · 교체해야 해요']] }; // v5.18.4: an injured man goes first, whatever the mode
    if (p.cond != null) { if (p.cond <= 65) { s += 3; why.push(['d', '체력 ' + p.cond + '%']); } else if (p.cond <= 72) { s += 2; why.push(['w', '체력 ' + p.cond + '%']); } else if (p.cond <= 80) { s += mode === 'rest' ? 1.5 : 0.8; why.push(['w', '체력 ' + p.cond + '%']); } }
    if (mn >= 58 && mn <= 75 && p.cond != null && p.cond <= 82 && p.pos !== 'GK') { s += 0.7; if (p.cond > 80) why.push(['w', '체력 ' + p.cond + '%']); }   // sub-early-v1: from the hour, a tiring man is worth changing before the match runs out
    if (p.rating != null && mn >= 50) { if (p.rating < 6.2) { s += 2; why.push(['d', '평점 ' + p.rating.toFixed(1)]); } else if (p.rating < 6.6) { s += 1; why.push(['w', '평점 ' + p.rating.toFixed(1)]); } }
    if (p.yellow) { var risky = /^(CB|LB|RB|CDM|SW)$/.test(p.pos), tipRisk = false; try { tipRisk = ((Y.state.coPrev || {}).tips || []).some(function (t) { return /^card/.test(t.id || '') && /퇴장 위험/.test(String(t.text || '')) && String(t.text || '').indexOf(Y.lastName(p.name)) >= 0; }); } catch (e) { }
      s += risky || tipRisk ? 2 : 1.3; why.push(['d', '🟨 경고 · 퇴장 위험']); }   // sub-one-v1: the 비서's own 퇴장 위험 card counts here too, as in 교체 체크
    var g = GROUP[p.pos];
    if (mode === 'goal' && c.us <= c.them && g != null && g <= 2 && p.pos !== 'GK') { s += 0.8; why.push(['i', '공격 숫자 늘리기']); }
    if (mode === 'hold' && c.us > c.them && g != null && g >= 4) { s += 0.8; why.push(['i', '리드 지키기']); }
    if (p.goals > 0 && mode !== 'rest') s -= 0.6; // the man who scored today stays unless he must go
    if (p.pos === 'GK' && !(p.cond != null && p.cond <= 60)) s -= 3;
    if (mn < 45 && !(p.cond != null && p.cond <= 65) && !p.yellow) s *= 0.4;
    return { s: s, why: why };
  }
  function benchScore(b, outPos, c, mode) {
    var f = fit(outPos, b.pos), g = GROUP[b.pos], og = GROUP[outPos];
    (b.all || []).forEach(function (ps) { var f2 = fit(outPos, ps); if (f2 > f) f = f2; });   // sub-side-v1
    if (b.gk != null && outPos && (outPos === 'GK') !== b.gk) f = -9;   // sub-gk-v1 (PC 12-05: "Fry CB → O'Sullivan" GK): keepers only for keepers, whatever the position text says
    if (mode === 'goal' && c.us <= c.them && g != null && og != null && g > og) f += 1.4;
    if (mode === 'hold' && c.us > c.them && g != null && og != null && g < og) f += 1.4;
    var s = f * 2 + (b.cond != null ? (b.cond - 80) / 10 : 0) + (b.sharp != null ? (b.sharp - 70) / 25 : 0) + Math.min(1, (b.goals || 0) / 8);
    return { s: s, f: f };
  }
  function suggestions(c, mode) {
    var out = c.on.map(function (p) { return { p: p, n: need(p, c, mode) }; }).filter(function (x) { return x.n.s >= 1.4 && !S.queue.some(function (q) { return q.out === x.p.name; }) && !S.dismiss[x.p.name]; })
      .sort(function (a, b) { return b.n.s - a.n.s; });
    var taken = {}, recs = [];
    out.forEach(function (x) {
      if (recs.length >= 3) return;
      var best = c.bench.filter(function (b) { return !taken[b.name]; }).map(function (b) { return { b: b, k: benchScore(b, x.p.pos, c, mode) }; }).filter(function (y) { return y.k.f > (x.n.s >= 20 ? -1 : 0); })   // sub-pos-v2: two lines apart (ST → DM) is no suggestion unless he is injured
        .sort(function (a, b) { return b.k.s - a.k.s; })[0];
      if (!best) return;
      taken[best.b.name] = 1;
      var why = x.n.why.slice(0, 3);
      if (best.k.f >= 3) why.push(['', '같은 자리']); else if (best.k.f >= 2) why.push(['', '같은 라인']);
      if (best.b.cond != null) why.push(['', '↑ 체력 ' + best.b.cond + '%']);
      recs.push({ out: x.p, in: best.b, why: why });
    });
    return recs;
  }
  function benchFor(outName, c, mode) {
    var p = c.on.filter(function (x) { return x.name === outName; })[0];
    return c.bench.map(function (b) { return { b: b, k: benchScore(b, p ? p.pos : '', c, mode) }; }).sort(function (a, b) { return b.k.s - a.k.s; });
  }
  function startersFor(inName, c, mode) {
    var b = c.bench.filter(function (x) { return x.name === inName; })[0] || { pos: '' };
    return c.on.filter(function (p) { return !S.queue.some(function (q) { return q.out === p.name; }); }).map(function (p) { return { p: p, s: need(p, c, mode).s + fit(p.pos, b.pos) * 0.8 }; }).sort(function (a, b2) { return b2.s - a.s; });
  }

  // ── drawing ──
  var MODES = [['bal', '⚖️ 균형'], ['goal', '⚔️ 골 필요'], ['hold', '🛡️ 지키기'], ['rest', '💤 체력 아끼기']];
  function face(id, name) { try { return Y.faceHtml(id, name, 'face xs', 'me'); } catch (e) { return ''; } }
  function condCls(v) { return v == null ? '' : v >= 88 ? 'ok' : v >= 75 ? 'mid' : 'low'; }
  function bar(d, m, mineHome) {
    try { if (Y.mcOver && Y.mcOver(m)) return ''; } catch (e) { } // ft-hide-v1
    css();
    if (S.last && S.last.stop && String(m.playing) !== 'False') S.last = null;   // sub-stop-v1 (PC 12-05 웨스트햄: '멈춰 있어요' stayed at 52' after FM ran again)
    var c = context(d, m, mineHome), conf = cfg(); S.ctx = c;
    // The game's own numbers win (they count subs FM is holding for the next stoppage only once they are made).
    var max = c.gSubs != null ? Math.max(conf.max, c.gSubs + c.used) : conf.max;
    var free = c.gSubs != null ? c.gSubs - c.pend : S.left != null ? S.left : conf.max - c.used;
    var left = Math.max(0, free - S.queue.length);
    var stops = c.gStops != null ? c.gStops : S.stops;
    var dots = ''; for (var i = 0; i < max; i++) dots += '<i class="' + (i < max - free ? 'u' : i < max - free + S.queue.length ? 'q' : '') + '"></i>';
    var recs = c.bench.length ? suggestions(c, conf.mode) : [];
    var head = '<div class="qs-head"><b>🔁 교체</b>' + '<i class="yg-lab" title="실험 기능 · 아직 다듬는 중이에요 (설정 → 🧪 실험 기능)">🧪 실험</i>' + '<span class="qs-left" title="이 경기에서 쓴 교체 · 대기 중 · 남은 교체">' + dots + ' <em>' + left + '명 남음</em></span>'
      + (stops != null ? '<span class="qs-chip' + (stops <= 1 ? ' warn' : '') + '" title="경기 중 교체할 수 있는 남은 기회 (하프타임 교체는 세지 않아요). 한 번에 여러 명 바꾸면 기회는 1번만 써요">교체 기회 <b>' + stops + '</b>번 남음</span>' : '')
      + (c.pend ? '<span class="qs-chip" title="FM이 다음 경기 중단 때 넣어요">⏳ ' + c.pend + '명 대기</span>' : '')
      + '<span class="qs-modes">' + MODES.map(function (x) { return '<button class="qs-mode' + (conf.mode === x[0] ? ' on' : '') + '" data-qs-mode="' + x[0] + '">' + x[1] + '</button>'; }).join('') + '</span></div>';
    var recH = recs.length ? '<div class="qs-recs"><h6>🗂️ 비서 추천</h6>' + recs.map(function (r) {
      return '<div class="qs-rec"><div class="qs-m"><div class="qs-ln"><span class="o">↓ ' + esc(Y.lastName(r.out.name)) + ' <small>' + esc(r.out.pos || '') + '</small></span><span class="ar">→</span>' + face(r.in.id, r.in.name) + '<span class="i">↑ ' + esc(Y.lastName(r.in.name)) + ' <small>' + esc(fmtPos642(r.in.pos) || '') + '</small></span></div>'
        + '<div class="qs-why">' + r.why.map(function (w) { return '<span class="' + w[0] + '">' + esc(w[1]) + '</span>'; }).join('') + '</div></div>'
        + '<div class="qs-act"><button class="qs-go1" data-qs-out="' + esc(r.out.name) + '" data-qs-in="' + esc(r.in.name) + '">교체</button><button class="qs-add" data-qs-out="' + esc(r.out.name) + '" data-qs-in="' + esc(r.in.name) + '" title="대기열에 넣고 여러 명을 한 번에 교체">＋</button><button class="qs-no" data-qs-no="' + esc(r.out.name) + '" title="이 추천 숨기기">✕</button></div></div>';
    }).join('') + '</div>' : (c.bench.length ? '<p class="qs-calm">🗂️ 비서: 지금은 바꿀 선수가 안 보여요. 선수 줄을 누르면 직접 고를 수 있어요.</p>' : '<p class="qs-calm">후보 명단을 기다리는 중이에요.</p>');
    // sub-pin-v1 (PC 12-05 허더즈필드: the card showed Stansfield → Priske, the press sent Iwata → Solis): while the pointer is on the
    // bar the 추천 rows don't change under it (up to 6 s), so the button pressed is the pair on screen.
    if (S.hov && S.recH0 != null && Date.now() - S.hov < 6000 && !S.sending) recH = S.recH0; else S.recH0 = recH;
    var qH = S.queue.length ? '<div class="qs-q"><b>⏳ 대기 ' + S.queue.length + '명</b>' + S.queue.map(function (x, k) { return '<span class="qs-qi">↓ ' + esc(Y.lastName(x.out)) + ' → ↑ ' + esc(Y.lastName(x.in)) + '<button data-qs-x="' + k + '">✕</button></span>'; }).join('')
      + '<button class="qs-goall"' + (S.sending ? ' disabled' : '') + '>⚡ ' + S.queue.length + '명 한 번에 교체</button></div>' : '';
    var st = S.sending ? '<p class="qs-st run">⏳ 게임에 보내는 중…</p>' : S.last ? '<p class="qs-st ' + (S.last.ok ? 'ok' : 'bad') + '">' + esc(S.last.text) + '</p>' : '';
    if (S.pend.some(function (x) { return x.gAt != null; })) st += '<p class="qs-st ask">⚽ 골 뒤 FM이 「전술 변경을 수행할까요?」라고 물으면 <b>「예」</b> · 야고비가 보낸 교체(' + esc(S.pend.map(function (x) { return Y.lastName(x.out) + ' → ' + Y.lastName(x.in); }).join(', ')) + ')예요. 「아니요」면 교체가 취소돼요</p>';
    (S.lost || []).forEach(function (y) { st += '<p class="qs-st bad qs-lost">✕ ' + esc(Y.lastName(y.out) + ' → ' + Y.lastName(y.in)) + ' 교체가 FM에서 취소됐어요' + (y.goal ? ' (골 뒤 확인 창에서 「아니요」)' : '') + ' <button class="qs-go1" data-qs-out="' + esc(y.out) + '" data-qs-in="' + esc(y.in) + '">다시 보내기</button><button class="qs-no" data-qs-lost="' + esc(y.out) + '" title="닫기">✕</button></p>'; });
    setTimeout(decorate, 0);
    return '<div class="qs-bar">' + head + recH + qH + st + '<p class="qs-hint">선수 줄을 누르거나 🪑 후보를 끌어다 놓으면 교체 · 다음 볼 데드 때 들어가요</p></div>';
  }
  // Marks the rows of the table (drawn by the main page) that are queued.
  function decorate() {
    try {
      document.querySelectorAll('.mtc-man[data-man]').forEach(function (el) {
        var q = S.queue.filter(function (x) { return x.out === el.getAttribute('data-man'); })[0];
        el.classList.toggle('qs-pend', !!q); if (q) el.setAttribute('data-qs-in', '→ ' + Y.lastName(q.in)); else el.removeAttribute('data-qs-in');
      });
      document.querySelectorAll('.mtc-bn[data-bench]').forEach(function (el) { el.classList.toggle('qs-used', S.queue.some(function (x) { return x.in === el.getAttribute('data-bench'); })); });
    } catch (e) { }
  }
  function redraw() { try { Y.rerender(); } catch (e) { } }

  // ── picking ──
  function closePick() { var p = document.getElementById('qsPick'); if (p) p.remove(); }
  function openPick(anchor, html) {
    closePick();
    document.querySelectorAll('.mtc-pc').forEach(function (x) { x.remove(); }); // the hover card must not cover the list
    var box = document.createElement('div'); box.id = 'qsPick'; box.className = 'qs-pick'; box.innerHTML = html;
    document.body.appendChild(box);
    var r = anchor.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight;
    var x = Math.min(window.innerWidth - w - 8, Math.max(8, r.left + r.width / 2 - w / 2)), y = r.bottom + 6;
    if (y + h > window.innerHeight - 8) y = Math.max(8, r.top - h - 6);
    box.style.left = x + 'px'; box.style.top = y + 'px';
  }
  function pickBench(el) {
    var c = S.ctx; if (!c) return;
    var name = el.getAttribute('data-man'), list = benchFor(name, c, cfg().mode);
    if (!list.length) { openPick(el, '<p class="qs-pe">남은 후보가 없어요.</p>'); return; }
    openPick(el, '<h6>↓ ' + esc(name) + ' 대신 들어갈 선수</h6>' + list.map(function (x, i) {
      var b = x.b; return '<button class="qs-po" data-qs-out="' + esc(name) + '" data-qs-in="' + esc(b.name) + '">' + face(b.id, b.name) + '<span class="n">' + esc(b.name) + (i === 0 ? ' <em>추천</em>' : '') + '</span><small>' + esc(fmtPos642(b.pos) || '?') + '</small><i class="' + condCls(b.cond) + '">' + (b.cond != null ? b.cond + '%' : '–') + '</i>' + (x.k.f >= 3 ? '<u>같은 자리</u>' : x.k.f >= 2 ? '<u>같은 라인</u>' : x.k.f < 0 ? '<u class="x">다른 포지션</u>' : '') + '</button>';
    }).join('') + '<p class="qs-pf">누르면 바로 교체 · <label><input type="checkbox" id="qsHold"> 대기열에만 넣기</label></p>');
  }
  function pickStarter(el) {
    var c = S.ctx; if (!c) return;
    var name = el.getAttribute('data-bench'), list = startersFor(name, c, cfg().mode);
    openPick(el, '<h6>↑ ' + esc(name) + ' 넣고 뺄 선수</h6>' + list.map(function (x, i) {
      var p = x.p; return '<button class="qs-po" data-qs-out="' + esc(p.name) + '" data-qs-in="' + esc(name) + '">' + face(p.id, p.name) + '<span class="n">' + esc(p.name) + (i === 0 && x.s > 1 ? ' <em>추천</em>' : '') + '</span><small>' + esc(fmtPos642(p.pos) || '?') + '</small><i class="' + condCls(p.cond) + '">' + (p.cond != null ? p.cond + '%' : '–') + '</i>' + (p.rating != null ? '<u>' + p.rating.toFixed(1) + '</u>' : '') + (p.yellow ? '<u class="x">🟨</u>' : '') + '</button>';
    }).join('') + '<p class="qs-pf">누르면 바로 교체 · <label><input type="checkbox" id="qsHold"> 대기열에만 넣기</label></p>');
  }
  function addPair(out, inn) {
    S.queue = S.queue.filter(function (x) { return x.out !== out && x.in !== inn; });
    S.queue.push({ out: out, in: inn });
    S.last = null;
  }

  // ── sending ──
  // sub-stop-v2 (Fable pp-sub FIX-1, jacob's rule 'never to a stopped FM'): a paused FM sends no new match data, so 'playing' can still
  // say True for a few seconds after Space. The fast flags (five a second, also while paused) win: p 0 = stopped (even with o 1);
  // flags older than 7 s or FM's in-match tactics screen = not sure → nothing is sent. Period HalfTime = stopped.
  // '' = OK to send · 'stop' · 'tac' · 'check'
  function stopWhy(d) {
    try {
      var m = d && d.liveMatch && d.liveMatch.match, st = Y.state || {}, now = Date.now(); if (!m) return 'check';
      if (String(m.playing) === 'False' || /^\s*half\s*-?\s*time\s*$/i.test(String(m.period || ''))) return 'stop';   /* Fable FIX-2: only HalfTime (FirstHalf · SecondHalf · ExtraTimeHalf are play); overview left out like gmPaused (it can be True between highlights) */
      if (st.fmTcAt && now - st.fmTcAt < 7000) return 'tac';
      var f = st.fmFl; if (f) { if (now - (st.fmFlAt || 0) > 7000) return 'check'; if (f.p === 0) return 'stop'; }
      return '';
    } catch (e) { return 'check'; }
  }
  var STOP_KO = { stop: 'FM이 멈춰 있어요 · 경기가 흐르면 보낼 수 있어요 (하프타임은 FM 교체 화면)', tac: 'FM 전술 화면이 열려 있어요 · 닫고 경기가 흐를 때 보내요', check: 'FM 상태 확인 중 · 잠시 뒤 다시 눌러 주세요' };
  function send(pairs) {
    if (S.sending || !pairs.length) return;
    var sw = stopWhy(Y.state && Y.state.data); if (sw) { S.last = { ok: false, stop: 1, text: sw === 'stop' ? 'FM이 멈춰 있어요 · 경기를 재개한 뒤 눌러 주세요 (멈춘 FM에 교체를 보내면 FM이 「변경사항 적용」에서 기다려요)' : STOP_KO[sw] }; redraw(); return; }   // qa523e-v1 → sub-stop-v2
    if (S.lost) S.lost = S.lost.filter(function (y) { return !pairs.some(function (p) { return p.out === y.out; }); });
    S.sending = true; S.last = null; redraw();
    fetch('/api/match/sub', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subs: pairs.map(function (x) { return { out: x.out, in: x.in }; }), how: (function () { try { return localStorage.getItem('yagobi.sub.how') || undefined; } catch (e) { } })() })   /* sub-how-v2: PC probe only ('full' · 'noclose'); unset = default (no 'making changes', PC 621) */ })
      .then(function (r) { if (r.status === 404) throw new Error('old'); return r.json(); })
      .then(function (j) { if (!j || !j.ok) throw new Error(j && j.error || 'bad'); poll(pairs, 0); })
      .catch(function (e) { S.sending = false; S.last = { ok: false, text: String(e && e.message) === 'old' ? '이 기능은 야고비 모드를 업데이트해야 써요 (FM 재시작 필요)' : '보내지 못했어요: ' + (e && e.message || e) }; redraw(); });
  }
  function poll(pairs, n) {
    setTimeout(function () {
      fetch('/api/match/sub').then(function (r) { return r.json(); }).then(function (j) {
        var st = j && j.state;
        if ((st === 'queued' || st === 'idle') && n < 40) { poll(pairs, n + 1); return; }
        S.sending = false;
        var lines = (j && j.lines) || [];
        if (st === 'sent' || st === 'pending') {
          S.queue = S.queue.filter(function (x) { return !pairs.some(function (p) { return p.out === x.out && p.in === x.in; }); });
          S.left = null;
          if (st === 'pending') { var pm = Y.state && Y.state.data && Y.state.data.liveMatch && Y.state.data.liveMatch.match, pmn = minute(pm), psc = pm ? (+pm.hs || 0) + (+pm['as'] || 0) : null; pairs.forEach(function (p) { S.pend.push({ out: p.out, in: p.in, at: Date.now(), m0: pmn, sc0: pmn != null ? psc : undefined }); }); }   // sub-drop-v2: minute and score as sent
          var t = pairs.map(function (p) { return Y.lastName(p.out) + ' → ' + Y.lastName(p.in); }).join(', ') + ' 교체 준비 ✓ 경기가 다음에 멈출 때 들어가요';   // sub-pin-v1: says who goes off too
          S.last = { ok: true, text: t }; S.lastAt = Date.now(); S.lastIns = pairs.map(function (p) { return p.in; });
          try { var dd = Y.state.data, kk = Y.careerKey(dd, 'subsent'), LG = Y.loadJson(kk, []) || [], dt = String((dd.liveMatch && dd.liveMatch.match && dd.liveMatch.match.date) || (dd.next && dd.next[0] && dd.next[0].date) || dd.gameDate || '').slice(0, 10); pairs.forEach(function (p) { LG.push({ date: dt, out: p.out, in: p.in, rec: S.fromRec ? 1 : 0 }); }); if (LG.length > 300) LG = LG.slice(-300); Y.saveJson(kk, LG); } catch (e) { } S.fromRec = 0;   // plot-v1 용병술 장부 (기록만)
          // qs-done-v1 (PC 12-04 스완지: a half-time sub went into FM but the match list kept the man taken off as if on): what we sent is known,
          // so the 지금 평점 rows, the 교체 체크, the half-time 비서 and the timeline take it as done (FM's own minutes win once it gives them).
          try { var cm = S.ctx && S.ctx.m, Ys = Y.state || {}, ff = Ys.fmFl && Date.now() - (Ys.fmFlAt || 0) < 4000 && Ys.fmFl.t ? String(Ys.fmFl.t) : '', tm0 = ff || String(cm && cm.time || ''), mn = parseInt(tm0, 10); if (isNaN(mn)) mn = S.ctx && S.ctx.min; /* qs-done-v2: the clock from the fast flags (the 20 s read said 34' for a sub at 36:24) */ var tt = mn == null ? null : /^\s*\d+:\d+/.test(tm0) ? Math.min(130, mn + 1) : mn, /* FM counts 36:24 as 37' */ mk = Y.mcQsKey ? Y.mcQsKey(cm) : '';
            var QD = Y.state._qsDone && Y.state._qsDone.k === mk ? Y.state._qsDone : (Y.state._qsDone = { k: mk, l: [] }); pairs.forEach(function (p) { QD.l.push({ out: p.out, in: p.in, t: st === 'pending' ? null : tt, t0: tt }); }); /* qs-done-v3: a sub FM holds for the next dead ball gets its minute when he is first on the list (PC 링컨전: sent 73', on 77') */ } catch (e) { }
          try { Y.toast('🔁', '교체 준비 완료', t); } catch (e) { }
        } else S.last = { ok: false, text: (st === 'blocked' ? '' : '게임이 교체를 받지 않았어요 · ') + (lines.filter(function (l) { return !/^전술 |^명단 |^남은 |^단계 |^화면 닫힘/.test(l); }).join(' · ') || st || '응답 없음') };
        var lm = lines.filter(function (l) { return /^남은 교체/.test(l); })[0];
        if (lm) { var a = /남은 교체 (\d+)/.exec(lm), b = /기회 (\d+)/.exec(lm); if (a && st !== 'pending') S.left = +a[1]; if (b) S.stops = +b[1]; }
        redraw();
      }).catch(function () { if (n < 40) poll(pairs, n + 1); else { S.sending = false; S.last = { ok: false, text: '응답이 없어요' }; redraw(); } });
    }, 600);
  }

  // ── events (once) ──
  var dragName = null;
  document.addEventListener('pointerover', function (e) { var inBar = !!(e.target.closest && e.target.closest('.qs-bar')); if (inBar && !S.hov) S.hov = Date.now(); else if (!inBar && S.hov) { S.hov = 0; } }, true);
  var PD = null; document.addEventListener('pointerdown', function (e) { var b = e.target.closest && e.target.closest('.qs-go1,.qs-add'); PD = b ? { el: b, out: b.getAttribute('data-qs-out'), in: b.getAttribute('data-qs-in') } : null; }, true);
  var OFF = true;   // fm-ctl-off-v1 (jacob 12-14 "야고비에서 에펨 조종하는 기능들은 없애"): no subs from the match screen (row/bench picks, 교체 buttons); code kept. pp board subs stay.
  document.addEventListener('click', function (e) {
    if (OFF) return;
    var t = e.target;
    var po = t.closest && t.closest('.qs-po');
    if (po) { var hold = document.getElementById('qsHold'); var out = po.getAttribute('data-qs-out'), inn = po.getAttribute('data-qs-in'); closePick(); if (hold && hold.checked) { addPair(out, inn); redraw(); } else send([{ out: out, in: inn }]); return; }
    if (t.closest && t.closest('#qsPick')) return;
    closePick();
    var b;
    if ((b = t.closest && t.closest('[data-qs-mode]'))) { setCfg('mode', b.getAttribute('data-qs-mode')); S.dismiss = {}; redraw(); return; }
    if ((b = t.closest && t.closest('.qs-go1'))) { if (!PD || PD.el !== b || PD.out !== b.getAttribute('data-qs-out') || PD.in !== b.getAttribute('data-qs-in')) return; e.stopPropagation(); S.fromRec = 1; /* plot-v1 */ send([{ out: PD.out, in: PD.in }]); PD = null; return; }   // sub-pin-v1: only the pair pressed down on
    if ((b = t.closest && t.closest('.qs-add'))) { addPair(b.getAttribute('data-qs-out'), b.getAttribute('data-qs-in')); redraw(); return; }
    if ((b = t.closest && t.closest('[data-qs-lost]'))) { var lo = b.getAttribute('data-qs-lost'); S.lost = (S.lost || []).filter(function (y) { return y.out !== lo; }); redraw(); return; }
    if ((b = t.closest && t.closest('[data-qs-no]'))) { S.dismiss[b.getAttribute('data-qs-no')] = 1; redraw(); return; }
    if ((b = t.closest && t.closest('[data-qs-x]'))) { S.queue.splice(+b.getAttribute('data-qs-x'), 1); redraw(); return; }
    if ((b = t.closest && t.closest('.qs-goall'))) { send(S.queue.slice()); return; }
    if ((b = t.closest && t.closest('.qs-on .mtc-man[data-man]'))) { e.preventDefault(); e.stopPropagation(); pickBench(b); return; }
    if ((b = t.closest && t.closest('.mtc-bn[data-bench]')) && S.ctx) { e.preventDefault(); e.stopPropagation(); pickStarter(b); return; }
  }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closePick(); });
  document.addEventListener('dragstart', function (e) { if (OFF) return; var b = e.target.closest && e.target.closest('.mtc-bn[data-bench]'); if (!b) return; dragName = b.getAttribute('data-bench'); try { e.dataTransfer.setData('text/plain', dragName); e.dataTransfer.effectAllowed = 'move'; } catch (x) { } b.classList.add('qs-drag'); });
  document.addEventListener('dragend', function (e) { dragName = null; document.querySelectorAll('.qs-drag,.qs-over').forEach(function (el) { el.classList.remove('qs-drag'); el.classList.remove('qs-over'); }); });
  document.addEventListener('dragover', function (e) { if (!dragName) return; var r = e.target.closest && e.target.closest('.mtc-man[data-man]'); if (!r) return; e.preventDefault(); document.querySelectorAll('.qs-over').forEach(function (el) { if (el !== r) el.classList.remove('qs-over'); }); r.classList.add('qs-over'); });
  document.addEventListener('drop', function (e) { if (!dragName) return; var r = e.target.closest && e.target.closest('.mtc-man[data-man]'); if (!r) return; e.preventDefault(); addPair(r.getAttribute('data-man'), dragName); dragName = null; redraw(); });

  // ── look ──
  var cssDone = false;
  function css() {
    if (cssDone) return; cssDone = true;
    var s = document.createElement('style'); s.id = 'qsCss';
    s.textContent = [
      '.yg-lab{display:inline-flex;align-items:center;gap:2px;margin-left:6px;padding:1px 7px;border-radius:999px;font-style:normal;font-size:10.5px;font-weight:800;line-height:16px;letter-spacing:0;color:var(--uic10_17_1, #d8b4fe);background:#a855f722;border:1px solid #a855f766;white-space:nowrap;vertical-align:1px;cursor:help}',
      '.qs-bar{border:1px solid var(--line,var(--uin12, #223047));border-radius:12px;padding:9px 10px;margin:0 0 10px;background:color-mix(in srgb,var(--card,var(--uin9, #141e2c)) 88%,var(--accent,var(--uic8_14_2, #4ea1ff)) 12%)}',
      '.qs-head{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:12.5px}',
      '.qs-left{display:inline-flex;align-items:center;gap:3px;color:var(--muted,var(--uin27, #8a98ad))}.qs-left i{width:8px;height:8px;border-radius:50%;background:var(--uic5_15_2, #3ccf7a);display:inline-block}.qs-left i.u{background:var(--uin16, #3a465a)}.qs-left i.q{background:var(--uic8_14_2, #4ea1ff)}.qs-left em{font-style:normal;margin-left:4px;color:var(--text,var(--uin38, #e8eef7));font-weight:700}',
      '.qs-chip{font-size:11px;border:1px solid var(--line,var(--uin12, #223047));border-radius:20px;padding:2px 8px;color:var(--muted,var(--uin27, #8a98ad))}',
      '.qs-chip b{color:var(--text,var(--uin38, #e8eef7));font-weight:800}.qs-chip.warn{border-color:var(--uic1_11_1, #b4532a);color:var(--uic2_15_1, #f0a070)}.qs-chip.warn b{color:var(--uic2_17_1, #ffb27a)}',
      '.qs-modes{margin-left:auto;display:flex;gap:4px;flex-wrap:wrap}.qs-mode{font:inherit;font-size:11px;border:1px solid var(--line,var(--uin12, #223047));background:transparent;color:var(--muted,var(--uin27, #8a98ad));border-radius:8px;padding:3px 7px;cursor:pointer}.qs-mode.on{border-color:var(--accent,var(--uic1_14_2, #ff5d6c));color:var(--text,var(--uin38, #e8eef7));background:color-mix(in srgb,var(--accent,var(--uic1_14_2, #ff5d6c)) 16%,transparent)}',
      '.qs-recs{display:flex;flex-direction:column;gap:5px;margin-top:8px}.qs-recs h6{margin:0 0 1px;font-size:11px;color:var(--muted,var(--uin27, #8a98ad));font-weight:600}',
      '.qs-rec{border:1px solid var(--line,var(--uin12, #223047));border-radius:10px;padding:6px 8px;background:var(--card,var(--uin9, #141e2c));display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:8px}.qs-m{min-width:0;display:flex;flex-direction:column;gap:4px}',
      '.qs-ln{display:flex;align-items:center;gap:5px;font-weight:700;font-size:12.5px;flex-wrap:wrap}.qs-ln .o{color:var(--uic1_15_1, #ff8f8f)}.qs-ln .i{color:var(--uic5_17_1, #7fe0a6)}.qs-ln small{color:var(--muted,var(--uin27, #8a98ad));font-weight:500}.qs-ln .ar{color:var(--muted,var(--uin27, #8a98ad))}.qs-ln .face{width:20px;height:20px}',
      '.qs-why{display:flex;flex-wrap:nowrap;gap:4px;overflow:hidden}.qs-why span{white-space:nowrap;font-size:10.5px;border-radius:10px;padding:1px 7px;background:color-mix(in srgb,var(--line,var(--uin12, #223047)) 80%,transparent);color:var(--text,var(--uin35, #c9d4e4))}.qs-why .w{background:var(--uin12, #3a2a12);color:var(--uic3_17_1, #f5c06a)}.qs-why .d{background:var(--uin10, #3a1717);color:var(--uic1_16_1, #ff9a9a)}.qs-why .i{background:var(--uic8_6_0, #14304d);color:var(--uic8_17_1, #9fd0ff)}',
      '.qs-act{display:flex;gap:4px}.qs-act button,.qs-goall{font:inherit;font-weight:700;font-size:12px;border:0;border-radius:8px;padding:6px 8px;cursor:pointer}.qs-go1{min-width:54px;background:var(--uic8_14_2, #4ea1ff);color:var(--uin7, #06121f)}.qs-add,.qs-no{background:transparent;border:1px solid var(--line,var(--uin12, #223047))!important;color:var(--muted,var(--uin27, #8a98ad))}',
      '.qs-q{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:8px;border:1px dashed var(--uic8_14_2, #4ea1ff);border-radius:10px;padding:6px 8px;font-size:12px}.qs-qi{background:color-mix(in srgb,var(--uic8_14_2, #4ea1ff) 15%,transparent);border-radius:8px;padding:2px 4px 2px 8px}.qs-qi button{border:0;background:none;color:var(--muted,var(--uin27, #8a98ad));cursor:pointer}.qs-goall{margin-left:auto;background:linear-gradient(90deg,var(--uic8_14_2, #4ea1ff),var(--uic9_12_2, #7b6cff));color:#fff}.qs-goall[disabled]{opacity:.5}',
      '.qs-st.ask{color:var(--uic3_18_1, #ffd166);background:#ffd16614;border:1px solid #ffd16655;border-radius:8px;padding:5px 8px}.qs-st.ask b{color:#fff}.qs-lost{display:flex;align-items:center;gap:6px;flex-wrap:wrap}.qs-lost button{font:inherit;font-size:11.5px;font-weight:700;border-radius:7px;padding:3px 8px;cursor:pointer;border:0}.qs-lost .qs-no{border:1px solid var(--line,var(--uin12, #223047));background:transparent;color:var(--muted,var(--uin27, #8a98ad))}',
      '.mtc-subl .msl .alt .msl-go{float:right;margin:-2px 0 0 8px;font:inherit;font-size:11.5px;font-weight:800;border:0;border-radius:7px;padding:3px 10px;background:var(--uic8_14_2, #4ea1ff);color:var(--uin7, #06121f);cursor:pointer;min-width:0}',   // sub-one-v1: the 교체 체크 row's 교체 button
      '.qs-st{margin:7px 0 0;font-size:12px}.qs-st.ok{color:var(--uic5_17_1, #7fe0a6)}.qs-st.bad{color:var(--uic1_16_1, #ff9a9a)}.qs-st.run{color:var(--uic8_17_1, #9fd0ff)}',
      '.qs-calm,.qs-hint{margin:7px 0 0;font-size:11.5px;color:var(--muted,var(--uin27, #8a98ad))}.qs-hint{font-size:10.5px;opacity:.8}',
      '.qs-on .mtc-man[data-man]{cursor:default;position:relative}.qs-on .mtc-man[data-man]:hover{background:color-mix(in srgb,var(--uic8_14_2, #4ea1ff) 10%,transparent)}',
      '.mtc-man.qs-pend{background:color-mix(in srgb,var(--uic8_14_2, #4ea1ff) 14%,transparent)!important;box-shadow:inset 3px 0 0 var(--uic8_14_2, #4ea1ff)}.mtc-man.qs-pend::before{content:attr(data-qs-in);position:absolute;right:6px;top:-7px;font-size:10px;font-weight:700;background:var(--uic8_14_2, #4ea1ff);color:var(--uin7, #06121f);border-radius:6px;padding:0 6px}',
      '.mtc-man.qs-over{outline:2px dashed var(--uic8_14_2, #4ea1ff);outline-offset:-2px;border-radius:8px}',
      '.mtc-bn[data-bench]{cursor:grab}.mtc-bn.qs-drag{opacity:.55}.mtc-bn.qs-used{opacity:.45}',
      '.qs-pick{position:fixed;z-index:90;min-width:250px;max-width:330px;max-height:60vh;overflow:auto;background:var(--card,var(--uin9, #141e2c));border:1px solid var(--line,var(--uin12, #223047));border-radius:12px;box-shadow:0 12px 32px rgba(0,0,0,.45);padding:8px}',
      '.qs-pick h6{margin:2px 4px 6px;font-size:12px;color:var(--muted,var(--uin27, #8a98ad))}',
      '.qs-po{display:grid;grid-template-columns:24px 1fr auto auto auto;align-items:center;gap:6px;width:100%;font:inherit;font-size:12.5px;text-align:left;background:none;border:0;border-radius:8px;padding:5px 6px;color:var(--text,var(--uin38, #e8eef7));cursor:pointer}.qs-po:hover{background:color-mix(in srgb,var(--uic8_14_2, #4ea1ff) 14%,transparent)}',
      '.qs-po .face{width:22px;height:22px}.qs-po .n{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.qs-po .n em{font-style:normal;font-size:10px;background:var(--uic8_14_2, #4ea1ff);color:var(--uin7, #06121f);border-radius:6px;padding:0 5px;margin-left:3px}.qs-po small{color:var(--muted,var(--uin27, #8a98ad))}',
      '.qs-po i{font-style:normal;font-weight:700}.qs-po i.ok{color:var(--uic5_15_2, #3ccf7a)}.qs-po i.mid{color:var(--uic2_16_1, #f0a73a)}.qs-po i.low{color:var(--uic1_12_2, #e2453c)}.qs-po u{text-decoration:none;font-size:10px;color:var(--muted,var(--uin27, #8a98ad))}.qs-po u.x{color:var(--uic2_16_1, #f0a73a)}',
      '.qs-pf,.qs-pe{margin:6px 4px 2px;font-size:11px;color:var(--muted,var(--uin27, #8a98ad))}'
    ].join('\n');
    document.head.appendChild(s);
  }

  // v5.19: 🏟️ 하프타임 팝업 (mod-halftime.js), loaded once our match is live; a button on this bar reopens it at half-time.
  var htLoad = 0;
  function htHook(d, m, mineHome) {
    try {
      if (!Y.mods.halftime && !htLoad && !document.querySelector('script[src*="mod-halftime"]')) { htLoad = 1; var sc = document.createElement('script'); sc.src = '/mod-halftime.js?b=' + Date.now(); document.head.appendChild(sc); }
      var H = Y.mods.halftime; if (!H) return '';
      H.tick();
      return H.isHT(m) ? '<button class="qs-htb" data-ht-open="1">📊 하프타임 리포트</button>' : '';
    } catch (e) { return ''; }
  }
  var barCore = bar;
  bar = function (d, m, mineHome) { var h = barCore(d, m, mineHome), b = htHook(d, m, mineHome); return b ? h.replace('<span class="qs-modes">', b + '<span class="qs-modes">') : h; };

  // Space = FM's own play/pause, from Yagobi's live screen (not while typing). Needs the DLL's /api/match/pause.
  var PZ = { on: false, at: 0, warned: 0 };
  function pzLive() { try { var d = Y.state.data, m = d && d.liveMatch && d.liveMatch.match; return !!(m && m.live && !m.done) && Y.state.view === 'game'; } catch (e) { return false; } }
  function pzBadge() {
    var b = document.getElementById('ygPause');
    if (!PZ.on) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('div'); b.id = 'ygPause'; b.style.cssText = 'position:fixed;top:14px;left:50%;transform:translateX(-50%);z-index:90;background:#0b1220ee;border:1px solid var(--uic3_18_1, #ffd166);color:var(--uic3_18_1, #ffd166);font-weight:800;font-size:14px;padding:6px 16px;border-radius:999px;box-shadow:0 6px 20px #0008;pointer-events:none;letter-spacing:.3px'; document.body.appendChild(b); }
    b.textContent = '⏸ 일시정지 · 스페이스로 다시 시작';
  }
  document.addEventListener('keydown', function (e) {
    if (e.code !== 'Space' && e.key !== ' ') return;
    var t = e.target, tag = t && t.tagName;
    if (e.repeat || e.ctrlKey || e.altKey || e.metaKey || tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) return;
    if (!pzLive()) return;
    if (Y.labOn && !Y.labOn()) return; // 실험 기능 off: Space is not FM's play/pause here
    if (Y.pauseToggle) return; // v5.20: app.js owns Space/P in a match (button + real state)
    e.preventDefault();
    fetch('/api/match/pause', { method: 'POST' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
      if (j && j.state === 'queued') { PZ.on = !PZ.on; PZ.at = Date.now(); pzBadge(); try { Y.toast(PZ.on ? '⏸' : '▶', PZ.on ? '일시정지' : '다시 시작', PZ.on ? 'FM 경기를 멈췄어요' : 'FM 경기를 다시 시작했어요'); } catch (er) { } }
    }).catch(function () { if (Date.now() - PZ.warned > 10000) { PZ.warned = Date.now(); try { Y.toast('⏸', '스페이스 일시정지', '다음 야고비 업데이트(FM을 끈 뒤 설치)부터 돼요'); } catch (er) { } } });
  });
  // The game's own state wins once the next read arrives (e.g. paused or resumed in FM itself).
  setInterval(function () {
    try {
      var m = Y.state.data.liveMatch.match; if (!m || !m.live || m.done) { if (PZ.on) { PZ.on = false; pzBadge(); } return; }
      if (Date.now() - PZ.at < 4000 || m.playing == null) return;
      if (PZ.on && String(m.playing) === 'True') { PZ.on = false; pzBadge(); }
    } catch (e) { }
  }, 2000);

  // v5.19 (jacob): a clear swap sign beside the man who came on (green ↑ minute) and the man who went off (red ↓ minute)
  // in every player list (지금 평점, the match report), like FM and FotMob. The rows already know it (data-sub); this draws it.
  function subMarks() {
    var by = (Y.state && Y.state.mcMenBy) || {};
    document.querySelectorAll('.mtc-man[data-sub]').forEach(function (row) {
      var b = row.querySelector('.nm b'); if (!b || b.querySelector('.sbm, .ygsb')) return;
      var t = row.getAttribute('data-sub') || '', on = /^↑/.test(t), red = /퇴장/.test(t), mn = (/(\d+)\s*분/.exec(t) || [])[1];
      if (red) return;
      var p = by[row.getAttribute('data-mcman')] || {}, f = p._for && p._for.name ? p._for.name : '';
      if (!on) { Object.keys(by).forEach(function (k) { var q = by[k]; if (q && q._for && q._for.name === row.getAttribute('data-mcman') && !q._gone) f = q.name; }); }
      var i = document.createElement('i'); i.className = 'ygsb ' + (on ? 'on' : 'off');
      i.title = on ? (mn ? mn + '분에 ' : '') + '교체로 들어옴' + (f ? ' · ' + f + ' 대신' : '') : (mn ? mn + '분에 ' : '') + '교체로 나감' + (f ? ' · ' + f + ' 투입' : '');
      i.innerHTML = '<svg viewBox="0 0 12 12"><path d="' + (on ? 'M6 1.5l4 4.5H7.5V10.5h-3V6H2z' : 'M6 10.5L2 6h2.5V1.5h3V6H10z') + '"/></svg>' + (mn ? mn + "'" : '');
      b.appendChild(i);
    });
  }
  (function () {
    var st = document.createElement('style'); st.textContent = '.ygsb{display:inline-flex;align-items:center;gap:2px;font-style:normal;font-size:10.5px;font-weight:800;margin-left:6px;padding:1px 6px 1px 3px;border-radius:9px;vertical-align:middle;line-height:15px}.ygsb svg{width:11px;height:11px;fill:currentColor}.ygsb.on{color:var(--uic5_14_2, #22c55e);background:#22c55e1f;border:1px solid #22c55e55}.ygsb.off{color:var(--uic1_14_2, #ff6b6b);background:#ff6b6b1a;border:1px solid #ff6b6b55}.mtc-man.gone .ygsb{opacity:1}';
    document.head.appendChild(st);
    var q = false; new MutationObserver(function () { if (q) return; q = true; requestAnimationFrame(function () { q = false; try { subMarks(); } catch (e) { } }); }).observe(document.body, { childList: true, subtree: true });
    try { subMarks(); } catch (e) { }
  })();

  Y.mods.subs = { off: OFF, bar: bar, _state: S, prune: function (m, h) { try { if (S.pend.length || S.lost) prune(m, h); } catch (e) { } }, _suggest: function (d, m, h, o) { var c = context(d, m, h); if (o && o.ht && c) c.min = Math.max(c.min || 0, 50); /* qa523b-v1: at half-time, as at 50' */ return suggestions(c, (o && o.mode) || cfg().mode); }, ctx: function (d, m, h) { return context(d, m, h); }, send: send, pick: pickBench, bench: function (c, out) { return benchFor(out, c, cfg().mode); }, stopWhy: stopWhy, stopKo: STOP_KO };   // pp-sub-v1: the FM 위 선수 기록 판 lists the same bench order   // pp-tab-v1: the 선수 표 menu opens the same bench picker
})();
