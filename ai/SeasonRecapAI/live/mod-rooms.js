/* 야고비 6 방 메뉴 · 기존 화면/탭을 재사용. 1~7 방, [ ] 탭. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || window.__yRooms) return; window.__yRooms = true;
  var S = Y.state;
  // [탭 키(navGo), 이름, (선택) 이 탭이 켜진 상태인지 판별]
  // rooms-map-v1 · one screen = one name in one place. '기록' belongs to 기록실; 분석실 says '지표'. Old keys: norm().
  var ROOMS = [
    { k: 'today', n: '홈', key: '1', tabs: [['now', '오늘'], ['office', '감독실']] },
    { k: 'match', n: '매치센터', key: '2', tabs: [['game', '경기 중'], ['matches', '일정 · 결과'], ['comps', '참가 대회'], ['analysis', '경기 분석'], ['rival', '라이벌']] },   // comp-hub-v1
    // 묶음 탭의 4번째 칸은 #v6sub 목록. 이전 desk 링크는 navGo에서 변환.
    { k: 'squad', n: '선수단', key: '3', tabs: [['squad@now', '한눈에'], ['squad@list', '선수', 0, [['squad@list', '목록'], ['squad@xi', '베스트 11 · 순위'], ['squad@mins', '출전 시간'], ['squad@grow', '성장 기록'], ['scout@cmp', '선수 비교']]], ['tactic', '전술'], ['desk@check', '뎁스 · 계약', 0, [['desk@check', '뎁스 · 나이'], ['desk@alert', '계약 · 주급']]], ['training', '훈련'], ['youth', '아카데미']] },
    { k: 'data', n: '분석실', key: '4', tabs: [['insights', '한눈에'], ['stats', '선수 지표', 0, [['stats', '우리 팀'], ['leaders', '리그 TOP'], ['duo', '함께 뛰면']]], ['records', '팀 지표', 0, [['records', '시즌 기록'], ['trend', '시즌 흐름']]], ['lab', '데이터 랩'], ['predict', '시즌 전망']] },
    { k: 'buy', n: '이적시장', key: '5', tabs: [['market', '한눈에'], ['scout', '스카우팅'], ['nsp', '보강 계획'], ['desk@ledger', '이적 장부']] },
    { k: 'rec', n: '기록실', key: '6', tabs: [
      ['lobby', '한눈에'],
      ['@report', '시즌 결산'],
      ['trophy@eleven', '구단 역사', 0, [['trophy@eleven', '열한 자리'], ['trophy@year', '시즌별 기록'], ['trophy@room', '트로피룸'], ['trophy@league', '리그 연감'], ['trophy@reclin', '기록 계보'], ['trophy@kits', '유니폼 · 매치볼'], ['trophy@wiki', '구단 위키']]],
      ['trophy@legend', '역대 선수', 0, [['trophy@legend', '레전드관'], ['trophy@prime', '선수의 전성기'], ['club@shirts', '등번호 계보']]],
      ['mcard', '감독 커리어', 0, [['mcard', '감독 커리어'], ['diary', '다이어리'], ['trophy@stamps', '원정 도장판']]]
    ] },
    { k: 'play', n: '클럽하우스', key: '7', low: 1, tabs: [['story', '신문'], ['club', '기자회견 · 팬', 0, [['club', '기자회견'], ['fans', '팬 광장']]], ['cards', '카드', 0, [['cards', '카드 앨범'], ['deck', '시즌 덱']]], ['ach', '업적', 0, [['ach', '업적'], ['bingo', '시즌 빙고']]], ['shop', '상점']] }
  ];
  // Saved pins, last tabs and links written before the map keep opening the same screen.
  // tabs-49-v1: two tabs with one subject are one page now; navGo opens the page an old key points at.
  var NORM = { trophy: 'trophy@room', 'trophy@book': 'mcard', 'trophy@chron': 'mcard', 'trophy@lives': 'mcard', 'trophy@stat2': 'trophy@legend', stand: 'story', recap: '@report', 'desk@value': 'desk@alert', xfer: 'scout', 'trophy@cmp': 'trophy@year', 'trophy@gone': 'trophy@legend', 'trophy@wall': 'ach', pledge: 'ach', track: 'ach', yach: 'ach', desk: 'desk@check', squad: 'squad@now', report: '@report' };
  function norm(key) { return NORM[key] || key; }
  ['insights','leaders','analysis','trend','duo'].forEach(function (id) {
    var base=$('view-matches');
    if (base && !$('view-'+id)) {
      var el=document.createElement('section'); el.className='view'; el.id='view-'+id;
      base.parentNode.insertBefore(el,base.nextSibling);
    }
  });
  function mem(t) { return t[3] || [t]; }
  function flat(r) { return r.tabs.flatMap(mem); }
  function grp(r, key) { if (r && r.k === 'buy' && key === 'scout@cmp') key = 'scout'; return r ? r.tabs.find(t => mem(t).some(m => m[0] === key)) : null; }
  function gShow(t, key) { return mem(t).some(m => has(m[0]) && (!hidden(m[0]) || m[0] === key)); }
  function gGo(t) {
    const ms = mem(t).filter(m => has(m[0]) && !hidden(m[0])), last = LAST['g:' + t[0]];
    return last && ms.some(m => m[0] === last) ? last : (ms[0] || t)[0];
  }
  var IC = {
    today: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/><circle cx="12" cy="14.5" r="2.2" fill="currentColor" stroke="none"/>',
    match: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M12 5v14"/><circle cx="12" cy="12" r="2.8"/><path d="M2.5 9.5h2.5v5H2.5M21.5 9.5H19v5h2.5"/>',
    squad: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19.5c.6-3.4 3-5.3 6-5.3s5.4 1.9 6 5.3"/><circle cx="17" cy="9.5" r="2.4"/><path d="M16.2 14.3c2.6-.2 4.4 1.5 4.9 4.4"/>',
    buy: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5M10.5 7.8v5.4M7.8 10.5h5.4"/>',
    data: '<path d="M3 3v18h18M7 16l4-7 4 3 6-8"/><circle cx="11" cy="9" r="1.8"/>',
    rec: '<path d="M4 20V10M10 20V5M16 20v-7M22 20H2"/><path d="M4 7.5l6-3.5 6 6 5-4" stroke-dasharray="0"/>',
    play: '<path d="M12 3.5l2.2 4.8 5.2.5-3.9 3.5 1.1 5.1L12 14.8l-4.6 2.6 1.1-5.1-3.9-3.5 5.2-.5z"/><path d="M19 3v3M17.5 4.5h3"/>'
  };
  function icon(k) { return '<svg class="v6ic" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IC[k] || '') + '</svg>'; }
  // 경기 중 접기 설정은 경기 종료 시 해제.
  var LF = { k: '', v: null };
  function liveKey() { try { var m = S.data?.liveMatch?.match; return m && m.live && !m.done ? (m.home || '') + '|' + (m.away || '') + '|' + (m.date || '') : ''; } catch (e) { return ''; } }
  function saved() { try { return localStorage.getItem('yagobi.v6.side') === 'mini'; } catch (e) { return false; } }
  function folded() { var k = liveKey(); if (!k) return saved(); if (LF.k !== k) { LF.k = k; LF.v = null; } return LF.v == null ? true : LF.v; }
  function setFold(v) { var k = liveKey(); if (k) { LF.k = k; LF.v = v; } else { try { localStorage.setItem('yagobi.v6.side', v ? 'mini' : ''); } catch (e) { } } }
  // 방 안내는 첫 화면에 한 번만. ?로 연 상태도 탭을 떠나면 끝난다.
  var HOW = {
    today: ['오늘 할 일과 다음 경기를 한눈에', '순위 경쟁 · 내 자리 온도계 · 시즌 흐름', '클럽하우스 소식은 맨 위 한 줄로만'],
    match: ['경기 전: 상대 분석 · 예상 승률', '경기 중: 스코어 · 흐름 · 비서 조언 (FM 위 오버레이도)', '일정 · 결과: 일정표 · 달력 · 지난 경기', '참가 대회: 리그 순위 · 컵 진행 · 대회별 잘한 선수', '라이벌: 더비와 상대 전적'],
    squad: ['한눈에: 오늘 먼저 챙길 선수 · 부상 · 라커룸', '선수: 목록 · 베스트 11 · 출전 시간 · 선수 비교', '전술 · 뎁스 · 계약 · 주급 · 훈련 · 아카데미'],
    buy: ['한눈에: 예산 · 이적시장 기간 · 우리 거래', '스카우팅: 후보 찾기 · 선수 비교 · 내 명단', '보강 계획 · 이적 장부: 사고판 기록'],
    data: ['선수 지표: 우리 팀 · 리그 TOP · 함께 뛰면', '팀 지표: 시즌 기록 · 시즌 흐름', '데이터 랩 · 시즌 전망'],
    rec: ['시즌 결산: 읽던 곳부터 이어 보기 · 공유하기', '구단 역사 · 역대 선수: 시즌 기록 · 트로피 · 위키 · 레전드', '감독 커리어: 감독 점수 · 걸어온 시즌 · 다이어리'],
    play: ['신문 · 기자회견 · 팬 광장: 경기 뒤 이야기', '카드 앨범 채우기 · 목표와 업적 (Y코인은 업적 · 시즌 보상으로 조용히)', '상점에서 꾸미기']
  };
  var HOWQ = {
    today: [['keep-open', '계속 켜 둬야 해요?'], ['need-ai', 'AI 꼭 필요해요?'], ['menu', '뭐가 어디 있어요?']],
    match: [['overlay-hidden', 'FM 위 채팅이 안 보여요'], ['move', '채팅 · 패널 옮기기'], ['fps', '경기가 끊겨요']],
    squad: [['photos', '사진 · 로고가 안 나와요'], ['lite', 'FM처럼 촘촘하게']],
    buy: [['world', '다른 팀 선수도 찾아요?'], ['save-safe', '치트 아닌가요?']],
    rec: [['keep-open', '항상 켜 둬야 하나요?'], ['recap-only', '결산만 모드는 어디?'], ['ctrlf6', 'Ctrl+F6이 안 열려요'], ['records', '기록 옮기기 · 백업']],
    play: [['newspaper', '신문은 어디서 봐요?'], ['need-ai', 'AI 꼭 필요해요?']]
  };
  var HOWF = {}, howKey, howOpen;
  try { HOWF = JSON.parse(localStorage.getItem('yagobi.v6.how')) || {}; } catch (e) {}
  if (typeof HOWF !== 'object' || Array.isArray(HOWF)) HOWF = {};
  var LAST = {}; try { LAST = JSON.parse(localStorage.getItem('yagobi.v6.last') || '{}') || {}; } catch (e) { LAST = {}; }
  var REL = 1;
  function on() { try { var v = localStorage.getItem('yagobi.v6'); return REL ? v !== '0' : v === '1'; } catch (e) { return !!REL; } }
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function has(key) { if (key === '@report') return !!document.querySelector('.mode[data-mode="report"]'); var v = String(key).split('@')[0]; return v === 'shop' || !!$('view-' + v); }
  function old(v) { return document.querySelector('#subs .sub[data-view="' + v + '"]'); }
  function hidden(key) { key = /^trophy@/.test(key) ? 'trophy' : key; if (String(key).indexOf('@') > 0) return false; var b = old(key); return !!(b && b.classList.contains('mn-hide')); }
  function label(t) { if (t[0].indexOf('@') > 0) return t[1]; var b = old(t[0]), sp = b && b.querySelector('span'), on0 = b && b.getAttribute('data-oname'); return sp && on0 && sp.textContent.trim() && sp.textContent.trim() !== on0 ? sp.textContent.trim() : t[1]; }
  function pinsHtml() {
    var p = []; try { p = JSON.parse(localStorage.getItem('yagobi.pins') || '[]') || []; } catch (e) { }
    var h = p.map(norm).filter(function (v, i, a) { return has(v) && !hidden(v) && a.indexOf(v) === i; }).map(function (v) { var r = roomOf(v), t = r && flat(r).find(x => x[0] === v); return '<button type="button" class="v6pin" data-v6tab="' + esc(v) + '">' + esc(t ? (t[1] === '한눈에' ? r.n + ' · ' : '') + label(t) : (old(v) && old(v).querySelector('span') ? old(v).querySelector('span').textContent : v)) + '</button>'; }).join('');
    return h ? '<p class="v6pins-h" tabindex="0">★ <span>고정</span></p><div class="v6pins-l">' + h + '</div>' : '';
  }
  // the tab on show now, in navGo form
  function curKey() {
    var v = S.view;
    if (S.mode === 'report') return '@report';
    if (v === 'desk' && (S.dkTab === 'ledger' || S.dkTab === 'loan')) return 'desk@ledger';
    if (v === 'desk') return 'desk@' + (/^(alert|value)$/.test(S.dkTab) ? 'alert' : 'check');   // sq-rooms-v1
    if (v === 'scout' && S.scTab === 'cmp') return 'scout@cmp';   // cmp-up-v1 (jacob 12-21 '선수비교는어디있지')
    if (v === 'squad') return 'squad@' + (/^(list|xi|mins|grow)$/.test(S.sqTab) ? S.sqTab : 'now');
    if (v === 'club' && S.chTab === 'shirts') return 'club@shirts';   // ch6-fix-v1: 등번호 계보 is its own chip (기록실 › 역대 선수)
    if (v === 'trophy') { var tt = S.trTab || 'room'; return tt === 'chron' && wikiOn() ? 'trophy@wiki' : norm('trophy@' + (/^(eleven|year|league|reclin|chron|book|legend|prime|wall|kits|stat2|lives|stamps)$/.test(tt) ? tt : 'room')); }
    return norm(v);
  }
  function wikiOn() { try { return localStorage.getItem('yagobi.chwiki') === '1'; } catch (e) { return false; } }
  function roomOf(key) {
    if (key === 'scout@cmp' && S.v6rm === 'buy') key = 'scout';
    key = norm(key); var v = String(key).split('@')[0], hs = ROOMS.filter(function (r) { return flat(r).some(function (t) { return t[0] === key; }); }), hit = hs.find(r => r.k === S.v6rm) || hs[0] || null;   // cmp-up-v1: a tab in two rooms stays in the room it was opened from
    if (!hit) ROOMS.forEach(function (r) { if (!hit && flat(r).some(function (t) { return t[0].split('@')[0] === v; })) hit = r; });
    return hit;
  }
  function css() {
    if ($('v6-css')) return;
    var st = document.createElement('style'); st.id = 'v6-css';
    st.textContent = [
      `/* round8: these selectors apply to the web rooms only. No rules for the FM overlay. */
body.v6 #view-now .today .tg-riv .rr-r > b{grid-column:2}
body.v6 #view-now .today .tg-riv .rr-r > i:last-child{grid-column:-2}
/* A late date or notification count must fit even before hdFit next measures the header.
   Keep the rooms centered while there is space, then let the club column give way. */
