/* 야고비 · 홈 맨 위 한 장 (day-v1, jacob 12-26 card '넷 다'). One sheet above 홈, only on three days:
   · first: a new user's first connected 홈: three choices, then the usual 홈.
   · back:  the career opened again after 14 days or more (3 to 13 days keep the 지난 이야기 pop-up of mod-lastplay.js).
   · end:   the last match is played: how the season ended, in place of the match box of 홈 (먹빛 only: the other themes have their own).
   calls(): the 시즌 전망 card that compares 야고비's own win chances with what happened (recorded by app.js callsTick).
   Loaded by app.js dayTick only on such a day (calls: with 시즌 전망). It sits before #view-now, so a home redraw never touches it. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || !Y.mods || Y.mods.dayhome) return;
  var esc = Y.esc, S = { d: null, back: null, html: '', kind: '', ov: null, pick: 'fast' };
  function nm(n) { return Y.cleanName ? Y.cleanName(n) : String(n || ''); }
  function last(n) { return Y.lastName ? Y.lastName(n) : nm(n); }
  function day(s) { var m = /^\d{4}-(\d\d)-(\d\d)/.exec(s || ''); return m ? +m[1] + '월 ' + +m[2] + '일' : ''; }
  function num(x) { return x != null && x !== '' && isFinite(+x); }
  function jo(w, a, b) { var c = String(w).charCodeAt(String(w).length - 1); return c >= 0xAC00 && c <= 0xD7A3 ? ((c - 0xAC00) % 28 ? a : b) : /[lmnr]$/i.test(w) ? a : b; }
  function ro(n) { return /[036]$/.test(n) ? '으로' : '로'; }   // 0 영으로, 3 삼으로, 6 육으로
  function resKo(g) { return g.penWin ? '승부차기 승' : g.penLoss ? '승부차기 패' : { W: '승', D: '무', L: '패' }[g.res] || ''; }
  function rows(d) { return (d.table || []).filter(function (r) { return r && r.team && r.pos; }).sort(function (a, b) { return a.pos - b.pos; }); }

  // ── how the season ended: only what the table and the last match say ──
  function outcome(d) {
    var T = rows(d), me = T.filter(function (r) { return r.mine; })[0]; if (!me) return null;
    var up = T.filter(function (r) { return r.zone === 'up'; }), down = T.filter(function (r) { return r.zone === 'down'; })[0];
    var g = (d.recent || [])[0], po = g && !g.league && /플레이\s*오프|play-?\s*off/i.test((g.comp || '') + ' ' + (g.stage || '')) ? g : null;
    var won = po && (po.penWin || po.res === 'W'), fin = po && /결승|final/i.test(po.stage || '') && !/준|semi|quarter/i.test(po.stage || '');
    var o = { me: me, T: T, kind: 'mid', big: me.pos + '위', sub: '', next: '' }, div = nm(d.division), pts = '승점 ' + me.points;
    var gap = function (r) { return Math.abs(me.points - r.points); };
    if (me.zone === 'champion') {
      o.kind = 'champ'; o.big = '우승';
      var b = T[1]; o.sub = pts + (b ? gap(b) ? ', 2위 ' + nm(b.team) + '보다 ' + gap(b) + '점 앞섰어요.' : ', 2위 ' + nm(b.team) + jo(nm(b.team), '과', '와') + ' 승점이 같았어요.' : '이에요.');
      if (up.length) o.next = '다음 시즌은 한 단계 위 리그예요.';
    } else if (me.zone === 'up' || fin && won && up.length && me.pos <= T.length / 2) {
      o.kind = 'up'; o.big = '승격'; o.sub = me.zone === 'up' ? div + ' ' + me.pos + '위, ' + pts + ro(me.points) + ' 올라가요.' : me.pos + '위로 플레이오프에 올라 결승에서 이겼어요.';
    } else if (me.zone === 'down') {
      o.kind = 'down'; o.big = '강등'; var safe = T[T.indexOf(down) - 1];
      o.sub = me.pos + '위, ' + pts + '이에요.' + (safe ? gap(safe) ? ' 안전한 ' + safe.pos + '위까지 ' + gap(safe) + '점이 모자랐어요.' : ' 안전한 ' + safe.pos + '위와 승점은 같았어요.' : '');
    } else {
      var p0 = null; (d.careerSeasons || []).forEach(function (s) { if (s && s.season !== d.season && s.club === d.club && parseInt(s.position, 10)) p0 = s; });
      if (down && me.pos >= down.pos - 4 && me.points - down.points <= 9) { o.kind = 'stay'; o.big = '잔류'; o.sub = me.pos + '위, ' + pts + '이에요. 강등된 ' + nm(down.team) + '보다 ' + (gap(down) ? gap(down) + '점 위예요.' : '순위에서 앞섰어요.'); }
      else o.sub = pts + ro(me.points) + ' 마쳤어요.';
      if (po) o.next = '플레이오프는 ' + nm(po.opp) + '전 ' + po.gf + '-' + po.ga + (resKo(po) ? ' ' + resKo(po) + (/승$/.test(resKo(po)) ? '으로' : '로') : ro(po.ga)) + ' 끝났어요.';
      else if (p0) { var q = parseInt(p0.position, 10); o.next = p0.division === d.division ? q === me.pos ? '지난 시즌과 같은 순위예요.' : '지난 시즌보다 ' + Math.abs(q - me.pos) + '계단 ' + (q > me.pos ? '올랐어요.' : '내려왔어요.') : '지난 시즌은 ' + nm(p0.division) + ' ' + q + '위였어요.'; }
    }
    return o;
  }
  function leaders(d) {
    var P = (d.squad || []).filter(function (p) { return p && p.name && (p.apps || 0) > 0; }), used = {}, out = [];
    var top = function (key, min, txt) { var b = P.filter(function (p) { return !used[p.name] && (+p[key] || 0) >= min && (key !== 'rating' || p.apps >= Math.max(5, ((d.status || {}).played || 0) / 3)); }).sort(function (x, y) { return y[key] - x[key]; })[0]; if (b) { used[b.name] = 1; out.push([b, txt(b)]); } };
    top('goals', 1, function (p) { return p.goals + '골'; }); top('assists', 1, function (p) { return p.assists + '도움'; }); top('rating', 1, function (p) { return '평점 ' + (+p.rating).toFixed(2); });
    return out;
  }
  function endHtml(d) {
    var o = outcome(d); if (!o) return '';
    var me = o.me, g = (d.recent || [])[0], club = nm(d.club), div = nm(d.division), s = d.status || {}, L = leaders(d);
    var head = { champ: club + ', ' + div + ' 정상에 섰다', up: club + ', 승격을 이뤘다', down: club + ', 강등으로 시즌을 마쳤다', stay: club + ', 잔류에 성공했다', mid: club + ', ' + me.pos + '위로 시즌을 마쳤다' }[o.kind];
    var body = (g && g.gf != null ? '마지막 경기는 ' + nm(g.opp) + '전 ' + g.gf + '-' + g.ga + (resKo(g) ? ' ' + resKo(g) + (/[무패]$/.test(resKo(g)) ? '로' : '으로') : ro(g.ga)) + ' 끝났다. ' : '') + (num(s.won) && num(s.drawn) && num(s.lost) ? '리그 ' + (+s.won + +s.drawn + +s.lost) + '경기 ' + s.won + '승 ' + s.drawn + '무 ' + s.lost + '패.' : '');
    var i = o.T.indexOf(me), near = o.T.slice(Math.max(0, Math.min(i - 1, o.T.length - 3)), Math.max(0, Math.min(i - 1, o.T.length - 3)) + 3);
    var pic = o.kind === 'champ' ? '/img/trophy/' + encodeURIComponent(d.division || '') : d.hasCrest ? '/img/crest?v=' + encodeURIComponent(d.club || '') : '';
    return '<div class="yd two"><section class="yd-a k-' + o.kind + '"><div class="yd-t">' + (pic ? '<img class="yd-p" src="' + pic + '" alt="">' : '') + '<div><small>' + esc((d.season || '') + ' ' + div) + '</small><strong>' + esc(o.big) + '</strong><p>' + esc(o.sub) + '</p>' + (o.next ? '<em>' + esc(o.next) + '</em>' : '') + '</div></div>' +
      (L.length ? '<h4>시즌을 이끈 선수</h4><div class="yd-l">' + L.map(function (x) { return '<button type="button" data-pid="' + esc(x[0].name) + '"' + (Y.pdIdAttr ? Y.pdIdAttr(x[0].id) : '') + '>' + Y.faceHtml(x[0].id, x[0].name) + '<span><b>' + esc(nm(x[0].name)) + '</b><i>' + x[1] + '</i></span></button>'; }).join('') + '</div>' : '') +
      '<div class="yd-f"><button type="button" class="primary" data-yd="@report">시즌 결산 읽기</button><button type="button" class="ghost" data-yd="nsp@plan">다음 시즌 준비</button></div></section>' +
      '<section class="yd-n"><header>FM 스포츠 데일리</header><small>' + esc(day(d.gameDate)) + ' · 시즌 마감 호</small><h3>' + esc(head) + '</h3><p>' + esc(body) + '</p><table>' + near.map(function (r) { return '<tr' + (r.mine ? ' class="me"' : '') + '><td>' + r.pos + '</td><td>' + esc(nm(r.team)) + '</td><td>' + r.points + '점</td></tr>'; }).join('') + '</table><button type="button" data-yd="story">신문 펼치기</button></section></div>';
  }

  // ── back after two weeks or more ──
  function backHtml(d) {
    var B = S.back, T = rows(d), me = T.filter(function (r) { return r.mine; })[0], s = d.status || {}, R = (d.recent || []).filter(function (g) { return g && g.opp && g.gf != null; }), g = R[0], n = (d.next || [])[0], W = [];
    var ha = function (x) { return x.home == null ? '' : x.home ? ' 홈' : ' 원정'; };
    if (n && n.opp) {
      var t = T.filter(function (r) { return r.team === n.opp; })[0], m = (n.meetings || []).filter(function (x) { return x && x.res; }).sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); })[0];
      W.push(['다음 상대', nm(n.opp) + ha(n) + (day(n.date) ? ', ' + day(n.date) : ''), [t ? t.pos + '위예요.' : '', m ? '지난번엔 ' + m.gf + '-' + m.ga + ro(m.ga) + { W: ' 이겼어요.', D: ' 비겼어요.', L: ' 졌어요.' }[m.res] : ''].filter(Boolean).join(' '), 'game']);
    }
    var I = (d.injuries || []).filter(function (x) { return x && x.player; }).sort(function (a, b) { return (b.days || 0) - (a.days || 0); });
    if (I.length) W.push(['부상', I.slice(0, 2).map(function (x) { return last(x.player); }).join(', ') + (I.length > 2 ? ' 외 ' + (I.length - 2) + '명' : ''), I.slice(0, 2).map(function (x) { return [x.what, x.duration].filter(Boolean).join(' '); }).filter(Boolean).join(', '), 'squad@now']);
    var C = B.cons || []; if (C.length) W.push(['계약', C.length + '명이 곧 끝나요', C.slice(0, 3).map(last).join(', ') + (C.length > 3 ? ' 외 ' + (C.length - 3) + '명' : ''), 'desk@check']);
    if (B.goal && me) W.push(['이사회 목표', B.goal === 1 ? '우승' : B.goal + '위 이내', me.pos <= B.goal ? '지금 ' + me.pos + '위라 지키고 있어요.' : '지금 ' + me.pos + '위라 ' + (me.pos - B.goal) + '계단 더 올라가야 해요.', 'predict']);
    if (!me && !g && !W.length) return '';
    var up = me && T[T.indexOf(me) - 1], dn = me && T[T.indexOf(me) + 1], q = up || dn, gp = q ? Math.abs(q.points - me.points) : 0;
    return '<div class="yd two half"><section class="yd-a"><small>' + B.gap + '일 만이에요. 여기까지 했어요.</small>' + (me ? '<strong>' + me.pos + '위</strong><p>승점 ' + me.points + (s.remaining > 0 ? ', 리그 ' + s.remaining + '경기 남았어요.' : '이에요.') + (q ? ' ' + q.pos + '위와 ' + (gp ? gp + '점 차예요.' : '승점이 같아요.') : '') + '</p>' : '') +
      (g ? '<h4>마지막 경기' + (day(g.date) ? ', ' + day(g.date) : '') + '</h4><div class="yd-g"><b>' + g.gf + '-' + g.ga + '</b><span>' + esc(nm(g.opp) + ha(g) + ' · ' + resKo(g)) + '</span></div>' : '') +
      (R.length > 1 ? '<table>' + R.slice(1, 4).map(function (x) { return '<tr><td>' + esc(nm(x.opp) + ha(x)) + '</td><td>' + x.gf + '-' + x.ga + '</td><td class="r' + (x.penWin ? 'W' : x.penLoss ? 'L' : x.res || '') + '">' + resKo(x) + '</td></tr>'; }).join('') + '</table>' : '') + '</section>' +
      '<section class="yd-a"><h3>하던 일</h3><div class="yd-w">' + W.map(function (w) { return '<button type="button" data-yd="' + w[3] + '"><i>' + w[0] + '</i><span><b>' + esc(w[1]) + '</b><small>' + esc(w[2]) + '</small></span></button>'; }).join('') + '</div><div class="yd-f"><button type="button" class="primary" data-yd="x">이어서 하기</button><button type="button" class="ghost" data-yd="tale">줄거리로 읽기</button></div></section></div>';
  }

  // ── the first day ──
  function zoomable() { return !!window.__yagobiZoom && Y.zoomPick; }
  function firstHtml(d) {
    var T = rows(d), me = T.filter(function (r) { return r.mine; })[0], n = (d.next || [])[0], q = S.ov, z = zoomable() ? String(Y.zoomPick()) : '', box = [], ex = nm(d.club) + (n && n.opp ? ' · ' + nm(n.opp) + '전' : '');
    var f = [(d.squad || []).length ? '선수 ' + d.squad.length + '명' : '', me && me.played ? '리그 ' + me.pos + '위' : ''].filter(Boolean).join(', ');
    if (q) box.push('<div><h4>경기 중에 FM 위에 띄울 것</h4>' + [['board', '정보판', '순위, 흐름, 다른 경기장 소식'], ['cap', '비서', '지금 봐야 할 한마디'], ['on', '팬 채팅', '우리 팬들이 떠드는 창']].filter(function (r) { return q.can(r[0]); }).map(function (r) { var on = q.on(r[0]); return '<button type="button" class="yd-s' + (on ? ' on' : '') + '" role="switch" aria-checked="' + on + '" data-ydo="' + r[0] + '"><span><b>' + r[1] + '</b><small>' + r[2] + '</small></span><i></i></button>'; }).join('') + (q.can('board') ? '' : '<small>정보판과 비서는 FM 안 표시를 켠 뒤 설정에서 고를 수 있어요.</small>') + '</div>');
    if (z) box.push('<div><h4>글자 크기</h4>' + [['90', '작게', 14], ['100', '보통', 16], ['115', '크게', 19]].map(function (r) { return '<button type="button" class="yd-o' + (z === r[0] ? ' on' : '') + '" aria-pressed="' + (z === r[0]) + '" data-ydz="' + r[0] + '" style="font-size:' + r[2] + 'px"><b>' + r[1] + '</b> ' + esc(ex) + '</button>'; }).join('') + '</div>');
    box.push('<div><h4>경기 뒤 알림</h4>' + [['fast', '조금만', '바뀐 것 세 개만 한 줄로'], ['normal', '보통', '결과, 카드, 업적까지'], ['deep', '모두', '신문과 데이터 카드까지 차례로']].map(function (r) { return '<button type="button" class="yd-o' + (S.pick === r[0] ? ' on' : '') + '" aria-pressed="' + (S.pick === r[0]) + '" data-ydt="' + r[0] + '"><b>' + r[1] + '</b><small>' + r[2] + '</small></button>'; }).join('') + '</div>');
    return '<div class="yd"><section class="yd-a first"><small>세이브를 읽었어요</small><strong>' + esc(nm(d.club)) + '</strong><p>' + esc((f ? f + '. ' : '') + (n && n.opp ? '다음 경기는 ' + (day(n.date) ? day(n.date) + ' ' : '') + nm(n.opp) + (n.home == null ? '' : n.home ? ' 홈' : ' 원정') + jo(n.home == null ? nm(n.opp) : '홈', '이에요', '예요') + '. ' : '') + '게임에는 아무것도 바꾸지 않아요.') + '</p><div class="yd-b">' + box.join('') + '</div><div class="yd-f"><button type="button" class="primary" data-yd="go">이대로 시작</button><em>나중에 설정에서 언제든 바꿀 수 있어요.</em></div></section></div>';
  }

  // ── 시즌 전망: 야고비 예상, 얼마나 맞았나 ── C = [[win chance, 'W'|'D'|'L'], …] of this season's league matches
  function calls(d, C) {
    var h = '<h3>야고비 예상, 얼마나 맞았나<small>이번 시즌 리그 ' + C.length + '경기</small></h3>';
    if (C.length < 5) return '<div class="card yd-c">' + h + '<p class="empty">리그 경기 전에 본 이길 확률을 적어 두고 결과와 견줘요. 다섯 경기부터 보여 줘요. 지금 ' + C.length + '경기예요.</p></div>';
    css();
    var p = 0, v = 0, w = 0; C.forEach(function (c) { p += c[0]; v += c[0] * (1 - c[0]); if (c[1] === 'W') w++; });
    var sd = Math.sqrt(v), say = Math.abs(w - p) <= Math.max(1, sd) ? '대체로 맞았어요.' : w > p ? '야고비가 우리를 낮게 봤어요.' : '야고비가 우리를 높게 봤어요.';
    var B = [['50% 넘게 본 경기', .5, 2], ['30~50%로 본 경기', .3, .5], ['30% 아래로 본 경기', -1, .3]].map(function (b) {
      var L = C.filter(function (c) { return c[0] >= b[1] && c[0] < b[2]; }); if (!L.length) return '';
      var k = L.filter(function (c) { return c[1] === 'W'; }).length, a = L.reduce(function (s, c) { return s + c[0]; }, 0) / L.length;
      return '<div class="yd-cr"><span>' + b[0] + '</span><i title="예상 ' + Math.round(a * 100) + '% · 실제 ' + Math.round(k / L.length * 100) + '%"><s style="width:' + (100 * k / L.length).toFixed(1) + '%"></s><u style="left:' + (100 * a).toFixed(1) + '%"></u></i><b>' + L.length + '경기 중 ' + k + '승</b></div>';
    }).join('');
    return '<div class="card yd-c">' + h + B + '<p class="note"><b>' + say + '</b> 예상대로면 ' + p.toFixed(1) + '승, 실제는 ' + w + '승이에요.' + (C.length < 15 ? ' 아직 경기가 적어 크게 흔들려요.' : '') + ' 세로줄은 예상한 비율, 막대는 실제로 이긴 비율이에요.</p></div>';
  }

  function css() {
    if (document.getElementById('yg-day-css')) return; var st = document.createElement('style'); st.id = 'yg-day-css';
    st.textContent = '#yg-day[hidden]{display:none}.yd{width:min(1300px,100%);margin:4px auto 18px;color:var(--ink);word-break:keep-all}.yd *{box-sizing:border-box}.yd.two{display:grid;grid-template-columns:minmax(0,1.84fr) minmax(0,1fr);gap:18px}.yd.half{grid-template-columns:repeat(2,minmax(0,1fr))}' +
      '.yd-a{display:flex;flex-direction:column;padding:28px 32px;border:1px solid var(--line);border-radius:10px;background:var(--panel);min-width:0}.yd-a small{font-size:14px;color:var(--muted)}.yd-a>small,.yd-t small{display:block;font-size:16px;font-weight:700}.yd-a strong{display:block;font-size:clamp(52px,6vw,112px);font-weight:900;line-height:1.08;letter-spacing:-.04em}.yd-a.first strong{font-size:clamp(34px,3.4vw,56px)}.yd.half .yd-a strong{font-size:clamp(48px,4.6vw,88px)}' +
      '.k-champ strong,.k-up strong{color:var(--acc-t,var(--acc))}.k-down strong{color:var(--bad,#ef6b6b)}.yd-a p{margin:6px 0 0;font-size:19px;font-weight:600;line-height:1.5}.yd-a em{display:block;margin-top:4px;font-style:normal;font-size:16px;color:var(--muted)}.yd-t{display:flex;align-items:center;gap:28px}.yd-p{flex:none;width:clamp(90px,10vw,180px);height:clamp(110px,12vw,220px);object-fit:contain}.yd-a h4{margin:24px 0 12px;padding-top:18px;border-top:1px solid var(--line);font-size:15px;font-weight:700;color:var(--muted)}.yd-a h3{margin:0 0 10px;font-size:22px;font-weight:900}' +
      '.yd button{font:inherit;cursor:pointer}.yd button:not(.primary){color:inherit}.yd-l{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}.yd-l button{display:flex;align-items:center;gap:12px;padding:0;border:0;background:none;text-align:left;min-width:0}.yd-l button>:first-child{flex:none;width:58px;height:58px;border-radius:50%}.yd-l span{min-width:0}.yd-l b{display:block;font-size:15px;line-height:1.3}.yd-l i{font-style:normal;font-size:20px;font-weight:900;color:var(--acc-t,var(--acc))}' +
      '.yd-f{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin-top:auto;padding-top:24px}.yd-f em{margin:0}.yd .yd-f button{padding:11px 20px;font-size:16px;font-weight:800;border-radius:7px}' +
      '.yd-n{padding:22px 24px;border-radius:4px;background:#f6f5f1;color:#161616;font-family:"Yagobi Paper Serif","Nanum Myeongjo",Batang,serif;min-width:0}.yd-n header{padding-bottom:9px;border-bottom:3px double #222;text-align:center;font-size:24px;font-weight:800}.yd-n small{display:block;padding:8px 0;border-bottom:1px solid #bbb;font-size:14px;color:#555}.yd-n h3{margin:18px 0 12px;font-size:clamp(24px,2.1vw,37px);font-weight:900;line-height:1.28;color:#161616}.yd-n p{margin:0;font-size:17px;line-height:1.6;color:#333}.yd-n table{margin-top:16px;border-top:1px solid #bbb;color:#161616}.yd-n .me{font-weight:800}.yd-n td{border:0}.yd-n button{margin-top:8px;padding:11px 0 0;width:100%;border:0;border-top:1px solid #bbb;background:none;text-align:left;font-weight:700;color:#161616}' +
      '.yd table{width:100%;border-collapse:collapse;font-size:16px}.yd td{padding:7px 0;text-align:left}.yd td:last-child{text-align:right;white-space:nowrap}.yd-n td:first-child{width:34px}.yd-a table{margin-top:14px}.yd-a td{border-top:1px solid var(--line)}.yd-a td+td{width:64px;text-align:right;font-weight:800}.yd-a .rW{color:var(--ok,#4cc38a)}.yd-a .rL{color:var(--bad,#ef6b6b)}.yd-g{display:flex;align-items:baseline;gap:14px;font-size:18px}.yd-g b{font-size:42px;font-weight:900;line-height:1}' +
      '.yd-w button{display:grid;grid-template-columns:104px minmax(0,1fr);gap:14px;width:100%;padding:13px 0;border:0;border-top:1px solid var(--line);background:none;text-align:left}.yd-w i{font-style:normal;font-size:15px;font-weight:800;color:var(--acc-t,var(--acc))}.yd-w b{display:block;font-size:18px}' +
      '.yd-b{display:grid;grid-template-columns:repeat(auto-fit,minmax(225px,1fr));gap:16px;margin-top:22px}.yd-b>div{padding:18px;border-radius:8px;background:color-mix(in srgb,var(--ink) 6%,var(--panel))}.yd-b h4{margin:0 0 10px;padding:0;border:0;font-size:18px;color:var(--ink)}.yd-s{display:flex;align-items:center;gap:12px;width:100%;padding:9px 0;border:0;border-top:1px solid var(--line);background:none;text-align:left}.yd-s span{flex:1;min-width:0}.yd-b b{font-size:1em;font-weight:800}.yd-b small{display:block}.yd-s i{flex:none;width:44px;height:25px;border-radius:13px;background:color-mix(in srgb,var(--ink) 28%,var(--panel));position:relative}.yd-s i:after{content:"";position:absolute;left:3px;top:3px;width:19px;height:19px;border-radius:50%;background:#fff}.yd-s.on i{background:var(--acc)}.yd-s.on i:after{left:22px}' +
      '.yd-o{display:block;width:100%;margin-bottom:8px;padding:10px 13px;border:2px solid var(--line);border-radius:7px;background:none;text-align:left}.yd-o.on{border-color:var(--acc)}.yd button:focus-visible{outline:2px solid var(--acc);outline-offset:2px}.yd-l button:hover b,.yd-w button:hover b,.yd-n button:hover{text-decoration:underline}' +
      '.yd-cr{display:grid;grid-template-columns:150px minmax(60px,1fr) 118px;gap:14px;align-items:center;padding:10px 0;border-top:1px solid var(--line);font-size:15px}.yd-cr b{text-align:right}.yd-cr i{position:relative;height:12px;border-radius:6px;background:color-mix(in srgb,var(--ink) 16%,var(--panel))}.yd-cr s{position:absolute;inset:0 auto 0 0;border-radius:6px;background:var(--acc)}.yd-cr u{position:absolute;top:-5px;width:3px;height:22px;margin-left:-1px;background:var(--ink)}' +
      'body.yd-end #view-now .ha-top,body.yd-end #view-now .ha-strip,body.yd-end #view-now .ha-foot{display:none}' +
      '@media(max-width:1000px){.yd.two,.yd.half{grid-template-columns:minmax(0,1fr)}.yd-l{grid-template-columns:repeat(auto-fit,minmax(180px,1fr))}}';
    document.head.appendChild(st);
  }
  function kindOf(d) {
    if (!d || !d.club || Y.state.noClub || Y.state.view !== 'now' || Y.state.mode !== 'live' || (d.liveMatch && d.liveMatch.match && d.liveMatch.match.live && !d.liveMatch.match.done)) return '';
    try { if (localStorage.getItem('yagobi.welcome') === 'show') return 'first'; } catch (e) { }
    var k = document.documentElement.getAttribute('data-uiskin') || '';
    return S.back ? 'back' : Y.seasonDone(d) && (!k || k === 'claude-classic') ? 'end' : '';   // the other themes draw the season's end in their own way
  }
  function paint() {
    var d = S.d, v = document.getElementById('view-now'), k = kindOf(d), h = document.getElementById('yg-day'), html = ''; if (!v || !v.parentNode) return;
    if (k) try { html = k === 'first' ? firstHtml(d) : k === 'back' ? backHtml(d) : endHtml(d); } catch (e) { html = ''; }
    document.body.classList.toggle('yd-end', k === 'end' && !!html);
    if (!html) { if (h) h.hidden = true; return; }
    css(); if (k === 'back') try { Y.mods.back.fold(); } catch (e) { }
    if (k === 'first' && !S.ask) { S.ask = 1; Y.loadMod('ovck', function () { try { Y.mods.ovck.quick(function (q) { S.ov = q; paint(); }); } catch (e) { } }); }
    if (!h) { h = document.createElement('div'); h.id = 'yg-day'; v.parentNode.insertBefore(h, v); h.addEventListener('click', click); h.addEventListener('error', function (e) { if (e.target.className === 'yd-p') e.target.remove(); }, true); }
    h.hidden = false; if (S.html !== html || !h.firstChild) { var f = document.activeElement, q = f && h.contains(f) && ['data-yd', 'data-ydo', 'data-ydz', 'data-ydt'].map(function (a) { return f.hasAttribute(a) ? '[' + a + '="' + f.getAttribute(a) + '"]' : ''; }).join(''); S.html = html; h.innerHTML = html; if (q) { f = h.querySelector(q); if (f) f.focus(); } }
  }
  function click(e) {
    var b = e.target.closest('button'), k; if (!b) return;
    if ((k = b.getAttribute('data-ydo'))) { if (S.ov) S.ov.flip(k); return paint(); }
    if ((k = b.getAttribute('data-ydz'))) { Y.zoomPick(k); return paint(); }
    if ((k = b.getAttribute('data-ydt'))) { S.pick = k; return paint(); }
    if (!(k = b.getAttribute('data-yd'))) return;
    if (k === 'go') { try { localStorage.setItem('yagobi.welcome', 'done'); } catch (er) { } if (Y.brief && Y.brief.setTempo) Y.brief.setTempo(S.pick, true); window.scrollTo(0, 0); return paint(); }
    if (k === 'x' || k === 'tale') { var B = S.back; S.back = null; paint(); if (k === 'tale' && B && B.tale) B.tale(); return; }
    if (S.kind === 'back') S.back = null;
    Y.navGo(k);
  }
  function tick(d, back) { if (back) S.back = back; S.d = d; S.kind = kindOf(d); paint(); }
  window.addEventListener('yagobi:view', function () { if (S.d) { S.kind = kindOf(S.d); paint(); } });
  Y.mods.dayhome = { tick: tick, calls: calls, outcome: outcome };
})();
