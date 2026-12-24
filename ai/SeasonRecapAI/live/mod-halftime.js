/* Read-only HT/FT reports. Keep the header draggable and actions clear of the scrolling match details. */
(function(){
'use strict';
function fmtPos642(p){return window.YG.fm642 ? window.YG.fm642(p):p;}
var Y = window.YG;if(!Y || Y.mods.halftime)return;   // loaded once (app.js and the 교체 bar may both ask)
  var YIC_HT ={'⚽':'goal','🟥':'red','🟨':'yellow'};   // yic-v1: 전반 타임라인 그림 아이콘
  var esc = Y.esc,cleanName = Y.cleanName;
function okName(n){return /[^\d\s().,#-]{2,}/.test(String(n || '').replace(/\b\d{1,3}(st|nd|rd|th)\b/gi,''));}   // qa523a-v1
  function last(n){n = String(n || '').replace(/\s*\(?\b\d{1,3}(st|nd|rd|th)\b\)?/gi,' ').trim(); /* qa523a-v1 */ try{return Y.lastName(n);}catch(e){var p = String(n || '').trim().split(/\s+/);return p[p.length - 1]|| n;}}

  var H ={id:null,open:false,ft:false,ftId:null,ftAuto:{},auto:{},autoPre:{},pre:false,plan:null,sent:null,sending:false,bodyHT:null};

  // ── when is it half-time ──
  function mineHomeOf(d,m){return m.mineHome != null ? !!m.mineHome:m.home === d.club;}
function mid(m){return[m.date || '',m.home || '',m.away || ''].join('|');}
function minute(m){try{return Y.mcMinute(m)|| 0;}catch(e){var n = parseInt(String(m && m.time || ''),10);return isNaN(n)? 0:n;}}
  // Half-time = the clock has stopped at 45:00 (or stood still for over 4 s between 45 and 50), not the overview
  // screen between highlights in added time.
  // Half-time = the clock stands at 45 across at least two fresh reads (reads come every few seconds, so a clock
  // that only looks still between reads is not enough), with FM showing the break (overview) or exactly 45:00.
  // Once the clock moves again after that, the second half has started: no more auto-open, and the popup closes.
  var CK ={t:null,at:0,upd:null,n:0,id:null},SECOND ={};
function isHT(m){
    if (!m || !m.live || m.done) return false;
    var mn = minute(m), t = String(m.time || ''), id = mid(m), upd = null;
    try { var lmU = Y.state.data.liveMatch; upd = (lmU && lmU.updated) || Y.state.data.updated || null; } catch (e) { }
    if (CK.id !== id) { CK = { t: null, at: 0, upd: null, n: 0, id: id }; }
    // A period change may precede the first second-half clock update.
    if (/^(?:2h|2nd|second|후반|extra|연장|penalty|승부|full|ft)/i.test(String(m.period || '').trim())) SECOND[id] = 1;
    if (CK.t !== t) { if (CK.ht) SECOND[id] = 1; CK.t = t; CK.at = Date.now(); CK.n = 0; CK.ht = false; }
    else if (upd !== CK.upd) CK.n++;
    CK.upd = upd;
    if (SECOND[id] || mn > 55) { if (mn > 55) SECOND[id] = 1; return false; }
    if (/Half.?Time/i.test(String(m.period || ''))) { CK.ht = true; return true; }   // qa523d-v1: FM's own half-time (added time, or no re-reads at the break)   // qa522k-v1: first-half added time ("46:15") is not the second half
    if (mn >= 46 && !/^45/.test(t.trim()) && !/HT|하프/i.test(t)) return false;
    if (mn < 45 || mn > 50) return false;
    var still = CK.n >= 2 && Date.now() - CK.at > 4000;
    var ht = /HT|하프/i.test(t) || (still && /^45(:00)?'?$/.test(t.trim())) || (still && m.overview === 'True');
    if (ht) CK.ht = true;
    return ht;
  }

  // ── reading the match ──
  var GOOD = /focus|motivat|fired|ready|confiden|determin|relax|happy|delight|집중|의욕|자신|준비|결의|편안|만족|기뻐/i;
  var BAD = /nervous|complacen|lack|distract|unmotiv|angry|frustrat|annoy|anxious|subdued|disappoint|긴장|안일|산만|의욕\s*없|화가|짜증|불안|실망|위축|자신감\s*부족/i;
  function bodyKind(s) { return !s ? '' : BAD.test(s) ? 'bad' : GOOD.test(s) ? 'good' : 'mid'; }
  function bodyFace(s) { var k = bodyKind(s); return k === 'bad' ? '😟' : k === 'good' ? '😊' : k === 'mid' ? '🙂' : '·'; }
  function st(m, home, k) {
    var s = home ? m.hStats : m.aStats, v = s && s[k];
    if (v == null && s) v = k === 'TotalShots' ? s.Shots : k === 'TotalPossession' ? s.Possession : null;
    return (typeof v === 'number' || (typeof v === 'string' && v.trim())) && isFinite(+v) && +v >= 0 ? +v : null;
  }

  function isFT(m) { return !!m && (!!m.done || /^\s*full\s*-?\s*time\s*$/i.test(String(m.period || ''))); }
  function ctx(d, m) {
    var mh = mineHomeOf(d, m), sq = {};
    ((d && d.squad) || []).forEach(function (p) { sq[cleanName(p.name)] = p; });
    var subs = Y.mods.subs, c = subs && subs.ctx ? subs.ctx(d, m, mh) : null;
    var men = ((mh ? m.hMen : m.aMen) || []).filter(function (p) { return p && p.name; });
    var byName = {}; men.forEach(function (p) { byName[cleanName(p.name)] = p; });
    var lu = {}; ((d && d.lineup) || []).forEach(function (x) { if (x && x.name) lu[cleanName(x.name)] = x; });
    var pk = false; try { pk = Y.mcPairsKnown ? Y.mcPairsKnown(men.slice(0, 11).map(function (p) { return Y.mcBitSlot(p); })) : false; } catch (e) { pk = false; }
    var on = (c ? c.on : men.slice(0, 11).map(function (p) { return { name: cleanName(p.name), pos: '', cond: p.cond, rating: p.rating, yellow: !!p.yellow }; })).map(function (p) {
      var raw = byName[p.name] || {}, q = sq[p.name] || {}, x = lu[p.name] || null, bp = '', bs = null; try { bp = Y.mcBitPos(raw) || ''; bs = Y.mcBitSlot ? Y.mcBitSlot(raw) : null; } catch (e) { }
      // v5.22: the slot he holds in this match (FM's mask, DMCL/MCR …) before his slot in the season's usual eleven
      // (that one still wins for a plain central mask when this game build hands over no left/right bit at all).
      var sl = bs && (!p.pos || p.pos === bs.pos) && (pk || !x || x.pos !== bs.pos || bs.side !== 0) ? { raw: bs.raw, line: bs.line, pos: bs.pos } : x ? { raw: x.raw || x.pos, line: x.line, pos: x.pos } : null;
      // sub-slot-v1: no mask at all for a man who came on → the place of the man he replaced (mask, then the usual eleven, then his squad position), not his own usual place
      var ih = null; if (!bp && raw._cameOn && raw._for) { try { ih = (function inh(f, n) { if (!f || n > 4) return null; var fb = ''; try { fb = Y.mcBitPos(f) || ''; } catch (e) { } var fn = cleanName(f.name), fx = lu[fn], fq = sq[fn], ps = fb || (fx && fx.pos) || '';
        if (!ps && f._cameOn && f._for) { var r = inh(f._for, n + 1); if (r) return r; } if (!ps && fq && Y.posName) ps = Y.posName(String(fq.pos || '').split(/[ ,/]/)[0]) || ''; return ps ? { pos: ps, slot: fx && fx.pos === ps ? { raw: fx.raw || fx.pos, line: fx.line, pos: fx.pos } : null } : null; })(raw._for, 0); } catch (e) { ih = null; } }
      if (ih) return { name: p.name, pos: ih.pos, slot: ih.slot, cond: p.cond, rating: p.rating, yellow: p.yellow || !!raw.yellow, red: !!raw.red, goals: raw.goals || 0, assists: raw.assists || 0, id: p.id || q.id, inj: !!p.inj,
        body: raw.body || '', morale: q.morale || '', km: raw.km, shots: raw.shots || 0, passes: raw.passes, passesOk: raw.passesOk, tackles: raw.tackles || 0 };
      return { name: p.name, pos: p.pos || bp || (x && x.pos) || '', slot: sl, cond: p.cond, rating: p.rating, yellow: p.yellow || !!raw.yellow, red: !!raw.red, goals: raw.goals || 0, assists: raw.assists || 0, id: p.id || q.id, inj: !!p.inj,
        body: raw.body || '', morale: q.morale || '', km: raw.km, shots: raw.shots || 0, passes: raw.passes, passesOk: raw.passesOk, tackles: raw.tackles || 0 };
    });
    var them = ((mh ? m.aMen : m.hMen) || []).filter(function (p) { return p && p.name; });
    var us = +(mh ? m.hs : m['as']) || 0, ts = +(mh ? m['as'] : m.hs) || 0;
    var S = (Y.state && Y.state.mcS) || null, L = S && S.live && S.live.id === mid(m) ? S.live : { pts: [], ev: [] };
    var ourRed = men.filter(function (p) { return p.red; }).length, oppRed = them.filter(function (p) { return p.red; }).length;   // qa522v-v1
    var ft = isFT(m), N = ft ? (minute(m) > 105 ? 120 : 90) : 45;   // ft-rep-v1: the full-time report reads the whole match
    return { ft: ft, N: N, d: d, m: m, mh: mh, on: on, bench: c ? c.bench : [], c: c, them: them, us: us, ts: ts, L: L, ourRed: ourRed, oppRed: oppRed, man: oppRed - ourRed,
      ux: st(m, mh, 'ExpectedGoals'), tx: st(m, !mh, 'ExpectedGoals'), ush: st(m, mh, 'TotalShots'), tsh: st(m, !mh, 'TotalShots'),
      uso: st(m, mh, 'ShotsOnTarget'), tso: st(m, !mh, 'ShotsOnTarget'), po: st(m, mh, 'TotalPossession'), pass: st(m, mh, 'PassCompletionPercentage'),
      ourName: mh ? m.home : m.away, oppName: mh ? m.away : m.home, ourLogo: mh ? m.homeLogo : m.awayLogo, oppLogo: mh ? m.awayLogo : m.homeLogo };
  }

  // 5-minute swings of the first half (the same sum as the match screen's 📈 경기 흐름).
  function flowBins(C) {
    var N = C.N || 45, nb = N / 5, lim = C.ft ? N + 12 : 47, pts = C.L.pts || [], bins = [], i; for (i = 0; i < nb; i++) bins.push(0);
    for (i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i]; if ((b.t || 0) > lim) break;
      var dh = (b.hx - a.hx) * 6 + (b.hh - a.hh) * 0.7 + (b.hs - a.hs) * 1.5, da = (b.ax - a.ax) * 6 + (b.ah - a.ah) * 0.7 + (b['as'] - a['as']) * 1.5;
      var v = C.mh ? dh - da : da - dh, k = Math.max(0, Math.min(nb - 1, Math.floor(((b.t || 0) - 0.01) / 5)));
      if (!isNaN(v)) bins[k] += v;
    }
    return bins;
  }
  // 📊 경기 기록: the same team numbers as the match screen. ht-side-v1 (PC 12-05 셰필드 원정: the score line on top reads home:away,
  // this box read us·them, so away numbers swapped sides): home on the left here too, like FM and the score line; our name in bold.
  var BARS = [['TotalPossession', '점유율', '%'], ['TotalShots', '슈팅'], ['ShotsOnTarget', '유효 슈팅'], ['ExpectedGoals', 'xG', 2], ['PassCompletionPercentage', '패스 성공', '%'],
    ['ChancesCreated', '만든 기회'], ['Corners', '코너킥'], ['FoulsMade', '파울'], ['Offsides', '오프사이드'], ['TackleCompleted', '태클 성공']];
  // Use one displayed pair for both the marked row and the manager's reading.
  function htEvidence(C) {
    var order = [3, 2, 1, 0];
    for (var i = 0; i < order.length; i++) {
      var b = BARS[order[i]], us = st(C.m, C.mh, b[0]), them = st(C.m, !C.mh, b[0]);
      if (us == null || them == null) continue;
      var f = function (v) { return b[2] === 2 ? v.toFixed(2) : String(Math.round(v)); };
      var a = f(us), t = f(them), unit = b[2] === '%' ? '%' : '';
      return { key: b[0], text: b[1] + ' · 우리 ' + a + unit + ' / 상대 ' + t + unit + ' · ' +
        (a === t ? '동일' : +a > +t ? '우리 우세' : '상대 우세') };
    }
    return { key: '', text: '양 팀 비교 기록 아직 없음' };
  }
  function statsBox(C, proof) {
    var rows = BARS.map(function (b) {
      var u = st(C.m, true, b[0]), t = st(C.m, false, b[0]); if (u == null && t == null) return '';
      var both = u != null && t != null, tot = u + t, pu = both && tot > 0 ? Math.round(u / tot * 100) : 0;
      var f = function (v) { return v == null ? '—' : b[2] === '%' ? Math.round(v) + '%' : b[2] === 2 ? v.toFixed(2) : Math.round(v); };
      var bad = b[0] === 'FoulsMade' || b[0] === 'Offsides', mark = proof && proof.key === b[0];
      var lead = both && f(u) !== f(t);
      return '<div class="ht-sb' + (mark ? ' ht-proof' : '') + '" data-stat="' + b[0] + '"><b class="' + (lead && (u > t) !== bad ? 'ht-ld' : '') + '">' + f(u) +
        '</b><span class="ht-tr ht-l"><i style="width:' + pu + '%"></i></span><em>' + b[1] + '</em><span class="ht-tr ht-r2"><i style="width:' +
        (both && tot > 0 ? 100 - pu : 0) + '%"></i></span><b class="' + (lead && (t > u) !== bad ? 'ht-ld' : '') + '">' + f(t) + '</b></div>';
    }).filter(Boolean);
    return '<div class="ht-box ht-stats"><div class="t"><span><i class="hi hi-bars"></i>경기 기록</span><span>' + (C.mh ? '<b class="us">' + esc(C.ourName || '우리') + '</b> · ' + esc(C.oppName || '상대') : esc(C.oppName || '상대') + ' · <b class="us">' + esc(C.ourName || '우리') + '</b>') + '</span></div>'
      + (rows.length ? '<div class="ht-sbs">' + rows.join('') + '</div>' : '<p class="ht-none">팀 기록을 게임에서 아직 받지 못했어요</p>') + '</div>';
  }
  function badSpells(bins) { var out = []; bins.forEach(function (v, i) { if (v < -0.35) out.push({ i: i, v: v }); }); return out.sort(function (a, b) { return a.v - b.v; }).slice(0, 3).sort(function (a, b) { return a.i - b.i; }).map(function (o) { return o.i * 5 + '~' + (o.i * 5 + 5) + '′'; }); }   // spell-big-v1 (12-22): the three biggest, not the first three
  // half-pt-v1: which points belong to the first half (FM's clock goes 45, 46, 47 in added time and starts the second half at 45 again)
  function firstHalfEnd(pts) { var k = -1, i; for (i = 0; i < pts.length; i++) if (pts[i].hf === 1) k = i; else if (pts[i].hf === 2) break; if (k >= 0 && pts.some(function (q) { return q.hf === 2; })) return k;
    for (i = 1; i < pts.length; i++) if ((pts[i - 1].t || 0) >= 45 && (pts[i - 1].t || 0) <= 60 && (pts[i].t || 0) < (pts[i - 1].t || 0) && (pts[i].t || 0) >= 44) return i - 1;
    k = -1; for (i = 0; i < pts.length; i++) if ((pts[i].t || 0) <= 46) k = i; return k; }
  function minTxt(e) { var t = e.t || 0; return e.hf === 1 && t > 45 ? '45+' + (t - 45) : e.hf === 2 && t > 90 ? '90+' + (t - 90) : String(t); }

  function keyEvents(C) {
    var lim = C.ft ? (C.N || 90) + 12 : 47, ev = (C.L.ev || []).filter(function (e) { return e.t > 0 && e.t <= lim; }).map(function (e) {
      var ours = !!e.home === C.mh;
      return { hf: e.hf || 0, t: e.t || 0, ic: e.k === 'goal' ? '⚽' : e.k === 'red' ? '🟥' : '🟨', who: e.who ? last(cleanName(e.who)) : (e.k === 'goal' ? (ours ? '우리 골' : '실점') : ''), ours: ours };
    });
    if (!ev.length) {   // no stored timeline (opened mid-match): the game's own incidents
      ((C.mh ? C.m.hInc : C.m.aInc) || []).forEach(function (i) {
        var mn = parseInt(String(i.time || ''), 10), t = String(i.type);
        if (!isNaN(mn) && mn > 0 && mn <= lim) ev.push({ t: mn, ic: t === '1' ? '⚽' : t === '38' ? '🟨' : t === '6' ? '✚' : '•', who: last(cleanName(i.p || '')), ours: true });
      });
    }
    C.on.forEach(function (p) { if (p.inj && !ev.some(function (e) { return e.ic === '✚'; })) ev.push({ t: C.ft ? Math.min(minute(C.m) || 90, C.N || 90) : 44, ic: '✚', who: last(p.name), ours: true }); });
    return ev.sort(function (a, b) { return a.t - b.t; });
  }
  function keyFacts(C) {
    var f = [], on = C.on.slice();
    var sc = on.filter(function (p) { return p.goals > 0; });
    sc.forEach(function (p) { f.push('⚽ <b>' + esc(last(p.name)) + '</b> ' + (p.goals > 1 ? p.goals + '골' : '골')); });
    var aw9 = C.mh === false;   // qa522w-v1: chips home : away too
    if (C.ux != null && C.tx != null) f.push('🎯 xG <b>' + (aw9 ? C.tx.toFixed(2) + ' : ' + C.ux.toFixed(2) : C.ux.toFixed(2) + ' : ' + C.tx.toFixed(2)) + '</b>');
    if (C.uso != null && C.tso != null) f.push('🥅 유효 슈팅 <b>' + (aw9 ? C.tso + ' : ' + C.uso : C.uso + ' : ' + C.tso) + '</b>');
    var km = on.filter(function (p) { return p.km; }).sort(function (a, b) { return b.km - a.km; })[0];
    if (km) f.push('🏃 ' + esc(last(km.name)) + ' 뛴 거리 <b>' + (+km.km).toFixed(1) + 'km</b> 팀 1위');
    var lo = on.filter(function (p) { return p.rating != null; }).sort(function (a, b) { return a.rating - b.rating; })[0];
    if (lo && lo.rating < 6.6) f.push('😮‍💨 ' + esc(last(lo.name)) + ' 평점 <b>' + lo.rating.toFixed(1) + '</b> 팀 최저');
    var bk = on.filter(function (p) { return p.yellow; }); if (bk.length) f.push('🟨 경고 <b>' + bk.map(function (p) { return esc(last(p.name)); }).join(', ') + '</b>');
    return f.slice(0, 6);
  }

  // ── the talk ──
  var TONES = [['calm', '😌', '침착하게'], ['praise', '👏', '칭찬'], ['passion', '🔥', '열정적으로'], ['demand', '📢', '요구하기'], ['disappoint', '😠', '실망'], ['encourage', '🙂', '격려']];
  function tone(k) { return TONES.filter(function (t) { return t[0] === k; })[0] || null; }
  function sit(C) { if (H.pre) return preSit(C); return C.us > C.ts ? 'lead' : C.us < C.ts ? 'behind' : 'draw'; }
  // Before kickoff the "score" is the gap in the table: clearly above them = favourite (lead), below = underdog (behind).
  function tablePos(C) {
    var t = [], d = C.d || {}; try { t = (d.liveMatch && d.liveMatch.table) || d.table || []; } catch (e) { }
    var me = t.filter(function (r) { return r.mine; })[0], nm = String(C.oppName || '').toLowerCase();
    var op = t.filter(function (r) { var x = String(r.team || '').toLowerCase(); return !r.mine && x && nm && (x === nm || x.indexOf(nm) >= 0 || nm.indexOf(x) >= 0); })[0];
    return { us: me ? me.pos : null, them: op ? op.pos : null, n: t.length, me: me, op: op };
  }
  function preSit(C) { var tp = tablePos(C); if (tp.us == null || tp.them == null) return 'draw'; var g = tp.them - tp.us, k = Math.max(3, Math.round((tp.n || 20) / 6)); return g >= k ? 'lead' : g <= -k ? 'behind' : 'draw'; }
  // FM-style full statement list. [text, when (l=lead d=draw b=behind), mod]
  // mod: s = soft (less risk), h = hard (more risk), c = may make leaders complacent, f = pressure on nervous players
  var STMTS = {
    calm: [['침착하게, 하던 대로 하자.', 'ldb'], ['부담 갖지 마. 즐기면서 해.', 'ldb', 's'], ['서두를 필요 없어. 기회는 와.', 'db', 's'], ['흥분하지 말고 계획대로 마무리하자.', 'l'], ['집중력만 유지하자.', 'ldb'], ['당황하지 마. 할 건 그대로야.', 'b', 's']],
    praise: [['잘하고 있어. 계속 이렇게 해.', 'ldb', 'c'], ['너희가 자랑스러워.', 'ld', 'c'], ['아주 만족스러워.', 'ld', 'c'], ['기대 이상이야. 정말 좋아.', 'ld', 'c'], ['경기력 좋아. 결과는 따라와.', 'db', 's'], ['열심히 한 거 다 알아.', 'b', 's']],
    passion: [['나가서 보여 줘!', 'ldb'], ['이길 수 있어! 다 쏟아붓자!', 'db'], ['승리를 기대한다!', 'ld', 'f'], ['팬들을 위해 이겨!', 'ldb', 'f'], ['한 골 더! 끝장을 내자!', 'l'], ['뒤집을 수 있어! 전부 걸어!', 'b']],
    demand: [['더 해 줘야 해.', 'ldb'], ['안일해지지 마.', 'l', 's'], ['이건 너희 실력이 아니야.', 'db'], ['반응을 보여 줘.', 'db', 'h'], ['집중력 늦추지 마. 아직 안 끝났어.', 'ld', 's'], ['이대로면 안 돼. 정신 차려.', 'b', 'h']],
    disappoint: [['실망이야.', 'ldb'], ['이 정도로는 안 돼.', 'ldb'], ['정말 실망했어. 너흰 더 할 수 있잖아.', 'db', 's'], ['이기고 있어도 내용은 실망이야.', 'l'], ['이런 경기력은 받아들일 수 없어.', 'db', 'h'], ['부끄러운 줄 알아.', 'b', 'h']],
    encourage: [['너희를 믿는다.', 'ldb', 's'], ['할 수 있어. 자신감 가져.', 'ldb'], ['고개 들어. 아직 안 끝났어.', 'db', 's'], ['잘 버티고 있어. 조금만 더.', 'l'], ['서로 믿고 한 골부터 가자.', 'b'], ['우리가 더 나은 팀이야.', 'd']]
  };
  // Pre-match statements (FM's pre-match list). l = we're favourites, d = even, b = underdogs.
  var PRE_STMTS = {
    calm: [['부담 갖지 마. 즐기고 와.', 'ldb', 's'], ['하던 대로만 하면 돼.', 'ldb'], ['큰 경기라고 긴장할 필요 없어.', 'db', 's'], ['흥분하지 말고 우리 축구 하자.', 'ld'], ['집중만 하자. 결과는 따라와.', 'ldb']],
    praise: [['요즘 너희 정말 잘하고 있어.', 'ldb', 'c'], ['준비 잘했어. 자랑스러워.', 'ldb', 'c'], ['지금 기세 그대로 가자.', 'ld', 'c'], ['훈련에서 보여 준 거 그대로면 돼.', 'db', 's']],
    passion: [['승리를 기대한다!', 'ld', 'f'], ['팬들을 위해 이겨!', 'ldb', 'f'], ['나가서 보여 줘!', 'ldb'], ['오늘 이기면 판이 바뀐다!', 'db', 'f'], ['상대가 누구든 우리가 위야!', 'b']],
    demand: [['좋은 경기력을 기대한다.', 'ldb'], ['상대 얕보지 마.', 'l', 's'], ['오늘은 결과가 필요해.', 'ldb', 'h'], ['지난 경기 같은 실수는 안 돼.', 'ldb', 'h']],
    disappoint: [['지난 경기는 실망스러웠어. 오늘 갚아.', 'ldb'], ['요즘 경기력으로는 안 돼.', 'db', 'h'], ['이런 상대한테 고전하면 안 되지.', 'l', 'h']],
    encourage: [['너희를 믿는다.', 'ldb', 's'], ['우리가 못 이길 상대는 없어.', 'db'], ['겁먹지 마. 우리도 강해.', 'b', 's'], ['서로 믿고 가자.', 'ldb'], ['오늘 주인공은 너희야.', 'ld']]
  };
  // FM27 has no separate delivery dropdown at half-time: the statement carries the tone (capture 3). Kept empty.
  var MANNERS = [];
  var PL_STMTS = {
    calm: ['무리하지 마, 차분하게.', '부담 갖지 마.', '카드 조심해. 침착하게.'],
    praise: ['오늘 정말 잘하고 있어.', '네가 오늘 최고야.', '계속 이렇게만 해 줘.'],
    passion: ['네가 경기를 바꿔 봐.', '보여 줘! 네 경기야.', '골 넣고 와!'],
    demand: ['더 해 줘야 해.', '이게 네 실력은 아니잖아.', '집중해. 실수가 너무 많아.'],
    disappoint: ['너한테 기대한 건 이게 아니야.', '실망이야.', '이대로면 바꿀 수밖에 없어.'],
    encourage: ['믿고 있어, 계속 해.', '실수는 잊어. 다음 거.', '넌 할 수 있어.']
  };
  // ── H: 연설 팩 (speech packs). Same tone goes to FM; only the words the manager says on screen change.
  // Each pack: one line per tone × situation (lead / draw / behind) and one per tone for a single player.
  // Owned via the Y코인 shop when it exists (Y.shop.owns(id)); without a shop every pack can be used.
  var PACKS = [
    { id: 'base', name: '기본', icon: '🎙️', price: 0, desc: '무난하고 깔끔한 말투' },
    { id: 'thunder', name: '헤어드라이어', icon: '⚡', price: 9000, desc: '오마주 · 스코틀랜드 노장의 헤어드라이어 스타일. 라커룸 문이 흔들리는 불호령',
      team: { calm: ['다들 숨 쉬어. 그리고 하던 거 그대로 해.', '흥분하지 마. 우리 축구만 하면 돼.', '침착해. 근데 한 번만 더 실수하면 각오해.'],
        praise: ['좋아. 근데 여기서 멈추면 다 무효야.', '전반은 합격. 후반에 증명해.', '열심히 한 거 알아. 결과로 보여 줘.'],
        passion: ['끝장 내! 저쪽 숨도 못 쉬게 만들어!', '이 경기 가져와! 지금 당장!', '45분! 다 쏟아붓고 나와!'],
        demand: ['1골? 그걸로 만족해? 더 넣어!', '이 정도로는 어림없어. 더 해!', '너희 지금 이게 최선이야? 유니폼 이름 한 번 봐라.'],
        disappoint: ['이기고 있어서 다행인 줄 알아.', '창피한 줄 알아. 이게 우리 축구야?', '실망이다. 정말 실망이다.'],
        encourage: ['끝까지 버텨. 너흰 할 수 있어.', '고개 들어. 우리가 더 강해.', '아직 안 끝났어. 일어나!'] },
      one: { calm: '"흥분하면 바로 뺀다. 차분하게."', praise: '"오늘 너 덕분에 산다. 계속 해."', passion: '"네가 경기 바꿔. 지금!"', demand: '"이게 네 실력이야? 아니잖아."', disappoint: '"너한테 이건 용납 못 해."', encourage: '"믿는다. 보여 줘."' } },
    { id: 'eyebrow', name: '눈썹 하나', icon: '🤨', price: 12000, desc: '오마주 · 이탈리아 명장 스타일. 조용히 눈썹 하나로 말하는 아버지형',
      team: { calm: ['(눈썹을 올리며) 됐어. 이대로.', '조용히, 차분하게. 공은 우리가 갖는다.', '서두르지 마라. 너희는 이 무대를 안다.'],
        praise: ['좋다. 너희를 믿는다. 그게 전부다.', '잘하고 있다. 더 말할 게 없다.', '너희 축구를 해라. 나머지는 따라온다.'],
        passion: ['이런 밤을 위해 축구를 하는 거다.', '큰 경기는 큰 선수가 결정한다. 너희다.', '즐겨라. 그리고 이겨라.'],
        demand: ['(눈썹) …알지? 더 할 수 있다는 거.', '나는 소리 안 지른다. 대신 기억한다.', '조금만 더 집중. 그거면 충분하다.'],
        disappoint: ['(긴 침묵) …다들 알 거다.', '이건 우리 수준이 아니다.', '나는 실망하지 않는다. 너희가 고칠 테니까.'],
        encourage: ['괜찮다. 이런 경기 많이 뒤집어 봤다.', '침착해라. 한 골이면 모든 게 바뀐다.', '너희 경험을 믿어라.'] },
      one: { calm: '"(어깨 툭) 평소처럼."', praise: '"좋다. 계속."', passion: '"오늘 밤은 네 거다."', demand: '"(눈썹) …알지?"', disappoint: '"(아무 말 없이 바라본다)"', encourage: '"너를 믿는다."' } },
    { id: 'metal', name: '헤비메탈', icon: '🤘', price: 12000, desc: '오마주 · 독일 게겐프레싱 스타일. 포옹과 풀스로틀',
      team: { calm: ['좋아, 좋아! 숨 고르고 다시 풀스로틀!', '공 뺏기면? 바로 다시 뺏는다. 그대로!', '흐름 우리 거야. 리듬만 유지해!'],
        praise: ['미쳤어! 이게 우리 축구야! (포옹)', '전반 완전 헤비메탈이었다!', '팬들 들리지? 너희가 만든 소리야!'],
        passion: ['풀스로틀! 상대 숨 못 쉬게 몰아쳐!', '45분 동안 미친 듯이 압박! 가자!', '이 경기장을 흔들어 버려!'],
        demand: ['압박이 느려졌어. 다시 미쳐야 해!', '우리는 멈추지 않는 팀이다. 다시!', '한 번 더 뛰어! 그게 우리야!'],
        disappoint: ['이건 우리 음악이 아니야.', '열정이 안 보였어. 어디 갔어?', '이건 클래식 음악이야. 메탈을 틀어!'],
        encourage: ['괜찮아! 우리 언제나 뒤집었잖아!', '믿어! 팬들이 우리를 밀어 줄 거야!', '실수? 다음에 더 크게 압박해!'] },
      one: { calm: '"(포옹) 괜찮아, 리듬 찾아."', praise: '"너 미쳤어! 최고야!"', passion: '"네가 압박의 시작이야!"', demand: '"더 뛰어! 넌 할 수 있어!"', disappoint: '"오늘 에너지가 안 보여."', encourage: '"(하이파이브) 다음 거!"' } },
    { id: 'special', name: '스페셜 원', icon: '😏', price: 20000, desc: '오마주 · 포르투갈 명장 스타일. 우리 대 세상, 신경전의 달인',
      team: { calm: ['저쪽은 벌써 흔들린다. 우린 기다리기만 하면 돼.', '경기는 이미 우리 손에 있다. 실수만 하지 마.', '침착해. 심판도, 관중도, 다 우리 적이다. 괜찮다.'],
        praise: ['전반은 완벽했다. 내 계획대로다.', '언론이 뭐라 하든 너희가 최고다.', '이게 챔피언의 경기다.'],
        passion: ['아무도 우리가 이길 거라 생각 안 했다. 보여 줘.', '세상이 우리를 싫어한다. 좋다. 이겨라.', '우리 대 모두. 이 경기 가져와.'],
        demand: ['1골 리드? 그걸로는 아무것도 증명 못 해.', '이긴다고 끝이 아니다. 끝까지 죽여라.', '나는 2등을 위해 여기 온 게 아니다.'],
        disappoint: ['몇 명은 다음 경기 명단에 없을 거다.', '이 유니폼을 입을 자격이 있는지 생각해.', '부끄러운 줄 알아라. 나는 패배를 모른다.'],
        encourage: ['내가 왜 여기 있는지 알지? 뒤집으려고.', '나를 믿어. 후반은 내가 바꾼다.', '버스를 세우든 부수든, 우리가 이긴다.'] },
      one: { calm: '"네 실수는 내가 책임진다. 침착하게."', praise: '"넌 특별하다. 나처럼."', passion: '"오늘 세상이 네 이름을 기억할 거다."', demand: '"벤치에 앉고 싶어?"', disappoint: '"다음 경기는 관중석에서 봐도 돼."', encourage: '"너는 내 선수다. 끝까지 지킨다."' } },
    { id: 'professor', name: '교수님', icon: '🎓', price: 11000, desc: '오마주 · 프랑스 명장 스타일. 우아한 축구와 선수에 대한 믿음',
      team: { calm: ['좋은 축구는 서두르지 않습니다. 패스로 말합시다.', '공을 사랑하세요. 그러면 공이 돌려줍니다.', '우아하게, 정확하게. 그대로 갑시다.'],
        praise: ['아름다운 축구였습니다. 자랑스럽습니다.', '여러분의 재능이 빛났습니다.', '이게 우리가 꿈꾸던 축구입니다.'],
        passion: ['이제 예술을 보여 줄 시간입니다.', '관중이 박수 칠 골을 만들어 봅시다.', '자유롭게, 과감하게, 아름답게.'],
        demand: ['정확도가 떨어졌습니다. 기본으로 돌아갑시다.', '우리 기준은 승리가 아니라 좋은 축구입니다.', '패스 하나하나에 더 집중합시다.'],
        disappoint: ['우리답지 않은 축구였습니다.', '여러분은 이것보다 훨씬 좋은 선수입니다.', '오늘은 축구를 즐기지 않았군요.'],
        encourage: ['저는 여러분을 끝까지 믿습니다.', '실수는 배움입니다. 다시 해 봅시다.', '재능은 사라지지 않습니다. 보여 주세요.'] },
      one: { calm: '"천천히. 공을 사랑하세요."', praise: '"아름다웠습니다."', passion: '"당신의 재능을 마음껏."', demand: '"기본부터 다시."', disappoint: '"당신답지 않았어요."', encourage: '"저는 당신을 믿습니다."' } },
    { id: 'genius', name: '15번 패스', icon: '🧠', price: 20000, desc: '오마주 · 스페인 명장 스타일. 디테일과 공 소유에 집착하는 천재형',
      team: { calm: ['공을 가져. 공이 있으면 상대는 아무것도 못 해.', '포지션 지켜. 간격, 간격, 간격.', '서두르지 마. 15번 패스하고 공격해.'],
        praise: ['좋아, 좋아, 좋아! 근데 아직 아무것도 안 끝났어.', '완벽에 가까웠어. 근데 더 할 수 있어.', '이게 우리가 연습한 거야. 계속!'],
        passion: ['하프스페이스! 하프스페이스를 공략해!', '공을 잃으면 5초 안에 되찾아! 가자!', '이 경기를 지배해. 완전히.'],
        demand: ['간격이 무너졌어! 10미터 좁혀!', '왜 공을 줘? 소유가 전부야!', '전반 실수 3개. 후반엔 0개.'],
        disappoint: ['우리 축구가 아니었어. 전혀.', '연습한 거 하나도 안 보였어.', '이건 내가 원하는 축구가 아니야.'],
        encourage: ['계획을 믿어. 기회는 온다.', '공만 지키면 골은 따라온다.', '우리 방식을 믿어. 끝까지.'] },
      one: { calm: '"한 터치 덜. 간결하게."', praise: '"완벽해. 정말 완벽해."', passion: '"하프스페이스는 네 거야."', demand: '"포지션! 포지션 지켜!"', disappoint: '"연습한 거 기억 안 나?"', encourage: '"공을 원해. 계속 요구해."' } },
    { id: 'warrior', name: '한 경기씩', icon: '⚔️', price: 11000, desc: '오마주 · 아르헨티나 투사 스타일. 한 경기씩, 끝까지 싸운다',
      team: { calm: ['한 경기씩. 지금은 이 45분뿐이다.', '침착하게 버텨. 우리는 고통을 즐긴다.', '수비부터. 이기는 건 그다음이다.'],
        praise: ['좋다. 그런데 노력은 협상 대상이 아니다.', '전반 싸움 이겼다. 후반 싸움도 이긴다.', '이 팀은 전사들이다.'],
        passion: ['싸워라! 모든 공을 결승처럼!', '경기장에 피와 땀을 남겨라!', '상대가 두려워하게 만들어!'],
        demand: ['태클이 약했다. 더 강하게!', '한 걸음 덜 뛰었다. 그건 용납 못 해.', '노력은 기본이다. 더!'],
        disappoint: ['오늘 싸우지 않았다. 그게 제일 화난다.', '전사가 아니라 관광객 같았다.', '이 셔츠는 싸우는 자만 입는다.'],
        encourage: ['고통스러워도 버텨라. 그게 우리다.', '한 골씩. 한 경기씩. 뒤집는다.', '절대 포기하지 않는다. 절대.'] },
      one: { calm: '"버텨. 네가 벽이다."', praise: '"넌 진짜 전사다."', passion: '"모든 공을 결승처럼!"', demand: '"더 강하게 붙어!"', disappoint: '"오늘 싸우지 않았다."', encourage: '"절대 포기하지 마."' } },
    { id: 'loco', name: '엘 로코', icon: '📓', price: 12000, desc: '오마주 · 아르헨티나 전술 광인 스타일. 분석 노트와 끝없는 질주',
      team: { calm: ['노트에 적어 왔다. 상대 왼쪽, 3번 비었다.', '내 분석대로다. 그대로 실행하라.', '숫자는 거짓말 안 한다. 우리가 이기고 있다.'],
        praise: ['전반 전력 질주 횟수 팀 최고. 훌륭하다.', '분석과 실행이 일치했다. 아름답다.', '너희는 내 비디오 속 그대로였다.'],
        passion: ['뛰어라! 상대보다 2킬로미터 더!', '맨투맨! 모두 자기 상대를 지워라!', '후반은 체력 싸움이다. 우리는 준비됐다.'],
        demand: ['비디오 37분 장면, 다시 보면 부끄러울 거다.', '스프린트가 줄었다. 다시 올려라.', '압박 트리거를 놓쳤다. 집중!'],
        disappoint: ['내 노트와 전혀 다른 경기였다.', '준비한 걸 하나도 안 했다.', '오늘 밤 비디오를 다시 볼 거다. 모두 함께.'],
        encourage: ['분석상 후반 20분에 기회가 온다.', '상대가 지쳤다. 데이터가 그렇게 말한다.', '뛰는 팀이 이긴다. 우리가 더 뛴다.'] },
      one: { calm: '"네 위치, 노트대로."', praise: '"질주 횟수 1위. 훌륭하다."', passion: '"네 상대를 지워라."', demand: '"37분 장면, 기억해."', disappoint: '"비디오 다시 보자."', encourage: '"후반엔 너의 시간이다."' } },
    { id: 'warhorse', name: '승격 장인', icon: '🐴', price: 9000, desc: '오마주 · 잉글랜드 하부리그 베테랑 스타일. 승격만 여러 번 해 본 노장',
      team: { calm: ['이 리그는 버티는 놈이 이긴다. 버텨.', '예쁜 축구 필요 없다. 실수만 하지 마.', '롱볼 하나면 된다. 침착하게.'],
        praise: ['좋아, 이 맛에 승격하는 거다.', '전반 딱 우리 축구였다. 거칠고 단단하게.', '이 정도면 5월에 파티 한다.'],
        passion: ['세트피스! 머리 박아라!', '상대 홈 관중 조용하게 만들어 줘!', '승점 3점, 무조건 들고 간다!'],
        demand: ['두 번째 공 다 뺏겼다. 다시 싸워!', '이 리그에서 이렇게 하면 강등이다.', '태클 하나, 헤더 하나 더!'],
        disappoint: ['이게 승격하려는 팀이야? 웃기지 마.', '버스 타고 집에 가고 싶으면 이렇게 해.', '오늘은 리그 최하위처럼 뛰었다.'],
        encourage: ['이 리그는 90분까지 모른다. 버텨.', '롱 스로인 하나면 뒤집는다.', '나는 이런 경기 백 번 뒤집어 봤다.'] },
      one: { calm: '"그냥 걷어 내. 그게 최고다."', praise: '"너 같은 놈이 승격시킨다."', passion: '"세트피스는 네 머리에 달렸다."', demand: '"두 번째 공! 두 번째 공!"', disappoint: '"오늘은 벤치가 낫겠다."', encourage: '"끝까지. 이 리그는 몰라."' } },
    { id: 'mentor', name: '차분한 멘토', icon: '🧘', price: 6000, desc: '낮은 목소리로 하나씩 짚어 주는 말투',
      team: { calm: ['좋은 흐름이에요. 템포만 지켜요.', '서두를 이유 없어요. 공 소유부터.', '하나씩 정리하고 나가요. 괜찮아요.'],
        praise: ['전반 정말 잘했어요. 그대로 가요.', '보여 준 거 다 좋았어요. 자신 있게.', '내용은 우리가 더 좋았어요.'],
        passion: ['후반 첫 10분이 중요해요. 같이 밀어요.', '이 경기, 우리가 가져올 수 있어요.', '지금부터가 진짜예요. 함께 가요.'],
        demand: ['조금만 더 집중해요. 아직 안 끝났어요.', '우리 기준은 이것보다 높아요.', '지금보다 한 발씩 더 뛰어 줘요.'],
        disappoint: ['결과는 좋지만 내용은 아쉬워요.', '우리 모습이 아니었어요.', '이건 우리가 준비한 게 아니에요.'],
        encourage: ['잘 버티고 있어요. 조금만 더.', '믿어요. 우리 할 수 있어요.', '실수는 잊어요. 다음 플레이만.'] },
      one: { calm: '"천천히. 네 타이밍에 해."', praise: '"오늘 정말 좋아. 그대로."', passion: '"네가 한 번 해결해 봐."', demand: '"조금만 더. 네 기준은 높잖아."', disappoint: '"오늘은 너답지 않아."', encourage: '"괜찮아. 다음 거 하자."' } },
    { id: 'bigbro', name: '큰형님', icon: '🤝', price: 7000, desc: '어깨 두드려 주는 의리 말투',
      team: { calm: ['얘들아, 괜찮아. 형 믿고 하던 대로.', '급할 거 하나 없다. 우리 거 하자.', '숨 한번 크게 쉬고, 우리 축구.'],
        praise: ['다들 진짜 멋있다. 형이 자랑스럽다.', '전반 최고였다. 이대로만 가자.', '잘하고 있어. 골은 곧 온다.'],
        passion: ['한 골 더 가자! 형이 쏜다!', '오늘 이기면 고기다! 가자!', '끝까지 같이 간다. 뒤집자!'],
        demand: ['조금만 더 해 주라. 우리 이거 넘을 수 있다.', '형이 아는 너희는 이거보다 세다.', '한 발 더. 딱 한 발만 더.'],
        disappoint: ['형 솔직히 좀 서운하다.', '이건 우리 아니잖아, 그치?', '형 실망시키지 마라.'],
        encourage: ['고개 들어. 형이 옆에 있다.', '할 수 있어. 형은 안다.', '한 골이면 돼. 같이 가자.'] },
      one: { calm: '"야, 진정. 형 봐."', praise: '"오늘 네가 주인공이다."', passion: '"한 번 미쳐 봐라."', demand: '"너 이거보다 잘하잖아."', disappoint: '"형 섭섭하다."', encourage: '"괜찮아. 형이 있잖아."' } },
    { id: 'mz', name: 'MZ 감독', icon: '😎', price: 8000, desc: '요즘 말투 · 밈 섞인 하프타임',
      team: { calm: ['다들 진정ㅋㅋ 우리 폼 미쳤으니까 그대로.', '급발진 금지. 우리 거 하면 됨.', '멘탈 챙기고 하던 거 ㄱㄱ.'],
        praise: ['전반 폼 미쳤다. 이거 레전드 각.', '완전 갓벽했음. 후반도 그대로.', '내용은 우리가 찢었음. 골만 남음.'],
        passion: ['한 골 더 박고 끝내자 ㄱㄱ!', '오늘 우리가 주인공임. 가보자고!', '도파민 터지는 후반 만들자!'],
        demand: ['1골은 좀 아쉽지 않음? 더 가자.', '이 정도면 아직 노잼임. 더 보여 줘.', '이거 우리 폼 아님. 정신 차려.'],
        disappoint: ['이기고 있는데 왜 이렇게 킹받지.', '솔직히 좀 실망임.', '이건 좀 아니잖아.'],
        encourage: ['중꺾마. 끝까지 간다.', '우리 할 수 있음. 믿고 가자.', '아직 서사 시작도 안 했음.'] },
      one: { calm: '"진정ㅋㅋ 네 폼 그대로."', praise: '"오늘 너 완전 폼 미침."', passion: '"하이라이트 한 번 찍고 와."', demand: '"네 폼 이거 아니잖아."', disappoint: '"오늘 좀 노잼이야."', encourage: '"중꺾마. 다음 거 가자."' } },
    { id: 'sage', name: '노장 철학자', icon: '📜', price: 10000, desc: '격언으로 말하는 베테랑 감독',
      team: { calm: ['강물은 서두르지 않아도 바다에 닿는다.', '조급함이 패배를 부른다. 우리 길을 가자.', '고요한 머리가 경기를 이긴다.'],
        praise: ['오늘의 너희는 내가 꿈꾸던 팀이다.', '좋은 경기는 기억된다. 계속 써 내려가라.', '씨앗은 뿌렸다. 이제 거둘 차례다.'],
        passion: ['역사는 후반에 쓰인다.', '이 45분이 시즌을 바꾼다.', '전설은 뒤지고 있을 때 태어난다.'],
        demand: ['만족은 성장의 적이다.', '1골은 시작일 뿐이다.', '우리의 기준은 결과가 아니라 태도다.'],
        disappoint: ['이긴다고 다 같은 승리가 아니다.', '오늘 우리는 우리 자신을 배신했다.', '거울 앞에서 부끄럽지 않은지 묻거라.'],
        encourage: ['넘어진 자만이 일어서는 법을 안다.', '어둠이 가장 깊을 때 새벽이 온다.', '포기하지 않는 자를 이길 수는 없다.'] },
      one: { calm: '"서두르지 마라. 공이 너를 기다린다."', praise: '"오늘 너는 빛났다."', passion: '"너의 순간이 왔다."', demand: '"재능은 노력 없이 녹슨다."', disappoint: '"오늘 너는 너를 잃었다."', encourage: '"넘어져도 괜찮다. 일어나면 된다."' } }
  ];
  // Register the packs with the Y코인 shop (it ignores ids it already has).
  var packsAdded = false;
  // shop-tidy-v2 (jacob 12-12): team talk is not sent to FM while that 실험 기능 is off, so a paid pack changed nothing in the game.
  // Every pack is free now and no longer sold; buyers got their coins back (mod-fanchat RET_WAVES ret2).
  function packsToShop() { packsAdded = true; }
  function packOwned() { return true; }
  function packId() { var k = 'base'; try { k = localStorage.getItem('yagobi.ht.pack') || 'base'; } catch (e) { } return PACKS.some(function (p) { return p.id === k; }) && packOwned(k) ? k : 'base'; }
  function pack(id) { return PACKS.filter(function (p) { return p.id === id; })[0] || PACKS[0]; }
  var SIT_I = { lead: 0, draw: 1, behind: 2 };
  // All statements of one kind for this score, the pack's signature line first.
  function teamStmts(C, P, cat) {
    var s = sit(C), ch = s[0], pk = pack(P.pack), out = [];
    if (!H.pre && pk.team && pk.team[cat]) out.push({ t: pk.team[cat][SIT_I[s]], mod: '', pk: pk.icon });
    ((H.pre ? PRE_STMTS : STMTS)[cat] || []).forEach(function (x) { if (x[1].indexOf(ch) >= 0) out.push({ t: x[0], mod: x[2] || '' }); });
    return out;
  }
  function teamLines(C, P) { return teamStmts(C, P, P.team).map(function (x) { return x.t; }); }
  function curMod(C, P) { var x = teamStmts(C, P, P.team)[P.line]; return x ? x.mod : ''; }
  function plOpts(P, cat) { var pk = pack(P.pack), l = PL_STMTS[cat].map(function (t) { return '"' + t + '"'; }); return pk.one && pk.one[cat] ? [pk.one[cat]].concat(l) : l; }
  function oneLine(P, tk, i) { var l = plOpts(P, tk); return l[i || 0] || l[0]; }
  // Statement + delivery shift the plain guess.
  function modG(g, mod, man, p, C, cat) {
    var r = (p.rating || 6.5), bk = bodyKind(p.body);
    if (mod === 's' || man === 'cautious' || (man === 'calm' && (cat === 'demand' || cat === 'disappoint'))) { if (g[0] === 'bad') g = ['warn', '😤 자극 받음', 1]; else if (g[0] === 'warn') g = ['mid', '🤷 무반응']; }
    if (mod === 'h' || (man === 'aggr' && (cat === 'demand' || cat === 'disappoint'))) { if (g[0] === 'warn' && r >= 6.8) g = ['bad', '⚠ 반발 위험', 1]; else if (g[0] === 'mid' && (cat === 'demand' || cat === 'disappoint')) g = ['warn', '😤 자극 받음', 1]; }
    if (man === 'aggr' && (cat === 'praise' || cat === 'encourage' || cat === 'calm') && g[0] === 'good' && bk === 'bad') g = ['mid', '🤷 어색해함'];
    if (mod === 'c' && sit(C) === 'lead' && g[0] === 'good' && r >= 7) g = ['mid', '😎 안일 주의', 1];
    if (mod === 'f' && g[0] === 'good' && (bk === 'bad' || r < 6.4)) g = ['warn', '😰 부담 느낌', 1];
    if (man === 'passion' && cat === 'passion' && g[0] === 'mid' && !(sit(C) === 'lead' && C.us - C.ts >= 2)) g = ['good', '🔥 의욕 ↑'];
    return g;
  }
  function guessP(p, C, P, cat, mod) {
    var pk = P.per[p.name];
    if (pk) return modG(guess(p, pk, C, cat), '', P.manner, p, C, pk);
    return modG(guess(p, null, C, cat), mod, P.manner, p, C, cat);
  }
  function countFor(C, P, cat, mod) { var c = { good: 0, mid: 0, warn: 0, bad: 0 }; C.on.forEach(function (p) { var g = guessP(p, C, P, cat, mod); c[g[0]]++; }); return c; }
  var GROUPS = [['def', '🛡️ 수비진', /^(GK|CB|LB|RB|LWB|RWB|SW|DC|DL|DR|WBL|WBR)$/], ['mid', '⚙️ 미드필더', null], ['att', '⚔️ 공격진', /^(ST|CF|LW|RW|FC|SS|AML|AMR)$/]];
  function grpOf(p) { var pos = p.pos || ''; if (GROUPS[0][2].test(pos)) return 'def'; if (GROUPS[2][2].test(pos)) return 'att'; return 'mid'; }

  // Manager milestones for others (Y코인 rewards, cards): window event 'yagobi:manager' + YG.mgrEvents (latest 50).
  function mgrEvent(detail) {
    detail.at = Date.now();
    try { (Y.mgrEvents = Y.mgrEvents || []).push(detail); if (Y.mgrEvents.length > 50) Y.mgrEvents.shift(); } catch (e) { }
    try { window.dispatchEvent(new CustomEvent('yagobi:manager', { detail: detail })); } catch (e) { }    // The fan chat's Y코인 bonus reads 'yagobi.mgrev': [{at, k, good, txt}] (latest 30).
    if (detail.txt) { try { var q = JSON.parse(localStorage.getItem('yagobi.mgrev') || '[]'); if (!Array.isArray(q)) q = []; q.push({ at: detail.at, k: detail.kind, good: !!detail.good, txt: detail.txt }); localStorage.setItem('yagobi.mgrev', JSON.stringify(q.slice(-30))); } catch (e) { } }
  }
  function teamRec(C) {
    if (H.pre) { var ps = sit(C); return ps === 'lead' ? 'demand' : ps === 'behind' ? 'calm' : 'encourage'; }
    var s = sit(C), ux = C.ux || 0, tx = C.tx || 0, diff = C.us - C.ts;
    if (s === 'lead') return ux >= tx - 0.15 ? 'praise' : 'calm';
    if (s === 'draw') return ux > tx + 0.3 ? 'encourage' : ux < tx - 0.4 ? 'demand' : 'passion';
    return ux >= tx ? 'encourage' : diff <= -2 ? 'disappoint' : 'passion';
  }
  function playerRec(p, C, best, worst) {
    var bk = bodyKind(p.body), defn = /^(CB|LB|RB|LWB|RWB|CDM|SW)$/.test(p.pos);
    if (p.inj) return null;
    if (p.yellow && defn) return ['calm', '🟨 퇴장 위험'];
    if (p.goals > 0) return ['praise', p.goals > 1 ? p.goals + '골' : '골'];
    if (best && p.name === best.name && p.rating >= 7.3) return ['praise', '평점 팀 최고'];
    if (bk === 'bad') return ['encourage', '기분 나쁨'];
    if (worst && p.name === worst.name && p.rating != null && p.rating <= 6.4) return [bk === 'good' ? 'demand' : 'encourage', '평점 팀 최저'];
    if (p.yellow) return ['calm', '🟨 경고'];
    return null;
  }
  // A guess at the reaction: [css, text, risky?]. Shown as "예상" until the game's own reaction is read after the restart.
  function guess(p, tk, C, teamTk) {
    var k = tk || teamTk, bk = bodyKind(p.body), s = sit(C), own = !!tk;
    if (!k) return ['mid', '🤷 무반응'];
    if (k === 'praise') return s === 'behind' && (p.rating || 6.5) < 6.5 ? ['mid', '🤷 무반응'] : bk === 'good' && (p.rating || 0) >= 7.2 && s === 'lead' && !own ? ['mid', '😎 안일 주의', 1] : ['good', own ? '😄 자신감 ↑' : '👍 좋게 받음'];
    if (k === 'calm') return p.yellow || bk === 'bad' ? ['good', '😌 안정됨'] : ['good', own ? '😌 안정됨' : '👍 좋게 받음'];
    if (k === 'encourage') return bk === 'bad' ? ['good', '🙂 기분 풀림'] : ['good', own ? '🙂 힘 받음' : '👍 좋게 받음'];
    if (k === 'passion') return s === 'lead' && C.us - C.ts >= 2 ? ['mid', '🤷 무반응'] : ['good', '🔥 의욕 ↑'];
    if (k === 'demand') return bk === 'bad' || (p.rating || 6.5) >= 7 ? ['bad', '⚠ 반발 위험', 1] : ['warn', '😤 의욕 ↑ · 위험', 1];
    if (k === 'disappoint') return (p.rating || 6.5) >= 7 ? ['bad', '😠 반발', 1] : ['warn', '😤 자극 받음', 1];
    return ['mid', '🤷 무반응'];
  }
  function moodAfter(p, g) { var b = bodyFace(p.body); return g[0] === 'good' ? (g[1].indexOf('👍') === 0 ? (b === '😟' ? '🙂' : '😊') : g[1].split(' ')[0]) : g[0] === 'mid' ? b : g[1].split(' ')[0]; }

  // ── tactics (shown as chips; applied by hand in FM until the signal is confirmed) ──
  function tweaks(C) {
    var s = sit(C), out = [];
    // qa522v-v1: a man up / a man down changes the picks
    if (!H.pre && C.man > 0) out.push.apply(out, s === 'lead' ? [['patience', '🐢 인내심 있게'], ['width', '↔️ 폭 넓히기'], ['lock', '🔒 잠그기 · 막판용']] : s === 'behind' ? [['width', '↔️ 폭 넓히기', 1], ['urgency', '⚡ 더 급하게'], ['sink', '🚀 총공세']] : [['width', '↔️ 폭 넓히기', 1], ['something', '✨ 뭔가 만들어 봐'], ['patience', '🐢 인내심 있게']]);
    else if (!H.pre && C.man < 0) out.push.apply(out, s === 'lead' ? [['breath', '😮‍💨 숨 고르기'], ['patience', '🐢 인내심 있게'], ['lock', '🔒 잠그기 · 막판용']] : s === 'behind' ? [['urgency', '⚡ 더 급하게', 1], ['patience', '🐢 인내심 있게'], ['width', '↔️ 폭 넓히기']] : [['breath', '😮‍💨 숨 고르기', 1], ['patience', '🐢 인내심 있게'], ['lock', '🔒 잠그기']]);
    // ml-tw-v1 (jacob 12-12 '페이블 추천으루', FM Match Lab study 8): over a whole match FM's tweaks did little on average and locking
    // cost points, so when ahead nothing is pre-picked (기본 = 전술 그대로, nothing sent) and 잠그기 is marked for the closing minutes.
    else if (s === 'lead') out.push(['breath', '😮‍💨 숨 고르기'], ['patience', '🐢 인내심 있게'], ['lock', '🔒 잠그기 · 막판용']);
    else if (s === 'behind') out.push(['urgency', '⚡ 더 급하게', 1], ['width', '↔️ 폭 넓히기'], ['press', '🔥 강하게 압박'], ['sink', '🚀 총공세']);
    else out.push(['something', '✨ 뭔가 만들어 봐', 1], ['width', '↔️ 폭 넓히기'], ['patience', '🐢 인내심 있게'], ['press', '🔥 강하게 압박']);
    C.on.filter(function (p) { return p.yellow; }).slice(0, 2).forEach(function (p) { out.push(['ease:' + p.name, '🧯 ' + last(p.name) + ' 태클 자제', /^(CB|LB|RB|CDM)$/.test(p.pos) ? 1 : 0]); });
    return out;
  }
  // ── this save's past half-times ──
  function logKey(d) { try { return Y.careerKey(d, 'htlog'); } catch (e) { return 'yagobi.htlog'; } }
  function logGet(d) { var l = Y.loadJson(logKey(d), []) || []; return Array.isArray(l) ? l : []; }
  function logPut(d, l) { try { Y.saveJson(logKey(d), l.slice(-60)); } catch (e) { } }
  function history(C, plan) {
    var L = logGet(C.d).filter(function (e) { return e.ft && e.id !== mid(C.m); }), s = sit(C), out = [];
    var same = L.filter(function (e) { return e.sit === s; }), by = {};
    same.forEach(function (e) { var r = by[e.tone] = by[e.tone] || { w: 0, d: 0, l: 0, n: 0 }; r.n++; var x = e.ft[0] - e.ft[1]; if (x > 0) r.w++; else if (x < 0) r.l++; else r.d++; });
    var sk = { lead: '앞설 때', draw: '비길 때', behind: '뒤질 때' }[s];
    Object.keys(by).sort(function (a, b) { return by[b].n - by[a].n; }).slice(0, 2).forEach(function (k) {
      var r = by[k], t = tone(k); if (!t) return; var good = r.w >= r.l;
      out.push(sk + ' ' + t[1] + ' <b>' + t[2] + '</b> ' + r.n + '번 → <b class="' + (good ? 'g' : 'b') + '">' + r.w + '승 ' + r.d + '무 ' + r.l + '패</b>');
    });
    C.on.forEach(function (p) {
      var pk = plan.per[p.name]; if (!pk) return;
      var past = L.filter(function (e) { return e.per && e.per[p.name] === pk && e.react && e.react[p.name]; }).slice(-1)[0];
      if (past && out.length < 5) { var k2 = bodyKind(past.react[p.name]); out.push(esc(last(p.name)) + ' ' + tone(pk)[2] + ' → 지난번 <b class="' + (k2 === 'bad' ? 'b' : 'g') + '">' + esc(past.react[p.name]) + '</b>'); }
    });
    return { lines: out, n: L.length };
  }

  // ── the plan the popup edits ──
  function freshPlan(C) {
    var rated = C.on.filter(function (p) { return p.rating != null; }), best = rated.slice().sort(function (a, b) { return b.rating - a.rating; })[0], worst = rated.slice().sort(function (a, b) { return a.rating - b.rating; })[0];
    var why = {}, rec = {};
    C.on.forEach(function (p) { var r = playerRec(p, C, best, worst); if (r) { rec[p.name] = r[0]; why[p.name] = r[1]; } });
    var tw = tweaks(C), on = {}; tw.forEach(function (t) { if (t[2]) on[t[0]] = 1; });
    var tr = teamRec(C), ln = 0;
    try { var P0 = { team: tr, line: 0, manner: '', perLine: {}, per: {}, rec: {}, tw: {}, pack: packId() }, sc = function (cat) { var b = { s: -99, i: 0 }; teamStmts(C, P0, cat).forEach(function (st, i) { var c = countFor(C, P0, cat, st.mod), v = c.good - 2 * (c.warn + c.bad); if (v > b.s) b = { s: v, i: i }; }); return b; }, b0 = sc(tr); ln = b0.i;
      TONES.forEach(function (x) { var b = sc(x[0]); if (b.s > b0.s + 2) { b0 = b; tr = x[0]; ln = b.i; } }); } catch (e) { }   // qa523e-v1: never recommend a talk with ⚠10
    return { team: tr, teamRec: tr, line: ln, manner: '', perLine: {}, per: {}, rec: rec, why: why, subs: [], tw: on, filled: false, pack: packId() };
  }
  function fillRec(P) { P.team = P.teamRec; P.line = 0; P.per = {}; P.perLine = {}; Object.keys(P.rec).forEach(function (k) { P.per[k] = P.rec[k]; }); P.filled = true; }

  // ── drawing ──
  // Formation on a sideways pitch (our goal on the left). Rows by line, sides from the game's position code
  // (DCL/DCR, AML…), so a back three/five, a double pivot or a diamond sit where FM shows them.
  var LINE_OF = { GK: 0, SW: 0.5, CB: 1, LB: 1, RB: 1, LWB: 2, RWB: 2, CDM: 2, DM: 2, CM: 3, LM: 3, RM: 3, CAM: 4, LW: 4, RW: 4, ST: 5, CF: 5 };
  var DEPTH = { 0: 6, 0.5: 14, 1: 21, 2: 38, 3: 53, 4: 70, 5: 89 };
  function pSide(raw, pos) {
    var c = String(raw || '').toUpperCase().replace(/\s+/g, '');
    if (/^(D|ST|M|AM|DM)(CL|LC)$/.test(c)) return -1;
    if (/^(D|ST|M|AM|DM)(CR|RC)$/.test(c)) return 1;
    if (/^(D|WB|DM|M|AM|ST)L$/.test(c)) return -2;
    if (/^(D|WB|DM|M|AM|ST)R$/.test(c)) return 2;
    var q = String(pos || ''); return /^L/.test(q) ? -2 : /^R/.test(q) ? 2 : 0;
  }
  function pLine(r) {
    var pos = r.pos, sl = r.p.slot;
    if (sl && !r.sub && typeof sl.line === 'number' && sl.line >= 0 && sl.line <= 5 && (!pos || pos === sl.pos)) return pos === 'SW' ? 0.5 : sl.line;
    return LINE_OF[pos] != null ? LINE_OF[pos] : 3;
  }
  function layout(rows) {
    var lines = {};
    rows.forEach(function (r, i) { var sl = r.p.slot, raw = sl && !r.sub && (!r.pos || r.pos === sl.pos) ? sl.raw : ''; r.side = pSide(raw, r.pos); r.rawSide = !!raw; r.order = i; var ln = pLine(r); (lines[ln] = lines[ln] || []).push(r); });
    var keys = Object.keys(lines).map(Number).sort(function (a, b) { return a - b; });
    keys.forEach(function (ln) { lines[ln].forEach(function (r) { r.x = DEPTH[ln] != null ? DEPTH[ln] : 54; }); });
    // A lone holding player + a lone central midfielder = a double pivot side by side (4-2-3-1).
    // v5.21: only when FM gave no slot codes; with them (DMCR + MCL, or a lone DMC behind an MC) each keeps FM's own place.
    if (lines[2] && lines[3] && lines[2].length === 1 && lines[3].length === 1 && !lines[2][0].rawSide && !lines[3][0].rawSide && Math.abs(lines[2][0].side) < 2 && Math.abs(lines[3][0].side) < 2) {
      lines[2][0].x = lines[3][0].x = 44; lines[2][0].side = -1; lines[3][0].side = 1; lines[2][0].piv = lines[3][0].piv = 1;
    }
    keys.forEach(function (ln) {
      var row = lines[ln];
      row.forEach(function (r) { r.y = r.piv ? 50 + r.side * 17 : 50 + r.side * 20; });
      var g = {}; row.forEach(function (r) { (g[r.y] = g[r.y] || []).push(r); });
      Object.keys(g).forEach(function (k) { var L = g[k]; if (L.length < 2) return; L.sort(function (p, q) { return p.order - q.order; }); L.forEach(function (r, i) { r.y = +k + (i - (L.length - 1) / 2) * 24; }); });
      row.sort(function (p, q) { return p.y - q.y || p.order - q.order; });
      for (var i = 1; i < row.length; i++) if (row[i].y - row[i - 1].y < 19) row[i].y = row[i - 1].y + 19;
      if (row.length >= 4) { var l4 = Math.min(row[0].y, 12), h4 = Math.max(row[row.length - 1].y, 88); row.forEach(function (r, i) { r.y = l4 + (h4 - l4) * i / (row.length - 1); }); }   // even-row-v1 (12-22): four or five in a line stand at even gaps
      var lo = row[0].y, hi = row[row.length - 1].y;
      if (hi - lo > 80) row.forEach(function (r) { r.y = 10 + (r.y - lo) * 80 / (hi - lo); });
      else if (hi > 90) row.forEach(function (r) { r.y -= hi - 90; });
      else if (lo < 10) row.forEach(function (r) { r.y += 10 - lo; });
    });
    return rows;
  }
  // ht-room-v1 (12-23): sideways pitch with faces — a badge, name and 체력 bar need ~24% of the height, so a wing-back no longer
  // sits on the holding player in front of him (or a full-back on his centre-back). Order and sides stay as FM has them.
  function roomy(rows) {
    var by = {}; rows.forEach(function (r) { (by[r.x] = by[r.x] || []).push(r); });
    Object.keys(by).forEach(function (k) {
      var L = by[k], n = L.length, i, gap = n > 1 ? Math.min(24, 72 / (n - 1)) : 0; if (n < 2) return;
      L.sort(function (a, b) { return a.y - b.y || a.order - b.order; });
      L.forEach(function (r) { r.y = Math.max(13, Math.min(85, r.y)); });
      for (i = 1; i < n; i++) L[i].y = Math.max(L[i].y, L[i - 1].y + gap);
      if (L[n - 1].y > 85) { L[n - 1].y = 85; for (i = n - 2; i >= 0; i--) L[i].y = Math.min(L[i].y, L[i + 1].y - gap); }
      if (n > 4) L.forEach(function (r, j) { r.x += j % 2 ? 3.5 : -3.5; });
    });
  }
  function pitch(C, P) {
    var rows = C.on.concat(C.ghosts || []).map(function (p) { var sub = P.subs.filter(function (x) { return x.out === p.name; })[0], b = sub ? C.bench.filter(function (x) { return x.name === sub.in; })[0] : null; return { p: p, sub: sub, inP: b, pos: p.pos || 'CM' }; });
    var html = '';
    var lay = layout(rows), perX = {}, names = []; lay.forEach(function (r) { perX[r.x] = (perX[r.x] || 0) + 1; });
    if (P.cond && !P.vert) roomy(lay);
    lay.forEach(function (r) {
      r.crowd = perX[r.x] >= 5;
      if (P.cond) r.y = Math.max(13, Math.min(85, r.y));   // ht-info-v1: badge + 체력 bar stay on the pitch
      if (P.vert) { r.dx = r.x; var vx = r.y, vy = r.x <= 10 ? 92 : Math.max(8, Math.min(80, 82 - (r.x - 14) * 72 / 75)); r.x = vx; r.y = vy; }   // ht-info-v2: 세로형, we attack upwards
      var p = r.p, nm = r.sub ? r.sub.in : p.name, k = r.pos, label = last(nm);
      // A row of five can leave only 50px per shirt. Keep the anchor and key long labels below the pitch.
      if (P.vert && !p.ghost) {
        var room = perX[r.dx] >= 5 ? 50 : perX[r.dx] >= 4 ? 74 : perX[r.dx] > 1 ? 84 : 96;   /* name-full-v1 (12-22 'Kr', 'At'): the pitch is wide enough for the surname */
        if (label.replace(/[가-힣一-龥]/g, 'XX').replace(/[MWmw]/g, 'XX').length * 6.2 > room) {
          var code = Array.from(label).slice(0, 2).join('');
          if (names.some(function (entry) { return entry.indexOf('<b>' + esc(code) + '</b>') >= 0; })) code = String.fromCharCode(65 + names.length);
          names.push('<span title="' + esc(nm) + '"><b>' + esc(code) + '</b>' + esc(label) + '</span>');
          label = code;
        }
      }
      if (p.ghost) { html += '<div class="ht-pk ghost" style="left:' + r.x.toFixed(1) + '%;top:' + r.y.toFixed(1) + '%"><span class="d">' + esc(k) + '</span><span class="nm">' + (p.red ? '🟥 ' : '✚ ') + esc(last(p.name)) + '</span></div>'; return; }
      // FotMob-style badges round the shirt: rating top-right, card top-left, goals bottom-left, assists bottom-right.
      var cnt2 = function (ic, n, cls) { var h = ''; for (var j = 0; j < Math.min(n || 0, 4); j++) h += ic; return h ? '<b class="' + cls + '">' + h + '</b>' : ''; };
      var rt = '', mark = '';
      if (r.sub) mark = '<b class="bi">↑</b>';
      else {
        mark = (p.rating != null ? '<i class="ht-r br ' + rcls(p.rating) + '">' + p.rating.toFixed(1) + '</i>' : '')
          + (p.red ? '<em class="cd r"></em>' : p.yellow ? '<em class="cd y"></em>' : '')
          + (p.inj ? '<b class="bj">✚</b>' : '')
          + cnt2(ICO_BALL, p.goals, 'bg') + cnt2(ICO_BOOT, p.assists, 'ba');
      }
      html += '<div class="ht-pk' + (r.crowd && P.vert ? ' cr' : '') + (r.sub ? ' sw' : '') + (p.inj && !r.sub ? ' inj' : '') + '" style="left:' + r.x.toFixed(1) + '%;top:' + r.y.toFixed(1) + '%" data-ht-man="' + esc(p.name) + '"><span class="d' + (P.face ? ' ' + (p.rating != null ? rcls(p.rating) : '') : '') + '">' + (P.face && !r.sub ? '<span class="fc">' + face(p.id, p.name) + '</span>' : esc(k)) + mark + '</span><span class="nm" title="' + esc(nm) + '">' + esc(label) + '</span>' + rt
        + (r.sub ? '<s>↓ ' + esc(last(p.name)) + '</s>' : '') + (P.cond && !r.sub && p.cond != null ? '<i class="hti-cd" title="체력 ' + p.cond + '%"><u style="width:' + p.cond + '%;background:' + condCol(p.cond) + '"></u></i>' : '') + '</div>';
    });
    // rep-ov-v1: our busiest pass links (FM's own pass map, mod-viz) as lines between the dots; thicker and brighter = more passes
    var lk = ''; try { if (P.links && P.links.length) { var at = {}; lay.forEach(function (r) { if (!r.p.ghost) at[String(last(r.sub ? r.sub.in : r.p.name)).toLowerCase()] = r; });
      lk = P.links.slice().reverse().map(function (o) { var a = at[String(o.a).toLowerCase()], b = at[String(o.b).toLowerCase()]; if (!a || !b) return ''; return '<line class="b' + o.band + '" x1="' + a.x.toFixed(1) + '%" y1="' + a.y.toFixed(1) + '%" x2="' + b.x.toFixed(1) + '%" y2="' + b.y.toFixed(1) + '%"/>'; }).join('');
      if (lk) lk = '<svg class="hti-pl" aria-hidden="true">' + lk + '</svg>'; } } catch (e) { lk = ''; }
    if (P.links) C.plDrawn = !!lk;   // Fable r1 #6: the legend only when lines were drawn
    var dep = {}; rows.forEach(function (r) { var x0 = r.dx != null ? r.dx : r.x; if (x0 > 10) dep[x0] = (dep[x0] || 0) + 1; });
    var shape = Object.keys(dep).map(Number).sort(function (a, b) { return a - b; }).map(function (k) { return dep[k]; }), full = shape.reduce(function (a, b) { return a + b; }, 0) === 10;
    var shName = full && (Y.shapeName && Y.shapeName(rows.map(function (r) { return r.pos; })) || shape.join('-'));   // shape-one-v1
    return '<div class="ht-pitch' + (P.vert ? ' v' : '') + '"><i class="ht-half"></i><i class="ht-circ"></i><i class="ht-box1"></i><i class="ht-box2"></i>' + (shName ? '<span class="ht-shape">' + shName + '</span>' : '') + lk + html + '</div>'
      + (names.length ? '<div class="hti-keys">' + names.join('') + '</div>' : '');
  }
  // Our own small icons (no outside assets): a ball and a boot, stacked with overlap when there are two or more.
  var ICO_BALL = '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7.4" fill="#fff"/><path d="M8.00 4.80 L11.04 7.01 L9.88 10.59 L6.12 10.59 L4.96 7.01zM10.28 3.11L11.95 4.32L14.13 3.86A7.4 7.4 0 0 1 10.04 0.89zM13.36 8.66L12.72 10.62L13.83 12.56A7.4 7.4 0 0 1 15.40 7.74zM9.03 13.30L6.97 13.30L5.47 14.95A7.4 7.4 0 0 1 10.53 14.95zM3.28 10.62L2.64 8.66L0.60 7.74A7.4 7.4 0 0 1 2.17 12.56zM4.05 4.32L5.72 3.11L5.96 0.89A7.4 7.4 0 0 1 1.87 3.86z" style="fill:var(--uin7, #111)"/><path d="M11.04 7.01L11.95 4.32M11.04 7.01L13.36 8.66M9.88 10.59L12.72 10.62M9.88 10.59L9.03 13.30M6.12 10.59L6.97 13.30M6.12 10.59L3.28 10.62M4.96 7.01L2.64 8.66M4.96 7.01L4.05 4.32M8.00 4.80L5.72 3.11M8.00 4.80L10.28 3.11" stroke-width="0.7" fill="none" stroke-linecap="round" style="stroke:var(--uin7, #111)"/><circle cx="8" cy="8" r="7.4" fill="none" stroke-width="0.6" style="stroke:var(--uin7, #111)"/></svg>';
  var ICO_BOOT = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M1.6 5.2c0-.7.6-1.2 1.3-1.1l2.6.4c.4 1.1 1.4 1.9 2.7 2.1l3.6.7c1.6.3 2.9 1.2 3.3 2.3.2.7-.3 1.4-1 1.4H2.3c-.5 0-.8-.4-.8-.9z" fill="#fff"/><path d="M6.6 6.2l.9-1.1M8 6.6l.9-1.1M9.4 6.9l.8-1" stroke-width="1" stroke-linecap="round" style="stroke:var(--uin7, #111)"/><path d="M1.6 9.6h13.4" stroke-width="1.1" style="stroke:var(--uin7, #111)"/><path d="M2.8 11h1.4l-.7 1.6zM6 11h1.4l-.7 1.6zM10.2 11h1.4l-.7 1.6zM12.8 11h1.4l-.7 1.6z" fill="#fff"/></svg>';
  function rcls(r) { return r >= 7 ? 'g' : r >= 6.5 ? 'o' : 'r'; }
  function condCol(v) { return v == null ? '#3a465a' : v >= 80 ? '#3ccf7a' : v >= 68 ? '#f0b04a' : '#ff6b6b'; }
  function face(id, name) { try { return Y.faceHtml(id, name, 'face xs', 'me'); } catch (e) { return '<i class="face xs"></i>'; } }
  // pair-face-v1: a man of theirs with a photo in the face packs (pf); without one their crest stands in, as before
  function oface(p, id) { var L = logo(id); return p && p.pf > 0 ? '<img class="face xs" src="/img/pface/' + (+p.pf) + '" alt="" data-f="' + esc(L) + '" onerror="this.outerHTML=this.dataset.f">' : L; }
  function logo(id) { try { return id != null ? Y.clubLogo(id) : ''; } catch (e) { return ''; } }

  function preStrip(C) {
    var tp = tablePos(C), row = function (r, me) { return r ? '<div class="ht-tr2' + (me ? ' me' : '') + '"><b>' + r.pos + '</b><span>' + esc(r.team || '') + '</span><em>' + (r.won != null ? r.won + '승 ' + r.drawn + '무 ' + r.lost + '패' : '') + '</em><strong>' + (r.points != null ? r.points + '점' : '') + '</strong></div>' : ''; };
    var tbl = tp.me || tp.op ? [tp.me, tp.op].filter(Boolean).sort(function (a, b) { return a.pos - b.pos; }).map(function (r) { return row(r, r.mine); }).join('') : '<p class="ht-mu">순위표를 기다리는 중이에요.</p>';
    var s = sit(C), mood = { good: 0, mid: 0, bad: 0 };
    C.on.forEach(function (p) { var k = bodyKind(p.body) || (/좋|높|최고|superb|good|very/i.test(p.morale || '') ? 'good' : /나쁨|낮|poor|bad|abysmal/i.test(p.morale || '') ? 'bad' : 'mid'); mood[k === 'good' ? 'good' : k === 'bad' ? 'bad' : 'mid']++; });
    var facts = [];
    facts.push(s === 'lead' ? '📈 우리가 <b>유리한 경기</b> · 방심 주의' : s === 'behind' ? '📉 <b>어려운 상대</b> · 부담 줄이기' : '⚖️ <b>팽팽한 경기</b>');
    if (tp.us != null && tp.them != null) facts.push('🏆 순위 차 <b>' + Math.abs(tp.us - tp.them) + '계단</b>');
    try { var bm = Y.bigMatchOf && Y.bigMatchOf(C.d); if (bm && bm.label) facts.push('🔥 <b>' + esc(bm.label) + '</b>'); } catch (e) { }
    var tired = C.on.filter(function (p) { return p.cond != null && p.cond <= 72; }); if (tired.length) facts.push('🔋 체력 72% 이하 <b>' + tired.map(function (p) { return esc(last(p.name)); }).join(', ') + '</b>');
    return '<div class="ht-strip"><div class="ht-box"><div class="t"><span><i class="hi hi-cup"></i>순위 비교</span></div>' + tbl + '</div>'
      + '<div class="ht-box"><div class="t"><span><i class="hi hi-smile"></i>선수단 분위기 <small>선발 11명</small></span></div><div class="ht-bar"><u style="width:' + (mood.good / Math.max(1, C.on.length) * 100) + '%;background:var(--uic5_15_2, #3ccf7a)"></u><u style="width:' + (mood.mid / Math.max(1, C.on.length) * 100) + '%;background:var(--uin16, #3a465a)"></u><u style="width:' + (mood.bad / Math.max(1, C.on.length) * 100) + '%;background:var(--uic2_16_1, #ff9a3c)"></u></div><div class="ht-leg"><span>😊 좋음 ' + mood.good + '</span><span>🙂 보통 ' + mood.mid + '</span><span>😟 나쁨 ' + mood.bad + '</span></div></div>'
      + '<div class="ht-box ht-km"><div class="t"><span><i class="hi hi-list"></i>오늘 경기</span></div><div class="ht-kc">' + facts.map(function (f) { return '<span>' + f + '</span>'; }).join('') + '</div></div></div>';
  }
  // ht-info-v1 (jacob 12-14 "진짜 하프타임에 보기좋은 정보들만" + "에펨 조종하는 기능들은 없애"): the half-time window only shows how the
  // first half went. No team talk, no subs, no tactic buttons, nothing is sent to FM. Layout A (one page): stats + flow on top,
  // our XI (rating + 체력) with the other side's second-half outlook and a short "후반에 볼 것" list below.
  function watchList(C) {
    var w = [], nm = function (p) { return '<b>' + esc(last(p.name)) + '</b>'; };
    if (C.man < 0) w.push(['🟥', '우리가 <b>' + (11 - C.ourRed) + '명</b>으로 싸워요']); else if (C.man > 0) w.push(['➕', '상대가 <b>' + (11 - C.oppRed) + '명</b>이에요 · 수적 우세']);
    C.on.filter(function (p) { return p.inj; }).forEach(function (p) { w.push(['✚', nm(p) + ' 부상이 있어요']); });
    var yc = C.on.filter(function (p) { return p.yellow && !p.red; }); if (yc.length) w.push(['🟨', yc.slice(0, 3).map(nm).join(', ') + ' 경고 1장']);
    var tired = C.on.filter(function (p) { return p.cond != null && p.cond <= 72; }).sort(function (a, b) { return a.cond - b.cond; }).slice(0, 2);
    if (tired.length) w.push(['🔋', tired.map(function (p) { return nm(p) + ' ' + p.cond + '%'; }).join(' · ') + ' 가장 지쳤어요']);
    var lo = C.on.filter(function (p) { return p.rating != null; }).sort(function (a, b) { return a.rating - b.rating; })[0];
    if (lo && lo.rating < 6.6) w.push(['📉', nm(lo) + ' ' + lo.rating.toFixed(1) + ' 팀에서 가장 낮은 평점']);
    // one-ht-pop-v1: the old half-time sheet's two lines that only it had (first tactic tip, what the score does to the table)
    try { var HB = Y.mods.htcheck && Y.mods.htcheck.brief ? Y.mods.htcheck.brief(C.d, C.m, C.mh) : null;
      if (HB && HB.tip) w.unshift(['🧭', '<b>' + esc(String(HB.tip.h).replace(/^🧭\s*/, '')) + '</b>' + (HB.tip.fm ? ' <small>FM 전술 › ' + esc(HB.tip.fm) + '</small>' : '')]);
      if (HB && HB.stake) w.splice(HB.tip ? 1 : 0, 0, ['📊', HB.stake]); } catch (e) { }
    // one-ht-pop-v1 (jacob 22:19 KST: the old sheet's 걸린 것): 지금 그대로 · 한 골 더 · 한 골 내주면 → league place, league games only (Y.ftPlace)
    try { if (Y.ftPlace) { var mv = function (p) { return p.mv > 0 ? ' <small class="up">▲' + p.mv + '</small>' : p.mv < 0 ? ' <small class="dn">▼' + (-p.mv) + '</small>' : ''; }, at = function (a, b) { return Y.ftPlace(C.d, C.m, C.mh, a, b); };
      var p0 = at(C.us, C.ts), p1 = p0 && at(C.us + 1, C.ts), p2 = p0 && at(C.us, C.ts + 1);
      if (p0 && p1 && p2) w.splice(w[0] && w[0][0] === '🧭' ? 1 : 0, 0, ['📊', '이대로 <b>' + p0.pos + '위</b>' + mv(p0) + ' · 한 골 더 <b>' + p1.pos + '위</b>' + mv(p1) + ' · 내주면 <b>' + p2.pos + '위</b>' + mv(p2)]); } } catch (e) { }
    return w.slice(0, 6);
  }
  // ht-info-v2: 누적 xG (the same live points as the flow bars) as two step lines, goals as dots.
  // xg-one-v1 (jacob 12-21 '이거 좀더 보기좋게' on the full-time 누적 xG box): ONE chart on one 0′–N′ axis instead of a thin line chart
  // beside a clipped bar strip. Step lines with a soft fill, goals sitting ON their side's line (dots live in the plot box itself, so no
  // padding offset), a dashed HT line, y gridlines with values, optional 흐름 bars + card icons in thin rows under the SAME axis, minute
  // ticks, and a short legend: xG + scorers grouped per side (a goal logged twice at the same minute counts once).
  function xgRace(C, opt) {
    opt = opt || {};
    var N = C.N || 45, lim = C.ft ? N + 12 : 47, all0 = C.L.pts || [], fhE = N > 45 ? firstHalfEnd(all0) : -1, pts = all0.map(function (q, i) { if (i <= fhE && (q.t || 0) > 45) { var c = {}; for (var k in q) c[k] = q[k]; c.t = 45; return c; } return q; }).filter(function (q) { return (q.t || 0) <= lim; }); if (pts.length < 3) return '<p class="ht-mu">' + (C.ft ? '' : '전반 ') + 'xG 기록이 없어요.</p>';
    var W = 600, Hh = 100, ux = function (q) { return +(C.mh ? q.hx : q.ax) || 0; }, tx = function (q) { return +(C.mh ? q.ax : q.hx) || 0; }, z = pts[pts.length - 1];
    var hi = Math.max(ux(z), tx(z)), top = Math.max(0.5, hi) * 1.12, P = function (t) { return Math.max(0, Math.min(N, t || 0)) / N; };
    var X = function (t) { return (P(t) * W).toFixed(1); }, Yy = function (v) { return (Hh - Math.min(v, top) / top * Hh).toFixed(1); }, pc = function (v) { return (Math.round(v * 1000) / 10) + '%'; };
    var line = function (f) { var py = Hh, d = 'M0,' + Hh; pts.forEach(function (q) { var y = Yy(f(q)); d += ' L' + X(q.t) + ',' + py + ' L' + X(q.t) + ',' + y; py = y; }); return d + ' L' + W + ',' + py; };
    var at = function (f, t) { var v = 0; pts.forEach(function (q) { if ((q.t || 0) <= t + 0.01) v = f(q); }); return v; };
    var step = hi <= 1.2 ? 0.5 : hi <= 3.5 ? 1 : 2, grid = '', yl = '', v;
    for (v = step; v < top; v += step) { grid += '<line class="g" x1="0" x2="' + W + '" y1="' + Yy(v) + '" y2="' + Yy(v) + '"/>'; yl += '<em style="top:' + pc(Yy(v) / Hh) + '">' + (step < 1 ? v.toFixed(1) : v) + '</em>'; }
    yl += '<em style="top:100%">0</em>';
    var mk = (N > 45 ? [45] : []).concat(N > 90 ? [90] : []).map(function (t) { return '<line class="h" x1="' + X(t) + '" x2="' + X(t) + '" y1="0" y2="' + Hh + '"/>'; }).join('');
    var mkL = N > 45 ? '<span class="xgc-ht" style="left:' + pc(P(45)) + '">HT</span>' + (N > 90 ? '<span class="xgc-ht" style="left:' + pc(P(90)) + '">연장</span>' : '') : '';
    var seen = {}, goals = (C.L.ev || []).filter(function (e) { if (e.k !== 'goal' || !(e.t <= lim)) return false; var k = e.t + '|' + (e.who || '') + '|' + !!e.home; if (seen[k]) return false; seen[k] = 1; return true; });
    var gT = function (e) { return N > 45 && e.hf === 1 && e.t > 45 ? 45 : e.t; }; var dots = goals.map(function (e) { var ours = !!e.home === C.mh, nm = e.who ? last(cleanName(e.who)) : (ours ? '우리 골' : '실점'); return '<i class="' + (ours ? 'u' : 'o') + '" style="left:' + pc(P(gT(e))) + ';top:' + pc(Yy(at(ours ? ux : tx, gT(e))) / Hh) + '" title="' + esc(minTxt(e) + '′ ' + nm) + '"></i>'; }).join('');
    var ic = function (k, ch) { try { return Y.evIc ? Y.evIc({ k: k }) : ch; } catch (e) { return ch; } };
    var band = '';
    if (opt.bins && opt.bins.length) { var pk = Math.max(0.01, Math.max.apply(null, opt.bins.map(Math.abs))); band = '<div class="xgc-fb" title="▲ 우리가 밀어붙인 때 · ▼ 상대가 밀어붙인 때 (5분 단위)">' + opt.bins.map(function (b) { var h = Math.round(Math.abs(b) / pk * 100); return '<span><i>' + (b > 0 ? '<u style="height:' + h + '%"></u>' : '') + '</i><i>' + (b < 0 ? '<s style="height:' + h + '%"></s>' : '') + '</i></span>'; }).join('') + '</div>'; }
    var cards = (opt.ev || []).filter(function (e) { return e.ic !== '⚽' && e.t <= lim; });
    var evRow = cards.length ? '<div class="xgc-ev">' + cards.map(function (e) { return '<b class="' + (e.ours ? 'u' : 'o') + '" style="left:' + pc(P(e.t)) + '" title="' + esc(e.t + '′ ' + (e.who || '')) + '">' + (YIC_HT[e.ic] ? ic(YIC_HT[e.ic], e.ic) : e.ic) + '</b>'; }).join('') + '</div>' : '';
    var ticks = (N <= 45 ? [0, 15, 30, 45] : N <= 90 ? [0, 15, 30, 45, 60, 75, 90] : [0, 30, 60, 90, 105, 120]).map(function (t) { return '<span style="left:' + pc(P(t)) + '">' + t + '′</span>'; }).join('');
    var lu = C.ux != null ? C.ux : ux(z), lt = C.tx != null ? C.tx : tx(z);
    var who = function (ours) { var by = {}, order = []; goals.forEach(function (e) { if ((!!e.home === C.mh) !== ours) return; var n = e.who ? last(cleanName(e.who)) : (ours ? '우리 골' : '실점'); if (!by[n]) { by[n] = []; order.push(n); } by[n].push(minTxt(e) + '′'); }); return order.map(function (n) { return '<span>' + esc(n) + ' <small>' + by[n].join(' ') + '</small></span>'; }).join(''); };
    var cc = function (ours) { var y = 0, r = 0; cards.forEach(function (e) { if (e.ours === ours) { if (e.ic === '🟥') r++; else if (e.ic === '🟨') y++; } }); return (y ? '<em>' + ic('yellow', '🟨') + y + '</em>' : '') + (r ? '<em>' + ic('red', '🟥') + r + '</em>' : ''); };
    var row = function (cls, lab, x, ours) { var g = who(ours); return '<div class="xgc-tm ' + cls + '"><i></i>' + lab + ' <b>' + x.toFixed(2) + '</b>' + (g ? '<span class="xgc-gs">' + ic('goal', '⚽') + g + '</span>' : '') + cc(ours) + '</div>'; };
    return '<div class="xgc"><div class="xgc-pl"><div class="xgc-y">' + yl + '</div><svg class="xgc-svg" viewBox="0 0 ' + W + ' ' + Hh + '" preserveAspectRatio="none">' + grid + mk
      + '<path class="fo" d="' + line(tx) + ' L' + W + ',' + Hh + ' Z"/><path class="fu" d="' + line(ux) + ' L' + W + ',' + Hh + ' Z"/><path class="o" d="' + line(tx) + '"/><path class="u" d="' + line(ux) + '"/></svg>' + mkL + dots + '</div>'
      + band + evRow + '<div class="xgc-ax">' + ticks + '</div></div>'
      + '<div class="xgc-lg">' + row('u', '우리', lu, true) + row('o', '상대', lt, false) + '</div>';
  }
  // ht-a-v1 (jacob 12-22 20:41 KST 'ㄱㄱ 더 다듬어' on the half-time mockup): the half-time window in the look of the full-time card. One big score with
  // the best man of the half, our eleven with faces on a sideways pitch, both sides' numbers, xG with the flow under one axis, and what the score
  // is worth. Six blocks instead of nine, nothing said twice, no FM instructions.
  function htFlat(C) {   // the watch list for games without a league place to show, minus the tactic tip
    return watchList(C).filter(function (x) { return x[0] !== '🧭' && x[0] !== '🔋'; }).slice(0, 4);
  }
  function htBody(C, B) {
    var aw = B.aw, mv = B.mvp, ours = mv && C.on.indexOf(mv) >= 0, side = function (us) { return '<div class="hta-t' + (us ? ' me' : '') + '">' + logo(us ? C.ourLogo : C.oppLogo) + '<b>' + esc((us ? C.ourName : C.oppName) || '') + '</b></div>'; };
    var hero = '<div class="ht-hd hta-hero"><span class="hta-k"><b class="ht-tag">하프타임</b>' + esc([C.m.comp || '', aw ? '원정' : '홈'].filter(Boolean).join(' · ')) + '</span>'
      + '<div class="hta-sc">' + side(!aw) + '<div class="hta-n"><b>' + (aw ? C.ts : C.us) + '</b><i>-</i><b>' + (aw ? C.us : C.ts) + '</b></div>' + side(aw) + '</div>'
      + (mv ? '<div class="hta-mv"><div><em>' + (ours ? '전반 최고' : '전반 최고 · 상대') + '</em><b>' + esc(last(cleanName(mv.name))) + '</b><strong>' + (+mv.rating).toFixed(1) + '</strong></div><span class="hta-ph">' + (ours || mv.id != null ? face(mv.id, mv.name) : oface(mv, C.oppLogo)) + '</span></div>' : '')
      + '<button class="ht-x" data-ht="close" aria-label="닫기" title="닫기">✕</button></div>';
    var P = null; try { if (Y.ftPlace) { var at = function (a, b) { return Y.ftPlace(C.d, C.m, C.mh, a, b); }, p0 = at(C.us, C.ts), p1 = p0 && at(C.us + 1, C.ts), p2 = p0 && at(C.us, C.ts + 1); if (p0 && p1 && p2) P = [['지금 그대로', p0], ['우리가 한 골 더', p1], ['한 골 내주면', p2]]; } } catch (e) { P = null; }
    var inj = C.on.filter(function (p) { return p.inj && !p.red; }), yc = C.on.filter(function (p) { return p.yellow && !p.red; }), nm = function (L) { return L.map(function (p) { return esc(last(p.name)); }).join(' · '); };
    var note = [C.man ? (C.man > 0 ? '<b>상대 ' + (11 - C.oppRed) + '명</b>' : '<b>우리 ' + (11 - C.ourRed) + '명</b>') : '', inj.length ? '<b class="i">✚ 부상</b> ' + nm(inj) : '', yc.length ? '<b class="y">경고</b> ' + nm(yc) : ''].filter(Boolean).map(function (x) { return '<span>' + x + '</span>'; }).join('');
    var fl = P ? null : htFlat(C), stake = '<div class="ht-box hta-st"><h4>' + (P ? '이대로 끝나면 <small>지금 순위표 기준</small>' : '후반에 볼 것') + '</h4>'
      + (P ? '<div class="hta-pl">' + P.map(function (x, i) { var m = x[1].mv; return '<div class="' + (m > 0 ? 'up' : m < 0 ? 'dn' : '') + '"><span>' + x[0] + '</span><b>' + x[1].pos + '위' + (m ? ' <small>' + (m > 0 ? '▲' : '▼') + Math.abs(m) + '</small>' : '') + '</b></div>'; }).join('') + '</div>' + (note ? '<p class="hta-nt">' + note + '</p>' : '')
        : fl.length ? fl.map(function (x) { return '<div class="hti-w"><span>' + x[0] + '</span><span>' + x[1] + '</span></div>'; }).join('') : '<p class="ht-mu">크게 걱정할 건 없어요.</p>') + '</div>';
    var who = function (p, v, cls, sub) { return '<div class="hta-p">' + '<span class="hta-f">' + (p.id != null ? face(p.id, p.name) : p._o ? oface(p, C.oppLogo) : face(null, p.name)) + '</span><span><b>' + esc(last(cleanName(p.name))) + '</b><small>' + sub + '</small></span><strong class="' + cls + '">' + v + '</strong></div>'; };
    var cnd = C.on.filter(function (p) { return p.cond != null && !p.red; }).sort(function (a, b) { return a.cond - b.cond; }).slice(0, 3);
    var tired = '<div class="ht-box"><h4>가장 지친 선수 <small>우리 팀 체력</small></h4>' + (cnd.length ? cnd.map(function (p) { return who(p, p.cond + '%', p.cond >= 80 ? 'g' : p.cond >= 68 ? 'o' : 'r', esc(fmtPos642(p.pos) || '')); }).join('') : '<p class="ht-mu">체력 정보를 아직 받지 못했어요.</p>') + '</div>';
    var opp = C.them.filter(function (p) { return p.rating != null && +p.rating > 0 && !p.red && okName(p.name); }).sort(function (a, b) { return b.rating - a.rating; }).slice(0, 3);
    var them = '<div class="ht-box"><h4>눈에 띄는 상대 <small>' + esc(C.oppName || '') + '</small></h4>' + (opp.length ? opp.map(function (p) { return who({ id: p.id, pf: p.pf, name: p.name, _o: 1 }, (+p.rating).toFixed(1), rcls(+p.rating), [p.goals ? p.goals + '골' : '', p.assists ? p.assists + '도움' : '', p.shots ? '슈팅 ' + p.shots : ''].filter(Boolean).join(' · ') || '&nbsp;'); }).join('') : '<p class="ht-mu">상대 기록을 아직 받지 못했어요.</p>') + '</div>';
    var xg = '<div class="ht-box hta-xg"><h4>누적 xG와 흐름 <small>아래 막대: 위는 우리, 아래는 상대가 밀어붙인 때</small></h4>' + xgRace(C, { bins: B.bins, ev: B.ev }) + '</div>';
    return '<div class="ht-pop hti hta">' + hero + '<div class="ht-scroll">' + B.changes + '<div class="hta-g">' + B.xi + '<div class="hta-r">' + B.stats + xg + '</div></div><div class="hta-b">' + stake + tired + them + '</div></div></div>';
  }
  function reportFoot(mcid) {
    return '<div class="ht-ft">'
      + (Y.fmFront ? '<button class="ht-cb g" data-ht="fm" title="FM 창을 앞으로 가져와요">🎮 FM으로</button>' : '')
      + (mcid ? '<button type="button" class="ht-cb g" data-mcsel="' + esc(mcid) + '" title="매치센터에서 자세히 봐요">📰 매치센터</button>' : '')
      + '<button class="ht-cb" data-ht="close">닫기</button></div>';
  }
  function html(C) {
    var bins = flowBins(C), peak = Math.max(1, Math.max.apply(null, bins.map(Math.abs))), spells = badSpells(bins), ev = keyEvents(C);
    var ourAll = C.ft ? ((C.mh ? C.m.hMen : C.m.aMen) || []).filter(function (p) { return p && okName(p.name) && p.rating != null && !p.red; }).map(function (p) { return { name: cleanName(p.name), rating: +p.rating, goals: +p.goals || 0 }; }) : C.on;   // Fable ft #3: at full time the men who came off count too
    if (!ourAll.length) ourAll = C.on;
    var all = ourAll.concat(C.them.filter(function (p) { return okName(p.name) && !p.red; })), mvp = all.filter(function (p) { return p.rating != null; }).sort(function (a, b) { return b.rating - a.rating; })[0];
    var aw = C.mh === false;
    // Keep the time anchors; names flow below the axis, even in the serialized overlay (no kmFit).
    var labels = [], tl = ev.slice().sort(function (a, b) { return (a.t || 0) - (b.t || 0); }).map(function (e) {
      var x = Math.max(2, Math.min(98, e.t / (C.N || 45) * 100)), full = minTxt(e) + '′ ' + (e.who || '');
      var icon = Y.evIc && YIC_HT[e.ic] ? Y.evIc({ k: YIC_HT[e.ic] }) : e.ic;
      labels.push('<span' + (e.ours ? '' : ' class="opp"') + '>' + icon + ' ' + esc(full) + '</span>');
      return '<span class="ht-ev' + (e.ours ? '' : ' opp') + '" style="left:' + x.toFixed(0) + '%" title="' + esc(full) + '"><b>' + icon + '</b></span>';
    }).join('');
    var U = logo(C.ourLogo) + '<b>' + esc(C.ourName || '') + '</b>', T = '<b>' + esc(C.oppName || '') + '</b>' + logo(C.oppLogo);
    if (aw) { U = logo(C.oppLogo) + '<b>' + esc(C.oppName || '') + '</b>'; T = '<b>' + esc(C.ourName || '') + '</b>' + logo(C.ourLogo); }
    var proof = htEvidence(C), verdict = proof.text;
    var statsH = '<div class="ht-box hti-st' + (aw ? ' aw' : '') + '">' + statsBox(C, proof).replace(/^<div class="ht-box ht-stats">/, '').replace(/<\/div>$/, '') + (verdict ? '<p class="hti-ver">' + verdict + '</p>' : '') + '</div>';
    var mb = bins.map(function (v) { var h = Math.round(Math.abs(v) / peak * 100); return '<div class="ht-mb"><div class="ht-up">' + (v > 0 ? '<u style="height:' + h + '%"></u>' : '') + '</div><div class="ht-dn">' + (v < 0 ? '<u style="height:' + h + '%"></u>' : '') + '</div></div>'; }).join('');
    var flowH = '<div class="ht-box hti-fl"><div class="t"><span><i class="hi hi-wave"></i>흐름 · 핵심 장면' + (C.ft ? ' <small>' + C.N + '분</small>' : '') + '</span><span class="hti-lg">▲ 우리 ▼ 상대</span></div><div class="ht-mbars">' + mb + '</div>'
      + '<div class="ht-tl">' + (tl || '<span class="ht-none">아직 큰 장면이 없었어요</span>') + '</div><div class="hti-ax">' + (C.ft ? [0, 30, 60, 90, 120].filter(function (v) { return v <= C.N; }) : [0, 15, 30, 45]).map(function (v) { return '<span>' + v + '′</span>'; }).join('') + '</div>'
      + (labels.length ? '<div class="hti-moments">' + labels.join('') + '</div>' : '')
      + '<div class="t"><span>' + (spells.length ? '밀린 때' : '크게 밀린 때 없음') + '</span><span class="w">' + esc(spells.slice(0, 3).join(', ')) + '</span></div></div>';
    try { C.ghosts = crCtx(C.d, C.m).reds || []; } catch (e) { C.ghosts = []; }
    var top3 = function (L) { return L.filter(function (p) { return p.rating != null && okName(p.name) && !p.red; }).sort(function (a, b) { return b.rating - a.rating; }).slice(0, C.ft ? 5 : 3).map(function (p) { return '<div class="hti-tr"><b class="ht-r ' + rcls(+p.rating) + '">' + (+p.rating).toFixed(1) + '</b><span>' + esc(last(cleanName(p.name))) + '</span>' + (p.goals ? '<small>⚽' + (p.goals > 1 ? p.goals : '') + '</small>' : '') + '</div>'; }).join('') || '<p class="ht-mu">평점 없음</p>'; };
    var themR = C.them.map(function (p) { var g = 0; try { g = +p.goals || 0; } catch (e) { } return { name: p.name, rating: p.rating, goals: g, red: p.red }; });
    var topH = '<div class="ht-box hti-top"><h4><i class="hi hi-star"></i>평점 TOP ' + (C.ft ? 5 : 3) + '</h4><div class="hti-t2"><div><h5>' + esc(C.ourName || '우리') + '</h5>' + top3(ourAll) + '</div><div><h5>' + esc(C.oppName || '상대') + '</h5>' + top3(themR) + '</div></div></div>';
    var PL = null, VD = vizD(C); try { PL = VD && Y.mods.viz && Y.mods.viz.repLinks ? Y.mods.viz.repLinks(VD, C.m, C.ft) : null; } catch (e) { PL = null; }
    C.plDrawn = false; var pitH = pitch(C, { subs: [], cond: true, vert: !!C.ft, face: !C.ft, links: PL && PL.links });
    // off-list-v1 (12-22: 평점 1위 김민수가 교체되어 나가 그림에 없음): the men taken off, with rating, minute and who came on
    var offH = ''; try { if (C.ft) { var menO = ((C.mh ? C.m.hMen : C.m.aMen) || []).filter(function (p) { return p && p.name; }), offL = menO.filter(function (p) { return (p._mtOff || (p.off != null && !isNaN(p.off)) || menO.some(function (x) { return x._for === p; })) && !p.red; });
      if (offL.length) offH = '<div class="hti-off"><h5>교체되어 나간 선수</h5>' + offL.map(function (p) { var q = menO.filter(function (x) { return x._for === p; })[0], mn = p.off != null && !isNaN(p.off) ? +p.off : q && q.on != null && !isNaN(q.on) ? +q.on : null;
        return '<div class="hti-offr">' + (p.rating != null ? '<b class="ht-r ' + rcls(+p.rating) + '">' + (+p.rating).toFixed(1) + '</b>' : '<b class="ht-r">–</b>') + '<span>' + esc(last(cleanName(p.name))) + (p.goals ? ' ⚽' + (p.goals > 1 ? p.goals : '') : '') + (p.assists ? ' 🅰' + (p.assists > 1 ? p.assists : '') : '') + '</span><small>' + (mn != null ? mn + '′ ' : '') + (q ? '↔ ' + esc(last(cleanName(q.name))) : '') + '</small></div>'; }).join('') + '</div>'; } } catch (e) { offH = ''; }
    var xiH = '<div class="ht-box hti-xi"><h4><i class="hi hi-users"></i>우리 선수 <small>평점 · 체력' + (C.plDrawn ? ' · 패스 연결' : '') + '</small></h4>' + pitH
      + (PL && C.plDrawn ? '<p class="hti-pln"><i class="b2"></i><i class="b1"></i><i class="b0"></i> 선이 굵고 밝을수록 두 선수 사이 패스가 많아요 · FM 패스맵' + (C.ft ? ' · ' + (PL.min || C.N) + '분' : PL.min ? ' · ' + PL.min + '분까지' : ' · 전반') + '</p>' : '') + offH + '</div>';
    var xgH = '<div class="ht-box hti-xgb"><h4><i class="hi hi-trend"></i>누적 xG <small>찬스가 언제 쌓였나</small></h4>' + xgRace(C) + '</div>';
    // ft-top3-v1 (jacob 12-15 '체력대신 넣을거머있어' · '우리팀 top3어떄 골 어시 평점'): at full time the 🔋 체력 box gives way to our season
    // leaders (득점 · 도움 · 평점, today's goals/assists added and marked); 🗺️ 평균 자리 moves under 경기 기록 when FM's read is there
    if (C.ft) { var AV = null; try { AV = VD && Y.mods.viz && Y.mods.viz.repAvg ? Y.mods.viz.repAvg(VD, C.m, true) : null; } catch (e) { AV = null; }
      var sb = ''; try { sb = seasonBox(C); } catch (e) { sb = ''; }
      return ftHtml(C, U, T, aw, xiH, xgH, sb, AV ? avgBox(AV) : '', [flowH, topH]); }   // ft-more-v1 (jacob 12-17 'xg사이즈 줄이면 다른거 두개는 더' · card 흐름+양 팀 평점): 🌊 흐름·핵심 장면 + ⭐ 양 팀 평점 TOP 3 under the smaller xG   // ft-diff-v1 (jacob 12-15 '경기종료는 저렇게'): FM 결과 화면에 없는 것만
    var changes = '', t = C.m.tacTl;
    if (Array.isArray(t) && t.length && !H.pre) {
      // Rebuild the popup's shared HTML when ready so the optional mirrored popup sees the same card.
      try {
        if (Y.mods.tactl) changes = Y.mods.tactl.card(t, C.L.pts, C.mh, C.m, C.L.ev);
        else if (!H.tacWait) { H.tacWait = true; Y.loadMod('tactl', function () { H.tacWait = false; if (Y.mods.tactl && H.open && !H.ft && H.id === mid(C.m)) draw(); }); }
      } catch (e) { changes = ''; }
    }
    return htBody(C, { aw: aw, mvp: mvp, changes: changes, xi: xiH, stats: statsH, bins: bins, ev: ev });
  }

  // ── ft-rep-v1 (jacob 12-14 21:58–22:01 KST "경기끝나면 위에꺼를 추가해서 조합해서" + "너가 알아서 잘 생각해서"): at full time the same
  // one-page report opens once, with an FM-result-like head (대회 · 날짜, big score, 경기 MVP, goals under each side) over the same body
  // read for the whole match, and three result boxes at the bottom: 리그 순위 (league games only), 경기 정리, 🎯 슈팅. Read only.
  // The deep match report stays in 매치센터 (📰 button). FM's own data has no stadium, weather or managers, so the head shows none.
  // rep-ov-v1: FM gives no heat-map numbers (PC 12-12: heat x/y empty), so the full-time box shows where our men stood on average,
  // with and without the ball (FM's own post-match analysis); attack → right. Without that read the 🔋 체력 box stays.
  // the FM map read for this report (HT: d.vizHt, kept by app.js as Y.state.vizHt when a later read drops it; FT: d.vizFm); mod-viz loads on first need
  function vizD(C) {
    var d = C.d, sv = Y.state && Y.state.vizHt, has = !!(d && (d.vizHt || sv || (C.ft && d.vizFm)));   // rep-viz-v1: FT also takes the full-time break read
    if (!has) return null;
    if (!d.vizHt && sv) { var d2 = Object.create(d); d2.vizHt = sv; d = d2; }
    if (!Y.mods.viz && Y.loadMod && !H.vizAsk) { H.vizAsk = 1; Y.loadMod('viz', function () { try { var ov = document.getElementById('htOv'); if (ov) ov.__h = ''; if (H.open) draw(); } catch (e) { } }); }
    return d;
  }
  // cup-next-v1 (PC 228b: a cup win said nothing about going through): a one-off knockout tie only (not a group, not a 1st/2nd leg)
  function koOne(C) {   // '' | 'ko' | 'final' | 'thru' | 'out' (Fable: positive knockout evidence only; legs from FM's IsSecondLeg via d.next[].leg2 + cupAggOf)
    try { var m = C.m, d = C.d || {}, st = String((Y.mStage ? Y.mStage(d, m) : m.stage) || ''), s = st + ' ' + (m.comp || '');   /* the live StageName is often empty → the fixture list's stage */
      if (/group|조별|그룹|[A-L]\s*조|leg|차전|phase|페이즈|친선|friendl/i.test(s)) return '';
      var kocup = /FA\s*컵|FA\s*Cup|EFL\s*컵|EFL\s*Cup|리그\s*컵|League\s*Cup|카라바오|Carabao|코파\s*델\s*레이|Copa\s*del\s*Rey|DFB|포칼|Pokal|코파\s*이탈리아|Coppa\s*Italia|쿠프\s*드\s*프랑스|Coupe\s*de\s*France|KNVB|타사\s*드\s*포르투갈|Ta[çc]a\s*de\s*Portugal|스코티시\s*컵|Scottish\s*Cup/i.test(String(m.comp || ''));
      if (!/round|라운드|\d\s*강|결승|final|qualif|예선|play-?off|플레이오프/i.test(st) && !(kocup && !st)) return '';   // ko-cup-v1 (PC 228 R4: EFL 컵 loss said '순위는 그대로'): the stage is often empty at FT → a knockout-only domestic cup counts as a knockout by name (no trophies: they have groups)
      var day = String(m.date || d.gameDate || '').slice(0, 10), mine = m.mineHome != null ? !!m.mineHome : cleanName(m.home || '') === cleanName(d.club || ''), opp = cleanName(mine ? m.away : m.home);
      var legs = (d.next || []).filter(function (g) { return g && g.leg2 && cleanName(g.opp || '') === opp; });
      if (legs.some(function (g) { return String(g.date || '').slice(0, 10) === day; })) { var t = Y.cupAggOf ? Y.cupAggOf(d, m) : null; return t && t.cls === 'thru' ? 'thru' : t && t.cls === 'out' ? 'out' : ''; }
      if (legs.some(function (g) { return String(g.date || '').slice(0, 10) > day; })) return '';
      return /결승|final/i.test(st) && !/준결승|4강|8강|semi|quarter/i.test(st) ? 'final' : 'ko';
    } catch (e) { return ''; }
  }
  function seasonBox(C) {
    var sq = ((C.d && C.d.squad) || []).filter(function (p) { return p && p.name; }); if (!sq.length) return '';
    var id = mid(C.m), r0 = (C.d.recent || [])[0];
    if (!H.sb || H.sb.id !== id) H.sb = { id: id, sq: sq.map(function (p) { return { name: p.name, goals: p.goals, assists: p.assists, rating: p.rating, apps: p.apps }; }),
      rec: !!(r0 && C.m.date && String(r0.date || '').slice(0, 10) === String(C.m.date).slice(0, 10)) };   // Fable: the season base is frozen at the first FT draw; if FM had already counted today's match, nothing is added
    sq = H.sb.sq;
    var men = H.sb.rec ? [] : (C.mh ? C.m.hMen : C.m.aMen) || [], td = {}; men.forEach(function (p) { if (p && p.name) td[cleanName(p.name)] = { g: +p.goals || 0, a: +p.assists || 0 }; });
    var R = sq.map(function (p) { var k = cleanName(p.name), t = td[k] || { g: 0, a: 0 }; return { n: last(k), g: (+p.goals || 0) + t.g, a: (+p.assists || 0) + t.a, tg: t.g, ta: t.a, r: +p.rating || 0, ap: +p.apps || 0 }; });
    var mx = R.reduce(function (m, x) { return Math.max(m, x.ap); }, 0), minAp = Math.max(3, Math.ceil(mx / 3));
    var col = function (h, L, v, tv, fmt) { return '<div><h5>' + h + '</h5>' + (L.length ? L.map(function (x) { return '<div class="fti-sl"><span>' + esc(x.n) + '</span><b>' + fmt(x[v]) + '</b>' + (tv ? '<em>' + (x[tv] ? '+' + x[tv] : '') + '</em>' : '') + '</div>'; }).join('') : '<p class="ht-mu">아직 없어요</p>') + '</div>'; };
    var G = R.filter(function (x) { return x.g > 0; }).sort(function (a, b) { return b.g - a.g || b.a - a.a; }).slice(0, 5);
    var A = R.filter(function (x) { return x.a > 0; }).sort(function (a, b) { return b.a - a.a || b.g - a.g; }).slice(0, 5);
    var T = R.filter(function (x) { return x.r > 0 && x.ap >= minAp; }).sort(function (a, b) { return b.r - a.r; }).slice(0, 5);
    if (!G.length && !A.length && !T.length) return '';
    var id = function (v) { return v; }, r2 = function (v) { return v.toFixed(2); };
    return '<div class="ht-box hti-cnd fti-sb"><h4><i class="hi hi-medal"></i>시즌 TOP 5 <small>골 · 도움은 오늘 포함</small></h4><div class="fti-s3">' + col('⚽ 득점', G, 'g', 'tg', id) + col('🅰️ 도움', A, 'a', 'ta', id) + col('⭐ 시즌 평점', T, 'r', '', r2) + '</div></div>';
  }
  function avgBox(AV, inner) {
    var mp = function (L, cls) { return '<div class="hti-av ' + cls + '"><i class="h"></i><i class="c"></i>' + L.map(function (q) { return '<b style="left:' + (4 + q.x * 92).toFixed(1) + '%;top:' + (6 + q.y * 88).toFixed(1) + '%" title="' + esc(q.n) + '">' + esc(q.no) + '</b>'; }).join('') + '</div>'; };
    return (inner ? '<div class="hti-avb in"><h4><i class="hi hi-map"></i>평균 자리 <small>FM 경기 분석 · 공격 →</small></h4>' : '<div class="ht-box hti-cnd hti-avb"><h4><i class="hi hi-map"></i>평균 자리 <small>FM 경기 분석 · 공격 →</small></h4>') + '<div class="hti-av2"><figure>' + mp(AV.att, 'a') + '<figcaption>공 가졌을 때</figcaption></figure><figure>' + mp(AV.def, 'd') + '<figcaption>공 없을 때</figcaption></figure></div></div>';
  }
  function ftDate(v) { var m = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? m[1] + '. ' + (+m[2]) + '. ' + (+m[3]) + '.' : String(v || ''); }
  // ft-diff-v1 (jacob 12-15 01:22–01:26 KST '사실상 에펨 기본이랑 별차이없는거같은데' → '경기종료는 저렇게갈까', mock FT-추천): FM's result
  // screen already has the stats table, both sides' ratings, MVP and the scorers, so this keeps only what FM does not show: one verdict
  // line, our 90′ pass links + 체력 and 평균 자리, the xG race, 전반 vs 후반, 리그 순위 / 컵 결과, 시즌 TOP 3, 다음 경기 · 회복 (ft-big-v1: as 3 tiles + chips).
  // Freeze standings with this report. Later score ticks must not reopen it.
  function ftSnapshot(C) {
    var d = C.d, m = C.m, live = d.liveMatch || {};
    var key = function (v) { return String(v || '').replace(/\s+/g, '').toLowerCase(); };
    var date = function (v) { return String(v || '').slice(0, 10); };
    var comp = key(m.comp), day = date(m.date), div = key(live.division || d.division);
    var league = !!comp && comp === div, ongoing = false;
    var scores = (live.scores || []).filter(function (r) {
      if (!r || r.mine || !r.home || !r.away || !comp || !day || key(r.comp || r.competition) !== comp || date(r.date) !== day) return false;
      if (key(r.home) === key(m.home) && key(r.away) === key(m.away)) return false;
      if (r.live === true && r.done === false) ongoing = true;
      return true;
    });
    var place = null, cup = !league && /컵|cup|trophy|트로피|챔피언스리그|유로파|play-?off|플레이오프|shield|친선|friendly/i.test(comp);
    if (!cup && Y.ftPlace) {
      var view = Object.assign({}, d, { liveMatch: Object.assign({}, live, { scores: scores }) });
      try { place = Y.ftPlace(view, m, C.mh, C.us, C.ts); } catch (e) { place = null; }
    }
    if (place && !(+place.pos > 0)) place = null;
    return { place: place, league: league, label: ongoing ? '다른 경기 진행 중' : '현재 집계' };
  }

  function ftHtml(C, U, T, aw, xiH, xgH, sbH, avH, more) {
    var res = C.us > C.ts ? 'w' : C.us < C.ts ? 'l' : 'd', pk = null; try { if (res === 'd') pk = soFor(C); } catch (e) { pk = null; }
    if (pk && pk.w) res = pk.w === 'W' ? 'w' : 'l';
    var rw = pk && pk.w ? (pk.w === 'W' ? '승부차기 승' : '승부차기 패') : pk ? '무 · 승부차기' : res === 'w' ? '승' : res === 'l' ? '패' : '무';   // pso-rep-v1: a shoot-out whose winner is not read yet still says so
    var meta = [C.m.comp ? esc(cleanName(C.m.comp)) : '', C.m.date ? esc(ftDate(C.m.date)) : ''].filter(Boolean).join(' · ');
    var mcid = mid(C.m);
    var hd = '<div class="ht-hd fth ' + res + '"><div class="fth-t"><span class="ht-tag">경기 종료</span><b class="fth-r">' + rw + '</b>' + (meta ? '<small>' + meta + '</small>' : '') + '</div>'
      + '<div class="ht-sc">' + U + '<span class="n">' + (aw ? C.ts + ' : ' + C.us : C.us + ' : ' + C.ts) + '</span>' + T + '</div>'
      + '<button class="ht-x" data-ht="close" title="닫기">✕</button></div>';
    // ft-big-v1 (jacob 12-15 '보기편하게', card A): three big tiles on top (오늘 경기 · 리그 순위 · 다음 경기), the xG race with the halves in its title, then 시즌 TOP 3 | 평균 자리
    var snapshot = ftSnapshot(C), pl = snapshot.place;
    var tile = function (cls, lab, big, sub) { return '<div class="ht-box ftk-t' + (cls ? ' ' + cls : '') + '"><small>' + lab + '</small><b title="' + String(big).replace(/<[^>]*>/g, '').replace(/"/g, '') + '">' + big + '</b>' + (sub ? '<span>' + sub + '</span>' : '') + '</div>'; };
    // ① 오늘 경기: fair or not (xG) · the winner of a one-goal win
    var dx = C.ux != null && C.tx != null ? C.ux - C.tx : null;
    var vb = dx == null ? (res === 'w' ? '이겼어요' : res === 'l' ? '졌어요' : '비겼어요') : res === 'w' ? (dx >= -0.3 ? '이길 만했어요' : '운도 따랐어요') : res === 'l' ? (dx >= 0.3 ? '억울한 패배' : '내용도 밀렸어요') : Math.abs(dx) < 0.5 ? '비길 만했어요' : dx > 0 ? '이길 수 있었어요' : '비긴 게 다행';
    if (pk) vb = pk.w ? (pk.w === 'W' ? '승부차기 승리' : '승부차기 패배') : '승부차기';
    var vs = [];
    if (dx != null) vs.push('xG ' + C.ux.toFixed(2) + ' : ' + C.tx.toFixed(2));
    if (pk && pk.u != null) vs.push('승부차기 ' + pk.u + '-' + pk.t);
    try { if (res === 'w' && !pk && Math.abs(C.us - C.ts) === 1) { var gw = (C.L.ev || []).filter(function (e) { return e.k === 'goal' && !!e.home === C.mh && e.who; }).sort(function (a, b) { return a.t - b.t; }); var lg = gw[gw.length - 1]; if (lg) vs.push('결승골 ' + esc(last(cleanName(lg.who))) + ' ' + lg.t + '′'); } } catch (e) { }
    var t1H = tile(res === 'w' ? 'w' : res === 'l' ? 'l' : '', '오늘 경기', vb, vs.join(' · '));
    // ② 리그 순위 (league) or the cup line
    var t2H;
    if (pl) {
      var mv = pl.mv != null ? (pl.mv > 0 ? ' <em class="up">▲' + pl.mv + '</em>' : pl.mv < 0 ? ' <em class="dn">▼' + (-pl.mv) + '</em>' : ' <em class="mu">그대로</em>') : '';
      var rs = pl.rows || [], mi = -1; rs.forEach(function (r, i) { if (r.me) mi = i; });
      var me = mi >= 0 ? rs[mi] : null, up = mi > 0 ? rs[mi - 1] : null, dn = mi >= 0 && mi < rs.length - 1 ? rs[mi + 1] : null, gap = '';
      var jw = function (w) { try { return Y.jos(w, '과', '와'); } catch (e) { return w + '와'; } };
      if (me && up) gap = up.pos + '위 ' + jw(esc(up.team)) + ' ' + (up.pts === me.pts ? '승점 같음' : (up.pts - me.pts) + '점 차'); else if (me && dn) gap = dn.pos + '위 ' + (dn.pts === me.pts ? jw(esc(dn.team)) + ' 승점 같음' : esc(dn.team) + '보다 ' + (me.pts - dn.pts) + '점 앞');
      t2H = tile('', '리그 순위 · ' + snapshot.label, pl.pos + '위' + mv, [me ? '승점 ' + me.pts : '', gap].filter(Boolean).join(' · '));
    } else if (snapshot.league) {
      t2H = tile('', '리그 순위 · 현재 집계', '아직 없음', '순위 자료를 기다리고 있어요');
    } else {
      var ko = ''; try { ko = koOne(C); } catch (e) { ko = ''; }
      var kb = pk && pk.w ? (pk.w === 'W' ? '다음 라운드 진출' : '탈락') : ko === 'thru' ? '다음 라운드 진출' : ko === 'out' ? '탈락' : ko === 'final' ? (res === 'w' ? '🏆 우승' : res === 'l' ? '준우승' : '결승') : ko === 'ko' ? (res === 'w' ? '다음 라운드 진출' : res === 'l' ? '탈락' : '') : '';
      // cup-day-v1 (jacob 12-24, 유로파 결승 4-0: this tile only said '승'): what the stored cup results prove comes first
      try { var cr = Y.cup && Y.cup.result(C.d, C.m); kb = cr && { title: '🏆 우승', second: '준우승', up: '플레이오프 우승', thru: '다음 라운드 진출', out: '탈락' }[cr.kind] || kb; } catch (e) { }
      t2H = tile('', esc(cleanName(C.m.comp || '대회')), kb || rw, kb ? '' : pk && !pk.w ? '결과는 FM 결과 화면에서 봐요' : '대회 결과 기준');
    }
    // ③ 다음 경기 · 회복: the next opponent, then hurt / tired players
    var nx = null, dd = null; try {
      // nx-final-v2 (PC eedb2885 WHU 3-0 BIR: this tile said '다음 경기 웨스트햄'): skip the fixture this pop-up is about, whatever FM's list still holds
      var opN = String(C.oppName || '').toLowerCase(), mDay = String((C.m && C.m.date) || '').slice(0, 10);
      nx = (C.d.next || []).filter(function (g) { if (!g) return false; var o = cleanName(g.opp || g.away || g.home || '').toLowerCase(); var q = cleanName(opN).toLowerCase(); return !(q && o && (o === q || o.indexOf(q) >= 0 || q.indexOf(o) >= 0) && (!mDay || !g.date || String(g.date).slice(0, 10) <= mDay)); })[0] || null; if (nx && nx.date && C.d.gameDate && Y.daysBetween) dd = Y.daysBetween(C.d.gameDate, nx.date); } catch (e) { }
    var rc = [];
    C.on.filter(function (p) { return p.inj; }).slice(0, 2).forEach(function (p) { rc.push('✚ ' + esc(last(p.name)) + ' 부상'); });
    var tired = C.on.filter(function (p) { return p.cond != null && p.cond <= 62 && !p.red; }).sort(function (a, b) { return a.cond - b.cond; }).slice(0, 2);
    var rcN = {}; C.on.filter(function (p) { return p.inj; }).slice(0, 2).concat(tired).forEach(function (p) { rcN[p.name] = 1; }); rcN = Object.keys(rcN).length;
    if (tired.length) rc.push('🔋 쉬게: ' + tired.map(function (p) { return esc(last(p.name)) + ' ' + p.cond + '%'; }).join(' · '));
    var t3H = nx ? tile('', '다음 경기' + (dd != null && dd > 0 ? ' · D-' + dd : ''), esc(cleanName(nx.opp || nx.away || nx.home || '')) || '–', rc.join(' · ') || '🔋 다들 괜찮아요')
      : tile('', '회복', rc.length ? rcN + '명 챙기기' : '다들 괜찮아요', rc.join(' · '));
    // the halves go into the xG title as two chips
    var hc = '';
    try { var P2 = C.L.pts || [], a1 = P2[firstHalfEnd(P2)], a2 = P2[P2.length - 1];
      if (a1 && a2 && a2 !== a1 && (a2.t || 0) > 60) { var g2 = function (q, ours) { return +q[(C.mh === ours ? 'h' : 'a') + 'x'] || 0; }, u1 = g2(a1, true), t1 = g2(a1, false), u2 = (C.ux != null ? C.ux : g2(a2, true)) - u1, t2 = (C.tx != null ? C.tx : g2(a2, false)) - t1, df = (u2 - t2) - (u1 - t1);
        hc = '<span class="ftk-ch">전반 <b>' + u1.toFixed(1) + ' : ' + t1.toFixed(1) + '</b></span><span class="ftk-ch' + (df > 0.3 ? ' up' : df < -0.3 ? ' dn' : '') + '">후반 <b>' + u2.toFixed(1) + ' : ' + t2.toFixed(1) + '</b>' + (df > 0.3 ? ' ▲' : df < -0.3 ? ' ▼' : '') + '</span>'; } } catch (e) { hc = ''; }
    if (hc) xgH = xgH.replace('</h4>', hc + '</h4>');
    var bot = [sbH || '', avH || ''].filter(Boolean); more = more || [];   /* Fable c55: flow under the pitch (left column ended ~160 px early), 평점 TOP 3 beside the thin xG → 720p fits */
    var flowW = '';   /* 흐름: beside 시즌 TOP 3 when there is no 평균 자리; with it (Fable c55b: 776 px at 720p) the bars + scenes fold into the xG box, beside the chart (xg-side-v1) */
    if (more[0]) { if (bot.length < 2) bot.push(more[0]); else { var fin = more[0].replace(/^<div class="ht-box hti-fl">/, '').replace(/<\/div>$/, ''); void fin; xgH = xgH.replace(xgRace(C), xgRace(C, { bins: flowBins(C), ev: keyEvents(C) }));   /* xg-one-v1: 흐름 bars + card icons go UNDER the xG lines on one shared axis, not beside them */ } }   /* xg-side-v1 (jacob 12-17 '이화면 xg 가로줄이고 밑에있는걸 오른쪽으로'): the line chart narrower on the left, 흐름 bars + scenes on its right */
    if (more[1]) xgH = '<div class="ftk-x2">' + xgH + more[1] + '</div>';   /* 평점 TOP 3 beside the thin xG */
    return '<div class="ht-pop hti fti fti2">' + hd + '<div class="ht-scroll"><div class="fti2-m"><div class="fti2-l">' + xiH + '</div><div class="fti2-r"><div class="ftk">' + t1H + t2H + t3H + '</div>' + xgH
      + (bot.length ? '<div class="ftk-b' + (bot.length < 2 ? ' one' : '') + '">' + bot.join('') + '</div>' : '') + flowW + '</div></div></div>' + reportFoot(mcid) + '</div>';
  }

  // ── open / close / redraw ──
  var benchPick = null;
  function draw() {
    try { Y.toastStack().classList.toggle('ht-hide', !!H.open && !ovAck()); } catch (e) { }   // qa523b-v1: no notice over 보내기
    var d = Y.state && Y.state.data, m = d && d.liveMatch && d.liveMatch.match; if (!m || !H.open) return;
    css();
    var C = ctx(d, m); if (!H.ft) C.ft = false, C.N = 45;   /* ft-rep-v1: a half-time open never reads as full time */ var key = mid(m) + (H.pre ? '|pre' : ''); if (!H.plan || H.id !== key) { H.id = key; H.plan = { team: '', line: 0, per: {}, perLine: {}, rec: {}, why: {}, tw: {}, subs: [] };   /* ht-info-v1: nothing to plan, no talk/sub picks */ H.sent = null; }
    var ov = document.getElementById('htOv');
    if (!ov) { ov = document.createElement('div'); ov.id = 'htOv'; ov.className = 'ht-ov'; document.body.appendChild(ov); window.addEventListener('resize', htFitOpen); }
    var sc = ov.querySelector('.ht-scroll'), top = sc ? sc.scrollTop : 0;
    var hh = html(C), hk = hh + '|' + benchPick;
    ovPub(key, hh); ov.classList.toggle('ht-away', ovAck());   // rep-ov-v1: shown over FM by its own window; this copy stays hidden while that window answers
    if (ov.__h === hk) return; ov.__h = hk;   // qa522l-v1: same content = keep the DOM, so a click is never lost to a rebuild
    if (!H.ft && H.inId !== key) { H.inId = key; ov.classList.add('hta-in'); setTimeout(function () { ov.classList.remove('hta-in'); }, 1300); }   // ht-a-v1: the score, bars and faces come in once per match
    ov.innerHTML = hh; if (Y.ovtDress) Y.ovtDress(ov.querySelector('.ht-pop')); kmFit(ov); htPosApply(ov);   // qa523g-v1 · ht-drag-v1
    if (top) { var s2 = ov.querySelector('.ht-scroll'); if (s2) s2.scrollTop = top; }
    if (benchPick) { var b = ov.querySelector('[data-ht-bench="' + cssEsc(benchPick) + '"]'); if (b) b.classList.add('pick'); ov.classList.add('picking'); }
  }
  /* ht-drag-v1 (jacob 12-18 '이 화면도 옮길수있게하고 좀더 밑으로 내려줘 다른팝업들뜨는곳으루'): the HT/FT report opens centred like the other
     popups and can be dragged by its header; the offset is remembered per popup (yagobi.htpos.<id>) and kept on screen. */
  function htPosKey(ov) { return 'yagobi.htpos.' + (ov && ov.id || 'htOv'); }
  function htPosGet(ov) { try { var p = JSON.parse(localStorage.getItem(htPosKey(ov)) || 'null'); if (p && isFinite(p.x) && isFinite(p.y)) return p; } catch (e) { } return { x: 0, y: 0 }; }
  function htPosClamp(ov, pop, p) { var r = pop.getBoundingClientRect(), z = r.width / pop.offsetWidth || 1, x = Math.max(0, (innerWidth - r.width) / 2), y = Math.max(0, (innerHeight - r.height) / 2);
    return { x: Math.round(Math.max(-x, Math.min(x, p.x))), y: Math.round(Math.max(-y, Math.min(y, p.y))), z: z }; }
  function htPosSet(pop, p) { pop.__dx = p.x; pop.__dy = p.y; pop.style.transform = p.x || p.y ? 'translate(' + p.x / p.z + 'px,' + p.y / p.z + 'px)' : ''; }
  function htFitOpen() {
    var ov = document.getElementById('htOv'), pop = ov && ov.querySelector('.ht-pop');
    if (pop && (pop.__dx || pop.__dy)) htPosSet(pop, htPosClamp(ov, pop, { x: pop.__dx, y: pop.__dy }));
  }
  function htPosApply(ov) { var pop = ov && ov.querySelector('.ht-pop'); if (!pop) return; var p = htPosGet(ov); if (p.x || p.y) { pop.__dx = pop.__dy = 0; htPosSet(pop, htPosClamp(ov, pop, p)); } }
  document.addEventListener('pointerdown', function (e) {
    if (!e.isPrimary || e.button !== 0 || !e.target.closest) return; var hd = e.target.closest('.ht-ov .ht-hd'); if (!hd || e.target.closest('button,a,input,select,[data-ht-x],.ht-x')) return;
    var ov = hd.closest('.ht-ov'), pop = hd.closest('.ht-pop'); if (!ov || !pop) return; e.preventDefault(); if (hd.setPointerCapture) hd.setPointerCapture(e.pointerId);
    var sx = e.clientX, sy = e.clientY, ox = pop.__dx || 0, oy = pop.__dy || 0, last = { x: ox, y: oy };
    function mv(ev) { if ((ev.buttons & 1) === 0) { up(); return; } last = htPosClamp(ov, pop, { x: ox + ev.clientX - sx, y: oy + ev.clientY - sy }); htPosSet(pop, last); }
    function up() { removeEventListener('pointermove', mv, true); removeEventListener('pointerup', up, true); removeEventListener('pointercancel', up, true); try { localStorage.setItem(htPosKey(ov), JSON.stringify(last)); } catch (er) { } }
    addEventListener('pointermove', mv, true); addEventListener('pointerup', up, true); addEventListener('pointercancel', up, true);
  }, true);
  document.addEventListener('dblclick', function (e) { var hd = e.target.closest && e.target.closest('.ht-ov .ht-hd'); if (!hd) return; var ov = hd.closest('.ht-ov'), pop = hd.closest('.ht-pop'); if (!pop) return; htPosSet(pop, { x: 0, y: 0 }); try { localStorage.removeItem(htPosKey(ov)); } catch (er) { } }, true);
  // qa523g-v1: one read pass, one write pass — keep each label inside the timeline, hide one that would touch the previous
  function kmFit(ov) {
    try { [].forEach.call(ov.querySelectorAll('.ht-tl'), function (tl) {
      var T = tl.getBoundingClientRect(); if (!T.width) return;
      var lbs = [].slice.call(tl.querySelectorAll('.ht-ev .lb')), R = lbs.map(function (l) { return l.getBoundingClientRect(); }), end = [-1e9, -1e9];
      lbs.forEach(function (l, i) { var a = R[i].left, w = R[i].width, sh = 0, k = l.classList.contains('r1') ? 1 : 0;   // tl-rows-v1: each label row keeps its own edge
        if (a < T.left) sh = T.left - a; else if (a + w > T.right) sh = T.right - (a + w);
        a += sh; if (a < end[k] + 6) { l.style.display = 'none'; return; }
        if (sh) l.style.transform = 'translateX(' + Math.round(sh / (T.width / (tl.offsetWidth || T.width) || 1)) + 'px)'; end[k] = a + w; });   // xg-side-v1: the shift is measured in screen px, the popup may be zoomed (2560)
    }); } catch (e) { }
  }
  function cssEsc(s) { return String(s).replace(/["\\]/g, '\\$&'); }
  function open(mode) { var pre = false; if (pre !== H.pre) { H.pre = pre; H.plan = null; } H.ft = false; H.open = true; draw(); }
  // ft-rep-v1: once per match at full time (mod-steady calls it), only for a match seen live in this session; 설정 › 경기 중 can turn it off
  function ftOn() { try { return localStorage.getItem('yagobi.pop.ftpop') !== 'off'; } catch (e) { return true; } }
  // ft-one-pop-v1 (12-22: two full-time windows in a row): while the 경기 결과 window ('결과 발표') is on, it is the one that opens by
  //   itself and this report opens from its 📊 button; with that window switched off this report opens by itself as before
  function ftOnePop() { try { return localStorage.getItem('yagobi.pop.match') !== 'off' && !(Y.state && (Y.state.isOverlay || Y.state.isMini)) && !/[?&](overlay|mini)=1/.test(location.search); } catch (e) { return false; } }
  function ftOpen(force) { var d = Y.state && Y.state.data, m = d && d.liveMatch && d.liveMatch.match; if (!m || !isFT(m)) return false; var id = mid(m), late = force === 'late'; if (late) force = false; if (!force && ((H.ftAuto[id] && !late) || !ftOn())) return false;
    // ft-one-pop-v2: no gap after the whistle. The quick 결과 발표 card comes 3 s after it; when none came by 8 s (a cup draw, a match cut short) this report opens as before
    if (!force && !late && ftOnePop()) { H.ftAuto[id] = 1; if (!H.ftWaitT) H.ftWaitT = setTimeout(function () { H.ftWaitT = 0; try { if (!(Y.ftQuickOn && Y.ftQuickOn()) && !H.open) ftOpen('late'); } catch (e) { } }, 8000); return false; }
    H.ftAuto[id] = 1; H.ft = true; H.ftId = id; H.ftAt = Date.now(); H.ftLive = !!m.live;   /* FM's post-match map read comes a few seconds after the whistle: redraw for 90 s */ H.pre = false; H.open = true; try { draw(); } catch (e) { close(); return false; } return true; }
  // ── rep-ov-v1 (jacob 12-14 22:22 KST "ㅇㅇ 그렇게해줘" · 22:35 "둘다조아"): the report shows OVER FM in a window of its own (Yagobi.exe
  // 'htrep:on', page '?overlay=1&rep=1'), not in two places: this page writes the drawn report to localStorage, the window draws it and
  // says it is there ('yagobi.htrep.ack'); while it answers, this copy is hidden. An older Yagobi.exe never answers → the popup here, as before.
  var OVP = { h: '', at: 0, host: 0, css: 0 };
  function ovOn() { try { return !!(window.chrome && window.chrome.webview) && !!(Y.labOn && Y.labOn('repov')); } catch (e) { return false; } }   // yagobi-only-v1 (jacob 12-15 01:29 KST '그냥 야고비에만 나오게' · 01:30 '하려했다가 뺀거는 우선 다 실험실로'): Yagobi window only; the over-FM copy is a 실험실 toggle (default off)
  function ovAck() { try { return ovOn() && Date.now() - (+localStorage.getItem('yagobi.htrep.ack') || 0) < 5000; } catch (e) { return false; } }
  function ovPlace() { try { var p = JSON.parse(localStorage.getItem('yagobi.ovrep') || 'null'); if (p && p.fx >= 0 && p.fx <= 1 && p.fy >= 0 && p.fy <= 1) return 'free:' + (+p.fx).toFixed(4) + ':' + (+p.fy).toFixed(4); } catch (e) { } return 'ctr'; }
  function ovPub(key, hh) {
    if (!ovOn()) { if (OVP.h) { OVP.h = ''; OVP.host = 0; try { localStorage.removeItem('yagobi.htrep'); localStorage.removeItem('yagobi.htrep.at'); } catch (e) { } hostMsg('htrep:off'); } return; }   // S-3 / yagobi-only-v1: 실험실 'repov' off → the window goes now, this copy shows
    var now = Date.now();
    try {
      if (!OVP.css) { var cs = document.getElementById('htCss'); if (cs) { localStorage.setItem('yagobi.htrep.css', cs.textContent); OVP.css = 1; } }
      if (hh != null && hh !== OVP.h) { OVP.h = hh; localStorage.setItem('yagobi.htrep', JSON.stringify({ id: key, mode: H.ft ? 'ft' : 'ht', html: hh })); }
      if (now - OVP.at > 2000) { OVP.at = now; localStorage.setItem('yagobi.htrep.at', String(now)); }
      if (now - OVP.host > 15000) { OVP.host = now; hostMsg('htrep:on:' + ovPlace()); }
    } catch (e) { }
  }
  function ovOff() { OVP.h = ''; OVP.host = 0; try { localStorage.removeItem('yagobi.htrep'); localStorage.removeItem('yagobi.htrep.at'); } catch (e) { } hostMsg('htrep:off'); }
  window.addEventListener('storage', function (e) { try { if (e.key === 'yagobi.htrep.close' && H.open && e.newValue && e.newValue.split('|').slice(0, -1).join('|') === H.id) close(); if (e.key === 'yagobi.htrep.ack') { var ov = document.getElementById('htOv'); if (ov) ov.classList.toggle('ht-away', ovAck()); } } catch (er) { } });
  function close() { window.removeEventListener('resize', htFitOpen); var was = H.open; H.open = false; H.ft = false; if (was) ovOff(); benchPick = null; try { Y.toastStack().classList.remove('ht-hide'); } catch (e) { } /* qa523b-v1 */ var ov = document.getElementById('htOv'); if (ov) ov.remove(); }

  // Called on every data tick (from the 교체 bar and our own timer).
  // Before kickoff: the match is loaded (lineups there) but the clock has not started, across two fresh reads.
  var PK = { id: null, t: null, upd: null, n: 0 };
  function preClock(m) { var t = String(m && m.time || '').trim(); return !!(m && m.live && !m.done) && (t === '' || /^0(:00)?'?$/.test(t)); }
  function isPre(m) {
    if (!m || !m.live || m.done) return false;
    var t = String(m.time || '').trim(), id = mid(m), upd = null;
    try { var lmU = Y.state.data.liveMatch; upd = (lmU && lmU.updated) || null; } catch (e) { }
    if (PK.id !== id || PK.t !== t) { PK = { id: id, t: t, upd: upd, n: 0 }; }
    else if (upd !== PK.upd) { PK.n++; PK.upd = upd; }
    var zero = t === '' || /^0(:00)?'?$/.test(t);
    if (!zero || minute(m) > 0) return false;
    if (!((m.hMen || []).length && (m.aMen || []).length)) return false;
    return PK.n >= 2;
  }
  // pso-rep-v1 (PC 228: a cup tie lost on pens showed '무 0-0'): on FM's result screen the score text and incidents may no longer say
  // the shoot-out, so what the scoreboard said WHILE it ran (psoOf: '(1-2)' in the score text, or the kicks counted) is kept per match.
  var SO = { id: null, seen: false, u: null, t: null };
  function soNote(d, m) {
    if (!m || !m.live || !Y.psoOf) return; var id = mid(m); if (SO.id !== id) SO = { id: id, seen: false, u: null, t: null };
    var pk = Y.psoOf(d, m); if (!pk) return; SO.seen = true; if (pk.u != null && pk.t != null && pk.u !== pk.t) { SO.u = pk.u; SO.t = pk.t; }
  }
  function soFor(C) {
    var pk = null; try { pk = Y.psoOf ? Y.psoOf(C.d, C.m) : null; } catch (e) { pk = null; }
    if (pk && pk.w) return pk;
    if (SO.id === mid(C.m) && (SO.seen || pk)) { if (SO.u != null) return { w: SO.u > SO.t ? 'W' : 'L', u: SO.u, t: SO.t, txt: '승부차기 ' + SO.u + '-' + SO.t + ' ' + (SO.u > SO.t ? '승' : '패') }; return pk || { w: null, u: null, t: null, txt: '승부차기' }; }
    return pk;
  }
  function tick() {
    // ht-info-v4 (jacob 12-14 21:46 KST "디폴트를 키는걸로"): the half-time report is for everyone (설정 › 경기 중 to turn it off); the 위기 대응 card stays a lab feature
    // ht-gone-v1 (PC 227 ⚠): FM closed or the match left → the report goes too (an open HT report needs a live match and an answering FM)
    var fmGone = !!(Y.state && (Y.state.fails || 0) >= 3) || document.body.classList.contains('fm-off');
    var d = Y.state && Y.state.data, m = d && d.liveMatch && d.liveMatch.match;
    try { soNote(d, m); } catch (e) { }
    if (H.open && !H.ft && (!m || !m.live || m.done || fmGone)) close();
    if (H.ft && H.open && (!m || H.ftId !== mid(m))) close();
    else if (H.ft && H.open && !isFT(m)) { delete H.ftAuto[mid(m)]; close(); }
    else if (H.ft && H.open && H.ftLive && !m.live) close();   // rep-ov-v1: FM moved on from the result screen (the live block is gone)   // Fable ft #1: a stale 'done' (or FT before extra time) gives the real end its report   // ft-rep-v1: the full-time report goes with its match
    if (!m) return;
    var id = mid(m), pre = isPre(m), lab = !(Y.labOn && !Y.labOn());
    if (lab) { try { crTick(d, m); } catch (e) { } } else if (CR.open) crClose();
    // ht-info-v1: the pre-match team-talk window is gone (it only existed to send a talk to FM)
    if (H.pre && !preClock(m)) { if (H.open) close(); H.pre = false; H.plan = null; }
    if (H.pre) { packsToShop(); return; }
    var ht = isHT(m);
    if (ht && !H.auto[id] && !SECOND[id] && autoOn()) { H.auto[id] = 1; open(); }
    if (ht) { try { var b0 = {}; ((mineHomeOf(d, m) ? m.hMen : m.aMen) || []).forEach(function (p) { if (p && p.body) b0[cleanName(p.name)] = p.body; }); if (Object.keys(b0).length) H.bodyHT = { id: id, b: b0 }; } catch (e) { } }
    if (!ht && H.open && !H.ft && (SECOND[id] || H.id !== id || minute(m) > 50)) close();
    if (lab) { try { kTick(d, m, ht); } catch (e) { } }   // ht-info-v5: 상대 후반 변화 card stays a lab feature
    packsToShop();
    followUp(d, m);
  }
  function autoOn() { try { return localStorage.getItem('yagobi.ht.auto') !== 'off' && localStorage.getItem('yagobi.pop.htpop') !== 'off'; } catch (e) { return true; } }
  // After the restart: the real reactions (body language that changed) and the final score go into the log.
  function followUp(d, m) {
    var l = logGet(d), e = l.filter(function (x) { return x.id === mid(m); })[0]; if (!e) return;
    var mh = mineHomeOf(d, m), us = +(mh ? m.hs : m['as']) || 0, ts = +(mh ? m['as'] : m.hs) || 0, mn = minute(m), ch = false;
    if (!e.ft || e.ft[0] !== us || e.ft[1] !== ts) { e.ft = [us, ts]; ch = true; }
    if (mn >= 46 && mn <= 60 && H.bodyHT && H.bodyHT.id === e.id) {
      ((mh ? m.hMen : m.aMen) || []).forEach(function (p) { var n = cleanName(p.name); if (p.body && e.per && e.per[n] !== undefined && (!e.react || e.react[n] !== p.body)) { e.react = e.react || {}; e.react[n] = p.body; ch = true; } });
    }
    // Milestones: how the talk landed (once, by minute 60) and how the half-time plan ended (once, at full time).
    if (mn >= 58 && e.react && !e.evTalk) {
      var g = 0, bd = 0; Object.keys(e.react).forEach(function (n) { var k2 = bodyKind(e.react[n]); if (k2 === 'good') g++; else if (k2 === 'bad') bd++; });
      e.evTalk = 1; ch = true; mgrEvent({ kind: 'talk', match: e.id, tone: e.tone, up: g, down: bd, good: g >= 6 && bd <= 1, txt: g >= 6 && bd <= 1 ? '하프타임 팀 토크 적중 · 선수 ' + g + '명 사기 상승' : bd >= 3 ? '하프타임 팀 토크 역효과 · ' + bd + '명 불만' : '' });
    }
    if ((m.done || mn >= 90) && !e.evEnd && e.ft) {
      var x0 = e.ht[0] - e.ht[1], x1 = e.ft[0] - e.ft[1];
      if (m.done) { e.evEnd = 1; ch = true; mgrEvent({ kind: 'halftime', match: e.id, tone: e.tone, ht: e.ht, ft: e.ft, comeback: x0 < 0 && x1 > 0, equaliser: x0 < 0 && x1 === 0, held: x0 > 0 && x1 > 0, big: x0 <= -2 && x1 > 0, good: x1 > x0 || (x0 > 0 && x1 > 0), txt: x0 < 0 && x1 > 0 ? (x0 <= -2 ? '하프타임 뒤 대역전승 ' : '하프타임 뒤 역전승 ') + e.ht.join(':') + ' → ' + e.ft.join(':') : x0 < 0 && x1 === 0 ? '하프타임 뒤 동점 ' + e.ft.join(':') : x0 === 0 && x1 > 0 ? '하프타임 뒤 결승골 ' + e.ft.join(':') : '' }); }
    }
    if (ch) logPut(d, l);
  }

  // ── K: what the other side changed at half-time (subs, shape), told once the second half starts ──
  var LINE = { GK: 0, SW: 1, CB: 1, LB: 1, RB: 1, LWB: 1, RWB: 1, CDM: 2, CM: 3, LM: 3, RM: 3, CAM: 4, LW: 4, RW: 4, ST: 5 };
  function oppOn(d, m) {
    var mh = mineHomeOf(d, m), men = ((mh ? m.aMen : m.hMen) || []).filter(function (p) { return p && p.name; }).map(function (p) { var q = {}; for (var k in p) q[k] = p[k]; return q; });
    try { if (Y.mcMarkMt) Y.mcMarkMt(men); } catch (e) { }
    return men.filter(function (p) { return !(p.off != null && !isNaN(p.off)) && !p.red && p._mtOff !== true && !p.gone; }).slice(0, 11).map(function (p) { var pos = ''; try { pos = Y.mcBitPos(p) || ''; } catch (e) { } return { name: cleanName(p.name), pos: pos }; });
  }
  function shape(on) {
    var n = [0, 0, 0, 0, 0, 0], known = 0; on.forEach(function (p) { var g = LINE[p.pos]; if (g != null) { n[g]++; known++; } });
    if (known < 10) return '';
    return n.slice(1).filter(function (x) { return x > 0; }).join('-');
  }
  function strikers(on) { return on.filter(function (p) { return p.pos === 'ST'; }).length; }
  function kTick(d, m, ht) {
    var id = mid(m), mn = minute(m);
    if (ht) { var on = oppOn(d, m); if (on.length >= 10) H.opp = { id: id, on: on, form: shape(on), st: strikers(on) }; return; }
    if (!H.opp || H.opp.id !== id || (H.k && H.k.id === id) || mn < 46 || mn > 60) return;
    var now = oppOn(d, m); if (now.length < 10) return;
    var was = {}, is = {}; H.opp.on.forEach(function (p) { was[p.name] = p; }); now.forEach(function (p) { is[p.name] = p; });
    var outs = H.opp.on.filter(function (p) { return !is[p.name]; }), ins = now.filter(function (p) { return !was[p.name]; });
    var f1 = shape(now), f0 = H.opp.form, st0 = H.opp.st, st1 = strikers(now), C = ctx(d, m), s = sit(C);
    var adv = '';
    if (f0 && f1 && st1 > st0) adv = '공격수가 ' + st1 + '명이 됐어요. 센터백이 1:1로 맞서게 되니 수비형 미드 한 명을 내리거나 잠그기를 고려해요.';
    else if (f0 && f1 && st1 < st0) adv = '상대가 공격수를 줄였어요. 내려앉을 가능성이 높으니 폭을 넓히고 인내심 있게 가요.';
    else if (ins.some(function (p) { return p.pos === 'ST' || p.pos === 'CAM' || p.pos === 'LW' || p.pos === 'RW'; })) adv = '공격 자원을 넣었어요. ' + (s === 'lead' ? '리드 중이니 수비 라인을 지켜요.' : '역습 기회가 생길 수 있어요.');
    else if (ins.length && ins.every(function (p) { return p.pos; }) && outs.every(function (p) { return p.pos; }) && ins.map(function (p) { return p.pos; }).sort().join() === outs.map(function (p) { return p.pos; }).sort().join()) adv = '같은 자리 교체예요. 큰 변화는 아니에요.';
    else if (ins.length) adv = '들어온 선수를 지켜봐요. 체력이 넘치는 선수라 처음 10분이 중요해요.';
    H.k = { id: id, outs: outs, ins: ins, f0: f0, f1: f1 !== f0 ? f1 : '', adv: adv, opp: C.oppName, at: Date.now(), seen: false };
    if (outs.length || ins.length || H.k.f1) {
      try { Y.toast('🔍', (C.oppName || '상대') + ' 후반 변화', (ins.length ? '교체 ' + ins.length + '명' : '') + (H.k.f1 ? (ins.length ? ' · ' : '') + '포메이션 ' + f0 + ' → ' + f1 : ''), 'game'); } catch (e) { }
      try { Y.liveSlot('htk', kSlot, 'stats'); } catch (e) { }
    }
  }
  function kSlot(d, m) {
    var K = H.k; if (!K || K.id !== mid(m) || K.gone || minute(m) > 65) return '';
    if (!K.outs.length && !K.ins.length && !K.f1) return '';
    var pairs = [], n = Math.max(K.outs.length, K.ins.length);
    for (var i = 0; i < n; i++) pairs.push((K.outs[i] ? '<b class="r">↓ ' + esc(last(K.outs[i].name)) + '</b>' : '') + (K.outs[i] && K.ins[i] ? ' → ' : '') + (K.ins[i] ? '<b class="g">↑ ' + esc(last(K.ins[i].name)) + '</b>' + (K.ins[i].pos ? ' <small>' + esc(fmtPos642(K.ins[i].pos)) + '</small>' : '') : ''));
    css();
    return '<div class="ht-k"><div class="ht-kh">⚠️ <b>' + esc(K.opp || '상대') + '가 후반에 바꿨어요</b><button class="ht-kx" data-htk="x" title="닫기">✕</button></div>'
      + (pairs.length ? '<div class="ht-kr">🔁 교체 ' + n + '명 · ' + pairs.join(', ') + '</div>' : '')
      + (K.f1 ? '<div class="ht-kr">🧩 포메이션 <b>' + esc(K.f0) + ' → ' + esc(K.f1) + '</b></div>' : '')
      + (K.adv ? '<div class="ht-kr ht-kadv">🧢 <b>' + esc(window.YG.coachName ? window.YG.coachName() : '비서') + '</b> ' + esc(K.adv) + '</div>' : '') + '</div>';
  }

  // ── FM 전술 조정 (tactical tweaks): FM's own toggle, sent by the mod (/api/match/tweak) ──
  var TWEAKS = [
    ['LockItDown', '🔒 잠그기 (수비형)'], ['TakeABreather', '😮‍💨 숨 좀 돌려라'], ['PlayWithMorePatience', '🐢 더 인내심 있게'], ['PlayWithMoreUrgency', '⚡ 더 급하게'],
    ['ThrowTheKitchenSink', '🚀 총공세'], ['MakeSomethingHappen', '✨ 뭔가 만들어 봐'], ['ExploitTheWidth', '↔️ 폭을 활용해'], ['GoNarrower', '↕️ 좁게 가'],
    ['PressAggressively', '🔥 강하게 압박'], ['PressLessAggressively', '🧊 압박을 줄여'], ['GoLong', '🎯 길게 차'], ['PlayOutTheBack', '🧱 뒤에서부터 빌드업'],
    ['KeepItSimple', '📏 단순하게'], ['ExpressYourself', '🎨 자유롭게'], ['GetPhysical', '💪 몸으로 부딪쳐'], ['Disrupt', '🪤 흐름 끊기'],
    ['StickToThePlan', '📋 계획대로'], ['SwapWings', '🔁 윙 위치 바꾸기'], ['GkUpForSetPieces', '🧤 세트피스에 GK 올리기 ⚠']
  ];
  var TW_OF = { lock: 'LockItDown', breath: 'TakeABreather', patience: 'PlayWithMorePatience', urgency: 'PlayWithMoreUrgency', width: 'ExploitTheWidth', press: 'PressAggressively', sink: 'ThrowTheKitchenSink', something: 'MakeSomethingHappen' };
  var twOn = {};
  // lock-soft-v1 (PC 12-05 카디프: FM's own 'Lock it down' drops the mindset to 극단적 수비형, a 1-0 lead from 50' sat deep and conceded at 68';
  // tests: locking that hard costs about 0.2 points a game): Yagobi's 잠그기 is one step, FM's 마인드셋 to 수비형 (the same channel the 전술판 uses).
  // Taking it off puts back the mindset last sent from Yagobi, else 균형.
  var LOCK_M = 2;
  function mentPrev() { try { var v = localStorage.getItem('yagobi.lock.prev') || localStorage.getItem('yagobi.board.ment'); v = v == null ? 4 : +v; return v >= 1 && v <= 7 && v !== LOCK_M ? v : 4; } catch (e) { return 4; } }
  function lockReq(off) { var mv = off ? mentPrev() : LOCK_M; try { if (!off) localStorage.setItem('yagobi.lock.prev', String(mentPrev())); localStorage.setItem('yagobi.board.ment', String(mv)); } catch (e) { } return { tweak: 'mentality:' + mv }; }
  function twReq(k) { if (k.indexOf('ease:') === 0) return { tweak: 'EaseOff', player: k.slice(5) }; if (k === 'lock') return lockReq(false); return TW_OF[k] ? { tweak: TW_OF[k] } : null; }
  function tweakSend(reqs, done) {
    if (!reqs.length) { done(true, ''); return; }
    fetch('/api/match/tweak', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tweaks: reqs }) })
      .then(function (r) { if (r.status === 404) throw new Error('old'); return r.json(); })
      .then(function (j) { if (!j || !j.ok) throw new Error(j && j.error || 'bad'); var n = 0; (function poll() { setTimeout(function () { fetch('/api/match/tweak').then(function (r) { return r.json(); }).then(function (s2) { if (s2.state === 'queued' && n++ < 20) { poll(); return; } done(s2.state === 'sent', s2.state === 'sent' ? '🎛️ 전술 조정 ' + s2.ok + '개를 FM에 적용했어요' : '전술 조정을 못 넣었어요: ' + ((s2.lines || []).slice(-1)[0] || s2.state)); }).catch(function () { done(false, '전술 조정 결과를 못 읽었어요'); }); }, 400); })(); })
      .catch(function (e) { done(false, String(e && e.message) === 'old' ? '전술 조정은 야고비 모드 업데이트(FM을 끈 뒤 설치) 뒤에 돼요' : '전술 조정을 보내지 못했어요: ' + (e && e.message || e)); });
  }
  // In-match card on the live screen: every FM team tweak, one tap = on/off in FM.
  var TWS = { id: null, on: {}, msg: '', busy: false };
  function twSlot(d, m) {
    if (!m || !m.live || m.done || H.open || /^FullTime$/i.test(String(m.period || ''))) return ''; // ft-hide-v1
    if (TWS.id !== mid(m)) TWS = { id: mid(m), on: {}, msg: '', busy: false };
    css();
    return '<div class="ht-tws"><div class="ht-kh">🎛️ <b>전술 조정</b>' + '<i class="yg-lab" title="실험 기능 · 아직 다듬는 중이에요 (설정 → 🧪 실험 기능)">🧪 실험</i>' + ' <small>누르면 FM에 바로 켜고 꺼요</small>' + (TWS.busy ? ' <small>⏳</small>' : '') + '</div><div class="ht-tones">'
      + TWEAKS.map(function (t) { return '<button class="ht-tone' + (TWS.on[t[0]] ? ' on' : '') + '" data-twk="' + t[0] + '"' + (t[0] === 'GkUpForSetPieces' ? ' title="골키퍼가 올라간 사이 실점이 늘어요 (FM 엔진 실험: 경기당 약 +0.2골) · 꼭 한 골이 필요한 마지막 몇 분만"' : '') + '>' + t[1] + '</button>'; }).join('') + '</div>'
      + (TWS.on.GkUpForSetPieces ? '<p class="ht-mu" style="margin:6px 0 0">⚠ GK 올리기는 실점이 늘어요 (FM 엔진 실험: 경기당 약 +0.2골) · 마지막 몇 분만</p>' : '')
      + (TWS.msg ? '<p class="ht-mu" style="margin:6px 0 0">' + esc(TWS.msg) + '</p>' : '') + '</div>';
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-twk]'); if (!b || TWS.busy) return;
    var id = b.getAttribute('data-twk'), off = !!TWS.on[id];
    TWS.busy = true; TWS.msg = ''; try { Y.liveSlot('htw', twSlot, 'stats'); } catch (er) { }
    tweakSend([id === 'LockItDown' ? lockReq(off) : { tweak: id, off: off }], function (ok, msg) { /* lock-soft-v1 */ TWS.busy = false; if (ok) { if (off) delete TWS.on[id]; else TWS.on[id] = 1; } TWS.msg = ok ? (off ? '꺼졌어요 · ' : '켜졌어요 · ') + (TWEAKS.filter(function (t) { return t[0] === id; })[0] || ['', id])[1] : msg; try { Y.liveSlot('htw', twSlot, 'stats'); } catch (er) { } });
  });
  // fm-ctl-off-v1 (jacob 12-14 "야고비에서 에펨 조종하는 기능들은 없애"): hidden, code kept so it can come back
  // try { Y.liveSlot('htw', twSlot, 'stats'); } catch (e) { }

  function send() {
    var d = Y.state.data, m = d.liveMatch.match, C = ctx(d, m), P = H.plan;
    if (H.pre) {
      var t0 = tone(P.team), l0 = teamLines(C, P)[P.line] || '';
      H.sent = '<p><b>킥오프 전에 FM 팀 대화에서 이것만 눌러 주세요</b> (자동 적용은 준비 중이에요)' + (Y.fmFront ? ' <button class="ht-btn" data-ht="fm">🎮 FM으로 가기</button>' : '') + '</p><ul><li>🗣️ 팀 전체 → <b>' + t0[1] + ' ' + t0[2] + '</b> · "' + esc(l0) + '"</li>'
        + C.on.filter(function (p) { return P.per[p.name]; }).map(function (p) { var x = tone(P.per[p.name]); return '<li>👤 ' + esc(last(p.name)) + ' → <b>' + x[1] + ' ' + x[2] + '</b> · ' + esc(oneLine(P, P.per[p.name], P.perLine[p.name])) + '</li>'; }).join('') + '</ul>';
      try { mgrEvent({ kind: 'pretalk', tone: P.team, line: l0 }); } catch (e) { }
      draw(); return;
    }
    var per = {}; C.on.forEach(function (p) { per[p.name] = P.per[p.name] || null; });
    var l = logGet(d).filter(function (x) { return x.id !== mid(m); });
    l.push({ id: mid(m), date: m.date, opp: C.oppName, sit: sit(C), ht: [C.us, C.ts], tone: P.team, man: P.manner, line: teamLines(C, P)[P.line] || '', per: per, ft: null });
    logPut(d, l);
    var tw = tweaks(C).filter(function (t) { return P.tw[t[0]]; });
    var t = tone(P.team), line = teamLines(C, P)[P.line] || '', mn = MANNERS.filter(function (x) { return x[0] === P.manner; })[0];
    var todo = '<li>🗣️ 팀 토크 → <b>' + t[1] + ' ' + t[2] + '</b>' + (mn ? ' · 말투 <b>' + mn[1] + '</b>' : '') + ' · "' + esc(line) + '"</li>'
      + C.on.filter(function (p) { return P.per[p.name]; }).map(function (p) { var x = tone(P.per[p.name]); return '<li>👤 ' + esc(last(p.name)) + ' → <b>' + x[1] + ' ' + x[2] + '</b> · ' + esc(oneLine(P, P.per[p.name], P.perLine[p.name])) + '</li>'; }).join('')
      ;
    var twTodo = tw.map(function (x) { return '<li>🎛️ ' + esc(x[1]) + '</li>'; }).join('');
    var subsDone = function (ok, msg) {
      H.sending = true; draw();
      var reqs = tw.map(function (x) { return twReq(x[0]); }).filter(Boolean);
      tweakSend(reqs, function (tok, tmsg) {
        H.sending = false;
        H.sent = (P.subs.length ? '<p class="' + (ok ? 'ok' : 'bad') + '">' + esc(msg) + '</p>' : '') + (reqs.length ? '<p class="' + (tok ? 'ok' : 'bad') + '">' + esc(tmsg) + '</p>' : '')
          + '<p><b>FM에서 이것만 눌러 주세요</b> (팀 토크 자동 적용은 준비 중이에요)' + (Y.fmFront ? ' <button class="ht-btn" data-ht="fm">🎮 FM으로 가기</button>' : '') + '</p><ul>' + todo + (tok ? '' : twTodo) + '</ul>';
        if (ok) P.subs = [];
        if (tok) tw.forEach(function (x) { twOn[x[0]] = 1; });
        draw();
      });
    };
    if (P.subs.length) { todo = P.subs.map(function (x) { return '<li>🔁 교체 → <b>' + esc(last(x.out)) + '</b> 빼고 <b>' + esc(last(x.in)) + '</b> 넣기 (FM 팀 화면에서)</li>'; }).join('') + todo; subsDone(true, '🔁 교체는 FM에서 직접 해 주세요 · 멈춘 FM에 보내면 FM이 「변경사항 적용」에서 멈춰요'); return; }   // qa523e-v1
    if (!P.subs.length) { subsDone(true, ''); return; }
    H.sending = true; draw();
    fetch('/api/match/sub', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subs: P.subs.map(function (x) { return { out: x.out, in: x.in }; }) }) })
      .then(function (r) { if (r.status === 404) throw new Error('old'); return r.json(); })
      .then(function (j) { if (!j || !j.ok) throw new Error(j && j.error || 'bad'); pollSub(P.subs.slice(), 0, subsDone); })
      .catch(function (e) { subsDone(false, String(e && e.message) === 'old' ? '교체는 야고비 모드 업데이트 뒤에 돼요' : '교체를 보내지 못했어요: ' + (e && e.message || e)); });
  }
  function pollSub(pairs, n, done) {
    setTimeout(function () {
      fetch('/api/match/sub').then(function (r) { return r.json(); }).then(function (j) {
        var s = j && j.state;
        if ((s === 'queued' || s === 'idle') && n < 40) { pollSub(pairs, n + 1, done); return; }
        if (s === 'sent' || s === 'pending') {
          try { var Q = Y.mods.subs._state; pairs.forEach(function (p) { Q.pend.push({ out: p.out, in: p.in, at: Date.now() }); }); } catch (e) { }
          // qs-ht-v1 (PC 스완지전: a half-time sub showed ▲45'; FM's way is 46'): remembered like the live bar's subs, as half-time ones.
          try { var lm7 = Y.state.data && Y.state.data.liveMatch && Y.state.data.liveMatch.match, mk7 = Y.mcQsKey ? Y.mcQsKey(lm7) : '', QD7 = Y.state._qsDone && Y.state._qsDone.k === mk7 ? Y.state._qsDone : (Y.state._qsDone = { k: mk7, l: [] }); pairs.forEach(function (p) { QD7.l.push({ out: p.out, in: p.in, t: 46, t0: 46, ht: 1 }); }); } catch (e) { }
          done(true, '🔁 교체 ' + pairs.map(function (p) { return last(p.out) + ' → ' + last(p.in); }).join(', ') + ' FM에 들어갔어요 ✓ 경기가 다음에 멈출 때 투입돼요' /* qa523e-v1 (qa522y-v1 superseded) */);
        } else done(false, '게임이 교체를 받지 않았어요 · ' + ((j && j.lines) || []).join(' · '));
      }).catch(function () { if (n < 40) pollSub(pairs, n + 1, done); else done(false, '응답이 없어요'); });
    }, 600);
  }

  // ── events ──
  document.addEventListener('click', function (e) {
    var ov = document.getElementById('htOv'), t = e.target, b;
    if ((b = t.closest && t.closest('[data-ht-open]'))) { e.preventDefault(); open(); return; }
    if (!ov || !ov.contains(t)) return;
    var P = H.plan; if (!P) return;
    if (t === ov) { close(); return; }
    if (t.closest('[data-mcsel]')) { close(); return; }   // ft-rep-v1: 📰 매치센터 (app.js opens it)
    if ((b = t.closest('[data-ht]'))) {
      var k = b.getAttribute('data-ht');
      if (k === 'close') close(); else if (k === 'fill') { fillRec(P); draw(); } else if (k === 'reset') { P.team = P.teamRec; P.per = {}; P.line = 0; draw(); } else if (k === 'go') send(); else if (k === 'fm') { try { Y.fmFront(); } catch (er) { } } else if (k === 'board' && Y.mods.board) Y.mods.board.open({ pause: false });
      return;
    }
    if ((b = t.closest('[data-ht-st]'))) { var sp = b.getAttribute('data-ht-st').split('|'); P.team = sp[0]; P.line = +sp[1]; draw(); return; }
    if ((b = t.closest('[data-ht-team]'))) { P.team = b.getAttribute('data-ht-team'); P.line = 0; draw(); return; }
    if ((b = t.closest('[data-ht-pack]'))) { var pid = b.getAttribute('data-ht-pack'); if (!packOwned(pid)) { try { if (Y.shop && Y.shop.open) Y.shop.open('speech:' + pid); } catch (er) { } return; } P.pack = pid; P.line = 0; try { localStorage.setItem('yagobi.ht.pack', pid); } catch (er) { } draw(); return; }
    if ((b = t.closest('[data-ht-line]'))) { P.line = +b.getAttribute('data-ht-line'); draw(); return; }
    if ((b = t.closest('[data-ht-tw]'))) { var w = b.getAttribute('data-ht-tw'); P.tw[w] = !P.tw[w]; draw(); return; }
    if ((b = t.closest('[data-ht-sub]'))) { var pr = b.getAttribute('data-ht-sub').split('|'); P.subs.push({ out: pr[0], in: pr[1] }); draw(); return; }
    if ((b = t.closest('[data-ht-unsub]'))) { P.subs.splice(+b.getAttribute('data-ht-unsub'), 1); draw(); return; }
    if ((b = t.closest('[data-ht-bench]'))) { var nm = b.getAttribute('data-ht-bench'); benchPick = benchPick === nm ? null : nm; ov.classList.toggle('picking', !!benchPick); draw(); return; }
    if ((b = t.closest('[data-ht-man]')) && benchPick) { var out = b.getAttribute('data-ht-man'); P.subs = P.subs.filter(function (x) { return x.out !== out && x.in !== benchPick; }); P.subs.push({ out: out, in: benchPick }); benchPick = null; ov.classList.remove('picking'); draw(); return; }
  });
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-htk]'); if (!b || !H.k) return; H.k.gone = true; var w = b.closest('.mtc-slot-p'); if (w) w.remove(); });
  document.addEventListener('change', function (e) {
    var s = e.target; if (!s.matches || !H.plan) return;
    if (s.matches('[data-ht-grp]')) { var gk = s.getAttribute('data-ht-grp'), gv = s.value, Cg = ctx(Y.state.data, Y.state.data.liveMatch.match); if (gv === '*') return; Cg.on.forEach(function (p) { if (grpOf(p) !== gk) return; if (gv) { H.plan.per[p.name] = gv; H.plan.perLine[p.name] = 0; } else { delete H.plan.per[p.name]; delete H.plan.perLine[p.name]; } }); draw(); return; }
    if (!s.matches('[data-ht-per]')) return;
    var n = s.getAttribute('data-ht-per'), v = s.value.split(':'); if (v[0]) { H.plan.per[n] = v[0]; H.plan.perLine[n] = +(v[1] || 0); } else { delete H.plan.per[n]; delete H.plan.perLine[n]; } draw();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && H.open) { if (benchPick) { benchPick = null; draw(); } else close(); } });
  setInterval(function () { try { tick(); if (H.open) { ovPub(H.id, null); try { var ovA = document.getElementById('htOv'), ak = ovAck(); if (ovA) ovA.classList.toggle('ht-away', ak); Y.toastStack().classList.toggle('ht-hide', !ak); } catch (e) { } }   /* Fable r1 #3: the copy here comes back as soon as the window stops answering */ if (H.open && (!H.ft || Date.now() - (H.ftAt || 0) < 90000) && !H.sending && !document.querySelector('.ht-sel:focus')) draw(); } catch (e) { } }, 3000);

  // ── look ──
  var cssDone = false;
  function css() {
    if (cssDone) return; cssDone = true;
    var s = document.createElement('style'); s.id = 'htCss';
    s.textContent = [
      '.yg-lab{display:inline-flex;align-items:center;gap:2px;margin-left:6px;padding:1px 7px;border-radius:999px;font-style:normal;font-size:10.5px;font-weight:800;line-height:16px;letter-spacing:0;color:var(--uic10_17_1, #d8b4fe);background:#a855f722;border:1px solid #a855f766;white-space:nowrap;vertical-align:1px;cursor:help}',
      '.ht-ov{position:fixed;inset:0;z-index:80;background:rgba(var(--uin5r, 4, 8, 16), .72);display:flex;align-items:safe center;justify-content:center;padding:2vh 1vw;overflow:auto;overflow-x:hidden}.ht-ov .ht-hd{cursor:move;user-select:none}',
      '.ht-pop{--ln:var(--line,var(--uin12, #223047));--cd:var(--card,var(--uin9, #121c2c));--cd2:color-mix(in srgb,var(--card,var(--uin9, #121c2c)) 80%,var(--uin14, #2d3c58));--mu:var(--muted,var(--uin27, #8a98ad));--tx:var(--text,var(--uin38, #e8eef7));width:min(1440px,98vw);background:var(--bg,var(--uin7, #0b1220));border:1px solid var(--ln);border-radius:18px;box-shadow:0 30px 80px #000a;overflow:hidden;overflow:clip;color:var(--tx);font-size:13px}',
      '.ht-ov .ht-pop{display:flex;flex-direction:column;max-height:100%;min-width:0}.ht-ov .ht-hd,.ht-ov .ht-ft{flex:none}.ht-ov .ht-scroll,.cr-pop .ht-body{min-height:0;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin}',
      '.fti .ht-x{margin-left:auto}.hti>.ht-ft{justify-content:flex-end;padding:8px 16px}.hti>.ht-ft .ht-cb{min-height:30px;font-size:13px;color:var(--tx)}.hti .ht-scroll{padding-bottom:10px}',
      '.ht-hd{display:flex;align-items:center;gap:16px;padding:14px 20px;background:linear-gradient(90deg,var(--uic0_5_0, #3a0f18),var(--cd) 45%,var(--uin10, #1b2033));border-bottom:1px solid var(--ln)}',
      '.ht-tws{--ln:var(--line,var(--uin12, #223047));--mu:var(--muted,var(--uin27, #8a98ad));--tx:var(--text,var(--uin38, #e8eef7));color:var(--tx);padding:10px 12px;border:1px solid var(--line,var(--uin12, #223047));border-radius:12px;background:var(--card,var(--uin9, #121c2c))}.ht-tws .ht-tones{display:flex;flex-wrap:wrap;gap:5px;margin-top:6px}.ht-tws small{color:var(--muted,var(--uin27, #8a98ad));font-weight:500}.ht-pk.ghost .d{background:transparent;border:2px dashed var(--uic1_14_2, #ff6b6b);color:var(--uic1_16_1, #ff9a9a)}.ht-pk.ghost{z-index:0!important}.ht-pk.ghost .nm{color:var(--uic1_16_1, #ff9a9a);background:none!important}.cr-pop{width:min(1180px,96vw)}.cr-pop .ht-body{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.cr-why{margin:3px 0;font-size:13.5px}.cr-h{margin:12px 0 6px;font-size:14px}.ht-tag.pre{background:var(--uic8_14_2, #4ea1ff)}.ht-sc small{font-size:12px;color:var(--mu);font-weight:600;margin-left:4px}.ht-tr2{display:grid;grid-template-columns:22px minmax(0,1fr) auto 40px;white-space:nowrap;gap:10px;align-items:center;padding:6px 8px;border-radius:8px;font-size:12.5px}.ht-tr2.me{background:#4ea1ff1f}.ht-tr2 b{font-size:15px}.ht-tr2 span{overflow:hidden;text-overflow:ellipsis;font-weight:700}.ht-tr2 em{font-style:normal;color:var(--mu)}.ht-tr2 strong{text-align:right}.ht-tag{background:#aa3442;color:#fff;font-weight:800;border-radius:7px;padding:3px 9px;font-size:12px}',
      '.ht-sc{display:flex;align-items:center;gap:10px;font-size:20px;font-weight:800}.ht-sc .logo{width:30px;height:30px;object-fit:contain}.ht-sc .n{font-size:28px;background:#0006;border-radius:8px;padding:1px 12px}',
      '.ht-st{margin-left:auto;display:flex;gap:16px;color:var(--mu);font-size:12px}.ht-st b{color:var(--tx);font-size:14px;display:block;text-align:center}',
      '.ht-x{background:none;border:0;color:var(--mu);font-size:18px;cursor:pointer;margin-left:6px}',
      '.ht-strip{display:grid;grid-template-columns:minmax(240px,300px) minmax(300px,1fr) minmax(0,1.15fr);gap:12px;padding:10px 14px 0}',
      '.ht-sbs{display:grid;grid-template-columns:1fr 1fr;gap:3px 14px;margin-top:5px}.ht-sb{display:grid;grid-template-columns:34px 1fr auto 1fr 34px;align-items:center;gap:4px;font-size:11.5px}.ht-sb b{font-weight:700;color:var(--mu)}.ht-sb b:first-child{text-align:right}.ht-sb b.ht-ld{color:#fff}.ht-sb em{font-style:normal;color:var(--mu);font-size:10.5px;min-width:44px;text-align:center}',
      '.ht-sb .ht-tr{height:5px;border-radius:3px;background:var(--uin12, #22304a);display:flex;overflow:hidden}.ht-sb .ht-tr.ht-l{justify-content:flex-end}.ht-sb .ht-tr i{display:block;height:100%}.ht-sb .ht-tr.ht-l i{background:var(--uic1_11_2, #d4202c)}.ht-sb .ht-tr.ht-r2 i{background:var(--uic8_14_2, #4ea1ff)}.hti .ht-sb .ht-tr.ht-l i{background:var(--club-acc,var(--uic1_11_2, #d4202c))}.hti .ht-sb .ht-tr.ht-r2 i{background:var(--uin28,#94a3b8)}.ht-stats .t b.us{color:var(--uic1_15_1, #ff8f8f)}',
      '.ht-box{background:var(--cd);border:1px solid var(--ln);border-radius:12px;padding:8px 12px}.ht-box h4{margin:0 0 6px;font-size:13px}.ht-box h4 small{color:var(--mu);font-weight:500}',
      '.ht-box .t{font-size:11px;color:var(--mu);display:flex;justify-content:space-between}.ht-box .t .w{color:var(--uic8_16_1, #9cc8ff)}',
      '.ht-mbars{display:flex;gap:3px;height:60px;margin:4px 0;position:relative}.ht-mbars:before{content:"";position:absolute;left:0;right:0;top:50%;border-top:1px dashed var(--uin14, #2a3a55)}',
      '.ht-mb{flex:1;display:flex;flex-direction:column}.ht-mb .ht-up,.ht-mb .ht-dn{flex:1;display:flex}.ht-mb .ht-up{align-items:flex-end}.ht-mb u{display:block;width:100%}.ht-mb .ht-up u{background:var(--uic1_11_2, #d4202c);border-radius:3px 3px 0 0}.ht-mb .ht-dn u{background:var(--uic8_14_2, #4ea1ff);border-radius:0 0 3px 3px}',
      '.ht-fs{display:flex;flex-direction:column;gap:8px;margin:0 0 12px}.ht-fs .ht-box{background:var(--cd2)}.ht-fs .ht-mbars{height:46px}.ht-kmh{flex:1;min-width:0;max-width:760px;margin:0 auto;background:#0006;padding:6px 12px}.ht-kmh .ht-tl{height:28px}.ht-kmh .ht-kc span{font-size:11px;padding:2px 7px}.ht-hd .ht-st{margin-left:0}.ht-km{display:flex;flex-direction:column;gap:6px}.ht-tl{position:relative;height:32px;margin:0 10px}.ht-tl:before{content:"";position:absolute;left:0;right:0;top:12px;border-top:2px solid var(--uin14, #2a3a55)}',
      '.ht-ev{position:absolute;top:0;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;font-size:10px;color:var(--mu);white-space:nowrap}.ht-ev b{font-size:14px;line-height:1;background:var(--cd);padding:0 2px}.ht-ev.opp{color:var(--uic8_16_1, #9cc8ff)}.ht-ev .lb{font-style:normal;display:block}',
      '.ht-kc{display:flex;gap:6px;flex-wrap:wrap}.ht-kc span{font-size:11.5px;background:var(--cd2);border:1px solid var(--ln);border-radius:8px;padding:3px 8px}.ht-kc b{color:#fff}.ht-kc b.g{color:var(--uic5_17_1, #7fe0a6)}.ht-kc b.b{color:var(--uic1_16_1, #ff9a9a)}',
      '.ht-none,.ht-mu{color:var(--mu);font-size:12px;margin:0}.ht-twbase{margin-top:5px}',
      '.ht-body{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,.85fr);gap:12px;padding:12px 14px}',
      '@media (min-width:2200px){.ht-pop{width:min(1760px,88vw)}}',
      '@media (max-width:1300px){.ht-strip{grid-template-columns:minmax(240px,300px) 1fr}.ht-km{grid-column:1/-1}}',
      '@media (max-width:1150px){.ht-body,.ht-strip{grid-template-columns:1fr}}',
      '.ht-col{overflow:hidden;background:var(--cd);border:1px solid var(--ln);border-radius:14px;padding:12px 14px;display:flex;flex-direction:column;gap:0;min-width:0}',
      '.ht-col h3{margin:0 0 9px;font-size:15px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}.ht-col h3 small{color:var(--mu);font-weight:500;font-size:12px}',
      '.ht-coach{display:flex;gap:10px;background:var(--cd2);border:1px solid var(--uin14, #2d3c58);border-radius:12px;padding:9px 11px;margin-bottom:9px}.ht-coach .av{width:34px;height:34px;border-radius:50%;background:linear-gradient(135deg,var(--uic0_16_1, #ff9bb0),var(--uic10_11_2, #8a4bd6));flex:none}.ht-coach p{margin:0;line-height:1.45}.ht-coach b{color:var(--uic0_17_1, #ffb3c0)}.ht-coach b.ht-who{color:var(--uic0_16_1, #ff8fb0)}',
      '.ht-cbtns{display:flex;gap:6px;margin-top:7px;flex-wrap:wrap}.ht-cb{font:inherit;font-size:11.5px;border-radius:8px;padding:4px 10px;background:#ff5d6c26;border:1px solid var(--uic1_14_2, #ff5d6c);color:#fff;font-weight:700;cursor:pointer}.ht-cb.g{background:transparent;border-color:var(--ln);color:var(--mu);font-weight:600}',
      '.ht-row{display:flex;align-items:center;gap:8px}.ht-row .lab{color:var(--mu);font-size:12px;white-space:nowrap}',
      '.ht-tones{display:flex;flex-wrap:wrap;gap:6px}.ht-tone{font:inherit;border:1px solid var(--ln);background:transparent;border-radius:20px;padding:5px 11px;color:var(--mu);font-weight:600;cursor:pointer;position:relative}.ht-tone.on{border-color:var(--uic1_14_2, #ff5d6c);color:#fff;background:#ff5d6c26}.ht-tones .ht-tone.on{background:var(--uic1_14_2, #ff5d6c);border-color:var(--uic1_14_2, #ff5d6c);color:#fff;font-weight:800}.ht-tones .ht-tone.on:before{content:"✓ "}.ht-tones .ht-tone.on small{color:#fff}.ht-tone small{color:var(--uic5_17_1, #7fe0a6);font-weight:700}',
      /* ht-info-v1: one-page half-time report */
      '.ht-pop.hti{width:min(1180px,96vw)}.hti .ht-hd{gap:14px}.hti-mvp{margin-left:auto;color:var(--mu);font-size:12.5px}.hti-mvp b{color:var(--tx);font-size:14px;margin-left:4px}',
      '.hti-g2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px;padding:12px 14px 0}.hti-g3{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:10px;padding:10px 14px 0}.hti-col{display:flex;flex-direction:column;gap:10px;min-width:0}',
      '.hti .ht-box{background:var(--cd2);border-radius:10px;padding:10px 13px}.hti .ht-box h4{font-size:13.5px;margin:0 0 8px}.hti .ht-box>:is(h4,.t:first-child){display:flex;align-items:baseline;gap:8px;min-height:30px;margin:-2px -5px 9px;padding:5px 11px;border-left:5px solid var(--club-acc,var(--acc,#f2b134));background:linear-gradient(90deg,color-mix(in srgb,var(--club-acc,var(--acc,#f2b134)) 30%,transparent),transparent min(340px,94%));font-size:15px;font-weight:850;letter-spacing:-.01em}.hti .ht-box>h4 small{font-size:12px}.hti .ht-box>h4{white-space:nowrap;overflow:hidden}.hti .ht-box>h4 small{min-width:0;overflow:hidden;text-overflow:ellipsis}.hti .ht-box>:is(h4,.t) .hi{margin-right:0}.hti .ht-box>.t:first-child span:first-child{display:inline-flex;align-items:center;gap:8px}i.hi[class*="hi-"]{display:inline-block;flex:none;align-self:center;width:16px;height:16px;margin-right:7px;vertical-align:-3px;background:var(--acc,#f2b134);-webkit-mask:var(--m) center/contain no-repeat;mask:var(--m) center/contain no-repeat}.hi-users{--m:url(data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M3%2020c0-3.3%202.7-6%206-6s6%202.7%206%206M9%2011a3.5%203.5%200%201%200%200-7%203.5%203.5%200%200%200%200%207M17%2014c2.2.5%204%202.6%204%206M15.5%204.300a3.5%203.5%200%200%201%200%206.4%22%2F%3E%3C%2Fsvg%3E)}.hi-bars{--m:url(data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M5%2020V10M12%2020V4M19%2020v-7%22%2F%3E%3C%2Fsvg%3E)}.hi-wave{--m:url(data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M2%209q2.5-3%205%200t5%200%205%200%205%200M2%2016q2.5-3%205%200t5%200%205%200%205%200%22%2F%3E%3C%2Fsvg%3E)}.hi-batt{--m:url(data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M3%208h15v8H3zM21%2011v2M6.5%2011v2M10%2011v2%22%2F%3E%3C%2Fsvg%3E)}.hi-trend{--m:url(data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M3%2017l6-6%204%204%208-8M15%207h6v6%22%2F%3E%3C%2Fsvg%3E)}.hi-star{--m:url(data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M12%203l2.7%205.6%206.1.8-4.5%204.3%201.1%206.1-5.4-2.9-5.4%202.9%201.1-6.1-4.5-4.3%206.1-.8z%22%2F%3E%3C%2Fsvg%3E)}.hi-eye{--m:url(data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M2%2012s3.6-6.5%2010-6.500S22%2012%2022%2012s-3.6%206.5-10%206.500S2%2012%202%2012zM12%2015a3%203%200%201%200%200-6%203%203%200%200%200%200%206%22%2F%3E%3C%2Fsvg%3E)}.hi-target{--m:url(data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M12%2021a9%209%200%201%200%200-18%209%209%200%200%200%200%2018M12%2016a4%204%200%201%200%200-8%204%204%200%200%200%200%208M12%2012h.01%22%2F%3E%3C%2Fsvg%3E)}.hi-search{--m:url(data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M11%2018a7%207%200%201%200%200-14%207%207%200%200%200%200%2014M20%2020l-4-4%22%2F%3E%3C%2Fsvg%3E)}.hi-map{--m:url(data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M9%204L3%206v14l6-2%206%202%206-2V4l-6%202zM9%204v14M15%206v14%22%2F%3E%3C%2Fsvg%3E)}.hi-medal{--m:url(data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M12%2021a5%205%200%201%200%200-10%205%205%200%200%200%200%2010M8.5%2012L5%203h5l2%204%202-4h5l-3.5%209%22%2F%3E%3C%2Fsvg%3E)}.hi-cup{--m:url(data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M8%204h8v6a4%204%200%200%201-8%200zM8%206H4c0%203%201.5%204.5%204%205M16%206h4c0%203-1.5%204.5-4%205M12%2014v4M8%2020h8%22%2F%3E%3C%2Fsvg%3E)}.hi-list{--m:url(data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M8%205h8v3H8zM8%206H5v15h14V6h-3M9%2012h6M9%2016h6%22%2F%3E%3C%2Fsvg%3E)}.hi-smile{--m:url(data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20fill%3D%22none%22%20stroke%3D%22%23000%22%20stroke-width%3D%222%22%20stroke-linecap%3D%22round%22%20stroke-linejoin%3D%22round%22%3E%3Cpath%20d%3D%22M12%2021a9%209%200%201%200%200-18%209%209%200%200%200%200%2018M8%2014c1%201.5%202.3%202%204%202s3-.5%204-2M9%209.500h.01M15%209.500h.01%22%2F%3E%3C%2Fsvg%3E)}.hti .ht-box>.t:first-child span:first-child{font-size:15px;font-weight:850}.hti .ht-box>.t:first-child{justify-content:space-between;flex-wrap:nowrap;color:var(--tx)}.hti .ht-box>.t:first-child span:first-child{white-space:nowrap}.hti .ht-box>.t:first-child>:not(:first-child){font-size:12px;font-weight:500;white-space:nowrap;color:var(--mu)}.hti .ht-box .t{font-size:12px;margin-bottom:4px}.hti .ht-box>.t:first-child span:first-child{color:var(--tx);font-weight:700;font-size:13.5px}',
      '.hti .ht-sb.ht-proof{box-shadow:inset 0 0 0 1px var(--acc,#44bca3);border-radius:5px;background:rgba(118,165,154,.13)}.hti .ht-sb.ht-proof em{font-weight:800}.hti .hti-st .hti-ver{font-size:12px;line-height:1.45;word-break:keep-all}',
      '.hti .ht-sbs{grid-template-columns:1fr;gap:3px}.hti .ht-sb{font-size:13px;grid-template-columns:44px 1fr 74px 1fr 44px;gap:6px;height:20px}.hti .ht-sb em{font-size:12px}.hti .ht-sb .ht-tr{height:6px}.hti-ver{margin:8px 0 0;padding-top:7px;border-top:1px solid var(--ln);font-size:12.5px;color:var(--mu)}.hti-ver b{color:var(--tx)}',
      '.fti2-m{display:grid;grid-template-columns:350px minmax(0,1fr);gap:10px;padding:12px 14px 14px;align-items:start}.fti2-l,.fti2-r{display:grid;gap:10px;min-width:0;align-content:start}.fti2 .hti-avb .hti-av2{grid-template-columns:repeat(2,minmax(0,230px));justify-content:center;gap:24px}.fti2 .hti-xgb .hti-xg{height:84px}.ftk-x2{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr);gap:10px;align-items:stretch}.ftk-x2 .hti-top .hti-t2{gap:8px}.ftk-x2 .hti-top .hti-tr{padding:1px 0}.fti2 .ftk-b .hti-fl .ht-mbars{height:40px!important;min-height:0!important}.fti2 .ftk-xf{margin-top:6px;padding:0!important;border:0!important;background:none!important}.ftk-xs{display:grid;grid-template-columns:minmax(0,2fr) minmax(0,3fr);gap:14px;align-items:center}.ftk-xs .hti-xgl .ht-mu{display:none}.ftk-xs .ht-ev b{font-size:12px;padding:0;background:none}.ftk-xc{min-width:0}.fti2 .ftk-xs .ftk-xf{margin-top:0}.fti2 .ftk-xs .ftk-xf .ht-mbars{height:40px!important}.fti2 .ftk-xf>.t:first-child,.fti2 .ftk-xf>.t:last-child{display:none!important}.fti2 .ftk-xf .ht-mbars{height:28px!important;min-height:0!important;flex:none!important;margin:2px 0!important}.ftk-x2 .hti-top h5{margin-top:2px}.ftk{display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr) minmax(0,1fr);gap:10px}.ftk-t{display:flex;flex-direction:column;gap:3px;padding:12px 14px;min-width:0}.ftk-t small{font-size:12px;color:var(--mu)}.ftk-t b{font-size:23px;line-height:1.2;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ftk-t b em{font-style:normal;font-size:16px}.ftk-t b em.up{color:#3ccf7a}.ftk-t b em.dn{color:#ff6b6b}.ftk-t b em.mu{color:var(--mu);font-size:14px;font-weight:600}.ftk-t span{font-size:13px;color:#c9d3df;word-break:keep-all}.ftk-t.w{border-color:#1f5a35;background:linear-gradient(135deg,#123020,var(--cd))}.ftk-t.l{border-color:#5a1f28;background:linear-gradient(135deg,#2a1014,var(--cd))}.ftk-ch{margin-left:8px;padding:2px 8px;border-radius:10px;background:#1c2633;font-size:12px;font-weight:500;color:#c9d3df;white-space:nowrap}.ftk-ch b{color:#fff}.ftk-ch.up{color:#3ccf7a}.ftk-ch.dn{color:#ff6b6b}.ftk-b{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:10px}.ftk-b.one{grid-template-columns:minmax(0,1fr)}.ftk-b .fti-sl{font-size:14px;height:27px}.ftk-b .fti-s3 h5{font-size:12.5px}.fti2 .ftk-b .hti-avb .hti-av2{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}'+'.fti-s3{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.fti-s3 h5{margin:0 0 5px;font-size:11.5px;color:var(--mu);font-weight:600;white-space:nowrap}.fti-sl{display:flex;align-items:center;gap:4px;height:22px;font-size:12.5px;min-width:0}.fti-sl span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.fti-sl b{flex:none}.fti-sl em{flex:none;min-width:16px;text-align:right;font-style:normal;font-size:10.5px;font-weight:800;color:#3ccf7a}.fti .hti-st{display:flex;flex-direction:column}.hti-avb.in{margin-top:auto;padding-top:8px;border-top:1px solid var(--ln)}.hti-avb.in h4{margin:0 0 4px;font-size:12.5px}.hti-avb.in .hti-av2{margin-top:0}.ht-ev .lb.r1{margin-top:13px}.hti-fl .ht-tl.r2{height:48px}.ht-ev .lb{max-width:120px;overflow:hidden;text-overflow:ellipsis}.hti-fl{display:flex;flex-direction:column}.hti-fl .ht-mbars{height:96px;flex:1;min-height:80px;max-height:150px}.hti-fl .ht-tl{height:34px;margin:6px 6px 0}.hti-ax{display:flex;justify-content:space-between;font-size:10.5px;color:var(--mu);margin:0 0 6px}.hti .ht-ev{font-size:11px}',
      '.hti .ht-pitch{height:300px;margin:4px 0 0}.hti-st.aw .ht-sb .ht-tr.ht-l i{background:var(--uin28,#94a3b8)}.hti-st.aw .ht-sb .ht-tr.ht-r2 i{background:var(--club-acc,var(--uic1_11_2, #d4202c))}.hti .xgc-svg path.u{stroke:var(--club-acc,var(--uic1_11_2, #d4202c))}.hti .xgc-svg path.o{stroke:var(--uin28,#94a3b8)}.hti .xgc-svg path.fu{fill:var(--club-acc,var(--uic1_11_2, #d4202c))}.hti .xgc-svg path.fo{fill:var(--uin28,#94a3b8)}.hti .xgc-pl>i.u,.hti .xgc-fb u,.hti .xgc-tm.u>i{background:var(--club-acc,var(--uic1_11_2, #d4202c))}.hti .xgc-pl>i.o,.hti .xgc-fb s,.hti .xgc-tm.o>i{background:var(--uin28,#94a3b8)}.hti .ht-pk .nm{max-width:86px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hti .ht-pk .d .bj{left:auto;right:-8px;top:auto;bottom:-6px}.hti-mvp small{color:var(--mu);font-size:11.5px}.hti-cd{display:block;width:30px;height:3px;border-radius:2px;background:#0009;margin-top:2px;overflow:hidden}.hti-cd u{display:block;height:100%}',
      '.hti .ht-opp{margin:0}.hti .ht-opp p{font-size:12.5px;line-height:1.5;margin:0 0 4px}.hti-w{display:flex;gap:8px;font-size:12.5px;line-height:1.5;margin-bottom:4px;color:var(--uin36, #cfe4ff)}.hti-w b{color:var(--tx)}.hti-note{margin:6px 0 0;font-size:11px;color:var(--mu)}',
      '.hti-q{display:grid!important;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}.hti-q .ht-tl .lb{font-size:10px}.hti-cr{display:grid;grid-template-columns:30px minmax(0,1fr) 54px 34px;gap:6px;align-items:center;height:17px;font-size:12px}.hti-cr em{font-style:normal;color:var(--mu);font-size:10.5px}.hti-cr span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hti-cr i{height:5px;border-radius:3px;background:#0006;overflow:hidden}.hti-cr i u{display:block;height:100%}.hti-cr b{font-size:11.5px;text-align:right}',
      '.hti-t2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}.hti-t2>div{min-width:0}.hti-t2 h5{margin:0 0 5px;font-size:11.5px;color:var(--mu);font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.hti-tr{display:flex;align-items:center;gap:7px;height:24px;font-size:12.5px}.hti-tr .ht-r{font-size:11px;border-radius:4px;padding:1px 5px;font-weight:800;white-space:nowrap;flex:none;min-width:30px;text-align:center}.hti-tr span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hti-tr small{font-size:10.5px}',
      '.hti-main{display:grid;grid-template-columns:minmax(290px,350px) minmax(250px,300px) minmax(0,1fr);grid-template-rows:auto 1fr;gap:10px;padding:12px 14px 0}.hti-main>.hti-xi{grid-row:1/3}.hti-main>.hti-g2b{grid-column:2/4;align-self:start}.hti-main>.hti-st,.hti-main>.hti-col{align-self:stretch}.hti-g2b{display:grid;grid-template-columns:minmax(0,4fr) minmax(0,4fr) minmax(150px,2fr);gap:10px}.hti-shr{display:grid;grid-template-columns:10px minmax(0,1fr) auto;gap:7px;align-items:center;height:22px;font-size:12.5px}.hti-shr i{width:8px;height:8px;border-radius:50%}.hti-shr i.u{background:var(--uic1_11_2, #d4202c)}.hti-shr i.o{background:var(--uic8_14_2, #4ea1ff)}.hti-shr span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hti-shr b{font-size:13px}',
      '.hti .ht-pitch.v{height:auto;aspect-ratio:68/100;max-height:560px;background:repeating-linear-gradient(0deg,var(--uic5_6_0, #14381f) 0 44px,var(--uic5_6_0, #163d22) 44px 88px)}.hti .ht-pitch.v:after{top:50%;bottom:auto;left:10px;right:10px;border-left:0;border-top:1.5px solid #ffffff30}.hti .ht-pitch.v .ht-half{display:none}',
      '.hti .ht-pitch.v .ht-box1,.hti .ht-pitch.v .ht-box2{left:26%;width:48%;height:10%;top:auto;right:auto}.hti .ht-pitch.v .ht-box1{bottom:-1px;border:1px solid #ffffff26;border-bottom:0}.hti .ht-pitch.v .ht-box2{top:-1px;border:1px solid #ffffff26;border-top:0}',
      '.hti .hti-st .ht-sbs{grid-template-columns:1fr;gap:4px}.hti .hti-st .ht-sb{grid-template-columns:38px 1fr 62px 1fr 38px;gap:4px}.hti .ht-pitch.v .ht-pk.cr .nm{max-width:56px;font-size:10px}.hti-xgw{padding-left:22px}.hti-xgm{position:absolute;left:0;top:-2px;font-style:normal;font-size:10px;color:var(--mu)}.hti-fl .ht-mbars{height:64px;flex:none;min-height:0}',
      '.hti-xg{display:block;width:100%;height:84px}.hti-xg path{fill:none;stroke-width:2;vector-effect:non-scaling-stroke}.hti-xg path.u{stroke:var(--uic1_11_2, #d4202c)}.hti-xg path.o{stroke:var(--uic8_14_2, #4ea1ff)}.hti-xgw{position:relative}.hti-xgw>i{position:absolute;width:8px;height:8px;margin:-4px 0 0 -4px;border-radius:50%;border:1.5px solid #fff}.hti-xgw>i.u{background:var(--uic1_11_2, #d4202c)}.hti-xgw>i.o{background:var(--uic8_14_2, #4ea1ff)}',
      '.xgc{position:relative;padding:4px 4px 0 30px}.xgc-pl{position:relative;height:118px}.xgc-svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}.xgc-svg path{fill:none;stroke-width:2.4;vector-effect:non-scaling-stroke;stroke-linejoin:round}.xgc-svg path.u{stroke:var(--uic1_11_2, #d4202c)}.xgc-svg path.o{stroke:var(--uic8_14_2, #4ea1ff)}.xgc-svg path.fu{fill:var(--uic1_11_2, #d4202c);opacity:.13;stroke:none}.xgc-svg path.fo{fill:var(--uic8_14_2, #4ea1ff);opacity:.11;stroke:none}.xgc-svg line{vector-effect:non-scaling-stroke;stroke-width:1}.xgc-svg line.g{stroke:var(--ln, #2a3442);opacity:.7}.xgc-svg line.h{stroke:var(--mu, #8b96a5);stroke-dasharray:3 3;opacity:.7}.xgc-y{position:absolute;left:-30px;top:0;bottom:0;width:24px}.xgc-y em{position:absolute;right:0;transform:translateY(-50%);font-style:normal;font-size:10.5px;color:var(--mu);line-height:1}.xgc-ht{position:absolute;top:-2px;transform:translateX(4px);font-size:10px;font-weight:700;color:var(--mu);letter-spacing:.3px}.xgc-pl>i{position:absolute;width:10px;height:10px;margin:-5px 0 0 -5px;border-radius:50%;border:2px solid var(--cd, #10161f);box-shadow:0 0 0 1px #fff;z-index:2}.xgc-pl>i.u{background:var(--uic1_11_2, #d4202c)}.xgc-pl>i.o{background:var(--uic8_14_2, #4ea1ff)}.xgc-fb{position:relative;display:flex;height:26px;margin-top:6px}.xgc-fb::before{content:"흐름";position:absolute;left:-30px;top:50%;transform:translateY(-50%);font-size:10px;color:var(--mu)}.xgc-fb span{flex:1;display:flex;flex-direction:column;padding:0 1px;min-width:0}.xgc-fb span>i{flex:1;display:flex;flex-direction:column}.xgc-fb span>i:first-child{justify-content:flex-end;border-bottom:1px solid var(--ln)}.xgc-fb u,.xgc-fb s{display:block;min-height:2px;text-decoration:none}.xgc-fb u{background:var(--uic1_11_2, #d4202c);opacity:.8;border-radius:2px 2px 0 0}.xgc-fb s{background:var(--uic8_14_2, #4ea1ff);opacity:.8;border-radius:0 0 2px 2px}.xgc-ev{position:relative;height:18px;margin-top:3px}.xgc-ev b{position:absolute;top:0;transform:translateX(-50%);font-size:12px;line-height:18px}.xgc-ev b.o{opacity:.75}.xgc-ax{position:relative;height:15px;margin-top:2px;font-size:10.5px;color:var(--mu)}.xgc-ax span{position:absolute;transform:translateX(-50%);white-space:nowrap}.xgc-ax span:first-child{transform:none}.xgc-ax span:last-child{transform:translateX(-100%)}.xgc-lg{display:grid;gap:3px;margin-top:6px;font-size:12.5px;color:var(--mu)}.xgc-tm{display:flex;align-items:baseline;flex-wrap:wrap;gap:2px 8px;min-width:0}.xgc-tm>i{flex:none;width:12px;height:3px;border-radius:2px;align-self:center}.xgc-tm.u>i{background:var(--uic1_11_2, #d4202c)}.xgc-tm.o>i{background:var(--uic8_14_2, #4ea1ff)}.xgc-tm>b{color:var(--tx);min-width:32px}.xgc-gs{display:inline-flex;flex-wrap:wrap;align-items:baseline;gap:2px 8px;color:var(--tx);word-break:keep-all}.xgc-gs small{color:var(--mu);font-size:11.5px}.xgc-tm>em{font-style:normal;font-size:11.5px;color:var(--mu)}@media (max-height:820px){.xgc-pl{height:84px}.xgc-fb{height:18px}}',
      '.hti-xgl{display:flex;gap:12px;white-space:nowrap;font-size:12px;color:var(--mu);margin-top:4px}.hti-xgl b{color:var(--tx)}.hti-xgl i{display:inline-block;width:10px;height:3px;border-radius:2px;margin-right:5px;vertical-align:3px}.hti-xgl i.u{background:var(--uic1_11_2, #d4202c)}.hti-xgl i.o{background:var(--uic8_14_2, #4ea1ff)}.hti-xgl .ht-mu{margin-left:auto;font-size:11px}',
      '.fti .fth{flex-wrap:wrap;row-gap:4px}.fth-t{display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;max-width:190px}.fth-t .ht-tag{flex:none}.fth-t small{flex-basis:100%;font-size:11px;color:var(--mu);white-space:nowrap}.fth-r{font-size:13px;font-weight:800;padding:1px 8px;border-radius:6px;background:#ffffff1a}.fth.w .fth-r{background:#257648;color:#fff}.fth.l .fth-r{background:#a33;color:#fff}.fti .ht-sc{font-size:22px}.fti .ht-sc .n{font-size:32px}.fti .ht-sc .logo{width:38px;height:38px}.fti .hti-mvp .ht-r{font-style:normal;font-size:12px;font-weight:800;border-radius:4px;padding:1px 6px;margin-left:4px}',
      '.fth-g{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:10px;align-items:start;padding:6px 20px 7px;border-bottom:1px solid var(--ln);font-size:12.5px;background:var(--cd)}.fth-g .l{display:flex;flex-wrap:wrap;gap:2px 12px;justify-content:flex-end}.fth-g .r{display:flex;flex-wrap:wrap;gap:2px 12px}.fth-g i{font-style:normal;color:var(--mu)}.fth-g>b{font-size:11px;opacity:.7}',
      '',
      '',
      '.ht-ov.ht-away{display:none!important}',
      '.hti-pl{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none;z-index:0;transform:translateY(-6px)}.hti-pl line{stroke:#fff;stroke-linecap:round}.hti-pl .b0{stroke-width:1.5;opacity:.28}.hti-pl .b1{stroke-width:3;opacity:.45}.hti-pl .b2{stroke-width:5;opacity:.7;stroke:#ffe27a}.hti .ht-pitch .ht-pk{z-index:1}',
      '.hti-pln{margin:5px 0 0;font-size:11px;color:var(--mu);display:flex;align-items:center;gap:3px}.hti-pln i{display:inline-block;width:14px;border-radius:2px;background:#fff}.hti-pln i.b2{height:5px;background:#ffe27a;opacity:.8}.hti-pln i.b1{height:3px;opacity:.5}.hti-pln i.b0{height:1.5px;opacity:.3;margin-right:4px}',
      '.hti-av2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:4px}.hti-av2 figure{margin:0}.hti-av2 figcaption{font-size:11px;color:var(--mu);text-align:center;margin-top:3px}.hti-av{position:relative;aspect-ratio:105/68;border-radius:6px;background:repeating-linear-gradient(90deg,#14381f 0 12.5%,#163d22 12.5% 25%);border:1px solid #ffffff26;overflow:hidden}.hti-av .h{position:absolute;left:50%;top:0;bottom:0;border-left:1px solid #ffffff30}.hti-av .c{position:absolute;left:50%;top:50%;width:18%;aspect-ratio:1;border:1px solid #ffffff30;border-radius:50%;transform:translate(-50%,-50%)}.hti-av b{position:absolute;transform:translate(-50%,-50%);width:17px;height:17px;border-radius:50%;background:var(--uic1_11_2, #d4202c);color:#fff;font-size:9px;line-height:17px;text-align:center;font-weight:800;border:1px solid #fff9}.hti-av.d b{background:#5b6b85}',
      '.hti-fl{container-type:inline-size}.hti-fl>.t:first-child{gap:4px 12px;flex-wrap:wrap;align-items:baseline}.hti-fl>.t:first-child .hti-lg{margin-left:auto;font-size:11px!important;font-weight:500!important;color:var(--mu)!important;letter-spacing:-.2px}@container (max-width:330px){.hti-fl>.t:first-child small{display:none}}'+   /* ht-head-v1 (PC 6.0.32: 흐름·핵심 장면 header ran into the legend): gap + small legend that wraps, not touches */
      '.hti-t2>div{container-type:inline-size}@container (max-width:130px){.hti-tr{gap:4px;font-size:11.5px}.hti-tr .ht-r{min-width:26px;padding:1px 3px;font-size:10.5px}.hti-tr small{font-size:9.5px}}.hti-tr span{min-width:0;flex:0 1 auto}.hti-tr small{flex:none}'+   /* top3-fit-v1 (PC 6.0.32 FT 'Ladefo…'): narrow TOP 3 columns tighten rating chip + gap first, name keeps the room */
      '.hti-w small.up{color:#3ccf7a;font-weight:800}.hti-w small.dn{color:#ff6b6b;font-weight:800}.hti-fl .t span{white-space:nowrap}.fti .hti-g2b{grid-template-columns:minmax(0,3fr) minmax(0,5fr) minmax(150px,2fr)}@media (min-width:1600px) and (min-height:900px){.ht-pop.hti{zoom:1.2}}@media (min-width:2200px) and (min-height:1200px){.ht-pop.hti{zoom:1.5}}',   /* Fable ft #9/#10 */
      '@media (max-width:1000px){.hti-g2,.hti-g3,.hti-main,.hti-g2b{grid-template-columns:1fr}}@media (max-height:820px){.hti .ht-pitch.v{max-height:440px}.hti-main{grid-template-columns:minmax(260px,300px) minmax(250px,280px) minmax(0,1fr)}.hti-xg{height:56px}.hti-fl .ht-mbars{height:48px}.hti .ht-pitch{height:280px}.hti .ht-sb{height:17px;font-size:12.5px}.hti-fl .ht-mbars{min-height:60px}.hti .ht-hd{padding:6px 16px}.hti-g2{padding-top:8px}.hti-g3{padding-top:8px}.hti .ht-box{padding:8px 12px}}',
      /* Report only. This sheet is also published to the separate report WebView. */
      '.hti .hti-fl .ht-tl{height:18px}.hti-moments{display:flex;gap:2px 10px;flex-wrap:wrap;margin-bottom:6px;font-size:12px;line-height:1.35}.hti-moments span{min-width:0;overflow-wrap:anywhere}.hti-moments .opp{color:#9cc8ff}.hti-moments svg{width:12px;height:12px;vertical-align:middle}',
      '.hti .ht-pitch.v .ht-pk .nm{font-size:12px;padding:1px 3px;line-height:14px;max-width:96px}.hti .ht-pitch.v .ht-pk.cr .nm{max-width:64px;font-size:10.5px}.hti-off{margin-top:8px;display:grid;gap:3px}.hti-off h5{margin:0 0 2px;font-size:12px;color:var(--mu);font-weight:700}.hti-offr{display:grid;grid-template-columns:38px minmax(0,1fr) auto;gap:8px;align-items:center;font-size:13px}.hti-offr span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hti-offr small{color:var(--mu);font-size:11.5px;white-space:nowrap}.hti-offr .ht-r{justify-self:start;min-width:32px;padding:1px 5px;border-radius:5px;font-size:12px;text-align:center;font-weight:800}.hti-keys{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:2px 6px;font-size:12px;line-height:16px;margin-top:6px}.hti-keys span{display:flex;gap:4px;overflow-wrap:anywhere}.hti-keys b{color:#ffdc87;flex:none}.hti .ht-pitch.v:has(+.hti-keys){max-height:410px}.hti .ht-r.g{background:#166737;color:white}.hti .ht-r.o{background:#895213;color:white}',
      '.hti .hti-tr,.hti .hti-shr,.hti .hti-cr{height:auto}.hti .hti-tr{min-height:24px;font-size:12px}.hti .hti-shr{min-height:22px}.hti .hti-cr{min-height:17px;grid-template-columns:44px minmax(0,1fr) 38px 32px;gap:4px}.hti .hti-cr em{white-space:nowrap}.hti :is(.hti-tr span,.hti-shr span,.hti-cr span,.hti-t2 h5,.ftk-t b,.fti-sl span){white-space:normal;overflow:visible;overflow-wrap:anywhere;text-overflow:clip;line-height:1.25}',
      '.hti .hti-st>.t:first-child{flex-wrap:wrap;gap:4px}.hti .hti-st>.t:first-child span:first-child{white-space:nowrap}.hti :is(h4 small,.hti-t2 h5,.hti-note,.hti-pln,.hti-av2 figcaption,.fth-t small,.hti-mvp small,.hti-fl>.t:first-child small){font-size:12px}.hti .hti-fl>.t:first-child .hti-lg{font-size:12px!important}.hti .hti-fl>.t:first-child small{display:inline}.hti .fti-sl{height:auto;min-height:24px}',
      '#toasts.ht-hide{display:none!important}',   /* qa523b-v1 */
      '.ht-tone.rec:after{content:"추천";position:absolute;top:-8px;right:-4px;font-size:9px;background:var(--uic5_15_2, #3ccf7a);color:var(--uin9, #06210f);border-radius:6px;padding:0 4px;font-weight:800}',
      '.ht-half{position:absolute;left:50%;top:0;bottom:0;border-left:1px solid #ffffff26}.ht-circ{position:absolute;left:50%;top:50%;width:70px;height:70px;margin:-35px 0 0 -35px;border:1px solid #ffffff26;border-radius:50%}.ht-box1,.ht-box2{position:absolute;top:26%;height:48%;width:8%;border:1px solid #ffffff26}.ht-box1{left:-1px;border-left:0}.ht-box2{right:-1px;border-right:0}.ht-shape{position:absolute;right:8px;bottom:6px;font-size:11px;font-weight:800;color:#ffffffb0;background:#0007;border-radius:6px;padding:2px 7px}',
      '.ht-col>h3{font-size:18px;font-weight:800;letter-spacing:-.2px}.ht-col>h3 small{font-size:12px}.ht-talkh{font-size:13px;font-weight:800;color:var(--tx);margin:4px 0 2px}.ht-talkh small{color:var(--mu);font-weight:500;margin-left:6px}',
      '.ht-said{display:flex;align-items:center;gap:10px;margin:0 0 10px;padding:10px 14px;border-radius:12px;background:linear-gradient(90deg,#4ea1ff2e,#4ea1ff0a);border:1px solid #4ea1ff77}.ht-said .k{font-size:12px;font-weight:700;color:var(--uic8_16_1, #9cc9ff);white-space:nowrap}.ht-said b{font-size:17px;font-weight:800;color:#fff;flex:1}',
      '.ht-stg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px;margin:6px 0 8px}.ht-stc{border:1px solid var(--ln);border-radius:10px;padding:5px;display:flex;flex-direction:column;gap:3px}.ht-stc.on{border-color:#4ea1ff88}.ht-sth{font-weight:800;font-size:13.5px;padding:2px 4px 3px;cursor:pointer}.ht-sth em{font-style:normal;font-size:10px;color:var(--uic3_18_1, #ffd166);margin-left:4px}.ht-sm{justify-content:flex-start;width:100%;font:inherit;font-size:13.5px;font-weight:600;line-height:1.35;text-align:left;color:var(--tx);background:transparent;border:1px solid transparent;border-radius:7px;padding:4px 6px;cursor:pointer;display:flex;gap:6px;align-items:flex-start}.ht-sm:hover{background:#ffffff0d}.ht-sm.on{border-color:var(--uic8_14_2, #4ea1ff);background:#4ea1ff33;font-weight:800;box-shadow:0 0 0 1px var(--uic8_14_2, #4ea1ff)}.ht-sm.pk{background:#ffd16612}.ht-sm .tx{flex:1;text-align:left}.ht-sm i{font-style:normal;margin-left:auto;font-size:10.5px;white-space:nowrap;display:flex;gap:4px}.ht-sm i .g{color:var(--uic5_15_2, #3ccf7a)}.ht-sm i .r{color:var(--uic2_16_1, #ff9a3c)}.ht-grp{display:inline-flex;align-items:center;gap:5px;font-size:12px;margin-right:8px}.ht-grp small{color:var(--mu)}',
      '.ht-lines{display:grid;gap:5px;margin:7px 0 8px}.ht-line{font:inherit;text-align:left;color:var(--tx);background:transparent;border:1px solid var(--ln);border-radius:10px;padding:7px 10px;display:flex;align-items:center;gap:8px;cursor:pointer}.ht-line.on{border-color:var(--uic8_14_2, #4ea1ff);background:#4ea1ff18}.ht-line i{font-style:normal;margin-left:auto;font-size:11px;color:var(--mu);white-space:nowrap}',
      '.ht-re{font-size:11px;padding:1px 7px;border-radius:9px;font-weight:700;white-space:nowrap}.ht-re.good{background:#3ccf7a22;color:var(--uic5_17_1, #7fe0a6)}.ht-re.mid{background:#8a98ad22;color:var(--uin33, #b8c3d3)}.ht-re.warn{background:#ff9a3c22;color:var(--uic2_17_1, #ffb27a)}.ht-re.bad{background:#ff6b6b22;color:var(--uic1_16_1, #ff9a9a)}',
      '.ht-pl{width:100%;border-collapse:collapse}.ht-pl td{padding:5px 4px;border-top:1px solid var(--uin11, #1c2a40);vertical-align:middle;font-size:12.5px}.ht-pl .th td{color:var(--mu);font-size:11px;border-top:0;padding-bottom:2px}.ht-pl tr.inj{background:#ff6b6b10}',
      '.ht-pl td.nm{white-space:nowrap}.ht-pl td.nm .face{width:20px;height:20px;border-radius:50%;vertical-align:middle;margin-right:6px;display:inline-block}.ht-pl td.nm b{font-weight:700}',
      '.ht-ps{display:inline-block;min-width:32px;text-align:center;font-size:11px;font-weight:700;color:var(--mu);background:#0006;border-radius:6px;padding:2px 4px}',
      '.ht-rt{font-weight:800;border-radius:6px;padding:2px 6px;font-size:12px}.ht-rt.g{background:var(--uic5_11_1, #2f8a4e)}.ht-rt.o{background:var(--uic2_12_1, #b5782a)}.ht-rt.r{background:var(--uic1_10_1, #a63a3a)}',
      '.ht-stm{display:inline-block;width:42px;height:6px;border-radius:4px;background:var(--uin12, #22304a);vertical-align:middle;overflow:hidden;margin-right:4px}.ht-stm u{display:block;height:100%}.ht-pl small{color:var(--mu);font-size:10.5px}',
      '.ht-pl td.md{color:var(--mu);font-size:12px;white-space:nowrap}.ht-pl td.ht-mv{white-space:nowrap}.ht-pl td.ht-mv span:not(.ht-re){color:var(--mu);margin:0 2px}.ht-pl td.ht-mv .ht-re{margin-left:4px}',
      '.ht-why{display:block;font-size:10.5px;color:var(--uic3_17_1, #f3c477);margin:1px 0 0 26px}.ht-yc{display:inline-block;width:8px;height:11px;background:var(--uic3_17_2, #f5c518);border-radius:2px;vertical-align:-1px}.ht-inj{font-style:normal;color:var(--uic1_14_2, #ff6b6b);font-weight:800;font-size:11px}',
      '.ht-sel{font:inherit;font-size:12px;background:transparent;color:var(--mu);border:1px solid var(--ln);border-radius:8px;padding:3px 6px;cursor:pointer;max-width:150px}.ht-sel.on{border-color:var(--uic8_14_2, #4ea1ff);color:var(--uin36, #cfe4ff)}.ht-sel option{background:var(--uin9, #121c2c);color:var(--uin38, #e8eef7)}.ht-pl .ln{display:block;color:var(--uic8_16_1, #9cc8ff);font-size:11px;margin-top:2px}',
      '.ht-hint{color:var(--mu);font-size:11px;margin:8px 0}',
      '.ht-hist{margin-top:4px}',
      '.ht-pitch{position:relative;height:370px;border-radius:12px;background:repeating-linear-gradient(90deg,var(--uic5_6_0, #14381f) 0 40px,var(--uic5_6_0, #163d22) 40px 80px);border:1px solid var(--uic5_8_0, #2b5a37);overflow:hidden;margin-bottom:10px}',
      '.ht-pitch:before{content:"";position:absolute;inset:10px;border:1.5px solid #ffffff30;border-radius:4px}.ht-pitch:after{content:"";position:absolute;top:10px;bottom:10px;left:50%;border-left:1.5px solid #ffffff30}',
      '.ht-pk{position:absolute;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:1px;font-size:10.5px;font-weight:700;text-shadow:0 1px 2px #000;z-index:1;cursor:default}',
      '.ht-pk .d{position:relative;width:28px;height:28px;border-radius:50%;background:#ae303f;color:#fff;border:2px solid #fff;display:grid;place-items:center;font-size:8.5px;letter-spacing:-.3px;white-space:nowrap}.ht-pk .d{width:32px;height:32px;font-size:9px;z-index:2}.ht-pk .d>*{position:absolute;font-style:normal;line-height:1}.ht-pk .ht-r.br{top:-9px;right:-22px;font-size:10px;font-weight:800;padding:2px 4px;border-radius:6px;box-shadow:0 1px 3px #0009;text-shadow:none}.ht-pk .d .cd{top:-6px;left:-7px;width:8px;height:11px;border-radius:2px;box-shadow:0 1px 2px #000a}.ht-pk .d .cd.y{background:var(--uic3_17_2, #f5c518)}.ht-pk .d .cd.r{background:var(--uic1_12_2, #e5333b)}.ht-pk .d .bg,.ht-pk .d .ba{bottom:-6px;display:flex}.ht-pk .d .bg{left:-9px;flex-direction:row-reverse}.ht-pk .d .ba{right:-9px}.ht-pk .d .bg svg,.ht-pk .d .ba svg{width:14px;height:14px;filter:drop-shadow(0 1px 1.5px #000c)}.ht-pk .d .bg svg+svg{margin-right:-7px}.ht-pk .d .ba svg+svg{margin-left:-7px}.ht-pk .d .bj{top:-7px;right:-8px;color:var(--uic1_14_2, #ff6b6b);font-size:12px}.ht-pk .d .bi{right:-12px;top:-6px;background:var(--uic5_15_2, #3ccf7a);color:var(--uin9, #06210f);border-radius:50%;width:15px;height:15px;display:grid;place-items:center;font-size:11px;font-weight:900}.ht-pk .nm{margin-top:4px;background:#0b1220cc;border-radius:5px;padding:1px 5px;font-size:11px}',
      '.ht-pk .ht-r{font-style:normal;font-size:9.5px;border-radius:4px;padding:0 4px}.ht-r.g{background:var(--uic5_11_1, #2f8a4e)}.ht-r.o{background:var(--uic2_12_1, #b5782a)}.ht-r.r{background:var(--uic1_10_1, #a63a3a)}.ht-r.in{background:var(--uic5_15_2, #3ccf7a);color:var(--uin9, #06210f)}',
      '.ht-pk.sw .d{background:var(--uic5_15_2, #3ccf7a);color:var(--uin9, #06210f)}.ht-pk.sw .nm{color:var(--uic5_17_1, #7fe0a6)}.ht-pk s{font-size:9.5px;color:var(--uic1_16_1, #ff9a9a)}.ht-pk.inj .d{background:#952d26}',
      '.ht-ov.picking .ht-pk{cursor:pointer}.ht-ov.picking .ht-pk .d{box-shadow:0 0 0 3px #4ea1ff88;animation:htPk 1s infinite alternate}@keyframes htPk{to{box-shadow:0 0 0 6px #4ea1ff33}}',
      '.ht-rec{border:1px solid var(--ln);border-radius:10px;padding:7px 9px;margin-bottom:6px;display:flex;align-items:center;gap:7px;background:var(--cd2);white-space:nowrap;flex-wrap:wrap}.ht-rec.on{border-style:dashed;border-color:var(--uic8_14_2, #4ea1ff)}',
      '.ht-rec .o{color:var(--uic1_15_1, #ff8f8f);font-weight:700}.ht-rec .i{color:var(--uic5_17_1, #7fe0a6);font-weight:700}.ht-rec small{color:var(--mu);font-weight:500}',
      '.ht-chip{font-size:11px;border-radius:9px;padding:1px 7px;background:#8a98ad22;color:var(--uin35, #c9d4e4)}.ht-chip.r{background:#ff6b6b22;color:var(--uic1_16_1, #ff9a9a)}.ht-chip.y{background:#f0b04a22;color:var(--uic3_17_1, #f3c477)}.ht-chip.b{background:#4ea1ff22;color:var(--uic8_16_1, #9cc8ff)}',
      '.ht-btn{margin-left:auto;font:inherit;background:var(--uic8_14_2, #4ea1ff);color:var(--uin8, #06162b);font-weight:800;border:0;border-radius:8px;padding:5px 11px;font-size:12px;cursor:pointer}.ht-btn.g{background:transparent;border:1px solid var(--ln);color:var(--mu)}',
      '.ht-sub-h{color:var(--mu);font-size:12px;margin:4px 0}',
      '.ht-bench{display:grid;grid-template-columns:1fr 1fr;gap:5px}.ht-bn{font:inherit;color:var(--tx);background:transparent;border:1px solid var(--ln);border-radius:8px;padding:5px 7px;display:flex;align-items:center;gap:6px;font-size:12px;cursor:pointer;text-align:left}.ht-bn em{margin-left:auto;font-style:normal;font-size:11px}.ht-bn.pick{border-color:var(--uic8_14_2, #4ea1ff);background:#4ea1ff22}',
      '.ht-dots{display:inline-flex;gap:3px;vertical-align:1px}.ht-dots u{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--uic5_15_2, #3ccf7a)}.ht-dots u.u{background:var(--uin16, #3a465a)}.ht-dots u.q{background:var(--uic8_14_2, #4ea1ff)}',
      '.ht-opp{margin-top:10px}.ht-opp p{margin:2px 0;font-size:12px;color:var(--uin36, #cfe4ff)}.ht-opp b{color:#fff}',
      '.ht-subs .ht-box:last-child{margin-top:10px}.ht-bar{display:flex;height:10px;border-radius:6px;overflow:hidden;margin:6px 0;background:var(--uin12, #22304a)}.ht-bar u{display:block}.ht-leg{display:flex;gap:12px;font-size:11px;color:var(--mu)}',
      '.ht-sent .ht-btn{margin-left:8px;vertical-align:middle}.ht-sent{margin:0 14px 10px;border:1px dashed var(--uic8_14_2, #4ea1ff);border-radius:12px;padding:9px 12px;background:#4ea1ff12}.ht-sent p{margin:2px 0}.ht-sent .ok{color:var(--uic5_17_1, #7fe0a6)}.ht-sent .bad{color:var(--uic1_16_1, #ff9a9a)}.ht-sent ul{margin:4px 0 0;padding-left:18px;columns:2}.ht-sent li{margin:2px 0}',
      // ht-a-v1
      '.ht-pop.hta{width:min(1540px,94vw)}.hta .ht-scroll{padding:10px 12px 12px;display:grid;gap:10px;align-content:start}.hta .ht-box{margin:0;padding:9px 14px}.hta .ht-box h4{margin:0 0 6px;font-size:16px;font-weight:850}.hta .ht-box h4 small{font-size:13px;margin-left:4px}.hta .ht-box .t{font-size:16px;font-weight:850}.hta .ht-box .t .hi,.hta h4 .hi{display:none}'
      + '.ht-ov .hta .hta-hero{--hc:var(--club-acc,#c81e2e);position:relative;display:block;padding:12px 22px 14px;min-height:134px;color:#fff;border:0;overflow:hidden;background:repeating-linear-gradient(115deg,rgba(255,255,255,.04) 0 2px,transparent 2px 20px),linear-gradient(100deg,color-mix(in srgb,var(--hc) 78%,#000) 0,color-mix(in srgb,var(--hc) 42%,#000) 34%,#1a1416 64%,#15161a 100%);border-bottom:4px solid #f2b134}'
      + '.hta-k{display:flex;gap:10px;align-items:center;font-size:14px;font-weight:700;color:#f0e2df}.hta-k .ht-tag{background:#f2b134;color:#1d1403;font-weight:900;border-radius:4px;padding:3px 10px;font-size:14px}'
      + '.hta-sc{display:flex;align-items:center;gap:24px;margin-top:6px;max-width:calc(100% - 300px)}.hta-t{display:flex;align-items:center;gap:12px;font-size:23px;font-weight:900;letter-spacing:-.6px;color:#d6d6d6;min-width:0}.hta-t b{overflow-wrap:anywhere;word-break:keep-all;line-height:1.15}.hta-t.me{color:#fff}.hta-t .logo{width:50px;height:50px;flex:none;object-fit:contain}.hta-n{display:flex;align-items:center;flex:none;font-size:84px;font-weight:900;letter-spacing:-4px;line-height:.95;font-variant-numeric:tabular-nums;text-shadow:0 8px 30px #0009}.hta-n i{font-style:normal;opacity:.4;margin:0 .14em}'
      + '.hta-mv{position:absolute;right:58px;bottom:11px;display:flex;align-items:center;gap:16px}.hta-mv>div{display:grid;justify-items:end}.hta-mv em{font-style:normal;font-size:12.5px;font-weight:900;color:#1d1403;background:#f2b134;border-radius:4px;padding:2px 8px}.hta-mv b{font-size:22px;font-weight:900;margin-top:5px;color:#fff}.hta-mv strong{font-size:42px;font-weight:900;line-height:1;color:#f2b134;font-variant-numeric:tabular-nums}.hta-ph{width:112px;height:112px;border-radius:50%;overflow:hidden;box-shadow:0 0 0 4px #f2b134;background:#0006;display:grid;place-items:center;flex:none}.hta-ph>*{width:100%!important;height:100%!important;border-radius:0!important;object-fit:cover}.hta-hero .ht-x{position:absolute;right:14px;top:12px;color:#fff}'
      + '.hta-g{display:grid;grid-template-columns:minmax(0,1.32fr) minmax(0,1fr);gap:10px}.hta-r{display:grid;gap:10px;grid-template-rows:auto 1fr;min-width:0}.hta-b{display:grid;grid-template-columns:minmax(0,1.32fr) minmax(0,.5fr) minmax(0,.5fr);gap:10px}'
      + '.hta .hti-xi{display:flex;flex-direction:column}.hta .ht-pitch{flex:1;height:auto;min-height:372px;border-radius:6px;margin:0;background:repeating-linear-gradient(90deg,#1b4a30 0 10%,#184329 10% 20%)}.hta .hti-pl{transform:translateY(-10px)}'
      + '.hta .ht-pk .d{width:44px;height:44px;border:3px solid #8f959d;background:#23272c;font-size:12px}.hta .ht-pk .d.g{border-color:#36b174}.hta .ht-pk .d.o{border-color:#d79a34}.hta .ht-pk .d.r{border-color:#d65348}.hta .ht-pk .fc{inset:0;border-radius:50%;overflow:hidden}.hta .ht-pk .fc>*{width:100%!important;height:100%!important;border-radius:0!important;object-fit:cover}.hta .ht-pk .ht-r.br{font-size:13px;top:0;right:-22px;padding:3px 5px;z-index:3}.hta .ht-pk .nm{font-size:13.5px;max-width:none;padding:1px 6px}.hta .hti-cd{width:44px;height:4px}.hta .ht-pk .d .cd{width:11px;height:15px;z-index:3}.hta .ht-pk .d .bj{z-index:3}'
      + '.hta .hti-st .ht-sbs{gap:2px}.hta .hti-st .ht-sb{height:24px;font-size:14px;grid-template-columns:54px minmax(0,1fr) 74px minmax(0,1fr) 54px;gap:8px}.hta .ht-sb>b{font-size:17px;font-weight:850;white-space:nowrap}.hta .ht-sb.ht-proof{box-shadow:none;background:#ffffff0f}.hta .ht-sb .ht-tr{height:10px;border-radius:2px}.hta .ht-sb .ht-tr i{border-radius:2px}.hta [data-stat=FoulsMade],.hta [data-stat=Offsides]{display:none}.hta .hti-ver{display:none}'
      + '.hta .xgc-pl{height:76px}.hta .xgc-lg{display:flex;flex-wrap:wrap;gap:2px 22px}'
      + '.hta-pl{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.hta-pl>div{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:2px 10px;background:#ffffff0d;border-radius:5px;padding:9px 14px}.hta-pl span{font-size:15px;font-weight:700}.hta-pl b{font-size:28px;font-weight:900;line-height:1.1;white-space:nowrap}.hta-pl small{font-size:16px}.hta-pl>div,.hta-pl>div>*{color:#fff}.hta-pl .up{background:#1c5b3c}.hta-pl .up small{color:#8ff0bd}.hta-pl .dn{background:#5b2320}.hta-st{display:flex;flex-direction:column}.hta-pl{flex:1}.hta-pl .dn small{color:#ffb3aa}.hta-nt{display:flex;flex-wrap:wrap;gap:3px 18px;margin:8px 0 0;font-size:13.5px;color:var(--mu)}.hta-nt .i{color:#ff8b80}.hta-nt .y{color:#f5c518}'
      + '.hta-p{display:grid;grid-template-columns:38px minmax(0,1fr) auto;gap:10px;align-items:center;min-height:36px}.hta-f{width:32px;height:32px;border-radius:50%;overflow:hidden;background:#0005;display:grid;place-items:center}.hta-f>*{width:100%!important;height:100%!important;border-radius:0!important;object-fit:cover}.hta-p b{display:block;font-size:15px;overflow-wrap:anywhere;line-height:1.2}.hta-p small{font-size:12.5px;color:var(--mu)}.hta-p strong{font-size:20px;font-weight:900;background:none}.hta-p .g{color:#5fdc9b}.hta-p .o{color:#f2b950}.hta-p .r{color:#ff8b80}'
      + '.ht-ov.hta-in .hta-n b{animation:htaPop .55s cubic-bezier(.2,1.3,.4,1) both}.ht-ov.hta-in .hta-mv{animation:htaR .5s .15s ease-out both}.ht-ov.hta-in .hta .ht-sb i{animation:htaW .7s .1s ease-out both;transform-origin:right}.ht-ov.hta-in .hta .ht-sb .ht-r2 i{transform-origin:left}.ht-ov.hta-in .hta .ht-pk{animation:htaF .4s .2s ease-out both}@keyframes htaPop{from{opacity:0;transform:translateY(26px)}}@keyframes htaR{from{opacity:0;transform:translateX(40px)}}@keyframes htaW{from{transform:scaleX(0)}}@keyframes htaF{from{opacity:0}}@media (prefers-reduced-motion:reduce){.ht-ov.hta-in *{animation:none!important}}'
      + '@media (max-width:1100px){.hta-g,.hta-b{grid-template-columns:minmax(0,1fr)}.hta-sc{max-width:100%}.hta-mv{position:static;justify-content:flex-end;margin-top:8px}}',
      // ht-70-v1 (jacob 12-23 '하프타임 리포트 사이즈 30퍼 줄이자'): the half-time window at 70 % of its old width and height. The margins, faces and big
      // numbers shrink, the small letters do not (12 px or more at every window size), and all six blocks still show without scrolling.
      '.ht-pop.hti.hta{zoom:1;width:clamp(900px,72vw,1080px);max-width:97vw}@media (min-width:1600px) and (min-height:900px){.ht-pop.hti.hta{zoom:1.2;width:1080px}}@media (min-width:2200px) and (min-height:1200px){.ht-pop.hti.hta{zoom:1.4}}@media (min-width:2500px) and (min-height:1200px){.ht-pop.hti.hta{zoom:1.5}}'
      + '.hta .ht-scroll{padding:8px;gap:8px}.hta .ht-box{padding:6px 10px 8px}.hta .ht-box h4,.hta .ht-box .t{margin:0 0 4px;font-size:13.5px;line-height:18px;padding-top:2px;padding-bottom:2px}.hta .ht-box h4 small{font-size:12px}'
      + '.ht-ov .hta .hta-hero{min-height:0;padding:7px 16px 8px;border-bottom-width:3px}.hta-k{font-size:12px;gap:8px}.hta-k .ht-tag{font-size:12px;padding:1px 8px}.hta-sc{margin-top:0;gap:16px;max-width:calc(100% - 250px)}.hta-t{font-size:18px;gap:8px}.hta-t .logo{width:34px;height:34px}.hta-n{font-size:50px;letter-spacing:-2px}'
      + '.hta-mv{right:46px;bottom:7px;gap:10px}.hta-mv>div{grid-template-columns:auto auto;align-items:center;column-gap:8px}.hta-mv em{grid-column:1/-1;font-size:12px;padding:1px 7px}.hta-mv b{font-size:16px;margin-top:0}.hta-mv strong{font-size:28px}.hta-ph{width:62px;height:62px;box-shadow:0 0 0 3px #f2b134}.hta-hero .ht-x{right:8px;top:6px}'
      + '.hta-g,.hta-b{gap:8px}.hta-r{gap:8px;grid-template-columns:minmax(0,1fr)}.hta-g>*,.hta-r>*{min-width:0}.hta .ht-box h4{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hta .ht-pitch{min-height:286px}.hta .hti-pl{transform:translateY(-7px)}.hta .ht-pk .d{width:31px;height:31px;border-width:2px}.hta .ht-pk .ht-r.br{font-size:12px;line-height:14px;right:-21px;top:-1px;padding:1px 4px}.hta .ht-pk .nm{font-size:12px;line-height:14px;padding:0 5px;max-width:92px}.hta .hti-cd{width:32px;height:3px}.hta .ht-pk .d .cd{width:8px;height:11px}.hta .ht-shape{font-size:12px}'
      + '.hta .hti-st .ht-sbs{gap:1px}.hta .hti-st .ht-sb{height:18px;font-size:12px;gap:6px;grid-template-columns:44px minmax(0,1fr) 62px minmax(0,1fr) 44px}.hta .ht-sb>b{font-size:13.5px}.hta .ht-sb .ht-tr{height:7px}'
      + '.hta .xgc-pl{height:58px}.hta-pl{gap:8px;align-content:start;grid-auto-rows:minmax(50px,auto)}.hta-pl>div{padding:4px 10px}.hta-pl span{font-size:13px}.hta-pl b{font-size:20px}.hta-pl small{font-size:13px}.hta-nt{margin-top:5px;font-size:12px}'
      + '.hta-p{grid-template-columns:22px minmax(0,1fr) auto;gap:8px;min-height:24px}.hta-f{width:22px;height:22px}.hta-p>span+span{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 6px;min-width:0}.hta-p b{font-size:13px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.hta-p small{font-size:12px;white-space:nowrap}.hta-p strong{font-size:15px}'
      + '.hta .xgc-y em,.hta .xgc-ax,.hta .xgc-fb::before,.hta .xgc-gs small,.hta .xgc-tm>em{font-size:12px}.hta .xgc-ax{height:16px}@media (max-width:1499px){.hta-b>.ht-box:not(.hta-st) h4 small{display:none}.hta-pl>div{padding:4px 8px;gap:2px 5px}.hta-pl span{font-size:12px;letter-spacing:-.3px}}@media (min-width:930px) and (max-width:1100px){.hta-g{grid-template-columns:minmax(0,1.32fr) minmax(0,1fr)}.hta-b{grid-template-columns:minmax(0,1.32fr) minmax(0,.5fr) minmax(0,.5fr)}.hta-sc{max-width:calc(100% - 250px)}.hta-mv{position:absolute;margin-top:0}}@media (max-height:700px){.hta .ht-scroll{padding:6px;gap:6px}.hta .ht-box{padding:4px 10px 6px}.hta .ht-pitch{min-height:240px}.hta .xgc-pl{height:48px}}',
      // ft-70-v1 (jacob 12-23 '고틴것 사이즈가좋다', after the picture of the full-time report at 70 %): the full-time window follows the half-time one
      '.ht-pop.hti.fti2{zoom:1;width:clamp(900px,72vw,992px);max-width:97vw}@media (min-width:1600px) and (min-height:900px){.ht-pop.hti.fti2{zoom:1.12;width:992px}}@media (min-width:2200px) and (min-height:1200px){.ht-pop.hti.fti2{zoom:1.25}}@media (min-width:2500px) and (min-height:1200px){.ht-pop.hti.fti2{zoom:1.4}}'
      + '.fti2 .ht-hd{padding:6px 14px;gap:12px}.fti2 .ht-sc{font-size:19px}.fti2 .ht-sc .n{font-size:28px;padding-top:1px;padding-bottom:1px}.fti2 .ht-sc .logo{width:30px;height:30px}.fti2 .fth-t{gap:3px 6px}.fti2 .fth-t .ht-tag{font-size:12px;padding:1px 8px}.fti2 .fth-r{font-size:12px}'
      + '.fti2 .ht-scroll{padding:0}.fti2-m{grid-template-columns:300px minmax(0,1fr);gap:8px;padding:8px}.fti2-l,.fti2-r{gap:8px}.fti2 .ht-box{padding:6px 10px 8px}.fti2 .ht-box h4{margin:0 0 4px;font-size:13.5px;line-height:18px;padding-top:2px;padding-bottom:2px}.fti2 .ht-box h4 small{font-size:12px}'
      + '.fti2 .ftk,.ftk-x2,.ftk-b{gap:8px}.fti2 .ftk-t{padding:7px 12px 8px;gap:1px}.fti2 .ftk-t b{font-size:20px}.fti2 .ftk-t b em{font-size:14px}.fti2 .ftk-t span{font-size:12.5px;line-height:1.35}'
      + '.fti2 .ftk-b .fti-sl{font-size:13px;min-height:22px}.fti2 .ftk-b .fti-s3 h5{font-size:12px;margin-bottom:2px}.fti2 .hti-tr{min-height:22px;font-size:12.5px}.fti2 .ht-r{font-size:12px}.fti2 .hti-bn,.fti2 .ht-ev{font-size:12px}'
      + '.fti2 .ftk{grid-template-columns:minmax(0,1.08fr) minmax(0,1.16fr) minmax(0,.9fr)}.ftk-x2{grid-template-columns:minmax(0,1.85fr) minmax(0,1fr)}.ftk-x2 .hti-top .hti-t2{gap:6px;grid-template-columns:minmax(0,1.3fr) minmax(0,1fr)}.fti2 .hti-tr{gap:5px}'
      + '.fti2 .ht-pk .d{width:29px;height:29px;font-size:10.5px;border-width:2px}.fti2 .ht-pk .d span{font-size:10.5px;letter-spacing:-.4px}.fti2 .ht-pk .nm{font-size:12px;line-height:14px;margin-top:2px;padding:0 5px;max-width:84px}.fti2 .ht-pk .ht-r.br{font-size:12px;line-height:14px;padding:0 4px;z-index:2}.fti2 .ht-pk .ht-r.br i{font-size:12px}.fti2 .ht-shape{font-size:12px}.fti2 .ht-shape span{font-size:12px}'
      + '.fti2 :is(.hti-offr small,.xgc-y em,.xgc-ht,.xgc-ht span,.xgc-ax span,.xgc-gs small,.fti-sl em,.hti-ax span){font-size:12px}.fti2 .hti-tr small{font-size:11px}.fti2 :is(.hti-tr span,.fti-sl span){white-space:nowrap;overflow:hidden;text-overflow:ellipsis}@media (max-width:1300px),(max-height:700px){.fti2 .hti-tr,.fti2 .ftk-b .fti-sl{font-size:12px}.fti2-m{padding:6px;gap:6px;grid-template-columns:280px minmax(0,1fr)}.fti2-l,.fti2-r{gap:6px}.fti2 .fti2-l .ht-pitch{height:382px}}'
      + '.fti2>.ht-ft{padding:5px 12px}.fti2>.ht-ft .ht-cb{min-height:26px;font-size:12.5px;padding-top:3px;padding-bottom:3px}',
      '.ht-ft{display:flex;align-items:center;gap:12px;padding:11px 16px;border-top:1px solid var(--ln);background:color-mix(in srgb,var(--bg,var(--uin7, #0b1220)) 80%,var(--uin11, #1b2a44));flex-wrap:wrap}',
      '.ht-steps{display:flex;gap:6px}.ht-steps span{font-size:12px;border-radius:20px;padding:4px 10px;background:#8a98ad22;color:var(--mu);font-weight:700}.ht-steps span.ok{background:#3ccf7a22;color:var(--uic5_17_1, #7fe0a6)}',
      '.ht-clk{font-size:12px;color:var(--mu)}',
      '.ht-go{margin-left:auto;font:inherit;background:var(--uic1_14_2, #ff5d6c);color:#fff;font-weight:800;border:0;border-radius:10px;padding:10px 20px;font-size:14px;cursor:pointer}.ht-go[disabled]{opacity:.6}',
      '.ht-k{border:1px solid var(--uic8_14_2, #4ea1ff);background:linear-gradient(90deg,var(--uin10, #0f2440),var(--card,var(--uin9, #121c2c)));border-radius:12px;padding:9px 12px;margin:0 0 10px;font-size:12.5px}.ht-kh{display:flex;align-items:center;gap:6px;font-size:13.5px;margin-bottom:4px}.ht-kx{margin-left:auto;background:none;border:0;color:var(--muted,var(--uin27, #8a98ad));cursor:pointer}',
      '.ht-kr{padding:4px 0;border-top:1px solid var(--uin11, #1c2a40)}.ht-kr .r{color:var(--uic1_16_1, #ff9a9a)}.ht-kr .g{color:var(--uic5_17_1, #7fe0a6)}.ht-kr small{color:var(--muted,var(--uin27, #8a98ad))}.ht-kadv b{color:var(--uic0_16_1, #ff8fb0)}',
      '.ht-packs{margin:-2px 0 8px}.ht-pk2{font:inherit;font-size:11.5px;border:1px solid var(--ln);background:transparent;border-radius:8px;padding:3px 9px;color:var(--mu);cursor:pointer}.ht-pk2.on{border-color:var(--uic3_18_1, #ffd75e);color:var(--uic3_19_1, #ffe9a8);background:#ffd75e1a;font-weight:700}.ht-pk2.lock{opacity:.6}.ht-pk2 small{color:var(--uic3_18_1, #ffd75e)}',
      '.qs-htb{font:inherit;font-size:11px;border:1px solid var(--uic1_14_2, #ff5d6c);background:#ff5d6c22;color:#fff;border-radius:8px;padding:3px 8px;cursor:pointer;font-weight:700}',
      // v5.19 one page (jacob): key moments in the top bar, flow + numbers above 교체·전술, the talk moves up
      '.ht-hd{padding:8px 18px;gap:14px}.ht-kmh{display:grid;grid-template-columns:auto minmax(0,1fr);grid-template-rows:auto auto;gap:2px 10px;align-items:center}.ht-kmh .t{grid-row:1/3}.ht-kmh .ht-tl{height:26px;margin:0 6px}.ht-kmh .ht-kc{flex-wrap:nowrap;overflow:hidden}.ht-kmh .ht-kc span{white-space:nowrap}',
      '.ht-fs{display:grid;grid-template-columns:minmax(150px,.62fr) minmax(0,1.38fr);gap:8px;margin:0 0 10px}.ht-fs .ht-mbars{height:56px}.ht-fs .ht-sbs{grid-template-columns:1fr;gap:1px}.ht-fs .ht-sb{font-size:11px;grid-template-columns:30px 1fr auto 1fr 30px}.ht-fs .ht-box{padding:6px 10px}',
      '.ht-fs .ht-sb:nth-child(n+8){display:none}.ht-mh{display:grid;grid-template-columns:1fr 1fr;gap:8px}.ht-mh>.ht-box{margin:0}.ht-subs .ht-pitch{height:300px}.ht-bench{grid-template-columns:repeat(3,minmax(0,1fr))}.ht-bn{padding:4px 6px;font-size:11.5px}',
      '.ht-pl td{padding:3px 4px}.ht-pl select{padding:2px 4px}'
    ].join('\n');
    s.textContent += `
html[data-yg-set="g"] body:not(.ysw-ovset,[class*="ysk-ovset-"]) .ht-pop.hti {
  --ln:var(--yg-rule);--mu:var(--yg-sub);--tx:var(--yg-ink);--cd:var(--yg-paper);--cd2:var(--yg-inset);
  --uic1_11_2:var(--yg-key);--uic8_14_2:var(--yg-away);--uic8_16_1:var(--yg-away);--uin12:var(--yg-track);
  background:var(--yg-paper);color:var(--tx);box-shadow:none;border:2px solid var(--yg-rim);border-radius:var(--yg-r);
  .ht-hd {background:var(--yg-head)}
  .ht-tag {display:inline-flex;align-items:center;gap:8px;font-size:14px;white-space:nowrap;
    font-weight:850;background:none;color:var(--tx);padding:0}
  .ht-tag::before {content:"";display:block;width:28px;height:10px;background:var(--yg-lamps)}
  .ht-sc .n {background:var(--yg-key);color:var(--yg-inv);font-weight:900;font-variant-numeric:tabular-nums}
  .ht-box {background:var(--yg-inset);border-color:var(--ln);border-radius:var(--yg-r)}
  .ht-box h4 {color:var(--tx)}
  .ht-box .t,.hti-xgl,.hti-xgl .ht-mu,.hti-ax,.ht-cb,.hti-cr em,.fti-s3 h5 {font-size:12px}
  .ht-sb .ht-tr,.hti-cr i {background:var(--yg-track)}
  .ht-sb b.ht-ld,.hti-keys b,.ftk-t b,.hti-mvp b,.hti-w small.up,.fti-sl em,.ftk-ch.up,.ftk-t b em.up {color:var(--yg-key)}
  .hti-xg :is([stroke="#d4202c"],[stroke="#ff5d6c"]) {stroke:var(--yg-key)}
  .hti-xg [stroke="#4ea1ff"] {stroke:var(--yg-away)}
  .hti-xg :is([fill="#d4202c"],[fill="#ff5d6c"]) {fill:var(--yg-key)}
  .hti-xg [fill="#4ea1ff"] {fill:var(--yg-away)}
  .hti-moments .opp {color:var(--yg-away)}
  .hti-w small.dn,.ftk-t b em.dn,.ftk-ch.dn {color:var(--yg-bad)}
  .ftk-t span,.ftk-ch {color:var(--mu)}
  .ftk-ch {background:var(--yg-head)}
  .fth-r {color:var(--tx);background:var(--yg-inset)}
  .fth.w .fth-r {background:var(--yg-key);color:var(--yg-inv)}
  .fth.l .fth-r {background:var(--yg-bad);color:var(--yg-inv)}
}
html[data-yg-set="g"] body:not(.ysw-ovset,[class*="ysk-ovset-"]) .rep-fold {
  background:var(--yg-paper);color:var(--yg-ink);border-color:var(--yg-rule);box-shadow:none
}
html[data-yg-set="g"] body:not(.ysw-ovset,[class*="ysk-ovset-"]) .rep-fold b {color:var(--yg-key)}
/* own-shell-pop-v1 (jacob 12-23 "흰색테마했더니 경기중화면 이상하던데"): 깔끔 화이트 · 감독 수첩에서는 하프타임 · 경기 종료 창도 테마의 밝은 종이색 */
html[data-theme="light"][data-uiskin]:not([data-yg-set="g"]) body.own-shell.v6 #htOv .ht-pop:not([data-ovt]) {
  --bg:#fff;--bg2:#fff;--panel:#fff;--soft:#f5f5f7;--line:#dcdce1;--ink:#1d1d1f;--muted:#63636a;--faint:#6e6e73;--ov:0,0,0;color-scheme:light;
  --ok:#157a3c;--warn:#8f5600;--bad:#c4001a;
  --ln:var(--line);--mu:var(--muted);--tx:var(--ink);--cd:#fff;--cd2:var(--soft);--club-acc:var(--acc);
  --uic1_11_2:var(--acc);--uic8_14_2:#8a8a90;--uic8_16_1:#55555c;--uin12:#e3e3e8;--uin14:#dcdce1;--uin28:#8a8a90;--uin36:var(--ink);--uic5_17_1:var(--ok);--uic1_16_1:var(--bad);--uic1_15_1:var(--acc);
  background:var(--bg);color:var(--tx);border:0;box-shadow:0 30px 90px rgba(0,0,0,.3);
  .ht-hd {background:var(--soft)}
  .ht-tag {background:var(--ink);color:#fff}
  .ht-sc .n {background:none;font-weight:700}
  .fth-r {background:rgba(0,0,0,.08);color:var(--ink)}
  .ht-box {background:var(--soft);border-color:transparent}
  .ht-box>:is(h4,.t:first-child) {border-left:0;padding-left:5px;background:none}
  .ht-kmh,.hti-cr i {background:rgba(0,0,0,.07)}
  .ht-ev b,.ftk-xs .ht-ev b {background:none}
  .ht-kc b,.ht-sb b.ht-ld,.ftk-ch b {color:var(--ink)}
  .ht-cb {background:var(--acc);border-color:transparent;color:#fff}
  .ht-cb.g {background:rgba(0,0,0,.07);color:var(--ink)}
  .ftk-t.w,.ftk-t.l {background:var(--soft);border-color:transparent}
  .ftk-t span,.ftk-ch {color:var(--mu)}
  .ftk-ch {background:#fff}
  :is(.fti-sl em,.ftk-t b em.up,.ftk-ch.up,.hti-w small.up) {color:var(--ok)}
  :is(.ftk-t b em.dn,.ftk-ch.dn,.hti-w small.dn) {color:var(--bad)}
  .ht-pk .nm {color:#fff!important}
  .ht-ft {background:var(--bg)}
  .opp,.opp * {color:#55555c}
  .hta-hero {color:var(--ink);text-shadow:none;border-color:var(--line)}
  .hta-hero :is(.hta-t,.hta-k,.hta-n,.hta-mv b,.ht-x) {color:var(--ink);text-shadow:none}
  .hta-mv strong,.hta-p .o,.hta-nt .y {color:var(--warn)}
  .hta-ph {box-shadow:0 0 0 4px #fff;background:#e3e3e8}
  .hta-k .ht-tag {background:var(--ink);color:#fff}
  .ht-sb.ht-proof {background:rgba(0,0,0,.05)}
  .hta-pl>div {background:#fff}
  .hta-pl>div.up {background:#e3f3e8}
  .hta-pl>div.dn {background:#fde7e9}
  .hta-pl>div,.hta-pl>div>* {color:var(--ink)}
  .hta-pl .up small,.hta-p .g {color:var(--ok)}
  .hta-p .r,.hta-nt .i,.hta-pl .dn small {color:var(--bad)}
}
html body.own-shell .ht-ov {background:rgba(0,0,0,.34)}
`;
    document.head.appendChild(s);
  }

  // ── 위기 대응: our red card or a new injury → pause FM, bring 야고비 forward, a 10-man / replacement plan to apply here ──
  var CR = { id: null, seen: {}, open: false, ev: null, plan: null, msg: '', busy: false, oppSeen: {} };
  function crOn() { try { return localStorage.getItem('yagobi.crisis') !== 'off'; } catch (e) { return true; } }
  function hostMsg(t) { try { if (window.chrome && window.chrome.webview) { window.chrome.webview.postMessage(t); return true; } } catch (e) { } return false; }
  var LINE_K = { GK: 'gk', SW: 'def', CB: 'def', LB: 'def', RB: 'def', LWB: 'def', RWB: 'def', CDM: 'mid', DM: 'mid', CM: 'mid', LM: 'mid', RM: 'mid', CAM: 'att', LW: 'att', RW: 'att', ST: 'att', CF: 'att' };
  function lineOf(pos) { return LINE_K[pos] || 'mid'; }
  function crCtx(d, m) {
    var C = ctx(d, m), mh = C.mh, men = (mh ? m.hMen : m.aMen) || [], lu = {};
    ((d && d.lineup) || []).forEach(function (x) { if (x && x.name) lu[cleanName(x.name)] = x; });
    var reds = men.filter(function (p) { return p && p.name && p.red; }).map(function (p) { var n = cleanName(p.name), bp = ''; try { bp = Y.mcBitPos(p) || ''; } catch (e) { } return { name: n, pos: bp || (lu[n] && lu[n].pos) || 'CM', ghost: true, red: true, slot: lu[n] ? { raw: lu[n].raw || lu[n].pos, line: lu[n].line, pos: lu[n].pos } : null }; });
    var oppRed = ((mh ? m.aMen : m.hMen) || []).filter(function (p) { return p && p.red; }).length;
    var c = C.c || {}, left = c.gSubs != null ? c.gSubs - (c.pend || 0) : null;
    return { C: C, reds: reds, oppRed: oppRed, left: left };
  }
  // The plan: which sub(s) and which FM tweaks, by what was lost and the score.
  function crPlan(X, ev) {
    // cr-move-v1 (PC 12-05 찰턴: Buchanan (LB) went into Priske's ST slot, LB stayed empty): FM puts the man coming on in the slot of
    // the man going off, and a slot change can't be sent yet, so the plan says which man to drag where in FM.
    var C = X.C, s = C.us > C.ts ? 'lead' : C.us < C.ts ? 'behind' : 'draw', subs = [], tw = [], why = [], shape = '', move = null;
    var bench = C.bench.slice(), on = C.on.filter(function (p) { return !p.inj || (ev.kind === 'inj' && p.name === ev.name); });
    var pickBench = function (want) { var b = bench.filter(function (x) { return x.pos === want; })[0] || bench.filter(function (x) { return lineOf(x.pos) === lineOf(want) && x.pos !== 'GK'; })[0]; if (b) bench.splice(bench.indexOf(b), 1); return b; };
    var weakest = function (line) { return on.filter(function (p) { return lineOf(p.pos) === line && !(ev.kind === 'inj' && p.name === ev.name); }).sort(function (a, b) { return (a.rating || 6.5) - (b.rating || 6.5) || (a.cond || 100) - (b.cond || 100); })[0]; };
    var free = X.left == null ? 3 : X.left;
    if (ev.kind === 'inj') {
      var b0 = free > 0 ? pickBench(ev.pos) : null;
      if (b0) { subs.push({ out: ev.name, in: b0.name }); why.push(last(ev.name) + ' 자리에 같은 포지션 ' + last(b0.name) + ' 투입'); }
      else { why.push(free > 0 ? '같은 자리 후보가 없어요 · 가장 비슷한 선수로 바꾸거나 그대로 가야 해요' : '교체가 남지 않았어요 · ' + last(ev.name) + '는 무리 없이 뛰게 하고 팀 부담을 줄여요'); tw.push('TakeABreather'); if (free <= 0) tw.push('KeepItSimple'); }
    } else {
      var lost = lineOf(ev.pos);
      if (lost === 'gk') {
        var gk = free > 0 ? bench.filter(function (x) { return x.pos === 'GK'; })[0] : null, off = weakest('att') || weakest('mid');
        if (gk && off) { subs.push({ out: off.name, in: gk.name }); why.push('골키퍼가 꼭 있어야 해요 · ' + last(off.name) + ' 빼고 ' + last(gk.name) + ' 투입'); }
        else why.push('남은 교체나 후보 골키퍼가 없어요 · FM이 필드 선수를 골키퍼로 세워요');
      } else if (lost === 'def') {
        var off2 = weakest('att'), in2 = free > 0 ? pickBench(ev.pos) : null;
        if (off2 && in2) { subs.push({ out: off2.name, in: in2.name }); why.push('수비 한 자리를 다시 채워요 · 공격 ' + last(off2.name) + ' → 수비 ' + last(in2.name) + ' (FM에서 ' + last(in2.name) + '를 ' + ev.pos + ' 자리로 옮겨 주세요)'); move = { who: in2.name, to: ev.pos }; shape = '4-4-1'; }
        else { why.push('수비수 후보가 없거나 교체가 없어요 · 미드필더 한 명이 내려가서 메워야 해요'); shape = '4-4-1'; }
      } else if (lost === 'mid') {
        var off3 = s === 'behind' ? null : weakest('att'), in3 = off3 && free > 0 ? pickBench(ev.pos) : null;
        if (off3 && in3) { subs.push({ out: off3.name, in: in3.name }); why.push('중원을 지켜요 · 공격 ' + last(off3.name) + ' → 미드 ' + last(in3.name) + ' (FM에서 ' + last(in3.name) + '를 ' + ev.pos + ' 자리로 옮겨 주세요)'); move = { who: in3.name, to: ev.pos }; shape = '4-4-1'; }
        else { why.push(s === 'behind' ? '지고 있어서 공격 숫자는 유지해요 (4-3-2)' : '미드 후보가 없어요 · 윙어가 안쪽으로 좁혀요'); shape = s === 'behind' ? '4-3-2' : '4-4-1'; }
      } else { why.push('공격수가 빠져도 수비 숫자는 그대로라 교체 없이 버틸 수 있어요'); shape = '4-4-1'; }
      if (s === 'lead') { tw.push('LockItDown', 'KeepItSimple'); why.push('이기고 있으니 잠그고 단순하게'); }
      else if (s === 'draw') { tw.push('PressLessAggressively', 'StickToThePlan'); why.push('비기고 있으니 체력 아끼며 계획대로'); }
      else { tw.push('PressLessAggressively', 'PlayWithMoreUrgency'); why.push('지고 있으니 압박은 줄이되 공은 빨리'); }
    }
    return { subs: subs, tw: tw, why: why, shape: shape, free: free, move: move };
  }
  function crLine(ev, X) {
    var C = X.C, nm = last(ev.name), s = C.us > C.ts ? 'lead' : C.us < C.ts ? 'behind' : 'draw';
    if (ev.kind === 'inj') return X.left === 0 ? '앗, ' + nm + ' 다쳤어요 😢 교체가 없어서… 일단 무리하지 않게 해 볼게요.' : nm + ' 다쳤어요! 빨리 바꿔 줘야 해요. 같은 자리 선수 골라 뒀어요 🙏';
    return s === 'lead' ? nm + ' 퇴장이라니… 😤 그래도 이기고 있어요. 문 잠그고 버텨 봐요!' : s === 'behind' ? nm + ' 퇴장… 한 명 적어도 아직 안 끝났어요. 버티면서 기회 봐요 💪' : nm + ' 퇴장이에요. 10명이어도 비길 수 있어요, 자리부터 채워요!';
  }
  function crHtml() {
    var d = Y.state.data, m = d.liveMatch.match, X = crCtx(d, m), ev = CR.ev, P = CR.plan, C = X.C;
    C.ghosts = ev.kind === 'red' ? X.reds : [];
    var cn = (window.YG.coachName ? window.YG.coachName() : '비서');
    var title = ev.kind === 'red' ? '🟥 퇴장 · ' + esc(ev.name) + ' <small>' + esc(fmtPos642(ev.pos)) + ' · ' + ev.min + '′</small>' : '✚ 부상 · ' + esc(ev.name) + ' <small>' + esc(fmtPos642(ev.pos)) + ' · ' + ev.min + '′</small>';
    var twL = P.tw.map(function (id) { var t = TWEAKS.filter(function (x) { return x[0] === id; })[0]; return '<span class="ht-chip">' + esc(t ? t[1] : id) + '</span>'; }).join('');
    var subL = P.subs.map(function (x) { return '<div class="ht-rec on"><span class="o">↓ ' + esc(last(x.out)) + '</span> → <span class="i">↑ ' + esc(last(x.in)) + '</span></div>'; }).join('');
    return '<div class="ht-pop cr-pop"><div class="ht-hd"><span class="ht-tag">위기 대응</span>' + '<i class="yg-lab" title="실험 기능 · 아직 다듬는 중이에요 (설정 → 🧪 실험 기능)">🧪 실험</i>' + '<div class="ht-sc"><b>' + title + '</b></div><div class="ht-st"><span><b>' + C.us + ' : ' + C.ts + '</b>스코어</span><span><b>' + (X.left == null ? '?' : X.left) + '</b>남은 교체</span>' + (C.c && C.c.gStops != null ? '<span><b>' + C.c.gStops + '</b>교체 기회</span>' : '') + '</div><button class="ht-x" data-cr="close">✕</button></div>'
      + '<div class="ht-body"><div class="ht-col"><div class="ht-coach"><span class="av"></span><div><p><b class="ht-who">' + esc(cn) + '</b> ' + esc(crLine(ev, X)) + '</p></div></div>'
      + '<h3>🧩 지금 상황 <small>참고만 해요 · 바꾸는 건 FM에서</small>' + (P.shape ? ' <small>' + P.shape + '로 버티기</small>' : '') + '</h3>' + P.why.map(function (w) { return '<p class="cr-why">• ' + esc(w) + '</p>'; }).join('')
      + (subL ? '<h4 class="cr-h">🔁 생각해 볼 교체</h4>' + subL : '<p class="ht-mu">' + (P.free <= 0 ? '⛔ 교체를 다 썼어요' : '교체 없이 가요') + '</p>')
      + (twL ? '<h4 class="cr-h">🎛️ FM 전술 조정 참고</h4><div class="ht-tones">' + twL + '</div>' : '')
      + (CR.msg ? '<div class="ht-sent">' + CR.msg + '</div>' : '') + '</div>'
      + '<div class="ht-col ht-subs"><h3>📍 지금 경기장</h3>' + pitch(C, { subs: P.subs }) + '</div></div>'
      + '<div class="ht-ft"><div class="ht-steps"><span>교체와 전술은 FM에서 직접 해 주세요 · 야고비는 FM에 아무것도 보내지 않아요</span></div>' + (Y.fmFront ? '<button class="ht-cb g" data-cr="fm">🎮 FM으로</button>' : '') + '<button class="ht-cb" data-cr="close">닫기</button></div></div>';   // fm-ctl-off-v1: no 「FM에 넣기」 / 전술판
  }
  function crDraw() {
    if (!CR.open) return; css();
    var ov = document.getElementById('crOv'); if (!ov) { ov = document.createElement('div'); ov.id = 'crOv'; ov.className = 'ht-ov'; document.body.appendChild(ov); }
    ov.innerHTML = crHtml();
  }
  function crGuide(P) {   // qa523f-v1
    return '<p class="ok"><b>FM에서 직접 해 주세요</b> · FM이 멈춰 있어서 야고비는 교체를 보내지 않았어요</p><ul class="cr-todo">'
      + P.subs.map(function (x) { return '<li>🔁 <b>' + esc(last(x.out)) + '</b> 빼고 <b>' + esc(last(x.in)) + '</b> 넣기</li>'; }).join('')
      + '<li>▶ FM에서 「변경사항 적용」 → 경기 재개 · 재개되면 이 창은 저절로 닫혀요</li></ul>';
  }
  function crClose() { CR.open = false; var ov = document.getElementById('crOv'); if (ov) ov.remove(); hostMsg('pop:off'); }
  // qa523e-v1: subs only go to a running FM (a stopped FM waits on 「변경사항 적용」 after a sub)
  function fmStopped() { try { return String(Y.state.data.liveMatch.match.playing) === 'False'; } catch (e) { return false; } }
  function whenPlaying(cb, n) { n = n || 0; if (!fmStopped()) { cb(true); return; } if (n >= 15) { cb(false); return; } setTimeout(function () { whenPlaying(cb, n + 1); }, 400); }
  function pauseFM(want) {
    // FM's pause is a toggle: only press it when the last read says the match is in the state we want to leave.
    try { var m = Y.state.data.liveMatch.match; if (want === 'pause' && String(m.playing) !== 'True') return; if (want === 'play' && String(m.playing) !== 'False') return; } catch (e) { return; }
    fetch('/api/match/pause', { method: 'POST' }).catch(function () { });
  }
  function crOpen(ev) {
    var d = Y.state.data, m = d.liveMatch.match, X = crCtx(d, m);
    CR.ev = ev; CR.plan = crPlan(X, ev); CR.msg = ''; CR.busy = false; CR.open = true; CR.held = fmStopped(); CR.after = false;   // qa523f-v1
    if (crOn()) hostMsg('pop:on');   // fm-ctl-off-v1: info only, FM is not paused
    crDraw();
    try { Y.toast(ev.kind === 'red' ? '🟥' : '✚', ev.kind === 'red' ? '퇴장 · 위기 대응' : '부상 · 위기 대응', last(ev.name) + ' · 지금 상황을 정리해 뒀어요'); } catch (e) { }
  }
  function crApply() {
    var P = CR.plan; CR.busy = true; crDraw();
    var subDone = function (ok, msg) {
      var g = ok === 'guide'; if (g) ok = false;   // qa523f-v1
      tweakSend(P.tw.map(function (id) { return { tweak: id }; }), function (tok, tmsg) {
        CR.busy = false;
        CR.msg = (P.subs.length ? (g ? crGuide(P) : '<p class="' + (ok ? 'ok' : 'bad') + '">' + esc(msg) + '</p>') : '') + (P.tw.length ? '<p class="' + (tok ? 'ok' : 'bad') + '">' + esc(tmsg) + '</p>' : '');
        if (tok) P.tw.forEach(function (id) { TWS.on[id] = 1; });
        crDraw(); if (P.subs.length && !ok) { CR.after = true; if (g) try { if (Y.fmFront) Y.fmFront(); else if (window.chrome && window.chrome.webview) window.chrome.webview.postMessage('pop:fm'); } catch (e) { } }   // qa523f-v1: closes once FM runs again
        if ((ok || !P.subs.length) && (tok || !P.tw.length)) setTimeout(function () { crClose(); pauseFM('play'); if (P.subs.length) { try { if (Y.fmFront) Y.fmFront(); else if (window.chrome && window.chrome.webview) window.chrome.webview.postMessage('pop:fm'); } catch (e) { } try { Y.toast('🔁', '교체 대기 중', P.move ? '경기가 다음에 멈출 때 들어가요 · ' + last(P.move.who) + '는 나간 선수 자리에 들어가니 FM 팀 화면에서 ' + P.move.to + ' 자리로 옮겨 주세요' : '경기가 다음에 멈출 때 들어가요'); } catch (e) { } } }, 1800); // cr-hint-v1 (PC 12-04 더비: FM waited ~1 min on its team screen; pressing FM's button from here hangs, so we say it)
      });
    };
    if (!P.subs.length) { subDone(true, ''); return; }
    if (CR.held && fmStopped()) { subDone('guide'); return; }   // qa523f-v1: FM stopped itself (injury / its tactics screen): our resume can't start it
    pauseFM('play'); whenPlaying(function (run) { if (!run) { subDone('guide'); return; }   // qa523e-v1
    fetch('/api/match/sub', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ subs: P.subs }) })
      .then(function (r) { return r.json(); }).then(function (j) { if (!j || !j.ok) throw new Error(j && j.error || 'bad'); pollSub(P.subs.slice(), 0, function (ok, msg) { subDone(ok, msg); }); })
      .catch(function (e) { subDone(false, '교체를 보내지 못했어요: ' + (e && e.message || e)); }); });
  }
  function crTick(d, m) {
    if (CR.open && (!m || !m.live || m.done || isHT(m) || (m && CR.id !== mid(m)))) crClose();   // qa523f-v1
    if (!m || !m.live || m.done) return;
    if (CR.open && !CR.busy && CR.ev && (((CR.after || CR.held) && !fmStopped()) || minute(m) >= CR.ev.min + 3)) crClose();   // qa523f-v1
    var id = mid(m); if (CR.id !== id) { CR = { id: id, seen: {}, open: false, ev: null, plan: null, msg: '', busy: false, oppSeen: {}, first: true }; }
    var X = crCtx(d, m), mn = minute(m), evs = [];
    X.reds.forEach(function (r) { if (!CR.seen['r:' + r.name]) { CR.seen['r:' + r.name] = 1; evs.push({ kind: 'red', name: r.name, pos: r.pos, min: mn }); } });
    X.C.on.forEach(function (p) { if (p.inj && !CR.seen['i:' + p.name]) { CR.seen['i:' + p.name] = 1; evs.push({ kind: 'inj', name: p.name, pos: p.pos || 'CM', min: mn }); } });
    if (X.oppRed && !CR.oppSeen[X.oppRed]) { CR.oppSeen[X.oppRed] = 1; if (!CR.first) try { Y.toast('🟥', '상대 퇴장 · 수적 우세', 'FM 전술 조정에서 ↔️ 폭을 활용해 · ⚡ 더 급하게를 생각해 보세요'); } catch (e) { } }
    // Whatever was already true when we first looked (reloading mid-match) is not news.
    if (CR.first) { CR.first = false; return; }
    if (evs.length && !CR.open && !H.open && !(Y.mods.board && Y.mods.board.isOpen())) crOpen(evs[0]);
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-cr]'); if (!b) return;
    var k = b.getAttribute('data-cr');
    if (k === 'close') crClose(); else if (k === 'fm') { try { Y.fmFront(); } catch (er) { } }   // fm-ctl-off-v1: 'go' (crApply) and 'board' are no longer drawn
    else if (false && k === 'board' && Y.mods.board) { var pl = CR.plan; CR.open = false; var ov = document.getElementById('crOv'); if (ov) ov.remove(); Y.mods.board.open({ plan: pl, pause: false, paused: true }); }
  });

  Y.mods.halftime = { crisis: function (ev) { crOpen(ev); }, tick: tick,
    talkRec: function (d, m) { try { if (H.pre) return null; var P = freshPlan(ctx(d, m)); return tone(P.team); } catch (e) { return null; } },   // ht-voice-v1: the team talk the popup would pick, for the 결정 3줄
    open: open, ftOpen: ftOpen, isFT: isFT, openPre: function () { }, close: close, isHT: isHT, isPre: isPre, _H: H,
    // shared with 🧩 전술판 (mod-board.js)
    _kit: { whenPlaying: whenPlaying, ctx: ctx, crCtx: crCtx, crPlan: crPlan, layout: layout, minute: minute, pauseFM: pauseFM, hostMsg: hostMsg, tweakSend: tweakSend, TWEAKS: TWEAKS, TWS: TWS, ICO_BALL: ICO_BALL, ICO_BOOT: ICO_BOOT } };
  // 🧩 전술판 rides along with the match screens.
  if (false && !Y.mods.board && !document.querySelector('script[src*="mod-board"]'))   /* fm-ctl-off-v1: 전술판 hidden, don't load it */ { var bsc = document.createElement('script'); bsc.src = '/mod-board.js?b=' + Date.now(); document.head.appendChild(bsc); }
  try { tick(); } catch (e) { }
})();
