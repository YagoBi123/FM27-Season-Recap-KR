/* Yagobi — infm-infmset-v1: piece-by-piece in-FM overlay settings (lazy-loaded only when fold is opened).
   Saves <= 8 KB JSON via POST /api/infm/config -> BepInEx\config\yagobi-infm.json (applied within <= 3 s).
   Zero startup weight when folded/off; zero win probability anywhere. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  Y.mods = Y.mods || {};
  if (Y.mods.infmset) return;

  /* set-only-v1 (Fable c60 FIX-1): app settings mount only the 중계 스타일 row (data-ifs-set-only) for every user, also with
     the lab off. That fold shows just the style row, never the FM 안에 그리기 editor, and pushes a saved style to the web pieces. */
  function onlySet() { return !!(HOST_EL && HOST_EL.hasAttribute && HOST_EL.hasAttribute('data-ifs-set-only')); }
  function syncSet(next) {
    if (!next || !CFG || styleOps.length || !HOST_EL || !HOST_EL.isConnected || saving || SAVE_T || LAST_SAVED !== JSON.stringify(CFG)) return;
    var same = CFG.goallook === normGoalLook(next.goallook) && CFG.setchat === (next.setchat === true);
    CFG.goallook = normGoalLook(next.goallook); CFG.setchat = next.setchat === true;
    if (!same || typeof next.gAuto === 'boolean') CFG.gAuto = ownsChat(next);
    LAST_SAVED = JSON.stringify(CFG);
    render();
  }

  var SETS = [
    ['muk', '먹빛 (기본)', '#161616', '#2E2E2E', '#EDEDED', '#BDBDBD', '#F2B134', true],
    ['bcast', '방송', '#0A0A0C', '#24242A', '#F4F5F7', '#C9CCD3', '#F2B134', false],
    ['sprint', '스프린트', '#101419', '#34404B', '#F6F9FA', '#C0CBD4', '#DEFF48', false],
    ['folio', '폴리오', '#F8FBFF', '#BDCDDF', '#111E33', '#354963', '#143F87', false],
    ['orbit', '오비트', '#1B162C', '#493A67', '#FAF8FF', '#D8D0E7', '#66F0CD', false],
    ['terrace', '🧣 테라스', '#17101a', '#4c3f52', '#fbefe8', '#d9c6c9', '#f2b632', false],
    ['paper', '📰 1면 헤드라인', '#efe9dc', '#16130f', '#16130f', '#4e463c', '#b80d29', false],
    ['day', '⛅ 토요일 3시', '#f8fafc', '#cdd6e2', '#0f1b2d', '#4a5a72', '#b0122f', false],
    ['night', '🌙 심야 중계석', '#080e1a', '#35688e', '#e4f1fb', '#9db4c8', '#6fd0ff', false],
    ['chalk', '📋 작전판', '#14221b', '#5c7566', '#f3f6ef', '#c3cfbf', '#ffd86b', false],
    ['hall', '🏛 명예의 전당', '#14110f', '#8c7340', '#f3ead6', '#cbbd9c', '#d6b25e', false],
    ['led', '📟 전광판', '#060606', '#3a2a10', '#ffe8b0', '#ffcf73', '#ffb000', false]
  ];

  // Grouping is presentation only. Config and preview lookups still use the stable piece IDs.
  var PIECE_GROUPS = [
    { title: '늘 떠 있는 것', items: [
      { id: 'cap', ic: '💬', t: '비서 자막', s: '경기 중 비서의 한마디를 자막으로 보여 줘요.', defOn: false, defPl: 'bc', pl: ['bc', 'tc', 'bl'] },
      { id: 'pp', ic: '📋', t: '선수 기록 판', s: '우리 팀 선수 포지션 · 평점 · 체력 표', defOn: true, defPl: 'tr', pl: ['tr'] },
      { id: 'bar', lab: true, ic: '📺', t: '점수 띠', s: '시계 · 점수 · 레드카드 띠', defOn: false, defPl: 'tc', pl: ['tc', 'tr', 'bl'] },
      { id: 'info', lab: true, ic: '📊', t: '경기 기록', s: '주요 경기 숫자와 실시간 순위표 5줄 (기본 꺼짐: 채팅 위 숫자 띠와 같음)', defOn: false, defPl: 'tr', pl: ['tr', 'tc', 'bl'] },
    ] },
    { title: '골 · 큰 순간', goals: true, items: [
      { id: 'goal', lab: true, ic: '⚽', t: '골 연출 (GOAL!)', s: '골이 들어가면 선택한 자리에 득점 띠를 표시해요.', defOn: false, defPl: 'tc', pl: ['tc', 'tr', 'bl'] },
      { id: 'scorer', ic: '🌟', t: '득점자 카드', s: '득점 시각과 선수 이름을 보여 주고, 사진과 시즌 기록이 있으면 함께 표시해요.', defOn: false, defPl: 'tl', pl: ['tl', 'tc', 'tr', 'bl'] },
      { id: 'subcard', ic: '🔄', t: '교체 카드', s: '교체 시각과 들어온 선수, 나간 선수를 6초간 보여 줘요.', defOn: false, pl: [] },
      { id: 'othergoal', ic: '📣', t: '다른 경기 골', s: '순위 경쟁 팀의 득점과 우리 팀 순위 변화를 알려요', defOn: false, pl: [] },
      { id: 'pktrack', lab: true, ic: '🥅', t: '승부차기', s: '승부차기 점수와 킥 결과도 표시 (FM에 기본 표시돼 야고비에서는 꺼짐)', defOn: false, pl: [] },
    ] },
    { title: '경기 전 · 하프타임 · 끝', fold: 'phase', items: [
      { id: 'lineup', lab: true, ic: '👕', t: '선발 카드', s: '킥오프 전에 선발 전형과 주목할 선수를 6초간 보여 줘요.', defOn: false, pl: [] },
      { id: 'mcard', lab: true, ic: '🏟️', t: '경기 카드', s: '킥오프 전 상대 흐름 · 주의 인물 요약', defOn: false, defPl: 'tr', pl: ['tr', 'tc'] },
      { id: 'ht', lab: true, ic: '⏸', t: '하프타임 카드', s: '전반이 끝나면 두 팀의 점수와 주요 기록을 보여 줘요.', defOn: false, pl: [] },
      { id: 'ft', lab: true, ic: '🏁', t: '경기 끝 카드', s: '리그 순위 · 오늘의 선수 · 다음 경기 · 패스맵 탭 (기본: 웹 경기 리포트)', defOn: false, defPl: 'tc', pl: ['tc'] },
    ] },
    { title: '알림 · 기타', fold: 'more', items: [
      { id: 'notice', lab: true, ic: '🔔', t: '짧은 알림', s: '부상 · 이적 · 기록 · 계약 6초 알림', defOn: false, defPl: 'tr', pl: ['tr', 'tc', 'bl'] },
      { id: 'note', lab: true, ic: '🗂️', t: '이야기 카드', s: '주인공 · 구단 기록 · 다음 경기 이야기 카드', defOn: false, defPl: 'tr', pl: ['tr', 'tc', 'bl'] },
      { id: 'coin', lab: true, ic: '🪙', t: '코인 후원', s: '후원과 구독을 FM 안에 표시해요. 채팅 내역은 웹에 남아요.', defOn: false, defPl: 'tr', pl: [] },
      { id: 'recap', ic: '📒', t: '결산 최근 경기', s: '결산 창에서 최근 5경기를 확인해요.', defOn: true, defPl: '', pl: [] },
    ] },
  ];
  var PIECES = PIECE_GROUPS.reduce(function (all, group) { return all.concat(group.items); }, []);
  var pieceTitles = Object.create(null);
  PIECES.forEach(function (piece) { pieceTitles[piece.id] = piece.t; });
  // ui-opts-v1 (jacob 12-14 15:17 '이 모든건 개별적으로 오버레이 세팅에서 키고끄고'): shared options for every piece
  var UI_OPTS = [
    ['quick', '빠른 설정 패널', '경기 화면에서 빠른 설정을 누르면 야고비 창과 FM 안의 표시 항목을 한 목록에서 바꿀 수 있어요.'],
    ['compare', '두 득점 연출 비교', '켜면 함께 보기로 바뀌고 골 연출과 득점자 카드를 양쪽에 표시해요.'],
    ['hover', '–/× 마우스 올릴 때만', '평소엔 숨기고, 조각 위에 마우스를 올리면 나와요'],
    ['thin', '얇은 머리줄 (더 크게)', '빈 머리줄 대신 얇은 끌기 선 · 남는 높이만큼 점수판이 커져요'],
    ['fmmodal', 'FM 창 뜨면 비켜주기', 'FM 대화창 · 작전 지시 화면이 뜨면 잠깐 숨어요'],
    ['bottom', 'FM 아래 선수 줄 자동 숨김', '경기 중에는 숨겨요. 마우스 포인터를 화면 아래로 옮기면 다시 보여요.']   // fm-bottom-v1 (jacob 12-14 16:32)
  ];
  var FMB_OPTS = [['cover', 'FM 자리에 우리 판 (기본)'], ['hide', 'FM 판만 숨기기'], ['both', '둘 다 보기']];

  var PL_LBL = { tl: '왼쪽 위', tc: '위 가운데', tr: '오른쪽 위', bl: '왼쪽 아래', bc: '아래 가운데' };
  var STATS = [
    ['poss', '점유율'], ['xg', 'xG'], ['shots', '슈팅'], ['sot', '유효 슈팅'],
    ['chances', '기회 창출'], ['corners', '코너킥'], ['pass', '패스 성공률'], ['fouls', '파울']
  ];
  // ppmix-v1: configurable + reorderable items for 선수 기록 판 (name is always shown; body is off by default)
  var PP_COLS = [
    ['pos', '포지션', true],
    ['card', '카드·부상 (이름 옆)', true],
    ['ga', '골·도움', true],
    ['cond', '체력', true],
    ['rt', '평점', true],
    ['body', '컨디션 글자', false]
  ];
  var PP_DEF_COLS = ['pos', 'card', 'ga', 'cond', 'rt'];
  var PP_COL_MAP = {};
  PP_COLS.forEach(function (c) { PP_COL_MAP[c[0]] = c[1]; });
  var PP_UI_ORDER = PP_COLS.map(function (c) { return c[0]; });
  var PP_DRAG_KEY = '';

  var NOTICE_K = [['inj', '부상'], ['trf', '이적'], ['rec', '기록'], ['con', '계약']];
  var SB_SKINS = [
    ['fm', 'FM 기본'], ['band', '방송 띠'], ['slim', '슬림 캡슐'], ['led', '전광판'],
    ['paper', '신문 1면'], ['stack', '클래식 2단'], ['ribbon', '슬랜트 리본'], ['split', '모던 블록'], ['wings', '클럽 컬러 윙']
  ];

  var CFG = null, MOVED = {}, SAVE_T = 0, HOST_EL = null, OV_EL = null, OPEN_MAP = {};
  function gAuto(v) { try { if (v === undefined) return localStorage.getItem('yagobi.infm.gchat') === '1'; if (v) localStorage.setItem('yagobi.infm.gchat', '1'); else localStorage.removeItem('yagobi.infm.gchat'); } catch (e) { } return false; }

  // quick-panel: keep an unset preference automatic until a piece is used.
  function anyPiece(cfg) {
    return !!(cfg && cfg.pieces && PIECES.some(function (p) { return cfg.pieces[p.id] && cfg.pieces[p.id].on === true; }));
  }
  function quickOn() {
    if (typeof CFG.ui.quick === 'boolean') return CFG.ui.quick;
    return anyPiece(original && typeof original.on === 'boolean' ? original : CFG);
  }
  // The DLL cannot read browser storage. Only use the legacy marker for unmigrated G.
  function ownsChat(cfg) {
    return normGoalLook(cfg.goallook) === 'g' && cfg.setchat === true &&
      (typeof cfg.gAuto === 'boolean' ? cfg.gAuto : gAuto());
  }
  // Record clicks, not derived state. Reapply in order to the most recent disk values.
  var styleOps = [];
  function changeStyle(cfg, action) {
    if (typeof action === 'boolean') { cfg.setchat = action; cfg.gAuto = false; return; }
    var was = normGoalLook(cfg.goallook), auto = ownsChat(cfg);
    if (action === 'g' && was !== 'g') {
      auto = cfg.setchat !== true;
      if (auto) cfg.setchat = true;
    } else if (action !== 'g' && auto) cfg.setchat = false;
    cfg.goallook = action;
    cfg.gAuto = action === 'g' && auto;
  }

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]; }); }

  // ppmix-v1: normalize pp.cols (supports array or comma-separated string, migrates legacy goal/ast->ga and inj->card, preserves user order)
  function normPpCols(raw, condFlag) {
    var list = Array.isArray(raw) ? raw : (typeof raw === 'string' ? raw.split(',') : null);
    if (!list) return null;
    var tokens = [];
    list.forEach(function (x) {
      if (typeof x !== 'string') return;
      var t = x.trim().toLowerCase();
      if (t) tokens.push(t);
    });
    var isLegacy = tokens.some(function (t) { return t === 'goal' || t === 'ast' || t === 'inj'; });
    var out = [], seen = {};
    if (isLegacy) {
      var has = {};
      tokens.forEach(function (t) { has[t] = 1; });
      if (has.pos) out.push('pos');
      if (has.card || has.inj) out.push('card');
      // Fable S-2: the old 8-col default saved 'body' for everyone → 컨디션 글자 starts off after the move (user can turn it back on)
      if (has.goal || has.ast || has.ga) out.push('ga');
      if (has.cond && condFlag !== false) out.push('cond');
      if (has.rt) out.push('rt');
      return out;
    }
    tokens.forEach(function (t) {
      if (PP_COL_MAP[t] && !seen[t] && !(t === 'cond' && condFlag === false)) {
        seen[t] = 1;
        out.push(t);
      }
    });
    return out;
  }

  // ppmix-v1: sync UI row order from saved active cols while keeping disabled items in place
  function syncPpUiOrder(cols) {
    var next = [], seen = {};
    (cols || []).forEach(function (k) {
      if (PP_COL_MAP[k] && !seen[k]) { seen[k] = 1; next.push(k); }
    });
    PP_UI_ORDER.forEach(function (k) {
      if (PP_COL_MAP[k] && !seen[k]) { seen[k] = 1; next.push(k); }
    });
    PP_COLS.forEach(function (c) {
      if (!seen[c[0]]) { seen[c[0]] = 1; next.push(c[0]); }
    });
    PP_UI_ORDER = next;
  }

  function injectCss() {
    if (document.getElementById('yg-infmset-css')) return;
    var st = document.createElement('style'); st.id = 'yg-infmset-css';
    st.textContent = ''
      + '.ifs-wrap{display:flex;flex-direction:column;gap:8px;font-size:13px}'
      + '.ifs-top{display:grid;grid-template-columns:1fr auto;gap:8px;align-items:center;padding:8px 10px;border-radius:9px;background:var(--soft,rgba(255,255,255,.04));border:1px solid var(--line,rgba(255,255,255,.1))}'
      + '.ifs-wardrobe{display:block!important}.ifs-looks{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(225px,100%),1fr));gap:4px;margin-top:6px}'
      + '.ifs-look{display:flex;align-items:center;gap:6px;padding:5px 8px;background:var(--panel,#141a24);border-radius:5px;font-size:12px}.ifs-look>span{margin-right:auto}.ifs-look.custom b{color:var(--acc,#f2b134)}'
      + '.ifs-look :is(button,small){font-size:12px}.ifs-look button{padding:2px 5px;border:1px solid var(--line,#435165);border-radius:4px;background:none;color:inherit;cursor:pointer}'
      + '.ifs-sets{display:flex;flex-wrap:wrap;gap:5px;padding:4px 0}'
      + '.ifs-set{display:inline-flex;align-items:center;gap:6px;padding:5px 9px;border-radius:7px;border:1px solid var(--line,#2c3547);background:var(--panel,#141a24);color:inherit;font-size:12.5px;font-weight:700;cursor:pointer}'
      + '.ifs-set.on{border-color:var(--acc,#f2b134);box-shadow:0 0 0 1px var(--acc,#f2b134)}'
      + '.ifs-set.lk{opacity:.48;cursor:not-allowed}'
      + '.ifs-sw{width:13px;height:13px;border-radius:3px;border:1px solid rgba(255,255,255,.28);display:inline-block}'
      + '.ifs-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:6px}'
      + '.ifs-card{border:1px solid var(--line,#2a3346);border-radius:9px;background:var(--panel,#131923);overflow:hidden}'
      + '.ifs-card.is-top3{border-color:rgba(242,177,52,.38)}'
      + '.ifs-perf{margin-top:12px;padding:12px 10px 4px;border-top:1px solid var(--line,#38404a);font-size:13px}'
      + '.ifs-perf-data{margin-top:6px;color:var(--muted,#aab4c2);font-size:12px}'
      + '.ifs-perf table{width:100%;border-collapse:collapse;font-variant-numeric:tabular-nums}'
      + '.ifs-perf :is(th,td){text-align:right;white-space:nowrap;padding:5px 4px}'
      + '.ifs-perf th:first-child{text-align:left;white-space:normal;overflow-wrap:anywhere}'
      + '.ifs-perf tbody th{font-weight:500}.ifs-perf tbody tr:nth-child(odd){background:#8088940d}'
      + '.ifs-perf tfoot{border-top:1px solid var(--line,#38404a);font-weight:750;color:var(--text,#ebeff5)}'
      + '.ifs-perf .is-heavy :is(th,td){color:#ff994a;font-weight:750;background:#ff8c1a12}'
      + '.ifs-goallook{grid-column:1/-1;display:flex;gap:10px 18px;align-items:center;flex-wrap:wrap;padding:10px 12px;background:var(--panel,#131923);border:1px solid var(--line,#2a3346);border-radius:9px}'
      + '.ifs-goallook>div:first-child{flex:1 1 184px}.ifs-goallook small{display:block;color:var(--muted,#9aa4b5);font-size:12px;line-height:1.45;margin-top:4px;word-break:keep-all}'
      + '.ifs-goaltypes{flex:3 1 510px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:7px;container-type:inline-size}'
      + '.ifs-goaltypes button{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:5px 7px;padding:6px 5px;min-width:0;border-radius:7px;border:1px solid var(--line,#435165);color:inherit;background:var(--soft,rgba(128,142,162,.08));font:inherit;cursor:pointer;line-height:1.25;text-align:left}'
      + '.ifs-goaltypes button:hover,.ifs-goaltypes button[aria-pressed=true]{border-color:var(--acc,#f2b134)}.ifs-goaltypes button[aria-pressed=true]{box-shadow:inset 0 0 0 1px var(--acc,#f2b134)}'
      + '.ifs-goaltypes button:focus-visible{outline:2px solid currentColor;outline-offset:2px}.ifs-goaltypes button[aria-pressed=true] b:after{content:" ✓"}'
      + '.ifs-goaltypes b{font-size:13px}.ifs-goaltypes span{font-size:12px;white-space:nowrap}.ifs-goaltypes svg{flex:none;width:52px;height:30px;border-radius:3px}'
      + '@container (max-width:506px){.ifs-goaltypes button{flex-direction:column;text-align:center;padding-inline:2px}.ifs-goaltypes span{white-space:normal;word-break:keep-all}}'
      + '.ifs-card.is-off{opacity:.72}'
      + '.ifs-hd{display:flex;align-items:center;gap:8px;padding:7px 10px;cursor:pointer;user-select:none}'
      + '.ifs-hd:hover{background:rgba(255,255,255,.03)}'
      + '.ifs-meta{flex:1;min-width:0}'
      + '.ifs-meta b{display:flex;align-items:center;gap:5px;font-size:13px;font-weight:800;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.ifs-meta small{display:block;font-size:12px;color:var(--muted,#9aa4b5);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.ifs-tag{font-size:11px;font-weight:800;padding:1px 5px;border-radius:4px;background:rgba(242,177,52,.18);color:var(--acc,#f2b134)}'
      + '.ifs-pv{flex:none;width:92px;height:40px;border-radius:5px;border:1px solid #303641;border-left-width:3px;padding:3px 5px;box-sizing:border-box;display:flex;flex-direction:column;justify-content:space-between;font-size:11.5px;line-height:1.1;overflow:hidden}'
      + '.ifs-pv-r{display:flex;justify-content:space-between;align-items:center;gap:3px;font-weight:800}'
      + '.ifs-pv-b{height:4px;border-radius:2px;opacity:.85}'
      + '.ifs-arr{font-size:12px;color:var(--muted,#9aa4b5);margin-left:2px}'
      + '.ifs-bd{padding:8px 10px 10px;border-top:1px solid var(--hair,rgba(255,255,255,.08));display:flex;flex-direction:column;gap:7px;background:rgba(0,0,0,.14)}'
      + '.ifs-row{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px}'
      + '.ifs-row>span{font-size:12.5px;font-weight:700;color:var(--ink,#eef2f7)}'
      + '.ifs-cks{display:flex;flex-wrap:wrap;gap:5px}'
      + '.ifs-ck{display:inline-flex;align-items:center;gap:4px;padding:3px 8px;border-radius:6px;border:1px solid var(--line,#2c3547);font-size:12px;cursor:pointer;background:var(--panel,#151c27)}'
      + '.ifs-ck.on{border-color:var(--acc,#f2b134);background:rgba(242,177,52,.15);font-weight:800}'
      /* ppmix-v1: reorderable column rows (▲▼ + drag) */
      + '.ifs-cols{display:flex;flex-direction:column;gap:4px;width:100%;margin-top:2px}'
      + '.ifs-col{display:flex;align-items:center;gap:5px;padding:3px 7px;border-radius:6px;border:1px solid var(--line,#2c3547);background:var(--panel,#151c27)}'
      + '.ifs-col.on{border-color:rgba(242,177,52,.6);background:rgba(242,177,52,.12)}'
      + '.ifs-col.is-drag{opacity:.45}'
      + '.ifs-col-grip{color:var(--muted,#8b909a);font-size:11px;cursor:grab;user-select:none;padding:0 2px}'
      + '.ifs-col-tog{flex:1;display:flex;align-items:center;gap:5px;background:none;border:0;color:inherit;font-size:12px;font-weight:700;cursor:pointer;text-align:left;padding:2px 0}'
      + '.ifs-col.on .ifs-col-tog{font-weight:800}'
      + '.ifs-col-mv{width:22px;height:20px;border-radius:4px;border:1px solid var(--line,#2c3547);background:rgba(255,255,255,.05);color:inherit;font-size:10px;line-height:1;cursor:pointer;padding:0;display:inline-flex;align-items:center;justify-content:center}'
      + '.ifs-col-mv:hover:not(:disabled){border-color:var(--acc,#f2b134);color:var(--acc,#f2b134)}'
      + '.ifs-col-mv:disabled{opacity:.28;cursor:default}'
      + '.ifs-wrap .seg{display:flex;flex-wrap:wrap;gap:4px}.ifs-wrap .seg>button{white-space:nowrap;word-break:keep-all;min-width:max-content}'   /* infmset-narrow-v1 (PC 2bac4658): skin names were one letter per line */
      + '.ifs-top{grid-template-columns:1fr}.ifs-row{flex-wrap:wrap}.ifs-msg{white-space:nowrap}'
      + '.ifs-labhd{margin:4px 2px 6px;font-size:13px;display:flex;gap:8px;align-items:baseline}.ifs-labhd small{color:var(--muted,#9aa4b5);font-size:12px}'
      + '.ifs-st{font-size:12px;color:var(--muted,#9aa4b5);display:flex;justify-content:space-between;align-items:center}';

    st.textContent += [
      '.st-infmset.ifp-host.ifp-wide{grid-template-columns:minmax(0,52fr) minmax(0,48fr)}',
      '.st-infmset .ifp-panel,.st-infmset .ifs-wrap :is(.ifs-card,.ifs-top,.ifs-set,.ifs-ck){border-radius:3px}',
      '.st-infmset .ifs-wrap{min-width:0;color:var(--ink);font-variant-numeric:tabular-nums;gap:10px}',
      '.st-infmset .ifs-wrap :is(.ifs-top,.ifs-section,.ifs-list){min-width:0;background:var(--panel);border:1px solid var(--line);border-radius:3px}',
      '.st-infmset .ifs-wrap .ifs-top{padding:10px 14px;gap:8px}',
      '.st-infmset .ifs-top label small{display:block}.st-infmset .ifs-wrap .ifs-use{display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;border-top:1px solid var(--line);padding-top:8px}',
      '.st-infmset .ifs-wrap small{font-size:12px;color:var(--muted);line-height:1.5;overflow-wrap:anywhere}',
      '.st-infmset .ifs-wrap .ifs-state{padding:9px 12px;border-left:3px solid var(--acc);background:var(--soft);display:flex;gap:6px;flex-wrap:wrap;align-items:center}',
      '.st-infmset .ifs-state b{color:var(--acc-t,var(--acc))}.st-infmset .ifs-state button{color:inherit;font-size:12px;text-decoration:underline;background:none;border:0;cursor:pointer}',
      '.st-infmset .ifs-wrap .ifs-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:1px;background:var(--line)}',
      '.st-infmset .ifs-wrap .ifs-card{opacity:1;border:0;border-radius:0;background:var(--panel);min-width:0}',
      '.st-infmset .ifs-wrap .ifs-card:has([aria-expanded=true]){grid-column:1/-1}',
      '.st-infmset .ifs-wrap .ifs-card:has([aria-expanded=true]) .ifs-hd{background:var(--soft)}',
      '.st-infmset .ifs-wrap .ifs-hd{box-sizing:border-box;display:flex;align-items:center;gap:8px;padding:9px 11px;min-height:54px;cursor:default}',
      '.st-infmset .ifs-wrap .ifs-hd input{width:16px;height:16px;flex:none;cursor:pointer;accent-color:var(--acc)}',
      '.st-infmset .ifs-wrap button.ifs-meta{display:block;text-align:left;color:inherit;background:none;border:0;padding:0;cursor:pointer;line-height:1.45;white-space:normal}',
      '.st-infmset .ifs-wrap .ifs-meta :is(b,small){white-space:normal;overflow:visible;word-break:keep-all;flex-wrap:wrap}',
      '.st-infmset .ifs-wrap .ifs-meta b{justify-content:space-between}.st-infmset .ifs-meta small{margin-top:2px}',
      '.st-infmset .ifs-wrap .ifs-st{font-size:13px;gap:5px;flex-wrap:wrap}.st-infmset .ifs-st b{color:var(--ink)}',
      '.st-infmset .ifs-wrap .ifs-section>summary{cursor:pointer;font-size:13px;font-weight:600;padding:11px 13px;color:var(--ink)}',
      '.st-infmset .ifs-wrap .ifs-section>summary small{margin-left:9px;font-weight:400}',
      '.st-infmset .ifs-wrap .ifs-pref{display:flex;align-items:center;justify-content:space-between;gap:8px;padding:10px 12px;background:var(--panel)}',
      '.st-infmset .ifs-wrap .ifs-pref small{display:block;margin-top:2px}.st-infmset .ifs-pref .ifs-ck{flex:none;min-width:48px;color:var(--ink)}',
      '.st-infmset .ifs-section .ifs-pref{border-top:1px solid var(--line)}.st-infmset .ifs-pref.ifs-section{display:flex}',
      '.st-infmset .ifs-wrap button:focus-visible,.st-infmset .ifs-wrap summary:focus-visible,.st-infmset .ifs-wrap input:focus-visible{outline:2px solid var(--acc);outline-offset:1px}',
      '.st-infmset .ifs-wrap .ifs-bd{background:var(--panel);padding:11px 13px;gap:11px}.st-infmset .ifs-wrap .ifs-col{min-height:32px}',
      '.st-infmset .ifs-wrap .ifs-col-mv{width:28px;height:26px}.st-infmset .ifs-wrap .ifs-cks .ifs-ck{color:inherit}',
      '.st-infmset .ifs-wrap .ifs-st .ifs-msg{white-space:normal}.st-infmset .ifs-wrap .ifs-sample{display:flex;align-items:center;flex-wrap:wrap;gap:8px}',
      '.st-infmset .ifs-wrap .ifs-sample>small{flex:1;min-width:120px}.st-infmset .ifs-wrap .ifs-perf :is(tfoot,.is-heavy) :is(th,td){color:var(--acc-t,var(--acc))}'
    ].join('');
    document.head.appendChild(st);
  }

  // The coin shop is the sole owner of the wardrobe. Do not mirror it into
  // independent per-piece preferences: unwear/refund must immediately inherit.
  var LOOK_SLOTS = [
    ['cap', 'cap', 'cap'], ['ovpp', 'pp', 'pp'], ['ovtop', 'top', 'info'],
    ['ovgoal', 'goal', 'goal'], ['ovfjc', 'scorer', 'scorer'], ['ovother', 'other', 'othergoal']
  ];
  var txtLooks = {}, hadShopSet = false, wearing = false;
  function shopSet() {
    var id;
    try { id = localStorage.getItem('yagobi.ovset'); } catch (e) { return ''; }
    if (id == null && !hadShopSet) return '';
    hadShopSet = true;
    return setPalette(id)[0];
  }
  function shopPieces() {
    var worn = {}, X = Y.shop && Y.shop.__x;
    try {
      String(localStorage.getItem('yagobi.ovparts') || '').split(/\s+/).forEach(function (word) {
        var m = /^(ovfjc|ovpp|ovtop|ovgoal|cap|ovother)-([a-z0-9]{2,10})$/.exec(word);
        if (m && (/^(bcast|sprint|folio|orbit)$/.test(m[2]) ||
          (X && X.item && m[2] !== 'base' && X.item(m[1], m[2])) ||
          (m[1] === 'ovgoal' && /^(flood|mosaic|net|sea|smoke|s\d\d)$/.test(m[2])) ||
          (m[1] === 'ovtop' && /^(board|bug|dot|flip2|pennant|scarf2|sea|slate3|ticket|s\d\d)$/.test(m[2])))) {
          if (m[2] !== 'sea' || !worn[m[1]]) worn[m[1]] = m[2];
        }
      });
    } catch (e) { }
    return worn;
  }
  function styleRow(pal, perPiece) {
    var worn = shopPieces(), X = Y.shop && Y.shop.__x;
    var rows = LOOK_SLOTS.map(function (slot) {
      var cat = slot[0], saved = worn[cat], id = saved || txtLooks[slot[1]];
      var title = pieceTitles[slot[2]];
      var look = id && setPalette(id)[0] === id ? setPalette(id) : pal;
      perPiece[slot[2]] = look;
      var name = look[1];
      if (id && id !== look[0]) {
        var item = X && X.item && X.item(cat, id);
        name = item && item[1] || (/^s\d\d$/.test(id) || id === 'sea' ? '시즌 에디션' : '개별 장착');
      }
      return '<div class="ifs-look' + (id ? ' custom' : '') + '"><span>' + esc(title) + '</span><b>' + esc(name) + '</b>'
        + (saved ? '<button type="button" data-ifs="inherit" data-k="' + cat + '" aria-label="' + esc(title) + ' 개별 장착 해제">해제</button>'
          : id ? '<small>TXT</small>' : '') + '</div>';
    }).join('');
    return '<div class="ifs-looks" aria-live="polite">' + rows + '</div>';
  }
  function wornChanged() {
    if (wearing || !CFG || !HOST_EL || HOST_EL.isConnected === false || HOST_EL.closest('details:not([open])')) return;
    render();
  }
  function wearLook(cat, id) {
    function failed() { setStatus('코인샵 장착 상태를 확인해 주세요'); }
    function wear() {
      wearing = true;
      try { if (!Y.shop || !Y.shop.wearOverlay || !Y.shop.wearOverlay(cat, id)) { failed(); return; } }
      catch (e) { failed(); return; }
      finally { wearing = false; }
      render();
      if (cat === 'ovset') scheduleSave();
    }
    if (Y.shop && Y.shop.wearOverlay) wear();
    else if (Y.loadMod) Y.loadMod('fanchat', wear, failed);
    else failed();
  }
  window.addEventListener('storage', function (e) {
    if (e.key === 'yagobi.ovparts' || e.key === 'yagobi.ovset') wornChanged();
  });

  function ownedOvSets() {
    var own = { muk: 1 };
    try {
      var X = Y.shop && Y.shop.__x;
      if (X && X.own) SETS.forEach(function (s) { if (s[0] !== 'muk' && X.own('ovset', s[0])) own[s[0]] = 1; });
    } catch (e) { }
    return own;
  }

  // infmset-fix-v1 (Fable FIX-3): only show a control where the DLL really uses it
  var CAN = { place: { bar: 1, info: 1 }, scale: { info: 1, pp: 1, scorer: 1 }, alpha: { info: 1, pp: 1 } };
  var MOVERS = { bar: 1, info: 1, pp: 1, goal: 1, scorer: 1, ht: 1, ft: 1,
    subcard: 1, othergoal: 1, lineup: 1, pktrack: 1, flow: 1, coin: 1 };
  var NEW_PIECES = ['subcard', 'othergoal', 'lineup', 'pktrack', 'weblook', 'month', 'flow', 'coin'];
  var TXT_OFF = false, TXT_ON = false, SIZES = {}, masterEdited = false;
  function moverId(id) {
    if (MOVERS[id] || id === 'month') return id;
    if (id === 'note') {
      var place = CFG.pieces.info.place || 'tr';
      if (place === 'tr' && CFG.pieces.pp.on && !MOVED.info) place = 'tc';
      return 'push-' + place;
    }
    return {cap:'push-bc',mcard:'push-tr',notice:'push-bl'}[id];
  }
  function previewSizes() {
    var sizes = {};
    PIECES.forEach(function (p) { sizes[p.id] = SIZES[moverId(p.id)] || 1; });
    return sizes;
  }
  function sizeButton(id) {
    var key = moverId(id);
    if (!key) return '';
    return '<button type="button" class="ghost sm" data-ifs="size" data-k="' + id + '" title="위치와 접힘 상태 유지">크기 100%</button>';
  }
  // Explain what is selected separately from what the host can actually draw.
  // The config endpoint does not expose TXT / JSON timestamps or an active list.
  var READ_OK = false, original = null;
  function updateGate() {
    var node = HOST_EL && HOST_EL.querySelector('.ifs-state');
    if (!node || !CFG) return;
    var panel = OV_EL && OV_EL.dataset.sv2Panel;
    var match = Y.state && Y.state.data && Y.state.data.liveMatch;
    var name = '표시 대기', why = '경기 상황과 항목별 조건에 따라 표시됩니다.';
    if (panel === 'off') { name = '결산 창 꺼짐'; why = 'FM 안에 표시되는 야고비 그래픽도 함께 꺼져요.'; }
    else if (!READ_OK) { name = '연결 대기'; why = '현재 설정을 확인할 수 없어 미리보기만 표시해요.'; }
    else if (TXT_OFF) { name = '실험 파일에서 꺼짐'; why = '설정이 켜져 있어도 FM 안에는 표시되지 않습니다.'; }
    else if (!CFG.on) { name = '전체 꺼짐'; why = '항목별 선택은 그대로 남습니다.'; }
    else if (!TXT_ON) { name = '실험 파일 확인 필요'; why = '이 설정만으로는 경기 그래픽을 켤 수 없습니다.'; }
    else if (panel !== 'on') { name = '결산 창 확인 대기'; why = '결산 창이 켜져 있어야 표시됩니다.'; }
    else if (match && match.infm === true) {
      name = 'FM 안에서 표시 중'; why = '실제 표시 항목은 경기 상황과 파일 설정에 따라 달라집니다.';
    }
    var enable = !CFG.on && (TXT_ON || masterEdited) && !TXT_OFF && READ_OK;
    node.innerHTML = '<b>' + name + '</b><small>' + why + '</small>' +
      (panel === 'off' ? '<button type="button" data-ifs="panel">결산 창 설정으로</button>'
        : enable ? '<button type="button" data-ifs="enable">전체 켜기</button>' : '');
  }
  function syncGate(e) {
    if (OV_EL === e.currentTarget) updateGate();
  }

  // Keep unknown config fields on explicit saves. Never replay command fields.
  function keepExtras(dst, src) {
    if (!src || typeof src !== 'object' || Array.isArray(src)) return;
    Object.keys(src).forEach(function (k) {
      if (k === 'cfgTag' || k === 'baseCfgTag' || k === 'resetPlace' || k === 'resetSize' || k === 'moved' || k === 'sizes' || k === 'txt' || k === 'panelStatus' || k === '__proto__' || k === 'constructor' || k === 'prototype') return;
      if (!Object.prototype.hasOwnProperty.call(dst, k)) dst[k] = src[k];
      else if (dst[k] && typeof dst[k] === 'object' && !Array.isArray(dst[k])) keepExtras(dst[k], src[k]);
    });
  }
  // Keep this preference even while a wardrobe piece overrides its own slot.
  var GOAL_LOOKS = [
    ['a', '클럽 임팩트', '#101e33', '#3d526d', '#f6f9ff', '#bdcee3', '#ffce59'],
    ['b', '데이터 데스크', '#f9fbfc', '#bdd1d4', '#0c2944', '#405b70', '#065d5b'],
    ['c', '나이트 매치', '#1b1839', '#514879', '#fcfaff', '#d0cbef', '#cefa69'],
    ['d', '터치라인', '#063831', '#316259', '#f6fffc', '#c0ddd6', '#83f4cf'],
    ['e', '골 특보', '#f3ddbc', '#bea17c', '#271e18', '#614630', '#a22a1b'],
    ['f', '홈 엔드', '#1e2424', '#47504d', '#fff8e8', '#cbd3cc', '#ffbb48'],
    ['g', '그라운드 라이트', '#091c20', '#36585c', '#f4faf8', '#bccfcd', '#d0fb72']
  ];
  function normGoalLook(raw) {
    var id = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
    return /^[a-g]$/.test(id) ? id : 'e';
  }
  function goalSwatch(id) {
    var art = id === 'a'
      ? '<rect width="52" height="30" fill="#101e33"/><path fill="#a81d43" d="M0 6h21L10 30H0z"/><path fill="#ffce59" d="M22 6h3L14 30h-3zM2 0h48v2H2z"/><circle cx="10" cy="18" r="7" fill="#1c324e" stroke="#ffce59"/><path stroke="#f6f9ff" stroke-width="2" d="M20 4h12M22 16h25M22 21h15"/>'
      : id === 'b'
      ? '<rect width="52" height="30" fill="#f9fbfc"/><path fill="#0b263f" d="M0 0h14v30H0z"/><path fill="#09a48d" d="M52 0v30H25z"/><circle cx="42" cy="15" r="7" fill="#0b5260" stroke="#fff"/><path stroke="#84edce" stroke-width="3" d="M4 10h6m-6 10h6"/><path stroke="#0c2944" stroke-width="2" d="M17 13h15m-15 5h10"/>'
      : id === 'd'
      ? '<rect width="52" height="30" fill="#052e29"/><rect x="2" y="8" width="48" height="14" rx="7" fill="#0e463f"/><rect x="2" y="8" width="14" height="14" rx="7" fill="#83f4cf"/><circle cx="9" cy="15" r="3" fill="#052e29"/><path stroke="#83f4cf" stroke-width="2" d="M19 13h8m10 2h10"/><path stroke="#f6fffc" stroke-width="2" d="M19 17h14"/>'
      : id === 'e'
      ? '<rect width="52" height="30" fill="#f3ddbc"/><path fill="#a22a1b" d="M0 0h13v30H0z"/><path stroke="#fff5e0" stroke-width="2" d="M2 12h8m-7 5h6"/><path stroke="#271e18" d="M15 6h35M15 8h35M15 25h35"/><text x="16" y="21" font-family="serif" font-size="11" font-weight="bold" fill="#271e18">GOAL</text>'
      : id === 'g'
      ? '<rect width="52" height="30" rx="3" fill="#091c20"/><rect x="2" y="3" width="14" height="24" rx="2" fill="#d0fb72"/><path stroke="#092328" stroke-width="3" d="M5 15h8"/><path stroke="#f4faf8" stroke-dasharray="2 1" stroke-width="2" d="M20 6h14"/><path stroke="#d0fb72" stroke-dasharray="2 1" stroke-width="2" d="M20 9h14"/><path stroke="#f4faf8" stroke-width="3" d="M20 16h16m4 0h9"/><path stroke="#ffd786" stroke-width="2" d="M20 22h12"/>'
      : id === 'f'
      ? '<rect width="52" height="30" fill="#1e2424"/><rect x="3" y="3" width="46" height="14" fill="#101514"/><path stroke="#ffbb48" stroke-width="2" stroke-dasharray="2 1" d="M12 7H6v6h6v-3H9m6-3h6v6h-6zM24 14V7h6v7m-6-3h6m3-5v7h6"/><path stroke="#ffbb48" stroke-width="2" d="M4 21h14"/><path stroke="#fff8e8" stroke-width="2" d="M4 25h27m6-2h10"/>'
      : '<rect width="52" height="30" fill="#241f49"/><path fill="#6550cf" d="M0 0h30L0 30z"/><path fill="#100f29" d="M35 3h15v24H35z"/><circle cx="9" cy="15" r="6" fill="#1b1839" stroke="#c9fb65"/><path stroke="#cefa69" stroke-width="3" d="M18 13h15m5 2h9"/><path stroke="#fff" stroke-width="2" d="M18 19h10M38 8h9m-9 14h9"/>';
    return '<svg aria-hidden="true" viewBox="0 0 52 30">' + art + '</svg>';
  }
  function goalLookRow(perPiece) {
    var custom = ['goal', 'scorer', 'pp', 'info', 'othergoal'].some(function (key) { return perPiece[key][0] !== 'muk'; });
    var hint = '선수 기록 판, 골 연출, 득점자 카드, 승부차기, 하프타임 카드, 경기 끝 카드와 짧은 알림에 함께 적용해요.';
    if (custom) hint += ' 따로 장착한 중계 세트와 조각이 우선해요.';
    return '<section class="ifs-goallook" data-sttxt="중계 스타일 골 연출 득점 그래픽 goal 띠 득점자 카드 선수 기록 판 클럽 임팩트 데이터 데스크 나이트 매치 터치라인 골 특보 홈 엔드 그라운드 라이트">'
      + '<div><b>중계 스타일</b><small>' + hint + '</small></div>'
      + '<div class="ifs-goaltypes" role="group" aria-label="중계 스타일">' + GOAL_LOOKS.map(function (look) {
        var id = look[0];
        return '<button type="button" data-ifs="goallook" data-v="' + id + '" aria-pressed="' + (CFG.goallook === id) + '">'
          + goalSwatch(id) + '<span><b>' + id.toUpperCase() + (id === 'e' ? ' (기본)' : '') + '</b><br>' + look[1] + '</span></button>';
      }).join('') + '</div></section>'
      + '<label class="ns-row st-tog" data-sttxt="채팅 중계 스타일 V1 V2" style="margin:0">'
      + '<span class="ns-ic" aria-hidden="true">💬</span><span><b>팬 채팅도 스타일 맞추기</b>'
      + '<small>G를 새로 선택하면 자동으로 켜져요. 끄면 채팅은 원래 모습으로 돌아가고 비서는 스타일을 유지해요.</small></span>'
      + '<input type="checkbox" data-ifs-setchat="1"' + (CFG.setchat ? ' checked' : '') + '><i class="ns-sw"></i></label>';
  }

  // One preference covers both pieces without changing either piece's on/off state.
  function setGoalTheirs(pcs, show) {
    pcs.goal.theirs = pcs.scorer.theirs = show;
  }

  function defaultCfg() {
    var pcs = {};
    PIECES.forEach(function (p) {
      pcs[p.id] = { on: p.defOn, place: p.defPl || 'tc', scale: 100, alpha: 2 };
    });
    setGoalTheirs(pcs, true);
    pcs.subcard.theirs = true;
    pcs.othergoal.all = false;
    pcs.info.stats = ['poss', 'xg', 'shots', 'sot', 'chances', 'corners'];
    pcs.info.table = true; pcs.info.rot = 8;
    // ppmix-v1: default pp.cols matches mock order ('pos,card,ga,cond,rt'; body off by default, bench folded by default)
    pcs.pp.rows = 11; pcs.pp.sort = 'pos'; pcs.pp.cond = true; pcs.pp.bench = false; pcs.pp.subbtn = false; pcs.pp.cap = false;   /* cap-dock-v1: 비서 한 줄 on the in-FM 선수 기록 판 (follows 비서 모양 '선수 기록 판 위') */ pcs.pp.cols = PP_DEF_COLS.slice();
    pcs.goal.hold = 7;
    pcs.coin.chip = false; pcs.coin.cards = pcs.coin.flash = true;
    pcs.scorer.season = true;
    pcs.cap.mode = '15';
    pcs.notice.kinds = ['inj', 'trf', 'rec', 'con'];
    pcs.bar.fmBoard = 'cover';
    var wSet = shopSet();
    return { v: 1, on: false, webMode: 'both', set: wSet || 'muk', board: 'fm', goallook: 'e', setchat: false, ui: { hover: true, thin: true, fmmodal: true, bottom: false, compare: false }, pieces: pcs };   // infmset-fix-v1 (Fable FIX-3): FM's own board is the default
  }

  // infmset-txt-v1 (PC 2bac4658): with no json yet, start from the txt lab switch so a first save never turns FM drawing off
  function fromTxt(base, txt) {
    var w = String(txt || '').trim().split(/[\s,]+/), on = /^(1|on)$/i.test(w[0]), has = {};
    w.forEach(function (x) { has[x.toLowerCase()] = 1; });
    base.on = on;
    if (!on) return base;
    PIECES.forEach(function (p) { base.pieces[p.id].on = !!has[p.id]; });
    // All piece words use the loop above. The add-ons have different defaults.
    base.pieces.coin.chip = !!has.coinchip && !has['-coinchip'];
    ['cards','flash'].forEach(function (k) { base.pieces.coin[k] = !has['-coin'+k]; });
    setGoalTheirs(base.pieces, !has['-goaltheirs']);
    base.pieces.subcard.theirs = !has['-subtheirs'];
    // ppmix-v1: body is off by default unless txt explicitly asks for ppbody; -ppcard/-ppinj turns card off
    if (has.ppbody && !has['-ppbody'] && base.pieces.pp.cols.indexOf('body') < 0) base.pieces.pp.cols.push('body');
    if (has['-ppcard'] && has['-ppinj']) base.pieces.pp.cols = base.pieces.pp.cols.filter(function (c) { return c !== 'card'; });
    syncPpUiOrder(base.pieces.pp.cols);
    base.ui.compare = !!has.compare;
    base.ui.hover = !has['-hoverbtn']; base.ui.thin = !has['-thinhead']; base.ui.fmmodal = !!has.fmmodal; base.ui.bottom = !!has.hidebottom;
    base.pieces.bar.fmBoard = has['-hidefm'] ? 'both' : has.hidefmonly ? 'hide' : 'cover';
    var st = w.filter(function (x) { return /^set=/i.test(x); })[0]; if (st && st.length > 4) base.set = st.slice(4);   // Fable small: keep the txt set=
    var plw = w.filter(function (x) { return /^(tc|tr|bl)$/i.test(x); })[0]; if (plw) base.pieces.info.place = plw.toLowerCase();   // and the txt place word (info window)
    // bare '1' (no piece words): the DLL then uses its [Lab] config keys (default off), so the screen shows them off too
    var sk = w.filter(function (x) { return /^sbskin=/i.test(x); })[0];
    if (sk) { base.board = sk.slice(7) || 'fm'; base.pieces.bar.on = true; } else if (!has.bar) base.board = 'fm';
    return base;
  }
  function normCfg(raw, txt) {
    var base = defaultCfg();
    base.goallook = normGoalLook(raw && raw.goallook);
    base.setchat = !!raw && raw.setchat === true;
    base.gAuto = !!raw && ownsChat(raw);
    if (raw && raw.ui && typeof raw.ui.quick === 'boolean') base.ui.quick = raw.ui.quick;
    txtLooks = {};
    String(txt || '').toLowerCase().split(/[\s,]+/).forEach(function (word) {
      var m = /^part\.(scorer|pp|top|goal|cap|other)=(muk|bcast|sprint|folio|orbit)$/.exec(word);
      if (m) txtLooks[m[1]] = m[2];
    });
    TXT_ON = /^\s*(?:1|on)(?:[\s,]|$)/i.test(txt || '');
    base.ui.compare = TXT_ON && /(?:^|[\s,])compare(?:[\s,]|$)/i.test(txt || '');
    TXT_OFF = /^\s*(?:0|off)(?:[\s,]|$)/i.test(txt || '');
    if (!raw || typeof raw !== 'object' || typeof raw.on !== 'boolean') {
      var res = typeof txt === 'string' ? fromTxt(base, txt) : base;
      if (raw && typeof raw === 'object' && typeof raw.set === 'string' && raw.set && !shopSet()) res.set = raw.set;   // style-keep-v1: a json without "on" still keeps its worn set
      syncPpUiOrder(res.pieces.pp.cols);
      return res;
    }
    if (typeof raw.on === 'boolean') base.on = raw.on;
    if (raw.webMode === 'infm' || raw.webMode === 'both') base.webMode = raw.webMode;
    if (typeof raw.set === 'string' && raw.set) base.set = raw.set;
    if (typeof raw.board === 'string' && raw.board) base.board = raw.board;
    if (raw.ui && typeof raw.ui === 'object') UI_OPTS.forEach(function (o) { if (typeof raw.ui[o[0]] === 'boolean') base.ui[o[0]] = raw.ui[o[0]]; });
    // A 12-piece JSON may predate these controls. Keep the effective txt choices
    // until the user saves actual booleans. Opening the fold never writes a file.
    if (/^\s*(?:1|on)(?:[\s,]|$)/i.test(txt || '')) {
      var old = fromTxt(defaultCfg(), txt);
      NEW_PIECES.forEach(function (id) { base.pieces[id] = old.pieces[id]; });
      setGoalTheirs(base.pieces, old.pieces.goal.theirs);
    }
    if (base.ui.compare) base.webMode = 'both';
    var rp = raw.pieces || {};
    var theirs = (rp.goal || {}).theirs;
    if (typeof theirs !== 'boolean') theirs = (rp.scorer || {}).theirs;
    if (typeof theirs === 'boolean') setGoalTheirs(base.pieces, theirs);
    PIECES.forEach(function (p) {
      var s = rp[p.id], d = base.pieces[p.id];
      if (!s || typeof s !== 'object') return;
      if (typeof s.on === 'boolean') d.on = s.on;
      if (typeof s.place === 'string' && s.place) d.place = s.place;
      if (p.id === 'scorer' && p.pl.indexOf(s.place7) >= 0) d.place7 = s.place7;
      if (s.scale === 90 || s.scale === 100 || s.scale === 115) d.scale = s.scale;
      if (s.alpha === 1 || s.alpha === 2 || s.alpha === 3) d.alpha = s.alpha;
      if (p.id === 'subcard' && typeof s.theirs === 'boolean') d.theirs = s.theirs;
      else if (p.id === 'othergoal' && typeof s.all === 'boolean') d.all = s.all;
      else if (p.id === 'coin') ['chip','cards','flash'].forEach(function (k) { if (typeof s[k] === 'boolean') d[k]=s[k]; });
      else if (p.id === 'info') {
        if (Array.isArray(s.stats)) d.stats = s.stats.filter(function (x) { return typeof x === 'string'; });
        if (typeof s.table === 'boolean') d.table = s.table;
        if (s.rot === 8 || s.rot === 12 || s.rot === 20) d.rot = s.rot;
      } else if (p.id === 'pp') {
        if (s.rows === 11 || s.rows === 16) d.rows = s.rows;
        if (s.sort === 'pos' || s.sort === 'rat') d.sort = s.sort;
        if (typeof s.cond === 'boolean') d.cond = s.cond;
        if (typeof s.subbtn === 'boolean') d.subbtn = s.subbtn;
        if (typeof s.bench === 'boolean') d.bench = s.bench; // pp-bench-set-v1
        if (typeof s.cap === 'boolean') d.cap = s.cap;   // cap-dock-v1
        // ppmix-v1: read ordered pp.cols (array or csv string)
        var parsedCols = normPpCols(s.cols, s.cond);
        if (parsedCols) d.cols = parsedCols;
        else if (s.cond === false) d.cols = d.cols.filter(function (x) { return x !== 'cond'; });
        d.cond = d.cols.indexOf('cond') >= 0;
      } else if (p.id === 'goal' && (s.hold === 5 || s.hold === 7 || s.hold === 10)) d.hold = s.hold;
      else if (p.id === 'scorer' && typeof s.season === 'boolean') d.season = s.season;
      else if (p.id === 'cap' && (s.mode === 'pin' || s.mode === '15')) d.mode = s.mode;
      if (p.id === 'cap' && (s.urgent === 'on' || s.urgent === 'off')) d.urgent = s.urgent;   // urgent-off-v1
      else if (p.id === 'notice' && Array.isArray(s.kinds)) d.kinds = s.kinds.filter(function (x) { return typeof x === 'string'; });
      else if (p.id === 'ft' && (s.auto === 0 || s.auto === 120 || s.auto === 600)) d.auto = s.auto;
      if (p.id === 'bar' && (s.fmBoard === 'hide' || s.fmBoard === 'cover' || s.fmBoard === 'both')) d.fmBoard = s.fmBoard;
      if (p.id === 'bar' && (s.goals === 'on' || s.goals === 'off')) d.goals = s.goals;   // bar-goals-v1 (Fable S-1): its own switch
    });
    syncPpUiOrder(base.pieces.pp.cols);
    return base;
  }

  function setPalette(id) {
    for (var i = 0; i < SETS.length; i++) if (SETS[i][0] === id) return SETS[i];
    return SETS[0];
  }

  function applyWebCoexist() {
    try {
      var infmOnly = !TXT_OFF && CFG && CFG.on && CFG.webMode === 'infm';
      localStorage.setItem('yagobi.infm.only', infmOnly ? '1' : '0');
      if (Y.state) Y.state.ifoAt = 0;
      if (Y.ovApply) Y.ovApply();
    } catch (e) { }
  }

  var LAST_SAVED = '', pendingSizes = new Set(), pendingPlaces = new Set(), saving = false;
  function scheduleSave(resetId) {
    if (!READ_OK) { setStatus('연결을 기다리고 있어요. 연결되면 다시 저장해 주세요.'); return; }
    if (!onlySet()) applyWebCoexist();
    if (resetId) pendingPlaces.add(resetId);
    if (SAVE_T) clearTimeout(SAVE_T);
    SAVE_T = setTimeout(saveChanges, pendingPlaces.size || pendingSizes.size ? 10 : 160);
  }

  function styleOnly(cand) {
    if (!LAST_SAVED) return false;
    try { var x = JSON.parse(cand), y = JSON.parse(LAST_SAVED); delete x.goallook; delete x.setchat; delete x.gAuto; delete y.goallook; delete y.setchat; delete y.gAuto; return JSON.stringify(x) === JSON.stringify(y); } catch (e) { return false; }
  }
  // The open settings fold may predate a save made inside FM. Patch only edited
  // leaves onto a fresh copy. Unknown fields, wardrobe keys and PP column order survive.
  function mergeEdits(dst, before, after, top) {
    Object.keys(after).forEach(function (k) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype' ||
          (top && (k === 'goallook' || k === 'setchat' || k === 'gAuto'))) return;
      var v = after[k], prev = before && before[k];
      if (JSON.stringify(v) === JSON.stringify(prev)) return;
      if (v && typeof v === 'object' && !Array.isArray(v)) {
        if (!dst[k] || typeof dst[k] !== 'object' || Array.isArray(dst[k])) dst[k] = {};
        mergeEdits(dst[k], prev, v, false);
      } else dst[k] = v;
    });
  }

  function saveChanges() {
    SAVE_T = 0;
    if (saving) return;
    var cand = JSON.stringify(CFG), chosen = JSON.parse(cand), baseline = JSON.parse(LAST_SAVED || '{}');
    var stylesOnly = onlySet() || styleOnly(cand), ops = styleOps.slice(), payload, latestTxt;
    var place = pendingPlaces.values().next().value;
    var sizes = Array.from(pendingSizes);
    if (cand === LAST_SAVED && !place && !sizes.length && !ops.length) { setStatus('준비됨'); return; }
    pendingPlaces.delete(place);
    pendingSizes.clear();
    saving = true;
    setStatus('⏳ 저장 중…');
    fetch('/api/infm/config', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (fresh) {
        var raw = fresh && (fresh.cfg || (typeof fresh.on === 'boolean' ? fresh : null));
        if (!raw || Array.isArray(raw) || typeof raw !== 'object' || fresh.ok === false) throw new Error('read');
        latestTxt = fresh.txt;
        payload = {};
        keepExtras(payload, raw);
        var shouldKeep = anyPiece(payload) || (typeof raw.on !== 'boolean' && anyPiece(baseline));
        if (!stylesOnly) {
          // First non-style save still seeds the effective TXT choices.
          if (typeof raw.on !== 'boolean') keepExtras(payload, baseline);
          mergeEdits(payload, baseline, chosen, true);
          if (!payload.ui || typeof payload.ui !== 'object' || Array.isArray(payload.ui)) payload.ui = {};
          if (typeof payload.ui.quick !== 'boolean' && (shouldKeep || anyPiece(payload))) payload.ui.quick = true;
        }
        ops.forEach(function (op) { changeStyle(payload, op); });
        if (place) payload.resetPlace = place;
        if (sizes.length) payload.resetSize = sizes;
        if (/^[a-f0-9]{64}$/i.test(fresh.cfgTag || '')) payload.baseCfgTag = fresh.cfgTag;
        var body = JSON.stringify(payload);
        if (new TextEncoder().encode(body).length > 8192) throw new Error('size');
        return fetch('/api/infm/config', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body });
      })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (j && j.conflict) throw new Error('conflict');
        if (!j || j.ok === false) throw new Error('config');
        var changed = cand !== JSON.stringify(CFG) || styleOps.length !== ops.length;
        styleOps.splice(0, ops.length);
        delete payload.baseCfgTag; delete payload.resetPlace; delete payload.resetSize;
        original = j.cfg || payload;
        if (typeof original.gAuto === 'boolean') gAuto(ownsChat(original));
        if (!changed) {
          CFG = normCfg(original, j.txt == null ? latestTxt : j.txt);
          LAST_SAVED = JSON.stringify(CFG);
          if (cand !== LAST_SAVED) render();
        } else LAST_SAVED = cand;
        try { if (window.YG && YG.matchSet) YG.matchSet.accept(original); } catch (e) { }
        if (Y.mods.infm && Y.mods.infm.refresh) Y.mods.infm.refresh();
        if (Array.isArray(j.moved)) {
          MOVED = {};
          j.moved.forEach(function (id) { if (!pendingPlaces.has(id)) MOVED[id] = 1; });
        }
        if (j.sizes) SIZES = j.sizes;
        sizes.forEach(function (id) { SIZES[id] = 1; });
        pendingSizes.forEach(function (id) { SIZES[id] = 1; });
        preview();
        setStatus(TXT_OFF ? '✓ 저장됨 · TXT에서 꺼짐' : '✓ 저장됨 · 3초 안에 FM 화면에 반영돼요');
        saving = false;
        if (pendingPlaces.size || pendingSizes.size || changed || styleOps.length) scheduleSave();
      })
      .catch(function (error) {
        saving = false;
        if (place) pendingPlaces.add(place);
        sizes.forEach(function (id) { pendingSizes.add(id); });
        // A failed style click must not get replayed by an unrelated later edit.
        if (ops.length && styleOps.length === ops.length && CFG && LAST_SAVED) {
          styleOps.length = 0;
          CFG.goallook = baseline.goallook;
          CFG.setchat = baseline.setchat;
          CFG.gAuto = baseline.gAuto;
          render();
        }
        setStatus(error.message === 'size' ? '설정 용량이 8KB를 넘었어요' :
          error.message === 'conflict' ? 'FM에서 설정이 바뀌었어요. 새 설정을 확인하고 원하는 값을 다시 골라 주세요.' : '⚠ 설정을 저장하지 못했어요. FM 연결을 확인해 주세요.');
      });
  }

  function setStatus(msg) {
    var el = HOST_EL && HOST_EL.querySelector('.ifs-msg');
    if (el) el.textContent = msg;
  }

  function segHtml(act, key, opts, cur) {
    return '<div class="seg">' + opts.map(function (o) {
      return '<button type="button" data-ifs="' + act + '" data-k="' + esc(key) + '" data-v="' + esc(o[0]) + '" class="' + (String(cur) === String(o[0]) ? 'on' : '') + '">' + esc(o[1]) + '</button>';
    }).join('') + '</div>';
  }

  // Keep both rows within the 92 × 40 preview, also in the narrow settings panel.
  function smallPreview(pid, st, ac, dm, pcfg) {
    function row(left, right, color, emphasis) {
      return '<div class="ifs-pv-r" style="white-space:nowrap;color:' + color + '">'
        + '<span>' + esc(left) + '</span><span style="color:' + emphasis + '">' + esc(right) + '</span></div>';
    }
    var top, bottom;
    switch (pid) {
      case 'coin': top = row('코인',pcfg.chip ? '1,573' : '숨김',dm,ac); bottom = row('후원',pcfg.cards ? '+30' : '숨김',dm,ac); break;
      case 'subcard':
        top = row('교체', '62′', 'inherit', ac);
        bottom = row('↓ 10', '↑ 17', dm, ac);
        break;
      case 'othergoal':
        top = row('타 구장', '77′', 'inherit', ac);
        bottom = row('경쟁 팀', '2–1', dm, ac);
        break;
      case 'lineup':
        top = row('선발', '11명', 'inherit', ac);
        bottom = row('전형', '4-3-3', dm, 'inherit');
        break;
      case 'pktrack':
        top = row('승부차기', '3–2', 'inherit', ac);
        bottom = row('●●●', '●×●', ac, dm);
        break;
      case 'weblook':
        top = row('기록', '58%', dm, ac);
        bottom = '<div class="ifs-pv-b" style="background:' + dm + '">'
          + '<div class="ifs-pv-b" style="background:' + ac + ';width:58%"></div></div>';
        break;
      case 'month':
        top = row('월간', '9월', 'inherit', ac);
        bottom = row('3승 1무', '↑2', dm, ac);
        break;
      case 'flow':
        top = row('흐름', "30'–45'", 'inherit', ac);
        bottom = row('우리 쪽으로', '▲', dm, ac);
        break;
      default: return '';
    }
    return '<div class="ifs-pv" ' + st + '>' + top + bottom + '</div>';
  }

  function miniPreview(pid, pal, pcfg) {
    if (pal[0] === 'muk' && /^(goal|scorer|pp|ht|ft|pktrack|mcard|notice)$/.test(pid))
      pal = GOAL_LOOKS.find(function (look) { return look[0] === CFG.goallook; }) || pal;
    var bg = pal[2], bd = pal[3], tx = pal[4], dm = pal[5], ac = pal[6];
    var op = pcfg.alpha === 1 ? '0.78' : pcfg.alpha === 3 ? '1' : '0.91';
    if (/^([a-g]|muk|bcast|sprint|folio|orbit)$/.test(pal[0]) && /^(scorer|pp|info|goal|cap|othergoal)$/.test(pid)) op = '1';
    var st = 'style="background:' + bg + ';border-color:' + bd + ';border-left-color:' + ac + ';color:' + tx + ';opacity:' + op + '"';
    if (NEW_PIECES.indexOf(pid) >= 0) return smallPreview(pid, st, ac, dm, pcfg);
    if (pid === 'ht' || pid === 'ft') return '<div class="ifs-pv" ' + st + '><div class="ifs-pv-r"><span style="color:' + ac + '">' + pid.toUpperCase() + '</span><span>' + (pid === 'ht' ? '1–1' : '2–1') + '</span></div><div style="color:' + dm + '">' + (pid === 'ht' ? '전반 종료' : '경기 종료') + '</div></div>';
    if (pid === 'bar') {
      var sk = CFG.board || 'fm';
      return '<div class="ifs-pv" ' + st + '><div class="ifs-pv-r"><span>성남</span><span style="color:' + ac + '">2:1</span><span>수원</span></div><div class="ifs-pv-r" style="color:' + dm + ';font-size:11.5px"><span>' + esc(sk.toUpperCase()) + '</span><span>67\'</span></div></div>';
    }
    if (pid === 'info') return '<div class="ifs-pv" ' + st + '><div class="ifs-pv-r"><span>점유 58%</span><span style="color:' + ac + '">xG 1.8</span></div><div class="ifs-pv-b" style="background:' + ac + ';width:66%"></div></div>';
    if (pid === 'pp') return '<div class="ifs-pv" ' + st + '><div class="ifs-pv-r"><span>ST 김민준</span><span style="color:' + ac + '">8.1</span></div><div class="ifs-pv-r" style="color:' + dm + '"><span>MC 박지훈</span><span>7.4</span></div></div>';
    if (pid === 'goal') return '<div class="ifs-pv" ' + st + '><div class="ifs-pv-r"><span style="color:' + ac + '">GOAL</span><span>2-1</span></div><div style="color:' + dm + ';font-size:11.5px">68\' 김민준</div></div>';
    if (pid === 'scorer') return '<div class="ifs-pv" ' + st + '><div class="ifs-pv-r"><span>#9 김민준</span><span style="color:' + ac + '">8.4</span></div><div style="color:' + dm + ';font-size:11.5px">시즌 14골 5도움</div></div>';
    if (pid === 'cap') return '<div class="ifs-pv" ' + st + '><div class="ifs-pv-r"><span style="color:' + ac + '">비서</span><span>' + (pcfg.mode === 'pin' ? '고정' : '15초') + '</span></div><div style="color:' + tx + ';font-size:11.5px">체력 확인하세요</div></div>';
    return '<div class="ifs-pv" ' + st + '><div class="ifs-pv-r"><span>' + esc(pid.toUpperCase()) + '</span><span style="color:' + ac + '">' + pcfg.scale + '%</span></div><div class="ifs-pv-b" style="background:' + dm + ';width:52%"></div></div>';
  }

  function pieceSummary(meta, pcfg) {
    if (!pcfg.on) return '선택 안 함';
    var parts = [];
    if (meta.pl.length && CAN.place[meta.id]) parts.push(MOVED[meta.id] ? '내가 옮긴 자리' : (PL_LBL[pcfg.place] || pcfg.place));
    if (CAN.scale[meta.id]) parts.push(pcfg.scale + '%');
    if (CAN.alpha[meta.id]) parts.push(pcfg.alpha === 1 ? '연하게' : pcfg.alpha === 3 ? '진하게' : '보통');
    if (meta.id === 'info') parts.push(pcfg.rot + '초 · ' + pcfg.stats.length + '항목');
    else if (meta.id === 'pp') parts.push((pcfg.sort === 'rat' ? '평점순' : '포지션순') + ' · 항목 ' + pcfg.cols.length);
    else if (meta.id === 'goal') parts.push(pcfg.hold + '초');
    else if (meta.id === 'cap') parts.push(pcfg.mode === 'pin' ? '고정' : '15초');
    else if (meta.id === 'ht') parts.push('전반 종료 때');
    else if (meta.id === 'ft') parts.push(pcfg.auto === 0 ? '수동 닫기' : ((pcfg.auto == null ? 600 : pcfg.auto) / 60) + '분');
    else if (meta.id === 'subcard') parts.push(pcfg.theirs ? '양 팀 교체' : '우리 팀만');
    else if (meta.id === 'othergoal') parts.push(pcfg.all ? '전체 경기' : '순위 경쟁 팀만');
    else if (meta.id === 'lineup') parts.push('킥오프 전만');
    else if (meta.id === 'pktrack') parts.push('킥별 성공 · 실패');
    else if (meta.id === 'weblook') parts.push('웹 스타일 적용');
    else if (meta.id === 'month') parts.push('전적 · 이달의 선수');
    else if (meta.id === 'flow') parts.push('15분마다 · 11초');
    if (meta.id === 'bar' && (CFG.board || 'fm') !== 'fm') parts.push(pcfg.fmBoard === 'hide' ? 'FM 판 숨김' : pcfg.fmBoard === 'both' ? 'FM 판도 같이' : 'FM 자리에');
    if (MOVERS[meta.id] && !CAN.place[meta.id] && MOVED[meta.id]) parts.push('옮긴 자리');
    return ['선택됨'].concat(parts).join(' · ');
  }

  function pieceExtraHtml(id, pcfg) {
    if (id === 'coin') return [['chip','후원 카드 안에 잔액 표시'],['cards','후원·구독·예측 카드'],['flash','큰 연출 (1,000코인 이상 · 12개월 이상 · 큰 업적)']].map(function (a) {
      return '<div class="ifs-row"><span>'+a[1]+'</span>'+segHtml('pbool','coin.'+a[0],[['1','켜기'],['0','끄기']],pcfg[a[0]]?'1':'0')+'</div>';
    }).join('');
    if (id === 'subcard') {
      return '<div class="ifs-row"><span>상대 교체도 보기</span>'
        + segHtml('pbool', 'subcard.theirs', [['1', '켜기'], ['0', '끄기']], pcfg.theirs ? '1' : '0') + '</div>';
    }
    if (id === 'bar') {
      return '<div class="ifs-row"><span>점수판 모양 (스킨)</span>' + segHtml('board', 'board', SB_SKINS, CFG.board || 'fm') + '</div>'
        + ((CFG.board || 'fm') !== 'fm' ? '<div class="ifs-row"><span>FM 점수판</span>' + segHtml('pstr', 'bar.fmBoard', FMB_OPTS, pcfg.fmBoard || 'cover') + '</div>'
          + '<div class="ifs-row"><span>판 밑 득점 줄</span>' + segHtml('pstr', 'bar.goals', [['on', '보이기'], ['off', '끄기']], pcfg.goals || 'off') + '</div>'   // bargoals-off-v1: default off (jacob 16:15)
          + '<div class="ifs-row"><span></span><small style="color:var(--muted,#9aa4b5)">한 번에 하나만 보이게 · FM 것을 숨겨도 경기 끝나거나 우리 판을 끄면 바로 돌아와요</small></div>' : '');
    }
    if (id === 'info') {
      return '<div class="ifs-row"><span>보여줄 숫자</span><div class="ifs-cks">'
        + STATS.map(function (st) { var on = pcfg.stats.indexOf(st[0]) >= 0; return '<button type="button" class="ifs-ck' + (on ? ' on' : '') + '" data-ifs="stat" data-v="' + st[0] + '">' + (on ? '✓ ' : '') + esc(st[1]) + '</button>'; }).join('')
        + '</div></div>'
        + '<div class="ifs-row"><span>실시간 순위표 페이지</span>' + segHtml('pbool', 'info.table', [['1', '켜기'], ['0', '끄기']], pcfg.table ? '1' : '0') + '</div>'
        + '<div class="ifs-row"><span>페이지 넘김 시간</span>' + segHtml('pint', 'info.rot', [[8, '8초'], [12, '12초'], [20, '20초']], pcfg.rot) + '</div>';
    }
    if (id === 'pp') {
      // ppmix-v1: item toggle + ▲▼ / drag-and-drop ordering saved directly in pp.cols order
      var onMap = {};
      pcfg.cols.forEach(function (k) { onMap[k] = 1; });
      return '<div class="ifs-row"><span>정렬 기준</span>' + segHtml('pstr', 'pp.sort', [['pos', '포지션순'], ['rat', '평점순']], pcfg.sort) + '</div>'
        + '<div class="ifs-row"><span>교체 ↗ 버튼</span>' + segHtml('pbool', 'pp.subbtn', [['0', '끄기'], ['1', '켜기']], pcfg.subbtn === true ? '1' : '0') + '</div>'
        + '<small>FM의 전술 화면(교체하는 곳)만 엽니다. 선수 선택과 확정은 FM에서 해요. 버튼을 찾지 못하면 안내만 표시합니다.</small>'
        + '<div class="ifs-row"><span>후보 칸 처음 모습</span>' + segHtml('pbool', 'pp.bench', [['0', '접기'], ['1', '펼치기']], pcfg.bench === true ? '1' : '0') + '</div>'
        + '<div class="ifs-row"><span>표시할 열과 순서</span><small style="color:var(--muted,#9aa4b5)">이름은 항상 표시 · ▲▼ 또는 끌어서 순서 변경</small>'
        + '<div class="ifs-cols">'
        + PP_UI_ORDER.map(function (cid, ix) {
          var on = !!onMap[cid], lbl = PP_COL_MAP[cid] || cid;
          return '<div class="ifs-col' + (on ? ' on' : '') + '" draggable="true" data-ppdrag="' + esc(cid) + '">'
            + '<span class="ifs-col-grip" title="끌어서 순서 바꾸기">⋮⋮</span>'
            + '<button type="button" class="ifs-col-tog" data-ifs="ppcol" aria-pressed="' + on + '" data-v="' + esc(cid) + '">'
            + '<span>' + (on ? '✓' : '○') + '</span><span>' + esc(lbl) + '</span></button>'
            + '<button type="button" class="ifs-col-mv" data-ifs="ppmove" data-k="' + esc(cid) + '" data-v="-1"' + (ix === 0 ? ' disabled' : '') + ' title="앞으로 이동" aria-label="' + esc(lbl) + ' 앞으로">▲</button>'
            + '<button type="button" class="ifs-col-mv" data-ifs="ppmove" data-k="' + esc(cid) + '" data-v="1"' + (ix === PP_UI_ORDER.length - 1 ? ' disabled' : '') + ' title="뒤로 이동" aria-label="' + esc(lbl) + ' 뒤로">▼</button>'
            + '</div>';
        }).join('')
        + '</div></div>';
    }
    if (id === 'goal') return '<div class="ifs-row"><span>보이는 시간</span>' + segHtml('pint', 'goal.hold', [[5, '5초'], [7, '7초 (기본)'], [10, '10초']], pcfg.hold) + '</div>';
    if (id === 'scorer') return '<div class="ifs-row"><span>시즌 골 · 도움 칸</span>' + segHtml('pbool', 'scorer.season', [['1', '켜기'], ['0', '끄기']], pcfg.season ? '1' : '0') + '</div>';
    if (id === 'cap') return '<div class="ifs-row"><span>자막 유지</span>' + segHtml('pstr', 'cap.mode', [['15', '15초 뒤 닫힘'], ['pin', '다음 말까지 고정']], pcfg.mode) + '</div>'
      + '<div class="ifs-row"><span>긴급 자막 강조</span>' + segHtml('pstr', 'cap.urgent', [['off', '끄기 (보통 자막)'], ['on', '빨간 강조']], pcfg.urgent || 'off') + '</div><small>강조를 꺼도 긴급 안내는 보통 자막으로 나옵니다.</small>';   // urgent-off-v1: default off
    if (id === 'notice') {
      return '<div class="ifs-row"><span>알림 종류</span><div class="ifs-cks">'
        + NOTICE_K.map(function (nk) { var on = pcfg.kinds.indexOf(nk[0]) >= 0; return '<button type="button" class="ifs-ck' + (on ? ' on' : '') + '" data-ifs="nkind" data-v="' + nk[0] + '">' + (on ? '✓ ' : '') + esc(nk[1]) + '</button>'; }).join('')
        + '</div></div>';
    }
    if (id === 'ft') return '<div class="ifs-row"><span>자동 닫기</span>' + segHtml('pint', 'ft.auto', [[0, '끄기 (×로만)'], [120, '2분'], [600, '10분']], pcfg.auto == null ? 600 : pcfg.auto) + '</div>';
    return '';
  }

  var selected = '', waiting = false;
  function preview() {
    if (!HOST_EL || !CFG || onlySet() || HOST_EL.closest('details:not([open])')) return;
    try {
      if (window.YgInfmPrev) return window.YgInfmPrev.draw(HOST_EL, CFG, MOVED, setPalette(CFG.set), selected, previewSizes(), TXT_OFF);
      if (waiting) return;
      var src = 'mod-infmprev.js', script = document.querySelector('script[src*="' + src + '"]');
      waiting = true;
      if (!script) { script = document.createElement('script'); script.src = src; }
      script.addEventListener('load', function () { waiting = false; if (window.YgInfmPrev) preview(); }, { once: true });
      script.addEventListener('error', function () { waiting = false; script.remove(); }, { once: true });
      if (!script.parentNode) document.head.appendChild(script);
    } catch (e) { /* Preview failures must not interrupt editing or saving. */ }
  }

  var perfTimer = 0, perfHost = null, perfFold = null, perfHtml = '', perfController = null;
  var perfNames = {push:'알림·자막',subq:'교체 대기창',move:'이동·크기',fmboard:'FM 점수판',
    fmbottom:'FM 아래 카드 줄',flow:'흐름 카드',board:'점수판 스킨'};
  Object.assign(perfNames, pieceTitles);
  function perfNumber(n) {
    return Number.isFinite(n) ? n.toFixed(2) : '–';
  }
  function perfTable(data) {
    if (!data || !Array.isArray(data.rows)) return '무게표를 불러올 수 없어요';
    if (!data.enabled) return '측정 꺼짐';
    if (!data.frames) return '첫 1분을 측정하고 있어요';
    function row(label, avg, max, heavy) {
      return '<tr' + (heavy ? ' class="is-heavy"' : '') + '><th scope="row">' + esc(label) +
        '</th><td>' + perfNumber(avg) + '</td><td>' + perfNumber(max) + '</td></tr>';
    }
    var body = data.rows.filter(function (r) { return r && (r.on || r.frames > 0); })
      .sort(function (a,b) { return b.avgUs - a.avgUs; })
      .map(function (r) {
        var name = perfNames[r.id] || r.id;
        return row(name + (r.on ? '' : ' (꺼짐)'), r.avgUs, r.worstMs, r.heavy || r.worstMs > 8);
      }).join('');
    return '<table><thead><tr><th scope="col">조각</th><th scope="col">µs/frame</th><th scope="col">최악 ms</th></tr></thead>' +
      '<tbody>' + body + '</tbody><tfoot>' + row('합계',data.totalUs,data.worstMs,data.heavy || data.totalUs > 20) + '</tfoot></table>';
  }
  function perfOpen() {
    return perfHost && perfHost.isConnected && perfFold && perfFold.open && !perfHost.closest('details:not([open])');
  }
  function stopPerf() {
    if (perfTimer) clearInterval(perfTimer);
    if (perfFold) perfFold.removeEventListener('toggle', checkPerfFold);
    if (perfController) perfController.abort();
    perfHost = perfFold = perfController = null;
    perfTimer = 0;
  }
  function checkPerfFold() {
    if (!perfOpen()) stopPerf();
  }
  function refreshPerf() {
    if (!perfOpen()) { stopPerf(); return; }
    if (perfController) return;
    var request = perfController = new AbortController();
    function show(html) {
      if (perfController !== request || !perfOpen()) return;
      var area = perfHost.querySelector('.ifs-perf-data');
      if (area && html !== perfHtml) area.innerHTML = html;
      perfHtml = html;
    }
    fetch('/api/infm/perf', {cache:'no-store',signal:request.signal})
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (data) { show(perfTable(data)); })
      .catch(function () { show('무게표 연결 대기 중'); })
      .finally(function () { if (perfController === request) perfController = null; });
  }
  function startPerf(el) {
    stopPerf();
    perfHtml = '';
    perfHost = el;
    perfFold = el.closest('details');
    if (!perfOpen()) { stopPerf(); return; }
    perfFold.addEventListener('toggle', checkPerfFold);
    perfTimer = setInterval(refreshPerf, 5000);
    refreshPerf();
  }

  function render() {
    if (!HOST_EL || !CFG) return;
    if (onlySet()) {
      var none = { goal: ['muk'], scorer: ['muk'], pp: ['muk'], info: ['muk'], othergoal: ['muk'] };
      HOST_EL.innerHTML = '<div class="ifs-wrap">' + goalLookRow(none) + '<small class="ifs-msg" role="status"></small></div>';
      return;
    }
    CFG.set = shopSet() || setPalette(String(CFG.set || '').toLowerCase())[0];
    var pal = setPalette(CFG.set), own = ownedOvSets(), perPiece = {};
    var looks = styleRow(pal, perPiece);
    var oldFocus = HOST_EL.contains(document.activeElement) && document.activeElement;
    var oldStatus = HOST_EL.querySelector('.ifs-msg');
    function fold(id, label, hint) {
      return '<details class="ifs-section" data-ifs-fold="' + id + '"' +
        (HOST_EL.querySelector('[data-ifs-fold="' + id + '"][open]') ? ' open' : '') + '><summary>' +
        label + '<small>' + hint + '</small></summary>';
    }
    var chosen = PIECES.filter(function (m) { return CFG.pieces[m.id].on; }).length;
    function groupHtml(group) {
      var items = group.items, count = items.filter(function (m) { return CFG.pieces[m.id].on; }).length + '/' + items.length;
      var shared = group.goals ? '<div class="ifs-row ifs-pref" style="grid-column:1/-1" role="group" aria-label="상대 골도 보이기" data-sttxt="상대 골도 보이기 실점 골 연출 goal 득점자 카드">'
        + '<div><b>상대 골도 보이기</b><small>골 연출과 득점자 카드 중 켜 둔 항목에 적용돼요.</small></div>'
        + segHtml('pbool', 'goal.theirs', [['1', '켜기'], ['0', '끄기']], CFG.pieces.goal.theirs ? '1' : '0') + '</div>' : '';
      var list = '<div class="ifs-list">' + shared + items.map(pieceHtml).join('') + '</div>';
      if (group.fold) return fold(group.fold, group.title, count) + list + '</details>';
      return '<section><div class="ifs-labhd"><b>' + group.title + '</b><small>' + count + '</small></div>' + list + '</section>';
    }
    function uiRow(o) {
      var on = o[0] === 'quick' ? quickOn() : CFG.ui[o[0]] !== false;
      return '<div class="ifs-pref' + (o[0] === 'bottom' || o[0] === 'quick' ? ' ifs-section' : '') + '"><div><b>' + esc(o[1]) + '</b><small>' + esc(o[2]) +
        '</small></div><button type="button" class="ifs-ck' + (on ? ' on' : '') + '" data-ifs="ui" data-v="' + o[0] +
        '" aria-label="' + esc(o[1]) + '" aria-pressed="' + on + '">' + (on ? '켬' : '끔') + '</button></div>';
    }
    perPiece.ht = perPiece.ft = perPiece.pktrack = perPiece.othergoal;
    perPiece.mcard = perPiece.notice = perPiece.info;
    var html = '<div class="ifs-wrap"><div class="ifs-state" role="status"></div>'
      + '<div class="ifs-top">'
      + '<label class="ns-row st-tog" style="margin:0"><span class="ns-ic" aria-hidden="true"></span><span><b>FM 안에 표시</b><small>FM 화면에 직접 표시해요. 꺼도 항목별 선택은 남아요.</small></span><input type="checkbox" data-ifs-master="1"' + (CFG.on ? ' checked' : '') + '><i class="ns-sw"></i></label>'
      + '<div class="ifs-use"><b>별도 창과 함께 쓰기</b>'
      + segHtml('web', 'webMode', [['both', '함께 보기'], ['infm', 'FM 안에서만']], CFG.webMode)
      + '</div><small>FM 안에서만 표시하면 팬 채팅도 숨겨요. 두 득점 연출 비교는 꺼져요.</small>'
      + '</div>'
      + '<div class="ifs-st"><b>표시할 항목　' + chosen + ' / ' + PIECES.length + ' 선택</b><span class="ifs-msg" role="status">' + esc(oldStatus ? oldStatus.textContent : '설정 확인') + '</span></div>'
      + PIECE_GROUPS.map(groupHtml).join('')
      + UI_OPTS.filter(function (o) { return o[0] === 'bottom' || o[0] === 'quick'; }).map(uiRow).join('')
      + fold('common', '고급 설정', '두 득점 연출 비교 · 창 동작 · 적용 조건')
      + UI_OPTS.filter(function (o) { return o[0] !== 'bottom' && o[0] !== 'quick'; }).map(uiRow).join('')
      + '<div class="ifs-pref"><small>실험 파일(yagobi-infm.txt)이 꺼져 있으면 별도 선택과 관계없이 표시되지 않습니다. '
      + '파일이 없으면 FM 아래 선수 줄만 제어할 수 있습니다. 파일이 켜져 있을 때는 저장 시점이 같거나 더 최근인 전체 끔이 우선합니다. '
      + '나중에 파일에서 항목을 지정하면 골 연출, 선수 기록 판, 비서 자막의 표시가 달라질 수 있어요. '
      + 'FM 득점 알림 읽기(nativegoal)는 파일에서만 설정할 수 있어요. 골 연출 또는 득점자 카드가 필요해요.</small></div></details>'
      + fold('looks', '중계 스타일 · 세트와 개별 장착', esc(CFG.goallook.toUpperCase() + ' · ' + pal[1]))
      + '<div class="st-opt ifs-wardrobe" style="padding:8px 10px"><span class="st-ol"><b>FM 안 세트 · ' + esc(pal[1]) + '</b><small>웹과 FM 안에 함께 적용돼요. 코인샵에서 따로 장착한 조각은 세트를 바꿔도 유지돼요.</small></span>'
      + '<div class="ifs-sets">' + SETS.map(function (s) {
        var has = !!own[s[0]];
        return '<button type="button" class="ifs-set' + (CFG.set === s[0] ? ' on' : '') + (has ? '' : ' lk') + '" data-ifs="set" data-v="' + s[0] + '"' + (has ? '' : ' disabled title="코인샵 › 중계 세트에서 구입 후 고를 수 있어요"') + '>'
          + '<i class="ifs-sw" style="background:' + s[2] + ';border-color:' + s[6] + '"></i>' + esc(s[1]) + (has ? '' : ' 🔒') + '</button>';
      }).join('') + '</div>' + looks + '</div>'
      + goalLookRow(perPiece)
      + '</details><details class="ifs-perf"' + (HOST_EL.querySelector('.ifs-perf[open]') ? ' open' : '') + '><summary>성능 부담 · 지난 1분　<small>평균 μs/프레임 · 최대 ms · FPS 미제공</small></summary><div class="ifs-perf-data">' +
        (perfHtml || '측정값 확인 중') + '</div></details></div>';
    function pieceHtml(m) {
        var pc = CFG.pieces[m.id], isOpen = !!OPEN_MAP[m.id], hasMoved = !!MOVED[m.id];
        var resetSize = sizeButton(m.id);
        var plOpts = m.pl.map(function (k) { return [k, PL_LBL[k]]; });
        if (hasMoved) plOpts.push(['custom', '내가 옮긴 자리']);
        var curPl = hasMoved ? 'custom' : pc.place;
        var hint = ({ pp: '선수별 평점과 체력', recap: '결산 창에 최근 5경기', scorer: '득점한 선수와 경기 기록',
          cap: '경기 중 비서 한마디', subcard: '교체 시각과 선수', othergoal: pc.all ? '다른 경기 득점' : '경쟁 팀 득점과 순위 변화' })[m.id];
        return '<div class="ifs-card' + (pc.on ? '' : ' is-off') + '" data-sttxt="' + esc((m.t + ' ' + m.s + ' fm 안에 그리기').toLowerCase()) + '">'
          + '<div class="ifs-hd">'
          + '<input type="checkbox" data-ifs-pon="' + m.id + '" aria-label="' + esc(m.t) + ' 켜기/끄기"' + (pc.on ? ' checked' : '') + ' title="켜기/끄기">'
          + '<button type="button" class="ifs-meta" data-ifs="open" data-k="' + m.id + '" aria-expanded="' + isOpen + '">'
          + '<b><span>' + esc(m.t) + '</span><span class="ifs-arr" aria-hidden="true">' + (isOpen ? '▴' : '▾') + '</span></b>'
          + '<small>' + esc(hint || pieceSummary(m, pc)) + '</small></button></div>'
          + (isOpen ? '<div class="ifs-bd">'
            + '<div class="ifs-sample">' + miniPreview(m.id, perPiece[m.id] || pal, pc)
            + '<small>표시 예시 · ' + esc(pieceSummary(m, pc)) + '<br>' + esc(m.s) + '</small></div>'
            + (m.pl.length && CAN.place[m.id] ? '<div class="ifs-row"><span>자리</span><div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap">'
              + (m.pl.length > 1 || hasMoved ? segHtml('place', m.id, plOpts, curPl) : '<small style="color:var(--muted)">오른쪽 고정 (끌어서 이동)</small>')
              + '<button type="button" class="ghost sm" data-ifs="reset" data-k="' + m.id + '">↺ 처음 자리로</button>' + resetSize + '</div></div>'
              : MOVERS[m.id] ? '<div class="ifs-row"><span>자리</span><div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap"><small style="color:var(--muted,#9aa4b5)">FM 안에서 머리줄을 끌어 옮겨요</small>'
                + '<button type="button" class="ghost sm" data-ifs="reset" data-k="' + m.id + '">↺ 처음 자리로</button>' + resetSize + '</div></div>' : resetSize ? '<div class="ifs-row"><span>크기</span>' + resetSize + '</div>' : '')
            + (CAN.scale[m.id] ? '<div class="ifs-row"><span>크기</span>' + segHtml('pint', m.id + '.scale', [[90, '작게 90%'], [100, '보통'], [115, '크게 115%']], pc.scale) + '</div>' : '')
            + (CAN.alpha[m.id] ? '<div class="ifs-row"><span>바탕 진하기</span>' + segHtml('pint', m.id + '.alpha', [[1, '연하게'], [2, '보통'], [3, '진하게']], pc.alpha) + '</div>' : '')
            + pieceExtraHtml(m.id, pc)
            + '</div>' : '')
          + '</div>';
    }
    HOST_EL.innerHTML = html;
    var weight = HOST_EL.querySelector('.ifs-perf');
    if (weight) weight.addEventListener('toggle', function () {
      if (!this.isConnected || !HOST_EL.contains(this)) return;
      if (this.open && !perfTimer) startPerf(HOST_EL);
      else if (!this.open) stopPerf();
    });
    updateGate();
    if (oldFocus && oldFocus.matches('button, input')) {
      var selector = ['data-ifs', 'data-ifs-master', 'data-ifs-pon', 'data-k', 'data-v'].map(function (n) {
        return oldFocus.hasAttribute(n) ? '[' + n + '="' + CSS.escape(oldFocus.getAttribute(n)) + '"]' : '';
      }).join('');
      var next = selector && HOST_EL.querySelector(selector);
      if (next) {
        if (next.disabled) next = next.parentElement.querySelector('button:not(:disabled)');
        if (next) next.focus({ preventScroll: true });
      }
    }
    preview();
    if (OV_EL && OV_EL.__stRefresh) try { OV_EL.__stRefresh(); } catch (e) { }
  }

  // ppmix-v1: recomputes CFG.pieces.pp.cols in exact PP_UI_ORDER
  function commitPpOrder(onSet) {
    CFG.pieces.pp.cols = PP_UI_ORDER.filter(function (id) { return !!onSet[id]; });
    CFG.pieces.pp.cond = CFG.pieces.pp.cols.indexOf('cond') >= 0;
  }

  function onClick(e) {
    if (e.target && e.target.getAttribute && e.target.getAttribute('data-ifs-pon')) { e.stopPropagation(); return; }
    var b = e.target && e.target.closest ? e.target.closest('[data-ifs]') : null;
    if (!b || b.disabled) return;
    var act = b.getAttribute('data-ifs'), k = b.getAttribute('data-k') || '', v = b.getAttribute('data-v') || '';
    if (act === 'panel') {
      b.dispatchEvent(new CustomEvent('sv2-goto', { bubbles: true, detail: { selector: '[data-nsig]' } }));
      return;
    }
    if (act === 'open') selected = OPEN_MAP[k] ? '' : k;
    else if (act === 'board') selected = 'bar';
    else if (act === 'stat' || act === 'nkind') selected = act === 'stat' ? 'info' : 'notice';
    else if (act === 'ppcol' || act === 'ppmove') selected = 'pp';
    else if (act === 'web' || act === 'ui' || act === 'set' || k === 'goal.theirs') selected = '';
    else if (CFG.pieces[k.split('.')[0]]) selected = k.split('.')[0];
    if (act === 'open') { OPEN_MAP[k] = !OPEN_MAP[k]; render(); return; }
    if (act === 'enable') { CFG.on = true; render(); scheduleSave(); HOST_EL.querySelector('[data-ifs-master]').focus({ preventScroll:true }); return; }
    if (act === 'size') {
      var id = moverId(k);
      if (id) { pendingSizes.add(id); SIZES[id] = 1; render(); scheduleSave(); }
      return;
    }
    if (act === 'web') {
      CFG.webMode = v === 'infm' ? 'infm' : 'both';
      if (CFG.webMode === 'infm') CFG.ui.compare = false;
      render(); scheduleSave(); return;
    }
    if (act === 'ui') {
      CFG.ui[v] = v === 'quick' ? !quickOn() : CFG.ui[v] === false;
      if (v === 'compare' && CFG.ui.compare) CFG.webMode = 'both';
      render(); scheduleSave(); return;
    }
    if (!READ_OK && (act === 'set' || act === 'inherit')) { setStatus('연결 대기 · 장착 상태를 유지합니다.'); return; }
    if (act === 'goallook') {
      if (!READ_OK) { setStatus('연결 대기 · 스타일을 저장할 수 없어요. FM과 연결된 뒤 다시 골라 주세요.'); return; }   // Fable 17 S-1: no pressed look that never saves
      // Enter G explicitly. Saved opt-outs survive sync, repaint and repeated clicks.
      var nextLook = normGoalLook(v);
      styleOps.push(nextLook);
      changeStyle(CFG, nextLook);
      render(); scheduleSave();
      var current = HOST_EL.querySelector('[data-ifs="goallook"][aria-pressed="true"]');
      if (current) current.focus({ preventScroll: true });
      return;
    }
    if (act === 'set') { if (ownedOvSets()[v] && setPalette(v)[0] === v) wearLook('ovset', v); return; }
    if (act === 'inherit' && LOOK_SLOTS.some(function (s) { return s[0] === k; })) { wearLook(k, 'base'); return; }
    if (act === 'board') { CFG.board = v || 'fm'; if (v === 'fm') CFG.pieces.bar.on = false; else CFG.pieces.bar.on = true; render(); scheduleSave(); return; }
    if (act === 'place') {
      if (v === 'custom') return;
      CFG.pieces[k].place = v; if (k === 'scorer') CFG.pieces[k].place7 = v; delete MOVED[k]; delete SIZES[k]; render(); scheduleSave(k); return;
    }
    if (act === 'reset') { delete MOVED[k]; delete SIZES[k]; render(); scheduleSave(k); return; }
    if (act === 'stat') {
      var arr = CFG.pieces.info.stats, ix = arr.indexOf(v);
      if (ix >= 0) { if (arr.length > 1) arr.splice(ix, 1); } else arr.push(v);
      render(); scheduleSave(); return;
    }
    // ppmix-v1: toggle item while keeping its exact PP_UI_ORDER slot
    if (act === 'ppcol') {
      var onSet = {};
      CFG.pieces.pp.cols.forEach(function (cid) { onSet[cid] = 1; });
      if (onSet[v]) delete onSet[v];
      else onSet[v] = 1;
      commitPpOrder(onSet);
      render(); scheduleSave(); return;
    }
    // ppmix-v1: ▲ / ▼ move item up or down and persist order in pp.cols
    if (act === 'ppmove') {
      var idx = PP_UI_ORDER.indexOf(k), dir = +v, to = idx + dir;
      if (idx < 0 || to < 0 || to >= PP_UI_ORDER.length) return;
      var tmp = PP_UI_ORDER[idx];
      PP_UI_ORDER[idx] = PP_UI_ORDER[to];
      PP_UI_ORDER[to] = tmp;
      var curOn = {};
      CFG.pieces.pp.cols.forEach(function (cid) { curOn[cid] = 1; });
      commitPpOrder(curOn);
      render(); scheduleSave(); return;
    }
    if (act === 'nkind') {
      var ka = CFG.pieces.notice.kinds, kx = ka.indexOf(v);
      if (kx >= 0) { if (ka.length > 1) ka.splice(kx, 1); } else ka.push(v);
      render(); scheduleSave(); return;
    }
    var sp = k.split('.'), pc = CFG.pieces[sp[0]];
    if (!pc || !sp[1]) return;
    if (act === 'pint') pc[sp[1]] = +v;
    else if (act === 'pbool' && k === 'goal.theirs') setGoalTheirs(CFG.pieces, v === '1');
    else if (act === 'pbool') pc[sp[1]] = v === '1';
    else if (act === 'pstr') pc[sp[1]] = v;
    render(); scheduleSave();
  }

  // ppmix-v1: drag-and-drop reordering for .ifs-col rows
  function onDragStart(e) {
    var row = e.target && e.target.closest ? e.target.closest('[data-ppdrag]') : null;
    if (!row) return;
    PP_DRAG_KEY = row.getAttribute('data-ppdrag') || '';
    row.classList.add('is-drag');
    if (e.dataTransfer) {
      e.dataTransfer.effectAllowed = 'move';
      try { e.dataTransfer.setData('text/plain', PP_DRAG_KEY); } catch (err) { }
    }
  }
  function onDragOver(e) {
    if (!PP_DRAG_KEY) return;
    var row = e.target && e.target.closest ? e.target.closest('[data-ppdrag]') : null;
    if (!row) return;
    e.preventDefault();
    if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
  }
  function onDrop(e) {
    if (!PP_DRAG_KEY || !CFG) return;
    var row = e.target && e.target.closest ? e.target.closest('[data-ppdrag]') : null;
    var targetKey = row ? row.getAttribute('data-ppdrag') : '';
    var from = PP_UI_ORDER.indexOf(PP_DRAG_KEY), to = PP_UI_ORDER.indexOf(targetKey);
    PP_DRAG_KEY = '';
    if (from < 0 || to < 0 || from === to) return;
    e.preventDefault();
    var moved = PP_UI_ORDER.splice(from, 1)[0];
    PP_UI_ORDER.splice(to, 0, moved);
    selected = 'pp';
    var curOn = {};
    CFG.pieces.pp.cols.forEach(function (cid) { curOn[cid] = 1; });
    commitPpOrder(curOn);
    render(); scheduleSave();
  }
  function onDragEnd() {
    PP_DRAG_KEY = '';
    if (!HOST_EL) return;
    var el = HOST_EL.querySelector('.ifs-col.is-drag');
    if (el) el.classList.remove('is-drag');
  }

  function onChange(e) {
    var t = e.target; if (!t || !t.getAttribute) return;
    if (t.getAttribute('data-ifs-master')) { masterEdited = true; CFG.on = !!t.checked; render(); scheduleSave(); return; }
    if (t.getAttribute('data-ifs-setchat')) {
      if (!READ_OK) { t.checked = !!CFG.setchat; setStatus('연결을 기다리고 있어요. 연결되면 다시 저장해 주세요.'); return; }
      styleOps.push(!!t.checked);
      changeStyle(CFG, !!t.checked);
      scheduleSave();
      return;
    }
    var pid = t.getAttribute('data-ifs-pon');
    if (pid && CFG.pieces[pid]) { selected = pid; CFG.pieces[pid].on = !!t.checked; render(); scheduleSave(); }
  }

  function mount(el, ov) {
    if (!el) return;
    injectCss();
    if (HOST_EL !== el) selected = '';
    HOST_EL = el; OV_EL = ov;
    if (ov) ov.addEventListener('sv2-panel', syncGate);
    stopPerf();
    perfHtml = '';
    if (ov) ov.addEventListener('sv2-close', stopPerf);
    // Resolve ownership from this career (including shared wallets and bundle entitlements).
    // Never scan other saves for a matching receipt. The shop stays lazy until this fold opens.
    function ready() {
      var X = Y.shop && Y.shop.__x;
      if (HOST_EL !== el || !X || !X.ensure) return;
      X.ensure();
      if (CFG) wornChanged();
    }
    if (onlySet()) { }
    else if (!Y.shop && Y.loadMod) Y.loadMod('fanchat', ready);
    else if (Y.shop && Y.shop.__x && Y.shop.__x.ensure) Y.shop.__x.ensure();
    if (!el.__ifsBound) {
      el.__ifsBound = 1;
      el.addEventListener('click', onClick);
      el.addEventListener('change', onChange);
      el.addEventListener('dragstart', onDragStart);
      el.addEventListener('dragover', onDragOver);
      el.addEventListener('drop', onDrop);
      el.addEventListener('dragend', onDragEnd);
    }
    if (CFG && (SAVE_T || saving || pendingSizes.size || pendingPlaces.size)) { render(); return; }
    // save-diff-v1: always read the file again on open (a page kept from an earlier session held old values)
    el.innerHTML = '<p class="st-note">⏳ FM 안 오버레이 설정을 불러오는 중…</p>';
    fetch('/api/infm/config', { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        if (HOST_EL !== el) return;
        masterEdited = false;
        styleOps.length = 0;
        SIZES = j && j.sizes || {};
        MOVED = {};
        if (j && Array.isArray(j.moved)) j.moved.forEach(function (m) { MOVED[m] = 1; });
        READ_OK = !!j;
        original = j && (j.cfg || (typeof j.on === 'boolean' ? j : null));
        CFG = normCfg(original, j && j.txt);
        LAST_SAVED = JSON.stringify(CFG);
        try { if (j && window.YG && YG.matchSet) YG.matchSet.accept(CFG); } catch (e) { }
        render();
      })
      .catch(function () {
        if (HOST_EL !== el) return;
        if (onlySet()) { el.innerHTML = '<p class="st-note">설정을 읽지 못했어요. FM과 야고비 연결 후 다시 열어 주세요.</p>'; return; }
        READ_OK = false; original = null; masterEdited = false;
        CFG = normCfg(null, '');
        render();
        setStatus('ℹ 오프라인 미리보기 상태예요 (FM 실행 후 바꾸면 저장돼요)');
      });
  }

  Y.mods.infmset = { mount: mount, wornChanged: wornChanged, syncSet: syncSet };
})();
