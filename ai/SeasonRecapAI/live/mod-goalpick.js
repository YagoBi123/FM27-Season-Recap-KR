/* goal-foe-v1 (jacob 12-24 22:42 KST "goal 우리가 넣었을떄랑 먹혔을떄 다르게할수있게", 22:51 "A. 얇은 한 줄"): picks the GOAL scene for our goals
   and, apart from it, the one for a goal against. Used by 설정 › FM 안 그래픽 (mod-infmset), the 👁 window (mod-ovck) and the coin shop (mod-shop2).
   Loaded only when one of those pages shows it. The hosts save; only save() below writes, for the shop. FM side: ReportPanel.InFmGoalFoe.cs.
   pieces.goal: on = the piece, ours = our goals (not false), theirs = goals against (not false), against = line | grey | club | a shop scene. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  Y.mods = Y.mods || {};
  if (Y.mods.goalpick) return;
  var esc = Y.esc || function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
  var FX = /^(manga|arcade|depart|najeon|jersey|alley|snack|bill|groovy|crst|hanji|pure|dlab|metro|isle|nova|fcut|seri|liga|bund|roar|road|facup|lcup|copa|pokal|coppa|shield|sce|dsc|sci|term|duel|frost|medal|debut|note|pixel|knit|docu|tifo|tick|glass|grass|block|pulse|brush|net|flood|mosaic|smoke|shutter|chant|sea|wcup|kleague|news|arena|gift|variety|dragon|space|trophy|marquee|dancheong|wave|stained|origami|scratch|thunder|blossom|cake|s\d\d)$/;
  var FREE = [['line', '얇은 한 줄'], ['grey', '회색 한 장'], ['club', '상대 팀 색 한 장']];
  // paper, tab, letters, letters on the tab: the four styles of the free scene, then the shop sets
  var PAL = { h: ['#1a0a2a', '#d62f8c', '#ffffff', '#ffffff'], a: ['#101e33', '#ffce59', '#f6f9ff', '#101e33'], c: ['#1b1839', '#cefa69', '#fcfaff', '#1b1839'], e: ['#f3ddbc', '#a22a1b', '#271e18', '#fff5e0'],
    manga: ['#ffffff', '#111111', '#111111', '#ffffff'], arcade: ['#0b0b3a', '#5a55d6', '#ffffff', '#ffffff'], depart: ['#15171a', '#3a3e45', '#ffffff', '#ffc61a'], najeon: ['#1d0a09', '#6d4a20', '#f6ead2', '#f6ead2'],
    jersey: ['#fff6e4', '#8d0b1f', '#2c1015', '#ffffff'], alley: ['#15101c', '#8b2a60', '#f3ecff', '#ffffff'], snack: ['#fbfaf4', '#b1140d', '#1b1b1b', '#ffffff'], bill: ['#f4f1e8', '#d9d4c6', '#161616', '#161616'],
    groovy: ['#fff1cf', '#a3350c', '#4a1d0c', '#fff1cf'], crst: ['#173fa6', '#0f2d7c', '#ffffff', '#ffe08a'], hanji: ['#efe6d2', '#17130f', '#17130f', '#efe6d2'], pure: ['#f2f2f4', '#1d1d1f', '#1d1d1f', '#ffffff'],
    dlab: ['#1c0e2f', '#5a3a80', '#ffffff', '#ffffff'], metro: ['#ffffff', '#1f4fd8', '#14161a', '#ffffff'], isle: ['#5aa0ff', '#37003c', '#37003c', '#ffffff'], nova: ['#0a17b0', '#ffffff', '#ffffff', '#0a1172'], fcut: ['#0d1113', '#0fe06a', '#ffffff', '#07150c'], term: ['#241a09', '#ffa726', '#ffa726', '#0a0a0a'], duel: ['#6f1020', '#a3142a', '#ffffff', '#ffffff'], frost: ['#0c2444', '#0a5fa8', '#ffffff', '#ffffff'], medal: ['#0a2419', '#e2b85a', '#fff3cf', '#0d1f17'], debut: ['#f2bf55', '#b93515', '#16233f', '#ffffff'],
    note: ['#33271f', '#a3272b', '#fbf3dc', '#ffffff'],
    docu: ['#0d0c0f', '#ff8d84', '#f5f2ee', '#121014'],
    tifo: ['#a80e24', '#15171d', '#f4f2ec', '#f2c230'],
    tick: ['#f6f0e4', '#a80e24', '#1a1917', '#ffffff'],
    knit: ['#a80e24', '#7d0a1b', '#f3ead8', '#f3ead8'],
    pixel: ['#101d2c', '#ffc94d', '#f3ead6', '#101d2c'],
    seri: ['#0a3f8c', '#0560b4', '#ffffff', '#ffffff'], liga: ['#e5463e', '#c02018', '#1b1210', '#ffffff'], bund: ['#b90914', '#b90914', '#ffffff', '#ffffff'], roar: ['#120c09', '#ff9a55', '#fff4ea', '#17100c'],
    road: ['#06281a', '#007a38', '#ffffff', '#ffffff'], facup: ['#850f16', '#8e1118', '#fbf4ea', '#ffffff'], lcup: ['#064a34', '#c11a12', '#ffffff', '#ffffff'], copa: ['#221c35', '#b0122f', '#ffffff', '#ffffff'],
    pokal: ['#07351f', '#5a14cc', '#f4f1e8', '#ffffff'], coppa: ['#16233f', '#0e6b3a', '#ffffff', '#ffffff'], shield: ['#0c1a40', '#b84a00', '#ffffff', '#ffffff'], sce: ['#0f0d0d', '#bb2206', '#ffffff', '#ffffff'],
    dsc: ['#0e0e10', '#8a6418', '#f7efdc', '#ffffff'], sci: ['#dcc38a', '#8a6a22', '#0a1a3c', '#ffffff'] };
  var stage = '';   // the side whose large picture is open

  function get(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function setWorn() { return get('yagobi.ovset').toLowerCase(); }
  function wornNow() {
    if (shop()) { var eq = (Y.shop.__x.shop() || {}).eq || {}; return eq.ovgoal && eq.ovgoal !== 'base' ? eq.ovgoal : ''; }
    var m = /(?:^|\s)ovgoal-([a-z0-9]{2,10})/.exec(get('yagobi.ovparts')); return m && m[1] !== 'base' ? m[1] : '';
  }
  function shop() { var m = Y.mods.shop2; return Y.shop && Y.shop.__x && m && m.mine ? m : null; }
  function known(id) { return FX.test(id || ''); }
  function short(n) { return String(n).replace(/\s*골 띠$/, ''); }   // the heading already says it is a goal scene
  function nameOf(id) {
    var i = Y.shop && Y.shop.__x && Y.shop.__x.item && Y.shop.__x.item('ovgoal', id);
    return i && short(i[1]) || (/^s(\d\d|ea)$/.test(id) ? '시즌 에디션' : '코인샵 장면');
  }
  function mine() {
    var m = shop(), rows = m ? (m.mine(['ovgoal']).ovgoal || []).map(function (r) { return [r.key.split('.')[1], short(r.name), r.wear]; }) : [], worn = wornNow();
    rows = rows.filter(function (r) { return r[0] !== 'base'; });
    if (worn && !rows.some(function (r) { return r[0] === worn; })) rows.unshift([worn, nameOf(worn), true]);
    return rows;
  }
  function read(cfg) {
    var g = cfg && cfg.pieces && cfg.pieces.goal || {}, on = g.on === true, sc = cfg && cfg.pieces && cfg.pieces.scorer || {};
    var theirs = typeof g.theirs === 'boolean' ? g.theirs : sc.theirs !== false, a = String(g.against || 'line');
    return { on: on, us: on && g.ours !== false, foe: on && theirs, against: /^(grey|club)$/.test(a) || known(a) ? a : 'line', look: PAL[cfg && cfg.goallook] ? cfg.goallook : 'h' };
  }
  // What a press changes. Off for both = the piece is off; the first pick on a piece that is off wakes only its own side.
  function patch(cfg, side, v) {
    var s = read(cfg), us = side === 'us' ? v !== 'off' : s.us, foe = side === 'foe' ? v !== 'off' : s.foe, p = { on: us || foe, ours: us || !foe, theirs: foe };
    if (side === 'foe' && v !== 'off') p.against = v;
    return { goal: p, wear: side === 'us' && v !== 'off' ? 'ovgoal.' + v : '' };
  }

  // ---- small pictures ----
  function T(x, y, s, t, f, w, a) { return '<text x="' + x + '" y="' + y + '" font-size="' + s + '" font-weight="' + (w || 800) + '" fill="' + f + '"' + (a ? ' text-anchor="' + a + '"' : '') + '>' + t + '</text>'; }
  function badge(x, y, k, c) { return '<path transform="translate(' + x + ' ' + y + ') scale(' + k + ')" d="M0 0h10v6q0 4-5 6q-5-2-5-6z" fill="' + c + '" stroke="#fff" stroke-width="1.2"/>'; }
  function plate(kind, look) {
    var us = kind === 'base', c = PAL[look] || PAL.h, tab = us ? c[1] : kind === 'club' ? '#8f2038' : '#6b6672', on = us ? c[3] : '#ffffff', dim = us ? .55 : 1;
    return '<rect x="6" y="37" width="194" height="36" rx="2" fill="' + c[0] + '"/><path d="M58 37h92l-8 21H50z" fill="' + tab + '"/><path d="M6 58h194" stroke="' + c[2] + '" stroke-opacity=".25"/>' +
      badge(18, 41, 1.05, '#1d4fc4') + badge(177, 41, 1.05, '#8a1f34') + '<g opacity="' + (us ? 1 : .55) + '">' + T(40, 53, 15, 2, c[2]) + '</g><g opacity="' + dim + '">' + T(160, 53, 15, 1, c[2]) + '</g>' +
      T(100, 53.5, us ? 16 : 15, us ? 'GOAL' : '실점', on, 900, 'middle') + '<circle cx="15" cy="65.500" r="4.500" fill="' + tab + '"/>' + T(23, 68.500, 8, us ? '득점 선수' : '상대 선수', c[2]) + '<circle cx="113" cy="65.500" r="4.500" fill="' + tab + '"/>' + T(121, 68.500, 8, '도움 선수', c[2]);
  }
  function thin(look) {
    var free = /^[hace]$/.test(look), c = PAL[look] || PAL.h, tab = free ? look === 'e' ? '#c9b191' : '#4a3a5a' : c[1], on = free ? c[2] : c[3];
    if (look === 'a') tab = '#33435c'; else if (look === 'c') tab = '#433f66';
    return '<rect x="4" y="42" width="198" height="21" rx="3" fill="' + c[0] + '"/><path d="M7 42h31l-5 21H7a3 3 0 0 1-3-3V45a3 3 0 0 1 3-3z" fill="' + tab + '"/>' + T(20, 56, 10, '실점', on, 850, 'middle') +
      T(44, 56.300, 10.500, '상대 선수', c[2]) + '<g opacity=".78">' + T(97, 56, 8.500, "64′ 도움", c[2], 700) + '</g>' + badge(140, 46.500, .95, '#1d4fc4') + T(167, 57, 12, '2:1', c[2], 850, 'middle') + badge(183, 46.500, .95, '#8a1f34');
  }
  function lineLook(s) { var w = wornNow() || setWorn(); return PAL[w] && !/^[hace]$/.test(w) ? w : s.look; }
  function art(side, id, s, big) {
    if (id === 'off') return '<i class="gpk-art no"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M6 18 18 6"/></svg></i>';
    var real = id === 'base' ? known(setWorn()) ? setWorn() : '' : known(id) ? id : '', yy = /^s\d\d$/.test(real) ? +real.slice(1) : -1;
    if (real) return '<i class="gpk-art"><canvas data-gx="' + (yy >= 0 ? 'sea" data-season="' + String(yy) + '/' + String((yy + 1) % 100).padStart(2, '0') : real) + '" data-gxn="' + (side === 'foe' ? 2 : 0) + '"' + (big ? ' data-live="1"' : '') + '></canvas></i>';
    return '<i class="gpk-art"><svg viewBox="0 0 206 104" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + (id === 'line' ? thin(lineLook(s)) : plate(side === 'us' ? 'base' : id, s.look)) + '</svg></i>';
  }

  function rows(side, s) {
    var own = mine(), list, now;
    if (side === 'us') {
      list = [['base', known(setWorn()) ? '중계 세트 모습' : '기본 GOAL']].concat(own); now = !s.us ? 'off' : wornNow() || 'base';
    } else {
      list = FREE.concat(own.filter(function (r) { return known(r[0]); })); now = !s.foe ? 'off' : s.against;
      if (known(s.against) && !list.some(function (r) { return r[0] === s.against; })) list.push([s.against, nameOf(s.against)]);   // picked in another career: say so honestly
    }
    return { list: list.concat([['off', '끄기']]), now: now };
  }
  // opts: locked (FM not connected), noShop (this window cannot wear shop pieces)
  function html(cfg, opts) {
    opts = opts || {}; css();
    var s = read(cfg), can = !opts.noShop && !!shop();
    return '<div class="gpk" data-sttxt="골 장면 우리 골 실점 상대 골도 보이기 goal 먹혔을 때 넣었을 때 코인샵">' + [['us', '우리가 넣었을 때', '해트트릭 같은 특별한 골도 이 모습이에요'], ['foe', '먹혔을 때', '']].map(function (r) {
      var side = r[0], q = rows(side, s), up = stage === side && q.now !== 'off';
      return '<section aria-label="' + r[1] + '"><div class="gpk-h"><b>' + r[1] + '</b>' + (r[2] ? '<small>' + r[2] + '</small>' : '<small></small>') +
        (opts.noShop ? '' : '<button type="button" data-gpkshop="1">코인샵에서 더 보기</button>') +
        '<button type="button" data-gpkplay="' + side + '" aria-pressed="' + up + '"' + (q.now === 'off' ? ' disabled' : '') + '>' + (up ? '닫기' : '미리 보기') + '</button></div>' +
        (up ? '<div class="gpk-big">' + art(side, q.now, s, true) + '</div>' : '') +
        '<div class="gpk-g" role="group" aria-label="' + r[1] + '">' + q.list.map(function (t) {
          var on = t[0] === q.now, no = opts.locked || side === 'us' && t[0] !== 'off' && !can && t[0] !== (wornNow() || 'base');
          return '<button type="button" data-gpk="' + side + '" data-v="' + esc(t[0]) + '" aria-pressed="' + on + '" class="' + (on ? 'on' : '') + '"' + (no ? ' disabled' : '') + '>' + art(side, t[0], s) + '<b>' + esc(t[1]) + '</b></button>'; }).join('') + '</div></section>';
    }).join('') + (opts.noShop && mine().length < 2 ? '<p>코인샵에서 산 장면은 야고비 창의 👁 오버레이 설정에서 골라요.</p>' : '') + '</div>';
  }
  function paint(root, cfg) {
    if (!root || !root.querySelector('.gpk canvas[data-gx]')) return;
    Y.loadMod('goalfx', function () { if (root.isConnected) Y.mods.goalfx.shop(root.querySelector('.gpk'), Y.state && Y.state.data, cfg && cfg.pieces && cfg.pieces.goal && cfg.pieces.goal.lang === 'en'); });
  }
  // One press anywhere in the picker. Returns {goal, wear} to save, true when only the page changes, or null when it is not ours.
  function press(t, cfg) {
    var b = t && t.closest && t.closest('[data-gpk],[data-gpkshop],[data-gpkplay]');
    if (!b || b.disabled) return null;
    if (b.hasAttribute('data-gpkplay')) { var side = b.getAttribute('data-gpkplay'); stage = stage === side ? '' : side; return true; }
    if (b.hasAttribute('data-gpkshop')) return { shop: true };
    return patch(cfg, b.getAttribute('data-gpk'), b.getAttribute('data-v'));
  }
  function openShop() {   // the shop loads its own page first
    try { Y.shop.open('ovgoal'); } catch (e) { return; }
    var n = 0, at = setInterval(function () { var m = shop(); if (m && document.getElementById('ys2')) { clearInterval(at); m.find('골 장면'); } else if (++n > 40) clearInterval(at); }, 100);
  }
  // Needs the shop's own list, so it is fetched once the page that shows the picker is open.
  function ready(done) {
    if (shop()) { done(); return; }
    if (!Y.loadMod) return;
    function next() { try { Y.shop.__x.ensure(); } catch (e) { } Y.loadMod('shop2', function () { if (shop()) done(); }); }
    if (Y.shop && Y.shop.__x) next(); else Y.loadMod('fanchat', next);
  }

  // ---- the coin shop saves by itself ----
  function save(change, again) {
    return fetch('/api/infm/config', { cache: 'no-store' }).then(function (r) { if (!r.ok) throw Error('read'); return r.json(); }).then(function (j) {
      var cfg = j && (j.cfg || (typeof j.on === 'boolean' ? j : null));
      if (!cfg || typeof cfg !== 'object' || j.ok === false || typeof cfg.on !== 'boolean') throw Error('read');   // a profile never saved yet keeps its text settings
      cfg = JSON.parse(JSON.stringify(cfg));
      ['resetPlace', 'resetSize', 'setSize', 'testGoal', 'arrangeUp', 'baseCfgTag', 'cfgTag', 'moved', 'sizes', 'txt', 'panelStatus', 'ok'].forEach(function (k) { delete cfg[k]; });
      var next = change(cfg); if (!next) return false;
      apply(cfg, next);
      if (/^[a-f0-9]{64}$/i.test(j.cfgTag || '')) cfg.baseCfgTag = j.cfgTag;
      return fetch('/api/infm/config', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(cfg) }).then(function (r) { return r.json(); }).then(function (k) {
        if (k && k.conflict && !again) return save(change, true);
        if (!k || k.ok === false || k.conflict) throw Error('save');
        try { if (Y.mods.infmset && Y.mods.infmset.takeGoal) Y.mods.infmset.takeGoal((k.cfg || cfg).pieces.goal); } catch (e) { }
        return true;
      });
    });
  }
  function apply(cfg, goal) {
    var p = cfg.pieces = cfg.pieces || {};
    p.goal = Object.assign({}, p.goal, goal);
    if (typeof goal.theirs === 'boolean') p.scorer = Object.assign({}, p.scorer, { theirs: goal.theirs });   // one shared switch, as before
    return cfg;
  }

  function css() {
    if (document.getElementById('gpkCss')) return;
    var st = document.createElement('style'); st.id = 'gpkCss';
    st.textContent = '.gpk{grid-column:1/-1;display:grid;gap:16px;min-width:0;color:var(--ink);container-type:inline-size}.gpk section{min-width:0}.gpk p{margin:0;font-size:12px;color:var(--muted)}' +
      '.gpk .gpk-h{display:flex;align-items:center;flex-wrap:wrap;gap:6px 8px;margin:0 0 8px}.gpk .gpk-h>b{font-size:14px;font-weight:800}.gpk .gpk-h>small{flex:1 1 auto;margin:0;font-size:12px;color:var(--muted)}' +
      '.gpk button{font:inherit;color:var(--ink);cursor:pointer;margin:0;box-shadow:none;text-shadow:none}.gpk button:disabled{cursor:default;opacity:.5}.gpk .gpk-h button{flex:none;min-height:30px;padding:4px 11px;font-size:12px;font-weight:700;border:1px solid var(--line);border-radius:7px;background:none}' +
      '.gpk .gpk-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(104px,1fr));gap:8px}@container (min-width:860px){.gpk .gpk-g{grid-template-columns:repeat(6,minmax(0,1fr))}}' +
      '.gpk .gpk-g button{display:block;min-width:0;padding:5px 5px 8px;border:2px solid var(--line);border-radius:9px;background:var(--panel);text-align:center}.gpk .gpk-g button.on{border-color:#a78bfa;background:color-mix(in srgb,#7c5cf0 16%,var(--panel))}' +
      '.gpk button:focus-visible{outline:2px solid #a78bfa;outline-offset:2px}.gpk .gpk-g button>b{display:block;margin-top:6px;font-size:13px;font-weight:700;line-height:1.3;word-break:keep-all;overflow-wrap:anywhere}.gpk .gpk-g button.on>b:after{content:" ✓"}' +
      '.gpk .gpk-art{display:block;position:relative;aspect-ratio:206/104;border-radius:5px;overflow:hidden;font-style:normal;background:#33733a}.gpk .gpk-art.no{background:color-mix(in srgb,var(--ink) 9%,var(--panel))}.gpk .gpk-art>*{position:absolute;inset:0;width:100%;height:100%;display:block}' +
      '.gpk .gpk-art.no>svg{inset:28% 0 auto;height:44%;fill:none;stroke:var(--muted);stroke-width:2}.gpk .gpk-big{max-width:760px;margin:0 auto 10px}.gpk .gpk-big .gpk-art{border-radius:9px;aspect-ratio:206/82}.gpk svg text{font-family:inherit}';
    document.head.appendChild(st);
  }

  Y.mods.goalpick = { html: html, paint: paint, press: press, ready: ready, read: read, patch: patch, apply: apply, save: save, known: known, openShop: openShop, name: nameOf, art: art, mine: mine, now: function (side, cfg) { return rows(side, read(cfg)).now; } };
})();
