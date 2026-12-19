(function () {
  'use strict';
  var Y = window.YG; if (!Y || (Y.mods && Y.mods.ovck)) return;
  var esc = Y.esc || function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
  var K = function () { return Y.ovck; };
  var G = [
    ['늘 떠 있는 것', [
      ['on', '💬', '팬 채팅'], ['cap', '🗨️', '비서 자막'], ['pp', '📋', '선수 기록 판'],
      ['gslive', '📈', '위쪽 정보창'], ['bar', '📺', '점수 띠'], ['info', '📊', '경기 기록']]],
    ['골 · 큰 순간', [
      ['goal', '🎆', '골 연출 (GOAL!)'], ['gstrip', '⚽', '골 순간 띠'], ['scorer', '🌟', '득점자 카드'],
      ['subcard', '🔄', '교체 카드'], ['othergoal', '📣', '다른 경기 골'], ['pktrack', '🥅', '승부차기']]],
    ['경기 전 · 하프타임 · 끝', [
      ['lineup', '👕', '선발 카드'], ['mcard', '🏟️', '경기 카드'], ['ht', '⏸', '하프타임 카드'], ['ft', '🏁', '경기 끝 카드']],
      '선발 · 경기 · 하프타임 · 경기 끝'],
    ['알림 · 기타', [
      ['notice', '🔔', '짧은 알림'], ['note', '🗂️', '이야기 카드'], ['coin', '🪙', '코인 후원'], ['recap', '📒', '결산 최근 경기']],
      '짧은 알림 · 이야기 · 코인 · 결산'],
    ['보는 방식', [['fj', '📺', '방송 패널 카드'], ['gsq', '🤫', '큰 순간만 보기']]]
  ];
  var PL = { tl: '왼쪽 위', tc: '위 가운데', tr: '오른쪽 위', bl: '왼쪽 아래', bc: '아래 가운데' };
  // Mirrors PIECES.pl, with the default first. Lab flags never filter this list.
  var FM = {
    cap: ['비서가 경기 상황을 자막으로 알려줘요.', ['bc', 'tc', 'bl']],
    pp: ['우리 팀 선수의 평점과 체력을 보여줘요. FM 안에서 끌어 옮길 수 있어요.', ['tr']],
    bar: ['경기 시간과 점수, 퇴장을 한 줄로 보여줘요.', ['tc', 'tr', 'bl']],
    info: ['점유율과 슈팅 등 주요 기록과 순위를 보여줘요.', ['tr', 'tc', 'bl']],
    goal: ['우리 팀이 골을 넣을 때 GOAL! 연출을 보여줘요.', ['tc', 'tr', 'bl']],
    scorer: ['득점자의 얼굴과 시즌 기록을 보여줘요.', ['tl', 'tc', 'tr', 'bl']],
    subcard: ['교체 시각과 들어오고 나간 선수를 6초간 보여줘요.', []],
    othergoal: ['순위 경쟁 팀의 득점과 우리 팀 순위 변화를 알려줘요.', []],
    pktrack: ['승부차기 점수와 성공 여부를 보여줘요.', []],
    lineup: ['킥오프 전에 선발 전형과 주목할 선수를 보여줘요.', []],
    mcard: ['경기 전에 상대의 최근 흐름과 주의할 선수를 짚어줘요.', ['tr', 'tc']],
    ht: ['전반이 끝나면 두 팀의 점수와 주요 기록을 비교해요.', []],
    ft: ['경기가 끝나면 순위와 오늘의 선수, 다음 경기를 보여줘요.', ['tc']],
    notice: ['부상과 이적, 기록, 계약 소식을 짧게 알려줘요.', ['tr', 'tc', 'bl']],
    note: ['선수와 구단 기록, 다음 경기 이야기를 전해요.', ['tr', 'tc', 'bl']],
    coin: ['후원과 구독을 FM 안에서 알려줘요. 내역은 팬 채팅에 남아요.', []],
    recap: ['시즌 결산에서 최근 다섯 경기를 보여줘요.', []]
  };
  var IDS = Object.keys(FM), TWINS = ['cap', 'pp', 'goal'], WEB = ['on', 'cap', 'pp', 'gslive', 'goal', 'gstrip', 'fj', 'gsq'];
  var PREV = 'yagobi.ovckprev', FOLD = 'yagobi.ovckfold', API = '/api/infm/config';
  // [option, label, [[value, text]…]] — app.js YG.ovck.cur/opt write the same keys as 설정 › 경기 중
  var SZ = [['s', '작게'], ['m', '보통'], ['l', '크게']];
  var DET = {
    on: ['경기 숫자 줄은 팬 채팅 위에 점유율 · 슈팅을 표시해요', [['strip', '경기 숫자 줄', [['off', '꺼짐'], ['on', '켜짐']]], ['pl.chat', '자리', [['br', '오른쪽 아래'], ['tr', '오른쪽 위'], ['tl', '왼쪽 위'], ['free:0.8250:0.3000', '오른쪽 가운데'], ['free:0.0100:0.3000', '왼쪽 가운데']]], ['ovn', '채팅 줄', [['10', '적게'], ['17', '보통'], ['24', '많이']]], ['sz.chat', '크기', SZ]]],
    cap: ['비서가 경기 상황을 한마디씩 말해 줘요', [['capst', '비서 모양', [['pin', '채팅 안'], ['pp', '선수 기록 판 위'], ['a', '따로 창'], ['c', '따로 창 (위)']]], ['pl.cap', '자리', [['tl', '왼쪽 위'], ['tr', '오른쪽 위'], ['bl', '왼쪽 아래'], ['bc', '아래 가운데'], ['br', '오른쪽 아래']]], ['hold', '떠 있는 시간', [['7', '7초'], ['15', '15초'], ['30', '30초'], ['0', '다음 말까지']]], ['sz.cap', '크기', SZ]]],
    gslive: ['순위 · 흐름 · 다른 경기 카드가 번갈아 떠요 · 누르면 고정', [['pl.gs', '자리', [['tl', '왼쪽 위'], ['tc0', '위 가운데'], ['bc', '아래 가운데']]], ['gsz', '크기', SZ]]],
    pp: ['우리 선수 평점 · 체력 표', [['pplook', '모양', [['a', '먹빛 표'], ['b', '중계 그래픽']]], ['ppmg', '정보 카드', [['card', '판 위 카드'], ['line', '판 머리 한 줄'], ['off', '따로 두기']]], ['pl.pp', '자리', [['bl', '왼쪽 아래'], ['br', '오른쪽 아래']]], ['sz.pp', '크기', SZ]]],
    goal: ['우리 골이면 가운데 GOAL!이 떠요. Alt를 누르고 있으면 잠시 멈춰요.', [['pl.goal', '자리', [['tl', '왼쪽 위'], ['mid', '가운데'], ['free:0.3400:0.0900', '위 가운데']]], ['fjlook', '크기', [['calm', '작게'], ['full', '크게']]], ['fjdur', '떠 있는 시간', [['s', '6.5초'], ['m', '8.5초'], ['l', '11초']]], ['gop', '진하기', [['70', '연하게'], ['85', '보통'], ['100', '진하게']]]]],
    gstrip: ['골 · 퇴장 때 위쪽 정보창 자리에 6초 동안 한 줄', []],
    fj: ['켜면 득점 카드 · 주인공 · MOM 카드까지 · 끄면 GOAL! 팝업만', []],
    gsq: ['켜면 골 · 퇴장 띠와 골 · 교체 · 경고 뒤 카드만 떠요', []],
    all: ['', [['op', '진하기', [['1', '유리처럼'], ['70', '연하게'], ['86', '보통'], ['100', '진하게']]], ['when', '보이는 때', [['3d', '하이라이트 때만'], ['match', '경기 중 계속']]]]]
  };
  function segs(k) { var c = K(), fc = false; try { fc = localStorage.getItem('yagobi.lab.fjcard') === '1'; } catch (e) { } return DET[k][1].filter(function (o) { return fc || (o[0] !== 'fjlook' && o[0] !== 'fjdur'); }).map(function (o) { var cur = c.cur(o[0]);
    if (o[0] === 'ovn' && cur === '2') return '<div class="ovk-o"><span>채팅 줄</span><div>최근 2줄</div></div>';
    if (o[0] === 'pl.cap' && cur === 'chat') return '<div class="ovk-o"><span>자리</span><div>팬 채팅 안 · <button type="button" data-ovkd="on">채팅 자리 보기</button></div></div>';
    return '<div class="ovk-o"><span>' + esc(o[1]) + '</span><div>' + o[2].map(function (v) { return '<button type="button" data-ovko="' + o[0] + '" data-v="' + esc(v[0]) + '" class="' + (String(cur) === v[0] ? 'on' : '') + '">' + esc(v[1]) + '</button>'; }).join('') + '</div></div>'; }).join(''); }
  function det(k) { return '<div class="ovk-d">' + (DET[k][0] ? '<p>' + esc(DET[k][0]) + '</p>' : '') + segs(k) + '</div>'; }
  var isOv = /[?&]overlay=1/.test(location.search) && /[?&]ck=1/.test(location.search);
  function hint(k) {
    var c = K();
    if (k === 'on') return '경기 숫자 줄 ' + (c.is('strip') ? '켜짐' : '꺼짐');
    if (k === 'gslive' && !c.is('gstrip')) return '골 순간 띠와 같이 켜져요';
    if (k === 'gstrip' && c.is('gstrip') && c.is('gslive')) return '끄면 위쪽 정보창도 같이 꺼져요';   // Fable R-1: the top window rides on this one
    if (k === 'fj' && !c.is('fj')) return '끄면 GOAL! 팝업만';
    return null;
  }
  var S = { open: false, sent: '', hot: '', leftAt: 0, fk: '', det: '', fold: 0, sides: {}, msg: '' };
  var base = null, queued = [], flight = [], timer = 0, loading = false, epoch = 0;
  var pop = null, anchor = null, desk = null;
  function active() { return isOv ? S.open : !!(pop || desk); }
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
      // An empty HTTP envelope without an effective config is not permission to seed a new file.
      if (!Object.keys(cfg).length && !/^(1|on)$/.test(words[0])) throw Error('read');
      var locked = /^(0|off)$/.test(words[0]);
      var styleBase = null;
      if (typeof cfg.on !== 'boolean' && /^(1|on)$/.test(words[0])) { styleBase = copy(cfg); seedTxt(cfg, words); }
      if (cfg.pieces) IDS.forEach(function (k) { if (own(cfg.pieces, k) && !obj(cfg.pieces[k])) throw Error('read'); });
      return { cfg: cfg, persisted: obj(j.cfg) && typeof raw.on === 'boolean', styleBase: styleBase, tag: j.cfgTag, locked: locked, moved: Array.isArray(j.moved) ? j.moved : [] };
    });
  }
  // First piece save on legacy TXT-only setups retains the same effective options as the editor.
  function seedTxt(c, words) {
    function has(k) { return words.indexOf(k) >= 0; }
    function arg(s) { var v = words.find(function (w) { return w.indexOf(s + '=') === 0; }); return v && v.slice(s.length + 1); }
    var board = arg('sbskin'), cols = ['pos', 'card', 'ga', 'cond', 'rt'];
    if (has('ppbody') && !has('-ppbody')) cols.push('body');
    if (has('-ppcard') && has('-ppinj')) cols.splice(1, 1);
    c.on = true; c.pieces = c.pieces || {}; c.board = c.board || board || 'fm';
    if (!c.set && arg('set')) c.set = arg('set');
    c.ui = Object.assign({ compare: has('compare'), hover: !has('-hoverbtn'), thin: !has('-thinhead'), fmmodal: has('fmmodal'), bottom: has('hidebottom') }, c.ui);
    var extra = { coin: { chip: has('coinchip') && !has('-coinchip'), cards: !has('-coincards'), flash: !has('-coinflash') },
      pp: { cols: cols }, subcard: { theirs: !has('-subtheirs') }, info: { place: words.find(function (w) { return /^(tc|tr|bl)$/.test(w); }) || 'tr' },
      bar: { fmBoard: has('-hidefm') ? 'both' : has('hidefmonly') ? 'hide' : 'cover' } };
    IDS.forEach(function (k) { c.pieces[k] = Object.assign({ on: has(k) || (k === 'bar' && !!board) }, extra[k], c.pieces[k]); });
  }
  // The shell calls this on a user choice or the one-time release migration only.
  // Keep even unknown fields from the last read, never promote TXT to JSON here.
  var shellQueue = Promise.resolve(), themes = ['yagobi-seven', 'split-time', 'season-pass', 'claude-classic', 'legacy'];
  function syncShell(theme) {
    if (isOv || themes.indexOf(theme) < 0) return Promise.resolve(false);
    function apply(retry) {
      return readConfig().then(function (fresh) {
        if (!fresh.persisted || fresh.locked || fresh.styleBase || !/^[a-f0-9]{64}$/i.test(fresh.tag || '')) return false;
        var cfg = fresh.cfg, ui = cfg.ui || {}, enabled = theme !== 'legacy';
        if (ui.yg5 === enabled && ui.yg5theme === theme) return true;
        cfg.ui = ui; ui.yg5 = enabled; ui.yg5theme = theme;
        cfg.baseCfgTag = fresh.tag;
        var body = JSON.stringify(cfg);
        if (new TextEncoder().encode(body).length > 8192) return false;
        return fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body })
          .then(function (r) { return r.ok || r.status === 409 ? r.json() : null; })
          .then(function (j) {
            if (j && j.conflict && !retry) return apply(true);
            return !!j && !j.conflict && j.ok === true;
          });
      });
    }
    shellQueue = shellQueue.then(function () { return apply(false); }).catch(function () { return false; });
    return shellQueue;
  }

  function palette() {
    try {
      var on = localStorage.getItem('yagobi.yg5');
      if (on !== '1' && (on === '0' || localStorage.getItem('yagobi.yg5.release') !== '7')) return '';
      var choice = localStorage.getItem('yagobi.yg5.skin') || document.documentElement.dataset.y7skin;
      return themes.slice(0, 4).indexOf(choice) >= 0 ? choice : themes[0];
    } catch (e) { return ''; }
  }
  var skin = palette();
  function quickButton(v) {
    var available = canFm() && !base.styleBase && v.cfg.on === true;
    var quick = available && v.cfg.ui && v.cfg.ui.quick;
    var on = available && (typeof quick === 'boolean' ? quick : IDS.some(function (k) { return live(v.cfg, k); }));
    var label = !available ? (base && base.styleBase ? '기존 TXT 설정' : base && base.locked || canFm() ? 'FM 안 표시 꺼짐' : '연결 확인') : on ? '켜짐' : '꺼짐';
    return '<button class="ovk-quick" type="button" data-ovkquick="1" aria-pressed="' + on + '"' +
      (available ? '' : ' disabled') + '>FM 안 빠른 설정 <b>' + label + '</b></button>';
  }
  function begin() {
    S.fold = (+saved(FOLD) || 0) & 12;
    if (timer || flight.length || queued.length) return;
    var request = ++epoch;
    base = null; S.msg = ''; S.sides = {}; loading = true;
    readConfig().then(function (fresh) {
      if (request !== epoch) return;
      base = fresh; S.msg = fresh.locked ? 'FM 안 표시가 꺼져 있어요' : '';
    }).catch(function () { if (request === epoch) S.msg = '⚠ FM 연결 확인'; }).then(function () {
      if (request === epoch) { loading = false; if (active()) redraw(); }
    });
  }
  function canFm() { return !!base && !base.locked; }
  function piece(cfg, k) { return cfg && cfg.pieces && cfg.pieces[k] || {}; }
  function live(cfg, k) { return !!(cfg && cfg.on === true && piece(cfg, k).on === true); }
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
    function any() { return IDS.some(function (k) { return piece(cfg, k).on === true; }); }
    var keep = cfg && any(), edited = false;
    ops.forEach(function (op) {
      if (op.web) Object.assign(view.web, op.web);
      if (own(op, 'prev')) view.prev = op.prev;
      if (!cfg) return;
      if (op.style) { applyLook(cfg, op.style); view.style = true; }
      if (own(op, 'quick')) { cfg.ui = cfg.ui || {}; cfg.ui.quick = op.quick; }
      if (op.fm || op.place) { edited = true; cfg.pieces = cfg.pieces || {}; }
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
    if (cfg && cfg.on && edited) TWINS.forEach(function (k) {
      if (live(cfg, k)) view.web[k] = false;
    });
    return view;
  }
  function current() { return project(base, flight.concat(queued)); }
  function web(v, k) {
    if (k === 'gslive' && v.web.gstrip === false) return false;
    return own(v.web, k) ? v.web[k] : K().is(k);
  }
  function inFm(v, k) { return canFm() && !!FM[k] && live(v.cfg, k); }
  function checked(v, k) { return inFm(v, k) || (own(DET, k) && web(v, k)); }
  function side(v, k) { return inFm(v, k) || (canFm() && !web(v, k) && S.sides[k] === 'fm') ? 'fm' : 'web'; }
  function count(v, rows) { return rows.filter(function (r) { return checked(v, r[0]); }).length; }
  function total(v) { return G.reduce(function (n, g) { return n + count(v, g[1]); }, 0); }
  function writeWeb(values) {
    // ovckSet('on') may implicitly enable a missing caption, and gslive may enable gstrip.
    if (own(values, 'on') && !own(values, 'cap')) values.cap = K().is('cap');
    if (values.on && values.cap === false && (saved('yagobi.overlay') || {}).cap == null) K().set('cap', false);
    WEB.forEach(function (k) { if (own(values, k)) K().set(k, !!values[k]); });
  }
  function broadcast(c) {
    var next = { goallook: c.goallook, setchat: c.setchat === true, gAuto: c.gAuto === true };
    gAuto(next.gAuto);
    try { if (Y.matchSet) Y.matchSet.accept(next); } catch (e) { }
    try { var bc = new BroadcastChannel('yagobi.infm.matchSet'); bc.postMessage(next); bc.close(); } catch (e) { }
  }
  function schedule(op) {
    queued.push(op); S.msg = '저장 중…';
    clearTimeout(timer); timer = setTimeout(flush, 450);
  }
  function flush() {
    timer = 0;
    if (flight.length || !queued.length) return;
    flight = queued; queued = [];
    var paused = {}, latest, posted = false, attemptedUndo = false, oldPrev = K().prev();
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
      if (/^[a-f0-9]{64}$/i.test(fresh.tag || '')) payload.baseCfgTag = fresh.tag;
      var body = JSON.stringify(payload);
      if (new TextEncoder().encode(body).length > 8192) throw Error('size');
      // Break before make. In the opposite direction web-on waits for a confirmed FM-off.
      TWINS.forEach(function (k) {
        if (live(v.cfg, k) && v.web[k] === false && K().is(k)) { paused[k] = true; K().set(k, false); }
      });
      var undo = flight.some(function (op) { return !!op.prev; });
      if (undo && v.prev) {
        if (!store(PREV, v.prev)) throw Error('storage');
        attemptedUndo = true;
      }
      posted = true;
      return fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body })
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
      // A lost response may already have committed. Never turn a twin back on speculatively.
      if (!posted && latest && err.message !== 'conflict') Object.keys(paused).forEach(function (k) { if (!live(latest.cfg, k)) K().set(k, true); });
      if (attemptedUndo && !posted) store(PREV, oldPrev);
      base = !posted && latest ? latest : null;
      S.msg = err.message === 'storage' ? '⚠ 이전 설정을 기억하지 못했어요' : err.message === 'size' ? '⚠ 설정 용량 초과' : err.message === 'conflict' ? '⚠ 다시 선택해 주세요' : '⚠ FM 연결 확인';
    }).then(function () {
      flight = [];
      if (queued.length) { S.msg = '저장 중…'; if (!timer) flush(); }
      if (active()) redraw();
    });
  }
  function toggleRow(v, k, target) {
    var twin = TWINS.indexOf(k) >= 0, on = !!target || !checked(v, k);
    var fm = !own(DET, k) || (twin && (target || side(v, k)) === 'fm');
    if ((fm && !canFm()) || (twin && loading)) return;
    if (twin) S.sides[k] = fm ? 'fm' : 'web';
    var op = {};
    if (fm || (twin && canFm() && (on || !!piece(v.cfg, k).on || flight.length || queued.length))) {
      op.fm = {}; op.fm[k] = fm && on;
      if (fm && on) {
        op.master = true;
        if (!v.cfg.on) TWINS.forEach(function (id) {
          if (id !== k && web(v, id) && piece(v.cfg, id).on) op.fm[id] = false;
        });
      }
    }
    if (!fm || twin) { op.web = {}; op.web[k] = !fm && on; }
    if (on) op.prev = null;
    if (op.fm || flight.length || queued.length) {
      if (k === 'gslive' && on) op.web.gstrip = true;
      schedule(op);
    } else {
      writeWeb(op.web); if (on) store(PREV, null);
    }
  }
  function bulk(v, off) {
    var p = v.prev, op = { web: {}, prev: null };
    if (loading) return;
    if (off) {
      if (!total(v)) return;
      p = op.prev = { version: 2 };
      WEB.forEach(function (k) { p[k] = web(v, k) && !inFm(v, k); op.web[k] = false; });
      // Preserve the top window's dormant switch when gstrip masks it.
      var raw = saved('yagobi.overlay');
      if (!p.gstrip && !own(v.web, 'gslive')) p.gslive = !raw || raw.gslive !== false;
      if (canFm()) {
        p.fm = { on: v.cfg.on === true, pieces: {} }; op.fm = {};
        IDS.forEach(function (k) { p.fm.pieces[k] = piece(v.cfg, k).on === true; op.fm[k] = false; });
      }
    } else {
      if (!obj(p)) p = { on: true, cap: false, pp: true, gslive: true, goal: true, gstrip: true };
      WEB.forEach(function (k) { if (own(p, k) || K().rows.indexOf(k) >= 0) op.web[k] = p[k] === true; });
      if (obj(p.fm) && obj(p.fm.pieces)) {
        if (!canFm()) return;
        op.master = p.fm.on === true; op.fm = {};
        IDS.forEach(function (k) { op.fm[k] = p.fm.pieces[k] === true; });
      }
    }
    if (op.fm || queued.length || flight.length) schedule(op);
    else {
      if (off && !store(PREV, p)) { S.msg = '⚠ 이전 설정을 기억하지 못했어요'; return; }
      writeWeb(op.web); if (!off) store(PREV, null);
    }
  }
  var LOOKS = [['e', '골 특보', '골특보'], ['a', '클럽 임팩트', '클럽'], ['b', '데이터 데스크', '데이터'],
    ['c', '나이트 매치', '나이트'], ['d', '터치라인', '터치'], ['f', '홈 엔드', '홈엔드'], ['g', '그라운드 라이트', '그라운드']];
  function styleHtml(v) {
    var cur = String(v.cfg && v.cfg.goallook || document.documentElement.getAttribute('data-yg-set') || '').trim().toLowerCase();   // look-norm-v1: same rule as FM (InFmPush.ParseGoalLook) and mod-infmset normGoalLook
    if (!/^[a-g]$/.test(cur)) cur = 'e';
    return '<div class="ovk-st" role="group" aria-label="중계 스타일">' + LOOKS.map(function (l) {
      return '<button type="button" data-ovkst="' + l[0] + '" class="' + (cur === l[0] ? 'on' : '') + '" aria-pressed="' + (cur === l[0]) +
        '" title="' + l[1] + '"' + (!canFm() ? ' disabled' : '') + '><b>' + l[0].toUpperCase() + '</b><span>' + l[2] + '</span></button>';
    }).join('') + '</div>';
  }
  function fmDetail(v, k) {
    var pc = piece(v.cfg, k), opts = FM[k][1], place = (k === 'scorer' && pc.place7) || pc.place || opts[0];
    var moved = base && base.moved.indexOf(k) >= 0 && v.resets.indexOf(k) < 0;
    return '<div class="ovk-d"><p>' + FM[k][0] + '</p>' +
      (opts.length > 1 ? '<div class="ovk-o"><span>자리</span><div>' + (moved ? '내가 옮긴 자리' : '') + opts.map(function (p) {
        return '<button type="button" data-ovkpl="' + k + '" data-v="' + p + '" class="' + (!moved && place === p ? 'on' : '') +
          '" aria-pressed="' + (!moved && place === p) + '"' + (!canFm() ? ' disabled' : '') + '>' + PL[p] + '</button>';
      }).join('') + '</div></div>' : '') + '</div>';
  }
  function rowHtml(v, r) {
    var k = r[0], twin = TWINS.indexOf(k) >= 0, fm = !own(DET, k) || (twin && side(v, k) === 'fm');
    var disabled = (fm && !canFm()) || (twin && loading), on = checked(v, k), op = S.det === k;
    var gear = fm ? FM[k][1].length > 1 : DET[k][1].length > 0;
    var need = loading ? '불러오는 중…' : base && base.locked ? 'FM 안 표시 꺼짐' : '경기 중 FM 연결 필요';
    var tag = twin ? '<span class="ovk-switch" role="group" aria-label="' + r[2] + ' 표시 위치">' +
      ['web', 'fm'].map(function (place) {
        var block = loading || (place === 'fm' && !canFm());
        return '<button type="button" data-ovkside="' + k + '" data-v="' + place + '" aria-pressed="' + ((place === 'fm') === fm) +
          '"' + (block ? ' disabled title="' + need + '"' : '') + '>' + (place === 'fm' ? 'FM 안' : '창') + '</button>';
      }).join('') + '</span>' : '<span class="ovk-tag ' + (fm ? 'fm' : 'web') + '">' + (disabled ? need : fm ? 'FM 안' : '야고비 창') + '</span>';
    return '<div class="ovk-rw' + (op ? ' open' : '') + (disabled ? ' muted' : '') + '"><button type="button" class="ovk-r' + (on ? ' on' : '') +
      '" data-ovkk="' + k + '" role="checkbox" aria-checked="' + on + '" title="' + esc(disabled ? need : !fm && hint(k) || r[2]) + '"' + (disabled ? ' disabled' : '') +
      '><i class="ovk-bx" aria-hidden="true">' + (on ? '✓' : '') + '</i><span class="ovk-ic" aria-hidden="true">' + r[1] + '</span><b>' + r[2] + '</b></button>' + tag +
      '<button type="button" class="ovk-dt" data-ovkd="' + k + '" aria-label="' + r[2] + (gear ? ' 설정' : ' 설명') + '" aria-expanded="' + op + '"' +
      (disabled ? ' disabled' : '') + '>' + (gear ? '⚙' : 'ⓘ') + '</button>' + (op ? fm ? fmDetail(v, k) : det(k) : '') + '</div>';
  }
  function listHtml(where) {
    var deskView = where === 'desk', modern = !!skin || deskView;
    var v = current(), n = total(v), blocked = loading || (v.prev && v.prev.fm && !canFm());
    var only = false;
    try { only = localStorage.getItem('yagobi.infm.only') === '1' && Y.state.data.liveMatch.infm === true; } catch (e) { }
    var status = deskView && S.msg === '⚠ FM 연결 확인' ? 'FM 연결 전 · 별도 창만 설정 가능' : S.msg || (loading ? '불러오는 중…' : only ? 'FM 안에서만 표시 중이라 창은 숨어요' : '누르면 바로 바뀌어요');
    var h = '<div class="ovk ' + (where === 'ov' ? 'ovk-ov' + (gearOn() ? ' ovk-g8' : '') : 'ovk-mc') +
      (deskView ? ' ovk-desk' : '') + (modern ? ' ovk7 ovk7-' + (skin || themes[0]) : '') + '"><div class="ovk-h"><div>' +
      '<b>👁 경기 화면에 띄우는 것</b><small><em>' + n + ' / 22</em> 켜짐 · <span role="status">' + esc(status) + '</span></small></div>' +
      (deskView ? '<button type="button" data-ovkreload="1"' + (loading || flight.length || queued.length ? ' disabled' : '') + '>다시 읽기</button>' :
        '<button type="button" class="ovk-x" data-ovkx="1" aria-label="닫기">✕</button>') + '</div>' +
      '<div class="ovk-all"><button type="button" class="ovk-off" data-ovkall="off"' + (n && !loading ? '' : ' disabled') + '>' +
      (canFm() ? '전부 끄기 (창 + FM 안)' : '창 전부 끄기') + '</button><button type="button" class="ovk-on" data-ovkall="on"' +
      ((n && !(v.prev && !v.prev.version && !K().count())) || blocked ? ' disabled' : '') +
      (blocked ? ' title="경기 중 FM 연결 필요"' : '') + '>다시 켜기</button></div>' +
      (modern ? quickButton(v) : '') + styleHtml(v);
    G.forEach(function (g, i) {
      if (deskView) {
        if (i === 0 || i === 2) h += (i ? '</div>' : '') + '<div class="ovk-bank">';
        h += '<div class="ovk-g"><b>' + g[0] + '</b><span>' + count(v, g[1]) + ' / ' + g[1].length + '</span></div>';
      } else if (g[2]) {
        var open = !!(S.fold & (1 << i));
        h += '<button class="ovk-fold" type="button" data-ovkfold="' + i + '" aria-expanded="' + open + '"><b>' +
          (open ? '▾ ' : '▸ ') + g[0] + '</b><span>' + g[2] + '</span><em>' + count(v, g[1]) + '/4</em></button>';
        if (!open) return;
      } else h += '<div class="ovk-g">' + g[0] + '</div>';
      h += g[1].map(function (r) { return rowHtml(v, r); }).join('');
    });
    if (deskView) h += '</div>';
    var ao = S.det === 'all';
    h += '<div class="ovk-f"><button type="button" data-ovkd="all" aria-expanded="' + ao + '">진하기 · 보이는 때 · 자리 ' + (ao ? '▴' : '▾') + '</button>' +
      (where === 'ov' ? '<button type="button" data-ovkpill="1" title="Alt를 누르고 끌면 옮겨요">' + (gearOn() ? '👁 버튼 늘 띄우기' : '버튼 숨기고 창마다 ⚙') + '</button>' :
      deskView ? '<span>FM 안 빠른 설정은 FM 안 표시가 켜진 경기에서 쓸 수 있어요.</span>' :
      '<button type="button" data-ovkset="1">⚙ 설정 › 경기 중</button>') + '</div>';
    if (ao) h += '<div class="ovk-d">' + segs('all') + '<div class="ovk-o"><span>자리</span><div><button type="button" data-ovkmv="1">✥ 끌어서 옮기기</button>' +
      '<button type="button" data-ovkrs="1">↺ 처음 자리 · 크기</button></div></div></div>';
    return h + '</div>';
  }
  function act(t) {
    if (!t || t.disabled) return false;
    var c = K(), v = current(), el;
    if ((el = t.closest('[data-ovkk]'))) toggleRow(v, el.getAttribute('data-ovkk'));
    else if ((el = t.closest('[data-ovkside]'))) toggleRow(v, el.getAttribute('data-ovkside'), el.getAttribute('data-v'));
    else if ((el = t.closest('[data-ovkfold]'))) {
      var index = +el.getAttribute('data-ovkfold');
      S.fold ^= 1 << index; store(FOLD, S.fold);
      if (S.fold & (1 << index)) S.showGroup = index;
    }
    else if ((el = t.closest('[data-ovkquick]'))) {
      if (canFm() && v.cfg.on === true) schedule({ quick: el.getAttribute('aria-pressed') !== 'true' });
    }
    else if ((el = t.closest('[data-ovkall]'))) bulk(v, el.getAttribute('data-ovkall') === 'off');
    else if ((el = t.closest('[data-ovkst]'))) {
      var style = el.getAttribute('data-ovkst'); if (canFm() && /^[a-g]$/.test(style)) schedule({ style: style });
    } else if ((el = t.closest('[data-ovkpl]'))) {
      var k = el.getAttribute('data-ovkpl'), value = el.getAttribute('data-v');
      if (canFm() && FM[k] && FM[k][1].indexOf(value) >= 0) schedule({ place: k, value: value });
    } else if ((el = t.closest('[data-ovkd]'))) {
      var dk = el.getAttribute('data-ovkd'); S.det = S.det === dk ? '' : dk; S.reveal = !!S.det;
    } else if ((el = t.closest('[data-ovko]'))) c.opt(el.getAttribute('data-ovko'), el.getAttribute('data-v'));
    else if (t.closest('[data-ovkmv]')) { c.moveAll(); close(); }
    else if (t.closest('[data-ovkrs]')) c.reset();
    else if (t.closest('[data-ovkset]')) { close(); c.settings(); return false; }
    else if (t.closest('[data-ovkx]')) { close(); return false; }
    else return false;
    return true;
  }
  function flashAt(t) {
    var r = t && t.closest && t.closest('[data-ovkk]'), k = r ? r.getAttribute('data-ovkk') : '';
    if (k === S.fk) return; S.fk = k;
    if (k && K().rows.indexOf(k) >= 0 && (!FM[k] || side(current(), k) === 'web')) K().flash(k);
  }
  function redraw() { if (desk) deskDraw(); else if (pop) mcDraw(); else if (S.open) ovRedraw(); }
  function gearOn() { try { return localStorage.getItem('yagobi.ovckpill') !== '1'; } catch (e) { return true; } }
  function pillHtml() {
    var c = K(), n = S.open ? total(current()) : c.count();
    if (isOv && gearOn()) return S.open ? '' : n ? '' : '<button type="button" class="ovk-pill mini none" data-ovkopen="1" title="꺼 둔 오버레이 다시 켜기"><svg width="14" height="10" viewBox="0 0 14 10" aria-hidden="true"><path d="M1 5c1.6-2.6 3.6-4 6-4s4.4 1.4 6 4c-1.6 2.6-3.6 4-6 4S2.6 7.6 1 5z" fill="none" stroke="currentColor" stroke-width="1.3"/><circle cx="7" cy="5" r="1.8" fill="currentColor"/></svg>야고비 창 <b>꺼짐</b></button>';
    return '<button type="button" class="ovk-pill' + (n ? '' : ' none') + (S.open ? ' open' : '') + '" data-ovkopen="1" title="경기 화면에 띄우는 것 켜고 끄기">👁 ' + (S.open ? '오버레이' : '야고비 창') + ' <b>' + (n ? n + '/' + (S.open ? 22 : c.rows.length) : '꺼짐') + '</b><i>' + (S.open ? '접기 ▴' : '▾') + '</i></button>';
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
  // Settings uses the same controls inline.
  function deskDraw() {
    if (!desk || !desk.isConnected || desk.closest('[hidden],.sv-away')) return;
    var reveal = S.reveal;
    paint(desk, listHtml('desk'));
    var detail = reveal && desk.querySelector('.ovk-d');
    if (detail) detail.scrollIntoView({ block: 'nearest' });
    var panel = desk.closest('.sv2');
    if (panel) {
      WEB.concat(['strip']).forEach(function (k) {
        var box = panel.querySelector('[data-stovt="' + k + '"]');
        if (box) box.checked = K().is(k);
      });
      var settings = panel.closest('.st-ov');
      if (settings) {
        ['op','when','hold','gop','fjlook','fjdur','pplook'].forEach(function (k) {
          var buttons = settings.querySelectorAll('[data-stov="' + k + '"],[data-stpm="' + k + '"]');
          if (!buttons.length) return;
          var value = K().cur(k);
          buttons.forEach(function (btn) { btn.classList.toggle('on', btn.dataset.v === value); });
        });
        var fj = K().is('fj') ? 'all' : 'off', mg = K().cur('ppmg');
        settings.querySelectorAll('[data-stpm="fjmode"]').forEach(function (btn) { btn.classList.toggle('on', btn.dataset.v === fj); });
        settings.querySelectorAll('[data-ppmg]').forEach(function (btn) { btn.classList.toggle('on', btn.dataset.ppmg === mg); });
        settings.dispatchEvent(new CustomEvent('sv2-refresh'));
      }
      if (settings && settings.__sv) settings.__sv.refresh();
    }
  }
  function mountSettings(node) {
    if (isOv || !node || !K()) return;
    css(); close(); skin = palette();
    desk = node; S.det = ''; S.reveal = false;
    node.onclick = function (e) {
      var button = e.target.closest('button');
      if (!button || button.disabled) return;
      if (button.hasAttribute('data-ovkreload')) { begin(); deskDraw(); return; }
      if (act(button)) deskDraw();
    };
    begin(); deskDraw();
  }
  function leaveSettings(node) {
    if (node !== desk) return;
    desk = null; node.onclick = null; node.replaceChildren();
    S.det = ''; S.reveal = false;
  }
  function place() {
    if (!pop) return;
    var r = anchor ? anchor.getBoundingClientRect() : { right: window.innerWidth - 8, bottom: 2 };
    var top = Math.max(8, Math.min(r.bottom + 6, window.innerHeight - 270));
    pop.style.left = Math.max(8, Math.min(window.innerWidth - 380, r.right - 372)) + 'px';
    pop.style.top = Math.round(top) + 'px';
    pop.style.maxHeight = Math.max(160, window.innerHeight - top - 8) + 'px';
  }
  function mcDraw() { if (pop) { place(); paint(pop, listHtml('mc')); } }
  function toggleMc(btn) {
    if (desk) return;
    css(); skin = palette(); if (pop) { close(); return; }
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
    window.addEventListener('storage', function (e) { if ((pop || desk) && (e.key === 'yagobi.overlay' || e.key === 'yagobi.fjmode')) redraw(); });   // the FM button changed something
  }

  // ── A: FM 위 window ──
  function ovTick(show, send) {
    css();
    var root = document.getElementById('ovRoot'); if (!root) { root = document.createElement('div'); root.id = 'ovRoot'; document.body.appendChild(root); }
    root.className = 'ckwin';
    if (!show) { S.open = false; if (S.sent !== 'ov:hide') { S.sent = 'ov:hide'; S.hot = ''; send('ov:hide'); } return; }
    // Click-through can lose mouseleave. Bound idle time using clicks and motion.
    if (S.open && S.leftAt && Date.now() - S.leftAt > 8000) { S.open = false; S.leftAt = 0; }
    if (S.open && S.mvAt && Date.now() - S.mvAt > 25000) { S.open = false; S.leftAt = 0; }
    if (S.open && S.useAt && Date.now() > Math.max((S.openAt || 0) + 25000, S.useAt + 15000)) { S.open = false; S.leftAt = 0; S.useAt = 0; }
    var html = pillHtml() + (S.open ? listHtml('ov') : '');
    if (!html) { if (S.sent !== 'ov:hide') { S.sent = 'ov:hide'; S.hot = ''; root.__h = ''; root.innerHTML = ''; send('ov:hide'); } return; }
    if (root.__h !== html) { root.__h = html; paint(root, html); }
    try { if (window.scrollY) window.scrollTo(0, 0); } catch (e) { }
    var w = Math.ceil(root.offsetWidth), h = Math.ceil(root.offsetHeight), msg = 'ov:show:' + Math.max(120, w) + 'x' + Math.max(24, h);
    if (msg !== S.sent) { S.sent = msg; send(msg); }
    // Pass clicks outside these regions through to FM.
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
      if (e.key && e.key.indexOf('yagobi.yg5') === 0) { skin = palette(); if (S.open) ovRedraw(); }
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
      ".ovk{--accent:#f5ba31;--muted:#a2aebd;--line:#2a3039;--panel:#15181d;--ink:#e9edf2;box-sizing:border-box;width:372px;max-height:640px;overflow-y:auto;overflow-x:hidden;scrollbar-width:thin;scrollbar-color:#535e6d var(--panel);overscroll-behavior:contain;background:var(--panel);color:var(--ink);font-size:13px;line-height:1.25;border:1px solid #3a414b;border-radius:9px}",
      ".ovk *{box-sizing:border-box}.ovk button{font:inherit;cursor:pointer;color:inherit;padding:0;border:0;background:transparent;min-height:0}.ovk button:disabled{cursor:default;opacity:.52}.ovk button:focus-visible{outline:2px solid var(--accent);outline-offset:-2px}",
      ".ovk-h,.ovk-all,.ovk-f,.ovk-fold,.ovk-rw,.ovk-r,.ovk-switch,.ovk-switch button,.ovk-bx{display:flex;align-items:center}",
      ".ovk-h,.ovk-f{justify-content:space-between;padding:0 11px;gap:6px}.ovk-h{position:sticky;top:0;z-index:2;height:47px;background:var(--panel);border-bottom:1px solid var(--line)}",
      ".ovk-h b{display:block;font-size:14.5px}.ovk-h small{display:block;font-size:11.5px;color:var(--muted);margin-top:2px}.ovk-h em{color:var(--accent);font-weight:800;font-style:normal}",
      ".ovk .ovk-x{width:26px;height:26px;font-size:15px;color:var(--muted)}.ovk .ovk-x:hover,.ovk .ovk-dt:hover{color:var(--accent)}",
      ".ovk-all{height:38px;padding:0 11px;gap:6px}.ovk-all button{flex:1;height:28px;font-weight:700;border:1px solid #566171;border-radius:5px;font-size:12.5px}.ovk-all .ovk-off{background:#2a1718;color:#ff908b;border-color:#ae4042}.ovk-all .ovk-on:enabled{background:#173a2e;color:#8fe6c3;border-color:#397e66}",
      ".ovk-st{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;padding:0 11px 3px;height:41px}.ovk-st button{display:flex;flex-direction:column;justify-content:center;align-items:center;gap:1px;border:1px solid #404957;border-radius:5px;min-width:0}",
      ".ovk-st button b{font-size:12.5px}.ovk-st span{font-size:11px;color:var(--muted);white-space:nowrap;letter-spacing:-.5px}.ovk-st button.on{background:#382f19;border-color:var(--accent);color:#fff}.ovk-st button.on span{color:#ffdb85}",
      ".ovk-g{height:21px;line-height:21px;color:var(--muted);padding:0 11px;font-size:11.5px;font-weight:600}",
      ".ovk-rw{flex-wrap:wrap;min-height:25px;padding:0 7px 0 11px;border-top:1px solid color-mix(in srgb,var(--line) 70%,transparent);gap:0 6px}",
      ".ovk-rw.open,.ovk-rw:not(.muted):hover,.ovk-st button:enabled:hover,.ovk-fold:hover,.ovk-o button:hover{background-color:rgba(137,157,180,.12)}",
      ".ovk .ovk-r{height:24px;flex:1;gap:7px;text-align:left;white-space:nowrap}.ovk-r b{font-size:12.5px;font-weight:650}.ovk-ic{width:17px;font-size:13px;text-align:center}",
      ".ovk-bx{width:15px;height:15px;border:1.5px solid #687485;border-radius:3px;justify-content:center;font:900 12px/1 sans-serif;color:#191505}.ovk-r.on .ovk-bx{border-color:var(--accent);background:var(--accent)}",
      ".ovk-tag,.ovk-switch{border-radius:10px;white-space:nowrap;font-size:11px;line-height:1.2}.ovk-tag{padding:1px 7px}.ovk-tag.web{color:#93ceff;background:#1f3449}.ovk-tag.fm{color:#85eac2;background:#163a2e}.ovk-rw.muted .ovk-tag{background:transparent;color:var(--muted)}",
      ".ovk-switch{border:1px solid #505b69;overflow:hidden}.ovk-switch button{height:18px;padding:0 7px;color:var(--muted)}.ovk-switch button[aria-pressed=true],.ovk-o button.on{background:var(--accent);color:#241800;font-weight:800}",
      ".ovk .ovk-dt{width:22px;height:24px;font-size:14px;color:var(--muted)}.ovk-rw.open .ovk-dt{color:var(--accent)}",
      ".ovk .ovk-fold{width:100%;height:27px;gap:7px;padding:0 11px;border-top:1px solid var(--line);background:rgba(111,138,163,.075);font-size:12px;text-align:left;white-space:nowrap}.ovk-fold b{font-weight:600}.ovk-fold span,.ovk-fold em{font-size:11px;color:var(--muted);font-style:normal}.ovk-fold em{margin-left:auto}.ovk-fold span{overflow:hidden;text-overflow:ellipsis;letter-spacing:-.4px}",
      ".ovk-d{flex:0 0 100%;padding:4px 10px 6px 20px;font-size:12px}.ovk-d p{margin:0 0 5px;color:var(--muted);line-height:1.45}.ovk-o{display:grid;grid-template-columns:62px 1fr;align-items:center;gap:4px;margin:4px 0}.ovk-o>span{font-size:11.5px;font-weight:700;color:var(--muted)}",
      ".ovk-o>div{display:flex;flex-wrap:wrap;gap:4px;align-items:center}.ovk-o button{height:24px;padding:0 7px;border-radius:5px;border:1px solid #505b69;font-size:12px;white-space:nowrap}",
      ".ovk-f{height:28px;border-top:1px solid var(--line);font-size:11.5px}.ovk-f button{font-weight:650;color:var(--muted)}.ovk-f button:hover{color:var(--accent)}",
      ".ovk-pop{position:fixed;z-index:9990;border-radius:9px;box-shadow:0 14px 36px rgba(0,0,0,.5);max-width:calc(100vw - 16px);overflow:hidden}.ovk-pop .ovk{max-width:100%}",
      "[data-theme=\"light\"] .ovk-mc{--panel:#fbfcff;--ink:#1e2736;--muted:#48576b;--line:#ccd6e4;--accent:#f2b134;border-color:#acbcd3}[data-theme=\"light\"] .ovk-mc .ovk-h em{color:#825400}",
      "html.ypt200 .ovk :is(.ovk-tag,.ovk-switch,.ovk-bx,.ovk-fold,.ovk-st){border-radius:1px!important;font-family:var(--pt-font)!important}",
      "html.overlay:has(#ovRoot.ckwin),html.overlay:has(#ovRoot.ckwin) body{overflow:hidden}html.overlay #ovRoot.ckwin{display:inline-block;position:absolute;left:0;top:0;width:max-content;max-width:none;background:transparent;padding:0}",
      "html.overlay #ovRoot.ckwin .ovk-pill{display:flex;align-items:center;gap:7px;height:34px;padding:0 12px;border-radius:8px;border:1px solid #f5c96b;background:#15181d;color:#fff;font:inherit;font-size:14px;font-weight:800;cursor:pointer;white-space:nowrap}",
      "html.overlay #ovRoot.ckwin .ovk-pill b{color:#aebbd0;font-weight:700}html.overlay #ovRoot.ckwin .ovk-pill.none{border-color:#6b2c25}html.overlay #ovRoot.ckwin .ovk-pill.none b{color:#ffb4a8}",
      "html.overlay #ovRoot.ckwin .ovk-pill i{font-style:normal;color:#aebbd0;font-size:11px}html.overlay #ovRoot.ckwin .ovk-pill.mini{height:24px;padding:0 9px 0 8px;gap:6px;border-radius:5px;border-color:#343943;font-size:11.5px}",
      "html.overlay #ovRoot.ckwin .ovk-pill.open{width:372px;box-sizing:border-box;border-radius:9px 9px 0 0;border-color:#3a414b;border-bottom:0}html.overlay #ovRoot.ckwin .ovk-pill.open i{margin-left:auto;font-size:12px}html.overlay #ovRoot.ckwin .ovk-pill.open+.ovk{border-radius:0 0 9px 9px}"
    ].join('\n');
    s.textContent += [
      ".ovk.ovk7{--accent:#f5b849;--muted:#bfd1de;--line:#354b60;--panel:#12243a;--ink:#f3f7f9;--edge:#177267;--radius:8px;border-radius:var(--radius);border-color:var(--line)}",
      ".ovk7.ovk7-split-time{--accent:#dcff49;--panel:#101734;--line:#324679;--muted:#c2d4f7;--edge:#2446c8;--radius:2px}",
      ".ovk7.ovk7-season-pass{--accent:#ffb185;--panel:#29241d;--line:#634e38;--muted:#ddcdb3;--edge:#793b24;--radius:10px}",
      ".ovk7.ovk7-claude-classic{--accent:#f2b134;--panel:#191919;--line:#3c3c3c;--muted:#c2c2c2;--edge:#544124;--radius:5px}",
      "@media(max-height:708px){.ovk.ovk-ov{max-height:552px}}",
      "html.overlay #ovRoot.ckwin :is(.ovk-pill i,.ovk-pill.open i,.ovk-pill.mini,.ovk-bx,.ovk-ov small,.ovk-ov .ovk-fold,.ovk-ov .ovk-fold em,.ovk-ov .ovk-r b,.ovk-ov .ovk-d,.ovk-ov .ovk-tag,.ovk-ov button,.ovk-ov span,.ovk-ov .ovk-g,.ovk-ov .ovk-st b){font-size:13px}",
      "html.overlay #ovRoot.ckwin .ovk-st{gap:2px;padding-inline:5px}html.overlay #ovRoot.ckwin .ovk-st span{letter-spacing:-.3px}",
      "html.overlay #ovRoot.ckwin .ovk-fold{gap:4px;padding-inline:7px;letter-spacing:-.3px}",
      ".ovk7.ovk-ov :is(small,span,em,button,b,.ovk-g,.ovk-d,.ovk-tag){font-size:13px}",
      ".ovk7.ovk-ov .ovk-h b{font-size:15px}",
      ".ovk7.ovk-ov .ovk-st{gap:2px;padding-inline:5px}",
      ".ovk7.ovk-ov .ovk-st span{letter-spacing:-.3px}",
      ".ovk7.ovk-ov .ovk-fold{gap:4px;padding-inline:7px;letter-spacing:-.3px}",
      ".ovk7.ovk-ov .ovk-rw .ovk-switch button{height:21px}",
      "[data-theme=light] .ovk7.ovk-ov.ovk7-season-pass{--ink:#14352e;--panel:#fffdf7;--line:#819d94;--edge:#134c46;--accent:#f6b755;--muted:#38594f}",
      "[data-theme=light] .ovk7-season-pass.ovk-ov :is(.ovk-h em,.ovk-dt,.ovk-x,.ovk-f button){color:#7b371c}",
      "[data-theme=light] .ovk7-season-pass.ovk-ov .ovk-st button.on{background:#134c46}",
      "[data-theme=light] .ovk7-season-pass.ovk-ov .ovk-on:disabled{opacity:1;background:#e1e9e5;color:#496257}",
      ".ovk7 .ovk-g{border-left:3px solid var(--accent);background:var(--edge);color:white}",
      ".ovk7.ovk7-season-pass .ovk-rw{border-top-style:dashed}",
      ".ovk7 .ovk-quick{width:calc(100% - 22px);margin:0 11px 5px;height:25px;color:var(--ink);border:1px solid var(--line);border-radius:var(--radius);font-weight:700}",
      ".ovk7 .ovk-quick[aria-pressed=true]{background:var(--edge);color:white}.ovk7 .ovk-quick b{margin-left:8px}",
      ".st-ov .sv2 .ovk.ovk-desk{display:grid;width:auto;overflow:visible;max-height:none;grid-template-columns:repeat(2,minmax(0,1fr));align-items:start;gap:9px 14px;background:none;border:0;color:var(--sv-f);font-size:14px;--muted:var(--sv-m);--line:var(--sv-h);--panel:var(--sv-p);--ink:var(--sv-f)}",
      ".sv2 .ovk-desk .ovk-bank,.sv2 .ovk-desk>.ovk-d{background:var(--panel);border:1px solid var(--line);border-radius:var(--radius);overflow:hidden;min-width:0}",
      ".sv2 .ovk-desk .ovk-h{position:static;border:0;background:none;padding:0;gap:12px;height:auto;align-self:center}",
      ".sv2 .ovk-desk .ovk-h b,.sv2 .ovk-desk .ovk-ic{display:none}",
      ".sv2 .ovk-desk .ovk-h small{font-size:13px;margin:0}",
      ".sv2 .ovk-desk .ovk-h em{color:inherit}",
      ".sv2 .ovk-desk .ovk-h button,.sv2 .ovk-desk .ovk-quick,.sv2 .ovk-desk .ovk-all button{font-size:13px;padding:0 12px;margin:0;height:31px;border:1px solid var(--line);border-radius:var(--radius);font-weight:650;white-space:nowrap}",
      ".sv2 .ovk-desk .ovk-all{height:auto;padding:0;gap:8px}.sv2 .ovk-desk .ovk-quick{width:100%;height:36px}",
      ".sv2 .ovk-desk .ovk-quick[aria-pressed=false]{color:var(--ink);background:var(--panel)}",
      ".sv2 .ovk-desk .ovk-st{padding:0;height:36px;gap:5px}",
      ".sv2 .ovk-desk .ovk-st span{font-size:13px}",
      ".sv2 .ovk-desk .ovk-st{grid-template-columns:auto repeat(7,minmax(0,1fr));align-items:stretch}",
      ".sv2 .ovk-desk .ovk-st:before{content:'중계 스타일';align-self:center;font-size:13px;color:var(--muted);margin-right:4px}",
      ".sv2 .ovk-desk .ovk-o button:disabled{color:var(--muted)}",
      ".sv2 .ovk-desk .ovk-quick[aria-pressed=false]:disabled{opacity:1;color:var(--muted)}",
      "@media(min-height:910px) and (min-width:1240px){.sv2 .ovk-desk .ovk-rw{min-height:41px}.sv2 .ovk-desk .ovk-r,.sv2 .ovk-desk .ovk-dt{height:40px}.sv2 .ovk-desk .ovk-g{height:34px}}",
      ".sv2 .ovk-desk .ovk-st b{display:none}",
      ".sv2 .ovk-desk .ovk-st button.on{background:var(--accent);border-color:var(--accent)}",
      ".sv2 .ovk-desk .ovk-st button.on span{color:#111b28;font-weight:750}",
      ".sv2 .ovk-desk .ovk-g{display:flex;align-items:center;justify-content:space-between;height:31px;font-size:13px;line-height:1.3;padding:0 12px}",
      ".sv2 .ovk-desk .ovk-rw{min-height:34px;gap:0 10px}",
      ".sv2 .ovk-desk .ovk-r,.sv2 .ovk-desk .ovk-dt{height:32px}.sv2 .ovk-desk .ovk-dt{width:32px;font-size:17px}",
      ".sv2 .ovk-desk .ovk-r b{font-size:14px}",
      ".sv2 .ovk-desk .ovk-bx{height:17px;width:17px}",
      ".sv2 .ovk-desk .ovk-switch button,.sv2 .ovk-desk .ovk-tag{font-size:13px;padding:3px 7px;height:auto}",
      ".sv2 .ovk-desk .ovk-tag,.sv2 .ovk-desk .ovk-switch{border-radius:var(--radius)}",
      ".sv2 .ovk-desk .ovk-f,.sv2 .ovk-desk>.ovk-d{grid-column:1/-1}",
      ".sv2 .ovk-desk .ovk-f{font-size:13px;line-height:1.5;flex-wrap:wrap;color:var(--muted);gap:8px;height:auto;padding:4px 0;border:0}",
      ".sv2 .ovk-desk .ovk-f button{color:var(--ink);font-weight:700}",
      ".sv2 .ovk-desk .ovk-d{font-size:13px;padding:10px}",
      ".sv2 .ovk-desk .ovk-o span,.sv2 .ovk-desk .ovk-o button{font-size:13px}",
      ".sv2 .ovk-desk .ovk-o button{height:28px}",
      ".sv2 .ovk-desk button:enabled:hover,.ovk7 .ovk-quick:enabled:hover{box-shadow:inset 0 0 0 1px var(--accent)}",
      ".sv2 .ovk-desk button:disabled{opacity:.75}",
      ".sv2 .ovk-desk .ovk-rw.muted{color:var(--muted)}",
      "@media(max-height:760px){.st-ov .sv2 .ovk.ovk-desk{row-gap:6px}.sv2 .ovk-desk .ovk-quick,.sv2 .ovk-desk .ovk-st{height:30px}.sv2 .ovk-desk .ovk-f{padding:0}.sv2 .ovk-desk .ovk-rw{min-height:29px}.sv2 .ovk-desk .ovk-r,.sv2 .ovk-desk .ovk-dt{height:28px}.sv2 .ovk-desk .ovk-g{height:26px}}",
      "@media(max-width:1040px){.st-ov .sv2 .ovk.ovk-desk{grid-template-columns:minmax(0,1fr)}}"
    ].join('\n');
    document.head.appendChild(s);
  }
  Y.mods = Y.mods || {};
  Y.mods.ovck = { syncShell: syncShell, mountSettings: mountSettings, leaveSettings: leaveSettings, toggleMc: toggleMc, close: close, ovTick: ovTick, isOpen: active, listHtml: listHtml };
  // The main page can relay a click during lazy loading. Consume it once the module is ready.
  if (isOv) {
    var pending = saved('yagobi.ovckask');
    if (pending && (pending.quick === true || skin)) ask(pending);
  }
})();
