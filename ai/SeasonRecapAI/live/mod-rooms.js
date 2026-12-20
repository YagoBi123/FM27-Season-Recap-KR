/* 야고비 6 방 메뉴 · 기존 화면/탭을 재사용. 1~6 방, [ ] 탭. */
(function(){
'use strict';
var Y=window.YG;if(!Y || window.__yRooms)return;window.__yRooms=true;
var S=Y.state;
  // [탭 키(navGo), 이름, (선택) 이 탭이 켜진 상태인지 판별]
  var ROOMS=[
{k:'today',n: '홈', key: '1', tabs: [['now', '오늘']] },
    { k: 'match', n: '매치센터', key: '2', tabs: [['game', '경기 중'], ['matches', '일정 · 리포트'], ['comps', '참가 대회']] },   // comp-hub-v1
    // 묶음 탭의 4번째 칸은 #v6sub 목록. 이전 desk 링크는 navGo에서 변환.
    { k: 'squad', n: '선수단', key: '3', tabs: [['squad@now', '한눈에'], ['squad@list', '선수', 0, [['squad@list', '📋 목록'], ['squad@xi', '⭐ 베스트 11 · TOP 3'], ['squad@mins', '⏱️ 출전 시간'], ['squad@grow', '📈 성장 기록']]], ['tactic', '전술'], ['desk@check', '스쿼드 플랜', 0, [['desk@check', '🩺 뎁스 · 나이'], ['desk@alert', '📝 계약'], ['desk@value', '💷 주급 · 팔 선수']]], ['training', '훈련'], ['youth', '아카데미']] },
    { k: 'buy', n: '이적시장', key: '4', tabs: [['scout', '스카우팅'], ['market', '시장 현황'], ['nsp', '보강 계획'], ['desk@ledger', '이적 장부', 0, [['desk@ledger', '📒 장부 · 성적표'], ['xfer', '📔 영입 센터']]]] },
    // Keep all legacy destinations in the group map, including the original recap key.
    { k: 'rec', n: '기록실', key: '5', tabs: [
      ['lobby', '홈'],
      ['@report', '시즌 결산', 0, [['@report', '결산 책'], ['recap', '공유 보기']]],
      ['stats', '선수'],
      ['records', '팀과 대회', 0, [['records', '팀 기록'], ['predict', '시즌 전망'], ['rival', '라이벌'], ['lab', '데이터 랩']]],
      ['trophy', '커리어', 0, [['trophy', '트로피 · 레전드'], ['diary', '다이어리'], ['mcard', '감독 카드']]]
    ] },
    { k: 'play', n: '클럽하우스', key: '6', low: 1, tabs: [['story', '신문', 0, [['story', '📰 오늘 신문'], ['stand', '🗞️ 가판대']]], ['club', '미디어', 0, [['club', '🎙️ 기자회견'], ['fans', '📣 팬 광장'], ['club@shirts', '🔢 등번호 계보']]], ['cards', '카드', 0, [['cards', '🎴 카드 앨범'], ['deck', '🃏 시즌 덱']]], ['ach', '업적', 0, [['ach', '🎯 업적'], ['bingo', '▦ 시즌 빙고']]], ['shop', '상점']] }
  ];
  function mem(t) { return t[3] || [t]; }
  function flat(r) { return r.tabs.flatMap(mem); }
  function grp(r, key) { return r ? r.tabs.find(t => mem(t).some(m => m[0] === key)) : null; }
  function gShow(t, key) { return mem(t).some(m => has(m[0]) && (!hidden(m[0]) || m[0] === key)); }
  function gGo(t) {
    if (t[0] === 'trophy' && has('trophy') && !hidden('trophy')) return 'trophy@year';
    const ms = mem(t).filter(m => has(m[0]) && !hidden(m[0])), last = LAST['g:' + t[0]];
    return last && ms.some(m => m[0] === last) ? last : (ms[0] || t)[0];
  }
  var IC = {
    today: '<rect x="3.5" y="5" width="17" height="15" rx="2.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4"/><circle cx="12" cy="14.5" r="2.2" fill="currentColor" stroke="none"/>',
    match: '<rect x="2.5" y="5" width="19" height="14" rx="2"/><path d="M12 5v14"/><circle cx="12" cy="12" r="2.8"/><path d="M2.5 9.5h2.5v5H2.5M21.5 9.5H19v5h2.5"/>',
    squad: '<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19.5c.6-3.4 3-5.3 6-5.3s5.4 1.9 6 5.3"/><circle cx="17" cy="9.5" r="2.4"/><path d="M16.2 14.3c2.6-.2 4.4 1.5 4.9 4.4"/>',
    buy: '<circle cx="10.5" cy="10.5" r="6"/><path d="M15 15l5.5 5.5M10.5 7.8v5.4M7.8 10.5h5.4"/>',
    career: '<path d="M6 4h12v5a6 6 0 0 1-12 0V4Zm0 2H3q0 6 4 6m11-6h3q0 6-4 6m-5 3v5m-5 0h10"/>',
    rec: '<path d="M4 20V10M10 20V5M16 20v-7M22 20H2"/><path d="M4 7.5l6-3.5 6 6 5-4" stroke-dasharray="0"/>',
    play: '<path d="M12 3.5l2.2 4.8 5.2.5-3.9 3.5 1.1 5.1L12 14.8l-4.6 2.6 1.1-5.1-3.9-3.5 5.2-.5z"/><path d="M19 3v3M17.5 4.5h3"/>'
  };
  function icon(k) { return '<svg class="v6ic" viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (IC[k] || '') + '</svg>'; }
  // 경기 중 접기 설정은 경기 종료 시 해제.
  var LF = { k: '', v: null };
  function liveKey() { try { var m = S.data && S.data.liveMatch && S.data.liveMatch.match; return m && m.live && !m.done ? (m.home || '') + '|' + (m.away || '') + '|' + (m.date || '') : ''; } catch (e) { return ''; } }
  function saved() { try { return localStorage.getItem('yagobi.v6.side') === 'mini'; } catch (e) { return false; } }
  function folded() { var k = liveKey(); if (!k) return saved(); if (LF.k !== k) { LF.k = k; LF.v = null; } return LF.v == null ? true : LF.v; }
  function setFold(v) { var k = liveKey(); if (k) { LF.k = k; LF.v = v; } else { try { localStorage.setItem('yagobi.v6.side', v ? 'mini' : ''); } catch (e) { } } }
  // 방 안내는 첫 화면에 한 번만. ?로 연 상태도 탭을 떠나면 끝난다.
  var HOW = {
    today: ['오늘 할 일과 다음 경기를 한눈에', '순위 경쟁 · 내 자리 온도계 · 시즌 흐름', '구단 기사와 최근 경기 결과'],
    match: ['경기 전: 상대 분석 · 예상 승률', '경기 중: 스코어 · 흐름 · 비서 조언 (FM 위 오버레이도)', '일정 · 리포트: 일정표 · 달력 · 지난 경기 리포트', '참가 대회: 리그 순위 · 컵 진행 · 대회별 잘한 선수'],
    squad: ['한눈에: 오늘 먼저 챙길 선수 · 부상 · 라커룸', '선수: 목록 · 베스트 11 · 출전 시간', '전술 · 스쿼드 플랜(뎁스 · 계약 · 주급) · 훈련 · 아카데미'],
    buy: ['스카우팅에서 후보 찾기 · 비교, 시장 현황에서 나온 선수와 제의 보기', '보강 계획에서 남고 떠나는 선수와 보강할 자리 확인', '이적 장부에서 거래 기록과 성적표 보기 · 영입 센터에서 후보 비교'],
    rec: ['홈에서 지난 시즌과 보던 기록 이어 읽기', '시즌 결산과 공유 보기', '선수 기록과 베스트 XI', '팀과 대회에서 전망 · 라이벌 · 데이터 랩 보기', '커리어에서 트로피 · 연대기 · 다이어리 보기'],
    play: ['신문 · 미디어(기자회견 · 팬 광장): 경기 뒤 이야기', '카드 앨범 채우기 · 목표와 업적 (Y코인은 업적 · 시즌 보상으로 조용히)', '상점에서 꾸미기']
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
  function hidden(key) { var b = key!=='@report' && old(String(key).split('@')[0]); return !!(b && b.classList.contains('mn-hide')); }
  function label(t) {
    const base={'squad@list':'squad','desk@check':'desk'}[t[0]] || t[0];
    if (base.indexOf('@') > 0) return t[1];
    var b = old(base), sp = b && b.querySelector('span'), on0 = b && b.getAttribute('data-oname'); return sp && on0 && sp.textContent.trim() && sp.textContent.trim() !== on0 ? sp.textContent.trim() : t[1]; }
  // Screen ids from before the room split. Keep the stored list intact for rollback.
  function pinKey(k) {
    const a = Y.mods.yg5?.alias(k) || (typeof k==='string' ? k : '');
    if (a==='@report') return a;
    const target = {squad:'squad@list',desk:'desk@check','desk@room':'squad@now','desk@mins':'squad@mins',
      'desk@loan':'desk@ledger',yach:'ach',pledge:'ach',track:'ach'};
    if (Object.hasOwn(target,a)) return target[a];
    return /^[a-z][a-z0-9_-]*(@[a-z0-9_-]+)?$/.test(a) && has(a) ? a : '';
  }
  function pinTitle(k) {
    const fixed={'trophy@wall':'업적 벽', 'trophy@year':'지난 시즌 기록','trophy@stat2':'통산 순위·시즌 비교'};
    if(Object.hasOwn(fixed,k))return fixed[k];
    const base=k.split('@')[0], t=ROOMS.flatMap(flat).find(m=>m[0]===base);
    return t?label(t):old(base)?.querySelector('span')?.textContent||'고정 화면';
  }
  function replaceRail(node,html) {
    const current=document.activeElement;
    const attr=node.contains(current) && current.getAttributeNames().find(a=>a.startsWith('data-y5'));
    node.innerHTML=node._html=html;
    if(!attr)return;
    const button=selector=>node.querySelector(selector+':not(:disabled)');
    const same=button('['+attr+'="'+CSS.escape(current.getAttribute(attr))+'"]');
    const target=attr==='data-y5more' && node.querySelector('.y5-util')
      ? node.querySelector('.y5-util button:not(:disabled)') : same || button('[data-y5more]') || button('[aria-current]');
    target?.focus({preventScroll:true});
  }
  function pinsHtml() {
    var p = []; try { p = JSON.parse(localStorage.getItem('yagobi.pins') || '[]') || []; } catch (e) { }
    if(!Array.isArray(p))return '';
    var h = [...new Set(p.map(pinKey))].filter(v=>v && has(v) && !hidden(v)).map(v=>{
      const t=ROOMS.flatMap(flat).find(m=>m[0]===v);
      return '<button type="button" class="v6pin" data-v6tab="'+esc(v)+'">'+esc(t?label(t):pinTitle(v))+'</button>';
    }).join('');
    return h ? '<p class="v6pins-h">★ 고정</p>' + h : '';
  }
  // Pair the book and sharing tab only in a room that has both.
  function strip(a) {
    return a.includes('@report') && a.includes('recap')
      ? a.flatMap(k=>k==='recap'?[]:k==='@report'?[k,'recap']:k) : a;
  }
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
      'body.v6 #footDelW{display:none}' +
      '#v6del{display:none}body.v6 #v6del{display:flex;align-items:center;justify-content:center;gap:8px;width:calc(100% - 4px);margin:8px 2px 4px;padding:9px 12px;border-radius:9px;border:1px solid rgba(var(--uic1_12_2r, 220, 60, 50), .75);background:rgba(var(--uic1_12_2r, 220, 60, 50), .10);color:var(--uic1_14_2, #ff6b5e);font-size:13px;font-weight:750;cursor:pointer}body.v6 #v6del:hover{background:rgba(var(--uic1_12_2r, 220, 60, 50), .2)}html[data-theme="light"] body.v6 #v6del{color:var(--uic1_11_2, #c0281c);background:rgba(var(--uic1_12_2r, 220, 60, 50), .07);border-color:var(--uic1_11_2, #d0392d)}',
      'body.v6.v6mini #v6del{width:44px;height:36px;padding:0;margin:8px auto 4px}body.v6.v6mini #v6del b{display:none}@media (max-width:1150px){body.v6 #v6del{width:44px;height:36px;padding:0;margin:8px auto 4px}body.v6 #v6del b{display:none}}',
      /* 사이드바 168px, 도구는 아래 고정 */
      'body.v6:not(.v6mini){--sidew:168px}body.v6 aside.side{display:flex;flex-direction:column}body.v6:not(.v6mini) aside.side{padding:14px 8px 10px}body.v6 aside.side>.side-tools{margin-top:auto;padding-top:10px;border-top:1px solid var(--line);grid-template-columns:1fr!important;gap:4px}body.v6 aside.side>#v6rooms{flex:none}body.v6 #v6rooms .v6sp{flex:none!important;min-height:0;height:12px}@media (min-width:1151px){body.v6:not(.v6mini) aside.side .side-tools .soundbtn{grid-column:auto;font-size:12px;padding:6px 8px;justify-content:flex-start;text-align:left}}' +
      '@media (min-width:1151px){body.v6:not(.v6mini) #v6del{width:100%;margin:6px 0 0;padding:6px 8px;justify-content:flex-start}}body.v6 #v6del{border-color:transparent;background:none;font-size:12px;font-weight:650}body.v6 #v6del:hover{background:rgba(var(--uic1_12_2r, 220, 60, 50), .12);border-color:rgba(var(--uic1_12_2r, 220, 60, 50), .5)}html[data-theme="light"] body.v6 #v6del{background:none;border-color:transparent}' +
      'body.v6:not(.v6mini) #v6rooms .sub{gap:9px;padding:9px 10px;font-size:14px}body.v6:not(.v6mini) #v6rooms .sub small{font-size:11px}body.v6:not(.v6mini) #v6rooms .sub span{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;letter-spacing:-.2px}body.v6 aside.side .side-tools #notiBtn{border-color:var(--line)}',
      '#v6rooms .v6fold{display:flex;align-items:center;gap:8px;margin-top:6px;padding:7px 12px;border:0;background:none;color:var(--muted);font-size:12px;font-weight:650;border-radius:8px;cursor:pointer}#v6rooms .v6fold:hover{color:var(--ink);background:var(--soft,rgba(255,255,255,.05))}',
      'body.v6.v6mini{--sidew:74px}body.v6.v6mini aside.side{padding:12px 8px}body.v6.v6mini aside.side .mode{justify-content:center;padding:12px 6px}body.v6.v6mini aside.side .mode span,body.v6.v6mini .side-tip,body.v6.v6mini #v6pins{display:none}',
      'body.v6.v6mini #rsubs .sub-group,body.v6.v6mini #rsubs .sub>span,body.v6.v6mini #rsubs .sub>kbd{display:none}body.v6.v6mini #rsubs .sub{justify-content:center;padding:10px 6px}' +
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
      '#v6bar .bc-room.rec-name{display:inline-flex;align-items:center;gap:6px;padding-right:12px;font-size:13px;font-weight:700;color:var(--muted)}',
      '#v6bar button:hover{color:var(--ink)}',
      '#v6bar button.on{color:var(--ink);border-bottom-color:var(--acc)}',
      '#v6bar .v6room{padding:9px 14px 9px 2px;font-size:13px;font-weight:800;color:var(--ink);opacity:.55;flex:none}',
      '#v6rooms .sub .v6n{min-width:16px;height:16px;padding:0 4px;border-radius:8px;background:var(--acc);color:var(--on-acc,#fff);font-size:10.5px;font-weight:800;line-height:16px;text-align:center;font-style:normal}',
      'body.v6:not(.v6mini) #v6rooms .sub{position:relative}body.v6:not(.v6mini) #v6rooms .sub .v6n{position:absolute;left:21px;top:2px;min-width:15px;height:15px;line-height:15px;font-size:10px;padding:0 3px}#v6rooms .sub .v6n + small{display:none}',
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
      '#v6morep>#verPill,#v6morep>#soundBtn,#v6morep>#refresh{display:inline-flex!important;align-items:center;gap:6px}',
      'body.v6.sbslim #view-game .mtc-sb{display:none!important}',
      '#sbSlim{margin:0 0 4px}',
      '.sbs-bigt{display:block;margin:0 0 10px auto;padding:2px 6px;border:0;background:transparent;color:var(--muted);font:inherit;font-size:11.5px;font-weight:700;cursor:pointer}',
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
    // 삭제는 기존 도구 메뉴의 확인 절차를 사용한다.
    if (side && !$('v6del')) { var dl = document.createElement('button'); dl.type = 'button'; dl.id = 'v6del'; dl.title = '야고비 삭제 (지우기 전에 한 번 더 물어봐요 · FM 세이브는 그대로)'; dl.innerHTML = '<span aria-hidden="true">🗑</span><b>야고비 삭제</b>'; dl.onclick = function () { var b = $('delBtn'); if (b) b.click(); }; var st = side.querySelector('.side-tools'); if (st && st.nextSibling) side.insertBefore(dl, st.nextSibling); else side.appendChild(dl); }
    if (side && !$('v6edge')) { var eg = document.createElement('button'); eg.type = 'button'; eg.id = 'v6edge'; eg.setAttribute('data-v6fold', '1'); eg.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 6.5L9 12l5.5 5.5"/></svg>'; side.appendChild(eg); }
    if (!$('v6bar')) {
      var ct = document.querySelector('.content'), first = ct && ct.querySelector('.view');
      if (first) { var bar = document.createElement('div'); bar.id = 'v6bar'; bar.className = 'bc-rail'; first.parentNode.insertBefore(bar, first); }
    }
  }
  // 선택한 Gemini 스킨만 그린다.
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
  // 같은 버튼을 옮겨 기존 클릭, 숫자 키, 리캡과 예전 결산을 유지한다.
  var smallReview = matchMedia('(width < 1400px), (height < 800px)'), topReview = false, lastPage;
  function reviewTabs() {
    if (!topReview && S.mode !== 'report') return;
    var top = S.mode === 'report' && on() && (document.body.classList.contains('yg5') || (smallReview.matches && !$('ptReport')));
    var nav = $('rsubs'), target = top ? $('main') : document.querySelector('aside.side');
    if (!nav || !target) return;
    if (top !== topReview) {
      target.insertBefore(nav, target.querySelector(top ? '.view' : '.side-tip'));
      topReview = top;
      lastPage = null;
    }
    if (top && lastPage !== (S.rvPage || 'home')) {
      var b = nav.querySelector('.on');
      if(b){lastPage=b.dataset.rv;requestAnimationFrame(()=>b.scrollIntoView({block:'nearest',inline:'nearest',container:'nearest'}))}
    }
  }
  smallReview.addEventListener('change', reviewTabs);
  function narrowNow(){return innerWidth/(parseFloat(document.body.style.zoom)||1)<=1150}
  var NARROW = null;
  window.addEventListener('resize', function () { var n = narrowNow(); if (n !== NARROW) { NARROW = n; if (on()) draw(); } });
  function leadCard(){
    try{
      let v=document.querySelector('.view.on');
      if(!v||v.matches('body.y5-match-short :is(#view-game,#view-matches),.yd-under'))return;
      let cur=v.querySelector('.card.v6-lead');if(cur?.offsetParent)return;
      let cs=v.querySelectorAll('.card'),pick;
      for(let i=0;cs[i]&&i<12;i++)if(cs[i].querySelector('h3')&&cs[i].offsetParent){pick=cs[i];break}
      if(cur!=pick)cur?.classList.remove('v6-lead');
      pick?.classList.add('v6-lead');
    } catch (e) { }
  }
  // Tint only the logo glow and active room indicator.
  var CT = { k: null };
  function artWanted(){try{return localStorage.getItem('yagobi.art') !== 'off'; } catch (e) { return true; } }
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
  // ink14 stays opt-in.
  const INK14_DEFAULT=false;
  const ink14On=()=>{try{const v=localStorage.getItem('yagobi.ink14');return v==null?INK14_DEFAULT:v==='1'}catch(e){return INK14_DEFAULT}};
  const ink13=()=>ink14On()&&/^claude-(classic|claret)$/.test(document.documentElement.dataset.uiskin);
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
    if (window.YgTown) window.YgTown.draw();
    window.__v6no2d = on();
    if (!on()) { if (Y.mods.yg5) Y.mods.yg5.suspend(); reviewTabs(); sync13(S.data); try { geminiSkin(); } catch (e) { } document.body.classList.remove('v6', 'yl', 'v6mini'); sheet('v6-base', false); sheet('v6-read', false); sheet('v6-lite', false); sheet('v6-polish', false); sheet('v6-dense', false); sheet('v6-bcast', false); clubTint(false); tg(); return; }
    build(); reviewTabs(); if (!document.body.classList.contains('v6')) document.body.classList.add('v6'); tg();
    sync13(S.data);
    var fo = folded() || narrowNow(); if (document.body.classList.contains('v6mini') !== fo) document.body.classList.toggle('v6mini', fo);
    var eg2 = $('v6edge'), edgeLabel = fo ? '메뉴 펼치기' : '메뉴 접기';
    if (eg2 && eg2.title !== edgeLabel) eg2.title = edgeLabel;
    var fb = document.querySelector('#v6rooms .v6fold'), foldLabel = fo ? '메뉴 펼치기' : '메뉴 접기 (아이콘만, 본문이 넓어져요)', expanded = fo ? 'false' : 'true';
    if (fb && fb.title !== foldLabel) fb.title = foldLabel;
    if (fb && fb.getAttribute('aria-expanded') !== expanded) fb.setAttribute('aria-expanded', expanded);
    var lay = layout(); document.body.classList.toggle('yl', lay === 'lite'); sheet('v6-base', true); sheet('v6-read', true); sheet('v6-lite', lay === 'lite'); sheet('v6-polish', true); sheet('v6-dense', true); clubTint(true);requestAnimationFrame(leadCard);
    var key = curKey(), r = roomOf(key), live = false;
    sheet('v6-bcast', !!r);
    try { var lm = S.data && S.data.liveMatch && S.data.liveMatch.match; live = !!(lm && lm.live && !lm.done && !/^\s*full\s*-?\s*time\s*$/i.test(String(lm.period || ''))); } catch (e) { }   // pso-ft-v1: FM's FullTime ends the LIVE chip too
    [].forEach.call(document.querySelectorAll('#v6rooms .sub'), function (b) {
      var k = b.getAttribute('data-v6room'); b.classList.toggle('on', !!r && r.k === k); if (k === 'match') { b.classList.toggle('live', live && !(r && r.k === 'match')); b.classList.toggle('lv', live); }   // side-6-v1: LIVE chip replaces the old LIVE button
      if (k === 'play') b.classList.toggle('dim', live);
      var c = count(k), n = b.querySelector('.v6n');
      if (c.n || c.w) { if (!n) { n = document.createElement('i'); n.className = 'v6n'; b.insertBefore(n, b.querySelector('small')); } var badge = String(c.w || (c.n > 99 ? '99+' : c.n)); if (n.textContent !== badge) n.textContent = badge; n.classList.toggle('w', !!c.w); if (n.title !== c.t) n.title = c.t; }
      else if (n) n.remove();
    });
    news(live); slim(); fmt(); nfold();
    var pb = $('v6pins'), ph = pinsHtml(); if (pb && pb._h !== ph) { pb.innerHTML = ph; pb._h = ph; }
    var bar = $('v6bar'); if (!bar) return;
    try { geminiSkin(r, key, live); } catch (e) { }
    try { if (Y.art) Y.art.room(key, r && r.k); else if (Y.loadMod && artWanted() && !Y.artWant) { Y.artWant = function () { var k2 = curKey(), r2 = roomOf(k2); Y.art.room(k2, r2 && r2.k); }; setTimeout(function () { Y.loadMod('art'); setTimeout(function () { if (!Y.art) Y.artWant = null; }, 8000); }, 400); } } catch (e) { }
    if (!retry7 && !S.data?.archive && !document.body.classList.contains('yg5') && preview()) connect5();
    else if (Y.mods.yg5) Y.mods.yg5.sync();
    if (!r) { howKey = ''; bar.style.display = 'none'; if ($('v6how')) $('v6how').style.display = 'none'; if ($('v6sub')) $('v6sub').style.display = 'none'; return; }
    bar.style.display = '';
    var g = grp(r, key);
    if (r && key !== '@report') { LAST[r.k] = key; if (g && g[3]) LAST['g:' + g[0]] = key; try { localStorage.setItem('yagobi.v6.last', JSON.stringify(LAST)); } catch (e) { } }
    var tabs = r.tabs.filter(function (t) { return gShow(t, key); });
    var html = '<span class="bc-room' + (r.k === 'rec' ? ' rec-name' : '') + '"><b aria-hidden="true">0' + r.key + '</b>' + esc(r.n) + '</span>' + tabs.map(function (t) {
      if (r.k === 'rec') {
        var dest = t[0] === '@report' ? '@report' : gGo(t);
        return '<button type="button" data-v6tab="' + esc(dest) + '" aria-pressed="' + (t === g) + '" class="' + (t[0] === '@report' ? 'v6rep ' : '') + (t === g ? 'on' : '') + '">' + esc(t[1]) + '</button>';
      }
      if (t[3]) return '<button type="button" data-v6tab="' + gGo(t) + '" class="' + (t === g ? 'on' : '') + '">' + esc(t[1]) + '</button>';
      return '<button type="button" data-v6tab="' + t[0] + '" class="' + (t[0] === key ? 'on' : '') + '">' + esc(t[0] === 'game' && !live && !(old('game') && label(t) !== t[1]) ? '다음 경기' : label(t)) + '</button>';
    }).join('');
    if (key === 'game' && live && Y.ovck) html += '<button type="button" class="v6ovck" data-ovck="1" title="전체 22개를 보거나 켜고 꺼요">👁 빠른 표시 6개 <span class="v6ovn">' + Y.ovck.count() + '/' + Y.ovck.rows.length + '</span><i>▾</i></button>';
    if (key === 'game' && live && Y.mcLay) { var ml = Y.mcLay(); html += '<select class="v6lay" data-mclay title="매치센터 배치 바꾸기 · 넓은 화면(가로 1900px 이상) · 좁으면 기본으로 보여요">' + [['', '배치: 기본'], ['grid', '배치: 3+3']]   /* lay-two-v1 (jacob 12-11 '바꿔도 딱히 달라지는게없음'): 큰 피치 only grew the pitch a little, so it went; a saved 'pitch' reads as 기본 */.map(function (o) { return '<option value="' + o[0] + '"' + (ml === o[0] ? ' selected' : '') + '>' + o[1] + (o[0] && ml === o[0] && window.innerWidth < 1900 ? ' (좁아서 기본)' : '') + '</option>'; }).join('') + '</select>'; }
    else if (key === 'game' && !live && Y.preLay) { var pl = Y.preLay(); html += '<select class="v6lay pl" data-prelay title="다음 경기 화면 배치 바꾸기">' + [['', '배치: 신문 1면'], ['classic', '배치: 기본 (예전)'], ['hub', '배치: 프리뷰 허브'], ['prog', '배치: 매치데이 프로그램'], ['board', '배치: 작전 보드']].map(function (o) { return '<option value="' + o[0] + '"' + (pl === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'
      + (pl === '' ? (function () { var lk = 'skin'; try { lk = localStorage.getItem('yagobi.v6.nplook') || 'skin'; } catch (e) { } return '<select class="v6lay pl" data-nplook title="다음 경기 화면 색 바꾸기">' + [['skin', '색: 먹빛 (스킨)'], ['opta', '색: 옵타'], ['paper', '색: 신문']].map(function (o) { return '<option value="' + o[0] + '"' + (lk === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'; })() : ''); }
    if (key === 'matches' && Y.schLay) { var sl = Y.schLay(); html += '<select class="v6lay pl" data-schlay title="일정 · 리포트 배치 바꾸기">' + [['', '배치: 기본'], ['race', '배치: 시즌 레이스']].map(function (o) { return '<option value="' + o[0] + '"' + (sl === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select>'; }
    if(r.k==='play'&&inkOK(S.data))html+='<button type="button" data-club13>구단 본부</button>';
    var welc = false;
    try { welc = r.k === 'today' && localStorage.getItem('yagobi.welcome') === 'show'; } catch (e) {}
    var hk = key === '@report' ? key + (S.rvPage || 'home') : key;
    if (howKey !== hk || welc) {
      howKey = welc ? '' : hk;
      howOpen = !!(HOW[r.k] && !welc && HOWF[r.k] === undefined);
      if (howOpen) {
        HOWF[r.k] = 'auto';
        try { localStorage.setItem('yagobi.v6.how', JSON.stringify(HOWF)); } catch (e) {}
      }
    }
    if (HOW[r.k]) html += '<button type="button" class="v6q' + (howOpen ? ' on' : '') + '" data-v6how="' + r.k + '" aria-controls="v6how" aria-expanded="' + howOpen + '" aria-label="방 안내" title="이 방에서 할 수 있는 것">?</button>';
    if (bar._h !== html) { bar.innerHTML = html; bar._h = html; }
    var sb = $('v6sub'), sh = g && g[3] ? g[3].filter(function (m) { return has(m[0]) && (!hidden(m[0]) || m[0] === key); }).map(function (m) { return '<button type="button" data-v6tab="' + m[0] + '" class="' + (m[0] === key ? 'on' : '') + '">' + esc(String(label(m)).replace(/^[^\s가-힣A-Za-z0-9]+\s*/, '')) + '</button>'; }).join('') : '';
    if (key === '@report') sh = '';
    if (key === 'lobby') {
      sh = '<button type="button" class="on" data-v6tab="lobby">이어서 읽기</button>'
        + '<button type="button" data-v6tab="trophy@year">구단 연감</button>'
        + '<button type="button" data-v6tab="trophy@room">트로피와 레전드</button>'
        + '<button type="button" data-v6tab="diary">다이어리</button>'
        + '<button type="button" data-v6tab="mcard">감독 카드</button>';
    } else if (key === 'stats') {
      sh = '<button type="button" class="on" data-v6tab="stats">선수 기록</button>'
        + '<button type="button" data-v6tab="squad@xi">베스트 XI · 부문별 순위</button>'
        + '<button type="button" data-v6tab="squad@mins">출전 시간</button>'
        + '<button type="button" data-v6tab="youth">유스</button>';
    } else if (g && g[0] === 'records' && has('matches')) sh += '<button type="button" data-v6tab="matches">경기 보관함</button>';
    // 트로피룸 자체 탭도 같은 칩 줄에 표시.
    if (sh && g && g[0] === 'trophy' && has('trophy')) {
      var tt = S.trTab, tOn = function (k) { return key === 'trophy' && (k === 'room' ? !/^(year|chron|legend|wall|book|kits|stat2)$/.test(tt || '') : tt === k); };
      sh = [['year', '커리어 연감'], ['room', '트로피룸'], ['chron', '감독 연대기'], ['book', '커리어 북'], ['legend', '레전드관'], ['stat2', '통산 · 비교'], ['kits', '유니폼 · 매치볼']].map(function (x) { return '<button type="button" data-v6tab="trophy" data-trtab="' + x[0] + '" class="' + (tOn(x[0]) ? 'on' : '') + '">' + x[1] + '</button>'; }).join('')
        + '<i class="v6sub-sep"></i>' + g[3].filter(function (m) { return m[0] !== 'trophy' && has(m[0]) && (!hidden(m[0]) || m[0] === key); }).map(function (m) { return '<button type="button" data-v6tab="' + m[0] + '" class="' + (m[0] === key ? 'on' : '') + '">' + esc(String(label(m)).replace(/^[^\s가-힣A-Za-z0-9]+\s*/, '')) + '</button>'; }).join('');
    }
    if (!sb) { sb = document.createElement('div'); sb.id = 'v6sub'; sb.setAttribute('role', 'tablist'); bar.parentNode.insertBefore(sb, bar.nextSibling); }
    if (sb._h !== sh) { sb.innerHTML = sh; sb._h = sh; } sb.style.display = sh ? '' : 'none';
    var nav7=howOpen && document.body.classList.contains('yg5') && Y.mods.yg5;
    var area=nav7 && nav7.roomFor(key), heading=esc(area?nav7.rooms[area]:r.n)+'에서 할 수 있는 것</b>';
    var tips=area && area!=='today'?nav7.order[area].filter(k=>!hidden(k)).map(k=>nav7.title(k,live)):HOW[r.k];
    var qs=area!=='season' && HOWQ[r.k];
    var hw=$('v6how'), hh=howOpen?'<b>'+heading+tips.map((x,i)=>'<span><i>'+(i+1)+'</i>'+esc(x)+'</span>').join('')+
      (qs?'<span class="v6how-q"><em>자주 묻는 것</em>'+qs.map(q=>'<button type="button" data-faq="'+q[0]+'">'+esc(q[1])+'</button>').join('')+'</span>':'')+
      '<button type="button" data-v6how="'+r.k+'">접기</button>':'';
    // 홈 체크리스트는 안내를 접어도 유지.
    try {
      var HL = r.k === 'today' && key === 'now' && !welc ? Y.homeLine : null;
      if (HL) {
        var st = '<span class="v6st lv-' + esc(HL.lv || 'none') + (HL.who ? ' v6st-who" data-bfwho="' + esc(HL.ic) + '" role="button" tabindex="0" title="눌러서 누구인지 보기' : '') + '"><b>' + esc(HL.ic) + ' ' + esc(HL.t) + '</b>' + (HL.u ? ' · ' + esc(HL.u) : '') + (HL.fm ? ' · <em>' + esc(HL.fm) + '</em>' : '') + (HL.go ? ' <button type="button" class="v6st-go" data-v6tab="' + esc(HL.go) + '">' + esc(HL.gn) + ' ›</button>' : '') + '</span>';
        if (on() && document.getElementById('v6alerts')) { if (NF.hl !== st) { NF.hl = st; nfold(); } }
        else hh = hh ? hh.replace('<b>'+heading,st+'<b class="v6st-sep">'+heading) : st;
      } else if (NF.hl) { NF.hl = ''; nfold(); }
    } catch (e) { }
    if (!hw) { hw = document.createElement('div'); hw.id = 'v6how'; }
    if (hw.parentNode !== bar.parentNode || hw.previousSibling !== bar) bar.parentNode.insertBefore(hw, bar.nextSibling);
    if (hw._h !== hh) { hw.innerHTML = hh; hw._h = hh; }
    if (hw.style.display !== (hh ? '' : 'none')) hw.style.display = hh ? '' : 'none';
  }
  function count(k) {
    var R = ROOMS.filter(function (x) { return x.k === k; })[0], o = { n: 0, w: 0, t: '' }; if (!R) return o;
    flat(R).forEach(function (t) {
      var v = t[0].split('@')[0], d = document.querySelector('#subs .sub[data-view="' + v + '"] .nv-new'); if (!d || t[0].indexOf('@') > 0) return;
      var x = parseInt(d.textContent, 10) || 1, w = /f0b23c/i.test(d.getAttribute('style') || '') || /rgb\(240, 178, 60\)/.test(d.style.background || '');
      if (w) o.w += x; else o.n += x; o.t += (o.t ? ' · ' : '') + t[1] + ' ' + x;
    });
    return o;
  }
  // Fold notices in place except for the first-run welcome.
  var NF = { mo: null, t: 0 };
  function nfold() {
    var v = $('view-now'), bar = $('v6alerts');
    if (!on()) { bar?.remove(); return; }
    var list = [];
    if (v && S.view === 'now') {
      var stop = v.querySelector(':scope > :is(.ib-top,.card.hh,.gx7-today,.card.today,.card.livematch,.cols,.card.brief,.gpt-home,.g61)');   // gfx61-home-v1: the 6.1 summary box is the first card, not a notice   // gpt-today-v1: GPT 홈 배치 묶음은 알림 접기에 안 들어가요
      for (var e = v.firstElementChild; e && e !== stop; e = e.nextElementSibling) if (!e.matches('style,script,#ys-check,[data-nav="nsp@plan"],.ycfront,.locker-home,.mp-cover,.yb-welcome,.pm-home,.cap-box') && !e.querySelector(':scope > .yb-welcome') && !e.hidden && (e.textContent || '').trim()) list.push(e);
      [].forEach.call(v.querySelectorAll(':scope > .nf'), function (x) { if (list.indexOf(x) < 0) x.classList.remove('nf'); });
      if (!NF.mo && window.MutationObserver) { NF.mo = new MutationObserver(function () { if (NF.t) return; NF.t = requestAnimationFrame(function () { NF.t = 0; nfold(); }); }); NF.mo.observe(v, { childList: true }); }
    }
    // Insights appear beside notices and do not count as tasks.
    var INS = []; if (v && S.view === 'now') { try { INS = Y.insFacts ? Y.insFacts(S.data) || [] : []; } catch (e) { INS = []; } }
    document.body.classList.toggle('nf-insb', !!INS.length);
    var G = null; try { G = Y.checkRows ? Y.checkRows(S.data) : null; } catch (e) { }
    var gN = G ? G.now.length : 0, gP = G ? G.pre.filter(function (r) { return !(r.ic && G.now.some(function (n) { return n.ic === r.ic; })); }).length : 0;
    // cnt-quiet-v1 (Fable 12-12): the 알림함 counts stay on quiet days
    var cntKeep = (gN || gP) && v && S.view === 'now' && !liveKey();   // only on 홈 outside a live match (the half-time sheet needs the room)
    const count=(list.length>=2?list.length:0)+gN+gP;
    if (NF.count!==count) { NF.count=count; Y.mods.yg5?.sync(); }
    if (list.length < 2 && !INS.length && !cntKeep) { list.forEach(function (x) { x.classList.remove('nf'); }); if (bar) bar.remove(); document.body.classList.remove('nf-has'); return; }
    var fold = list.length >= 2; if (!fold) { list.forEach(function (x) { x.classList.remove('nf'); }); list = []; }
    list.forEach(function (x) { if (!x.classList.contains('nf')) x.classList.add('nf'); });
    // Each chip opens its own notice. 모두 toggles the group.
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
    // Status at left, notice counts at right.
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
    // mod-brief's observer keeps #yb-wrap first. Respect that settled order so a
    // four-second refresh doesn't detach and reinsert both unchanged bands.
    var anchor = v.firstChild;
    if (S.view === 'now' && anchor && anchor.id === 'yb-wrap') anchor = anchor.nextSibling;
    if (old !== anchor) v.insertBefore(old, anchor);
    if (old._h !== html) { old.innerHTML = html; old._h = html; }
  }
  // FM tables are lazy and omitted on Home.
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
    // yu5-matches-v1: keep the FM table after the strip, including its lazy placeholder.
    if (S.view === 'matches') { var strip = v.querySelector(':scope > .yu5-matches'); if (strip) at = strip.nextSibling; }
    if (old.parentNode !== v || (at ? old.nextSibling !== at && old !== at : v.lastChild !== old)) v.insertBefore(old, at);
    if (S.view === 'squad') try { budPair(v); } catch (e) { }
  }
  // Pair budget with squad at 1500px and wider.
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
  const seven='yagobi-seven',legacy='yg6-legacy',town='pixel-town',classic='claude-classic',
    ui='yagobi.uiskin',five='yagobi.yg5',read=k=>localStorage.getItem(k),get7=k=>read(five+'.'+k),
    put=(k,v)=>localStorage.setItem(k,v),put7=(k,v)=>put(five+'.'+k,v),
    skip7=()=>S.data?.archive||S.mode==='report'||/[?&](mini|overlay|note|win|report|review|break|only)=/.test(location.search);
  function preview(){try{return read(five)==='1'}catch{return false}}
	function theme7(){
		try{if(preview())return get7('skin')||read(ui)||classic}catch{}
		return 'legacy'
	}
	function sync7(){
		const id=theme7(),old=$('y7style');
		document.documentElement.dataset.y7skin=id;
		if(id===seven&&!old){
			const l=document.createElement('link');l.id='y7style';l.rel='stylesheet';l.href='/v6-yg5seven.css';
			l.onerror=()=>{l.remove();if(theme7()!==seven)return;if(!sync7.retried){sync7.retried=1;setTimeout(sync7,2000);return}Y.toast?.('⚠','새 야고비 테마를 불러오지 못했어요','먹빛으로 보여 줄게요. 다음에 켤 때 다시 시도해요.');document.documentElement.dataset.y7skin=classic;Y.uiSkin(classic)};
			document.head.appendChild(l)
		}else if(id!==seven)old?.remove()
	}
	let shellQueue = Promise.resolve();
  function publish7(auto){
    if(!S.data?.club || S.data.archive || S.mode==='report')return;
    // The first launch normally keeps the legacy theme. Only an active in-game panel needs syncing then.
    if(auto && !S.data.liveMatch?.infm && read('yagobi.infm') !== '1')return;
    const theme=theme7(), enabled=theme!=='legacy', api='/api/infm/config';
    async function sync(retry){
      if(theme!==theme7())return;
      const res=await fetch(api,{cache:'no-store'});
      if(!res.ok)return;
      const j=await res.json(), cfg=j?.cfg, txt=String(j?.txt||'').trim();
      if(!cfg || typeof cfg.on!=='boolean' || j.ok===false || txt&&!/^(1|on)(?:[\s,]|$)/i.test(txt) ||
         !/^[a-f0-9]{64}$/i.test(j.cfgTag||''))return;
      const ui=cfg.ui||{};
      if(typeof ui!=='object' || Array.isArray(ui) || ui.yg5===enabled&&ui.yg5theme===theme)return;
      if(cfg.pieces && (typeof cfg.pieces!=='object' || Array.isArray(cfg.pieces) ||
          Object.values(cfg.pieces).some(p=>!p||typeof p!=='object'||Array.isArray(p))))return;
      for(const k of ['resetPlace','resetSize','cfgTag','moved','sizes','txt','panelStatus','ok'])delete cfg[k];
      cfg.ui=ui;ui.yg5=enabled;ui.yg5theme=theme;delete ui.panelFamily;
      cfg.baseCfgTag=j.cfgTag;
      const body=JSON.stringify(cfg);
      if(theme!==theme7() || new TextEncoder().encode(body).length>8192)return;
      const saved=await fetch(api,{method:'POST',headers:{'Content-Type':'application/json'},body});
      if((saved.ok||saved.status===409) && !retry && (await saved.json())?.conflict)return sync(true);
    }
    shellQueue=shellQueue.then(()=>sync(false)).catch(()=>{});
  }
  let retry7=true,joining,retryAt=0,fails=0,pending7,queued7;
  function finish7(){
    try{
      if(pending7&&(!document.body.matches('.yg5.pt7[data-pt]')||!$('pt7Dock')||theme7()!==town||
        document.documentElement.dataset.uiskin!==town||skip7()))return;
      put7('release','7');pending7=retry7=false
    }catch{}
  }
  const check7=()=>pending7&&finish7();
  function choose7(id,explicitInk,auto){
    if(S.data?.archive)return false;
    const yes=id!==legacy;
    if(yes&&!Y.mods.yg5)return joining?!!(queued7=id):connect5(id);
    const before=on(),was=preview();
    let skin=id;
    try{
      const back=get7('backSkin'),saved=read(ui);
      if(yes&&(!was||retry7&&!back)&&!(auto&&id===town&&back)){
        if(saved!=='default'&&!(auto&&id===town))put(ui+'.prev',saved||classic);
        put('yagobi.v6.prev',+before);
        put7('backSkin',saved||classic);
        put7('backMenu',+before)
      }
      if(!yes){
        if(was)put7('lastSkin',theme7());
        skin=explicitInk?classic:back||read(ui+'.prev')||saved;
        if(!skin||skin===seven||skin===legacy||skin==='default'&&!back)skin=classic
      }else if(!auto&&id===seven&&get7('backSkin')===town)put7('lastSkin',seven);
      const menu=get7('backMenu')||read('yagobi.v6.prev');
      put('yagobi.v6',!yes&&!explicitInk&&menu==='0'?'0':'1');
      put(five,+yes);
      put7('skin',yes?skin:'legacy')
    }catch{return false}
    if(!yes)Y.mods.yg5?.set(false);
    sync7();
    Y.uiSkin(skin===seven?'default':skin);
    if(yes){
      try{Y.mods.yg5.set(true)}
      catch{
        retryAt=Date.now()+4000;
        choose7(legacy);
        Y.toast?.('⚠','새 메뉴를 불러오지 못했어요','이전 화면으로 돌아왔어요. 잠시 후 다시 켜 주세요.');
        return false
      }
      if(!document.body.matches('.v6'))draw();
      if(before!==on())Y.rerender?.()
    }else if(!on()){
      $('v6news')?.remove();$('v6fmt')?.remove();$('v6alerts')?.remove();
      Y.navGo(S.view||'now');Y.rerender()
    }else $('view-now')?.y5Open?.();
    if(pending7&&!auto&&id!==town){pending7=false;finish7()}
    setRow();publish7(auto);return true
  }
  function enter7(){
    if(!S.data?.club||skip7())return;
    if(pending7)return finish7();
    try{
      const old=read(ui),active=preview()&&get7('skin'),back=get7('backSkin')===town,empty=!old||old==='default';
      const restore=back&&empty&&(!active||active===seven)&&get7('lastSkin')!==seven;
      const chosen=active!==seven&&(back||old===town)&&active;
      if(get7('release')!=='7'){
        return connect5(chosen||(restore||old===town||active===town?town:legacy),true)   // def6-v1 (jacob 12-20 16:39 KST '6이더좋아'): first 7.0 start keeps the 6 look (먹빛 + 6 rooms); 새 야고비 = a theme to pick
      }
      retry7=false;
      if(preview()&&(restore||active===town&&empty||old===town&&active!==town))return connect5(chosen||town,true)
    }catch{}
    retry7=false;sync7();connect5()
  }
  window.addEventListener('yagobi:uiskin',e=>{
    if(!preview()||e.detail?.fail)return;
    try{
      const id=e.detail.id||'default';
      if(id!==read(ui)||id==='default'&&theme7()!==town)return;
      if(id!==town&&pending7)retry7=pending7=false;
      if(theme7()!==id){put7('skin',id);sync7();publish7()}
    }catch{}
  });
  function connect5(id,auto){
    if(joining||Date.now()<retryAt||skip7()||!id&&(!on()||!preview()))return;
    if (auto && id === legacy && !preview()) {
      if (choose7(id, false, true) && retry7) finish7();
      return true;
    }
    joining=true;
    let from;
    try{from=read(ui)}catch{}
    function failed(){
      joining=false;retryAt=Date.now()+Math.min(60000,4000*2**fails++);
      Y.uiSkin(id&&id!==seven&&id!==legacy?id:undefined);
      setRow();if(fails===1)Y.toast?.('⚠','새 메뉴를 불러오지 못했어요','잠시 후 다시 켜 주세요.')
    }
    Y.loadMod('yg5',()=>{
      if(!Y.mods.yg5?.set)return failed();
      fails=0;
      try{
        if(!S.data?.club||skip7())return;
        if(queued7){id=queued7;queued7=auto=false}
        else if(auto)try{if(from!==read(ui)){id=read(ui);auto=false}}catch{}
        if(id){
          if(retry7&&id!==town)try{localStorage.removeItem(five+'.guide')}catch{}
          if(choose7(id,false,auto)&&retry7){
            if(id===town){pending7=true;setTimeout(check7,100)}
            else finish7()
          }
        }else if(on()&&preview())Y.mods.yg5.set(true)
      }finally{joining=false}
    },failed);
    return true
  }
  function setRow(){
    const g=on()&&document.querySelector('.st-ov #st-look .st-grid');
    if(!g)return;
    function make(id,txt,label,sub,key,a,b,before){
      const el=document.createElement('div');
      el.id=id;el.className='st-opt';el.dataset.sttxt=txt;
      el.innerHTML='<span class="st-ol"><b>'+label+'</b><small>'+sub+'</small></span><div class="seg">'+
        [a,b].map(([v,n])=>'<button type="button" data-'+key+'="'+v+'">'+n+'</button>').join('')+'</div>';
      g.insertBefore(el,before||null);
      return el
    }
    const r=$('v6layrow')||make('v6layrow','화면 모양 레이아웃 야고비 lite fm 느낌','화면 모양','Lite = FM처럼 표를 촘촘하게 보여 줘요',
      'v6lay',['yg','야고비'],['lite','야고비 Lite (FM 느낌)'],g.classList.contains('st-quick')?g.children[2]:g.firstChild);
    if(S.data?.archive)return;
    let pr=$('y5Preview');
    if(!pr){
      pr=make('y5Preview','새 야고비 구버전 이전 메뉴 돌아가기 6방 메뉴 화면 시즌 데이터 결산 커리어','야고비 화면','메뉴를 바꾸면 마지막으로 쓴 테마도 돌아와요.',
        'y5preview',[0,'이전 메뉴'],[1,'새 야고비 · 6방'],g.firstChild);
      pr.onclick=e=>{
        const b=e.target.closest('[data-y5preview]');
        if(!b)return;
        const yes=b.dataset.y5preview==='1';
        if(yes!==preview()||yes&&!document.body.matches('.yg5')){
          let last;
          try{last=get7('lastSkin')}catch{}
          if(!/^[a-z][a-z0-9-]{1,19}$/.test(last||'')||last===legacy||last==='legacy')last='';
          const cur=theme7();
          choose7(yes?(cur!==legacy&&cur!=='legacy'?cur:last||seven):legacy);
          const p=$('uiskPick');if(p)Y.mods.uiskin?.pick(p)
        }
        setRow()
      }
    }
    for(const b of pr.querySelectorAll('button')){
      const sel=+b.dataset.y5preview===+preview();
      b.classList.toggle('on',sel);b.setAttribute('aria-pressed',sel)
    }
    for(const x of r.querySelectorAll('[data-v6lay]'))x.classList.toggle('on',x.dataset.v6lay===layout())
  }
  if(window.MutationObserver)new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes)if(pending7&&n.id==='pt7Dock')setTimeout(check7,80);else if(n.classList?.contains('st-ov')){try{setRow();Y.mods.yg5?.sync()}catch{}return}}).observe(document.body,{childList:true});
  function tour() {
    if (preview()) return;
    try { if (localStorage.getItem('yagobi.v6.tour')) return; localStorage.setItem('yagobi.v6.tour', '1'); if (localStorage.getItem('yagobi.welcome') === 'show') return; } catch (e) { return; }   // welcome-v1: a new user never had the old menu
    var t = document.createElement('div'); t.id = 'v6tour'; t.setAttribute('role', 'dialog');
    t.innerHTML = '<h4>메뉴가 방 6개로 바뀌었어요</h4><ul><li>왼쪽 <b>홈 · 매치센터 · 선수단 · 이적시장 · 기록실</b>, 맨 아래 <b>클럽하우스</b></li><li>방 안의 화면은 위쪽 탭으로 골라요</li><li><kbd>1</kbd>~<kbd>6</kbd> 방 옮기기 · <kbd>[</kbd> <kbd>]</kbd> 탭 넘기기 · 글자 단축키(G, M…)는 그대로</li><li>위쪽 <b>' + (REL ? '예전 메뉴로' : '야고비 6 미리보기 켜짐') + '</b>를 누르면 언제든 예전 메뉴로 돌아가요</li></ul><button type="button" data-v6tourx="1">알겠어요</button>';
    document.body.appendChild(t);
  }
  function layout() { try { return localStorage.getItem('yagobi.layout') === 'lite' ? 'lite' : 'yg'; } catch (e) { return 'yg'; } }
  // Retry failed theme sheets during updates.
  function sheetRetry(n, id, k) {
    var l = $(id); if (!l) return; if (k >= 4) { l.disabled = true; try { if (YG.diag) YG.diag('rooms', n + '.css failed 5 times'); } catch (e) { } sheetInline(n, id); return; }
    setTimeout(function () { var o = $(id); if (!o) return; var x = document.createElement('link'); x.id = id; x.rel = 'stylesheet'; x.href = '/' + n + '.css?b=' + encodeURIComponent(window.BUILD_TAG || '') + '&r=' + (k + 1) + '.' + Date.now();
      x.onerror = function () { sheetRetry(n, id, k + 1); }; x.onload = function () { sheetCheck(n, id); }; o.parentNode.replaceChild(x, o); }, [1000, 3000, 8000, 20000][k]);
  }
  // Recover a sheet with no rules by inlining it.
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
  // Slim scoreboard shares the win-odds model.
  var SB = { ld: 0 };
  function sbBig() { try { var v = localStorage.getItem('yagobi.v6.sbbig'); return v === '1'; } catch (e) { return false; } }
  function sbHero() { try { return localStorage.getItem('yagobi.v6.sbstyle') !== 'slim'; } catch (e) { return true; } }
  function slim() {
    var v = $('view-game'), d = S.data, m = d && d.liveMatch && d.liveMatch.match, hero = v && v.querySelector('.mtc-sb');
    var want = on() && !!hero && !!m && m.live && !m.done && !sbBig();
    document.body.classList.toggle('sbslim', want); document.body.classList.toggle('sbhero', want && sbHero());   // mc-desk-v1: 큰 점수판 2 아래 배치 (CSS는 mod-sbslim 안)
    var host = $('sbSlim'), tg2 = $('sbBigT'), show = on() && S.view === 'game' && !!hero && !!m && m.live && !m.done;
    // Outside #view-game, update on change only.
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
      op.report = !!v.querySelector('.gm-report');
      try { var fl = v.querySelector('.dk-srcl'), fr = v.querySelector('.dk-srcr'); if (fl && fl.innerHTML) op.fl = fl.innerHTML; if (fr && fr.innerHTML) op.fr = fr.innerHTML; } catch (e) { }   // mc-desk-v3: 점수판 양옆 = 경기 기록 · 교체 체크
      try { var gsm = v.querySelector('.gs-mc'); op.gs = gsm ? gsm.innerHTML : ''; } catch (e) { }   // gs-top-v1: the goal strip rides in the board's top row
      try { var cb = v.querySelector('.mtc-sb .sbx-co .co-b'), cp = cb && cb.querySelector('p'), ct = cb && cb.querySelector('b small'), cc = cb && cb.querySelector('.co-cat'), cn = cb && cb.querySelector('.co-nx'); if (cp && cp.textContent.trim()) op.co = [ct ? ct.textContent.trim() : '', cp.textContent.trim(), cc ? cc.textContent.trim() : '', cc ? (cc.getAttribute('data-tone') || '') : '', cn ? cn.textContent.trim() : '']; } catch (e) { }
    }
    try { Y.sbSlim.render(host, m, op); } catch (e) { }
    // Suppress duplicate assistant messages.
    try { if (op.co && op.co[1]) { var k0 = op.co[1].replace(/\s+/g, '').slice(0, 24); [].forEach.call(document.querySelectorAll('.co-toast'), function (t) { if (k0 && (t.textContent || '').replace(/\s+/g, '').indexOf(k0) >= 0) t.remove(); }); } } catch (e) { }
  }
  function go(key) { if (key === '@report') { if (Y.reviewOpen) { Y.reviewOpen('home', 'live'); setTimeout(draw, 0); return; } var rb = document.querySelector('.mode[data-mode="report"]'); if (rb) rb.click(); setTimeout(draw, 0); return; } if (key === 'shop') { try { Y.navGo('ach'); } catch (e) { } var b = document.querySelector('[data-hub="shop"]'); if (b) b.click(); else { try { window.YG.shop.open(''); } catch (e) { } } return; } try { Y.navGo(key); } catch (e) { } setTimeout(draw, 0); }
  function refresh() {
    const views={records:true,trophy:true,lab:true,lobby:true};
    Object.assign(S.dirty||={},views);
    if(views[S.view] && S.mode==='live' && S.data?.club && !S.data.archive) Y.navGo(S.view);
  }
  function openRoom(k) {
    if(document.body.classList.contains('yg5') && Y.mods.yg5.rooms[k]) return Y.mods.yg5.room(k);
    var r = ROOMS.filter(function (x) { return x.k === k; })[0]; if (!r) return;
    if (k === 'rec' && has('lobby') && !hidden('lobby')) { go('lobby'); return; }
    var last = LAST[k], first = flat(r).filter(function (t) { return has(t[0]) && t[0] !== 'shop' && !hidden(t[0]); })[0];
    // Open next-season planning once per completed season.
    try { var dd = S.data || {}, sk = String(dd.career || dd.club || '') + '|' + String(dd.season || dd.gameDate || '').slice(0, 9); if (k === 'buy' && has('nsp') && dd.seasonComplete && (LAST.nspSeen || {})[sk] !== 1) { var NS0 = LAST.nspSeen && typeof LAST.nspSeen === 'object' ? LAST.nspSeen : {}; NS0[sk] = 1; var ks = Object.keys(NS0); if (ks.length > 40) delete NS0[ks[0]]; LAST.nspSeen = NS0; try { localStorage.setItem('yagobi.v6.last', JSON.stringify(LAST)); } catch (e) { } go('nsp'); return; } } catch (e) { }
    go(last && has(last) && last !== 'shop' ? last : first ? first[0] : 'now');
  }
  function step(dir) {
    if (document.body.classList.contains('yg5')) return Y.mods.yg5.step(dir);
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
  // 메뉴로 옮길 때 원본 버튼과 연결을 보존한다.
  var MORE = ['wnBtn', 'yqNav', 'lvBtn', 'verPill', 'aiChip', 'coachOn', 'miniOn', 'refresh', 'achPopBtn'], PH = {};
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
  function tg() {
    var b = $('v6tg');
    if (!b) {
      var anchor = [$('wnBtn'), $('verPill'), $('v6more')].filter(function (x) { return x && x.parentNode && !x.closest('#v6morep'); })[0]; if (!anchor) return;   // tb-more-v1: never inside ⋯
      b = document.createElement('button'); b.type = 'button'; b.id = 'v6tg'; b.className = 'verpill';
      b.title = REL ? '예전 메뉴(왼쪽 긴 목록)로 돌아가요. 다시 누르면 방 6개로. 기록·설정은 그대로예요.' : '야고비 6 미리보기: 메뉴를 방 6개로 바꿔 봐요. 다시 누르면 지금 메뉴로 돌아가요. 기록·설정은 그대로예요.';
      anchor.parentNode.insertBefore(b, anchor.nextSibling);
    }
    var o = on(); b.classList.toggle('on', o); var label = REL ? (o ? '예전 메뉴로' : '야고비 6 으로') : (o ? '야고비 6 미리보기 켜짐' : '6 미리보기');
    if (b.textContent !== label) b.textContent = label;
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
    if (t.closest('[data-v6how]')) {
      howOpen = !howOpen; draw();
      var q = document.querySelector('#v6bar .v6q'); if (q) q.focus({preventScroll:true});
      return;
    }
    var x = t.closest('[data-v6tab]'); if (x) { go(x.getAttribute('data-v6tab')); return; }
    if (t.closest('[data-dktab],[data-trtab],[data-cdtab],.mode')) setTimeout(draw, 0);
  });
  document.addEventListener('keydown', function (e) {
    if (!on() || e.ctrlKey || e.altKey || e.metaKey || e.defaultPrevented || e.isComposing) return;
    var a = document.activeElement, tag = a && a.tagName; if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (a && a.isContentEditable)) return;
    if (e.key === 'Escape' && $('v6tour')) { $('v6tour').remove(); return; }
    if (document.querySelector('.tw-ov,.diag-ov,.modal:not([hidden]),.rs-ov,.rs-card,#yb-share-panel[open]')) return;   // recshow-v1: not under 감상 모드
    if (a && a.closest && a.closest('#v6bar,#v6sub') && roomOf(curKey())?.k === 'rec' && a.hasAttribute('data-v6tab') && /^(ArrowLeft|ArrowRight|Home|End)$/.test(e.key)) {
      var peers = Array.from(a.parentNode.querySelectorAll('button[data-v6tab]')).filter(b=>b.getClientRects().length);
      var index = e.key === 'Home' ? 0 : e.key === 'End' ? peers.length - 1 : (peers.indexOf(a) + (e.key === 'ArrowLeft' ? -1 : 1) + peers.length) % peers.length;
      if (peers[index]) { e.preventDefault(); e.stopImmediatePropagation(); peers[index].focus(); }
      return;
    }
    if (S.mode === 'report' && /^[1-8]$/.test(e.key)) return;
    if (document.body.classList.contains('yg5') && /^[1-6]$/.test(e.key)) {
      if (document.querySelector('dialog[open],.st-ov,.yf-ov,#drawer:not([hidden]),[aria-modal=true]:not([hidden])')) return;
      e.preventDefault(); e.stopImmediatePropagation();
      Y.mods.yg5.room(Object.keys(Y.mods.yg5.rooms)[+e.key-1]);
      return;
    }
    var r = ROOMS.filter(function (x) { return x.key === e.key; })[0];
    if ((r || e.key === '[' || e.key === ']') && $('v6tour')) $('v6tour').remove();
    if (r) { e.preventDefault(); e.stopImmediatePropagation(); openRoom(r.k); return; }
    if (e.key === '[' || e.key === ']') { e.preventDefault(); e.stopImmediatePropagation(); step(e.key === ']' ? 1 : -1); }
  }, true);
  window.addEventListener('yagobi:uiskin', draw);
  window.addEventListener('yagobi:view', function () { setTimeout(draw, 0); });
  setInterval(function () { if (on() && !document.hidden) draw(); }, 4000);   /* cons-tick-v1: nothing to redraw while 야고비 is hidden/minimized */
  (function () { var g = $('view-game'); if (!g || !window.MutationObserver) return; var q = 0; new MutationObserver(function () { if (q) return; q = 1; setTimeout(function () { q = 0; try { slim(); } catch (e) { } }, 400); }).observe(g, { childList: true, subtree: true }); })(); // at most one look per 0.4 s; draws only when the bar's numbers change
  ['view-now', 'view-matches', 'view-predict', 'view-squad'].forEach(function (id) { var v = $(id); if (!v || !window.MutationObserver) return; var q = 0; new MutationObserver(function () { if (q || !on() || id !== 'view-' + S.view) return; q = 1; try { var lm = S.data && S.data.liveMatch && S.data.liveMatch.match; if (!v.contains($('v6news'))) news(!!(lm && lm.live && !lm.done)); if (FMT[S.view] && !v.contains($('v6fmt'))) fmt(); } catch (e) { } q = 0; }).observe(v, { childList: true }); });
  Y.mods = Y.mods || {}; Y.mods.rooms = { ROOMS: ROOMS, bridge: { replaceRail, pinKey, pinTitle, refresh, alerts:()=>NF.count||0, prep:last=>['matches','comps'].includes(last.match||LAST.match), strip, choose7:choose7, theme7:theme7, key: curKey, go: go, has: has, hidden: hidden, label: label, icon: icon, sheet: sheet, prefs: setRow, reviewTabs: reviewTabs }, currentRoom: function(){return document.body.classList.contains('yg5')?Y.mods.yg5.route().room:roomOf(curKey())?.k;}, tick: function(d){ if(retry7 && !joining) enter7(); if(window.YgTown) window.YgTown.tick(d); sync13(d); }, draw: draw, open: openRoom, on: on };
  // Disable obsolete pitch reads once.
  window.__v6no2d = on();
  if (on()) try { fetch('/api/perf', { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j && j.pitch === true) fetch('/api/perf?pitch=0', { method: 'POST' }).catch(function () { }); }).catch(function () { }); } catch (e) { }
  draw();
  enter7();
  if (REL && on()) setTimeout(tour, 1500); // 정식판: 처음 켠 사람에게 30초 안내 한 번 (다른 첫 화면 안내가 먼저 뜨도록 조금 늦게)
})();
