/* recshow-v1 (기록실 업그레이드 ⑥⑦, jacob 12-12 "전부"):
   ⑥ 커리어 감상 모드: the career as chapters (one season each + 지금까지), full window, plays by itself (←/→/Space/Esc).
      recshow-v2 (jacob 12-27): the final place first and largest, the place round by round, the season's three men, the biggest win and loss; a season
      yagobi did not see round by round shows the career's places instead. All seasons stay in the strip below.
      Good to leave running with FM off. Season data = the club wiki's list (same numbers as 감독 연대기).
   ⑦ 기록 한 장: a 1280×720 PNG (FM코리아 size, not shrunk there) of 통산 TOP 5 + 추격, or of the chapter on screen. 저장 · 복사.
   Loaded only when opened (기록 로비 tile, 통산 · 비교 button). Nothing runs in a match; the timer stops when closed. */
(function () {
  var Y = window.YG; if (!Y || (Y.mods && Y.mods.recshow)) return;
  var H = null; function h() { if (!H && window.YG_COH) H = window.YG_COH(); return H; }
  function E(s) { return h().esc(String(s == null ? '' : s)); }
  function cn(n) { try { return h().cleanName(n); } catch (e) { return String(n || ''); } }
  function ln(n) { try { return h().lastName(cn(n)); } catch (e) { return cn(n); } }
  function md(s) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(s || '')); return m ? +m[2] + '월 ' + +m[3] + '일' : ''; }
  function need(names, cb) { var left = names.filter(function (n) { return !(Y.mods && Y.mods[n]); }); if (!left.length) return cb(); Y.loadMod(left[0], function () { need(names, cb); }); }

  // ── chapters ──
  function chapters(d) {
    var S = []; try { S = (Y.mods.wiki._.seasons(d) || []).filter(function (s) { return !s.pre || s.pos; }); } catch (e) { S = []; }
    var many = S.some(function (s) { return s.club !== (S[0] || {}).club; });
    var C = S.map(function (s, i) {
      var gp = (s.w || 0) + (s.dr || 0) + (s.l || 0), hl = s.hl || [], part = gp && s.pts != null && +s.pts !== (s.w || 0) * 3 + (s.dr || 0);   // W-D-L seen only in part next to the table's points: show the points only
      var title = hl[1] || (s.pos ? s.pos + '위로 마친 시즌' : s.s + ' 시즌');
      var story = [s.div ? s.div + (s.pos ? ' ' + s.pos + '위' + (s.cur ? '(지금)' : '') : '') : '', s.outcome || '', s.tro.length ? s.tro.join(' · ') + ' 우승' : ''].filter(Boolean).join(' · ');
      var nums = [['순위', s.pos ? s.pos + '위' : '–'], ['승점', s.pts != null ? s.pts : '–'], ['승-무-패', gp && !part ? s.w + '-' + s.dr + '-' + s.l : '–'], ['득실', s.gf != null && s.ga != null ? s.gf + ':' + s.ga : '–']];
      var best = s.best ? { k: '명경기', t: cn(s.best.opp) + ' ' + s.best.gf + '-' + s.best.ga, sub: [md(s.best.date), s.best.comp || ''].filter(Boolean).join(' · ') } : null;
      var side = [];
      var mvp = s.mvp && s.mvp.n ? s.mvp : s.top && s.top.n ? s.top : null; if (mvp) side.push(['올해의 선수', cn(mvp.n), mvp.g ? mvp.g + '골' : mvp.x || '']);
      if (s.buy && s.buy.n) side.push(['최고 영입', cn(s.buy.n), s.buy.fee || '']);
      nums = nums.filter(function (n) { return n[1] !== '–'; });
      return { kick: (i + 1) + '장 / ' + (S.length + 1) + ' · ' + s.s + (many ? ' · ' + s.club : ''), icon: hl[0] || '📘', title: title, story: story, nums: nums, best: best, side: side, cur: s.cur, z: s };
    });
    if (S.length) {
      var W = 0, D = 0, L = 0, T = 0, clubs = {}; S.forEach(function (s) { W += s.w || 0; D += s.dr || 0; L += s.l || 0; T += s.tro.length; clubs[s.club] = 1; });
      var top = null; try { var R = Y.mods.rec2 && Y.mods.rec2.ranked(d, 'g'); top = R && R.list[0]; } catch (e) { }
      C.push({ kick: (S.length + 1) + '장 / ' + (S.length + 1) + ' · 지금까지', icon: '📚', title: '그리고, 계속', story: S[0].s + '부터 ' + S.length + '시즌' + (S.some(function (s) { return s.pre; }) ? '(야고비 연결 전 포함)' : '') + ' · 클럽 ' + Object.keys(clubs).length + '곳 · 다음 장은 FM에서 이어서 써요.',
        nums: [['시즌', S.length], ['리그 승-무-패', W + '-' + D + '-' + L], ['트로피', T]], best: top ? { k: '통산 최다 득점', t: cn(top.n) + ' ' + top.goals + '골', sub: top.apps + '경기' } : null, side: [], end: true, z: { club: d.club, all: S, W: W, D: D, L: L, T: T, n: S.length, from: S[0].s } });
    }
    return C;
  }

  // ── ⑥ 감상 모드 ──
  var P = null, SEC = 12;
  function play(d, at) {
    need(['wiki', 'rec2'], function () {
      var C = chapters(d); if (!C.length) { try { Y.toast('🎬', '아직 감상할 시즌이 없어요', '첫 시즌을 치르면 커리어 감상이 열려요'); } catch (e) { } return; }
      close(); css();
      var ov = document.createElement('div'); ov.className = 'rs-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-label', '커리어 감상');
      document.body.appendChild(ov);
      P = { d: d, C: C, many: C.some(function (x) { return x.z.club !== C[0].z.club; }), i: at == null ? 0 : Math.max(0, Math.min(C.length - 1, at)), on: true, ov: ov, t: null };
      ov.addEventListener('click', onClick); document.addEventListener('keydown', onKey);
      draw();
    });
  }
  function svg(pts, max, lab, mark, x0, x1) {   // pts: places (0 = unknown); 1st at the top
    var W = 760, HH = 230, n = pts.length, X = function (i) { return n < 2 ? W / 2 : i / (n - 1) * W; }, V = function (v) { return 12 + (v - 1) / Math.max(1, max - 1) * (HH - 24); };
    var tk = [1]; [0.33, 0.66, 1].forEach(function (f) { var v = Math.round(1 + (max - 1) * f); if (tk.indexOf(v) < 0) tk.push(v); });
    var run = [], runs = [run]; pts.forEach(function (v, i) { if (v > 0) run.push(X(i).toFixed(1) + ',' + V(v).toFixed(1)); else if (run.length) { run = []; runs.push(run); } });
    return '<svg class="rs-svg" viewBox="-52 0 ' + (W + 72) + ' ' + (HH + 30) + '" role="img" aria-label="' + E(lab) + '">' + tk.map(function (v) { return '<line x1="0" x2="' + W + '" y1="' + V(v) + '" y2="' + V(v) + '"/><text x="-12" y="' + (V(v) + 6) + '" text-anchor="end">' + v + '위</text>'; }).join('')
      + runs.map(function (q) { return q.length > 1 ? '<polyline points="' + q.join(' ') + '"/>' : ''; }).join('') + pts.map(function (v, i) { return v > 0 && (n <= 14 || i === mark) ? '<circle cx="' + X(i).toFixed(1) + '" cy="' + V(v).toFixed(1) + '" r="' + (i === mark ? 9 : 4.5) + '"/>' : ''; }).join('')
      + '<text x="0" y="' + (HH + 26) + '">' + E(x0) + '</text><text x="' + W + '" y="' + (HH + 26) + '" text-anchor="end">' + E(x1) + '</text></svg>';
  }
  function men(d, c) {   // the season's leaders from the same rows as 통산 · 비교; a season before yagobi was on has no full list, so it stays out
    var z = c.z, out = [], L = []; try { L = Y.mods.rec2.ranked(d, 'g').list || []; } catch (e) { }
    var top = function (k, f, u, dg) { var b = null, bv = 0; L.forEach(function (p) { var v = f(p); if (v > bv) { bv = v; b = p; } }); if (b) out.push([k, b.n, b.id, (dg ? bv.toFixed(dg) : bv) + u]); };
    if (c.end) { top('통산 최다 골', function (p) { return p.goals; }, '골'); top('통산 최다 도움', function (p) { return p.assists; }, '도움'); top('통산 최다 출전', function (p) { return p.apps; }, '경기'); return out; }
    if (z.club === d.club) {
      var R = function (i, min) { return function (p) { var w = p.rows && p.rows[z.s]; return !w || p.pre && p.pre[z.s] || min && w[0] < min ? 0 : +w[i] || 0; }; };
      if (z.top && z.top.n) out.push(['최다 골', z.top.n, z.top.id, z.top.g + '골']); else top('최다 골', R(1), '골');
      top('최다 도움', R(2), '도움'); top('최고 평점', R(3, 10), '', 2);
    }
    if (!out.length && z.mvp && z.mvp.n) out.push(['올해의 선수', z.mvp.n, z.mvp.id, z.mvp.x || (z.mvp.g ? z.mvp.g + '골' : '')]);
    return out;
  }
  function game(k, m) { return m ? '<div class="rs-m"><small>' + k + '</small><b>' + E(md(m.date)) + ' ' + E(cn(m.opp)) + '전</b><strong>' + m.gf + '-' + m.ga + '</strong>' + (m.comp ? '<span>' + E(m.comp) + '</span>' : '') + '</div>' : ''; }
  function draw() {
    if (!P) return; var c = P.C[P.i], z = c.z, d = P.d, all = P.C.filter(function (x) { return !x.end; }).map(function (x) { return x.z; }), big, sub, nums = [], fact = [], chart;
    if (c.end) {
      big = z.n + '<i>시즌</i>'; sub = z.T ? '트로피 ' + z.T + '개' : ''; nums = [['리그 경기', z.W + z.D + z.L], ['승', z.W], ['무', z.D], ['패', z.L]].filter(function (x) { return x[1]; });
    } else {
      big = z.pos ? z.pos + '<i>위</i>' : ''; sub = [z.outcome || (z.cur ? '진행 중' : '')].concat((z.tro || []).filter(function (t) { return !(z.div && t === z.div); }).map(function (t) { return t + ' 우승'; })).filter(Boolean).join(' · ');
      var gp = (z.w || 0) + (z.dr || 0) + (z.l || 0), part = gp && z.pts != null && +z.pts !== (z.w || 0) * 3 + (z.dr || 0);
      if (z.pts != null) nums.push(['승점', z.pts]); if (gp && !part) nums.push(['성적', z.w + '승 ' + z.dr + '무 ' + z.l + '패']); if (z.gf != null && z.ga != null && !part) nums.push(['득점', z.gf], ['실점', z.ga]);
      if (z.obj) fact.push(['개막 전 평가', z.obj]); (z.cups || []).slice(0, 3).forEach(function (q) { fact.push([q.n, q.o || '']); }); if (z.cr && z.cr.a) fact.push(['평균 관중', Number(z.cr.a).toLocaleString('ko-KR') + '명']); if (z.buy && z.buy.n) fact.push(['최고 영입', cn(z.buy.n) + (z.buy.fee ? ' ' + z.buy.fee : '')]);
      fact = fact.filter(function (f) { return f[1]; });
    }
    var pr = !c.end && z.pr;
    if (pr) { var q = pr.filter(function (v) { return v > 0; }), a = q[0], b = q[q.length - 1]; chart = '<h4>' + (z.pos && b !== z.pos ? pr.length + '라운드까지의 순위' : a === b ? a + '위로 시작해 ' + (z.cur ? '지금도 ' : '끝까지 ') + b + '위' : a + '위에서 시작해 ' + (z.cur ? '지금 ' : '') + b + '위' + (z.cur ? '' : '로 마쳤어요')) + '</h4>' + svg(pr, Math.max(z.teams || 0, Math.max.apply(null, q), 4), '라운드별 순위', pr.length - 1, '1라운드', pr.length + '라운드'); }
    else { var ps = all.map(function (s) { return s.pos || 0; }), kn = ps.filter(Boolean); chart = kn.length > 1 ? '<h4>시즌마다 남긴 순위</h4>' + svg(ps, Math.max(4, Math.max.apply(null, kn)), '시즌별 순위', c.end ? -1 : P.i, all[0].s, all[all.length - 1].s) : ''; }
    var M = men(d, c), G = c.end ? '' : game('가장 크게 이긴 경기', z.best) + game('가장 아팠던 경기', z.worst);
    var right = chart + (M.length ? '<div class="rs-men">' + M.map(function (m) { return '<div>' + Y.faceHtml(m[2], m[1], 'face') + '<span><small>' + m[0] + '</small><b title="' + E(cn(m[1])) + '">' + E(ln(m[1])) + '</b><strong>' + E(m[3]) + '</strong></span></div>'; }).join('') + '</div>' : '') + (G ? '<div class="rs-ms">' + G + '</div>' : '');
    var btn = function (k, t, tip) { return '<button type="button" data-rs="' + k + '" title="' + tip + '">' + t + '</button>'; };
    var keep = P.ov.querySelector('.rs-strip'), sx = keep ? keep.scrollLeft : 0;
    P.ov.style.zoom = Math.max(1, Math.min(1.7, innerWidth / 1500, innerHeight / 900)).toFixed(2);   // a big window gets bigger letters, not more empty space
    P.ov.innerHTML = '<div class="rs-top"><h2>커리어 감상</h2><span class="rs-ctl">' + btn('prev', '이전', '←') + btn('next', '다음', '→') + btn('pp', P.on ? '멈추기' : '자동으로 넘기기', '스페이스') + btn('png', '그림 저장', '이 화면을 1280×720 그림으로') + (document.fullscreenEnabled ? btn('fs', '전체 화면', '전체 화면') : '') + btn('x', '닫기', 'Esc') + '</span></div>'
      + '<div class="rs-body' + (right ? '' : ' solo') + '"><div class="rs-l"><div class="rs-id">' + Y.teamLogo(d, z.club, 'tlogo') + '<div><small>' + E(c.end ? z.club + ' · ' + z.from + '부터' : z.s + (z.div ? ' · ' + z.div : '')) + '</small><h1>' + E(c.end ? '지금까지의 커리어' : c.title) + '</h1></div></div>'
      + (big ? '<div class="rs-big' + (z.pos === 1 || c.end ? ' rs-1' : '') + '"><b>' + big + '</b>' + (sub ? '<span>' + E(sub) + '</span>' : '') + '</div>' : '') + (nums.length ? '<div class="rs-nums">' + nums.map(function (n) { return '<div><small>' + n[0] + '</small><b>' + E(n[1]) + '</b></div>'; }).join('') + '</div>' : '')
      + (fact.length ? '<dl class="rs-fact">' + fact.map(function (f) { return '<div><dt>' + E(f[0]) + '</dt><dd>' + E(f[1]) + '</dd></div>'; }).join('') + '</dl>' : '') + '</div>' + (right ? '<div class="rs-r">' + right + '</div>' : '') + '</div>'
      + '<div class="rs-strip">' + P.C.map(function (x, i) { var s = x.z, on = i === P.i; return '<button type="button" data-rsi="' + i + '"' + (on ? ' class="on" aria-current="true"' : '') + '><small>' + (x.end ? '전체' : E(s.s)) + '</small><b' + (s.pos === 1 ? ' class="rs-1"' : '') + '>' + (x.end ? '지금까지' : s.pos ? s.pos + '위' : '기록 없음') + '</b><small>' + E(x.end ? s.n + '시즌' : P.many ? s.club : s.div) + '</small>' + (on && P.on ? '<i style="animation-duration:' + SEC + 's"></i>' : '') + '</button>'; }).join('') + '</div>';
    var st = P.ov.querySelector('.rs-strip'), on = st.querySelector('.on'); st.scrollLeft = sx; if (on.offsetLeft < st.scrollLeft || on.offsetLeft + on.offsetWidth > st.scrollLeft + st.clientWidth) st.scrollLeft = on.offsetLeft - st.clientWidth / 2 + on.offsetWidth / 2;
    clearTimeout(P.t); if (P.on) P.t = setTimeout(function () { if (!P) return; if (P.i < P.C.length - 1) { P.i++; draw(); } else { P.on = false; draw(); } }, SEC * 1000);
  }
  function go(i) { if (!P) return; P.i = (i + P.C.length) % P.C.length; draw(); }
  function onClick(e) {
    var b = e.target.closest && e.target.closest('[data-rs],[data-rsi]'); if (!b || !P) return;
    if (b.hasAttribute('data-rsi')) return go(+b.getAttribute('data-rsi'));
    var k = b.getAttribute('data-rs');
    if (k === 'prev') go(P.i - 1); else if (k === 'next') go(P.i + 1); else if (k === 'pp') { P.on = !P.on; if (P.on && P.i === P.C.length - 1) P.i = 0; draw(); }
    else if (k === 'fs') { try { var pr = document.fullscreenElement ? document.exitFullscreen() : P.ov.requestFullscreen(); if (pr && pr.catch) pr.catch(function () { }); } catch (er) { } }
    else if (k === 'png') { P.on = false; draw(); card(P.d, 'chapter', P.i); }
    else if (k === 'x') close();
  }
  function onKey(e) {
    if (!P || document.querySelector('.rs-card')) return;
    if (e.key === 'Escape') { if (!document.fullscreenElement) close(); } else if (e.key === 'ArrowRight') go(P.i + 1); else if (e.key === 'ArrowLeft') go(P.i - 1); else if (e.key === ' ') { e.preventDefault(); P.on = !P.on; if (P.on && P.i === P.C.length - 1) P.i = 0; draw(); } else return;
  }
  function close() { if (!P) return; clearTimeout(P.t); document.removeEventListener('keydown', onKey); try { if (document.fullscreenElement) { var x = document.exitFullscreen(); if (x && x.catch) x.catch(function () { }); } } catch (e) { } P.ov.remove(); P = null; }

  // ── ⑦ 기록 한 장 (1280×720) ──
  function cssv(n, f) { try { var v = getComputedStyle(document.documentElement).getPropertyValue(n).trim(); return v || f; } catch (e) { return f; } }
  function rr(_, c, x, y, w, hh, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + hh, r); c.arcTo(x + w, y + hh, x, y + hh, r); c.arcTo(x, y + hh, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function fit(c, t, max) { t = String(t || ''); if (c.measureText(t).width <= max) return t; while (t.length > 1 && c.measureText(t + '…').width > max) t = t.slice(0, -1); return t + '…'; }
  function wrap(c, t, x, y, max, lh, lines) { var w = String(t || '').split(' '), line = '', n = 0; for (var i = 0; i < w.length; i++) { var tt = line ? line + ' ' + w[i] : w[i]; if (c.measureText(tt).width > max && line) { c.fillText(line, x, y + n * lh); n++; line = w[i]; if (n >= lines) return; } else line = tt; } if (line && n < lines) c.fillText(line, x, y + n * lh); }
  function base(c, d, acc) {
    var g = c.createLinearGradient(0, 0, 1280, 720); g.addColorStop(0, '#15161c'); g.addColorStop(1, '#0b0c10'); c.fillStyle = g; c.fillRect(0, 0, 1280, 720);
    var r = c.createRadialGradient(260, 120, 20, 260, 120, 760); r.addColorStop(0, acc + '55'); r.addColorStop(1, acc + '00'); c.fillStyle = r; c.fillRect(0, 0, 1280, 720);
    c.fillStyle = acc; c.fillRect(0, 0, 1280, 6);
  }
  function hex(v) {   // the club colour, lifted when it is too dark to read on the dark card (navy, black…)
    if (!/^#[0-9a-f]{6}$/i.test(v)) return '#f28c28';
    var n = parseInt(v.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255, L = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    if (L >= 0.42) return v.toLowerCase();
    var k = (0.42 - L) / (1 - L) + 0.08, f = function (c) { return Math.round(c + (255 - c) * k); }, o = (f(r) << 16) | (f(g) << 8) | f(b);
    return '#' + ('000000' + o.toString(16)).slice(-6);
  }
  function card(d, kind, idx) {
    need(['wiki', 'rec2'], function () {
      var cv = document.createElement('canvas'); cv.width = 1280; cv.height = 720; var c = cv.getContext('2d'), F = (getComputedStyle(document.body).fontFamily || 'sans-serif');
      var acc = hex(d.color || cssv('--acc', '#f28c28')), name = 'Yagobi_기록';
      base(c, d, acc); c.textBaseline = 'alphabetic';
      if (kind === 'top') {
        var R = Y.mods.rec2.ranked(d), L = R.list.slice(0, 5), unit = R.cat[3] || '', st = Y.mods.rec2.stat;
        c.fillStyle = acc; c.font = '800 22px ' + F; c.fillText((String(d.club || '').toUpperCase() + ' · ALL-TIME'), 72, 96);
        c.fillStyle = '#fff'; c.font = '900 58px ' + F; c.fillText('통산 ' + R.cat[1] + ' TOP 5', 72, 166);
        var mx = L.length ? st(L[0], R.c) || 1 : 1;
        L.forEach(function (p, i) {
          var y = 206 + i * 82, v = st(p, R.c); c.fillStyle = 'rgba(255,255,255,.07)'; rr(0, c, 72, y, 720, 66, 12); c.fill();
          c.fillStyle = acc + '55'; rr(0, c, 72, y, Math.max(24, 720 * (R.c === 'r' ? Math.max(.08, (v - 6) / ((mx - 6) || 1)) : v / mx)), 66, 12); c.fill();
          c.fillStyle = '#fff'; c.font = '900 30px ' + F; c.fillText(String(i + 1), 98, y + 45);
          c.fillStyle = '#fff'; c.font = '800 30px ' + F; c.fillText(fit(c, cn(p.n), 470), 150, y + 45);
          c.font = '900 34px ' + F; c.textAlign = 'right'; c.fillText(R.c === 'r' ? (+v).toFixed(2) : String(v), 770, y + 46); c.textAlign = 'left';
        });
        if (R.ch) {
          c.fillStyle = 'rgba(255,255,255,.08)'; rr(0, c, 840, 206, 368, 190, 16); c.fill(); c.strokeStyle = acc; c.lineWidth = 2; rr(0, c, 840, 206, 368, 190, 16); c.stroke();
          c.fillStyle = acc; c.font = '800 22px ' + F; c.fillText('추격 중', 868, 250);
          c.fillStyle = '#fff'; c.font = '900 36px ' + F; c.fillText(fit(c, ln(R.ch.p.n) + ' −' + R.ch.gap, 320), 868, 302);
          c.fillStyle = 'rgba(255,255,255,.72)'; c.font = '500 21px ' + F; c.fillText(fit(c, ln(R.ch.t.n) + ' 기록까지 ' + R.ch.gap + unit, 320), 868, 340); if (R.ch.when) c.fillText(fit(c, R.ch.when, 320), 868, 370);
        }
        name = 'Yagobi_통산' + R.cat[1] + '_' + (d.club || '');
      } else {
        var C = chapters(d), ch = C[Math.max(0, Math.min(C.length - 1, idx || 0))]; if (!ch) return;
        c.fillStyle = acc; c.font = '800 22px ' + F; c.fillText(fit(c, ch.kick + (ch.kick.indexOf(d.club || '\u0000') < 0 ? ' · ' + (d.club || '') : ''), 1100), 72, 96);
        c.fillStyle = '#fff'; c.font = '900 64px ' + F; c.fillText(fit(c, ch.title, 1100), 72, 172);
        c.fillStyle = 'rgba(255,255,255,.8)'; c.font = '500 26px ' + F; wrap(c, ch.story, 72, 230, ch.best ? 640 : 1100, 38, 3);
        c.font = '500 26px ' + F; var sl = Math.min(3, Math.ceil(c.measureText(ch.story || '').width / (ch.best ? 640 : 1100))), ny = Math.max(300, 230 + sl * 38 + 40) - 470;
        var nx = 72; ch.nums.forEach(function (n) { c.font = '900 36px ' + F; var w = Math.max(130, c.measureText(String(n[1])).width + 40); c.fillStyle = 'rgba(255,255,255,.08)'; rr(0, c, nx, 470 + ny, w, 110, 14); c.fill(); c.fillStyle = 'rgba(255,255,255,.65)'; c.font = '600 19px ' + F; c.fillText(n[0], nx + 18, 505 + ny); c.fillStyle = '#fff'; c.font = '900 36px ' + F; c.fillText(String(n[1]), nx + 18, 556 + ny); nx += w + 14; });
        if (ch.best) {
          c.fillStyle = 'rgba(0,0,0,.35)'; rr(0, c, 760, 210, 448, ch.side.length ? 330 : 190, 18); c.fill();
          c.fillStyle = acc; c.font = '800 20px ' + F; c.fillText(ch.best.k, 790, 250); c.fillStyle = '#fff'; c.font = '900 40px ' + F; c.fillText(fit(c, ch.best.t, 390), 790, 302);
          c.fillStyle = 'rgba(255,255,255,.7)'; c.font = '500 20px ' + F; c.fillText(fit(c, ch.best.sub, 390), 790, 338);
          ch.side.slice(0, 2).forEach(function (x, i) { var xx = 790 + i * 200; c.fillStyle = 'rgba(255,255,255,.6)'; c.font = '600 17px ' + F; c.fillText(x[0], xx, 400); c.fillStyle = '#fff'; c.font = '800 24px ' + F; c.fillText(fit(c, x[1], 185), xx, 434); if (x[2]) { c.fillStyle = 'rgba(255,255,255,.65)'; c.font = '500 17px ' + F; c.fillText(fit(c, x[2], 185), xx, 462); } });
        }
        name = 'Yagobi_커리어_' + (d.club || '') + '_' + (ch.kick.split('· ')[1] || '').replace(/[\/\s]/g, '-');
      }
      c.fillStyle = 'rgba(255,255,255,.45)'; c.font = '500 17px ' + F; c.fillText('야고비 · ' + (d.club || '') + ' · ' + String(d.gameDate || '').slice(0, 10), 72, 680);
      preview(cv, name.replace(/[\\:*?"<>|]/g, '') + '.png');
    });
  }
  function preview(cv, file) {
    css(); var ov = document.createElement('div'); ov.className = 'rs-card';
    ov.innerHTML = '<div class="rs-cbox"><div class="rs-cimg"></div><div class="rs-cact"><span>1280×720 · FM코리아 글에 그대로 올리면 선명해요</span><button type="button" data-rc="save">저장</button><button type="button" data-rc="copy">복사</button><button type="button" data-rc="x">닫기</button></div><div class="rs-cmsg"></div></div>';
    ov.querySelector('.rs-cimg').appendChild(cv); (document.fullscreenElement || document.body).appendChild(ov);   // inside 전체 화면 too
    var msg = ov.querySelector('.rs-cmsg'), blob = function (cb) { try { cv.toBlob(function (b) { cb(b); }, 'image/png'); } catch (e) { cb(null); } };
    var esc = function (e) { if (e.key === 'Escape') { e.stopPropagation(); done(); } }, done = function () { document.removeEventListener('keydown', esc, true); ov.remove(); };
    document.addEventListener('keydown', esc, true);
    ov.addEventListener('click', function (e) {
      var b = e.target.closest('[data-rc]'); if (e.target === ov) return done(); if (!b) return; var k = b.getAttribute('data-rc');
      if (k === 'x') return done();
      blob(function (bl) {
        if (!bl) { msg.textContent = '이미지를 만들지 못했어요.'; return; }
        if (k === 'save') { var a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = file; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); msg.textContent = '다운로드 폴더에 저장했어요.'; }
        else { try { navigator.clipboard.write([new ClipboardItem({ 'image/png': bl })]).then(function () { msg.textContent = '복사했어요. 글쓰기 창에 붙여 넣으면 돼요.'; }, function () { msg.textContent = '복사가 막혀 있어요. 저장을 눌러 주세요.'; }); } catch (er) { msg.textContent = '복사가 막혀 있어요. 저장을 눌러 주세요.'; } }
      });
    });
  }

  var CSS = '.rs-ov{position:fixed;inset:0;z-index:9000;display:grid;grid-template-rows:auto minmax(0,1fr) auto;gap:clamp(12px,2vh,26px);padding:clamp(16px,2.8vh,34px) clamp(20px,3.4vw,64px);background:var(--panel,#1b1c22);color:var(--ink,#fff)}'
    + '.rs-top{display:flex;align-items:center;gap:12px}.rs-top h2{margin:0;font-size:19px;font-weight:700}.rs-ctl{margin-left:auto;display:flex;gap:8px;flex-wrap:wrap}.rs-ctl button{padding:9px 16px;border-radius:7px;border:1px solid var(--line);background:none;color:var(--ink);font:inherit;font-size:15px;font-weight:600;cursor:pointer}.rs-ctl button:hover,.rs-strip button:hover{border-color:var(--acc)}'
    + '.rs-body{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.25fr);gap:clamp(28px,4vw,80px);align-items:center;min-height:0;overflow:auto}.rs-body.solo{grid-template-columns:minmax(0,900px);justify-content:center}.rs-l{min-width:0}.rs-id{display:flex;align-items:center;gap:18px}.rs-id .tlogo{width:76px;height:76px;flex:none}.rs-id small{font-size:18px;color:var(--muted)}.rs-id h1{margin:2px 0 0;font-size:27px;font-weight:800;line-height:1.25}'
    + '.rs-big{display:flex;align-items:baseline;gap:20px;flex-wrap:wrap}.rs-big b{font-size:min(12vw,25vh);line-height:1.08;font-weight:900;letter-spacing:-.04em;font-variant-numeric:tabular-nums}.rs-big b i{font-style:normal;font-size:.5em;letter-spacing:0;margin-left:.06em}.rs-big.rs-1 b,.rs-strip b.rs-1{color:var(--acc-t,var(--acc))}.rs-big span{font-size:24px;font-weight:700}'
    + '.rs-nums{display:flex;flex-wrap:wrap;gap:10px 40px;margin-top:8px}.rs-nums small,.rs-men small,.rs-m small{display:block;color:var(--muted);font-size:15px}.rs-nums b{font-size:30px;font-weight:800;font-variant-numeric:tabular-nums}'
    + '.rs-fact{margin:22px 0 0;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0 32px}.rs-fact div{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-top:1px solid var(--line);font-size:15px}.rs-fact dt{color:var(--muted);white-space:nowrap}.rs-fact dd{margin:0;font-weight:600;text-align:right}'
    + '.rs-r{min-width:0;display:grid;gap:18px}.rs-r h4{margin:0 0 -10px;font-size:17px;font-weight:700}.rs-svg{display:block;width:100%;max-height:36vh}.rs-svg line{stroke:var(--line)}.rs-svg text{fill:var(--muted);font-size:16px}.rs-svg polyline{fill:none;stroke:var(--acc);stroke-width:4;stroke-linejoin:round;stroke-linecap:round}.rs-svg circle{fill:var(--acc)}'
    + '.rs-men{display:grid;grid-template-columns:repeat(auto-fit,minmax(0,1fr));grid-auto-flow:column;gap:14px}.rs-men>div{display:flex;align-items:center;gap:14px;min-width:0;padding:14px;border:1px solid var(--line);border-radius:8px}.rs-men .face,.rs-men .initials{width:58px!important;height:58px!important;flex:none}.rs-men span{min-width:0}.rs-men b{display:block;font-size:17px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rs-men strong{font-size:20px;color:var(--acc-t,var(--acc));font-variant-numeric:tabular-nums}'
    + '.rs-ms{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);gap:14px}.rs-m{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:baseline;gap:2px 14px;padding:12px 16px;border:1px solid var(--line);border-radius:8px}.rs-m small,.rs-m span{grid-column:1/-1}.rs-m b{font-size:17px}.rs-m strong{font-size:22px;font-variant-numeric:tabular-nums}.rs-m span{color:var(--muted);font-size:14px}'
    + '.rs-strip{display:flex;gap:10px;overflow-x:auto;position:relative;padding-bottom:4px}.rs-strip button{flex:1 0 132px;min-width:0;max-width:260px;position:relative;overflow:hidden;text-align:left;padding:11px 15px;border:1px solid var(--line);border-radius:8px;background:none;color:var(--ink);font:inherit;cursor:pointer}.rs-strip button.on{border-color:var(--acc);background:var(--soft)}.rs-strip small{display:block;font-size:14px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rs-strip b{display:block;font-size:23px;font-weight:800;line-height:1.3;white-space:nowrap}'
    + '.rs-strip i{position:absolute;left:0;right:0;bottom:0;height:3px;background:var(--acc);transform-origin:left;animation:rs-fill linear forwards}@keyframes rs-fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}'
    + '@media(max-height:900px){.rs-big b{font-size:min(13vw,23vh)}.rs-id .tlogo{width:56px;height:56px}.rs-id h1{font-size:22px}.rs-id small{font-size:16px}.rs-nums b{font-size:24px}.rs-fact{margin-top:12px}.rs-fact div{padding:5px 0;font-size:14px}.rs-svg{max-height:28vh}.rs-r{gap:12px}.rs-men>div{padding:9px 12px}.rs-men .face,.rs-men .initials{width:46px!important;height:46px!important}.rs-m{padding:8px 14px}}'
    + '@media(max-width:1000px){.rs-body{grid-template-columns:minmax(0,1fr);align-items:start}}'
    + '.rs-card{position:fixed;inset:0;z-index:9100;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.66)}.rs-cbox{width:min(1000px,92vw);padding:14px;border-radius:16px;background:var(--panel,#1b1c22);border:1px solid var(--line,#333)}'
    + '.rs-cimg canvas{display:block;width:100%;height:auto;border-radius:10px}.rs-cact{display:flex;align-items:center;gap:8px;margin-top:10px}.rs-cact span{margin-right:auto;font-size:12.5px;color:var(--muted,#aaa)}.rs-cact button{padding:6px 14px;border-radius:9px;border:1px solid var(--line,#444);background:var(--soft,#222);color:var(--ink,#fff);font:inherit;font-size:13.5px;font-weight:700;cursor:pointer}'
    + '.rs-cmsg{min-height:18px;margin-top:6px;font-size:12.5px;color:var(--ink,#fff)}';
  function css() { if (document.getElementById('rs-css')) return; var s = document.createElement('style'); s.id = 'rs-css'; s.textContent = CSS; document.head.appendChild(s); }
  Y.mods = Y.mods || {};
  Y.mods.recshow = { play: play, card: card, close: close, _chapters: chapters };
})();
