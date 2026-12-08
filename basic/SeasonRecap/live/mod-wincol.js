/* Yagobi 6 — ways-v1 (jacob 12-07 "넷 다 실제 게임 상황이라도 하고 만들어봐"): the page side of the three ways that do not swap
   windows at a 3D clip. mod-pitch decides the mode from the match phase and the setting (설정 › 실험 기능 › 3D 장면 때 야고비는):
     'strip' (B 옆 띠)  — during a clip Yagobi.exe clips the window to its right 24%; this draws a small match column there.
     'side'  (C 나란히) — the same column, 34% wide, for the whole match (펴기 opens the whole window again).
     'pip'   (A 장면 창) — a box in the page; Yagobi.exe lays Windows' live preview of FM's window over it.
   Loaded only when one of them is picked and a match is on. Read only: numbers come from the live match answer as they are. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.winCol) return;
  var esc = Y.esc || function (s) { return String(s == null ? '' : s); };
  var C = { mode: '', api: null, key: '', el: null, pip: null, rect: '', ro: null };
  var PCT = { strip: 24, side: 34 };

  function css() {
    if (document.getElementById('ywc-css')) return;
    var s = document.createElement('style'); s.id = 'ywc-css';
    s.textContent = [
      '#ywc{position:fixed;right:0;top:0;bottom:0;z-index:9600;display:flex;flex-direction:column;gap:8px;padding:10px 10px 12px;background:var(--bg,var(--uin7, #0b0f17));border-left:1px solid var(--line,var(--uin12, #243044));color:var(--ink,var(--uin38, #e8eefc));font-size:13px;overflow:hidden;box-shadow:-10px 0 30px rgba(0,0,0,.45)}',
      '#ywc[hidden],#ywp[hidden]{display:none}',
      '.ywc-h{display:flex;align-items:center;gap:6px;font-weight:800;font-size:12.5px}.ywc-h i{width:8px;height:8px;border-radius:50%;background:var(--uin25, #7d8799);flex:none}.ywc-h.clip i{background:var(--uic1_13_2, #e5604f)}.ywc-h span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.ywc-b{height:28px;padding:0 10px;border-radius:8px;border:1px solid var(--line,var(--uin12, #243044));background:var(--soft,var(--uin10, #162033));color:inherit;font:700 12px/1 inherit;cursor:pointer;white-space:nowrap}.ywc-b:hover{border-color:rgba(var(--acc-rgb,91,155,213),.7)}',
      '.ywc-sc{border-radius:12px;padding:10px 8px;background:linear-gradient(135deg,rgba(var(--acc-rgb,91,155,213),.22),rgba(var(--acc-rgb,91,155,213),.06));border:1px solid var(--line,var(--uin12, #243044));text-align:center}',
      '.ywc-sc .t{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:6px;font-weight:800;font-size:13px}.ywc-sc .t span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ywc-sc .t span:first-child{text-align:right}.ywc-sc .t span:last-child{text-align:left}',
      '.ywc-sc b{font-size:26px;letter-spacing:1px;font-variant-numeric:tabular-nums}.ywc-sc small{display:block;margin-top:2px;color:var(--muted,var(--uin28, #93a3b8));font-weight:700;font-variant-numeric:tabular-nums}',
      '.ywc-box{border:1px solid var(--line,var(--uin12, #243044));border-radius:10px;background:var(--soft,var(--uin10, #162033));padding:8px 10px;min-height:0}.ywc-box h5{margin:0 0 5px;font-size:11.5px;font-weight:800;color:var(--muted,var(--uin28, #93a3b8))}',
      '.ywc-r{display:flex;justify-content:space-between;gap:8px;line-height:1.7}.ywc-r span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.ywc-r b{font-variant-numeric:tabular-nums;flex:none}.ywc-r .lo{color:var(--uic3_16_1, #f0b23c)}',
      '.ywc-f{margin-top:auto;display:flex;gap:6px;flex-wrap:wrap}.ywc-f .ywc-b{flex:1}',
      '#ywp{position:fixed;z-index:9550;border-radius:12px;border:2px solid rgb(var(--acc-rgb,91,155,213));background:var(--uin5, #05070c);box-shadow:0 14px 40px rgba(0,0,0,.6);display:flex;flex-direction:column;overflow:hidden;cursor:pointer}',
      '#ywp .ywp-v{flex:1;display:flex;align-items:center;justify-content:center;color:var(--uin28, #93a3b8);font-size:13px;text-align:center;padding:0 16px}',
      '#ywp .ywp-c{flex:none;height:28px;display:flex;align-items:center;gap:8px;padding:0 10px;background:var(--uin7, #0b1220);color:var(--uin38, #e8eefc);font:700 12px/1 inherit;border-top:1px solid var(--uin11, #1f2a3d)}#ywp .ywp-c i{width:8px;height:8px;border-radius:50%;background:var(--uic1_13_2, #e5604f)}#ywp .ywp-c span{flex:1}#ywp .ywp-c small{color:var(--uin28, #93a3b8);font-weight:600}'
    ].join('');
    document.head.appendChild(s);
  }
  function ln(n) { try { return Y.lastName ? Y.lastName(n) : String(n || '').split(' ').pop(); } catch (e) { return n; } }

  // ── the match column (strip · side) ──
  function colHtml(S) {
    var m = S.m || {}, clip = S.phase === 'clip', hm = m.hMen || [], am = m.aMen || [];
    function goals(men) { return men.filter(function (p) { return p.goals > 0; }).map(function (p) { return esc(ln(p.name)) + (p.goals > 1 ? ' ×' + p.goals : ''); }).join(', '); }
    var gh = goals(hm), ga = goals(am);
    var rated = hm.concat(am).filter(function (p) { return p.rating != null; }).sort(function (a, b) { return b.rating - a.rating; }).slice(0, 3);
    var tired = hm.concat(am).filter(function (p) { return p.cond != null && p.cond < 70; }).sort(function (a, b) { return a.cond - b.cond; }).slice(0, 2);
    return '<div class="ywc-h' + (clip ? ' clip' : '') + '"><i></i><span>' + (clip ? '장면 중' : S.phase === 'ht' ? '하프타임' : '장면 사이') + '</span><button type="button" class="ywc-b" data-ywc="wide" title="야고비를 전체 화면으로 펴요">⤢ 펴기</button></div>'
      + '<div class="ywc-sc"><div class="t"><span>' + esc(m.home || '홈') + '</span><b>' + (m.hs != null ? m.hs : '-') + ' : ' + (m.as != null ? m.as : '-') + '</b><span>' + esc(m.away || '원정') + '</span></div><small class="ywc-tm">' + esc(m.time || '') + '</small></div>'
      + (gh || ga ? '<div class="ywc-box"><h5>⚽ 득점</h5>' + (gh ? '<div class="ywc-r"><span>' + gh + '</span></div>' : '') + (ga ? '<div class="ywc-r"><span style="color:var(--muted,var(--uin28, #93a3b8))">' + ga + '</span></div>' : '') + '</div>' : '')
      + (rated.length ? '<div class="ywc-box"><h5>⭐ 지금 평점 TOP 3</h5>' + rated.map(function (p) { return '<div class="ywc-r"><span>' + esc(ln(p.name)) + '</span><b>' + (+p.rating).toFixed(1) + '</b></div>'; }).join('') + '</div>' : '')
      + (tired.length ? '<div class="ywc-box"><h5>🔋 체력 낮은 선수</h5>' + tired.map(function (p) { return '<div class="ywc-r"><span>' + esc(ln(p.name)) + '</span><b class="lo">' + p.cond + '%</b></div>'; }).join('') + '</div>' : '')
      + '<div class="ywc-f"><button type="button" class="ywc-b" data-ywc="fm" title="이 띠도 치우고 FM만 봐요 (다음 장면부터 다시)">🎮 FM만 보기</button></div>';
  }
  function col(mode, S) {
    var el = C.el;
    if (!mode) { if (el) el.hidden = true; return; }
    css();
    if (!el) {
      el = C.el = document.createElement('aside'); el.id = 'ywc';
      el.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-ywc]'); if (!b || !C.api) return; try { if (b.getAttribute('data-ywc') === 'wide') C.api.wide(); else C.api.fm(); } catch (er) { } });
      document.body.appendChild(el);
    }
    el.style.width = 'calc(' + PCT[mode] + 'vw + 14px)';   // the window's own frame is part of the clipped strip
    var m = S.m || {}, key = mode + '|' + S.phase + '|' + m.hs + '|' + m.as + '|' + (m.hMen || []).concat(m.aMen || []).map(function (p) { return (p.rating || '') + '.' + (p.goals || 0) + '.' + (p.cond == null ? '' : Math.floor(p.cond / 5)); }).join(',');
    if (key !== C.key) { C.key = key; el.innerHTML = colHtml(S); }
    else { var t = el.querySelector('.ywc-tm'); if (t && t.textContent !== String(m.time || '')) t.textContent = m.time || ''; }
    el.hidden = false;
  }

  // ── the clip box (pip): the window program draws FM's live picture over .ywp-v ──
  function pipRect() {
    var v = C.pip && C.pip.querySelector('.ywp-v'); if (!v) return '';
    var r = v.getBoundingClientRect(), k = window.devicePixelRatio || 1;
    return Math.round(r.left * k) + ',' + Math.round(r.top * k) + ',' + Math.round(r.width * k) + ',' + Math.round(r.height * k);
  }
  function pipPlace() {
    var el = C.pip; if (!el || el.hidden) return;
    var top = document.querySelector('header.top'), y = (top ? top.getBoundingClientRect().bottom : 56) + 10;
    var w = Math.max(320, Math.min(window.innerWidth * 0.56, (window.innerHeight - y - 16 - 28) * 16 / 9)), h = Math.round(w * 9 / 16) + 28;
    el.style.left = '14px'; el.style.top = Math.round(y) + 'px'; el.style.width = Math.round(w) + 'px'; el.style.height = h + 'px';
    var r = pipRect(); if (r && r !== C.rect && C.api) { C.rect = r; C.api.send('pip:' + r); }
  }
  function pip(on, S) {
    var el = C.pip;
    if (!on) { if (el && !el.hidden) { el.hidden = true; C.rect = ''; if (C.api) C.api.send('pip:off'); } return; }
    css();
    if (!el) {
      el = C.pip = document.createElement('div'); el.id = 'ywp'; el.title = '누르면 FM 전체 화면으로 가요';
      el.innerHTML = '<div class="ywp-v">FM 화면을 불러오는 중…</div><div class="ywp-c"><i></i><span>장면 중 · FM 3D 화면</span><small>누르면 FM 전체 화면</small></div>';
      el.addEventListener('click', function () { try { C.api && C.api.fm(); } catch (e) { } });
      document.body.appendChild(el);
      window.addEventListener('resize', pipPlace);
    }
    if (el.hidden) { el.hidden = false; C.rect = ''; }
    pipPlace();
  }
  window.yPip = function (what) { try { if (!C.api) return; if (what === 'click') C.api.fm(); else if (what === 'fail') C.api.fail(); } catch (e) { } };

  Y.winCol = {
    // mode: '' | 'strip' | 'side' | 'pip'; S: mod-pitch's state; api: { send(verb), fm(), wide(), fail() }
    sync: function (mode, S, api) { C.api = api || C.api; C.mode = mode; col(mode === 'strip' || mode === 'side' ? mode : '', S); pip(mode === 'pip', S); },
    _t: { state: C, pipRect: pipRect }
  };
})();
