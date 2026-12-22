// ov-stage-v1 (jacob 12-22 13:35–13:46 KST "다 따로보고싶은데" · "정보판은 화면 상단" · "골 선수카드는 스코어보드밑" · "비서 안붙이고 따로"):
// the stage window (?overlay=1&st=1). ONE extra web window lies over FM's whole picture; Yagobi.exe cuts it down to the
// boxes this page names (ov:shape), so only the pieces show and every other click goes to FM. Pieces: the 정보판 at the
// top, the 비서 line alone, the 득점 카드 under FM's scoreboard. mod-chatboard.js draws them; this file places them,
// reports their outlines, and lets the user drag each one while Alt is held (yagobi.stage.pos).
(function (Y) {
  'use strict';
  if (!Y || !Y.mods || Y.mods.ovstage) return;
  const POS = 'yagobi.stage.pos', ALIVE = 'yagobi.stage.at';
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

  let dbg = '';
  function build() {
    if (root) return;
    // st-font-v1 (jacob PC 12-22: the pieces came out in the Windows fallback font): the stage brings its own font file
    const ft = document.createElement('link'); ft.rel = 'stylesheet'; ft.href = 'v6-stagefont.css'; document.head.appendChild(ft);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fit(); });
    const st = document.createElement('style');
    st.textContent = [
      'html.ovstage,html.ovstage body{margin:0;width:100%;height:100%;overflow:hidden;background:#0d121c!important}',
      'html.ovstage body>*:not(#stRoot){display:none!important}',
      'html.overlay.ovstage body>#stRoot{display:block!important}',
      '#stRoot{position:fixed;inset:0;font-family:Pretendard,"Malgun Gothic",sans-serif;user-select:none}',
      '#stRoot .stp{position:absolute;max-width:96vw}',
      '#stBoard{width:600px}#ovScorer{width:max-content;min-width:300px;max-width:min(700px,96vw)}#stRoot #ovCapS{max-width:min(640px,92vw)}',   // the scorer card sets its own width (html.ovstage … .fjg), up to 700px
      '#stRoot #ovBoard{margin:0}#ovScorer .cx{margin:0}',
      '#stRoot.alt .stp{cursor:move;outline:2px dashed #f6b73c;outline-offset:-2px}',
      // The window cannot show FM through a blur, so the glass looks get a solid base (the board keeps its colours).
      '#stRoot .cb,#stRoot .cc{backdrop-filter:none!important;-webkit-backdrop-filter:none!important}',
      '#stRoot #ovBoard.w2 .cb,#stRoot #ovBoard.w2 .cc{background:#262d3a}',
      // 비서 alone = '네온 라인 알약' (jacob picked 3 of the four polished looks, 12-22 14:00 KST): a dark pill whose 2px rim runs
      // from gold into the team colour (--c1 of the card on show), a small gold-ringed photo, a tiny gradient label, the line (2 rows at most).
      '#ovCapS{color:#f4f6f9;word-break:keep-all}',
      '#ovCapS .cs{--c1:#1d4ed8;display:flex;align-items:center;gap:12px;box-sizing:border-box;padding:7px 24px 7px 7px;border-radius:32px;border:2px solid transparent;' +
        'background:linear-gradient(#10141d,#0b0e15) padding-box,linear-gradient(100deg,#ffd778,#f6b73c 25%,var(--c1) 75%,#9db8ff) border-box}',
      '#ovCapS .co-av{box-sizing:border-box;display:grid;place-items:center;flex:none;width:46px!important;height:46px!important;border:2px solid #f6b73c!important;border-radius:50%!important;background-size:cover;background-position:center;box-shadow:none!important;font-size:17px;font-weight:900;cursor:default}',
      '#ovCapS .bd{min-width:0}',
      '#ovCapS .k{font-size:10.5px;font-weight:900;letter-spacing:1.4px;line-height:14px;color:#ffd778;background:linear-gradient(90deg,#ffd778,#9db8ff);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}',
      // cap-up-v1: label row (kind tag, page dots), gold names / blue figures, the named player's face or a % ring, the time line
      '#ovCapS .cs{position:relative}#ovCapS .k{display:flex;align-items:center;gap:7px;background:none;-webkit-text-fill-color:currentColor}',
      '#ovCapS .k>span{background:linear-gradient(90deg,#ffd778,#9db8ff);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent}',
      '#ovCapS .k em{font-style:normal;letter-spacing:0;font-size:10.5px;line-height:14px;border-radius:8px;padding:0 7px;background:#f6b73c;color:#14100a;-webkit-text-fill-color:#14100a}#ovCapS .k em.b{background:#59a6ff}#ovCapS .k em.g{background:#3ddc84}#ovCapS .k em.r{background:#ff5a5f;color:#fff;-webkit-text-fill-color:#fff}',
      '#ovCapS .pd{display:inline-flex;gap:3px}#ovCapS .pd i{width:5px;height:5px;border-radius:50%;background:rgba(255,255,255,.28)}#ovCapS .pd i.on{background:#ffd778}',
      '#ovCapS .t b{color:#ffd778;font-weight:800}#ovCapS .t em{font-style:normal;color:#8fd0ff;font-weight:800}',
      '#ovCapS .pf{position:relative;flex:none;width:38px;height:38px;border-radius:50%;border:2px solid rgba(255,255,255,.35);background:#2a3140;display:grid;place-items:center}#ovCapS .pf s{text-decoration:none;font-weight:900;font-size:14px}#ovCapS .pf i{position:absolute;inset:0;border-radius:50%;background:center/cover no-repeat}',
      '#ovCapS .pf u{position:absolute;right:-8px;bottom:-4px;text-decoration:none;background:#ff5a5f;color:#fff;font-size:9.5px;font-weight:900;line-height:13px;border-radius:7px;padding:0 4px}',
      '#ovCapS .rg{flex:none;width:42px;height:42px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(#ff8a5f calc(var(--v)*1%),rgba(255,255,255,.13) 0)}#ovCapS .rg i{width:32px;height:32px;border-radius:50%;background:#0d1118;display:grid;place-items:center;font-style:normal;font-size:11px;font-weight:900;color:#ffb199}',
      '@keyframes stCapLine{from{width:100%}to{width:0}}#ovCapS .tl{display:block;padding:0;position:absolute;left:30px;right:30px;bottom:2px;height:2px;border-radius:2px;background:rgba(255,255,255,.1);overflow:hidden}#ovCapS .tl i{display:block;height:100%;border-radius:2px;background:linear-gradient(90deg,#ffd778,#9db8ff);animation:stCapLine 15s linear both}',
      '#ovCapS .urgent .k>span{background:none;-webkit-text-fill-color:#ff8a8d;color:#ff8a8d}#ovCapS .urgent .tl i{background:#ff5a5f}',
      '#ovCapS .t{font-size:16px;font-weight:600;line-height:1.36;letter-spacing:-.2px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}',
      '#ovCapS .urgent{background:linear-gradient(#1a0d10,#12080a) padding-box,linear-gradient(100deg,#ffb3b3,#ff5a5f 40%,#a3161c) border-box}',
      '#ovCapS .urgent .co-av{border-color:#ff5a5f!important}#ovCapS .urgent .k{background:none;-webkit-text-fill-color:#ff8a8d;color:#ff8a8d}',
      // a new line: the photo settles and the words rise (inside the pill; the pill itself appears at once)
      '@keyframes stCapIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}@keyframes stCapAv{from{transform:scale(.82)}to{transform:none}}',
      '#ovCapS .bd{animation:stCapIn .3s ease-out}#ovCapS .co-av{animation:stCapAv .3s ease-out}',
      // cap-more-v1: 할 일 tag, ✓ on a result line, the last lines under the pill while Alt is held
      '#ovCapS .cw{display:flex;flex-direction:column}#ovCapS .bd{flex:1 1 auto}',
      '#ovCapS .do{flex:none;max-width:190px;border-radius:16px;padding:4px 12px 5px;background:linear-gradient(180deg,#ffd778,#f6b73c);color:#14100a;font-size:13.5px;font-weight:900;line-height:17px;text-align:center}#ovCapS .do small{display:block;font-size:9px;font-weight:800;line-height:11px;letter-spacing:.6px;opacity:.72}',
      '#ovCapS .ok{color:#3ddc84;font-weight:900}',
      '#ovCapS .hs{display:none;width:0;min-width:calc(100% - 64px);box-sizing:border-box;margin:4px 32px 0;padding:5px 12px;border-radius:12px;background:#10141d;border:1px solid rgba(255,255,255,.14);font-size:11.5px;line-height:17px;color:#aeb7c6}#ovCapS .hs div{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}#ovCapS .hs b{color:#ffd778;font-weight:800}',
      '#stRoot.alt #ovCapS .hs{display:block}',
      '@media (prefers-reduced-motion:reduce){#ovCapS .bd,#ovCapS .co-av{animation:none}#ovCapS .tl{display:none}}'
    ].join('');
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
    window.addEventListener('storage', function (e) { if (e.key === POS || e.key === 'yagobi.stage.want') fit(); });
    // st-wear-v1 (jacob 12-22 15:25 KST "웹 창에 다시 입히기"): coin-shop looks bought for the old web windows dress these pieces again.
    // mod-stwear.js (the 37 looks) is fetched only while one of them is worn; nothing loads for everyone else.
    let worn = null;
    const wear = function () {
      let v = ''; try { v = localStorage.getItem('yagobi.ovparts') || ''; } catch (e) { }
      if (v === worn) return; worn = v;
      if (Y.mods.stwear) Y.mods.stwear.apply(root, v);
      else if (/(^| )(cap|ovfjc|ovgoal)-/.test(v) && Y.loadMod) Y.loadMod('stwear', function () { try { Y.mods.stwear.apply(root, worn); fit(); } catch (e) { } });
    };
    wear(); window.addEventListener('storage', function (e) { if (e.key === 'yagobi.ovparts') { wear(); fit(); } });
    // Alt held anywhere over FM: the host tells the page, the pieces show a dashed frame and take the mouse.
    window.__ovAlt = function (on) { alt = !!on; root.classList.toggle('alt', alt); if (!alt) up(); fit(); };
  }

  function size(el, k) {
    // The board's own box is the piece (its wrapper keeps a fixed width so the cards never jump sideways).
    const t = k === 'board' ? el.querySelector('#ovBoard') : el.firstElementChild;
    if (!t) return null;
    const r = t.getBoundingClientRect();
    // st-size-v1: on the 10 px starting window a piece is squeezed to almost nothing; it still counts, so the window gets asked for
    return (r.width >= 8 && r.height >= 8) || window.innerWidth < 200 || window.innerHeight < 120 ? r : null;
  }

  function place() {
    const W = window.innerWidth, H = window.innerHeight;
    const ht = /\|ht$/.test(get('yagobi.stage.want'));
    Object.keys(IDS).forEach(function (k) {
      const el = document.getElementById(IDS[k]); if (!el) return;
      const p = drag && drag.k === k ? drag.at : spot(k), w = el.offsetWidth, h = el.offsetHeight;
      let x = p[0] * W - (p[2] === 'c' ? w / 2 : 0), y = p[1] * H;
      // st-ht-v1 (jacob PC 12-22, half-time): FM's half-time and full-time screens put its own scoreboard and the 팀에게 말하기
      // button in the top bar, so a piece that sits up there drops to just under that bar for as long as that screen is up.
      if (ht && !(drag && drag.k === k) && y < 0.058 * H) y = 0.058 * H;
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
      let round = k === 'cap' ? Math.min(32, h / 2) : 14;
      if (k === 'cap' && root.hasAttribute('data-cap')) { const cs = el.querySelector('.cs'), rr = cs ? parseFloat(getComputedStyle(cs).borderTopLeftRadius) : NaN; if (rr >= 0) round = Math.min(round, rr); }   // st-wear-v1: a worn look with squarer corners is cut to its own corners
      boxes.push(['r', x, y, w, h, Math.round(round)].join(','));
      if (alt) hots.push([x, y, w, h].join(':'));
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
      if (vis !== 'show') { vis = 'show'; send('ov:op:96'); send('ov:show:800x600'); }
    }
    const hm = 'ov:hot:' + hots.join(';'); if (hm !== hot) { hot = hm; send(hm); }
    // st-seen-v1 · st-diag-v1: one line for Yagobi.log (the main window passes it on). It starts with 'N box · show|hide' (web-host-v2
    // reads that), then everything needed to tell a page fault from a window fault: hidden flag, page size, live match, board module,
    // the lease verdict, where the board is set to go, and the outline last sent to the window.
    try {
      const B = Y.mods.chatboard, dg = boxes.length + ' box · ' + vis + (document.hidden ? ' · hidden' : '') + ' | page ' + window.innerWidth + 'x' + window.innerHeight +
        ' dpr ' + (window.devicePixelRatio || 1) + ' | ' + (mid ? 'live' : 'no live match') + ' | ' + (B ? B.why() : loading ? 'board loading' : 'board not loaded') +
        ' | where ' + (get('yagobi.stage.where') || 'top') + ' | ' + (boxes.length ? boxes.join(';').slice(0, 90) : 'no outline');
      if (dg !== dbg) { dbg = dg; localStorage.setItem('yagobi.stage.dbg', dg); }
    } catch (e) { }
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

  Y.mods.ovstage = { tick: tick, fit: function () { if (!queued) { queued = 1; setTimeout(function () { queued = 0; fit(); }, 0); } },   /* st-seen-v1: not requestAnimationFrame, which never runs while the page counts as hidden */     reset: function () { vis = ''; shape = ''; hot = ''; } };
})(window.YG);
