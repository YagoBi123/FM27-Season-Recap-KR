/* 야고비 6.0.1 · xi-look-v1 (jacob 12-10 '이런 느낌도 바꿀 수 있게 · 오른쪽 위에서'): looks for 이달의 선수 + 시즌 베스트 11.
   Loaded only when a look other than 기본 is picked (app.js xlApply). It only adds classes, a title strip and small drawings to the two
   cards the home page already drew: same players, numbers and clicks. All drawings are made here (generic shirt, line-art head, brush
   strokes); no badge, sponsor, brand word or real likeness. Selectors start with .paper-xl so UI skins leave these looks alone. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function hsl(hex) {
    var m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return [350, 60, 32];
    var n = parseInt(m[1], 16), r = (n >> 16 & 255) / 255, g = (n >> 8 & 255) / 255, b = (n & 255) / 255, mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, h = 0, s = 0;
    if (mx !== mn) { var dd = mx - mn; s = l > .5 ? dd / (2 - mx - mn) : dd / (mx + mn); h = mx === r ? (g - b) / dd + (g < b ? 6 : 0) : mx === g ? (b - r) / dd + 2 : (r - g) / dd + 4; h *= 60; }
    return [Math.round(h), Math.round(s * 100), Math.round(l * 100)];
  }
  // our colours: FM's club colour for the body, a warm partner for trims and stripes; the keeper always wears a different shirt
  function pal(d) {
    var c = hsl(d && d.color), main = 'hsl(' + c[0] + ',' + Math.max(45, c[1]) + '%,' + Math.min(38, Math.max(26, c[2])) + '%)';
    var sec = 'hsl(' + ((c[0] + 38) % 360) + ',' + Math.max(70, c[1]) + '%,52%)', gk = 'hsl(' + ((c[0] + 160) % 360) + ',62%,48%)';
    return { main: main, sec: sec, gk: gk, deep: 'hsl(' + c[0] + ',' + Math.max(40, c[1]) + '%,16%)' };
  }
  function shirt(body, trim, stripes) {
    return '<svg class="xl-shirt" viewBox="0 0 64 60" aria-hidden="true"><path fill="' + body + '" d="M22 4 12 7 2 18l8 11 6-4v33h32V25l6 4 8-11L52 7 42 4c-2 5-6 7-10 7s-8-2-10-7z"/>'
      + (stripes ? '<path fill="' + trim + '" d="M27 10.6h5V58h-5zM38 8.5h5V58h-5zM16 25l5-4v37h-5z" opacity=".95"/>' : '')
      + '<path fill="none" stroke="' + trim + '" stroke-width="3" d="M22 4c2 5 6 7 10 7s8-2 10-7"/><path fill="' + trim + '" d="m2 18 3.6-4 8 11-3.6 4zM62 18l-3.6-4-8 11 3.6 4z"/>'
      + '<path fill="#000" opacity=".16" d="M48 25v33h-6V27z"/></svg>';
  }
  var HEAD = '<svg class="xl-head" viewBox="0 0 80 80" aria-hidden="true" fill="none" stroke="currentColor"><circle cx="40" cy="40" r="37" stroke-width="2"/><circle cx="40" cy="40" r="31" stroke-width=".8"/><path stroke-width=".7" stroke-dasharray="4 3" d="M40 0v80M0 40h80"/><path stroke-width="1.6" d="M30 31c0-8 4-13 10-13s10 5 10 13c0 7-4 14-10 14s-10-7-10-14zM29 30c2-7 6-9 11-9 6 0 9 3 11 8M36 45v5l-12 5c-4 2-6 5-7 9M44 45v5l12 5c4 2 6 5 7 9"/><path stroke-width=".6" d="M22 62l6 5M26 58l8 9M54 58l-8 9M58 62l-6 5"/></svg>';
  var BRUSH = '<svg class="xl-brush" viewBox="0 0 200 60" preserveAspectRatio="none" aria-hidden="true"><path d="M4 34c30-14 62-20 98-20 34 0 64 5 94 14-28-2-58 2-88 8-34 6-66 8-104-2z"/><path d="M10 44c40-8 82-12 124-8 22 2 42 6 60 10-38 0-80 2-120 6-24 2-46 0-64-8z" opacity=".55"/></svg>';
  var CSS = [
    // shared: a title strip, the look picker stays readable on every look
    '.paper-xl .xl-top{display:none}',
    // ── 유니폼 ──
    '.paper-xl.kit .mx-f .face,.paper-xl.kit .mx-f .initials{display:none!important}',
    '.paper-xl.kit .mx-f{width:52px;height:48px;margin-bottom:4px}.paper-xl.kit .mx-f .xl-shirt{width:52px;height:48px;display:block;filter:drop-shadow(0 3px 4px rgba(0,0,0,.45))}',
    '.paper-xl.kit .mx-p .mx-r,.paper-xl.kit .mx-t>small{display:none!important}.paper-xl.kit .xl-rt{font-style:normal;margin-left:6px;padding:1px 5px;border-radius:4px;background:#16a34a;color:#fff;font-size:11.5px;font-weight:900}.paper-xl.kit .mx-p.star .xl-rt{background:#facc15;color:#111}',
    '.paper-xl.kit .mx-p .mx-t>b{display:inline-flex;align-items:center;margin-top:1px;padding:2px 7px;border-radius:7px;background:rgba(10,12,16,.82);border:1px solid rgba(255,255,255,.14);text-shadow:none;font-size:12px}',
    '.paper-xl.kit .mx-p.star .xl-shirt{filter:drop-shadow(0 0 6px rgba(250,204,21,.8)) drop-shadow(0 3px 4px rgba(0,0,0,.45))}',
    '.paper-xl.kit.motm .motm-main{background:linear-gradient(100deg,var(--xl-deep),var(--xl-main) 70%);border:0;border-bottom:3px solid var(--xl-sec);border-radius:10px;color:#fff;grid-template-columns:74px minmax(0,1fr) auto}',
    '.paper-xl.kit.motm .motm-main>.face,.paper-xl.kit.motm .motm-main>.initials{display:none}.paper-xl.kit.motm .motm-main .xl-shirt{width:70px;height:64px;filter:drop-shadow(0 4px 6px rgba(0,0,0,.5))}',
    '.paper-xl.kit.motm .motm-main b{font-size:21px;color:#fff}.paper-xl.kit.motm .motm-main span{color:rgba(255,255,255,.82);font-size:13px}',
    '.paper-xl.kit.motm .motm-main .rt{background:none;box-shadow:none;font-size:30px;padding:0 4px 0 14px;border-left:1px solid rgba(255,255,255,.3);border-radius:0;color:#fff}',
    '.paper-xl.kit.motm .ms3>span{border-left:3px solid var(--xl-sec)}',
    // ── 설계도 ──
    '.paper-xl.bp{--bp:#1f3fa3;--bpl:rgba(31,63,163,.16);background:linear-gradient(var(--bpl) 1px,transparent 1px) 0 0/24px 24px,linear-gradient(90deg,var(--bpl) 1px,transparent 1px) 0 0/24px 24px,#f4f6fb!important;color:#18244f!important;border:2px solid var(--bp);outline:1px solid var(--bp);outline-offset:-7px;font-family:"Consolas","D2Coding",ui-monospace,monospace}',
    '.paper-xl.bp h3,.paper-xl.bp h3 small{color:#18244f}.paper-xl.bp h3::before{background:var(--bp)!important}.paper-xl.bp select,.paper-xl.bp button{background:#fff;color:#18244f;border-color:var(--bp)}',
    '.paper-xl.bp .xl-top{display:flex;justify-content:space-between;gap:10px;margin:-2px 0 10px;padding:6px 10px;border:1.5px solid var(--bp);font-size:12px;font-weight:700;letter-spacing:.06em;color:var(--bp)}',
    '.paper-xl.bp .mx-pitch{background:transparent!important;border:2px solid var(--bp);box-shadow:none}.paper-xl.bp .mx-pitch::before,.paper-xl.bp .mx-pitch::after{display:none}',
    '.paper-xl.bp .mx-lines,.paper-xl.bp .mx-lines *{stroke:var(--bp)!important;fill:none!important;opacity:1}.paper-xl.bp .mx-cc{border-color:var(--bp)!important}.paper-xl.bp .mx-spot{background:var(--bp)!important}',
    '.paper-xl.bp .mx-f .face,.paper-xl.bp .mx-f .initials{display:none!important}',
    '.paper-xl.bp .mx-p{color:#18244f}.paper-xl.bp .mx-f{width:52px;height:52px;border-radius:50%;border:2px solid var(--bp);background:#fff;box-shadow:0 0 0 4px #f4f6fb,0 0 0 5px var(--bp);display:grid;place-items:center;align-content:center;margin-bottom:8px}',
    '.paper-xl.bp .mx-f::before,.paper-xl.bp .mx-f::after{content:"";position:absolute;background:var(--bp)}.paper-xl.bp .mx-f::before{left:50%;top:-11px;height:8px;width:1px}.paper-xl.bp .mx-f::after{top:50%;left:-11px;width:8px;height:1px;box-shadow:63px 0 0 var(--bp)}',
    '.paper-xl.bp .mx-pos{position:static!important;transform:none!important;background:none!important;color:#18244f!important;border:0!important;box-shadow:none!important;font-size:11px;font-weight:800;padding:0;line-height:1.1;z-index:1}',
    '.paper-xl.bp .mx-r{position:static!important;transform:none!important;background:none!important;color:#18244f!important;box-shadow:none!important;font-size:14px;font-weight:900;padding:0;z-index:1}',
    '.paper-xl.bp .mx-t>b{color:#18244f;text-shadow:none;text-transform:uppercase;letter-spacing:.04em;background:#f4f6fb;padding:0 3px}.paper-xl.bp .mx-t>small span,.paper-xl.bp .mx-t>small u{background:#f4f6fb;color:#33407a}',
    '.paper-xl.bp .mx-p.star .mx-f{background:#ffe9a8}',
    '.paper-xl.bp .nxw summary,.paper-xl.bp .nx-note,.paper-xl.bp .nxw-t{color:#33407a}',
    '.paper-xl.bp.motm .motm-main{background:#fff;border:1.5px solid var(--bp);border-radius:0;color:#18244f}.paper-xl.bp.motm .motm-main b{color:#18244f;text-transform:uppercase;letter-spacing:.04em}.paper-xl.bp.motm .motm-main span{color:#33407a}',
    '.paper-xl.bp.motm .motm-main>.face,.paper-xl.bp.motm .motm-main>.initials{display:none}.paper-xl.bp.motm .xl-head{width:64px;height:64px;color:var(--bp)}',
    '.paper-xl.bp.motm .motm-main .rt{background:#fff;color:var(--bp);border:2px solid var(--bp);border-radius:50%;box-shadow:none;min-width:58px;text-align:center}',
    '.paper-xl.bp.motm .ms3>span{background:#fff;border:1.5px solid var(--bp);border-radius:0}.paper-xl.bp.motm .ms3 i{color:#33407a}.paper-xl.bp.motm .ms3 b{color:#18244f}.paper-xl.bp.motm .ms3 em{color:var(--bp)}',
    // ── 포스터 ──
    '.paper-xl.poster{background:#efe9dc!important;color:#141414!important;border:0;box-shadow:0 2px 0 rgba(0,0,0,.25);position:relative;overflow:hidden}',
    '.paper-xl.poster h3{display:none}.paper-xl.poster .xl-top{display:flex;align-items:flex-end;justify-content:space-between;gap:8px;position:relative;margin:0 0 6px}',
    '.paper-xl.poster .xl-top{flex-wrap:wrap}.paper-xl.poster .xl-top b{white-space:nowrap;font:900 34px/1 "Pretendard",sans-serif;letter-spacing:-1.5px;color:#111;text-shadow:2px 2px 0 rgba(0,0,0,.12)}.paper-xl.poster .xl-top small{font-size:12px;font-weight:800;color:#3b3b3b}',
    '.paper-xl.poster .xl-top .xl-ctl{display:flex;gap:6px;align-items:center}.paper-xl.poster .xl-top select,.paper-xl.poster .xl-top button{background:#fff;color:#111;border:1.5px solid #111;border-radius:3px;font-weight:800}',
    '.paper-xl.poster .xl-brush{position:absolute;width:150px;height:44px;pointer-events:none;fill:var(--xl-sec);opacity:.9;z-index:0}',
    '.paper-xl.poster .mx-pitch{background:#d9d4c8 radial-gradient(circle,rgba(0,0,0,.34) 1px,transparent 1.6px) 0 0/6px 6px!important;border:2px solid #111;box-shadow:none;clip-path:polygon(0 1%,4% 0,30% 1%,52% 0,80% 1%,100% 0,99% 30%,100% 60%,99% 100%,70% 99%,40% 100%,10% 99%,0 100%,1% 60%)}',
    '.paper-xl.poster .mx-pitch::before,.paper-xl.poster .mx-pitch::after{display:none}.paper-xl.poster .mx-lines,.paper-xl.poster .mx-lines *{stroke:#111!important;fill:none!important}.paper-xl.poster .mx-cc{border-color:#111!important;background:var(--xl-sec)!important;opacity:.85}',
    '.paper-xl.poster .mx-f .face{filter:grayscale(1) contrast(1.4);border:2px solid #111!important;box-shadow:none!important}.paper-xl.poster .mx-f .initials{background:#fff!important;color:#111;border:2px solid #111!important}',
    '.paper-xl.poster .mx-r{background:#111!important;color:#fff!important;border-radius:2px;box-shadow:none}.paper-xl.poster .mx-r.t-star{background:var(--xl-sec)!important;color:#111!important}',
    '.paper-xl.poster .mx-pos{background:#fff!important;color:#111!important;border:1.5px solid #111!important}',
    '.paper-xl.poster .mx-t>b{color:#111;text-shadow:none;background:#fbf8f1;padding:2px 7px;text-transform:uppercase;clip-path:polygon(0 8%,6% 0,96% 6%,100% 90%,92% 100%,4% 94%)}.paper-xl.poster .mx-t>small span,.paper-xl.poster .mx-t>small u{background:#fbf8f1;color:#222;border-radius:0}',
    '.paper-xl.poster .nxw summary,.paper-xl.poster .nx-note,.paper-xl.poster .nxw-t{color:#333}',
    '.paper-xl.poster.motm .motm-main{background:#fbf8f1;border:2px solid #111;border-radius:0;transform:rotate(-.6deg);color:#111}.paper-xl.poster.motm .motm-main b{color:#111;font-size:20px;text-transform:uppercase}.paper-xl.poster.motm .motm-main span{color:#333}',
    '.paper-xl.poster.motm .motm-main .face{filter:grayscale(1) contrast(1.4);border:2px solid #111}.paper-xl.poster.motm .motm-main .rt{background:#111;color:#fff;border-radius:2px;box-shadow:none}',
    '.paper-xl.poster.motm .ms3>span{background:#fbf8f1;border:1.5px solid #111;border-radius:0}.paper-xl.poster.motm .ms3 i{color:#444}.paper-xl.poster.motm .ms3 b{color:#111}.paper-xl.poster.motm .ms3 em{color:#111}',
    // xi-cards-v1 (jacob 12-18 picked A+C): 카드 진열 — every player a small card, colour by FM rating (7.5+ gold, 7.0+ silver, below bronze), MVP special card.
    '.paper-xl.cards .mx-pitch.xi6{background:radial-gradient(90% 55% at 50% 0%,rgba(80,150,95,.35),transparent 70%),linear-gradient(#173822,#0f2617)!important}.paper-xl.cards .mx-lines{stroke:rgba(255,255,255,.16)!important}',
    '.paper-xl.cards .mx-p{width:94px!important;padding:6px 5px 6px;box-sizing:border-box;border-radius:10px;gap:0;color:#1b1206;background:linear-gradient(160deg,#f3f3f5,#b9bcc6);border:1px solid rgba(255,255,255,.65);box-shadow:0 6px 14px rgba(0,0,0,.55)}',
    '.paper-xl.cards .mx-p.xl-g{background:linear-gradient(160deg,#ffe8a3,#d9a640 60%,#b5801d);border-color:#fff1c2}',
    '.paper-xl.cards .mx-p.xl-b{background:linear-gradient(160deg,#e3bb98,#9c6641);color:#fff;border-color:#f1d3bb}',
    '.paper-xl.cards .mx-p.xl-m{background:linear-gradient(165deg,#fff3c4,#ffcf4d 36%,var(--xl-main) 100%);color:#fff;border:2px solid #fff3c4;box-shadow:0 0 22px rgba(255,200,60,.6),0 6px 14px rgba(0,0,0,.5);z-index:2}',
    '.paper-xl.cards .mx-p .mx-f{position:static!important;width:48px!important;height:48px!important;margin:8px auto 4px!important;padding:2px!important;background:rgba(255,255,255,.85)!important;box-shadow:none!important}',
    '.paper-xl.cards .mx-p .mx-f .face,.paper-xl.cards .mx-p .mx-f .initials{width:44px!important;height:44px!important}',
    '.paper-xl.cards .mx-p .mx-r{left:6px!important;top:4px!important;right:auto!important;bottom:auto!important;transform:none!important;background:none!important;color:inherit!important;box-shadow:none!important;padding:0!important;font-size:18px!important;font-weight:900;line-height:1}',
    '.paper-xl.cards .mx-p.xl-m .mx-r{color:#2a1a00!important}.paper-xl.cards .mx-p .mx-pos{left:auto!important;right:6px!important;top:6px!important;background:none!important;border:0!important;color:inherit!important;font-size:10px!important;font-weight:900;padding:0!important;opacity:.85}.paper-xl.cards .mx-p.xl-m .mx-pos{color:#2a1a00!important}',
    '.paper-xl.cards .mx-p .mx-t{width:auto!important;min-width:0!important;min-height:0!important;padding:3px 0 0!important;background:none!important;border:0!important;border-top:1px solid rgba(0,0,0,.18)!important;border-radius:0!important;box-shadow:none!important;color:inherit!important}',
    '.paper-xl.cards .mx-p.xl-b .mx-t,.paper-xl.cards .mx-p.xl-m .mx-t{border-top-color:rgba(255,255,255,.4)!important}',
    '.paper-xl.cards .mx-p .mx-t b{font-size:12.5px!important;font-weight:900;color:inherit!important;text-shadow:none!important}.paper-xl.cards .mx-p.xl-m .mx-t b::before{content:"👑 "}',
    '.paper-xl.cards .mx-p .mx-ga{color:inherit!important;font-size:10.5px!important;font-weight:800;gap:6px!important;margin-top:1px}.paper-xl.cards .mx-p .mx-mvp{display:none}.paper-xl.cards .mx-p .mx-ga i.ko b,.paper-xl.cards .mx-p .mx-ga i.ko u{color:inherit!important}.paper-xl.cards .mx-p .mx-ga i.ko u{opacity:.75;font-weight:700}',
    '.paper-xl.cards .xl-leg{display:flex;flex-wrap:wrap;gap:12px;margin:8px 2px 0;font-size:12px;color:var(--muted)}.paper-xl.cards .xl-leg i{display:inline-block;width:11px;height:11px;border-radius:3px;margin-right:4px;vertical-align:-1px}',
    '.paper-xl.cards.motm .motm-main{background:linear-gradient(160deg,rgba(255,215,106,.22),rgba(255,215,106,.04));border:1.5px solid #e0a526;box-shadow:0 0 18px rgba(255,200,60,.22);border-radius:12px}'
  ].join('\n');
  function css() { if (document.getElementById('xl-css')) return; var s = document.createElement('style'); s.id = 'xl-css'; s.textContent = CSS; document.head.appendChild(s); }
  function apply(v, look, d) {
    css(); var P = pal(d), fm = '';
    try { var t = v.querySelector('.nx-card h3 small'); fm = t ? (t.textContent.match(/\d(?:-\d){2,4}/) || [''])[0] : ''; } catch (e) { }
    [].forEach.call(v.querySelectorAll('.nx-card:not(.nx-folded):not(.skel), .card.motm'), function (c) {
      c.className = c.className.replace(/\s*paper-xl(-\w+)?|\s*\b(cards|kit|bp|poster)\b/g, '') + ' paper-xl ' + look;
      c.style.setProperty('--xl-main', P.main); c.style.setProperty('--xl-sec', P.sec); c.style.setProperty('--xl-deep', P.deep);
      var old = c.querySelector(':scope > .xl-top'); if (old) old.remove();
      [].forEach.call(c.querySelectorAll('.xl-shirt, .xl-head, .xl-brush, .xl-leg'), function (x) { x.remove(); });
      [].forEach.call(c.querySelectorAll('.mx-p.xl-g, .mx-p.xl-s, .mx-p.xl-b, .mx-p.xl-m'), function (x) { x.classList.remove('xl-g', 'xl-s', 'xl-b', 'xl-m'); });
      var xi = c.classList.contains('nx-card'), sea = esc((d && d.season) || ''), club = esc((d && d.club) || '');
      var top = '';
      if (look === 'bp') top = xi ? '<span>도면 · 시즌 베스트 11 · ' + esc(fm) + '</span><span>' + club + ' · ' + sea + '</span>' : '<span>상세 A · 이달의 선수</span><span>' + club + '</span>';
      if (look === 'poster') top = '<b>' + (xi ? '시즌 베스트 11' : '이달의 선수') + '</b><span class="xl-ctl"><small>' + (xi ? esc(fm) + ' · ' : '') + sea + '</small></span>';
      if (top) { var h = document.createElement('div'); h.className = 'xl-top'; h.innerHTML = top; var h3 = c.querySelector('h3'); (h3 ? h3 : c.firstChild).insertAdjacentElement('afterend', h);
        if (look === 'poster' && h3) { var ctl = h.querySelector('.xl-ctl'); [].forEach.call(h3.querySelectorAll('select, button'), function (x) { ctl.appendChild(x); }); } }
      if (xi) {
        [].forEach.call(c.querySelectorAll('.mx-p'), function (p) {
          var f = p.querySelector('.mx-f'); if (!f) return;
          if (look === 'cards') { var rv = p.querySelector('.mx-r'), n = rv ? parseFloat(rv.textContent) : NaN; p.classList.add(p.classList.contains('star') ? 'xl-m' : n >= 7.5 ? 'xl-g' : n >= 7 ? 'xl-s' : 'xl-b'); }
          if (look === 'kit') { var nb = p.querySelector('.mx-t > b'), rr = p.querySelector('.mx-r'); if (nb && rr && !nb.querySelector('.xl-rt')) nb.insertAdjacentHTML('beforeend', '<em class="xl-rt">' + esc(rr.textContent) + '</em>'); var gk = /^(GK|골키퍼)$/i.test(((p.querySelector('.mx-pos') || {}).textContent || '').trim()); f.insertAdjacentHTML('afterbegin', gk ? shirt(P.gk, '#1b1b1b', false) : shirt(P.main, P.sec, true)); }
        });
        if (look === 'cards') { var pc = c.querySelector('.mx-pitch'); if (pc) pc.insertAdjacentHTML('afterend', '<div class="xl-leg"><span><i style="background:#ffcf4d"></i>MVP</span><span><i style="background:#d9a640"></i>7.5 이상</span><span><i style="background:#c9ccd4"></i>7.0 이상</span><span><i style="background:#a9714a"></i>7.0 미만</span></div>'); }
        if (look === 'poster') { var pt = c.querySelector('.mx-pitch'); if (pt) { pt.insertAdjacentHTML('beforebegin', BRUSH.replace('class="xl-brush"', 'class="xl-brush" style="left:-30px;top:38%"') + BRUSH.replace('class="xl-brush"', 'class="xl-brush" style="right:-34px;top:64%;transform:scaleX(-1)"')); } }
      } else {
        var mm = c.querySelector('.motm-main'); if (!mm) return;
        var face = mm.firstElementChild;
        if (look === 'kit') { mm.insertAdjacentHTML('afterbegin', shirt(P.main, P.sec, true)); if (face) face.style.display = 'none'; }
        if (look === 'bp') { mm.insertAdjacentHTML('afterbegin', HEAD); if (face) face.style.display = 'none'; }
      }
    });
  }
  Y.mods = Y.mods || {}; Y.mods.xilook = { apply: apply };
})();
