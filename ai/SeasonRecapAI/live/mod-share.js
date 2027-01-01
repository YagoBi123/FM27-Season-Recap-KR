/* Yagobi 📸 경기 공유 카드 (share-v1, 패치 ③ C4)
   One picture of a finished match for a community post: score, the story line, our scorers, xG and the team numbers,
   the best player and the table move. Drawn on one canvas only when the button is pressed (nothing runs in a match,
   nothing is kept in memory after the window closes). No club crests or official logos: each side is a plain disc in
   a colour (ours = the club colour the game gives) with the first letter of its name. Settings: localStorage yagobi.share. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc, num = Y.num || function (v, n) { return (+v || 0).toFixed(n || 0); };
  var FONT = 'YgLatin,"Pretendard", "Malgun Gothic", "Apple SD Gothic Neo", sans-serif';
  var SIZES = { tall: [1080, 1350], sq: [1080, 1080] };
  var OPTS = [['xg', 'xG · 팀 기록'], ['best', '최고 선수'], ['table', '순위 · 폼'], ['scorers', '득점자']];

  function cfg() { var c = {}; try { c = JSON.parse(localStorage.getItem('yagobi.share') || '{}') || {}; } catch (e) { c = {}; } if (!SIZES[c.size]) c.size = 'tall'; OPTS.forEach(function (o) { if (c[o[0]] == null) c[o[0]] = true; }); return c; }
  function cfgSave(c) { try { localStorage.setItem('yagobi.share', JSON.stringify(c)); } catch (e) { } }

  // ── the facts on the card ──
  function st(m, home, k) { var s = home ? m.hStats : m.aStats; return s && s[k]!=null && String(s[k]).trim() && Number.isFinite(+s[k]) && +s[k]>=0 ? +s[k] : null; }
  function score(v) { return v!=null && String(v).trim() && Number.isInteger(+v) && +v>=0 ? +v : null; }
  function mineHome(d, r) { return r.mineHome != null ? !!r.mineHome : r.home === d.club; }
  function extra(e) { var m = /^(\d+)\s*\+\s*(\d+)/.exec(e.tx || ''); return m && +m[1] === +e.t ? +m[2] : 0; }
  function goalsOf(r) { return (r.ev || []).filter(function (e) { return e && (e.k === 'goal' || e.k === 'og'); }).sort(function (a, b) { return (a.t ?? 999) - (b.t ?? 999) || extra(a) - extra(b); }); }
  function minTxt(e) {
    if (e.t == null || !Number.isFinite(+e.t)) return '';
    var added = extra(e);
    return Math.round(+e.t) + (added ? '+' + added : '') + "'";
  }
  // The matches before this one in our own record (newest first), league and cup alike; friendlies left out.
  function before(d, r) {
    var L = []; try { L = (Y.mcStore(d).list || []).filter(function (x) { return x && score(x.hs)!=null && score(x.as)!=null && !x.live && x.done!==false && x.date && (mineHome(d,x)?x.home:x.away)===d.club && !(window.YG && YG.isFriendlyComp ? YG.isFriendlyComp(x.comp) : /친선|friendl/i.test(x.comp || '')); }); } catch (e) { L = []; }
    L.sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
    var i = -1; L.forEach(function (x, k) { if (i < 0 && x.id === r.id) i = k; });
    return i < 0 ? [] : L.slice(i);
  }
  function resOf(d, x) { var mh = mineHome(d, x), u = +(mh ? x.hs : x['as']) || 0, t = +(mh ? x['as'] : x.hs) || 0; return u > t ? 'W' : u < t ? 'L' : 'D'; }
  function story(d, r, us, ts, mh) {
    var G = goalsOf(r), cu = 0, ct = 0, low = 0, lateWin = null;
    G.forEach(function (e) { var ours = !!e.home === mh; if (ours) cu++; else ct++; low = Math.min(low, cu - ct); if (ours && cu - ct === 1 && us - ts === 1 && cu === us) lateWin = e; });
    if (cu!==us || ct!==ts || G.some(function(e){return e.home==null;})) {low=0;lateWin=null;}
    var L = before(d, r), run = 0, res = resOf(d, r);
    for (var i = 0; i < L.length && resOf(d, L[i]) === res; i++) run++;
    var away = !mh, bits = [];
    if (us > ts) {
      if (low <= -2) bits.push((-low) + '골 차 역전승'); else if (low < 0) bits.push('역전승');
      else if (lateWin && lateWin.t >= 85) bits.push(minTxt(lateWin) + ' 극장 결승골');
      else if (us - ts >= 3) bits.push((us - ts) + '골 차 대승');
      else if (ts === 0) bits.push('무실점 승리'); else bits.push(away ? '원정 승리' : '홈 승리');
      if (run >= 3) bits.push((away && L.slice(0, run).every(function (x) { return !mineHome(d, x); }) ? '원정 ' : '') + run + '연승');
    } else if (us === ts) {
      bits.push(low < 0 ? '끝까지 따라붙은 무승부' : us === 0 ? '0-0 무승부' : '무승부');
      var ub = 0; for (var j = 0; j < L.length && resOf(d, L[j]) !== 'L'; j++) ub++; if (ub >= 5) bits.push(ub + '경기 무패');
    } else {
      bits.push(ts - us >= 3 ? (ts - us) + '골 차 패배' : '아쉬운 패배');
    }
    return bits.join(' · ');
  }
  function ourScorers(d, r, mh) {
    var by = new Map();
    goalsOf(r).forEach(function (e) {
      if (e.home == null || !!e.home !== mh || !e.who) return;
      if (!by.has(e.who)) by.set(e.who, []);
      by.get(e.who).push(minTxt(e) + (e.og || e.k === 'og' ? ' (자책)' : ''));
    });
    var order = Array.from(by);
    if (!order.length) ((mh ? r.hMen : r.aMen) || []).forEach(function (p) {
      if (!p || !p.name || !(p.goals > 0)) return;
      order.push([p.name, p.goals > 1 ? ['×' + p.goals] : []]);
    });
    var short = order.map(function (row) { return Y.lastName ? Y.lastName(row[0]) : row[0]; });
    return order.map(function (row, i) {
      var label = short.indexOf(short[i]) === short.lastIndexOf(short[i]) ? short[i] : row[0];
      return [label].concat(row[1]).filter(Boolean).join(' ');
    });
  }
  function best(d, r, mh) {
    var men = ((mh ? r.hMen : r.aMen) || []).filter(function (p) { return p && p.name && p.rating > 0; });
    if (!men.length) return null;
    var pot = r.potm && men.filter(function (p) { return Y.cleanName(p.name) === Y.cleanName(r.potm); })[0];
    var p = pot || men.slice().sort(function (a, b) { return b.rating - a.rating; })[0], line = [];
    if (p.goals) line.push(p.goals + '골'); if (p.assists) line.push(p.assists + '도움'); if (p.keyPasses) line.push('키패스 ' + p.keyPasses);
    if (!line.length && p.tackles) line.push('태클 ' + p.tackles); if (!line.length && p.saves) line.push('선방 ' + p.saves);
    return { name: p.name, rating: +p.rating, line: line.join(' · '), potm: !!pot };
  }
  // League table move for our latest league match (the game's round chart), form of the last five, any run.
  function tableBits(d, r) {
    var out = [], L = before(d, r), ch = d.chart && d.chart.rounds || [];
    var latestLeague = (Y.mcStore(d).list || []).filter(function (x) { return x && x.hs != null && x.comp && x.comp === r.comp; }).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); })[0];
    if (latestLeague && latestLeague.id === r.id && ch.length >= 2 && d.division && r.comp === d.division) { var a = ch[ch.length - 2].pos, b = ch[ch.length - 1].pos; if (a && b) out.push({ t: '순위 ' + a + ' → ' + b, c: b < a ? 'up' : b > a ? 'dn' : '' }); }
    else if (latestLeague && latestLeague.id === r.id && d.status && d.status.position && r.comp === d.division) out.push({ t: '현재 ' + d.status.position + '위', c: '' });
    var f = L.slice(0, 5).map(function (x) { return resOf(d, x); }).reverse();
    if (f.length >= 3) out.push({ t: '폼 ' + f.join(' '), c: 'form', f: f });
    return out;
  }
  function facts(d, r) {
    var mh = mineHome(d, r), us = score(mh ? r.hs : r['as']), ts = score(mh ? r['as'] : r.hs);
    var rows = [['ExpectedGoals', 'xG', 2], ['TotalPossession', '점유율', '%'], ['TotalShots', '슈팅', 0], ['ShotsOnTarget', '유효 슈팅', 0]].map(function (k) { var h = st(r, true, k[0]), a = st(r, false, k[0]); return h == null || a == null ? null : { label:k[1], h:h, a:a, f:k[2] }; }).filter(Boolean);
    return { mh: mh, us: us, ts: ts, story: us==null || ts==null ? '' : story(d, r, us, ts, mh), scorers: ourScorers(d, r, mh), best: best(d, r, mh), table: us==null || ts==null ? [] : tableBits(d, r), rows: rows };
  }

  // ── colours ──
  function hexRgb(h) { var m = String(h || '').replace('#', '').match(/^([0-9a-f]{6})$/i); if (!m) return null; var n = parseInt(m[1], 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function lum(c) {
    return c.reduce(function(v,n,i){var f=n/255; return v+[.2126,.7152,.0722][i]*(f<=.04045 ? f/12.92 : Math.pow((f+.055)/1.055,2.4));},0);
  }
  function mix(c, t, k) { return c.map(function (v, i) { return Math.round(v + (t[i] - v) * k); }); }
  function rgb(c, a) { return a == null ? 'rgb(' + c.join(',') + ')' : 'rgba(' + c.join(',') + ',' + a + ')'; }
  function clubCol(d) { var c = hexRgb(d.color) || [242, 173, 61]; var a=c;
    for(var k=1;k<=10 && lum(a)<.48;k++)a=mix(c,[255,255,255],k/10);
    return {disc:c,acc:a,light:lum(c)>.18}; }
  function initial(n) { var s = String(n || '?').trim(); if (/^[가-힣]/.test(s)) return s.slice(0, 1); var w = s.split(/\s+/).filter(Boolean); return (w.length > 1 ? w[0][0] + w[1][0] : s.slice(0, 2)).toUpperCase(); }

  // ── drawing ──
  function fit(x, text, maxW, weight, size, min) { var s = size; do { x.font = weight + ' ' + s + 'px ' + FONT; if (x.measureText(text).width <= maxW) break; s -= 2; } while (s > (min || 14)); return s; }
  function rr(x, X, Yy, w, h, r) { x.beginPath(); x.moveTo(X + r, Yy); x.arcTo(X + w, Yy, X + w, Yy + h, r); x.arcTo(X + w, Yy + h, X, Yy + h, r); x.arcTo(X, Yy + h, X, Yy, r); x.arcTo(X, Yy, X + w, Yy, r); x.closePath(); }
  // Drawn once to measure the body, then again with the body centred between the header and the footer (no empty band).
  function draw(cv, d, r, c, pass) {
    var o = {}; Object.keys(c).forEach(function (k) { o[k] = c[k]; }); o._top = 0; o._pass = pass; // ephemeral canvas, never stored in preferences
    var h = draw1(cv, d, r, o), H = SIZES[c.size][1];
    o._top = Math.round(118 + Math.max(0, (H - 100 - 118 - h) / 2)); return draw1(cv, d, r, o);
  }
  function draw1(cv, d, r, c) {
    var S = SIZES[c.size], W = S[0], H = S[1], x = cv.getContext('2d'), F = facts(d, r), col = clubCol(d), sq = c.size === 'sq';
    cv.width = W; cv.height = H;
    var INK = '#eef2f8', MUT = '#b8c5d8', FAINT = '#a2aec0', HAIR = 'rgba(255,255,255,.09)', OPP = [74, 84, 102], P = 72;
    x.fillStyle = '#0d1118'; x.fillRect(0, 0, W, H);
    var g = x.createLinearGradient(0, 0, 0, H * 0.55); g.addColorStop(0, rgb(col.disc, 0.18)); g.addColorStop(1, rgb(col.disc, 0)); x.fillStyle = g; x.fillRect(0, 0, W, H * 0.55);
    x.fillStyle = rgb(col.disc); x.fillRect(0, 0, W, 8);
    x.textBaseline = 'alphabetic';
    // header: competition · date | 홈 / 원정
    var y = 78; x.textAlign = 'left'; x.fillStyle = MUT; x.font = '700 28px ' + FONT;
    var head = [r.comp, r.stage, r.date ? Y.ymd(r.date).replace(/-/g, '.') : ''].filter(Boolean).join(' · ');
    fit(x, head, W - P * 2 - 120, '700', 28, 18); x.fillText(head, P, y, W-P*2-120);
    x.textAlign = 'right'; x.font = '700 28px ' + FONT; x.fillStyle = F.mh ? INK : rgb(col.acc); x.fillText(F.mh ? '홈' : '원정', W - P, y);
    // teams and score
    var top = c._top != null ? c._top : (sq ? 130 : 150), R = sq ? 74 : 86, cxL = P + 150, cxR = W - P - 150, cy = top + R;
    var sides = [{ n: r.home, mine: F.mh, s: score(r.hs) ?? '—' }, { n: r.away, mine: !F.mh, s: score(r['as']) ?? '—' }];
    sides.forEach(function (sd, i) {
      var cx = i ? cxR : cxL, base = sd.mine ? col.disc : OPP;
      x.beginPath(); x.arc(cx, cy, R, 0, Math.PI * 2); x.fillStyle = rgb(base); x.fill();
      x.lineWidth = 4; x.strokeStyle = sd.mine ? 'rgba(255,255,255,.85)' : 'rgba(255,255,255,.16)'; x.stroke();
      x.fillStyle = sd.mine && col.light ? '#000' : '#fff'; x.textAlign = 'center'; var ini = initial(sd.n); x.font = '900 ' + (ini.length > 1 ? R * 0.72 : R * 0.9) + 'px ' + FONT; x.fillText(ini, cx, cy + (ini.length > 1 ? R * 0.26 : R * 0.32));
      x.fillStyle = sd.mine ? INK : '#c3cbd8'; fit(x, sd.n || '', 290, '800', 40, 22); x.fillText(sd.n || '', cx, cy + R + 56, 340);
    });
    x.textAlign = 'center'; var sc = sides[0].s + '  ' + sides[1].s, scY = cy + (sq ? 54 : 64);
    x.font = '900 ' + (sq ? 168 : 190) + 'px ' + FONT;
    var wHs = x.measureText(String(sides[0].s)).width, mid = W / 2, gap = sq ? 52 : 60;
    x.fillStyle = sides[0].s >= sides[1].s ? INK : '#9aa5b5'; x.textAlign = 'right'; x.fillText(String(sides[0].s), mid - gap / 2 - 6, scY, mid - gap / 2 - cxL - R - 18);
    x.fillStyle = sides[1].s >= sides[0].s ? INK : '#9aa5b5'; x.textAlign = 'left'; x.fillText(String(sides[1].s), mid + gap / 2 + 6, scY, mid - gap / 2 - cxL - R - 18);
    x.fillStyle = FAINT; x.fillRect(mid - gap / 2 + 8, scY - (sq ? 58 : 66), gap - 16, 10); void wHs; void sc;
    y = cy + R + 118;
    // EF-7a: same copy/save path, with the selected goal in place of the statistics.
    if (c._pass) {
      var pw = sq ? 810 : W - P * 2, ph = pw * 680 / 1050;
      x.textAlign = 'center'; x.fillStyle = rgb(col.acc); x.font = '800 31px ' + FONT;
      x.fillText((c._pass.minute > 0 ? c._pass.minute + '분 · ' : '') + '패스 순간', W / 2, y);
      x.drawImage(c._pass.image, (W - pw) / 2, y + 18, pw, ph); y += 18 + ph;
    } else {
    // the story line
    if (F.story) { x.textAlign = 'center'; x.fillStyle = rgb(col.acc); fit(x, F.story, W - P * 2, '800', 40, 24); x.fillText(F.story, W / 2, y); y += sq ? 50 : 58; }
    if (c.scorers && F.scorers.length) { x.fillStyle = '#c3cbd8'; var stx = '⚽ ' + F.scorers.join('  ·  '); fit(x, stx, W - P * 2, '600', 30, 20); x.fillText(stx, W / 2, y, W-P*2); y += sq ? 44 : 54; }
    y += sq ? 6 : 18;
    // team numbers: two-tone bars, home left
    if (c.xg && F.rows.length) {
      x.fillStyle = HAIR; x.fillRect(P, y, W - P * 2, 2); y += sq ? 40 : 52;
      var rows = sq ? F.rows.slice(0, 3) : F.rows, rh = sq ? 50 : 58, bx = P + 190, bw = W - P * 2 - 190 - 200;
      rows.forEach(function (rw) {
        var f = function (v) { return rw.f === '%' ? Math.round(v) + '%' : rw.f === 2 ? num(v, 2) : String(Math.round(v)); }, tot = rw.h + rw.a, ph = tot > 0 ? rw.h / tot : 0.5;
        x.textAlign = 'left'; x.fillStyle = MUT; x.font = '700 28px ' + FONT; x.fillText(rw.label, P, y);
        var hc = F.mh ? col.disc : OPP, ac = F.mh ? OPP : col.disc;
        rr(x, bx, y - 19, bw, 14, 7); x.fillStyle = rgb(ac); x.fill();
        x.save(); rr(x, bx, y - 19, bw, 14, 7); x.clip(); x.fillStyle = rgb(hc); x.fillRect(bx, y - 19, bw * ph, 14); x.restore();
        x.textAlign = 'right'; x.font = '800 32px ' + FONT; x.fillStyle = INK; x.fillText(f(rw.h) + '  ·  ' + f(rw.a), W - P, y);
        y += rh;
      });
      y += sq ? 0 : 6;
    }
    // best player
    if (c.best && F.best) {
      var bh = sq ? 112 : 128; y += 4;
      rr(x, P, y, W - P * 2, bh, 18); x.fillStyle = 'rgba(255,255,255,.045)'; x.fill(); x.strokeStyle = HAIR; x.lineWidth = 2; x.stroke();
      var ix = P + 34 + 42; x.beginPath(); x.arc(ix, y + bh / 2, 42, 0, Math.PI * 2); x.fillStyle = rgb(col.disc, 0.28); x.fill();
      x.fillStyle = INK; x.textAlign = 'center'; x.font = '800 30px ' + FONT; x.fillText(initial(F.best.name), ix, y + bh / 2 + 11);
      x.textAlign = 'left'; x.fillStyle = MUT; x.font = '700 24px ' + FONT; x.fillText(F.best.potm ? '경기 최우수 선수' : '우리 팀 최고 평점', ix + 66, y + bh / 2 - 14);
      var nm = F.best.name + (F.best.line ? '   ' : ''); x.fillStyle = INK; fit(x, F.best.name, 480, '800', 38, 24); x.fillText(F.best.name, ix + 66, y + bh / 2 + 30, 450);
      if (F.best.line) { var nw = Math.min(450,x.measureText(F.best.name).width); x.fillStyle = MUT; x.font = '600 26px ' + FONT; x.fillText(F.best.line, ix + 66 + nw + 18, y + bh / 2 + 30, 610 - nw); }
      var rt = num(F.best.rating, 1), rw2 = 116; rr(x, W - P - 30 - rw2, y + bh / 2 - 34, rw2, 68, 12);
      x.fillStyle = F.best.rating >= 8 ? '#12704b' : F.best.rating >= 7 ? '#276248' : '#56627a'; x.fill();
      x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '900 44px ' + FONT; x.fillText(rt, W - P - 30 - rw2 / 2, y + bh / 2 + 16); void nm;
      y += bh + (sq ? 28 : 36);
    }
    // table move and form chips
    if (c.table && F.table.length) {
      var cx0 = P; x.textAlign = 'left';
      F.table.forEach(function (t) {
        if (t.c === 'form') {
          x.font = '700 26px ' + FONT; x.fillStyle = MUT; var countText='최근 '+t.f.length; x.fillText(countText, cx0, y + 30); cx0 += x.measureText(countText).width + 14;
          t.f.forEach(function (rr0) { var cc = rr0 === 'W' ? '#197047' : rr0 === 'L' ? '#ad3938' : '#535f75'; rr(x, cx0, y + 2, 40, 40, 8); x.fillStyle = cc; x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '800 22px ' + FONT; x.fillText({ W: '승', D: '무', L: '패' }[rr0], cx0 + 20, y + 30); x.textAlign = 'left'; cx0 += 48; });
          cx0 += 22; return;
        }
        x.font = '800 28px ' + FONT; var tw = x.measureText(t.t).width + 36; rr(x, cx0, y, tw, 44, 10);
        x.fillStyle = t.c === 'up' ? 'rgba(47,174,110,.18)' : t.c === 'dn' ? 'rgba(210,84,74,.18)' : 'rgba(255,255,255,.07)'; x.fill();
        x.fillStyle = t.c === 'up' ? '#5fd39a' : t.c === 'dn' ? '#f08a80' : INK; x.fillText(t.t, cx0 + 18, y + 32); cx0 += tw + 18;
      });
      y += 60;
    }
    }
    // footer
    x.fillStyle = HAIR; x.fillRect(P, H - 82, W - P * 2, 2);
    x.textAlign = 'left'; x.fillStyle = FAINT; x.font = '700 24px ' + FONT; x.fillText('YAGOBI · FM27 커리어', P, H - 40);
    x.textAlign = 'right'; x.fillText([d.club, d.season].filter(Boolean).join(' · '), W - P, H - 40, 595);
    return y;
  }

  // ── the window ──
  function css() {
    if (document.getElementById('ysh-css')) return;
    var s = document.createElement('style'); s.id = 'ysh-css';
    s.textContent = ''
      + '.ysh-ov{position:fixed;inset:0;z-index:9500;background:rgba(var(--uin5r, 4, 7, 12), .72);display:flex;align-items:center;justify-content:center;padding:16px}'
      + '.ysh{width:min(980px,100%);max-height:calc(100vh - 32px);display:grid;grid-template-columns:minmax(0,1fr) 300px;background:var(--panel);border:1px solid var(--line);border-radius:14px;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,.55)}'
      + '.ysh-pv{background:var(--uin6, #080b10);display:flex;align-items:center;justify-content:center;padding:18px;min-height:0}'
      + '.ysh-pv canvas{max-width:100%;max-height:calc(100vh - 70px);width:auto;height:auto;border-radius:8px;box-shadow:0 8px 28px rgba(0,0,0,.5)}'
      + '.ysh-side{display:flex;flex-direction:column;gap:14px;padding:18px 18px 16px;border-left:1px solid var(--line);overflow:auto}'
      + '.ysh-side h3{margin:0;font-size:16px;display:flex;align-items:center;gap:8px}.ysh-side h3 button{margin-left:auto;background:none;border:0;color:var(--muted);font-size:18px;cursor:pointer}'
      + '.ysh-side h5{margin:0 0 6px;font-size:11.5px;letter-spacing:.04em;color:var(--muted);font-weight:700}'
      + '.ysh-seg{display:flex;gap:6px}.ysh-seg button,.ysh-tg button{flex:1;padding:7px 8px;border-radius:8px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font:inherit;font-size:12.5px;font-weight:700;cursor:pointer}'
      + '.ysh-seg button.on,.ysh-tg button.on{border-color:rgba(var(--acc-rgb),.85);background:rgba(var(--acc-rgb),.14)}'
      + '.ysh-tg{display:grid;grid-template-columns:1fr 1fr;gap:6px}.ysh-tg button{text-align:left}.ysh-tg button::before{content:"";display:inline-block;width:9px;height:9px;margin-right:7px;border-radius:2px;border:1.5px solid var(--muted);vertical-align:0}.ysh-tg button.on::before{background:var(--acc);border-color:var(--acc)}'
      + '.ysh-act{display:flex;gap:8px;margin-top:auto}.ysh-act button{flex:1;padding:10px;border-radius:9px;font:inherit;font-weight:800;font-size:13.5px;cursor:pointer;border:1px solid var(--line);background:var(--soft);color:var(--ink)}.ysh-act .p{background:var(--acc);border-color:var(--acc);color:var(--on-acc)}'
      + '.ysh-note{margin:0;font-size:11.5px;line-height:1.5;color:var(--faint)}.ysh-msg{min-height:18px;margin:0;font-size:12px;color:var(--muted)}'
      + '@media (max-width:760px){.ysh{grid-template-columns:1fr}.ysh-side{border-left:0;border-top:1px solid var(--line)}}';
    document.head.appendChild(s);
  }
  function blob(cv, cb) { try { cv.toBlob(function (b) { cb(b || null); }, 'image/png'); } catch (e) { cb(null); } }
  function fileName(d, r) { return ('Yagobi_' + (r.date || '').slice(0, 10) + '_' + (r.home || '') + '-' + (r.away || '')).replace(/[\\/:*?"<>|\s]+/g, '_') + '.png'; }
  function open(d, r, pass) {
    if (!d || !r) return; css();
    var old = document.querySelector('.ysh-ov'); if (old) old.querySelector('[data-x]').click();
    var opener=document.activeElement;
    var c = cfg();
    var ov = document.createElement('div'); ov.className = 'ysh-ov';
    ov.innerHTML = '<div class="ysh" role="dialog" aria-modal="true" aria-label="공유 카드"><div class="ysh-pv"><canvas></canvas></div><div class="ysh-side">'
      + '<h3>📸 공유 카드<button type="button" data-x aria-label="닫기">✕</button></h3>'
      + '<div><h5>크기</h5><div class="ysh-seg"><button type="button" data-sz="tall">세로 1080×1350</button><button type="button" data-sz="sq">정사각 1080×1080</button></div></div>'
      + (pass ? '<p class="ysh-note">마지막 패스와 받는 선수가 뛰어간 길을 함께 담아요.</p>' : '<div><h5>넣을 것</h5><div class="ysh-tg">' + OPTS.map(function (o) { return '<button type="button" data-op="' + o[0] + '">' + esc(o[1]) + '</button>'; }).join('') + '</div></div>'
      + '<p class="ysh-note">공식 로고 대신 팀 색 원과 첫 글자를 써요. 이 경기 기록(스코어 · 득점 · xG · 평점)만 들어가요.</p>')
      + '<p class="ysh-msg" aria-live="polite"></p>'
      + '<div class="ysh-act"><button type="button" class="p" data-copy>📋 복사</button><button type="button" data-save>💾 저장</button></div></div></div>';
    document.body.appendChild(ov); ov.querySelector('[data-x]').focus({preventScroll:true});
    var cv = ov.querySelector('canvas'), msg = ov.querySelector('.ysh-msg');
    var paint = function () {
      [].forEach.call(ov.querySelectorAll('[data-sz]'), function (b) { b.classList.toggle('on', b.getAttribute('data-sz') === c.size); });
      [].forEach.call(ov.querySelectorAll('[data-op]'), function (b) { b.classList.toggle('on', !!c[b.getAttribute('data-op')]); });
      var bad = false;
      try { draw(cv, d, r, c, pass); } catch (e) { bad = true; msg.textContent = '카드를 그리지 못했어요. 창을 닫고 다시 열어 주세요.'; try { Y.diag && Y.diag('share draw ' + (e && e.message)); } catch (x) { } }
      cv.style.visibility = bad ? 'hidden' : '';   // gpt-see-v1: a card that failed is not offered for copying
      [].forEach.call(ov.querySelectorAll('[data-copy],[data-save]'), function (b) { b.disabled = bad; b.style.opacity = bad ? '.4' : ''; });
    };
    var go = function () { paint(); };
    try { if (document.fonts && document.fonts.load) document.fonts.load('800 40px YgLatin,Pretendard').then(go, go); else go(); } catch (e) { go(); }
    paint();
    var close = function () { ov.remove(); document.removeEventListener('keydown', onKey); if(opener && opener.isConnected) opener.focus({preventScroll:true}); }, onKey = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    ov.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (e.target === ov || (b && b.hasAttribute('data-x'))) return close();
      if (!b) return;
      if (b.hasAttribute('data-sz')) { c.size = b.getAttribute('data-sz'); cfgSave(c); paint(); return; }
      if (b.hasAttribute('data-op')) { var k = b.getAttribute('data-op'); c[k] = !c[k]; cfgSave(c); paint(); return; }
      if (b.hasAttribute('data-save')) { blob(cv, function (bl) { if (!bl) { msg.textContent = '이미지를 만들지 못했어요.'; return; } var a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = fileName(d, r); document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); msg.textContent = '✅ 다운로드 폴더에 저장했어요.'; }); return; }
      if (b.hasAttribute('data-copy')) {
        blob(cv, function (bl) {
          if (!bl) { msg.textContent = '이미지를 만들지 못했어요.'; return; }
          var fail = function () { msg.textContent = '복사가 막혀 있어요. 💾 저장을 눌러 파일로 받아 주세요.'; };
          try { if (!(navigator.clipboard && window.ClipboardItem)) return fail(); navigator.clipboard.write([new ClipboardItem({ 'image/png': bl })]).then(function () { msg.textContent = '✅ 복사했어요. 커뮤니티 글쓰기 창에 Ctrl+V로 붙여 넣으세요.'; }, fail); } catch (e) { fail(); }
        });
      }
    });
  }
  Y.mods.share = { open: open, draw: draw, facts: facts };
})();
