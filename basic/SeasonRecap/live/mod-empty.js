/* 야고비 7 · 기록이 아직 없는 화면 (em-one-v1, jacob 12-23 "좋다" on 시안 6). One look for a page that has nothing to show yet:
   what fills it and when on the left, a quiet outline of what will be here on the right, one or two buttons to go on.
   page(kind, d)  kind = analysis (매치센터 › 경기 분석) · trend (분석실 › 시즌 흐름) · stamps (원정 도장판) · press (기자회견).
   over(d) = 매치센터 › 다음 경기 once the season is played out.
   Drawn only while the page is empty; no timer, no storage, no picture files. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.empty) return;
  var E = Y.esc;
  var CSS = '.em1{container-type:inline-size;grid-column:1/-1;width:100%}.em1-g{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.8fr);gap:56px;align-items:center;min-height:min(calc(100vh - 320px),900px)!important;padding:18px 22px;color:var(--ink)}'
    + '.em1.em1 .em1-g h2{margin:0 0 12px;font-size:clamp(26px,2.6cqw,42px);line-height:1.25;font-weight:850;color:var(--ink)}.em1.em1 .em1-g p{margin:0 0 20px;font-size:17px;line-height:1.6;color:var(--muted);word-break:keep-all}'
    + '.em1 ol{list-style:none;margin:0 0 24px;padding:0;counter-reset:e}.em1 li{counter-increment:e;display:flex;align-items:center;gap:14px;padding:12px 0;border-top:1px solid var(--line);font-size:16px;color:var(--ink)}.em1 li::before{content:counter(e);flex:none;display:grid;place-items:center;width:27px;height:27px;border-radius:50%;background:var(--acc);color:var(--on-acc);font-size:14px;font-weight:800}'
    + '.em1-b{display:flex;flex-wrap:wrap;gap:10px}.em1.em1 .em1-b button{font:inherit;font-size:16px;font-weight:800;padding:11px 18px;border-radius:8px;border:1px solid var(--line);background:none;color:var(--ink);cursor:pointer}.em1.em1 .em1-b button:first-child{background:var(--acc);border-color:var(--acc);color:var(--on-acc)}.em1.em1 .em1-b button:hover{border-color:var(--acc)}'
    + '.em1-r>small{display:block;margin-bottom:14px;font-size:14px;color:var(--muted)}.em1-o{display:grid;grid-template-columns:1fr 1fr;gap:26px 40px;color:var(--muted)}.em1-o>div{border-top:2px solid var(--line);padding-top:12px}.em1-o b{display:block;margin-bottom:14px;font-size:16px;font-weight:750}.em1-o svg{display:block;width:100%;height:190px;opacity:.38}'
    + '.em1:is([data-em=duo],[data-em=prime],[data-em=reclin],[data-em=league]) .em1-g{min-height:0!important;padding-top:40px}.em1-over .em1-g{align-items:start;min-height:0!important;padding-top:34px}.em1-over .em1-o{color:var(--ink);align-items:start}.em1-w{display:grid;grid-template-columns:6.4em minmax(0,1fr) auto;gap:12px;align-items:baseline;padding:9px 0;border-top:1px solid var(--line);font-size:15px;font-variant-numeric:tabular-nums}.em1-w.s{grid-template-columns:2.6em minmax(0,1fr) auto}.em1-w span{color:var(--muted);font-size:14px}.em1-o .em1-w b{display:block;margin:0;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.em1-w i{font-style:normal;font-weight:800}.em1-w i.rW{color:var(--good)}.em1-w i.rL{color:var(--bad)}'
    + '@container(max-width:900px){.em1-g{grid-template-columns:minmax(0,1fr);min-height:0!important;gap:28px}.em1-o svg{height:120px}}';
  function css() { if (document.getElementById('em1-css')) return; var s = document.createElement('style'); s.id = 'em1-css'; s.textContent = CSS; document.head.appendChild(s); }
  var P = {   // outlines, all in the text colour
    map: '<rect x="4" y="4" width="392" height="172" rx="4"/><path d="M200 4v172M4 50h52v80H4M396 50h-52v80h52"/><g fill="currentColor" stroke="none"><circle cx="300" cy="60" r="7"/><circle cx="330" cy="96" r="9"/><circle cx="276" cy="112" r="6"/><circle cx="352" cy="78" r="7"/><circle cx="312" cy="134" r="6"/></g>',
    line: '<path d="M4 176h392M4 118h392M4 60h392" stroke-width="1"/><polyline points="8,130 60,104 112,142 164,70 216,92 268,46 320,98 392,34" stroke-width="4"/>',
    rows: '<g fill="currentColor" stroke="none"><rect x="4" y="10" width="300" height="13" rx="6"/><rect x="4" y="46" width="215" height="13" rx="6"/><rect x="4" y="82" width="346" height="13" rx="6"/><rect x="4" y="118" width="160" height="13" rx="6"/><rect x="4" y="154" width="250" height="13" rx="6"/></g>',
    bars: '<g fill="currentColor" stroke="none">' + [70, 120, 46, 150, 96, 132, 60, 164].map(function (h, i) { return '<rect x="' + (8 + i * 49) + '" y="' + (176 - h) + '" width="34" height="' + h + '" rx="3"/>'; }).join('') + '</g>',
    stamps: [[60, 60], [160, 60], [260, 60], [350, 60], [60, 136], [160, 136], [260, 136], [350, 136]].map(function (c, i) { return '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="31"' + (i > 2 ? ' stroke-dasharray="5 7"' : '') + '/>' + (i < 3 ? '<path d="M' + (c[0] - 12) + ' ' + c[1] + 'l9 10 16-20"/>' : ''); }).join(''),
    talk: '<path d="M20 20h230a10 10 0 0 1 10 10v44a10 10 0 0 1-10 10H60l-24 18V84H20a10 10 0 0 1-10-10V30a10 10 0 0 1 10-10zM150 104h226a10 10 0 0 1 10 10v36a10 10 0 0 1-10 10H150a10 10 0 0 1-10-10v-36a10 10 0 0 1 10-10z"/>'
  };
  var K = {
    analysis: ['경기 한 번이면<br>분석이 채워져요', '경기가 끝나면 야고비가 그 경기를 바로 정리해요. 따로 누를 것은 없어요.', ['FM에서 경기를 끝까지 보기', '이 화면에서 바로 확인'], [['슈팅 지도', 'map'], ['경기 흐름', 'line'], ['선수 평점', 'rows'], ['숫자 비교', 'bars']], [['game', '경기 준비 보기'], ['matches', '일정 보기']]],
    trend: ['첫 경기부터<br>시즌 흐름이 그려져요', '경기를 치를 때마다 결과와 순위가 한 칸씩 늘어나요.', ['FM에서 경기를 끝까지 보기', '순위 선은 리그 네 경기부터'], [['라운드별 순위', 'line'], ['경기별 결과', 'bars'], ['달마다 성적', 'rows'], ['한 경기 자세히', 'map']], [['game', '경기 준비 보기'], ['matches', '일정 보기']]],
    stamps: ['첫 원정을 가면<br>도장이 찍혀요', '원정 경기를 치른 구장마다 도장이 하나씩 남아요. 이기면 색이 달라져요.', ['원정 경기 치르기', '여기서 도장 확인'], [['찍은 도장', 'stamps'], ['원정 성적', 'rows']], [['matches', '일정 보기']]],
    recap: ['첫 경기부터<br>결산이 쌓여요', '경기를 치를 때마다 순위, 승점 전망, 달마다 성적이 이 자리에 한 장씩 채워져요.', ['리그 경기를 끝까지 보기', '여기서 지금까지의 시즌 보기'], [['시즌 흐름', 'line'], ['승점 전망', 'bars'], ['선수 기록', 'rows'], ['시즌의 순간들', 'talk']], [['matches', '일정 보기'], ['market', '이적시장 보기']]],
    lives: ['첫 경기부터<br>커리어가 한 줄씩 남아요', '통산 경기와 승률, 최다 연승, 가장 큰 승리를 모든 커리어에서 모아요. 다른 세이브를 하면 한 줄이 더 늘어요.', ['FM에서 경기를 끝까지 보기', '이 커리어의 첫 줄 확인'], [['커리어 목록', 'rows'], ['최고 기록', 'bars']], [['matches', '일정 보기']]],
    duo: ['몇 경기만 쌓이면<br>좋은 짝이 보여요', '같이 뛴 시간과 그동안의 골 차를 세요. 300분을 함께 뛰면 짝을 비교할 수 있어요.', ['FM에서 경기를 끝까지 보기', '같은 선수들과 300분 채우기'], [['가장 잘 맞는 짝', 'bars'], ['둘이 뛴 경기', 'rows']], [['squad', '선수단 보기'], ['matches', '일정 보기']]],
    prime: ['열 경기가 모이면<br>전성기가 보여요', '선수마다 평점이 가장 좋았던 10경기를 찾아요. 점수만 남은 경기는 세지 않아요.', ['FM에서 경기를 끝까지 보기', '한 선수의 평점 10경기 채우기'], [['전성기 곡선', 'line'], ['선수별 순위', 'rows']], [['squad', '선수단 보기'], ['matches', '일정 보기']]],
    reclin: ['첫 공식 경기부터<br>기록이 이어져요', '득점, 연승, 관중 같은 구단 기록을 누가 언제 깼는지 차례로 이어 줘요.', ['FM에서 공식 경기를 끝까지 보기', '다음 시즌부터 계보 비교'], [['기록이 바뀐 순간', 'line'], ['지금 기록 주인', 'rows']], [['matches', '일정 보기']]],
    league: ['시즌이 끝날 때마다<br>한 줄씩 쌓여요', '리그의 우승팀과 득점왕, 그해 우리 순위를 한 권에 모아요.', ['시즌 끝까지 치르기', '시즌을 눌러 그때 순위표 보기'], [['시즌별 우승팀', 'rows'], ['우리 순위', 'line']], [['matches', '일정 보기'], ['predict', '시즌 전망 보기']]],
    legend: ['우리 팀의 전설은<br>첫 경기부터 시작돼요', '출전, 득점, 도움이 쌓인 선수가 이 벽에 걸려요. 팀을 떠나도 기록은 남아요.', ['경기를 치러 출전 기록 쌓기', '출전과 득점이 쌓이면 등급이 올라가요'], [['명예의 전당', 'stamps'], ['통산 순위', 'rows']], [['squad', '선수단 보기'], ['matches', '일정 보기']]],
    ach: ['시즌이 시작되면<br>업적이 열려요', '경기를 치르면 이번 시즌 업적과 감독 레벨이 채워져요. 위의 커리어와 경기 도전은 지금도 볼 수 있어요.', ['FM에서 경기를 끝까지 보기', '새로 딴 업적 확인'], [['이번 시즌 업적', 'stamps'], ['감독 레벨', 'bars']], [['matches', '일정 보기']]],
    stand: ['첫 경기가 끝나면<br>신문 일곱 곳이 나와요', '같은 경기를 신문마다 다르게 써요. 팬 게시판에도 글이 올라와요.', ['FM에서 경기를 끝까지 보기', '가판대에서 1면 골라 읽기'], [['신문 1면', 'rows'], ['팬 게시판', 'talk']], [['game', '경기 준비 보기'], ['matches', '일정 보기']]],
    press: ['경기 3일 전부터<br>회견이 열려요', '경기 전과 경기 뒤에 기자들이 물어봐요. 고른 답은 다음 날 신문과 팬 반응에 남아요.', ['경기 3일 전: 경기 전 회견', '경기가 끝나면: 경기 후 회견', '답은 내 발언 목록에 쌓임'], [['기자 질문과 내 답', 'talk'], ['내 발언 · 다음 날 제목', 'rows']], [['fans', '팬 광장 가기'], ['game', '경기 준비 보기']]]
  };
  function next(d, away) {
    var g = ((d && d.next) || []).filter(function (x) { return x && x.opp && x.date && (!away || !x.home); })[0]; if (!g) return '';
    var m = /^\d{4}-(\d\d)-(\d\d)/.exec(String(g.date)); return '다음 ' + (away ? '원정' : '경기') + ': ' + (m ? +m[1] + '월 ' + +m[2] + '일 ' : '') + g.opp + (away ? '' : g.home ? ' 홈' : ' 원정');
  }
  function page(kind, d) {
    var k = K[kind]; if (!k) return ''; css();
    var nx = next(d, kind === 'stamps'), go = nx ? k[4] : k[4].filter(function (b) { return b[0] !== 'game' || k[4].length < 2; }), L = (nx ? [nx] : []).concat(k[2]);
    return '<div class="em1" data-em="' + kind + '"><div class="em1-g"><div><h2>' + k[0] + '</h2><p>' + k[1] + '</p><ol>' + L.map(function (x) { return '<li>' + E(x) + '</li>'; }).join('') + '</ol><div class="em1-b">'
      + go.map(function (b) { return '<button type="button" data-emgo="' + b[0] + '">' + b[1] + ' ›</button>'; }).join('') + '</div></div>'
      + '<div class="em1-r"><small>채워지면 이런 것이 나와요</small><div class="em1-o" aria-hidden="true">' + k[3].map(function (o) { return '<div><b>' + o[0] + '</b><svg viewBox="0 0 400 180" fill="none" stroke="currentColor" stroke-width="3">' + P[o[1]] + '</svg></div>'; }).join('') + '</div></div></div></div>';
  }
  // season-over-v1 (PC tour 12-24 H20): 매치센터 after the last match. The same frame, but the right side is the real season, not an outline.
  function over(d) {
    css(); var st = d.status || {}, r = d.records || {}, nm = function (s) { return Y.cleanName ? Y.cleanName(s) : s; };
    var md = function (s) { var m = /^\d{4}-(\d\d)-(\d\d)/.exec(String(s || '')); return m ? +m[1] + '.' + +m[2] : ''; };
    var R = { W: '승', D: '무', L: '패' }, row = function (a, b, c, cls) { return '<div class="em1-w"><span>' + a + '</span><b>' + b + '</b><i' + (cls ? ' class="' + cls + '"' : '') + '>' + c + '</i></div>'; };
    var last = (d.recent || []).filter(function (g) { return g && g.opp && g.res && !g.friendly; }).slice(0, 5).map(function (g) { return row(md(g.date) + ' ' + (g.home ? '홈' : '원정'), E(nm(g.opp)), g.gf + '–' + g.ga + ' ' + (R[g.res] || ''), 'r' + g.res); });
    var men = (d.squad || []).filter(function (p) { return p && p.apps > 0; });
    var top = function (k, min, many) { return men.filter(function (p) { return p[k] > 0 && p.apps >= (min || 1); }).sort(function (a, b) { return b[k] - a[k] || (many ? b.apps - a.apps : a.apps - b.apps); })[0]; };
    var most = men.reduce(function (m, p) { return Math.max(m, p.apps); }, 0), g = top('goals'), a = top('assists'), q = top('rating', Math.max(5, most / 3), 1), ap = top('apps');
    var best = [g && row('득점', E(g.name), g.goals + '골'), a && row('도움', E(a.name), a.assists + '도움'), q && row('평점', E(q.name), (+q.rating).toFixed(2)), ap && row('출전', E(ap.name), ap.apps + '경기')].filter(Boolean);
    var side = function (t, x) { return x && x.played > 0 ? row(t, x.won + '승 ' + x.drawn + '무 ' + x.lost + '패', x.gf + '득점 ' + x.ga + '실점').replace('em1-w', 'em1-w s') : ''; };
    var game = function (t, x, c) { return x && x.opp ? row(t, (x.home ? '홈 ' : '원정 ') + E(nm(x.opp)), x.gf + '–' + x.ga, c) : ''; };
    var days = [game('가장 큰 승리', r.biggestWin, 'rW'), game('가장 아픈 패배', r.heaviestDefeat, 'rL'), r.longestUnbeaten > 1 ? row('가장 긴 무패', r.longestUnbeaten + '경기', r.longestWin > 1 ? '최다 ' + r.longestWin + '연승' : '') : ''].filter(Boolean);
    var where = [side('홈', r.home), side('원정', r.away)].filter(Boolean), box = function (t, l) { return l.length ? '<div><b>' + t + '</b>' + l.join('') + '</div>' : ''; };
    var end = !!d.seasonComplete, S = (d.season ? E(d.season) + ' ' : '') + (end ? '시즌이' : '리그가');
    return '<div class="em1 em1-over" data-em="over"><div class="em1-g"><div><h2>' + S + '<br>끝났어요</h2><p>' + (st.position ? '리그 ' + st.position + '위' + (st.points != null ? ', 승점 ' + st.points + '점' : '') + '으로 마쳤어요. ' : '') + '다음 경기가 잡히면 이 자리에 경기 준비가 다시 나와요.</p><ol><li>시즌 결산 읽기</li><li>다음 시즌 선수단 짜기</li><li>지난 경기 다시 보기</li></ol><div class="em1-b">'
      + [['@report', '시즌 결산 보기'], ['nsp@plan', '다음 시즌 계획'], ['matches', '지난 결과']].map(function (b) { return '<button type="button" data-emgo="' + b[0] + '">' + b[1] + ' ›</button>'; }).join('') + '</div></div>'
      + '<div class="em1-r"><div class="em1-o">' + box('마지막 경기들', last) + box('시즌을 이끈 선수', best) + box('기억에 남는 경기', days) + box('홈과 원정', where) + '</div></div></div></div>';
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-emgo]'); if (b) Y.navGo(b.getAttribute('data-emgo')); });
  Y.mods.empty = { page: page, over: over };
})();
