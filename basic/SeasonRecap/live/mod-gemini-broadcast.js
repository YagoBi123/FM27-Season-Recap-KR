/* 야고비 Gemini 스킨 전용 구조/인터랙션 모듈 (gemini-broadcast)
 * - html[data-uiskin="gemini-broadcast"] 일 때만 실행되며, 다른 스킨/기본으로 바꾸면 즉시 unmount 됩니다.
 * - 앱이 계산한 데이터(YG.state.data)를 읽기만 하며 버튼/기능을 제거하지 않습니다.
 * - 경기 중(10초/1초 갱신) 라이브 벤치/체력/하프타임 상태를 실시간 반영합니다.
 *   (yagobi gem-in-v1: 선수 팝업 innerHTML 가로채기는 뺐어요; 메모 입력 문제는 앱 쪽에서 고칠 일)
 */
(function () {
  'use strict';
  var Y = window.YG;
  if (!Y) return;
  var SID = 'gemini-broadcast';
  var KICKER = 'BROADCAST TELEMETRY';
  var STYLE = 'broadcast';
  var root = null;
  var lastHtml = '';

  function isOn() {
    return document.documentElement.getAttribute('data-uiskin') === SID;
  }
  function esc(s) {
    return Y.esc ? Y.esc(s) : String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function list(a) { return Array.isArray(a) ? a.filter(Boolean) : []; }
  function isNum(v) { return v !== null && v !== undefined && v !== '' && Number.isFinite(+v); }
  function join() {
    var out = [];
    for (var i = 0; i < arguments.length; i++) {
      if (arguments[i] !== undefined && arguments[i] !== null && arguments[i] !== '') out.push(arguments[i]);
    }
    return out.join(' · ');
  }

  function kpi(label, val) {
    if (val === undefined || val === null || val === '') return '';
    return '<div class="gms-kpi"><small>' + esc(label) + '</small><b>' + esc(val) + '</b></div>';
  }
  function pill(attr, val, text, sub, cls) {
    return '<button type="button" class="gms-pill' + (cls ? ' ' + cls : '') + '" data-gms-' + attr + '="' + esc(val) + '">'
      + '<span>' + esc(text) + '</span>' + (sub ? '<em>' + esc(sub) + '</em>' : '') + '</button>';
  }

  function renderHome(d) {
    var st = d.status || {};
    var mk = d.market || {};
    var nx = list(d.next)[0] || {};
    var rc = list(d.recent)[0];
    var sq = list(d.squad);
    var XN = Y.xiNow(d), xi = list(XN.lineup).filter(function (p) { return p && p.name; });

    var kpis = [
      kpi('리그 순위', st.position > 0 ? st.position + '위' : '–'),
      kpi('승점', st.points != null ? st.points + '점' : '–'),
      kpi('이적 예산', mk.transferBudget != null ? mk.transferBudget : '–'),
      kpi('주급 여유', mk.wageLeft || mk.wageBudget || '')
    ].join('');

    var subLine = join(
      d.division,
      d.season,
      nx.opp ? ('다음 경기: vs ' + nx.opp + (nx.home === true ? ' (홈)' : nx.home === false ? ' (원정)' : '')) : '',
      rc && isNum(rc.gf) && isNum(rc.ga) ? ('직전 ' + rc.opp + '전 ' + rc.gf + '-' + rc.ga) : ''
    );

    var strip = '';
    if (STYLE === 'matchbook') {
      strip = '<div class="gms-strip"><span class="gms-lbl">빠른 이동</span>'
        + pill('tab', 'game', '매치센터 브리핑 ↗', nx.opp || '')
        + pill('tab', 'squad', '선수단 · 주전/후보 ↗', sq.length ? sq.length + '명' : '')
        + pill('tab', 'scout', '스카우팅 · 보강 ↗', '')
        + pill('tab', 'story', '구단 신문 ↗', '')
        + '</div>';
    } else if (STYLE === 'hud' && (Y.dkUrgent || Y.dkCheck) && sq.length) {
      var rows = ((Y.dkUrgent || Y.dkCheck)(d) || {}).rows || [];
      var weak = rows.filter(function (r) { return r.lv !== 'good'; }).slice(0, 4);
      strip = '<div class="gms-strip"><span class="gms-lbl">포지션 레이더</span>'
        + (weak.length
          ? weak.map(function (r) { return pill('tab', 'squad', r.k + ' 점검', (Y.DK_KO && Y.DK_KO[r.k]) || '', r.lv === 'bad' ? 'bad' : 'warn'); }).join('')
          : pill('tab', 'squad', '전 포지션 뎁스 양호', (Y.formNow ? Y.formNow(d) : d.formation) || ''))
        + pill('tab', 'tactic', '전술 연구실 ↗', '')
        + '</div>';
    } else if (STYLE === 'dugout' && sq.length) {
      var watch = sq.filter(function (p) { return p.injured || (isNum(p.cond) && +p.cond < 80); }).slice(0, 5);
      strip = '<div class="gms-strip"><span class="gms-lbl">컨디션 · 부상 체크</span>'
        + (watch.length
          ? watch.map(function (p) { return pill('player', p.name, p.name, p.injured ? '부상' : (p.cond + '%'), p.injured ? 'bad' : 'warn'); }).join('')
          : pill('tab', 'training', '부상 · 체력 경고 없음', '훈련 보기 ↗'))
        + '</div>';
    } else if (STYLE === 'atelier' && sq.length) {
      var topG = sq.slice().sort(function (a, b) { return (+b.goals || 0) - (+a.goals || 0); })[0];
      var topA = sq.slice().sort(function (a, b) { return (+b.assists || 0) - (+a.assists || 0); })[0];
      var topR = sq.filter(function (p) { return (+p.apps || 0) >= 2; }).sort(function (a, b) { return (+b.rating || 0) - (+a.rating || 0); })[0];
      strip = '<div class="gms-strip"><span class="gms-lbl">시즌 리더</span>'
        + (topG && +topG.goals > 0 ? pill('player', topG.name, topG.name, topG.goals + '골') : '')
        + (topA && +topA.assists > 0 ? pill('player', topA.name, topA.name, topA.assists + '도움') : '')
        + (topR && +topR.rating > 0 ? pill('player', topR.name, topR.name, '평점 ' + topR.rating) : '')
        + pill('tab', 'records', '기록실 전체 ↗', '')
        + '</div>';
    } else if (xi.length) {
      strip = '<div class="gms-strip"><span class="gms-lbl">' + (XN.xiSrc === 'fm' ? '선발 라인업' : '자주 쓴 선발') + '</span>'
        + xi.slice(0, 11).map(function (p) { return pill('player', p.name, p.name, p.pos || ''); }).join('')
        + '</div>';
    }

    return '<div class="gms-top"><div><span class="gms-kicker">' + esc(KICKER + ' · HOME') + '</span>'
      + '<h2 class="gms-title">' + esc(d.club || '우리 구단') + '</h2>'
      + '<div class="gms-sub">' + esc(subLine) + '</div></div>'
      + '<div class="gms-kpis">' + kpis + '</div></div>' + strip;
  }

  function renderLiveMatch(d, m) {
    var side = m.mineHome === false ? 'a' : 'h';
    var oppSide = side === 'h' ? 'a' : 'h';
    var men = list(Y.mcMarkCopy ? Y.mcMarkCopy(list(m[side + 'Men'])) : m[side + 'Men']);
    var onField = men.filter(function (p) { return p && p.name && !p.gone && p._mtOff !== true && !p.red && p.off == null; });
    var isHT = String(m.overview) === 'True' || /ht|half|하프/i.test(String(m.period || ''));
    var hs = m[side + 'Stats'] || {}, as = m[oppSide + 'Stats'] || {};

    var alerts = onField.filter(function (p) {
      return p.injured || p._inj || p.yellow || (isNum(p.cond) && +p.cond < 74);
    }).sort(function (a, b) {
      return (isNum(a.cond) ? +a.cond : 99) - (isNum(b.cond) ? +b.cond : 99);
    });

    var kpis = [
      kpi(isHT ? '하프타임' : '경기 시간', isHT ? 'HT 점검' : (m.time || 'LIVE')),
      kpi('누적 xG', hs.ExpectedGoals != null && as.ExpectedGoals != null ? (hs.ExpectedGoals + ' : ' + as.ExpectedGoals) : ''),
      kpi('점유율', hs.TotalPossession != null ? (hs.TotalPossession + '%') : ''),
      kpi('체력·경고 주의', alerts.length + '명')
    ].join('');

    var strip = '<div class="gms-strip"><span class="gms-lbl">' + (isHT ? '하프타임 교체·체력 점검' : '실시간 벤치 모니터') + '</span>'
      + (alerts.length
        ? alerts.slice(0, 6).map(function (p) {
            var tag = (p.injured || p._inj) ? '부상 주의' : (p.yellow ? '경고 1' : '') + (isNum(p.cond) ? (p.yellow ? ' · ' : '') + p.cond + '%' : '');
            return pill('player', p.name, p.name, tag, (p.injured || p._inj || (+p.cond < 65)) ? 'bad' : 'warn');
          }).join('')
        : '<span class="gms-sub">출전 선수 전원 체력·카드 상태 안정</span>')
      + '</div>';

    return '<div class="gms-top"><div><span class="gms-kicker">' + esc(KICKER + (isHT ? ' · HALF-TIME' : ' · IN-MATCH LIVE')) + '</span>'
      + '<h2 class="gms-title">' + esc((m.home || '') + '  ' + (m.hs != null ? m.hs : '0') + ' – ' + (m.as != null ? m.as : '0') + '  ' + (m.away || '')) + '</h2>'
      + '<div class="gms-sub">' + esc(join(m.comp, m.date, isHT ? '하프타임 전술·교체 점검 중' : '실시간 경기 데이터 수신 중')) + '</div></div>'
      + '<div class="gms-kpis">' + kpis + '</div></div>' + strip;
  }

  function renderRoomHeader(d, room, key) {
    var st = d.status || {}, mk = d.market || {}, sq = list(d.squad);
    var roomTitles = { match: '매치센터', squad: '선수단', buy: '이적시장', rec: '기록실', play: '클럽하우스' };
    var kpis = '';
    if (room.k === 'squad') {
      kpis = kpi('포메이션', (Y.formNow ? Y.formNow(d) : d.formation) || '–') + kpi('등록 선수', sq.length ? sq.length + '명' : '–');
    } else if (room.k === 'buy') {
      kpis = kpi('이적 예산', mk.transferBudget != null ? mk.transferBudget : '–') + kpi('주급 여유', mk.wageLeft || mk.wageBudget || '–');
    } else if (room.k === 'rec') {
      kpis = kpi('현재 순위', st.position > 0 ? st.position + '위' : '–') + kpi('경기 수', st.played != null ? st.played + '경기' : '–');
    } else {
      kpis = kpi('시즌', d.season || '–') + kpi('게임 날짜', d.gameDate || '–');
    }
    return '<div class="gms-top"><div><span class="gms-kicker">' + esc(KICKER + ' · ' + String(room.k || '').toUpperCase()) + '</span>'
      + '<h2 class="gms-title">' + esc((roomTitles[room.k] || room.n || '') + ' · ' + (d.club || '')) + '</h2>'
      + '<div class="gms-sub">' + esc(join(d.division, d.season, d.gameDate)) + '</div></div>'
      + '<div class="gms-kpis">' + kpis + '</div></div>';
  }

  function paint(rooms, room, key, live) {
    if (!isOn() || document.body.classList.contains('mini')) {
      close();
      return;
    }
    var d = Y.state && Y.state.data;
    var bar = document.getElementById('v6bar');
    if (!d || !room || !bar) {
      if (root) root.remove();
      root = null;
      lastHtml = '';
      return;
    }
    var m = (d.liveMatch && d.liveMatch.match) || {};
    var isMatchTab = room.k === 'match' && key === 'game';
    if (isMatchTab && live) { close(); return; }   // gem-in-v1: 경기 중에는 점수판·교체 체크와 겹치고 매번 다시 그려서 판을 안 띄워요 (FPS)
    var anchor = (isMatchTab && live) ? document.getElementById('sbSlim') : null;

    if (!root) {
      root = document.createElement('section');
      root.id = 'gm-stage';
      root.setAttribute('data-gm-skin', SID);
      root.onclick = function (ev) {
        var b = ev.target && ev.target.closest ? ev.target.closest('button[data-gms-player],button[data-gms-tab]') : null;
        if (!b) return;
        if (b.dataset.gmsPlayer && Y.openPlayer) Y.openPlayer(b.dataset.gmsPlayer);
        else if (b.dataset.gmsTab) {
          var targetBtn = document.querySelector('#v6bar [data-v6tab="' + b.dataset.gmsTab + '"], #v6sub [data-v6tab="' + b.dataset.gmsTab + '"]');
          if (targetBtn) targetBtn.click();
          else if (Y.navGo) Y.navGo(b.dataset.gmsTab);
        }
      };
    }

    if (anchor && anchor.parentNode) {
      if (anchor.nextElementSibling !== root) anchor.after(root);
    } else if (bar.parentNode) {
      if (bar.previousElementSibling !== root) bar.before(root);
    }

    var html = '';
    if (isMatchTab && live) html = renderLiveMatch(d, m);
    else if (key === 'now') html = renderHome(d);
    else html = renderRoomHeader(d, room, key);

    if (html !== lastHtml) {
      lastHtml = html;
      root.innerHTML = html;
    }
  }

  function close() {
    if (root) root.remove();
    root = null;
    lastHtml = '';
  }

  Y.mods = Y.mods || {};
  Y.mods[SID] = { paint: paint, close: close };
})();
