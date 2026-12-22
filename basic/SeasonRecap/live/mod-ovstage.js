// ov-stage-v1 (jacob 12-22 13:35–13:46 KST "다 따로보고싶은데" · "정보판은 화면 상단" · "골 선수카드는 스코어보드밑" · "비서 안붙이고 따로"):
// the stage window (?overlay=1&st=1). ONE extra web window lies over FM's whole picture; Yagobi.exe cuts it down to the
// boxes this page names (ov:shape), so only the pieces show and every other click goes to FM. Pieces: the 정보판 at the
// top, the 비서 line alone, the 득점 카드 under FM's scoreboard. mod-chatboard.js draws them; this file places them,
// reports their outlines, and lets the user drag each one while Alt is held (yagobi.stage.pos).
(function (Y) {
  'use strict';
  if (!Y || !Y.mods || Y.mods.ovstage) return;
  const POS = 'yagobi.stage.pos', ALIVE = 'yagobi.stage.at', CAPLOOK = 'yagobi.stage.caplook';
  // piece → [x share of the width, y share of the height, anchor: c = its centre sits at x, l = its left edge]
  const DEF = { board: [0.42, 0.006, 'c'], cap: [0.5, 0.71, 'c'], scorer: [0.008, 0.068, 'l'] };
  const IDS = { board: 'stBoard', cap: 'ovCapS', scorer: 'ovScorer' };
  let root, send, mid = '', alt = false, drag = null, shape = '', hot = '', vis = '', beat = 0, queued = 0, loading = false;

  function get(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function saved() { try { const v = JSON.parse(get(POS) || 'null'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }
  function spot(k) {
    const p = saved()[k], d = DEF[k];
    return Array.isArray(p) && p[0] >= 0 && p[0] <= 1 && p[1] >= 0 && p[1] <= 1 ? [+p[0], +p[1], d[2]] : d;
  }
  function capLook() { const v = get(CAPLOOK); return /^[abd]$/.test(v) ? v : 'c'; }

  function build() {
    if (root) return;
    const st = document.createElement('style');
    st.textContent = [
      'html.ovstage,html.ovstage body{margin:0;width:100%;height:100%;overflow:hidden;background:#0d121c!important}',
      'html.ovstage body>*:not(#stRoot){display:none!important}',
      '#stRoot{position:fixed;inset:0;font-family:Pretendard,"Malgun Gothic",sans-serif;user-select:none}',
      '#stRoot .stp{position:absolute;max-width:96vw}',
      '#stBoard{width:600px}#ovScorer{width:max-content;min-width:300px;max-width:min(700px,96vw)}#ovCapS{max-width:min(760px,92vw)}',   // the scorer card sets its own width (html.ovstage … .fjg), up to 700px
      '#stRoot #ovBoard{margin:0}#ovScorer .cx{margin:0}',
      '#stRoot.alt .stp{cursor:move;outline:2px dashed #f6b73c;outline-offset:-2px}',
      // The window cannot show FM through a blur, so the glass looks get a solid base (the board keeps its colours).
      '#stRoot .cb,#stRoot .cc{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}',
      '#stRoot #ovBoard.w2 .cb,#stRoot #ovBoard.w2 .cc{background:#262d3a}',
      // 비서 alone: four looks over one markup (.np = photo + name + minute, .t = the line)
      '#ovCapS{--gold:#f6b73c;color:#f4f6f9;word-break:keep-all}',
      '#ovCapS .cs{display:flex;align-items:center}#ovCapS .np{display:flex;align-items:center;gap:8px;flex:none}',
      '#ovCapS .np .co-av{box-sizing:border-box;display:grid;place-items:center;flex:none;width:36px!important;height:36px!important;border:2px solid var(--gold)!important;border-radius:50%!important;background-size:cover;background-position:center;box-shadow:none!important;font-size:15px;font-weight:900}',
      '#ovCapS .np b{font-size:14px;font-weight:900;line-height:1.1}#ovCapS .np small{display:block;font-size:10.5px;font-weight:800;opacity:.75}',
      '#ovCapS .t{font-size:16px;font-weight:700;line-height:1.35;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
      '#ovCapS.lc .cs{align-items:stretch;border-radius:6px;overflow:hidden;background:#0f131a}',
      '#ovCapS.lc .np{background:linear-gradient(100deg,#f6b73c,#e39a1c);color:#16110a;padding:5px 12px 5px 6px}#ovCapS.lc .np .co-av{border-color:#16110a!important}',
      '#ovCapS.lc .t{padding:10px 18px;border-bottom:3px solid var(--c1,#f6b73c)}',
      '#ovCapS.lc .urgent .np{background:linear-gradient(100deg,#e5484d,#b4232a);color:#fff}#ovCapS.lc .urgent .np .co-av{border-color:#fff!important}',
      '#ovCapS.la .cs{gap:10px;padding:8px 16px 9px 10px;background:#10151d;border-radius:14px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.08)}',
      '#ovCapS.la .np b{color:var(--gold);font-size:11px}#ovCapS.la .np small{display:inline;margin-left:4px;color:var(--gold)}#ovCapS.la .t{font-size:14.5px;font-weight:600}',
      '#ovCapS.la .urgent{box-shadow:inset 0 0 0 2px #e5484d}',
      '#ovCapS.lb .cs{gap:10px;padding:5px 20px 5px 5px;background:#1b212c;border-radius:26px;box-shadow:inset 0 0 0 1px rgba(255,255,255,.15)}',
      '#ovCapS.lb .np b{color:var(--gold);font-size:12px}#ovCapS.lb .np small{display:inline;margin-left:4px;color:var(--gold)}#ovCapS.lb .t{font-size:15px;font-weight:500;-webkit-line-clamp:1}',
      '#ovCapS.lb .urgent{box-shadow:inset 0 0 0 2px #e5484d}',
      '#ovCapS.ld .cs{gap:10px;padding:6px 16px 7px 6px;background:#f4f1ea;color:#15181d;border-radius:30px 14px 14px 30px}',
      '#ovCapS.ld .np .co-av{width:48px!important;height:48px!important}#ovCapS.ld .np b{color:#a06a00;font-size:11px}#ovCapS.ld .np small{color:#a06a00}#ovCapS.ld .t{font-size:15px}',
      '#ovCapS.ld .urgent{box-shadow:inset 0 0 0 3px #e5484d}'
    ].join('');
    document.head.appendChild(st);
    document.documentElement.classList.add('ovstage');
    root = document.createElement('div'); root.id = 'stRoot';
    root.innerHTML = '<div class="stp" id="stBoard" data-p="board"><div id="stHost"></div></div><div class="stp" id="ovCapS" data-p="cap"></div><div class="stp" id="ovScorer" data-p="scorer"></div>';
    document.body.appendChild(root);
    root.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('resize', fit);
    window.addEventListener('storage', function (e) { if (e.key === POS || e.key === CAPLOOK) fit(); });
    // Alt held anywhere over FM: the host tells the page, the pieces show a dashed frame and take the mouse.
    window.__ovAlt = function (on) { alt = !!on; root.classList.toggle('alt', alt); if (!alt) up(); fit(); };
  }

  function size(el, k) {
    // The board's own box is the piece (its wrapper keeps a fixed width so the cards never jump sideways).
    const t = k === 'board' ? el.querySelector('#ovBoard') : el.firstElementChild;
    if (!t) return null;
    const r = t.getBoundingClientRect();
    return r.width >= 8 && r.height >= 8 ? r : null;
  }

  function place() {
    const W = window.innerWidth, H = window.innerHeight;
    Object.keys(IDS).forEach(function (k) {
      const el = document.getElementById(IDS[k]); if (!el) return;
      const p = drag && drag.k === k ? drag.at : spot(k), w = el.offsetWidth, h = el.offsetHeight;
      let x = p[0] * W - (p[2] === 'c' ? w / 2 : 0), y = p[1] * H;
      x = Math.max(0, Math.min(Math.max(0, W - w), x)); y = Math.max(0, Math.min(Math.max(0, H - h), y));
      el.style.left = Math.round(x) + 'px'; el.style.top = Math.round(y) + 'px';
    });
  }

  function fit() {
    if (!root || !send) return;
    place();
    const boxes = [], hots = [];
    Object.keys(IDS).forEach(function (k) {
      const el = document.getElementById(IDS[k]), r = el && size(el, k); if (!r) return;
      const x = Math.max(0, Math.floor(r.left)), y = Math.max(0, Math.floor(r.top)), w = Math.ceil(r.width), h = Math.ceil(r.height);
      const round = k === 'cap' ? (capLook() === 'c' ? 6 : capLook() === 'a' ? 14 : Math.min(26, h / 2)) : 14;
      boxes.push(['r', x, y, w, h, Math.round(round)].join(','));
      if (alt) hots.push([x, y, w, h].join(':'));
    });
    if (!boxes.length || window.innerWidth < 200) {
      if (vis !== 'hide') { vis = 'hide'; shape = ''; send('ov:hide'); }
    } else {
      const sh = 'ov:shape:' + boxes.join(';');
      if (sh !== shape) { shape = sh; send(sh); }
      if (vis !== 'show') { vis = 'show'; send('ov:op:96'); send('ov:show:800x600'); }
    }
    const hm = 'ov:hot:' + hots.join(';'); if (hm !== hot) { hot = hm; send(hm); }
  }

  function down(e) {
    const el = alt && e.target.closest && e.target.closest('.stp'); if (!el) return;
    const k = el.getAttribute('data-p'), r = el.getBoundingClientRect(), p = spot(k);
    drag = { k: k, dx: e.clientX - r.left, dy: e.clientY - r.top, at: p };
    e.preventDefault();
  }
  function move(e) {
    if (!drag) return;
    const el = document.getElementById(IDS[drag.k]), W = window.innerWidth, H = window.innerHeight, w = el.offsetWidth;
    const left = e.clientX - drag.dx, top = e.clientY - drag.dy;
    drag.at = [Math.max(0, Math.min(1, (left + (DEF[drag.k][2] === 'c' ? w / 2 : 0)) / W)), Math.max(0, Math.min(1, top / H)), DEF[drag.k][2]];
    fit();
  }
  function up() {
    if (!drag) return;
    const all = saved(); all[drag.k] = [+drag.at[0].toFixed(4), +drag.at[1].toFixed(4)];
    try { localStorage.setItem(POS, JSON.stringify(all)); } catch (e) { }
    drag = null; fit();
  }

  function tick(d, post) {
    send = post; build();
    const m = d && d.liveMatch && d.liveMatch.match, live = !!(m && m.live && !m.done);
    mid = live ? [m.date || '', m.home || '', m.away || ''].join('|') : '';
    const now = Date.now();
    // The heartbeat tells the chat window that this window draws the board (see mod-chatboard.js stageUp).
    if (now - beat > 2000) { beat = now; try { localStorage.setItem(ALIVE, String(now)); } catch (e) { } }
    const B = Y.mods.chatboard;
    if (B) B.sync(document.getElementById('stHost'), mid);
    else if (live && !loading && Y.loadMod) { loading = true; Y.loadMod('chatboard', function () { loading = false; tick(d, post); }, function () { loading = false; }); }
    fit();
  }

  Y.mods.ovstage = { tick: tick, fit: function () { if (!queued) { queued = 1; requestAnimationFrame(function () { queued = 0; fit(); }); } }, capLook: capLook,
    reset: function () { vis = ''; shape = ''; hot = ''; } };
})(window.YG);
