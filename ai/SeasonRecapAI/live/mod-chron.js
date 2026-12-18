/* 야고비 6 — 📜 커리어 연대기 · 장(章) (mod-chron.js, jacob 12-07 21:27 KST "3은 이번 업데이트에도 넣을 수 있겠는데?")
   기록실 › 명예의 전당 › 트로피 · 레전드 › 감독 연대기, at the top (in place of the old one-line club list):
   · 시즌 막대 — the whole career on one bar, one colour per club, the days without a club in grey, marks for 부임 · 떠남 · 우승 · 승격 · 강등.
   · 장 카드 — one chapter per stay at a club (a move mid-season starts a new chapter): the record (공식전 · 승무패 · 경기당 승점),
     the best finish and trophies, the front page the paper kept from that time, the rival (or the team met most), the best win,
     and a link to the 시즌 결산 that was filed.
   · 비서 한 줄 — the story so far in one sentence.
   Numbers come from what 야고비 already keeps (one source): the seasons of YG.chronSeasons (the chronicle below uses the same),
   the match log (YG.recordMatches), the day the manager came to each club ('clubjoin'), the paper's archive ('paperarc'),
   the filed season reviews ('reviews'). Loaded only when the chronicle opens; nothing runs during a match; writes nothing to FM.
   Its only store: careerKey 'chrc' = the colour of each club as FM gave it while the manager was there (kept after he leaves). */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.chron) return;
  var esc = Y.esc;
  function rg(to, label) { return '<button type="button" class="rgo" data-rgo="' + esc(to) + '">' + esc(label) + '</button>'; }   // rec-link-v1
  function cn(n) { try { return Y.cleanName(n); } catch (e) { return String(n || ''); } }
  function md(s) { var p = String(s || '').slice(5, 10).split('-'); return p.length === 2 && +p[0] ? +p[0] + '/' + +p[1] : ''; }
  function days(a, b) { var x = Date.parse(a), y = Date.parse(b); return isNaN(x) || isNaN(y) ? null : Math.round((y - x) / 864e5); }
  function sk(s) { var m = String(s || '').match(/\d{4}/); return m ? +m[0] : 0; }
  function isFriendly(c) { return /친선|friendly/i.test(String(c || '')); }
  function load(k, def) { try { var v = Y.loadJson(k, def); return v == null ? def : v; } catch (e) { return def; } }
  function ckey(d, w) { return Y.careerKey(d, w); }
  function live(d) { try { if (Y.matchOn && Y.matchOn()) return true; } catch (e) { } var m = d && d.liveMatch && d.liveMatch.match; return !!(m && m.live && !m.done); }
  function pts(m) { return m.res === 'W' ? 3 : m.res === 'D' ? 1 : 0; }
  // 조사: 받침 있으면 a, 없으면 b ('으로/로'는 ㄹ 받침이면 b). 한글이 아닌 끝 글자는 (a) 꼴로
  function jo(w, a, b) { w = String(w || ''); var c = w.charCodeAt(w.length - 1); if (!(c >= 0xac00 && c <= 0xd7a3)) return w + (a === b ? a : '(' + a.charAt(0) + ')' + b); var t = (c - 0xac00) % 28; return w + (t && !(a === '으로' && t === 8) ? a : b); }
  function pct(x) { return Math.round(x * 1000) / 10; }

  // ── colours: FM's colour for the club we are at, remembered for later; a fixed calm palette for the rest ──
  var PAL = ['#3b6fd1', '#c0504d', '#2e9e6b', '#d08a2c', '#7d5fc9', '#3aa3a3', '#b5527f', '#6f8f2f'];
  function hash(s) { var h = 0; s = String(s || ''); for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
  function hex(c) { c = String(c || '').trim(); var m = /^#?([0-9a-f]{6})$/i.exec(c); if (m) return '#' + m[1].toLowerCase(); m = /^rgb\(\s*(\d+)\D+(\d+)\D+(\d+)/i.exec(c); return m ? '#' + [m[1], m[2], m[3]].map(function (v) { return ('0' + (+v).toString(16)).slice(-2); }).join('') : ''; }
  function lum(h) { var n = parseInt(h.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255; return (0.299 * r + 0.587 * g + 0.114 * b) / 255; }
  function colours(d) {
    var K = ckey(d, 'chrc'), S = load(K, null) || {}, c = hex(d.color);
    // a near-white or near-black club colour reads as no colour on the bar: keep the palette for those
    if (c && d.club && (lum(c) > 0.86 || lum(c) < 0.1)) c = '';
    if (c && d.club && S[d.club] !== c) { S[d.club] = c; try { Y.saveJson(K, S); } catch (e) { } }
    var used = {}, got = {}; Object.keys(S).forEach(function (k) { used[S[k]] = 1; });
    return function (club) {
      if (S[club]) return S[club]; if (got[club]) return got[club];
      // a calm colour no other chapter uses, starting from the club's own place in the palette
      var i0 = hash(club) % PAL.length, c = PAL[i0];
      for (var i = 0; i < PAL.length; i++) { var t = PAL[(i0 + i) % PAL.length]; if (!used[t] && !near(t)) { c = t; break; } }
      used[c] = 1; got[club] = c; return c;
    };
    function near(t) { return Object.keys(used).some(function (u) { var a = parseInt(u.slice(1), 16), b = parseInt(t.slice(1), 16); return Math.abs(((a >> 16) & 255) - ((b >> 16) & 255)) + Math.abs(((a >> 8) & 255) - ((b >> 8) & 255)) + Math.abs((a & 255) - (b & 255)) < 90; }); }
  }

  // the front page a chapter keeps: the biggest edition (a title or a final over a crisis), the latest of equals
  var EDR = ['title', 'cupfinal', 'playoff', 'survival', 'euro', 'finalday', 'derby', 'semi', 'opening', 'party', 'crisis', 'regular'];
  // ── the chapters: one per stay at a club, in time order ──
  function model(d) {
    if (!d || live(d)) return [];
    var CS = null; try { CS = Y.chronSeasons(d); } catch (e) { CS = null; }
    var seasons = CS ? CS.seasons : {}, order = CS ? CS.order.slice() : [];
    var log = []; try { log = (Y.recordMatches(d) || []).filter(function (m) { return m && m.date && m.res && !isFriendly(m.comp); }); } catch (e) { }
    log = log.slice().sort(function (a, b) { return String(a.date).localeCompare(String(b.date)); });
    var CJ = load(ckey(d, 'clubjoin'), null) || {}, J = CJ.J || {};
    // first and last match of each season at each club (to order two clubs in one season, and to cut the bar)
    var span = {}, perSea = {};
    log.forEach(function (m) {
      var club = m.club || d.club || '', sea = m.season || '', k = sea + '|' + club, s = span[k] || (span[k] = { a: m.date, b: m.date, n: 0 });
      if (m.date < s.a) s.a = m.date; if (m.date > s.b) s.b = m.date; s.n++; perSea[sea] = (perSea[sea] || 0) + 1;
      if (!seasons[k] && sea && club) { seasons[k] = { season: sea, club: club }; order.push(k); }   // a season the chronicle has not filed yet
    });
    order = order.filter(function (k, i) { return order.indexOf(k) === i && seasons[k] && seasons[k].club; });
    order.sort(function (a, b) { var x = sk(seasons[a].season) - sk(seasons[b].season); if (x) return x; var ja = (span[a] && span[a].a) || (J[seasons[a].club] && J[seasons[a].club].at) || '', jb = (span[b] && span[b].a) || (J[seasons[b].club] && J[seasons[b].club].at) || ''; return ja.localeCompare(jb); });
    var ch = [];
    order.forEach(function (k) {
      var x = seasons[k], last = ch[ch.length - 1];
      if (!last || last.club !== x.club) { last = { club: x.club, keys: [], seasons: [], pre: true }; ch.push(last); }
      last.keys.push(k); last.seasons.push(x.season); if (!x.pre) last.pre = false;
    });
    var PA = (load(ckey(d, 'paperarc'), null) || {}).list || [], RV = load(ckey(d, 'reviews'), []) || [];
    ch.forEach(function (c, i) {
      var ks = {}; c.keys.forEach(function (k) { ks[k] = 1; });
      var ms = log.filter(function (m) { return ks[(m.season || '') + '|' + (m.club || d.club || '')]; });
      c.ms = ms; c.n = ms.length; c.w = 0; c.dr = 0; c.l = 0; c.p = 0; c.gf = 0; c.ga = 0;
      ms.forEach(function (m) { if (m.res === 'W') c.w++; else if (m.res === 'D') c.dr++; else c.l++; c.p += pts(m); c.gf += +m.gf || 0; c.ga += +m.ga || 0; });
      c.from = ms.length ? ms[0].date : ''; c.to = ms.length ? ms[ms.length - 1].date : '';
      var j = J[c.club]; c.came = j && j.at ? j.at : '';
      c.cur = i === ch.length - 1 && c.club === d.club;
      // the share of each season this stay covers (two clubs in one season split it by matches)
      c.w8 = c.keys.reduce(function (t, k) { var x = seasons[k], s = span[k]; return t + (s && perSea[x.season] ? Math.max(0.12, s.n / perSea[x.season]) : 1); }, 0);
      // best finish · trophies · how the seasons ended (the chronicle's own headline rule)
      c.best = null; c.tro = []; c.marks = []; c.rows = [];
      c.keys.forEach(function (k) {
        var x = seasons[k], ln = x.ln || {}, cc = x.c || {}, cs = x.cs || {}, done = !(x.season === d.season && x.club === d.club && !cc.done);
        var pos = ln.pos || cc.pos || (cs.position ? parseInt(cs.position, 10) : null);
        var sm = ms.filter(function (m) { return (m.season || '') === x.season; }), sp = 0; sm.forEach(function (m) { sp += pts(m); });
        c.rows.push({ s: x.season, n: sm.length, p: sm.length ? sp / sm.length : null, pos: pos, done: done, div: cc.div || ln.division || cs.division || '' });
        if (done && pos && (!c.best || pos < c.best.pos)) c.best = { pos: pos, season: x.season, div: cc.div || ln.division || cs.division || '' };
        (cs.trophies ? String(cs.trophies).split(/,\s*/).filter(Boolean) : []).forEach(function (t) { c.tro.push({ t: t, s: x.season }); });
        var h = null; try { h = Y.chHeadline ? Y.chHeadline({ pos: pos, teams: ln.teams || cc.teams, done: done, played: ln.played != null ? ln.played : cc.played }, x.cs) : null; } catch (e) { }
        if (h && done && (h[2] === 'champ' || h[2] === 'up' || h[2] === 'down' || h[2] === 'cup')) c.marks.push({ k: k, ic: h[0], t: x.season + ' ' + h[1] });
      });
      // the front page kept from this stay: a special edition first, else the latest
      var a = c.from || c.came || '', b = c.cur ? '9999' : (c.to || '');
      var pp = PA.filter(function (p) { return p && p.date && (!a || p.date >= a) && (!b || p.date <= b) && (!p.season || c.seasons.indexOf(p.season) >= 0); });
      c.papers = pp.length; c.paper = null; pp.forEach(function (p) { var r = EDR.indexOf(p.ed), q = c.paper ? EDR.indexOf(c.paper.ed) : 99; if (r < 0) r = 50; if (!c.paper || r <= q) c.paper = p; });
      // the rival: FM's derby / rivals while we are there; for a club we left, the team met most
      var opp = {}; ms.forEach(function (m) { if (!m.opp) return; var o = opp[m.opp] || (opp[m.opp] = { n: 0, w: 0, dr: 0, l: 0 }); o.n++; if (m.res === 'W') o.w++; else if (m.res === 'D') o.dr++; else o.l++; });
      var riv = null;
      if (c.cur && Y.rivalOf) Object.keys(opp).forEach(function (t) { var r = null; try { r = Y.rivalOf(d, t); } catch (e) { } if (r && r.tier !== 'area' && (!riv || opp[t].n > riv.o.n)) riv = { t: t, o: opp[t], kind: r.tier === 'derby' ? '더비' : '라이벌' }; });
      if (!riv) Object.keys(opp).forEach(function (t) { if (opp[t].n >= 2 && (!riv || opp[t].n > riv.o.n)) riv = { t: t, o: opp[t], kind: '자주 만난 상대' }; });
      c.riv = riv;
      // the best win: margin first, then goals
      c.bw = null; ms.forEach(function (m) { if (m.res !== 'W') return; var g = (+m.gf || 0) - (+m.ga || 0); if (!c.bw || g > c.bw.g || (g === c.bw.g && (+m.gf || 0) > (+c.bw.m.gf || 0))) c.bw = { m: m, g: g }; });
      // the season review filed at this club (latest)
      c.rv = RV.filter(function (r) { return r && r.club === c.club && c.seasons.indexOf(r.season) >= 0; }).pop() || null;
    });
    // days without a club between two stays: the last match at the old club → the day he came to the new one
    for (var i = 1; i < ch.length; i++) { var g = ch[i - 1].to && ch[i].came ? days(ch[i - 1].to, ch[i].came) : null; ch[i].gap = g != null && g > 0 ? g : null; }
    return ch;
  }

  // ── drawing ──
  var CSS = '.chr .yg-ground>div{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:14px;padding-top:12px}.chr .yg-ground>div>div{border-left:2px solid var(--acc);padding-left:12px;display:grid;gap:5px}.chr .yg-ground :is(small,p){color:var(--muted);font-size:14px;line-height:1.6}.chr .yg-ground b{font-size:16px}.chr .yg-ground span{color:var(--acc)}.chr .yg-ground{overflow-wrap:anywhere}.chr .yg-ground p{margin:12px 0 0}'
    + '.chr{padding:13px 15px 12px}.chr h3{margin:0 0 8px}'
    + '.gr{margin-top:10px;border:1px solid var(--line);border-radius:8px;padding:7px 11px;background:var(--soft)}.gr summary{cursor:pointer;font-weight:800;font-size:13px}.gr summary small{font-weight:600;color:var(--muted);margin-left:6px}.gr[open] summary{margin-bottom:6px}'
    + '.gr-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(420px,1fr));gap:2px 18px}.gr-r{display:grid;grid-template-columns:84px 170px 1fr;gap:8px;align-items:center;font-size:12.5px;padding:3px 0;border-top:1px solid var(--line)}'
    + '.gr-l{color:var(--muted);font-weight:700}.gr-sp{width:170px;height:34px}.gr-sp path{fill:none;stroke:var(--acc);stroke-width:2}.gr-sp circle{fill:var(--acc)}.gr-dv{stroke:var(--faint);stroke-dasharray:2 3}'
    + '.gr-v{font-variant-numeric:tabular-nums;min-width:0}.gr-v small{color:var(--faint)}.gr-v b.up{color:var(--good,var(--uic5_15_1, #4cc38a))}.gr-v b.dn{color:var(--bad,var(--uic1_14_2, #ff6b6b))}.gr-n{margin:6px 0 0;font-size:11.5px;color:var(--faint)}'
    + '.chr-band{display:flex;height:30px;border-radius:7px;overflow:hidden;background:var(--soft)}'
    + '.chr-band>div{display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:750;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;padding:0 6px;border-right:2px solid var(--panel);min-width:0}'
    + '.chr-band>div:last-child{border-right:0}.chr-band .gap{background:repeating-linear-gradient(135deg,var(--line) 0 4px,transparent 4px 8px)}'
    + '.chr-mk{position:relative;height:30px;margin-top:2px}.chr-mk span{position:absolute;top:0;transform:translateX(-50%);font-size:11.5px;color:var(--muted);white-space:nowrap;text-align:center;line-height:1.2}'
    + '.chr-mk span:before{content:"▲";display:block;font-size:8px;color:var(--faint)}.chr-mk span.l{transform:none}.chr-mk span.r{transform:translateX(-100%)}'
    + '.chr-history{display:flex;position:relative;margin:4px 0}.chr-history .rgo{display:block;width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;line-height:20px}'
    + '.chr-rank{position:absolute;top:20px;width:100%;height:48px;pointer-events:none}.chr-history .chr-pos{width:auto;max-width:100%;margin:auto;background:var(--panel)}'
    + '.chr-cs{display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:10px;margin-top:6px}'
    + '.chr-c{background:var(--soft);border:1px solid var(--line);border-radius:10px;padding:10px 12px;min-width:0;display:flex;flex-direction:column;gap:7px;border-top:3px solid var(--chc,var(--line))}'
    + '.chr-hd{display:flex;align-items:baseline;gap:7px;flex-wrap:wrap}.chr-hd i{font-style:normal;font-size:11px;font-weight:800;padding:1px 7px;border-radius:9px;background:var(--panel);color:var(--muted)}'
    + '.chr-hd b{font-size:15px}.chr-hd small{color:var(--faint);font-size:12px;width:100%}'
    + '.chr-rec{display:flex;gap:6px}.chr-rec>div{flex:1;background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:5px 8px;min-width:0}'
    + '.chr-rec small{display:block;font-size:11px;color:var(--faint)}.chr-rec b{font-size:15px;font-variant-numeric:tabular-nums;white-space:nowrap}'
    + '.chr-pp{background:var(--uin37, #efe9dc);color:var(--uin9, #1b1b1b);border-radius:6px;padding:7px 9px}.chr-pp em{display:block;font-style:normal;font:900 9.5px Georgia,serif;letter-spacing:1.5px;border-bottom:1px solid var(--uin9, #1b1b1b);padding-bottom:2px;margin-bottom:3px;text-transform:uppercase}'
    + '.chr-pp b{display:block;font:900 15px/1.2 Georgia,"Pretendard",serif}.chr-pp span{display:block;font-size:11.5px;margin-top:2px;color:var(--uin14, #3a3a3a)}'
    + '.chr-ln{display:flex;gap:7px;align-items:baseline;font-size:12.5px;min-width:0}.chr-ln u{text-decoration:none;flex:none;font-size:11px;font-weight:750;padding:1px 7px;border-radius:9px;background:var(--panel);color:var(--muted)}'
    + '.chr-ln span{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + '.chr-ft{display:flex;gap:6px;flex-wrap:wrap;margin-top:auto}.chr-ft button{font-size:12px;padding:4px 9px}'
    + '.chr-ss{display:flex;flex-direction:column;gap:2px;font-size:12px;color:var(--muted)}.chr-ss span{display:flex;gap:8px;font-variant-numeric:tabular-nums}.chr-ss b{color:var(--ink);font-weight:650;min-width:58px}'
    + '.chr-say{display:flex;gap:9px;align-items:flex-start;margin-top:10px;font-size:13px;color:var(--ink);background:var(--soft);border:1px solid var(--line);border-left:3px solid var(--acc,var(--uic5_15_1, #34c38f));border-radius:8px;padding:7px 10px}'
    + '.chr-more{margin-top:8px}';
  function css() { if (document.getElementById('chr-css')) return; var s = document.createElement('style'); s.id = 'chr-css'; s.textContent = CSS; document.head.appendChild(s); }

  // dpl · use the same club archive and tier rule as 레전드관. Read the ledger snapshots,
  // never dkLedgerTick (it writes and may start a follow). Group simultaneous marks per season.
  function milestones(d, ch) {
    var rows = Object.create(null), clubs = new Set(), best = Object.create(null);
    var H = window.YG_CT ? window.YG_CT() : {}, market = d.market || {};
    ch.forEach(function (c) {
      clubs.add(c.club);
      c.rows.forEach(function (r) { rows[r.s + '|' + c.club] = r; });
    });
    function mark(club, sea, k, text) {
      var r = rows[sea + '|' + club]; if (!r) return;
      var m = r.events || (r.events = {});
      (m[k] || (m[k] = [])).push(text);
    }
    function season(t) { return t.sea || t.s || (t.date && Y.lfSeasonOf && Y.lfSeasonOf(t.date)) || ''; }
    // Compare the ledger's recorded amount only (one base unit), not formatted fees or possible add-ons.
    function deal(club, k, t, sea) {
      if (!t || t.free || t.loan || !(t.amount > 0) || !isFinite(+t.amount) || !clubs.has(club)) return;
      if (t.date && d.gameDate && t.date > d.gameDate) return;
      var who = t.n || t.player || t.name, id = club + '|' + k;
      if (!who || !sea || (best[id] && best[id].amount >= +t.amount)) return;
      var fee = t.fee || (Y.moneyRawD && Y.moneyRawD(+t.amount));
      best[id] = { club: club, k: k, sea: sea, amount: +t.amount, text: cn(who) + (k === 'in' ? ' 영입' : ' 판매') + ' · 구단 최고 이적료' + (fee ? ' ' + fee : '') };
    }
    var L = load(ckey(d, 'signings'), {});
    (L.list || []).forEach(function (t) { if (t) deal(t.club, 'in', t, season(t)); });
    (market.arrivals || []).forEach(function (t) { deal(d.club, 'in', t, d.season); });
    (market.departures || []).forEach(function (t) { deal(d.club, 'out', t, d.season); });
    (d.gone || []).forEach(function (t) { if (t) deal(d.club, 'out', t, season(t)); });
    var past = d.past;
    if (past && (!past.club || past.club === d.club)) (past.deals || []).forEach(function (t) {
      if (t) deal(d.club, t.arrival ? 'in' : 'out', t, t.y && H.pastSea ? H.pastSea(d, t.y) : season(t));
    });
    clubs.forEach(function (club) {
      // A past club has a separate legend.<club> store. Never attach today's squad or past deals to it.
      var ctx = club === d.club ? d : { club: club, career: d.career, careerSeasons: d.careerSeasons, season: d.season };
      var gone = (load(ckey(ctx, 'legend.' + club), {}).g || {});
      Object.keys(gone).forEach(function (k) { var t = gone[k]; if (t) deal(club, 'out', t, season(t)); });
      if (!Y.lgAll || !H.lgTier) return;
      (Y.lgAll(ctx) || []).forEach(function (p) {
        var tier = p && H.lgTier(p);
        if (!tier || tier[1] === 'loyal' || !p.n) return;
        mark(club, p.first, 'first', cn(p.n) + ' 첫 경기');
        var g = p.gone;
        if (!p.cur && g && !g.loan && !(g.date && d.gameDate && g.date > d.gameDate))
          mark(club, season(g) || p.last, 'gone', cn(p.n) + ' 떠남' + (g.date ? ' · ' + g.date : ' · 마지막 출전 시즌'));
      });
    });
    Object.keys(best).forEach(function (k) { var b = best[k]; mark(b.club, b.sea, b.k, b.text); });
  }

  // Columns use the chapter widths and inter-club gaps of band(). Break the dotted line at a
  // move or a missing finish. The season still in progress never supplies a final place.
  function historyBand(d, ch, segs) {
    try { milestones(d, ch); } catch (e) { if (Y.diag) Y.diag('chron', e); }
    var cols = [], total = 0, maxRank = 2, hasRank = false, hasMarks = false;
    segs.forEach(function (s) {
      if (s.gap) { cols.push({ w: s.w }); total += s.w; return; }
      var c = s.c, w = s.w / c.rows.length;
      c.rows.forEach(function (r, i) {
        var done = r.done || (c.cur && d.seasonComplete), v = done && Number.isInteger(+r.pos) && +r.pos > 0 ? +r.pos : null;
        if (v) { hasRank = true; maxRank = Math.max(maxRank, v); }
        if (r.events) hasMarks = true;
        cols.push({ w: w, x: total + w / 2, i: s.i, r: r, v: v, done: done, start: !i, title: [c.club, r.s, r.div].filter(Boolean).join(' · ') });
        total += w;
      });
    });
    if (!hasRank && !hasMarks) return '';
    var path = '', prev = false;
    var cells = cols.map(function (b) {
      if (!b.r) { prev = false; return '<div style="flex:' + b.w + '"></div>'; }
      var r = b.r, ev = r.events || {}, y = b.v ? 12 + 24 * (b.v - 1) / (maxRank - 1) : 24;
      if (b.v) path += (prev && !b.start ? 'L' : 'M') + (1000 * b.x / total).toFixed(2) + ' ' + y.toFixed(2);
      prev = !!b.v;
      function btn(cls, label, detail, k) {
        var title = esc(b.title + (detail ? ' · ' + detail : '') + ' · ' + (b.i + 1) + '장 보기');
        return '<button type="button" class="rgo ' + cls + '" data-chrgo="' + b.i + '" data-season="' + esc(r.s) + '"' + (k ? ' data-k="' + k + '"' : '') + ' title="' + title + '" aria-label="' + title + '">' + esc(label) + '</button>';
      }
      function event(k, cls, icon) {
        var a = ev[k]; if (!a) return '';
        return btn(cls, icon + ' ' + a[0] + (a.length > 1 ? ' 외 ' + (a.length - 1) + '명' : ''), a.join(' · '), k);
      }
      var rank = b.v ? b.v + '위' : b.done ? '' : '진행 중';
      return '<div style="flex:' + b.w + ';min-width:0">' + btn('chr-season', r.s + (r.div ? ' · ' + r.div : ''))
        + '<div style="height:48px"><div style="position:relative;top:' + (y - 10) + 'px">' + (rank ? btn('chr-pos', rank, rank) : '') + '</div></div>'
        + event('first', 'chr-lg', '◆') + event('gone', 'chr-lg', '◆')
        + event('in', 'chr-xf', '⇄') + event('out', 'chr-xf', '⇄') + '</div>';
    }).join('');
    return '<div class="chr-history">' + (path ? '<svg class="chr-rank" aria-hidden="true" viewBox="0 0 1000 48" preserveAspectRatio="none"><path d="' + path + '" fill="none" stroke="currentColor" stroke-dasharray="3 4" vector-effect="non-scaling-stroke"/></svg>' : '') + cells + '</div>';
  }

  function band(d, ch, col) {
    var segs = [], tot = 0;
    ch.forEach(function (c, i) { if (c.gap) { var gw = Math.max(0.06, Math.min(0.6, c.gap / 300)); segs.push({ gap: 1, w: gw, t: '클럽 없이 ' + c.gap + '일' }); tot += gw; } segs.push({ c: c, w: c.w8, i: i }); tot += c.w8; });
    if (!tot) return '';
    var x = 0, mk = [];
    var html = '<div class="chr-band">' + segs.map(function (s) {
      var st = x / tot; x += s.w; var en = x / tot;
      if (s.gap) return '<div class="gap" style="flex:' + s.w + '" title="' + esc(s.t) + '"></div>';
      var c = s.c, bg = col(c.club), fg = lum(bg) > 0.6 ? '#111' : '#fff';
      mk.push({ x: st, t: s.i === 0 ? '시작' : '부임' + (c.came ? ' ' + md(c.came) : '') });
      c.marks.forEach(function (m) { var ki = c.keys.indexOf(m.k), f = st + (en - st) * ((ki + 0.85) / c.keys.length); mk.push({ x: f, t: m.ic, title: m.t }); });
      if (!c.cur) mk.push({ x: en, t: '떠남' + (c.to ? ' ' + md(c.to) : '') });
      else mk.push({ x: 1, t: '지금' });
      return '<div style="flex:' + s.w + ';background:' + bg + ';color:' + fg + '" title="' + esc(c.club + ' · ' + c.seasons[0] + (c.seasons.length > 1 ? ' ~ ' + c.seasons[c.seasons.length - 1] : '')) + '">' + (en - st >= 0.07 ? esc(c.club) : '') + '</div>';
    }).join('') + '</div>';
    // marks: a label that would sit on top of the one before shows only its icon (the full text stays in the tooltip)
    var lastX = -1;
    html += '<div class="chr-mk">' + mk.map(function (m) {
      var near = m.x - lastX < 0.075, cls = m.x < 0.03 ? 'l' : m.x > 0.97 ? 'r' : '', t = m.t;
      if (near && m.title == null) { t = t.split(' ')[0]; if (m.x - lastX < 0.035) return ''; }
      lastX = m.x;
      return '<span class="' + cls + '" style="left:' + pct(m.x) + '%"' + (m.title ? ' title="' + esc(m.title) + '"' : '') + '>' + esc(t) + '</span>';
    }).join('') + '</div>';
    return html + historyBand(d, ch, segs);
  }
  function card(d, c, i, col) {
    var range = c.seasons[0] + (c.seasons.length > 1 ? ' ~ ' + c.seasons[c.seasons.length - 1] : '');
    var when = c.cur ? '진행 중' : (c.to ? '떠남 ' + md(c.to) : '');
    var sub = [range, c.seasons.length > 1 ? c.seasons.length + '시즌' : '', c.came ? '부임 ' + md(c.came) + (c.gap ? ' · 클럽 없이 ' + c.gap + '일 뒤' : '') : '', when].filter(Boolean).join(' · ');
    var h = '<div class="chr-c" tabindex="-1" data-chrcard="' + i + '" style="--chc:' + col(c.club) + '"><div class="chr-hd"><i>' + (i + 1) + '장</i><b>' + rg(c.club === d.club ? 'club:' : 'ss:' + c.seasons[c.seasons.length - 1] + '|' + c.club, c.club) + '</b><small>' + esc(sub) + '</small></div>';
    h += seals(c, i);
    if (c.n) {
      h += '<div class="chr-rec"><div><small>공식전</small><b>' + c.n + '경기</b></div><div><small>승 · 무 · 패</small><b>' + c.w + '-' + c.dr + '-' + c.l + '</b></div><div><small>경기당 승점</small><b>' + (c.p / c.n).toFixed(2) + '</b></div></div>';
    } else if (c.pre) h += '<div class="chr-ln"><u>📼</u><span>야고비 연결 이전 · 게임의 감독 경력 기록</span></div>';
    if (c.rows.length > 1) h += '<div class="chr-ss">' + c.rows.slice(-4).map(function (r) { return '<span><b>' + rg('ss:' + r.s + '|' + c.club, r.s) + '</b>' + [r.n ? r.n + '경기 · ' + r.p.toFixed(2) + '점' : '', r.pos ? r.pos + '위' + (r.done ? '' : ' (지금)') : ''].filter(Boolean).join(' · ') + '</span>'; }).join('') + '</div>';
    var fin = [];
    if (c.best) fin.push('최고 ' + c.best.pos + '위' + (c.seasons.length > 1 ? ' (' + c.best.season + ')' : ''));
    if (c.tro.length) fin.push('🏆 ' + c.tro.length + ' · ' + c.tro.slice(-2).map(function (t) { return t.t; }).join(', '));
    if (fin.length) h += '<div class="chr-ln"><u>성적</u><span title="' + esc(fin.join(' · ')) + '">' + esc(fin.join(' · ')) + '</span></div>';
    if (c.paper) h += '<div class="chr-pp" title="' + esc((c.paper.tag || '') + ' · ' + (c.paper.date || '')) + '"><em>' + esc(c.paper.name || '야고비 스포츠') + ' · ' + esc(md(c.paper.date)) + '</em><b>' + esc(c.paper.hl || '') + '</b>' + (c.paper.sub ? '<span>' + esc(c.paper.sub) + '</span>' : '') + '</div>';
    if (c.riv) { var o = c.riv.o; h += '<div class="chr-ln"><u>' + esc(c.riv.kind) + '</u><span>' + rg('v:rival', c.riv.t) + ' · ' + o.n + '경기 ' + o.w + '승 ' + o.dr + '무 ' + o.l + '패</span></div>'; }
    if (c.bw) { var m = c.bw.m; h += '<div class="chr-ln"><u>최고의 승리</u><span>' + (m.home ? '' : '@ ') + rg('v:matches', m.opp) + ' ' + (+m.gf || 0) + '-' + (+m.ga || 0) + ' · ' + esc(md(m.date)) + '</span></div>'; }
    var ft = '';
    if (c.rv) ft += '<button type="button" class="ghost" data-sropen="' + esc(c.rv.id) + '">📖 ' + esc(c.rv.season) + ' 시즌 결산</button>';
    if (ft) h += '<div class="chr-ft">' + ft + '</div>';
    return h + '</div>';
  }
  // yic-v2 (jacob 12-11 추가본 전각 도장): 장마다 그 시절을 도장 몇 개로 (명장 · 절정 · 승/무/패 · 결전 · 득점 · 철벽 · 영입 · 신성 · 주장 · 경고 · 퇴장), 최대 5개
  function seals(c, i) {
    if (!Y.yic) return '';   // a chapter from before 야고비 (no matches) still gets 명장 · 절정 · 떠남 · 부임
    var S = [], g = c.n || 0, ppg = g ? c.p / g : 0, add = function (k, t) { if (S.length < 5) S.push(Y.yic(k, '', t)); };
    if (c.tro.length) add('k-master', '명장 · 트로피 ' + c.tro.length + '개');
    if (c.best && c.best.pos <= 3) add('k-peak', '절정 · 최고 ' + c.best.pos + '위 (' + c.best.season + ')');
    if (g >= 5) add(ppg >= 1.8 ? 'k-win' : ppg <= 1.0 ? 'k-loss' : 'k-draw', '경기당 ' + ppg.toFixed(2) + '점');
    if (c.riv && c.riv.o.n >= 4) add('k-derby', '결전 · ' + jo(c.riv.t, '과', '와') + ' ' + c.riv.o.n + '경기');
    if (g >= 10 && c.gf / g >= 2) add('k-goal', '득점 · 경기당 ' + (c.gf / g).toFixed(1) + '골');
    if (g >= 10 && c.ga / g <= 0.9) add('k-wall', '철벽 · 경기당 ' + (c.ga / g).toFixed(1) + '실점');
    if (c.seasons.length >= 3) add('k-cap', '오래 맡은 팀 · ' + c.seasons.length + '시즌');
    if (c.cur && g) { var r5 = c.ms.slice(-5), p5 = 0; r5.forEach(function (m) { p5 += pts(m); }); if (r5.length === 5 && p5 <= 4) add('k-warn', '경고 · 최근 5경기 ' + p5 + '점'); }
    if (!c.cur && c.to) add('k-red', '떠남 · ' + md(c.to));
    add(i ? 'k-sign' : 'k-star', i ? '새 클럽 부임' : '첫 장 · 감독 데뷔');
    return '<div class="chr-seal">' + S.join('') + '</div>';
  }
  function say(d, ch) {
    var c = ch[ch.length - 1], p = ch.length > 1 ? ch[ch.length - 2] : null; if (!c) return '';
    var r = function (x) { return x.n ? (x.p / x.n).toFixed(2) : null; };
    var s;
    if (p) {
      s = jo(p.club, '에서', '에서') + ' ' + (p.n ? p.n + '경기를 치르고 ' : '') + jo(c.club, '으로', '로') + ' 왔어요' + (c.gap ? ' (클럽 없이 ' + c.gap + '일)' : '') + '.';
      if (c.n >= 3 && p.n >= 3) { var a = +r(c), b = +r(p); s += ' ' + c.club + '에서는 ' + c.n + '경기 경기당 ' + r(c) + '점으로, ' + (a > b + 0.15 ? '전 클럽 때보다 좋아요.' : a < b - 0.15 ? '전 클럽 때보다 힘든 길이에요.' : '전 클럽 때와 비슷해요.'); }
      else if (c.n) s += ' 새 장은 이제 ' + c.n + '경기째예요.';
    } else {
      s = jo(c.club, '에서', '에서') + ' ' + c.seasons.length + '시즌째' + (c.n ? ', 공식전 ' + c.n + '경기 경기당 ' + r(c) + '점이에요.' : '예요.');
      if (c.best) s += ' 지금까지 최고 순위는 ' + c.best.pos + '위(' + c.best.season + ')예요.';
    }
    if (c.tro.length) s += ' 트로피 ' + c.tro.length + '개를 들었어요.';
    var av = ''; try { av = Y.coachAv ? Y.coachAv() : ''; } catch (e) { }
    return '<div class="chr-say">' + (av || '') + '<span>' + esc(s) + '</span>' + (Y.yic ? Y.yic('k-ygb', '', '야고비 연대기') : '') + '</div>';
  }

  var CACHE = { k: '', h: '' }, MORE = false;
  // ── grow-v1 (⑦ 구단 성장 곡선): the club we are at, season by season. League place and points from the game's own season
  //    lines; crowd · wages · budget · board · fans from the once-a-day snapshot (app.js growTick, careerKey 'cgrow').
  //    Shown only with two seasons or more; folded, so the chapters stay first.
  var MOOD = [[/매우 불만|격분|분노/, 1], [/불만/, 2], [/보통|그럭저럭|무난/, 3], [/매우 만족/, 5], [/열광|환상|최고/, 6], [/만족|기대 이상|좋/, 4]];
  function moodOf(t) { t = String(t || ''); if (!t) return null; for (var i = 0; i < MOOD.length; i++) if (MOOD[i][0].test(t)) return MOOD[i][1]; return null; }
  function money(v) { try { return Y.moneyShown ? Y.moneyShown(v) : String(Math.round(v)); } catch (e) { return String(Math.round(v)); } }
  function spark(V, inv, lo, hi) {
    var W = 220, H = 38, P = V.filter(function (v) { return v.v != null; }); if (P.length < 2) return '';
    var mn = lo != null ? lo : Math.min.apply(null, P.map(function (v) { return v.v; })), mx = hi != null ? hi : Math.max.apply(null, P.map(function (v) { return v.v; })); if (mx === mn) { mx += 1; mn -= 1; }
    var X = function (i) { return 6 + i * (W - 12) / Math.max(1, V.length - 1); }, Yy = function (v) { var t = (v - mn) / (mx - mn); return 5 + (inv ? t : 1 - t) * (H - 10); };
    var path = '', ticks = '';
    V.forEach(function (v, i) { if (v.v == null) return; path += (path ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Yy(v.v).toFixed(1); if (v.mk) ticks += '<line x1="' + X(i).toFixed(1) + '" y1="2" x2="' + X(i).toFixed(1) + '" y2="' + (H - 2) + '" class="gr-dv"><title>' + esc(v.mk) + '</title></line>'; });
    var dots = V.map(function (v, i) { return v.v == null ? '' : '<circle cx="' + X(i).toFixed(1) + '" cy="' + Yy(v.v).toFixed(1) + '" r="' + (i === V.length - 1 ? 3.6 : 2.4) + '"><title>' + esc(v.s + ' · ' + v.t) + '</title></circle>'; }).join('');
    return '<svg class="gr-sp" viewBox="0 0 ' + W + ' ' + H + '" preserveAspectRatio="none">' + ticks + '<path d="' + path + '"/>' + dots + '</svg>';
  }
  function grow(d) {
    var me = cn(d.club), G = load(ckey(d, 'cgrow'), {}) || {}, by = {};
    (d.seasonLines || []).forEach(function (x) { if (x && cn(x.club) === me && x.season) by[x.season] = { s: x.season, div: x.division, pos: +x.pos || null, teams: +x.teams || null, pts: +x.points || null }; });
    Object.keys(G).forEach(function (k) { var i = k.lastIndexOf('|'), c = k.slice(0, i), se = k.slice(i + 1), g = G[k]; if (cn(c) !== me || !g) return; var o = by[se] || (by[se] = { s: se, div: g.div }); o.crowd = g.crowd; o.wage = g.wage; o.tb = g.tb; o.board = g.board; o.fans = g.fans; if (!o.div) o.div = g.div; });
    var L = Object.keys(by).sort(function (a, b) { return sk(a) - sk(b); }).map(function (k) { return by[k]; });
    if (L.length < 2) return '';
    var prevDiv = null; L.forEach(function (x) { x.mk = prevDiv && x.div && x.div !== prevDiv ? prevDiv + ' → ' + x.div : ''; if (x.div) prevDiv = x.div; });
    var row = function (lab, key, fmt, inv, lo, hi) {
      var V = L.map(function (x) { var v = typeof key === 'function' ? key(x) : x[key]; return { s: x.s, v: v == null || isNaN(v) ? null : v, t: v == null || isNaN(v) ? '' : fmt(v, x), mk: x.mk }; });
      var P = V.filter(function (v) { return v.v != null; }); if (P.length < 2) return '';
      var a = P[0], b = P[P.length - 1], up = inv ? b.v < a.v : b.v > a.v, same = a.v === b.v || key === 'wage';   // more wages is neither good nor bad
      return '<div class="gr-r"><span class="gr-l">' + lab + '</span>' + spark(V, inv, lo, hi) + '<span class="gr-v"><small>' + esc(a.s) + ' ' + esc(a.t) + '</small> → <b class="' + (same ? '' : up ? 'up' : 'dn') + '">' + esc(b.t) + '</b></span></div>';
    };
    var moodT = function (v) { return ['', '매우 불만', '불만', '보통', '만족', '매우 만족', '열광'][v] || ''; };
    var rows = [row('리그 순위', 'pos', function (v, x) { return v + '위' + (x.div ? ' · ' + x.div : ''); }, true),
      row('승점', 'pts', function (v) { return v + '점'; }),
      row('평균 관중', 'crowd', function (v) { return Math.round(v).toLocaleString('ko-KR') + '명'; }),
      row('주급 총액', 'wage', function (v) { return money(v); }),
      row('시즌 이적 예산', 'tb', function (v) { return money(v); }),
      row('이사회', function (x) { return moodOf(x.board); }, moodT, false, 1, 6),
      row('팬', function (x) { return moodOf(x.fans); }, moodT, false, 1, 6)].join('');
    if (!rows) return '';
    var dv = L.filter(function (x) { return x.mk; }).map(function (x) { return x.s + ' ' + x.mk; });
    return '<details class="gr"><summary>📈 ' + esc(d.club) + ' 성장 곡선 <small>' + esc(L[0].s) + ' → ' + esc(L[L.length - 1].s) + ' · ' + L.length + '시즌' + (dv.length ? ' · 리그 이동 ' + dv.length + '번' : '') + '</small></summary>'
      + '<div class="gr-g">' + rows + '</div><p class="gr-n">세로 점선 = 리그가 바뀐 시즌 · 관중·주급·예산·분위기는 야고비가 켜져 있던 날부터 쌓여요</p></details>';
  }
  // Optional, on the Ink chronicle only. Read dated observations without loading the town.
  function groundMemo(d) {
    if(!d || !d.career || !d.club || d.archive || !/^claude-(classic|claret)$/.test(document.documentElement.dataset.uiskin) || live(d))return '';
    try {
      const valid=s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)&&+s.slice(0,4)>0&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
      const now=String(d.gameDate||'').slice(0,10);
      if(!valid(now))return '';
      const data=JSON.parse(localStorage.getItem('yagobi.pixel-town.years.v1.'+JSON.stringify([d.career,d.club])));
      if(!Array.isArray(data)||data.length>50)return '';
      const seasons=new Set(),duplicate=new Set();
      const list=data.filter(x=>{
        if(!x||x.club!==d.club||x.career&&x.career!==d.career||!valid(x.date)||x.date>now||typeof x.season!=='string'||!x.season.trim()||
          !['small','standard','large'].includes(x.park)||![1,2,3,4].includes(x.lv))return false;
        if(seasons.has(x.season))duplicate.add(x.season);
        seasons.add(x.season);return true
      }).filter(x=>!duplicate.has(x.season)).sort((a,b)=>a.date.localeCompare(b.date));
      if(list.length<2)return '';
      const a=list[0],b=list[list.length-1];
      const val=(x,k)=>Number.isSafeInteger(x[k])&&x[k]>=(k==='avg'?0:1)&&x[k]<=(k==='avg'||k==='cap'?1e9:4)?x[k]:null;
      function metric(k,name,unit){
        const left=val(a,k),right=val(b,k);
        if(left===null||right===null)return '';
        const delta=right-left;
        return '<div><small>'+name+'</small><b>'+left.toLocaleString('ko-KR')+' → '+right.toLocaleString('ko-KR')+unit+'</b><span>'+(delta===0?'변화 없음':(delta>0?'+':'')+delta.toLocaleString('ko-KR')+unit)+'</span></div>'
      }
      const facts=metric('avg','평균 관중','명')+metric('cap','수용 인원','명')+metric('train','훈련장','단계')+metric('kids','아카데미','단계');
      if(!facts)return '';
      const label=x=>esc([x.date,x.division,x.stadium].filter(Boolean).join(' · '));
      return '<details class="gr yg-ground"><summary>구장 일지　'+esc(a.season)+' → '+esc(b.season)+'　<small>픽셀 타운에 기록된 '+list.length+'개 시즌</small></summary>'+
       '<div>'+facts+'</div><p>첫 기록　'+label(a)+'<br>최근 기록　'+label(b)+'</p></details>'
    }catch(_){return ''}
  }
  function top(d) {
    if (!d || !d.club || live(d)) return '';
    css();
    // A season can finish or a deal can land without advancing the game date.
    var mk = d.market || {}, past = d.past || {};
    var k = [document.documentElement.dataset.uiskin, !!d.archive, d.career, d.club, d.gameDate, d.season, MORE, !!d.seasonComplete,
      (d.seasonLines || []).length, (d.careerSeasons || []).length, (d.legends || []).length,
      (mk.arrivals || []).length, (mk.departures || []).length, (d.gone || []).length, (past.deals || []).length].join('|');
    try { k += '|' + (Y.loadJson(Y.careerKey(d, 'matchlog') , []) || []).length; } catch (e) { }
    if (CACHE.k === k && CACHE.h) return CACHE.h + groundMemo(d) + '</div>';
    var ch = model(d); if (!ch.length) return '';
    var col = colours(d);
    var show = MORE ? ch : ch.slice(-3), off = ch.length - show.length;
    var h = '<div class="card chr"><h3>📜 감독의 장(章)<small>클럽마다 한 장 · 시즌 막대는 머문 기간만큼</small></h3>' + band(d, ch, col)
      + '<div class="chr-cs">' + show.map(function (c, i) { return card(d, c, i + off, col); }).join('') + '</div>'
      + (ch.length > 3 ? '<button type="button" class="ghost sc-moreb chr-more" data-chrmore>' + (MORE ? '최근 3장만 ▴' : '이전 장 ' + off + '개 더보기 ▾') + '</button>' : '')
      + say(d, ch) + (function () { try { return grow(d); } catch (e) { return ''; } })();
    CACHE = { k: k, h: h };
    return h + groundMemo(d) + '</div>';
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    var pick = e.target.closest('[data-chrgo]');
    if (pick) {
      var i = +pick.getAttribute('data-chrgo');
      if (!Number.isInteger(i) || i < 0 || live(Y.state && Y.state.data)) return;
      var sel = '.chr-c[data-chrcard="' + i + '"]';
      if (!document.querySelector(sel) && !MORE && Y.rerender) { MORE = true; CACHE.k = ''; Y.rerender(); }
      var target = document.querySelector(sel);
      if (target) { target.focus({ preventScroll: true }); target.scrollIntoView({ block: 'nearest' }); }
      return;
    }
    if (e.target.closest('[data-chrmore]')) { MORE = !MORE; CACHE.k = ''; try { Y.rerender && Y.rerender(); } catch (er) { } return; }
  });
  Y.mods.chron = { top: top, model: model };
})();
