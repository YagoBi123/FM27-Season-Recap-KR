/* recshow-v1 (기록실 업그레이드 ⑥⑦, jacob 12-12 "전부"):
   ⑥ 커리어 감상 모드: the career as chapters (one season each + 지금까지), full window, plays by itself (◀ ⏸ ▶ · 전체 화면 · ←/→/Space/Esc).
      Good to leave running with FM off. Season data = the club wiki's list (same numbers as 감독 연대기).
   ⑦ 기록 한 장: a 1280×720 PNG (FM코리아 size, not shrunk there) of 통산 TOP 5 + 추격, or of the chapter on screen. 💾 저장 · 📋 복사.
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
      return { kick: (i + 1) + '장 / ' + (S.length + 1) + ' · ' + s.s + (many ? ' · ' + s.club : ''), icon: hl[0] || '📘', title: title, story: story, nums: nums, best: best, side: side, cur: s.cur };
    });
    if (S.length) {
      var W = 0, D = 0, L = 0, T = 0, clubs = {}; S.forEach(function (s) { W += s.w || 0; D += s.dr || 0; L += s.l || 0; T += s.tro.length; clubs[s.club] = 1; });
      var top = null; try { var R = Y.mods.rec2 && Y.mods.rec2.ranked(d, 'g'); top = R && R.list[0]; } catch (e) { }
      C.push({ kick: (S.length + 1) + '장 / ' + (S.length + 1) + ' · 지금까지', icon: '📚', title: '그리고, 계속', story: S[0].s + '부터 ' + S.length + '시즌' + (S.some(function (s) { return s.pre; }) ? '(야고비 연결 전 포함)' : '') + ' · 클럽 ' + Object.keys(clubs).length + '곳 · 다음 장은 FM에서 이어서 써요.',
        nums: [['시즌', S.length], ['리그 승-무-패', W + '-' + D + '-' + L], ['트로피', T]], best: top ? { k: '통산 최다 득점', t: cn(top.n) + ' ' + top.goals + '골', sub: top.apps + '경기' } : null, side: [], end: true });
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
      P = { d: d, C: C, i: at == null ? 0 : Math.max(0, Math.min(C.length - 1, at)), on: true, ov: ov, t: null };
      ov.addEventListener('click', onClick); document.addEventListener('keydown', onKey);
      draw();
    });
  }
  function draw() {
    if (!P) return; var c = P.C[P.i];
    P.ov.innerHTML = '<div class="rs-box"><div class="rs-top"><span class="rs-k">' + E(c.kick) + '</span><span class="rs-ctl">'
      + '<button type="button" data-rs="prev" title="앞 장 (←)">◀</button><button type="button" data-rs="pp" title="자동 재생 (Space)">' + (P.on ? '⏸ 자동 재생' : '▶ 자동 재생') + '</button><button type="button" data-rs="next" title="다음 장 (→)">▶</button>'
      + '<button type="button" data-rs="png" title="이 장을 1280×720 이미지로">📸</button>' + (document.fullscreenEnabled ? '<button type="button" data-rs="fs" title="전체 화면">⛶ 전체 화면</button>' : '') + '<button type="button" data-rs="x" title="닫기 (Esc)">✕</button></span></div>'
      + '<div class="rs-body"><div class="rs-l"><h1><i>' + E(c.icon) + '</i>' + E(c.title) + '</h1><p class="rs-st">' + E(c.story) + '</p>'
      + '<div class="rs-nums">' + c.nums.map(function (n) { return '<div><small>' + E(n[0]) + '</small><b>' + E(n[1]) + '</b></div>'; }).join('') + '</div></div>'
      + (c.best || c.side.length ? '<div class="rs-r">' + (c.best ? '<div class="rs-best"><small>' + E(c.best.k) + '</small><b>' + E(c.best.t) + '</b><span>' + E(c.best.sub) + '</span></div>' : '')
        + (c.side.length ? '<div class="rs-side">' + c.side.map(function (x) { return '<div><small>' + E(x[0]) + '</small><b>' + E(x[1]) + '</b>' + (x[2] ? '<span>' + E(x[2]) + '</span>' : '') + '</div>'; }).join('') + '</div>' : '') + '</div>' : '')
      + '</div><div class="rs-dots">' + P.C.map(function (x, i) { return '<button type="button" data-rsi="' + i + '" class="' + (i < P.i ? 'done' : i === P.i ? 'on' : '') + '" title="' + E(x.kick) + '"><i' + (i === P.i ? ' class="run' + (P.on ? ' go' : '') + '" style="animation-duration:' + SEC + 's"' : '') + '></i></button>'; }).join('') + '</div></div>';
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
    ov.innerHTML = '<div class="rs-cbox"><div class="rs-cimg"></div><div class="rs-cact"><span>1280×720 · FM코리아 글에 그대로 올리면 선명해요</span><button type="button" data-rc="save">💾 저장</button><button type="button" data-rc="copy">📋 복사</button><button type="button" data-rc="x">닫기</button></div><div class="rs-cmsg"></div></div>';
    ov.querySelector('.rs-cimg').appendChild(cv); (document.fullscreenElement || document.body).appendChild(ov);   // inside 전체 화면 too
    var msg = ov.querySelector('.rs-cmsg'), blob = function (cb) { try { cv.toBlob(function (b) { cb(b); }, 'image/png'); } catch (e) { cb(null); } };
    var esc = function (e) { if (e.key === 'Escape') { e.stopPropagation(); done(); } }, done = function () { document.removeEventListener('keydown', esc, true); ov.remove(); };
    document.addEventListener('keydown', esc, true);
    ov.addEventListener('click', function (e) {
      var b = e.target.closest('[data-rc]'); if (e.target === ov) return done(); if (!b) return; var k = b.getAttribute('data-rc');
      if (k === 'x') return done();
      blob(function (bl) {
        if (!bl) { msg.textContent = '이미지를 만들지 못했어요.'; return; }
        if (k === 'save') { var a = document.createElement('a'); a.href = URL.createObjectURL(bl); a.download = file; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); msg.textContent = '✅ 다운로드 폴더에 저장했어요.'; }
        else { try { navigator.clipboard.write([new ClipboardItem({ 'image/png': bl })]).then(function () { msg.textContent = '✅ 복사했어요. 글쓰기 창에 붙여 넣으면 돼요.'; }, function () { msg.textContent = '복사가 막혀 있어요. 💾 저장을 눌러 주세요.'; }); } catch (er) { msg.textContent = '복사가 막혀 있어요. 💾 저장을 눌러 주세요.'; } }
      });
    });
  }

  var CSS = '.rs-ov{position:fixed;inset:0;z-index:9000;display:flex;align-items:center;justify-content:center;padding:28px;background:radial-gradient(1200px 700px at 18% 10%,rgba(var(--acc-rgb),.28),transparent 62%),#0b0c10;color:#fff}'
    + '.rs-box{width:min(1400px,100%);height:min(780px,100%);display:grid;grid-template-rows:auto 1fr auto;gap:18px;padding:30px 40px;border-radius:22px;border:1px solid rgba(255,255,255,.1);background:linear-gradient(135deg,rgba(255,255,255,.05),rgba(0,0,0,.2))}'
    + '.rs-top{display:flex;align-items:center;gap:12px}.rs-k{font-size:16px;font-weight:800;letter-spacing:.12em;color:var(--acc)}.rs-ctl{margin-left:auto;display:flex;gap:8px}'
    + '.rs-ctl button{padding:7px 14px;border-radius:10px;border:1px solid rgba(255,255,255,.18);background:rgba(0,0,0,.35);color:#fff;font:inherit;font-size:14px;font-weight:700;cursor:pointer}.rs-ctl button:hover{border-color:var(--acc)}'
    + '.rs-body{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:36px;align-items:center;min-height:0}.rs-l h1{margin:0 0 18px;font-size:clamp(36px,5vw,68px);line-height:1.08;font-weight:900}.rs-l h1 i{font-style:normal;margin-right:14px}'
    + '.rs-st{margin:0 0 28px;font-size:clamp(17px,1.6vw,22px);line-height:1.6;color:rgba(255,255,255,.82);max-width:46em}.rs-nums{display:flex;gap:12px;flex-wrap:wrap}.rs-nums div{padding:12px 18px;border-radius:14px;background:rgba(0,0,0,.35);border:1px solid rgba(255,255,255,.1);min-width:96px}'
    + '.rs-nums small{display:block;font-size:13px;color:rgba(255,255,255,.62)}.rs-nums b{font-size:30px;font-weight:900}'
    + '.rs-r{display:grid;gap:14px}.rs-best{padding:22px 24px;border-radius:18px;background:rgba(0,0,0,.4);border:1px solid rgba(255,255,255,.1)}.rs-best small,.rs-side small{display:block;font-size:13px;color:var(--acc);font-weight:800}.rs-best b{display:block;font-size:clamp(26px,2.6vw,40px);font-weight:900;margin:4px 0}.rs-best span{color:rgba(255,255,255,.72);font-size:15px}'
    + '.rs-side{display:grid;grid-template-columns:1fr 1fr;gap:12px}.rs-side div{padding:14px 16px;border-radius:14px;background:rgba(0,0,0,.3);border:1px solid rgba(255,255,255,.08)}.rs-side b{display:block;font-size:20px;margin-top:2px}.rs-side span{font-size:13px;color:rgba(255,255,255,.65)}'
    + '.rs-dots{display:flex;gap:8px}.rs-dots button{flex:1;height:22px;padding:9px 0;border:0;background:none;cursor:pointer}.rs-dots button i{display:block;height:4px;border-radius:3px;background:rgba(255,255,255,.18);overflow:hidden;position:relative}.rs-dots button.done i{background:var(--acc)}'
    + '.rs-dots i.run:after{content:"";position:absolute;inset:0;background:var(--acc);transform-origin:left;transform:scaleX(.04)}.rs-dots i.run.go:after{animation:rs-fill linear forwards}@keyframes rs-fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}'
    + '@media (max-width:1100px){.rs-body{grid-template-columns:1fr}.rs-box{padding:22px}}'
    + '.rs-card{position:fixed;inset:0;z-index:9100;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.66)}.rs-cbox{width:min(1000px,92vw);padding:14px;border-radius:16px;background:var(--panel,#1b1c22);border:1px solid var(--line,#333)}'
    + '.rs-cimg canvas{display:block;width:100%;height:auto;border-radius:10px}.rs-cact{display:flex;align-items:center;gap:8px;margin-top:10px}.rs-cact span{margin-right:auto;font-size:12.5px;color:var(--muted,#aaa)}.rs-cact button{padding:6px 14px;border-radius:9px;border:1px solid var(--line,#444);background:var(--soft,#222);color:var(--ink,#fff);font:inherit;font-size:13.5px;font-weight:700;cursor:pointer}'
    + '.rs-cmsg{min-height:18px;margin-top:6px;font-size:12.5px;color:var(--ink,#fff)}';
  function css() { if (document.getElementById('rs-css')) return; var s = document.createElement('style'); s.id = 'rs-css'; s.textContent = CSS; document.head.appendChild(s); }
  Y.mods = Y.mods || {};
  Y.mods.recshow = { play: play, card: card, close: close, _chapters: chapters };
})();
