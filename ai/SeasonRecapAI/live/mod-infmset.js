/* Yagobi — infm-infmset-v1: piece-by-piece in-FM overlay settings (lazy-loaded only when fold is opened).
   Saves <= 8 KB JSON via POST /api/infm/config -> BepInEx\config\yagobi-infm.json (applied within <= 3 s).
   Zero startup weight when folded/off; zero win probability anywhere. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  Y.mods = Y.mods || {};
  if (Y.mods.infmset) return;

  // Compatibility with callers mounting only the broadcast style selector.
  function onlySet() { return !!(HOST_EL && HOST_EL.hasAttribute && HOST_EL.hasAttribute('data-ifs-set-only')); }
  function syncSet(next) {
    if (!next || !CFG || styleOps.length || !HOST_EL || !HOST_EL.isConnected || saving || SAVE_T || LAST_SAVED !== JSON.stringify(CFG)) return;
    var same = CFG.goallook === normGoalLook(next.goallook) && CFG.setchat === (next.setchat === true) && CFG.clubcol === (next.clubcol === true);
    CFG.goallook = normGoalLook(next.goallook); CFG.setchat = next.setchat === true; CFG.clubcol = next.clubcol === true;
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
    ['manga', '만화 한 컷', '#ffffff', '#111111', '#111111', '#3d3d3d', '#e6202e', false],
    ['arcade', '오락실 대전', '#0b0b3a', '#5a55d6', '#ffffff', '#c9cbff', '#ffe24a', false],
    ['depart', '출발 안내판', '#15171a', '#3a3e45', '#ffffff', '#c3c8d0', '#ffc61a', false],
    ['najeon', '나전칠기', '#1d0a09', '#b8904a', '#f6ead2', '#d9c49a', '#7fe0d6', false],
    ['jersey', '유니폼', '#fff6e4', '#b08a4a', '#2c1015', '#5c4334', '#8d0b1f', false],
    ['alley', '네온 골목', '#15101c', '#ff5fab', '#f3ecff', '#d5c9e6', '#ffd95e', false],
    ['snack', '분식집 메뉴판', '#fbfaf4', '#1b1b1b', '#1b1b1b', '#4a4640', '#b1140d', false],
    ['bill', '영수증', '#f4f1e8', '#161616', '#161616', '#4a463d', '#161616', false],
    ['groovy', '70년대 포스터', '#fff1cf', '#4a1d0c', '#4a1d0c', '#6b3a20', '#a3350c', false],
    ['crst', '엠블럼', '#173fa6', '#3560cf', '#ffffff', '#d3deff', '#ffe08a', false],
    ['hanji', '먹과 한지', '#efe6d2', '#17130f', '#17130f', '#554b3e', '#a3201a', false],
    ['pure', '깔끔 화이트', '#ffffff', '#dcdce0', '#1d1d1f', '#5f5f65', '#0066cc', false],
    ['dlab', '데이터 분석실', '#1c0e2f', '#5a3a80', '#ffffff', '#d6c8ea', '#ff6fa8', false],
    ['metro', '노선도', '#ffffff', '#c4cad4', '#14161a', '#4b515a', '#1f4fd8', false],
    ['isle', '잉글랜드 중계', '#f5f1f8', '#d9cbe0', '#2a0a33', '#65506e', '#6a1fc0', false],
    ['nova', '유럽 대항전 중계', '#070c47', '#3546b4', '#ffffff', '#b4c0f5', '#7ff0ff', false],
    ['fcut', '축구 게임 카드', '#14181b', '#323b42', '#ffffff', '#b6c0c7', '#0fe06a', false],
    ['term', '데이터 터미널', '#0a0a0a', '#4a391b', '#f1e6d3', '#d9c7a4', '#ffa726', false],
    ['note', '감독 수첩', '#fffcf0', '#ddd3b8', '#23252b', '#5f5948', '#a3272b', false],
    ['docu', '구단 다큐', '#0d0c0f', '#322d35', '#f5f2ee', '#c6c0bb', '#ff8d84', false],
    ['tifo', '카드 섹션', '#15171d', '#3a3f4a', '#f6f4ee', '#c9ccd4', '#f2c230', false],
    ['tick', '입장권', '#f6f0e4', '#cfc5b0', '#1a1917', '#5b554c', '#a80e24', false],
    ['knit', '응원 머플러', '#fbf6ec', '#dccfb6', '#2a1a17', '#5c4d46', '#a80e24', false],
    ['pixel', '픽셀 타운', '#14253a', '#3a4d62', '#f3ead6', '#c6c0a9', '#ffc94d', false],
    ['medal', '결승 무대', '#0d1f17', '#3d493c', '#fff3cf', '#c8c0a0', '#e2b85a', false],
    ['debut', '개막전', '#fffaf0', '#dad8d4', '#16233f', '#5e636d', '#b93515', false],
    ['duel', '라이벌전', '#ffffff', '#dadadb', '#15161b', '#5f6169', '#a3142a', false],
    ['frost', '겨울 경기', '#ffffff', '#d8dcdf', '#0d2238', '#52667c', '#0a5fa8', false],
    ['terrace', '🧣 테라스', '#17101a', '#4c3f52', '#fbefe8', '#d9c6c9', '#f2b632', false],
    ['paper', '📰 1면 헤드라인', '#efe9dc', '#16130f', '#16130f', '#4e463c', '#b80d29', false],
    ['day', '⛅ 토요일 3시', '#f8fafc', '#cdd6e2', '#0f1b2d', '#4a5a72', '#b0122f', false],
    ['night', '🌙 심야 중계석', '#080e1a', '#35688e', '#e4f1fb', '#9db4c8', '#6fd0ff', false],
    ['chalk', '📋 작전판', '#14221b', '#5c7566', '#f3f6ef', '#c3cfbf', '#ffd86b', false],
    ['hall', '🏛 명예의 전당', '#14110f', '#8c7340', '#f3ead6', '#cbbd9c', '#d6b25e', false],
    ['led', '📟 전광판', '#060606', '#3a2a10', '#ffe8b0', '#ffcf73', '#ffb000', false]
  ];

  // comp-sets-v1: looks that only a match day puts on; known for the preview, never offered in the list above.
  var DAY_SETS = [
    ['seri', '이탈리아 리그', '#ffffff', '#d3deec', '#0a1a3c', '#53627f', '#1a4fd0', false],
    ['liga', '스페인 리그', '#ffffff', '#dedadb', '#0f0e1c', '#625e6b', '#cf2a23', false],
    ['bund', '독일 리그', '#ececee', '#c4c5c8', '#141414', '#58595c', '#bd0010', false],
    ['roar', '유로파', '#1a1a1b', '#444446', '#ffffff', '#c6c6c6', '#ff8a3c', false],
    ['road', '컨퍼런스', '#1a1d1b', '#424a45', '#ffffff', '#c2ccc6', '#2bea5e', false],
    ['facup', '잉글랜드 FA컵', '#f6f7f8', '#cfd7db', '#1a1416', '#5d5558', '#b00d27', false],
    ['lcup', '잉글랜드 리그컵', '#ffffff', '#d2ddd6', '#0a1a33', '#53675c', '#0b6b3a', false],
    ['copa', '스페인 국왕컵', '#ffffff', '#dcd6de', '#17163d', '#625c74', '#c4001f', false],
    ['pokal', '독일 포칼', '#f4faf6', '#c4d9ce', '#00251e', '#48655b', '#034c43', false],
    ['coppa', '이탈리아 컵', '#ffffff', '#d6dbe1', '#16233f', '#56627a', '#00713a', false],
    ['shield', '커뮤니티 실드', '#ffffff', '#d3dae7', '#0b1b45', '#546184', '#af4803', false],
    ['sce', '스페인 슈퍼컵', '#ffffff', '#ddd3ca', '#15110f', '#6a5f59', '#b00a1b', false],
    ['dsc', '독일 슈퍼컵', '#14110a', '#4a4029', '#f7efdc', '#cfc2a4', '#d8b56a', false],
    ['sci', '이탈리아 슈퍼컵', '#ffffff', '#ddd4ba', '#0a1a3c', '#5a5f71', '#7d6225', false]
  ];

  // Grouping is presentation only. Config and preview lookups still use the stable piece IDs.
  var PIECE_GROUPS = [
    { title: '경기 중', items: [
      { id: 'board', ic: '📺', t: '정보판 (가운데 위)', s: '순위 · 흐름 · 다른 경기 · 이야기 · 기록을 번갈아 보여줘요. 누르면 고정돼요.', defOn: true, pl: [] },
      { id: 'info', ic: '📊', t: '경기 기록 (오른쪽 위)', s: '두 팀의 xG · 점유율 · 슈팅 · 유효 슛을 보여줘요.', defOn: true, defPl: 'tr', pl: ['tr', 'tc', 'bl'] },
      { id: 'cap', ic: '💬', t: '비서 자막', s: '정보판을 끄면 가운데 위에 자막만 떠요. 채팅 안을 고르면 팬 채팅이 보일 때만 나와요.', defOn: false, pl: [] },
      { id: 'pp', ic: '📋', t: '선수 기록 판', s: '우리 팀 선수 포지션 · 평점 · 체력 표', defOn: false, defPl: 'tr', pl: ['tr'] },
    ] },
    { title: '골 · 큰 순간', goals: true, items: [
      { id: 'goal', ic: '⚽', t: '골 연출 (GOAL!)', s: '득점자 카드도 켜면 우리 골은 7초쯤 뒤 카드로 넘어가요.', defOn: false, defPl: 'tc', pl: ['tc', 'tr', 'bl'] },
      { id: 'scorer', ic: '🌟', t: '득점자 카드', s: '득점 시각과 선수 이름을 보여 주고, 사진과 시즌 기록이 있으면 함께 표시해요.', defOn: false, defPl: 'tl', pl: ['tl', 'tc', 'tr', 'bl'] },
      { id: 'subcard', ic: '🔄', t: '교체 카드', s: '들어온 선수와 나간 선수, 그 아래 시즌 평점과 체력을 8초간 보여 줘요.', defOn: false, pl: [] },
      { id: 'pktrack', ic: '🥅', t: '승부차기', s: '승부차기 점수와 성공 · 실패 (기본 꺼짐: FM 경기 화면에 이미 나와요)', defOn: false, pl: [] },
    ] },
    { title: '경기 전 · 알림 · 결산', fold: 'phase', items: [
      { id: 'mcard', ic: '🏟️', t: '경기 카드', s: '킥오프 전 상대 흐름 · 주의 인물 요약', defOn: false, defPl: 'tr', pl: ['tr', 'tc'] },
      { id: 'notice', ic: '🔔', t: '짧은 알림', s: '부상 · 이적 · 계약 · 기록, 교체 10분 뒤와 다른 구장 골 8초 알림', defOn: false, defPl: 'tr', pl: ['tr', 'tc', 'bl'] },
      { id: 'recap', ic: '📒', t: '결산 최근 경기', s: '결산 창에서 최근 5경기를 한 줄씩 봐요. 누르면 자세히 펼쳐져요.', defOn: false, defPl: '', pl: [] },
    ] },
  ];
  var PIECES = PIECE_GROUPS.reduce(function (all, group) { return all.concat(group.items); }, []);
  var pieceTitles = Object.create(null);
  PIECES.forEach(function (piece) { pieceTitles[piece.id] = piece.t; });
  // ui-opts-v1 (jacob 12-14 15:17 '이 모든건 개별적으로 오버레이 세팅에서 키고끄고'): shared options for every piece
  var UI_OPTS = [
    ['quick', '빠른 설정 패널', '경기 화면에서 빠른 설정을 누르면 표시 항목을 한 목록에서 바꿀 수 있어요.'],
    ['hover', '–/× 마우스 올릴 때만', '평소엔 숨기고, 조각 위에 마우스를 올리면 나와요'],
    ['thin', '얇은 머리줄 (더 크게)', '얇은 머리줄을 끌어 자리를 바꿔요'],
    ['fmmodal', 'FM 창 뜨면 비켜주기', 'FM 대화창 · 작전 지시 화면이 뜨면 잠깐 숨어요']
  ];

  var PL_LBL = { tl: '왼쪽 위', tc: '위 가운데', tr: '오른쪽 위', bl: '왼쪽 아래', bc: '아래 가운데' };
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

  var NOTICE_K = [['inj', '부상'], ['trf', '이적'], ['rec', '경기·기록'], ['con', '계약']];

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
      '.st-infmset .ifs-wrap .ifs-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:1px;overflow:hidden}',
      '.st-infmset .ifs-wrap .ifs-card{opacity:1;border:0;border-radius:0;background:var(--panel);box-shadow:0 0 0 1px var(--line);min-width:0}',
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
      '.st-infmset .ifs-goalpick{grid-column:1/-1;min-width:0;padding:13px 14px 15px;background:var(--panel)}',
      '.st-infmset .ifs-wrap .ifs-sample>small{flex:1;min-width:120px}.st-infmset .ifs-wrap .ifs-perf :is(tfoot,.is-heavy) :is(th,td){color:var(--acc-t,var(--acc))}'
    ].join('');
    document.head.appendChild(st);
  }

  // The coin shop is the sole owner of the wardrobe. Do not mirror it into
  // independent per-piece preferences: unwear/refund must immediately inherit.
  var LOOK_SLOTS = [
    ['cap', 'cap', 'cap'], ['ovpp', 'pp', 'pp'], ['ovtop', 'top', 'notice'], ['ovother', 'other', 'pktrack'],
    ['ovgoal', 'goal', 'goal'], ['ovfjc', 'scorer', 'scorer']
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
        if (m && (/^(bcast|sprint|folio|orbit|manga|arcade|depart|najeon|jersey|alley|snack|bill|groovy|crst|hanji|pure|dlab|metro|isle|nova|fcut|seri|liga|bund|roar|road|facup|lcup|copa|pokal|coppa|shield|sce|dsc|sci|term|duel|frost|medal|debut|note|pixel|knit|docu|tifo|tick)$/.test(m[2]) ||
          ((m[1] !== 'cap' || Y.single && Y.single('cap', m[2])) && X && X.item && m[2] !== 'base' && X.item(m[1], m[2])) ||
          (m[1] === 'ovgoal' && /^(flood|mosaic|net|sea|smoke|shutter|chant|wcup|kleague|news|arena|gift|variety|dragon|space|trophy|marquee|dancheong|wave|stained|origami|scratch|thunder|blossom|cake|glass|grass|block|pulse|brush|s\d\d)$/.test(m[2])) ||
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
      var title = cat === 'ovtop' ? '경기 카드 · 짧은 알림' : pieceTitles[slot[2]];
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
  var CAN = { place: { info: 1, goal: 1, scorer: 1, notice: 1, mcard: 1 }, scale: { pp: 1, scorer: 1 }, alpha: { pp: 1 } };
  var MOVERS = { board: 1, info: 1, pp: 1, goal: 1, scorer: 1, subcard: 1, pktrack: 1 };
  var NEW_PIECES = ['subcard', 'pktrack'];
  var TXT_OFF = false, SIZES = {};
  function moverId(id) {
    if (MOVERS[id]) return id;
    if (id === 'cap') return CFG.pieces.cap.where === 'chat' ? null : CFG.pieces.cap.where === 'solo' ? 'cap' : 'board';
    return {mcard:'push-tr',notice:'push-bl'}[id];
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
    var name = '표시 대기', why = '경기 상황과 항목별 조건에 따라 표시돼요.';
    if (panel === 'off') { name = '결산 창 꺼짐'; why = 'FM 안 그래픽도 함께 꺼집니다.'; }
    else if (!READ_OK) { name = '연결 대기'; why = '현재 설정을 확인할 수 없어 미리보기만 보여줍니다.'; }
    else if (TXT_OFF) { name = '설정 파일에서 꺼짐'; why = '설정이 켜져 있어도 FM 안에는 표시되지 않아요.'; }
    else if (!CFG.on) { name = '전체 꺼짐'; why = '항목별 선택은 그대로 남아요.'; }
    else if (panel !== 'on') { name = '결산 창 확인 대기'; why = '결산 창이 켜져 있어야 표시돼요.'; }
    else if (match && match.infm === true) {
      name = 'FM 안 표시 감지'; why = '실제 표시 항목은 경기 상황과 파일 설정에 따라 달라집니다.';
    }
    var enable = !CFG.on && !TXT_OFF && READ_OK;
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
    ['h', '방송 유리판', '#1a0a2a', '#4a2468', '#ffffff', '#cbb9dc', '#ff4a86'],
    ['a', '클럽 임팩트', '#101e33', '#3d526d', '#f6f9ff', '#bdcee3', '#ffce59'],
    ['c', '나이트 매치', '#1b1839', '#514879', '#fcfaff', '#d0cbef', '#cefa69'],
    ['e', '골 특보', '#f3ddbc', '#bea17c', '#271e18', '#614630', '#a22a1b']
  ];
  function normGoalLook(raw) {
    var id = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
    id = { d: 'c', g: 'c', f: 'a', b: 'e' }[id] || id;   // style-4-v1: the four that stay; twins move to the one they look like
    return /^[ace]$/.test(id) ? id : 'h';
  }
  function goalSwatch(id) {
    var art = id === 'h'
      ? '<defs><linearGradient id="ifsGl"><stop stop-color="#c8102e"/><stop offset=".75" stop-color="#0e1117"/></linearGradient></defs><rect width="52" height="30" rx="4" fill="#0e1117"/><path fill="url(#ifsGl)" d="M4 0h44a4 4 0 0 1 4 4v8H0V4a4 4 0 0 1 4-4z"/><path stroke="#f6b73c" stroke-width="1.5" d="M0 12.5h52"/><circle cx="9" cy="21" r="5" fill="#242a33" stroke="#f6b73c"/><path stroke="#f1f3f7" stroke-width="2" d="M5 6h18M18 19h16"/><path stroke="#c8ced8" stroke-width="1.5" d="M18 24h25"/>'
      : id === 'a'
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
    var custom = ['goal', 'scorer', 'pp', 'notice', 'pktrack'].some(function (key) { return perPiece[key][0] !== 'muk'; });
    var hint = '선수 기록 판, 골 연출, 득점자 카드, 승부차기와 짧은 알림에 함께 적용해요.';
    if (custom) hint += ' 따로 장착한 중계 세트와 조각이 우선해요.';
    return '<section class="ifs-goallook" data-sttxt="중계 스타일 골 연출 득점 그래픽 goal 띠 득점자 카드 선수 기록 판 방송 유리판 클럽 임팩트 나이트 매치 골 특보">'
      + '<div><b>중계 스타일</b><small>' + hint + '</small></div>'
      + '<div class="ifs-goaltypes" role="group" aria-label="중계 스타일">' + GOAL_LOOKS.map(function (look) {
        var id = look[0];
        return '<button type="button" data-ifs="goallook" data-v="' + id + '" aria-pressed="' + (CFG.goallook === id) + '">'
          + goalSwatch(id) + '<span><b>' + id.toUpperCase() + (id === 'h' ? ' (기본)' : '') + '</b><br>' + look[1] + '</span></button>';
      }).join('') + '</div></section>'
      + '<label class="ns-row st-tog" data-sttxt="채팅 중계 스타일 V1 V2" style="margin:0">'
      + '<span class="ns-ic" aria-hidden="true">💬</span><span><b>팬 채팅도 스타일 맞추기</b>'
      + '<small>끄면 채팅은 원래 모습으로 돌아가요.</small></span>'
      + '<input type="checkbox" data-ifs-setchat="1"' + (CFG.setchat ? ' checked' : '') + '><i class="ns-sw"></i></label>'
      + '<label class="ns-row st-tog" data-sttxt="정보판 비서 GOAL 알림 교체 구단색 맡은 팀 색 보라" style="margin:0">'
      + '<span class="ns-ic" aria-hidden="true">🎨</span><span><b>보라색 대신 맡은 팀 색으로</b>'
      + '<small>정보판, 비서, GOAL, 교체, 알림이 함께 바뀌어요. 코인샵 테마를 입힌 조각은 테마 색을 지켜요.</small></span>'
      + '<input type="checkbox" data-ifs-clubcol="1"' + (CFG.clubcol ? ' checked' : '') + '><i class="ns-sw"></i></label>';
  }

  // One preference covers both pieces without changing either piece's on/off state.
  var pickAsk = 0;
  function setGoalTheirs(pcs, show) {
    pcs.goal.theirs = pcs.scorer.theirs = show;
  }

  function defaultCfg() {
    var pcs = {};
    PIECES.forEach(function (p) {
      pcs[p.id] = { on: p.defOn, place: p.defPl || 'tc', scale: 100, alpha: 2 };
    });
    setGoalTheirs(pcs, true);
    pcs.goal.ours = true; pcs.goal.against = 'line';   // goal-foe-v1
    pcs.subcard.theirs = true;
    pcs.cap.where = 'board';
    pcs.board.gstrip = true; pcs.board.gsq = false;
    pcs.board.table = true; pcs.board.rot = 8;
    // ppmix-v1: default pp.cols matches mock order ('pos,card,ga,cond,rt'; body off by default, bench folded by default)
    pcs.pp.rows = 11; pcs.pp.sort = 'pos'; pcs.pp.cond = true; pcs.pp.bench = false; pcs.pp.cols = PP_DEF_COLS.slice();
    pcs.pp.tired = 70; pcs.pp.hurt = pcs.pp.cards = pcs.pp.team = true;   // pp-alert-v1 · pp-team-v1
    pcs.goal.hold = 7; pcs.goal.lang = 'ko';
    pcs.scorer.season = true;
    pcs.notice.kinds = ['inj', 'trf', 'rec', 'con'];
    var wSet = shopSet();
    return { v: 1, on: true, set: wSet || 'muk', goallook: 'h', setchat: false, clubcol: false, ui: { hover: true, thin: true, fmmodal: true, bottom: false }, pieces: pcs };
  }

  // infmset-txt-v1 (PC 2bac4658): with no json yet, start from the txt lab switch so a first save never turns FM drawing off
  function fromTxt(base, txt) {
    var w = String(txt || '').trim().split(/[\s,]+/), on = /^(1|on)$/i.test(w[0]), has = {};
    w.forEach(function (x) { has[x.toLowerCase()] = 1; });
    base.on = !/^(0|off)$/i.test(w[0]);
    if (!on) return base;
    PIECES.forEach(function (p) { base.pieces[p.id].on = p.defOn || !!has[p.id]; });
    // All piece words use the loop above. The add-ons have different defaults.
    setGoalTheirs(base.pieces, !has['-goaltheirs']);
    base.pieces.subcard.theirs = !has['-subtheirs'];
    // ppmix-v1: body is off by default unless txt explicitly asks for ppbody; -ppcard/-ppinj turns card off
    if (has.ppbody && !has['-ppbody'] && base.pieces.pp.cols.indexOf('body') < 0) base.pieces.pp.cols.push('body');
    if (has['-ppcard'] && has['-ppinj']) base.pieces.pp.cols = base.pieces.pp.cols.filter(function (c) { return c !== 'card'; });
    syncPpUiOrder(base.pieces.pp.cols);
    base.ui.hover = !has['-hoverbtn']; base.ui.thin = !has['-thinhead']; base.ui.fmmodal = !!has.fmmodal; base.ui.bottom = false;
    var st = w.filter(function (x) { return /^set=/i.test(x); })[0]; if (st && st.length > 4) base.set = st.slice(4);   // Fable small: keep the txt set=
    var plw = w.filter(function (x) { return /^(tc|tr|bl)$/i.test(x); })[0]; if (plw) base.pieces.info.place = plw.toLowerCase();   // and the txt place word (info window)
    return base;
  }
  function normCfg(raw, txt) {
    var base = defaultCfg();
    base.goallook = normGoalLook(raw && raw.goallook);
    base.setchat = !!raw && raw.setchat === true;
    base.clubcol = !!raw && raw.clubcol === true;
    base.gAuto = !!raw && ownsChat(raw);
    if (raw && raw.ui && typeof raw.ui.quick === 'boolean') base.ui.quick = raw.ui.quick;
    txtLooks = {};
    String(txt || '').toLowerCase().split(/[\s,]+/).forEach(function (word) {
      var m = /^part\.(scorer|pp|top|goal|cap|other)=(muk|bcast|sprint|folio|orbit|manga|arcade|depart|najeon|jersey|alley|snack|bill|groovy|crst|hanji|pure|dlab|metro|isle|nova|fcut|seri|liga|bund|roar|road|facup|lcup|copa|pokal|coppa|shield|sce|dsc|sci|term|duel|frost|medal|debut|note|pixel|knit|docu|tifo|tick)$/.exec(word);
      if (m) txtLooks[m[1]] = m[2];
    });
    TXT_OFF = /^\s*(?:0|off)(?:[\s,]|$)/i.test(txt || '');
    // Old profiles may have per-piece choices without a master switch.
    if (!raw || typeof raw !== 'object') raw = {};
    if (typeof raw.on !== 'boolean') base = fromTxt(base, txt);
    if (typeof raw.on === 'boolean') base.on = raw.on;
    if (typeof raw.set === 'string' && raw.set) base.set = raw.set;
    if (raw.ui && typeof raw.ui === 'object') UI_OPTS.forEach(function (o) { if (typeof raw.ui[o[0]] === 'boolean') base.ui[o[0]] = raw.ui[o[0]]; });
    // A 12-piece JSON may predate these controls. Keep the effective txt choices
    // until the user saves actual booleans. Opening the fold never writes a file.
    if (typeof raw.on === 'boolean' && /^\s*(?:1|on)(?:[\s,]|$)/i.test(txt || '')) {
      var old = fromTxt(defaultCfg(), txt);
      NEW_PIECES.forEach(function (id) { base.pieces[id] = old.pieces[id]; });
      setGoalTheirs(base.pieces, old.pieces.goal.theirs);
    }
    var rp = raw.pieces || {};
    var theirs = (rp.goal || {}).theirs;
    if (typeof theirs !== 'boolean') theirs = (rp.scorer || {}).theirs;
    if (typeof theirs === 'boolean') setGoalTheirs(base.pieces, theirs);
    PIECES.forEach(function (p) {
      var s = rp[p.id], d = base.pieces[p.id];
      if (p.id === 'board') {
        var old = rp.info || {};
        s = Object.assign({ gstrip: old.gstrip, gsq: old.gsq, table: old.table, rot: old.rot }, s);
      }
      if (!s || typeof s !== 'object') return;
      if (typeof s.on === 'boolean') d.on = s.on;
      if (p.id !== 'goal' && Number.isInteger(s.hold) && s.hold >= 3 && s.hold <= 40) d.hold = s.hold;   // ov-time-v1: the time set on the 👁 시간 page survives a save from this room
      if (p.pl.indexOf(s.place) >= 0 && p.id !== 'scorer') d.place = s.place;
      if (p.id === 'scorer' && p.pl.indexOf(s.place7) >= 0) d.place7 = d.place = s.place7;
      if (CAN.scale[p.id] && (s.scale === 90 || s.scale === 100 || s.scale === 115)) d.scale = s.scale;
      if (CAN.alpha[p.id] && (s.alpha === 1 || s.alpha === 2 || s.alpha === 3)) d.alpha = s.alpha;
      if (p.id === 'subcard' && typeof s.theirs === 'boolean') d.theirs = s.theirs;
      else if (p.id === 'board') {
        if (typeof s.gstrip === 'boolean') d.gstrip = s.gstrip;
        if (typeof s.gsq === 'boolean') d.gsq = s.gsq;
        if (typeof s.table === 'boolean') d.table = s.table;
        if (Number.isInteger(s.rot) && s.rot >= 4 && s.rot <= 30) d.rot = s.rot;   // ov-time-v1: any whole second (was 4 / 8 / 12 / 20 only)
      } else if (p.id === 'pp') {
        if (s.rows === 11 || s.rows === 16) d.rows = s.rows;
        if (s.sort === 'pos' || s.sort === 'rat') d.sort = s.sort;
        if (typeof s.cond === 'boolean') d.cond = s.cond;
        if (typeof s.bench === 'boolean') d.bench = s.bench; // pp-bench-set-v1
        if ([0, 60, 65, 70, 75].indexOf(s.tired) >= 0) d.tired = s.tired;
        ['hurt', 'cards', 'team'].forEach(function (k) { if (typeof s[k] === 'boolean') d[k] = s[k]; });
        // ppmix-v1: read ordered pp.cols (array or csv string)
        var parsedCols = normPpCols(s.cols, s.cond);
        if (parsedCols) d.cols = parsedCols;
        else if (s.cond === false) d.cols = d.cols.filter(function (x) { return x !== 'cond'; });
        d.cond = d.cols.indexOf('cond') >= 0;
      } else if (p.id === 'goal') {
        if (Number.isInteger(s.hold) && s.hold >= 3 && s.hold <= 20) d.hold = s.hold;   // ov-time-v1: any whole second the 👁 시간 page can set (was 5 / 7 / 10 only, which threw the user's time away on the next save here)
        if (s.lang === 'ko' || s.lang === 'en') d.lang = s.lang;   // scene-lang-v1
        if (typeof s.ours === 'boolean') d.ours = s.ours;
        if (typeof s.against === 'string' && /^[a-z0-9]{2,10}$/.test(s.against)) d.against = s.against;
      }
      else if (p.id === 'scorer' && typeof s.season === 'boolean') d.season = s.season;
      if (p.id === 'cap' && /^(board|chat|solo)$/.test(s.where)) d.where = s.where;
      if (p.id === 'cap' && (s.urgent === 'on' || s.urgent === 'off')) d.urgent = s.urgent;   // urgent-off-v1
      else if (p.id === 'notice' && Array.isArray(s.kinds)) d.kinds = s.kinds.filter(function (x) { return typeof x === 'string'; });
    });
    syncPpUiOrder(base.pieces.pp.cols);
    return base;
  }

  function setPalette(id) {
    for (var i = 0; i < SETS.length; i++) if (SETS[i][0] === id) return SETS[i];
    for (var j = 0; j < DAY_SETS.length; j++) if (DAY_SETS[j][0] === id) return DAY_SETS[j];
    return SETS[0];
  }

  var LAST_SAVED = '', pendingSizes = new Set(), pendingPlaces = new Set(), saving = false;
  function scheduleSave(resetId) {
    if (!READ_OK) { setStatus('연결 대기 · 저장하지 않았어요.'); return; }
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
          error.message === 'conflict' ? 'FM에서 설정이 바뀌었어요. 다시 선택해 주세요.' : '⚠ 저장 실패 · 연결을 확인해 주세요');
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
      case 'subcard':
        top = row('교체', '62′', 'inherit', ac);
        bottom = row('↓ 10', '↑ 17', dm, ac);
        break;
      case 'pktrack':
        top = row('승부차기', '3–2', 'inherit', ac);
        bottom = row('●●●', '●×●', ac, dm);
        break;
      default: return '';
    }
    return '<div class="ifs-pv" ' + st + '>' + top + bottom + '</div>';
  }

  function miniPreview(pid, pal, pcfg) {
    if (pal[0] === 'muk' && /^(goal|scorer|pp|pktrack|mcard|notice)$/.test(pid))
      pal = GOAL_LOOKS.find(function (look) { return look[0] === CFG.goallook; }) || pal;
    var bg = pal[2], bd = pal[3], tx = pal[4], dm = pal[5], ac = pal[6];
    var op = pcfg.alpha === 1 ? '0.78' : pcfg.alpha === 3 ? '1' : '0.91';
    if (/^([a-h]|muk|bcast|sprint|folio|orbit|manga|arcade|depart|najeon|jersey|alley|snack|bill|groovy|crst|hanji|pure|dlab|metro|isle|nova|fcut|seri|liga|bund|roar|road|facup|lcup|copa|pokal|coppa|shield|sce|dsc|sci|term|duel|frost|medal|debut|note|pixel|knit|docu|tifo|tick)$/.test(pal[0]) && /^(scorer|pp|board|info|goal|cap)$/.test(pid)) op = '1';
    var st = 'style="background:' + bg + ';border-color:' + bd + ';border-left-color:' + ac + ';color:' + tx + ';opacity:' + op + '"';
    if (NEW_PIECES.indexOf(pid) >= 0) return smallPreview(pid, st, ac, dm, pcfg);
    if (pid === 'board') return '<div class="ifs-pv" ' + st + '><div class="ifs-pv-r"><span style="color:' + ac + '">61′</span><span>경기 흐름</span></div><div style="font-size:11.5px">최근 슈팅 3–1</div></div>';
    if (pid === 'info') return '<div class="ifs-pv" ' + st + '><div class="ifs-pv-r"><span style="background:' + ac + ';color:' + bg + ';padding:0 3px;border-radius:2px">61′</span><span>56–44%</span></div>'
      + '<div class="ifs-pv-b" style="background:linear-gradient(to right,' + previewTheme.home + ' 56%,' + previewTheme.away + ' 56%)"></div></div>';
    if (pid === 'pp') return '<div class="ifs-pv" ' + st + '><div class="ifs-pv-r"><span>ST 김민준</span><span style="color:' + ac + '">8.1</span></div><div class="ifs-pv-r" style="color:' + dm + '"><span>MC 박지훈</span><span>7.4</span></div></div>';
    if (pid === 'goal') return '<div class="ifs-pv" ' + st + '><div class="ifs-pv-r"><span style="color:' + ac + '">GOAL</span><span>2-1</span></div><div style="color:' + dm + ';font-size:11.5px">68\' 김민준</div></div>';
    if (pid === 'scorer') return '<div class="ifs-pv" ' + st + '><div class="ifs-pv-r"><span>#9 김민준</span><span style="color:' + ac + '">8.4</span></div><div style="color:' + dm + ';font-size:11.5px">시즌 14골 5도움</div></div>';
    if (pid === 'cap') return '<div class="ifs-pv" ' + st + '><div class="ifs-pv-r"><span style="color:' + ac + '">비서</span><span>한마디</span></div><div style="color:' + tx + ';font-size:11.5px">체력 확인하세요</div></div>';
    return '<div class="ifs-pv" ' + st + '><div class="ifs-pv-r"><span>' + esc(pid.toUpperCase()) + '</span><span style="color:' + ac + '">' + pcfg.scale + '%</span></div><div class="ifs-pv-b" style="background:' + dm + ';width:52%"></div></div>';
  }

  function pieceSummary(meta, pcfg) {
    if (!pcfg.on) return '선택 안 함';
    var parts = [];
    if (meta.pl.length && CAN.place[meta.id]) parts.push(MOVED[meta.id] ? '내가 옮긴 자리' : (PL_LBL[pcfg.place] || pcfg.place));
    if (CAN.scale[meta.id]) parts.push(pcfg.scale + '%');
    if (CAN.alpha[meta.id]) parts.push(pcfg.alpha === 1 ? '연하게' : pcfg.alpha === 3 ? '진하게' : '보통');
    if (meta.id === 'board') parts.push(pcfg.gsq ? '큰 순간만' : pcfg.rot + '초마다');
    else if (meta.id === 'pp') parts.push((pcfg.sort === 'rat' ? '평점순' : '포지션순') + ' · 항목 ' + pcfg.cols.length);
    else if (meta.id === 'goal') parts.push((pcfg.hold >= 10 ? '길게 보이기' : '보통 시간') + (pcfg.lang === 'en' ? ' · English' : ''));
    else if (meta.id === 'cap') parts.push(pcfg.where === 'chat' ? '채팅 안' : pcfg.where === 'solo' ? '따로' : CFG.pieces.board.on ? '정보판 아래' : '가운데 위에 자막만');
    else if (meta.id === 'subcard') parts.push(pcfg.theirs ? '양 팀 교체' : '우리 팀만');
    else if (meta.id === 'pktrack') parts.push('킥별 성공 · 실패');
    if (MOVERS[meta.id] && !CAN.place[meta.id] && MOVED[meta.id]) parts.push('옮긴 자리');
    return ['선택됨'].concat(parts).join(' · ');
  }

  // Same local switches as 경기 화면 설정 > 정보판과 비서.
  var boardCards = { pair:'서로의 도움', xps:'슛 한 번당 기대 득점', last10:'최근 10분 패스와 슛' };
  function pieceExtraHtml(id, pcfg) {
    if (id === 'subcard') {
      return '<div class="ifs-row"><span>상대 교체도 보기</span>'
        + segHtml('pbool', 'subcard.theirs', [['1', '켜기'], ['0', '끄기']], pcfg.theirs ? '1' : '0') + '</div>';
    }
    if (id === 'board') {
      return '<div class="ifs-row"><span>골 · 퇴장 띠 (6초)</span>' + segHtml('pbool', 'board.gstrip', [['1', '켜기'], ['0', '끄기']], pcfg.gstrip ? '1' : '0') + '</div>'
        + '<div class="ifs-row"><span>큰 순간만 보기</span>' + segHtml('pbool', 'board.gsq', [['1', '켜기'], ['0', '끄기']], pcfg.gsq ? '1' : '0') + '</div>'
        + '<div class="ifs-row"><span>실시간 순위표 페이지</span>' + segHtml('pbool', 'board.table', [['1', '켜기'], ['0', '끄기']], pcfg.table ? '1' : '0') + '</div>'
        + Object.keys(boardCards).map(function (k) {
          var on = true; try { on = localStorage.getItem('yagobi.board.card.' + k) !== 'off'; } catch (_) {}
          return '<div class="ifs-row"><span>' + boardCards[k] + '</span>' + segHtml('boardcard', k, [['1', '켜기'], ['0', '끄기']], on ? '1' : '0') + '</div>';
        }).join('')
        + '<div class="ifs-row"><span>페이지 넘김 시간</span>' + segHtml('pint', 'board.rot', [[4, '4초'], [8, '8초'], [12, '12초'], [20, '20초']], pcfg.rot) + '</div>';
    }
    if (id === 'pp') {
      // ppmix-v1: item toggle + ▲▼ / drag-and-drop ordering saved directly in pp.cols order
      var onMap = {};
      pcfg.cols.forEach(function (k) { onMap[k] = 1; });
      return '<div class="ifs-row"><span>정렬 기준</span>' + segHtml('pstr', 'pp.sort', [['pos', '포지션순'], ['rat', '평점순']], pcfg.sort) + '</div>'
        + '<div class="ifs-row"><span>후보 칸 처음 모습</span>' + segHtml('pbool', 'pp.bench', [['0', '접기'], ['1', '펼치기']], pcfg.bench === true ? '1' : '0') + '</div>'
        + '<div class="ifs-row"><span>팀 기록 한 줄 <small style="color:var(--muted,#9aa4b5)">점유율 · 슈팅 · 유효 · xG</small></span>' + segHtml('pbool', 'pp.team', [['1', '켜기'], ['0', '끄기']], pcfg.team ? '1' : '0') + '</div>'
        + '<div class="ifs-row"><span>지친 선수 표시 <small style="color:var(--muted,#9aa4b5)">이 체력보다 낮으면 빨간색</small></span>' + segHtml('pint', 'pp.tired', [[0, '끔'], [60, '60%'], [65, '65%'], [70, '70%'], [75, '75%']], pcfg.tired) + '</div>'
        + '<div class="ifs-row"><span>접은 판에 다친 선수</span>' + segHtml('pbool', 'pp.hurt', [['1', '켜기'], ['0', '끄기']], pcfg.hurt ? '1' : '0') + '</div>'
        + '<div class="ifs-row"><span>접은 판에 카드 받은 선수</span>' + segHtml('pbool', 'pp.cards', [['1', '켜기'], ['0', '끄기']], pcfg.cards ? '1' : '0') + '</div>'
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
    if (id === 'goal') return '<div class="ifs-row"><span>보이는 시간</span>' + segHtml('pint', 'goal.hold', [[7, '보통 (기본)'], [10, '3초 더 길게']], pcfg.hold >= 10 ? 10 : 7) + '</div>'
      + '<div class="ifs-row" data-sttxt="장면 글자 영어 한국어 English goal 골 승리 우승 승격 MOM 선방"><span>장면 글자 <small style="color:var(--muted,#9aa4b5)">골·승리·우승·MOM·선방 장면의 글자</small></span>'
      + segHtml('pstr', 'goal.lang', [['ko', '한국어'], ['en', 'English']], pcfg.lang) + '</div>';
    if (id === 'scorer') return '<div class="ifs-row"><span>시즌 골 · 도움 칸</span>' + segHtml('pbool', 'scorer.season', [['1', '켜기'], ['0', '끄기']], pcfg.season ? '1' : '0') + '</div>';
    if (id === 'cap') return '<div class="ifs-row"><span>비서 자리</span>' + segHtml('pstr', 'cap.where', [['board', '정보판 아래'], ['chat', '채팅 안'], ['solo', '따로']], pcfg.where) + '</div><small>긴급 안내가 있으면 빨간색으로 먼저 보여줘요.</small>';
    if (id === 'notice') {
      return '<div class="ifs-row"><span>알림 종류</span><div class="ifs-cks">'
        + NOTICE_K.map(function (nk) { var on = pcfg.kinds.indexOf(nk[0]) >= 0; return '<button type="button" class="ifs-ck' + (on ? ' on' : '') + '" data-ifs="nkind" data-v="' + nk[0] + '">' + (on ? '✓ ' : '') + esc(nk[1]) + '</button>'; }).join('')
        + '</div></div>';
    }
    return '';
  }

  var selected = '', waiting = false, previewTheme;
  function preview() {
    if (!HOST_EL || HOST_EL.isConnected === false || !CFG || onlySet() || HOST_EL.closest('details:not([open])')) return;
    try {
      if (window.YgInfmPrev) return window.YgInfmPrev.draw(HOST_EL, CFG, MOVED, setPalette(CFG.set), selected, previewSizes(), TXT_OFF, previewTheme);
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
  var perfNames = {push:'알림·자막',move:'이동·크기',fmbottom:'FM 아래 카드 줄',flow:'흐름 카드'};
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
      var none = { goal: ['muk'], scorer: ['muk'], pp: ['muk'], notice: ['muk'], pktrack: ['muk'] };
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
      // goal-foe-v1: our goals and goals against, each with its own scene (was one 상대 골도 보이기 switch)
      var shared = '', pick = Y.mods.goalpick;
      if (group.goals) {
        if (pick) shared = '<div class="ifs-goalpick">' + pick.html(CFG, { locked: !READ_OK }) + '</div>';
        else if (!pickAsk && Y.loadMod) { pickAsk = 1; Y.loadMod('goalpick', wornChanged); }
        if (pick && pickAsk < 2) { pickAsk = 2; pick.ready(wornChanged); }
      }
      var list = '<div class="ifs-list">' + shared + items.map(pieceHtml).join('') + '</div>';
      if (group.fold) return fold(group.fold, group.title, count) + list + '</details>';
      return '<section><div class="ifs-labhd"><b>' + group.title + '</b><small>' + count + '</small></div>' + list + '</section>';
    }
    function uiRow(o) {
      var on = o[0] === 'quick' ? quickOn() : CFG.ui[o[0]] !== false;
      return '<div class="ifs-pref' + (o[0] === 'quick' ? ' ifs-section' : '') + '"><div><b>' + esc(o[1]) + '</b><small>' + esc(o[2]) +
        '</small></div><button type="button" class="ifs-ck' + (on ? ' on' : '') + '" data-ifs="ui" data-v="' + o[0] +
        '" aria-label="' + esc(o[1]) + '" aria-pressed="' + on + '">' + (on ? '켬' : '끔') + '</button></div>';
    }
    perPiece.board = perPiece.info = pal;
    var match = Y.state && Y.state.data && Y.state.data.liveMatch && Y.state.data.liveMatch.match || {};
    previewTheme = { cap: perPiece.cap,
      home: /^#[a-f0-9]{6}$/i.test(match.hcol) ? match.hcol : '#d72443',
      away: /^#[a-f0-9]{6}$/i.test(match.acol) ? match.acol : '#1959B8' };
    perPiece.mcard = perPiece.notice;
    var html = '<div class="ifs-wrap"><div class="ifs-state" role="status"></div>'
      + '<div class="ifs-top">'
      + '<label class="ns-row st-tog" style="margin:0"><span class="ns-ic" aria-hidden="true"></span><span><b>FM 안에 표시</b><small>FM 화면에 직접 표시해요. 꺼도 항목별 선택은 남아요.</small></span><input type="checkbox" data-ifs-master="1"' + (CFG.on ? ' checked' : '') + '><i class="ns-sw"></i></label>'
      + '</div>'
      + '<div class="ifs-st"><b>표시할 항목　' + chosen + ' / ' + PIECES.length + ' 선택</b><span class="ifs-msg" role="status">' + esc(oldStatus ? oldStatus.textContent : '설정 확인') + '</span></div>'
      + PIECE_GROUPS.map(groupHtml).join('')
      + UI_OPTS.filter(function (o) { return o[0] === 'quick'; }).map(uiRow).join('')
      + fold('common', '고급 설정', '창 동작 · 적용 조건')
      + UI_OPTS.filter(function (o) { return o[0] !== 'quick'; }).map(uiRow).join('')
      + '<div class="ifs-pref"><small>설정 파일(yagobi-infm.txt)에서 전체 표시를 끄면 이 화면의 선택과 관계없이 숨겨져요.</small></div></details>'
      + fold('looks', '중계 스타일 · 세트와 개별 장착', esc(CFG.goallook.toUpperCase() + ' · ' + pal[1]))
      + '<div class="st-opt ifs-wardrobe" style="padding:8px 10px"><span class="st-ol"><b>FM 안 세트 · ' + esc(pal[1]) + '</b><small>정보판과 경기 기록은 중계 세트 색을 따라요. 코인샵에서 따로 장착한 조각은 세트를 바꿔도 유지돼요.</small></span>'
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
          cap: pieceSummary(m, pc), subcard: '교체 시각과 선수' })[m.id];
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
              : MOVERS[m.id] || (m.id === 'cap' && moverId(m.id)) ? '<div class="ifs-row"><span>자리</span><div style="display:flex;gap:5px;align-items:center;flex-wrap:wrap"><small style="color:var(--muted,#9aa4b5)">' + (m.id === 'cap' && pc.where === 'board' ? '정보판과 자리를 공유해요' : 'FM 안에서 끌어 옮겨요') + '</small>'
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
      var selector = ['data-ifs', 'data-ifs-master', 'data-ifs-pon', 'data-k', 'data-v', 'data-gpk', 'data-gpkplay'].map(function (n) {
        return oldFocus.hasAttribute(n) ? '[' + n + '="' + CSS.escape(oldFocus.getAttribute(n)) + '"]' : '';
      }).join('');
      var next = selector && HOST_EL.querySelector(selector);
      if (next) {
        if (next.disabled) next = next.parentElement.querySelector('button:not(:disabled)');
        if (next) next.focus({ preventScroll: true });
      }
    }
    if (Y.mods.goalpick) Y.mods.goalpick.paint(HOST_EL, CFG);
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
    var got = Y.mods.goalpick && Y.mods.goalpick.press(e.target, CFG);
    if (got) {
      if (got.shop) { Y.mods.goalpick.openShop(); return; }
      if (got.goal) {
        if (!READ_OK) { setStatus('연결 대기 · 저장하지 않았어요.'); return; }
        selected = 'goal';
        Object.assign(CFG.pieces.goal, got.goal); setGoalTheirs(CFG.pieces, got.goal.theirs);
        if (got.wear) wearLook('ovgoal', got.wear.split('.')[1]);
        scheduleSave();
      }
      render(); return;
    }
    var b = e.target && e.target.closest ? e.target.closest('[data-ifs]') : null;
    if (!b || b.disabled) return;
    var act = b.getAttribute('data-ifs'), k = b.getAttribute('data-k') || '', v = b.getAttribute('data-v') || '';
    if (act === 'boardcard' && Object.prototype.hasOwnProperty.call(boardCards, k)) {
      var cardKey = 'yagobi.board.card.' + k;
      try { if (v === '0') localStorage.setItem(cardKey, 'off'); else localStorage.removeItem(cardKey); } catch (_) {}
      selected = 'board'; render(); return;
    }
    if (act === 'panel') {
      b.dispatchEvent(new CustomEvent('sv2-goto', { bubbles: true, detail: { selector: '[data-nsig]' } }));
      return;
    }
    if (act === 'open') selected = OPEN_MAP[k] ? '' : k;
    else if (act === 'nkind') selected = 'notice';
    else if (act === 'ppcol' || act === 'ppmove') selected = 'pp';
    else if (act === 'ui' || act === 'set') selected = '';
    else if (CFG.pieces[k.split('.')[0]]) selected = k.split('.')[0];
    if (act === 'open') { OPEN_MAP[k] = !OPEN_MAP[k]; render(); return; }
    if (act === 'enable') { CFG.on = true; render(); scheduleSave(); HOST_EL.querySelector('[data-ifs-master]').focus({ preventScroll:true }); return; }
    if (act === 'size') {
      var id = moverId(k);
      if (id) { pendingSizes.add(id); SIZES[id] = 1; render(); scheduleSave(); }
      return;
    }
    if (act === 'ui') {
      CFG.ui[v] = v === 'quick' ? !quickOn() : CFG.ui[v] === false;
      render(); scheduleSave(); return;
    }
    if (!READ_OK && (act === 'set' || act === 'inherit')) { setStatus('연결 대기 · 장착 상태를 유지해요.'); return; }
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
    if (act === 'place') {
      if (v === 'custom') return;
      CFG.pieces[k].place = v; if (k === 'scorer') CFG.pieces[k].place7 = v; delete MOVED[k]; delete SIZES[k]; render(); scheduleSave(k); return;
    }
    if (act === 'reset') { if (k === 'cap') k = moverId(k);
      if (!k) return;
      delete MOVED[k]; delete SIZES[k]; render(); scheduleSave(k); return; }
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
    else if (act === 'pbool') pc[sp[1]] = v === '1';
    else if (act === 'pstr' && (k !== 'cap.where' || /^(board|chat|solo)$/.test(v))) pc[sp[1]] = v;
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
    if (t.getAttribute('data-ifs-master')) { CFG.on = !!t.checked; render(); scheduleSave(); return; }
    if (t.getAttribute('data-ifs-clubcol')) {
      if (!READ_OK) { t.checked = !!CFG.clubcol; setStatus('연결 대기 · 저장하지 않았어요.'); return; }
      CFG.clubcol = !!t.checked; scheduleSave(); return;
    }
    if (t.getAttribute('data-ifs-setchat')) {
      if (!READ_OK) { t.checked = !!CFG.setchat; setStatus('연결 대기 · 저장하지 않았어요.'); return; }
      styleOps.push(!!t.checked);
      changeStyle(CFG, !!t.checked);
      scheduleSave();
      return;
    }
    var pid = t.getAttribute('data-ifs-pon');
    if (pid && CFG.pieces[pid]) { selected = pid; CFG.pieces[pid].on = !!t.checked; render(); scheduleSave(); }
  }

  function mount(el, ov) {
    if (!el || el.isConnected === false || el.closest('details:not([open])')) return;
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
        READ_OK = false; original = null;
        CFG = normCfg(null, '');
        render();
        setStatus('ℹ 오프라인 미리보기 상태예요 (FM 실행 후 바꾸면 저장돼요)');
      });
  }

  // The coin shop saved a goal scene while this page stood open behind it.
  function takeGoal(g) {
    if (!CFG || !LAST_SAVED || !g) return;
    var was = JSON.parse(LAST_SAVED);
    [CFG, was].forEach(function (c) { ['on', 'ours', 'theirs', 'against'].forEach(function (k) { if (g[k] != null) c.pieces.goal[k] = g[k]; }); setGoalTheirs(c.pieces, c.pieces.goal.theirs); });
    LAST_SAVED = JSON.stringify(was); wornChanged();
  }

  Y.mods.infmset = { mount: mount, takeGoal: takeGoal, wornChanged: wornChanged, syncSet: syncSet };
})();
