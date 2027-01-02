/* ov-studio-v1 (jacob 12-26 15:05 KST) and ov-amount-v1 (jacob 12-26 22:42 KST "만은걸 추가하니까 설정도 또 리뉴얼을하던지 어 쓰기쉽게", card "A. 적게, 보통, 많이"):
   the one settings window for what a match shows. Three pages: 볼 것 (one of three amounts, each of six groups on its own, every single one with its
   picture, what came in the last match), 모양 (looks with shop prices) and 자리와 크기 (the picture of the FM screen with times, places and sizes).
   Saving, reading and every data-ovk* press stay in mod-ovck.js (core); here are only the pages, the few single fields the old settings page had
   (data-ovsput), dragging in the picture and ↶ 되돌리기. Loaded with the first press; the list over FM never loads it. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || !Y.mods || !Y.mods.ovck || Y.mods.ovstudio) return;
  var C = Y.mods.ovck.core, esc = Y.esc || function (s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;'); };
  var host = null, tab = 'see', grp = '', filt = '', allSeen = false, look = 'set', sel = 'goal', rare = false, undo = [], playAt = 0, playT = 0, drag = null, asked = {}, busy = 0;
  // id, name, one line, the shop's shelf for its look
  var P = {
    on: ['팬 채팅', '팬들의 응원과 후원, 구독 소식이 올라와요.', 'ovchat'], board: ['정보판', '순위, 흐름, 다른 경기를 번갈아 보여줘요.', 'ovtop'], cap: ['비서 말', '비서가 상황에 맞춰 한마디씩 해요.', 'cap'],
    scorer: ['득점 카드', '득점한 선수의 얼굴과 시즌 기록이에요.', 'ovfjc'], goal: ['골 장면', '골이 들어가면 가운데에 나와요.', 'ovgoal'], info: ['경기 기록', '두 팀의 점유율과 슈팅, 기대 득점이에요.', ''],
    pp: ['선수 기록', '우리 선수의 평점과 체력이에요.', 'ovpp'], cast: ['장면 그래픽', '그 순간이 오면 FM 위에 잠깐 떠요. 한 번에 하나만 나와요.', ''],
    mo: ['승리 장면', '승리, 우승, MOM, 선방 같은 큰 순간의 장면이에요.', 'fxwin'], subcard: ['교체 카드', '교체 시각과 들어오고 나간 선수를 6초 보여줘요.', ''], pktrack: ['승부차기', '승부차기 점수와 성공 여부를 보여줘요.', ''],
    mcard: ['경기 카드', '경기 전에 상대의 최근 흐름을 짚어줘요.', ''], notice: ['짧은 알림', '부상, 이적, 기록, 계약 소식을 짧게 알려줘요.', ''], recap: ['결산 최근 경기', '시즌 결산에서 최근 다섯 경기를 보여줘요.', '']
  };
  var MAIN = ['on', 'board', 'cap', 'scorer', 'goal', 'info', 'pp', 'cast'], RARE = ['mo', 'subcard', 'pktrack', 'mcard', 'notice', 'recap'];
  var LS = ['yagobi.overlay', 'yagobi.fanchat', 'yagobi.ovzoom', 'yagobi.board.keep', 'yagobi.stage.cap', 'yagobi.stage.where', 'yagobi.stage.dodge', 'yagobi.stage.op', 'yagobi.coach', 'yagobi.ovckprev', 'yagobi.boardchat.look', 'yagobi.ovpre.mine', 'yagobi.ovpre.last'].concat(['gshot', 'opening', 'bye'].map(function (k) { return 'yagobi.pop.' + k; }));
  var WEARS = ['ovset', 'ovgoal', 'ovchat', 'ovtop', 'cap', 'ovfjc', 'ovpp', 'ovother', 'fxwin', 'fxcup', 'fxmom', 'fxsave'];

  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function shop() { return C.shopMod(); }
  function field(v, path, first) { var o = v.cfg, a = path.split('.'), i; for (i = 0; o && i < a.length; i++) o = o[a[i]]; return o == null ? first : o; }
  function timeRow(k) { return C.TIMES.filter(function (r) { return r[0] === k; })[0]; }
  function isOn(v, k) { return k === 'cast' ? C.canFm() && C.castOn(v).length > 0 : k === 'mo' ? C.canFm() && !!get('yagobi.moments') && C.moOff(v).length < C.MO.length : C.checked(v, k); }
  function locked(k) { return k !== 'on' && !own(C.REC, k) && !C.canFm(); }
  function goalName(v) { var p = Y.mods.goalpick; if (!p) return ''; var n = p.now('us', v.cfg); return n === 'base' ? C.themeId() ? '중계 세트 모습' : '기본 GOAL' : n === 'off' ? '끔' : p.name(n); }
  function chatAt() { var p = C.K().cur('pl.chat'); return { br: '오른쪽 아래', tr: '오른쪽 위', tl: '왼쪽 위' }[p] || '내가 옮긴 자리'; }
  // the small line of a chip: the one thing worth knowing about that piece
  function state(v, k) {
    if (locked(k)) return 'FM이 켜지면';
    if (!isOn(v, k)) return k === 'mo' && !get('yagobi.moments') ? '상점에서 골라요' : '꺼짐';
    var r = timeRow(k), t = r ? C.timeOf(v, r) + '초' : '';
    if (k === 'on') return chatAt();
    if (k === 'board') return field(v, 'pieces.board.gsq', field(v, 'pieces.info.gsq', false)) ? '큰 순간만' : t + '마다 바뀜';
    if (k === 'goal') return goalName(v) + (t ? ' · ' + t : '');
    if (own(C.REC, k)) return C.recAt(v, k) === 'chat' ? '채팅 위' : 'FM 안에 따로';
    if (k === 'cast') return C.castOn(v).length + '개 켜짐';
    if (k === 'mo') return (C.MO.length - C.moOff(v).length) + '개 켜짐';
    return t || '그때만 잠깐';
  }

  // ---- 볼 것 ----
  // one line for each graphic, in the groups of the core; [kind, line, part of its group]
  var CAST = {
    long: '어려운 골일수록 GOAL의 O가 길어져요', board: '가운데 GOAL 대신 점수판에서 골이 터져요', film: '골 뒤에 영화처럼 이름과 점수가 나와요', path: '골까지 이어진 패스를 그려요', ghost: '득점자가 어디서 뛰어 들어왔는지 보여요', hard: '거리와 수비를 보고 골에 점수를 매겨요',
    wall: '슛과 골문 사이에 몇 명이 있었는지 보여요', open: '가장 가까운 상대가 몇 m 떨어졌는지 보여요', mouth: '슛이 골문 어느 쪽으로 갔는지 보여요', again: '슛 장면을 위에서 본 그림으로 다시 틀어요', free: '차기 전에 거리와 벽 인원을 보여요', one: '골키퍼만 남은 순간을 알려요', pen: '차기 전에 차는 선수를 작게 보여 줘요',
    offside: '취소된 장면에서 얼마나 앞섰는지 보여요', bat: '같은 선수의 앞선 슛 결과를 모아 보여요', miss: '골대를 얼마나 벗어났는지 보여요', cross: '하프타임에 크로스가 간 곳을 모아 보여요', tail: '긴 패스의 거리와 두 선수를 보여요', sprint: '30m 넘게 달린 거리와 속도를 보여요', dribble: '공을 몰고 제친 상대를 차례로 보여요',
    chase: '뒤쫓는 상대와의 거리를 바로 보여요', pull: '상대를 끌고 동료를 비워 준 선수를 보여요', score: '오늘의 맞대결 두 선수의 점수를 세요', keeper: '골키퍼가 멀리 나와 끊으면 보여요', clutch: '적은 수로 막아 낸 순간을 보여요',
    xi: '킥오프 뒤 선발과 대형을 보여요', dir: '어느 쪽으로 많이 갔는지 보여요', ring: '공을 가진 선수 발밑에 기록을 띄워요', tag: '선수 머리 위에 기록을 띄워요', combo: '이어진 패스를 하나씩 세요', siege: '상대 진영에서 공을 지킨 시간을 재요', back: '공을 뺏기고 5초 안에 되찾으면 보여요', best: '새 기록이 나오면 카드 위에 금색 띠를 달아요',
    flow: '경기 흐름이 넘어간 순간을 보여요', tower: '경기 중 우리 순위가 바뀌면 보여요', lead: '우리가 골을 넣으면 그 대회의 득점 순위를 보여요', run: '컵 경기에서 우리가 이겨 온 길을 보여요', point: '한 골로 우승이나 승격이 정해질 때 알려요', over: '패스 하나로 상대 몇 명을 넘겼는지 보여요', more: '우리 선수가 더 많은 쪽을 보여요', count: '공을 뺏고 슛까지 몇 초인지 보여요', turn: '상대 대형이 바뀐 모양을 보여요', after: '바꾸기 전과 뒤 10분을 비교해요',
    duel: '킥오프 전에 두 선수나 두 팀을 비교해요', race: '경기 뒤 작년과 승점을 비교해요', climb: '하프타임에 최근 8라운드 순위 변화를 선으로 보여요' };
  var PART = { shot: [['shot', '슛', 'wall,open,mouth,again,one,free,pen,offside,bat,miss,cross'], ['man', '선수', 'tail,sprint,dribble,chase,pull,score'], ['back', '수비와 골키퍼', 'keeper,clutch']], flow: [['flow', '흐름', 'combo,siege,back,best,flow,tower,run,point,xi,ring,tag'], ['tac', '전술', 'dir,over,more,count,turn,after']] };
  var HINT = { goal: '골 장면, 득점 카드, 골이 된 길, 골 난이도', shot: '오프사이드 선, 전력 질주, 골문 어디로, 긴 패스', flow: '패스 콤보, 역습 시계, 상대가 바꿨다, 순위 변화', board: '순위와 기록, 비서의 한마디, 선수 기록', chat: '응원, 후원, 공을 보고 떠드는 말', season: '맞대결, 승리 장면, 시즌 오프닝, 떠나는 선수' };
  var MORE = { goal: ['goal', 'scorer'], board: ['board', 'cap', 'info', 'pp', 'subcard', 'pktrack'], chat: ['on'], season: ['mcard', 'notice', 'recap'] };
  var POPS = { goal: [['gshot', '골 순간 사진', '우리 골 순간의 FM 화면을 한 장 남겨요']], chat: [['fcball', '공 따라 외치기', '공이 골문에 가까워지면 채팅이 먼저 들썩여요']], season: [['opening', '시즌 오프닝', '첫 공식 경기 전에 한 번 나와요'], ['bye', '떠나는 선수에게', '오래 뛴 선수가 떠난 날 함께한 기록을 보여요']] };
  var MOTX = { cup: '우승이나 승격이 정해지면 나와요', mom: '경기 뒤 우리 MOM을 크게 보여요', win: '이기면 나와요', save: '페널티킥을 막으면 띠로 나와요', big: '더비나 역전승처럼 특별한 승리에 나와요', live: '경기 중 큰 순간에 나와요', kick: '경기가 시작되거나 퇴장이 나오면 나와요', rank: '경기 뒤 순위가 바뀌면 나와요', wall: '라커룸에 신문과 사진을 걸어요' };
  // Both destinations use the same local board preferences, like the keep switch.
  var BOARD_CARDS = [
    ['pair', '서로의 도움', '서로 한 골씩 도운 두 선수를 보여요', '18′ 지호 → 민재', '62′ 민재 → 지호'],
    ['xps', '슛 한 번당 기대 득점', '30분과 65분에 양 팀의 슛을 비교해요', '우리 0.18', '상대 0.07'],
    ['last10', '최근 10분 패스와 슛', '같은 10분 동안의 패스와 슛을 보여요', '우리 패스 68회', '슈팅 0 대 3'],
    ['state', '지금 이 흐름', '전반 종료와 60분, 80분에 점수 차가 같았던 지난 경기 결과를 봐요', '지난 기록', '8경기 5승 2무 1패'],
    ['ask', '오늘의 질문', '홈에서 본 질문과 경기 중 한 장면, 종료 뒤 답을 한 번씩 보여요', '오늘의 질문', '오늘은 75분 뒤를 버틸까요?'],
    ['face', '오늘의 맞대결', '30분, 60분, 80분에 두 선수의 오늘 기록을 비교해요', '오늘의 맞대결', '평점 7.4 대 6.3'],
    ['decide', '결정의 전과 후', '최근 결정 뒤 공식전 5번째와 10번째 경기, 그 선수의 옛 팀을 만날 때 한 번 보여요', '4-3-3으로 바꾸고 10번째 경기', '지난 9경기 승점 19점']
  ];
  PART.board = [['cards', '정보판 카드', '']];
  var cardKeys = BOARD_CARDS.map(function (r) { return 'yagobi.board.card.' + r[0]; });
  LS = LS.concat(cardKeys);
  function toggleCard(k) {
    var key = 'yagobi.board.card.' + k;
    if (cardKeys.indexOf(key) < 0) return;
    try { if (get(key) === 'off') localStorage.removeItem(key); else localStorage.setItem(key, 'off'); } catch (_) {}
  }
  function boardCardRows(v) {
    var on = C.checked(v, 'board');
    return BOARD_CARDS.map(function (r, i) {
      var preview = '<i class="ovs-sk' + (r[0] === 'decide' || r[0] === 'ask' ? ' ovs-decide' : '') + '"><b>' + r[3] + '</b>' + r[4] + '</i>';
      return ['b:' + r[0], r[1], on ? r[2] : '정보판을 켜면 고를 수 있어요', on && get(cardKeys[i]) !== 'off',
        'data-ovscard="' + r[0] + '"', preview, 'cards', !on];
    });
  }
  function popOn(k) { return C.popIs(k); }
  function castName(k) { var n = k; C.CAST.forEach(function (g) { g[1].forEach(function (r) { if (r[0] === k) n = r[1]; }); }); return n; }
  // every single thing of a group: [id, name, line, on, press, picture, part, no]
  function items(v, g) {
    var on = C.castOn(v), less = C.lessOf(v), no = !C.canFm(), L = (MORE[g] || []).map(function (k) { return ['p:' + k, P[k][0], P[k][1].replace(/\.$/, ''), C.checked(v, k), 'data-ovkm="' + k + '"', shot(v, k), '', locked(k) || own(C.REC, k) && !C.checked(v, 'on') && C.recAt(v, k) === 'chat']; });
    C.castOf(g).forEach(function (k) { var is = on.indexOf(k) >= 0, part = (PART[g] || []).filter(function (r) { return (',' + r[2] + ',').indexOf(',' + k + ',') >= 0; })[0];
      L.push([k, castName(k), is && less.indexOf(k) >= 0 ? '한 경기에 한 번까지만 나와요' : CAST[k] || '', is, 'data-ovkcast="' + k + '"', film(k), part ? part[0] : '', no]); });
    if (g === 'season') { var have = !!get('yagobi.moments'), off = C.moOff(v); C.MO.forEach(function (r) { var is = off.indexOf(r[0]) < 0; L.push(['m:' + r[0], /^(cup|mom|win|save)$/.test(r[0]) ? r[1] + ' 장면' : r[1], have || r[0] === 'wall' ? MOTX[r[0]] : '상점에서 장면을 고르면 나와요', is, 'data-ovkmo="' + r[0] + '"', moment(r[0]), '', no]); }); }
    if (g === 'board') L = L.concat(boardCardRows(v));
    (POPS[g] || []).forEach(function (r) { var is = popOn(r[0]); L.push(['o:' + r[0], r[1], r[2], is, 'data-ovspop="' + r[0] + '"', sketch(r[0]), '', false]); });
    return L;
  }
  // slow-v1: how the match runs under those pictures, no picture of its own: not counted with them, and '많이' leaves it alone
  function slowRow(v) { var on = field(v, 'ui.castslow', '') === '1'; return ['o:slow', '잠깐 느리게', '잔디 위에 그림이 뜨면 약 2초만 천천히 보여요', on, 'data-ovsput="ui.castslow" data-v="' + (on ? '&quot;&quot;' : '&quot;1&quot;') + '"', sketch('slow'), '', !C.canFm()]; }
  function film(k) { return k === 'best' || k === 'long' ? sketch(k) : '<canvas data-shot="' + k + '"></canvas>'; }
  function moment(k) { if (/^(big|kick|rank)$/.test(k) && get('yagobi.moments')) return '<canvas data-mo="' + k + '"></canvas>'; var w = (get('yagobi.moments') || '').match(new RegExp((k === 'cup' || k === 'mom' || k === 'save' ? k : 'win') + '-([a-z0-9]+)')); return w && k !== 'wall' ? '<canvas data-mo="' + esc(w[1]) + '"></canvas>' : sketch(k); }
  function shot(v, k) { if (k === 'goal') return face(v, 'goal') || sketch(k); var a = C.picOf(v, k); return a ? '<img alt="" src="' + esc(a[0]) + '">' : sketch(k); }
  // what no picture exists of: a few words the thing itself shows
  var SK = { slow: ['느리게', '약 2초 동안'], long: ['GOOOOOAL', '어려운 골이에요'], best: ['오늘 최고 기록', '전 34m'], gshot: ['67′', '골 순간 한 장'], fcball: ['지금이다', '넣어라 제발'], opening: ['26/27', '새 시즌이 시작돼요'], bye: ['고마웠어요', '3시즌, 104경기'], subcard: ['교체 62′', '윤태오 → 이든'], pktrack: ['승부차기 4 : 3', '○ ○ ✕ ○ ○'],
    mcard: ['다음 상대', '최근 다섯 경기 승승무패승'], notice: ['부상 소식', '이든, 2주 쉬어요'], recap: ['최근 다섯 경기', '승 승 무 패 승'], cup: ['우승', '트로피를 들었어요'], mom: ['오늘의 MOM', '윤태오 8.9'], win: ['승리', '2 : 1'], save: ['선방', '한지우'], big: ['역전승', '0 : 1에서 2 : 1로'], kick: ['킥오프', '오늘 경기가 시작돼요'], rank: ['2위 ▲1', '3위에서 올라왔어요'], live: ['기회', '지금이에요'], wall: ['라커룸 판', '오늘의 1면'], info: ['점유율 54%', '슈팅 12 : 7'], pp: ['윤태오 7.8', '서도윤 7.4'], cap: ['비서', '왼쪽을 더 써 봐요'], board: ['정보판', '지금 순위 2위'], on: ['팬 채팅', '가자 가자'], scorer: ['윤태오', '시즌 9호 골'], goal: ['GOAL', '2 : 1'] };
  function sketch(k) { var a = SK[k] || ['', '']; return '<i class="ovs-sk' + (k === 'best' ? ' g' : '') + '"><b>' + a[0] + '</b>' + a[1] + '</i>'; }
  function lev(v, g, cls) { var l = C.levelOf(g[2], g[0]); return '<div class="ovs-seg' + (cls || '') + '" role="group" aria-label="' + g[1] + ' 양">' + C.LEV.map(function (r) { return '<button type="button" data-ovsgrp="' + g[0] + '" data-v="' + r[0] + '" class="' + (l === r[0] ? 'on' : '') + '" aria-pressed="' + (l === r[0]) + '"' + (C.canFm() ? '' : ' disabled') + '>' + r[1] + '</button>'; }).join('') + '</div>'; }
  function group(id) { return C.GRP.filter(function (g) { return g[0] === id; })[0]; }
  // the three small pictures: what stands on the pitch with that amount, from the real pictures
  function mini(v, n) {
    var L = [['board', 34, 11, 32], ['goal', 28, 37, 44]].concat(n > 0 ? [['on', 73, 50, 25], ['mouth', 2, 58, 27]] : [], n > 1 ? [['cap', 34, 25, 32], ['scorer', 2, 14, 24], ['combo', 2, 44, 17]] : []);
    return '<i class="ovs-mini" aria-hidden="true">' + L.map(function (r) { var at = 'style="left:' + r[1] + '%;top:' + r[2] + '%;width:' + r[3] + '%"', a = r[0] === 'mouth' || r[0] === 'combo' ? '<canvas class="k-' + r[0] + '" data-shot="' + r[0] + '" ' + at + '></canvas>' : ''; if (a) return a;
      if (r[0] === 'goal') return '<u class="k-goal" ' + at + '><b>2</b><em>GOAL</em><b>1</b></u>'; var p = art(v, r[0]); return p ? '<img alt="" src="' + esc(p) + '" ' + at + '>' : ''; }).join('') + '</i>';
  }
  function art(v, k) { var A = Y.ovckArt; if (!A) { C.picOf(v, 'board'); return ''; } return A[k === 'on' ? 'chat' : k]; }
  var BIG = { lite: ['골과 꼭 필요한 것만 나와요.', '그래픽은 한 경기 4번까지'], std: ['팬 채팅과 장면 그래픽을 알맞게.', '그래픽은 한 경기 10번까지'], rich: ['선수 기록과 교체 카드까지 모두.', '그래픽은 한 경기 20번까지'] };
  function home(v) {
    var no = !C.canFm(), near = C.preNear(v), now = C.preNow(v), mine = C.saved(C.MINE), back = C.obj(mine) && !no && !C.same(mine, now);
    var h = '<div class="ovs-hm"><div class="ovs-hl"><div class="ovs-hd"><h3>얼마나 볼까요?</h3><span>' + (no ? 'FM이 켜지면 고를 수 있어요' : near[0] ? '' : '지금은 쓰던 설정이에요. 누르기 전에는 바뀌지 않아요.') + '</span>' + (back ? '<button type="button" class="ovs-b" data-ovkpre="mine">쓰던 설정으로 돌아가기</button>' : '') + '</div><div class="ovs-big">' +
      C.PRE.map(function (r, i) { var on = near[0] === r[0]; return '<button type="button" class="ovs-am' + (on ? ' on' : '') + '" data-ovkpre="' + r[0] + '" aria-pressed="' + on + '"' + (no ? ' disabled' : '') + '>' + mini(v, i) + '<strong>' + r[1] + (on && near[1] ? '<small>' + ['', '하나', '둘'][near[1]] + ' 바꿈</small>' : '') + (on ? '<em>✓</em>' : '') + '</strong><p>' + BIG[r[0]][0] + '<br>' + BIG[r[0]][1] + '</p></button>'; }).join('') + '</div>' +
      '<div class="ovs-hd"><h3>종류마다 다르게</h3><span>안 바꿔도 돼요. 위에서 고른 대로 맞춰져요.</span></div><div class="ovs-rows">' + C.GRP.map(function (g) {
        var lv = C.levelOf(now, g[0]), L = items(v, g[0]), n = L.filter(function (r) { return r[3]; }).length;
        return '<div class="ovs-gr"><button type="button" class="ovs-gn" data-ovsopen="' + g[0] + '"><b>' + g[1] + '</b><small>' + HINT[g[0]] + '</small></button>' + (lv || no ? '' : '<span class="ovs-own">' + L.length + '가지 중 ' + n + '가지</span>') + lev(v, [g[0], g[1], now]) + '<button type="button" class="ovs-go2" data-ovsopen="' + g[0] + '" aria-label="' + g[1] + ' 하나씩 고르기">›</button></div>'; }).join('') + '</div></div>';
    return h + last(v, no) + '</div>';
  }
  // 지난 경기에 나온 것: written by mod-bcast.js as FM shows them
  function last(v, no) {
    var log = C.saved('yagobi.cast.log'), by = {}, order = [], on = C.castOn(v), less = C.lessOf(v);
    (log && log.L || []).forEach(function (r) { if (!CAST[r[0]]) return; if (!by[r[0]]) { by[r[0]] = []; order.push(r[0]); } by[r[0]].push(r[1]); });
    order.reverse(); var show = allSeen ? order : order.slice(0, 5);
    return '<aside class="ovs-r ovs-la"><header><h3>지난 경기에 나온 것</h3><p>' + (order.length ? (log.opp ? esc(log.opp) + '전. ' : '') + '본 것을 바로 줄이거나 끌 수 있어요.' : '경기를 하면 화면에 나온 그래픽이 여기에 모여요. 마음에 안 드는 것을 바로 줄이거나 끌 수 있어요.') + '</p></header><div class="ovs-sc">' + show.map(function (k) {
      var t = by[k], how = on.indexOf(k) < 0 ? 'off' : less.indexOf(k) >= 0 ? 'less' : 'on';
      return '<div class="ovs-li"><button type="button" class="ovs-pv" data-ovsplayit="' + k + '" aria-label="' + castName(k) + ' 움직임 보기">' + film(k) + '</button><div><b>' + castName(k) + '</b><small>' + t.map(function (x) { return x + '분'; }).join(', ') + (t.length === 1 ? ', 한 번' : '') + '</small><div class="ovs-ck">' +
        [['off', '그만 보기'], ['less', '덜 보기', '한 경기에 한 번까지만'], ['on', '그대로']].filter(function (r) { return r[0] !== 'less' || !/^(xi|duel|race|climb|board|film|cross)$/.test(k); }).map(function (r) { return '<button type="button" data-ovscast="' + k + '" data-v="' + r[0] + '" class="' + (how === r[0] ? 'on' : '') + '" aria-pressed="' + (how === r[0]) + '"' + (r[2] ? ' title="' + r[2] + '"' : '') + (no ? ' disabled' : '') + '>' + r[1] + '</button>'; }).join('') + '</div></div></div>'; }).join('') +
      (order.length > 5 ? '<button type="button" class="ovs-b wide" data-ovsseen="1">' + (allSeen ? '접기' : order.length + '개 모두 보기') + '</button>' : '') + (order.length ? '<p>지금 켜고 끈 것은 그대로 남아요. 왼쪽의 적게, 보통, 많이를 눌러야 바뀌어요.</p>' : '') + '<p>경기 중에도 그래픽에 마우스를 올리면 덜 보기와 그만 보기가 나와요.</p></div></aside>';
  }
  function single(v) {   // one group, everything in it with its picture
    var g = group(grp), now = C.preNow(v), L = items(v, grp), n = L.filter(function (r) { return r[3]; }).length, cap = C.capOf(v, grp), parts = (PART[grp] || []).map(function (r) { return [r[0], r[1], L.filter(function (i) { return i[6] === r[0]; }).length]; }), show = filt ? L.filter(function (i) { return i[6] === filt; }) : L;
    return '<div class="ovs-one"><div class="ovs-hd"><button type="button" class="ovs-b" data-ovsopen="">‹ 볼 것</button><h3>' + g[1] + '</h3><span>그림 ' + L.length + '가지 중 ' + n + '가지 켜짐' + (cap ? ', 한 경기에 모두 합쳐 ' + cap + '번까지' : '') + '</span>' + lev(v, [g[0], g[1], now]) + '<button type="button" class="ovs-b" data-ovsgrp="' + grp + '" data-v="all"' + (C.canFm() ? '' : ' disabled') + '>모두 켜기</button></div>' +
      '<div class="ovs-fi">' + (parts.length ? '<button type="button" data-ovsfilt="" class="' + (filt ? '' : 'on') + '">전부 ' + L.length + '</button>' + parts.map(function (r) { return '<button type="button" data-ovsfilt="' + r[0] + '" class="' + (filt === r[0] ? 'on' : '') + '">' + r[1] + ' ' + r[2] + '</button>'; }).join('') : '') + (L.some(function (i) { return /data-shot/.test(i[5]); }) ? '<span>그림을 누르면 실제로 움직이는 모습이 나와요.</span>' : '') + '</div>' +
      '<div class="ovs-it">' + (grp === 'shot' && !filt ? [slowRow(v)].concat(show) : show).map(function (i) { var pic = /data-shot/.test(i[5]); return '<div class="ovs-ic' + (i[3] ? '' : ' off') + '">' + (pic ? '<button type="button" class="ovs-pv" data-ovsplayit="' + i[0] + '" aria-label="' + i[1] + ' 움직임 보기">' + i[5] + '</button>' : '<div class="ovs-pv">' + i[5] + '</div>') +
        '<button type="button" class="ovs-in' + (i[3] ? ' on' : '') + '" role="switch" aria-checked="' + i[3] + '" ' + i[4] + (i[7] ? ' disabled' : '') + '><b>' + esc(i[1]) + '</b><i class="ovs-sw"></i><small>' + esc(i[2]) + '</small></button></div>'; }).join('') + '</div></div>';
  }

  // ---- 모양 ----
  var LOOKT = [['set', '세트', '모든 조각이 함께 바뀌어요'], ['goal', '골 장면', '우리 골과 먹혔을 때'], ['mo', '승리와 우승', '큰 순간의 장면'], ['on', '팬 채팅', '채팅 창의 모양'], ['part', '한 조각씩', '정보판, 비서 말, 카드']];
  function lookPage(v) {
    all = true; var h = '';
    if (look === 'set') h = setLooks(v);
    else if (look === 'goal') h = goalLooks(v) + sec('장면 글자', '', seg([['ko', '한국어'], ['en', 'English']], field(v, 'pieces.goal.lang', 'ko'), function (x) { return 'data-ovklang="' + x + '"'; }, !C.canFm()));
    else if (look === 'mo') h = [['fxwin', '승리'], ['fxcup', '우승과 승격'], ['fxmom', 'MOM'], ['fxsave', '페널티킥 선방']].map(function (r) { return sec(r[1], more(r[0]), momentLooks(r[0])); }).join('');
    else if (look === 'on') h = lookRow('ovchat') || sec('모양', more('ovchat'), '<p>상점에서 채팅 모양을 고르면 여기에서 바꿔 입을 수 있어요.</p>');
    else h = ['board', 'cap', 'scorer', 'pp'].map(function (k) { return oneLook(k).replace('이 조각만 따로', P[k][0]); }).join('') || sec('한 조각씩', '', '<p>상점에서 조각 하나만 산 것이 있으면 여기에서 따로 입힐 수 있어요. 지금은 세트 모습 그대로예요.</p>');
    return '<div class="ovs-lk"><nav>' + LOOKT.map(function (r) { return '<button type="button" data-ovslook="' + r[0] + '" class="' + (look === r[0] ? 'on' : '') + '" aria-pressed="' + (look === r[0]) + '"><b>' + r[1] + '</b><small>' + r[2] + '</small></button>'; }).join('') + '</nav><div class="ovs-sc">' + h + '</div></div>';
  }

  // ---- small parts ----
  function seg(rows, cur, attr, no) {   // rows: [value, name, note?]; attr(value) = the data attributes of one button
    return '<div class="ovs-seg" role="group">' + rows.map(function (r) { var on = String(cur) === String(r[0]);
      return '<button type="button" ' + attr(r[0]) + ' class="' + (on ? 'on' : '') + '" aria-pressed="' + on + '"' + (r[2] ? ' title="' + esc(r[2]) + '"' : '') + (no ? ' disabled' : '') + '>' + r[1] + '</button>'; }).join('') + '</div>';
  }
  function put(path) { return function (x) { return 'data-ovsput="' + path + '" data-v="' + esc(JSON.stringify(x)) + '"'; }; }
  function sec(name, right, body) { return '<section><h4>' + name + (right ? '<small>' + right + '</small>' : '') + '</h4>' + body + '</section>'; }
  function flip(name, note, attr, on, no) { return '<button type="button" class="ovs-flip' + (on ? ' on' : '') + '" role="switch" aria-checked="' + on + '" ' + attr + (no ? ' disabled' : '') + '><span>' + name + (note ? '<small>' + note + '</small>' : '') + '</span><i class="ovs-sw"></i></button>'; }
  function chips(rows, on, attr, no) { return '<div class="ovs-ck">' + rows.map(function (r) { var is = on(r[0]); return '<button type="button" ' + attr(r[0]) + ' class="' + (is ? 'on' : '') + '" aria-pressed="' + is + '"' + (no ? ' disabled' : '') + '>' + r[1] + '</button>'; }).join('') + '</div>'; }
  function toggle(path, now) { return 'data-ovsput="' + path + '" data-v="' + !now + '"'; }

  // ---- looks: what is owned, then the shop's newest with their price ----
  function tile(art, name, right, attr, on, no) {
    return '<button type="button" class="ovs-t' + (on ? ' on' : '') + '" ' + attr + ' title="' + esc(name) + '" aria-pressed="' + !!on + '"' + (no ? ' disabled' : '') + '>' + art + '<span><b>' + esc(name) + '</b>' + right + '</span></button>'; }
  function right(i) { return i.wear ? '<em class="ck">✓</em>' : i.own ? '<em>보유</em>' : '<em class="pr">' + Number(i.price || 0).toLocaleString('ko-KR') + ' Y</em>'; }
  function shelf(cat, n) { var m = shop(); return m && m.shelf ? m.shelf(cat, n) : []; }
  function more(cat) { return '<button type="button" class="ovs-more" data-ovsshop="' + cat + '">상점에서 더 보기 ›</button>'; }
  function tiles(list, all) { return '<div class="ovs-ts">' + list.slice(0, all ? 99 : 6).join('') + '</div>' + (list.length > 6 ? '<button type="button" class="ovs-all" data-ovsall="1">' + (all ? '접기 ▴' : '전부 보기 ' + list.length + '개 ▾') + '</button>' : ''); }
  var all = false;
  function goalLooks(v) {
    var p = Y.mods.goalpick; if (!p) return sec('모양', '', '<p>불러오는 중이에요.</p>');
    var now = p.now('us', v.cfg), s = p.read(v.cfg), no = !C.canFm(), L = [['base', C.themeId() ? '세트 모습' : '기본 GOAL']].concat(p.mine()).map(function (r) { return { id: r[0], name: r[1], own: true, wear: r[0] === now }; });
    var S = shelf('ovgoal', 9).filter(function (i) { return !i.own; });
    L.sort(function (a, b) { return b.wear - a.wear; });
    var html = L.map(function (i) { return tile(p.art('us', i.id, s), i.name, right(i), 'data-gpk="us" data-v="' + esc(i.id) + '"', i.wear, no); })
      .concat(S.map(function (i) { return tile(p.art('us', i.id, s), i.name.replace(/\s*골 띠$/, ''), right(i), 'data-ovsbuy="' + esc(i.key) + '"'); }));
    return sec('모양', more('ovgoal'), tiles(html, all)) +
      sec('먹혔을 때', '', foe(v, p, no));
  }
  function foe(v, p, no) {
    var now = p.now('foe', v.cfg), base = [['line', '얇은 한 줄'], ['grey', '회색'], ['club', '상대 팀 색'], ['off', '끄기']], mine = p.mine().filter(function (r) { return p.known(r[0]); });
    var h = seg(base, now, function (x) { return 'data-gpk="foe" data-v="' + x + '"'; }, no);
    if (mine.length) h += '<label class="ovs-pick">산 장면으로 <select data-ovsfoe="1"' + (no ? ' disabled' : '') + '><option value="">고르지 않음</option>' + mine.map(function (r) { return '<option value="' + esc(r[0]) + '"' + (r[0] === now ? ' selected' : '') + '>' + esc(r[1]) + '</option>'; }).join('') + '</select></label>';
    return h;
  }
  function setArt(id, part) {
    var a = Y.ovtArt && Y.ovtArt[id];
    if (!a && !asked[id] && /^[a-z]+$/.test(id) && !/^(base|muk)$/.test(id)) { asked[id] = 1; C.artLoad(/^(docu|tifo|tick)$/.test(id) ? 'ovtart8' : /^(medal|debut)$/.test(id) ? 'ovtart7' : /^(duel|frost)$/.test(id) ? 'ovtart6' : /^(term|note|pixel|knit)$/.test(id) ? 'ovtart5' : /^(isle|nova|fcut)$/.test(id) ? 'ovtart4' : /^(crst|hanji|pure|dlab|metro)$/.test(id) ? 'ovtart3' : /^(alley|snack|bill|groovy)$/.test(id) ? 'ovtart2' : /^(manga|arcade|depart|najeon|jersey)$/.test(id) ? 'ovtart' : 'ovckart'); }
    return '<i class="ovs-art">' + (a && a[part || 'ovtop'] ? '<img alt="" src="' + esc(a[part || 'ovtop']) + '">' : '<u></u>') + '</i>';
  }
  // the look of all pieces together: four free styles, the sets that are owned, the newest sets of the shop
  function setLooks(v) {
    var L = shelf('ovset', 6), worn = L.some(function (i) { return i.wear; }), cur = C.lookId(v.cfg && v.cfg.goallook), no = !C.canFm();
    var free = C.LOOKS.map(function (l) { var on = !worn && cur === l[0]; return [on, tile('<i class="ovs-art sty s-' + l[0] + '"><u></u></i>', l[1], on ? '<em class="ck">✓</em>' : '<em>무료</em>', 'data-ovkst="' + l[0] + '"', on, no)]; });
    var sets = L.map(function (i) { return [i.wear, tile(setArt(i.id), i.name.replace(/ 세트$/, ''), right(i), i.own ? 'data-ovkwear="' + esc(i.key) + '"' : 'data-ovsbuy="' + esc(i.key) + '"', i.wear)]; });
    var list = free.concat(sets).sort(function (a, b) { return b[0] - a[0]; }).map(function (r) { return r[1]; });
    return sec('모양 <span>모든 조각이 함께 바뀌어요</span>', more('ovset'), tiles(list, all));
  }
  // a piece can wear one of its own over the set
  function oneLook(k) {
    var cat = P[k][2], m = shop(), rows = m && cat && m.mine([cat])[cat] || [];
    if (rows.length < 2) return '';
    return sec('이 조각만 따로', '', chips(rows.map(function (r) { return [r.key, /\.base$/.test(r.key) ? '세트와 같게' : esc(r.name)]; }), function (x) { return rows.some(function (r) { return r.key === x && r.wear; }); }, function (x) { return 'data-ovkwear="' + esc(x) + '"'; }));
  }
  function time(v, k) {
    var r = timeRow(k); if (!r) return '';
    var n = C.timeOf(v, r);
    return sec(k === 'board' ? '넘어가는 시간' : '머무는 시간', '<b>' + n + '초</b>', seg(r[6].map(function (s, i) { return [s, C.PACE[i], s + '초']; }), n, function (x) { return 'data-ovktp="' + k + '" data-v="' + x + '"'; }, !C.canFm()));
  }
  function where(v, k) {
    return sec('보이는 곳', '', seg([['fm', 'FM 안', 'FM 화면에 바로 그려요. 더 가벼워요'], ['web', '야고비 창', 'FM 위에 뜨는 야고비 창으로 보여요']], C.side(v, k), function (x) { return 'data-ovkpc="' + k + '" data-v="' + x + '"'; }, !C.canFm()));
  }
  function place(v, k) {   // the places FM knows by name
    var L = C.FM[k] && C.FM[k][1] || []; if (L.length < 2) return '';
    var pc = C.piece(v.cfg, k), at = (k === 'scorer' ? pc.place7 : pc.place) || L[0], moved = C.moved().indexOf(k) >= 0 && v.resets.indexOf(k) < 0;
    return sec('자리', moved ? 'FM에서 옮긴 자리' : '그림에서 끌어도 돼요', seg(L.map(function (p) { return [p, C.PL[p]]; }), moved ? '' : at, function (x) { return 'data-ovkpl="' + k + '" data-v="' + x + '"'; }, !C.canFm()));
  }
  var SCALE = [[90, '작게'], [100, '보통'], [115, '크게']], BACK = '<button type="button" class="ovs-b" data-ovsback="1">처음 자리로</button>';
  function scale(v, k) { return seg(SCALE, field(v, 'pieces.' + k + '.scale', 100), put('pieces.' + k + '.scale'), !C.canFm()); }

  // ---- the right side ----
  function panel(v) {
    var k = sel, d = P[k], no = !C.canFm(), on = isOn(v, k), h = '', c = C.K();
    var opt = function (n, rows) { return seg(rows, c.cur(n), function (x) { return 'data-ovko="' + n + '" data-v="' + x + '"'; }); };
    if (k === 'on') {
      h = sec('자리', '그림에서 끌어도 돼요', opt('pl.chat', C.DET.on[1][0][2].map(function (r) { return [r[0], r[1].replace('가운데', '중간')]; }))) + sec('크기', Math.round((+(C.saved('yagobi.ovzoom') || {}).chat || 1) * 100) + '%', opt('sz.chat', [['s', '작게'], ['m', '보통'], ['l', '크게']])) +
        sec('채팅 줄', '', c.cur('ovn') === '2' ? '<p>최근 두 줄만 보여요.</p>' : opt('ovn', C.DET.on[1][1][2])) + sec('투명도', c.cur('op') === '1' ? '유리처럼' : c.cur('op') + '% · 연할수록 FM 화면이 비쳐요', opt('op', C.DET.all[1][0][2])) + sec('보이는 때', '', opt('when', C.DET.all[1][1][2])) +
        '<div class="ovs-more2">' + go('chat', '비서 사진과 말투, 조건 알림 ›') + '</div>';
    } else if (k === 'board') {
      var keep = C.stageGet('yagobi.board.keep') === 'on', old = function (n, d) { return field(v, 'pieces.board.' + n, field(v, 'pieces.info.' + n, d)); }, sq = old('gsq', false) === true;   // board-old-v1: as FM reads it
      h = time(v, k) + where(v, k) +
        sec('보이는 때', '', seg([['', '새 소식 때만'], ['on', '계속 켜 두기']], keep ? 'on' : '', function (x) { return 'data-ovkkeep="' + x + '"'; })) +
        '<section class="ovs-fl">' + flip('큰 순간만 보기', '골과 퇴장 때만 나와요', 'data-ovkboard="gsq" data-v="' + (sq ? 0 : 1) + '"', sq, no) +
        flip('골 · 퇴장 띠', '그때 6초 동안 나와요', toggle('pieces.board.gstrip', old('gstrip', true)), old('gstrip', true), no) +
        flip('실시간 순위표', '정보판이 순위표도 보여줘요', toggle('pieces.board.table', old('table', true)), old('table', true), no) + '</section>' +
        sec('정보판 카드', '', '<div class="ovs-fl">' + boardCardRows(v).map(function (r) { return flip(r[1], r[2], r[4], r[3], r[7]); }).join('') + '</div>') + dodge(v);
    } else if (k === 'cap') {
      var web = C.side(v, 'cap') === 'web', only = C.side(v, 'cap') !== C.side(v, 'board'), chat = web && C.stageGet('yagobi.stage.cap') === 'chat', now = chat ? 'chat' : C.capOne(v) ? 'one' : C.capSplit(v) ? 'solo' : 'board';
      var L = [['board', '정보판 아래']].concat(!web && !only ? [['one', '정보판에 합치기']] : [], [['solo', '따로']], web ? [['chat', '팬 채팅 맨 위']] : []);
      h = time(v, k) + sec('말하는 때', '', seg([['off', '끔'], ['goal', '골만'], ['normal', '보통'], ['often', '자주'], ['chatty', '수다']], C.coachFreq(), function (x) { return 'data-ovsfreq="' + x + '"'; })) + where(v, k) + sec('자리', '', seg(only ? L.filter(function (r) { return r[0] !== 'board'; }) : L, now, function (x) { return 'data-ovkcap="' + x + '"'; }, no)) + dodge(v) + '<div class="ovs-more2">' + go('chat', '비서 사진과 말투, 조건 알림 ›') + '</div>';
    } else if (k === 'scorer') {
      h = time(v, k) + where(v, k) + (C.side(v, k) === 'fm' ? place(v, k) + sec('크기', '', scale(v, k)) : '') +
        '<section class="ovs-fl">' + flip('시즌 골 · 도움', '', toggle('pieces.scorer.season', field(v, 'pieces.scorer.season', true)), field(v, 'pieces.scorer.season', true), no) + '</section>' + dodge(v);
    } else if (k === 'goal') {
      var z = C.goalZoom();
      h = time(v, k) + sec('크기와 자리', z + '%', '<div class="ovs-row">' + seg([[80, '작게'], [100, '보통'], [130, '크게']], z, function (x) { return 'data-ovssize="' + x + '"'; }, no) + '<button type="button" class="ovs-b" data-ovkgz="reset"' + (no ? ' disabled' : '') + '>처음 자리로</button></div>');
    } else if (k === 'info' || k === 'pp') {
      var at = C.recAt(v, k), pc = 'pieces.pp.';
      h = sec('자리', '', seg([['chat', '채팅 위', '팬 채팅이 켜져 있을 때 채팅 위에 보여요'], ['solo', 'FM 안에 따로']], at, function (x) { return 'data-ovkrec="' + k + '" data-v="' + x + '"'; }, no && at !== 'solo')) +
        (at === 'chat' && !C.checked(v, 'on') ? '<p>팬 채팅이 꺼져 있어서 지금은 안 보여요.</p>' : '') + (k === 'info' && at === 'solo' ? place(v, k) : '');
      if (k === 'pp') h = h + (at === 'solo' ? sec('크기', '', scale(v, k)) +
        sec('순서', '', seg([['pos', '포지션순'], ['rat', '평점순']], field(v, pc + 'sort', 'pos'), put(pc + 'sort'), no)) +
        sec('지친 선수 빨간색', '', seg([[0, '끔'], [60, '60%'], [65, '65%'], [70, '70%'], [75, '75%']], field(v, pc + 'tired', 70), put(pc + 'tired'), no)) +
        '<section class="ovs-fl">' + [['team', '팀 기록 한 줄', true], ['hurt', '접은 판에 다친 선수', true], ['cards', '접은 판에 카드 받은 선수', true], ['bench', '후보도 펼쳐 두기', false]].map(function (r) { var x = field(v, pc + r[0], r[2]) === true; return flip(r[1], '', toggle(pc + r[0], x), x, no); }).join('') + '</section>' +
        '<div class="ovs-more2">' + go('fm', '보일 칸과 순서 바꾸기 ›') + '</div>' : '');
    } else if (k === 'cast') {
      h = sec('자리와 크기', '', '<p>경기 중에 그래픽 위에 마우스를 올리면 끌어서 옮기고, 모서리로 크기를 바꿀 수 있어요. 아래의 배치 바꾸기를 누르면 예시를 띄워 미리 맞출 수 있어요.</p>') +
        '<div class="ovs-more2"><button type="button" class="ovs-ln" data-ovstab="see" data-g="shot">어떤 것을 볼지 고르기 ›</button></div>';
    } else if (k === 'mo') {
      h =         sec('크기와 자리', 'FM에서 끌어 옮겨요', '<div class="ovs-row">' + seg([['s', '작게'], ['m', '보통'], ['f', '전체 화면']], C.moSize(v), function (x) { return 'data-ovkmz="' + x + '"'; }, no) + '<button type="button" class="ovs-b" data-ovkmr="1"' + (no ? ' disabled' : '') + '>처음 자리로</button></div>');
    } else if (k === 'subcard') h = '<section class="ovs-fl">' + flip('상대 교체도 보기', '', toggle('pieces.subcard.theirs', field(v, 'pieces.subcard.theirs', true)), field(v, 'pieces.subcard.theirs', true), no) + '</section>';
    else if (k === 'notice') { var kinds = field(v, 'pieces.notice.kinds', ['inj', 'trf', 'rec', 'con']); h = sec('알릴 소식', '', chips([['inj', '부상'], ['trf', '이적'], ['rec', '경기 · 기록'], ['con', '계약']], function (x) { return kinds.indexOf(x) >= 0; }, function (x) { return put('pieces.notice.kinds')(kinds.indexOf(x) >= 0 ? kinds.filter(function (y) { return y !== x; }) : kinds.concat(x)); }, no)) + time(v, k) + place(v, k); }
    else h = time(v, k) + place(v, k);
    h = see(v, k, h);
    var play = k === 'goal' || k === 'scorer' || k === 'cap', ar = C.arranging();
    return '<header><div><h3>' + d[0] + '</h3>' + sw(v, k, on) + '</div><p>' + (locked(k) ? 'FM이 켜져 있어야 바꿀 수 있어요. 지금은 팬 채팅만 돼요.' : d[1]) + '</p></header><div class="ovs-sc">' + h + '</div>' +
      '<footer>' + (play ? '<button type="button" class="ovs-go" data-ovsplay="1">' + (playing() ? '■ 멈추기' : '▶ 득점 예시 보기') + '</button>' : '') +
      (k === 'recap' || k === 'cast' && no ? '' : '<button type="button" class="ovs-b' + (play ? '' : ' wide') + '" data-ovkar="1" title="바꿀 것을 누르세요. 끌어서 옮기고 모서리로 크기를 바꿔요">' + (ar ? '다 됐어요' : '배치 바꾸기') + '</button>') + '</footer>';
  }
  // see-v1: how much of the piece is seen, right after its size and place
  function see(v, k, h) {
    var ids = C.seeIds(v, k); if (!ids) return h;
    var now = C.seeOf(v, k), web = ids[0] === 'yagobi.stage.op', known = !now || C.SEE.some(function (r) { return +r[0] === now; });
    var one = sec('투명도', web ? '야고비 창에 뜬 것이 함께 바뀌어요' : ids[0] === 'subcard' ? '교체, 퇴장, 짧은 알림, 경기 카드가 함께 바뀌어요' : k === 'cap' && ids[0] === 'board' ? '정보판과 함께 바뀌어요' : known ? '연할수록 FM 화면이 비쳐요' : '지금 진하기 ' + now + '%',
      seg(C.SEE, now, function (x) { return 'data-ovksee="' + k + '" data-v="' + x + '"'; }, !web && !C.canFm()));
    var at = Math.max(h.lastIndexOf('<h4>크기'), h.lastIndexOf('<h4>자리')); at = at < 0 ? -1 : h.indexOf('</section>', at);
    return at < 0 ? h + one : h.slice(0, at + 10) + one + h.slice(at + 10);
  }
  function dodge(v) { return C.lookMode(v) === 'fm' ? '' : sec('다른 것과 겹칠 때', '', seg([['on', '빈자리로 비키기'], ['off', '그대로 두기']], C.stageGet('yagobi.stage.dodge') === 'off' ? 'off' : 'on', function (x) { return 'data-ovkdg="' + x + '"'; })); }
  function go(to, name) { return '<button type="button" class="ovs-ln" data-ovsset="' + to + '">' + name + '</button>'; }
  function lookRow(cat) {
    var L = shelf(cat, 6); if (!L.length) return '';
    var m = shop(), base = m.mine([cat])[cat] || [], bare = !L.some(function (i) { return i.wear; });
    return sec('모양', more(cat), tiles([tile('', '기본', bare ? '<em class="ck">✓</em>' : '<em>무료</em>', 'data-ovkwear="' + cat + '.base"', bare, !base.length)].concat(L.map(function (i) {
      return tile('', i.name, right(i), i.own ? 'data-ovkwear="' + esc(i.key) + '"' : 'data-ovsbuy="' + esc(i.key) + '"', i.wear); })), all));
  }
  function momentLooks(cat) {
    var L = shelf(cat, 3), bare = !L.some(function (i) { return i.wear; });
    if (!shop()) return '<p>불러오는 중이에요.</p>';
    return '<div class="ovs-ts">' + (bare ? '' : tile('<i class="ovs-art tx">끄기</i>', '없음', '<em>무료</em>', 'data-ovkwear="' + cat + '.base"')) + L.slice(0, Math.max(3, L.filter(function (i) { return i.own; }).length) - (bare ? 0 : 1)).map(function (i) {
      return tile('<i class="ovs-art"><canvas data-mo="' + esc(i.id) + '"></canvas></i>', i.name, right(i), i.own ? 'data-ovkwear="' + esc(i.key) + '"' : 'data-ovsbuy="' + esc(i.key) + '"', i.wear); }).join('') + '</div>';
  }

  // ---- the picture ----
  function sw(v, k, on) {
    var no = locked(k) || k === 'mo' && !get('yagobi.moments'), attr = k === 'cast' ? 'data-ovkcast="' + (on ? 'none' : 'all') + '"' : k === 'mo' ? 'data-ovsmo="' + (on ? 0 : 1) + '"' : 'data-ovkm="' + k + '"';
    return '<button type="button" class="ovs-swb' + (on ? ' on' : '') + '" role="switch" aria-checked="' + on + '" aria-label="' + P[k][0] + '" ' + attr + (no ? ' disabled' : '') + '><i class="ovs-sw"></i></button>';
  }
  var AT = { tl: [2, 16], tc: [36, 15], tr: [71, 16], bl: [2, 66] };
  function box(v, k) {   // left, top, width, height in % of the picture
    var fm = C.side, one = C.capOne(v), split = C.capSplit(v), pc = C.piece(v.cfg, k), b;
    if (k === 'board') return one ? [31, 14, 38, 17] : [33, 14, 34, 13];
    if (k === 'cap') return one ? null : split ? [31, 81, 38, 10] : [33, 28, 34, 9];
    if (k === 'goal') { var z = C.goalZoom() / 100, w = Math.min(70, 40 * z); return [50 - w / 2, 52 - w * .27, w, w * .54]; }
    if (k === 'scorer') { b = fm(v, k) === 'fm' ? AT[pc.place7 || pc.place] || AT.tl : AT.tl; return [b[0], b[1] + (b === AT.tc ? 14 : 2), 28, 25]; }
    if (k === 'on') { var p = C.K().cur('pl.chat'), f = /^free:([\d.]+):([\d.]+)$/.exec(p), s = { s: .85, l: 1.18 }[C.K().cur('sz.chat')] || 1, cw = 25 * s, ch = cw * 1.18; b = f ? [+f[1] * 100, 11 + f[2] * 89] : p === 'tl' ? [2, 16] : p === 'tr' ? [98 - cw, 16] : [98 - cw, 97 - ch]; return [Math.max(0, Math.min(100 - cw, b[0])), Math.max(11, Math.min(99 - ch, b[1])), cw, ch]; }
    if (own(C.REC, k)) { if (C.recAt(v, k) !== 'solo') { if (!C.checked(v, 'on')) return null; b = box(v, 'on'); return k === 'info' ? [b[0], b[1] + b[3] * .16, b[2], b[3] * .14] : [b[0], b[1] + b[3] * .3, b[2], b[3] * .22]; } b = k === 'info' ? AT[pc.place] || AT.tr : [71, 38]; return [b[0], b[1], 25, k === 'info' ? 18 : 24]; }
    if (k === 'cast') return [38, 66, 24, 11];
    if (k === 'mo') return [24, 26, 52, 48];
    if (k === 'subcard') return [2, 70, 26, 12];
    if (k === 'pktrack') return [35, 66, 30, 11];
    b = AT[pc.place] || AT.tr; return [b[0], b[1], 26, k === 'mcard' ? 20 : 11];
  }
  function real(id, live, foeSide) { var y = /^s\d\d$/.test(id) ? +id.slice(1) : -1; return '<canvas data-gx="' + (y >= 0 ? 'sea" data-season="' + y + '/' + ('0' + (y + 1) % 100).slice(-2) : esc(id)) + '" data-gxn="' + (foeSide ? 2 : 0) + '"' + (live ? ' data-live="1"' : '') + '></canvas>'; }
  function face(v, k) {
    if (own(C.REC, k) && C.recAt(v, k) !== 'solo') return '';   // drawn by the chat's own picture
    if (k === 'goal') {
      var p = Y.mods.goalpick, now = p && p.now('us', v.cfg), id = now === 'base' ? C.themeId() : now;
      if (p && id && id !== 'off' && p.known(id)) return real(id, playing());
      return p ? p.art('us', 'base', p.read(v.cfg)).replace('viewBox="0 0 206 104"', 'viewBox="0 34 206 42"').replace(' slice', ' meet') : '';
    }
    if (k === 'mo') { var w = (get('yagobi.moments') || '').match(/(?:win|cup|mom|save)-([a-z0-9]+)/) || (shelf('fxwin', 1)[0] ? [0, shelf('fxwin', 1)[0].id] : null); return w ? '<canvas data-mo="' + esc(w[1]) + '"></canvas>' : ''; }
    if (k === 'cast') return '<div class="ovs-ph">' + (C.castOn(v).slice(0, 3).map(function (x) { var n = ''; C.CAST.forEach(function (g) { g[1].forEach(function (r) { if (r[0] === x) n = r[1]; }); }); return n; }).join(' · ') || '중계 그래픽') + '</div>';
    var a = C.picOf(v, k);
    return a ? '<img alt="" draggable="false" src="' + esc(a[0]) + '">' : '<div class="ovs-ph">' + P[k][0] + '</div>';
  }
  function canDrag(v, k) { return k === 'on' || C.canFm() && (C.FM[k] && C.FM[k][1].length > 1) && (k !== 'scorer' || C.side(v, k) === 'fm') && (!own(C.REC, k) || C.recAt(v, k) === 'solo' && k === 'info'); }
  function picture(v) {
    var h = '<div class="ovs-pic' + (playing() ? ' play' : '') + '"><div class="ovs-fmbar"><span>FM 점수판</span><span>FM 버튼</span></div><svg class="ovs-ln2" viewBox="0 0 100 56" preserveAspectRatio="none" aria-hidden="true"><path d="M4 8H96V53H4zM50 8V53M4 19H16V42H4M96 19H84V42H96"/></svg>';
    MAIN.concat(RARE).forEach(function (k) {
      var pick = sel === k, on = isOn(v, k); if (k === 'recap' || k === 'goal' && sel === 'mo' || !pick && (!on || k === 'cast' || RARE.indexOf(k) >= 0 || own(C.REC, k) && C.recAt(v, k) !== 'solo')) return;
      var b = box(v, k); if (!b) return;
      h += '<div class="ovs-p p-' + k + (pick ? ' sel' : '') + (on ? '' : ' off') + (canDrag(v, k) ? ' mv' : '') + '" role="button" tabindex="0" aria-label="' + P[k][0] + ' 고르기" data-ovssel="' + k + '" style="left:' + b[0].toFixed(2) + '%;top:' + b[1].toFixed(2) + '%;width:' + b[2].toFixed(2) + '%;height:' + b[3].toFixed(2) + '%' + (C.seeOf(v, k) % 100 ? ';--see:' + C.seeOf(v, k) / 100 : '') + '">' + face(v, k) + (pick ? '<em>' + P[k][0] + (on ? '' : ' · 꺼짐') + '</em>' : '') + '</div>';
    });
    return h + '</div>';
  }
  function chip(v, k) { var on = isOn(v, k); return '<div class="ovs-c' + (sel === k ? ' sel' : '') + (on ? '' : ' off') + '"><button type="button" class="ovs-cn" data-ovssel="' + k + '" aria-pressed="' + (sel === k) + '"><b>' + P[k][0] + '</b><small>' + esc(state(v, k)) + '</small></button>' + sw(v, k, on) + '</div>'; }
  function page(v) {
    var none = !C.total(v), no = !C.canFm(), open = rare || RARE.indexOf(sel) >= 0, body;
    var head = '<div class="ovs-h"><h2>경기 화면 설정</h2><nav class="ovs-tb" role="tablist">' + [['see', '볼 것'], ['look', '모양'], ['place', '자리와 크기']].map(function (r) { return '<button type="button" role="tab" data-ovstab="' + r[0] + '" class="' + (tab === r[0] ? 'on' : '') + '" aria-selected="' + (tab === r[0]) + '">' + r[1] + '</button>'; }).join('') + '</nav>' +
      '<span class="ovs-msg" role="status">' + esc(C.loading() ? '불러오는 중이에요' : no ? 'FM이 켜지면 전부 바꿀 수 있어요' : C.S.msg || '') + '</span><button type="button" class="ovs-b" data-ovsundo="1"' + (undo.length ? '' : ' disabled') + '>↶ 되돌리기</button>' +
      '<button type="button" class="ovs-b" data-ovkall="' + (none ? 'on' : 'off') + '"' + (C.loading() ? ' disabled' : '') + '>' + (none ? '다시 켜기' : '전부 끄기') + '</button><button type="button" class="ovs-x" data-ovkx="1" aria-label="닫기">✕</button></div>';
    if (tab === 'see') return head + (grp ? single(v) : home(v));
    if (tab === 'look') return head + lookPage(v);
    all = false;
    body = '<div class="ovs-m"><div class="ovs-l">' + picture(v) + '<div class="ovs-cs">' + MAIN.map(function (k) { return chip(v, k); }).join('') + '</div>' +
      '<button type="button" class="ovs-f" data-ovsrare="1" aria-expanded="' + open + '"><span><b>가끔 쓰는 것</b> · 승리 장면, 교체 카드, 승부차기, 경기 카드, 짧은 알림</span><em>' + (open ? '접기 ▴' : '펼치기 ▾') + '</em></button>' + (open ? '<div class="ovs-cs">' + RARE.map(function (k) { return chip(v, k); }).join('') + '</div>' : '') +
      '<div class="ovs-rs"><span>표시 항목·시간·투명도·골 크기를 초기화해요. 정보판 크기와 직접 옮긴 자리는 유지해요.</span><button type="button" class="ovs-b" data-ovsfirst="1"' + (no ? ' disabled' : '') + ' title="표시 항목과 시간, 투명도, 미리 정한 자리와 골·카드 크기를 처음으로 돌려요. 직접 옮긴 자리와 정보판 크기, 산 모양은 그대로예요.">처음 값으로</button></div></div><aside class="ovs-r">' + panel(v) + '</aside></div>';
    return head + body;
  }

  // ---- drawing ----
  function draw() {
    var w = host && host.querySelector('.ovs-w'); if (!w || drag) return;
    var f = document.activeElement, q = '', keep = {};
    if (f && w.contains(f)) [].forEach.call(f.attributes, function (a) { if (/^data-(ovk|ovs|gpk|v$)/.test(a.name)) q += '[' + a.name + '="' + String(a.value).replace(/["\\]/g, '\\$&') + '"]'; });
    ['.ovs-l', '.ovs-sc', '.ovs-m', '.ovs-hm', '.ovs-hl', '.ovs-one', '.ovs-lk'].forEach(function (s) { var n = w.querySelector(s); if (n) keep[s] = n.scrollTop; });
    var html = page(C.current()); if (w.__h === html) return; w.__h = html;
    w.innerHTML = html;
    Object.keys(keep).forEach(function (s) { var n = w.querySelector(s); if (n) n.scrollTop = keep[s]; });
    if (q) try { var n = w.querySelector(q); if (n) n.focus({ preventScroll: true }); } catch (e) { }
    paint(w);
  }
  function paint(w) {
    var d = Y.state && Y.state.data, en = field(C.current(), 'pieces.goal.lang', 'ko') === 'en';
    if (w.querySelector('canvas[data-gx]')) Y.loadMod('goalfx', function () { if (host && w.isConnected) Y.mods.goalfx.shop(w, d, en); });
    if (w.querySelector('canvas[data-shot]')) { if (Y.mods.ovshots) Y.mods.ovshots.still(w); else Y.loadMod('ovshots', function () { if (host && w.isConnected) { w.__h = ''; draw(); } }); }
    if (w.querySelector('canvas[data-mo]')) Y.loadMod('momentfx', function () { if (host && w.isConnected) Y.mods.momentfx.shop(w, d, en); });
  }
  function playing() { return playAt && Date.now() - playAt < 7000; }
  function play(on) { clearTimeout(playT); playAt = on ? Date.now() : 0; if (on) playT = setTimeout(function () { playAt = 0; draw(); }, 7050); }

  // ---- ↶ 되돌리기: what one press changed, field by field ----
  function flat(o, at, out) { Object.keys(o || {}).forEach(function (k) { var x = o[k], p = at ? at + '.' + k : k; if (C.obj(x)) flat(x, p, out); else out[p] = x; }); return out; }
  function snap() {
    var v = C.current(), m = shop(), worn = {}, ls = {};
    if (m) try { var a = m.mine(WEARS); Object.keys(a).forEach(function (c) { a[c].forEach(function (r) { if (r.wear) worn[c] = r.key; }); }); } catch (e) { }
    LS.forEach(function (k) { ls[k] = get(k); });
    return { cfg: v.cfg ? flat(JSON.parse(JSON.stringify(v.cfg)), '', {}) : null, ls: ls, worn: worn, z: C.goalZoom(), see: C.sees(v), on: C.web(v, 'on') };
  }
  function remember(a) {
    var b = snap(), step = { put: [], ls: [], worn: [], z: a.z !== b.z ? a.z : 0, see: null, on: a.on !== b.on ? a.on : null };
    if (a.cfg && b.cfg) Object.keys(Object.assign({}, a.cfg, b.cfg)).forEach(function (k) { if (JSON.stringify(a.cfg[k]) !== JSON.stringify(b.cfg[k])) step.put.push([k, a.cfg[k]]); });
    Object.keys(b.see).forEach(function (k) { if ((a.see[k] || 100) !== b.see[k]) { step.see = step.see || {}; step.see[k] = a.see[k] || 100; } });
    LS.forEach(function (k) { if (a.ls[k] !== b.ls[k]) step.ls.push([k, a.ls[k]]); });
    Object.keys(a.worn).forEach(function (c) { if (a.worn[c] !== b.worn[c]) step.worn.push(a.worn[c]); });
    if (step.put.length || step.ls.length || step.worn.length || step.z || step.see || step.on !== null) { undo.push(step); if (undo.length > 20) undo.shift(); }
  }
  function back() {
    var s = undo.pop(), m = shop(); if (!s) return;
    s.ls.forEach(function (r) { try { if (r[1] == null) localStorage.removeItem(r[0]); else localStorage.setItem(r[0], r[1]); } catch (e) { } });
    if (m) s.worn.forEach(function (k) { m.wear(k, true); });
    if (s.on !== null || s.ls.length) C.K().set('on', s.on !== null ? s.on : C.K().is('on'));   // the chat window hears of it
    s.ls.forEach(function (r) { if (r[0] === 'yagobi.ovckprev') C.store(r[0], r[1] == null ? null : JSON.parse(r[1])); });
    if (C.canFm()) { var op = {}; if (s.put.length) op.put = s.put; if (s.z) op.goalSize = s.z; if (s.see) op.see = s.see; if (op.put || op.goalSize || op.see) { C.schedule(op, true); C.timeMirror(C.current()); } }
  }
  function first() {   // Only reset fields that snap() and back() can restore.
    var v = C.current(), o = C.S;
    if (C.preOf(v) !== 'std') { var b = document.createElement('i'); b.setAttribute('data-ovkpre', 'std'); C.act(b); }
    var tm = {}, f = []; C.TIMES.forEach(function (r) { tm[r[0]] = null; });
    ['scorer.place', 'scorer.place7', 'scorer.scale', 'scorer.season', 'info.place', 'mcard.place', 'notice.place', 'notice.kinds', 'subcard.theirs', 'board.gsq', 'board.gstrip', 'board.table', 'pp.scale', 'pp.alpha', 'pp.sort', 'pp.tired', 'pp.team', 'pp.hurt', 'pp.cards', 'pp.bench'].forEach(function (k) { f.push(['pieces.' + k, /^board/.test(k) && field(v, 'pieces.info.' + k.slice(6), null) != null ? k !== 'board.gsq' : undefined]); });   // board-old-v1: an old value under info would show through
    var whole = {}; Object.keys(C.sees(v)).forEach(function (k) { whole[k] = 100; });
    var op = { put: f, time: tm, mo: { castless: '', castslow: '', mooff: '', mosize: 'm' }, see: whole };
    // goalReset also forgets a drag. Only the GOAL size has a matching setter in FM.
    if (C.goalZoom() !== 100) { o.gz = 100; op.goalSize = 100; }
    C.schedule(op, true);
    C.timeMirror(C.current()); C.stageDel(['yagobi.board.keep', 'yagobi.stage.dodge', 'yagobi.stage.op'].concat(cardKeys));
  }
  function toShop(key) { var c = key.split('.')[0]; C.close(); try { Y.shop.open(key.indexOf('.') > 0 ? key : c); } catch (e) { } }
  function toSet(k) { C.close(); try { Y.openSettings(k === 'fm' ? 'infmset' : 'match'); } catch (e) { } }

  function click(e) {
    var t = e.target, el; if (!t.closest) return;
    if (t === host) { C.close(); return; }
    if (drag && drag.done) return;
    if ((el = t.closest('[data-ovssel]')) && !t.closest('.ovs-swb')) { var k = el.getAttribute('data-ovssel'); if (k !== sel) { sel = k; all = false; var sc = host.querySelector('.ovs-sc'); if (sc) sc.scrollTop = 0; } draw(); if (window.innerWidth < 1000 && t.closest('.ovs-cs')) { var r = host.querySelector('.ovs-r'); if (r) r.scrollIntoView({ block: 'start' }); } return; }
    if (t.closest('[data-ovsundo]')) { back(); draw(); return; }
    if ((el = t.closest('[data-ovstab]'))) { tab = el.getAttribute('data-ovstab'); grp = el.getAttribute('data-g') || ''; filt = ''; draw(); return; }
    if ((el = t.closest('[data-ovsopen]'))) { var from = grp; grp = el.getAttribute('data-ovsopen'); filt = ''; draw(); var top = host.querySelector('.ovs-one') || host.querySelector('.ovs-hl'), to = host.querySelector(grp ? '.ovs-hd .ovs-b' : '[data-ovsopen="' + from + '"]'); if (grp) top.scrollTop = 0; if (to) to.focus({ preventScroll: !!grp }); return; }
    if ((el = t.closest('[data-ovsfilt]'))) { filt = el.getAttribute('data-ovsfilt'); draw(); return; }
    if ((el = t.closest('[data-ovslook]'))) { look = el.getAttribute('data-ovslook'); draw(); var ls = host.querySelector('.ovs-lk .ovs-sc'); if (ls) ls.scrollTop = 0; return; }
    if (t.closest('[data-ovsseen]')) { allSeen = !allSeen; draw(); return; }
    if ((el = t.closest('[data-ovsplayit]'))) { var cv = el.querySelector('canvas'); if (cv && Y.mods.ovshots) Y.mods.ovshots.play(cv); return; }
    if (t.closest('[data-ovsrare]')) { rare = !(rare || RARE.indexOf(sel) >= 0); if (!rare && RARE.indexOf(sel) >= 0) sel = 'goal'; draw(); return; }
    if (t.closest('[data-ovsall]')) { all = !all; draw(); return; }
    if (t.closest('[data-ovsplay]')) { play(!playing()); draw(); return; }
    if ((el = t.closest('[data-ovsbuy]'))) { toShop(el.getAttribute('data-ovsbuy')); return; }
    if ((el = t.closest('[data-ovsshop]'))) { toShop(el.getAttribute('data-ovsshop')); return; }
    if ((el = t.closest('[data-ovsset]'))) { toSet(el.getAttribute('data-ovsset')); return; }
    if (t.closest('[data-ovkx]')) { C.close(); return; }
    var b = t.closest('button'); if (!b || b.disabled) return;
    var was = snap(), done = true;
    if (b.hasAttribute('data-ovsfreq')) C.coachFreq(b.getAttribute('data-ovsfreq'));
    else if (b.hasAttribute('data-ovsfirst')) first();
    else if (b.hasAttribute('data-ovsput')) { if (C.canFm()) C.schedule({ put: [[b.getAttribute('data-ovsput'), JSON.parse(b.getAttribute('data-v'))]] }, true); }
    else if (b.hasAttribute('data-ovscard')) toggleCard(b.getAttribute('data-ovscard'));
    else if (b.hasAttribute('data-ovsgrp')) {
      var groupId = b.getAttribute('data-ovsgrp'), amount = b.getAttribute('data-v');
      C.grpSet(C.current(), groupId, amount);
      if (groupId === 'board' && amount === 'all') C.stageDel(cardKeys);
    }
    else if (b.hasAttribute('data-ovscast')) C.castHow(C.current(), b.getAttribute('data-ovscast'), b.getAttribute('data-v'));
    else if (b.hasAttribute('data-ovspop')) C.popSet(b.getAttribute('data-ovspop'), !popOn(b.getAttribute('data-ovspop')));
    else if (b.hasAttribute('data-ovssize')) { C.S.gz = +b.getAttribute('data-ovssize'); C.schedule({ goalSize: C.S.gz }, true); }
    else if (b.hasAttribute('data-ovsmo')) C.schedule({ mo: { mooff: b.getAttribute('data-ovsmo') === '1' ? '' : C.MO.map(function (r) { return r[0]; }).join(',') } }, true);
    else done = C.act(b);
    if (!host) return;
    if (done) { if (!b.hasAttribute('data-ovkar')) remember(was); draw(); }
  }
  function change(e) {
    var t = e.target; if (!t.hasAttribute || !t.hasAttribute('data-ovsfoe')) return;
    var p = Y.mods.goalpick, was = snap(); if (!p || !C.canFm()) return;
    var r = p.patch(C.current().cfg, 'foe', t.value || 'line'); C.schedule(Object.assign({ goal: r.goal }, r.goal.on ? { master: true, prev: null } : {}), true); remember(was); draw();
  }
  // ---- moving a piece in the picture: the chat goes anywhere, a piece inside FM goes to the nearest of its places ----
  function down(e) {
    var el = e.button === 0 && e.target.closest && e.target.closest('.ovs-p'); if (!el) return;
    var k = el.getAttribute('data-ovssel'), v = C.current(); if (!canDrag(v, k)) return;
    var pic = el.parentNode.getBoundingClientRect(), r = el.getBoundingClientRect();
    drag = { el: el, k: k, x: e.clientX, y: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, pic: pic, w: r.width, h: r.height, on: false };
    e.preventDefault(); el.focus({ preventScroll: true });
  }
  function move(e) {
    if (!drag || drag.done) return;
    if (!drag.on && Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) < 6) return;
    drag.on = true; var P0 = drag.pic, top = P0.height * .11;
    drag.l = Math.max(0, Math.min(P0.width - drag.w, e.clientX - drag.dx - P0.left)); drag.t = Math.max(top, Math.min(P0.height - drag.h, e.clientY - drag.dy - P0.top));
    drag.el.style.left = drag.l / P0.width * 100 + '%'; drag.el.style.top = drag.t / P0.height * 100 + '%'; drag.el.classList.add('go');
  }
  function up() {
    var g = drag; if (!g || g.done) return;
    if (!g.on) { drag = null; return; }
    g.done = 1; sel = g.k; var was = snap(), v = C.current(), x = g.l / g.pic.width, y = (g.t / g.pic.height - .11) / .89;
    if (g.k === 'on') C.K().opt('pl.chat', 'free:' + Math.min(1, x).toFixed(4) + ':' + Math.max(0, Math.min(1, y)).toFixed(4));
    else { var to = C.FM[g.k][1].map(function (p) { var a = AT[p]; return [Math.abs(a[0] / 100 - x) + Math.abs(a[1] / 100 - g.t / g.pic.height), p]; }).sort(function (a, b) { return a[0] - b[0]; })[0][1]; C.schedule({ place: g.k, value: to }, true); }
    remember(was);
    setTimeout(function () { drag = null; var w = host && host.querySelector('.ovs-w'); if (w) { w.__h = ''; draw(); } }, 0);   // after the click this release makes
  }
  function key(e) {
    if (!host || host !== document.querySelector('.ovs')) return;
    var p = e.target.closest && e.target.closest('.ovs-p');
    if (p && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); p.click(); return; }
    if (e.key === 'Tab') { var L = [].filter.call(host.querySelectorAll('button:not(:disabled),select,[tabindex="0"]'), function (n) { return n.offsetParent; }), a = L[0], z = L[L.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
  }

  function css() {
    if (document.getElementById('ovsCss')) return;
    var l = document.createElement('link'); l.id = 'ovsCss'; l.rel = 'stylesheet'; l.href = '/v6-ovstudio.css?b=' + encodeURIComponent(window.BUILD_TAG || ''); document.head.appendChild(l);
  }
  function open(el, piece) {
    css(); host = el; undo = []; all = false; play(false); tab = 'see'; grp = filt = ''; allSeen = false; if (piece && P[piece]) { sel = piece; tab = 'place'; }
    el.addEventListener('click', click); el.addEventListener('change', change); el.addEventListener('pointerdown', down); el.addEventListener('keydown', key);
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
    draw(); var x = el.querySelector('.ovs-x'); if (x) x.focus({ preventScroll: true });
    if (!busy) { busy = 1; Y.loadMod('goalpick', function () { draw(); Y.mods.goalpick.ready(draw); }); } else if (Y.mods.goalpick) Y.mods.goalpick.ready(draw);
  }
  function stop() { host = null; drag = null; play(false); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); }
  Y.mods.ovstudio = { open: open, draw: draw, stop: stop };
})();
