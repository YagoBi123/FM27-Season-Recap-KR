// ov-stage-v1 (jacob 12-22 13:35–13:46 KST "다 따로보고싶은데" · "정보판은 화면 상단" · "골 선수카드는 스코어보드밑" · "비서 안붙이고 따로"):
// the stage window (?overlay=1&st=1). ONE extra web window lies over FM's whole picture; Yagobi.exe cuts it down to the
// boxes this page names (ov:shape), so only the pieces show and every other click goes to FM. Pieces: the 정보판 at the
// top, the 비서 line alone, the 득점 카드 under FM's scoreboard. mod-chatboard.js draws them; this file places them,
// reports their outlines, and lets the user drag each one while Alt is held (yagobi.stage.pos).
// st-resize-v1 (jacob 12-22 17:50 KST "다들 사이즈 조절가능하게" · "가로 세로"): while Alt is held each piece also takes a pull on its
// right edge (width), its bottom edge (height) and its corner (both). yagobi.stage.size = { piece: [W, z] }: W = the width seen on
// screen in px, z = the scale. The piece is laid out W / z wide and scaled by z, so a taller piece has bigger words, never cut ones.
(function (Y) {
  'use strict';
  if (!Y || !Y.mods || Y.mods.ovstage) return;
  const POS = 'yagobi.stage.pos', ALIVE = 'yagobi.stage.at', SIZE = 'yagobi.stage.size', SEE = 'yagobi.stage.op';
  // piece → [narrowest width its cards are laid out at (before the scale), widest width seen on screen]; the scale runs 0.7–1.6.
  // The board's cards are built for 600 and their two team names meet the middle figures under 420 (board thread, 12-22).
  const LIM = { board: [420, 960], cap: [320, 960], scorer: [300, 820] }, ZMIN = 0.7, ZMAX = 1.6, EDGE = 14;
  // piece → [x share of the width, y share of the height, anchor: c = its centre sits at x, l = its left edge]
  const DEF = { board: [0.42, 0.006, 'c'], cap: [0.5, 0.71, 'c'], scorer: [0.008, 0.092, 'l'] };
  const IDS = { board: 'stBoard', cap: 'ovCapS', scorer: 'ovScorer' };
  let root, send, op = 0, mid = '', alt = false, key = false, drag = null, shape = '', hot = '', vis = '', beat = 0, queued = 0, loading = false;

  // The full-size stage can draw outside the narrow chat window. It only
  // loads these controls for the duration of an in-match arrangement.
  const WEB = 'yagobi.arrange.web';
  let editor = null, requested = false;
  function syncMenu() {
    let state;
    try { state = JSON.parse(get(WEB)); } catch (_) {}
    if (!state || Date.now() - (state.seen || state.at) >= 300000 || Date.now() - (+get('yagobi.arrange') || 0) >= 300000) {
      if (editor) { editor.destroy(); editor = null; fit(); }
      return;
    }
    if (!Y.mods.ovmenu) {
      if (!requested && Y.loadMod) {
        requested = true;
        Y.loadMod('ovmenu', function () { requested = false; if (Y.mods.ovmenu) syncMenu(); }, function () { requested = false; });
      }
      return;
    }
    if (!editor) editor = Y.mods.ovmenu.open(root, { fit, dim, clamp, spot, POS, SIZE, SEE });
    editor.update(state);
    fit();
  }
  function get(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function saved() { try { const v = JSON.parse(get(POS) || 'null'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }
  function own(k) { return spot(k) !== DEF[k]; }   // put there by hand
  function spot(k) {
    const p = saved()[k], d = DEF[k];
    return Array.isArray(p) && p[0] >= 0 && p[0] <= 1 && p[1] >= 0 && p[1] <= 1 ? [+p[0], +p[1], d[2]] : d;
  }

  function sizes() { try { const v = JSON.parse(get(SIZE) || 'null'); return v && typeof v === 'object' ? v : {}; } catch (e) { return {}; } }
  function clampZ(z) { return Math.round(Math.max(ZMIN, Math.min(ZMAX, z)) * 100) / 100; }
  // [seen width, scale] inside the limits: never laid out narrower than the cards can take, never wider than the page
  function clamp(k, w, z) {
    const top = Math.max(LIM[k][0] * ZMIN, Math.min(LIM[k][1], window.innerWidth * 0.96));
    z = clampZ(Math.min(z, top / LIM[k][0]));
    return [Math.round(Math.max(LIM[k][0] * z, Math.min(top, w))), z];
  }
  // the size in use: the one being pulled, else the saved one, else null (= the piece's own first size)
  function dim(k) {
    if (drag && drag.k === k && drag.sz) return drag.sz;
    const v = sizes()[k];
    return Array.isArray(v) && v[0] > 0 && v[1] > 0 ? clamp(k, +v[0], +v[1]) : null;
  }
  function dress() {
    Object.keys(IDS).forEach(function (k) {
      const el = document.getElementById(IDS[k]); if (!el) return;
      const d = dim(k), key = d ? d.join('x') : '';
      if (el.getAttribute('data-sz') === key) return;
      el.setAttribute('data-sz', key);
      if (!d) { el.style.width = el.style.minWidth = el.style.maxWidth = el.style.transform = ''; return; }
      const w = Math.round(d[0] / d[1]) + 'px';
      el.style.width = w; el.style.minWidth = w; el.style.maxWidth = w;
      el.style.transform = d[1] === 1 ? '' : 'scale(' + d[1] + ')';
    });
  }
  // which pull a press at (x, y) starts on the outline r: 'w' right edge, 'h' bottom edge, 'wh' corner, '' = move
  function grip(r, x, y) {
    const e = Math.min(EDGE, r.width / 4, r.height / 3), nr = x >= r.right - e, nb = y >= r.bottom - e;
    return nr && nb ? 'wh' : nr ? 'w' : nb ? 'h' : '';
  }

  let dbg = '';
  function build() {
    if (root) return;
    // st-font-v1 (jacob PC 12-22: the pieces came out in the Windows fallback font): the stage brings its own font file
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fit(); });
    const st = document.createElement('style');
    st.textContent = (Y.tint || String)([
      'html.ovstage,html.ovstage body{margin:0;width:100%;height:100%;overflow:hidden;background:#0d121c!important}',
      'html.ovstage body>*:not(#stRoot){display:none!important}',
      'html.overlay.ovstage body>#stRoot{display:block!important}',
      '#stRoot{position:fixed;inset:0;font-family:YgLatin,Pretendard,"Malgun Gothic",sans-serif;user-select:none}',
      '#stRoot .stp{position:absolute;max-width:96vw;transform-origin:0 0}',
      // st-resize-v1: the corner mark and the two edge marks show only while Alt is held (drawn inside the outline, so FM keeps every other click)
      '#stRoot.alt .stp::after{content:"";position:absolute;right:3px;bottom:3px;width:11px;height:11px;border-right:3px solid #f6b73c;border-bottom:3px solid #f6b73c;border-radius:0 0 4px 0;pointer-events:none}',
      '#stRoot.alt .stp::before{content:"";position:absolute;z-index:1;right:2px;top:50%;width:3px;height:22px;margin-top:-11px;border-radius:2px;background:#f6b73c;pointer-events:none}',
      '#stRoot .stz{position:fixed;z-index:5;padding:2px 8px;border-radius:9px;background:#f6b73c;color:#14100a;font-size:11.5px;font-weight:800;line-height:16px;pointer-events:none;white-space:nowrap}',
      '#stBoard{width:600px}#ovScorer{width:max-content;min-width:300px;max-width:min(700px,96vw)}#stRoot #ovCapS{width:600px;max-width:92vw}#stRoot #ovCapS .cs{width:100%}',   // the scorer card sets its own width (html.ovstage … .fjg), up to 700px
      '#stRoot #ovBoard{margin:0}#ovScorer .cx{margin:0}',
      '#stRoot.alt .stp{cursor:move;outline:2px dashed #f6b73c;outline-offset:-2px}',
      // The window cannot show FM through a blur, so the glass looks get a solid base (the board keeps its colours).
      '#stRoot .cb,#stRoot .cc{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}',
      '#stRoot #ovBoard.w2 .cb,#stRoot #ovBoard.w2 .cc{background:#262d3a}',
      // 비서 alone = '네온 라인 알약' (jacob picked 3 of the four polished looks, 12-22 14:00 KST): a dark pill whose 2px rim runs
      // from gold into the team colour (--c1 of the card on show), a small gold-ringed photo, a tiny gradient label, the line (2 rows at most).
      '#ovCapS{color:#f4f6f9;word-break:keep-all}',
      '#ovCapS .cs{--c1:#1d4ed8;display:flex;align-items:flex-end;box-sizing:border-box}',
      '#ovCapS .co-av{box-sizing:border-box;display:grid;place-items:center;width:100%!important;height:100%!important;border:0!important;border-radius:0!important;background-color:#7a2a9a;background-size:cover;background-position:center top;box-shadow:none!important;font-size:22px;font-weight:900;cursor:default}',
      '#ovCapS .bd{min-width:0;padding:0}',
      '#ovCapS .k{font-size:10.5px;font-weight:900;letter-spacing:1.4px;line-height:14px;color:#ff7fae}',
      // cap-up-v1: label row (kind tag, page dots), gold names / blue figures, the named player's face or a % ring, the time line
      '#ovCapS .cs{position:relative}#ovCapS .k{display:flex;align-items:center;gap:7px;background:none;-webkit-text-fill-color:currentColor}',
      '#ovCapS .k>span{font-size:12px;letter-spacing:.2px;color:#ff7fae}',
      '#ovCapS .k em{font-style:normal;letter-spacing:0;font-size:11.5px;line-height:15px;border-radius:2px;padding:0 7px;background:#f6b73c;color:#14100a;-webkit-text-fill-color:#14100a}#ovCapS .k em.b{background:#59a6ff}#ovCapS .k em.g{background:#3ddc84}#ovCapS .k em.r{background:#ff5a5f;color:#fff;-webkit-text-fill-color:#fff}',
      '#ovCapS .pd{display:inline-flex;gap:3px}#ovCapS .pd i{width:5px;height:5px;border-radius:50%;background:rgba(255,255,255,.28)}#ovCapS .pd i.on{background:#ff4a86}',
      '#ovCapS .hc{display:flex;gap:6px;margin-top:3px}#ovCapS .hc span{display:inline-flex;align-items:baseline;gap:5px;padding:1px 9px;border-radius:9px;background:rgba(255,255,255,.1);font-size:12px;line-height:18px}#ovCapS .hc i{font-style:normal;font-size:10.5px;color:#aab3c2}#ovCapS .hc b{color:#fff;font-weight:800}#ovCapS .hc u{text-decoration:none;color:#7d8796}',
      '#ovCapS .t b{color:#ffd778;font-weight:800}#ovCapS .t em{font-style:normal;color:#8fd0ff;font-weight:800}',
      '#ovCapS .pf{position:relative;flex:none;width:38px;height:38px;border-radius:50%;border:2px solid rgba(255,255,255,.35);background:#2a3140;display:grid;place-items:center}#ovCapS .pf s{text-decoration:none;font-weight:900;font-size:14px}#ovCapS .pf s svg{position:absolute;inset:0;width:100%;height:100%;border-radius:50%}#ovCapS .pf i{position:absolute;inset:0;border-radius:50%;background:center/cover no-repeat}',
      '#ovCapS .pf u{position:absolute;right:-8px;bottom:-4px;text-decoration:none;background:#ff5a5f;color:#fff;font-size:9.5px;font-weight:900;line-height:13px;border-radius:7px;padding:0 4px}',
      '#ovCapS .rg{flex:none;width:42px;height:42px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(#ff8a5f calc(var(--v)*1%),rgba(255,255,255,.13) 0)}#ovCapS .rg i{width:32px;height:32px;border-radius:50%;background:#0d1118;display:grid;place-items:center;font-style:normal;font-size:11px;font-weight:900;color:#ffb199}',
      '#ovCapS .urgent .k>span{background:none;-webkit-text-fill-color:#ff8a8d;color:#ff8a8d}',
      '#ovCapS .t{font-size:16px;font-weight:600;line-height:1.36;letter-spacing:-.2px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
      
      '#ovCapS .urgent .co-av{border-color:#ff5a5f!important}#ovCapS .urgent .k{background:none;-webkit-text-fill-color:#ff8a8d;color:#ff8a8d}',
      // a new line: the photo settles and the words rise (inside the pill; the pill itself appears at once)
      // cap-more-v1: 할 일 tag, ✓ on a result line, the last lines under the pill while Alt is held
      '#ovCapS .cw{display:flex;flex-direction:column}#ovCapS .bd{flex:1 1 auto}',
      '#ovCapS .ok{color:#3ddc84;font-weight:900}',
      '#ovCapS .hs{display:none;width:0;min-width:calc(100% - 64px);box-sizing:border-box;margin:4px 32px 0;padding:5px 12px;border-radius:12px;background:#10141d;border:1px solid rgba(255,255,255,.14);font-size:11.5px;line-height:17px;color:#aeb7c6}#ovCapS .hs div{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}#ovCapS .hs b{color:#ffd778;font-weight:800}',
      '#stRoot.alt #ovCapS .hs{display:block}',
      // cap-box-d-v1 (jacob 12-23 13:13 KST picked 'D 얼굴 크게 말풍선'): the 비서's photo stands tall at the left (.ph, 14px above
      // the box), the words sit in a dark box with a pink top line (.pn), and one small picture at the right says the same thing
      // as a figure (.sd: face + condition bar or figures, a % ring, the half-time figures as bars). 지금 할 일 fills the box pink.
      '#ovCapS .ph{flex:none;width:74px;height:96px;overflow:hidden;background:linear-gradient(160deg,#ff3d9a,#8a2be2)}',
      '#ovCapS .pn{position:relative;flex:1 1 auto;min-width:0;display:flex;align-items:center;gap:14px;box-sizing:border-box;height:82px;padding:8px 12px 9px 14px;background:#1d0f33;border-top:2px solid #ff4fa3;overflow:hidden}',
      '#ovCapS .pn .bd{flex:1 1 auto}#ovCapS .k em{background:rgba(255,255,255,.11);color:#d9d3ee;-webkit-text-fill-color:#d9d3ee;font-weight:700}#ovCapS .k em.b,#ovCapS .k em.g,#ovCapS .k em.r{background:rgba(255,255,255,.11);color:#d9d3ee;-webkit-text-fill-color:#d9d3ee}',
      '#ovCapS .t{font-size:17px;font-weight:700}',
      '#ovCapS .sd{flex:none;display:flex;align-items:center;gap:10px}#ovCapS .sd .pf{width:44px;height:44px;border-color:#ff4fa3}',
      '#ovCapS .sv{text-align:center}#ovCapS .sv b{display:block;font-size:18px;font-weight:800;line-height:19px;color:#fff}#ovCapS .sv span{font-size:12px;line-height:15px;color:#c9c3dd}',
      '#ovCapS .cbar b{display:block;font-size:15px;font-weight:800;line-height:18px;color:#ffb02e}#ovCapS .cbar u{display:block;width:44px;height:4px;background:rgba(255,255,255,.15)}#ovCapS .cbar i{display:block;height:4px;background:#ffb02e}',
      '#ovCapS .cvb{display:grid;gap:3px}#ovCapS .cvb div{display:grid;grid-template-columns:34px 38px 54px 38px;align-items:center;column-gap:5px;font-size:13px;font-weight:800;line-height:16px}#ovCapS .cvb span{font-size:12px;font-weight:500;color:#c9c3dd}#ovCapS .cvb b{text-align:right;color:#fff}#ovCapS .cvb b+u+b{text-align:left;color:#b9a5ff}#ovCapS .cvb u{display:block;height:4px;background:#8f6bff}#ovCapS .cvb i{display:block;height:4px;background:#ff4fa3}',
      '#ovCapS .rg{background:conic-gradient(#ff4fa3 calc(var(--v)*1%),rgba(255,255,255,.13) 0)}#ovCapS .rg i{background:#1d0f33;color:#fff}',
      '#ovCapS .k{font-size:12.5px;line-height:17px}#ovCapS .k>span{font-size:12.5px}#ovCapS .k em{font-size:12.5px;line-height:17px}#ovCapS .k em.do{background:#ff4fa3;color:#1d0f33;-webkit-text-fill-color:#1d0f33;font-weight:800}#ovCapS .ar{width:0;height:0;border:5px solid transparent;border-left:7px solid #fff;border-right:0}#ovCapS .rg i{line-height:1;align-content:center}#ovCapS .rg small{display:block;font-size:11px;font-weight:500;color:#c9c3dd}',
      '#ovCapS .urgent .pn{background:linear-gradient(90deg,#e0267f,#a01e9a);border-top-color:#fff}#ovCapS .urgent .k>span,#ovCapS .urgent .k{color:#fff;-webkit-text-fill-color:#fff}',
      '#ovCapS .hs{min-width:0;width:auto;margin:4px 0 0 74px;border-radius:2px}',
      // cap-base-v1: the box is a fixed base (600 x 82, photo 96); only the words and the picture fade in. The resting box says so quietly.
      '@keyframes stCapFd{from{opacity:0}to{opacity:1}}#ovCapS .pn{animation:none}#ovCapS .co-av{animation:none}#ovCapS .bd,#ovCapS .sd{animation:stCapFd .22s ease-out}#ovCapS .k{white-space:nowrap;overflow:hidden}',
      '#ovCapS .idle .bd{animation:none}#ovCapS .idle .t{font-size:14px;font-weight:500;color:#9d93b8}',
      // cap-round-v1 (jacob 12-23 "디자인도 넘 투박해" → picked B "둥근 얼굴 + 얇은 판", "사진은 더 키워줘"): a round 92 face that stands
      // out of a 68 plate. The plate keeps one size; only the words and the picture on the right change.
      '#ovCapS .cs{align-items:center;height:92px;margin-top:-10px}',   // the box is 10 taller than the one it replaces; it grows upwards, so the place jacob chose keeps its gap to FM's bar below
      '#ovCapS .ph{position:relative;z-index:1;width:92px;height:92px;box-sizing:border-box;padding:3px;border-radius:50%;margin-right:-46px;background:linear-gradient(135deg,#ff3d9a,#8a2be2)}#ovCapS .ph .co-av{border-radius:50%!important}',
      '#ovCapS .pn{height:68px;padding:5px 14px 5px 60px;border-top:0;border-bottom:2px solid #ff4fa3;border-radius:0 8px 8px 0;background:linear-gradient(90deg,#160824,#241038)}',
      '#ovCapS .t{font-size:16px;line-height:1.32}#ovCapS .sd .pf{width:40px;height:40px}#ovCapS .cvb div{line-height:15px}',
      '#ovCapS .urgent .pn{border-bottom-color:#fff}#ovCapS .hs{margin-left:46px}',
      // voice-bare-v2 (jacob 12-24 12:21 KST): no picture of the 비서 = the plate alone, where it stood beside the face, over the whole width
      '#ovCapS .bare{height:68px;margin-top:2px}#ovCapS .bare .pn{padding-left:16px;border-radius:8px}#ovCapS .bare+.hs{margin-left:0}',
      '#stRoot .dots,#stRoot .pd{cursor:pointer}',
      '@media (prefers-reduced-motion:reduce){#ovCapS .bd,#ovCapS .sd{animation:none}}'
    ].join(''));
    document.head.appendChild(st);
    document.documentElement.classList.add('ovstage');
    root = document.createElement('div'); root.id = 'stRoot';
    // st-root-v1 (PC 12-22 'stage 0 box · hide' every time): the overlay page's own sheet hides every body child but #ovRoot
    // (html.overlay body > :not(#ovRoot){display:none!important}), so the stage root was never laid out and no piece had a size.
    root.style.setProperty('display', 'block', 'important');
    root.innerHTML = '<div class="stp" id="stBoard" data-p="board"><div id="stHost"></div></div><div class="stp" id="ovCapS" data-p="cap"></div><div class="stp" id="ovScorer" data-p="scorer"></div>';
    document.body.appendChild(root);
    root.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('resize', fit);
    window.addEventListener('storage', function (e) { if (e.key === POS || e.key === SIZE || e.key === 'yagobi.stage.want' || e.key === 'yagobi.stage.dodge' || e.key === SEE) fit(); });
    // st-wear-v1 (jacob 12-22 15:25 KST "웹 창에 다시 입히기"): coin-shop looks bought for the old web windows dress these pieces again.
    // mod-stwear.js (the coin shop's single looks) is fetched only while one of them is worn; nothing loads for everyone else.
    let worn = null;
    const wear = function () {
      let v = ''; try { v = localStorage.getItem('yagobi.ovparts') || ''; const f = localStorage.getItem('yagobi.coframe'); if (f && f !== 'base') v += ' frame-' + f; } catch (e) { }
      if (v === worn) return; worn = v;
      if (Y.mods.stwear) Y.mods.stwear.apply(root, v);
      else if (/(^| )(cap|ovfjc|ovgoal|frame)-/.test(v) && Y.loadMod) Y.loadMod('stwear', function () { try { Y.mods.stwear.apply(root, worn); fit(); } catch (e) { } });
    };
    wear(); window.addEventListener('storage', function (e) { if (e.key === 'yagobi.ovparts' || e.key === 'yagobi.coframe') { wear(); fit(); } });
    // Alt held anywhere over FM: the host tells the page, the pieces show a dashed frame and take the mouse.
    // dodge-v1: Yagobi.exe names the fan chat window's place in shares of FM's picture ('' = not shown)
    window.__ovChat = function (t) {
      const v = String(t || '').split(',').map(Number); chat = v.length === 4 && v.every(isFinite) && v[2] > 0 && v[3] > 0 ? v : null; fit();
    };
    window.__ovAlt = function (on) { key = !!on; frames(); };
    window.addEventListener('storage', function (e) {
      if (e.key === 'yagobi.arrange' || e.key === null) frames();
      if (e.key === WEB || e.key === 'yagobi.arrange' || e.key === null) syncMenu();
      else if (editor) editor.storage(e.key);
    });
    frames(); syncMenu();
  }

  function size(el, k) {
    // The board's own box is the piece (its wrapper keeps a fixed width so the cards never jump sideways).
    const t = k === 'board' ? el.querySelector('#ovBoard') : el.firstElementChild;
    if (!t) return null;
    const r = t.getBoundingClientRect();
    // st-size-v1: on the 10 px starting window a piece is squeezed to almost nothing; it still counts, so the window gets asked for
    return (r.width >= 8 && r.height >= 8) || window.innerWidth < 200 || window.innerHeight < 120 ? r : null;
  }

  // dodge-v1 (jacob 12-24 09:25 KST picked A "옆 빈자리로 비키기"): a piece that would lie on another one, on the fan chat window or on the
  // GOAL scene stands in the nearest free spot instead and goes back once its own place has been free for a moment. The saved place is
  // never changed; while Alt is held every piece shows its own place. yagobi.stage.dodge = 'off' switches it off.
  const ORDER = ['board', 'scorer', 'cap'], GAP = 8, HOME = 1200;
  // FM's own things (shares of its picture) a spot we pick must not cover: scoreboard, top buttons, player bar. The user's own place may.
  const FMUI = [[0, 0, 0.177, 0.055], [0.655, 0, 1, 0.055], [0.1, 0.815, 0.9, 1]], FMBREAK = [[0, 0, 1, 0.055], [0.1, 0.815, 0.9, 1]];
  let chat = null, goalSc = '', goalTo = 0;
  const away = {};   // piece → { x, y, free: since when its own place is free }
  function dodges() { return get('yagobi.stage.dodge') !== 'off'; }
  function hit(a, b) { return a[0] < b[2] - 2 && b[0] < a[2] - 2 && a[1] < b[3] - 2 && b[1] < a[3] - 2; }
  // the GOAL scene in the middle of FM's picture (InFmGoalLab: 897 of 1920 wide; shop scenes 266 of 1080 high), at the user's size; 'moved' = somewhere we do not know
  function goalBox(W, H, now) {
    const g = get('yagobi.stage.goal'); if (now >= goalTo || g === 'moved') return null;
    const k = Math.max(0.5, Math.min(2, (+g || 100) / 100)), w = 0.25 * k * W, h = 0.13 * k * H;
    return [W / 2 - w, H / 2 - h, W / 2 + w, H / 2 + h];
  }
  // nearest free spot for a w × h box that wants to stand at (x, y); null = none. Only the edges of the things in the way are tried.
  function freeSpot(x, y, w, h, taken, ui, W, H) {
    const xs = [x], ys = [y], no = taken.concat(ui); let best = null, far = Infinity;
    no.forEach(function (b) { xs.push(b[2] + GAP, b[0] - w - GAP); ys.push(b[3] + GAP, b[1] - h - GAP); });
    xs.forEach(function (cx) {
      if (cx < 0 || cx + w > W) return;
      ys.forEach(function (cy) {
        if (cy < 0 || cy + h > H) return;
        const d = Math.hypot(cx - x, cy - y);
        if (d < far && !no.some(function (b) { return hit([cx, cy, cx + w, cy + h], b); })) { far = d; best = [cx, cy]; }
      });
    });
    return best;
  }
  function dodge(k, x, y, w, h, taken, ui, W, H, now) {
    const on = function (cx, cy) { return taken.some(function (b) { return hit([cx, cy, cx + w, cy + h], b); }); };
    const a = away[k], home = !on(x, y);
    if (home && !a) return [x, y];
    if (home) { a.free = a.free || now; if (now - a.free >= HOME) { delete away[k]; return [x, y]; } } else if (a) a.free = 0;
    // stay where it already stepped to while that spot is free, so it moves once, not every time something small changes
    if (a && a.x + w <= W && a.y + h <= H && !on(a.x, a.y)) return [a.x, a.y];
    if (home) { delete away[k]; return [x, y]; }
    const s = freeSpot(x, y, w, h, taken, ui, W, H);
    if (!s) { delete away[k]; return [x, y]; }
    away[k] = { x: s[0], y: s[1], free: 0 };
    return s;
  }

  function place() {
    const W = window.innerWidth, H = window.innerHeight, now = Date.now();
    const ht = /\|ht$/.test(get('yagobi.stage.want'));
    const go = dodges() && !alt && !drag && W >= 200 && H >= 120, taken = [];
    if (go) { const g = goalBox(W, H, now); if (g) taken.push(g); if (chat) taken.push([chat[0] * W, chat[1] * H, (chat[0] + chat[2]) * W, (chat[1] + chat[3]) * H]); }
    ORDER.forEach(function (k) {
      const el = document.getElementById(IDS[k]); if (!el) return;
      const d = dim(k), z = d ? d[1] : 1, p = drag && drag.k === k ? drag.at : spot(k), w = el.offsetWidth * z, h = el.offsetHeight * z;
      let x = p[0] * W - (p[2] === 'c' ? w / 2 : 0), y = p[1] * H;
      // st-ht-v1 (jacob PC 12-22, half-time): FM's half-time and full-time screens put its own scoreboard and the 팀에게 말하기
      // button in the top bar, so a piece that sits up there drops to just under that bar for as long as that screen is up.
      // free-place-v1 (jacob 12-24 14:09 KST "어디든 놓을수있게"): one put up there by hand stays; skins have that bar elsewhere
      if (ht && !own(k) && !(drag && drag.k === k) && y < 0.058 * H) y = 0.058 * H;
      x = Math.max(0, Math.min(Math.max(0, W - w), x)); y = Math.max(0, Math.min(Math.max(0, H - h), y));
      if (go && w >= 8 && h >= 8 && size(el, k)) { const s = dodge(k, x, y, w, h, taken, (ht ? FMBREAK : FMUI).map(function (b) { return [b[0] * W, b[1] * H, b[2] * W, b[3] * H]; }), W, H, now); x = s[0]; y = s[1]; taken.push([x, y, x + w, y + h]); }
      else if (!alt) delete away[k];
      el.style.left = Math.round(x) + 'px'; el.style.top = Math.round(y) + 'px';
      // st-inside-v1 (jacob PC 12-22: the board's top line was cut by the top of the screen): whatever made the piece's real box
      // start above or left of the window, it is pushed back in
      try { const rr = el.getBoundingClientRect(); if (rr.height > 0 && rr.top < 0) el.style.top = Math.round(y - rr.top) + 'px'; if (rr.width > 0 && rr.left < 0) el.style.left = Math.round(x - rr.left) + 'px'; } catch (e) { }
    });
  }

  // arrange-v1: the frames stand without Alt while '배치 바꾸기' is on (yagobi.arrange = when it was pressed; five minutes at most)
  function frames() {
    const on = key || Date.now() - (+get('yagobi.arrange') || 0) < 300000;
    if (on === alt) return;
    alt = on; root.classList.toggle('alt', alt); if (!alt) up(); fit();
  }
  function fit() {
    if (!root || !send) return;
    if (!editor) { dress(); place(); }
    const boxes = [], hots = []; let board = false;
    if (editor) editor.draw(boxes, hots);
    else Object.keys(IDS).forEach(function (k) {
      const el = document.getElementById(IDS[k]), r = el && size(el, k); if (!r) return;
      if (k === 'board') board = true;
      const x = Math.max(0, Math.floor(r.left)), y = Math.max(0, Math.floor(r.top)), w = Math.ceil(r.width), h = Math.ceil(r.height);
      const dz = dim(k), z = dz ? dz[1] : 1;
      // st-corner-v1 (jacob PC 12-22 "코너쪽에 검정색으로 이상하게 나와"): the outline follows the corners of the card that is drawn, whatever
      // look it wears. A fixed corner let the dark page behind the card show.
      const first = el.querySelector('.cs,.fjl,.fjg,.cb') || el.firstElementChild, own = first ? parseFloat(getComputedStyle(first).borderTopLeftRadius) : NaN;
      let round = k === 'cap' ? Math.min((own >= 0 ? own : 8) * z, h / 2) : Math.min((own >= 0 ? own : 14) * z, h / 2);
      // cap-box-d-v1: the caption is a tall photo beside a lower box; each gets its own outline (plus the Alt history), so the
      // dark page never shows in the step above the box
      // cap-wear-v3: under a worn look (coin shop) the whole box is one plate, picture included; without a picture there is the plate alone (voice-bare-v2)
      const worn = k === 'cap' && !!(el.getAttribute('data-ovt') || root.getAttribute('data-cap'));
      const parts = k === 'cap' ? Array.prototype.slice.call(el.querySelectorAll(worn ? '.cs,.hs' : '.ph,.pn,.hs')).map(function (n) { return n.getBoundingClientRect(); }).filter(function (q) { return q.width >= 8 && q.height >= 8; }) : [];
      // cap-round-v1: the face is a circle ('c' in the window outline), the plate starts under its middle; this replaces the slanted photo (cap-slant-v1)
      if (parts.length) parts.forEach(function (q, n) {
        const qx = Math.max(0, Math.floor(q.left)), qy = Math.max(0, Math.floor(q.top)), qw = Math.ceil(q.width), qh = Math.ceil(q.height), face = !worn && n === 0 && !!el.querySelector('.ph');
        boxes.push(face ? ['c', qx, qy, qw, qh].join(',') : ['r', qx, qy, qw, qh, Math.round(worn && n === 0 ? round : 8 * z)].join(','));
      });
      else boxes.push(['r', x, y, w, h, Math.round(round)].join(','));
      if (alt) hots.push([x, y, w, h].join(':'));
      // dot-back-v1: the turn dots and the page dots take a press (8 px around them); everything else stays FM's
      else Array.prototype.forEach.call(el.querySelectorAll('.dots,.pd'), function (g) { const q = g.getBoundingClientRect(); if (q.width >= 8 && q.height >= 2 && hots.length < 8) hots.push([Math.max(0, Math.floor(q.left) - 8), Math.max(0, Math.floor(q.top) - 8), Math.ceil(q.width) + 16, Math.ceil(q.height) + 16].join(':')); });
    });
    // st-size-v1 (PC 12-22 'stage 1 box · hide'): the window is only sized to FM's picture once it is asked to show, so a page still
    // at its small starting size must ask too. It names no outline until the page is big enough (no outline = nothing visible);
    // the resize that follows runs fit() again and names the boxes in their real places.
    const small = window.innerWidth < 200 || window.innerHeight < 120;
    if (!boxes.length) {
      if (vis !== 'hide') { vis = 'hide'; shape = ''; send('ov:hide'); }
    } else {
      const sh = small ? '' : 'ov:shape:' + boxes.join(';');
      if (sh && sh !== shape) { shape = sh; send(sh); }
      // see-v1: the pieces share this one window, so they share how much of it is seen; whole while they are being moved
      const to = alt ? 100 : Math.max(40, Math.min(100, +get(SEE) || 100));
      if (vis !== 'show' || op !== to) send('ov:op:' + (op = to));
      if (vis !== 'show') { vis = 'show'; send('ov:show:800x600'); }
      if (board && !small) Y.mods.chatboard?.decisionVisible?.();
    }
    const hm = 'ov:hot:' + hots.join(';'); if (hm !== hot) { hot = hm; send(hm); }
    // st-seen-v1 · st-diag-v1: one line for Yagobi.log (the main window passes it on). It starts with 'N box · show|hide' (web-host-v2
    // reads that), then everything needed to tell a page fault from a window fault: hidden flag, page size, live match, board module,
    // the lease verdict, where the board is set to go, and the outline last sent to the window.
    try {
      const B = Y.mods.chatboard, dg = boxes.length + ' box · ' + vis + (document.hidden ? ' · hidden' : '') + ' | page ' + window.innerWidth + 'x' + window.innerHeight +
        ' dpr ' + (window.devicePixelRatio || 1) + ' | ' + (mid ? 'live' : 'no live match') + ' | ' + (B ? B.why() : loading ? 'board loading' : 'board not loaded') +
        ' | where ' + (get('yagobi.stage.where') || 'top') + (Object.keys(away).length ? ' | aside ' + Object.keys(away).join(',') : '') + ' | ' + (boxes.length ? boxes.join(';').slice(0, 90) : 'no outline');
      if (dg !== dbg) { dbg = dg; localStorage.setItem('yagobi.stage.dbg', dg); }
    } catch (e) { }
  }

  function down(e) {
    const el = alt && e.target.closest && e.target.closest('.stp'); if (!el) return;
    const k = el.getAttribute('data-p'), r = el.getBoundingClientRect(), p = spot(k), o = size(el, k) || r, g = grip(o, e.clientX, e.clientY);
    drag = { k: k, dx: e.clientX - r.left, dy: e.clientY - r.top, at: p };
    if (g) {
      // a pull starts from the size on screen now; the left edge (or the centre, for a centred piece) stays where it is
      const d = dim(k) || [Math.round(r.width), 1];
      drag.g = g; drag.x0 = e.clientX; drag.y0 = e.clientY; drag.w0 = d[0]; drag.z0 = d[1]; drag.h0 = Math.max(8, o.height); drag.sz = d;
      if (p[2] !== 'c') drag.at = [Math.max(0, Math.min(1, r.left / window.innerWidth)), p[1], p[2]];
    }
    e.preventDefault();
  }
  function tip(el) {
    let t = root.querySelector('.stz');
    if (!drag || !drag.g) { if (t) t.remove(); return; }
    if (!t) { t = document.createElement('div'); t.className = 'stz'; root.appendChild(t); }
    const r = el.getBoundingClientRect();
    t.textContent = '가로 ' + Math.round(r.width) + ' · 세로 ' + Math.round(r.height);
    // inside the outline: the window shows nothing outside the boxes it was told
    t.style.left = Math.round(r.left + 6) + 'px'; t.style.top = Math.round(r.top + 4) + 'px';
  }
  function move(e) {
    if (!drag) {
      // the pointer shape tells which pull a press would start
      const el = alt && e.target.closest && e.target.closest('.stp');
      if (el) { const o = size(el, el.getAttribute('data-p')), g = o ? grip(o, e.clientX, e.clientY) : ''; el.style.cursor = g === 'wh' ? 'nwse-resize' : g === 'w' ? 'ew-resize' : g === 'h' ? 'ns-resize' : ''; }
      return;
    }
    const el = document.getElementById(IDS[drag.k]), W = window.innerWidth, H = window.innerHeight;
    if (drag.g) {
      const mx = (e.clientX - drag.x0) * (DEF[drag.k][2] === 'c' ? 2 : 1), my = e.clientY - drag.y0;
      let w = drag.w0, z = drag.z0;
      if (drag.g === 'w') w = drag.w0 + mx;
      else {
        // height (and the corner) work through the scale; the corner keeps the shape, the bottom edge keeps the width seen
        const f = drag.g === 'h' ? (drag.h0 + my) / drag.h0 : Math.max((drag.w0 + mx) / drag.w0, (drag.h0 + my) / drag.h0);
        z = clampZ(drag.z0 * f);
        if (drag.g === 'wh') w = drag.w0 * z / drag.z0;
      }
      drag.sz = clamp(drag.k, w, z); fit(); tip(el); return;
    }
    const w = el.getBoundingClientRect().width;
    const left = e.clientX - drag.dx, top = e.clientY - drag.dy;
    drag.at = [Math.max(0, Math.min(1, (left + (DEF[drag.k][2] === 'c' ? w / 2 : 0)) / W)), Math.max(0, Math.min(1, top / H)), DEF[drag.k][2]];
    fit();
  }
  function up() {
    if (!drag) return;
    const all = saved(); all[drag.k] = [+drag.at[0].toFixed(4), +drag.at[1].toFixed(4)];
    try {
      if (drag.g) {
        if (drag.sz[0] !== drag.w0 || drag.sz[1] !== drag.z0) { const sz = sizes(); sz[drag.k] = drag.sz; localStorage.setItem(SIZE, JSON.stringify(sz)); }
        if (DEF[drag.k][2] !== 'c') localStorage.setItem(POS, JSON.stringify(all));
      } else localStorage.setItem(POS, JSON.stringify(all));
    } catch (e) { }
    drag = null; tip(); fit();
  }

  function tick(d, post) {
    send = post; build(); if (alt) frames();
    const m = d && d.liveMatch && d.liveMatch.match, live = !!(m && m.live && !m.done);
    mid = live ? [m.date || '', m.home || '', m.away || ''].join('|') : '';
    const now = Date.now();
    // dodge-v1: a new goal puts FM's GOAL scene in the middle for its set time ('|g' = that scene is switched on)
    const sc = live ? mid + '|' + (+m.hs || 0) + ':' + (+m.as || 0) : '';
    if (sc !== goalSc) {
      const was = goalSc.split(/[|:]/).slice(-2), is = sc.split(/[|:]/).slice(-2);
      if (live && goalSc.indexOf(mid + '|') === 0 && +is[0] + +is[1] > +was[0] + +was[1] && /\|g/.test(get('yagobi.stage.want'))) {
        let t = 0; try { t = +(JSON.parse(get('yagobi.ovtime') || '{}') || {}).goal; } catch (e) { }
        goalTo = now + (t >= 3 && t <= 20 ? t : 7) * 1000 + 1500;
      } else if (!live) goalTo = 0;
      goalSc = sc;
    }
    // The heartbeat tells the chat window that this window draws the board (see mod-chatboard.js stageUp).
    if (now - beat > 2000) { beat = now; try { localStorage.setItem(ALIVE, String(now)); } catch (e) { } }
    if (editor) { if (!alt) syncMenu(); if (editor) { fit(); return; } }
    const B = Y.mods.chatboard;
    if (B) B.sync(document.getElementById('stHost'), mid);
    else if (live && !loading && Y.loadMod) { loading = true; Y.loadMod('chatboard', function () { loading = false; tick(d, post); }, function () { loading = false; }); }
    fit();
  }

  Y.mods.ovstage = { tick: tick, fit: function () { if (!queued) { queued = 1; setTimeout(function () { queued = 0; fit(); }, 0); } },   /* st-seen-v1: not requestAnimationFrame, which never runs while the page counts as hidden */     reset: function () { vis = ''; op = 0; shape = ''; hot = ''; } };
})(window.YG);
