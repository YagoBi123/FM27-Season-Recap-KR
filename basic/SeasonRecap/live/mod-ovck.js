/* FM overlay checklist. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || (Y.mods && Y.mods.ovck)) return;
  var esc = Y.esc || function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
  var K = function () { return Y.ovck; };
  var G = [
    ['경기 중', [
      ['on', '💬', '팬 채팅'], ['board', '📺', '정보판', '순위 · 흐름 · 기록'], ['cap', '🗨️', '비서 자막'], ['scorer', '🌟', '득점 카드'],
      ['pp', '📋', '선수 기록 판'], ['goal', '🎆', '골 연출']]],
    ['가끔 쓰는 것', [
      ['subcard', '🔄', '교체 카드'], ['pktrack', '🥅', '승부차기'], ['info', '📊', '경기 기록 상자', 'FM 안 · 오른쪽 위']],
      '교체 카드 · 승부차기 · 큰 순간만'],
    ['경기 밖 알림', [
      ['mcard', '🏟️', '경기 카드'], ['notice', '🔔', '짧은 알림'], ['recap', '📒', '결산 최근 경기']],
      '경기 카드 · 짧은 알림 · 결산']
  ];
  var PL = { tl: '왼쪽 위', tc: '위 가운데', tr: '오른쪽 위', bl: '왼쪽 아래' };
  var FM = {
    board: ['순위 · 흐름 · 다른 경기 · 이야기 · 기록을 번갈아 보여줘요. FM 안에서는 누르면 고정돼요. 채팅 창을 고르면 팬 채팅이 보일 때 그 위에 나와요.', []],
    info: ['두 팀의 xG · 점유율 · 슈팅 · 유효 슛을 보여줘요.', ['tr', 'tc', 'bl']],
    cap: ['비서가 상황에 맞춰 한마디씩 해요. 따로 떼면 끌어서 옮길 수 있어요 (새 모양은 Alt를 누른 채 끌기).', []],
    pp: ['우리 팀 선수의 평점과 체력을 보여줘요. FM 안에서 끌어 옮길 수 있어요.', ['tr']],
    goal: ['우리 팀이 골을 넣을 때 GOAL! 연출을 보여줘요.', ['tc', 'tr', 'bl']],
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
      if (!obj(raw) || j.ok === false || (raw.pieces != null && !obj(raw.pieces)) || (raw.ui != null && !obj(raw.ui))) throw Error('read');
      var cfg = copy(raw), txt = String(j.txt || '').trim().toLowerCase(), words = txt.split(/[\s,]+/);
      ['resetPlace', 'resetSize', 'baseCfgTag', 'cfgTag', 'moved', 'sizes', 'txt', 'panelStatus', 'ok'].forEach(function (k) { delete cfg[k]; });
      // A valid empty on-disk profile carries its tag. An empty response without one may be a connection failure.
      if (!Object.keys(cfg).length && !/^(1|on)$/.test(words[0]) && !/^[a-f0-9]{64}$/i.test(j.cfgTag || '')) throw Error('read');
      var locked = /^(0|off)$/.test(words[0]);
      var styleBase = null;
      if (typeof cfg.on !== 'boolean' && !locked) { styleBase = copy(cfg); seedTxt(cfg, words); }
      if (cfg.pieces) IDS.forEach(function (k) { if (own(cfg.pieces, k) && !obj(cfg.pieces[k])) throw Error('read'); });
      return { cfg: cfg, styleBase: styleBase, tag: j.cfgTag, locked: locked, moved: Array.isArray(j.moved) ? j.moved : [] };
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
    IDS.forEach(function (k) { c.pieces[k] = Object.assign({ on: has(k) || k === 'info' || k === 'board' }, extra[k], c.pieces[k]); });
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
      if (pending(MIG_INFO) && !off) pcs.info = Object.assign({}, pcs.info, { on: true });
      else if (pending(MIG_INFO) && none && source.styleBase && typeof (original.info || {}).on !== 'boolean') pcs.info = Object.assign({}, pcs.info, { on: false });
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
  function begin() {
    S.fold = (+saved(FOLD) || 0) & 6;
    if (timer || flight.length || queued.length) return;
    var request = ++epoch;
    base = null; S.msg = ''; loading = true;
    migrate().then(readConfig).then(function (fresh) {
      if (request !== epoch) return;
      base = fresh; S.msg = fresh.locked ? 'FM 안 표시가 꺼져 있어요' : '';
    }).catch(function () { if (request === epoch) S.msg = '⚠ FM 연결 확인'; }).then(function () {
      if (request === epoch) { loading = false; if (active()) redraw(); }
    });
  }
  function canFm() { return !!base && !base.locked; }
  function piece(cfg, k) { return cfg && cfg.pieces && cfg.pieces[k] || {}; }
  function enabled(cfg, k) { return (k === 'info' || k === 'board') ? piece(cfg, k).on !== false : piece(cfg, k).on === true; }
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
      if (op.rsz) view.rsz = true;   // size-all-v1: 'first size' for the in-FM pieces too
      if (!cfg) return;
      if (op.style) { applyLook(cfg, op.style); view.style = true; }
      if (op.fm || op.place || op.board || op.where || op.scorer) { edited = true; cfg.pieces = cfg.pieces || {}; }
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
  function checked(v, k) { return inFm(v, k) || (own(DET, k) && web(v, k)); }
  function count(v, rows) { return rows.filter(function (r) { return checked(v, r[0]); }).length; }
  function total(v) { return G.reduce(function (n, g) { return n + count(v, g[1]); }, 0); }
  function writeWeb(values) {
    WEB.forEach(function (k) { if (own(values, k)) K().set(k, !!values[k]); });
  }
  function broadcast(c) {
    var next = { goallook: c.goallook, setchat: c.setchat === true, gAuto: c.gAuto === true };
    gAuto(next.gAuto);
    try { if (Y.matchSet) Y.matchSet.accept(next); } catch (e) { }
    try { var bc = new BroadcastChannel('yagobi.infm.matchSet'); bc.postMessage(next); bc.close(); } catch (e) { }
  }
  // save-now-v1 (PC 12-22: a look switch pressed at the final whistle never reached FM): one-press choices save at once,
  // and a save still waiting goes out when the window is hidden or closed (see saveWaits / flushNow).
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
      if (v.rsz) payload.resetSize = ['board', 'cap', 'info', 'pp', 'goal', 'scorer', 'subcard', 'pktrack'];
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
            moved: Array.isArray(j.moved) ? j.moved : fresh.moved.filter(function (k) { return v.resets.indexOf(k) < 0; }) };
          writeWeb(v.web);
          if (flight.some(function (op) { return own(op, 'prev'); })) store(PREV, v.prev);
          if (v.style) broadcast(base.cfg);
          try { if (Y.mods.infm && Y.mods.infm.refresh) Y.mods.infm.refresh(); } catch (e) { }
          S.msg = '✓ 저장했어요';
        });
    }
    readConfig().then(function (fresh) { return send(fresh, false); }).catch(function (err) {
      if (attemptedUndo && !posted) store(PREV, oldPrev);
      base = !posted && latest ? latest : null;
      S.msg = err.message === 'storage' ? '⚠ 이전 설정을 기억하지 못했어요' : err.message === 'size' ? '⚠ 설정 용량 초과' : err.message === 'conflict' ? '⚠ 다시 선택해 주세요' : '⚠ FM 연결 확인';
    }).then(function () {
      flight = [];
      if (queued.length) { S.msg = '저장 중…'; if (!timer) flush(); }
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
  var LOOKS = [['h', '방송 유리판', '유리판'], ['e', '골 특보', '골특보'], ['a', '클럽 임팩트', '클럽'], ['b', '데이터 데스크', '데이터'],
    ['c', '나이트 매치', '나이트'], ['d', '터치라인', '터치'], ['f', '홈 엔드', '홈엔드'], ['g', '그라운드 라이트', '그라운드']];
  function styleHtml(v) {
    var cur = String(v.cfg && v.cfg.goallook || document.documentElement.getAttribute('data-yg-set') || '').trim().toLowerCase();   // look-norm-v1: same rule as FM (InFmPush.ParseGoalLook) and mod-infmset normGoalLook
    if (!/^[a-h]$/.test(cur)) cur = 'h';
    return '<div class="ovk-st" role="group" aria-label="중계 스타일">' + LOOKS.map(function (l) {
      return '<button type="button" data-ovkst="' + l[0] + '" class="' + (cur === l[0] ? 'on' : '') + '" aria-pressed="' + (cur === l[0]) +
        '" title="' + l[1] + '"' + (!canFm() ? ' disabled' : '') + '><b>' + l[0].toUpperCase() + '</b><span>' + l[2] + '</span></button>';
    }).join('') + '</div>';
  }
  // ov-set-a-v1 (jacob 12-22 "오버레이 설정도 새로 리뉴얼 · 더 쓰기 편하고 · 필요없는 거 없애고 · 보기 쉽게", picked A):
  // one look switch on top (새 모양 = Yagobi window / FM 안), a small screen map, six switches, the rest folded.
  function chatPp() { try { return (JSON.parse(localStorage.getItem('yagobi.fanchat') || '{}') || {}).pp === true; } catch (e) { return false; } }
  function stageGet(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function stageDel(keys) { try { keys.forEach(function (k) { localStorage.removeItem(k); }); } catch (e) { } }
  function webHost() { try { return !!(window.chrome && window.chrome.webview); } catch (e) { return false; } }   // web-host-v1: no Yagobi window = the core keeps the FM look
  // per-piece-v1 (jacob 12-22 "하나하나 fm안 - 웹 정할 수 있게 · 지금은 일괄"): 정보판 · 비서 · 득점 카드 each pick 웹 / FM on their row;
  // the two big buttons stay as "all at once". Same rules as the core (ReportPanel.InFmGoal): the board decides for itself, the scorer
  // card and the 비서 line can be on the web only while the board is (its window draws them); cap.where 'solo' = the FM caption, apart.
  // per-piece-v2: each piece stands alone (the core and the stage window now open for a single web piece): the scorer card follows the
  // board only while unset; the 비서 line is web on 'chat', FM on 'solo', and on 'board' it goes where the board is.
  function side(v, k) {
    var w = piece(v.cfg, 'board').web, bw = w === true || (w !== false && webHost());   // web-default-v1: web unless FM was picked
    if (k === 'board') return bw ? 'web' : 'fm';
    if (k === 'scorer') { var sw = piece(v.cfg, 'scorer').web; return sw === true || (sw !== false && bw) ? 'web' : 'fm'; }
    var where = piece(v.cfg, 'cap').where;
    return where === 'chat' || (where !== 'solo' && bw) ? 'web' : 'fm';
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
  function modeHtml(v) {
    var m = lookMode(v), no = !canFm() ? ' disabled' : '';
    return '<div class="ovk-mode" role="group" aria-label="한꺼번에 바꾸기">' + [['web', '✨ 전부 새 모양', '야고비 창 · 기본'], ['fm', '전부 FM 안', '더 가벼움']].map(function (r) {
      return '<button type="button" data-ovkmode="' + r[0] + '" class="' + (m === r[0] ? 'on' : '') + '" aria-pressed="' + (m === r[0]) + '"' + no +
        '><b>' + r[1] + '</b><small>' + r[2] + '</small></button>';
    }).join('') + '</div><p class="ovk-note">' + (!canFm() ? need() + ' · 지금은 팬 채팅만 바꿀 수 있어요' :
      (m === 'mix' ? '조각마다 따로 골랐어요 · ' : '') + '<i class="w"></i>야고비 창 <i class="f"></i>FM 안') + '</p>';
  }
  var MAP = { board: [34, 5, 32, 17, '정보판'], scorer: [2, 18, 26, 21, '득점 카드'], goal: [36.5, 40, 27, 18, '골 연출'], pp: [75, 18, 23, 28, '선수 기록 판'], on: [75, 56, 23, 39, '팬 채팅'] };
  function mapHtml(v) {
    var cap = capSplit(v) ? [27, 78, 45, 16] : [34, 23.5, 32, 13];
    var h = '<div class="ovk-map" aria-label="뜨는 자리"><i style="left:2%">FM 스코어보드</i><i style="right:2%">FM 전술 버튼</i>';
    Object.keys(MAP).concat('cap').forEach(function (k) {
      var b = k === 'cap' ? cap.concat('비서 자막') : MAP[k], on = checked(v, k), no = own(FM, k) && !canFm();
      var fm = k === 'on' ? false : TWIN.indexOf(k) < 0 || side(v, k) === 'fm';
      if (k === 'pp' && chatPp()) { b = [75, 44, 23, 12, '선수 기록']; fm = false; }   // chat-pp-set-v1: on the map it sits on top of the chat, in the window's colour
      h += '<button type="button" data-ovkm="' + k + '" class="' + (on ? 'on' : '') + (fm ? ' fm' : '') + '" aria-pressed="' + on + '" title="' + b[4] + (fm ? ' (FM 안)' : ' (야고비 창)') + (on ? ' 끄기' : ' 켜기') + '"' + (no ? ' disabled' : '') +
        ' style="left:' + b[0] + '%;top:' + b[1] + '%;width:' + b[2] + '%;height:' + b[3] + '%">' + b[4] + '</button>';
    });
    return h + '</div>';
  }
  function need() { return loading ? '불러오는 중…' : base && base.locked ? 'FM 안 표시 꺼짐' : '경기 중 FM 연결 필요'; }
  function lookName(v) {
    var cur = String(v.cfg && v.cfg.goallook || '').trim().toLowerCase(), hit = LOOKS.filter(function (l) { return l[0] === cur; })[0];
    return (hit || LOOKS[0])[1];
  }
  function hasGear(v, k) {
    if (k === 'on' || k === 'goal' || k === 'cap' || k === 'board') return true;   // board-keep-v1: the board always has its 보이기 choice
    if (k === 'scorer') return side(v, k) !== 'web';
    return own(FM, k) && FM[k][1].length > 1;
  }
  function fmDetail(v, k) {
    var pc = piece(v.cfg, k), opts = FM[k][1], place = (k === 'scorer' ? pc.place7 : pc.place) || opts[0];
    var moved = base && base.moved.indexOf(k) >= 0 && v.resets.indexOf(k) < 0;
    var capOpt = '';
    if (k === 'cap') {
      var split = capSplit(v), only = side(v, 'cap') !== side(v, 'board');   // nothing to sit under when the board is on the other side
      // cap-chat-v1 (jacob 12-22 '채팅에 비서합치는 시안' → picked A 채팅 맨 위 비서 자리): a third place in the web look
      var inChat = side(v, 'cap') === 'web' && stageGet('yagobi.stage.cap') === 'chat';
      capOpt = '<div class="ovk-o"><span>자리</span><div>' + [['board', '정보판 아래'], ['solo', '따로']].concat(side(v, 'cap') === 'web' ? [['chat', '팬 채팅 맨 위']] : []).map(function (row) {
        var on = row[0] === 'chat' ? inChat : !inChat && split === (row[0] === 'solo');
        return '<button type="button" data-ovkcap="' + row[0] + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '"' +
          (row[0] === 'chat' ? '' : !canFm() || (only && row[0] === 'board') ? ' disabled title="정보판과 같은 쪽일 때 붙일 수 있어요"' : '') + '>' + row[1] + '</button>';
      }).join('') + '</div></div>';
    }
    // board-keep-v1: when the board shows (only with news, or all match long). Kept on this PC; absent = as before.
    if (k === 'board') { var keepOn = stageGet('yagobi.board.keep') === 'on';
      capOpt = '<div class="ovk-o"><span>보이기</span><div>' + [['', '새 소식 때만'], ['on', '계속 켜 두기']].map(function (row) { var on = (row[0] === 'on') === keepOn;
        return '<button type="button" data-ovkkeep="' + row[0] + '" class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '">' + row[1] + '</button>'; }).join('') + '</div></div>'; }
    return '<div class="ovk-d"><p>' + FM[k][0] + '</p>' + (k === 'goal' ? styleHtml(v) : '') + capOpt +
      (opts.length > 1 ? '<div class="ovk-o"><span>자리</span><div>' + (moved ? '내가 옮긴 자리' : '') + opts.map(function (p) {
        return '<button type="button" data-ovkpl="' + k + '" data-v="' + p + '" class="' + (!moved && place === p ? 'on' : '') +
          '" aria-pressed="' + (!moved && place === p) + '"' + (!canFm() ? ' disabled' : '') + '>' + PL[p] + '</button>';
      }).join('') + '</div></div>' : '') + '</div>';
  }
  function sideHtml(v, k) {
    var cur = side(v, k);
    return '<span class="ovk-wf" role="group" aria-label="' + (k === 'board' ? '정보판' : k === 'cap' ? '비서 자막' : '득점 카드') + ' 모양">' + [['web', '창'], ['fm', 'FM']].map(function (r) {
      return '<button type="button" data-ovkpc="' + k + '" data-v="' + r[0] + '" class="' + (cur === r[0] ? 'on' : '') + '" aria-pressed="' + (cur === r[0]) + '" title="' +
        (r[0] === 'web' ? '야고비 창 (새 모양)' : 'FM 안') + '"' + (!canFm() ? ' disabled' : '') + '>' + r[1] + '</button>';
    }).join('') + '</span>';
  }
  function ppSideHtml() {
    var cur = chatPp() ? 'chat' : 'solo';
    return '<span class="ovk-wf" role="group" aria-label="선수 기록 자리">' + [['solo', '따로', 'FM 안에 따로 떠요'], ['chat', '채팅 위', '팬 채팅 창 맨 위에 붙어요. 그동안 FM 안 판은 쉬어요']].map(function (r) {
      return '<button type="button" data-ovkpp="' + r[0] + '" class="' + (cur === r[0] ? 'on' : '') + '" aria-pressed="' + (cur === r[0]) + '" title="' + r[2] + '">' + r[1] + '</button>';
    }).join('') + '</span>';
  }
  function rowHtml(v, r) {
    var k = r[0], fm = own(FM, k), disabled = fm && !canFm(), on = checked(v, k), gear = hasGear(v, k), op = gear && S.det === k;
    // chat-pp-set-v1 (jacob 12-22 "이거 합친거 어케보지" + "여기서한다고? 채팅이랑 합친버전?"): the 선수 기록 판 picks its place in its own row,
    // like 창 | FM beside the others: 따로 (the board in FM) or 채팅 위 (the strip of mod-chatpp.js; the same switch as 채팅 설정 › 채팅 위 선수 기록).
    var ppRow = k === 'pp', twin = TWIN.indexOf(k) >= 0 || ppRow, hint = twin ? '' : k === 'goal' ? lookName(v) : r[3] || '';
    return '<div class="ovk-rw' + (op ? ' open' : '') + (disabled ? ' muted' : '') + '"><button type="button" class="ovk-r' + (on ? ' on' : '') +
      '" data-ovkk="' + k + '" role="checkbox" aria-checked="' + on + '" title="' + esc(disabled ? need() : r[2]) + '"' + (disabled ? ' disabled' : '') +
      '><span class="ovk-ic" aria-hidden="true">' + r[1] + '</span><b>' + r[2] + '</b>' + (hint ? '<small>' + esc(hint) + '</small>' : '') +
      (twin ? '' : '<i class="ovk-sw" aria-hidden="true"></i>') + '</button>' +
      (twin ? (ppRow ? ppSideHtml() : sideHtml(v, k)) + '<button type="button" class="ovk-swb' + (on ? ' on' : '') + '" data-ovkm="' + k + '" aria-label="' + r[2] + (on ? ' 끄기' : ' 켜기') + '"' +
        (disabled ? ' disabled' : '') + '><i class="ovk-sw" aria-hidden="true"></i></button>' : '') +
      (gear ? '<button type="button" class="ovk-dt" data-ovkd="' + k + '" aria-label="' + r[2] + ' 설정" aria-expanded="' + op + '"' +
      (disabled ? ' disabled' : '') + '>' + (op ? '▴' : '▾') + '</button>' : '<span class="ovk-dt" aria-hidden="true"></span>') +
      (op ? fm ? fmDetail(v, k) : '<div class="ovk-d">' + (DET.on[0] ? '<p>' + esc(DET.on[0]) + '</p>' : '') + segs('on') + segs('all') + '</div>' : '') + '</div>';
  }
  function quietHtml(v) {
    var on = Object.assign({}, piece(v.cfg, 'info'), piece(v.cfg, 'board')).gsq === true, no = !canFm();
    return '<div class="ovk-rw' + (no ? ' muted' : '') + '"><button type="button" class="ovk-r' + (on ? ' on' : '') + '" data-ovkboard="gsq" data-v="' + (on ? 0 : 1) +
      '" role="checkbox" aria-checked="' + on + '"' + (no ? ' disabled' : '') + '><span class="ovk-ic" aria-hidden="true">🤫</span><b>큰 순간만 보기</b><small>정보판이 골 · 퇴장 때만</small>' +
      '<i class="ovk-sw" aria-hidden="true"></i></button><span class="ovk-dt" aria-hidden="true"></span></div>';
  }
  function listHtml(where) {
    var v = current(), n = total(v), blocked = loading || (v.prev && v.prev.fm && !canFm());
    var status = S.msg || (loading ? '불러오는 중…' : '누르면 바로 바뀌어요');
    var back = !n || (v.prev && !v.prev.version && !K().count());
    var h = '<div class="ovk ovk-a ' + (where === 'ov' ? 'ovk-ov' + (gearOn() ? ' ovk-g8' : '') : 'ovk-mc') + '"><div class="ovk-h"><div>' +
      '<b>👁 경기 화면</b><small><span role="status">' + esc(status) + '</span></small></div>' +
      '<button type="button" class="ovk-x" data-ovkx="1" aria-label="닫기">✕</button></div>' + modeHtml(v) + mapHtml(v);
    G.forEach(function (g, i) {
      if (g[2]) {
        var open = !!(S.fold & (1 << i));
        h += '<button class="ovk-fold" type="button" data-ovkfold="' + i + '" aria-expanded="' + open + '"><b>' +
          (open ? '▾ ' : '▸ ') + g[0] + '</b><span>' + g[2] + '</span><em>' + count(v, g[1]) + '/' + g[1].length + '</em></button>';
        if (!open) return;
      }
      h += g[1].map(function (r) { return rowHtml(v, r); }).join('') + (i === 1 ? quietHtml(v) : '');
    });
    h += '<div class="ovk-ft"><button type="button" data-ovkmv="1" title="팬 채팅 창을 끌어 옮겨요">✥ 자리 옮기기</button><button type="button" data-ovkrs="1" title="옮긴 자리와 바꾼 크기를 처음으로 되돌려요">↺ 처음 자리 · 크기</button>' +
      (back ? '<button type="button" class="ovk-on" data-ovkall="on"' + (blocked ? ' disabled title="경기 중 FM 연결 필요"' : '') + '>다시 켜기</button>' :
      '<button type="button" class="ovk-off" data-ovkall="off"' + (loading ? ' disabled' : '') + '>전부 끄기</button>') + '</div>' +
      '<div class="ovk-f"><span>' + (lookMode(v) !== 'fm' ? 'Alt를 누른 채 끌면 자리, 가장자리 · 모서리를 끌면 크기' : '가장자리 · 모서리를 끌면 크기') + '</span>' +
      (where === 'ov' ? '<button type="button" data-ovkpill="1" title="Alt를 누르고 끌면 옮겨요">' + (gearOn() ? '👁 버튼 늘 띄우기' : '채팅에서 열기') + '</button>' :
      '<button type="button" data-ovkset="1">설정 › 경기 중</button>') + '</div>';
    return h + '</div>';
  }
  function act(t) {
    if (!t || t.disabled) return false;
    var c = K(), v = current(), el;
    if ((el = t.closest('[data-ovkk]'))) toggleRow(v, el.getAttribute('data-ovkk'));
    else if ((el = t.closest('[data-ovkm]'))) toggleRow(v, el.getAttribute('data-ovkm'));
    else if ((el = t.closest('[data-ovkmode]'))) {
      // all three at once. A web caption is cap.where 'board' with the board on the web (the core sends it along and brings it back to FM
      // when no Yagobi window can draw), never 'chat', which would leave no caption anywhere without a window.
      if (canFm()) {
        var split = capSplit(v);   // the 비서 place follows the look
        if (el.getAttribute('data-ovkmode') === 'web') {
          stageDel(['yagobi.stage.where', 'yagobi.boardchat.look']); stageCap(split);
          schedule({ board: { web: true }, scorer: { web: true }, where: 'board', fm: { info: false } }, true);
        } else schedule({ board: { web: false }, scorer: { web: false }, where: split ? 'solo' : 'board' }, true);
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
          if (toWeb) { stageCap(true); schedule({ where: bw ? 'board' : 'chat' }, true); }   // beside a web board 'board' is the web caption, and the core can bring it back to FM
          else schedule({ where: bw || apart ? 'solo' : 'board' }, true);
        }
      }
    }
    else if ((el = t.closest('[data-ovkcap]')) && el.getAttribute('data-ovkcap') === 'chat') {
      try { localStorage.setItem('yagobi.stage.cap', 'chat'); } catch (e) { }   // cap-chat-v1: drawn by mod-chatcaption.js at the top of the fan chat
    }
    else if ((el = t.closest('[data-ovkcap]'))) {
      if (stageGet('yagobi.stage.cap') === 'chat' && !(canFm() && side(v, 'cap') === side(v, 'board'))) stageCap(true);   // leaving the chat place always works
      if (canFm() && side(v, 'cap') === side(v, 'board')) {
        var solo = el.getAttribute('data-ovkcap') === 'solo';
        if (side(v, 'cap') === 'web') stageCap(solo);
        else schedule({ where: solo ? 'solo' : 'board' }, true);
      }
    }
    else if ((el = t.closest('[data-ovkpp]'))) {
      try { var fcc = JSON.parse(localStorage.getItem('yagobi.fanchat') || '{}') || {}; fcc.pp = el.getAttribute('data-ovkpp') === 'chat'; localStorage.setItem('yagobi.fanchat', JSON.stringify(fcc)); } catch (e) { }
    }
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
      var style = el.getAttribute('data-ovkst'); if (canFm() && /^[a-h]$/.test(style)) schedule({ style: style });
    } else if ((el = t.closest('[data-ovkpl]'))) {
      var k = el.getAttribute('data-ovkpl'), value = el.getAttribute('data-v');
      if (canFm() && FM[k] && FM[k][1].indexOf(value) >= 0) schedule({ place: k, value: value });
    } else if ((el = t.closest('[data-ovkd]'))) {
      var dk = el.getAttribute('data-ovkd'); S.det = S.det === dk ? '' : dk; S.reveal = !!S.det;
    } else if ((el = t.closest('[data-ovko]'))) c.opt(el.getAttribute('data-ovko'), el.getAttribute('data-v'));
    else if (t.closest('[data-ovkmv]')) { c.moveAll(); close(); }
    else if (t.closest('[data-ovkrs]')) { c.reset(); stageDel(['yagobi.stage.pos', 'yagobi.stage.size']); if (canFm()) schedule({ rsz: true }, true); }
    else if (t.closest('[data-ovkset]')) { close(); c.settings(); return false; }
    else if (t.closest('[data-ovkx]')) { close(); return false; }
    else return false;
    return true;
  }
  function flashAt(t) {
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
        if (/^data-(ovk[a-z]+|v)$/.test(a.name) && /^[a-z0-9._:-]+$/.test(a.value)) query += '[' + a.name + '="' + a.value + '"]';
      });
    }
    host.innerHTML = html;
    lst = host.querySelector('.ovk');
    if (lst) {
      var pill = host.querySelector('.ovk-pill'), mx = isOv ? +window.__ovMax : parseInt(host.style.maxHeight, 10);
      if (mx >= 160) lst.style.maxHeight = Math.min(640, mx - (pill ? pill.offsetHeight : 0) - 4) + 'px';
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
  function place() {
    if (!pop) return;
    var r = anchor ? anchor.getBoundingClientRect() : { right: window.innerWidth - 8, bottom: 2 };
    var top = Math.max(8, Math.min(r.bottom + 6, window.innerHeight - 652));
    pop.style.left = Math.max(8, Math.min(window.innerWidth - 380, r.right - 372)) + 'px';
    pop.style.top = Math.round(top) + 'px';
    pop.style.maxHeight = Math.max(160, window.innerHeight - top - 8) + 'px';
  }
  function mcDraw() { if (pop) { place(); paint(pop, listHtml('mc')); } }
  function toggleMc(btn) {
    css(); if (pop) { close(); return; }
    anchor = btn; pop = document.createElement('div'); pop.className = 'ovk-pop'; pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-label', '경기 화면에 띄우는 것'); document.body.appendChild(pop); S.det = ''; begin(); mcDraw();
    if (btn) btn.classList.add('on');
    pop.addEventListener('click', function (e) { if (act(e.target, 'mc')) mcDraw(); });
    pop.addEventListener('mouseover', function (e) { flashAt(e.target); });
    pop.addEventListener('mouseleave', function () { S.fk = ''; });
  }
  function close() {
    S.fk = '';
    if (isOv) { S.open = false; S.sent = ''; return; }
    if (pop) { pop.remove(); pop = null; } if (anchor) { anchor.classList.remove('on'); anchor = null; }
  }
  if (!isOv) {
    document.addEventListener('pointerdown', function (e) { if (pop && !pop.contains(e.target) && !(anchor && anchor.contains(e.target))) close(); }, true);
    document.addEventListener('keydown', function (e) { if (pop && e.key === 'Escape') close(); });
    window.addEventListener('resize', function () { if (pop) mcDraw(); });
    window.addEventListener('storage', function (e) { if (pop && (e.key === 'yagobi.overlay')) mcDraw(); });   // the FM button changed something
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
    var html = pillHtml() + (S.open ? listHtml('ov') : '');
    if (!html) { if (S.sent !== 'ov:hide') { S.sent = 'ov:hide'; S.hot = ''; root.__h = ''; root.innerHTML = ''; send('ov:hide'); } return; }   // ov-gear-v1: nothing to show until opened
    if (root.__h !== html) { root.__h = html; paint(root, html); }
    // gear-head-v1 (PC 225 G1: the checklist showed no title and no ✕): with no 👁 button above it, the list wears its own header (sticky while it scrolls), and the page never scrolls the window itself
    try { if (window.scrollY) window.scrollTo(0, 0); } catch (e) { }
    var w = Math.ceil(root.offsetWidth), h = Math.ceil(root.offsetHeight), msg = 'ov:show:' + Math.max(120, w) + 'x' + Math.max(24, h);
    if (msg !== S.sent) { S.sent = msg; send(msg); }
    // the parts that take the mouse: the button, and the whole list while it is open (everything else lets clicks through to FM)
    var R = [], add = function (el) { if (!el) return; var r = el.getBoundingClientRect(); if (r.width > 0 && r.height > 0) R.push([Math.round(r.left), Math.round(r.top), Math.ceil(r.width), Math.ceil(r.height)].join(':')); };
    add(root.querySelector('.ovk-pill')); add(root.querySelector('.ovk'));
    var hm = 'ov:hot:' + R.join(';'); if (hm !== S.hot) { S.hot = hm; send(hm); }
  }
  function ovRedraw() { try { if (Y.ovRedraw) Y.ovRedraw(); } catch (e) { } }
  if (isOv) {
    document.addEventListener('click', function (e) {
      var t = e.target; if (!t || !t.closest) return;
      if (t.closest('[data-ovkpill]')) { try { if (gearOn()) localStorage.setItem('yagobi.ovckpill', '1'); else localStorage.removeItem('yagobi.ovckpill'); } catch (er) { } ovRedraw(); return; }
      S.useAt = Date.now();
      if (t.closest('[data-ovkopen]')) { S.open = !S.open; S.det = ''; if (S.open) begin(); S.openAt = Date.now(); S.leftAt = 0; S.mvAt = Date.now(); S.fk = ''; ovRedraw(); return; }
      act(t, 'ov'); ovRedraw();
    });
    document.addEventListener('mouseover', function (e) { S.leftAt = 0; S.mvAt = Date.now(); flashAt(e.target); });
    document.addEventListener('mousemove', function () { S.mvAt = Date.now(); }, { passive: true });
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
      S.open = true; S.openAt = S.useAt = S.mvAt = Date.now();
      S.leftAt = 0; S.det = k; S.fk = ''; S.reveal = !!k;
      if (first) begin();
      ovRedraw();
    };
    window.addEventListener('storage', function (e) {
      if (e.key !== 'yagobi.ovckask' || !e.newValue) return;
      var q;
      try { q = JSON.parse(e.newValue); } catch (er) { return; }
      ask(q);
    });
    document.documentElement.addEventListener('mouseleave', function () { S.fk = ''; if (S.open) S.leftAt = Date.now(); });
  }

  var cssDone = false;
  function css() {
    if (cssDone) return; cssDone = true;
    var s = document.createElement('style'); s.id = 'ovkCss';
    s.textContent = [
      ".ovk{--accent:#f5ba31;--muted:#a2aebd;--line:#2a3039;--panel:#15181d;--ink:#e9edf2;box-sizing:border-box;width:372px;max-height:640px;transition:none;overflow-y:auto;overflow-x:hidden;scrollbar-width:thin;scrollbar-color:#535e6d var(--panel);overscroll-behavior:contain;background:var(--panel);color:var(--ink);font-size:13px;line-height:1.25;border:1px solid #3a414b;border-radius:9px}",
      ".ovk *{box-sizing:border-box}.ovk button{font:inherit;cursor:pointer;color:inherit;padding:0;border:0;background:transparent;min-height:0}.ovk button:disabled{cursor:default;opacity:.52}.ovk button:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}",
      ".ovk-h,.ovk-all,.ovk-f,.ovk-fold,.ovk-rw,.ovk-r,.ovk-bx{display:flex;align-items:center}",
      ".ovk-h,.ovk-f{justify-content:space-between;padding:0 11px;gap:6px}.ovk-h{position:sticky;top:0;z-index:2;height:47px;background:var(--panel);border-bottom:1px solid var(--line)}",
      ".ovk-h b{display:block;font-size:14.5px}.ovk-h small{display:block;font-size:11.5px;color:var(--muted);margin-top:2px}.ovk-h em{color:var(--accent);font-weight:800;font-style:normal}",
      ".ovk .ovk-x{width:26px;height:26px;font-size:15px;color:var(--muted)}.ovk .ovk-x:hover,.ovk .ovk-dt:hover{color:var(--accent)}",
      ".ovk-all{height:38px;padding:0 11px;gap:6px}.ovk-all button{flex:1;height:28px;font-weight:700;border:1px solid #566171;border-radius:5px;font-size:12.5px}.ovk-all .ovk-off{background:#2a1718;color:#ff908b;border-color:#ae4042}.ovk-all .ovk-on:enabled{background:#173a2e;color:#8fe6c3;border-color:#397e66}",
      ".ovk-st{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));grid-auto-rows:38px;gap:4px;padding:0 11px 3px}.ovk-st button{display:flex;flex-direction:column;justify-content:center;align-items:center;gap:1px;border:1px solid #404957;border-radius:5px;min-width:0}",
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
      ".ovk-mode{display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:0 11px}.ovk .ovk-mode button{height:48px;padding:0 10px;text-align:left;border:1.5px solid #3a414b;border-radius:8px;background:rgba(137,157,180,.07)}",
      ".ovk-mode b{display:block;font-size:13.5px;font-weight:800}.ovk-mode small{display:block;margin-top:2px;font-size:11.5px;color:var(--muted)}.ovk .ovk-mode button.on{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 16%,var(--panel))}.ovk .ovk-mode button:enabled:hover{border-color:var(--accent)}",
      ".ovk-note{margin:0;padding:5px 12px 6px;font-size:11.5px;color:var(--muted)}",
      ".ovk-note i{display:inline-block;width:9px;height:9px;margin:0 4px 0 2px;border-radius:2px;border:1.5px solid var(--accent);vertical-align:-1px}.ovk-note i.f{border-color:#5fd0a8;margin-left:9px}",
      ".ovk-map{position:relative;height:126px;margin:0 11px 6px;border:1px solid #3a414b;border-radius:7px;overflow:hidden;background:linear-gradient(#2a303b 0 28%,#2c7040 28% 100%)}",
      ".ovk-map i{position:absolute;top:5px;height:14px;padding:0 5px;border-radius:3px;background:#3b1e55;color:#d9c8ee;font:600 9.5px/14px inherit;font-style:normal;white-space:nowrap}",
      ".ovk .ovk-map button{position:absolute;display:flex;align-items:center;justify-content:center;padding:0 2px;border-radius:5px;font-size:11.5px;font-weight:700;line-height:1.1;letter-spacing:-.4px;text-align:center;background:rgba(14,17,22,.4);border:1.5px dashed #9aa6b6;color:#d3dbe6}",
      ".ovk .ovk-map button.on{background:rgba(14,17,22,.93);border:1.5px solid var(--accent);color:#fff}.ovk .ovk-map button.on.fm{border-color:#5fd0a8}.ovk .ovk-map button:enabled:hover{border-color:#fff}",
      ".ovk-wf{display:flex;flex:none;border:1px solid #4a5462;border-radius:6px;overflow:hidden}.ovk .ovk-wf button{width:31px;height:22px;font-size:11.5px;font-weight:700;color:var(--muted)}.ovk .ovk-wf button[data-ovkpp]{width:auto;padding:0 6px;white-space:nowrap}.ovk .ovk-wf button.on{background:var(--accent);color:#241800}.ovk .ovk-wf button[data-v=fm].on{background:#5fd0a8;color:#06281c}.ovk .ovk-wf button:enabled:not(.on):hover{color:var(--ink)}",
      ".ovk .ovk-swb{flex:none;display:flex;align-items:center;height:34px;padding-left:4px}.ovk-swb.on .ovk-sw{background:var(--accent)}.ovk-swb.on .ovk-sw:after{left:17px;background:#1b1503}",
      ".ovk-gr{display:grid!important;gap:4px}.ovk .ovk-gr button{padding:0 2px;letter-spacing:-.3px;text-align:center}",
      ".ovk-a .ovk-rw{min-height:34px;padding:0 4px 0 11px}.ovk-a .ovk-r{height:34px;min-width:0}.ovk-a .ovk-r b{font-size:13.5px}.ovk-a .ovk-r small{font-size:11.5px;color:var(--muted);overflow:hidden;text-overflow:ellipsis}.ovk-a .ovk-ic{width:19px;font-size:14px}",
      ".ovk-sw{position:relative;flex:none;margin-left:auto;width:34px;height:20px;border-radius:10px;background:#3d4550}.ovk-sw:after{content:'';position:absolute;left:3px;top:3px;width:14px;height:14px;border-radius:50%;background:#aeb7c4;transition:left .12s}",
      ".ovk-r.on .ovk-sw{background:var(--accent)}.ovk-r.on .ovk-sw:after{left:17px;background:#1b1503}.ovk-a span.ovk-dt{display:block;width:27px}",
      ".ovk-a .ovk-fold{height:30px}.ovk-a .ovk-d .ovk-st{padding:0;margin:2px 0 6px}.ovk-a .ovk-d{padding:2px 10px 8px 12px}",
      ".ovk-ft{display:flex;gap:6px;padding:9px 11px 8px;border-top:1px solid var(--line)}.ovk .ovk-ft button{flex:1;height:30px;border:1px solid #4a5462;border-radius:6px;font-size:12.5px;font-weight:700;white-space:nowrap}.ovk .ovk-ft button:enabled:hover{border-color:var(--accent)}",
      ".ovk .ovk-ft .ovk-off{color:#ff908b;border-color:#8c383a}.ovk .ovk-ft .ovk-on:enabled{background:#173a2e;color:#8fe6c3;border-color:#397e66}",
      ".ovk-a .ovk-f{border-top:0;height:24px;padding-bottom:4px}.ovk-a .ovk-f span{color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.ovk-a .ovk-f button{flex:none}",
      "[data-theme=\"light\"] .ovk-mc :is(.ovk-r,.ovk-swb):not(.on) .ovk-sw{background:#c3cddb}[data-theme=\"light\"] .ovk-mc :is(.ovk-r,.ovk-swb):not(.on) .ovk-sw:after{background:#fff}[data-theme=\"light\"] .ovk-mc .ovk-wf{border-color:#acbcd3}[data-theme=\"light\"] .ovk-mc .ovk-mode button,[data-theme=\"light\"] .ovk-mc .ovk-ft button{border-color:#acbcd3}[data-theme=\"light\"] .ovk-mc .ovk-ft .ovk-off{color:#b3261e}[data-theme=\"light\"] .ovk-mc .ovk-ft .ovk-on:enabled{background:#dff4ea;color:#14613f}",
      ".ovk-pop{position:fixed;z-index:9990;border-radius:9px;box-shadow:0 14px 36px rgba(0,0,0,.5);max-width:calc(100vw - 16px);overflow:hidden}.ovk-pop .ovk{max-width:100%}",
      "[data-theme=\"light\"] .ovk-mc{--panel:#fbfcff;--ink:#1e2736;--muted:#48576b;--line:#ccd6e4;--accent:#f2b134;border-color:#acbcd3}[data-theme=\"light\"] .ovk-mc .ovk-h em{color:#825400}",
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
  Y.mods.ovck = { migrate: migrate, toggleMc: toggleMc, close: close, ovTick: ovTick, isOpen: active, listHtml: listHtml };
  // The main page can relay a click during lazy loading. Consume it once the module is ready.
  if (isOv) {
    var pending = saved('yagobi.ovckask');
    if (pending && pending.quick === true) ask(pending);
  }
})();
