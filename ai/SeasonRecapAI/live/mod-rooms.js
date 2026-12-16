/* 야고비 6 미리보기 · 방 6개 메뉴 (v6-rooms-v2)
 * 켜기/끄기: 위쪽 "6 미리보기" 버튼 (localStorage yagobi.v6 = '1'). 끄면 지금 메뉴 그대로.
 * 화면은 하나도 새로 만들지 않는다: 지금 있는 화면(view)과 그 안의 탭을 방 6개 + 방 안 탭으로 다시 묶을 뿐이다.
 * 사이드바: 홈 · 매치센터 · 선수단 · 이적시장 · 기록실 (위) / 클럽하우스 (아래). 키 1~6 = 방, 방 안에서는 [ ] 로 이전·다음 탭.
 * 방을 다시 누르면 그 방에서 마지막으로 본 탭으로 간다. 기존 #hubbar 탭 줄은 이 모드에서 숨기고 방 탭 줄이 대신한다.
 */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || window.__yRooms) return; window.__yRooms = true;
  var S = Y.state;
  // [탭 키(navGo), 이름, (선택) 이 탭이 켜진 상태인지 판별]
  var ROOMS = [
    { k: 'today', n: '홈', key: '1', tabs: [['now', '오늘']] },   // inbox-off-v1 (jacob 12-08): 받은 편지함 tab removed, mail stays in FM
    { k: 'match', n: '매치센터', key: '2', tabs: [['game', '경기 중'], ['matches', '일정 · 리포트'], ['comps', '참가 대회']] },   // comp-hub-v1
    // tab-merge-v1 (6.0.1, 탭 31 → 23): 4번째 칸 = 한 탭 안에 묶인 화면들. 위 탭 줄엔 하나만, 그 아래 작은 칩 줄(#v6sub)로 바꿔 본다.
    //   스쿼드 플랜 화면 안에 이미 '계약 센터' 탭이 있어서 따로 탭을 두지 않는다. 트로피룸 화면 안에 '레전드' 탭이 있어서 마찬가지.
    // sq-rooms-v1 (jacob 12-12 card A '방마다 질문 하나'): 한눈에 · 선수 (목록 / 베스트 11 · TOP 3 / 출전 시간) · 전술 · 스쿼드 플랜 (뎁스 · 나이 / 계약 / 주급 · 팔 선수) · 훈련 · 아카데미.
    //   상황실 → 한눈에, 플랜 › 출전 시간 → 선수 › 출전 시간 (navGo redirects old desk@room / desk@mins links).
    { k: 'squad', n: '선수단', key: '3', tabs: [['squad@now', '한눈에'], ['squad@list', '선수', 0, [['squad@list', '📋 목록'], ['squad@xi', '⭐ 베스트 11 · TOP 3'], ['squad@mins', '⏱️ 출전 시간'], ['squad@grow', '📈 성장 기록']]], ['tactic', '전술'], ['desk@check', '스쿼드 플랜', 0, [['desk@check', '🩺 뎁스 · 나이'], ['desk@alert', '📝 계약'], ['desk@value', '💷 주급 · 팔 선수']]], ['training', '훈련'], ['youth', '아카데미']] },
    { k: 'buy', n: '이적시장', key: '4', tabs: [['scout', '스카우팅'], ['market', '시장 현황'], ['nsp', '스쿼드 보강판'], ['desk@ledger', '이적 장부', 0, [['desk@ledger', '📒 장부 · 성적표'], ['xfer', '📔 이적 일기']]]] },
    { k: 'rec', n: '기록실', key: '5', tabs: [['lobby', '기록 로비'], ['predict', '시즌 전망'], ['stats', '선수 기록'], ['records', '팀 기록'], ['rival', '라이벌'], ['lab', '데이터 랩'], ['trophy', '명예의 전당', 0, [['trophy', '🏆 트로피 · 레전드'], ['recap', '🎬 시즌 리캡'], ['diary', '📓 다이어리'], ['mcard', '🃏 감독 카드']]], ['@report', '시즌 결산']] },
    // side-6-v1 (ideas8 #2): the old LIVE / 시즌 결산 buttons are gone in 6 — 시즌 결산 is 기록실's last tab (first once the season is over),
    //   LIVE = 매치센터's red dot. So the side menu is exactly the six rooms.
    { k: 'play', n: '클럽하우스', key: '6', low: 1, tabs: [['story', '신문', 0, [['story', '📰 오늘 신문'], ['stand', '🗞️ 가판대']]], ['club', '미디어', 0, [['club', '🎙️ 기자회견'], ['fans', '📣 팬 광장'], ['club@shirts', '🔢 등번호 계보']]], ['cards', '카드', 0, [['cards', '🎴 카드 앨범'], ['deck', '🃏 시즌 덱']]], ['ach', '업적', 0, [['ach', '🎯 업적'], ['bingo', '▦ 시즌 빙고']]], ['shop', '상점']] }
  ];
  function mem(t) { return t[3] || [t]; }
  function flat(r) { var o = []; r.tabs.forEach(function (t) { mem(t).forEach(function (m) { o.push(m); }); }); return o; }
  function grp(r, key) { return r ? r.tabs.filter(function (t) { return mem(t).some(function (m) { return m[0] === key; }); })[0] : null; }
  function gShow(t, key) { return mem(t).some(function (m) { return has(m[0]) && (!hidden(m[0]) || m[0] === key); }); }
  // 묶음 탭을 누르면 그 묶음에서 마지막으로 본 화면으로
  function gGo(t) { var ms = mem(t).filter(function (m) { return has(m[0]) && !hidden(m[0]); }), l = LAST['g:' + t[0]]; if (l && ms.some(function (m) { return m[0] === l; })) return l; return ms[0] ? ms[0][0] : t[0]; }
  // 방 아이콘 (v6-icon-v1): 오리지널 선 아이콘, currentColor 라 테마·Lite 그대로 따라감. 파일 없이 SVG 문자열 (~1.5KB)
  var IC = {
    today: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/><circle cx="12" cy="14.5" r="2.2" fill="currentColor" stroke="none"/>',
    match: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M12 5v14"/><circle cx="12" cy="12" r="2.8"/><path d="M2.5 9.5h2.5v5H2.5M21.5 9.5H19v5h2.5"/>',
    squad: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19.5c.6-3.4 3-5.3 6-5.3s5.4 1.9 6 5.3"/><circle cx="17" cy="9.5" r="2.4"/><path d="M16.2 14.3c2.6-.2 4.4 1.5 4.9 4.4"/>',
    buy: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5M10.5 7.8v5.4M7.8 10.5h5.4"/>',
    rec: '<path d="M4 20V10M10 20V5M16 20v-7M22 20H2"/><path d="M4 7.5l6-3.5 6 6 5-4" stroke-dasharray="0"/>',
    play: '<path d="M12 3.5l2.2 4.8 5.2.5-3.9 3.5 1.1 5.1L12 14.8l-4.6 2.6 1.1-5.1-3.9-3.5 5.2-.5z"/><path d="M19 3v3M17.5 4.5h3"/>'
  };
  function icon(k) { return '<svg class="v6ic" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IC[k] || '') + '</svg>'; }
  // 메뉴 접기 (v6-fold-v1): 접으면 아이콘만 보이는 74px 막대, 본문이 그만큼 넓어짐. yagobi.v6.side = 'mini' 로 기억
  //   우리 경기 중에는 기본으로 접힘 (jacob 12-05). 경기 중에 펼치면 그 경기 동안만 펼친 채로, 경기가 끝나면 평소 설정으로.
  var LF = { k: '', v: null };
  function liveKey() { try { var m = S.data && S.data.liveMatch && S.data.liveMatch.match; return m && m.live && !m.done ? (m.home || '') + '|' + (m.away || '') + '|' + (m.date || '') : ''; } catch (e) { return ''; } }
  function saved() { try { return localStorage.getItem('yagobi.v6.side') === 'mini'; } catch (e) { return false; } }
  function folded() { var k = liveKey(); if (!k) return saved(); if (LF.k !== k) { LF.k = k; LF.v = null; } return LF.v == null ? true : LF.v; }
  function setFold(v) { var k = liveKey(); if (k) { LF.k = k; LF.v = v; } else { try { localStorage.setItem('yagobi.v6.side', v ? 'mini' : ''); } catch (e) { } } }
  // 방마다 "여기서 할 수 있는 것" 3가지 (처음 들어갈 때 펼쳐 있고, 접으면 탭 줄 끝 ? 로 다시 열기)
  var HOW = {
    today: ['오늘 할 일과 다음 경기를 한눈에', '순위 경쟁 · 내 자리 온도계 · 시즌 흐름', '클럽하우스 소식은 맨 위 한 줄로만'],
    match: ['경기 전: 상대 분석 · 예상 승률', '경기 중: 스코어 · 흐름 · 비서 조언 (FM 위 오버레이도)', '일정 · 리포트: 일정표 · 달력 · 지난 경기 리포트', '참가 대회: 리그 순위 · 컵 진행 · 대회별 잘한 선수'],
    squad: ['한눈에: 오늘 먼저 챙길 선수 · 부상 · 라커룸', '선수: 목록 · 베스트 11 · 출전 시간', '전술 · 스쿼드 플랜(뎁스 · 계약 · 주급) · 훈련 · 아카데미'],
    buy: ['스카우팅에서 후보 찾기 · 비교, 시장 현황에서 나온 선수와 제의 보기', '다음 시즌 준비: 누가 남고 떠나는지 · 비는 자리 · 여름 할 일', '이적 장부: 사고판 기록 · 성적표 · 이적 일기'],
    rec: ['기록 로비: 오늘의 기억 · 커리어 숫자 · 기록 바로가기', '시즌 전망: 몇 위로 끝날지 (1만 번 시뮬레이션)', '선수 · 팀 기록 · 라이벌과 데이터 랩 카드', '명예의 전당 · 시즌 결산: 트로피 · 레전드 · 통산 순위 · 시즌 비교'],
    play: ['신문 · 미디어(기자회견 · 팬 광장): 경기 뒤 이야기', '카드 앨범 채우기 · 목표와 업적 (Y코인은 업적 · 시즌 보상으로 조용히)', '상점에서 꾸미기']
  };
  // room-faq-v1 (6.0.15 '부드럽고 깔끔하게': FM코리아 how-to questions): each room's guide line ends with 2-3 questions people ask most; a press opens ❓ 도움말 at that answer
  var HOWQ = {
    today: [['keep-open', '계속 켜 둬야 해요?'], ['need-ai', 'AI 꼭 필요해요?'], ['menu', '뭐가 어디 있어요?']],
    match: [['overlay-hidden', 'FM 위 채팅이 안 보여요'], ['move', '채팅 · 패널 옮기기'], ['fps', '경기가 끊겨요']],
    squad: [['photos', '사진 · 로고가 안 나와요'], ['lite', 'FM처럼 촘촘하게']],
    buy: [['world', '다른 팀 선수도 찾아요?'], ['save-safe', '치트 아닌가요?']],
    rec: [['recap-only', '결산만 모드는 어디?'], ['ctrlf6', 'Ctrl+F6이 안 열려요'], ['records', '기록 옮기기 · 백업']],
    play: [['newspaper', '신문은 어디서 봐요?'], ['need-ai', 'AI 꼭 필요해요?']]
  };
  var HOWSEEN = {}, HOWCUR = '', HOWF = {}; try { HOWF = JSON.parse(localStorage.getItem('yagobi.v6.how') || '{}') || {}; } catch (e) { HOWF = {}; }
  var LAST = {}; try { LAST = JSON.parse(localStorage.getItem('yagobi.v6.last') || '{}') || {}; } catch (e) { LAST = {}; }
  // REL = 1: v6.0.0 정식판. 6 이 기본으로 켜지고 위쪽 버튼은 '예전 메뉴로'. (REL = 0 이면 미리보기: '1' 일 때만 켜짐)
  var REL = 1;
  function on() { try { var v = localStorage.getItem('yagobi.v6'); return REL ? v !== '0' : v === '1'; } catch (e) { return !!REL; } }
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function has(key) { if (key === '@report') return !!document.querySelector('.mode[data-mode="report"]'); var v = String(key).split('@')[0]; return v === 'shop' || !!$('view-' + v); }
  function seasonOver() { var d = S.data || {}; return d.phase === 'review' || !!d.seasonComplete; }
  // 메뉴 커스텀 carries over: a screen hidden there stays out of the tab row, a renamed one keeps its name
  function old(v) { return document.querySelector('#subs .sub[data-view="' + v + '"]'); }
  function hidden(key) { if (String(key).indexOf('@') > 0) return false; var b = old(key); return !!(b && b.classList.contains('mn-hide')); }
  function label(t) { if (t[0].indexOf('@') > 0) return t[1]; var b = old(t[0]), sp = b && b.querySelector('span'), on0 = b && b.getAttribute('data-oname'); return sp && on0 && sp.textContent.trim() && sp.textContent.trim() !== on0 ? sp.textContent.trim() : t[1]; }
  function pinsHtml() {
    var p = []; try { p = JSON.parse(localStorage.getItem('yagobi.pins') || '[]') || []; } catch (e) { }
    var h = p.filter(function (v) { return has(v) && !hidden(v); }).map(function (v) { var r = roomOf(v), t = r && flat(r).filter(function (x) { return x[0] === v; })[0]; return '<button type="button" class="v6pin" data-v6tab="' + esc(v) + '">' + esc(t ? label(t) : (old(v) && old(v).querySelector('span') ? old(v).querySelector('span').textContent : v)) + '</button>'; }).join('');
    return h ? '<p class="v6pins-h">★ 고정</p>' + h : '';
  }
  // the tab on show now, in navGo form
  function curKey() {
    var v = S.view;
    if (S.mode === 'report') return '@report';
    if (v === 'desk' && (S.dkTab === 'ledger' || S.dkTab === 'loan')) return 'desk@ledger';
    if (v === 'desk') return 'desk@' + (/^(alert|value)$/.test(S.dkTab) ? S.dkTab : 'check');   // sq-rooms-v1
    if (v === 'squad') return 'squad@' + (/^(list|xi|mins|grow)$/.test(S.sqTab) ? S.sqTab : 'now');
    if (v === 'club' && S.chTab === 'shirts') return 'club@shirts';   // ch6-fix-v1: 등번호 계보 is its own chip under 미디어
    if (v === 'pledge' || v === 'track') return 'ach';
    return v;
  }
  function roomOf(key) {
    var v = String(key).split('@')[0], hit = null;
    ROOMS.forEach(function (r) { if (!hit && flat(r).some(function (t) { return t[0] === key; })) hit = r; });
    if (!hit) ROOMS.forEach(function (r) { if (!hit && flat(r).some(function (t) { return t[0].split('@')[0] === v; })) hit = r; });
    return hit;
  }
  function css() {
    if ($('v6-css')) return;
    var st = document.createElement('style'); st.id = 'v6-css';
    st.textContent = [
      'body.v6 #subs,body.v6 #pins,body.v6 .side-tip,body.v6 #hubbar,body.v6 #menuBtn,body.v6 aside.side>.modes{display:none!important}',
      '#v6bar .v6rep .v6new{margin-left:6px;padding:1px 5px;border-radius:4px;background:var(--acc);color:var(--on-acc,#fff);font-size:10px;font-weight:900;font-style:normal;vertical-align:1px}',
      '#v6rooms{display:none;flex-direction:column;gap:2px;padding:6px 8px;flex:1;min-height:0}',
      'body.v6 #v6rooms{display:flex}',
      '#v6rooms .v6sp{flex:1;min-height:12px}',
      '#v6rooms .sub{display:flex;align-items:center;gap:10px;font-size:14.5px;font-weight:750;padding:10px 12px}',
      '#v6rooms .sub .v6ic{flex:none;opacity:.78}#v6rooms .sub.on .v6ic,#v6rooms .sub:hover .v6ic{opacity:1}#v6rooms .sub.on .v6ic{color:var(--acc)}',
      '#v6edge{display:none}body.v6 #v6edge{display:grid;place-items:center;position:absolute;top:50%;right:-13px;width:26px;height:44px;margin-top:-22px;padding:0;border-radius:13px;border:1px solid var(--line);background:var(--panel,var(--uin9, #121a26));color:var(--ink);cursor:pointer;z-index:30;box-shadow:0 2px 8px rgba(0,0,0,.35)}body.v6 #v6edge:hover{background:var(--acc);color:#fff;border-color:var(--acc)}body.v6.v6mini #v6edge svg{transform:scaleX(-1)}body.v6 aside.side{overflow:visible}',
      '@media (max-width:1150px){body.v6 #v6edge{display:none}}',
      'body.v6 #footDelW{display:none}' +   /* foot-del-v1 (PC 12-06): the red 🗑 in the side bar is the one delete button in 6 */
      '#v6del{display:none}body.v6 #v6del{display:flex;align-items:center;justify-content:center;gap:8px;width:calc(100% - 4px);margin:8px 2px 4px;padding:9px 12px;border-radius:9px;border:1px solid rgba(var(--uic1_12_2r, 220, 60, 50), .75);background:rgba(var(--uic1_12_2r, 220, 60, 50), .10);color:var(--uic1_14_2, #ff6b5e);font-size:13px;font-weight:750;cursor:pointer}body.v6 #v6del:hover{background:rgba(var(--uic1_12_2r, 220, 60, 50), .2)}html[data-theme="light"] body.v6 #v6del{color:var(--uic1_11_2, #c0281c);background:rgba(var(--uic1_12_2r, 220, 60, 50), .07);border-color:var(--uic1_11_2, #d0392d)}',
      'body.v6.v6mini #v6del{width:44px;height:36px;padding:0;margin:8px auto 4px}body.v6.v6mini #v6del b{display:none}@media (max-width:1150px){body.v6 #v6del{width:44px;height:36px;padding:0;margin:8px auto 4px}body.v6 #v6del b{display:none}}',
      /* side-v2 (jacob 12-08 '왼쪽 칸 30퍼 줄여도' · '설정 도구 야고비삭제 맨밑으로'): menu 236→168px, the three tool buttons sit at the very
         bottom (설정 · 도구 one per line, 삭제 last as a quiet red text button) — the rooms stay on top */
      'body.v6:not(.v6mini){--sidew:168px}body.v6 aside.side{display:flex;flex-direction:column}body.v6:not(.v6mini) aside.side{padding:14px 8px 10px}body.v6 aside.side>.side-tools{margin-top:auto;padding-top:10px;border-top:1px solid var(--line);grid-template-columns:1fr!important;gap:4px}body.v6 aside.side>#v6rooms{flex:none}body.v6 #v6rooms .v6sp{flex:none!important;min-height:0;height:12px}@media (min-width:1151px){body.v6:not(.v6mini) aside.side .side-tools .soundbtn{grid-column:auto;font-size:12px;padding:6px 8px;justify-content:flex-start;text-align:left}}' +
      '@media (min-width:1151px){body.v6:not(.v6mini) #v6del{width:100%;margin:6px 0 0;padding:6px 8px;justify-content:flex-start}}body.v6 #v6del{border-color:transparent;background:none;font-size:12px;font-weight:650}body.v6 #v6del:hover{background:rgba(var(--uic1_12_2r, 220, 60, 50), .12);border-color:rgba(var(--uic1_12_2r, 220, 60, 50), .5)}html[data-theme="light"] body.v6 #v6del{background:none;border-color:transparent}' +
      'body.v6:not(.v6mini) #v6rooms .sub{gap:9px;padding:9px 10px;font-size:14px}body.v6:not(.v6mini) #v6rooms .sub small{font-size:11px}body.v6:not(.v6mini) #v6rooms .sub span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:-.2px}body.v6 aside.side .side-tools #notiBtn{border-color:var(--line)}',
      '#v6rooms .v6fold{display:flex;align-items:center;gap:8px;margin-top:6px;padding:7px 12px;border:0;background:none;color:var(--muted);font-size:12px;font-weight:650;border-radius:8px;cursor:pointer}#v6rooms .v6fold:hover{color:var(--ink);background:var(--soft,rgba(255,255,255,.05))}',
      'body.v6.v6mini{--sidew:74px}body.v6.v6mini aside.side{padding:12px 8px}body.v6.v6mini aside.side .mode{justify-content:center;padding:12px 6px}body.v6.v6mini aside.side .mode span,body.v6.v6mini .side-tip,body.v6.v6mini #v6pins{display:none}',
      'body.v6.v6mini #rsubs .sub-group,body.v6.v6mini #rsubs .sub>span,body.v6.v6mini #rsubs .sub>kbd{display:none}body.v6.v6mini #rsubs .sub{justify-content:center;padding:10px 6px}' +   /* mini-rsubs-v1 (PC 12-06: 결산 sub-menu one letter per line in the folded rail) */
      'body.v6.v6mini #v6rooms{padding:6px 0}body.v6.v6mini #v6rooms .sub{position:relative;justify-content:center;padding:11px 6px}body.v6.v6mini #v6rooms .sub span,body.v6.v6mini #v6rooms .sub small{display:none}body.v6.v6mini #v6rooms .sub .v6ic{width:22px;height:22px}',
      'body.v6.v6mini #v6rooms .sub .v6n{position:absolute;top:3px;right:6px}body.v6.v6mini #v6rooms .sub .v6dot{position:absolute;top:8px;right:12px}body.v6.v6mini #v6rooms .v6fold{justify-content:center;padding:8px 0}body.v6.v6mini #v6rooms .v6fold span{display:none}body.v6.v6mini #v6rooms .v6fold svg{transform:scaleX(-1)}',
      'body.v6.v6mini .side-tools{display:flex;flex-direction:column;align-items:center;gap:4px}body.v6.v6mini .side-tools .side-more{display:contents}body.v6.v6mini .side-tools .soundbtn{width:44px;height:36px;overflow:hidden;white-space:nowrap;padding:0;margin:0;display:flex;align-items:center;justify-content:flex-start;text-indent:12px;font-size:16px}body.v6.v6mini .side-tools .soundbtn span{display:none}body.v6.v6mini .side-tools .soundbtn i{margin:0;font-style:normal}',
      '@media (max-width:1150px){body.v6 #v6rooms .sub{position:relative;justify-content:center;padding:11px 6px}body.v6 #v6rooms .sub small{display:none}body.v6 #v6rooms .sub .v6n{position:absolute;top:3px;right:6px}body.v6 #v6rooms .v6fold{display:none}}',
      '#v6rooms .sub small{margin-left:auto;font-size:11px;font-weight:600;opacity:.6}',
      '#v6rooms .sub .v6dot{width:6px;height:6px;border-radius:50%;background:var(--uic1_13_2, #e5534b);display:none}',
      '#v6rooms .sub.live .v6dot{display:inline-block}',
      '#v6rooms .sub.lv>span::after{content:"LIVE";margin-left:7px;padding:1px 5px 2px;border-radius:4px;background:var(--uic1_13_2, #e5484d);color:#fff;font-size:10px;font-weight:900;letter-spacing:.04em;vertical-align:2px}',
      '#v6bar{display:none;align-items:stretch;gap:2px;margin:0 0 12px;border-bottom:1px solid var(--line);overflow-x:auto;scrollbar-width:none}',
      'body.v6 #v6bar{display:flex}',
      '#v6bar button{flex:none;padding:9px 14px;border:0;border-bottom:2px solid transparent;margin-bottom:-1px;background:transparent;color:var(--muted);font:inherit;font-size:13px;font-weight:750;cursor:pointer;white-space:nowrap}',
      '#v6bar button:hover{color:var(--ink)}',
      '#v6bar button.on{color:var(--ink);border-bottom-color:var(--acc)}',
      '#v6bar .v6room{padding:9px 14px 9px 2px;font-size:13px;font-weight:800;color:var(--ink);opacity:.55;flex:none}',
      '#v6rooms .sub .v6n{min-width:16px;height:16px;padding:0 4px;border-radius:8px;background:var(--acc);color:var(--on-acc,#fff);font-size:10.5px;font-weight:800;line-height:16px;text-align:center;font-style:normal}',
      'body.v6:not(.v6mini) #v6rooms .sub{position:relative}body.v6:not(.v6mini) #v6rooms .sub .v6n{position:absolute;left:21px;top:2px;min-width:15px;height:15px;line-height:15px;font-size:10px;padding:0 3px}#v6rooms .sub .v6n + small{display:none}',   // side-fit-v1 (jacob 12-10 \'클...\'): the badge sits on the icon\'s corner (no width) and the shortcut number steps aside, so 클럽하우스 is not cut
      '#v6rooms .sub .v6n.w{background:var(--uic3_16_1, #f0b23c);color:var(--uin9, #1a1a1a)}',
      '#v6rooms .sub.dim{opacity:.45}',
      '#v6pins{display:flex;flex-direction:column;gap:1px;margin-top:10px}',
      '#v6pins:empty{display:none}',
      '#v6pins .v6pins-h{margin:0 0 2px;padding:0 12px;font-size:11px;font-weight:800;opacity:.5}',
      '#v6pins .v6pin{text-align:left;padding:6px 12px;border:0;border-radius:6px;background:transparent;color:var(--ink);font:inherit;font-size:12.5px;font-weight:650;cursor:pointer;opacity:.85}',
      '#v6pins .v6pin:hover{background:var(--line);opacity:1}',
      '.v6fmt{padding:0;margin:0 0 12px;overflow:hidden}.v6fmt>summary{cursor:pointer;list-style:none;display:flex;align-items:baseline;gap:8px;padding:9px 14px;font-weight:800;font-size:13px}.v6fmt>summary::-webkit-details-marker{display:none}.v6fmt>summary::before{content:"▸";color:var(--muted)}.v6fmt[open]>summary::before{content:"▾"}.v6fmt>summary small{font-weight:600;font-size:11px;color:var(--muted)}.v6fmt-b{padding:0 10px 10px;overflow-x:auto;max-height:620px;overflow-y:auto}.v6fmt-b .fmt-h{font-size:11.5px;font-weight:800;color:var(--muted);margin:10px 4px 4px}.v6fmt-b>.fmt,.v6fmt-b>table{max-width:1000px}.v6fmt-b>.fmt-fx{max-width:none}',
      'body.v6 .yq-pins0{display:flex;justify-content:flex-end;margin:-4px 0 6px;border:0;padding:0;background:none}body.v6 .yq-pins0 .yq-add{width:auto;border:0;background:none;padding:2px 4px;font-size:11.5px;color:var(--muted)}body.v6 .yq-pins0 .yq-add:hover{color:var(--ink)}',
      '.v6news{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:0 0 10px;padding:7px 12px;border:1px solid var(--line);border-radius:8px;font-size:12.5px}',
      '.v6news b{font-size:11.5px;font-weight:800;opacity:.6;margin-right:4px}',
      '.v6news button{border:0;background:transparent;color:var(--ink);font:inherit;font-weight:700;cursor:pointer;padding:2px 6px;border-radius:6px}',
      '.v6news button:hover{background:var(--line)}',
      '.v6news i{font-style:normal;color:var(--acc);font-weight:800;margin-left:3px}',
      '#v6tour{position:fixed;left:244px;top:150px;z-index:60;width:340px;padding:14px 16px;border-radius:10px;background:var(--card,var(--uin10, #1b2130));color:var(--ink);border:1px solid var(--line);box-shadow:0 10px 30px rgba(0,0,0,.35);font-size:13px;line-height:1.55}',
      '#v6tour h4{margin:0 0 6px;font-size:14px;font-weight:800}',
      '#v6tour ul{margin:0 0 10px;padding-left:16px}',
      '#v6tour kbd{display:inline-block;min-width:16px;padding:0 4px;border:1px solid var(--line);border-radius:4px;font:inherit;font-size:11.5px;font-weight:800;text-align:center}',
      '#v6tour button{padding:6px 14px;border:0;border-radius:6px;background:var(--acc);color:var(--on-acc,#fff);font:inherit;font-weight:800;cursor:pointer}',
      '#v6bar .v6q{margin-left:auto;padding:9px 12px;opacity:.55}',
      '.v6fmt-pair{display:grid;grid-template-columns:minmax(0,1.35fr) minmax(0,1fr);gap:14px;align-items:start;margin:0 0 12px}.v6fmt-pair>.v6fmt{margin:0}.v6fmt-pair>.d10-bu{margin:0!important;background:var(--panel);border:1px solid var(--line);border-radius:12px;padding:14px 16px}.v6fmt-pair>.v6fmt:not([open]){grid-column:1/-1}',
      '@media (max-width:1499px){.v6fmt-pair{grid-template-columns:minmax(0,1fr)}}#v6fmtpair #v6fmt tbody tr{cursor:pointer}#v6fmtpair #v6fmt tbody tr.bp-on td{background:color-mix(in srgb,var(--acc) 14%,transparent)}',
      '#v6bar .v6lay{margin-left:auto;align-self:center;font:inherit;font-size:12.5px;font-weight:700;padding:4px 8px;border-radius:8px;border:1px solid var(--line);background:var(--soft);color:var(--ink);cursor:pointer}#v6bar .v6lay + .v6q{margin-left:6px}',
      '@media (max-width:1499px){#v6bar .v6lay:not(.pl){display:none}#v6bar .v6lay:not(.pl) + .v6q{margin-left:auto}}',
      /* ov-ck-v1: 👁 FM 위 오버레이 n/6 (the checklist button) sits first at the right; the 배치 picker and ? follow it */
      '#v6bar .v6ovck{margin-left:auto;align-self:center;display:inline-flex;align-items:center;gap:6px;font:inherit;font-size:12.5px;font-weight:800;padding:4px 10px;border-radius:8px;border:1px solid var(--acc,#f5c96b);background:var(--soft);color:var(--ink);cursor:pointer;white-space:nowrap}#v6bar .v6ovck .v6ovn{color:var(--muted);font-weight:700}#v6bar .v6ovck i{font-style:normal;font-size:10px;color:var(--muted)}#v6bar .v6ovck.on{background:var(--panel)}#v6bar .v6ovck ~ .v6lay,#v6bar .v6ovck ~ .v6q{margin-left:6px!important}',
      '#v6bar .v6q.on{opacity:1;color:var(--acc)}',
      '#v6sub{display:flex;gap:6px;flex-wrap:wrap;margin:-4px 0 12px}',
      'body:not(.v6) #v6sub{display:none!important}',
      '#v6sub button{padding:5px 12px;border:1px solid var(--line);border-radius:999px;background:transparent;color:var(--muted);font:inherit;font-size:12.5px;font-weight:700;cursor:pointer;white-space:nowrap}',
      '#v6sub button:hover{color:var(--ink)}',
      '#v6sub .v6sub-sep{width:1px;align-self:stretch;margin:3px 4px;background:var(--line)}body.v6 #view-trophy>.ch-tabs{display:none!important}',
      '#v6sub button.on{background:color-mix(in srgb,var(--acc) 16%,transparent);border-color:var(--acc);color:var(--ink)}',
      '#v6how{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin:-6px 0 12px;padding:8px 12px;border-radius:8px;background:var(--line);font-size:12.5px}',
      'body:not(.v6) #v6how{display:none!important}',
      ':is(#v6how, #v6alerts) .v6st{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;padding-right:12px;margin-right:2px;border-right:1px solid var(--hair);max-width:min(560px,60vw);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      ':is(#v6how, #v6alerts) .v6st:only-child{border-right:0}',
      ':is(#v6how, #v6alerts) .v6st.v6st-who{cursor:pointer;border-radius:6px}:is(#v6how, #v6alerts) .v6st.v6st-who:hover b{text-decoration:underline;text-underline-offset:3px}',   // who-pop-v1
      ':is(#v6how, #v6alerts) .v6st b{font-size:12.5px}',
      ':is(#v6how, #v6alerts) .v6st.lv-bad b{color:var(--uic1_14_2, #f87171)}:is(#v6how, #v6alerts) .v6st.lv-warn b{color:var(--uic3_16_2, #eab308)}',
      ':is(#v6how, #v6alerts) .v6st em{font-style:normal;color:var(--muted)}',
      ':is(#v6how, #v6alerts) .v6st .v6st-go{margin-left:4px;border:1px solid var(--hair);border-radius:6px;padding:1px 7px;color:var(--acc-t,var(--acc));font-weight:700;font-size:11.5px}',
      '#v6how b{font-size:12px;font-weight:800}',
      '#v6how span{display:inline-flex;align-items:center;gap:6px}',
      '#v6how span i{font-style:normal;width:16px;height:16px;border-radius:50%;background:var(--acc);color:var(--on-acc,#fff);font-size:10.5px;font-weight:800;line-height:16px;text-align:center}',
      '#v6how .v6how-q{gap:4px;flex-wrap:wrap}#v6how .v6how-q em{font-style:normal;color:var(--text,inherit);opacity:.78;font-size:11.5px;margin-right:2px}#v6how .v6how-q button{margin:0;padding:1px 8px;border:1px solid var(--hair);border-radius:999px;color:var(--ink);font-weight:600;font-size:11.5px}#v6how .v6how-q button:hover{border-color:var(--acc)}',   // room-faq-v1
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
      '#v6morep>#verPill,#v6morep>#fbBtn,#v6morep>#soundBtn,#v6morep>#refresh{display:inline-flex!important;align-items:center;gap:6px}',
      'body.v6.sbslim #view-game .mtc-sb{display:none!important}',
      '#sbSlim{margin:0 0 4px}',
      '.sbs-bigt{display:block;margin:0 0 10px auto;padding:2px 6px;border:0;background:transparent;color:var(--muted);font:inherit;font-size:11.5px;font-weight:700;cursor:pointer}',
      '.sbs-bigt:hover{color:var(--acc)}',
      '#v6tg{font-weight:800}',
      /* 6 가시성 (v6-look-v1): 밝은 테마에서 흐린 색 글자, 어두운 테마의 AI 배지 · 버튼. 합칠 때 테마 원본으로 옮긴다. */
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
    // 🗑 야고비 삭제 (jacob 12-05 "첫화면 왼쪽밑이좋아 · 대신 확실히 물어보게"): 빨간 버튼, 접어도 · Lite 에서도 보임.
    //   누르면 예전과 같은 삭제 창(openUninstall, 도구 > 야고비 삭제와 같은 버튼): 기록 남기고 / 싹 다 → 설치기에서 한 번 더 예/아니오(아니오 기본)
    if (side && !$('v6del')) { var dl = document.createElement('button'); dl.type = 'button'; dl.id = 'v6del'; dl.title = '야고비 삭제 (지우기 전에 한 번 더 물어봐요 · FM 세이브는 그대로)'; dl.innerHTML = '<span aria-hidden="true">🗑</span><b>야고비 삭제</b>'; dl.onclick = function () { var b = $('delBtn'); if (b) b.click(); }; var st = side.querySelector('.side-tools'); if (st && st.nextSibling) side.insertBefore(dl, st.nextSibling); else side.appendChild(dl); }
    if (side && !$('v6edge')) { var eg = document.createElement('button'); eg.type = 'button'; eg.id = 'v6edge'; eg.setAttribute('data-v6fold', '1'); eg.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 6.5L9 12l5.5 5.5"/></svg>'; side.appendChild(eg); }
    if (!$('v6bar')) {
      var ct = document.querySelector('.content'), first = ct && ct.querySelector('.view');
      if (first) { var bar = document.createElement('div'); bar.id = 'v6bar'; bar.className = 'bc-rail'; first.parentNode.insertBefore(bar, first); }
    }
  }
  // gem-in-v1 (jacob 12-10 '스킨 5가지 문제없으면 그대로'): Gemini 스킨은 고른 동안만 mod-gemini-<id>.js 의 위쪽 판(#gm-stage)을 그려요; 다른 스킨이면 닫아요
  var geminiLoadAt = {};
  function geminiSkin(room, key, live) {
    var uid = document.documentElement.getAttribute('data-uiskin') || '';
    var isGem = on() && /^gemini-[a-z0-9-]+$/.test(uid) && !document.body.classList.contains('mini');
    Object.keys(Y.mods || {}).forEach(function (k) { if (/^gemini-/.test(k) && (!isGem || k !== uid) && Y.mods[k] && Y.mods[k].close) try { Y.mods[k].close(); } catch (e) { } });
    if (!isGem || !room) return;
    var api = Y.mods && Y.mods[uid];
    if (api && api.paint) { api.paint(ROOMS, room, key, live); return; }
    if (Y.loadMod && Date.now() - (geminiLoadAt[uid] || 0) > 30000) { geminiLoadAt[uid] = Date.now(); Y.loadMod(uid, draw); }
  }
  // half-v1 (6.1 디자인 꾸러미 ②, jacob 12-10 'ㄱㄱ'): FM 옆에 반만 붙인 창(1150px 이하)에서는 메뉴 이름이 이미 숨는데 폭은 168px 그대로였어요.
  //   그 폭이면 메뉴를 아이콘 줄(v6mini, 74px)로 바꿔 본문을 넓혀요. 넓히면 저절로 돌아와요 (그 폭에서는 접기 버튼도 원래 숨어 있어요).
  function narrowNow() { try { var z = parseFloat(document.body.style.zoom) || 1; return window.innerWidth / z <= 1150; } catch (e) { return false; } }
  var NARROW = null;
  window.addEventListener('resize', function () { var n = narrowNow(); if (n !== NARROW) { NARROW = n; if (on()) draw(); } });
  // lead-v1 (6.1 디자인 꾸러미 ① 글자 위계): 카드 제목 앞 색 막대는 화면 맨 위 카드 하나에만 (나머지는 v6-polish.css 가 조용한 색으로).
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
  // club-tint-v1 (6.1 디자인 꾸러미 ③): FM이 준 우리 구단 색(d.color)을 테마에 맞게 밝기·채도를 고쳐 딱 두 곳에만 써요
  //   (로고 뒤 은은한 빛 · 지금 있는 방 막대). 점수판은 원래 구단 색이에요. 흰색·검정·회색 구단이면 스킨 색 그대로.
  //   설정 › 기본 › '구단 색 포인트'로 끌 수 있어요 (yagobi.clubtint = 'off'). 색이나 테마가 바뀔 때만 다시 계산해요.
  var CT = { k: null };
  function artWanted() { try { return localStorage.getItem('yagobi.art') !== 'off'; } catch (e) { return true; } }
  function clubTintOn() { try { return localStorage.getItem('yagobi.clubtint') !== 'off'; } catch (e) { return true; } }
  function clubTintColor(hex, theme) {
    if (!/^#[0-9a-f]{6}$/i.test(hex || '')) return '';
    var r = parseInt(hex.substr(1, 2), 16) / 255, g = parseInt(hex.substr(3, 2), 16) / 255, b = parseInt(hex.substr(5, 2), 16) / 255;
    var mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn, l = (mx + mn) / 2, s = d ? d / (1 - Math.abs(2 * l - 1)) : 0, h = 0;
    if (s < 0.12 || d < 0.08) return '';
    if (d) h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
    var light = theme === 'light';
    s = Math.min(0.82, Math.max(0.45, s)); l = light ? Math.min(0.46, Math.max(0.32, l)) : Math.min(0.74, Math.max(0.58, l));
    var c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs((h / 60) % 2 - 1)), m = l - c / 2, rgb;
    rgb = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
    return rgb.map(function (v) { return Math.round((v + m) * 255); }).join(',');
  }
  function clubTint(want) {
    var root = document.documentElement, st = root.style, theme = root.getAttribute('data-theme') || 'dark';
    var col = ''; try { col = (S.data && S.data.color) || ''; } catch (e) { }
    var rgb = want && clubTintOn() ? clubTintColor(col, theme) : '', k = rgb + '|' + theme;
    if (CT.k === k) return; CT.k = k;
    document.body.classList.toggle('v6club', !!rgb);
    if (!rgb) { ['--club-acc', '--club-acc-soft', '--club-acc-glow'].forEach(function (n) { st.removeProperty(n); }); return; }
    st.setProperty('--club-acc', 'rgb(' + rgb + ')'); st.setProperty('--club-acc-soft', 'rgba(' + rgb + ',.12)'); st.setProperty('--club-acc-glow', 'rgba(' + rgb + ',.45)');
  }
  Y.clubTintRedo = function () { CT.k = null; if (on()) draw(); };
  function draw() {
    if (window.YgTown) window.YgTown.draw(); if(Y.mods.club13) Y.mods.club13.draw();   // coalesce native data / navigation updates
    window.__v6no2d = on();
    if (!on()) { try { geminiSkin(); } catch (e) { } document.body.classList.remove('v6', 'yl', 'v6mini'); sheet('v6-base', false); sheet('v6-read', false); sheet('v6-lite', false); sheet('v6-polish', false); sheet('v6-dense', false); sheet('v6-bcast', false); clubTint(false); tg(); return; }
    build(); document.body.classList.add('v6'); tg();
    if (Y.mods.inkBook) Y.mods.inkBook.draw();
    else if (S.view === 'now' && /^claude-(classic|claret)$/.test(document.documentElement.dataset.uiskin) && !(S.data && S.data.liveMatch && S.data.liveMatch.match && S.data.liveMatch.match.live) && !/[?&](mini|overlay|note|win)=/.test(location.search)) Y.loadMod('ink-book');
    var fo = folded() || narrowNow(); if (document.body.classList.contains('v6mini') !== fo) document.body.classList.toggle('v6mini', fo); var eg2 = $('v6edge'); if (eg2) eg2.title = fo ? '메뉴 펼치기' : '메뉴 접기'; var fb = document.querySelector('#v6rooms .v6fold'); if (fb) { fb.title = fo ? '메뉴 펼치기' : '메뉴 접기 (아이콘만, 본문이 넓어져요)'; fb.setAttribute('aria-expanded', fo ? 'false' : 'true'); }
    // 레이아웃 (6 only): yagobi.layout 'yg' (default) | 'lite' → body.v6.yl; 색·모양 (yagobi.look) is a separate setting
    var lay = layout(); document.body.classList.toggle('yl', lay === 'lite'); sheet('v6-base', true); sheet('v6-read', true); sheet('v6-lite', lay === 'lite'); sheet('v6-polish', true); sheet('v6-dense', true); clubTint(true); leadCard();
    var key = curKey(), r = roomOf(key), live = false;
    sheet('v6-bcast', !!r);
    try { var lm = S.data && S.data.liveMatch && S.data.liveMatch.match; live = !!(lm && lm.live && !lm.done && !/^\s*full\s*-?\s*time\s*$/i.test(String(lm.period || ''))); } catch (e) { }   // pso-ft-v1: FM's FullTime ends the LIVE chip too
    [].forEach.call(document.querySelectorAll('#v6rooms .sub'), function (b) {
      var k = b.getAttribute('data-v6room'); b.classList.toggle('on', !!r && r.k === k); if (k === 'match') { b.classList.toggle('live', live && !(r && r.k === 'match')); b.classList.toggle('lv', live); }   // side-6-v1: LIVE chip replaces the old LIVE button
      if (k === 'play') b.classList.toggle('dim', live);
      var c = count(k), n = b.querySelector('.v6n');
      if (c.n || c.w) { if (!n) { n = document.createElement('i'); n.className = 'v6n'; b.insertBefore(n, b.querySelector('small')); } n.textContent = c.w || (c.n > 99 ? '99+' : c.n); n.classList.toggle('w', !!c.w); n.title = c.t; }
      else if (n) n.remove();
    });
    news(live); slim(); fmt(); nfold();
    var pb = $('v6pins'), ph = pinsHtml(); if (pb && pb._h !== ph) { pb.innerHTML = ph; pb._h = ph; }
    var bar = $('v6bar'); if (!bar) return;
    try { geminiSkin(r, key, live); } catch (e) { }
    // mg-art-v1 (jacob 12-11 'Magnific 다 적용'): 배경 그림 (mod-art.js, 처음 한 번은 화면이 그려진 뒤에 불러와요)
    try { if (Y.art) Y.art.room(key, r && r.k); else if (Y.loadMod && artWanted() && !Y.artWant) { Y.artWant = function () { var k2 = curKey(), r2 = roomOf(k2); Y.art.room(k2, r2 && r2.k); }; setTimeout(function () { Y.loadMod('art'); setTimeout(function () { if (!Y.art) Y.artWant = null; }, 8000); }, 400); } } catch (e) { }
    if (!r) { bar.style.display = 'none'; if ($('v6how')) $('v6how').style.display = 'none'; if ($('v6sub')) $('v6sub').style.display = 'none'; return; }
    bar.style.display = '';
    var g = grp(r, key);
    if (r && key !== '@report') { LAST[r.k] = key; if (g && g[3]) LAST['g:' + g[0]] = key; try { localStorage.setItem('yagobi.v6.last', JSON.stringify(LAST)); } catch (e) { } }
    var tabs = r.tabs.filter(function (t) { return gShow(t, key); });
    if (r.k === 'rec' && seasonOver()) tabs.sort(function (a, b) { return (b[0] === '@report') - (a[0] === '@report'); });   // season over: 시즌 결산 first
    var html = '<span class="bc-room"><b aria-hidden="true">0' + r.key + '</b>' + esc(r.n) + '</span>' + tabs.map(function (t) {
      if (t[0] === '@report') return '<button type="button" data-v6tab="@report" class="v6rep' + (key === '@report' ? ' on' : '') + '">' + esc(t[1]) + (seasonOver() && key !== '@report' ? '<i class="v6new">NEW</i>' : '') + '</button>';
      if (t[3]) return '<button type="button" data-v6tab="' + gGo(t) + '" class="' + (t === g ? 'on' : '') + '">' + esc(t[1]) + '</button>';
      return '<button type="button" data-v6tab="' + t[0] + '" class="' + (t[0] === key ? 'on' : '') + '">' + esc(t[0] === 'game' && !live && !(old('game') && label(t) !== t[1]) ? '다음 경기' : label(t)) + '</button>';
    }).join('');
    // mc-grid-v1 (6.0.1): 매치센터 배치 picker at the top right while a match is live (기본 · 큰 피치 · 3+3), app.js reads it (YG.mcLay)
    // ov-ck-v1 (jacob 12-13 card 'A + B 둘 다'): 👁 FM 위 오버레이 n/6 — the on/off checklist (mod-ovck.js); same switches as 설정 › 경기 중
    if (key === 'game' && live && Y.ovck) html += '<button type="button" class="v6ovck" data-ovck="1" title="FM 위에 띄우는 것 켜고 끄기 · 한 번에 다 끄기">👁 FM 위 오버레이 <span class="v6ovn">' + Y.ovck.count() + '/' + Y.ovck.rows.length + '</span><i>▾</i></button>';
    if (key === 'game' && live && Y.mcLay) { var ml = Y.mcLay(); html += '<select class="v6lay" data-mclay title="매치센터 배치 바꾸기 · 넓은 화면(가로 1900px 이상) · 좁으면 기본으로 보여요">' + [['', '배치: 기본'], ['grid', '배치: 3+3']]   /* lay-two-v1 (jacob 12-11 '바꿔도 딱히 달라지는게없음'): 큰 피치 only grew the pitch a little, so it went; a saved 'pitch' reads as 기본 */.map(function (o) { return '<option value="' + o[0] + '"' + (ml === o[0] ? ' selected' : '') + '>' + o[1] + (o[0] && ml === o[0] && window.innerWidth < 1900 ? ' (좁아서 기본)' : '') + '</option>'; }).join('') + '</select>'; }   // mc-lay-w-v2: say why 기본 shows
    else if (key === 'game' && !live && Y.preLay) { var pl = Y.preLay(); html += '<select class="v6lay pl" data-prelay title="다음 경기 화면 배치 바꾸기">' + [['', '배치: 신문 1면'], ['classic', '배치: 기본 (예전)'], ['hub', '배치: 프리뷰 허브'], ['prog', '배치: 매치데이 프로그램'], ['board', '배치: 작전 보드']].map(function (o) { return '<option value="' + o[0] + '"' + (pl === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'
      + (pl === '' ? (function () { var lk = 'skin'; try { lk = localStorage.getItem('yagobi.v6.nplook') || 'skin'; } catch (e) { } return '<select class="v6lay pl" data-nplook title="다음 경기 화면 색 바꾸기">' + [['skin', '색: 먹빛 (스킨)'], ['opta', '색: 옵타'], ['paper', '색: 신문']].map(function (o) { return '<option value="' + o[0] + '"' + (lk === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'; })() : ''); }   // np-look-v1
    if (key === 'matches' && Y.schLay) { var sl = Y.schLay(); html += '<select class="v6lay pl" data-schlay title="일정 · 리포트 배치 바꾸기">' + [['', '배치: 기본'], ['race', '배치: 시즌 레이스']].map(function (o) { return '<option value="' + o[0] + '"' + (sl === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'; }
    html += HOW[r.k] ? '<button type="button" class="v6q' + (HOWF[r.k] && !(HOWF[r.k] === 'auto' && HOWSEEN[r.k]) ? '' : ' on') + '" data-v6how="' + r.k + '" title="이 방에서 할 수 있는 것">?</button>' : '';
    if (bar._h !== html) { bar.innerHTML = html; bar._h = html; }
    // 묶음 탭의 칩 줄 (한 줄, 탭 줄 바로 아래)
    var sb = $('v6sub'), sh = g && g[3] ? g[3].filter(function (m) { return has(m[0]) && (!hidden(m[0]) || m[0] === key); }).map(function (m) { return '<button type="button" data-v6tab="' + m[0] + '" class="' + (m[0] === key ? 'on' : '') + '">' + esc(String(label(m)).replace(/^[^\s가-힣A-Za-z0-9]+\s*/, '')) + '</button>'; }).join('') : '';   // z3-v1: chips without emoji
    // tab-one-v1 (12-11, 기록실 › 명예의 전당 was three rows of tabs: room tab › 트로피·레전드 chip › 트로피룸/연대기/커리어 북/레전드관/유니폼):
    //   the trophy screen's own tabs join this chip row, so it is one row; its in-screen row hides (CSS below). Clicks keep app.js's data-trtab.
    if (sh && g && g[0] === 'trophy' && has('trophy')) {
      var tt = S.trTab, tOn = function (k) { return key === 'trophy' && (k === 'room' ? !/^(chron|legend|wall|book|kits|stat2)$/.test(tt || '') : tt === k); };
      sh = [['room', '트로피룸'], ['chron', '감독 연대기'], ['book', '커리어 북'], ['legend', '레전드관'], ['stat2', '통산 · 비교'], ['kits', '유니폼 · 매치볼']].map(function (x) { return '<button type="button" data-v6tab="trophy" data-trtab="' + x[0] + '" class="' + (tOn(x[0]) ? 'on' : '') + '">' + x[1] + '</button>'; }).join('')
        + '<i class="v6sub-sep"></i>' + g[3].filter(function (m) { return m[0] !== 'trophy' && has(m[0]) && (!hidden(m[0]) || m[0] === key); }).map(function (m) { return '<button type="button" data-v6tab="' + m[0] + '" class="' + (m[0] === key ? 'on' : '') + '">' + esc(String(label(m)).replace(/^[^\s가-힣A-Za-z0-9]+\s*/, '')) + '</button>'; }).join('');
    }
    if (!sb) { sb = document.createElement('div'); sb.id = 'v6sub'; sb.setAttribute('role', 'tablist'); bar.parentNode.insertBefore(sb, bar.nextSibling); }
    if (sb._h !== sh) { sb.innerHTML = sh; sb._h = sh; } sb.style.display = sh ? '' : 'none';
    var welc = false; try { welc = r.k === 'today' && localStorage.getItem('yagobi.welcome') === 'show'; } catch (e) { }   // welcome-v1: the welcome band speaks first on 홈
    if (HOWCUR !== r.k) { if (HOWCUR && HOWF[HOWCUR] === 'auto') delete HOWSEEN[HOWCUR]; HOWCUR = r.k; }   // how-once-v1 (Fable round 2): the first-visit guide folds as soon as the room is left, not at the next start
    if (HOW[r.k] && HOWF[r.k] === undefined) { HOWF[r.k] = 'auto'; HOWSEEN[r.k] = 1; try { localStorage.setItem('yagobi.v6.how', JSON.stringify(HOWF)); } catch (e) { } }   // z2-v1: the guide line shows on the first visit only, then waits behind '?'
    var hw = $('v6how'), hh = HOW[r.k] && (!HOWF[r.k] || (HOWF[r.k] === 'auto' && HOWSEEN[r.k])) && !welc ? '<b>' + esc(r.n) + '에서 할 수 있는 것</b>' + HOW[r.k].map(function (x, i) { return '<span><i>' + (i + 1) + '</i>' + esc(x) + '</span>'; }).join('') + (HOWQ[r.k] ? '<span class="v6how-q"><em>자주 묻는 것</em>' + HOWQ[r.k].map(function (q) { return '<button type="button" data-faq="' + q[0] + '">' + esc(q[1]) + '</button>'; }).join('') + '</span>' : '') + '<button type="button" data-v6how="' + r.k + '">접기</button>' : '';
    // heffem-home-v1 ① (Fable 검수: 새 머리 상자 금지 → 이 안내 줄 자리 한 줄): on 홈 the most pressing 감독 체크리스트 row
    // (Y.homeLine, same calculation, briefCard) leads this row, and stays when the guide part is folded.
    try {
      var HL = r.k === 'today' && key === 'now' && !welc ? Y.homeLine : null;
      if (HL) {
        var st = '<span class="v6st lv-' + esc(HL.lv || 'none') + (HL.who ? ' v6st-who" data-bfwho="' + esc(HL.ic) + '" role="button" tabindex="0" title="눌러서 누구인지 보기' : '') + '"><b>' + esc(HL.ic) + ' ' + esc(HL.t) + '</b>' + (HL.u ? ' · ' + esc(HL.u) : '') + (HL.fm ? ' · <em>' + esc(HL.fm) + '</em>' : '') + (HL.go ? ' <button type="button" class="v6st-go" data-v6tab="' + esc(HL.go) + '">' + esc(HL.gn) + ' ›</button>' : '') + '</span>';
        // head-one-v1 (UI redo 공통 틀): with the 알림 line on screen this status sits at its left, so 홈's head is ONE line, not two
        if (on() && document.getElementById('v6alerts')) { if (NF.hl !== st) { NF.hl = st; nfold(); } }
        else hh = hh ? hh.replace('<b>' + esc(r.n) + '에서 할 수 있는 것</b>', st + '<b class="v6st-sep">' + esc(r.n) + '에서 할 수 있는 것</b>') : st;
      } else if (NF.hl) { NF.hl = ''; nfold(); }
    } catch (e) { }
    if (!hw) { hw = document.createElement('div'); hw.id = 'v6how'; }
    if (hw.parentNode !== bar.parentNode || hw.previousSibling !== bar) bar.parentNode.insertBefore(hw, bar.nextSibling);   // tab-one-v1: guide line first, then the chip row, so tab rows stay together
    if (hw._h !== hh) { hw.innerHTML = hh; hw._h = hh; hw.style.display = hh ? '' : 'none'; }
  }
  // room badge = the old menu's badges (hidden in 6) added up for that room's tabs
  function count(k) {
    var R = ROOMS.filter(function (x) { return x.k === k; })[0], o = { n: 0, w: 0, t: '' }; if (!R) return o;
    flat(R).forEach(function (t) {
      var v = t[0].split('@')[0], d = document.querySelector('#subs .sub[data-view="' + v + '"] .nv-new'); if (!d || t[0].indexOf('@') > 0) return;
      var x = parseInt(d.textContent, 10) || 1, w = /f0b23c/i.test(d.getAttribute('style') || '') || /rgb\(240, 178, 60\)/.test(d.style.background || '');
      if (w) o.w += x; else o.n += x; o.t += (o.t ? ' · ' : '') + t[1] + ' ' + x;
    });
    return o;
  }
  // nfold-v1 (jacob 12-08 14:43 KST '이런 것들 … 그 빈자리에 알람들같은걸'): the notice bars stacked above 홈's first card
  //   (지난 경기 뒤 바뀐 것 · 클럽하우스 소식 · 지난번 여기까지 · 경기 전 점검 · 숫자 고정 …) fold into ONE line '소식 N개 펼치기' above the room;
  //   (a right-hand column was weighed: with fit-v1 zoom a spare side strip only exists past ~2600px, so it is not built). Nothing is moved: each module keeps
  //   its own element where it puts it; only a class is set, so no module fights over the first slot.
  // wel-open-v1 (screens-up ③): the first-run welcome card is never folded into a chip (it was cut to '야고비 처음이세요? 이 세 가지만…').
  var NF = { mo: null, t: 0 };
  function nfold() {
    var v = $('view-now'), bar = $('v6alerts');
    var list = [];
    if (v && S.view === 'now') {
      var stop = v.querySelector(':scope > .card.hh, :scope > .card.today, :scope > .card.livematch, :scope > .cols, :scope > .card.brief, :scope > .gpt-home');   // gpt-today-v1: GPT 홈 배치 묶음은 알림 접기에 안 들어가요
      for (var e = v.firstElementChild; e && e !== stop; e = e.nextElementSibling) if (e.tagName !== 'STYLE' && e.tagName !== 'SCRIPT' && e.id !== 'ys-check' && !e.matches('.ycfront,.locker-home,.mp-cover,.yb-welcome,.pm-home,.cap-box') && !e.querySelector(':scope > .yb-welcome') && !e.hidden && (e.textContent || '').trim()) list.push(e);
      [].forEach.call(v.querySelectorAll(':scope > .nf'), function (x) { if (list.indexOf(x) < 0) x.classList.remove('nf'); });
      if (!NF.mo && window.MutationObserver) { NF.mo = new MutationObserver(function () { if (NF.t) return; NF.t = requestAnimationFrame(function () { NF.t = 0; nfold(); }); }); NF.mo.observe(v, { childList: true }); }
    }
    // ins-bar-v1 (jacob 12-11 '인사이트만 옮겨서' → 알림 줄 빈 오른쪽): Yagobi 인사이트 sits in this line as one sentence + '전부 보기',
    //   so 시즌 흐름 no longer stretches the top row; the card lower on 홈 hides while the line carries it (body.nf-insb)
    var INS = []; if (v && S.view === 'now') { try { INS = Y.insFacts ? Y.insFacts(S.data) || [] : []; } catch (e) { INS = []; } }
    document.body.classList.toggle('nf-insb', !!INS.length);
    var G = null; try { G = Y.checkRows ? Y.checkRows(S.data) : null; } catch (e) { }
    var gN = G ? G.now.length : 0, gP = G ? G.pre.filter(function (r) { return !(r.ic && G.now.some(function (n) { return n.ic === r.ic; })); }).length : 0;
    // cnt-quiet-v1 (Fable 12-12): the 알림함 counts stay on quiet days
    var cntKeep = (gN || gP) && v && S.view === 'now' && !liveKey();   // only on 홈 outside a live match (the half-time sheet needs the room)
    if (list.length < 2 && !INS.length && !cntKeep) { list.forEach(function (x) { x.classList.remove('nf'); }); if (bar) bar.remove(); document.body.classList.remove('nf-has'); return; }
    var fold = list.length >= 2; if (!fold) { list.forEach(function (x) { x.classList.remove('nf'); }); list = []; }
    list.forEach(function (x) { if (!x.classList.contains('nf')) x.classList.add('nf'); });
    // nf-chips-v1 (tidy-1210 S1 '위 알림 5줄 → 한 줄'): one chip per notice in one row; a chip opens only its own line (again = closes),
    // '모두' opens every line as before. Nothing is removed: the notices stay where their modules put them, only folded.
    if (NF.one && list.indexOf(NF.one) < 0) NF.one = null;
    var allOpen = document.body.classList.contains('nf-open');
    list.forEach(function (x) { x.classList.toggle('nf-show', !allOpen && x === NF.one); });
    var chipTxt = function (x) {
      var h = x.querySelector('b, h4, h3, .yq-sec, strong'), ht = String((h || x).textContent || '').replace(/^[^\wㄱ-힣]+/, '').replace(/\s+/g, ' ').trim();
      var tw = document.createTreeWalker(x, 4), tn, tp = []; while ((tn = tw.nextNode())) { if (!(tn.parentNode && tn.parentNode.closest && tn.parentNode.closest('.yb-tempo, .yb-more, .yb-fold, .yb-x, .nf-skip')) && !(h && h.contains(tn))) tp.push(tn.nodeValue); }   // chip-gap-v1: '승' + '2029.04.21' no longer glued, button words left out
      var all = tp.join(' ').replace(/✕/g, ' ').replace(/\s+/g, ' ').trim();
      var rest = (h ? all : all.slice(ht.length)).replace(/^[^\wㄱ-힣£$€₩]+/, '');   // the heading's own words are skipped above (h.contains)
      if (ht.length > 18) ht = ht.slice(0, 17) + '…'; if (rest.length > 26) rest = rest.slice(0, 25) + '…';
      return '<b>' + esc(ht || '알림') + '</b>' + (rest ? '<small>' + esc(rest) + '</small>' : '');
    };
    var insTx = function (h) { return String(h || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(); };
    var insH = INS.length ? '<span class="nf-ins' + (NF.insOpen ? ' on' : '') + '"><b>💡 인사이트</b><span class="nf-it">' + esc(insTx(INS[0][1])) + '</span>' + '<button type="button" class="nf-ia" data-nfins="1" aria-expanded="' + !!NF.insOpen + '">' + (NF.insOpen ? '접기 ▴' : '전부 보기 ' + INS.length + ' ›') + '</button>'
      + (NF.insOpen ? '<div class="nf-insp">' + INS.map(function (f) { return '<p><span>' + f[0] + '</span> ' + f[1] + '</p>'; }).join('') + '</div>' : '') + '</span>' : '';
    // head-one-v1: the 🔔 알림함's two worked-out groups as counts at the right end (one click opens it); the status line (NF.hl) at the left
    var cnt = gN || gP ? '<button type="button" class="nf-cnt" data-nfbell="1" title="알림함에서 지금 처리할 일 보기">' + (gN ? '<span class="nf-g1">오늘 할 일 ' + gN + '건</span>' : '') + (gP ? '<span class="nf-g2">다음 경기 전 ' + gP + '건</span>' : '') + '<em>알림함 →</em></button>' : '';
    var html = (NF.hl ? '<span class="nf-hl">' + NF.hl + '</span>' : '') + (fold ? '<button type="button" class="nf-c nf-n" data-nfall="1" aria-expanded="' + allOpen + '">소식 ' + list.length + '개 ' + (allOpen ? '접기 ▴' : '펼치기 ▾') + '</button><span class="nf-chips">' + list.map(function (x, i) { return '<button type="button" class="nf-chip' + (!allOpen && x === NF.one ? ' on' : '') + '" data-nfi="' + i + '" aria-pressed="' + (!allOpen && x === NF.one) + '">' + chipTxt(x) + '</button>'; }).join('') + '</span>'
      : '') + insH + cnt;
    if (!bar) { bar = document.createElement('div'); bar.id = 'v6alerts'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', '알림');
      bar.onclick = function (e) {
        if (e.target.closest && e.target.closest('[data-nfbell]')) { e.stopPropagation(); try { Y.qol.alarm('tasks'); } catch (er) { } return; }
        var ib = e.target.closest && e.target.closest('[data-nfins]'); if (ib) { NF.insOpen = !NF.insOpen; bar._h = ''; nfold(); return; }
        var t = e.target.closest && e.target.closest('[data-nfi], [data-nfall]'); if (!t) return;
        if (t.hasAttribute('data-nfall')) { document.body.classList.toggle('nf-open'); NF.one = null; }
        else { var x = (NF.list || [])[+t.getAttribute('data-nfi')]; document.body.classList.remove('nf-open'); NF.one = NF.one === x ? null : x; }
        bar._h = ''; nfold();
      }; }
    NF.list = list;
    if (bar.parentNode !== v.parentNode || bar.nextSibling !== v) v.parentNode.insertBefore(bar, v);
    if (bar._h !== html) { bar.innerHTML = html; bar._h = html; }
    document.body.classList.add('nf-has');
  }
  // 클럽하우스 소식: one quiet line on 홈 > 오늘, only when something is waiting (never a toast, never during our match)
  function news(live) {
    var v = $('view-' + S.view), old = $('v6news'); if (!v) { if (old) old.remove(); return; }
    var items = [], d = S.data || {}, lab = '클럽하우스 소식';
    if (!live && S.view === 'matches') {
      // after the whistle: 매치센터 > 리포트 hands over to 클럽하우스 (fun things about the match just played)
      try { var p = (d.recent || [])[0], tp = p && Date.parse(p.date), tn = Date.parse(Y.topDate ? Y.topDate(d) : d.gameDate); if (p) { lab = (tn - tp <= 864e5 ? '방금 경기' : '지난 경기 ' + esc(p.opp || '')) + ' · 클럽하우스'; items.push('<button type="button" data-v6tab="story">📰 신문</button>', '<button type="button" data-v6tab="cards">🎴 카드</button>', '<button type="button" data-v6tab="fans">📣 팬 반응</button>'); } } catch (e) { }
    }
    if (!live && S.view === 'now') {
      try { var g = (d.next || [])[0], t0 = Date.parse(Y.topDate ? Y.topDate(d) : d.gameDate), t1 = g && Date.parse(g.date); if (g && t1 - t0 >= 0 && t1 - t0 <= 864e5) items.push('<button type="button" data-npopen="1">📰 내일 경기 신문 도착</button>'); } catch (e) { }
      // yc-quiet-v1: coins stay inside 클럽하우스 (its own badge), not on 홈
      try { var tl = Y.mods && Y.mods.tale && Y.mods.tale.newsItems ? Y.mods.tale.newsItems(d) : []; (tl || []).slice(0, 2).forEach(function (x) { if (typeof x === 'string' && x) items.push(x); }); } catch (e) { } // 재미 2탄 마일스톤 (mod-tale)
      try { var tp = Y.tfPost ? Y.tfPost.items(d) : []; if (tp && tp.length) { lab = '📸 이적 확정 · 포스터'; items = tp.concat(items); } } catch (e) { }   // tf-post-v1: the day's moves lead the line (its label names them in the 알림 chip)
      try { var c = document.querySelector('#subs .sub[data-view="cards"] .nv-new'); if (c) items.push('<button type="button" data-v6tab="cards">🎴 새 카드<i>' + esc(c.textContent) + '</i></button>'); } catch (e) { }
    }
    var tz = ''; if (!live && S.view === 'now') { try { tz = Y.brief && Y.brief.introSeg ? Y.brief.introSeg() || '' : ''; } catch (e) { tz = ''; } }   // pol-home-v2: 진행 템포 joins this line
    if (tz && !items.length) tz = tz.replace('class="v6n-tempo"', 'class="v6n-tempo only"').replace(/<\/span>$/, '<small>경기 뒤 팝업이 많아 진행이 끊기면 ‘빠른’ · 고르면 이 줄은 사라지고 설정에 남아요</small></span>');
    var html = (items.length ? '<b>' + lab + '</b>' + items.join('') : '') + tz;
    if (!html) { if (old) old.remove(); return; }
    if (!old) { old = document.createElement('div'); old.id = 'v6news'; old.className = 'v6news'; }
    if (old.parentNode !== v || v.firstChild !== old) v.insertBefore(old, v.firstChild);
    if (old._h !== html) { old.innerHTML = html; old._h = html; }
  }
  // FM 순서 표 (fmtab-v1): FM 에서 보던 표를 FM 열 순서 그대로, 접을 수 있는 칸 하나로. mod-fmtab.js 는 필요할 때만 불러온다.
  //   기록>시즌 전망 = 전체 순위표 · 경기 리포트 = 다가오는 경기(지난 결과는 아래 지난 경기 기록과 겹쳐서 뺌) · 스쿼드 = 선수 목록(처음엔 접힘)
  //   홈 > 오늘에는 넣지 않는다: 홈에 리그 순위표 카드가 이미 있어서 겹친다.
  var FMT = { predict: ['league', {}, '순위표 (FM 순서)', 1, 'top'], matches: ['fixtures', { limit: 6, one: 1 }, '일정 · 결과 (FM 순서)', 1, 'top'], squad: ['squad', {}, '선수 목록 (FM 순서)', 0, 'top'] }, FML = 0;
  // 야고비 Lite 는 FM 표가 먼저: 처음엔 모든 FM 표가 펼쳐져 있다 (사람이 접으면 그대로 기억)
  function fmtOpen(v) { var d0 = !!FMT[v][3] || layout() === 'lite'; try { var x = localStorage.getItem('yagobi.v6.fmt.' + v); return x == null ? d0 : x === '1'; } catch (e) { return d0; } }
  function fmt() {
    var old = $('v6fmt'), c = on() && S.mode === 'live' && !(S.view === 'squad' && S.sqTab !== 'list') && FMT[S.view], v = c && $('view-' + S.view), d = S.data;
    if (!c || !v || !d) { if (old) old.remove(); return; }
    if (!(Y.mods && Y.mods.fmtab)) { if (!FML && Y.loadMod) { FML = 1; try { Y.loadMod('fmtab', function () { fmt(); }); } catch (e) { } } return; }
    var op = fmtOpen(S.view); try { if (S.view === 'predict' && Y.prsSeason && Y.prsSeason(d) && localStorage.getItem('yagobi.v6.fmt.predict') == null) op = false; } catch (e) { }   // prs-v1: before the first league game the 0-point table folds under the season preview
    var sig = S.view + '|' + (d.version || '') + '|' + (d.gameDate || '') + '|' + op + '|' + document.body.classList.contains('yl') + '|' + (d.capaMode || 0) + '|' + (function () { try { return localStorage.getItem('yagobi.sq.capav') || 0; } catch (e) { return 0; } })();   // capa-scout-v1: CA/PA 칸 켜고 끄면 바로
    if (!old) { old = document.createElement('details'); old.id = 'v6fmt'; old.className = 'card v6fmt'; old.style.order = '-1'; } // 스쿼드처럼 order 로 줄 세우는 화면에서도 맨 위
    if (old._sig !== sig) {
      var h = ''; if (op) { try { h = Y.mods.fmtab.table(c[0], d, c[1]); } catch (e) { h = ''; } }
      if (op && !h) { old.remove(); old._sig = ''; return; }
      old.open = op; old.innerHTML = '<summary>' + esc(c[2]) + '<small>FM 순서 · 야고비 숫자 더함</small></summary><div class="v6fmt-b">' + h + '</div>'; old._sig = sig;
      if (c[0] === 'fixtures') [].forEach.call(old.querySelectorAll('.fmt-rs, .fmt-h'), function (x) { if (x.classList.contains('fmt-rs') || /지난 결과/.test(x.textContent)) x.remove(); else if (/다가오는 경기/.test(x.textContent)) x.remove(); });
    }
    var pr = $('v6fmtpair'); if (pr && pr.parentNode === v && old.parentNode === pr) old = pr;   // bud-side-v1: the pair moves as one
    var at = c[4] === 'end' ? null : ($('v6news') && $('v6news').parentNode === v ? $('v6news').nextSibling : v.firstChild);
    if (old.parentNode !== v || (at ? old.nextSibling !== at && old !== at : v.lastChild !== old)) v.insertBefore(old, at);
    if (S.view === 'squad') try { budPair(v); } catch (e) { }
  }
  // bud-side-v1 (jacob 12-10 '밑으로 내려서 선수 목록이랑 같이'): ⏱ 출전 시간 예산 sits in the empty right half beside 선수 목록 (FM 순서);
  //   narrow windows (<1500) stack it under the list. A row clicked in the list opens that man's place in the budget (mod-desk10 budPick).
  function budPair(v) {
    var fm = $('v6fmt'), bu = v.querySelector('.d10-bu'); if (!fm || !bu) return;
    var pr = $('v6fmtpair'), home = $('v6buhome');
    if (!fm.open) { if (home && bu.parentNode === pr) home.parentNode.insertBefore(bu, home); return; }   // list folded: the budget goes back to its own place
    if (!pr) { pr = document.createElement('div'); pr.id = 'v6fmtpair'; pr.className = 'v6fmt-pair'; }
    if (fm.parentNode !== pr) { fm.parentNode.insertBefore(pr, fm); pr.appendChild(fm); }
    if (bu.parentNode !== pr) { if (!home || !v.contains(home)) { home = document.createElement('i'); home.id = 'v6buhome'; home.hidden = true; } bu.parentNode.insertBefore(home, bu); pr.appendChild(bu); }
  }
  document.addEventListener('click', function (e) {
    var tr = e.target.closest && e.target.closest('#v6fmtpair #v6fmt tbody tr'); if (!tr) return; var nm = tr.querySelector('td.tm'); if (!nm || !(Y.mods && Y.mods.desk10 && Y.mods.desk10.budPick)) return;
    [].forEach.call(document.querySelectorAll('#v6fmtpair #v6fmt tr.bp-on'), function (x) { x.classList.remove('bp-on'); }); tr.classList.add('bp-on'); Y.mods.desk10.budPick(nm.textContent.trim());
  });
  // 설정 > 화면: 6 에서는 맨 위에 '레이아웃' 줄 (색·모양 = 화면 테마와는 따로). 설정 창이 열릴 때만 한 번 넣는다.
  function setRow() {
    var g = on() && document.querySelector('.st-ov #st-look .st-grid'); if (!g) return;
    var r = $('v6layrow');
    if (!r) { r = document.createElement('div'); r.id = 'v6layrow'; r.className = 'st-opt'; r.setAttribute('data-sttxt', '화면 모양 레이아웃 야고비 lite fm 느낌'); r.innerHTML = '<span class="st-ol"><b>화면 모양</b><small>Lite = FM처럼 표를 촘촘하게 보여 줘요</small></span><div class="seg"><button type="button" data-v6lay="yg">야고비</button><button type="button" data-v6lay="lite">야고비 Lite (FM 느낌)</button></div>'; g.insertBefore(r, (g.classList.contains('st-quick') ? g.children[2] : g.firstChild) || null); }
    [].forEach.call(r.querySelectorAll('[data-v6lay]'), function (x) { x.classList.toggle('on', x.getAttribute('data-v6lay') === layout()); });
  }
  if (window.MutationObserver) new MutationObserver(function (ms) { for (var i = 0; i < ms.length; i++) for (var j = 0; j < ms[i].addedNodes.length; j++) { var n = ms[i].addedNodes[j]; if (n.classList && n.classList.contains('st-ov')) { try { setRow(); } catch (e) { } return; } } }).observe(document.body, { childList: true });
  // first time on: a 30-second note, once
  function tour() {
    try { if (localStorage.getItem('yagobi.v6.tour')) return; localStorage.setItem('yagobi.v6.tour', '1'); if (localStorage.getItem('yagobi.welcome') === 'show') return; } catch (e) { return; }   // welcome-v1: a new user never had the old menu
    var t = document.createElement('div'); t.id = 'v6tour'; t.setAttribute('role', 'dialog');
    t.innerHTML = '<h4>메뉴가 방 6개로 바뀌었어요</h4><ul><li>왼쪽 <b>홈 · 매치센터 · 선수단 · 이적시장 · 기록실</b>, 맨 아래 <b>클럽하우스</b></li><li>방 안의 화면은 위쪽 탭으로 골라요</li><li><kbd>1</kbd>~<kbd>6</kbd> 방 옮기기 · <kbd>[</kbd> <kbd>]</kbd> 탭 넘기기 · 글자 단축키(G, M…)는 그대로</li><li>위쪽 <b>' + (REL ? '예전 메뉴로' : '6 미리보기 켜짐') + '</b>를 누르면 언제든 예전 메뉴로 돌아가요</li></ul><button type="button" data-v6tourx="1">알겠어요</button>';
    document.body.appendChild(t);
  }
  function layout() { try { return localStorage.getItem('yagobi.layout') === 'lite' ? 'lite' : 'yg'; } catch (e) { return 'yg'; } }
  // look layers from the design hand-off: loaded only when used (v6-base under 6, v6-lite only for 야고비 Lite). A missing file is just skipped.
  // css-retry-v1 (jacob 12-08 14:21 home + 매치센터: white empty boxes = v6-only buttons with no style): a sheet that failed to load once
  // (the PC's files were being replaced at that moment) was switched off for the whole session. It is asked again 4 times (1 · 3 · 8 · 20 s).
  function sheetRetry(n, id, k) {
    var l = $(id); if (!l) return; if (k >= 4) { l.disabled = true; try { if (YG.diag) YG.diag('rooms', n + '.css failed 5 times'); } catch (e) { } sheetInline(n, id); return; }
    setTimeout(function () { var o = $(id); if (!o) return; var x = document.createElement('link'); x.id = id; x.rel = 'stylesheet'; x.href = '/' + n + '.css?b=' + encodeURIComponent(window.BUILD_TAG || '') + '&r=' + (k + 1) + '.' + Date.now();
      x.onerror = function () { sheetRetry(n, id, k + 1); }; x.onload = function () { sheetCheck(n, id); }; o.parentNode.replaceChild(x, o); }, [1000, 3000, 8000, 20000][k]);
  }
  // css-inline-v1 (jacob 12-08 '흰띠': white bars on 홈 and 매치센터 = buttons none of v6-base's rules reached, while the sheet
  //   counted as loaded): a v6 sheet that loads without its rules (or never loads) is fetched as text and put in a <style> next to it.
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
  // 슬림 점수판 (sb-slim-v1): under 6, during our live match, a 46px bar replaces the big scoreboard (큰 점수판 brings it back).
  // win % comes from the app's one model (YG.winOddsFor = the same numbers as '이대로' and the 승리 확률 chart).
  var SB = { ld: 0 };
  // 상점 스코어보드 꾸미기(프레임·스타일·각인)는 슬림 점수판에도 입혀짐 (mod-sbslim 6f53faa) → 기본은 슬림
  function sbBig() { try { var v = localStorage.getItem('yagobi.v6.sbbig'); return v === '1'; } catch (e) { return false; } }
  // sb-hero-v1 (12-07 jacob '스코어보드 더 크게 · 업글'): 기본 = 큰 점수판 2 (방송 그래픽 급). 버튼 하나로 슬림 ↔ 큰 점수판 2
  function sbHero() { try { return localStorage.getItem('yagobi.v6.sbstyle') !== 'slim'; } catch (e) { return true; } }
  function slim() {
    var v = $('view-game'), d = S.data, m = d && d.liveMatch && d.liveMatch.match, hero = v && v.querySelector('.mtc-sb');
    var want = on() && !!hero && !!m && m.live && !m.done && !sbBig();
    document.body.classList.toggle('sbslim', want); document.body.classList.toggle('sbhero', want && sbHero());   // mc-desk-v1: 큰 점수판 2 아래 배치 (CSS는 mod-sbslim 안)
    var host = $('sbSlim'), tg2 = $('sbBigT'), show = on() && S.view === 'game' && !!hero && !!m && m.live && !m.done;
    // the bar lives just above #view-game (outside what the app redraws every second), so it is written only when its numbers change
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
      try { var gp = v.querySelector('.gm-pause'); if (gp) op.pause = (gp.firstChild && gp.firstChild.nodeType === 3 ? gp.firstChild.nodeValue : gp.textContent).replace(/[^\uAC00-\uD7A3\s]/g, '').trim() || '일시정지'; } catch (e) { }
      try { var fl = v.querySelector('.dk-srcl'), fr = v.querySelector('.dk-srcr'); if (fl && fl.innerHTML) op.fl = fl.innerHTML; if (fr && fr.innerHTML) op.fr = fr.innerHTML; } catch (e) { }   // mc-desk-v3: 점수판 양옆 = 경기 기록 · 교체 체크
      try { var gsm = v.querySelector('.gs-mc'); op.gs = gsm ? gsm.innerHTML : ''; } catch (e) { }   // gs-top-v1: the goal strip rides in the board's top row
      try { var cb = v.querySelector('.mtc-sb .sbx-co .co-b'), cp = cb && cb.querySelector('p'), ct = cb && cb.querySelector('b small'), cc = cb && cb.querySelector('.co-cat'), cn = cb && cb.querySelector('.co-nx'); if (cp && cp.textContent.trim()) op.co = [ct ? ct.textContent.trim() : '', cp.textContent.trim(), cc ? cc.textContent.trim() : '', cc ? (cc.getAttribute('data-tone') || '') : '', cn ? cn.textContent.trim() : '']; } catch (e) { }
    }
    try { Y.sbSlim.render(host, m, op); } catch (e) { }
    // co-one-v2 (Fable 12-08): the 비서 photo pop-up goes only when it says what the board's 비서 strip already says; other lines still pop up
    try { if (op.co && op.co[1]) { var k0 = op.co[1].replace(/\s+/g, '').slice(0, 24); [].forEach.call(document.querySelectorAll('.co-toast'), function (t) { if (k0 && (t.textContent || '').replace(/\s+/g, '').indexOf(k0) >= 0) t.remove(); }); } } catch (e) { }
  }
  function go(key) { if (key === '@report') { var rb = document.querySelector('.mode[data-mode="report"]'); if (rb) rb.click(); setTimeout(draw, 0); return; } if (key === 'shop') { try { Y.navGo('ach'); } catch (e) { } var b = document.querySelector('[data-hub="shop"]'); if (b) b.click(); else { try { window.YG.shop.open(''); } catch (e) { } } return; } try { Y.navGo(key); } catch (e) { } setTimeout(draw, 0); }
  function openRoom(k) {
    var r = ROOMS.filter(function (x) { return x.k === k; })[0]; if (!r) return;
    var last = LAST[k], first = flat(r).filter(function (t) { return has(t[0]) && t[0] !== 'shop' && !hidden(t[0]); })[0];
    // nsp-v1 (jacob 12-09 '시즌 끝나고 이적시장에 다음 시즌 준비'): the first visit to 이적시장 once a season is over opens 다음 시즌 준비 (once per save and season, Fable 12-09)
    try { var dd = S.data || {}, sk = String(dd.career || dd.club || '') + '|' + String(dd.season || dd.gameDate || '').slice(0, 9); if (k === 'buy' && has('nsp') && dd.seasonComplete && (LAST.nspSeen || {})[sk] !== 1) { var NS0 = LAST.nspSeen && typeof LAST.nspSeen === 'object' ? LAST.nspSeen : {}; NS0[sk] = 1; var ks = Object.keys(NS0); if (ks.length > 40) delete NS0[ks[0]]; LAST.nspSeen = NS0; try { localStorage.setItem('yagobi.v6.last', JSON.stringify(LAST)); } catch (e) { } go('nsp'); return; } } catch (e) { }
    go(last && has(last) && last !== 'shop' ? last : first ? first[0] : 'now');
  }
  function step(dir) {
    var r = roomOf(curKey()); if (!r) return;
    var T = flat(r).filter(function (t) { return has(t[0]) && t[0] !== 'shop' && !hidden(t[0]); }).map(function (t) { return t[0]; }), i = T.indexOf(curKey());
    if (i < 0) i = 0; go(T[(i + dir + T.length) % T.length]);
  }
  // top bar in 6: date · FM state · 알림 · 6 switch stay; the rest moves (the real buttons, so their popups still work) under ⋯
  // mute-all-v1 (jacob 12-05 '소리 다 끄기'): 🔊/🔇 stays on the top bar (icon only) so it is in the same place on every screen
  // tb-more-v1 (12-10 review P2-1 '상단 버튼 9개 밀집'): 📋 패치 노트 joins ⋯; 찾기 · 예전 메뉴로 · 날짜 · 연결 · ❓ 도움말 (newcomers) · 🔊 stay
  var MORE = ['wnBtn', 'yqNav', 'lvBtn', 'verPill', 'aiChip', 'fbBtn', 'coachOn', 'miniOn', 'refresh', 'achPopBtn'], PH = {};   // side-6-v1: 업적 알림 켜기/끄기 = a setting, out of the side menu
  function more() {
    var o = on(), m = $('v6more'), bar = $('v6tg') && $('v6tg').parentNode; if (!bar) return;
    if (o && !m) {
      m = document.createElement('span'); m.id = 'v6more'; m.innerHTML = '<button type="button" class="ghost" id="v6moreb" aria-haspopup="true" title="나머지 버튼">⋯</button><div id="v6morep" role="menu" hidden><div class="v6lay"><span>레이아웃</span><button type="button" data-v6lay="yg">야고비</button><button type="button" data-v6lay="lite">야고비 Lite (FM 느낌)</button></div></div>';
      bar.appendChild(m);
    }
    var pan = $('v6morep'); if (pan) [].forEach.call(pan.querySelectorAll('[data-v6lay]'), function (x) { x.classList.toggle('on', x.getAttribute('data-v6lay') === layout()); });
    MORE.forEach(function (id) {
      var e = $(id); if (!e) return;
      if (o && pan && e.parentNode !== pan) { if (!PH[id]) { PH[id] = document.createComment('v6:' + id); e.parentNode.insertBefore(PH[id], e); } pan.appendChild(e); }
      else if (!o && PH[id] && PH[id].parentNode && e.parentNode !== PH[id].parentNode) PH[id].parentNode.insertBefore(e, PH[id]);
    });
    if (!o && m) m.remove();
  }
  // the switch in the top bar (always there, so 6 can be turned off again)
  function tg() {
    var b = $('v6tg');
    if (!b) {
      var anchor = [$('wnBtn'), $('verPill'), $('v6more')].filter(function (x) { return x && x.parentNode && !x.closest('#v6morep'); })[0]; if (!anchor) return;   // tb-more-v1: never inside ⋯
      b = document.createElement('button'); b.type = 'button'; b.id = 'v6tg'; b.className = 'verpill';
      b.title = REL ? '예전 메뉴(왼쪽 긴 목록)로 돌아가요. 다시 누르면 방 6개로. 기록·설정은 그대로예요.' : '야고비 6 미리보기: 메뉴를 방 6개로 바꿔 봐요. 다시 누르면 지금 메뉴로 돌아가요. 기록·설정은 그대로예요.';
      anchor.parentNode.insertBefore(b, anchor.nextSibling);
    }
    var o = on(); b.classList.toggle('on', o); b.textContent = REL ? (o ? '예전 메뉴로' : '야고비 6 으로') : (o ? '6 미리보기 켜짐' : '6 미리보기');
    // fm-chip-v1 ② (UI redo 공통 틀, jacob 12-12 '이대로 만들기'): in 6 '예전 메뉴로' is a ⋯ item (the loudest button on the bar was the way out);
    //   with the old menu it is back on the bar as '야고비 6 으로', so 6 is always one click away
    var mw = $('v6more'); if (!o && mw && b.closest('#v6more')) mw.parentNode.insertBefore(b, mw);
    more();
    var pn = $('v6morep'); if (REL && o && pn && b.parentNode !== pn) { b.classList.add('v6tg-in'); pn.appendChild(b); } else if (!o) b.classList.remove('v6tg-in');
  }
  document.addEventListener('toggle', function (e) { var t = e.target; if (!t || t.id !== 'v6fmt' || !FMT[S.view]) return; if (t.open === fmtOpen(S.view)) return; try { localStorage.setItem('yagobi.v6.fmt.' + S.view, t.open ? '1' : '0'); } catch (er) { } fmt(); }, true);
  document.addEventListener('click', function (e) {
    var fd = e.target && e.target.closest && e.target.closest('[data-v6fold]'); if (fd) { setFold(!folded()); draw(); try { window.dispatchEvent(new Event('resize')); } catch (er) { } return; }
    var t = e.target.closest ? e.target : null; if (!t) return;
    var mb = t.closest('#v6moreb'), mp = $('v6morep');
    if (mb && mp) { mp.hidden = !mp.hidden; return; }
    if (mp && !mp.hidden && !t.closest('#v6morep')) mp.hidden = true;
    var ly = t.closest('[data-v6lay]'); if (ly) { try { localStorage.setItem('yagobi.layout', ly.getAttribute('data-v6lay')); } catch (er) { } draw(); more(); setRow(); return; }
    var b = t.closest('#v6tg'); if (b) { try { localStorage.setItem('yagobi.v6', on() ? '0' : '1'); } catch (er) { } draw(); if (on()) tour(); else { var tt = $('v6tour'); if (tt) tt.remove(); var nw = $('v6news'); if (nw) nw.remove(); var fx = $('v6fmt'); if (fx) fx.remove();   /* fmt-off-v1 (PC 12-06: the FM-order table stayed in 예전 메뉴 with no v6 CSS → giant crests) */ try { Y.navGo(S.view || 'now'); } catch (er) { } } try { if (Y.rerender) Y.rerender(); } catch (er) { } return; }   /* sq-rooms-v1: both menus redraw rooms that differ (선수단 · 스쿼드 플랜) */
    if (t.closest('[data-v6tourx]')) { var tw = $('v6tour'); if (tw) tw.remove(); return; }
    if (!on()) return;
    if ($('v6tour') && t.closest('[data-v6room],[data-v6tab]')) $('v6tour').remove();
    var r = t.closest('[data-v6room]'); if (r) { openRoom(r.getAttribute('data-v6room')); return; }
    if (t.closest('#sbBigT')) { try { if (sbBig()) localStorage.setItem('yagobi.v6.sbbig', '0'); else localStorage.setItem('yagobi.v6.sbstyle', sbHero() ? 'slim' : 'hero'); } catch (er) { } if (Y.sbSlim) Y.sbSlim._S.sig = ''; slim(); return; }
    var hq = t.closest('[data-v6how]'); if (hq) { var hk = hq.getAttribute('data-v6how'); HOWF[hk] = HOWF[hk] && !(HOWF[hk] === 'auto' && HOWSEEN[hk]) ? 0 : 1; try { localStorage.setItem('yagobi.v6.how', JSON.stringify(HOWF)); } catch (er) { } draw(); return; }
    var x = t.closest('[data-v6tab]'); if (x) { go(x.getAttribute('data-v6tab')); return; }
    if (t.closest('[data-dktab],[data-trtab],[data-cdtab],.mode')) setTimeout(draw, 0);
  });
  // keys 1~6 = rooms, [ ] = previous / next tab. Typing in a box, or with Ctrl/Alt/Meta held, is left alone.
  document.addEventListener('keydown', function (e) {
    if (!on() || e.ctrlKey || e.altKey || e.metaKey) return;
    var a = document.activeElement, tag = a && a.tagName; if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (a && a.isContentEditable)) return;
    if (e.key === 'Escape' && $('v6tour')) { $('v6tour').remove(); return; }
    if (document.querySelector('.tw-ov,.diag-ov,.modal:not([hidden]),.rs-ov,.rs-card')) return;   // recshow-v1: not under 감상 모드
    var r = ROOMS.filter(function (x) { return x.key === e.key; })[0];
    if ((r || e.key === '[' || e.key === ']') && $('v6tour')) $('v6tour').remove();
    if (r) { e.preventDefault(); e.stopImmediatePropagation(); openRoom(r.k); return; }
    if (e.key === '[' || e.key === ']') { e.preventDefault(); e.stopImmediatePropagation(); step(e.key === ']' ? 1 : -1); }
  }, true);
  window.addEventListener('yagobi:uiskin', draw);
  window.addEventListener('yagobi:view', function () { setTimeout(draw, 0); });
  setInterval(function () { if (on() && !document.hidden) draw(); }, 4000);   /* cons-tick-v1: nothing to redraw while 야고비 is hidden/minimized */
  // 홈 > 오늘 is redrawn by the app; put the 클럽하우스 line back right after (only while 6 is on)
  (function () { var g = $('view-game'); if (!g || !window.MutationObserver) return; var q = 0; new MutationObserver(function () { if (q) return; q = 1; setTimeout(function () { q = 0; try { slim(); } catch (e) { } }, 400); }).observe(g, { childList: true, subtree: true }); })(); // at most one look per 0.4 s; draws only when the bar's numbers change
  ['view-now', 'view-matches', 'view-predict', 'view-squad'].forEach(function (id) { var v = $(id); if (!v || !window.MutationObserver) return; var q = 0; new MutationObserver(function () { if (q || !on() || id !== 'view-' + S.view) return; q = 1; try { var lm = S.data && S.data.liveMatch && S.data.liveMatch.match; if (!v.contains($('v6news'))) news(!!(lm && lm.live && !lm.done)); if (FMT[S.view] && !v.contains($('v6fmt'))) fmt(); } catch (e) { } q = 0; }).observe(v, { childList: true }); });
  Y.mods = Y.mods || {}; Y.mods.rooms = { ROOMS: ROOMS, currentRoom: function(){return roomOf(curKey())?.k}, tick: function(d){ if(window.YgTown) window.YgTown.tick(d); }, draw: draw, open: openRoom, on: on };
  // no2d-v1: 6 shelves the 2D pitch; if an older setting (or '풍부') left the game-side 2D reads on, turn them off once
  window.__v6no2d = on();
  if (on()) try { fetch('/api/perf', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j && j.pitch === true) fetch('/api/perf?pitch=0', { method: 'POST' }).catch(function () { }); }).catch(function () { }); } catch (e) { }
  draw();
  if (REL && on()) setTimeout(tour, 1500); // 정식판: 처음 켠 사람에게 30초 안내 한 번 (다른 첫 화면 안내가 먼저 뜨도록 조금 늦게)
})();

;(function(){
// Clubhouse 13. A snapshot is built only on explicit open, never by a match tick.
function makeClub13(Y,art){
'use strict';
const text=x=>typeof x==='string'||typeof x==='number'?String(x).trim():'';
const esc=x=>text(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const arr=a=>Array.isArray(a)?a.filter(x=>x&&typeof x==='object'&&!Array.isArray(x)):[];
const num=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0?x:null;
const fmt=x=>num(x)==null?'—':x.toLocaleString('ko-KR');
const day=x=>{if(!/^\d{4}-\d\d-\d\d(?:$|[T ])/.test(text(x)))return '';const s=text(x).slice(0,10);return /^[1-9]\d{3}-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s?s:''};
const id=x=>/^[1-9]\d{0,18}$/.test(text(x?.id))?text(x.id):'';
const yes=x=>x===true||x===1||x==='1'||x==='true';
const playing=d=>{const m=d?.liveMatch?.match;return !!(yes(m?.live)&&!yes(m?.done)||d?.archive||!d?.club||!d?.career||!day(d?.gameDate)||Y.state?.noClub)};
const identity=d=>JSON.stringify([d.career,d.club]),key=d=>'yagobi.club13.v1.'+identity(d);
const pos=x=>text(x?.pos||x?.position||x?.posName).toUpperCase().replace(/\s/g,'');
function role(x){
 const p=pos(x);
 if(/^(GK|골키퍼)/.test(p))return 'GK';
 if(/^(WB|[LR]WB|[LR]B|FB|D[LR]|D\([RL]|풀백|윙백)/.test(p))return 'FB';
 if(/^(DC|CB|D\(C|센터백|중앙수비)/.test(p))return 'CB';
 if(/^(DM|CDM|CM|MC|M\(C|중앙미드|수비형미드)/.test(p))return 'CM';
 if(/^(CAM|AMC|AM\(C|공격형미드)/.test(p))return 'AM';
 if(/^(AM[RL]|M[RL]|[LR][WM]|윙)/.test(p))return 'W';
 if(/^(ST|CF|FW|FC|공격수)/.test(p))return 'ST';return ''
}
const roles={GK:'골키퍼',FB:'측면 수비',CB:'중앙 수비',CM:'중앙·수비형 미드필더',AM:'공격형 미드필더',W:'측면 공격',ST:'최전방'};
const plans={'4-2-3-1':[1,2,2,2,1,2,1],'4-3-3':[1,2,2,3,0,2,1],'4-4-2':[1,2,2,2,0,2,2]};
const slots=['펍','팬숍','호텔','기념 광장'],widgets=['다음 경기','선수단','최근 전적','주인공','계약','관중'];
const defaults=()=>({ver:1,focus:'',quality:'auto',layout:[0,1,2,3],home:[0,1,2],plan:'4-2-3-1',cards:[],xi:[],marks:[],lots:null,book:[],boards:[],date:''});
const valid=p=>p&&p.ver===1&&extraOK(p)&&Array.isArray(p.marks)&&p.marks.length<=100&&p.marks.every(x=>x&&text(x.club)&&[x.x,x.y].every(q=>Number.isInteger(q)&&q>=0&&q<=1000))&&typeof p.plan==='string'&&typeof p.focus==='string'&&(!p.focus||id({id:p.focus})===p.focus)&&['auto','lite','high'].includes(p.quality)&&Object.hasOwn(plans,p.plan)&&
 [p.layout,p.home].every((a,i)=>Array.isArray(a)&&a.length===(i?3:4)&&new Set(a).size===a.length&&a.every(v=>Number.isInteger(v)&&v>=0&&v<(i?6:4)))&&
 Array.isArray(p.cards)&&p.cards.length<=50&&p.cards.every(c=>c&&day(c.date)===c.date&&c.date&&text(c.name)&&text(c.season)&&['명예','작별','사진'].includes(c.type)&&['apps','goals','assists'].every(k=>c[k]==null||num(c[k])!=null))&&
 Array.isArray(p.xi)&&p.xi.length<=11&&p.xi.every(c=>id(c)&&text(c.name))&&new Set(p.xi.map(id)).size===p.xi.length&&(!p.date||day(p.date)===p.date);
function load(d){
 const a={raw:null,p:defaults(),lock:false};
 try{a.raw=localStorage.getItem(key(d));if(a.raw!==null){
  const q=JSON.parse(a.raw);if(!valid(q)||q.date>day(d.gameDate)||q.cards.some(x=>x.date>day(d.gameDate)))a.lock=true;else a.p={...defaults(),...q}
 }}catch(_){a.lock=true}return a
}
function read(k){try{return JSON.parse(localStorage.getItem(k)||'[]')}catch(_){return []}}
function usable(d){return d&&d.career&&d.club&&day(d.gameDate)&&!playing(d)}
function data(d){
 const today=day(d.gameDate),season=text(d.season),club=d.club;
 const past=x=>!!day(x)&&day(x)<=today, before=s=>!!text(s)&&(s===season||/^\d{4}/.test(text(s))&&text(s).slice(0,4)<season.slice(0,4));
 const many=new Map(),bad=new Set();
 function match(x,s,local){
  const date=day(x.date),opp=text(x.opp),gf=num(x.gf),ga=num(x.ga),res=text(x.res),comp=text(x.comp);
  if(!past(date)||!before(s)||!opp||!['W','L','D'].includes(res)||![gf,ga].every(Number.isInteger)||x.friendly||Y.isFriendlyComp?.(comp)||/친선|friendly/i.test(comp)||!local&&day(d.clubJoined)>date||gf>ga&&res!=='W'||ga>gf&&res!=='L')return;
  const k=JSON.stringify([s,date,opp,comp]),v={date,season:s,opp,gf,ga,res,comp,home:typeof x.home==='boolean'?x.home:null};
  const a=many.get(k);if(a&&(a.gf!==gf||a.ga!==ga||a.res!==res||a.home!=null&&v.home!=null&&a.home!==v.home))bad.add(k);
  if(!a||a.home==null)many.set(k,v)
 }
 for(const x of arr(read('yagobi.matchlog.'+d.career)))if(x.club===club)match(x,x.season,true);
 for(const x of arr(d.fixtures))if((!x.club||x.club===club)&&(!x.season||x.season===season))match({date:x.d,opp:x.o,gf:x.gf,ga:x.ga,comp:x.c,home:x.h,res:x.r,friendly:x.friendly},season,false);
 for(const x of arr(d.recent))if((!x.club||x.club===club)&&(!x.season||x.season===season))match(x,season,false);
 const all=[...many].filter(([k])=>!bad.has(k)).map(x=>x[1]).sort((a,b)=>b.date.localeCompare(a.date));
 const games=all.filter(x=>x.season===season),sq=arr(d.squad).filter(x=>text(x.name)),leg=arr(d.legends).filter(x=>x.name&&(!x.club||x.club===club)&&(!x.first||before(x.first)));
 const pupils=new Map(),add=(x,c)=>{if(!id(x)||!x.name||c&&!before(c)||x.joined&&!past(x.joined))return;const old=pupils.get(id(x))||{};pupils.set(id(x),{...old,...x,cohort:c||old.cohort})};
 for(const c of arr(d.youth?.cohorts))if(!c.guess)for(const u of arr(c.members))add(u,c.season);
 for(const u of [...arr(d.youth?.alumni),...arr(d.youth?.players)])add({...u,...u.track},u.cohort||u.track?.cohort);
 const players=new Map();
 for(const [field,items] of [['sq',sq],['leg',leg],['y',[...pupils.values()]]]){
  const seen=new Set(),duplicate=new Set();
  for(const x of items)if(id(x)){if(seen.has(id(x)))duplicate.add(id(x));seen.add(id(x))}
  for(const x of items)if(id(x)&&!duplicate.has(id(x))){
   const a=players.get(id(x))||{id:id(x),name:x.name};a[field]=x;players.set(id(x),a)
  }
 }
 const cups=[],seen=new Set();
 const cup=(s,n)=>{const k=s+'|'+n;if(before(s)&&n&&!seen.has(k)){seen.add(k);cups.push({s,n})}};
 for(const r of arr(d.trophyRooms))for(const sh of arr(r.shelves))for(const w of arr(sh.wins))if(w.club===club&&(!w.date||past(w.date)))cup(w.season,sh.name);
 const seasons=arr(d.careerSeasons).filter(x=>x.club&&before(x.season)&&(!x.date||past(x.date)));
 for(const x of seasons)if(x.club===club&&/^(리그\s*우승|우승|champions?|league champions?)$/i.test(text(x.outcome)))cup(x.season,x.division);
 const moves=k=>arr(d.market?.[k]).filter(x=>text(x.player||x.name)&&past(x.date)&&(!x.season||x.season===season));
 const away=moves('departures'),arrive=moves('arrivals'),next=arr(d.next).filter(x=>x.opp&&day(x.date)>=today&&(!x.club||x.club===club)).sort((a,b)=>day(a.date).localeCompare(day(b.date)));
 const health=sq.filter(x=>yes(x.injured)||text(x.injury)&&x.injury!=='0'&&x.injury!=='-'&&x.injury!=='없음'),exp=sq.filter(x=>!x.loanedIn&&day(x.contract)>=today&&(Date.parse(day(x.contract))-Date.parse(today))/864e5<=180).sort((a,b)=>day(a.contract).localeCompare(day(b.contract)));
 const hist=arr(read('yagobi.pixel-town.years.v1.'+identity(d))).filter(x=>x.club===club&&(!x.career||x.career===d.career)&&past(x.date)&&before(x.season)).sort((a,b)=>a.date.localeCompare(b.date)).slice(-50);
 const pool=[],seenP=new Set();
 for(const x of [...arr(d.scouted),...arr(d.scouting),...arr(d.scoutSearch)]){
  const n=text(x.name||x.player),k=id(x)||JSON.stringify([n,x.club,x.age,pos(x)]);
  if(!n||seenP.has(k)||x.club===club||x.date&&!past(x.date)||id(x)&&players.get(id(x))?.sq)continue;
  seenP.add(k);pool.push({...x,name:n})
 }
 return {today,season,club,past,before,all,games,sq,leg,pupils,players,cups,seasons,away,arrive,next,health,exp,hist,pool}
}
const summary=list=>list.reduce((t,x)=>{t[x.res]++;t.gf+=x.gf;t.ga+=x.ga;return t},{W:0,D:0,L:0,gf:0,ga:0});
const form=list=>{const a=summary(list);return list.length?a.W+'승 '+a.D+'무 '+a.L+'패':'기록 없음'};
let dlg,d,m,store,p,tab,sel,notice='',back,bridge,stamp='',preview=null;
const tabs={town:'도시',office:'감독실',hero:'주인공',museum:'박물관',class:'유스',house:'자택',rival:'라이벌',tactics:'전술',scout:'영입',stats:'분석',press:'구단 신문',film:'다큐',career:'연대기',settings:'설정'};
const $=s=>dlg.querySelector(s), make=(k,n,c='')=>'<button type="button" data-a="'+esc(k)+'" class="'+c+'">'+esc(n)+'</button>';
const options=(k,items,current,title)=>'<select aria-label="'+esc(title)+'" data-v="'+k+'">'+items.map(([v,n])=>'<option value="'+esc(v)+'" '+(String(current)===String(v)?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select>';
const empty=t=>'<p class="yempty">'+esc(t)+'</p>';
const block=(label,html,tag='')=>'<section class="yc"><h3>'+esc(label)+(tag?'<small>'+esc(tag)+'</small>':'')+'</h3>'+html+'</section>';
const row=(...a)=>'<div class="yr">'+a.map((v,i)=>'<span>'+esc(v==null?'—':v)+'</span>').join('')+'</div>';
const grid=(...a)=>'<div class="yg">'+a.filter(Boolean).join('')+'</div>';
const line=(...a)=>'<div class="yl">'+a.join('')+'</div>';
const over=(title,sub='',ctrl='')=>'<div class="ytitle"><div><h2>'+esc(title)+'</h2><p>'+esc(sub)+'</p></div>'+ctrl+'</div>';
const metric=(n,x,sub='')=>'<div class="ym"><small>'+esc(n)+'</small><strong>'+esc(x)+'</strong><small>'+esc(sub)+'</small></div>';
const hero=()=>m.players.get(p.focus);
const label=x=>text(x?.name||x?.player);
const fnum=(x,u='')=>num(x)==null?'—':fmt(x)+u;
const badge=(n,t='')=>'<b class="yb">'+esc(n)+'</b>'+esc(t);
const stats=x=>line(metric('출전',fnum(x?.apps,'경기')),metric('득점',fmt(x?.goals)),metric('도움',fmt(x?.assists)),metric('평점',rating(x)));
const rating=x=>{const a=num(x?.rating??x?.avg);return a>0?a.toFixed(2):'—'};
const jersey=(x,big=false)=>'<div class="yshirt '+(big?'big':'')+'"><b>'+esc(x?.number||'★')+'</b></div>';
const score=x=>row(x.date.slice(5),x.home===true?'홈':x.home===false?'원정':'—',x.opp,x.gf+' – '+x.ga,({W:'승',D:'무',L:'패'})[x.res],x.comp);
const save=(edit,msg='저장했어요.')=>{
 if(!dlg||playing(Y.state.data)||store.lock||identity(d)!==identity(Y.state.data)||m.today!==day(Y.state.data.gameDate)){notice='기록을 보호하기 위해 저장을 중단했어요.';return false}
 try{
  if(localStorage.getItem(key(d))!==store.raw)throw Error();
  const q={...p,date:m.today};edit(q);
  if(!valid(q)){notice='입력 항목을 확인하세요.';return false}
  const s=JSON.stringify(q);localStorage.setItem(key(d),s);store.raw=s;store.p=p=q;notice=msg;return true
 }catch(_){store.lock=true;notice='다른 창의 변경 또는 저장소 오류가 있어 읽기만 가능해요.';return false}
};
function office(){
 const nx=m.next[0],r=m.games.slice(0,5),x=hero();
 const widgetsHTML=[['다음 경기',nx?.opp||'일정 없음',nx?[day(nx.date),nx.home===true?'홈':nx.home===false?'원정':'',nx.comp].filter(Boolean).join(' · '):'','press'],
 ['선수단',m.sq.length+'명','부상 표시 '+m.health.length+'명','tactics'],['최근 전적',form(r),'최근 '+r.length+'경기','stats'],
 ['주인공',x?.name||'지정하기',x?fnum(x.sq?.goals,'골'):'선수 기록 보기','hero'],['계약 만료 임박',m.exp.length+'명','180일 이내 · 임대 제외','office'],['평균 관중',fnum(d.crowd?.average,'명'),'수용 '+fnum(d.crowd?.capacity,'명'),'career']];
 const panel=p.home.map(i=>{const [n,v,b,k]=widgetsHTML[i];return '<button class="ytile" data-a="tab:'+k+'">'+metric(n,v,b)+'</button>'});
 return over('감독의 책상',m.season+'  /  '+text(d.division)+'  ·  '+m.today,make('tab:settings','위젯 설정'))+line(...panel)+grid(
 block('의무실',m.health.map(x=>row(x.name,pos(x),text(x.injury)||'부상',fnum(x.cond,'%'))).join('')||empty('표시된 부상 선수가 없어요.'),'부상 표시'),
 block('계약 확인',m.exp.map(x=>row(x.name,pos(x),day(x.contract))).join('')||empty('확인된 만료 예정 계약이 없어요.'),'180일 이내'),
 block('앞으로의 일정',m.next.slice(0,6).map(x=>row(day(x.date).slice(5),x.opp,x.home===true?'홈':x.home===false?'원정':'—',x.comp)).join('')||empty('예정된 경기 없음')),
 block('최근 경기',r.map(score).join('')||empty('공식전 기록 대기')))+line(make('go:tactic','전술판 열기 ↗'),make('go:scout','스카우팅 ↗'),make('tab:press','이번 주 신문'))
}
function people(){
 const a=new Map(m.players);
 for(const h of p.book)if(!a.has(h.id))a.set(h.id,{id:h.id,name:h.name,archive:true});
 return [...a.values()]
}
function moments(x){
 const y=x?.y||{},t=[['joined','유스 입단'],['firstTeam','1군 합류'],['firstApp','데뷔'],['firstStart','첫 선발'],['firstGoal','첫 골'],['firstAssist','첫 도움'],['hattrick','해트트릭'],['captain','주장'],['intDebut','대표팀 데뷔'],['left','팀을 떠난 날']].filter(([k])=>m.past(y[k])).map(([k,v])=>[day(y[k]),v]);
 for(const [list,tag] of [[m.arrive,'영입'],[m.away,'이적']])for(const a of list)if(id(a)===x.id)t.push([day(a.date),tag+' '+text(a.other||a.to||a.team||a.club)]);
 return t.sort((a,b)=>a[0].localeCompare(b[0]))
}
function realFace(x){
 if(!Y.faceHtml||x.archive||!x.sq||p.quality==='lite')return '';
 return '<span class="por14">'+Y.faceHtml(x.id,text(x.name),'portrait14')+'</span>'
}
function portrait(x,type){
 const a=x.sq||x.leg||x.y||{},statsLabel=x.archive?'보관한 일지':x.sq?'현재 선수단 기록':x.leg?'구단 통산':'유스 기록';
 const items=moments(x),seasonList=arr(x.leg?.list).filter(l=>m.before(l.s)).sort((a,b)=>text(b.s).localeCompare(text(a.s)));
 const saved=p.cards.filter(v=>v.id===x.id);
 return '<div class="yportrait">'+realFace(x)+jersey(a,true)+'<div><small>'+esc(type)+'　/　'+esc(statsLabel)+'</small><h2>'+esc(x.name)+'</h2><p>'+esc([pos(a),fnum(a.age,'세'),x.y?.cohort?x.y.cohort+' 동기':''].filter(v=>v&&v!=='—').join('　·　'))+'</p></div>'+(x.archive?'':make('pin:'+x.id,p.focus===x.id?'★ 주인공 해제':'☆ 주인공 지정','gold'))+'</div>'+chronicle(x,seasonList)+(x.archive?'':stats(a))+
 grid(block('선수의 발자취',items.map(([date,n])=>row(date,n)).join('')||empty('날짜가 확인된 사건이 아직 없어요.')),
 block('시즌별 활약',seasonList.map(l=>row(l.s,fnum(l.a,'경기'),fnum(l.g,'골'),fnum(l.x,'도움'))).join('')||empty('시즌별 구단 기록 대기')))+
 (x.leg?block('구단 통산',row(fnum(x.leg.apps,'경기'),fnum(x.leg.goals,'골'),fnum(x.leg.assists,'도움'),x.leg.first||'—',x.leg.last&&m.before(x.leg.last)?x.leg.last:'—')):'')+
 (x.archive?'':line(make('keep:명예:'+x.id,'명예 카드 보관'),make('keep:사진:'+x.id,'기념사진 보관'),make('add:'+x.id,'베스트 11에 추가'),make('tab:house','감독 자택 ▶')))+
 (saved.length?block('보관된 기록',saved.map(c=>row(c.date,c.type,fnum(c.apps,'경기'),fnum(c.goals,'골'))).join('')):'')
}
function person(){
 const list=people(),x=list.find(h=>h.id===sel.who)||hero()||list[0];
 if(!x)return empty('선수 ID가 확인되면 여기서 주인공을 고를 수 있어요.');
 sel.who=x.id;
 return over('나의 주인공',hero()?'현재 지정  ·  '+hero().name:'한 명을 골라 ★로 지정해 보세요.',options('who',list.map(v=>[v.id,v.name+'  ·  '+(v.archive?'보관한 일지':pos(v.sq||v.leg)||'기록')+' · '+v.id]),x.id,'주인공 후보'))+portrait(x,'PLAYER STORY')
}
const star=x=>num(x.goals)>=150||num(x.apps)>=300?'동상':num(x.goals)>=50||num(x.apps)>=100?'벽화':'명판';
function souvenir(c){return '<div class="yphoto">'+jersey(c)+'<div><small>'+esc(c.type)+'　'+esc(c.date)+'</small><h3>'+esc(c.name)+'</h3><p>'+esc(c.season)+'　'+esc(c.other||pos(c))+'</p>'+row(fnum(c.apps,'경기'),fnum(c.goals,'골'),fnum(c.assists,'도움'))+'</div></div>'}
function museum(){
 const list=people().filter(x=>x.leg).sort((a,b)=>(b.leg.apps||0)-(a.leg.apps||0)),x=list.find(v=>v.id===sel.legend)||list[0];
 return over('레전드 박물관','통산 100경기 또는 50골부터 벽화 · 300경기 또는 150골부터 동상',x?options('legend',list.map(v=>[v.id,v.name+' · '+star(v.leg)]),x.id,'선수 전시관'):'')+
 (x?portrait(x,'명예의 전당　·　'+star(x.leg)):empty('통산 기록에 선수 ID가 있는 선수를 전시합니다.'))+
 block('작별 인사',m.away.map((a,i)=>line(row(day(a.date),label(a),a.other||a.to||a.team||a.club||'행선지 미확인'),make('bye:'+i,'작별 카드 보관'))).join('')||empty('날짜가 확인된 이적이 없어요.'))+
 (p.cards.length?grid(...p.cards.slice().reverse().map(souvenir)):'')
}
function academy(){
 const pupils=[...m.pupils.values()].filter(x=>x.cohort),years=[...new Set(pupils.map(x=>text(x.cohort)))].sort().reverse(),year=sel.cohort||years[0];
 const group=pupils.filter(x=>text(x.cohort)===year);
 if(!group.length)return over('유스 졸업 앨범','확인된 입단 기수와 선수 ID가 필요해요.')+make('go:youth','야고비 아카데미 ↗');
 return over('유스 졸업 앨범','기수별 1군 데뷔와 현재까지의 구단 통산 기록',options('cohort',years.map(y=>[y,y+' 기수']),year,'입단 기수'))+
 line(metric('동기',group.length+'명'),metric('데뷔 확인',group.filter(x=>m.past(x.firstApp)).length+'명'),metric('첫 골 확인',group.filter(x=>m.past(x.firstGoal)).length+'명'))+
 block(year+' 동기',group.map(x=>{const a=m.players.get(id(x))?.leg;return line(make('who:'+id(x),x.name),row(m.past(x.firstApp)?day(x.firstApp):'데뷔 미확인',m.past(x.firstGoal)?day(x.firstGoal):'첫 골 미확인',fnum(a?.apps,'경기'),fnum(a?.goals,'골')))}).join(''))
}
function house(){
 const optionsXI=people().filter(x=>!x.archive&&!p.xi.some(z=>id(z)===x.id));
 const chosen=optionsXI.find(x=>x.id===sel.recruit)||optionsXI[0];
 const c=p.cards;
 return over('감독의 자택',text(d.manager)+'　/　'+m.club+'　·　기념 카드 '+c.length+' / 50')+
 block('트로피 선반',m.cups.length?'<div class="ycups">'+m.cups.map(x=>'<div><i></i><b>'+esc(x.n)+'</b><small>'+esc(x.s)+'</small></div>').join('')+'</div>':empty('확인된 구단 우승 기록이 없어요.'))+
 block('내가 고른 역대 베스트 11',line(chosen&&p.xi.length<11?options('recruit',optionsXI.map(x=>[x.id,x.name]),chosen.id,'선수 추가')+make('add:'+chosen.id,'추가'):'',make('tab:hero','선수 찾기'))+
 '<div class="yxi">'+p.xi.map((x,i)=>'<button data-a="drop:'+i+'" title="명단에서 빼기">'+jersey(x)+esc(x.name)+'  ×</button>').join('')+'</div>',p.xi.length+' / 11')+
 block('기념사진과 작별 카드',c.length?grid(...c.slice().reverse().map(souvenir)):empty('주인공 화면에서 유니폼과 기록을 기념사진으로 보관해 보세요.'))
}
function rival(){
 const names=[...new Set([...(Array.isArray(d.rivalsFierce)?d.rivalsFierce:[]),...(Array.isArray(d.rivals)?d.rivals:[]),...m.all.map(x=>x.opp)].map(x=>text(x?.name||x)).filter(Boolean))];
 const n=sel.rival||names[0],l=m.all.filter(x=>x.opp===n);
 return over('라이벌 연대기','같은 구단에서 치른 공식전 · 이름이 정확히 일치하는 상대만 비교',n?options('rival',names.map(x=>[x,x]),n,'라이벌 선택'):'')+
 (l.length?line(metric(n,form(l)),metric('가장 큰 승리',l.filter(x=>x.gf>x.ga).sort((a,b)=>b.gf-b.ga-(a.gf-a.ga)).map(x=>x.gf+' – '+x.ga)[0]||'—'),metric('무실점',l.filter(x=>!x.ga).length+'경기'))+
 [...new Set(l.map(x=>x.season))].map(s=>{const a=l.filter(x=>x.season===s);return block(s,a.map(score).join(''),form(a))}).join(''):empty('보관한 맞대결이 없어요.'))+make('go:rival','야고비 라이벌 기록 ↗')
}
function tactics(){
 const plan=p.plan,needed=plans[plan],rows=Object.keys(roles).map((k,i)=>{
 const a=m.sq.filter(x=>role(x)===k&&!m.health.includes(x)),n=needed[i];
 return {k,a,n,warning:!n?'선택':a.length<n?'부족':a.length===n?'후보 없음':'여유'}
 });
 const f=[['ST'],['W','AM','W'],['CM','CM'],['FB','CB','CB','FB'],['GK']];
 if(plan==='4-3-3')f.splice(0,3,['W','ST','W'],['CM','CM'],['CM']);
 if(plan==='4-4-2')f.splice(0,3,['ST','ST'],['W','CM','CM','W']);
 const use={};
 return over('전술 분석실','선발 기준 인원과 부상 표시가 없는 선수 비교 · 첫 표기 포지션 기준',options('plan',Object.keys(plans).map(v=>[v,v]),plan,'포메이션'))+lab()+
 grid('<div class="ypitch">'+f.map(a=>'<div>'+a.map(k=>{const i=use[k]||0;use[k]=i+1;const slot=rows.find(x=>x.k===k);return '<button data-a="need:'+k+'" class="'+(i>=slot.a.length?'warn':'')+'"><b>'+k+'</b><small>'+slot.a.length+' / '+slot.n+'</small></button>'}).join('')+'</div>').join('')+'</div>',
 block('포지션별 인원',rows.map(x=>'<button class="ydepth" data-a="need:'+x.k+'"><b>'+x.k+'</b><span>'+roles[x.k]+'</span><strong>'+x.a.length+' / '+x.n+'</strong><em class="'+(x.a.length<x.n?'bad':'')+'">'+x.warning+' ↗</em></button>').join('')+empty('미분류 '+m.sq.filter(x=>!role(x)).length+'명 · 포지션을 누르면 영입 후보로 이동해요.'),'가용 / 필요'))+
 line(make('go:tactic','야고비 전술판 ↗','gold'),make('tab:scout','영입 비교'),make('go:training','훈련장 ↗'))
}
function scout(){
 const k=sel.filter||'all',a=m.pool.filter(x=>k==='all'||role(x)===k),b=a.map((x,i)=>[i,x.name+'  ·  '+(x.club||pos(x)||'—')]);
 const box=(j,i)=>{const n=+(sel[j]??i),x=a[n];return !x?'':block(j==='left'?'후보 A':'후보 B',options(j,b,n,'영입 후보 '+j)+row('구단',x.club)+row('포지션',pos(x)||'—')+row('나이',fnum(x.age,'세'))+row('표시 가치',text(x.valueText)||text(x.value)||'—')+row('출전',fnum(x.apps,'경기'))+row('골 / 도움',fmt(x.goals)+' / '+fmt(x.assists))+row('평점',rating(x)))};
 return over('영입 비교','야고비가 전달한 스카우팅 명단과 검색 결과에서 '+a.length+'명',options('filter',[['all','모든 포지션'],...Object.entries(roles)],k,'영입 포지션'))+
 (a.length?grid(box('left',0),box('right',1)):empty('이 포지션에 표시할 후보가 없어요. 스카우팅에서 명단을 확인해 주세요.'))+
 (k!=='all'?block('현재 선수단 · '+roles[k],m.sq.filter(x=>role(x)===k).map(x=>row(x.name,pos(x),rating(x),fnum(x.apps,'경기'))).join('')||empty('분류된 선수 없음')):'')+line(make('go:scout','야고비 스카우팅 ↗','gold'),make('tab:tactics','전술 분석실'))
}
function analytics(){
 const comps=[...new Set(m.games.map(x=>x.comp).filter(Boolean))],list=m.games.filter(x=>!+sel.comp||x.comp===comps[sel.comp-1]);
 const v=summary(list);
 const pane=(n,a)=>{const t=summary(a);return block(n,a.length?'<div class="yform">'+a.slice(0,10).map(x=>'<i class="'+x.res+'" title="'+esc(x.opp+' '+x.gf+'–'+x.ga)+'">'+({W:'승',L:'패',D:'무'})[x.res]+'</i>').join('')+'</div>'+row('경기당 득점',(t.gf/a.length).toFixed(2))+row('경기당 실점',(t.ga/a.length).toFixed(2))+row('무실점',a.filter(x=>x.ga===0).length+'경기')+row('2실점 이상',a.filter(x=>x.ga>=2).length+'경기'):empty('기록 없음'),form(a))};
 const top=Math.max(1,...list.flatMap(x=>[x.gf,x.ga]));
 return over('데이터 분석실',m.season+' · 확인된 공식전만 집계 · 최근 순',options('comp',[[0,'모든 대회'],...comps.map((s,i)=>[i+1,s])],sel.comp||0,'대회'))+
 line(metric('전적',form(list),list.length+'경기'),metric('득점',list.length?v.gf:'—','무득점 '+list.filter(x=>x.gf===0).length+'경기'),metric('실점',list.length?v.ga:'—','장소 미확인 '+list.filter(x=>x.home==null).length+'경기'))+
 grid(pane('홈',list.filter(x=>x.home===true)),pane('원정',list.filter(x=>x.home===false)))+
 block('최근 12경기',list.slice(0,12).map(x=>'<div class="ybar"><small>'+x.date.slice(5)+'</small><b>'+esc(x.opp)+'</b><i><u style="width:'+100*x.gf/top+'%"></u></i><strong>'+x.gf+' – '+x.ga+'</strong><i><u style="width:'+100*x.ga/top+'%"></u></i></div>').join('')||empty('공식전 결과가 없습니다.'),'민트 득점　/　주황 실점')+make('go:lab','야고비 데이터 랩 ↗')
}
function events(){
 const a=m.games.map(x=>({kind:'match',date:x.date,tag:x.comp||'공식전',title:x.opp+'전 '+x.gf+'–'+x.ga+' '+({W:'승리',D:'무승부',L:'패배'})[x.res],body:x.home===true?'홈 경기':x.home===false?'원정 경기':'장소 미확인'}));
 for(const [k,l] of [['영입',m.arrive],['이적',m.away]])for(const x of l)a.push({date:day(x.date),tag:k,title:label(x),body:text(x.club||x.to||x.other)});
 for(const x of m.pupils.values())if(x.debut===m.season&&m.past(x.firstApp))a.push({date:day(x.firstApp),tag:'아카데미',title:x.name+' 1군 데뷔',body:text(x.cohort)});
 return a.sort((x,y)=>x.date.localeCompare(y.date))
}
function press(){
 const start=new Date(Date.parse(m.today)-6*864e5).toISOString().slice(0,10),a=events().filter(x=>x.date>=start).reverse(),lead=a[0],nx=m.next[0];
 return '<div class="ypaper"><div class="yphead">'+esc(m.club)+'　주간지</div><div class="ypdate">'+start+' — '+m.today+'　 /　'+esc(m.season)+'</div><h2>'+esc(lead?lead.title:nx?nx.opp+'전 준비':'이번 주 소식 대기')+'</h2>'+
 '<p>'+esc(lead?[lead.date,lead.tag,lead.body].filter(Boolean).join(' · '):'최근 7일 동안 확인된 새 기록이 없습니다.')+'</p>'+
 grid(block('이번 주 기록',a.length?a.map(x=>row(x.date.slice(5),x.tag,x.title)).join(''):empty('확인된 경기나 이적 없음')),block('다가오는 경기',m.next.slice(0,4).map(x=>row(day(x.date),x.opp,x.comp)).join('')||empty('일정 대기')))+
 '<div class="ypdate">'+esc(m.club)+'　·　'+esc(form(m.games.filter(x=>x.date>=start)))+'　/　확인된 경기 기준</div></div>'+make('tab:film','시즌 다큐 보기 ▶')
}

function chapters14(){
 if(sel.filmId){
  const x=people().find(z=>z.id===sel.filmId);
  if(x){
   const main=x.sq||x.leg||x.y||{};
   const facts=moments(x).map(([date,title])=>({date,title,body:x.name,tag:'선수의 발자취'}));
   const seasons=arr(x.leg?.list).filter(y=>m.before(y.s)).sort((a,b)=>text(a.s).localeCompare(text(b.s))).map(y=>({date:y.s,tag:'시즌별 기록',title:x.name,body:[fnum(y.a,'경기'),fnum(y.g,'골'),fnum(y.x,'도움')].join(' · ')}));
   return [{date:m.season,tag:'선수 다큐',title:x.name,body:m.club,kind:'player'},...facts,...seasons,
     {date:m.today,tag:x.sq?'선수단 기록':x.leg?'구단 통산':'기록 보관함',title:x.name,body:x.archive?m.club:[fnum(main.apps,'경기'),fnum(main.goals,'골'),fnum(main.assists,'도움')].join(' · '),kind:'player'}]
  }
 }
 const a=events();if(!a.length)return [];
 const matches=m.games.slice().reverse(),s=summary(matches);
 return [{date:m.season,tag:'프롤로그',title:m.club,body:matches.length?'공식전 '+matches.length+'경기의 이야기':'구단의 기록',kind:'open'},...a,{date:m.today,tag:'에필로그',title:form(matches),body:matches.length?s.gf+'득점 · '+s.ga+'실점　'+m.cups.filter(c=>c.s===m.season).map(c=>c.n+' 우승').join('　'):'기록 기준일 '+m.today,kind:'end'}]
}
function film(){
 const a=chapters14();if(!a.length)return empty('시즌 경기와 날짜가 있는 사건이 쌓이면 여기서 넘겨 볼 수 있어요.');
 const n=Math.min(a.length-1,+sel.frame||0),e=a[n];if(n===a.length-1)sel.play=false;
 return over(sel.filmId?'선수 다큐':'시즌 다큐',m.season+' · '+m.club+'　/　기록을 따라가는 무성 단편',badge((n+1)+' / '+a.length))+
 '<article class="yframe'+(sel.play?' playing':'')+'"><canvas width="1280" height="720" aria-label="'+esc(e.title)+'"></canvas></article>'+
 '<input aria-label="다큐 장면" data-v="frame" type="range" min="0" max="'+(a.length-1)+'" value="'+n+'">'+
 line(sel.filmId?make('who:'+sel.filmId,'선수 기록으로'):'',n<a.length-1?make('play',sel.play?'일시정지':'자동 재생 ▷'):'',n?make('frame:'+(n-1),'◀ 이전'):'',make('frame:0','처음'),n<a.length-1?make('frame:'+(n+1),'다음 장면 ▶'):'',make('movie','영상 저장','gold'),options('length',[[0,'요약 · 최대 6장'],[1,'전체 · '+a.length+'장']],sel.length||0,'영상 분량'))+
 '<p>'+esc([e.date,e.tag,e.title,e.body].filter(Boolean).join('　·　'))+'</p>'+
 block('장면 선택',a.map((x,i)=>'<button class="ydepth '+(n===i?'sel':'')+'" data-a="frame:'+i+'">'+esc(x.date+'　'+x.tag+'　'+x.title)+'</button>').join(''))
}
function filmBind(){
 const canvas=$('.yframe canvas'),ctx=canvas.getContext('2d'),all=chapters14(),index=+sel.frame||0,still=p.quality==='lite'||matchMedia('(prefers-reduced-motion: reduce)').matches;
 let frame=0,stop=false,rec=null,stream=null;
 const shirt=dlg.style.getPropertyValue('--shirt'),gold='#f6cf81',light='#fffaeb';
 const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
 function label14(t,x,y,s,c=light,max=1110){
  ctx.font='750 '+s+'px system-ui,sans-serif';ctx.fillStyle=c;ctx.fillText(t,x,y,max)
 }
 function paint(e,k,n,part){
  const u=1-(1-Math.min(part*3.5,1))**3,mx=62*(1-u),g=ctx.createLinearGradient(0,0,1210,720);
  g.addColorStop(0,'#11192a');g.addColorStop(.52,'#252039');g.addColorStop(1,shirt);
  rect(0,0,1280,720,g);ctx.save();ctx.translate(0,0);
  const games=m.games.filter(v=>e.kind==='end'||e.kind!=='open'&&v.date<=e.date).slice(0,12).reverse();
  const isGame=e.kind==='match',end=e.kind==='end',trans=!isGame&&(!e.kind||e.kind==='player');
  ctx.save();ctx.globalAlpha=.53;
  if(!trans){
   const x=831+part*65;
   for(let i=0;i<10;i++){
    ctx.beginPath();ctx.ellipse(x,338,444-i*21,233-i*11,-.24,0,Math.PI*2);ctx.lineWidth=i===0?8:2;ctx.strokeStyle=i%2?'#fbebbc87':'#f4ba9278';ctx.stroke()
   }
   ctx.translate(x,337);ctx.rotate(-.24);ctx.scale(1,.6);ctx.strokeStyle=gold;ctx.strokeRect(-210,-130,420,260);ctx.strokeRect(-210,-70,62,140);ctx.strokeRect(148,-70,62,140);ctx.strokeRect(-1,-130,2,260);
   ctx.beginPath();ctx.arc(0,0,50,0,Math.PI*2);ctx.stroke()
  }else{
   ctx.translate(966-60*part,315);ctx.rotate(-.15);ctx.lineWidth=3;
   for(let j=0;j<9;j++){
    ctx.beginPath();ctx.moveTo(-89,-164);for(const [x,y] of [[-198,-75],[-139,9],[-108,-12],[-108,165],[108,165],[108,-12],[139,9],[198,-75],[89,-164],[48,-178],[0,-145],[-48,-178]])ctx.lineTo(x,y);
    ctx.closePath();ctx.strokeStyle=j?'#ffcc8877':light;ctx.stroke();ctx.scale(.94,.94)
   }
  }
  ctx.restore();for(let j=0;j<90;j++)rect((j*243+part*65)%1280,(j*j*53+part*30)%720,3,3,'#ffe8975c');
  rect(75,73,38,5,gold);label14('YAGOBI    /    SEASON FILM',132,84,23,gold);
  label14(String(k+1).padStart(2,'0')+'    /    '+n,1037,84,24,light,165);
  rect(70,204,1130,241,'#10142296');rect(70,204,6,241,gold);
  label14(e.date+'     /     '+e.tag,107,263,28,gold);label14(e.title,106+mx,355,69,light,1030);label14(e.body,108,412,30,light,1040);
  if((isGame||end)&&games.length){
   label14('최근 전적   /   '+form(games),76,500,24,gold);
   games.forEach((v,i)=>{
    const col={W:'#89edd0',L:'#ff9893',D:'#e6d6b3'}[v.res],x=76+i*94;
    rect(x,594,80,-(v.res==='W'?77:v.res==='D'?50:31)*u,col);label14(v.gf+'–'+v.ga,x+6,585,22,'#17142c',70)
   })
  }else{
   label14(e.kind==='open'?'감독의 기록　·　'+m.season:m.club,76,565,27,light);rect(75,588,1100*u,2,'#f2cd83ac')
  }
  rect(75,648,1128,3,'#ffffff42');rect(75,648,1128*(k+part)/n,3,gold);
  ctx.restore()
 }
 let start=performance.now(),last=-999;
 const ok=()=>!stop&&dlg&&canvas.isConnected&&!playing(Y.state.data);
 const step=now=>{if(!ok())return;if(now-last>60){last=now;paint(all[index],index,all.length,Math.min(1,(now-start)/4000))}if(now-start<4000)frame=requestAnimationFrame(step)};
 paint(all[index],index,all.length,1);if(sel.play&&!still)frame=requestAnimationFrame(step);
 const halt=()=>{if(stream)stream.getTracks().forEach(t=>t.stop());stream=null};
 dispose=()=>{stop=true;cancelAnimationFrame(frame);if(rec?.state==='recording')rec.stop();halt()};
 const bt=$('[data-a="movie"]'),status=$('#ynotice');
 bt.onclick=e=>{
  e.stopPropagation();
  if(rec||sel.play){sel.play=false;render($('main').scrollTop);if(!rec)$('#ynotice').textContent='재생을 멈췄어요. 영상 저장을 다시 눌러 주세요.';return}
  const fmt=['video/webm;codecs=vp8','video/webm;codecs=vp9','video/webm'].find(x=>window.MediaRecorder?.isTypeSupported(x));
  if(!fmt||!canvas.captureStream){status.textContent='이 환경에서는 녹화를 지원하지 않아요. 브라우저에서 재생할 수 있어요.';return}
  const scenes=+sel.length||all.length<=6?all:[0,1,...[.33,.66].map(v=>Math.round((all.length-1)*v)),all.length-2,all.length-1].map(i=>all[i]);
  const chunks=[];let done=false;
  try{
   stream=canvas.captureStream(20);rec=new MediaRecorder(stream,{mimeType:fmt,videoBitsPerSecond:2600000});
   rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};
   rec.onerror=()=>{halt();if(ok()){status.textContent='영상 인코딩을 중지했어요.';bt.textContent='돌아가기'}};
   rec.onstop=()=>{
    halt();if(!done||!ok()||!chunks.length)return;
    const url=URL.createObjectURL(new Blob(chunks,{type:'video/webm'})),link=document.createElement('a');
    link.href=url;link.download='Yagobi-'+(sel.filmId?'Player-'+sel.filmId+'-':'')+m.season.replace(/[^0-9-]/g,'-')+'.webm';dlg.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
    status.textContent='영상 파일을 만들었어요. 다운로드를 확인하세요.';rec=null;bt.textContent='영상 저장';paint(all[index],index,all.length,1)
   };
   bt.textContent='저장 취소';rec.start(1000);start=performance.now();let completed=0;
   const exportFrame=now=>{
    if(!ok()){halt();return}
    if(document.hidden){if(rec.state==='recording')rec.pause();frame=requestAnimationFrame(exportFrame);return}
    if(rec.state==='paused'){rec.resume();start=now}
    const time=completed+Math.max(0,Math.min(now-start,100));completed=time;start=now;
    if(time>=scenes.length*2300){done=true;rec.stop();return}
    const pos=Math.floor(time/2300);
    if(now-last>=48){paint(scenes[pos],pos,scenes.length,time/2300-pos);last=now;status.textContent='영상 만드는 중　'+(pos+1)+' / '+scenes.length+'　·　화면을 유지해 주세요.'}
    frame=requestAnimationFrame(exportFrame)
   };frame=requestAnimationFrame(exportFrame)
  }catch(_){halt();rec=null;bt.textContent='영상 저장';status.textContent='이 브라우저에서 영상 저장을 시작할 수 없어요.'}
 }
}

function geography(clubs){
 const names=[...new Set(clubs.map(c=>c.club))];
 if(!names.includes(sel.mapClub))sel.mapClub=d.club;
 const marks=clubs.map(c=>p.marks.find(v=>v.club===c.club));
 const xy=a=>a.x+','+(a.y*.35).toFixed(1);
 const route=marks.map((v,i)=>v&&marks[i-1]?'<path d="M'+xy(marks[i-1])+' L'+xy(v)+'" stroke="#ffcd6a" stroke-width="2" stroke-dasharray="5 5"/>':'').join('');
 return block('부임 지도',line(options('mapClub',names.map(x=>[x,x]),sel.mapClub,'지도에 표시할 구단'),make('unpin','위치 지우기'))+
 '<svg id="ygeo" viewBox="0 0 1000 350" role="img" aria-label="대륙 윤곽을 단순화한 부임 지도. 선택한 팀의 위치를 누르세요."><g fill="#436d70" stroke="#63958e" stroke-width="1.3">'+
 '<path d="M53 65L80 35 170 34 199 22 296 48 269 69 326 93 247 133 209 134 216 156 188 142 162 149 200 189 165 175 128 117 101 73 62 81Z M288 20L376 12 347 65 309 62Z M208 177L253 163 330 206 288 263 250 285 237 331 221 287 229 247 200 209Z M438 107L458 79 482 85 503 47 520 35 548 55 585 24 786 32 843 50 921 48 877 76 860 74 815 117 778 123 748 169 714 165 718 204 673 170 642 213 607 162 589 181 565 179 548 136 510 126 501 108 481 115 469 104 438 121Z M445 126L508 121 554 151 565 178 600 176 560 215 558 267 511 306 485 246 471 203 429 196 408 166Z M774 246L822 217 851 238 876 222 913 263 886 304 852 278 807 289 781 277Z M936 308L949 276 953 293 941 309Z M449 79L445 94 455 92Z M824 107L817 132 803 137 M715 199L737 221 802 229 777 210Z M586 245L579 268 587 263Z"/></g>'+route+
 marks.map((v,i)=>v?'<g transform="translate('+xy(v)+')"><circle r="7" fill="'+(v.club===sel.mapClub?'#ffda73':'#89efd0')+'" stroke="#19172e" stroke-width="3"/><text text-anchor="'+(v.x>800?'end':'start')+'" x="'+(v.x>800?-10:10)+'" y="'+(v.y>900?-7:6)+'">'+esc(v.club)+'</text></g>':'').join('')+'</svg>'+empty('구단을 고르고 지도에서 위치를 눌러 보세요. 직접 표시한 구단끼리 이동 경로가 연결됩니다. 실제 좌표를 표시하는 지도는 아닙니다.'))
}
function career(){
 const grouped=new Map();
 for(const a of m.seasons){const k=JSON.stringify([a.season,a.club]);if(!grouped.has(k))grouped.set(k,a)}
 const own={club:d.club,season:d.season,division:d.division,position:d.status?.position,points:d.status?.points};
 if(!grouped.has(JSON.stringify([own.season,d.club])))grouped.set(JSON.stringify([own.season,d.club]),own);
 const rows=[...grouped.values()].sort((a,b)=>text(a.season).localeCompare(text(b.season)));
 const clubs=rows.filter((x,i)=>rows[i-1]?.club!==x.club);
 const titles=new Set(m.cups.map(x=>x.s));let best=0,run=0,last=-2;
 for(const year of [...titles].map(x=>parseInt(x)).filter(Number.isInteger).sort((a,b)=>a-b)){run=year===last+1?run+1:1;best=Math.max(best,run);last=year}
 const comparison=(k,i)=>{const r=rows[+(sel[k]??i)],c=r.club===m.club?m.hist.find(x=>x.season===r.season):null;
  return block(r.club,options(k,rows.map((x,j)=>[j,x.season+' · '+x.club]),sel[k]??i,'비교할 시즌 '+k)+row('리그',r.division)+row('순위 / 승점',text(r.position||r.pos||c?.pos)||'—',fmt(r.points??r.pts??c?.points))+row('성적',r.outcome||'—')+row('평균 관중',fnum(c?.avg,'명'))+row('수용 인원',fnum(c?.cap,'명')))};
 return over('감독의 세계 지도','시즌 순으로 연결한 부임 경로 · 같은 시즌의 순서는 제공된 순서를 따릅니다.')+
 '<div class="yroute">'+clubs.map(x=>'<div><small>'+esc(x.season)+'</small><b>'+esc(x.club)+'</b></div>').join('<span>→</span>')+'</div>'+
 line(metric('거친 구단',new Set(rows.map(x=>x.club)).size+'팀'),metric('현재 구단 우승',m.cups.length+'회'),metric('최장 연속 우승 시즌',best?best+'시즌':'—','현재 구단 · 모든 대회'))+
 geography(clubs)+grid(comparison('early',0),comparison('late',rows.length-1))+
 block('역대 시즌',rows.slice().reverse().map(x=>row(x.season,x.club,x.division,x.position||x.pos||'—',x.outcome||'—')).join(''))
}
function settings(){
 const editable=(a,n,k)=>a.map((v,i)=>line('<b>'+(i+1)+'</b>',options(k+i,n.map((x,j)=>[j,x]),v,'배치 '+k+' '+(i+1)))).join('');
 return over('내 화면 설정','같은 커리어 · 같은 구단에 저장합니다. 위치를 바꾸면 두 칸을 맞바꿉니다.')+
 grid(block('감독실 위젯',editable(p.home,widgets,'home')),block('기본 거리 순서 · 변경 시 자유 배치 초기화',editable(p.layout,slots,'slot')))+
 block('화질과 움직임',line(options('quality',[['auto','기본'],['lite','절전 · 정지'],['high','고화질 · 인파 추가']],p.quality,'화질'),make('tab:office','감독실 보기'),art?make('tab:town','도시 보기'):'')+empty('시스템 동작 줄이기와 픽셀 타운의 움직임 끄기를 우선합니다. 경기 중에는 새 화면을 닫습니다.'))+
 block('14.0 기록과 설정 백업',empty('선수 일지와 전술판, 거리 배치, 지도, 카드, 명단과 화면 설정을 담습니다. 같은 구단과 커리어에서만 가져올 수 있습니다. 적용하면 위 설정과 기록을 교체합니다. 이전 연감과 수첩은 기존 기록 보관소에서 따로 백업하세요.')+
 '<textarea id="ybackup" aria-label="설정 백업" placeholder="백업을 만들거나 여기에 붙여넣으세요."></textarea>'+
 line(make('export','백업 만들기'),make('inspect','가져오기 확인'),preview?make('restore','일지 '+preview.book.length+'개 · 카드 '+preview.cards.length+'개 · 명단 '+preview.xi.length+'명으로 교체','gold'):''))+
 (art?make('locker','기존 기록 보관소 ↗'):'')
}

// Version 14. Data is scoped by the existing career and club key.
const shops=[...slots,'아카데미','기차역','신문사','감독 자택'];
const seedLots=()=>[...p.layout.map((_,i)=>[[39,129],[127,136],[452,132],[535,128]][p.layout.indexOf(i)]),[82,194],[209,200],[367,200],[493,194]];
const coords=()=>p.lots||seedLots();
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function canLand(a,i,x,y){
 return Number.isInteger(x)&&Number.isInteger(y)&&x>=33&&x<=543&&y>=111&&y<=204&&
  !(x>133&&x<443&&y<179)&&!a.some(([u,v],j)=>i!==j&&Math.abs(x-u)<64&&Math.abs(y-v)<48)
}
function extraOK(q){
 const a=q.lots;
 if(a!=null&&(!Array.isArray(a)||a.length!==8||!a.every(t=>Array.isArray(t)&&t.length===2)||!a.every(([x,y],i)=>canLand(a,i,x,y))))return false;
 if(q.book!==undefined&&(!Array.isArray(q.book)||q.book.length>160||!q.book.every(x=>x&&id(x)===x.id&&text(x.name)&&text(x.name).length<=120&&text(x.date)&&day(x.date)===x.date&&x.date<=q.date&&text(x.season)&&text(x.season).length<=32&&typeof x.body==='string'&&x.body.length<=280&&text(x.body))))return false;
 return q.boards===undefined||Array.isArray(q.boards)&&q.boards.length<=6&&q.boards.every(checkBoard)&&new Set(q.boards.map(b=>b.plan+b.phase)).size===q.boards.length
}
function chronicle(x,list){
 const a=x.sq||{},c=x.leg||{},history=p.book.map((h,j)=>({...h,j})).filter(h=>x.id===h.id),u=x.y,steps=moments(x),facts=[];
 const joined=day(u?.joined),first=day(u?.firstApp),out=m.away.find(h=>id(h)===x.id),inside=m.arrive.find(h=>id(h)===x.id);
 const say=(title,s)=>facts.push([title,s]);
 if(x.sq){
  const ranking=[['goals','득점','골'],['assists','도움','개'],['apps','출전','경기']].map(([k,title,unit])=>{
   const l=m.sq.filter(z=>num(z[k])!=null);
   const rank=l.filter(z=>z[k]>a[k]).length+1,tied=l.filter(z=>z[k]===a[k]).length>1;
   return {k,title,unit,rank,tied,n:l.length}
  }).filter(v=>v.n>1&&num(a[v.k])>0).sort((x,y)=>x.rank-y.rank)[0];
  if(ranking){
   const {k,title,unit,rank,tied,n}=ranking;
   say('팀에서 빛난 기록',title+' 기록이 있는 '+n+'명 중 '+(tied?'공동 ':'')+rank+'위. '+x.name+'의 기록은 '+fmt(a[k])+unit+'다.')
  }
 }
 const peak=list.filter(z=>num(z.g)>0).sort((a,b)=>b.g-a.g)[0];
 if(peak&&list.length>1)say('골이 가장 많았던 시즌','기록이 있는 '+list.length+'시즌 중 '+peak.s+'에 '+peak.g+'골을 넣었다.'+(peak.a>0?' 경기당 '+(peak.g/peak.a).toFixed(2)+'골이다.':''));
 if(m.past(u?.firstApp)&&m.past(u?.firstGoal)&&day(u.firstGoal)>=day(u.firstApp)){
  const diff=Math.round((Date.parse(day(u.firstGoal))-Date.parse(day(u.firstApp)))/86400000);
  say('첫 골',diff?day(u.firstGoal)+', 데뷔 후 '+fmt(diff)+'일 만에 첫 골을 기록했다.':'데뷔 당일 첫 골도 기록했다.')
 }
 if(m.past(first))say('데뷔의 날',first+'에 1군 데뷔를 기록했다.'+(m.past(joined)&&joined<=first?' 유스 입단 후 '+fmt(Math.round((Date.parse(first)-Date.parse(joined))/864e5))+'일 만이다.':''));
 if(inside)say('새 유니폼',day(inside.date)+'에 영입 명단에 올랐다.'+(a.number?' 이번 시즌 등번호는 '+a.number+'번이다.':''));
 if(list.length>=2){
  const [l,b]=list,values=[['a','출전','경기'],['g','득점','골'],['x','도움','개']].filter(([k])=>num(l[k])!=null&&num(b[k])!=null);
  if(values.length)say('두 시즌의 차이',l.s+' 기록을 '+b.s+'와 비교하면 '+values.map(([k,t,v])=>t+' '+(l[k]===b[k]?'동일':(l[k]>b[k]?'+':'−')+Math.abs(l[k]-b[k])+v)).join(', ')+'.')
 }
 const totals=[['apps','경기', [10,25,50,100,150,200,250,300,400,500]],['goals','골',[1,10,25,50,100,150,200,300]]];
 for(const [k,n,targets] of totals)if(num(c[k])>0){
  const next=targets.find(v=>v>c[k]),prev=targets.filter(v=>v<=c[k]).pop();
  say('통산 '+fmt(c[k])+n,(prev?'구단에서 '+prev+n+'을 '+(prev===c[k]?'채웠다.':'넘어섰다.'):'')+(next?' '+next+n+'까지 '+(next-c[k])+n+' 남았다.':''))
 }
 if(num(a.apps)>0)say('이번 시즌',fmt(a.apps)+'경기를 뛰었다.'+([a.goals,a.assists].every(v=>num(v)!=null)?' 득점과 도움을 합쳐 '+fmt(a.goals+a.assists)+'개, 출전당 '+((a.goals+a.assists)/a.apps).toFixed(2)+'개를 기록했다.':'')+(rating(a)!=='—'?' 평균 평점은 '+rating(a)+'점이다.':''));
 if(out)say('작별의 날',day(out.date)+'에 이적 명단에 올랐다.'+(text(out.other||out.to||out.club)?' 이적 기록에 적힌 구단은 '+text(out.other||out.to||out.club)+'다.':''));
 if(!facts.length)say('첫 페이지',x.sq?m.today+' 기준 '+m.club+'의 선수단에 이름을 올렸다.'+(pos(a)?' 등록 포지션은 '+pos(a)+'.':''):history.length?'선수단을 떠나도 이곳에서 기록해 둔 이야기를 읽을 수 있어요.':'확인할 수 있는 기록이 더 쌓이면 이야기가 이어집니다.');
 const edited=history.find(h=>h.j===sel.edit),title=out?'마지막 페이지':m.past(first)?'아카데미에서 1군으로':c.apps>=300?'세 자릿수의 발자취':inside?'우리 팀의 새 얼굴':x.sq?'시즌의 한가운데':'기록 보관함';
 return '<section class="bio14"><small>PLAYER JOURNAL　/　'+esc(m.season)+'　·　'+esc(title)+'</small>'+make('playerfilm:'+x.id,'선수 다큐 ▶','playerfilm14')+'<div class="story14">'+facts.map(([t,v],i)=>'<article><small>'+String(i+1).padStart(2,'0')+'　'+esc(t)+'</small><p>'+esc(v)+'</p></article>').join('')+'</div></section>'+
 block('감독이 남긴 이야기',history.slice().reverse().map(h=>'<div class="memo14"><small>'+esc(h.season)+'　·　'+h.date+'</small><p>'+esc(h.body)+'</p>'+line(make('edit:'+h.j,'수정'),make('erase:'+h.j,sel.erase===h.j?'한 번 더 눌러 삭제':'삭제'))+'</div>').join('')+
 '<textarea id="entry14" placeholder="이 선수의 어떤 장면을 기억하고 싶나요?" aria-label="선수별 감독 일지" maxlength="280">'+esc(edited?.body)+'</textarea>'+
 line(make('write:'+x.id,edited?'수정 저장':'오늘 기록 남기기','gold'),edited?make('edit:-1','취소'):'',badge(p.book.length+' / 160','  ·  구단 전체')),'내가 쓴 글　/　'+history.length+'편')
}
function record14(n){
 const x=people().find(x=>x.id===n),body=$('#entry14').value.trim(),old=p.book[sel.edit],edit=old&&old.id===n;
 if(!body||!x||!m.season||(!edit&&p.book.length>=160)){ $('#ynotice').textContent='내용, 시즌과 저장 한도를 확인해 주세요.';return false }
 const page=edit?{...old,body}:{id:n,name:text(x.name).slice(0,120),date:m.today,season:m.season,body};
 if(!save(q=>q.book=edit?q.book.map((h,i)=>i===sel.edit?page:h):q.book.concat(page),'선수 이야기를 보관했어요.')){$('#ynotice').textContent=notice;return false}
 delete sel.edit;return true
}
function groundInfo(){
 const c=d.crowd||{},rows=[...m.hist,{date:m.today,stadium:c.stadium,cap:c.capacity,season:m.season}].filter(x=>num(x.cap)>0);
 const changes=[];
 rows.forEach((x,i)=>{
  if(!i)return;
  const b=rows[i-1],other=!!text(b.stadium)&&!!text(x.stadium)&&![b.stadium,x.stadium].includes('홈구장')&&text(b.stadium)!==text(x.stadium);
  if(other||x.cap!==b.cap)changes.push({b,x,other})
 });
 const recent=changes.at(-1),now=rows.at(-1)||{cap:12000},n=sel.ground||'now';
 const choice=n==='new'||n==='expand'?{b:now,x:{cap:Math.round(now.cap*(n==='new'?1.8:1.25))},other:n==='new'}:changes[+n];
 return {now,changes,recent,choice}
}
function groundBar(){
 const {changes,choice,recent}=groundInfo(),as=x=>(x.other?'구장명 변경':x.x.cap>x.b.cap?'좌석 증가':'좌석 감소')+' · '+fmt(x.b.cap)+' → '+fmt(x.x.cap)+'석';
 return line(options('ground',[['now','현재 구장'],...changes.map((c,i)=>[i,c.x.date+' '+as(c)]).reverse(),['expand','가상 증축 +25%'],['new','가상 신축 +80%']],sel.ground||'now','구장 변화'),choice?options('phase',[[0,'이전'],[1,'골조 공사'],[2,'지붕 조립'],[3,'완성']],sel.phase??3,'공사 단계'):'',
 choice?make('build',sel.build?'정지':'공사 재생 ▶','gold'):make('place',sel.place?'편집 끝내기':'자유 배치','gold'),
 choice?'<small>'+esc(['new','expand'].includes(sel.ground)?fmt(choice.b.cap)+' → '+fmt(choice.x.cap)+'석':as(choice))+'　·　공사 과정은 가상 연출</small>':sel.place?make('undo','되돌리기')+make('resetlots','기본 배치'):'<small>'+esc(recent?recent.x.date+' '+as(recent):'구장 기록이 쌓이면 이곳에서 변화를 볼 수 있어요.')+'</small>')
}
function townBind(){
 const el=$('.yscene'),{choice}=groundInfo(),v=art.model(d,m,p),phase=+(sel.phase??3),a=coords();
 const tune={...v,phase:choice?phase:3,other:!!choice?.other&&phase>0,capacity:choice?(phase===0?choice.b.cap:choice.x.cap):d.crowd?.capacity};
 art.scene(el,d,m,p,tune,a,sel.place);
 if(sel.build&&choice&&phase<3){
  const timer=setTimeout(()=>{if(dlg&&el.isConnected&&!playing(Y.state.data)){sel.phase=phase+1;if(phase>=2)sel.build=false;render($('main').scrollTop)}},1350);
  dispose=()=>clearTimeout(timer)
 }
 const targets=['rival','hero','office','museum','class','career','press','house'];
 function move(i,x,y){
  if(x===a[i][0]&&y===a[i][1])return;
  if(!canLand(a,i,x,y)){$('#ynotice').textContent='구장이나 다른 건물을 피해 빈 땅에 놓아 주세요.';return}
  if(save(q=>q.lots=a.map((z,j)=>j===i?[x,y]:z),shops[i]+' 위치를 저장했어요.')){
   sel.lastLots=a;render($('main').scrollTop);$('.lot14[data-i="'+i+'"]')?.focus({preventScroll:true})
  }else $('#ynotice').textContent=notice
 }
 a.forEach(([x,y],i)=>{
  const bt=document.createElement('button');bt.className='lot14';bt.dataset.i=i;bt.type='button';bt.title=shops[i]+(sel.place?' · 드래그 또는 화살표':' 열기');bt.setAttribute('aria-label',bt.title);
  const put=(u,v)=>{bt.style.left=(u/5.76)+'%';bt.style.top=(v/2.5)+'%'};
  put(x,y);el.append(bt);
  if(!sel.place){bt.dataset.a='tab:'+targets[i];return}
  el.classList.add('edit14');bt.textContent=shops[i];
  bt.onkeydown=e=>{const delta={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];if(!delta)return;e.preventDefault();e.stopPropagation();move(i,x+delta[0]*(e.shiftKey?5:1),y+delta[1]*(e.shiftKey?5:1))};
  bt.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return;
   e.preventDefault();bt.setPointerCapture(e.pointerId);const box=el.getBoundingClientRect();let u=x,v=y;
   bt.onpointermove=f=>{
    u=clamp(x+Math.round((f.clientX-e.clientX)*576/box.width),33,543);v=clamp(y+Math.round((f.clientY-e.clientY)*250/box.height),111,204);
    put(u,v);bt.classList.toggle('no14',!canLand(a,i,u,v))
   };
   function end(){bt.onpointermove=bt.onpointerup=bt.onpointercancel=null;put(x,y);bt.classList.remove('no14')}
   bt.onpointercancel=end;bt.onpointerup=()=>{end();move(i,u,v)}
  }
 })
}


const setup14={
 '4-2-3-1':[[50,92],[13,74],[38,77],[62,77],[87,74],[36,57],[64,57],[13,31],[50,33],[87,31],[50,11]],
 '4-3-3':[[50,92],[13,74],[38,77],[62,77],[87,74],[50,61],[32,43],[14,23],[68,43],[86,23],[50,11]],
 '4-4-2':[[50,92],[13,74],[38,77],[62,77],[87,74],[36,52],[64,52],[13,45],[36,19],[87,45],[64,19]]};
const role14={GK:['GK','SK'],FB:['FB','WB','IWB','IFB'],CB:['CB','BPD','COVER'],CM:['DM','DLP','BTB','CM','AP','SCREEN'],W:['W','WFD','IW','IF','WM'],AM:['FR','AM','SS','AP'],ST:['CFD','CF','AF','DLF']};
const groups14=plan=>['GK','FB','CB','CB','FB','CM','CM','W',plan==='4-4-2'?'ST':plan==='4-3-3'?'CM':'AM','W','ST'];
function checkBoard(b){
 if(!b||!Object.hasOwn(setup14,b.plan)||!['on','off'].includes(b.phase)||!Array.isArray(b.team)||b.team.length!==11)return false;
 const used=new Set(),g=groups14(b.plan);
 return b.team.every((a,i)=>{
  if(!a||![a.x,a.y].every(u=>Number.isInteger(u)&&u>=7&&u<=93)||!role14[g[i]].includes(a.r)||a.id!==''&&(!id(a)||id(a)!==a.id||used.has(a.id)))return false;
  if(a.id)used.add(a.id);return true
 })
}
function spot(i,r,phase){
 let [x,y]=setup14[p.plan][i],sign=x>50?-1:1;
 if(phase==='on'){
  if(['WB','BTB','SS','WFD','SK','AP','IF','IWB'].includes(r))y-=r==='WB'?20:r==='SS'||r==='BTB'||r==='IWB'?12:7;
  if(['IFB','IWB','WFD','IF','IW'].includes(r))x+=sign*13;
  if(r==='DLF')y+=8;
  if(r==='CFD')x+=8
 }else{
  if(i>4)y+=i===7||i===9?15:8;
  if(r==='COVER')y+=4;
  if(r==='SCREEN')y=66;
  if(i>0&&i<5)x+=sign*4
 }
 return {x:clamp(x,7,93),y:clamp(y,7,93)}
}
function board(phase=sel.ball||'on',fresh=false){
 const stored=!fresh&&p.boards.find(b=>b.plan===p.plan&&b.phase===phase);
 if(stored)return stored.team.map(h=>({...h}));
 const g=groups14(p.plan),used=new Set(),first=phase==='on'?['GK','FB','CB','BPD','WB','DM','DLP','WFD',p.plan==='4-4-2'?'DLF':p.plan==='4-3-3'?'BTB':'FR','IW','CFD']:['GK','FB','CB','CB','FB','SCREEN','DM','WM',p.plan==='4-4-2'?'CF':p.plan==='4-3-3'?'CM':'AM','WM','CF'];
 return g.map((k,i)=>{
  const ok=v=>role(v.sq)===k&&!used.has(v.id)&&!m.health.includes(v.sq);
  const all=[...m.players.values()].filter(ok),x=all.find(v=>[1,7].includes(i)?/L/.test(pos(v.sq)):[4,9].includes(i)?/R/.test(pos(v.sq)):true)||all[0];
  if(x)used.add(x.id);
  return {r:first[i],id:x?.id||'',...spot(i,first[i],phase)}
 })
}
function layoutSave(team){
 const phase=sel.ball||'on',plan=p.plan;
 return save(q=>q.boards=[...q.boards.filter(b=>b.phase!==phase||b.plan!==plan),{phase,plan,team}],'이 전술 배치를 저장했어요.')
}
function assess14(team){
 const a=team.slice(1),gap=(a,b)=>Math.hypot((a.x-b.x)*.68,(a.y-b.y)*1.05),size=k=>Math.round((Math.max(...a.map(t=>t[k]))-Math.min(...a.map(t=>t[k])))*(k==='x'?.68:1.05));
 const joins=[],alone=[],overlap=[];
 a.forEach((t,i)=>{
  const near=a.filter(o=>o!==t&&gap(t,o)<=23);
  if(!near.length)alone.push(t.r+' '+(i+2)+'번 칸');
  for(const v of near)if(a.indexOf(v)>i){
   const tight=gap(t,v)<8;if(tight)overlap.push(t.r+'·'+v.r);
   joins.push('<line x1="'+t.x+'" y1="'+t.y+'" x2="'+v.x+'" y2="'+v.y+'" stroke="'+(tight?'#ff8d75':'#f3efa888')+'" stroke-width="'+(tight?1.1:.4)+'"/>')
  }
 });
 return {joins:joins.join(''),alone,overlap,values:[size('x')+'m',size('y')+'m',alone.length+'명',overlap.length+'쌍',a.filter(t=>t.y>60).length+'명']}
}
function lab(){
 const a=board(),other=board(sel.ball==='off'?'on':'off'),i=+(sel.dot??4),v=a[i],g=groups14(p.plan),pool=[...m.players.values()].filter(x=>x.sq),now=assess14(a),b=assess14(other);
 const compare=sel.ball==='off'?'공 소유':'공 미소유',title=sel.ball==='off'?'공 미소유':'공 소유';
 const player=e=>m.players.get(e.id)?.sq;
 const names=pool.sort((x,y)=>(role(y.sq)===g[i])-(role(x.sq)===g[i])).map(x=>[x.id,x.name+' · '+pos(x.sq)+(m.health.includes(x.sq)?' · 부상':'')]);
 return grid('<div class="field14"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path fill="none" stroke="#ccebdd85" stroke-width=".38" d="M3 3H97V97H3Z M3 50H97 M23 3V19H77V3 M23 97V81H77V97 M37 3V9H63V3 M37 97V91H63V97"/><ellipse cx="50" cy="50" rx="12" ry="9" stroke="#ccebdd85" fill="none" stroke-width=".4"/>'+now.joins+'</svg>'+a.map((t,j)=>'<button type="button" data-dot="'+j+'" style="left:'+t.x+'%;top:'+t.y+'%" class="'+(i===j?'sel':'')+'"><b>'+t.r+'</b><span>'+esc(player(t)?.name||'미배정')+'</span></button>').join('')+'</div>',
 block('전술 실험실',line(options('ball',[['on','공 소유'],['off','공 미소유']],sel.ball||'on','플레이 상황'),options('dot',g.map((k,j)=>[j,(j+1)+' · '+a[j].r]),i,'수정할 위치'),options('assignment',role14[g[i]].map(k=>[k,k]),v.r,'역할'))+
 line(options('pick14',[['','미배정'],...names],player(v)?v.id:'','배치 선수'),make('mirror14','좌우 반전'),make('reform','이 단계 초기화'))+
 '<p>'+esc((player(v)&&role(player(v))!==g[i]?'주 포지션과 달라요. ':'')+(m.health.includes(player(v))?'부상 표시가 있어요. ':'')+'드래그나 방향키로 이동합니다. 역할을 바꾸면 추천 위치로 옮깁니다.')+'</p>'+
 row('필드 선수',title,compare)+['폭','깊이','고립','밀집','후방 40%'].map((k,j)=>row(k,now.values[j],b.values[j])).join('')+
 '<p>'+esc((now.alone.length?'고립 · '+now.alone.join(', '):'23m 안에 동료가 있습니다.')+(now.overlap.length?'　8m 미만 · '+now.overlap.join(', '):''))+'</p><small>105 × 68m 기준의 배치 비교입니다. 실제 경기 예측과 무관합니다.</small>',p.plan))
}
function labChange(k,n){
 const a=board(),i=+(sel.dot??4);
 if(k==='assignment')a[i]={...a[i],r:n,...spot(i,n,sel.ball||'on')};
 if(k==='pick14'){
  const j=n?a.findIndex(h=>h.id===n):-1;
  if(j>=0)a[j].id=a[i].id;a[i].id=n
 }
 layoutSave(a)
}
function labBind(){
 const field=$('.field14');
 field.querySelectorAll('button').forEach(bt=>{
  const i=+bt.dataset.dot;
  const select=()=>{sel.dot=i;render($('main').scrollTop);$('.field14 [data-dot="'+i+'"]').focus({preventScroll:true})};
  const move=(x,y)=>{const a=board();a[i].x=clamp(Math.round(x),7,93);a[i].y=clamp(Math.round(y),7,93);layoutSave(a);select()};
  bt.onclick=e=>{if(!e.detail)select()};
  bt.onkeydown=e=>{
   const delta={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];if(!delta)return;
   e.preventDefault();e.stopPropagation();const t=board()[i];move(t.x+delta[0],t.y+delta[1])
  };
  bt.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return;e.preventDefault();bt.setPointerCapture(e.pointerId);
   const r=field.getBoundingClientRect(),t=board()[i];let x=t.x,y=t.y;
   bt.onpointermove=f=>{x=clamp(t.x+100*(f.clientX-e.clientX)/r.width,7,93);y=clamp(t.y+100*(f.clientY-e.clientY)/r.height,7,93);bt.style.left=x+'%';bt.style.top=y+'%'};
   bt.onpointerup=()=>Math.abs(x-t.x)+Math.abs(y-t.y)>1?move(x,y):select();
   bt.onpointercancel=select
  }
 })
}


function town(){
 const v=art.model(d,m,p),a=m.hist.find(x=>x.season!==m.season),c=d.crowd||{},n=m.next[0],flags=v.win?'우승 퍼레이드':v.match?'매치데이':'마을 광장';
 const stage=['동네 거리','역 앞 상권','호텔 거리','구단 광장','기념 지구'][v.lv-1];
 return over(flags+'　·　'+v.name,v.desc,make('tab:settings','화면 설정'))+groundBar()+
 '<div class="yscene" aria-label="구단의 성장과 계절을 반영한 픽셀 거리"></div>'+
 (sel.place?'<p>건물을 끌거나 방향키로 옮기세요. Shift와 방향키를 함께 누르면 다섯 칸씩 움직입니다.</p>':'')+
 '<div class="ytalk"><b>'+esc(v.host)+'</b><span>'+esc(v.voice)+'</span>'+make('tab:press','주간지 ▶')+'</div>'+
 line(metric('마을 연출 단계 '+v.lv+' / 5',stage,'리그 성장 · 관중 · 우승 반영'),metric(text(c.stadium)||'홈구장',fnum(c.capacity,'석'),a?.cap&&num(c.capacity)!=null?'첫 기록 대비 '+(c.capacity>a.cap?'+':'')+(c.capacity-a.cap).toLocaleString('ko-KR')+'석':'수용 인원'),metric('평균 관중',fnum(c.average,'명'),n?day(n.date)+'　'+text(n.opp):'일정 미확인'))+
 line(make('scene','도시 변경'),make('weather','계절과 조명'),make('years','구장 기록'),v.win?make('fest','우승 행사 ▶','gold'):'')
}
function keep(type,x){
 if(p.cards.length>=50){notice='기념 카드 50장이 모두 찼어요.';return}
 const r=x.leg||x.sq||x,which=type==='작별'?day(x.date):m.today;
 const c={type,id:id(x),name:label(x),date:which,season:m.season,other:type==='작별'?text(x.club||x.to||x.other):'',apps:num(r.apps),goals:num(r.goals),assists:num(r.assists),number:text(x.sq?.number||r.number),pos:pos(x.sq||r)};
 if(p.cards.some(a=>a.type===type&&a.date===which&&a.name===c.name&&a.id===c.id)){notice='이미 보관한 카드예요.';return}
 save(q=>q.cards=[...q.cards,c],c.name+' · '+type+' 카드 보관 완료')
}
function act(a){
 const [k,n,z]=a.split(':');notice='';
 const old=tab,top=$('main').scrollTop;
 if(k==='exit')return close();
 if(k==='write'&&!record14(n))return;
 if(k==='edit')sel.edit=+n;
 if(k==='erase'&&sel.erase===+n){
  save(q=>q.book=q.book.filter((h,i)=>i!==+n),'일지를 삭제했어요.');delete sel.edit;delete sel.erase
 }else if(k==='erase')sel.erase=+n;else delete sel.erase;
 if(k==='reform')layoutSave(board(sel.ball||'on',true));
 if(k==='mirror14'){
  const a=board(),pairs=[[1,4],[2,3],[7,9],...(p.plan==='4-3-3'?[[6,8]]:p.plan==='4-4-2'?[[5,6],[8,10]]:[[5,6]])];
  for(const h of a)h.x=100-h.x;
  for(const [i,j] of pairs)[a[i],a[j]]=[a[j],a[i]];
  layoutSave(a)
 }
 if(k==='place')sel.place=!sel.place;
 if(k==='resetlots'){const last=coords();if(save(q=>q.lots=null))sel.lastLots=last}
 if(k==='undo'){if(sel.lastLots){if(save(q=>q.lots=sel.lastLots,'위치를 되돌렸어요.'))delete sel.lastLots}else notice='되돌릴 배치가 없어요.'}
 if(k==='build'){sel.build=!sel.build;if(sel.build)sel.phase=0}
 if(k==='playerfilm'){sel.frame=0;sel.filmId=n;tab='film';sel.play=false}
 if(k==='tab'&&n==='film'){delete sel.filmId;sel.frame=0;sel.play=false}
 if(k==='tab'){sel.build=false;sel.place=false;delete sel.edit}

 if(k==='tab'&&Object.hasOwn(tabs,n))tab=n;
 if(k==='go'){close();Y.navGo(n);return}
 if(['years','scene','weather','fest','locker'].includes(k)&&art){close();art.link(k);return}
 if(k==='who'){delete sel.edit;delete sel.erase;sel.who=n;tab='hero'}
 if(k==='pin')save(q=>q.focus=p.focus===n?'':n,p.focus===n?'주인공 지정을 해제했어요.':'내 주인공으로 지정했어요.');
 if(k==='keep'){const x=m.players.get(z);if(x)keep(n,x)}
 if(k==='bye'){
  const x=m.away[+n];if(x)keep('작별',{...x,name:label(x),leg:m.players.get(id(x))?.leg})
 }
 if(k==='add'){
  const x=m.players.get(n);if(x&&!p.xi.some(c=>id(c)===n)&&p.xi.length<11)save(q=>q.xi=[...q.xi,{id:n,name:x.name,pos:pos(x.sq||x.leg),number:text(x.sq?.number)}],'명단에 추가했어요.');
  else notice='이미 명단에 있거나 11명이 찼어요.'
 }
 if(k==='drop')save(q=>q.xi=q.xi.filter((_,i)=>i!==+n),'명단에서 뺐어요.');
 if(k==='need'){sel.filter=n;delete sel.left;delete sel.right;tab='scout'}
 if(k==='frame'){sel.frame=n;sel.play=false}
 if(k==='play')sel.play=!sel.play;
 if(k==='unpin')save(q=>q.marks=q.marks.filter(x=>x.club!==sel.mapClub),'지도에서 위치 표시를 지웠어요.');
 if(k==='export'){
  const field=$('#ybackup');field.value=JSON.stringify({type:'club13',who:identity(d),when:m.today,p});field.select();$('#ynotice').textContent='선택된 내용을 복사해 개인 문서에 보관하세요.';return
 }
 if(k==='inspect'){
  preview=null;
  try{
   const raw=$('#ybackup').value;if(raw.length>480000)throw Error();
   const f=JSON.parse(raw);
   if(f.type!=='club13'||f.who!==identity(d)||!m.past(f.when)||!valid(f.p)||f.p.date>f.when||f.p.cards.some(c=>c.date>f.when))throw Error();
   preview={...defaults(),...f.p};notice='교체할 카드와 명단 수를 확인해 주세요.'
  }catch(_){notice='날짜나 구단, 형식을 확인하세요. 기존 자료는 유지했어요.'}
 }
 if(k==='restore'&&preview){delete sel.lastLots;delete sel.edit;delete sel.erase;const q=preview;save(r=>{for(const prop of Object.keys(defaults()))if(prop!=='date')r[prop]=q[prop]},'가져왔어요.');preview=null}
 if(tab!=='settings')preview=null;if(tab!=='film')sel.play=false;
 render(old===tab&&k!=='frame'?top:0,a)
}
function change(k,n){
 notice='';const match=/^(home|slot)(\d)$/.exec(k);
 if(k==='ground'){sel.build=false;sel.phase=3;sel.place=false}
 if(k==='phase')sel.build=false;
 if(['who','legend'].includes(k)){delete sel.edit;delete sel.erase}
 if(k==='pick14'||k==='assignment')labChange(k,n);
 else if(match){
  const prop=match[1]==='home'?'home':'layout',i=+match[2],a=[...p[prop]],at=a.indexOf(+n);
  if(at>=0)a[at]=a[i];a[i]=+n;save(q=>{q[prop]=a;if(prop==="layout"){q.lots=null;delete sel.lastLots}})
 }else if(k==='quality'||k==='plan')save(q=>q[k]=n);
 else{sel[k]=n;if(k==='filter'){delete sel.left;delete sel.right}}
 render(k==='frame'?0:$('main').scrollTop,'',k)
}
let dispose=()=>{};
function render(top=0,a='',k=''){
 dispose();dispose=()=>{};
 const body=({town,office,hero:person,museum,class:academy,house,rival,tactics,scout,stats:analytics,press,film,career,settings})[tab]();
 const nav=$('nav');nav.innerHTML=Object.entries(tabs).filter(([key])=>art||key!=='town').map(([key,t])=>make('tab:'+key,t,key===tab?'sel':'')).join('');
 const main=$('main');main.innerHTML=body;main.scrollTop=top;
 $('#ynotice').textContent=store.lock?'날짜 역행, 저장소 오류 또는 다른 창의 변경으로 읽기 전용입니다.':notice;
 if(tab==='film'&&sel.play){const frame=$('.yframe');frame.onanimationend=e=>{if(dlg&&frame.isConnected&&tab==='film'&&e.animationName==='ycount'&&sel.play&&!playing(Y.state.data)){sel.frame=String(+(sel.frame||0)+1);render()}}}
 if(tab==='career'){
  const map=$('#ygeo');
  map.onclick=e=>{const b=map.getBoundingClientRect(),point={club:sel.mapClub,x:Math.round(1000*(e.clientX-b.left)/b.width),y:Math.round(1000*(e.clientY-b.top)/b.height)};
   save(q=>q.marks=[...q.marks.filter(x=>x.club!==sel.mapClub),point],'선택한 지점에 구단을 표시했어요.');render(main.scrollTop)}
 }
 if(tab==='town')townBind();
 if(tab==='tactics')labBind();
 if(tab==='film')filmBind();
 const focus=(k&&$('[data-v="'+k+'"]'))||(a&&!a.startsWith('tab:')&&main.querySelector('[data-a="'+a+'"]'))||$('nav .sel');
 focus?.focus({preventScroll:true});$('nav .sel')?.scrollIntoView({block:'nearest',inline:'nearest'})
}
function close(){
 const old=dlg;dlg=null;if(!old)return;dispose();dispose=()=>{};
 old.close();old.remove();m=d=p=store=preview=sel=null;notice='';stamp='';
 if(back?.isConnected)back.focus({preventScroll:true});back=null;
 bridge?.();bridge=null
}
function open(which='office',after){
 if(dlg||!usable(Y.state.data))return;
 d=Y.state.data;stamp=identity(d)+day(d.gameDate)+d.season;store=load(d);p=store.p;m=data(d);sel={};tab=art?which:which==='town'?'office':which;
 back=document.activeElement;bridge=after;
 dlg=document.createElement('dialog');dlg.id='y13';dlg.className=art?'ypixel':'yink';
 dlg.setAttribute('aria-label','야고비 구단 본부');dlg.style.setProperty('--shirt',/^#[0-9a-f]{6}$/i.test(d.color||d.clubColor)?d.color||d.clubColor:'#822a45');
 dlg.innerHTML='<header><div><small>YAGOBI　/　'+(art?'PIXEL TOWN':'CLUB')+'　14</small><b>'+esc(m.club)+'</b></div><span id="ynotice" role="status"></span><small>'+m.today+'</small>'+make('exit','닫기 ×')+'</header><nav aria-label="구단 본부 메뉴"></nav><main></main>';
 dlg.addEventListener('cancel',e=>{e.preventDefault();close()});
 dlg.onclick=e=>{const a=e.target.closest('[data-a]');if(a&&dlg){e.stopPropagation();act(a.dataset.a)}};
 dlg.onchange=e=>{if(e.target.dataset.v)change(e.target.dataset.v,e.target.value)};
 dlg.oninput=e=>{if(e.target.id==='ybackup'&&preview){preview=null;$('[data-a="restore"]')?.remove()}};
 document.body.append(dlg);dlg.showModal();render()
}
function sync(d,hide){if(dlg&&(hide||playing(d)||stamp!==identity(d)+day(d.gameDate)+d.season))close()}
return {open,sync,close,load,playing,identity,active:()=>!!dlg,inspect:data}
}

// Club 13 optional companion. Reuse rooms.draw/tick. No Pixel Town resources.
(function(){
 const Y=window.YG;
 if(!Y?.mods?.rooms||Y.mods.club13)return;
 const ui=makeClub13(Y,null),room=Y.mods.rooms,old=room.tick;
 let rail=null,last='',theme='';
 function sheet(){
  if(document.getElementById('yclubstyle'))return;
  const st=document.createElement('style');st.id='yclubstyle';st.textContent="#y13{--bg:#1c142a;--panel:#30203e;--line:#594363;--mut:#cbb9d6;--fg:#fff4df;--acc:#ffdb88;--mint:#8ee4be;--face:system-ui,sans-serif;--shirt:#852541;--bad:#ff997a;box-sizing:border-box;background:var(--bg);color:var(--fg);border:3px solid var(--acc);border-radius:7px;width:min(1170px,95vw);height:min(850px,93vh);max-height:95vh;max-width:96vw;padding:0;margin:auto;font:500 clamp(14px,1.03vw,18px)/1.5 system-ui,\"Noto Sans CJK KR\",sans-serif;box-shadow:0 0 0 5px #24132a,0 30px 100px #10051480;color-scheme:dark;text-align:left}\n#y13[open]{display:grid;grid-template-rows:auto auto minmax(0,1fr)}\n#y13::backdrop{background:#110820ae}\n#y13.yink{--bg:#101722;--panel:#1a2331;--line:#334158;--mut:#b1c0cf;--acc:#ffc771;--mint:#89e2d2;--face:system-ui,sans-serif;--fg:#f7f7f4;border:1px solid var(--line);border-radius:15px;box-shadow:0 24px 90px #100818a8}\nhtml[data-uiskin=\"claude-claret\"] #y13.yink{--acc:#ffadac;--panel:#202740}\n#y13 *{box-sizing:border-box;min-width:0}\n#y13 :is(header,nav,main,article,section){position:static;display:block;float:none;width:100%;height:auto;max-width:none;margin:0;border-radius:0;min-height:0;color:inherit;transform:none;box-shadow:none}\n#y13 header,#y13 nav,#y13 .yl,#y13 .ytitle,#y13 .ytalk,#y13 .yportrait{display:flex;align-items:center;gap:.75em;flex-wrap:wrap}\n#y13 header{padding:.85em 1.3em;background:var(--panel);border-bottom:1px solid var(--line);flex-wrap:nowrap;justify-content:space-between}\n#y13 header div{display:flex;gap:1.2em;align-items:center;flex-wrap:wrap}\n#y13 header b{font:700 1.35em var(--face);overflow-wrap:anywhere}\n#y13 header small:first-child{color:var(--acc);letter-spacing:.07em;font:700 .94em monospace}\n#y13 #ynotice{flex:1;font-size:.9em;color:var(--mint);text-align:center}\n#y13 nav{gap:.24em;padding:.56em .9em;border-bottom:1px solid var(--line);justify-content:space-between}\n#y13 :is(button,select,textarea),#y13 #ybackup{font:inherit;letter-spacing:normal;font-weight:650;border-radius:5px;border:1px solid var(--line);color:var(--fg);background:var(--panel);padding:.48em .85em;cursor:pointer;text-align:center;line-height:1.42;box-shadow:none;width:auto;height:auto;min-height:2.36em;white-space:normal;overflow-wrap:anywhere}\n#y13 select{max-width:100%;text-align:left}\n#y13 nav button{font:600 1em var(--face);padding:.34em .55em;border-color:transparent;background:transparent;color:var(--mut)}\n#y13 :is(button,select):hover{border-color:var(--acc);color:var(--acc);background:var(--bg)}\n#y13 button:is(.sel,.gold){background:var(--acc);color:#271832}\n#y13 :focus-visible,#yc13:focus-visible{outline:3px solid var(--mint,#81eebe);outline-offset:2px}\n#y13 main{padding:1em 1.3em 1.6em;overflow:auto;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:var(--line) var(--bg)}\n#y13 main>*+*,#y13 .yc>.yl+.yl{margin-top:.85em}\n#y13 .ytitle{justify-content:space-between}\n#y13 :is(h2,h3,p,small){padding:0;margin:0;background:none;line-height:1.5;color:inherit;overflow-wrap:anywhere;word-break:keep-all;letter-spacing:0;text-shadow:none}\n#y13 h2{font:700 1.75em/1.38 var(--face);color:var(--acc)}\n#y13 h3{display:flex;align-items:center;justify-content:space-between;gap:.5em;font-weight:750;font-size:1.1em;line-height:1.45;padding-bottom:.65em}\n#y13 small,#y13 p{color:var(--mut);font-size:.94em;font-weight:500}\n#y13 p{margin-top:.25em}\n#y13 .yg{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.9em}\n#y13 :is(.ym,.yc,.ytalk,.yportrait,.yphoto,.yroute,.ypitch){background:var(--panel);padding:1.05em 1.2em;border:1px solid var(--line);border-radius:7px}\n#y13 .ym{display:grid;align-content:center;gap:.2em;flex:1;min-width:7em;border-top:3px solid var(--mint);padding:.8em 1em}\n#y13 .ym strong{font-size:1.45em;color:var(--fg);overflow-wrap:anywhere}\n#y13 .ytile{padding:0;border:1px solid transparent;flex:1;text-align:left;min-width:11em;align-self:stretch}\n#y13 .ytile .ym{height:100%}\n#y13 .ytile:hover{border-color:var(--acc)}\n#y13 .yr{display:flex;align-items:center;justify-content:space-between;gap:.7em;padding:.6em .1em;border-top:1px solid var(--line);font-variant-numeric:tabular-nums;flex:1;overflow-wrap:anywhere;line-height:1.4}\n#y13 .yr span:first-child{font-weight:700}\n#y13 .yr span:last-child{color:var(--mint);text-align:right}\n#y13 .yportrait{padding:1.3em;background:linear-gradient(120deg,var(--shirt) -70%,var(--panel) 75%);gap:1.5em}\n#y13 :is(.yportrait,.ytalk)>:nth-child(2){flex:1}\n#y13 .yportrait h2{font-size:2.2em;color:var(--fg)}\n#y13 .yshirt{display:grid;place-items:center;width:4.7em;height:4.8em;font:bold 1em monospace;flex:none;clip-path:polygon(31% 0,42% 0,45% 7%,55% 7%,58% 0,69% 0,100% 16%,90% 45%,77% 40%,77% 100%,23% 100%,23% 40%,10% 45%,0 16%);background:linear-gradient(transparent 0 36%,#ffdf8f 36% 41%,transparent 41% 93%,#ffdf8f 93%),linear-gradient(90deg,#e5a953 7%,var(--shirt) 7% 24%,#fff3c7 24% 30%,var(--shirt) 30% 70%,#fff3c7 70% 76%,var(--shirt) 76% 93%,#e5a953 93%);color:white}\n#y13 .yshirt b{font:bold 1.43em monospace;color:#fff7dc;text-shadow:1px 2px 0 #170c1e,-1px -1px 0 #170c1e}\n#y13 .yshirt.big{font-size:1.55em}\n#y13 .yphoto{display:flex;align-items:center;gap:1.2em;border:5px solid #fceccd;background:linear-gradient(125deg,#8778a0 -35%,var(--panel) 55%)}\n#y13 .yphoto>div+div{flex:1}\n#y13 .ycups,#y13 .yxi,#y13 .yroute,#y13 .yform{display:flex;gap:.65em;align-items:center;flex-wrap:wrap}\n#y13 .ycups>div,#y13 .yxi button,#y13 .yroute>div{display:grid;justify-items:center;gap:.65em;padding:.9em .75em;background:var(--bg);border-bottom:4px solid var(--line);border-radius:4px}\n#y13 .ycups i{display:block;height:3.6em;width:3.8em;background:linear-gradient(90deg,#ffd666,#df853f 30%,#ffe3a4,#ffd56c 80%,#995327);clip-path:polygon(0 7%,20% 7%,20% 0,80% 0,80% 7%,100% 7%,94% 41%,72% 45%,56% 65%,56% 84%,79% 87%,79% 100%,21% 100%,21% 87%,44% 84%,44% 65%,28% 45%,6% 41%)}\n#y13 .yroute{background:repeating-linear-gradient(0deg,transparent 0 22px,#7398a21d 22px 23px),repeating-linear-gradient(90deg,transparent 0 22px,#7398a21d 22px 23px),#233945}\n#y13 .yroute>div{border-bottom-color:var(--mint)}\n#y13 .ypitch{display:grid;gap:.35em;min-height:22em;background:radial-gradient(circle at center,transparent 0 13%,#99d4b7 13% 13.45%,transparent 13.6%),linear-gradient(transparent 49.8%,#99d4b7 49.8% 50.2%,transparent 50.2%),repeating-linear-gradient(#1f6655 0 10%,#216f58 10% 20%);outline:2px solid #99d4b7;outline-offset:-9px}\n#y13 .ypitch>div{display:flex;align-items:center;justify-content:space-around}\n#y13 .ypitch button{display:grid;justify-items:center;min-width:4em;font-size:.93em;background:#1a2635;border-color:#ffffff70}\n#y13 .ypitch .warn{background:#862c44}\n#y13 .ydepth{display:flex;text-align:left;gap:1em;width:100%;align-items:center;font-size:.96em;border-width:0 0 1px;border-radius:0;padding:.65em 0}\n#y13 .ydepth b{min-width:2.5em;color:var(--acc)}\n#y13 .ydepth span{flex:1}\n#y13 .ydepth em{color:var(--mint);font-style:normal}\n#y13 .ydepth .bad{color:var(--bad)}\n#y13 .yform i{padding:.2em .5em;color:#17242d;background:#d9ceab;font-style:normal;font-weight:bold;border-radius:3px}\n#y13 .yform i.W{background:var(--mint)}\n#y13 .yform i.L{background:var(--bad)}\n#y13 .ybar{display:grid;grid-template-columns:4em minmax(6em,1fr) 1.6fr 4em 1.6fr;align-items:center;gap:.6em;font-size:.95em;margin-top:.5em;text-align:center}\n#y13 .ybar b{text-align:left;overflow-wrap:anywhere}\n#y13 .ybar i{background:var(--bg);height:.7em}\n#y13 .ybar u{display:block;height:100%;background:var(--mint);margin-left:auto}\n#y13 .ybar i:last-child u{background:var(--bad);margin-left:0}\n#y13 .ypaper{padding:1.5em;background:#f6edd5;color:#322638;--line:#ae9779;--mut:#604a45;--mint:#703a2e;--panel:transparent;--acc:#862f33}\n#y13 .yphead{font:900 2.5em/1.4 Georgia,serif;text-align:center;border-block:4px double currentColor;padding:.25em}\n#y13 .ypaper h2{margin:1em auto .2em;font-size:2em}\n#y13 .ypaper .yg{margin:1em auto;border-block:2px solid currentColor}\n#y13 .ypaper .yc{border:0}\n#y13 .ypdate{font:600 1em/2 monospace;text-align:center}\n#y13 .yframe{display:grid;align-content:center;justify-items:center;min-height:15em;color:#ffedce;text-align:center;padding:2em;background:linear-gradient(110deg,#171526,#351f35 75%,var(--shirt));border-block:10px dashed #090614}\n#y13 .yframe h2{font-size:2.5em;margin:.45em 0}\n#y13 input[type=range]{width:100%;accent-color:var(--acc)}\n#y13 #ybackup{display:block;width:100%;height:6em;cursor:text;background:var(--bg);font:400 1em monospace;text-align:left;margin:.75em auto}\n#y13 .yb,#y13 .ytalk b{color:var(--acc)}\n#y13 .yc .yl b{width:2em}\n#y13 .yslots{display:grid;grid-template-columns:repeat(4,1fr);gap:.5em}\n#y13 main .yslots{margin-top:.48em}\n#y13 .ytalk{padding:.64em 1.1em}\n@media(max-width:900px){#y13 .yg{grid-template-columns:1fr}#y13 nav{flex-wrap:nowrap;overflow-x:auto;justify-content:flex-start}#y13 nav button{flex:none}#y13 header small{display:none}#y13 .yr{flex-wrap:wrap}#y13 main{padding:.7em}#y13 h2{font-size:1.3em}#y13 .ym{min-width:9em}#y13 .ydepth{gap:.5em}}\n@media(min-width:1950px) and (min-height:1100px){#y13{width:1500px;height:1050px;font-size:20px}}\n@media(max-height:790px){#y13{font-size:14px;height:95vh}#y13 header{padding:.5em 1em}#y13 main{padding:.6em 1em}#y13 main>*+*{margin-top:.65em}#y13 .ym{padding:.5em .9em}#y13 nav{padding:.32em 1em}}\n#y13 #ygeo{width:100%;display:block;cursor:crosshair;margin:.75em auto 0;background:repeating-linear-gradient(0deg,transparent 0 22px,#7398a21d 22px 23px),repeating-linear-gradient(90deg,transparent 0 22px,#7398a21d 22px 23px),#16283b;touch-action:manipulation}\n#y13 #ygeo text{font:700 15px system-ui;fill:#fff5db;paint-order:stroke;stroke:#101826;stroke-width:3px}\n#y13 #ygeo *{pointer-events:none}\n#y13 .yframe.playing{position:relative}\n#y13 .yframe.playing:after{content:'';position:absolute;inset:auto 0 0;height:4px;background:var(--acc);transform-origin:left;animation:ycount 4s linear}\n@keyframes ycount{from{transform:scaleX(0)}to{transform:scaleX(1)}}\n@media(max-width:570px){#y13 .yportrait{flex-direction:column;align-items:flex-start;gap:.5em}#y13 .yshirt.big{font-size:1.2em}#y13 .yl{gap:.5em}#y13 .ytile{min-width:12em}#y13 .yslots{grid-template-columns:1fr 1fr}#y13 header b{font-size:1.06em}#y13 header{padding:.4em .7em}#y13 header button{flex:none}#y13 .ym{min-width:8em}#y13 .ybar{grid-template-columns:3em 5em 1fr 3em 1fr}#y13 .ydepth{font-size:.88em}#y13 .ypitch{padding:.85em .65em}#y13 .ypitch button{min-width:3em}#y13 .yc{padding:.7em}#y13 .ypaper{padding:.75em}#y13 .yphead{font-size:1.8em}#y13 .yframe h2{font-size:1.65em}#y13 .ytalk{align-items:flex-start;flex-direction:column}}\n\n#y13 .bio14{padding:1.25em;background:linear-gradient(110deg,#19192b,#342036 75%,var(--shirt));border-radius:7px;color:#fff3db}\n#y13 .bio14 small{color:#ffdc9a;font:700 .96em system-ui;letter-spacing:.04em}\n#y13 .story14{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(16em,100%),1fr));gap:1em;margin-top:1.25em}\n#y13 .story14 article{padding:.15em .5em .35em .9em;border-left:2px solid #ffffff40}\n#y13 .story14 p{line-height:1.7;font-size:1.04em;color:#fff8ee}\n#y13 .memo14{padding:1em 0;border-top:1px solid var(--line)}\n#y13 .memo14 p{margin:.4em 0;white-space:pre-wrap;color:var(--fg)}\n#y13 #entry14{width:100%;min-height:5em;margin:0 0 .7em;background:var(--bg);padding:1em;text-align:left;resize:vertical;cursor:text}\n#y13 .field14{height:100%;min-height:29em;position:relative;isolation:isolate;border:2px solid #65917e;background:repeating-linear-gradient(#225744 0 10%,#1a4f41 10% 20%);border-radius:8px}\n#y13 .field14 svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}\n#y13 .field14 button{position:absolute;z-index:1;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:2px;background:transparent!important;padding:0;border:none;width:15%;cursor:grab;touch-action:none}\n#y13 .field14 button b{border-radius:40px;background:var(--shirt);color:white;text-shadow:0 1px 2px black;box-shadow:0 3px 7px #101c2899;border:2px solid #fff5dc;line-height:2.2;min-width:2.4em;font-size:.92em;padding:0 .26em}\n#y13 .field14 button span{font-size:.81em;background:#0c262de0;color:white;padding:.14em .35em;border-radius:4px;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n#y13 .field14 button:is(.sel,:hover,:active){z-index:3}\n#y13 .field14 button:is(.sel,:hover,:active) b{color:#251935;background:#ffdc84;text-shadow:none}\n#y13 .yframe{padding:0;min-height:0;background:#111321;border:none;overflow:hidden;border-radius:7px}\n#y13 .yframe canvas{display:block;max-width:100%;width:min(100%,80vh);height:auto}\n#y13 .yframe+input{width:100%;accent-color:var(--acc)}\n#y13 .yc>.yl+p{margin-top:.8em}\n#y13 .yc>.yl+.yr,#y13 .yc>p+.yr{margin-top:.8em}\n@media(max-width:570px){#y13 .field14{min-height:25em}#y13 .field14 button{font-size:.85em}}\n\n\n#y13 .yportrait .por14{display:none}\n#y13 .yportrait .por14:has(img:not([hidden])){display:block;flex:0 0 auto;line-height:0}\n#y13 .yportrait .por14:has(img:not([hidden]))+.yshirt{display:none}\n#y13 .yportrait .por14+.yshirt{flex:none}\n#y13 .yportrait .por14~div:not(.yshirt){flex:1}\n#y13 img.portrait14{max-width:7em;max-height:7.5em;object-fit:contain;object-position:center bottom;filter:drop-shadow(0 4px 6px #0004)}\n#y13 .por14 .initials{display:none}\n#y13 .bio14 .playerfilm14{margin-left:.9em;padding:.25em .8em;min-height:1.8em;border-color:#ffffff45;color:#ffebba;background:#1a152cb0;font-size:.9em}\n#y13 .bio14 .playerfilm14:hover{border-color:#ffdb88}\n#y13 .field14 button[data-dot] span{min-height:1.35em}\n\n\n#yc13{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:.65em;margin-bottom:1em}\n#yc13 button{display:grid;gap:.35em;text-align:left;border:1px solid #77849b4d;border-left:3px solid var(--acc,#eeb658);border-radius:7px;background:var(--panel,#1c2432);color:inherit;cursor:pointer;padding:.8em 1em;font-size:clamp(13px,1vw,18px);min-width:0}\n#yc13 button:hover{border-color:var(--acc,#eeb658)}\n#yc13 small{color:var(--muted,#abb8cd);font-size:.94em}\n#yc13 b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}\n\n/* The native shell is scoped to the two ink skins, only while a desktop room is active. */\nhtml:is([data-uiskin=\"claude-classic\"],[data-uiskin=\"claude-claret\"]) body.v6.ink14live:not(#uisk){\n --bg:#10151c;--bg2:#151c24;--panel:#19222c;--soft:#212d38;--line:#32404c;--ink:#f3f3ee;--muted:#b3c3cd;--faint:#91a3b1;--acc:#eac286;--on-acc:#27201b;--r:10px;\n --i14:#eac286;--ih14:#243543;--id14:#101a27;--it14:#f3d19a;--ip14:#17232d;\n color:var(--ink);background:var(--bg)!important;font-variant-numeric:tabular-nums\n}\nhtml[data-uiskin=\"claude-claret\"] body.v6.ink14live:not(#uisk){\n --bg:#18131b;--bg2:#201822;--panel:#281f2b;--soft:#372637;--line:#4c3547;--ink:#fcf2f3;--muted:#d4bdc9;--faint:#b79da9;\n --acc:#ffa6a2;--i14:#ffa6a2;--it14:#ffc1ad;--ih14:#7d3047;--id14:#2d172a;--ip14:#442438\n}\nhtml[data-theme=\"black\"] body.v6.ink14live:not(#uisk){--bg:#040507;--bg2:#090a0c;--panel:#101114;--soft:#191b20;--line:#303136;--muted:#c3c5ce;--ink:#faf8f4;--id14:#0c0c11}\nhtml[data-theme=\"light\"] body.v6.ink14live:not(#uisk){--bg:#eaecea;--bg2:#eff1ef;--panel:#fefefa;--soft:#f0f1ec;--line:#cdd3d3;--muted:#505d61;--faint:#647176;--ink:#162328;--acc:#855015;--on-acc:#fff;--i14:#855015}\nhtml[data-uiskin=\"claude-claret\"][data-theme=\"light\"] body.v6.ink14live:not(#uisk){--bg:#f2ebeb;--bg2:#efe6e6;--panel:#fffafa;--line:#dfcdd1;--soft:#f6e9eb;--acc:#8c3045;--i14:#8c3045}\nbody.v6.ink14live header.top{background:linear-gradient(105deg,var(--bg2) 45%,var(--panel))!important;border-bottom:1px solid var(--line)!important;box-shadow:none!important}\nbody.v6.ink14live .top .who{letter-spacing:.02em}\nbody.v6.ink14live aside.side{background:var(--bg2)!important;border-right:1px solid var(--line)!important;box-shadow:none!important}\nbody.v6.ink14live #v6rooms .sub{border:1px solid transparent!important;border-radius:8px!important;background:transparent!important;color:var(--muted)!important;box-shadow:none!important;min-height:39px}\nbody.v6.ink14live #v6rooms .sub:is(.on,:hover){background:var(--soft)!important;color:var(--ink)!important;border-color:var(--line)!important}\nbody.v6.ink14live #v6rooms .sub.on{box-shadow:inset 3px 0 var(--i14)!important}\nbody.v6.ink14live #v6rooms .sub.on :is(.v6ic,span){color:var(--i14)!important}\nbody.v6.ink14live #v6bar{border-radius:9px 9px 0 0!important;border:1px solid var(--line)!important;background:var(--panel)!important;gap:5px;padding:4px 6px}\nbody.v6.ink14live #v6bar button:not(.v6lay){background:transparent!important;color:var(--muted)!important;box-shadow:none!important;border:0!important;border-radius:5px!important;font-size:14px!important}\nbody.v6.ink14live #v6bar button:is(.on,:hover){background:var(--soft)!important;color:var(--i14)!important}\nbody.v6.ink14live #v6bar .v6room{color:var(--i14)!important;opacity:1!important;border:0!important;background:none!important}\nbody.v6.ink14live :is(#v6sub,.v6news,.ys-check){border-color:var(--line)!important;background:var(--bg2)!important}\nbody.v6.ink14live #main .view :is(.card,.kpi,.sc-anss,.sq-urg,.sq-locker,.lb-hero,.lb-wrap .lb-card,.ch6-pp,.ys-cal,.tz-card,.lab-card,.aw-card,.sc-sum){background-color:var(--panel)!important;color:var(--ink);border:1px solid var(--line)!important;border-radius:10px!important;box-shadow:0 2px 7px #00000009!important}\nbody.v6.ink14live #main .view .card h3{color:var(--ink);font-weight:750;letter-spacing:-.02em}\nbody.v6.ink14live #main .view .card h3:before{background:var(--i14)!important;border-radius:10px!important}\nbody.v6.ink14live #main .view .kpis{gap:10px}\nbody.v6.ink14live #main .view .kpi{background:linear-gradient(115deg,var(--panel) 55%,var(--soft))!important;padding:14px!important}\nbody.v6.ink14live #main .view .kpi strong{font-size:1.35em;color:var(--ink)}\nbody.v6.ink14live #main .view table{font-variant-numeric:tabular-nums;border-color:var(--line)!important}\nbody.v6.ink14live #main .view table th{background:var(--soft)!important;color:var(--muted)!important;font-weight:700;letter-spacing:.02em}\nbody.v6.ink14live #main .view table :is(th,td){border-color:var(--line)!important}\nbody.v6.ink14live #main .view tbody tr:hover{background:var(--soft)!important}\nbody.v6.ink14live :is(.drawer-card,.pp-card,.player-card,.mini-hero,.pp-hero,.drawer .card,.pcard,.profile-card){background-color:var(--panel)!important;border-radius:12px!important;border:1px solid var(--line)!important}\nbody.v6.ink14live #main :is(.sc-head,.sq-nx,.lb-wrap,.ch6-bar,.v6fmt,.v6-lead){border-radius:9px!important}\nbody.v6.ink14live #main :is(.lb-wrap,.sq-now2,.sc-today2,.cols,.kpis){gap:12px}\nbody.v6.ink14live #main .view :is(input[type=\"text\"],select,.search,.seg,.seg button){border-radius:7px!important}\nbody.v6.ink14live #main .view :is(button,.card,.kpi):focus-visible,body.ink14live :is(#ink14,#yc13) button:focus-visible{outline:2px solid var(--i14);outline-offset:2px}\nbody.ink14live #ink14{\n display:flex;position:relative;isolation:isolate;align-items:center;gap:clamp(15px,2.3vw,50px);overflow:hidden;background:linear-gradient(118deg,var(--id14),var(--ih14));color:#fffcf3;\n margin:0 0 13px;border:1px solid #a5b6c735;border-radius:12px;min-height:106px;padding:18px 22px;box-sizing:border-box;box-shadow:0 5px 18px #00000010\n}\n#ink14::after{content:\"\";position:absolute;width:38%;height:310%;right:11%;top:-106%;z-index:-1;opacity:.48;background:repeating-radial-gradient(ellipse closest-side,transparent 0 11px,#ffe5b22b 12px 13px,transparent 14px 20px);transform:rotate(-23deg)}\n#ink14.ir-buy::after,#ink14.ir-play::after{right:14%;transform:rotate(19deg)}\n#ink14 .ih{flex:none;padding-right:clamp(12px,2vw,48px);border-right:1px solid #ffffff36}\n#ink14 .ih strong{display:block;font-size:clamp(23px,1.8vw,36px);line-height:1.35;color:#fff9f0;letter-spacing:-.03em}\n#ink14 small{display:block;color:#dddfe3;font-size:clamp(12px,.87vw,17px);font-weight:550;margin:0 0 .45em}\n#ink14 .ih small{letter-spacing:.105em;color:var(--it14);font-weight:700}\n#ink14 .istat{flex:1;min-width:0;display:flex;gap:clamp(15px,2.45vw,55px);align-items:center}\n#ink14 .istat>div{min-width:0}\n#ink14 .istat b{display:block;font-size:clamp(17px,1.32vw,28px);max-width:17em;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:#fff}\n#ink14 .iform{display:flex;gap:4px;min-height:24px}\n#ink14 .iform span{display:grid;place-content:center;border-radius:5px;width:clamp(21px,1.55vw,31px);font-size:13px;color:#132023;font-weight:800;background:#e6d5b1}\n#ink14 .iform .irW{background:#8bdfc2}#ink14 .iform .irL{background:#fbaba2}\n#ink14 .ictl{display:flex;align-items:center;gap:8px}\n#ink14 button{border:1px solid #ecd8c275;background:var(--ip14);color:white;font-size:clamp(13px,.96vw,18px);padding:.75em 1.05em;white-space:nowrap;font-weight:750;border-radius:7px;cursor:pointer}\n#ink14 .ictl button:first-child,#ink14 .ictl button:hover{background:var(--it14);color:#231c23}\n#ink14 .iless{padding:.36em;background:none;border:none;font-size:12px;color:#d8dae3}\nbody.ink14live #ink14.folded14{min-height:0;padding:7px 16px}\n#ink14.folded14 :is(.ih small,.istat){display:none}\n#ink14.folded14 .ictl{margin-left:auto}\n#ink14.folded14 .ih strong{font-size:16px}\n#ink14.folded14 button{font-size:12px;padding:5px 9px}\nbody.ink14live #yc13{gap:10px;margin:0 0 13px}\nbody.ink14live #yc13 button{border:1px solid var(--line);background:var(--panel);border-radius:9px;padding:.9em 1.2em}\nbody.ink14live #yc13 button:hover{background:var(--soft);border-color:var(--i14)}\nbody.ink14live #yc13 button small{color:var(--muted)}\nbody.ink14live #yc13 button small:after{content:'↗';color:var(--i14);float:right;font-weight:700}\nbody.ink14live #yc13 button b{font-size:1.1em}\nbody.ink14live #y13.yink{--bg:var(--id14);--panel:var(--ip14);--acc:var(--it14);--fg:#fff9ee;--mut:#d6ced4;--line:#ffffff26;--bad:#ffb294}\nbody.ink14live #y13.yink header{background:linear-gradient(110deg,var(--id14),var(--ih14))}\nbody.ink14live #y13.yink .yportrait{background:linear-gradient(110deg,var(--ih14),var(--panel) 92%)}\nbody.ink14live #y13.yink .bio14{background:linear-gradient(120deg,var(--ip14),var(--ih14))}\n@media(max-width:1240px){body.ink14live #ink14{gap:14px;padding:12px}#ink14 .ictl{flex-direction:column;align-items:stretch}#ink14 button{padding:.46em .7em}#ink14 .istat{gap:16px}#ink14.folded14 .ictl{flex-direction:row}}\n@media(max-width:980px){body.ink14live #ink14{flex-wrap:wrap}#ink14 .istat{flex-wrap:wrap}body.ink14live #yc13{grid-template-columns:repeat(auto-fit,minmax(120px,1fr))}}\n\n";document.head.append(st)
 }

 let mast=null,serial='',fold=false;
 const rooms14={
  today:['01','오늘의 구단','감독실','office','시즌 다큐','film','M  /  D'],
  match:['02','매치센터','경기 분석','stats','맞대결','rival','90  +'],
  squad:['03','선수단','선수 이야기','hero','전술 실험실','tactics','XI'],
  buy:['04','이적시장','후보 비교','scout','보강 위치','tactics','IN  /  OUT'],
  rec:['05','기록실','시즌 비교','career','박물관','museum','S  /  R'],
  play:['06','클럽하우스','이번 주 신문','press','감독 자택','house','F  /  C']
 };
 function masthead(d,enabled,skin){
  const view=Y.state.view,target=document.getElementById('view-'+view);
  const room=Y.mods.rooms.currentRoom();
  const show=!!(enabled&&target&&room&&rooms14[room]&&view!=='game'&&Y.state.mode!=='report');
  document.body.classList.toggle('ink14live',show);
  if(!show){mast?.remove();mast=null;serial='';return}
  sheet();
  const [idx,name,one,to,two,also,logo]=rooms14[room],s=d.status||{},q=Array.isArray(d.squad)?d.squad:[],nx=d.next?.[0],date=String(d.gameDate).slice(0,10);
  const key=JSON.stringify([view,room,skin,d.club,d.season,d.career,date,s.points,s.position,d.version,q.length,nx?.opp,nx?.date,d.market?.arrivals?.length,d.market?.departures?.length,d.recent?.[0]?.date,d.recent?.[0]?.res,fold]);
  if(serial===key&&mast?.isConnected)return;
  serial=key;
  if(!mast){mast=document.createElement('section');mast.id='ink14';mast.setAttribute('aria-label','먹빛 구단 브리핑')}
  mast.replaceChildren();mast.className='ir-'+room+(fold?' folded14':'');
  const els=(tag,cls,parent,txt)=>{const el=document.createElement(tag);el.className=cls;parent.append(el);if(txt!=null)el.textContent=txt;return el};
  const h=els('div','ih',mast);els('small','',h,'YAGOBI    /    '+idx+'      '+String(d.season||''));els('strong','',h,name);
  const stats=els('div','istat',mast);
  const metric=(label,value)=>{const item=els('div','',stats);els('small','',item,label);els('b','',item,value??'—')};
  const count=x=>Array.isArray(x)?x.length+'명':'—';
  const games=Array.isArray(d.recent)?d.recent.filter(x=>x&&(!x.club||x.club===d.club)&&(!x.season||x.season===d.season)&&x.date&&String(x.date).slice(0,10)<=date&&!x.friendly&&!Y.isFriendlyComp?.(x.comp)&&!/친선|friendly/i.test(x.comp||'')&&['W','L','D'].includes(x.res)&&Number.isInteger(x.gf)&&Number.isInteger(x.ga)).sort((a,b)=>String(b.date).localeCompare(String(a.date))).slice(0,5):[];
  const nxt=nx?.date&&String(nx.date).slice(0,10)>=date?nx.opp:null;
  if(room==='squad'){
   metric('등록 선수',q.length+'명');metric('부상 표시',q.filter(x=>[true,1,'1','true'].includes(x?.injured)).length+'명');metric('다음 상대',nxt)
  }else if(room==='buy'){
   metric('영입 명단',count(d.market?.arrivals));metric('이적 명단',count(d.market?.departures));metric('스카우트 명단',count(d.scouted))
  }else if(room==='play'){
   metric('구장',d.crowd?.stadium);metric('평균 관중',typeof d.crowd?.average==='number'?d.crowd.average.toLocaleString('ko-KR')+'명':'—');metric('감독',d.manager)
  }else{
   if(room!=='match'){metric('리그 순위',s.position?s.position+'위':'—');metric('승점',s.points)}
   if(room!=='rec')metric('다음 상대',nxt);
   const item=els('div','',stats);els('small','',item,'최근 공식전　→');
   const line=els('div','iform',item);
   if(!games.length)line.textContent='—';
   for(const g of games.reverse()){
    const z=els('span','ir'+g.res,line,({W:'승',D:'무',L:'패'})[g.res]);z.title=g.date+' · '+g.opp+' '+g.gf+'–'+g.ga
   }
  }
  const controls=els('div','ictl',mast);
  for(const [label,tab] of [[one,to],[two,also]]){
   const b=els('button','',controls,label+'  ↗');b.type='button';b.onclick=()=>ui.open(tab)
  }
  const less=els('button','iless',mast,fold?'펼치기':'접기');less.type='button';less.setAttribute('aria-expanded',String(!fold));less.onclick=()=>{fold=!fold;serial='';draw()};
  const before=document.getElementById('yc13')||document.getElementById('yInkBar')||target;
  if(before.parentNode)before.before(mast)
 }


 function sync(d){
  const skin=document.documentElement.dataset.uiskin,ink=['claude-classic','claude-claret'].includes(skin);
  const disabled=skin==='pixel-town'||!d||ui.playing(d)||/[?&](mini|overlay|note|win)=/.test(location.search)||!document.body.classList.contains('v6');
  ui.sync(d,disabled||theme!==skin);theme=skin;
  masthead(d,ink&&!disabled,skin);
  const root=document.getElementById('view-now');
  if(disabled||!ink||Y.state.view!=='now'||!root||Y.state.mode==='report'){
    if(rail){rail.remove();rail=null;last=''}return
  }
  const stamp=JSON.stringify([d.career,d.club,d.gameDate,d.season,d.version,d.status?.position,d.status?.points,d.next?.[0]?.opp,d.squad?.length,skin]);
  if(rail?.isConnected&&stamp===last)return;
  sheet();if(!rail){rail=document.createElement('div');rail.id='yc13'}
  last=stamp;
  const nx=d.next?.[0],q=Array.isArray(d.squad)?d.squad:[];
  rail.replaceChildren();
  for(const [view,label,value] of [['office','감독실',d.club],['hero','선수 기록',q.length+'명'],['tactics','전술·보강',nx?.opp||'다음 경기 미정'],['stats','경기 분석',d.status?.points!=null?'승점 '+d.status.points:'이번 시즌'],['press','주간 신문',String(d.gameDate).slice(0,10)]]){
   const b=document.createElement('button'),s=document.createElement('small'),t=document.createElement('b');
   b.type='button';s.textContent=label;t.textContent=value;b.append(s,t);b.onclick=()=>ui.open(view);rail.append(b)
  }
  const before=document.getElementById('yInkBar')||root;before.before(rail)
 }
 function safe(d){try{sync(d)}catch(_){ui.close();rail?.remove();rail=null;mast?.remove();mast=null;document.body.classList.remove('ink14live')}}
 room.tick=function(d){if(old)old.call(this,d);safe(d)};
 const draw=()=>safe(Y.state.data);
 window.addEventListener('yagobi:view',draw);window.addEventListener('yagobi:uiskin',draw);
 document.addEventListener('keydown',e=>{
  if(e.defaultPrevented||!e.altKey||!e.shiftKey||e.code!=='KeyY'||e.repeat||document.querySelector('dialog[open]')||ui.playing(Y.state.data)||/[?&](mini|overlay|note|win)=/.test(location.search))return;
  if(document.documentElement.dataset.uiskin==='pixel-town')return;
  e.preventDefault();sheet();ui.open('office')
 });
 Y.mods.club13={draw};draw()
})();

})();
