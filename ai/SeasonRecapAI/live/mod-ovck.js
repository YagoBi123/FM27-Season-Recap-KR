/* FM overlay checklist. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || (Y.mods && Y.mods.ovck)) return;
  var esc = Y.esc || function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
  var K = function () { return Y.ovck; };
  var G = [
    ['경기 중', [
      ['on', '💬', '팬 채팅'], ['board', '📺', '정보판', '순위 · 흐름 · 기록'], ['cap', '🗨️', '비서 자막'], ['scorer', '🌟', '득점 카드'],
      ['info', '📊', '경기 기록'], ['pp', '📋', '선수 기록'], ['goal', '🎆', '골 연출']]],
    ['가끔 쓰는 것', [
      ['subcard', '🔄', '교체 카드'], ['pktrack', '🥅', '승부차기']],
      '교체 카드 · 승부차기 · 큰 순간만'],
    ['경기 밖 알림', [
      ['mcard', '🏟️', '경기 카드'], ['notice', '🔔', '짧은 알림'], ['recap', '📒', '결산 최근 경기']],
      '경기 카드 · 짧은 알림 · 결산']
  ];
  var PL = { tl: '왼쪽 위', tc: '위 가운데', tr: '오른쪽 위', bl: '왼쪽 아래' };
  var FM = {
    board: ['순위 · 흐름 · 다른 경기 · 이야기 · 기록을 번갈아 보여줘요. FM 안에서는 누르면 고정돼요. 채팅 창을 고르면 팬 채팅이 보일 때 그 위에 나와요.', []],
    info: ['두 팀의 점유율 · 슈팅 · xG를 보여줘요. 팬 채팅 위에 붙이거나 FM 안에 따로 띄울 수 있어요.', ['tr', 'tc', 'bl']],
    cap: ['비서가 상황에 맞춰 한마디씩 해요. 따로 떼면 끌어서 옮길 수 있어요 (야고비 창이면 Alt를 누른 채 끌기).', []],
    pp: ['우리 팀 선수의 평점과 체력을 보여줘요. 팬 채팅 위에 붙이거나 FM 안에 따로 띄울 수 있어요.', ['tr']],
    goal: ['골이 들어갈 때 가운데에 장면을 보여줘요. 우리 골과 실점의 모습은 모양에서, 자리는 자리 · 크기에서 바꿔요.', []],
    scorer: ['득점자의 얼굴과 시즌 기록을 보여줘요.', ['tl', 'tc', 'tr', 'bl']],
    subcard: ['교체 시각과 들어오고 나간 선수를 6초간 보여줘요.', []],
    pktrack: ['승부차기 점수와 성공 여부를 보여줘요.', []],
    mcard: ['경기 전에 상대의 최근 흐름과 주의할 선수를 짚어줘요.', ['tr', 'tc']],
    notice: ['부상과 이적, 기록, 계약 소식을 짧게 알려줘요.', ['tr', 'tc', 'bl']],
    recap: ['시즌 결산에서 최근 다섯 경기를 보여줘요.', []]
  };
  var IDS = Object.keys(FM), TWINS = [], WEB = ['on'], COUNT = IDS.length + WEB.length;
  var PREV = 'yagobi.ovckprev', FOLD = 'yagobi.ovckfold', API = '/api/infm/config';
  var SZ = [['s', '작게'], ['m', '보통'], ['l', '크게']];
  var DET = {
    on: ['팬들의 응원과 후원 · 구독 소식을 보여요.', [['pl.chat', '자리', [['br', '오른쪽 아래'], ['tr', '오른쪽 위'], ['tl', '왼쪽 위'], ['free:0.8250:0.3000', '오른쪽 가운데'], ['free:0.0100:0.3000', '왼쪽 가운데']]], ['ovn', '채팅 줄', [['10', '적게'], ['17', '보통'], ['24', '많이']]], ['sz.chat', '크기', SZ]]],
    all: ['', [['op', '진하기', [['1', '유리처럼'], ['70', '연하게'], ['86', '보통'], ['100', '진하게']]], ['when', '보이는 때', [['3d', '하이라이트 때만'], ['match', '경기 중 계속']]]]]
  };
  function segs(k) { var c = K(); return DET[k][1].map(function (o) { var cur = c.cur(o[0]);
    if (o[0] === 'ovn' && cur === '2') return '<div class="ovk-o"><span>채팅 줄</span><div>최근 2줄</div></div>';
    return '<div class="ovk-o"><span>' + esc(o[1]) + '</span><div class="ovk-gr" style="grid-template-columns:repeat(' + (o[2].length === 4 ? 4 : Math.min(3, o[2].length)) + ',1fr)">' + o[2].map(function (v) { return '<button type="button" data-ovko="' + o[0] + '" data-v="' + esc(v[0]) + '" class="' + (String(cur) === v[0] ? 'on' : '') + '">' + esc(v[1]) + '</button>'; }).join('') + '</div></div>'; }).join(''); }
  function det(k) { return '<div class="ovk-d">' + (DET[k][0] ? '<p>' + esc(DET[k][0]) + '</p>' : '') + segs(k) + '</div>'; }
  var isOv = /[?&]overlay=1/.test(location.search) && /[?&]ck=1/.test(location.search);
  var S = { open: false, sent: '', hot: '', leftAt: 0, fk: '', det: '', fold: 0, msg: '' };
  var base = null, queued = [], flight = [], timer = 0, loading = false, epoch = 0;
  var pop = null, anchor = null;
  function active() { return isOv ? S.open : !!pop; }
  function copy(x) { return JSON.parse(JSON.stringify(x)); }
  function obj(x) { return x && typeof x === 'object' && !Array.isArray(x); }
  function own(x, k) { return Object.prototype.hasOwnProperty.call(x, k); }
  function saved(key) { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } }
  function store(key, v) {
    try { if (v == null) localStorage.removeItem(key); else localStorage.setItem(key, JSON.stringify(v)); return true; }
    catch (e) { return false; }
  }
  function gAuto(v) { try { if (v === undefined) return localStorage.getItem('yagobi.infm.gchat') === '1'; if (v) localStorage.setItem('yagobi.infm.gchat', '1'); else localStorage.removeItem('yagobi.infm.gchat'); } catch (e) { } return false; }
  function readConfig() {
    return fetch(API, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw Error('read'); return r.json(); }).then(function (j) {
      var raw = j && (j.cfg || (typeof j.on === 'boolean' ? j : null));
      if (j && Array.isArray(j.startFm)) START = j.startFm;
      if (!obj(raw) || j.ok === false || (raw.pieces != null && !obj(raw.pieces)) || (raw.ui != null && !obj(raw.ui))) throw Error('read');
      var cfg = copy(raw), txt = String(j.txt || '').trim().toLowerCase(), words = txt.split(/[\s,]+/);
      ['resetPlace', 'resetSize', 'setSize', 'testGoal', 'arrangeUp', 'baseCfgTag', 'cfgTag', 'moved', 'sizes', 'alphas', 'setAlpha', 'txt', 'panelStatus', 'ok'].forEach(function (k) { delete cfg[k]; });
      // A valid empty on-disk profile carries its tag. An empty response without one may be a connection failure.
      if (!Object.keys(cfg).length && !/^(1|on)$/.test(words[0]) && !/^[a-f0-9]{64}$/i.test(j.cfgTag || '')) throw Error('read');
      var locked = /^(0|off)$/.test(words[0]);
      var styleBase = null;
      if (typeof cfg.on !== 'boolean' && !locked) { styleBase = copy(cfg); seedTxt(cfg, words); }
      if (cfg.pieces) IDS.forEach(function (k) { if (own(cfg.pieces, k) && !obj(cfg.pieces[k])) throw Error('read'); });
      return { cfg: cfg, styleBase: styleBase, tag: j.cfgTag, locked: locked, moved: Array.isArray(j.moved) ? j.moved : [], sizes: obj(j.sizes) ? j.sizes : {}, sees: percents(j.alphas), testGoal: j.testGoal === true };
    });
  }
  // First piece save on legacy TXT-only setups retains the same effective options as the editor.
  function seedTxt(c, words) {
    function has(k) { return words.indexOf(k) >= 0; }
    var cols = ['pos', 'card', 'ga', 'cond', 'rt'];
    if (has('ppbody') && !has('-ppbody')) cols.push('body');
    if (has('-ppcard') && has('-ppinj')) cols.splice(1, 1);
    c.on = true; c.pieces = c.pieces || {};
    c.ui = Object.assign({ hover: !has('-hoverbtn'), thin: !has('-thinhead'), fmmodal: has('fmmodal'), bottom: false }, c.ui);
    var extra = { pp: { cols: cols }, subcard: { theirs: !has('-subtheirs') },
      info: { place: words.find(function (w) { return /^(tc|tr|bl)$/.test(w); }) || 'tr' } };
    IDS.forEach(function (k) { c.pieces[k] = Object.assign({ on: has(k) || k === 'board' }, extra[k], c.pieces[k]); });
  }

  // One browser profile, one import. A conflict must replay against the new file. Do not
  // mark completion on a read failure, a lost write or a legacy hard-off switch.
  var MIGRATION = 'yagobi.ovOne.v1', migrating;
  function allOff(old, prev) {
    return obj(old) && old.on === false && ((old.pp === false && old.goal === false) || (prev && prev.version === 3 && prev.fm));
  }
  function stripOff(old) { return obj(old) && (old.gslive === false || allOff(old, saved(PREV))); }
  function migrate() {
    if (migrating) return migrating;
    var old = saved('yagobi.overlay'), fj, prev = saved(PREV);
    try {
      if (localStorage.getItem(MIGRATION) === '1') return migrating = migrateInfo2();
      fj = localStorage.getItem('yagobi.fjmode') === 'all';
    } catch (e) { return Promise.resolve(); }
    function done() { try { localStorage.setItem(MIGRATION, '1'); } catch (e) {} }
    // A clean profile has no old implicit defaults to carry over. A saved all-off stays off.
    if ((!obj(old) && !fj) || (prev && allOff(old, prev) && (prev.version === 3 || old.cap !== true))) {
      done(); return migrating = migrateInfo2();
    }
    var flags = obj(old) ? old : {}, want = {
      pp: obj(old) && flags.pp !== false, goal: obj(old) && flags.goal !== false,
      scorer: fj || flags.fj === true, cap: flags.cap === true || (flags.cap == null && flags.on === true)
    };
    function apply(source, retry) {
      if (source.locked || localStorage.getItem(MIGRATION) === '1') return;
      var c = source.cfg, before = JSON.stringify(c);
      c.pieces = c.pieces || {};
      Object.keys(want).forEach(function (id) {
        if (!want[id]) return;
        c.on = true;
        c.pieces[id] = Object.assign({}, c.pieces[id], { on: true });
      });
      // A first TXT save seeds defaults. Apply the web opt-out before that save makes them explicit.
      if (source.styleBase && stripOff(old) && typeof piece(source.styleBase, 'board').on !== 'boolean') c.pieces.board.on = false;
      if (source.styleBase && allOff(old, prev) && typeof piece(source.styleBase, 'info').on !== 'boolean') c.pieces.info.on = false;   // mig-off-v1: every overlay was off, so the records box stays off too
      var board = c.pieces.board || {}, info = c.pieces.info || {};
      ['gstrip', 'gsq'].forEach(function (id) {
        if (typeof flags[id] === 'boolean' && typeof board[id] !== 'boolean' && typeof info[id] !== 'boolean') {
          board[id] = flags[id]; c.pieces.board = board;
        }
      });
      if (before === JSON.stringify(c)) { done(); return; }
      if (!/^[a-f0-9]{64}$/i.test(source.tag || '')) return;
      c.baseCfgTag = source.tag;
      var body = JSON.stringify(c);
      if (new TextEncoder().encode(body).length > 8192) return;
      return fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body })
        .then(function (r) { if (!r.ok && r.status !== 409) throw Error('save'); return r.json(); })
        .then(function (j) {
          if (j && j.conflict) {
            if (!retry) return readConfig().then(function (fresh) { return apply(fresh, true); });
            return;
          }
          if (!j || j.ok === false || (!j.cfg && j.ok !== true)) return;
          done();
          if (Y.mods.infm && Y.mods.infm.refresh) Y.mods.infm.refresh();
        });
    }
    migrating = (localStorage.getItem(MIGRATION) === '1' ? Promise.resolve() : readConfig().then(function (source) { return apply(source, false); }))
      .catch(function () {}).then(migrateInfo).catch(function () {}).then(function () { migrating = null; });
    return migrating;
  }
  // The records box and the new strip migrate independently. One versioned write covers both
  // for 6.x profiles. A profile already migrated by ov-info2-v1 keeps its records choice.
  var MIG_INFO = 'yagobi.ovOne.info2', MIG_BOARD = 'yagobi.ovOne.board3';
  function migrateInfo2() { return Promise.resolve().then(migrateInfo).catch(function () {}).then(function () { migrating = null; }); }
  function migrateInfo() {
    function pending(k) { return localStorage.getItem(k) !== '1'; }
    if (!pending(MIG_INFO) && !pending(MIG_BOARD)) return;
    function done() { localStorage.setItem(MIG_INFO, '1'); localStorage.setItem(MIG_BOARD, '1'); }
    var off = stripOff(saved('yagobi.overlay'));
    function apply(source, retry) {
      if (source.locked) return;
      var c = source.cfg;
      if (c.on === false) { done(); return; }
      c.pieces = c.pieces || {};
      var pcs = c.pieces, before = JSON.stringify(pcs);
      // mig-off-v1 (QA upgrade check 12-23): a 6.0.42 user who had every overlay off keeps the records box off too. seedTxt
      // switched it on for them, so the box appeared in FM for someone who chose none. A saved pieces.info.on false is still
      // switched on below, on purpose (ov-info2-v1): 6.x saves held false as a lab default, so it does not show a choice.
      var original = (source.styleBase || c).pieces || {}, none = allOff(saved('yagobi.overlay'), saved(PREV));
      if (pending(MIG_INFO) && none && source.styleBase && typeof (original.info || {}).on !== 'boolean') pcs.info = Object.assign({}, pcs.info, { on: false });
      if (pending(MIG_BOARD)) {
        // Missing board defaults on. Carry an old opt-out explicitly when no choice exists.
        if (!off || typeof (original.board || {}).on !== 'boolean') pcs.board = Object.assign({}, pcs.board, { on: !off });
      }
      if (JSON.stringify(pcs) === before) { done(); return; }
      if (!/^[a-f0-9]{64}$/i.test(source.tag || '')) return;
      c.baseCfgTag = source.tag;
      var body = JSON.stringify(c);
      if (new TextEncoder().encode(body).length > 8192) return;
      return fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body })
        .then(function (r) { if (!r.ok && r.status !== 409) throw Error('save'); return r.json(); })
        .then(function (j) {
          if (j && j.conflict) { if (!retry) return readConfig().then(function (fresh) { return apply(fresh, true); }); return; }
          if (!j || j.ok === false || (!j.cfg && j.ok !== true)) return;
          done();
          if (Y.mods.infm && Y.mods.infm.refresh) Y.mods.infm.refresh();
        });
    }
    return readConfig().then(function (source) { return apply(source, false); });
  }
  // A notification from the editor is a read, never a migration or an implicit save.
  function reload() {
    if (saveWaits()) { S.readAgain = true; return; }
    var request = ++epoch;
    return readConfig().then(function (fresh) {
      if (request !== epoch || saveWaits()) return;
      base = fresh; S.gz = 0; loading = false;
      if (active()) redraw();
    }).catch(function () { if (request === epoch) loading = false; });
  }
  function begin() {
    S.fold = (+saved(FOLD) || 0) & 6;
    if (timer || flight.length || queued.length) return;
    var request = ++epoch;
    base = null; S.msg = ''; loading = true;
    migrate().then(readConfig).then(function (fresh) {
      if (request !== epoch) return;
      base = fresh; goalMirror(); S.msg = fresh.locked ? 'FM 안 표시가 꺼져 있어요' : '';
      // style-4-v1: someone on a style that left moves once to the one it merged into (the saved value changes, so FM follows)
      var gone = LOOK_MERGE[String(fresh.cfg.goallook || '').trim().toLowerCase()];
      if (gone && !fresh.locked && canFm()) moveLook = gone;
    }).catch(function () { if (request === epoch) S.msg = '⚠ FM 연결 확인'; }).then(function () {
      if (request === epoch) { loading = false; if (active()) redraw(); if (moveLook) { var to = moveLook; moveLook = ''; schedule({ style: to }, true); } }
    });
  }
  // dodge-v1: where FM's GOAL scene stands and how big it is, for the stage window ('moved' = the user put it somewhere else)
  function goalMirror() {
    if (!base) return;
    try { localStorage.setItem('yagobi.stage.goal', base.moved.indexOf('goal') >= 0 ? 'moved' : String(Math.round((+(base.sizes && base.sizes.goal) || 1) * 100))); } catch (e) { }
  }
  function canFm() { return !!base && !base.locked; }
  function piece(cfg, k) { return cfg && cfg.pieces && cfg.pieces[k] || {}; }
  // info-off-v1 (12-23, after jacob's "경기기록은 왜나오는거"): the 경기 기록 box starts OFF while the 정보판 is on (same figures twice);
  // someone who turned only the 정보판 off still gets the box, and a saved true / false always wins. Same rule as the core.
  function enabled(cfg, k) {
    if (k === 'info') { var io = piece(cfg, 'info').on; return io === true || (io !== false && piece(cfg, 'board').on === false); }
    return k === 'board' ? piece(cfg, k).on !== false : piece(cfg, k).on === true;
  }
  function live(cfg, k) { return !!(cfg && cfg.on === true && enabled(cfg, k)); }
  function applyLook(c, v) {
    var was = c.goallook, auto = was === 'g' && c.setchat === true && (typeof c.gAuto === 'boolean' ? c.gAuto : gAuto());
    if (v === 'g' && was !== 'g') { auto = c.setchat !== true; c.setchat = true; }
    else if (v !== 'g' && auto) c.setchat = false;
    c.gAuto = v === 'g' && auto; c.goallook = v;
  }
  // Replay only explicit edits, including on a conflict. Never resend an old config snapshot.
  function project(source, ops) {
    var cfg = source && ops.length ? copy(source.cfg) : source && source.cfg;
    var view = { cfg: cfg, web: {}, prev: K().prev(), resets: [], style: false };
    function any() { return IDS.some(function (k) { return enabled(cfg, k); }); }
    var keep = cfg && any(), edited = false;
    ops.forEach(function (op) {
      if (op.web) Object.assign(view.web, op.web);
      if (own(op, 'prev')) view.prev = op.prev;
      if (op.rsz) view.rsz = true;
      if (op.time || op.lang) view.keepPieces = true;
      if (own(op, 'testGoal')) view.testGoal = !!op.testGoal;
      if (own(op, 'arrange')) view.arrange = !!op.arrange;
      if (op.goalSize) view.goalSize = op.goalSize;
      if (op.see) view.see = Object.assign(view.see || {}, op.see);
      if (op.goalReset) { view.rszGoal = true; view.goalSize = 0; if (view.resets.indexOf('goal') < 0) view.resets.push('goal'); }   // size-all-v1: 'first size' for the in-FM pieces too
      if (!cfg) return;
      if (op.style) { applyLook(cfg, op.style); view.style = true; }
      if (op.fm || op.place || op.board || op.where || op.scorer || op.time || op.lang) { edited = true; cfg.pieces = cfg.pieces || {}; }
      // ov-time-v1: whole seconds per piece (pieces.board.rot = the board's turn, pieces.<id>.hold = how long it stays); null = first value again
      if (op.time) Object.keys(op.time).forEach(function (k) {
        var f = k === 'board' ? 'rot' : 'hold', p = cfg.pieces[k] = Object.assign({}, cfg.pieces[k]);
        if (op.time[k] == null && k === 'board' && piece(cfg, 'info').rot != null) p[f] = TIMES[0][5];   // board-old-v1: taking it out would bring the old value back
        else if (op.time[k] == null) delete p[f]; else p[f] = op.time[k];
      });
      // ov-studio-v1: single fields by path ([['pieces.scorer.season', false], …]); undefined takes the field out again
      if (op.put) op.put.forEach(function (one) {
        var at = one[0].split('.'), last = at.pop(), o = cfg;
        at.forEach(function (n) { o[n] = obj(o[n]) ? o[n] : {}; o = o[n]; });
        if (one[1] === undefined) delete o[last]; else o[last] = one[1];
        if (one[0] === 'goallook') view.style = true;
      });
      if (op.mo) cfg.ui = Object.assign({}, cfg.ui, op.mo);
      if (op.moReset) { view.rszMo = true; MO_ID.forEach(function (k) { if (view.resets.indexOf(k) < 0) view.resets.push(k); }); }
      if (op.goal) { edited = true; Y.mods.goalpick.apply(cfg, op.goal); }   // goal-foe-v1
      if (op.lang) cfg.pieces.goal = Object.assign({}, cfg.pieces.goal, { lang: op.lang });
      // goal-size-v1 (jacob 12-23 "가운데 goal 이거도 위치조정이나 사이즈 조절 가능하게"): nothing of it is kept in the config. The size
      // goes as a one-shot setSize {goal: percent} (the core writes it where a drag inside FM writes too, and reports it back as
      // sizes.goal), the sample GOAL as a one-shot testGoal true / false, 처음 값으로 as resetPlace + resetSize.
      if (op.board) cfg.pieces.board = Object.assign({}, cfg.pieces.board, op.board);
      if (op.scorer) cfg.pieces.scorer = Object.assign({}, cfg.pieces.scorer, op.scorer);
      if (op.where) cfg.pieces.cap = Object.assign({}, cfg.pieces.cap, { where: op.where });
      if (op.fm) Object.keys(op.fm).forEach(function (k) {
        cfg.pieces[k] = cfg.pieces[k] || {}; cfg.pieces[k].on = op.fm[k];
      });
      if (own(op, 'master')) cfg.on = op.master;
      if (op.place) {
        var k = op.place, p = cfg.pieces[k] = cfg.pieces[k] || {};
        p.place = op.value; if (k === 'scorer') p.place7 = op.value;
        if (view.resets.indexOf(k) < 0) view.resets.push(k);
      }
    });
    if (edited && (keep || any())) {
      cfg.ui = cfg.ui || {};
      if (typeof cfg.ui.quick !== 'boolean') cfg.ui.quick = true;
    }
    return view;
  }
  function current() { return project(base, flight.concat(queued)); }
  function web(v, k) {
    return own(v.web, k) ? v.web[k] : K().is(k);
  }
  function inFm(v, k) { return canFm() && !!FM[k] && live(v.cfg, k); }
  // rec-3way-v1 (jacob 12-23 "지금이 디폴트로 하고(야고비) 원하면 다 따로 뺄 수도 있게"): 경기 기록 and 선수 기록 each sit on top of the fan
  // chat (default), apart inside FM, or nowhere. Same names as the windows read: yagobi.fanchat rec / pp, not false = on top of the chat;
  // apart = that false and pieces.info / pieces.pp on. Picking 채팅 위 also writes the FM piece off, so closing the chat pops no box up.
  var REC = { info: 'rec', pp: 'pp' };
  function fcGet() { try { return JSON.parse(localStorage.getItem('yagobi.fanchat') || '{}') || {}; } catch (e) { return {}; } }
  function recAt(v, k) { return fcGet()[REC[k]] !== false ? 'chat' : inFm(v, k) ? 'solo' : 'off'; }
  function recSet(v, k, to) {
    if (to === 'solo' && !canFm()) return;
    try { var c = fcGet(); c[REC[k]] = to === 'chat'; localStorage.setItem('yagobi.fanchat', JSON.stringify(c)); } catch (e) { }
    if (canFm() && (to === 'solo') !== (piece(v.cfg, k).on === true)) { var op = { fm: {} }; op.fm[k] = to === 'solo'; if (to === 'solo') op.master = true; schedule(op, true); }
  }
  function checked(v, k) { if (own(REC, k)) { var at = recAt(v, k); return at === 'solo' || (at === 'chat' && web(v, 'on')); } return inFm(v, k) || (own(DET, k) && web(v, k)); }
  function count(v, rows) { return rows.filter(function (r) { return checked(v, r[0]); }).length; }
  function total(v) { return G.reduce(function (n, g) { return n + count(v, g[1]); }, 0); }
  function writeWeb(values) {
    WEB.forEach(function (k) { if (own(values, k)) K().set(k, !!values[k]); });
  }
  function broadcast(c) {
    var next = { goallook: c.goallook, setchat: c.setchat === true, clubcol: c.clubcol === true, gAuto: c.gAuto === true };
    gAuto(next.gAuto);
    try { if (Y.matchSet) Y.matchSet.accept(next); } catch (e) { }
    try { var bc = new BroadcastChannel('yagobi.infm.matchSet'); bc.postMessage(next); bc.close(); } catch (e) { }
  }
  // save-now-v1 (PC 12-22: a look switch pressed at the final whistle never reached FM): one-press choices save at once,
  // and a save still waiting goes out when the window is hidden or closed (see saveWaits / flushNow).
  var moveLook = '';
  function schedule(op, now) {
    queued.push(op); S.msg = '저장 중…';
    clearTimeout(timer); timer = setTimeout(flush, now ? 0 : 450);
  }
  function saveWaits() { return !!(timer || flight.length || queued.length); }
  function flushNow() { if (timer) { clearTimeout(timer); flush(); } }
  function flush() {
    timer = 0;
    if (flight.length || !queued.length) return;
    flight = queued; queued = [];
    var latest, posted = false, attemptedUndo = false, oldPrev = K().prev();
    function send(fresh, retry) {
      latest = fresh;
      if (fresh.locked) throw Error('read');
      var v = project(fresh, flight), payload = copy(v.cfg);
      var styleOnly = fresh.styleBase && flight.every(function (op) { return !!op.style; });
      if (styleOnly) {
        payload = copy(fresh.styleBase);
        flight.forEach(function (op) { applyLook(payload, op.style); });
      }
      if (v.resets.length) payload.resetPlace = v.resets.length === 1 ? v.resets[0] : v.resets;
      if (v.rsz) {
        payload.resetSize = ['board', 'cap', 'info', 'pp', 'goal', 'scorer', 'subcard', 'pktrack'].concat(MO_ID);
        payload.resetPlace = payload.resetSize.concat('quick', 'cast');   // free-place-v1: '처음 자리 · 크기' put back the sizes only; a piece may stand anywhere now, so its place goes back too
      } else if (v.rszMo) payload.resetSize = MO_ID;
      else if (v.rszGoal) payload.resetSize = ['goal'];
      if (v.goalSize) payload.setSize = { goal: v.goalSize };
      if (v.see) payload.setAlpha = v.see;
      if (typeof v.testGoal === 'boolean') payload.testGoal = v.testGoal;
      if (typeof v.arrange === 'boolean') {
        // A one-shot request must not materialise a legacy TXT profile into JSON.
        if (flight.every(function (op) { return Object.keys(op).length === 1 && own(op, 'arrange'); })) payload = {};
        payload.arrange = v.arrange;
      }
      if (/^[a-f0-9]{64}$/i.test(fresh.tag || '')) payload.baseCfgTag = fresh.tag;
      var body = JSON.stringify(payload);
      if (new TextEncoder().encode(body).length > 8192) throw Error('size');
      var undo = flight.some(function (op) { return !!op.prev; });
      if (undo && v.prev) {
        if (!store(PREV, v.prev)) throw Error('storage');
        attemptedUndo = true;
      }
      posted = true;
      return fetch(API, { method: 'POST', keepalive: true, headers: { 'Content-Type': 'application/json' }, body: body })
        .then(function (r) { if (!r.ok && r.status !== 409) throw Error('save'); return r.json(); })
        .then(function (j) {
          if (j && j.conflict) {
            posted = false;
            if (retry) throw Error('conflict');
            return readConfig().then(function (fresh) { return send(fresh, true); });
          }
          if (!j || j.ok === false) { posted = false; throw Error('save'); }
          base = { cfg: !styleOnly && obj(j.cfg) ? j.cfg : v.cfg, tag: j.cfgTag, locked: false,
            moved: Array.isArray(j.moved) ? j.moved : fresh.moved.filter(function (k) { return v.resets.indexOf(k) < 0; }),
            sizes: obj(j.sizes) ? j.sizes : fresh.sizes || {}, sees: obj(j.alphas) ? percents(j.alphas) : Object.assign({}, fresh.sees, v.see), testGoal: typeof j.testGoal === 'boolean' ? j.testGoal : !!fresh.testGoal };
          goalMirror();
          writeWeb(v.web);
          if (arranging() && flight.some(function (op) { return !own(op, 'arrange'); })) {
            try { localStorage.setItem('yagobi.arrange.reload', String(Date.now())); } catch (_) { }
          }
          if (flight.some(function (op) { return own(op, 'prev'); })) store(PREV, v.prev);
          if (v.style) broadcast(base.cfg);
          try { if (Y.mods.infm && Y.mods.infm.refresh) Y.mods.infm.refresh(); } catch (e) { }
          S.msg = '✓ 저장했어요';
          // goal-size-v1c: the core may keep another size than the one asked for (small screens stop higher, some 중계 스타일 stop at
          // 80 %), so what it really kept is read back and shown; the same read tells whether the sample GOAL is up
          if (v.goalSize || v.rszGoal || typeof v.testGoal === 'boolean') {
            return readConfig().then(function (now) { base.sizes = now.sizes || {}; base.testGoal = !!now.testGoal; goalMirror(); S.gz = 0; S.tg = null; }).catch(function () { });
          }
        });
    }
    readConfig().then(function (fresh) { return send(fresh, false); }).catch(function (err) {
      if (attemptedUndo && !posted) store(PREV, oldPrev);
      base = !posted && latest ? latest : null;
      S.msg = err.message === 'storage' ? '⚠ 이전 설정을 기억하지 못했어요' : err.message === 'size' ? '⚠ 설정 용량 초과' : err.message === 'conflict' ? '⚠ 다시 선택해 주세요' : '⚠ FM 연결 확인';
    }).then(function () {
      flight = [];
      if (queued.length) { S.msg = '저장 중…'; if (!timer) flush(); }
      else if (S.readAgain) { S.readAgain = false; reload(); }
      if (active()) redraw();
    });
  }
  function toggleRow(v, k) {
    var on = !checked(v, k), op = {};
    if (own(FM, k)) {
      if (!canFm()) return;
      op.fm = {}; op.fm[k] = on;
      if (on) op.master = true;
    } else if (k === 'on') op.web = { on: on };
    else return;
    if (on) op.prev = null;
    if (op.fm || flight.length || queued.length) schedule(op);
    else { writeWeb(op.web); if (on) store(PREV, null); }
  }
  function bulk(v, off) {
    var p = v.prev, op = { web: {}, prev: null };
    if (loading) return;
    if (off) {
      if (!total(v)) return;
      p = op.prev = { version: 3, on: web(v, 'on') };
      op.web.on = false;
      if (canFm()) {
        p.fm = { on: v.cfg.on === true, pieces: {} }; op.fm = {};
        IDS.forEach(function (k) { p.fm.pieces[k] = enabled(v.cfg, k); op.fm[k] = false; });
      }
    } else {
      if (!obj(p)) p = { on: true };
      op.web.on = p.on === true;
      var legacy = p.version !== 3 && (p.pp || p.goal || p.fj || p.cap || p.gslive);
      if (obj(p.fm) && obj(p.fm.pieces) || legacy) {
        if (!canFm()) return;
        op.master = !!legacy || p.fm.on === true; op.fm = {};
        if (p.fm && p.fm.pieces) IDS.forEach(function (k) { op.fm[k] = p.fm.pieces[k] === true; });
        if (legacy) ['pp', 'goal', 'fj', 'cap', 'gslive'].forEach(function (k) {
          if (p[k] === true) op.fm[k === 'fj' ? 'scorer' : k === 'gslive' ? 'board' : k] = true;
        });
      }
    }
    if (op.fm || queued.length || flight.length) schedule(op);
    else {
      if (off && !store(PREV, p)) { S.msg = '⚠ 이전 설정을 기억하지 못했어요'; return; }
      writeWeb(op.web); if (!off) store(PREV, null);
    }
  }
  // style-4-v1 (jacob 12-23 "중계스타일도 정리해야하나", picked A): four styles stay; the near-twins move to the one they look like.
  // The style and a worn 오버레이 테마 are one choice now (a worn theme always won, piece by piece), so they sit in one row.
  var LOOKS = [['h', '방송 유리판', '유리판'], ['a', '클럽 임팩트', '클럽'], ['e', '골 특보', '골특보'], ['c', '나이트 매치', '나이트']];
  var LOOK_MERGE = { d: 'c', g: 'c', f: 'a', b: 'e' };
  function lookId(raw) { var id = String(raw || '').trim().toLowerCase(); id = LOOK_MERGE[id] || id; return LOOKS.some(function (l) { return l[0] === id; }) ? id : 'h'; }
  function themesMine() { var m = shopMod(); return m ? (m.mine(['ovset']).ovset || []).filter(function (it) { return !/\.base$/.test(it.key); }) : []; }
  function styleHtml(v) {
    var cur = lookId(v.cfg && v.cfg.goallook || document.documentElement.getAttribute('data-yg-set'));   // look-norm-v1: same rule as FM (InFmPush.ParseGoalLook) and mod-infmset normGoalLook
    var mine = themesMine(), worn = mine.some(function (it) { return it.wear; });
    return '<div class="ovk-st" role="group" aria-label="중계 모양">' + LOOKS.map(function (l) {
      var on = !worn && cur === l[0];
      return '<button type="button" data-ovkst="' + l[0] + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on +
        '" title="' + l[1] + '"' + (!canFm() ? ' disabled' : '') + '><b class="ovk-lk lk-' + l[0] + '"></b><span>' + l[1] + '</span></button>';
    }).join('') + mine.map(function (it) {
      return '<button type="button" data-ovkwear="' + esc(it.key) + '" class="th' + (it.wear ? ' on' : '') + '" aria-pressed="' + !!it.wear + '" title="' + esc(it.name) + ' · 내 테마"><em>내 테마</em><span>' + esc(it.name) + '</span></button>';
    }).join('') + '</div>';
  }
  // ov-set-a-v1 (jacob 12-22 "오버레이 설정도 새로 리뉴얼 · 더 쓰기 편하고 · 필요없는 거 없애고 · 보기 쉽게", picked A):
  // one look switch on top (새 모양 = Yagobi window / FM 안), a small screen map, six switches, the rest folded.
  function stageGet(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function stageDel(keys) { try { keys.forEach(function (k) { localStorage.removeItem(k); }); } catch (e) { } }
  function webHost() { try { return !!(window.chrome && window.chrome.webview); } catch (e) { return false; } }   // web-host-v1: no Yagobi window = the core keeps the FM look
  // per-piece-v1 (jacob 12-22 "하나하나 fm안 - 웹 정할 수 있게 · 지금은 일괄"): 정보판 · 비서 · 득점 카드 each pick 웹 / FM on their row;
  // the two big buttons stay as "all at once". Same rules as the core (ReportPanel.InFmGoal): the board decides for itself, the scorer
  // card and the 비서 line can be on the web only while the board is (its window draws them); cap.where 'solo' = the FM caption, apart.
  // per-piece-v2: each piece stands alone (the core and the stage window now open for a single web piece): the scorer card follows the
  // board only while unset; the 비서 line is web on 'chat', FM on 'solo', and on 'board' it goes where the board is.
  // start-fm-v1 (jacob 12-24 "기본세팅을 게임 안으로 · 채팅빼고"): the core names the pieces that start inside FM (startFm), and a piece nobody put
  // anywhere is there. Same rule as InFmCfg.WebSides: a picked board takes the unset ones along, a saved side always wins.
  var START = [];
  function startFm(k) { return START.indexOf(k) >= 0 || !webHost(); }
  function side(v, k) {
    var w = piece(v.cfg, 'board').web, picked = w === true || w === false, bw = picked ? w : stageGet('yagobi.stage.where') === 'chat' && webHost() || !startFm('board');
    if (k === 'board') return bw ? 'web' : 'fm';
    if (k === 'scorer') { var sw = piece(v.cfg, 'scorer').web; return (sw === true || sw === false ? sw : picked ? bw : !startFm('scorer')) ? 'web' : 'fm'; }
    var where = piece(v.cfg, 'cap').where;
    if (where === 'chat' || where === 'solo') return where === 'chat' ? 'web' : 'fm';
    return (picked ? bw : stageGet('yagobi.stage.cap') === 'chat' && webHost() || !startFm('cap')) ? 'web' : 'fm';
  }
  var TWIN = ['board', 'cap', 'scorer'];
  function lookMode(v) {
    var n = TWIN.filter(function (k) { return side(v, k) === 'web'; }).length;
    return n === 3 ? 'web' : n ? 'mix' : 'fm';
  }
  // cap-place-v1 (jacob 12-22 "비서 따로 못떼나"): the FM caption keeps its place in cap.where (solo|board);
  // the web caption keeps it in yagobi.stage.cap ('board' = under the board), because cap.where 'solo' means the FM caption.
  function capSplit(v) { return side(v, 'cap') !== side(v, 'board') || (side(v, 'cap') === 'web' ? stageGet('yagobi.stage.cap') !== 'board' : piece(v.cfg, 'cap').where === 'solo'); }
  function stageCap(split) { try { if (split) localStorage.removeItem('yagobi.stage.cap'); else localStorage.setItem('yagobi.stage.cap', 'board'); } catch (e) { } }
  // start-fm-v1: '팬 채팅 맨 위' is a web place, so a 비서 line put inside FM gives it up
  function leaveChat() { if (stageGet('yagobi.stage.cap') === 'chat') stageDel(['yagobi.stage.cap']); }
  // board-one-v1 (jacob 12-24 '정보+비서 말', A 얼굴 옆 두 줄): cap.where 'one' = 정보판 and 비서 on one plate, FM only; a web board reads it as 'board'
  function capOne(v) { return piece(v.cfg, 'cap').where === 'one' && side(v, 'cap') === 'fm' && side(v, 'board') === 'fm'; }
  // 'board' in cap.where means "where the board is", so the board and the scorer card are pinned where they are now
  function pinned(v, where) { return { board: { web: side(v, 'board') === 'web' }, scorer: { web: side(v, 'scorer') === 'web' }, where: where }; }
  function modeHtml(v) {
    var m = lookMode(v), no = !canFm() ? ' disabled' : '';
    return '<div class="ovk-at"><span>보이는 곳</span><div class="ovk-pc" role="group" aria-label="한꺼번에 바꾸기">' + [['fm', 'FM 안', '정보판 · 비서 · 득점 카드를 모두 FM 안으로 (더 가벼움)'], ['web', '야고비 창', '정보판 · 비서 · 득점 카드를 모두 야고비 창으로']].map(function (r) {
      return '<button type="button" data-ovkmode="' + r[0] + '" class="' + (m === r[0] ? 'on' : '') + '" aria-pressed="' + (m === r[0]) + '" title="' + r[2] + '"' + no + '>' + r[1] + '</button>';
    }).join('') + '</div><small>' + (!canFm() ? need() + ' · 지금은 팬 채팅만' : m === 'mix' ? '조각마다 따로 골랐어요' : '') + '</small></div>';
  }
  // ov-pre-v1 (jacob 12-24 09:26 KST "A+b"), ov-amount-v1 (jacob 12-26 22:46 KST, card "A. 적게, 보통, 많이"): 적게 / 보통 / 많이 set everything a match shows
  // at once, and each of six groups can have its own amount. A level is a flat list of values, so that what is saved can be compared with it.
  // No place, size, look or window choice is touched. What the user had before is kept and comes back with one press. Never picked by itself.
  var PRE = [
    ['lite', '적게', '꼭 필요한 것만', 'low', '골과 꼭 필요한 것만. 장면 그래픽은 한 경기에 4번까지'],
    ['std', '보통', '알맞게', 'mid', '팬 채팅과 장면 그래픽을 알맞게. 한 경기에 10번까지'],
    ['rich', '많이', '전부 다', 'high', '선수 기록과 교체 카드까지 모두. 한 경기에 20번까지']];
  var GRP = [['goal', '골 순간'], ['shot', '슛과 선수'], ['flow', '흐름과 전술'], ['board', '정보판과 비서'], ['chat', '팬 채팅'], ['season', '경기 앞뒤와 시즌']], LEV = [['off', '끄기'], ['low', '적게'], ['mid', '보통'], ['high', '많이']];
  // Which group a broadcast graphic is in: the same lists as CastAmount.cs. Without a name here it belongs to 흐름과 전술.
  var CASTG = { goal: 'long,board,film,path,ghost,hard,lead', shot: 'free,wall,sprint,again,dribble,score,open,chase,mouth,keeper,one,tail,pen,offside,bat,miss,clutch,pull,cross', season: 'duel,climb,race' };
  function castGrp(k) { return ['goal', 'shot', 'season'].filter(function (g) { return (',' + CASTG[g] + ',').indexOf(',' + k + ',') >= 0; })[0] || 'flow'; }
  function castOf(g) { var out = []; CAST.forEach(function (r) { r[1].forEach(function (x) { if (castGrp(x[0]) === g) out.push(x[0]); }); }); return out; }
  function pickOf(g, list) { list = String(list).split(','); return castOf(g).filter(function (k) { return list.indexOf(k) >= 0; }).join(','); }
  var CASTL = {
    goal: ['', 'long,path', 'long,film,path,hard,lead', 'long,film,path,ghost,hard,lead'],
    shot: ['', 'free,again,one,pen,clutch', 'free,again,one,pen,clutch,wall,open,mouth,score,keeper,bat,miss,offside', CASTG.shot],
    flow: ['', 'point,turn', 'xi,point,turn,tower,run,combo,count,back,best,after', 'xi,dir,point,turn,tower,run,combo,count,back,best,after,siege,over,more'],
    season: ['', 'duel', 'duel,climb,race', 'duel,climb,race'] };
  var CAPS = { shot: [0, 3, 6, 12], flow: [0, 1, 4, 8] };
  function want(g, l) {
    var i = l === 'off' ? 0 : l === 'low' ? 1 : l === 'mid' ? 2 : 3, o = {};
    if (CASTL[g]) o['c_' + g] = pickOf(g, CASTL[g][i]);
    if (CAPS[g]) o['m_' + g] = CAPS[g][i];
    if (g === 'goal') { o.goal = o.scorer = i > 0; }
    if (g === 'board') { o.board = o.cap = i > 0; o.subcard = o.pktrack = i > 2; o.infoAt = i ? 'chat' : 'off'; o.ppAt = i > 2 ? 'solo' : i ? 'chat' : 'off'; if (i) { o.rot = [0, 12, 8, 5][i]; o.freq = ['', 'goal', 'normal', 'chatty'][i]; } }
    if (g === 'chat') { o.chat = i > 0; if (i) { o.ovn = ['', '10', '17', '24'][i]; o.fcball = i > 1; } }
    if (g === 'season') { o.notice = i > 0; o.mcard = i > 1; o.mooff = i > 1 ? '' : MO.map(function (r) { return r[0]; }).filter(function (k) { return !i || !/^(cup|mom|win)$/.test(k); }).sort().join(','); }
    return o;
  }
  // the whole choice of 적게: no fan chat, as before
  function preWant(l) { return GRP.reduce(function (o, g) { return Object.assign(o, want(g[0], l === 'low' && g[0] === 'chat' ? 'off' : l)); }, {}); }
  var MINE = 'yagobi.ovpre.mine', ASK = 'yagobi.ovpre.ask', LASTPRE = 'yagobi.ovpre.last', FMS = ['board', 'cap', 'scorer', 'goal', 'subcard', 'pktrack', 'mcard', 'notice'];
  function coachFreq(to) {
    var c = saved('yagobi.coach'); c = obj(c) ? c : {};
    if (to && to !== c.freq) { c.freq = to; store('yagobi.coach', c); }
    return ['off', 'goal', 'normal', 'often', 'chatty'].indexOf(c.freq) >= 0 ? c.freq : 'normal';
  }
  function capOf(v, g) { var m = new RegExp('(?:^|,)' + g + ':(\\d+)').exec(v.cfg && v.cfg.ui && v.cfg.ui.castmax || ''); return m ? +m[1] : null; }
  // the whole choice in one flat object: pieces in FM's file, graphics and their caps, the board's turn, the fan chat, where the two record boards sit, how much the 비서 says
  function preNow(v) {
    var o = { rot: timeOf(v, TIMES[0]), chat: web(v, 'on'), freq: coachFreq(), infoAt: recAt(v, 'info'), ppAt: recAt(v, 'pp'), ovn: K().cur('ovn'), fcball: popIs('fcball'), mooff: moOff(v).sort().join(',') }, on = castOn(v).join(',');
    FMS.forEach(function (k) { o[k] = inFm(v, k); });
    Object.keys(CASTL).forEach(function (g) { o['c_' + g] = pickOf(g, on); }); Object.keys(CAPS).forEach(function (g) { o['m_' + g] = capOf(v, g); });
    return o;
  }
  // The two lines of the chat's small look have no number of lines to choose; a scoreboard GOAL is a look and no amount.
  function same(a, b) { return Object.keys(a).every(function (k) { return a[k] === b[k] || k === 'ovn' && b[k] === '2' || k === 'c_goal' && a[k] && a[k] === b[k].replace(/,?board\b/, '').replace(/^,/, ''); }); }
  function levelOf(now, g) { var l = LEV.filter(function (r) { return same(want(g, r[0]), now); })[0]; return l ? l[0] : ''; }
  // [id, how many groups are other than that amount]: exactly it, or the last pick with one or two groups changed; ['', 0] = made by hand
  function preNear(v) {
    if (!canFm()) return ['', 0];
    var now = preNow(v), last = stageGet(LASTPRE), all = PRE.map(function (r) { return [r[0], GRP.filter(function (g) { return !same(want(g[0], r[3] === 'low' && g[0] === 'chat' ? 'off' : r[3]), now); }).length]; });
    return all.filter(function (r) { return !r[1]; })[0] || all.filter(function (r) { return r[0] === last && r[1] < 3; })[0] || ['', 0];
  }
  function preOf(v) { var n = preNear(v); return n[1] ? '' : n[0]; }
  // w = the whole choice, or only the values of one group. A choice kept before ov-amount-v1 has no graphics in it: those become as they were then, all of them and no cap.
  function preSet(v, w) {
    var fm = {}, c = fcGet(), mo = {}, op = { fm: fm }, old = own(w, 'rot') && own(w, 'goal') && !own(w, 'c_goal'), cast = castOn(v), has = false, caps = {}, any = false;
    FMS.forEach(function (k) { if (own(w, k)) { fm[k] = !!w[k]; any = any || fm[k]; } });
    if (own(w, 'infoAt')) { fm.info = w.infoAt === 'solo'; fm.pp = w.ppAt === 'solo'; c.rec = w.infoAt === 'chat'; c.pp = w.ppAt === 'chat'; store('yagobi.fanchat', c); any = any || fm.info || fm.pp; }
    if (w.freq) coachFreq(w.freq);
    Object.keys(CASTL).forEach(function (g) { if (own(w, 'c_' + g)) { has = true; cast = cast.filter(function (k) { return castGrp(k) !== g || g === 'goal' && k === 'board' && w.c_goal; }).concat(w['c_' + g].split(',').filter(Boolean)); if (w['c_' + g]) any = true; } });
    if (has) mo.cast = castText(cast);
    Object.keys(CAPS).forEach(function (g) { var n = own(w, 'm_' + g) ? w['m_' + g] : capOf(v, g); if (own(w, 'm_' + g)) caps.on = 1; if (n != null) caps[g] = g + ':' + n; });
    if (caps.on) mo.castmax = [caps.shot, caps.flow].filter(Boolean).join(',');
    if (old) { mo.cast = CAST_FIRST + ',v2,v3,v4'; mo.castmax = ''; }
    if (own(w, 'mooff')) mo.mooff = w.mooff;
    if (own(w, 'rot')) op.time = { board: w.rot === TIMES[0][5] ? null : w.rot };
    if (own(w, 'fcball')) popSet('fcball', w.fcball);
    if (own(w, 'ovn') && w.ovn !== '2' && w.ovn !== K().cur('ovn')) K().opt('ovn', w.ovn);
    if (own(w, 'chat')) op.web = { on: !!w.chat };
    if (Object.keys(mo).length) op.mo = mo;
    if (any) { op.master = true; op.prev = null; }
    schedule(op, true); if (op.time) timeMirror(current());
  }
  function castText(list) { list = list.filter(function (k, i) { return !/^v[234]$/.test(k) && k !== 'none' && list.indexOf(k) === i; }); return list.length ? list.join(',') + ',v2,v3,v4' : 'none'; }
  // Things outside FM's file: a key of their own ('off' = off), the chat that follows the ball in the chat's own settings
  function popIs(k) { return k === 'fcball' ? fcGet().ball !== false : stageGet('yagobi.pop.' + k) !== 'off'; }
  function popSet(k, on) { if (k === 'fcball') { var c = fcGet(); if (on) delete c.ball; else c.ball = false; store('yagobi.fanchat', c); return; } try { if (on) localStorage.removeItem('yagobi.pop.' + k); else localStorage.setItem('yagobi.pop.' + k, 'off'); } catch (e) { } }
  function prePick(v, id) {
    if (!canFm()) return;
    var mine = saved(MINE), hit = PRE.filter(function (r) { return r[0] === id; })[0];
    if (id === 'mine') { if (obj(mine)) { stageDel([LASTPRE]); preSet(v, mine); } return; }
    if (!hit) return;
    // Made by hand: kept, so one press brings it back. One amount with a small change on it does not push out what was there before.
    var near = preNear(v), was = obj(mine) && !own(mine, 'c_goal') && preOld(v);
    if (total(v) && !was && (!near[0] || near[1] && !obj(mine))) store(MINE, preNow(v));
    try { localStorage.setItem(LASTPRE, id); } catch (e) { }
    preSet(v, preWant(hit[3]));
  }
  // One of the three of before ov-amount-v1, untouched: then what was kept as '내 설정' is still the user's own.
  function preOld(v) {
    var now = preNow(v);
    return [[12, false, 'goal', false, 'chat'], [8, true, 'normal', false, 'chat'], [5, true, 'chatty', true, 'solo']].some(function (p) {
      return same({ rot: p[0], chat: p[1], freq: p[2], infoAt: 'chat', ppAt: p[4], board: true, cap: true, scorer: true, goal: true, subcard: p[3], pktrack: p[3] }, now); });
  }
  function grpSet(v, g, l) {   // l = an amount, or 'all': every single one of the group, but not the scoreboard GOAL, which is a look instead of the big one
    if (!canFm()) return;
    var w = want(g, l === 'all' ? 'high' : l);
    if (l === 'all' && CASTL[g]) w['c_' + g] = castOf(g).filter(function (k) { return k !== 'board'; }).join(',');
    preSet(v, w);
  }
  // One graphic on or off. The first one switched on again in a group that is off gets the smallest amount: with none left it would never come.
  function castFlip(v, k, on) {
    var cl = castOn(v).filter(function (x) { return x !== k; }), g = castGrp(k), mo = { cast: castText(on ? cl.concat(k) : cl) };
    if (on && k !== 'pen' && capOf(v, g) === 0) mo.castmax = String(v.cfg.ui.castmax).replace(g + ':0', g + ':' + CAPS[g][1]);
    return mo;
  }
  function lessOf(v) { return String(v.cfg && v.cfg.ui && v.cfg.ui.castless || '').split(',').filter(Boolean); }
  // What the strip on a card in FM does as well: 'off' = not any more, 'less' = once a match, 'on' = as often as before
  function castHow(v, k, to) {
    if (!canFm()) return;
    var L = lessOf(v).filter(function (x) { return x !== k; }), mo = castFlip(v, k, to !== 'off');
    mo.castless = (to === 'less' ? L.concat(k) : L).join(','); schedule({ mo: mo }, true);
  }
  function preBtns(cur, attr, no) {
    return PRE.map(function (r) {
      return '<button type="button" ' + attr + '="' + r[0] + '" class="p-' + r[0] + (cur === r[0] ? ' on' : '') + '" aria-pressed="' + (cur === r[0]) + '" title="' + r[4] + '"' + no +
        '><i aria-hidden="true"><u></u><u></u><u></u></i><b>' + r[1] + '</b><small>' + r[2] + '</small></button>'; }).join('');
  }
  function preHtml(v) {
    var near = preNear(v), cur = near[0], mine = saved(MINE), isMine = obj(mine) && canFm() && same(mine, preNow(v)), no = !canFm() ? ' disabled' : '';
    return '<div class="ovk-pre" role="group" aria-label="한 번에 고르기">' + preBtns(cur, 'data-ovkpre', no) + '</div><p class="ovk-note ovk-prn">' +
      (!canFm() ? need() + ' · 그때 고를 수 있어요' : cur ? near[1] ? near[1] + '가지를 따로 바꿨어요' : PRE.filter(function (r) { return r[0] === cur; })[0][4] : '쓰던 설정으로 보는 중') +
      (obj(mine) && !isMine && cur ? '<button type="button" data-ovkpre="mine">↺ 쓰던 설정으로</button>' : '') + '</p>';
  }
  // ov-pre-ask-v1 (same pick, "b"): a brand-new install is asked once, over FM at its first match. No answer in a minute = the first look stays.
  function askWaits() { return stageGet(ASK) === '1'; }
  function askDone() { stageDel([ASK]); S.askAt = 0; }
  function askHtml() {
    return '<div class="ovk ovk-a ovk-ask" role="dialog" aria-label="경기 화면 고르기"><div class="ovk-h"><div><b>경기 화면, 얼마나 보여드릴까요?</b><small>나중에 오버레이 설정에서 바꿀 수 있어요</small></div>' +
      '<button type="button" class="ovk-x" data-ovkask="" aria-label="닫기">✕</button></div><div class="ovk-pre">' + preBtns(preOf(current()), 'data-ovkask', '') + '</div></div>';
  }
  // ov-set-show-v1 (jacob 12-23 "오버레이설정은 저거 누르면 어떤식으로 바뀌는지 보여주는 화면 넣자" · "경기기록은 왜 나오는거"): the picture draws every
  // piece as a small sketch of itself where it sits, names what the pointer is on (what it is, when it comes, how long), pulses it,
  // and on the 시간 page plays the times three times faster. Pieces that only come for a moment appear while they are pointed at.
  var MAP = { board: [33, 4, 34, 15, '정보판'], scorer: [2, 17, 27, 20, '득점 카드'], goal: [35, 40, 30, 17, '골 연출'], info: [73, 14, 25, 21, '경기 기록'], pp: [73, 17, 25, 30, '선수 기록'], on: [75, 58, 23, 38, '팬 채팅'],
    mcard: [73, 14, 25, 21, '경기 카드'], notice: [2, 42, 27, 12, '짧은 알림'], subcard: [2, 58, 27, 14, '교체 카드'], pktrack: [35, 62, 30, 12, '승부차기'] };
  var GHOST = ['mcard', 'notice', 'subcard', 'pktrack'];
  var ART = { board: '<s class="a-row"><u></u><b></b><u></u></s>', cap: '<s class="a-face"><u></u><u></u></s>', scorer: '<s class="a-face"><u></u><u></u><u></u></s>', goal: '<s class="a-goal">GOAL!</s>',
    info: '<s class="a-bars"><u></u><u></u><u></u></s>', pp: '<s class="a-list"><u></u><u></u><u></u><u></u></s>', on: '<s class="a-chat"><u></u><u></u><u></u><u></u></s>',
    mcard: '<s class="a-bars"><u></u><u></u></s>', notice: '<s class="a-face"><u></u></s>', subcard: '<s class="a-list"><u></u><u></u></s>', pktrack: '<s class="a-row"><u></u><b></b><u></u></s>' };
  function pieceName(k) { return k === 'cap' ? '비서 말' : (MAP[k] || [])[4] || name(k); }
  function pieceSide(v, k) { return k === 'on' || (own(REC, k) && recAt(v, k) !== 'solo') ? 'web' : TWIN.indexOf(k) >= 0 ? side(v, k) : 'fm'; }
  // ov-set-real-v1 (12-23, after jacob's "누르면 어떤식으로 바뀌는지 보여주는 화면"): under the map the piece the pointer is on is shown as it
  // really looks: photographs of the real web pieces (mod-ovckart.js, read once when first needed), the worn concept theme's own
  // pictures (mod-ovtart*.js, the shop's), and a drawing only where no photograph exists yet (pieces only FM draws).
  var artAsk = {}, THEMED = /^(manga|arcade|depart|najeon|jersey|alley|snack|bill|groovy|crst|hanji|pure|dlab|metro|isle|nova|fcut|term|duel|frost|medal|debut|note|pixel|knit|docu|tifo|tick)$/, TPART = { scorer: 'ovfjc', board: 'ovtop', cap: 'cap', on: 'ovother', pp: 'ovpp' };
  function artLoad(name) {
    if (artAsk[name] || !Y.loadMod) return; artAsk[name] = 1;
    Y.loadMod(name, function () { var pv = document.querySelector('.ovk-pv .ovk-tell'); if (pv && S.hk) pv.innerHTML = tellHtml(current(), S.hk); else if (pop) mcDraw(); }, function () { artAsk[name] = 0; });
  }
  function themeId() { var id = stageGet('yagobi.ovset'); return THEMED.test(id) ? id : ''; }
  function picOf(v, k) {
    if ((k === 'board' || k === 'cap') && capOne(v) && Y.ovckArt && Y.ovckArt.one) return [Y.ovckArt.one, '', ''];
    var th = themeId(), at = own(REC, k) ? recAt(v, k) : '', part = TPART[k];
    if (th && part && !(own(REC, k) && at !== 'solo')) {
      var set = Y.ovtArt && Y.ovtArt[th];
      if (set && set[part]) return [set[part], th];
      if (!set) artLoad(/^(term|duel|frost|medal|debut|note|pixel|knit|docu|tifo|tick)$/.test(th) ? 'ovtart' + (/^(docu|tifo|tick)$/.test(th) ? 8 : /^(term|note|pixel|knit)$/.test(th) ? 5 : /^(medal|debut)$/.test(th) ? 7 : 6) : /^(isle|nova|fcut)$/.test(th) ? 'ovtart4' : /^(crst|hanji|pure|dlab|metro|isle|nova|fcut)$/.test(th) ? 'ovtart3' : /^(alley|snack|bill|groovy)$/.test(th) ? 'ovtart2' : 'ovtart');
    }
    var A = Y.ovckArt; if (!A) { artLoad('ovckart'); return null; }
    var n = k === 'on' ? 'chat' : k === 'info' ? (at === 'solo' ? '' : 'rec') : k === 'pp' ? (at === 'solo' ? '' : 'pp') : k;
    return n && A[n] ? [A[n], '', k === 'board' ? A.board2 : ''] : null;
  }
  function picHtml(v, k) {
    var p = picOf(v, k), t = null; TIMES.forEach(function (r) { if (r[0] === k) t = timeOf(v, r); });
    var play = tab() === 'time' && t && (k === 'board' || k === 'cap'), bar = play ? '<em class="pg" style="animation-duration:' + (t / 3).toFixed(1) + 's"></em>' : '';
    if (p) return '<span class="ovk-pic' + (play ? ' play' : '') + '"><img alt="" src="' + esc(p[0]) + '">' +
      (play && p[2] ? '<img alt="" class="n2" style="animation-duration:' + (t * 2 / 3).toFixed(1) + 's" src="' + esc(p[2]) + '">' : '') + bar + '</span>';
    return '<span class="ovk-pic sk">' + (ART[k] || '') + '<small>' + (Y.ovckArt || artAsk.ovckart !== 1 ? '그림은 예시예요 · 실제 모양은 FM 안에서' : '불러오는 중…') + '</small></span>';
  }
  // the picture, then one or two short lines for the piece the pointer is on
  function tellHtml(v, k) {
    if (!k || !(MAP[k] || k === 'cap')) return '<b>눌러 보기 전에</b>항목에 마우스를 올리면 그 조각이 어디에 어떻게 뜨는지 여기 보여요.';
    var tr = null; TIMES.forEach(function (r) { if (r[0] === k) tr = r; });
    var on = checked(v, k), at = own(REC, k) ? recAt(v, k) : '', fmSide = pieceSide(v, k) !== 'web', th = themeId();
    var txt = k === 'on' ? DET.on[0] || '경기 내내 팬들의 응원과 반응이 올라와요.' : String(FM[k][0]).split('. ')[0].replace(/\.$/, '') + '.';
    if (k === 'on') txt += (recAt(v, 'info') === 'chat' || recAt(v, 'pp') === 'chat' ? ' 맨 위에 ' + [recAt(v, 'info') === 'chat' ? '경기 기록' : '', recAt(v, 'pp') === 'chat' ? '선수 기록' : ''].filter(Boolean).join(' · ') + '이 같이 보여요.' : '');
    return picHtml(v, k) + '<b>' + pieceName(k) + '<em class="' + (on ? 'on' : '') + '">' + (on ? '켜짐' : '꺼짐') + '</em><em>' + (at === 'chat' ? '채팅 위' : fmSide ? 'FM 안' : '야고비 창') + '</em>' +
      (tr ? '<em>' + timeOf(v, tr) + '초' + (k === 'board' ? '마다' : '') + '</em>' : '') + (k === 'goal' && goalZoom() !== 100 ? '<em>크기 ' + goalZoom() + '%</em>' : '') + (th && TPART[k] && at !== 'chat' ? '<em>테마</em>' : '') + '</b>' + esc(txt) +
      (at === 'chat' ? ' 팬 채팅이 켜져 있을 때 채팅 위에 보여요.' : at === 'solo' ? ' 지금은 FM 안에 따로 떠요.' : GHOST.indexOf(k) >= 0 ? ' 그때만 잠깐 떠요.' :
        k === 'board' || k === 'cap' ? ' 상자는 그대로 있고 안의 내용만 바뀌어요.' : '') +
      ((k === 'board' || k === 'cap') && capOne(v) ? ' 정보판과 비서 말이 한 판으로 붙어 나와요.' : fmSide && TWIN.indexOf(k) >= 0 ? ' FM 안에서도 거의 같은 모양이에요.' : '');
  }
  function mapHtml(v, t, play) {
    var capBox = capOne(v) ? [33, MAP.board[1] + MAP.board[3], 34, 14] : capSplit(v) ? [27, 78, 46, 16] : [33, 23.5, 34, 12], infoSolo = recAt(v, 'info') === 'solo', mx = t ? Math.max(t.goal, t.scorer, t.cap) + 3 : 0, kf = '';
    var h = '<div class="ovk-map' + (play ? ' play' : '') + '" aria-label="뜨는 자리"><i style="left:2%">FM 점수판</i><i style="right:2%">FM 버튼</i>';
    Object.keys(MAP).concat('cap').forEach(function (k) {
      var b = k === 'cap' ? capBox.concat('비서 말') : MAP[k].slice(), ghost = GHOST.indexOf(k) >= 0, on = checked(v, k), no = own(FM, k) && !canFm();
      var fm = pieceSide(v, k) === 'fm', hl = S.hk === k, mini = own(REC, k) && recAt(v, k) !== 'solo';
      // rec-3way-v1: on top of the chat (the window's colour) unless it is pulled apart into FM
      if (k === 'info' && recAt(v, k) !== 'solo') b = [75, 44, 23, 7, '경기 기록'];
      else if (k === 'pp' && recAt(v, k) !== 'solo') b = [75, 51, 23, 7, '선수 기록'];
      else if (k === 'pp' && infoSolo) { b[1] = 37; b[3] = 19; }
      else if (k === 'pp') b[3] = 26;   // clear of the 경기 기록 strip on top of the chat
      if (own(REC, k) && recAt(v, k) === 'chat' && !checked(v, 'on')) on = false;   // nothing to sit on while the chat is off
      var an = '';
      if (k === 'goal') an = ';transform:scale(' + (goalZoom() / 100 * .8).toFixed(2) + ')';
      if (play && on && t && (k === 'goal' || k === 'scorer')) {   // seen for its own time out of one loop (3× faster)
        var from = 0, to = Math.min(99, from + Math.round(t[k] / mx * 100));
        kf += '@keyframes ovkpv-' + k + '{0%,' + Math.max(0, from - .1) + '%{opacity:.12}' + from + '%,' + to + '%{opacity:1}' + (to + .1) + '%,100%{opacity:.12}}';
        an += ';animation:ovkpv-' + k + ' ' + (mx / 3).toFixed(1) + 's linear infinite';
      }
      h += '<button type="button" data-ovkm="' + k + '" class="' + (on ? 'on' : '') + (fm ? ' fm' : '') + (ghost || (own(REC, k) && !on) ? ' gh' : '') + (mini ? ' mn' : '') + (hl ? ' hl' : '') + '" aria-pressed="' + on + '" title="' + b[4] + (fm ? ' (FM 안)' : ' (야고비 창)') + (on ? ' 끄기' : ' 켜기') + '"' + (no ? ' disabled' : '') +
        ' style="left:' + b[0] + '%;top:' + b[1] + '%;width:' + b[2] + '%;height:' + b[3] + '%' + an + '"><span>' + b[4] + (t && t[k] ? '<small>' + t[k] + '초</small>' : '') + '</span>' + (ART[k] || '') +
        (play && on && (k === 'board' || k === 'cap') && t ? '<em class="pg" style="animation-duration:' + (t[k] / 3).toFixed(1) + 's"></em>' : '') + '</button>';
    });
    return h + '</div>' + (kf ? '<style>' + kf + '</style>' : '');
  }
  function need() { return loading ? '불러오는 중…' : base && base.locked ? 'FM 안 표시 꺼짐' : '경기 중 FM 연결 필요'; }
  function lookName(v) {
    var cur = String(v.cfg && v.cfg.goallook || '').trim().toLowerCase(), hit = LOOKS.filter(function (l) { return l[0] === lookId(cur); })[0];
    return (hit || LOOKS[0])[1];
  }
  function hasGear(v, k) {
    if (k === 'on' || k === 'goal' || k === 'cap' || k === 'board') return true;   // board-keep-v1: the board always has its 보이기 choice
    if (k === 'scorer') return side(v, k) !== 'web';
    if (own(REC, k)) return k === 'info' && recAt(v, k) === 'solo';
    return own(FM, k) && FM[k][1].length > 1;
  }
  function fmDetail(v, k, placeOnly) {
    var pc = piece(v.cfg, k), opts = FM[k][1], place = (k === 'scorer' ? pc.place7 : pc.place) || opts[0];
    var moved = base && base.moved.indexOf(k) >= 0 && v.resets.indexOf(k) < 0;
    var capOpt = '';
    if (k === 'cap') {
      var split = capSplit(v), only = side(v, 'cap') !== side(v, 'board');   // nothing to sit under when the board is on the other side
      // cap-chat-v1 (jacob 12-22 '채팅에 비서합치는 시안' → picked A 채팅 맨 위 비서 자리): a third place in the web look
      var inChat = side(v, 'cap') === 'web' && stageGet('yagobi.stage.cap') === 'chat';
      capOpt = '<div class="ovk-o"><span>자리</span><div>' + [['board', '정보판 아래']].concat(side(v, 'cap') === 'fm' && !only ? [['one', '정보판에 합치기']] : [], [['solo', '따로']], side(v, 'cap') === 'web' ? [['chat', '팬 채팅 맨 위']] : []).map(function (row) {
        var on = row[0] === 'chat' ? inChat : !inChat && (capOne(v) ? row[0] === 'one' : row[0] !== 'one' && split === (row[0] === 'solo'));
        return '<button type="button" data-ovkcap="' + row[0] + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '"' +
          (row[0] === 'chat' ? '' : !canFm() || (only && row[0] === 'board') ? ' disabled title="정보판과 같은 쪽일 때 붙일 수 있어요"' : '') + '>' + row[1] + '</button>';
      }).join('') + '</div></div>';
    }
    // board-keep-v1: when the board shows (only with news, or all match long). Kept on this PC; absent = as before.
    if (k === 'board') { var keepOn = stageGet('yagobi.board.keep') === 'on';
      capOpt = '<div class="ovk-o"><span>보이기</span><div>' + [['', '새 소식 때만'], ['on', '계속 켜 두기']].map(function (row) { var on = (row[0] === 'on') === keepOn;
        return '<button type="button" data-ovkkeep="' + row[0] + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '">' + row[1] + '</button>'; }).join('') + '</div></div>'; }
    if (placeOnly && k !== 'cap' && opts.length < 2) return '';
    return '<div class="ovk-d">' + (placeOnly ? '' : '<p>' + FM[k][0] + '</p>') + (placeOnly && k !== 'cap' ? '' : capOpt) +
      (opts.length > 1 && (placeOnly || tab() !== 'on') ? '<div class="ovk-o"><span>자리</span><div>' + (moved ? '내가 옮긴 자리' : '') + opts.map(function (p) {
        return '<button type="button" data-ovkpl="' + k + '" data-v="' + p + '" class="' + (!moved && place === p ? 'on' : '') +
          '" aria-pressed="' + (!moved && place === p) + '"' + (!canFm() ? ' disabled' : '') + '>' + PL[p] + '</button>';
      }).join('') + '</div></div>' : '') + '</div>';
  }
  function sideHtml(v, k) {
    var cur = side(v, k);
    return '<span class="ovk-wf" role="group" aria-label="' + (k === 'board' ? '정보판' : k === 'cap' ? '비서 자막' : '득점 카드') + ' 모양">' + [['web', '창'], ['fm', 'FM']].map(function (r) {
      return '<button type="button" data-ovkpc="' + k + '" data-v="' + r[0] + '" class="' + (cur === r[0] ? 'on' : '') + '" aria-pressed="' + (cur === r[0]) + '" title="' +
        (r[0] === 'web' ? '야고비 창' : 'FM 안') + (startFm(k) === (r[0] === 'fm') ? ' · 기본' : '') + '"' + (!canFm() ? ' disabled' : '') + '>' + r[1] + '</button>';
    }).join('') + '</span>';
  }
  function recSideHtml(v, k) {
    var cur = recAt(v, k);
    return '<span class="ovk-wf" role="group" aria-label="' + (k === 'info' ? '경기 기록' : '선수 기록') + ' 자리">' + [['chat', '채팅 위', '팬 채팅이 켜져 있을 때 채팅 위에 보여요'], ['solo', '따로', 'FM 안에 따로 떠요'], ['off', '끄기', '어디에도 안 보여요']].map(function (r) {
      return '<button type="button" data-ovkrec="' + k + '" data-v="' + r[0] + '" class="' + (cur === r[0] ? 'on' : '') + '" aria-pressed="' + (cur === r[0]) + '" title="' + r[2] + '"' + (r[0] === 'solo' && !canFm() ? ' disabled' : '') + '>' + r[1] + '</button>';
    }).join('') + '</span>';
  }
  function rowHtml(v, r) {
    var k = r[0], rec = own(REC, k), fm = own(FM, k), disabled = fm && !rec && !canFm(), on = checked(v, k), gear = hasGear(v, k), op = gear && S.det === k;
    // chat-pp-set-v1 (jacob 12-22 "이거 합친거 어케보지" + "여기서한다고? 채팅이랑 합친버전?"): the 선수 기록 판 picks its place in its own row,
    // like 창 | FM beside the others: 따로 (the board in FM) or 채팅 위 (the strip of mod-chatpp.js; the same switch as 채팅 설정 › 채팅 위 선수 기록).
    var twin = TWIN.indexOf(k) >= 0 || rec, hint = twin ? '' : k === 'goal' ? lookName(v) : r[3] || '';
    return '<div class="ovk-rw' + (op ? ' open' : '') + (disabled ? ' muted' : '') + '"><button type="button" class="ovk-r' + (on ? ' on' : '') +
      '" data-ovkk="' + k + '" role="checkbox" aria-checked="' + on + '" title="' + esc(disabled ? need() : r[2]) + '"' + (disabled ? ' disabled' : '') +
      '><span class="ovk-ic" aria-hidden="true">' + r[1] + '</span><b>' + r[2] + '</b>' + (hint ? '<small>' + esc(hint) + '</small>' : '') +
      (twin ? '' : '<i class="ovk-sw" aria-hidden="true"></i>') + '</button>' +
      (rec ? recSideHtml(v, k) : twin ? sideHtml(v, k) + '<button type="button" class="ovk-swb' + (on ? ' on' : '') + '" data-ovkm="' + k + '" aria-label="' + r[2] + (on ? ' 끄기' : ' 켜기') + '"' +
        (disabled ? ' disabled' : '') + '><i class="ovk-sw" aria-hidden="true"></i></button>' : '') +
      (gear ? '<button type="button" class="ovk-dt" data-ovkd="' + k + '" aria-label="' + r[2] + ' 설정" aria-expanded="' + op + '"' +
      (disabled ? ' disabled' : '') + '>' + (op ? '▴' : '▾') + '</button>' : '<span class="ovk-dt" aria-hidden="true"></span>') +
      (op ? fm ? fmDetail(v, k) : '<div class="ovk-d">' + (DET.on[0] ? '<p>' + esc(DET.on[0]) + '</p>' : '') + segs('on') + segs('all') + '</div>' : '') + '</div>';
  }
  // board-old-v1: settings saved before the board had its own row kept these four under info; FM still reads them there (InFmPush), so the app shows the same
  function boardAt(v, n) { var b = piece(v.cfg, 'board')[n]; return b == null ? piece(v.cfg, 'info')[n] : b; }
  function quietHtml(v) {
    var on = boardAt(v, 'gsq') === true, no = !canFm();
    return '<div class="ovk-rw' + (no ? ' muted' : '') + '"><button type="button" class="ovk-r' + (on ? ' on' : '') + '" data-ovkboard="gsq" data-v="' + (on ? 0 : 1) +
      '" role="checkbox" aria-checked="' + on + '"' + (no ? ' disabled' : '') + '><span class="ovk-ic" aria-hidden="true">🤫</span><b>큰 순간만 보기</b><small>정보판이 골 · 퇴장 때만</small>' +
      '<i class="ovk-sw" aria-hidden="true"></i></button><span class="ovk-dt" aria-hidden="true"></span></div>';
  }
  // ov-set-wide-v1 (jacob 12-23 "오버레이설정창도 더 업그레이드하고 더 쉽고 쓰기편하게", picked A 넓은 창 + 미리 보기): a left menu
  // (same order and names as the in-FM settings of the no-app edition), the page in the middle, a live picture on the right.
  var TAB = 'yagobi.ovcktab', TABS = [['on', '켜고 끄기'], ['look', '테마 · 장면'], ['place', '자리 · 크기'], ['time', '시간']];
  // ov-time-v1 (jacob 12-23 "팝업글 유지 시간이나 정보창 바뀌는 시간이나 그런거 다 정할수있게"): id, name, note, least, most, first value, [짧게, 보통, 길게]
  var TIMES = [['board', '정보판', '내용이 넘어가는 시간', 4, 30, 8, [5, 8, 12]], ['cap', '비서 말', '한 말이 머무는 시간', 5, 30, 15, [10, 15, 22]],
    ['scorer', '골 선수 카드', '새 골이 오면 바로 바뀜', 5, 30, 15, [10, 15, 22]], ['goal', '골 장면', '가운데 GOAL', 3, 20, 5, [5, 7, 10]],
    ['notice', '짧은 알림', '부상 · 이적 · 기록 소식', 3, 20, 6, [4, 6, 10]], ['mcard', '경기 카드', '경기 전에 뜨는 카드', 8, 40, 20, [12, 20, 30]]];
  var PACE = ['짧게', '보통', '길게'];
  function tab() { var t = S.tab || stageGet(TAB); return TABS.some(function (r) { return r[0] === t; }) ? t : 'on'; }
  function timeOf(v, r) {
    var p = piece(v.cfg, r[0]), n = +(r[0] === 'board' ? boardAt(v, 'rot') : p.hold);
    return n > 0 ? Math.max(r[3], Math.min(r[4], Math.round(n))) : r[5];
  }
  // the web windows (and a core that does not send the times back yet) read this copy
  function timeMirror(v) { var m = {}; TIMES.forEach(function (r) { m[r[0]] = timeOf(v, r); }); try { localStorage.setItem('yagobi.ovtime', JSON.stringify(m)); } catch (e) { } }
  function setTime(map) { schedule({ time: map }); timeMirror(current()); }
  function paceAll(v) { for (var i = 0; i < 3; i++) if (TIMES.every(function (r) { return timeOf(v, r) === r[6][i]; })) return i; return -1; }
  function timeHtml(v) {
    var no = !canFm() ? ' disabled' : '', all = paceAll(v);
    var h = '<div class="ovk-th"><span>한 번에</span><div class="ovk-pc">' + PACE.map(function (n, i) {
      return '<button type="button" data-ovkta="' + i + '" class="' + (all === i ? 'on' : '') + '" aria-pressed="' + (all === i) + '"' + no + '>' + n + '</button>'; }).join('') +
      '</div><button type="button" class="ovk-tr" data-ovkta="reset"' + no + '>처음 값으로</button></div>';
    TIMES.forEach(function (r) {
      var n = timeOf(v, r);
      h += '<div class="ovk-tm"><div class="ovk-tn"><b>' + r[1] + '</b><small>' + r[2] + '</small></div>' +
        '<input type="range" data-ovkt="' + r[0] + '" min="' + r[3] + '" max="' + r[4] + '" step="1" value="' + n + '" aria-label="' + r[1] + ' 시간 (초)"' + no + '>' +
        '<div class="ovk-pc">' + r[6].map(function (sec, i) {
          return '<button type="button" data-ovktp="' + r[0] + '" data-v="' + sec + '" class="' + (n === sec ? 'on' : '') + '" aria-pressed="' + (n === sec) + '" title="' + sec + '초"' + no + '>' + PACE[i] + '</button>'; }).join('') +
        '</div><output data-ovkto="' + r[0] + '">' + n + '초</output></div>';
    });
    return h + '<p class="ovk-note">' + (!canFm() ? need() + ' · 경기 중 FM이 연결되면 바꿀 수 있어요' : '새 골이 오면 정한 시간보다 먼저 바뀌어요 · 비서 말은 읽을 시간(한 줄 4초, 두 줄 6초)이 지나야 다음 말로 바뀌어요 · 다음에 뜨는 것부터 적용') + '</p>';
  }
  // ov-set-shop-v1 (12-23, coordinator's call after jacob's "더 쉽고 쓰기편하게"): the coin-shop overlay themes and scenes the user owns are
  // picked here too. The shop module does the wearing (same rules, nothing bought here); it lives in the main window only.
  function shopMod() { return !isOv && Y.shop && Y.shop.__x && Y.mods.shop2 && Y.mods.shop2.mine ? Y.mods.shop2 : null; }
  function wearHtml() { return '<h4 class="ovk-sh">상점에서 산 장면</h4><p class="ovk-note">야고비 창의 👁 오버레이 설정에서 고를 수 있어요</p>'; }
  // moment-band-v1 (jacob 12-24 "너무 전체화면으로나오고 · x자도없고 · 끌수도없고"): ui.mooff = the kinds that stay away (the same field "장면 끄기"
  // on a scene writes), ui.mosize = s / m / f. Shown once a scene is worn.
  var MO = [['cup', '우승'], ['mom', 'MOM'], ['win', '승리'], ['save', '페널티킥 선방'], ['big', '특별한 승리'], ['kick', '킥오프 · 퇴장'], ['rank', '순위 변동'], ['wall', '라커룸 판']], MO_ID = ['mocup', 'mowin', 'mosave', 'morank'];   // big, kick, rank: moment-more-v1; pause-all-v1: 'live' in a saved list = kick and rank
  function moOff(v) {
    var L = String(v.cfg && v.cfg.ui && v.cfg.ui.mooff || '').split(',').filter(Boolean), old = L.indexOf('live') >= 0;
    return old ? L.filter(function (k) { return k !== 'live' && k !== 'kick' && k !== 'rank'; }).concat('kick', 'rank') : L;
  }
  function moSize(v) { var z = v.cfg && v.cfg.ui && v.cfg.ui.mosize; return z === 's' || z === 'f' ? z : 'm'; }
  function momentHtml(v) {
    var worn = ''; try { worn = localStorage.getItem('yagobi.moments') || ''; } catch (e) { }
    if (!worn) return '';
    var off = moOff(v), size = moSize(v), no = canFm() ? '' : ' disabled';
    return '<h4 class="ovk-sh">장면 띄우기<small>그 순간이 오면 FM 위에 떠요</small></h4><div class="ovk-o"><span>보일 장면</span><div>' + MO.map(function (r) {
      var on = off.indexOf(r[0]) < 0; return '<button type="button" data-ovkmo="' + r[0] + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '"' + no + '>' + r[1] + '</button>'; }).join('') + '</div></div>' +
      '<div class="ovk-o"><span>크기</span><div>' + [['s', '작게'], ['m', '보통'], ['f', '전체 화면']].map(function (r) {
      return '<button type="button" data-ovkmz="' + r[0] + '" class="' + (size === r[0] ? 'on' : '') + '" aria-pressed="' + (size === r[0]) + '"' + no + '>' + r[1] + '</button>'; }).join('') + '</div></div>' +
      '<p class="ovk-note">승리와 MOM은 경기가 끝난 뒤 FM 라커룸(팀 대화) 벽에 걸려요. 우승은 경기 끝에 한 번 크게 나와요. 라커룸 판은 말 걸어 볼 선수, 순위, 다음 경기, 신문이에요. ' + (size === 'f' ? '선방, 킥오프, 퇴장, 순위 변동은 전체 화면에서도 작게 나와요. ' : '') + '장면은 끌어서 옮기고 모서리로 크기를 바꿔요. 잠깐 뜨는 것은 배치 바꾸기에서 미리 맞추세요. X를 누르면 바로 닫혀요.</p>' +
      '<div class="ovk-ft"><button type="button" data-ovkmr="1" title="끌어서 옮긴 장면을 처음 자리와 크기로 되돌려요"' + no + '>↺ 장면 처음 자리로</button></div>';
  }
  // laliga-cast-v1 (jacob 12-26 "우선 만들어보고 별로면 그것만빼고"): ui.cast = the broadcast graphics that are on, each with its own switch. Unset = CAST_FIRST (CastStore.First).
  var CAST = [['골', [['long', '길어지는 GOAL'], ['board', '점수판에서 터지는 골'], ['film', '영화 화면'], ['path', '골이 된 길'], ['ghost', '골 넣은 움직임'], ['hard', '골 난이도'], ['lead', '득점 순위']]],
    ['슛', [['wall', '슛 앞에 선 수비'], ['open', '노마크 거리'], ['mouth', '골문 어디로'], ['miss', '얼마나 빗나갔나'], ['bat', '오늘 이 선수의 슛'], ['again', '위에서 다시 보기'], ['free', '프리킥 거리와 벽'], ['one', '골키퍼와 1대1']]],
    ['선수', [['tail', '긴 패스'], ['sprint', '전력 질주'], ['dribble', '몇 명 제쳤나'], ['chase', '따라붙는 간격'], ['keeper', '골키퍼가 나온 거리'], ['clutch', '1 대 3을 막았다'], ['pull', '누가 끌고 갔나'], ['score', '맞대결 중간 점수']]],
    ['잔디 위', [['xi', '선발 명단'], ['dir', '공격 방향'], ['ring', '발밑 표시'], ['tag', '머리 위 기록']]],
    ['경기 흐름', [['combo', '패스 콤보'], ['siege', '몰아붙인 시간'], ['back', '바로 되찾기'], ['best', '오늘 최고 기록 띠'], ['flow', '흐름 뒤집힘'], ['tower', '실시간 순위'], ['run', '컵에서 여기까지 온 길'], ['point', '우승·승격 포인트']]],
    ['전술', [['over', '상대를 넘긴 패스'], ['more', '수적 우위'], ['count', '역습 시계'], ['turn', '상대가 바꿨다'], ['after', '전술 바꾼 뒤'], ['offside', '오프사이드 선'], ['cross', '크로스가 떨어진 자리'], ['pen', '페널티킥 차기 직전']]],
    ['경기 앞뒤', [['duel', '오늘의 맞대결'], ['climb', '최근 순위 그래프'], ['race', '승점 비교']]]], CAST_FIRST = 'long,dir,path,film,xi,tower,lead,run,race,climb,duel,point,tail,over,more,count,turn,after,free,wall,sprint,again,combo,dribble,hard,score,back,open,ghost,chase,best,mouth,siege,keeper,one,offside,bat,miss,clutch,pull,cross,pen', CAST_LATER = 'lead,run,climb,' + CAST_FIRST.slice(CAST_FIRST.indexOf('free'));
  // A list saved before cast-scenes-v1 (no v2 in it) has the new ones on as well, as CastStore.Full does.
  function castOn(v) {
    var L = String(v.cfg && v.cfg.ui && v.cfg.ui.cast || CAST_FIRST).split(','), none = L.indexOf('none') >= 0;
    if (!none && L.indexOf('v2') < 0) CAST_LATER.split(',').forEach(function (k) { if (L.indexOf(k) < 0) L.push(k); });
    else if (!none && L.indexOf('v3') < 0 && L.indexOf('film') >= 0) ['lead', 'run'].forEach(function (k) { if (L.indexOf(k) < 0) L.push(k); });   // cast-lead-v1, cast-run-v1
    if (!none && L.indexOf('v2') >= 0 && L.indexOf('v4') < 0 && L.indexOf('race') >= 0 && L.indexOf('climb') < 0) L.push('climb');   // rank-line-v1, as CastStore.Full
    return L.filter(function (k) { return k && k !== 'none' && !/^v[234]$/.test(k); });
  }
  // see-v1 (FM코리아 12-27): every piece can be made see-through, like the fan chat. A piece inside FM keeps its value beside its place and size (one-shot
  // setAlpha {id: percent}, reported back as alphas); the pieces of the Yagobi window share that window's one value.
  var SEE = [['40', '아주 연하게'], ['60', '연하게'], ['80', '보통'], ['100', '진하게']], SEE_WEB = 'yagobi.stage.op';
  function percents(a) { var o = {}; if (obj(a)) Object.keys(a).forEach(function (k) { o[k] = Math.round(a[k] * 100); }); return o; }
  function seeIds(v, k) {   // null = it has none of its own (the fan chat, and what is drawn in it)
    if (k === 'cap' && capOne(v)) k = 'board';
    if (TWIN.indexOf(k) >= 0 && side(v, k) === 'web') return stageGet(k === 'cap' ? 'yagobi.stage.cap' : 'yagobi.stage.where') === 'chat' ? null : [SEE_WEB];
    if (own(REC, k)) return recAt(v, k) === 'solo' ? [k] : null;
    if (k === 'mo') return moSize(v) === 'f' ? null : ['mosave', 'morank', 'mocup'];
    if (k === 'subcard' || k === 'notice' || k === 'mcard') return ['subcard', 'molive'].concat(['tc', 'tr', 'bl', 'br', 'c'].map(function (p) { return 'push-' + p; }));   // together-v1: one piece inside FM (InFmCfg.IsTogether)
    return k === 'on' || k === 'recap' ? null : [k];
  }
  function seeOne(v, id) { return id === SEE_WEB ? +stageGet(id) || 100 : v.see && v.see[id] || base && base.sees && base.sees[id] || 100; }
  function seeOf(v, k) { var L = (seeIds(v, k) || []).map(function (id) { return seeOne(v, id); }); return L.every(function (n) { return n === L[0]; }) ? L[0] || 100 : 0; }   // 0 = several of them, not alike
  function seeSet(v, k, n) {
    var L = seeIds(v, k), m = {}; if (!L) return;
    if (L[0] === SEE_WEB) { try { if (n < 100) localStorage.setItem(SEE_WEB, String(n)); else localStorage.removeItem(SEE_WEB); } catch (e) { } return; }
    if (canFm()) { L.forEach(function (id) { m[id] = n; }); schedule({ see: m }, true); }
  }
  function seeHtml(v) {
    var L = [], rows = IDS.concat('cast').map(function (k) {
      var ids = (k === 'cast' ? castOn(v).length : checked(v, k)) && seeIds(v, k); if (!ids || L.indexOf(ids[0]) >= 0) return ''; L.push(ids[0]);
      var web = ids[0] === SEE_WEB, now = seeOf(v, k);
      return '<div class="ovk-o"><span>' + (web ? '야고비 창' : k === 'cast' ? '중계 그래픽' : ids[0] === 'subcard' ? '교체 · 퇴장 · 알림' : name(k)) + '</span><div>' + SEE.map(function (r) { var on = now === +r[0];
        return '<button type="button" data-ovksee="' + k + '" data-v="' + r[0] + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '"' + (web || canFm() ? '' : ' disabled') + '>' + r[1] + '</button>'; }).join('') + '</div></div>'; }).join('');
    return rows ? '<h4 class="ovk-sh">투명도<small>연할수록 FM 화면이 비쳐요</small></h4><div class="ovk-d ovk-pl">' + rows + '</div>' : '';
  }
  function castHtml(v) {
    var on = castOn(v), no = canFm() ? '' : ' disabled';
    return '<h4 class="ovk-sh">중계 그래픽<small>' + on.length + '개 켜짐</small></h4>' + CAST.map(function (g) {
      return '<div class="ovk-o"><span>' + g[0] + '</span><div>' + g[1].map(function (r) { var is = on.indexOf(r[0]) >= 0; return '<button type="button" data-ovkcast="' + r[0] + '" class="' + (is ? 'on' : '') + '" aria-pressed="' + is + '"' + no + '>' + r[1] + '</button>'; }).join('') + '</div></div>';
    }).join('') + '<p class="ovk-note">경기 중에 그 순간이 오면 FM 위에 잠깐 떠요. 한 번에 하나만 나와요. 카드에 마우스를 올리면 끌어서 옮기고, 모서리로 크기를 바꾸고, ✕로 닫을 수 있어요. ' + (on.indexOf('board') >= 0 ? '점수판에서 터지는 골이 켜져 있어서 우리 골 때 가운데 GOAL은 쉬어요.' : '점수판에서 터지는 골을 켜면 가운데 GOAL 대신 나와요.') + '</p>' +
      '<div class="ovk-ft"><button type="button" data-ovkcast="all"' + no + '>↺ 처음 상태로</button><button type="button" data-ovkcast="none"' + no + '>모두 끄기</button></div>';
  }
  // goal-foe-v1: our goals and goals against, each with its own scene (mod-goalpick.js)
  var pickAsk = 0;
  function goalHtml(v) {
    var p = Y.mods.goalpick;
    if (!p && !pickAsk && Y.loadMod) { pickAsk = 1; Y.loadMod('goalpick', function () { redraw(); }); }
    return '<h4 class="ovk-sh">골 장면</h4>' + (p ? '<div class="ovk-gp">' + p.html(v.cfg, { locked: !canFm(), noShop: isOv }) + '</div>' : '<p class="ovk-note">불러오는 중…</p>');
  }
  function lookHtml(v) {
    var lang = piece(v.cfg, 'goal').lang === 'en' ? 'en' : 'ko', no = !canFm() ? ' disabled' : '';
    return '<h4 class="ovk-sh">중계 모양<small>하나만 골라요</small></h4>' + styleHtml(v) +
      '<p class="ovk-note ovk-stn">' + (themesMine().some(function (it) { return it.wear; }) ? '내 테마를 입고 있어요. 스타일을 누르면 테마를 벗고 그 스타일로 바뀌어요.' : '스타일은 FM 안 조각의 색과 모서리를 바꿔요.' + (shopMod() ? '' : ' 산 테마는 야고비 창의 👁 설정에서 같이 보여요.')) + '</p>' +
      goalHtml(v) +
      '<h4 class="ovk-sh">장면 글자<small>GOAL · 승리 같은 큰 글자</small></h4><div class="ovk-o"><span>글자</span><div>' + [['ko', '한국어'], ['en', 'English']].map(function (r) {
        return '<button type="button" data-ovklang="' + r[0] + '" class="' + (lang === r[0] ? 'on' : '') + '" aria-pressed="' + (lang === r[0]) + '"' + no + '>' + r[1] + '</button>'; }).join('') + '</div></div>' +
      castHtml(v) + wearHtml() + momentHtml(v) +
      (!canFm() ? '<p class="ovk-note">' + need() + ' · 지금은 팬 채팅만 바꿀 수 있어요</p>' : '');
  }
  function placeHtml(v) {
    var ar = arranging();
    var h = '<div class="ovk-ft ovk-ar"><button type="button" data-ovkar="1" class="' + (ar ? 'on' : '') + '" aria-pressed="' + ar + '" title="켜 둔 오버레이가 모두 테두리와 함께 떠요. 끌어서 옮기고 모서리로 크기를 바꿔요">' + (ar ? '✓ 배치 끝내기' : '✥ 배치 바꾸기') + '</button><button type="button" data-ovkrs="1" title="옮긴 자리와 바꾼 크기를 처음으로 되돌려요">↺ 처음 자리 · 크기</button></div>' +
      '<p class="ovk-note">' + (ar ? 'FM 화면에서 상자를 끌어 옮기고 모서리로 크기를 바꾼 뒤 다 됐어요를 누르세요.' : '누르면 켜 둔 오버레이와 팬 채팅이 모두 테두리와 함께 떠요. 골 장면과 골 선수 카드도 견본으로 떠서, 다 맞출 때까지 안 사라져요. 선방 띠처럼 잠깐 뜨는 장면과 알림은 자리 상자로 나와요.') + '</p>';
    // dodge-v1: mod-ovstage moves a covered piece aside; the choice is kept on this PC
    var dg = stageGet('yagobi.stage.dodge') !== 'off';
    if (lookMode(v) !== 'fm') h += '<div class="ovk-o ovk-dg"><span>겹칠 때</span><div>' + [['on', '빈자리로 비키기'], ['off', '그대로 두기']].map(function (r) {
      var on = (r[0] === 'on') === dg; return '<button type="button" data-ovkdg="' + r[0] + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '">' + r[1] + '</button>'; }).join('') + '</div></div>';
    h += goalPlaceHtml(v);
    ['cap'].concat(IDS.filter(function (k) { return k !== 'cap' && k !== 'goal' && FM[k][1].length > 1; })).forEach(function (k) {
      var d = fmDetail(v, k, true); if (d) h += d.replace('<div class="ovk-d">', '<div class="ovk-d ovk-pl">').replace(/<span>(자리|보이기)<\/span>/, '<span>' + (k === 'cap' ? '비서 말' : name(k)) + '</span>');
    });
    return h + seeHtml(v);
  }
  var GZ_MIN = 50;   // the smallest GOAL the slider asks for; the core may stop higher (small screens) and reports what it kept
  function goalZoom() { var n = S.gz || Math.round((+(base && base.sizes && base.sizes.goal) || 1) * 100); return Math.max(GZ_MIN, Math.min(200, Math.round(n / 5) * 5)); }
  // arrange-v1: one press for the pieces inside FM (core), the web pieces (mod-ovstage) and the fan chat (its own window)
  function arranging() { var t = 0; try { t = +localStorage.getItem('yagobi.arrange') || 0; } catch (e) { } return t > 0 && Date.now() - t < 300000; }
  function arrange(v, c, on) {
    if (on && isOv) close();   // pressed in the list over FM
    try { if (on) localStorage.setItem('yagobi.arrange', String(Date.now())); else localStorage.removeItem('yagobi.arrange'); } catch (e) { }
    // Even with everything switched off the FM tray is the way back in.
    if (canFm()) {
      schedule({ arrange: on }, true);
      if (on && !Y.mods.infm && Y.state && Y.state.data && Y.loadMod)
        Y.loadMod('infm', function () { if (Y.mods.infm) Y.mods.infm.tick(Y.state.data); });
    } else if (on && web(v, 'on')) c.moveAll();   // legacy web-only mode without a core
  }
  function goalTest() { return typeof S.tg === 'boolean' ? S.tg : !!(base && base.testGoal); }
  function goalPlaceHtml(v) {
    var no = !canFm() ? ' disabled' : '', z = goalZoom(), up = goalTest();
    return '<h4 class="ovk-sh">가운데 GOAL<small>시험 GOAL을 띄우고 FM 화면에서 끌어 옮겨요</small></h4>' +
      '<div class="ovk-tm ovk-gz"><div class="ovk-tn"><b>크기</b><small>' + GZ_MIN + '% ~ 200%</small></div>' +
      '<input type="range" data-ovkz="goal" min="' + GZ_MIN + '" max="200" step="5" value="' + z + '" aria-label="가운데 GOAL 크기 (퍼센트)"' + no + '>' +
      '<output data-ovkzo="goal">' + z + '%</output></div>' +
      '<div class="ovk-ft"><button type="button" data-ovkgz="test" class="' + (up ? 'on' : '') + '" aria-pressed="' + up + '" title="예시 GOAL이 FM 화면에 떠 있는 동안 끌어서 자리를 옮겨요 (길어야 3분, 진짜 골이 들어가면 비켜요)"' + (no || (!up && !inFm(v, 'goal')) ? ' disabled' : '') + '>' + (up ? '■ 시험 GOAL 끄기' : '▶ 시험 GOAL 띄우기') + '</button>' +
      '<button type="button" data-ovkgz="reset" title="GOAL의 자리와 크기를 처음으로 되돌려요"' + no + '>↺ GOAL 처음 값으로</button></div>';
  }
  function name(k) { var n = ''; G.forEach(function (g) { g[1].forEach(function (r) { if (r[0] === k) n = r[2] || r[1]; }); }); return n || k; }
  function previewHtml(v) {
    var t = {}; TIMES.forEach(function (r) { t[r[0]] = timeOf(v, r); });
    var mx = Math.max(t.goal, t.scorer, t.cap), w = function (n) { return Math.round(n / mx * 100); }, play = tab() === 'time';
    return '<aside class="ovk-pv"><b>미리 보기</b><p class="ovk-note"><i class="w"></i>야고비 창 <i class="f"></i>FM 안' + (play ? ' · 시간은 3배 빠르게' : ' · 누르면 켜고 꺼요') + '</p>' + mapHtml(v, t, play) +
      '<div class="ovk-tell" role="status">' + tellHtml(v, S.hk || (play ? 'board' : 'on')) + '</div>' +
      '<div class="ovk-tl" aria-label="골이 들어간 뒤"><small>골이 들어간 뒤</small>' + [['골 장면', t.goal, 'goal'], ['골 선수 카드', t.scorer, 'scorer'], ['비서 말', t.cap, 'cap']].map(function (r) {
        return '<div class="' + (checked(v, r[2]) ? '' : 'off') + '"><em>' + r[0] + '</em><u><i style="width:' + w(r[1]) + '%"></i></u><span>' + r[1] + '초</span></div>'; }).join('') +
      '<div><em>정보판</em><u class="dots">' + new Array(Math.max(1, Math.min(8, Math.floor(mx / t.board))) + 1).join('<i></i>') + '</u><span>' + t.board + '초마다</span></div></div></aside>';
  }
  // which piece a control belongs to (rows, switches, 창 | FM, ▾, sliders, places, style chips, shop scenes)
  function keyOf(t) {
    var el = t && t.closest && t.closest('[data-ovkk],[data-ovkm],[data-ovkpc],[data-ovkd],[data-ovkt],[data-ovktp],[data-ovkpl],[data-ovkcap],[data-ovkst],[data-ovklang],[data-ovkwear],[data-ovkkeep],[data-ovkrec],[data-ovkz],[data-ovkgz],[data-gpk],[data-gpkplay]');
    if (!el) { el = t && t.closest && t.closest('.ovk-rw,.ovk-tm'); el = el && el.querySelector('[data-ovkk],[data-ovkt]'); if (!el) return ''; }
    var a = function (n) { return el.getAttribute('data-ovk' + n); };
    return a('k') || a('m') || a('pc') || a('rec') || a('d') || a('t') || a('tp') || a('pl') || (a('cap') != null ? 'cap' : '') || (a('keep') != null ? 'board' : '') ||
      (a('st') || a('lang') || a('z') || a('gz') || el.hasAttribute('data-gpk') || el.hasAttribute('data-gpkplay') ? 'goal' : '') || (/^fx/.test(a('wear') || '') ? 'goal' : '');
  }
  // no redraw: the picture and its line change in place while the pointer moves
  function hint(t) {
    var k = keyOf(t); if (!k || k === S.hk) return; S.hk = k;
    var pv = document.querySelector('.ovk-pv'); if (!pv) return;
    [].forEach.call(pv.querySelectorAll('.ovk-map button'), function (b) { b.classList.toggle('hl', b.getAttribute('data-ovkm') === k); });
    var p = pv.querySelector('.ovk-tell'); if (p) p.innerHTML = tellHtml(current(), k);
  }
  function listHtml() {
    var v = current(), n = total(v), blocked = loading || (v.prev && v.prev.fm && !canFm());
    var status = S.msg || (loading ? '불러오는 중…' : '누르면 바로 바뀌어요');
    var back = !n || (v.prev && !v.prev.version && !K().count());
    var tb = tab();
    var h = '<div class="ovk-w"><nav class="ovk-nav" aria-label="오버레이 설정">' + TABS.map(function (r) {
      return '<button type="button" data-ovktab="' + r[0] + '" class="' + (tb === r[0] ? 'on' : '') + '" aria-pressed="' + (tb === r[0]) + '">' + r[1] + '</button>'; }).join('') + '</nav>' +
      '<div class="ovk ovk-a ovk-ov' + (gearOn() ? ' ovk-g8' : '') + '"><div class="ovk-h"><div>' +
      '<b>👁 오버레이 설정</b><small><span role="status">' + esc(status) + '</span></small></div>' +
      '<button type="button" class="ovk-x" data-ovkx="1" aria-label="닫기">✕</button></div>';
    if (tb !== 'on') return h + (tb === 'time' ? timeHtml(v) : tb === 'look' ? lookHtml(v) : placeHtml(v)) + '</div>' + previewHtml(v) + '</div>';
    h += preHtml(v) + modeHtml(v);
    G.forEach(function (g, i) {
      if (g[2]) {
        var open = !!(S.fold & (1 << i));
        h += '<button class="ovk-fold" type="button" data-ovkfold="' + i + '" aria-expanded="' + open + '"><b>' +
          (open ? '▾ ' : '▸ ') + g[0] + '</b><span>' + g[2] + '</span><em>' + count(v, g[1]) + '/' + g[1].length + '</em></button>';
        if (!open) return;
      }
      h += g[1].map(function (r) { return rowHtml(v, r); }).join('') + (i === 1 ? quietHtml(v) : '');
    });
    h += '<div class="ovk-ft">' +
      (back ? '<button type="button" class="ovk-on" data-ovkall="on"' + (blocked ? ' disabled title="경기 중 FM 연결 필요"' : '') + '>다시 켜기</button>' :
      '<button type="button" class="ovk-off" data-ovkall="off"' + (loading ? ' disabled' : '') + '>전부 끄기</button>') + '</div>' +
      '<div class="ovk-f"><span></span>' +
      '<button type="button" data-ovkpill="1" title="Alt를 누르고 끌면 옮겨요">' + (gearOn() ? '👁 버튼 늘 띄우기' : '채팅에서 열기') + '</button></div>';
    return h + '</div>' + previewHtml(v) + '</div>';
  }
  function act(t) {
    if (!t || t.disabled) return false;
    var c = K(), v = current(), el, got = (pop || tab() === 'look') && Y.mods.goalpick && Y.mods.goalpick.press(t, v.cfg);
    if (got) {
      if (got.shop) { close(); Y.mods.goalpick.openShop(); return false; }
      if (got.goal && canFm()) {
        var gm = got.wear && shopMod(); if (gm) gm.wear(got.wear);
        schedule(got.goal.on ? { goal: got.goal, master: true, prev: null } : { goal: got.goal }, true);
      }
      return true;
    }
    if ((el = t.closest('[data-ovktab]'))) { S.tab = el.getAttribute('data-ovktab'); S.det = ''; try { localStorage.setItem(TAB, S.tab); } catch (e) { } }
    else if ((el = t.closest('[data-ovkta]'))) {
      var pa = el.getAttribute('data-ovkta'), tm = {};
      TIMES.forEach(function (r) { tm[r[0]] = pa === 'reset' ? null : r[6][+pa]; }); setTime(tm);
    }
    else if ((el = t.closest('[data-ovktp]'))) { var one = {}; one[el.getAttribute('data-ovktp')] = +el.getAttribute('data-v'); setTime(one); }
    else if ((el = t.closest('[data-ovksee]'))) seeSet(v, el.getAttribute('data-ovksee'), +el.getAttribute('data-v'));
    else if ((el = t.closest('[data-ovklang]'))) schedule({ lang: el.getAttribute('data-ovklang') }, true);
    else if ((el = t.closest('[data-ovkmo]'))) {
      if (canFm()) { var mk = el.getAttribute('data-ovkmo'), ml = moOff(v); ml = ml.indexOf(mk) < 0 ? ml.concat(mk) : ml.filter(function (x) { return x !== mk; }); schedule({ mo: { mooff: ml.join(',') } }, true); }
    }
    else if ((el = t.closest('[data-ovkcast]'))) {
      if (canFm()) { var ck = el.getAttribute('data-ovkcast'), cl = castOn(v); schedule({ mo: ck === 'all' ? { cast: CAST_FIRST + ',v2,v3,v4', castmax: '', castless: '' } : ck === 'none' ? { cast: 'none' } : castFlip(v, ck, cl.indexOf(ck) < 0) }, true); }
    }
    else if ((el = t.closest('[data-ovkmz]'))) { if (canFm()) schedule({ mo: { mosize: el.getAttribute('data-ovkmz') } }, true); }
    else if (t.closest('[data-ovkmr]')) { if (canFm()) schedule({ moReset: true }, true); }
    else if ((el = t.closest('[data-ovkgz]'))) {
      if (canFm()) { if (el.getAttribute('data-ovkgz') === 'test') { S.tg = !goalTest(); schedule({ testGoal: S.tg }, true); } else { S.gz = 100; schedule({ goalReset: true }, true); } }
    }
    else if (t.closest('[data-ovkz]')) return false;   // the slider saves on 'change'
    else if ((el = t.closest('[data-ovkwear]'))) { var sm = shopMod(); S.msg = sm && sm.wear(el.getAttribute('data-ovkwear')) ? '✓ 바꿨어요' : '⚠ 바꾸지 못했어요'; }
    else if (t.closest('[data-ovkshop]')) { try { Y.shop.open(); } catch (e) { } close(); }
    else if (t.closest('[data-ovkt]')) return false;   // the slider saves on 'change'
    else if ((el = t.closest('[data-ovkk]') || t.closest('[data-ovkm]'))) {
      var rk = el.getAttribute('data-ovkk') || el.getAttribute('data-ovkm');
      if (own(REC, rk)) recSet(v, rk, checked(v, rk) ? 'off' : 'chat'); else toggleRow(v, rk);
    }
    else if ((el = t.closest('[data-ovkpre]'))) prePick(v, el.getAttribute('data-ovkpre'));
    else if ((el = t.closest('[data-ovkdg]'))) {
      try { if (el.getAttribute('data-ovkdg') === 'off') localStorage.setItem('yagobi.stage.dodge', 'off'); else localStorage.removeItem('yagobi.stage.dodge'); } catch (e) { }
    }
    else if ((el = t.closest('[data-ovkmode]'))) {
      // all three at once. A web caption is cap.where 'board' with the board on the web (the core sends it along and brings it back to FM
      // when no Yagobi window can draw), never 'chat', which would leave no caption anywhere without a window.
      if (canFm()) {
        var split = capSplit(v);   // the 비서 place follows the look
        if (el.getAttribute('data-ovkmode') === 'web') {
          stageDel(['yagobi.stage.where', 'yagobi.boardchat.look']); stageCap(split);
          schedule({ board: { web: true }, scorer: { web: true }, where: 'board', fm: { info: false } }, true);
        } else { leaveChat(); schedule({ board: { web: false }, scorer: { web: false }, where: capOne(v) ? 'one' : split ? 'solo' : 'board' }, true); }
      }
    }
    else if ((el = t.closest('[data-ovkpc]'))) {
      var pk = el.getAttribute('data-ovkpc'), toWeb = el.getAttribute('data-v') === 'web';
      if (canFm() && TWIN.indexOf(pk) >= 0 && side(v, pk) !== (toWeb ? 'web' : 'fm')) {
        var apart = capSplit(v), capWeb = side(v, 'cap') === 'web';
        if (pk === 'board') {
          // only the board moves: the other two are pinned where they are now, so an unset one does not follow it
          if (toWeb) stageDel(['yagobi.stage.where', 'yagobi.boardchat.look']);
          if (capWeb !== toWeb) stageCap(true);
          schedule({ board: { web: toWeb }, scorer: { web: side(v, 'scorer') === 'web' },
            where: capWeb ? (toWeb ? 'board' : 'chat') : (toWeb || apart ? 'solo' : 'board') }, true);
        } else if (pk === 'scorer') schedule({ scorer: { web: toWeb } }, true);
        else {
          var bw = side(v, 'board') === 'web';
          if (toWeb) { stageCap(true); schedule(pinned(v, bw ? 'board' : 'chat'), true); }   // beside a web board 'board' is the web caption, and the core can bring it back to FM
          else { leaveChat(); schedule(pinned(v, bw || apart ? 'solo' : 'board'), true); }
        }
      }
    }
    else if ((el = t.closest('[data-ovkcap]')) && el.getAttribute('data-ovkcap') === 'chat') {
      try { localStorage.setItem('yagobi.stage.cap', 'chat'); } catch (e) { }   // cap-chat-v1: drawn by mod-chatcaption.js at the top of the fan chat
    }
    else if ((el = t.closest('[data-ovkcap]'))) {
      if (stageGet('yagobi.stage.cap') === 'chat' && !(canFm() && side(v, 'cap') === side(v, 'board'))) {   // leaving the chat place always works
        stageCap(true); if (canFm()) schedule(pinned(v, 'chat'), true);
      }
      if (canFm() && side(v, 'cap') === side(v, 'board')) {
        var solo = el.getAttribute('data-ovkcap') === 'solo';
        if (side(v, 'cap') === 'web') stageCap(solo);
        else schedule(pinned(v, solo ? 'solo' : el.getAttribute('data-ovkcap') === 'one' ? 'one' : 'board'), true);
      }
    }
    else if ((el = t.closest('[data-ovkrec]'))) recSet(v, el.getAttribute('data-ovkrec'), el.getAttribute('data-v'));
    else if ((el = t.closest('[data-ovkkeep]'))) {
      try { if (el.getAttribute('data-ovkkeep') === 'on') localStorage.setItem('yagobi.board.keep', 'on'); else localStorage.removeItem('yagobi.board.keep'); } catch (e) { }
    }
    else if ((el = t.closest('[data-ovkboard]'))) {
      var name = el.getAttribute('data-ovkboard');
      if (canFm() && name === 'gsq') { var board = {}; board[name] = el.getAttribute('data-v') === '1'; schedule({ board: board }); }
    }
    else if ((el = t.closest('[data-ovkfold]'))) {
      var index = +el.getAttribute('data-ovkfold');
      S.fold ^= 1 << index; store(FOLD, S.fold);
      if (S.fold & (1 << index)) S.showGroup = index;
    }
    else if ((el = t.closest('[data-ovkall]'))) bulk(v, el.getAttribute('data-ovkall') === 'off');
    else if ((el = t.closest('[data-ovkst]'))) {
      var style = el.getAttribute('data-ovkst'); if (canFm() && lookId(style) === style) { var tm = shopMod(); if (tm && themesMine().some(function (it) { return it.wear; })) tm.wear('ovset.base'); schedule({ style: style }); }
    } else if ((el = t.closest('[data-ovkpl]'))) {
      var k = el.getAttribute('data-ovkpl'), value = el.getAttribute('data-v');
      if (canFm() && FM[k] && FM[k][1].indexOf(value) >= 0) schedule({ place: k, value: value });
    } else if ((el = t.closest('[data-ovkd]'))) {
      var dk = el.getAttribute('data-ovkd'); S.det = S.det === dk ? '' : dk; S.reveal = !!S.det;
    } else if ((el = t.closest('[data-ovko]'))) c.opt(el.getAttribute('data-ovko'), el.getAttribute('data-v'));
    else if (t.closest('[data-ovkar]')) { var ga = !arranging(); arrange(v, c, ga); if (ga) close(); }
    else if (t.closest('[data-ovkrs]')) { c.reset(); stageDel(['yagobi.stage.pos', 'yagobi.stage.size']); if (canFm()) schedule({ rsz: true }, true); }
    else if (t.closest('[data-ovkset]')) { close(); c.settings(); return false; }
    else if (t.closest('[data-ovkx]')) { close(); return false; }
    else return false;
    return true;
  }
  function flashAt(t) {
    hint(t);
    var r = t && t.closest && t.closest('[data-ovkk]'), k = r ? r.getAttribute('data-ovkk') : '';
    if (k === S.fk) return; S.fk = k;
    if (k && K().rows.indexOf(k) >= 0) K().flash(k);
  }
  function redraw() { if (pop) mcDraw(); else if (S.open) ovRedraw(); }
  function gearOn() { try { return localStorage.getItem('yagobi.ovckpill') !== '1'; } catch (e) { return true; } }
  function pillHtml() {
    var c = K(), n = S.open ? total(current()) : c.count();
    if (isOv && gearOn()) return S.open ? '' : n ? '' : '<button type="button" class="ovk-pill mini none" data-ovkopen="1" title="꺼 둔 오버레이 다시 켜기"><svg width="14" height="10" viewBox="0 0 14 10" aria-hidden="true"><path d="M1 5c1.6-2.6 3.6-4 6-4s4.4 1.4 6 4c-1.6 2.6-3.6 4-6 4S2.6 7.6 1 5z" fill="none" stroke="currentColor" stroke-width="1.3"/><circle cx="7" cy="5" r="1.8" fill="currentColor"/></svg>야고비 창 <b>꺼짐</b></button>';
    return '<button type="button" class="ovk-pill' + (n ? '' : ' none') + (S.open ? ' open' : '') + '" data-ovkopen="1" title="경기 화면에 띄우는 것 켜고 끄기">👁 ' + (S.open ? '오버레이' : '야고비 창') + ' <b>' + (n ? n + '/' + (S.open ? COUNT : c.rows.length) : '꺼짐') + '</b><i>' + (S.open ? '접기 ▴' : '▾') + '</i></button>';
  }

  // Keep focus, scroll and the newly expanded options across redraws.
  function paint(host, html) {
    var lst = host.querySelector('.ovk'), top = lst ? lst.scrollTop : 0;
    var focus = document.activeElement, query = '';
    if (focus && host.contains(focus) && focus.attributes) {
      Array.prototype.forEach.call(focus.attributes, function (a) {
        if (/^data-(ovk[a-z]+|gpk[a-z]*|v)$/.test(a.name) && /^[a-z0-9._:-]+$/.test(a.value)) query += '[' + a.name + '="' + a.value + '"]';
      });
    }
    host.innerHTML = html;
    if (Y.mods.goalpick) Y.mods.goalpick.paint(host, current().cfg);
    lst = host.querySelector('.ovk');
    if (lst) {
      var pill = host.querySelector('.ovk-pill'), mx = isOv ? +window.__ovMax : parseInt(host.style.maxHeight, 10);
      if (mx >= 160) lst.style.maxHeight = Math.max(140, Math.min(640, mx - (pill ? pill.offsetHeight : 0) - 4)) + 'px';
      lst.scrollTop = top;
      var btn = query && host.querySelector(query);
      if (btn) btn.focus({ preventScroll: true });
      if (S.showGroup) {
        var fold = lst.querySelector('[data-ovkfold="' + S.showGroup + '"]'), last = fold;
        while (last && last.nextElementSibling && last.nextElementSibling.classList.contains('ovk-rw')) last = last.nextElementSibling;
        if (last) lst.scrollTop += Math.max(0, last.getBoundingClientRect().bottom - lst.getBoundingClientRect().bottom + 3);
        S.showGroup = 0;
      }
      var detail = lst.querySelector('.ovk-d');
      if (detail && S.reveal) {
        var dy = detail.getBoundingClientRect().bottom - lst.getBoundingClientRect().bottom;
        if (dy > 0) lst.scrollTop += dy + 3;
        if (!loading) S.reveal = false;
      }
    }
  }
  function mcDraw() { var m = Y.mods.ovstudio; if (pop && m) m.draw(pop); }
  function toggleMc(btn, piece) {
    if (pop) { close(); return; }
    anchor = btn && btn.classList ? btn : null; pop = document.createElement('div'); pop.className = 'ovs'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-modal', 'true'); pop.setAttribute('aria-label', '경기 화면 설정');
    pop.innerHTML = '<div class="ovs-w"></div>'; document.body.appendChild(pop); S.det = ''; S.msg = ''; begin();
    if (anchor) anchor.classList.add('on');
    Y.loadMod('ovstudio', function () { if (pop) Y.mods.ovstudio.open(pop, piece); }, function () { close(); });
  }
  function close() {
    S.fk = '';
    if (isOv) { S.open = false; S.sent = ''; return; }
    if (pop) { try { Y.mods.ovstudio.stop(); } catch (e) { } pop.remove(); pop = null; } if (anchor) { anchor.classList.remove('on'); if (anchor.isConnected) anchor.focus({ preventScroll: true }); anchor = null; }
  }
  if (!isOv) {
    document.addEventListener('keydown', function (e) { if (pop && e.key === 'Escape') { e.stopPropagation(); close(); } }, true);
    window.addEventListener('resize', function () { if (pop) mcDraw(); });
    window.addEventListener('storage', function (e) { if (!pop) return; if (e.key === 'yagobi.arrange.reload') reload(); else if (/^yagobi\.(overlay|fanchat|ovzoom|coach|stage\.(cap|op))$/.test(e.key)) mcDraw(); });   // the FM button changed something
  }

  // ── A: FM 위 window ──
  function ovTick(show, send) {
    css();
    var root = document.getElementById('ovRoot'); if (!root) { root = document.createElement('div'); root.id = 'ovRoot'; document.body.appendChild(root); }
    root.className = 'ckwin';
    // the app hides this window at half time and at the final whistle: a list in use stays a few seconds, and nothing waiting is dropped
    if (!show && S.open && (saveWaits() || (S.useAt && Date.now() - S.useAt < 8000))) { flushNow(); show = true; }
    if (!show) { flushNow(); S.open = false; if (S.sent !== 'ov:hide') { S.sent = 'ov:hide'; S.hot = ''; send('ov:hide'); } return; }
    // an open list closes 8 s after the mouse left it (the window has no keyboard, so no Esc)
    if (S.open && S.leftAt && Date.now() - S.leftAt > 8000) { S.open = false; S.leftAt = 0; }
    // Fable R-2: a click-through window may never get mouseleave → also close after 25 s with no mouse movement over it
    if (S.open && S.mvAt && Date.now() - S.mvAt > 25000) { S.open = false; S.leftAt = 0; }
    // ov-gear-close-v1 (PC 225 G1: the list stayed open until half-time): mouse moves can keep coming over a click-through window,
    // so a click is the only sure sign of use → closes 25 s after it opened (time to read) or 15 s after the last click in it, whichever is later
    if (S.open && S.useAt && Date.now() > Math.max((S.openAt || 0) + 25000, S.useAt + 15000)) { S.open = false; S.leftAt = 0; S.useAt = 0; }
    // ov-pre-ask-v1: only once FM's settings are read, and never over an open list
    var asking = !S.open && askWaits();
    if (asking && !canFm()) { asking = false; if (!loading && Date.now() - (S.askTry || 0) > 5000) { S.askTry = Date.now(); begin(); } }
    if (asking && !S.askAt) S.askAt = Date.now();
    if (asking && Date.now() - S.askAt > 60000) { askDone(); asking = false; }
    var html = asking ? askHtml() : pillHtml() + (S.open ? listHtml() : '');
    if (!html) { if (S.sent !== 'ov:hide') { S.sent = 'ov:hide'; S.hot = ''; root.__h = ''; root.innerHTML = ''; send('ov:hide'); } return; }   // ov-gear-v1: nothing to show until opened
    if (root.__h !== html) { root.__h = html; paint(root, html); }
    // gear-head-v1 (PC 225 G1: the checklist showed no title and no ✕): with no 👁 button above it, the list wears its own header (sticky while it scrolls), and the page never scrolls the window itself
    try { if (window.scrollY) window.scrollTo(0, 0); } catch (e) { }
    var w = Math.ceil(root.offsetWidth), h = Math.ceil(root.offsetHeight), msg = 'ov:show:' + Math.max(120, w) + 'x' + Math.max(24, h);
    S.post = send;   // ck-title-drag-v1
    if (msg !== S.sent) { S.sent = msg; send(msg); }
    // the parts that take the mouse: the button, and the whole list while it is open (everything else lets clicks through to FM)
    var R = [], add = function (el) { if (!el) return; var r = el.getBoundingClientRect(); if (r.width > 0 && r.height > 0) R.push([Math.round(r.left), Math.round(r.top), Math.ceil(r.width), Math.ceil(r.height)].join(':')); };
    add(root.querySelector('.ovk-pill') || root.querySelector('.ovk-ask')); add(root.querySelector('.ovk-w') || root.querySelector('.ovk:not(.ovk-ask)'));   // ov-set-wide-v1: the menu and the picture take the mouse too
    var hm = 'ov:hot:' + R.join(';'); if (hm !== S.hot) { S.hot = hm; send(hm); }
  }
  function ovRedraw() { try { if (Y.ovRedraw) Y.ovRedraw(); } catch (e) { } }
  if (isOv) {
    document.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('[data-ovkpill]')) { try { if (gearOn()) localStorage.setItem('yagobi.ovckpill', '1'); else localStorage.removeItem('yagobi.ovckpill'); } catch (er) { } ovRedraw(); return; }
      S.useAt = Date.now();
      var ak = t.closest('[data-ovkask]');
      if (ak) { ak = ak.getAttribute('data-ovkask'); if (ak && ak !== preOf(current())) prePick(current(), ak); askDone(); ovRedraw(); return; }
      if (t.closest('[data-ovkopen]')) { S.open = !S.open; S.det = ''; if (S.open) begin(); S.openAt = Date.now(); S.leftAt = 0; S.mvAt = Date.now(); S.fk = ''; ovRedraw(); return; }
      act(t, 'ov'); ovRedraw();
    });
    document.addEventListener('mouseover', function (e) { S.leftAt = 0; S.mvAt = Date.now(); flashAt(e.target); });
    document.addEventListener('mousemove', function () { S.mvAt = Date.now(); }, { passive: true });
    // ck-title-drag-v1 (#336 '위치 변경도 안되는데 화면을 가려서' · jacob 12-24): the list moves by its title. The page only says where the press
    // landed; Yagobi.exe follows the mouse until the button is released and saves the place (yagobi.ovckp, as Alt+drag does).
    document.addEventListener('pointerdown', function (e) {
      var t = e.target; if (e.button !== 0 || !t || !t.closest || !t.closest('.ovk-ov .ovk-h') || t.closest('button')) return;
      S.useAt = S.mvAt = Date.now(); S.leftAt = 0; e.preventDefault();
      try { if (S.post) S.post('ov:hold'); } catch (er) { }
    });
    var ask = function (q) {
      if (!q || !(+q.at > 0) || Date.now() - q.at >= 5000 || +q.at > Date.now()) return;
      var k = own(DET, q.k) ? q.k : '';
      if (q.quick === true) {
        if (+q.at <= (S.quickAt || 0)) return;
        S.quickAt = +q.at;
        var last = saved('yagobi.ovckask');
        if (last && last.quick && last.at === q.at) store('yagobi.ovckask', null);
        if (S.open) { S.leftAt = 0; S.openAt = S.useAt = S.mvAt = Date.now(); return; }
      }
      if (S.open && k === S.det) { close(); ovRedraw(); return; }
      var first = !S.open;
      askDone();   // the settings are open: the question is answered there
      S.open = true; S.openAt = S.useAt = S.mvAt = Date.now();
      S.leftAt = 0; S.det = k; S.fk = ''; S.reveal = !!k;
      if (first) begin();
      ovRedraw();
    };
    window.addEventListener('storage', function (e) {
      // 배치 바꾸기 opens: the list makes room (the mark is written again every minute, that is no new one)
      if (e.key === 'yagobi.arrange' && e.newValue && !(+e.newValue - e.oldValue < 300000) && S.open) { close(); ovRedraw(); return; }
      if (e.key !== 'yagobi.ovckask' || !e.newValue) return;
      var q;
      try { q = JSON.parse(e.newValue); } catch (er) { return; }
      ask(q);
    });
    document.documentElement.addEventListener('mouseleave', function () { S.fk = ''; if (S.open) S.leftAt = Date.now(); });
  }

  document.addEventListener('input', function (e) {
    var t = e.target, k = t && t.getAttribute && t.getAttribute('data-ovkt');
    if (!k && t && t.getAttribute && t.getAttribute('data-ovkz')) {   // goal-size-v1: the box in the picture grows while the slider moves
      var zo = t.parentNode && t.parentNode.querySelector('[data-ovkzo]'); if (zo) zo.textContent = t.value + '%';
      var gb = document.querySelector('.ovk-pv [data-ovkm="goal"]'); if (gb) gb.style.transform = 'scale(' + (+t.value / 100 * .8).toFixed(2) + ')';
      S.useAt = S.mvAt = Date.now(); return;
    }
    if (!k) return;
    var o = t.parentNode && t.parentNode.querySelector('[data-ovkto]'); if (o) o.textContent = t.value + '초';
    S.useAt = S.mvAt = Date.now();
  });
  document.addEventListener('change', function (e) {
    var t = e.target, k = t && t.getAttribute && t.getAttribute('data-ovkt');
    if (!k && t && t.getAttribute && t.getAttribute('data-ovkz') && !t.disabled) { S.gz = +t.value; schedule({ goalSize: S.gz }, true); redraw(); return; }
    if (!k || t.disabled) return;
    var one = {}; one[k] = +t.value; setTime(one); redraw();
  });
  var cssDone = false;
  function css() {
    if (cssDone) return; cssDone = true;
    var s = document.createElement('style'); s.id = 'ovkCss';
    s.textContent = [
      ".ovk-w{--accent:#f5ba31;--muted:#a2aebd;--line:#2a3039;--panel:#15181d;--ink:#e9edf2;display:flex;align-items:stretch;width:1040px;box-sizing:border-box;background:#101318;border:1px solid #3a414b;border-radius:10px;overflow:hidden;color:var(--ink);font-size:13px;line-height:1.25}" +
      ".ovk-w>.ovk{flex:1 1 auto;width:auto;min-width:0;border:0;border-radius:0;padding-bottom:6px}" +
      ".ovk-nav{flex:none;width:136px;display:flex;flex-direction:column;gap:2px;padding:10px 0;background:#0c0f13;border-right:1px solid var(--line)}" +
      ".ovk-nav button{all:unset;box-sizing:border-box;cursor:pointer;padding:11px 14px 11px 13px;border-left:3px solid transparent;color:var(--muted);font-size:13.5px;font-weight:700}.ovk-nav button:hover{color:var(--ink)}.ovk-nav button.on{border-left-color:var(--accent);background:#2a2414;color:var(--accent)}.ovk-nav button:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}" +
      ".ovk-pv{flex:none;width:340px;box-sizing:border-box;padding:12px;background:#0c0f13;border-left:1px solid var(--line)}.ovk-pv>b{font-size:14px}.ovk-pv .ovk-note{margin:3px 0 8px;padding:0}.ovk-pv .ovk-map{margin:0;height:208px}.ovk-pv button{font:inherit;cursor:pointer;color:inherit;padding:0;border:0;background:transparent}.ovk-w .ovk-map button{flex-direction:column;gap:2px;overflow:hidden;font-size:10px;transition:box-shadow .15s}.ovk-map button span{white-space:nowrap}.ovk-map button small{display:inline;margin-left:3px;font-size:9px;font-weight:700;color:var(--accent)}.ovk-map button s{display:flex;text-decoration:none;gap:2px;width:78%;opacity:.3}.ovk-map button.on s{opacity:1}.ovk-map s u{display:block;height:3px;border-radius:2px;background:#8f9bb0;text-decoration:none}.ovk-map .a-row{align-items:center}.ovk-map .a-row u{flex:1}.ovk-map .a-row b{width:14px;height:6px;border-radius:2px;background:var(--accent)}.ovk-map .a-face{flex-wrap:wrap;align-items:center}.ovk-map .a-face:before{content:'';width:9px;height:9px;border-radius:50%;background:var(--accent);flex:none}.ovk-map .a-face u{flex:1 1 60%}.ovk-map .a-face u+u{flex-basis:100%;margin-left:11px}.ovk-map .a-face u+u+u{width:40%;flex:none}.ovk-map .a-goal{justify-content:center;font-size:15px;font-weight:900;letter-spacing:.5px;color:var(--accent);font-style:italic}.ovk-map .a-bars,.ovk-map .a-list,.ovk-map .a-chat{flex-direction:column}.ovk-map .a-bars u{height:4px;background:linear-gradient(90deg,#ff5a7a 40%,#39445a 40%)}.ovk-map .a-bars u+u{background:linear-gradient(90deg,#ff5a7a 62%,#39445a 62%)}.ovk-map .a-list u:nth-child(odd){background:#6f7b90}.ovk-map .a-chat u:nth-child(1){width:70%}.ovk-map .a-chat u:nth-child(2){width:95%}.ovk-map .a-chat u:nth-child(3){width:55%}.ovk-map .a-chat u:nth-child(4){width:85%}.ovk-w .ovk-map button.mn span{display:none}.ovk-w .ovk-map button.mn s{width:84%}.ovk-w .ovk-map button.mn s u+u+u{display:none}.ovk-w .ovk-map button.gh{display:none}.ovk-w .ovk-map button.gh.hl{display:flex;z-index:3}.ovk-w .ovk-map button.hl{z-index:4;background:#0e1116;box-shadow:0 0 0 2px #fff,0 0 0 5px rgba(255,255,255,.28);animation:ovkHl 1.1s ease-in-out infinite}@keyframes ovkHl{50%{box-shadow:0 0 0 2px #fff,0 0 0 9px rgba(255,255,255,.08)}}.ovk-map .pg{position:absolute;left:0;bottom:0;height:2px;width:100%;background:var(--accent);transform-origin:0 50%;animation:ovkPg 3s linear infinite}@keyframes ovkPg{from{transform:scaleX(0)}to{transform:none}}.ovk-tell{margin:8px 0 0;min-height:58px;padding:8px 9px;border-radius:7px;background:#171b22;font-size:11.5px;line-height:1.45;color:var(--muted)}.ovk-tell b{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin-bottom:3px;font-size:12.5px;color:var(--ink)}.ovk-tell em{font-style:normal;font-size:10.5px;font-weight:700;padding:1px 6px;border-radius:8px;background:#2a3039;color:var(--muted)}.ovk-tell em.on{background:var(--accent);color:#17130a}.ovk-pic{position:relative;display:flex;align-items:center;justify-content:center;min-height:86px;margin:0 0 7px;padding:8px;border-radius:6px;overflow:hidden;background:linear-gradient(#2f7a46,#27653a)}.ovk-pic img{display:block;max-width:100%;max-height:190px;border-radius:4px}.ovk-pic .n2{position:absolute;left:8px;top:50%;width:calc(100% - 16px);transform:translateY(-50%);animation:ovkN2 5s steps(1) infinite}@keyframes ovkN2{0%{opacity:0}50%,100%{opacity:1}}.ovk-pic .pg{position:absolute;left:0;bottom:0;height:3px;width:100%;background:var(--accent);transform-origin:0 50%;animation:ovkPg 3s linear infinite}.ovk-pic.sk{flex-direction:column;gap:7px;background:#20262f}.ovk-pic.sk s{display:flex;gap:4px;width:62%;text-decoration:none}.ovk-pic.sk s u{display:block;height:6px;border-radius:3px;background:#8f9bb0;text-decoration:none}.ovk-pic.sk small{font-size:10.5px;color:var(--muted)}.ovk-pic.sk .a-row{align-items:center}.ovk-pic.sk .a-row u{flex:1}.ovk-pic.sk .a-row b{width:26px;height:11px;border-radius:3px;background:var(--accent)}.ovk-pic.sk .a-face{flex-wrap:wrap;align-items:center}.ovk-pic.sk .a-face:before{content:'';width:18px;height:18px;border-radius:50%;background:var(--accent);flex:none}.ovk-pic.sk .a-face u{flex:1 1 60%}.ovk-pic.sk .a-face u+u{flex-basis:100%;margin-left:22px}.ovk-pic.sk .a-goal{justify-content:center;font-size:30px;font-weight:900;font-style:italic;color:var(--accent)}.ovk-pic.sk .a-bars,.ovk-pic.sk .a-list{flex-direction:column}.ovk-pic.sk .a-bars u{height:8px;background:linear-gradient(90deg,#ff5a7a 40%,#39445a 40%)}.ovk-pic.sk .a-bars u+u{background:linear-gradient(90deg,#ff5a7a 62%,#39445a 62%)}@media (prefers-reduced-motion:reduce){.ovk-w .ovk-map button,.ovk-map .pg,.ovk-pic .pg,.ovk-pic .n2{animation:none!important}}[data-theme=\"light\"] .ovk-wmc .ovk-tell{background:#fff}[data-theme=\"light\"] .ovk-wmc .ovk-tell em{background:#dfe5ee}" +
      ".ovk-tl{margin-top:12px;display:grid;gap:6px}.ovk-tl>small{color:var(--muted);font-size:11.5px}.ovk-tl>div{display:grid;grid-template-columns:74px 1fr 58px;align-items:center;gap:7px;font-size:11.5px;color:var(--muted)}.ovk-tl em{font-style:normal}.ovk-tl u{display:block;height:8px;border-radius:4px;background:#232a34;text-decoration:none;overflow:hidden}.ovk-tl u i{display:block;height:100%;border-radius:4px;background:var(--accent)}.ovk-tl u.dots{display:flex;gap:3px;background:none}.ovk-tl u.dots i{flex:1 1 0;background:#4d7fd6}.ovk-tl span{text-align:right;color:var(--ink);font-weight:700}.ovk-tl .off{opacity:.4}" +
      ".ovk-sh{margin:12px 12px 5px;font-size:13px;font-weight:800;color:var(--ink)}.ovk-sh small{margin-left:7px;font-size:11.5px;font-weight:500;color:var(--muted)}.ovk-w .ovk-sh+.ovk-d,.ovk-w .ovk-sh+.ovk-st,.ovk-w .ovk-sh+.ovk-o{margin-top:0}.ovk-a>.ovk-st,.ovk-a>.ovk-o{margin:0 12px 6px}.ovk-a>.ovk-note{margin:10px 12px}" +
      ".ovk-gp{margin:0 12px 12px}" +
      ".ovk-w .ovk-pl{padding-top:2px;padding-bottom:2px;border:0}.ovk-w .ovk-pl .ovk-o>span{flex:none;width:98px;white-space:nowrap}.ovk-w .ovk-wr{grid-template-columns:118px 1fr;margin:0 12px 5px;align-items:flex-start}.ovk-w .ovk-wr>span{flex:none;width:118px;padding-top:5px;white-space:nowrap}.ovk-w .ovk-wr>div{display:flex;flex-wrap:wrap;gap:4px}.ovk-w .ovk-wr em{font-style:normal;font-size:11.5px;color:var(--muted);align-self:center;margin-left:4px}.ovk-th{display:flex;align-items:center;gap:8px;margin:10px 12px 8px;color:var(--muted);font-size:12px}.ovk-th .ovk-tr{margin-left:auto}.ovk-w .ovk-tr{all:unset;box-sizing:border-box;cursor:pointer;padding:6px 11px;border:1px solid #3a414b;border-radius:7px;color:var(--ink);font-size:12px;font-weight:700}.ovk-tr:hover{border-color:var(--accent)}.ovk-tr[disabled]{opacity:.45;cursor:default}" +
      ".ovk-pc{display:inline-flex;flex:none;border:1px solid #3a414b;border-radius:7px;overflow:hidden}.ovk-w .ovk-pc button{all:unset;box-sizing:border-box;cursor:pointer;padding:6px 10px;font-size:12px;font-weight:700;color:var(--muted);white-space:nowrap}.ovk-w .ovk-pc button+button{border-left:1px solid #3a414b}.ovk-w .ovk-pc button.on{background:var(--accent);color:#17130a}.ovk-w .ovk-pc button[disabled]{opacity:.45;cursor:default}.ovk-w .ovk-pc button:focus-visible{outline:2px solid var(--ink);outline-offset:-2px}" +
      ".ovk-tm{display:grid;grid-template-columns:118px minmax(60px,1fr) auto 44px;align-items:center;gap:10px;margin:0 12px 6px;padding:9px 11px;background:#1b1f26;border-radius:8px}.ovk-tn b{display:block;font-size:13.5px}.ovk-tn small{display:block;margin-top:1px;font-size:11px;color:var(--muted)}.ovk-w .ovk-gz{grid-template-columns:118px minmax(60px,1fr) 52px}.ovk-tm input{width:100%;margin:0;accent-color:var(--accent);cursor:pointer}.ovk-tm input[disabled]{opacity:.45;cursor:default}.ovk-tm output{text-align:right;font-size:14px;font-weight:800;color:var(--accent);white-space:nowrap}" +
      ".ovk{--accent:#f5ba31;--muted:#a2aebd;--line:#2a3039;--panel:#15181d;--ink:#e9edf2;box-sizing:border-box;width:372px;max-height:640px;transition:none;overflow-y:auto;overflow-x:hidden;scrollbar-width:thin;scrollbar-color:#535e6d var(--panel);overscroll-behavior:contain;background:var(--panel);color:var(--ink);font-size:13px;line-height:1.25;border:1px solid #3a414b;border-radius:9px}",
      ".ovk *{box-sizing:border-box}.ovk button{font:inherit;cursor:pointer;color:inherit;padding:0;border:0;background:transparent;min-height:0}.ovk button:disabled{cursor:default;opacity:.52}.ovk button:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}",
      ".ovk-h,.ovk-all,.ovk-f,.ovk-fold,.ovk-rw,.ovk-r,.ovk-bx{display:flex;align-items:center}",
      ".ovk-h,.ovk-f{justify-content:space-between;padding:0 11px;gap:6px}.ovk-h{position:sticky;top:0;z-index:2;height:47px;background:var(--panel);border-bottom:1px solid var(--line)}",
      ".ovk-h b{display:block;font-size:14.5px}.ovk-h small{display:block;font-size:11.5px;color:var(--muted);margin-top:2px}.ovk-h em{color:var(--accent);font-weight:800;font-style:normal}",
      ".ovk .ovk-x{width:26px;height:26px;font-size:15px;color:var(--muted)}.ovk .ovk-x:hover,.ovk .ovk-dt:hover{color:var(--accent)}",
      ".ovk-all{height:38px;padding:0 11px;gap:6px}.ovk-all button{flex:1;height:28px;font-weight:700;border:1px solid #566171;border-radius:5px;font-size:12.5px}.ovk-all .ovk-off{background:#2a1718;color:#ff908b;border-color:#ae4042}.ovk-all .ovk-on:enabled{background:#173a2e;color:#8fe6c3;border-color:#397e66}",
      ".ovk-st{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:44px;gap:4px;padding:0 11px 3px}.ovk-st button{display:flex;flex-direction:column;justify-content:center;align-items:center;gap:1px;border:1px solid #404957;border-radius:5px;min-width:0}",
      ".ovk .ovk-o.ovk-wr{grid-template-columns:104px 1fr}.ovk-st button .ovk-lk{display:block;flex:none;width:34px;height:9px;border-radius:3px;border:1px solid rgba(255,255,255,.28);background:linear-gradient(90deg,#0e1117 70%,#f6b73c 70%)}.ovk-st button .ovk-lk.lk-a{background:linear-gradient(90deg,#101e33 70%,#ffce59 70%)}.ovk-st button .ovk-lk.lk-e{border-radius:0;background:linear-gradient(90deg,#f3ddbc 70%,#a22a1b 70%)}.ovk-st button .ovk-lk.lk-c{border-radius:5px;background:linear-gradient(90deg,#1b1839 70%,#cefa69 70%)}.ovk-st button.th em{font-style:normal;font-size:10.5px;color:var(--muted);line-height:1}.ovk-st button.th.on em{color:#ffdb85}.ovk-st span{overflow:hidden;text-overflow:ellipsis;max-width:100%}.ovk-stn{margin-top:0}",
      ".ovk-st button b{font-size:12.5px}.ovk-st span{font-size:11.5px;color:var(--muted);white-space:nowrap;letter-spacing:-.5px}.ovk-st button.on{background:#382f19;border-color:var(--accent);color:#fff}.ovk-st button.on span{color:#ffdb85}",
      ".ovk-g{height:21px;line-height:21px;color:var(--muted);padding:0 11px;font-size:11.5px;font-weight:600}",
      ".ovk-rw{flex-wrap:wrap;min-height:31px;padding:0 7px 0 11px;border-top:1px solid color-mix(in srgb,var(--line) 70%,transparent);gap:0 6px}",
      ".ovk-rw.open,.ovk-rw:not(.muted):hover,.ovk-st button:enabled:hover,.ovk-fold:hover,.ovk-o button:hover{background-color:rgba(137,157,180,.12)}",
      ".ovk .ovk-r{height:30px;flex:1;gap:7px;text-align:left;white-space:nowrap}.ovk-r b{font-size:13px;font-weight:650}.ovk-ic{width:17px;font-size:13px;text-align:center}",
      ".ovk-bx{width:15px;height:15px;border:1.5px solid #687485;border-radius:3px;justify-content:center;font:900 12px/1 sans-serif;color:#191505}.ovk-r.on .ovk-bx{border-color:var(--accent);background:var(--accent)}",
      ".ovk-tag{border-radius:10px;white-space:nowrap;font-size:11.5px;line-height:1.2}.ovk-tag{padding:1px 7px}.ovk-tag.web{color:#93ceff;background:#1f3449}.ovk-tag.fm{color:#85eac2;background:#163a2e}.ovk-rw.muted .ovk-tag{background:transparent;color:var(--muted)}",
      " .ovk-o button.on{background:var(--accent);color:#241800;font-weight:800}",
      ".ovk .ovk-dt{width:27px;height:28px;font-size:14px;color:var(--muted)}.ovk-rw.open .ovk-dt{color:var(--accent)}",
      ".ovk .ovk-fold{width:100%;height:27px;gap:7px;padding:0 11px;border-top:1px solid var(--line);background:rgba(111,138,163,.075);font-size:12px;text-align:left;white-space:nowrap}.ovk-fold b{font-weight:600}.ovk-fold span,.ovk-fold em{font-size:11.5px;color:var(--muted);font-style:normal}.ovk-fold em{margin-left:auto}.ovk-fold span{overflow:hidden;text-overflow:ellipsis;letter-spacing:-.4px}",
      ".ovk-d{flex:0 0 100%;padding:4px 10px 6px 20px;font-size:12px}.ovk-d p{margin:0 0 5px;color:var(--muted);line-height:1.45}.ovk-o{display:grid;grid-template-columns:62px 1fr;align-items:center;gap:4px;margin:4px 0}.ovk-o>span{font-size:11.5px;font-weight:700;color:var(--muted)}",
      ".ovk-o>div{display:flex;flex-wrap:wrap;gap:4px;align-items:center}.ovk-o button{height:24px;padding:0 7px;border-radius:5px;border:1px solid #505b69;font-size:12px;white-space:nowrap}",
      ".ovk-f{height:28px;border-top:1px solid var(--line);font-size:11.5px}.ovk-f button{font-weight:650;color:var(--muted)}.ovk-f button:hover{color:var(--accent)}",
      ".ovk-a .ovk-h{height:42px;border-bottom:0}.ovk-a .ovk-h small{margin-top:1px}",
      ".ovk-ov .ovk-h{cursor:move;user-select:none;-webkit-user-select:none}.ovk-ov .ovk-h button{cursor:pointer}",
      ".ovk-pre{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;padding:2px 11px 0}.ovk .ovk-pre button{display:block;height:74px;padding:0 4px;text-align:center;border:1.5px solid #3a414b;border-radius:8px;background:rgba(137,157,180,.07)}",
      ".ovk-pre b{display:block;margin-top:6px;font-size:14.5px;font-weight:800}.ovk-pre small{display:block;margin-top:1px;font-size:12px;color:var(--muted)}.ovk .ovk-pre button.on{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 16%,var(--panel))}.ovk .ovk-pre button:enabled:hover{border-color:var(--accent)}",
      ".ovk-pre i{display:flex;justify-content:center;align-items:flex-end;gap:3px;height:14px}.ovk-pre u{width:5px;height:6px;border-radius:1px;background:#59657a}.ovk-pre u+u{height:10px}.ovk-pre u+u+u{height:14px}.p-lite u:first-child,.p-std u:nth-child(-n+2),.p-rich u{background:var(--accent)!important}",
      ".ovk.ovk-a .ovk-prn{display:flex;margin:0;justify-content:space-between;gap:8px;min-height:27px;align-items:center;padding:3px 12px 2px;font-size:12px}.ovk .ovk-prn button{flex:none;height:22px;padding:0 8px;border:1px solid #505b69;border-radius:5px;font-size:12px;font-weight:700;color:var(--ink)}.ovk .ovk-prn button:hover{border-color:var(--accent)}",
      ".ovk-at{display:flex;align-items:center;gap:9px;padding:0 12px 8px;font-size:12px;color:var(--muted)}.ovk-at>span{font-weight:700}.ovk-at small{font-size:11.5px}.ovk .ovk-at .ovk-pc button{padding:0 10px;height:24px;font-size:12px}",
      ".ovk-w .ovk-dg{margin:0 12px 6px}.ovk.ovk-ask{padding-bottom:11px;border-color:var(--accent)}.ovk-ask .ovk-h{height:52px!important}.ovk-ask .ovk-h b{font-size:15.5px}.ovk-ask .ovk-h small{font-size:12px}",
      ".ovk-note{margin:0;padding:5px 12px 6px;font-size:11.5px;color:var(--muted)}",
      ".ovk-note i{display:inline-block;width:9px;height:9px;margin:0 4px 0 2px;border-radius:2px;border:1.5px solid var(--accent);vertical-align:-1px}.ovk-note i.f{border-color:#5fd0a8;margin-left:9px}",
      ".ovk-map{position:relative;height:126px;margin:0 11px 6px;border:1px solid #3a414b;border-radius:7px;overflow:hidden;background:linear-gradient(#2a303b 0 28%,#2c7040 28% 100%)}",
      ".ovk-map i{position:absolute;top:5px;height:14px;padding:0 5px;border-radius:3px;background:#3b1e55;color:#d9c8ee;font:600 9.5px/14px inherit;font-style:normal;white-space:nowrap}",
      ".ovk-w .ovk-map button{position:absolute;display:flex;align-items:center;justify-content:center;padding:0 2px;border-radius:5px;font-size:11.5px;font-weight:700;line-height:1.1;letter-spacing:-.4px;text-align:center;background:rgba(14,17,22,.4);border:1.5px dashed #9aa6b6;color:#d3dbe6}",
      ".ovk-w .ovk-map button.on{background:rgba(14,17,22,.93);border:1.5px solid var(--accent);color:#fff}.ovk-w .ovk-map button.on.fm{border-color:#5fd0a8}.ovk-w .ovk-map button:enabled:hover{border-color:#fff}",
      ".ovk-wf{display:flex;flex:none;border:1px solid #4a5462;border-radius:6px;overflow:hidden}.ovk .ovk-wf button{width:31px;height:22px;font-size:11.5px;font-weight:700;color:var(--muted)}.ovk .ovk-wf button[data-ovkrec]{width:auto;padding:0 6px;white-space:nowrap}.ovk .ovk-wf button[data-ovkrec][disabled]{opacity:.45}.ovk .ovk-wf button.on{background:var(--accent);color:#241800}.ovk .ovk-wf button[data-v=fm].on{background:#5fd0a8;color:#06281c}.ovk .ovk-wf button:enabled:not(.on):hover{color:var(--ink)}",
      ".ovk .ovk-swb{flex:none;display:flex;align-items:center;height:34px;padding-left:4px}.ovk-swb.on .ovk-sw{background:var(--accent)}.ovk-swb.on .ovk-sw:after{left:17px;background:#1b1503}",
      ".ovk-gr{display:grid!important;gap:4px}.ovk .ovk-gr button{padding:0 2px;letter-spacing:-.3px;text-align:center}",
      ".ovk-a .ovk-rw{min-height:34px;padding:0 4px 0 11px}.ovk-a .ovk-r{height:34px;min-width:0}.ovk-a .ovk-r b{font-size:13.5px}.ovk-a .ovk-r small{font-size:11.5px;color:var(--muted);overflow:hidden;text-overflow:ellipsis}.ovk-a .ovk-ic{width:19px;font-size:14px}",
      ".ovk-sw{position:relative;flex:none;margin-left:auto;width:34px;height:20px;border-radius:10px;background:#3d4550}.ovk-sw:after{content:'';position:absolute;left:3px;top:3px;width:14px;height:14px;border-radius:50%;background:#aeb7c4;transition:left .12s}",
      ".ovk-r.on .ovk-sw{background:var(--accent)}.ovk-r.on .ovk-sw:after{left:17px;background:#1b1503}.ovk-a span.ovk-dt{display:block;width:27px}",
      ".ovk-a .ovk-fold{height:30px}.ovk-a .ovk-d .ovk-st{padding:0;margin:2px 0 6px}.ovk-a .ovk-d{padding:2px 10px 8px 12px}",
      ".ovk .ovk-ar{border-top:0;padding-bottom:4px}.ovk .ovk-ar button{height:36px}.ovk .ovk-ar [data-ovkar]{flex:1.6;font-size:13.5px;background:var(--accent);border-color:var(--accent);color:var(--onaccent,#11202b)}",
      ".ovk-ft{display:flex;gap:6px;padding:9px 11px 8px;border-top:1px solid var(--line)}.ovk .ovk-ft button{flex:1;height:30px;border:1px solid #4a5462;border-radius:6px;font-size:12.5px;font-weight:700;white-space:nowrap}.ovk .ovk-ft button:enabled:hover{border-color:var(--accent)}",
      ".ovk .ovk-ft .ovk-off{color:#ff908b;border-color:#8c383a}.ovk .ovk-ft .ovk-on:enabled{background:#173a2e;color:#8fe6c3;border-color:#397e66}",
      ".ovk-a .ovk-f{border-top:0;height:24px;padding-bottom:4px}.ovk-a .ovk-f span{color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ovk-a .ovk-f button{flex:none}",
      "html.ypt200 .ovk :is(.ovk-tag,.ovk-bx,.ovk-fold,.ovk-st){border-radius:1px!important;font-family:var(--pt-font)!important}",
      "html.overlay:has(#ovRoot.ckwin),html.overlay:has(#ovRoot.ckwin) body{overflow:hidden}html.overlay #ovRoot.ckwin{display:inline-block;position:absolute;left:0;top:0;width:max-content;max-width:none;background:transparent;padding:0}",
      "html.overlay #ovRoot.ckwin .ovk-pill{display:flex;align-items:center;gap:7px;height:34px;padding:0 12px;border-radius:8px;border:1px solid #f5c96b;background:#15181d;color:#fff;font:inherit;font-size:14px;font-weight:800;cursor:pointer;white-space:nowrap}",
      "html.overlay #ovRoot.ckwin .ovk-pill b{color:#aebbd0;font-weight:700}html.overlay #ovRoot.ckwin .ovk-pill.none{border-color:#6b2c25}html.overlay #ovRoot.ckwin .ovk-pill.none b{color:#ffb4a8}",
      "html.overlay #ovRoot.ckwin .ovk-pill i{font-style:normal;color:#aebbd0;font-size:11.5px}html.overlay #ovRoot.ckwin .ovk-pill.mini{height:24px;padding:0 9px 0 8px;gap:6px;border-radius:5px;border-color:#343943;font-size:11.5px}",
      "html.overlay #ovRoot.ckwin .ovk-pill.open{width:372px;box-sizing:border-box;border-radius:9px 9px 0 0;border-color:#3a414b;border-bottom:0}html.overlay #ovRoot.ckwin .ovk-pill.open i{margin-left:auto;font-size:12px}html.overlay #ovRoot.ckwin .ovk-pill.open+.ovk{border-radius:0 0 9px 9px}"
    ].join('\n');
    document.head.appendChild(s);
  }
  try { window.addEventListener('pagehide', flushNow); } catch (e) { }
  Y.mods = Y.mods || {};
  // day-v1: the few switches of the first-day sheet on 홈: the same config read, checks and save as the list
  function quick(done) {
    begin();
    var n = 0, t = setInterval(function () { if (loading && ++n < 40) return; clearInterval(t); done({ can: function (k) { return k === 'on' || canFm(); }, on: function (k) { return checked(current(), k); }, flip: function (k) { toggleRow(current(), k); } }); }, 100);
  }
  // ov-studio-v1: what the settings window of the main page (mod-ovstudio.js) builds on; the list over FM does not load it
  var core = { S: S, FM: FM, IDS: IDS, DET: DET, MAP: MAP, REC: REC, TWIN: TWIN, TIMES: TIMES, PACE: PACE, PRE: PRE, CAST: CAST, MO: MO, LOOKS: LOOKS, PL: PL, CAST_FIRST: CAST_FIRST, MINE: MINE,
    K: K, act: act, begin: begin, reload: reload, coachFreq: coachFreq, current: current, schedule: schedule, canFm: canFm, need: need, piece: piece, checked: checked, inFm: inFm, web: web, side: side, recAt: recAt, capOne: capOne, capSplit: capSplit, lookMode: lookMode, lookId: lookId,
    timeOf: timeOf, timeMirror: timeMirror, paceAll: paceAll, preOf: preOf, preNow: preNow, same: same, obj: obj, saved: saved, store: store, stageGet: stageGet, stageDel: stageDel, castOn: castOn, castGrp: castGrp, castOf: castOf, castHow: castHow, lessOf: lessOf, capOf: capOf, GRP: GRP, LEV: LEV, grpSet: grpSet, levelOf: levelOf, preNear: preNear, popSet: popSet, popIs: popIs, moOff: moOff, moSize: moSize, goalZoom: goalZoom, SEE: SEE, seeIds: seeIds, seeOf: seeOf,
    picOf: picOf, artLoad: artLoad, themeId: themeId, shopMod: shopMod, total: total, arranging: arranging, moved: function () { return base && base.moved || []; }, sees: function (v) { return Object.assign({}, base && base.sees, v.see); }, loading: function () { return loading; }, close: close };
  Y.mods.ovck = { core: core, quick: quick, migrate: migrate, toggleMc: toggleMc, close: close, ovTick: ovTick, isOpen: active, listHtml: listHtml };
  // The main page can relay a click during lazy loading. Consume it once the module is ready.
  if (isOv) {
    var pending = saved('yagobi.ovckask');
    if (pending && pending.quick === true) ask(pending);
  }
})();