html[data-uiskin="claude-white"] body.v6.own-shell header.top {
 grid-template-columns:minmax(0,1fr) auto minmax(max-content,1fr)
}
html[data-uiskin="claude-white"] #view-now {
 & .wh .wh-cr[hidden]{display:none!important}
 & .wh-top .wh-s .wh-cr.no{font-size:clamp(24px,2.45vw,48px);font-weight:700}
 /* With too few matchdays for a graph, do not stretch the points card to the next row's height. */
 & .wh-l:has(>.r1>.pt):not(:has(.wh-ch)){grid-template-rows:auto auto;align-content:start}
 & .r1:has(>.pt):not(:has(.wh-ch)) .wh-rg{max-height:10em}
 & .td-goal small .obj-ok{color:#106032!important;background:#e1f3e7!important}
 & .rr-swap{opacity:1!important}
 & .td-goal .gold>b{color:#88500c!important}
}
html[data-uiskin="claude-classic"]:not([data-theme]) #view-now {
 & .team .mv{opacity:1}
 & tr.mine .team .tn{color:#9fc9ff!important}
 & .ha-todo .ha-bs{font-size:max(.84em,11px)!important}
 & .mx-pc.la{background:#a63739!important}
 & .mx-pc.ld{background:#265d99!important}
}
html:is([data-uiskin="claude-classic"],[data-uiskin="claude-white"]) body.v6 #main {
 & #view-game .cbp-r.ok>.cst-rt.hi{color:#fff!important;background:#087049!important}
 & #view-records .d8p-st.none{opacity:.82}
 & #view-records #yk-exp .yk-ex button:disabled{cursor:not-allowed;opacity:1!important;color:var(--muted)!important;background:var(--soft)!important;border:1px dashed var(--muted)!important}
 & #view-story .ol-dates button i{opacity:1;font-size:12px}
 & #view-story .ol-card .ft>span, & #view-matches .md-head .md-note{font-size:max(.82em,11px)!important}
 & #view-story .ol-c-whistle{background:#a63c2c!important}
 & #view-story .ol-c-chron .nm b.t{color:#972e20!important}
}
html[data-uiskin="claude-white"] #main #view-story .ol-dates button.on i{color:inherit!important}
html[data-uiskin="claude-white"] #main #view-matches .md-wdl .md-mint{color:#116532!important}
html[data-uiskin="claude-classic"]:not([data-theme]) #view-records .rqt-L{color:#f19387!important}
/* Small labels on dark panels, light rating chips and paper surfaces. */
html[data-uiskin="claude-classic"]:not([data-theme]) body.v6:not(#uisk) {--faint:#909090}
@media(min-width:810px) and (max-width:960px){
 html.ypt200 body.v6 #pxStage[data-format=squad]{
  & .px-main{display:grid;grid-template-columns:32% minmax(0,1fr);gap:8px}
  & .px-stars{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
  & .px-tile{grid-template-columns:44px minmax(0,1fr)}
 }
 html.ypt200 body.v6 #pxStage[data-format=squad] .px-tile b{white-space:normal;overflow-wrap:anywhere}
}
html:not([data-theme="light"]):is([data-uiskin="claude-classic"],[data-uiskin="pixel-town"]) {
 & :is(#view-tactic .te-guide u,#view-scout .sce-steps b,#view-desk .lgx-g.B,#view-ach .ttl-b:not(.gh),#bkSave,.trl-age em b) {color:#191520!important}
 & :is(.np-form i.d,.sc-bdpos button.on,.ach-tabs button.on) {background:#345c91!important;color:white!important}
 & :is(#view-game .hx-stk .l b,#view-squad .t3-warn b,#view-squad .t3-warn em,#view-market .dk-tag.bad,#view-nsp .bad,#view-nsp .lv-bad .ns-empty,#view-desk .lgx-chk .n,#view-xfer .xf-h em.bad,#view-lab .dn,#view-lab .fin-lv.h,#view-stats .gx7-down,#view-predict .dn) {color:#ffafa3!important}
 & :is(#view-trophy .ss-c.up b,#view-trophy .ss-c.up u,#view-diary .rW b,#view-desk .lgx-chk .y,#view-desk .lgx-hab .ok i,#view-desk .lgx-tg.good,#view-deck .ds-r.near strong,#view-nsp .ns-yo,#view-nsp .ns-tag.good,#view-lab .up) {color:#92dbaf!important}
 & #view-xfer .xf-h em.warn {color:#ffdb92!important}
 & .st-ovr button.st-ovgh {background:var(--soft);color:var(--ink)}
 & #view-records .sfa-say em,& #view-desk .lgx-lab b,& #view-nsp .ns-tag.info {color:#acd5ff!important}
 & #view-bingo .yz-cell.on small {color:#cad6ce!important}
 & :is(#view-story,#view-stand) {
  & .ol-s-daily :is(.ol-folio,.ol-ear span,.ol-dl,.ol-secbar span,.ol-scrapb),& .ol-pq2 cite,& :is(.ol-c-daily,.ol-c-pitch,.ol-c-chron,.ol-c-terrace) .ft span {color:#524b50!important}
  & .ol-s-daily :is(.ol-by span:not(.ol-ini),.ol-cap,.ol-cap i,.ol-kpi>div>span,.ol-frm small,.ol-kv span,.ol-mir span,.ol-iby,.ol-igl .us span,.ol-igl .th span,.ol-igl .th b,.ol-foot span,.ol-ih small) {color:#524452!important}
  & .ol-c-whistle .ft span {color:white!important}
  & .ol-c-chron .nm b.t,& .ol-n-chron .mh {color:#8f362d!important}
  & .ol-n-board .mh {color:#245536!important}
  & .mx-r.t-g {background:#23643f!important}
  & .mx-r.t-o {background:#844504!important}
 }
}`,
      'body.v6 #subs,body.v6 #pins,body.v6 .side-tip,body.v6 #hubbar,body.v6 #menuBtn,body.v6 aside.side>.modes{display:none!important}',
      '#v6bar .v6rep .v6new{margin-left:6px;padding:1px 5px;border-radius:4px;background:var(--acc);color:var(--on-acc,#fff);font-size:10px;font-weight:900;font-style:normal;vertical-align:1px}',
      '#v6rooms{display:none;flex-direction:column;gap:2px;padding:6px 8px;flex:1;min-height:0}',
      'body.v6 #v6rooms{display:flex}',
      '#v6rooms .v6sp{flex:1;min-height:12px}',
      '#v6rooms .sub{display:flex;align-items:center;gap:10px;font-size:15px;font-weight:750;padding:10px 12px}',
      '#v6rooms .sub .v6ic{flex:none;opacity:.78}#v6rooms .sub.on .v6ic,#v6rooms .sub:hover .v6ic{opacity:1}#v6rooms .sub.on .v6ic{color:var(--acc)}',
      '#v6edge{display:none}body.v6 #v6edge{display:grid;place-items:center;position:absolute;top:50%;right:-13px;width:26px;height:44px;margin-top:-22px;padding:0;border-radius:13px;border:1px solid var(--line);background:var(--panel,var(--uin9, #121a26));color:var(--ink);cursor:pointer;z-index:30;box-shadow:0 2px 8px rgba(0,0,0,.35)}body.v6 #v6edge:hover{background:var(--acc);color:#fff;border-color:var(--acc)}body.v6.v6mini #v6edge svg{transform:scaleX(-1)}body.v6 aside.side{overflow:visible}',
      '@media (max-width:1150px){body.v6 #v6edge{display:none}}',
      'body.v6 #footDelW{display:none}' +
      '#main.room-loading>:is(.view,#v6fmt,#v6alerts,#v6fmtpair,#v6news){display:none!important}#roomWait{padding:20px 0;color:var(--muted);font-size:14px}#roomWait:after{content:"";display:block;margin-top:16px;border-radius:9px;height:clamp(180px,40vh,450px);background:linear-gradient(90deg,transparent 58%,var(--bg) 58% 60%,transparent 60%),repeating-linear-gradient(var(--line) 0 30px,transparent 30px 46px)}',
      /* 사이드바 168px, 도구는 아래 고정 */
      'body.v6:not(.v6mini){--sidew:168px}body.v6 aside.side{display:flex;flex-direction:column}body.v6:not(.v6mini) aside.side{padding:14px 8px 10px}body.v6 aside.side>.side-tools{margin-top:auto;padding-top:10px;border-top:1px solid var(--line);grid-template-columns:1fr!important;gap:4px}body.v6 aside.side>#v6rooms{flex:none}body.v6 #v6rooms .v6sp{flex:none!important;min-height:0;height:12px}@media (min-width:1151px){body.v6:not(.v6mini) aside.side .side-tools .soundbtn{grid-column:auto;font-size:12px;padding:6px 8px;justify-content:flex-start;text-align:left}}' +
      'body.v6:not(.v6mini) #v6rooms .sub{gap:9px;padding:9px 10px;font-size:14px}body.v6:not(.v6mini) #v6rooms .sub small{font-size:11px}body.v6:not(.v6mini) #v6rooms .sub span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:-.2px}body.v6 aside.side .side-tools #notiBtn{border-color:var(--line)}',
      '#v6rooms .v6fold{display:flex;align-items:center;gap:8px;margin-top:6px;padding:7px 12px;border:0;background:none;color:var(--muted);font-size:12px;font-weight:650;border-radius:8px;cursor:pointer}#v6rooms .v6fold:hover{color:var(--ink);background:var(--soft,rgba(255,255,255,.05))}',
      'body.v6.v6mini{--sidew:74px}body.v6.v6mini aside.side{padding:12px 8px}body.v6.v6mini aside.side .mode{justify-content:center;padding:12px 6px}body.v6.v6mini aside.side .mode span,body.v6.v6mini .side-tip,body.v6.v6mini #v6pins{display:none}',
      'body.v6.v6mini #rsubs .sub-group,body.v6.v6mini #rsubs .sub>span,body.v6.v6mini #rsubs .sub>kbd{display:none}body.v6.v6mini #rsubs .sub{justify-content:center;padding:10px 6px}' +
      'body.v6.v6mini #v6rooms{padding:6px 0}body.v6.v6mini #v6rooms .sub{position:relative;justify-content:center;padding:11px 6px}body.v6.v6mini #v6rooms .sub span,body.v6.v6mini #v6rooms .sub small{display:none}body.v6.v6mini #v6rooms .sub .v6ic{width:22px;height:22px}',
      'body.v6.v6mini #v6rooms .sub .v6n{position:absolute;top:3px;right:6px}body.v6.v6mini #v6rooms .sub .v6dot{position:absolute;top:8px;right:12px}body.v6.v6mini #v6rooms .v6fold{justify-content:center;padding:8px 0}body.v6.v6mini #v6rooms .v6fold span{display:none}body.v6.v6mini #v6rooms .v6fold svg{transform:scaleX(-1)}',
      'body.v6.v6mini .side-tools{display:flex;flex-direction:column;align-items:center;gap:4px}body.v6.v6mini .side-tools .side-more{display:contents}body.v6.v6mini .side-tools .soundbtn{width:44px;height:36px;overflow:hidden;white-space:nowrap;padding:0;margin:0;display:flex;align-items:center;justify-content:flex-start;text-indent:12px;font-size:16px}body.v6.v6mini .side-tools .soundbtn span{display:none}body.v6.v6mini .side-tools .soundbtn i{margin:0;font-style:normal}',
      '@media (max-width:1150px){body.v6 #v6rooms .sub{position:relative;justify-content:center;padding:11px 6px}body.v6 #v6rooms .sub small{display:none}body.v6 #v6rooms .sub .v6n{position:absolute;top:3px;right:6px}body.v6 #v6rooms .v6fold{display:none}}',
      'body.v6 :is(#toolsBtn,#sideMore){display:none!important}body.v6 #notiBtn{position:relative}body.v6 #notiBtn .tools-dot{position:absolute;top:4px;right:6px;width:7px;height:7px;border-radius:50%;background:var(--uic2_15_2, #f59e0b)}body:not(.v6) #notiBtn .tools-dot{display:none}#notiBtn .tools-dot[hidden]{display:none!important}',
      '#v6rooms .sub small{margin-left:auto;font-size:11px;font-weight:600;opacity:.6}',
      '#v6rooms .sub .v6dot{width:6px;height:6px;border-radius:50%;background:var(--uic1_13_2, #e5534b);display:none}',
      '#v6rooms .sub.live .v6dot{display:inline-block}',
      '#v6rooms .sub.lv>span::after{content:"LIVE";margin-left:7px;padding:1px 5px 2px;border-radius:4px;background:var(--uic1_13_2, #e5484d);color:#fff;font-size:10px;font-weight:900;letter-spacing:.04em;vertical-align:2px}',
      '#v6bar{display:none;align-items:stretch;gap:2px;margin:0 0 12px;border-bottom:1px solid var(--line);overflow-x:auto;scrollbar-width:none}',
      'body.v6 #v6bar{display:flex}',
      '#v6bar button{flex:none;padding:9px 14px;border:0;border-bottom:2px solid transparent;margin-bottom:-1px;background:transparent;color:var(--muted);font:inherit;font-size:13px;font-weight:750;cursor:pointer;white-space:nowrap}',
      '#v6bar .bc-room.rec-name{display:inline-flex;align-items:center;gap:6px;padding-right:12px;font-size:13px;font-weight:700;color:var(--muted)}',
      '#v6bar button:hover{color:var(--ink)}',
      '#v6bar button.on{color:var(--ink);border-bottom-color:var(--acc)}',
      '#v6bar .v6room{padding:9px 14px 9px 2px;font-size:13px;font-weight:800;color:var(--ink);opacity:.55;flex:none}',
      '#v6rooms .sub .v6n{min-width:16px;height:16px;padding:0 4px;border-radius:8px;background:var(--acc);color:var(--on-acc,#fff);font-size:11px;font-weight:800;line-height:16px;text-align:center;font-style:normal}',
      'body.v6:not(.v6mini) #v6rooms .sub{position:relative}body.v6:not(.v6mini) #v6rooms .sub .v6n{position:absolute;left:21px;top:2px;min-width:15px;height:15px;line-height:15px;font-size:10px;padding:0 3px}#v6rooms .sub .v6n + small{display:none}',
      '#v6rooms .sub .v6n.w{background:var(--uic3_16_1, #f0b23c);color:var(--uin9, #1a1a1a)}',
      '#v6rooms .sub.dim{opacity:.45}',
      '#v6pins{display:flex;flex-direction:column;gap:1px;margin-top:10px}',
      '#v6pins:empty{display:none}',
      '#v6pins .v6pins-h{margin:0 0 2px;padding:0 12px;font-size:11px;font-weight:800;opacity:.5}',
      '#v6pins .v6pin{text-align:left;padding:6px 12px;border:0;border-radius:6px;background:transparent;color:var(--ink);font:inherit;font-size:13px;font-weight:650;cursor:pointer;opacity:.85}',
      '#v6pins .v6pin:hover{background:var(--line);opacity:1}',
      '.v6fmt{padding:0;margin:0 0 12px;overflow:hidden}.v6fmt>summary{cursor:pointer;list-style:none;display:flex;align-items:baseline;gap:8px;padding:9px 14px;font-weight:800;font-size:13px}.v6fmt>summary::-webkit-details-marker{display:none}.v6fmt>summary::before{content:"▸";color:var(--muted)}.v6fmt[open]>summary::before{content:"▾"}.v6fmt>summary small{font-weight:600;font-size:11px;color:var(--muted)}.v6fmt-b{padding:0 10px 10px;overflow-x:auto;max-height:620px;overflow-y:auto}.v6fmt-b .fmt-h{font-size:12px;font-weight:800;color:var(--muted);margin:10px 4px 4px}.v6fmt-b>.fmt,.v6fmt-b>table{max-width:1000px}.v6fmt-b>.fmt-fx{max-width:none}',
      'body.v6 .yq-pins0{display:flex;justify-content:flex-end;margin:-4px 0 6px;border:0;padding:0;background:none}body.v6 .yq-pins0 .yq-add{width:auto;border:0;background:none;padding:2px 4px;font-size:12px;color:var(--muted)}body.v6 .yq-pins0 .yq-add:hover{color:var(--ink)}',
      '.v6news{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:0 0 10px;padding:7px 12px;border:1px solid var(--line);border-radius:8px;font-size:13px}',
      '.v6news b{font-size:12px;font-weight:800;opacity:.6;margin-right:4px}',
      '.v6news button{border:0;background:transparent;color:var(--ink);font:inherit;font-weight:700;cursor:pointer;padding:2px 6px;border-radius:6px}',
      '.v6news button:hover{background:var(--line)}',
      '.v6news i{font-style:normal;color:var(--acc);font-weight:800;margin-left:3px}',
      '#v6tour{position:fixed;left:244px;top:150px;z-index:60;width:340px;padding:14px 16px;border-radius:10px;background:var(--card,var(--uin10, #1b2130));color:var(--ink);border:1px solid var(--line);box-shadow:0 10px 30px rgba(0,0,0,.35);font-size:13px;line-height:1.55}body.ink-top #v6tour{left:24px;top:128px}',
      '#v6tour h4{margin:0 0 6px;font-size:14px;font-weight:800}',
      '#v6tour ul{margin:0 0 10px;padding-left:16px}',
      '#v6tour kbd{display:inline-block;min-width:16px;padding:0 4px;border:1px solid var(--line);border-radius:4px;font:inherit;font-size:12px;font-weight:800;text-align:center}',
      '#v6tour button{padding:6px 14px;border:0;border-radius:6px;background:var(--acc);color:var(--on-acc,#fff);font:inherit;font-weight:800;cursor:pointer}',
      '#v6bar .v6q{margin-left:auto;padding:9px 12px;opacity:.55}',
      '.v6fmt-pair{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:14px;align-items:start;margin:0 0 12px}.v6fmt-pair>.v6fmt{margin:0}.v6fmt-pair>.d10-bu{margin:0!important;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:14px 16px}.v6fmt-pair>.v6fmt:not([open]){grid-column:1/-1}',
      '@media (max-width:1499px){.v6fmt-pair{grid-template-columns:minmax(0,1fr)}}#v6fmtpair #v6fmt tbody tr{cursor:pointer}#v6fmtpair #v6fmt tbody tr.bp-on td{background:color-mix(in srgb,var(--acc) 14%,transparent)}',
      '#v6bar .v6lay{margin-left:auto;align-self:center;font:inherit;font-size:13px;font-weight:700;padding:4px 8px;border-radius:8px;border:1px solid var(--line);background:var(--soft);color:var(--ink);cursor:pointer}#v6bar .v6lay + .v6q{margin-left:6px}',
      '@media (max-width:1499px){#v6bar .v6lay:not(.pl){display:none}#v6bar .v6lay:not(.pl) + .v6q{margin-left:auto}}',
      '#v6bar .v6ovck{margin-left:auto;align-self:center;display:inline-flex;align-items:center;gap:6px;font:inherit;font-size:13px;font-weight:800;padding:4px 10px;border-radius:8px;border:1px solid var(--acc,#f5c96b);background:var(--soft);color:var(--ink);cursor:pointer;white-space:nowrap}#v6bar .v6ovck i{font-style:normal;font-size:10px;color:var(--muted)}#v6bar .v6ovck.on{background:var(--panel)}#v6bar .v6ovck ~ .v6lay,#v6bar .v6ovck ~ .v6q{margin-left:6px!important}',
      '#v6bar .v6q.on{opacity:1;color:var(--acc)}',
      '#v6sub{display:flex;gap:6px;flex-wrap:wrap;margin:-4px 0 12px}',
      'body:not(.v6) #v6sub{display:none!important}',
      '#v6sub button{padding:5px 12px;border:1px solid var(--line);border-radius:999px;background:transparent;color:var(--muted);font:inherit;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap}',
      '#v6sub button:hover{color:var(--ink)}',
      'body.v6 #view-trophy>.ch-tabs{display:none!important}',
      '#v6sub button.on{background:color-mix(in srgb,var(--acc) 16%,transparent);border-color:var(--acc);color:var(--ink)}',
      '#v6how{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin:-6px 0 12px;padding:8px 12px;border-radius:8px;background:var(--line);font-size:13px}',
      'body:not(.v6) #v6how{display:none!important}',
      ':is(#v6how, #v6alerts) .v6st{display:inline-flex;align-items:center;gap:6px;font-size:13px;padding-right:12px;margin-right:2px;border-right:1px solid var(--hair);max-width:min(560px,60vw);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      ':is(#v6how, #v6alerts) .v6st:only-child{border-right:0}',
      ':is(#v6how, #v6alerts) .v6st.v6st-who{cursor:pointer;border-radius:6px}:is(#v6how, #v6alerts) .v6st.v6st-who:hover b{text-decoration:underline;text-underline-offset:3px}',   // who-pop-v1
      ':is(#v6how, #v6alerts) .v6st b{font-size:13px}',
      ':is(#v6how, #v6alerts) .v6st.lv-bad b{color:var(--uic1_14_2, #f87171)}:is(#v6how, #v6alerts) .v6st.lv-warn b{color:var(--uic3_16_2, #eab308)}',
      ':is(#v6how, #v6alerts) .v6st em{font-style:normal;color:var(--muted)}',
      ':is(#v6how, #v6alerts) .v6st .v6st-go{margin-left:4px;border:1px solid var(--hair);border-radius:6px;padding:1px 7px;color:var(--acc-t,var(--acc));font-weight:700;font-size:12px}',
      '#v6how b{font-size:12px;font-weight:800}',
      '#v6how span{display:inline-flex;align-items:center;gap:6px}',
      '#v6how span i{font-style:normal;width:16px;height:16px;border-radius:50%;background:var(--acc);color:var(--on-acc,#fff);font-size:11px;font-weight:800;line-height:16px;text-align:center}',
      '#v6how .v6how-q{gap:4px;flex-wrap:wrap}#v6how .v6how-q em{font-style:normal;color:var(--text,inherit);opacity:.78;font-size:12px;margin-right:2px}#v6how .v6how-q button{margin:0;padding:1px 8px;border:1px solid var(--hair);border-radius:999px;color:var(--ink);font-weight:600;font-size:12px}#v6how .v6how-q button:hover{border-color:var(--acc)}',   // room-faq-v1
      '#v6how button{margin-left:auto;border:0;background:transparent;color:var(--muted);font:inherit;font-size:12px;font-weight:700;cursor:pointer}',
      '#v6more{position:relative;display:inline-flex}',
      '#v6moreb{min-width:36px;font-size:18px;font-weight:900;line-height:1}',
      '#v6moreb{position:relative}#v6moreb.pn-dot::after{content:"";position:absolute;top:3px;right:3px;width:8px;height:8px;border-radius:50%;background:var(--acc);box-shadow:0 0 0 2px var(--panel)}',
      '#v6morep{position:absolute;right:0;top:calc(100% + 6px);z-index:80;display:flex;flex-direction:column;align-items:stretch;gap:4px;min-width:220px;padding:8px;border:1px solid var(--line);border-radius:10px;background:var(--panel);box-shadow:0 12px 30px rgba(0,0,0,.35)}',
      '#v6morep[hidden]{display:none}',
      '#v6morep .v6lay{display:flex;align-items:center;gap:4px;padding:2px 2px 8px;margin-bottom:4px;border-bottom:1px solid var(--line);font-size:12px}',
      '#v6morep .v6lay span{flex:1;color:var(--muted);font-weight:700}',
      '#v6morep .v6lay button{padding:5px 9px;border:1px solid var(--line);border-radius:6px;background:transparent;color:var(--muted);font:inherit;font-weight:750;cursor:pointer}',
      '#v6morep .v6lay button.on{background:var(--acc);border-color:transparent;color:var(--on-acc,#fff)}',
      '#v6morep>*{justify-content:flex-start!important;width:100%;margin:0!important}',
      '#v6morep>* span,#v6morep>* b{display:inline!important}',
      '#v6morep>button,#v6morep>.verpill{text-align:left;padding:7px 10px!important;min-height:32px}',
      '#v6morep kbd{display:none!important}',
      '#v6morep>#verPill,#v6morep>#soundBtn,#v6morep>#refresh{display:inline-flex!important;align-items:center;gap:6px}',
      'body.v6.sbslim #view-game .mtc-sb{display:none!important}',
      '#sbSlim{margin:0 0 4px}',
      '.sbs-bigt{display:block;margin:0 0 10px auto;padding:2px 6px;border:0;background:transparent;color:var(--muted);font:inherit;font-size:12px;font-weight:700;cursor:pointer}',
      '.sbs-bigt:hover{color:var(--acc)}',
      '#v6tg{font-weight:800}',
      'html[data-theme="light"] body.v6 :is(i.up,b.up,em.up,.yd-pace.p-fast,.yd-act.good,.yc2-chip.good,.yc2-chip.good b,.yc2-path.p-top b,.yr2-b.up,.cc2-loc.l-first,.cc2-ovr i.up,.sx-mr b.up,.sr-txt b,.ds-r strong){color:var(--uic5_9_1, #11652f)!important}',
      'html[data-theme="light"] body.v6 :is(.yd-act.warn,.yd-pace.p-slow,.yc2-path.p-loan b,.yr2-flag.warn,.yr2-k.warn b,.yr2-b.warn,.cc2-loc.l-loan,.rtc.mid,.gl-tx,.ds-r.near em,.trn-tip i,.verpill.aichip.warn){color:var(--uic2_10_1, #8a4b00)!important}',
      'html[data-theme="light"] body.v6 :is(.yc2-chip.bad,.yc2-chip.bad b){color:var(--uic1_9_2, #a3261b)!important}',
      'html[data-theme="light"] body.v6 :is(.yc2-path.p-youth b,.cc2-loc.l-u21,.yg-p em,.dk-opt em){color:var(--uic9_10_2, #1d4ed8)!important}',
      'html[data-theme="light"] body.v6 :is(.hx-pt .z b,.sx-top .vs span,.sx-spot div>b){color:var(--uic2_10_1, #8a4b00)!important}',
      'html[data-theme="light"] body.v6 :is(.hx-stk .w b){color:var(--uic5_9_1, #11652f)!important}',
      'html[data-theme="light"] body.v6 :is(.as-t>span,.cd-legend i.st){color:var(--uic2_10_1, #8a5a00)!important}',
      'body.v6 .prom.done{opacity:.8!important}',
      'body.v6 :is(.pgrid i,.who em,#view-scout small,#view-now .td-wx .td-wxk,#view-game small.good){font-size:11px!important}',
      'body.v6 .ai-badge{background:var(--uin14, #2b3a55)!important;color:var(--uin39, #eef3fb)!important;border-color:transparent!important}',
      'body.v6 .ai-head .ghost small{color:rgba(255,255,255,.85)!important}',
      'body.v6 .cab-plate>*{opacity:1!important}', '#v6tg.on{background:var(--acc);color:var(--on-acc);border-color:transparent}'
    ].join('\n');
    document.head.appendChild(st);
  }
  function build() {
    css();
    var side = document.querySelector('aside.side'), modes = side && side.querySelector('.modes');
    if (side && !$('v6rooms')) {
      var nav = document.createElement('nav'); nav.id = 'v6rooms'; nav.setAttribute('aria-label', '야고비 6 방');
      nav.innerHTML = ROOMS.map(function (r) {
        return (r.low ? '<div id="v6pins"></div><div class="v6sp"></div>' : '') + '<button type="button" class="sub" data-v6room="' + r.k + '" title="' + r.n + ' (' + r.key + ')">' + icon(r.k) + '<span>' + r.n + '</span><i class="v6dot"></i><small>' + r.key + '</small></button>';
      }).join('') + '<button type="button" class="v6fold" data-v6fold="1"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 6.5L9 12l5.5 5.5M20 5v14"/></svg><span>메뉴 접기</span></button>';
      if (modes && modes.nextSibling) side.insertBefore(nav, modes.nextSibling); else if (side) side.appendChild(nav);
    }
    if (side && !$('v6edge')) { var eg = document.createElement('button'); eg.type = 'button'; eg.id = 'v6edge'; eg.setAttribute('data-v6fold', '1'); eg.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 6.5L9 12l5.5 5.5"/></svg>'; side.appendChild(eg); }
    if (!$('v6bar')) {
      var ct = document.querySelector('.content'), first = ct && ct.querySelector('.view');
      if (first) { var bar = document.createElement('div'); bar.id = 'v6bar'; bar.className = 'bc-rail'; first.parentNode.insertBefore(bar, first); }
    }
  }
  // 선택한 Gemini 스킨만 그린다.
  var ownLoadAt = {};
  // own-look-v1: themes with their own menu and 홈 (mod-<id>.js); they take no photos, title bands or club tint.
  function ownUi() { var r = document.documentElement, u = r.getAttribute('data-uiskin') || ''; return (/^claude-(white|note|epl|liga|bund|seri|road|cups)$/.test(u) && r.getAttribute('data-theme') === 'light' || /^claude-(isle|fcut|nova|roar|term|docu)$/.test(u) && !r.getAttribute('data-theme')) && !document.body.classList.contains('mini'); }   // fcut, nova, roar are dark (no data-theme)
  Y.ownUi = ownUi;
  // top-menu-v1 (jacob 2027-01-02, card 'B. 한 줄 + 요약'): 먹빛 keeps the seven rooms in the top line, like the themes with their own menu. The same
  // buttons are moved, so every link stays. What the left column said (순위, 부상, 예산, 내 자리) is a row of short chips at the end of the room's line.
  // 설정 › 화면 › 메뉴 자리 puts the left column back (jacob 2027-01-02 '설정서 원래대로 왼쪽').
  var inkHome = null;
  function menuPos() { try { return localStorage.getItem('yagobi.menupos') === 'left' ? 'left' : 'top'; } catch (e) { return 'top'; } }
  Y.menuRedo = function () { if (on()) draw(); setRow(); window.dispatchEvent(new Event('resize')); };   // resize: both header folds measure the other line
  function inkTop() { return on() && document.documentElement.getAttribute('data-uiskin') === 'claude-classic' && menuPos() === 'top' && !document.body.classList.contains('mini') && !/[?&](mini|overlay|win|note)=/.test(location.search); }
  function inkBack() {
    if (!inkHome) return;
    inkHome.reverse().forEach(function (h) { h[1].insertBefore(h[0], h[2] && h[2].parentNode === h[1] ? h[2] : null); });
    inkHome = null; document.body.classList.remove('ink-top'); var c = $('v6chips'); if (c) c.remove();
  }
  function inkMove() {
    var top = document.querySelector('header.top'), st = top && top.querySelector('.state'), rooms = $('v6rooms'), set = $('notiBtn'), more = $('v6more'); if (!st || !rooms) return;
    if (!inkHome) { inkHome = [[rooms, rooms.parentNode, rooms.nextSibling]]; top.insertBefore(rooms, st); document.body.classList.add('ink-top'); }
    if (set && more && set.parentNode !== st) { inkHome.push([set, set.parentNode, set.nextSibling]); st.insertBefore(set, more); if (!set.getAttribute('aria-label')) set.setAttribute('aria-label', '설정'); }
  }
  // The chips step back from the right until the room's own tabs fit. Measured only when the line, the chips or the width changed.
  var CH = { k: '', t: 0 };
  function chips() {
    var bar = $('v6bar'), c = $('v6chips'), h = inkHome && Y.sideChips || ''; if (!bar) return;
    if (!h) { if (c) c.remove(); CH.k = ''; return; }
    if (!c) { c = CH.el || document.createElement('div'); c.id = 'v6chips'; CH.el = c; }
    if (c._h !== h) { c.innerHTML = h; c._h = h; }
    if (c.parentNode !== bar) { bar.insertBefore(c, bar.querySelector('.v6lay,.v6ovck,.v6q')); CH.k = ''; }
    var k = [window.innerWidth, document.body.style.zoom, h, bar._h].join('|'); if (k === CH.k || !bar.clientWidth) return; CH.k = k;
    fitChips(bar, c); clearTimeout(CH.t); CH.t = setTimeout(function () { if (c.parentNode === bar) fitChips(bar, c); }, 600);   // once more when fonts and the new width have settled
  }
  function fitChips(bar, c) {
    var q = [].slice.call(c.children), i; q.forEach(function (x) { x.hidden = false; }); c.hidden = false;
    for (i = q.length - 1; i >= 0 && bar.scrollWidth > bar.clientWidth + 1; i--) q[i].hidden = true;
    c.hidden = i < 0 && q.every(function (x) { return x.hidden; });
  }
  Y.chips = chips;
  window.addEventListener('resize', function () { clearTimeout(CH.rs); CH.rs = setTimeout(function () { if (inkHome) chips(); }, 140); });
  document.addEventListener('click', function (e) { var b = inkHome && e.target.closest && e.target.closest('#v6pins .v6pin'); if (b) b.blur(); });
  function ownSkin(room, key, live) {
    var uid = document.documentElement.getAttribute('data-uiskin') || '';
    var isGem = on() && ownUi();
    Object.keys(Y.mods || {}).forEach(function (k) { if (/^claude-(white|note|epl|isle|fcut|nova|liga|bund|seri|roar|road|cups|term|docu)$/.test(k) && (!isGem || k !== uid) && Y.mods[k] && Y.mods[k].close) try { Y.mods[k].close(); } catch (e) { } });
    if (!isGem || !room) return;
    var api = Y.mods?.[uid];
    if (api && api.paint) { api.paint(ROOMS, room, key, live); return; }
    if (Y.loadMod && Date.now() - (ownLoadAt[uid] || 0) > 30000) { ownLoadAt[uid] = Date.now(); Y.loadMod(uid, function () { draw(); try { window.dispatchEvent(new Event('yagobi:ownready')); } catch (e) { } }); }
  }
  // Move existing buttons to keep bindings.
  var smallReview = matchMedia('(width < 1400px), (height < 800px)'), topReview = false, lastPage;
  function reviewTabs() {
    if (!topReview && S.mode !== 'report') return;
    var top = (smallReview.matches || ownUi() || inkTop()) && S.mode === 'report' && on() && !$('ptReport');
    var nav = $('rsubs'), target = top ? $('main') : document.querySelector('aside.side');
    if (!nav || !target) return;
    if (top !== topReview) {
      target.insertBefore(nav, target.querySelector(top ? '.view' : '.side-tip'));
      topReview = top;
      lastPage = null;
    }
    if (top && lastPage !== (S.rvPage || 'home')) {
      var b = nav.querySelector('.on');
      if (b) { lastPage = b.dataset.rv; b.scrollIntoView({block:'nearest',inline:'nearest',container:'nearest'}); }
    }
  }
  smallReview.addEventListener('change', reviewTabs);
  function narrowNow() { try { var z = parseFloat(document.body.style.zoom) || 1; return window.innerWidth / z <= 1150; } catch (e) { return false; } }
  var NARROW = null;
  window.addEventListener('resize', function () { var n = narrowNow(); if (n !== NARROW) { NARROW = n; if (on()) draw(); } });
  function leadCard() {
    try {
      var v = document.querySelector('.view.on'); if (!v) return;
      var cur = v.querySelector('.card.v6-lead'); if (cur && cur.offsetParent) return;
      var cs = v.querySelectorAll('.card'), pick = null;
      for (var i = 0; i < cs.length && i < 12; i++) { if (cs[i].offsetParent && cs[i].querySelector('h3')) { pick = cs[i]; break; } }
      if (cur && cur !== pick) cur.classList.remove('v6-lead');
      if (pick) pick.classList.add('v6-lead');
    } catch (e) { }
  }
  // club-tint-v1 · Tint the logo and room accent only. Keep the original scoreboard colours.
  var CT = { k: null };
  function artWanted() { if (ownUi()) return false; try { return localStorage.getItem('yagobi.art') !== 'off'; } catch (e) { return true; } }
  function clubTintOn() { try { return localStorage.getItem('yagobi.clubtint') !== 'off'; } catch (e) { return true; } }
  function clubTintColor(hex, theme) {   // theme 'deep' (club-ground-v1): the club's own hue, dark enough for white text
    if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return '';
    var r = parseInt(hex.substr(1, 2), 16) / 255, g = parseInt(hex.substr(3, 2), 16) / 255, b = parseInt(hex.substr(5, 2), 16) / 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0, h = 0;
    if (s < 0.12 || d < 0.08) return theme === 'deep' ? '62,67,77' : theme === 'light' ? '84,93,106' : '150,159,172';   // neutral-club-v1: a black or white club fell to the red written in the styles
    if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
    var light = theme === 'light';
    s = Math.min(0.82, Math.max(0.45, s)); l = theme === 'deep' ? (h > 40 && h < 200 ? 0.2 : 0.28) : light ? Math.min(0.46, Math.max(0.32, l)) : Math.min(0.74, Math.max(0.58, l));
    var c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2, rgb;
    rgb = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
    return rgb.map(function (v) { return Math.round((v + m) * 255); }).join(',');
  }
  function clubTint(want) {
    var root = document.documentElement, st = root.style, theme = root.getAttribute('data-theme') || 'dark';
    var col = ''; try { col = S.data?.color || ''; } catch (e) { }
    var rgb = want && !ownUi() && clubTintOn() ? clubTintColor(col, theme) : '', k = rgb + '|' + theme;
    if (CT.k === k) return; CT.k = k;
    document.body.classList.toggle('v6club', !!rgb);
    if (!rgb) { ['--club-acc', '--club-acc-soft', '--club-acc-glow', '--club-deep'].forEach(function (n) { st.removeProperty(n); }); return; }
    st.setProperty('--club-acc', 'rgb(' + rgb + ')'); st.setProperty('--club-acc-soft', 'rgba(' + rgb + ',.12)'); st.setProperty('--club-acc-glow', 'rgba(' + rgb + ',.45)'); st.setProperty('--club-deep', 'rgb(' + clubTintColor(col, 'deep') + ')');
  }
  Y.clubTintRedo = function () { CT.k = null; if (on()) draw(); };
  // A single hook on the existing room lifecycle. Nothing is loaded at kickoff.
  // 6.0.30 DECISION-1: 먹빛 14 additions (홈 수첩 줄 · 구단 본부 · Alt+Shift+Y) are OFF until jacob says yes.
  const INK14_DEFAULT=false;
  const ink14On=()=>{try{const v=localStorage.getItem('yagobi.ink14');return v==null?INK14_DEFAULT:v==='1'}catch(e){return INK14_DEFAULT}};
  const ink13=()=>ink14On()&&document.documentElement.dataset.uiskin==='claude-classic';
  let waiting13=0;
  function inkOK(d){
    return !!(d?.club&&d.career&&!S.noClub&&!d.archive&&S.mode!=='report'&&ink13()&&on()&&document.body.classList.contains('v6')&&!Y.matchOn?.()&&!(d.liveMatch?.match?.live&&!d.liveMatch.match.done)&&!/[?&](mini|overlay|note|win)=/.test(location.search))
  }
  function sync13(d){
    if(!ink13()&&!waiting13&&!Y.mods.inkBook?.active()&&!Y.mods.club13?.active())return;
    const ok=inkOK(d);
    if(!ok)waiting13=0;
    if(Y.mods.club13?.active())Y.mods.club13.sync(d,!ok);
    if(Y.mods.inkBook)Y.mods.inkBook.tick(d,ok);
    else if(ok&&S.view==='now')Y.loadMod('ink-book')
  }
  function clubOpen(){
    if(waiting13||!inkOK(S.data)||document.querySelector('dialog[open]'))return;
    const d=S.data, stamp=waiting13={skin:document.documentElement.dataset.uiskin};
    Y.loadMod('club13',()=>{
      if(waiting13!==stamp)return;
      waiting13=0;const a=S.data;
      if(inkOK(a)&&stamp.skin===document.documentElement.dataset.uiskin&&d.career===a.career&&d.club===a.club&&d.gameDate===a.gameDate&&!document.querySelector('dialog[open]'))Y.mods.club13?.open('hero')
    },()=>{waiting13=0;Y.toast?.('📖','구단 본부를 열지 못했어요','잠시 후 다시 열어 주세요.')})
  }
  document.addEventListener('keydown',e=>{
    if(e.defaultPrevented||e.repeat||e.code!=='KeyY'||!e.altKey||!e.shiftKey||!inkOK(S.data)||document.querySelector('dialog[open]'))return;
    e.preventDefault();clubOpen()
  });
  document.addEventListener('click',e=>{if(e.target.closest?.('#v6tabs [data-club13],#v6bar [data-club13],button[data-club13]'))clubOpen()});
  function draw() {
    if (pending) return;
    if (window.YgTown) window.YgTown.draw();
    window.__v6no2d = on();
    if (!on()) { Y.mods.side?.(); reviewTabs(); sync13(S.data); inkBack(); try { ownSkin(); } catch (e) { } document.body.classList.remove('v6', 'yl', 'v6mini'); sheet('v6-base', false); sheet('v6-read', false); sheet('v6-lite', false); sheet('v6-polish', false); sheet('v6-dense', false); sheet('v6-bcast', false); clubTint(false); tg(); return; }
    build(); reviewTabs(); if (!document.body.classList.contains('v6')) document.body.classList.add('v6'); tg();
    sync13(S.data);
    if (!inkTop()) inkBack();
    var fo = !inkTop() && (folded() || narrowNow()); if (document.body.classList.contains('v6mini') !== fo) document.body.classList.toggle('v6mini', fo);
    var eg2 = $('v6edge'), edgeLabel = fo ? '메뉴 펼치기' : '메뉴 접기';
    if (eg2 && eg2.title !== edgeLabel) eg2.title = edgeLabel;
    var fb = document.querySelector('#v6rooms .v6fold'), foldLabel = fo ? '메뉴 펼치기' : '메뉴 접기 (아이콘만, 본문이 넓어져요)', expanded = fo ? 'false' : 'true';
    if (fb && fb.title !== foldLabel) fb.title = foldLabel;
    if (fb && fb.getAttribute('aria-expanded') !== expanded) fb.setAttribute('aria-expanded', expanded);
    var lay = layout(); document.body.classList.toggle('yl', lay === 'lite'); sheet('v6-base', true); sheet('v6-read', true); sheet('v6-lite', lay === 'lite'); sheet('v6-polish', true); sheet('v6-dense', true); clubTint(true); leadCard();
    var key = curKey(), r = roomOf(key), live = false; if (r) S.v6rm = r.k;
    sheet('v6-bcast', !!r && !ownUi());
    try { var lm = S.data?.liveMatch?.match; live = !!(lm && lm.live && !lm.done && !/^\s*full\s*-?\s*time\s*$/i.test(String(lm.period || ''))); } catch (e) { }   // pso-ft-v1: FM's FullTime ends the LIVE chip too
    document.querySelectorAll('#v6rooms .sub').forEach(function (b) {
      var k = b.getAttribute('data-v6room'); b.classList.toggle('on', !!r && r.k === k); if (k === 'match') { b.classList.toggle('live', live && !(r && r.k === 'match')); b.classList.toggle('lv', live); }   // side-6-v1: LIVE chip replaces the old LIVE button
      if (k === 'play') b.classList.toggle('dim', live);
      var c = count(k), n = b.querySelector('.v6n');
      if (c.n || c.w) { if (!n) { n = document.createElement('i'); n.className = 'v6n'; b.insertBefore(n, b.querySelector('small')); } var badge = String(c.w || (c.n > 99 ? '99+' : c.n)); if (n.textContent !== badge) n.textContent = badge; n.classList.toggle('w', !!c.w); if (n.title !== c.t) n.title = c.t; }
      else if (n) n.remove();
    });
    news(live); slim(); fmt(); nfold();
    var pb = $('v6pins'), ph = pinsHtml(); if (pb && pb._h !== ph) { pb.innerHTML = ph; pb._h = ph; }
    var bar = $('v6bar'); if (!bar) return;
    try { ownSkin(r, key, live); } catch (e) { }
    if (inkTop()) inkMove();
    try { if (Y.art) Y.art.room(key, r && r.k); else if (Y.loadMod && artWanted() && !Y.artWant) { Y.artWant = function () { var k2 = curKey(), r2 = roomOf(k2); Y.art.room(k2, r2 && r2.k); }; setTimeout(function () { Y.loadMod('art'); setTimeout(function () { if (!Y.art) Y.artWant = null; }, 8000); }, 400); } } catch (e) { }
    head(bar,key,r,live);
    if(Y.mods.side)Y.mods.side();
    else if(r&&S.data?.club&&document.documentElement.dataset.uiskin!=='pixel-town'&&!/[?&](mini|overlay|win|note)=/.test(location.search))Y.loadMod('side');
  }
  function head(bar,key,r,live,preview) {
    if (!r) { howKey = ''; bar.style.display = 'none'; if ($('v6how')) $('v6how').style.display = 'none'; if ($('v6sub')) $('v6sub').style.display = 'none'; return; }
    bar.style.display = '';
    var g = grp(r, key);
    if (!preview && key !== '@report') {
      const group=g?.[3] && 'g:'+g[0];
      if (LAST[r.k]!==key || (group && LAST[group]!==key)) {
        LAST[r.k]=key;
        if (group) LAST[group]=key;
        try { localStorage.setItem('yagobi.v6.last', JSON.stringify(LAST)); } catch (e) { }
      }
    }
    var tabs = r.tabs.filter(function (t) { return gShow(t, key); });
    var html = '<span class="bc-room' + (r.k === 'rec' ? ' rec-name' : '') + '"><b aria-hidden="true">0' + r.key + '</b>' + esc(r.n) + '</span>' + tabs.map(function (t) {
      if (r.k === 'rec' || r.k === 'data') {
        var dest = t[0] === '@report' ? '@report' : gGo(t);
        return '<button type="button" data-v6tab="' + esc(dest) + '" aria-pressed="' + (t === g) + '" class="' + (t[0] === '@report' ? 'v6rep ' : '') + (t === g ? 'on' : '') + '">' + esc(t[1]) + '</button>';
      }
      if (t[3]) return '<button type="button" data-v6tab="' + gGo(t) + '" class="' + (t === g ? 'on' : '') + '">' + esc(t[1]) + '</button>';
      return '<button type="button" data-v6tab="' + t[0] + '" class="' + (t === g ? 'on' : '') + '">' + esc(t[0] === 'game' && !live && !(old('game') && label(t) !== t[1]) ? '다음 경기' : label(t)) + '</button>';
    }).join('');
    if (r.k === 'match' || r.k === 'squad') {
      const skin = Y.mods[document.documentElement.dataset.uiskin];
      if (skin?.roomMark) html += skin.roomMark(S.data, key);
    }
    if (key === 'game' && live && Y.ovck) html += '<button type="button" class="v6ovck" data-ovck="1" title="경기 화면에 띄우는 것 고르기">👁 경기 오버레이<i>▾</i></button>';
    if (key === 'game' && live && Y.mcLay) { var ml = Y.mcLay(); html += '<select class="v6lay" data-mclay title="매치센터 배치 바꾸기 · 넓은 화면(가로 1900px 이상) · 좁으면 기본으로 보여요">' + [['', '배치: 기본'], ['cast', '배치: 큰 경기장'], ['grid', '배치: 3+3']]   /* lay-two-v1 (jacob 12-11 '바꿔도 딱히 달라지는게없음'): 큰 피치 only grew the pitch a little, so it went; a saved 'pitch' reads as 기본 */.map(function (o) { return '<option value="' + o[0] + '"' + (ml === o[0] ? ' selected' : '') + '>' + o[1] + (o[0] && ml === o[0] && window.innerWidth < (o[0] === 'cast' ? 1280 : 1900) ? ' (좁아서 기본)' : '') + '</option>'; }).join('') + '</select>'; }
    else if (key === 'game' && !live && Y.preLay) { var pl = Y.preLay(); html += '<select class="v6lay pl" data-prelay title="다음 경기 화면 배치 바꾸기">' + [['', '배치: 신문 1면'], ['classic', '배치: 기본 (예전)'], ['hub', '배치: 프리뷰 허브'], ['prog', '배치: 매치데이 프로그램'], ['board', '배치: 작전 보드']].map(function (o) { return '<option value="' + o[0] + '"' + (pl === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'
      + (pl === '' ? (function () { var lk = 'skin'; try { lk = localStorage.getItem('yagobi.v6.nplook') || 'skin'; } catch (e) { } return '<select class="v6lay pl" data-nplook title="다음 경기 화면 색 바꾸기">' + [['skin', '색: 먹빛 (스킨)'], ['opta', '색: 옵타'], ['paper', '색: 신문']].map(function (o) { return '<option value="' + o[0] + '"' + (lk === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'; })() : ''); }
    if (key === 'matches' && !on() && Y.schLay) { var sl = Y.schLay(); html += '<select class="v6lay pl" data-schlay title="일정 · 결과 배치 바꾸기">' + [['', '배치: 기본'], ['race', '배치: 시즌 레이스']].map(function (o) { return '<option value="' + o[0] + '"' + (sl === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'; }
    if(r.k==='play'&&inkOK(S.data))html+='<button type="button" data-club13>구단 본부</button>';
    var welc = false;
    try { welc = r.k === 'today' && localStorage.getItem('yagobi.welcome') === 'show'; } catch (e) {}
    var hk = key === '@report' ? key + (S.rvPage || 'home') : key;
    if (!preview && (howKey !== hk || welc)) {
      howKey = welc ? '' : hk;
      howOpen = !!(HOW[r.k] && !welc && !ownUi() && HOWF[r.k] === undefined);   // own-look: ?로만 열어요
      if (howOpen) {
        HOWF[r.k] = 'auto';
        try { localStorage.setItem('yagobi.v6.how', JSON.stringify(HOWF)); } catch (e) {}
      }
    }
    if (HOW[r.k]) html += '<button type="button" class="v6q' + (howOpen ? ' on' : '') + '" data-v6how="' + r.k + '" aria-controls="v6how" aria-expanded="' + howOpen + '" aria-label="방 안내" title="이 방에서 할 수 있는 것">?</button>';
    if (bar._h !== html) { bar.innerHTML = html; bar._h = html; }
    if (!preview) chips();
    var sb = $('v6sub'), sh = g && g[3] ? g[3].filter(function (m) { return has(m[0]) && (!hidden(m[0]) || m[0] === key); }).map(function (m) { return '<button type="button" data-v6tab="' + m[0] + '" class="' + (m[0] === key ? 'on' : '') + '">' + esc(String(label(m)).replace(/^[^\s가-힣A-Za-z0-9]+\s*/, '')) + '</button>'; }).join('') : '';
    // The book owns its chapter row.
    if (key === '@report') sh = '';
    if (!sb) { sb = document.createElement('div'); sb.id = 'v6sub'; sb.setAttribute('role', 'tablist'); bar.parentNode.insertBefore(sb, bar.nextSibling); }
    if (sb._h !== sh) { sb.innerHTML = sh; sb._h = sh; } sb.style.display = sh ? '' : 'none';
    var hw = $('v6how'), hh = howOpen ? '<b>' + esc(r.n) + '에서 할 수 있는 것</b>' + HOW[r.k].map(function (x, i) { return '<span><i>' + (i + 1) + '</i>' + esc(x) + '</span>'; }).join('') + (HOWQ[r.k] ? '<span class="v6how-q"><em>자주 묻는 것</em>' + HOWQ[r.k].map(function (q) { return '<button type="button" data-faq="' + q[0] + '">' + esc(q[1]) + '</button>'; }).join('') + '</span>' : '') + '<button type="button" data-v6how="' + r.k + '">접기</button>' : '';
    if(preview){if(hw)hw.style.display='none';return;}
    try {
      var HL = r.k === 'today' && key === 'now' && !welc ? Y.homeLine : null;
      // home-tasks-v1: what the 할 일 card already says is not said again in a line above it
      if (HL && document.querySelector('#view-now .ha-tasks')) { if (!NF.g) nfold(); if (NF.g && NF.g.card && (HL.lv === 'bad' || NF.g.ics.indexOf(HL.ic) >= 0)) HL = null; }
      if (HL) {
        var st = '<span class="v6st lv-' + esc(HL.lv || 'none') + (HL.who ? ' v6st-who" data-bfwho="' + esc(HL.ic) + '" role="button" tabindex="0" title="눌러서 누구인지 보기' : '') + '"><b>' + esc(HL.ic) + ' ' + esc(HL.t) + '</b>' + (HL.u ? ' · ' + esc(HL.u) : '') + (HL.fm ? ' · <em>' + esc(HL.fm) + '</em>' : '') + (HL.go ? ' <button type="button" class="v6st-go" data-v6tab="' + esc(HL.go) + '">' + esc(HL.gn) + ' ›</button>' : '') + '</span>';
        if (on() && document.getElementById('v6alerts')) { if (NF.hl !== st) { NF.hl = st; nfold(); } }
        else hh = hh ? hh.replace('<b>' + esc(r.n) + '에서 할 수 있는 것</b>', st + '<b class="v6st-sep">' + esc(r.n) + '에서 할 수 있는 것</b>') : st;
      } else if (NF.hl) { NF.hl = ''; nfold(); }
    } catch (e) { }
    if (!hw) { hw = document.createElement('div'); hw.id = 'v6how'; }
    if (hw.parentNode !== bar.parentNode || hw.previousSibling !== bar) bar.parentNode.insertBefore(hw, bar.nextSibling);
    if (hw._h !== hh) { hw.innerHTML = hh; hw._h = hh; }
    if (hw.style.display !== (hh ? '' : 'none')) hw.style.display = hh ? '' : 'none';
  }
  // Sum legacy badges by room.
  function count(k) {
    var R = ROOMS.find(x => x.k === k), o = { n: 0, w: 0, t: '' }; if (!R) return o;
    flat(R).forEach(function (t) {
      var v = t[0].split('@')[0], d = document.querySelector('#subs .sub[data-view="' + v + '"] .nv-new'); if (!d || t[0].indexOf('@') > 0) return;
      var x = parseInt(d.textContent, 10) || 1, w = /f0b23c/i.test(d.getAttribute('style') || '') || /rgb\(240, 178, 60\)/.test(d.style.background || '');
      if (w) o.w += x; else o.n += x; o.t += (o.t ? ' · ' : '') + t[1] + ' ' + x;
    });
    return o;
  }
  // nfold-v1 · Fold home notices via classes. Each module keeps its own DOM position.
  var NF = { mo: null, t: 0 };
  function nfClick(e) {
    var bar = $('v6alerts');
    if (e.target.closest?.('[data-nfbell]')) { e.stopPropagation(); try { Y.qol.alarm('tasks'); } catch (er) { } return; }
    var ib = e.target.closest?.('[data-nfins]'); if (ib) { NF.insOpen = !NF.insOpen; if (bar) bar._h = ''; nfold(); return; }
    var t = e.target.closest?.('[data-nfi], [data-nfall]'); if (!t) return;
    if (t.hasAttribute('data-nfall')) { document.body.classList.toggle('nf-open'); NF.one = null; }
    else { var x = (NF.list || [])[+t.getAttribute('data-nfi')]; document.body.classList.remove('nf-open'); NF.one = NF.one === x ? null : x; }
    if (bar) bar._h = ''; nfold();
  }
  function nfold() {
    var v = $('view-now'), bar = $('v6alerts');
    var list = [];
    if (v && S.view === 'now') {
      var stop = v.querySelector(':scope > .pk, :scope > .wh, :scope > .nb, :scope > .ih, :scope > .fcho, :scope > .nvh, :scope > .cph, :scope > .own-wait, :scope > .prs-wait, :scope > .h642, :scope > .card.hh, :scope > .gx7-today, :scope > .card.today, :scope > .card.livematch, :scope > .cols, :scope > .card.brief, :scope > .g61');
      for (var e = v.firstElementChild; e && e !== stop; e = e.nextElementSibling) if (e.tagName !== 'STYLE' && e.tagName !== 'SCRIPT' && e.id !== 'ys-check' && !e.matches('[data-nav="nsp@plan"],.ycfront,.locker-home,.mp-cover,.yb-welcome,.pm-home,.cap-box,.rr-bar,.yf') && !e.querySelector(':scope > .yb-welcome') && !e.hidden && (e.textContent || '').trim()) list.push(e);
      v.querySelectorAll(':scope > .nf').forEach(function (x) { if (list.indexOf(x) < 0) x.classList.remove('nf'); });
      if (!NF.mo && window.MutationObserver) { NF.mo = new MutationObserver(function () { if (NF.t) return; NF.t = requestAnimationFrame(function () { NF.t = 0; nfold(); }); }); NF.mo.observe(v, { childList: true }); }
    }
    var INS = []; if (v && S.view === 'now') { try { INS = Y.insFacts ? Y.insFacts(S.data) || [] : []; } catch (e) { INS = []; } }
    document.body.classList.toggle('nf-insb', !!INS.length);
    // home-tasks-v1: one list feeds the 홈 card, this count and the 알림함 (grouped by reason, as task-one-v1 did)
    var G = NF.g = Y.tasksSync ? Y.tasksSync(S.data) : null;
    var preL = S.data && (S.data.seasonComplete || S.data.phase === 'review') ? '확인할 일 ' : '다음 경기 전 ';   // end-strip-v1: no next match once the season is over
    var gN = G ? G.now : 0, gP = G ? G.pre : 0, card = !!(G && G.card && v && S.view === 'now');
    if (document.body.classList.contains('v6')) {
      fixture(S.data);
      var tasks = $('v6Tasks'), total = String(gN + gP);
      if (tasks && G) {
        if (tasks.textContent !== total) tasks.textContent = total;
        var tip = '지금 처리 ' + gN + '건 · ' + preL + gP + '건';
        if (tasks.parentNode.title !== tip) {
          tasks.parentNode.title = tip;
          tasks.parentNode.setAttribute('aria-label', '할 일 ' + total + '건 · ' + tip);
        }
      }
    }
    // cnt-quiet-v1 (Fable 12-12): the 알림함 counts stay on quiet days
    var cntKeep = !card && (gN || gP) && v && S.view === 'now' && !liveKey();   // only on 홈 outside a live match (the half-time sheet needs the room)
    if (list.length < 2 && !INS.length && !cntKeep) { var sl0 = document.querySelector('#view-now .ha-tasks .hat-n'); if (sl0 && sl0._h) { sl0.innerHTML = ''; sl0._h = ''; } list.forEach(function (x) { x.classList.remove('nf'); }); if (bar) bar.remove(); document.body.classList.remove('nf-has'); return; }
    var fold = list.length >= 2; if (!fold) { list.forEach(function (x) { x.classList.remove('nf'); }); list = []; }
    list.forEach(function (x) { if (!x.classList.contains('nf')) x.classList.add('nf'); });
    if (NF.one && list.indexOf(NF.one) < 0) NF.one = null;
    var allOpen = document.body.classList.contains('nf-open');
    list.forEach(function (x) { x.classList.toggle('nf-show', !allOpen && x === NF.one); });
    const chipTxt = x => {
      const h=x.querySelector('b,h4,h3,.yq-sec,strong');
      const short=t=>String(t||'').trim().replace(/^[^\wㄱ-힣]+/,'').split(/\s*[·|]\s*|\n/)[0].trim();
      const head=x.querySelector('.yq-pins0') && !x.querySelector('.yq-resume')?'숫자 고정하기':short((h||x).textContent);
      const sub=short(x.id==='v6news'?x.querySelector(':scope > button')?.textContent:x.querySelector('.yq-resume span')?.textContent);
      return '<b>'+esc(head && head.length<=14?head:'소식 보기')+'</b>'+(sub && sub!==head && sub.length<=10?'<small>'+esc(sub)+'</small>':'');
    };
    var insTx = function (h) { return String(h || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(); };
    var insH = INS.length ? '<span class="nf-ins' + (NF.insOpen ? ' on' : '') + '"><b>💡 인사이트</b><span class="nf-it">' + esc(insTx(INS[0][1])) + '</span>' + '<button type="button" class="nf-ia" data-nfins="1" aria-expanded="' + !!NF.insOpen + '">' + (NF.insOpen ? '접기 ▴' : '전부 보기 ' + INS.length + ' ›') + '</button>'
      + (NF.insOpen ? '<div class="nf-insp">' + INS.map(function (f) { return '<p><span>' + f[0] + '</span> ' + f[1] + '</p>'; }).join('') + '</div>' : '') + '</span>' : '';
    var cnt = !card && (gN || gP) ? '<button type="button" class="nf-cnt" data-nfbell="1" title="알림함에서 지금 처리할 일 보기">' + (gN ? '<span class="nf-g1">오늘 할 일 ' + gN + '건</span>' : '') + (gP ? '<span class="nf-g2">' + preL + gP + '건</span>' : '') + '<em>알림함 →</em></button>' : '';
    var html = (NF.hl ? '<span class="nf-hl">' + NF.hl + '</span>' : '') + (fold ? '<button type="button" class="nf-c nf-n" data-nfall="1" aria-expanded="' + allOpen + '">소식 ' + list.length + '개 ' + (allOpen ? '접기 ▴' : '펼치기 ▾') + '</button><span class="nf-chips">' + list.slice(0,2).map(function (x, i) { return '<button type="button" class="nf-chip' + (!allOpen && x === NF.one ? ' on' : '') + '" data-nfi="' + i + '" aria-pressed="' + (!allOpen && x === NF.one) + '">' + chipTxt(x) + '</button>'; }).join('') + '</span>'
      : '') + insH + cnt;
    // home-tasks-v1: with the 할 일 card on 홈 and nothing but folded news left, the line above goes away and its button sits in the card
    var slot = card && document.querySelector('#view-now .ha-tasks .hat-n'), inCard = slot && fold && !INS.length && !NF.hl;
    if (slot) { var sh = inCard ? '<button type="button" data-nfall="1" aria-expanded="' + allOpen + '">소식 ' + list.length + '개 ' + (allOpen ? '접기 ▴' : '펼치기 ▾') + '</button>' : ''; if (slot._h !== sh) { slot.innerHTML = sh; slot._h = sh; slot.onclick = nfClick; } }
    if (inCard) { NF.list = list; if (bar) bar.remove(); document.body.classList.add('nf-has'); return; }
    if (!bar) { bar = document.createElement('div'); bar.id = 'v6alerts'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', '알림');
      bar.onclick = nfClick; }
    NF.list = list;
    if (bar.parentNode !== v.parentNode || bar.nextSibling !== v) v.parentNode.insertBefore(bar, v);
    if (bar._h !== html) { bar.innerHTML = html; bar._h = html; }
    document.body.classList.add('nf-has');
  }
  // 클럽하우스 소식: one quiet line on 홈 > 오늘, only when something is waiting (never a toast, never during our match)
  function news(live) {
    var v = !live && (S.view==='now' || S.view==='matches') && $('view-' + S.view), old = $('v6news'); if (!v) { if (old) old.remove(); return; }
    var items = [], d = S.data || {}, lab = '클럽하우스 소식';
    if (!live && S.view === 'matches' && !on()) {
      // Match report to clubhouse.
      try { var p = (d.recent || [])[0], tp = p && Date.parse(p.date), tn = Date.parse(Y.topDate ? Y.topDate(d) : d.gameDate); if (p) { lab = (tn - tp <= 864e5 ? '방금 경기' : '지난 경기 ' + esc(p.opp || '')) + ' · 클럽하우스'; items.push('<button type="button" data-v6tab="story">📰 신문</button>', '<button type="button" data-v6tab="cards">🎴 카드</button>', '<button type="button" data-v6tab="fans">📣 팬 반응</button>'); } } catch (e) { }
    }
    if (!live && S.view === 'now') {
      try { var g = (d.next || [])[0], t0 = Date.parse(Y.topDate ? Y.topDate(d) : d.gameDate), t1 = g && Date.parse(g.date); if (g && t1 - t0 >= 0 && t1 - t0 <= 864e5) items.push('<button type="button" data-npopen="1">📰 내일 경기 신문 도착</button>'); } catch (e) { }
      // yc-quiet-v1: coins stay inside 클럽하우스 (its own badge), not on 홈
      try { var tl = Y.mods?.tale?.newsItems ? Y.mods.tale.newsItems(d) : []; (tl || []).slice(0, 2).forEach(function (x) { if (typeof x === 'string' && x) items.push(x); }); } catch (e) { } // 재미 2탄 마일스톤 (mod-tale)
      try { var tp = Y.tfPost ? Y.tfPost.items(d) : []; if (tp && tp.length) { lab = '📸 이적 확정 · 포스터'; items = tp.concat(items); } } catch (e) { }   // tf-post-v1: the day's moves lead the line (its label names them in the 알림 chip)
      try { var c = document.querySelector('#subs .sub[data-view="cards"] .nv-new'); if (c) items.push('<button type="button" data-v6tab="cards">🎴 새 카드<i>' + esc(c.textContent) + '</i></button>'); } catch (e) { }
    }
    var tz = ''; if (!live && S.view === 'now') { try { tz = Y.brief && Y.brief.introSeg ? Y.brief.introSeg() || '' : ''; } catch (e) { tz = ''; } }   // pol-home-v2: 진행 템포 joins this line
    if (tz && !items.length) tz = tz.replace('class="v6n-tempo"', 'class="v6n-tempo only"').replace(/<\/span>$/, '<small>경기 뒤 팝업이 많아 진행이 끊기면 ‘빠른’ · 고르면 이 줄은 사라지고 설정에 남아요</small></span>');
    var html = (items.length ? '<b>' + lab + '</b>' + items.join('') : '') + tz;
    if (!html) { if (old) old.remove(); return; }
    if (!old) { old = document.createElement('div'); old.id = 'v6news'; old.className = 'v6news'; }
    // Keep #yb-wrap first across refreshes.
    var anchor = v.firstChild;
    if (S.view === 'now' && anchor && anchor.id === 'yb-wrap') anchor = anchor.nextSibling;
    if (old !== anchor) v.insertBefore(old, anchor);
    if (old._h !== html) { old.innerHTML = html; old._h = html; }
  }
  // fmtab-v1 · Load FM tables on demand. Omit duplicate fixtures and the home table.
  var FMT = { predict: ['league', {}, '순위표 (FM 순서)', 1, 'top'], matches: ['fixtures', { limit: 6, one: 1 }, '일정 · 결과 (FM 순서)', 1, 'top'], squad: ['squad', {}, '선수 목록 (FM 순서)', 0, 'top'] }, FML = 0;
  // Lite opens tables until the user folds them.
  function fmtOpen(v) { var d0 = !!FMT[v][3] || layout() === 'lite'; try { var x = localStorage.getItem('yagobi.v6.fmt.' + v); return x == null ? d0 : x === '1'; } catch (e) { return d0; } }
  function fmt() {
    var old = $('v6fmt'), c = on() && S.mode === 'live' && !(S.view === 'predict' && (document.querySelector('#view-predict .fsee,#view-predict .mod-wait') || Y.mods.prs && Y.mods.prs.on(S.data))) && !(S.view === 'squad' && S.sqTab !== 'list') && S.view !== 'matches' && FMT[S.view], v = c && $('view-' + S.view), d = S.data;
    if (!c || !v || !d) { if (old) old.remove(); return; }
    if (!Y.mods?.fmtab) { if (!FML && Y.loadMod) { FML = 1; try { Y.loadMod('fmtab', function () { fmt(); }); } catch (e) { } } return; }
    var op = fmtOpen(S.view); try { if (S.view === 'predict' && Y.prsSeason && Y.prsSeason(d) && localStorage.getItem('yagobi.v6.fmt.predict') == null) op = false; } catch (e) { }   // prs-v1: before the first league game the 0-point table folds under the season preview
    var sig = S.view + '|' + (d.version || '') + '|' + (d.gameDate || '') + '|' + op + '|' + document.body.classList.contains('yl') + '|' + (d.capaMode || 0) + '|' + (function () { try { return localStorage.getItem('yagobi.sq.capav') || 0; } catch (e) { return 0; } })();   // capa-scout-v1: CA/PA 칸 켜고 끄면 바로
    if (!old) { old = document.createElement('details'); old.id = 'v6fmt'; old.className = 'card v6fmt'; old.style.order = '-1'; } // 스쿼드처럼 order 로 줄 세우는 화면에서도 맨 위
    if (old._sig !== sig) {
      var h = ''; if (op) { try { h = Y.mods.fmtab.table(c[0], d, c[1]); } catch (e) { h = ''; } }
      if (op && !h) { old.remove(); old._sig = ''; return; }
      old.open = op; old.innerHTML = '<summary>' + esc(c[2]) + '<small>FM 순서 · 야고비 숫자 더함</small></summary><div class="v6fmt-b">' + h + '</div>'; old._sig = sig;
      if (c[0] === 'fixtures') old.querySelectorAll('.fmt-rs, .fmt-h').forEach(function (x) { if (x.classList.contains('fmt-rs') || /지난 결과/.test(x.textContent)) x.remove(); else if (/다가오는 경기/.test(x.textContent)) x.remove(); });
    }
    var pr = $('v6fmtpair'); if (pr && pr.parentNode === v && old.parentNode === pr) old = pr;   // bud-side-v1: the pair moves as one
    var at = c[4] === 'end' ? null : ($('v6news') && $('v6news').parentNode === v ? $('v6news').nextSibling : v.firstChild);
    // yu5-matches-v1: keep the FM table after the strip, including its lazy placeholder.
    if (S.view === 'matches') { var strip = v.querySelector(':scope > .yu5-matches'); if (strip) at = strip.nextSibling; }
    if (old.parentNode !== v || (at ? old.nextSibling !== at && old !== at : v.lastChild !== old)) v.insertBefore(old, at);
    if (S.view === 'squad') try { budPair(v); } catch (e) { }
  }
  function budPair(v) {
    var fm = $('v6fmt'), bu = v.querySelector('.d10-bu'); if (!fm || !bu) return;
    var pr = $('v6fmtpair'), home = $('v6buhome');
    if (!fm.open) { if (home && bu.parentNode === pr) home.parentNode.insertBefore(bu, home); return; }   // list folded: the budget goes back to its own place
    if (!pr) { pr = document.createElement('div'); pr.id = 'v6fmtpair'; pr.className = 'v6fmt-pair'; }
    if (fm.parentNode !== pr) { fm.parentNode.insertBefore(pr, fm); pr.appendChild(fm); }
    if (bu.parentNode !== pr) { if (!home || !v.contains(home)) { home = document.createElement('i'); home.id = 'v6buhome'; home.hidden = true; } bu.parentNode.insertBefore(home, bu); pr.appendChild(bu); }
  }
  document.addEventListener('click', function (e) {
    var tr = e.target.closest?.('#v6fmtpair #v6fmt tbody tr'); if (!tr) return; var nm = tr.querySelector('td.tm'); if (!nm || !(Y.mods && Y.mods.desk10 && Y.mods.desk10.budPick)) return;
    document.querySelectorAll('#v6fmtpair #v6fmt tr.bp-on').forEach(function (x) { x.classList.remove('bp-on'); }); tr.classList.add('bp-on'); Y.mods.desk10.budPick(nm.textContent.trim());
  });
  // Add the layout row when settings opens.
  function setRow() {
    var g = on() && document.querySelector('.st-ov #st-look .st-grid'); if (!g) return;
    var r = $('v6layrow');
    if (!r) { r = document.createElement('div'); r.id = 'v6layrow'; r.className = 'st-opt'; r.setAttribute('data-sttxt', '화면 모양 레이아웃 야고비 lite fm 느낌'); r.innerHTML = '<span class="st-ol"><b>화면 모양</b><small>Lite = FM처럼 표를 촘촘하게 보여 줘요</small></span><div class="seg"><button type="button" data-v6lay="yg">야고비</button><button type="button" data-v6lay="lite">야고비 Lite (FM 느낌)</button></div>'; g.insertBefore(r, (g.classList.contains('st-quick') ? g.children[2] : g.firstChild) || null); }
    var mp = $('v6posrow');
    if (!mp) { mp = document.createElement('div'); mp.id = 'v6posrow'; mp.className = 'st-opt'; mp.setAttribute('data-sttxt', '메뉴 자리 위쪽 왼쪽 상단 사이드바 옆 방 메뉴 원래대로 예전'); mp.innerHTML = '<span class="st-ol"><b>메뉴 자리</b><small>먹빛 테마의 방 메뉴를 맨 윗줄이나 왼쪽에 둬요</small></span><div class="seg"><button type="button" data-v6pos="top">위쪽</button><button type="button" data-v6pos="left">왼쪽</button></div>'; r.parentNode.insertBefore(mp, r.nextSibling); }
    mp.querySelectorAll('[data-v6pos]').forEach(function (x) { var y = x.getAttribute('data-v6pos') === menuPos(); x.classList.toggle('on', y); x.setAttribute('aria-pressed', y); });
    r.querySelectorAll('[data-v6lay]').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-v6lay') === layout()); });
  }
  if (window.MutationObserver) new MutationObserver(function (ms) { for (var i = 0; i < ms.length; i++) for (var j = 0; j < ms[i].addedNodes.length; j++) { var n = ms[i].addedNodes[j]; if (n.classList && n.classList.contains('st-ov')) { try { setRow(); } catch (e) { } return; } } }).observe(document.body, { childList: true });
  // first time on: a 30-second note, once
  function tour() {
    try { if (localStorage.getItem('yagobi.v6.tour')) return; localStorage.setItem('yagobi.v6.tour', '1'); if (localStorage.getItem('yagobi.welcome') === 'show') return; } catch (e) { return; }   // welcome-v1: a new user never had the old menu
    if(S.pmHeld || document.querySelector('.celebrate') || ownUi())return;   // own-look-v1: the note describes the left menu
    var t = document.createElement('div'); t.id = 'v6tour'; t.setAttribute('role', 'dialog');
    t.innerHTML = '<h4>메뉴가 방 7개로 바뀌었어요</h4><ul><li>' + (inkTop() ? '맨 윗줄 ' : '왼쪽 ') + '<b>홈 · 매치센터 · 선수단 · 분석실 · 이적시장 · 기록실</b>' + (inkTop() ? ' · ' : ', 맨 아래 ') + '<b>클럽하우스</b></li><li>방 안의 화면은 위쪽 탭으로 골라요</li><li><kbd>1</kbd>~<kbd>7</kbd> ' + (inkTop() ? '왼쪽부터' : '위에서부터') + ' 차례로 · <kbd>[</kbd> <kbd>]</kbd> 탭 넘기기 · 글자 단축키(G, M…)는 그대로</li><li>위쪽 <b>' + (REL ? '예전 메뉴로' : '6 미리보기 켜짐') + '</b>를 누르면 언제든 예전 메뉴로 돌아가요</li></ul><button type="button" data-v6tourx="1">알겠어요</button>';
    document.body.appendChild(t);
  }
  function layout() { try { return localStorage.getItem('yagobi.layout') === 'lite' ? 'lite' : 'yg'; } catch (e) { return 'yg'; } }
  function sheetRetry(n, id, k) {
    var l = $(id); if (!l) return; if (k >= 4) { l.disabled = true; try { if (YG.diag) YG.diag('rooms', n + '.css failed 5 times'); } catch (e) { } sheetInline(n, id); return; }
    setTimeout(function () { var o = $(id); if (!o) return; var x = document.createElement('link'); x.id = id; x.rel = 'stylesheet'; x.href = '/' + n + '.css?b=' + encodeURIComponent(window.BUILD_TAG || '') + '&r=' + (k + 1) + '.' + Date.now();
      x.onerror = function () { sheetRetry(n, id, k + 1); }; x.onload = function () { sheetCheck(n, id); }; o.parentNode.replaceChild(x, o); }, [1000, 3000, 8000, 20000][k]);
  }
  function sheetOk(l) { try { return !!(l && !l.disabled && l.sheet && l.sheet.cssRules && l.sheet.cssRules.length > 0); } catch (e) { return false; } }
  function sheetInline(n, id) {
    if ($(id + '-inl')) return;
    try {
      fetch('/' + n + '.css?b=' + encodeURIComponent(window.BUILD_TAG || '') + '&i=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.text(); }).then(function (t) {
        if ($(id + '-inl') || !$(id)) return;
        if (!t || t.length < 200 || /^\s*</.test(t)) { try { if (YG.diag) YG.diag('rooms', n + '.css inline: no css (' + (t || '').length + ')'); } catch (e) { } return; }
        var st = document.createElement('style'); st.id = id + '-inl'; st.textContent = t; var l = $(id); l.parentNode.insertBefore(st, l.nextSibling);
        try { if (YG.diag) YG.diag('rooms', n + '.css inlined (' + t.length + ')'); } catch (e) { }
      }).catch(function () { });
    } catch (e) { }
  }
  function sheetCheck(n, id) { var l = $(id); if (l && !sheetOk(l)) sheetInline(n, id); }
  function sheet(n, want) {
    var id = 'v6s-' + n, l = $(id);
    if (want && !l) { l = document.createElement('link'); l.id = id; l.rel = 'stylesheet'; l.href = '/' + n + '.css?b=' + encodeURIComponent(window.BUILD_TAG || ''); l.onerror = function () { sheetRetry(n, id, 0); }; l.onload = function () { sheetCheck(n, id); }; document.head.appendChild(l); setTimeout(function () { sheetCheck(n, id); }, 15000); }
    else if (!want && l) { l.remove(); var si = $(id + '-inl'); if (si) si.remove(); }
  }
  // Share YG.winOddsFor with the odds chart.
  var SB = { ld: 0 };
  // The slim board supports purchased styles.
  function sbBig() { try { var v = localStorage.getItem('yagobi.v6.sbbig'); return v === '1'; } catch (e) { return false; } }
  // sb-hero-v1 · Default to the large board.
  function sbHero() { try { return localStorage.getItem('yagobi.v6.sbstyle') !== 'slim'; } catch (e) { return true; } }
  // big-pitch-v1: the board joins the flow under it only in its default look (a bought skin, 띠 판 and 반반 판 keep their own frame)
  function sbLk() { try { return localStorage.getItem('yagobi.sbhlook2') || (localStorage.getItem('yagobi.sbhlook') === 'half' ? 'half' : 'fm'); } catch (e) { return 'fm'; } }
  function slim() {
    var v = $('view-game'), d = S.data, m = d && d.liveMatch && d.liveMatch.match, hero = v && v.querySelector('.mtc-sb');
    var want = on() && !!hero && !!m && m.live && !m.done && !sbBig();
    document.body.classList.toggle('vw-live', !!(on() && S.view === 'game' && m && m.live && !m.done));   // paper-w-v1: the live match keeps the whole window
    document.body.classList.toggle('sbslim', want); document.body.classList.toggle('sbhero', want && sbHero()); document.body.classList.toggle('mcbig', want && sbHero() && !!v.querySelector('.cb-flow') && !v.querySelector('.hts2') && !document.body.classList.contains('ysw-sbst') && !/^(bar|half)$/.test(sbLk()));   // mc-desk-v1: 큰 점수판 2 아래 배치 (CSS는 mod-sbslim 안)
    var host = $('sbSlim'), tg2 = $('sbBigT'), show = on() && S.view === 'game' && !!hero && !!m && m.live && !m.done;
    if (show) {
      if (!host) { host = document.createElement('div'); host.id = 'sbSlim'; host.className = 'sbs'; v.parentNode.insertBefore(host, v); if (Y.sbSlim) Y.sbSlim._S.sig = ''; }
      if (!tg2) { tg2 = document.createElement('button'); tg2.type = 'button'; tg2.id = 'sbBigT'; tg2.className = 'sbs-bigt'; v.parentNode.insertBefore(tg2, v); }
      tg2.textContent = sbBig() ? '새 점수판으로' : sbHero() ? '작은 점수판으로' : '큰 점수판으로'; host.style.display = want ? '' : 'none';
    } else { if (host) host.remove(); if (tg2) tg2.remove(); return; }
    if (!want) return;
    if (!Y.sbSlim) { if (!SB.ld) { SB.ld = 1; var sc = document.createElement('script'); sc.src = '/mod-sbslim.js'; sc.onload = function () { slim(); }; document.head.appendChild(sc); } return; }
    var wp = null;
    try { var mh = !!m.mineHome, f = Y.winOddsFor(d, m, mh), t = (Y.mcMinute && Y.mcMinute(m)) || 0, hs = +m.hs || 0, as = +m.as || 0, xs = function (k) { var x = m[k] && m[k].ExpectedGoals; return typeof x === 'number' ? x : null; };
      var o = f(mh ? hs : as, mh ? as : hs, t, mh ? xs('hStats') : xs('aStats'), mh ? xs('aStats') : xs('hStats'));
      wp = mh ? { w: o.w * 100, d: o.d * 100, l: o.l * 100 } : { w: o.l * 100, d: o.d * 100, l: o.w * 100 }; } catch (e) { wp = null; }
    var op = { winP: wp, sq: d.squad || null, comp: m.comp || '' };   // bc-goals-v1: season goal counts · bc-board-v1: competition tab
    if (sbHero()) {
      op.hero = true; op.comp = m.comp || '';
      try { var tb = (d.table || []), fr = function (n) { for (var i = 0; i < tb.length; i++) if (tb[i] && tb[i].team === n) return { pos: tb[i].pos, form: tb[i].form }; return null; }, th = fr(m.home), ta = fr(m.away); if (th || ta) op.tab = { h: th, a: ta }; } catch (e) { }
      var gd = String(d.gameDate || m.date || '').replace(/-/g, '.'); op.line = (gd ? gd + ' · ' : '') + (m.mineHome ? '홈' : '원정');
      try { var ca = Y.cupAggOf && Y.cupAggOf(d, Object.assign({ live: true }, m)); if (ca) op.agg = ca; } catch (e) { }   // cup-agg-v1: 2nd leg 합계 on the big board
      try { var gp = v.querySelector('.gm-pause'); if (gp && !gp.hidden) op.pause = (gp.firstChild && gp.firstChild.nodeType === 3 ? gp.firstChild.nodeValue : gp.textContent).replace(/[^\uAC00-\uD7A3\s]/g, '').trim() || '일시정지'; } catch (e) { }
      try { var fl = v.querySelector('.dk-srcl'), fr = v.querySelector('.dk-srcr'); if (fl && fl.innerHTML) op.fl = fl.innerHTML; if (fr && fr.innerHTML) op.fr = fr.innerHTML; } catch (e) { }   // mc-desk-v3: 점수판 양옆 = 경기 기록 · 교체 체크
      try { var gsm = v.querySelector('.gs-mc'); op.gs = gsm ? gsm.innerHTML : ''; } catch (e) { }   // gs-top-v1: the goal strip rides in the board's top row
      try { var cb = v.querySelector('.mtc-sb .sbx-co .co-b'), cp = cb?.querySelector('p'), ct = cb?.querySelector('b small'), cc = cb?.querySelector('.co-cat'), cn = cb?.querySelector('.co-nx'); var cx = cp ? cp.textContent.trim().replace(/(^|\s)\p{Extended_Pictographic}\uFE0F?(?=[^\s\uFE0F\u200D])/gu, '$1') : '', cw = ct ? ct.textContent.trim() : ''; if (cc && cw && cc.textContent.indexOf(cw) >= 0) cw = ''; if (cx) op.co = [cw, cx, cc ? cc.textContent.trim() : '', cc ? (cc.getAttribute('data-tone') || '') : '', cn ? cn.textContent.trim() : '']; } catch (e) { }
    }
    try { Y.sbSlim.render(host, m, op); } catch (e) { }
    try { if (op.co && op.co[1]) { var k0 = op.co[1].replace(/\s+/g, '').slice(0, 24); document.querySelectorAll('.co-toast').forEach(function (t) { if (k0 && (t.textContent || '').replace(/\s+/g, '').indexOf(k0) >= 0) t.remove(); }); } } catch (e) { }
  }
  let pending;
  function cancel() {
    if(pending){
      const v=pending.prev;
      if(v && !document.querySelector('.view.on'))v.classList.add('on');
      $('main')?.classList.remove('room-loading');
      pending.remove(); pending=null;
    }
  }
  // Paint navigation before a slow, synchronous panel. Never empty a cached view.
  function go(key) {
    cancel();
    const r=roomOf(key), bar=$('v6bar');
    if(!bar || !r || key==='shop' || key===curKey() || !S.data) return enter(key);
    const node=document.createElement('div');
    node.id='roomWait';
    node.setAttribute('role','status');
    node.textContent=r.n+' 여는 중…';
    pending=node;
    const run=()=>{ if(pending===node){cancel();enter(key);} };
    try {
      for(const b of $('v6rooms').querySelectorAll('.sub')) b.classList.toggle('on',b.dataset.v6room===r.k);
      head(bar,key,r,!!liveKey(),true);
      node.prev=document.querySelector('.view.on');
      node.prev?.classList.remove('on');
      bar.parentNode.insertBefore(node,bar.parentNode.querySelector('.view'));
      node.parentNode.classList.add('room-loading');
      window.scrollTo(0,0);
      requestAnimationFrame(()=>setTimeout(run,0));
    } catch(e) {run();}
  }
  function enter(key) { if (key === '@report') { if (Y.reviewOpen) { Y.reviewOpen('home', 'live'); setTimeout(draw, 0); return; } var rb = document.querySelector('.mode[data-mode="report"]'); if (rb) rb.click(); setTimeout(draw, 0); return; } if (key === 'shop') { try { Y.navGo('ach'); } catch (e) { } var b = document.querySelector('[data-hub="shop"]'); if (b) b.click(); else { try { window.YG.shop.open(''); } catch (e) { } } return; } try { Y.navGo(key==='scout' && S.scTab==='cmp'?'scout@today':key); } catch (e) { draw(); } }
  function openRoom(k) {
    var r = ROOMS.find(x => x.k === k); if (!r) return;
    if (k === 'data') return go('insights');
    if (k === 'rec' && has('lobby') && !hidden('lobby')) { go('lobby'); return; }
    S.v6rm=k;
    var last = norm(LAST[k]), first = flat(r).find(t => has(t[0]) && t[0] !== 'shop' && !hidden(t[0]));
    try { var dd = S.data || {}, sk = String(dd.career || dd.club || '') + '|' + String(dd.season || dd.gameDate || '').slice(0, 9); if (k === 'buy' && has('nsp') && dd.seasonComplete && (LAST.nspSeen || {})[sk] !== 1) { var NS0 = LAST.nspSeen && typeof LAST.nspSeen === 'object' ? LAST.nspSeen : {}; NS0[sk] = 1; var ks = Object.keys(NS0); if (ks.length > 40) delete NS0[ks[0]]; LAST.nspSeen = NS0; try { localStorage.setItem('yagobi.v6.last', JSON.stringify(LAST)); } catch (e) { } go('nsp'); return; } } catch (e) { }
    if (k === 'play' && (!last || last === 'story') &&
        !(S.data?.recent || []).some(g=>g && g.gf != null) && !S.data?.paper?.headline) {
      const alt=['cards','ach'].find(t=>has(t) && !hidden(t));
      if (alt) return go(alt);
    }
    go(last && roomOf(last) === r && has(last) && last !== 'shop' ? last : first ? first[0] : 'now');
  }
  function step(dir) {
    var r = roomOf(curKey()); if (!r) return;
    if (r.k === 'rec') {
      var key = curKey(), tabs = r.tabs.filter(function (t) { return gShow(t, key); });
      if (!tabs.length) return;
      var next = tabs[(tabs.indexOf(grp(r, key)) + dir + tabs.length) % tabs.length];
      go(next[0] === '@report' ? '@report' : gGo(next));
      return;
    }
    var T = flat(r).filter(function (t) { return has(t[0]) && t[0] !== 'shop' && !hidden(t[0]); }).map(function (t) { return t[0]; }), i = T.indexOf(curKey());
    if (i < 0) i = 0; go(T[(i + dir + T.length) % T.length]);
  }
  // 홈과 같은 일정만 사용한다. 시각이 없는 일정에는 요일까지만 표시한다.
  function fixture(d) {
    var b = $('v6Next'); if (!b || !d) return;
    var date = String(Y.topDate(d) || '').slice(0, 10), m = d.liveMatch && d.liveMatch.match;
    var active = m && m.live && !m.done && !/^\s*full\s*-?\s*time\s*$/i.test(m.period || '');
    var game = !S.noClub && d.club && !d._nxHeld && !d.seasonComplete && d.phase !== 'review' &&
      ([Y.nextAny(d)].concat(d.next || [])).find(g => g && g.opp && (!g.date || String(g.date).slice(0, 10) >= date));
    var day = game && String(game.date || '').slice(0, 10);
    var clock = game && /^([01]?\d|2[0-3]):[0-5]\d$/.test(game.time) ? game.time : '';
    var key = active ? 'live' : game ? [day, clock, game.opp, game.home, game.comp, date].join('|') : 'none';
    if (b._fixture === key) return;
    b._fixture = key;
    b.hidden = !active && !game;
    if (b.hidden) return;
    var when = '일정 미정';
    if (/^\d{4}-\d{2}-\d{2}$/.test(day) && Number.isFinite(Date.parse(day))) {
      var dt = new Date(day + 'T00:00:00Z');
      when = day === date ? '오늘' : (dt.getUTCMonth() + 1) + '.' + dt.getUTCDate() + '(' + '일월화수목금토'[dt.getUTCDay()] + ')';
    }
    if (clock) when += ' ' + clock;
    var where = game && typeof game.home === 'boolean' ? (game.home ? '홈' : '원정') : '';
    b.title = active ? '매치센터 · 경기 중' : ['매치센터 · 일정과 결과', game.comp, when, game.opp, where].filter(Boolean).join(' · ');
    b.innerHTML = icon('match') + (active ? '<strong>경기 중</strong> 매치센터' :
      '<span class="v6-next-label">다음 경기</span> <time>' + esc(when) + '</time> · <strong>' + esc(game.opp) + '</strong>' + (where ? ' <small>' + where + '</small>' : ''));
  }
  // 메뉴로 옮길 때 원본 버튼과 연결을 보존한다.
  var MORE = ['yqNav', 'soundBtn', 'coachOn', 'pinBtn', 'miniOn', 'sideOn', 'rfBtn', 'helpBtn', 'wnBtn', 'fbBtn', 'lvBtn', 'verPill', 'aiChip', 'achPopBtn', 'ybDoor'], PH = {};
  function closeMore(focus) {
    var p = $('v6morep'), b = $('v6moreb'); if (!p || p.hidden) return;
    p.hidden = true; b.setAttribute('aria-expanded', 'false');
    if (focus) b.focus();
  }
  function more() {
    var o = on(), m = $('v6more'), bar = $('v6tg') && $('v6tg').parentNode; if (!bar) return;
    if (o && !m) {
      m = document.createElement('span'); m.id = 'v6more'; m.innerHTML = '<button type="button" class="ghost" id="v6moreb" aria-haspopup="true" title="나머지 버튼">⋯</button><div id="v6morep" role="menu" hidden><div class="v6lay"><span>레이아웃</span><button type="button" data-v6lay="yg">야고비</button><button type="button" data-v6lay="lite">야고비 Lite (FM 느낌)</button></div></div>';
      bar.insertBefore(m, $('winBtns'));
      var mb = $('v6moreb');
      mb.setAttribute('aria-label', '더보기'); mb.setAttribute('aria-controls', 'v6morep'); mb.setAttribute('aria-expanded', 'false');
      var next = document.createElement('button'); next.id = 'v6Next'; next.type = 'button'; next.hidden = true;
      next.onclick = function () { Y.navGo(next._fixture === 'live' ? 'game' : 'matches'); };
      bar.insertBefore(next, $('liveDot'));
    }
    var pan = $('v6morep'); if (pan) pan.querySelectorAll('[data-v6lay]').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-v6lay') === layout()); });
    MORE.forEach(function (id) {
      var e = $(id); if (!e) return;
      if (o && pan && e.parentNode !== pan) { if (!PH[id]) { PH[id] = document.createComment('v6:' + id); e.parentNode.insertBefore(PH[id], e); } pan.appendChild(e); }
      else if (!o && PH[id] && PH[id].parentNode && e.parentNode !== PH[id].parentNode) PH[id].parentNode.insertBefore(e, PH[id]);
    });
    if (!o && m) { m.remove(); $('v6Next').remove(); }
  }
  function tg() {
    var b = $('v6tg');
    if (!b) {
      var anchor = [$('wnBtn'), $('verPill'), $('v6more')].find(x => x && x.parentNode && !x.closest('#v6morep')); if (!anchor) return;   // tb-more-v1: never inside ⋯
      b = document.createElement('button'); b.type = 'button'; b.id = 'v6tg'; b.className = 'verpill';
      b.title = REL ? '예전 메뉴(왼쪽 긴 목록)로 돌아가요. 다시 누르면 방 7개로. 기록·설정은 그대로예요.' : '야고비 6 미리보기: 메뉴를 방 7개로 바꿔 봐요. 다시 누르면 지금 메뉴로 돌아가요. 기록·설정은 그대로예요.';
      anchor.parentNode.insertBefore(b, anchor.nextSibling);
    }
    var o = on(); b.classList.toggle('on', o); var label = REL ? (o ? '예전 메뉴로' : '야고비 6 으로') : (o ? '6 미리보기 켜짐' : '6 미리보기');
    if (b.textContent !== label) b.textContent = label;
    var mw = $('v6more'); if (!o && mw && b.closest('#v6more')) mw.parentNode.insertBefore(b, mw);
    more();
    var pn = $('v6morep'); if (REL && o && pn && b.parentNode !== pn) { b.classList.add('v6tg-in'); pn.appendChild(b); } else if (!o) b.classList.remove('v6tg-in');
  }
  document.addEventListener('toggle', function (e) { var t = e.target; if (!t || t.id !== 'v6fmt' || !FMT[S.view]) return; if (t.open === fmtOpen(S.view)) return; try { localStorage.setItem('yagobi.v6.fmt.' + S.view, t.open ? '1' : '0'); } catch (er) { } fmt(); }, true);
  document.addEventListener('click', function (e) {
    var fd = e.target && e.target.closest?.('[data-v6fold]'); if (fd) { setFold(!folded()); draw(); try { window.dispatchEvent(new Event('resize')); } catch (er) { } return; }
    var t = e.target.closest ? e.target : null; if (!t) return;
    var mb = t.closest('#v6moreb'), mp = $('v6morep');
    if (mb && mp) { mp.hidden = !mp.hidden; mb.setAttribute('aria-expanded', String(!mp.hidden)); return; }
    if (mp && !mp.hidden && !t.closest('[data-v6lay],#soundBtn,#pinBtn,#achPopBtn')) closeMore(false);
    var mv = t.closest('[data-v6pos]'); if (mv) { try { localStorage.setItem('yagobi.menupos', mv.getAttribute('data-v6pos')); } catch (er) { } Y.menuRedo(); return; }
    var ly = t.closest('[data-v6lay]'); if (ly) { try { localStorage.setItem('yagobi.layout', ly.getAttribute('data-v6lay')); } catch (er) { } draw(); more(); setRow(); return; }
    var b = t.closest('#v6tg'); if (b) { try { localStorage.setItem('yagobi.v6', on() ? '0' : '1'); } catch (er) { } draw(); if (on()) tour(); else { var tt = $('v6tour'); if (tt) tt.remove(); var nw = $('v6news'); if (nw) nw.remove(); var fx = $('v6fmt'); if (fx) fx.remove();   /* fmt-off-v1 (PC 12-06: the FM-order table stayed in 예전 메뉴 with no v6 CSS → giant crests) */ try { Y.navGo(S.view || 'now'); } catch (er) { } } try { if (Y.rerender) Y.rerender(); } catch (er) { } return; }   /* sq-rooms-v1: both menus redraw rooms that differ (선수단 · 스쿼드 플랜) */
    if (t.closest('[data-v6tourx]')) { var tw = $('v6tour'); if (tw) tw.remove(); return; }
    if (!on()) return;
    if ($('v6tour') && t.closest('[data-v6room],[data-v6tab]')) $('v6tour').remove();
    var r = t.closest('[data-v6room]'); if (r) { openRoom(r.getAttribute('data-v6room')); return; }
    if (t.closest('#sbBigT')) { try { if (sbBig()) localStorage.setItem('yagobi.v6.sbbig', '0'); else localStorage.setItem('yagobi.v6.sbstyle', sbHero() ? 'slim' : 'hero'); } catch (er) { } if (Y.sbSlim) Y.sbSlim._S.sig = ''; slim(); return; }
    if (t.closest('[data-v6how]')) {
      howOpen = !howOpen; draw();
      var q = document.querySelector('#v6bar .v6q'); if (q) q.focus({preventScroll:true});
      return;
    }
    var x = t.closest('[data-v6tab]'); if (x) { go(x.getAttribute('data-v6tab')); return; }
    if (t.closest('[data-dktab],[data-trtab],[data-chwiki],[data-cdtab],.mode')) setTimeout(draw, 0);
  });
  document.addEventListener('keydown', function (e) {
    if (!on() || e.ctrlKey || e.altKey || e.metaKey) return;
    if (e.key === 'Escape' && $('v6morep') && !$('v6morep').hidden) { closeMore(true); e.preventDefault(); return; }
    var a = document.activeElement, tag = a && a.tagName; if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (a && a.isContentEditable)) return;
    if (e.key === 'Escape' && $('v6tour')) { $('v6tour').remove(); return; }
    if (document.querySelector('.whn-ov,.pvf-ov,.rr-ov,.sy-ov,.tw-ov,.diag-ov,.modal:not([hidden]),.rs-ov,.rs-card,#yb-share-panel[open]')) return;   // recshow-v1: not under 감상 모드
    if (a && a.closest && a.closest('#v6bar,#v6sub') && roomOf(curKey())?.k === 'rec' && a.hasAttribute('data-v6tab') && /^(ArrowLeft|ArrowRight|Home|End)$/.test(e.key)) {
      var peers = Array.from(a.parentNode.querySelectorAll('button[data-v6tab]'));
      var index = e.key === 'Home' ? 0 : e.key === 'End' ? peers.length - 1 : (peers.indexOf(a) + (e.key === 'ArrowLeft' ? -1 : 1) + peers.length) % peers.length;
      if (peers[index]) { e.preventDefault(); e.stopImmediatePropagation(); peers[index].focus(); }
      return;
    }
    // In the book the existing numeric shortcuts address chapters, not rooms.
    if (S.mode === 'report' && /^[1-8]$/.test(e.key)) return;
    var r = ROOMS.find(x => x.key === e.key);
    if ((r || e.key === '[' || e.key === ']') && $('v6tour')) $('v6tour').remove();
    if (r) { e.preventDefault(); e.stopImmediatePropagation(); openRoom(r.k); return; }
    if (e.key === '[' || e.key === ']') { e.preventDefault(); e.stopImmediatePropagation(); step(e.key === ']' ? 1 : -1); }
  }, true);
  window.addEventListener('yagobi:uiskin', draw);
  window.addEventListener('yagobi:view', function () { cancel(); setTimeout(draw, 0); });
  setInterval(function () { if (on() && !document.hidden) draw(); }, 4000);   /* cons-tick-v1: nothing to redraw while 야고비 is hidden/minimized */
  // 홈 > 오늘 is redrawn by the app; put the 클럽하우스 line back right after (only while 6 is on)
  (function () { var g = $('view-game'); if (!g || !window.MutationObserver) return; var q = 0; new MutationObserver(function () { if (q) return; q = 1; setTimeout(function () { q = 0; try { slim(); } catch (e) { } }, 400); }).observe(g, { childList: true, subtree: true }); })(); // at most one look per 0.4 s; draws only when the bar's numbers change
  ['view-now', 'view-matches', 'view-predict', 'view-squad'].forEach(function (id) { var v = $(id); if (!v || !window.MutationObserver) return; var q = 0; new MutationObserver(function () { if (q || !on() || id !== 'view-' + S.view) return; q = 1; try { var lm = S.data?.liveMatch?.match; if (!v.contains($('v6news'))) news(!!(lm && lm.live && !lm.done)); if (FMT[S.view] && !v.contains($('v6fmt'))) fmt(); } catch (e) { } q = 0; }).observe(v, { childList: true }); });
  // snug-v1 (jacob 12-26 '모든방 다 검수해' · names ending in '…'): text that does not fit its one line is first made a little smaller, then a
  // player goes by surname and a club by its short name, and only then may it take a second line. The full text stays in the tooltip.
  // Only what was just drawn is looked at, before it is painted; nothing runs on a timer.
  (function () {
    if (!window.MutationObserver || !window.WeakMap || !on()) return;
    var W = new WeakMap(), K = { d: null, l: [] }, Q = new Set(), q = 0, held = false;
    const main = $('main') || document.querySelector('main'), roots = [main, $('drawer')].filter(Boolean);
    const covered = () => document.querySelector('body > .celebrate.matchres');
    function names() {   // the players and clubs on screen, long names first
      var d = S.data || {}; if (K.d === d.squad && K.l.length) return K.l;
      var o = { 'UEFA Champions League': '챔피언스리그', 'UEFA Europa League': '유로파리그', 'UEFA Conference League': '컨퍼런스리그' }, cl = function (n) { n = Y.cleanName ? Y.cleanName(n || '') : String(n || ''); if (!n || o[n]) return; var w = n.split(' '); if (!/[가-힣]/.test(n) || w.length < 2) return; o[n] = /^맨체스터 유/.test(n) ? '맨유' : /^맨체스터 시/.test(n) ? '맨시티' : w[0].length >= 2 && !/^(FC|AS|AC|SC|CF|파리|레알|레드불)$/.test(w[0]) ? w[0] : ''; if (!o[n]) delete o[n]; };
      for (const p of d.squad || []) {
        const raw = p?.name || '', n = Y.cleanName ? Y.cleanName(raw) : raw, w = n.split(' ');
        if (w.length > 1 && !/[가-힣]/.test(n)) o[n] = o[n[0] + '. ' + w.at(-1)] = w.at(-1);
      }
      for (const r of d.table || []) cl(r?.team);
      for (const g of (d.next || []).concat(d.recent || [])) cl(g?.opp);
      K.d = d.squad; K.l = Object.entries(o).sort((a,b) => b[0].length - a[0].length); return K.l;
    }
    function over(e) { return e.scrollWidth > e.clientWidth + 1; }
    function smaller(e, k, w) { var f = parseFloat(getComputedStyle(e).fontSize), r = e.clientWidth / e.scrollWidth, m = f < 13 || w ? 11 : 12, n = Math.floor(f * r * 10 - 1) / 10; if (r < k && (w || n < 14) || r < .5 || n < m) return false; e.style.setProperty('font-size', n + 'px', 'important'); return !over(e); }
    function narrow(e, full) {
      smaller(e, .6, 1) || over(e) && smaller(e, .6, 1);
      if (!e.title) e.title = full;
    }
    function fix(e) {
      var c = getComputedStyle(e); if (c.textOverflow !== 'ellipsis' || c.overflowX === 'visible' || !/nowrap|pre$/.test(c.whiteSpace)) return;
      var full = e.textContent.trim(); if (!full || full.length > 90 || W.get(e) === full) return;
      var f0 = e.style.fontSize; if (smaller(e, .86)) { W.set(e, full); return; }
      var hit = 0, t, w = document.createTreeWalker(e, 4); while (t = w.nextNode()) { var s = t.data; for (const [name,short] of names()) if (s.includes(name)) { s = s.split(name).join(short); hit = 1; } if (s !== t.data) t.data = s; }
      if (hit && !e.title && !e.parentElement?.title) e.title = full;
      if (hit) e.style.fontSize = f0;   // the short name starts again at the full size
      if (over(e) && !smaller(e, .8)) { e.style.fontSize = f0; if (!/[\s-]/.test(e.textContent.trim())) { narrow(e, full); W.set(e, e.textContent.trim()); return; } var h = e.offsetHeight, p = e.parentElement; e.style.whiteSpace = 'normal'; e.style.wordBreak = 'keep-all'; e.style.overflowWrap = 'normal'; for (var i = 0, bad = e.offsetHeight > h * 2.4 || over(e) || !!p && (function (a, b) { return a.top < b.top - 1 || a.bottom > b.bottom + 1; })(e.getBoundingClientRect(), p.getBoundingClientRect()); p && i < 3 && !bad; i++, p = p.parentElement) if (p.scrollHeight > p.clientHeight + 2 && p.clientHeight && /hidden|clip/.test(getComputedStyle(p).overflowY)) bad = true; if (bad) { e.style.whiteSpace = ''; e.style.wordBreak = ''; narrow(e, full); } }
      W.set(e, e.textContent.trim());
    }
    function run() {
      q = 0; const L = Q; Q = new Set(); if (document.hidden) return;
      // Only the room on screen: the others stay in the page, and to go through all of them cost 0.2 s at every change of room.
      // Wait for removal (including the fade). Keep one dirty bit, never the room's old subtree.
      const wait = covered();
      if (main && (wait || L.has(main))) {
        for (const r of L) if (main.contains(r)) { L.delete(r); held = !!wait; }
        if (!wait) for (const x of main.children) if (!x.matches('.view:not(.on)')) L.add(x);
      }
      var cut = [], T = [], moves = [];   // first everything is read, then written: one layout, not one per name
      L.forEach(r => {
        if (!r.isConnected) return;
        for (let p = r.parentElement; p; p = p.parentElement) if (L.has(p)) return;
        if (!r.offsetWidth) return;
        if (over(r)) cut.push(r);
        for (let a = r.getElementsByTagName('*'), k = 0, n = a.length; k < n; k++) {
          const x = a[k]; let w;
          if (x.firstChild && x.childElementCount < 4 && (w = x.clientWidth) && x.scrollWidth > w + 1) cut.push(x);
        }
        T.push(...r.querySelectorAll('svg text.nm,svg.in-svg text'));
      });
      T.forEach(function (t) { try { var vb = t.ownerSVGElement.viewBox.baseVal, bb = t.getBBox(), dx = vb && vb.width ? Math.min(0, vb.x + vb.width - 1 - bb.x - bb.width) || Math.max(0, vb.x + 1 - bb.x) : 0; if (Math.abs(dx) > 1 && bb.width < vb.width && !t.getAttribute('transform')) moves.push([t, dx]); } catch (x) { } });
      cut.forEach(fix); for (const [t,dx] of moves) t.setAttribute('transform', 'translate(' + dx.toFixed(1) + ' 0)');   // a chart label stays inside its chart
      M.takeRecords();
    }
    function ask(r) {
      if (document.hidden || !r?.isConnected) return;
      Q.add(r);
      if (!q) q = requestAnimationFrame(run);
    }
    const room = () => ask(main), late = ref => ask(ref.deref());
    const M = new MutationObserver(rows => {
      if (document.hidden) return;
      if (held && !covered()) room();
      for (const x of rows) {
        if (x.target !== document.body) ask(x.target);
        else for (const n of x.addedNodes) if (n.nodeType === 1 && n.id !== 'toasts') {
          ask(n);
          setTimeout(late, 700, new WeakRef(n));
        }
      }
    });
    M.observe(document.body, { childList: true });
    for (const x of roots) { M.observe(x, { childList:true, subtree:true }); ask(x); }
    document.addEventListener('visibilitychange', () => {
      Q.clear();
      cancelAnimationFrame(q);
      q = 0;
      if (!document.hidden) {
        roots.forEach(ask);
        document.querySelectorAll('body > .celebrate').forEach(ask);
      }
    });
    let rz;
    window.addEventListener('resize', () => {
      clearTimeout(rz);
      rz = setTimeout(() => { W = new WeakMap(); roots.forEach(ask); }, 200);
    });
    window.addEventListener('yagobi:view', room);
    document.fonts?.ready?.then(room);
  })();
  Y.mods = Y.mods || {}; Y.mods.rooms = { ROOMS: ROOMS, currentRoom: function(){return roomOf(curKey())?.k}, tick: function(d){ if(window.YgTown) window.YgTown.tick(d); sync13(d); fixture(d); }, draw: draw, open: openRoom, on: on, more: more, norm: norm, curKey: curKey, flat: flat };
  window.__v6no2d = on();
  if (on()) try { fetch('/api/perf', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j && j.pitch === true) fetch('/api/perf?pitch=0', { method: 'POST' }).catch(function () { }); }).catch(function () { }); } catch (e) { }
  draw();
  if (REL && on()) setTimeout(tour, 1500); // 정식판: 처음 켠 사람에게 30초 안내 한 번 (다른 첫 화면 안내가 먼저 뜨도록 조금 늦게)
})();
