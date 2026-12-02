/* Yagobi v5.19 — 🏟️ 하프타임 팝업: the half-time talk, subs and second-half plan on one screen.
   - Opens by itself when our match reaches half-time (once per match), or from the 🏟️ button on the 교체 bar.
   - 라커룸 대화: one tone and line for the whole team, then a tone for any player (all eleven shown, like FM),
     with the 비서's picks and reasons, a guess at each reaction and how this save's past half-times went.
   - 교체: a small pitch that shows the shape after the subs; sending uses the same path as Quick Sub
     (/api/match/sub, exactly what FM's own screen does).
   - Team talk and tactical tweaks are not sent to the game yet (FM's signal for them is still being checked):
     after 보내기 the popup lists them as a short FM checklist instead, and says so.
   - After the restart the players' body language is read again, and the real reactions are kept for next time.
   Stored in this browser only: careerKey 'htlog' (past half-times). */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.halftime) return;   // loaded once (app.js and the 교체 bar may both ask)
  var esc = Y.esc, cleanName = Y.cleanName;
  function last(n) { try { return Y.lastName(n); } catch (e) { var p = String(n || '').trim().split(/\s+/); return p[p.length - 1] || n; } }

  var H = { id: null, open: false, auto: {}, plan: null, sent: null, sending: false, bodyHT: null };

  // ── when is it half-time ──
  function mineHomeOf(d, m) { return m.mineHome != null ? !!m.mineHome : m.home === d.club; }
  function mid(m) { return [m.date || '', m.home || '', m.away || ''].join('|'); }
  function minute(m) { try { return Y.mcMinute(m) || 0; } catch (e) { var n = parseInt(String(m && m.time || ''), 10); return isNaN(n) ? 0 : n; } }
  // Half-time = the clock has stopped at 45:00 (or stood still for over 4 s between 45 and 50), not the overview
  // screen between highlights in added time.
  var CK = { t: null, at: 0 };
  function isHT(m) {
    if (!m || !m.live || m.done) return false;
    var mn = minute(m), t = String(m.time || '');
    if (CK.t !== t) { CK.t = t; CK.at = Date.now(); }
    if (mn < 45 || mn > 50) return false;
    var still = Date.now() - CK.at > 4000;
    return /HT|하프/i.test(t) || (/^45(:00)?'?$/.test(t.trim()) && still) || (still && (m.overview === 'True' || m.playing === 'False'));
  }

  // ── reading the match ──
  var GOOD = /focus|motivat|fired|ready|confiden|determin|relax|happy|delight|집중|의욕|자신|준비|결의|편안|만족|기뻐/i;
  var BAD = /nervous|complacen|lack|distract|unmotiv|angry|frustrat|annoy|anxious|subdued|disappoint|긴장|안일|산만|의욕\s*없|화가|짜증|불안|실망|위축|자신감\s*부족/i;
  function bodyKind(s) { return !s ? '' : BAD.test(s) ? 'bad' : GOOD.test(s) ? 'good' : 'mid'; }
  function bodyFace(s) { var k = bodyKind(s); return k === 'bad' ? '😟' : k === 'good' ? '😊' : k === 'mid' ? '🙂' : '·'; }
  function st(m, home, k) { var s = home ? m.hStats : m.aStats; return s && s[k] != null && !isNaN(s[k]) ? +s[k] : null; }

  function ctx(d, m) {
    var mh = mineHomeOf(d, m), sq = {};
    ((d && d.squad) || []).forEach(function (p) { sq[cleanName(p.name)] = p; });
    var subs = Y.mods.subs, c = subs && subs.ctx ? subs.ctx(d, m, mh) : null;
    var men = ((mh ? m.hMen : m.aMen) || []).filter(function (p) { return p && p.name; });
    var byName = {}; men.forEach(function (p) { byName[cleanName(p.name)] = p; });
    var on = (c ? c.on : men.slice(0, 11).map(function (p) { return { name: cleanName(p.name), pos: '', cond: p.cond, rating: p.rating, yellow: !!p.yellow }; })).map(function (p) {
      var raw = byName[p.name] || {}, q = sq[p.name] || {};
      return { name: p.name, pos: p.pos || '', cond: p.cond, rating: p.rating, yellow: p.yellow || !!raw.yellow, goals: raw.goals || 0, assists: raw.assists || 0, id: p.id || q.id, inj: !!p.inj,
        body: raw.body || '', morale: q.morale || '', km: raw.km, shots: raw.shots || 0, passes: raw.passes, passesOk: raw.passesOk, tackles: raw.tackles || 0 };
    });
    var them = ((mh ? m.aMen : m.hMen) || []).filter(function (p) { return p && p.name; });
    var us = +(mh ? m.hs : m['as']) || 0, ts = +(mh ? m['as'] : m.hs) || 0;
    var S = (Y.state && Y.state.mcS) || null, L = S && S.live && S.live.id === mid(m) ? S.live : { pts: [], ev: [] };
    return { d: d, m: m, mh: mh, on: on, bench: c ? c.bench : [], c: c, them: them, us: us, ts: ts, L: L,
      ux: st(m, mh, 'ExpectedGoals'), tx: st(m, !mh, 'ExpectedGoals'), ush: st(m, mh, 'TotalShots'), tsh: st(m, !mh, 'TotalShots'),
      uso: st(m, mh, 'ShotsOnTarget'), tso: st(m, !mh, 'ShotsOnTarget'), po: st(m, mh, 'TotalPossession'), pass: st(m, mh, 'PassCompletionPercentage'),
      ourName: mh ? m.home : m.away, oppName: mh ? m.away : m.home, ourLogo: mh ? m.homeLogo : m.awayLogo, oppLogo: mh ? m.awayLogo : m.homeLogo };
  }

  // 5-minute swings of the first half (the same sum as the match screen's 📈 경기 흐름).
  function flowBins(C) {
    var pts = C.L.pts || [], bins = [0, 0, 0, 0, 0, 0, 0, 0, 0], i;
    for (i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i]; if ((b.t || 0) > 47) break;
      var dh = (b.hx - a.hx) * 6 + (b.hh - a.hh) * 0.7 + (b.hs - a.hs) * 1.5, da = (b.ax - a.ax) * 6 + (b.ah - a.ah) * 0.7 + (b['as'] - a['as']) * 1.5;
      var v = C.mh ? dh - da : da - dh, k = Math.max(0, Math.min(8, Math.floor(((b.t || 0) - 0.01) / 5)));
      if (!isNaN(v)) bins[k] += v;
    }
    return bins;
  }
  // 📊 경기 기록: the same team numbers as the match screen, ours on the left.
  var BARS = [['TotalPossession', '점유율', '%'], ['TotalShots', '슈팅'], ['ShotsOnTarget', '유효 슈팅'], ['ExpectedGoals', 'xG', 2], ['PassCompletionPercentage', '패스 성공', '%'],
    ['ChancesCreated', '만든 기회'], ['Corners', '코너킥'], ['FoulsMade', '파울'], ['Offsides', '오프사이드'], ['TackleCompleted', '태클 성공']];
  function statsBox(C) {
    var rows = BARS.map(function (b) {
      var u = st(C.m, C.mh, b[0]), t = st(C.m, !C.mh, b[0]); if (u == null && t == null) return '';
      u = u || 0; t = t || 0; var tot = u + t, pu = tot > 0 ? u / tot * 100 : 50, f = function (v) { return b[2] === '%' ? Math.round(v) + '%' : b[2] === 2 ? (+v).toFixed(2) : Math.round(v); };
      var bad = b[0] === 'FoulsMade' || b[0] === 'Offsides';
      return '<div class="ht-sb"><b class="' + (u !== t && (u > t) !== bad ? 'ht-ld' : '') + '">' + f(u) + '</b><span class="ht-tr ht-l"><i style="width:' + pu.toFixed(0) + '%"></i></span><em>' + b[1] + '</em><span class="ht-tr ht-r2"><i style="width:' + (100 - pu).toFixed(0) + '%"></i></span><b class="' + (u !== t && (t > u) !== bad ? 'ht-ld' : '') + '">' + f(t) + '</b></div>';
    }).filter(Boolean);
    return '<div class="ht-box ht-stats"><div class="t"><span>📊 경기 기록</span><span><b class="us">' + esc(C.ourName || '우리') + '</b> · ' + esc(C.oppName || '상대') + '</span></div>'
      + (rows.length ? '<div class="ht-sbs">' + rows.join('') + '</div>' : '<p class="ht-none">팀 기록을 게임에서 아직 받지 못했어요</p>') + '</div>';
  }
  function badSpells(bins) { var out = []; bins.forEach(function (v, i) { if (v < -0.35) out.push(i * 5 + '~' + (i * 5 + 5) + '′'); }); return out; }

  function keyEvents(C) {
    var ev = (C.L.ev || []).filter(function (e) { return (e.t || 0) <= 47; }).map(function (e) {
      var ours = !!e.home === C.mh;
      return { t: e.t || 0, ic: e.k === 'goal' ? '⚽' : e.k === 'red' ? '🟥' : '🟨', who: e.who ? last(cleanName(e.who)) : (e.k === 'goal' ? (ours ? '우리 골' : '실점') : ''), ours: ours };
    });
    if (!ev.length) {   // no stored timeline (opened mid-match): the game's own incidents
      ((C.mh ? C.m.hInc : C.m.aInc) || []).forEach(function (i) {
        var mn = parseInt(String(i.time || ''), 10), t = String(i.type);
        if (!isNaN(mn) && mn <= 47) ev.push({ t: mn, ic: t === '1' ? '⚽' : t === '38' ? '🟨' : t === '6' ? '✚' : '•', who: last(cleanName(i.p || '')), ours: true });
      });
    }
    C.on.forEach(function (p) { if (p.inj && !ev.some(function (e) { return e.ic === '✚'; })) ev.push({ t: 44, ic: '✚', who: last(p.name), ours: true }); });
    return ev.sort(function (a, b) { return a.t - b.t; });
  }
  function keyFacts(C) {
    var f = [], on = C.on.slice();
    var sc = on.filter(function (p) { return p.goals > 0; });
    sc.forEach(function (p) { f.push('⚽ <b>' + esc(last(p.name)) + '</b> ' + (p.goals > 1 ? p.goals + '골' : '골')); });
    if (C.ux != null && C.tx != null) f.push('🎯 xG <b>' + C.ux.toFixed(2) + ' : ' + C.tx.toFixed(2) + '</b>');
    if (C.uso != null && C.tso != null) f.push('🥅 유효 슈팅 <b>' + C.uso + ' : ' + C.tso + '</b>');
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
  function sit(C) { return C.us > C.ts ? 'lead' : C.us < C.ts ? 'behind' : 'draw'; }
  var TEAM_LINES = {
    calm: { lead: ['계획대로 가고 있어. 침착하게 마무리하자.', '흥분하지 말고 지금 하던 대로.'], draw: ['급할 거 없어. 우리 축구 하면 기회 와.', '차분하게, 하나씩 하자.'], behind: ['아직 시간 많아. 침착하게 한 골부터.', '당황하지 마. 우리가 할 건 그대로야.'] },
    praise: { lead: ['잘하고 있어. 지금처럼만 하자.', '전반 아주 좋았어. 자랑스러워.'], draw: ['경기력 좋아. 골은 곧 와.', '내용은 우리가 더 좋았어.'], behind: ['내용은 나쁘지 않아. 결과만 따라오면 돼.', '열심히 한 거 알아. 조금만 더.'] },
    passion: { lead: ['한 골 더! 끝까지 밀어붙여!', '이 경기 우리 거야. 확실히 끝내자!'], draw: ['이길 수 있어! 다 쏟아붓자!', '후반은 우리 시간이다!'], behind: ['이대로 질 거야? 뒤집자!', '45분 남았어. 전부 걸어!'] },
    demand: { lead: ['1골로는 부족해. 더 해 줘.', '집중 늦추지 마. 아직 안 끝났어.'], draw: ['이 정도로는 안 돼. 더 보여 줘.', '기대한 거 이거 아니야.'], behind: ['이건 우리 실력 아니야. 더 해!', '지금 이대로면 안 돼. 정신 차려.'] },
    disappoint: { lead: ['이기고 있지만 내용은 실망이야.', '운이 좋았어. 이렇게 하면 안 돼.'], draw: ['솔직히 실망이야.', '이 정도밖에 못 해?'], behind: ['실망스러워. 다들 뭐 하는 거야.', '이런 경기력은 받아들일 수 없어.'] },
    encourage: { lead: ['믿고 있어. 끝까지 같이 가자.', '잘 버티고 있어. 조금만 더.'], draw: ['할 수 있어. 너희를 믿어.', '자신감 가져. 우리가 더 나아.'], behind: ['고개 들어. 아직 할 수 있어.', '서로 믿고, 한 골부터 가자.'] }
  };
  var PL_LINES = { calm: '"무리하지 마, 차분하게"', praise: '"오늘 정말 잘하고 있어"', passion: '"네가 경기를 바꿔 봐"', demand: '"더 해 줘야 해"', disappoint: '"너한테 기대한 건 이게 아니야"', encourage: '"믿고 있어, 계속 해"' };
  function teamRec(C) {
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
    if (s === 'lead') out.push(['lock', '🔒 잠그기', 1], ['breath', '😮‍💨 숨 고르기'], ['patience', '🐢 인내심 있게']);
    else if (s === 'behind') out.push(['urgency', '⚡ 더 급하게', 1], ['width', '↔️ 폭 넓히기'], ['press', '🔥 강하게 압박'], ['sink', '🚀 총공세']);
    else out.push(['something', '✨ 뭔가 만들어 봐', 1], ['width', '↔️ 폭 넓히기'], ['patience', '🐢 인내심 있게'], ['press', '🔥 강하게 압박']);
    C.on.filter(function (p) { return p.yellow; }).slice(0, 2).forEach(function (p) { out.push(['ease:' + p.name, '🧯 ' + last(p.name) + ' 태클 자제', /^(CB|LB|RB|CDM)$/.test(p.pos) ? 1 : 0]); });
    return out;
  }
  function oppOutlook(C) {
    var t = C.them.filter(function (p) { return p.rating != null; }).sort(function (a, b) { return b.rating - a.rating; })[0];
    var sh = C.them.filter(function (p) { return p.shots; }).sort(function (a, b) { return b.shots - a.shots; })[0];
    var bits = [];
    if (C.tx != null && C.ux != null) bits.push(C.tx > C.ux ? '찬스 질은 상대가 더 좋았어요 (xG ' + C.tx.toFixed(2) + ')' : '상대 찬스는 많지 않았어요 (xG ' + C.tx.toFixed(2) + ')');
    if (t) bits.push('가장 위협적인 선수는 <b>' + esc(last(cleanName(t.name))) + '</b> (평점 ' + (+t.rating).toFixed(1) + (sh && sh.name === t.name ? ', 슈팅 ' + sh.shots : '') + ')');
    else if (sh) bits.push('슈팅이 가장 많은 선수는 <b>' + esc(last(cleanName(sh.name))) + '</b> (' + sh.shots + '번)');
    var s = sit(C); bits.push(s === 'lead' ? '뒤지고 있는 상대는 후반에 라인을 올릴 가능성이 높아요' : s === 'behind' ? '앞선 상대는 내려앉을 가능성이 높아요. 측면과 세트피스가 열쇠' : '후반 15분이 승부처예요');
    return bits;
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
    var tr = teamRec(C);
    return { team: tr, teamRec: tr, line: 0, per: {}, rec: rec, why: why, subs: [], tw: on, filled: false };
  }
  function fillRec(P) { P.team = P.teamRec; P.per = {}; Object.keys(P.rec).forEach(function (k) { P.per[k] = P.rec[k]; }); P.filled = true; }

  // ── drawing ──
  var PITCH = { GK: [7, [50]], SW: [17, [50]], CB: [22, [50], [38, 62], [28, 50, 72]], LB: [26, [12]], RB: [26, [88]], LWB: [38, [10]], RWB: [38, [90]], CDM: [38, [50], [36, 64], [28, 50, 72]], CM: [50, [50], [36, 64], [28, 50, 72]],
    LM: [55, [12]], RM: [55, [88]], CAM: [66, [50], [38, 62], [28, 50, 72]], LW: [70, [14]], RW: [70, [86]], ST: [86, [50], [40, 60], [30, 50, 70]] };
  function pitch(C, P) {
    var rows = C.on.map(function (p) { var sub = P.subs.filter(function (x) { return x.out === p.name; })[0], b = sub ? C.bench.filter(function (x) { return x.name === sub.in; })[0] : null; return { p: p, sub: sub, inP: b, pos: p.pos || 'CM' }; });
    var byPos = {}; rows.forEach(function (r) { (byPos[r.pos] = byPos[r.pos] || []).push(r); });
    var html = '';
    Object.keys(byPos).forEach(function (k) {
      var L = byPos[k], spec = PITCH[k] || PITCH.CM, ys = spec[Math.min(L.length, spec.length - 1)] || spec[1];
      L.forEach(function (r, i) {
        var y = ys[i] != null ? ys[i] : 15 + 70 * (i + 0.5) / L.length, x = spec[0], p = r.p, nm = r.sub ? r.sub.in : p.name;
        var rt = r.sub ? '<i class="ht-r in">IN</i>' : p.rating != null ? '<i class="ht-r ' + rcls(p.rating) + '">' + p.rating.toFixed(1) + '</i>' : '';
        var mark = p.inj && !r.sub ? '<em>✚</em>' : p.yellow && !r.sub ? '<em class="y"></em>' : p.goals && !r.sub ? '<em>⚽</em>' : '';
        html += '<div class="ht-pk' + (r.sub ? ' sw' : '') + (p.inj && !r.sub ? ' inj' : '') + '" style="left:' + x + '%;top:' + y + '%" data-ht-man="' + esc(p.name) + '"><span class="d">' + esc(r.sub && r.inP && r.inP.pos ? r.inP.pos : k) + mark + '</span><span class="nm">' + esc(last(nm)) + '</span>' + rt
          + (r.sub ? '<s>' + esc(last(p.name)) + '</s>' : '') + '</div>';
      });
    });
    return '<div class="ht-pitch">' + html + '</div>';
  }
  function rcls(r) { return r >= 7 ? 'g' : r >= 6.5 ? 'o' : 'r'; }
  function condCol(v) { return v == null ? '#3a465a' : v >= 80 ? '#3ccf7a' : v >= 68 ? '#f0b04a' : '#ff6b6b'; }
  function face(id, name) { try { return Y.faceHtml(id, name, 'face xs', 'me'); } catch (e) { return '<i class="face xs"></i>'; } }
  function logo(id) { try { return id != null ? Y.clubLogo(id) : ''; } catch (e) { return ''; } }

  function html(C) {
    var P = H.plan, bins = flowBins(C), peak = Math.max(1, Math.max.apply(null, bins.map(Math.abs))), spells = badSpells(bins), ev = keyEvents(C), facts = keyFacts(C);
    var mvp = C.on.filter(function (p) { return p.rating != null; }).sort(function (a, b) { return b.rating - a.rating; })[0];
    var hd = '<div class="ht-hd"><span class="ht-tag">하프타임</span><div class="ht-sc">' + logo(C.ourLogo) + '<b>' + esc(C.ourName || '') + '</b><span class="n">' + C.us + ' : ' + C.ts + '</span><b>' + esc(C.oppName || '') + '</b>' + logo(C.oppLogo) + '</div>'
      + '<div class="ht-st">' + (C.po != null ? '<span><b>' + Math.round(C.po) + '%</b>점유율</span>' : '') + (C.ush != null ? '<span><b>' + C.ush + ' : ' + (C.tsh != null ? C.tsh : '-') + '</b>슈팅</span>' : '')
      + (C.ux != null ? '<span><b>' + C.ux.toFixed(2) + ' : ' + (C.tx != null ? C.tx.toFixed(2) : '-') + '</b>xG</span>' : '') + (mvp ? '<span><b>' + esc(last(mvp.name)) + ' ' + mvp.rating.toFixed(1) + '</b>전반 MVP</span>' : '') + '</div>'
      + '<button class="ht-x" data-ht="close" title="닫기 (교체 바의 🏟️ 로 다시 열기)">✕</button></div>';
    var mb = bins.map(function (v) { var h = Math.round(Math.abs(v) / peak * 100); return '<div class="ht-mb"><div class="ht-up">' + (v > 0 ? '<u style="height:' + h + '%"></u>' : '') + '</div><div class="ht-dn">' + (v < 0 ? '<u style="height:' + h + '%"></u>' : '') + '</div></div>'; }).join('');
    var tl = ev.map(function (e) { return '<span class="ht-ev' + (e.ours ? '' : ' opp') + '" style="left:' + Math.max(2, Math.min(98, e.t / 47 * 100)).toFixed(0) + '%"><b>' + e.ic + '</b>' + e.t + '′ ' + esc(e.who || '') + '</span>'; }).join('');
    var strip = '<div class="ht-strip"><div class="ht-box ht-mom"><div class="t"><span>📈 전반 흐름</span><span>위 우리 · 아래 상대</span></div><div class="ht-mbars">' + mb + '</div><div class="t"><span>' + (spells.length ? '밀린 때' : '크게 밀린 때 없음') + '</span><span class="w">' + esc(spells.slice(0, 3).join(', ')) + '</span></div></div>'
      + statsBox(C) + '<div class="ht-box ht-km"><div class="t"><span>🎬 핵심 장면</span></div><div class="ht-tl">' + (tl || '<span class="ht-none">아직 큰 장면이 없었어요</span>') + '</div><div class="ht-kc">' + facts.map(function (f) { return '<span>' + f + '</span>'; }).join('') + '</div></div></div>';

    // talk
    var tt = tone(P.team), lines = (TEAM_LINES[P.team] || TEAM_LINES.calm)[sit(C)];
    var cnt = { good: 0, mid: 0, warn: 0, bad: 0 }, rows = '';
    C.on.forEach(function (p) {
      var pk = P.per[p.name] || null, g = guess(p, pk, C, P.team), t = pk ? tone(pk) : null, why = P.why[p.name];
      cnt[g[0]] = (cnt[g[0]] || 0) + 1;
      var opts = '<option value="">— 팀 전체와 같이</option>' + TONES.map(function (x) { return '<option value="' + x[0] + '"' + (pk === x[0] ? ' selected' : '') + '>' + x[1] + ' ' + x[2] + (P.rec[p.name] === x[0] ? ' (추천)' : '') + '</option>'; }).join('');
      rows += '<tr' + (p.inj ? ' class="inj"' : '') + '><td><span class="ht-ps">' + esc(p.pos || '-') + '</span></td><td class="nm">' + face(p.id, p.name) + '<b>' + esc(p.name) + '</b>' + (p.yellow ? ' <i class="ht-yc"></i>' : '') + (p.goals ? ' ⚽' : '') + (p.inj ? ' <i class="ht-inj">✚ 부상</i>' : '') + (why ? '<span class="ht-why">💬 ' + esc(why) + '</span>' : '') + '</td>'
        + '<td>' + (p.rating != null ? '<span class="ht-rt ' + rcls(p.rating) + '">' + p.rating.toFixed(1) + '</span>' : '-') + '</td>'
        + '<td>' + (p.cond != null ? '<span class="ht-stm"><u style="width:' + p.cond + '%;background:' + condCol(p.cond) + '"></u></span><small>' + p.cond + '%</small>' : '-') + '</td>'
        + '<td class="md">' + (p.body ? bodyFace(p.body) + ' ' + esc(p.body) : '<span class="ht-mu">' + (p.morale ? '사기 ' + esc(p.morale) : '—') + '</span>') + '</td>'
        + '<td><select class="ht-sel' + (pk ? ' on' : '') + '" data-ht-per="' + esc(p.name) + '">' + opts + '</select>' + (t ? '<small class="ln">' + PL_LINES[pk] + '</small>' : '') + '</td>'
        + '<td class="ht-mv">' + (p.body ? bodyFace(p.body) + '<span>→</span>' + moodAfter(p, g) + ' ' : '') + '<span class="ht-re ' + g[0] + '">' + esc(g[1]) + '</span></td></tr>';
    });
    var hist = history(C, P), cn = (window.YG.coachName ? window.YG.coachName() : '비서');
    var why = [], nPer = Object.keys(P.rec).length;
    why.push(sit(C) === 'lead' ? '이기고 있어요' : sit(C) === 'behind' ? '지고 있어요' : '비기고 있어요');
    if (spells.length) why.push(spells.slice(0, 2).join(', ') + '에 밀렸어요');
    if (C.ux != null && C.tx != null) why.push(C.ux >= C.tx ? '찬스는 우리가 더 좋았어요' : '찬스는 상대가 더 좋았어요');
    var perTxt = Object.keys(P.rec).slice(0, 3).map(function (n) { return '<b>' + esc(last(n)) + '</b>은 ' + tone(P.rec[n])[2] + ' (' + esc(P.why[n]) + ')'; }).join(', ');
    var coach = '<div class="ht-coach"><span class="av"></span><div><p><b class="ht-who">' + esc(cn) + '</b> ' + esc(why.join('. ')) + '. 전체는 <b>' + tone(P.teamRec)[2] + '</b>이 좋겠어요.' + (perTxt ? ' 따로 한마디: ' + perTxt + '.' : '') + '</p>'
      + '<div class="ht-cbtns"><button class="ht-cb" data-ht="fill">✨ 비서 추천대로 채우기' + (nPer ? ' (' + nPer + '명)' : '') + '</button><button class="ht-cb g" data-ht="reset">모두 초기화</button></div></div></div>';
    var left = '<div class="ht-col"><h3>🗣️ 라커룸 대화 <small>팀 전체 한마디 + 선수별 한마디 · FM 팀 토크 그대로</small></h3>' + coach
      + '<div class="ht-row"><span class="lab">팀 전체</span><div class="ht-tones">' + TONES.map(function (x) { return '<button class="ht-tone' + (P.team === x[0] ? ' on' : '') + (P.teamRec === x[0] ? ' rec' : '') + '" data-ht-team="' + x[0] + '">' + x[1] + ' ' + x[2] + '</button>'; }).join('') + '</div></div>'
      + '<div class="ht-lines">' + lines.map(function (l, i) { return '<button class="ht-line' + (P.line === i ? ' on' : '') + '" data-ht-line="' + i + '">"' + esc(l) + '"' + (i === P.line ? '<i>예상 반응 <span class="ht-re good">좋음 ' + cnt.good + '</span>' + (cnt.mid ? ' <span class="ht-re mid">무반응 ' + cnt.mid + '</span>' : '') + (cnt.warn + cnt.bad ? ' <span class="ht-re bad">위험 ' + (cnt.warn + cnt.bad) + '</span>' : '') + '</i>' : '') + '</button>'; }).join('') + '</div>'
      + '<table class="ht-pl"><tr class="th"><td></td><td>선수 (' + C.on.length + '명 전원)</td><td>평점</td><td>체력</td><td>지금 반응</td><td>개별 한마디</td><td>예상 변화</td></tr>' + rows + '</table>'
      + '<p class="ht-hint">이름 옆 노란 글씨 = ' + esc(cn) + '가 따로 말해 보라는 이유 · 예상 반응은 야고비의 추측이고, 후반 시작 뒤 FM의 실제 반응으로 바뀌어요</p>'
      + '<div class="ht-box ht-hist"><h4>🧠 지난 하프타임 기록 <small>이 세이브 · ' + hist.n + '경기</small></h4>' + (hist.lines.length ? '<div class="ht-kc">' + hist.lines.map(function (l) { return '<span>' + l + '</span>'; }).join('') + '</div>' : '<p class="ht-mu">이번이 첫 기록이에요. 오늘 고른 말과 후반 결과를 기억해 둘게요.</p>') + '</div></div>';

    // subs + tactics
    var c = C.c || {}, used = c.used || 0, gSubs = c.gSubs, max = gSubs != null ? gSubs + used : 5, free = (gSubs != null ? gSubs - (c.pend || 0) : max - used) - P.subs.length;
    var dots = ''; for (var i = 0; i < max; i++) dots += '<u class="' + (i < used ? 'u' : i < used + P.subs.length ? 'q' : '') + '"></u>';
    var recs = []; try { recs = (Y.mods.subs._suggest(C.d, C.m, C.mh) || []).filter(function (r) { return !P.subs.some(function (x) { return x.out === r.out.name || x.in === r.in.name; }); }).slice(0, 2); } catch (e) { }
    var subH = P.subs.map(function (x, k) { return '<div class="ht-rec on"><span class="o">↓ ' + esc(last(x.out)) + '</span> → <span class="i">↑ ' + esc(last(x.in)) + '</span><span class="ht-chip b">후반 시작 때 투입</span><button class="ht-btn g" data-ht-unsub="' + k + '">취소</button></div>'; }).join('')
      + recs.map(function (r) { return '<div class="ht-rec"><span class="o">↓ ' + esc(last(r.out.name)) + ' <small>' + esc(r.out.pos || '') + '</small></span> → <span class="i">↑ ' + esc(last(r.in.name)) + ' <small>' + esc(r.in.pos || '') + '</small></span>' + r.why.slice(0, 2).map(function (w) { return '<span class="ht-chip ' + (w[0] === 'd' ? 'r' : w[0] === 'w' ? 'y' : '') + '">' + esc(w[1]) + '</span>'; }).join('') + '<button class="ht-btn" data-ht-sub="' + esc(r.out.name) + '|' + esc(r.in.name) + '">＋ 추가</button></div>'; }).join('');
    var bench = C.bench.filter(function (b) { return !P.subs.some(function (x) { return x.in === b.name; }); }).map(function (b) { return '<button class="ht-bn" data-ht-bench="' + esc(b.name) + '"><span class="ht-ps">' + esc(b.pos || '?') + '</span>' + esc(last(b.name)) + '<em style="color:' + condCol(b.cond) + '">' + (b.cond != null ? b.cond + '%' : '') + '</em></button>'; }).join('');
    var tw = tweaks(C);
    var opp = oppOutlook(C), mood = { good: cnt.good, mid: cnt.mid, risk: cnt.warn + cnt.bad }, tot = Math.max(1, C.on.length);
    var right = '<div class="ht-col ht-subs"><h3>🔁 교체 · 전술 <small><span class="ht-dots">' + dots + '</span> ' + Math.max(0, free) + '명 남음' + (c.gStops != null ? ' · 기회 ' + c.gStops + '번' : '') + ' (하프타임 교체는 기회 안 써요)</small></h3>'
      + pitch(C, P) + subH + (C.bench.length ? '<div class="ht-sub-h">후보 · 후보를 누른 다음 경기장의 선수를 누르면 교체</div><div class="ht-bench">' + bench + '</div>' : '<p class="ht-mu">후보 명단을 기다리는 중이에요.</p>')
      + '<h3 style="margin-top:12px">🎛️ 후반 전술 <small>고른 건 후반 시작 전에 FM에서 같이 바꿔요</small></h3><div class="ht-tones">' + tw.map(function (t) { return '<button class="ht-tone' + (P.tw[t[0]] ? ' on' : '') + '" data-ht-tw="' + esc(t[0]) + '">' + esc(t[1]) + (t[2] ? ' <small>추천</small>' : '') + '</button>'; }).join('') + '</div>'
      + '<div class="ht-box ht-opp"><h4>🔍 ' + esc(C.oppName || '상대') + ' 후반 예상 <small>전반 기록 기준</small></h4>' + opp.map(function (o) { return '<p>' + o + '</p>'; }).join('') + '</div>'
      + '<div class="ht-box"><h4>🌡️ 팀 분위기 <small>보낸 뒤 예상</small></h4><div class="ht-bar"><u style="width:' + (mood.good / tot * 100) + '%;background:#3ccf7a"></u><u style="width:' + (mood.mid / tot * 100) + '%;background:#3a465a"></u><u style="width:' + (mood.risk / tot * 100) + '%;background:#ff9a3c"></u></div>'
      + '<div class="ht-leg"><span>👍 좋음 ' + mood.good + '</span><span>🤷 무반응 ' + mood.mid + '</span><span>⚠ 위험 ' + mood.risk + '</span></div></div></div>';

    var nPerSel = Object.keys(P.per).filter(function (k) { return P.per[k]; }).length, nTw = Object.keys(P.tw).filter(function (k) { return P.tw[k]; }).length;
    var sent = H.sent ? '<div class="ht-sent">' + H.sent + '</div>' : '';
    var ft = '<div class="ht-ft"><div class="ht-steps"><span class="' + (tt ? 'ok' : '') + '">' + (tt ? '✓' : '○') + ' 대화 ' + (nPerSel ? '전체 + ' + nPerSel + '명' : '전체') + '</span><span class="' + (P.subs.length ? 'ok' : '') + '">' + (P.subs.length ? '✓' : '○') + ' 교체 ' + P.subs.length + '명</span><span class="' + (nTw ? 'ok' : '') + '">' + (nTw ? '✓' : '○') + ' 전술 ' + nTw + '개</span></div>'
      + '<span class="ht-clk">교체는 바로 FM에 들어가요 · 팀 토크와 전술은 아직 FM에서 눌러 줘야 해요 (자동 적용 준비 중)</span>'
      + '<button class="ht-go"' + (H.sending ? ' disabled' : '') + ' data-ht="go">' + (H.sending ? '⏳ 보내는 중…' : '✓ 보내기 · FM 체크리스트') + '</button></div>';
    return '<div class="ht-pop">' + hd + strip + '<div class="ht-body">' + left + right + '</div>' + sent + ft + '</div>';
  }

  // ── open / close / redraw ──
  var benchPick = null;
  function draw() {
    var d = Y.state && Y.state.data, m = d && d.liveMatch && d.liveMatch.match; if (!m || !H.open) return;
    css();
    var C = ctx(d, m); if (!H.plan || H.id !== mid(m)) { H.id = mid(m); H.plan = freshPlan(C); H.sent = null; }
    var ov = document.getElementById('htOv');
    if (!ov) { ov = document.createElement('div'); ov.id = 'htOv'; ov.className = 'ht-ov'; document.body.appendChild(ov); }
    var sc = ov.querySelector('.ht-pop'), top = sc ? sc.scrollTop : 0;
    ov.innerHTML = html(C);
    if (top) { var s2 = ov.querySelector('.ht-pop'); if (s2) s2.scrollTop = top; }
    if (benchPick) { var b = ov.querySelector('[data-ht-bench="' + cssEsc(benchPick) + '"]'); if (b) b.classList.add('pick'); ov.classList.add('picking'); }
  }
  function cssEsc(s) { return String(s).replace(/["\\]/g, '\\$&'); }
  function open() { H.open = true; draw(); }
  function close() { H.open = false; benchPick = null; var ov = document.getElementById('htOv'); if (ov) ov.remove(); }

  // Called on every data tick (from the 교체 bar and our own timer).
  function tick() {
    var d = Y.state && Y.state.data, m = d && d.liveMatch && d.liveMatch.match; if (!m) return;
    var id = mid(m), ht = isHT(m);
    if (ht && !H.auto[id] && autoOn()) { H.auto[id] = 1; open(); }
    if (ht) { try { var b0 = {}; ((mineHomeOf(d, m) ? m.hMen : m.aMen) || []).forEach(function (p) { if (p && p.body) b0[cleanName(p.name)] = p.body; }); if (Object.keys(b0).length) H.bodyHT = { id: id, b: b0 }; } catch (e) { } }
    if (!ht && H.open && minute(m) > 50) close();
    followUp(d, m);
  }
  function autoOn() { try { return localStorage.getItem('yagobi.ht.auto') !== 'off'; } catch (e) { return true; } }
  // After the restart: the real reactions (body language that changed) and the final score go into the log.
  function followUp(d, m) {
    var l = logGet(d), e = l.filter(function (x) { return x.id === mid(m); })[0]; if (!e) return;
    var mh = mineHomeOf(d, m), us = +(mh ? m.hs : m['as']) || 0, ts = +(mh ? m['as'] : m.hs) || 0, mn = minute(m), ch = false;
    if (!e.ft || e.ft[0] !== us || e.ft[1] !== ts) { e.ft = [us, ts]; ch = true; }
    if (mn >= 46 && mn <= 60 && H.bodyHT && H.bodyHT.id === e.id) {
      ((mh ? m.hMen : m.aMen) || []).forEach(function (p) { var n = cleanName(p.name); if (p.body && e.per && e.per[n] !== undefined && (!e.react || e.react[n] !== p.body)) { e.react = e.react || {}; e.react[n] = p.body; ch = true; } });
    }
    if (ch) logPut(d, l);
  }

  function send() {
    var d = Y.state.data, m = d.liveMatch.match, C = ctx(d, m), P = H.plan;
    var per = {}; C.on.forEach(function (p) { per[p.name] = P.per[p.name] || null; });
    var l = logGet(d).filter(function (x) { return x.id !== mid(m); });
    l.push({ id: mid(m), date: m.date, opp: C.oppName, sit: sit(C), ht: [C.us, C.ts], tone: P.team, per: per, ft: null });
    logPut(d, l);
    var tw = tweaks(C).filter(function (t) { return P.tw[t[0]]; });
    var t = tone(P.team), line = (TEAM_LINES[P.team] || TEAM_LINES.calm)[sit(C)][P.line] || '';
    var todo = '<li>🗣️ 팀 토크 → <b>' + t[1] + ' ' + t[2] + '</b> · "' + esc(line) + '"</li>'
      + C.on.filter(function (p) { return P.per[p.name]; }).map(function (p) { var x = tone(P.per[p.name]); return '<li>👤 ' + esc(last(p.name)) + ' → <b>' + x[1] + ' ' + x[2] + '</b></li>'; }).join('')
      + tw.map(function (x) { return '<li>🎛️ ' + esc(x[1]) + '</li>'; }).join('');
    var subsDone = function (ok, msg) {
      H.sending = false;
      H.sent = (P.subs.length ? '<p class="' + (ok ? 'ok' : 'bad') + '">' + esc(msg) + '</p>' : '') + '<p><b>FM에서 이것만 눌러 주세요</b> (팀 토크·전술 자동 적용은 준비 중이에요)' + (Y.fmFront ? ' <button class="ht-btn" data-ht="fm">🎮 FM으로 가기</button>' : '') + '</p><ul>' + todo + '</ul>';
      if (ok) P.subs = [];
      draw();
    };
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
          done(true, '🔁 교체 ' + pairs.map(function (p) { return last(p.out) + ' → ' + last(p.in); }).join(', ') + ' FM에 들어갔어요 ✓ 후반 시작 때 투입');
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
    if ((b = t.closest('[data-ht]'))) {
      var k = b.getAttribute('data-ht');
      if (k === 'close') close(); else if (k === 'fill') { fillRec(P); draw(); } else if (k === 'reset') { P.team = P.teamRec; P.per = {}; P.line = 0; draw(); } else if (k === 'go') send(); else if (k === 'fm') { try { Y.fmFront(); } catch (er) { } }
      return;
    }
    if ((b = t.closest('[data-ht-team]'))) { P.team = b.getAttribute('data-ht-team'); P.line = 0; draw(); return; }
    if ((b = t.closest('[data-ht-line]'))) { P.line = +b.getAttribute('data-ht-line'); draw(); return; }
    if ((b = t.closest('[data-ht-tw]'))) { var w = b.getAttribute('data-ht-tw'); P.tw[w] = !P.tw[w]; draw(); return; }
    if ((b = t.closest('[data-ht-sub]'))) { var pr = b.getAttribute('data-ht-sub').split('|'); P.subs.push({ out: pr[0], in: pr[1] }); draw(); return; }
    if ((b = t.closest('[data-ht-unsub]'))) { P.subs.splice(+b.getAttribute('data-ht-unsub'), 1); draw(); return; }
    if ((b = t.closest('[data-ht-bench]'))) { var nm = b.getAttribute('data-ht-bench'); benchPick = benchPick === nm ? null : nm; ov.classList.toggle('picking', !!benchPick); draw(); return; }
    if ((b = t.closest('[data-ht-man]')) && benchPick) { var out = b.getAttribute('data-ht-man'); P.subs = P.subs.filter(function (x) { return x.out !== out && x.in !== benchPick; }); P.subs.push({ out: out, in: benchPick }); benchPick = null; ov.classList.remove('picking'); draw(); return; }
  });
  document.addEventListener('change', function (e) {
    var s = e.target; if (!s.matches || !s.matches('[data-ht-per]') || !H.plan) return;
    var n = s.getAttribute('data-ht-per'); if (s.value) H.plan.per[n] = s.value; else delete H.plan.per[n]; draw();
  });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && H.open) { if (benchPick) { benchPick = null; draw(); } else close(); } });
  setInterval(function () { try { tick(); if (H.open && !H.sending && !document.querySelector('.ht-sel:focus')) draw(); } catch (e) { } }, 3000);

  // ── look ──
  var cssDone = false;
  function css() {
    if (cssDone) return; cssDone = true;
    var s = document.createElement('style'); s.id = 'htCss';
    s.textContent = [
      '.ht-ov{position:fixed;inset:0;z-index:80;background:rgba(4,8,16,.72);display:flex;align-items:flex-start;justify-content:center;padding:2vh 1vw;overflow:auto}',
      '.ht-pop{--ln:var(--line,#223047);--cd:var(--card,#121c2c);--cd2:color-mix(in srgb,var(--card,#121c2c) 80%,#2d3c58);--mu:var(--muted,#8a98ad);--tx:var(--text,#e8eef7);width:min(1440px,98vw);background:var(--bg,#0b1220);border:1px solid var(--ln);border-radius:18px;box-shadow:0 30px 80px #000a;overflow:hidden;color:var(--tx);font-size:13px}',
      '.ht-hd{display:flex;align-items:center;gap:16px;padding:14px 20px;background:linear-gradient(90deg,#3a0f18,var(--cd) 45%,#1b2033);border-bottom:1px solid var(--ln)}',
      '.ht-tag{background:#ff5d6c;color:#fff;font-weight:800;border-radius:7px;padding:3px 9px;font-size:12px}',
      '.ht-sc{display:flex;align-items:center;gap:10px;font-size:20px;font-weight:800}.ht-sc .logo{width:30px;height:30px;object-fit:contain}.ht-sc .n{font-size:28px;background:#0006;border-radius:8px;padding:1px 12px}',
      '.ht-st{margin-left:auto;display:flex;gap:16px;color:var(--mu);font-size:12px}.ht-st b{color:var(--tx);font-size:14px;display:block;text-align:center}',
      '.ht-x{background:none;border:0;color:var(--mu);font-size:18px;cursor:pointer;margin-left:6px}',
      '.ht-strip{display:grid;grid-template-columns:minmax(240px,300px) minmax(300px,1fr) minmax(0,1.15fr);gap:12px;padding:10px 14px 0}',
      '.ht-sbs{display:grid;grid-template-columns:1fr 1fr;gap:3px 14px;margin-top:5px}.ht-sb{display:grid;grid-template-columns:34px 1fr auto 1fr 34px;align-items:center;gap:4px;font-size:11.5px}.ht-sb b{font-weight:700;color:var(--mu)}.ht-sb b:first-child{text-align:right}.ht-sb b.ht-ld{color:#fff}.ht-sb em{font-style:normal;color:var(--mu);font-size:10.5px;min-width:44px;text-align:center}',
      '.ht-sb .ht-tr{height:5px;border-radius:3px;background:#22304a;display:flex;overflow:hidden}.ht-sb .ht-tr.ht-l{justify-content:flex-end}.ht-sb .ht-tr i{display:block;height:100%}.ht-sb .ht-tr.ht-l i{background:#d4202c}.ht-sb .ht-tr.ht-r2 i{background:#4ea1ff}.ht-stats .t b.us{color:#ff8f8f}',
      '.ht-box{background:var(--cd);border:1px solid var(--ln);border-radius:12px;padding:8px 12px}.ht-box h4{margin:0 0 6px;font-size:13px}.ht-box h4 small{color:var(--mu);font-weight:500}',
      '.ht-box .t{font-size:11px;color:var(--mu);display:flex;justify-content:space-between}.ht-box .t .w{color:#9cc8ff}',
      '.ht-mbars{display:flex;gap:3px;height:60px;margin:4px 0;position:relative}.ht-mbars:before{content:"";position:absolute;left:0;right:0;top:50%;border-top:1px dashed #2a3a55}',
      '.ht-mb{flex:1;display:flex;flex-direction:column}.ht-mb .ht-up,.ht-mb .ht-dn{flex:1;display:flex}.ht-mb .ht-up{align-items:flex-end}.ht-mb u{display:block;width:100%}.ht-mb .ht-up u{background:#d4202c;border-radius:3px 3px 0 0}.ht-mb .ht-dn u{background:#4ea1ff;border-radius:0 0 3px 3px}',
      '.ht-km{display:flex;flex-direction:column;gap:6px}.ht-tl{position:relative;height:32px;margin:0 10px}.ht-tl:before{content:"";position:absolute;left:0;right:0;top:12px;border-top:2px solid #2a3a55}',
      '.ht-ev{position:absolute;top:0;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;font-size:10px;color:var(--mu);white-space:nowrap}.ht-ev b{font-size:14px;line-height:1;background:var(--cd);padding:0 2px}.ht-ev.opp{color:#9cc8ff}',
      '.ht-kc{display:flex;gap:6px;flex-wrap:wrap}.ht-kc span{font-size:11.5px;background:var(--cd2);border:1px solid var(--ln);border-radius:8px;padding:3px 8px}.ht-kc b{color:#fff}.ht-kc b.g{color:#7fe0a6}.ht-kc b.b{color:#ff9a9a}',
      '.ht-none,.ht-mu{color:var(--mu);font-size:12px;margin:0}',
      '.ht-body{display:grid;grid-template-columns:minmax(0,1.45fr) minmax(0,.85fr);gap:12px;padding:12px 14px}',
      '@media (max-width:1300px){.ht-strip{grid-template-columns:minmax(240px,300px) 1fr}.ht-km{grid-column:1/-1}}',
      '@media (max-width:1150px){.ht-body,.ht-strip{grid-template-columns:1fr}}',
      '.ht-col{overflow:hidden;background:var(--cd);border:1px solid var(--ln);border-radius:14px;padding:12px 14px;display:flex;flex-direction:column;gap:0;min-width:0}',
      '.ht-col h3{margin:0 0 9px;font-size:15px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}.ht-col h3 small{color:var(--mu);font-weight:500;font-size:12px}',
      '.ht-coach{display:flex;gap:10px;background:var(--cd2);border:1px solid #2d3c58;border-radius:12px;padding:9px 11px;margin-bottom:9px}.ht-coach .av{width:34px;height:34px;border-radius:50%;background:linear-gradient(135deg,#ff9bb0,#8a4bd6);flex:none}.ht-coach p{margin:0;line-height:1.45}.ht-coach b{color:#ffb3c0}.ht-coach b.ht-who{color:#ff8fb0}',
      '.ht-cbtns{display:flex;gap:6px;margin-top:7px;flex-wrap:wrap}.ht-cb{font:inherit;font-size:11.5px;border-radius:8px;padding:4px 10px;background:#ff5d6c26;border:1px solid #ff5d6c;color:#fff;font-weight:700;cursor:pointer}.ht-cb.g{background:transparent;border-color:var(--ln);color:var(--mu);font-weight:600}',
      '.ht-row{display:flex;align-items:center;gap:8px}.ht-row .lab{color:var(--mu);font-size:12px;white-space:nowrap}',
      '.ht-tones{display:flex;flex-wrap:wrap;gap:6px}.ht-tone{font:inherit;border:1px solid var(--ln);background:transparent;border-radius:20px;padding:5px 11px;color:var(--mu);font-weight:600;cursor:pointer;position:relative}.ht-tone.on{border-color:#ff5d6c;color:#fff;background:#ff5d6c26}.ht-tone small{color:#7fe0a6;font-weight:700}',
      '.ht-tone.rec:after{content:"추천";position:absolute;top:-8px;right:-4px;font-size:9px;background:#3ccf7a;color:#06210f;border-radius:6px;padding:0 4px;font-weight:800}',
      '.ht-lines{display:grid;gap:5px;margin:7px 0 8px}.ht-line{font:inherit;text-align:left;color:var(--tx);background:transparent;border:1px solid var(--ln);border-radius:10px;padding:7px 10px;display:flex;align-items:center;gap:8px;cursor:pointer}.ht-line.on{border-color:#4ea1ff;background:#4ea1ff18}.ht-line i{font-style:normal;margin-left:auto;font-size:11px;color:var(--mu);white-space:nowrap}',
      '.ht-re{font-size:11px;padding:1px 7px;border-radius:9px;font-weight:700;white-space:nowrap}.ht-re.good{background:#3ccf7a22;color:#7fe0a6}.ht-re.mid{background:#8a98ad22;color:#b8c3d3}.ht-re.warn{background:#ff9a3c22;color:#ffb27a}.ht-re.bad{background:#ff6b6b22;color:#ff9a9a}',
      '.ht-pl{width:100%;border-collapse:collapse}.ht-pl td{padding:5px 4px;border-top:1px solid #1c2a40;vertical-align:middle;font-size:12.5px}.ht-pl .th td{color:var(--mu);font-size:11px;border-top:0;padding-bottom:2px}.ht-pl tr.inj{background:#ff6b6b10}',
      '.ht-pl td.nm{white-space:nowrap}.ht-pl td.nm .face{width:20px;height:20px;border-radius:50%;vertical-align:middle;margin-right:6px;display:inline-block}.ht-pl td.nm b{font-weight:700}',
      '.ht-ps{display:inline-block;min-width:32px;text-align:center;font-size:11px;font-weight:700;color:var(--mu);background:#0006;border-radius:6px;padding:2px 4px}',
      '.ht-rt{font-weight:800;border-radius:6px;padding:2px 6px;font-size:12px}.ht-rt.g{background:#2f8a4e}.ht-rt.o{background:#b5782a}.ht-rt.r{background:#a63a3a}',
      '.ht-stm{display:inline-block;width:42px;height:6px;border-radius:4px;background:#22304a;vertical-align:middle;overflow:hidden;margin-right:4px}.ht-stm u{display:block;height:100%}.ht-pl small{color:var(--mu);font-size:10.5px}',
      '.ht-pl td.md{color:var(--mu);font-size:12px;white-space:nowrap}.ht-pl td.ht-mv{white-space:nowrap}.ht-pl td.ht-mv span:not(.ht-re){color:var(--mu);margin:0 2px}.ht-pl td.ht-mv .ht-re{margin-left:4px}',
      '.ht-why{display:block;font-size:10.5px;color:#f3c477;margin:1px 0 0 26px}.ht-yc{display:inline-block;width:8px;height:11px;background:#f5c518;border-radius:2px;vertical-align:-1px}.ht-inj{font-style:normal;color:#ff6b6b;font-weight:800;font-size:11px}',
      '.ht-sel{font:inherit;font-size:12px;background:transparent;color:var(--mu);border:1px solid var(--ln);border-radius:8px;padding:3px 6px;cursor:pointer;max-width:150px}.ht-sel.on{border-color:#4ea1ff;color:#cfe4ff}.ht-sel option{background:#121c2c;color:#e8eef7}.ht-pl .ln{display:block;color:#9cc8ff;font-size:11px;margin-top:2px}',
      '.ht-hint{color:var(--mu);font-size:11px;margin:8px 0}',
      '.ht-hist{margin-top:4px}',
      '.ht-pitch{position:relative;height:270px;border-radius:12px;background:repeating-linear-gradient(90deg,#14381f 0 40px,#163d22 40px 80px);border:1px solid #2b5a37;overflow:hidden;margin-bottom:10px}',
      '.ht-pitch:before{content:"";position:absolute;inset:10px;border:1.5px solid #ffffff30;border-radius:4px}.ht-pitch:after{content:"";position:absolute;top:10px;bottom:10px;left:50%;border-left:1.5px solid #ffffff30}',
      '.ht-pk{position:absolute;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:1px;font-size:10.5px;font-weight:700;text-shadow:0 1px 2px #000;z-index:1;cursor:default}',
      '.ht-pk .d{position:relative;width:28px;height:28px;border-radius:50%;background:#d4202c;border:2px solid #fff;display:grid;place-items:center;font-size:8.5px;letter-spacing:-.3px;white-space:nowrap}.ht-pk .d em{position:absolute;top:-4px;right:-8px;font-style:normal;font-size:10px}.ht-pk .d em.y{width:7px;height:10px;background:#f5c518;border-radius:1px;right:-5px;top:-2px}',
      '.ht-pk .ht-r{font-style:normal;font-size:9.5px;border-radius:4px;padding:0 4px}.ht-r.g{background:#2f8a4e}.ht-r.o{background:#b5782a}.ht-r.r{background:#a63a3a}.ht-r.in{background:#3ccf7a;color:#06210f}',
      '.ht-pk.sw .d{background:#3ccf7a;color:#06210f}.ht-pk.sw .nm{color:#7fe0a6}.ht-pk s{font-size:9.5px;color:#ff9a9a}.ht-pk.inj .d{background:#ff6b6b}',
      '.ht-ov.picking .ht-pk{cursor:pointer}.ht-ov.picking .ht-pk .d{box-shadow:0 0 0 3px #4ea1ff88;animation:htPk 1s infinite alternate}@keyframes htPk{to{box-shadow:0 0 0 6px #4ea1ff33}}',
      '.ht-rec{border:1px solid var(--ln);border-radius:10px;padding:7px 9px;margin-bottom:6px;display:flex;align-items:center;gap:7px;background:var(--cd2);white-space:nowrap;flex-wrap:wrap}.ht-rec.on{border-style:dashed;border-color:#4ea1ff}',
      '.ht-rec .o{color:#ff8f8f;font-weight:700}.ht-rec .i{color:#7fe0a6;font-weight:700}.ht-rec small{color:var(--mu);font-weight:500}',
      '.ht-chip{font-size:11px;border-radius:9px;padding:1px 7px;background:#8a98ad22;color:#c9d4e4}.ht-chip.r{background:#ff6b6b22;color:#ff9a9a}.ht-chip.y{background:#f0b04a22;color:#f3c477}.ht-chip.b{background:#4ea1ff22;color:#9cc8ff}',
      '.ht-btn{margin-left:auto;font:inherit;background:#4ea1ff;color:#06162b;font-weight:800;border:0;border-radius:8px;padding:5px 11px;font-size:12px;cursor:pointer}.ht-btn.g{background:transparent;border:1px solid var(--ln);color:var(--mu)}',
      '.ht-sub-h{color:var(--mu);font-size:12px;margin:4px 0}',
      '.ht-bench{display:grid;grid-template-columns:1fr 1fr;gap:5px}.ht-bn{font:inherit;color:var(--tx);background:transparent;border:1px solid var(--ln);border-radius:8px;padding:5px 7px;display:flex;align-items:center;gap:6px;font-size:12px;cursor:pointer;text-align:left}.ht-bn em{margin-left:auto;font-style:normal;font-size:11px}.ht-bn.pick{border-color:#4ea1ff;background:#4ea1ff22}',
      '.ht-dots{display:inline-flex;gap:3px;vertical-align:1px}.ht-dots u{display:inline-block;width:8px;height:8px;border-radius:50%;background:#3ccf7a}.ht-dots u.u{background:#3a465a}.ht-dots u.q{background:#4ea1ff}',
      '.ht-opp{margin-top:10px}.ht-opp p{margin:2px 0;font-size:12px;color:#cfe4ff}.ht-opp b{color:#fff}',
      '.ht-subs .ht-box:last-child{margin-top:10px}.ht-bar{display:flex;height:10px;border-radius:6px;overflow:hidden;margin:6px 0;background:#22304a}.ht-bar u{display:block}.ht-leg{display:flex;gap:12px;font-size:11px;color:var(--mu)}',
      '.ht-sent .ht-btn{margin-left:8px;vertical-align:middle}.ht-sent{margin:0 14px 10px;border:1px dashed #4ea1ff;border-radius:12px;padding:9px 12px;background:#4ea1ff12}.ht-sent p{margin:2px 0}.ht-sent .ok{color:#7fe0a6}.ht-sent .bad{color:#ff9a9a}.ht-sent ul{margin:4px 0 0;padding-left:18px;columns:2}.ht-sent li{margin:2px 0}',
      '.ht-ft{display:flex;align-items:center;gap:12px;padding:11px 16px;border-top:1px solid var(--ln);background:color-mix(in srgb,var(--bg,#0b1220) 80%,#1b2a44);flex-wrap:wrap}',
      '.ht-steps{display:flex;gap:6px}.ht-steps span{font-size:12px;border-radius:20px;padding:4px 10px;background:#8a98ad22;color:var(--mu);font-weight:700}.ht-steps span.ok{background:#3ccf7a22;color:#7fe0a6}',
      '.ht-clk{font-size:12px;color:var(--mu)}',
      '.ht-go{margin-left:auto;font:inherit;background:#ff5d6c;color:#fff;font-weight:800;border:0;border-radius:10px;padding:10px 20px;font-size:14px;cursor:pointer}.ht-go[disabled]{opacity:.6}',
      '.qs-htb{font:inherit;font-size:11px;border:1px solid #ff5d6c;background:#ff5d6c22;color:#fff;border-radius:8px;padding:3px 8px;cursor:pointer;font-weight:700}'
    ].join('\n');
    document.head.appendChild(s);
  }

  Y.mods.halftime = { tick: tick, open: open, close: close, isHT: isHT, _H: H };
  try { tick(); } catch (e) { }
})();
