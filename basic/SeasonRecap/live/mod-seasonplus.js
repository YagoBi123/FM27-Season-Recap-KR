/* season-plus-v1 · what the three story looks of the 시즌 결산 share (mod-seasonseries.js, mod-seasonnight.js, mod-seasonwiki.js): the season's matches with
   their scorers, each month with a name of its own, one line on what happened in a match, and a player's picture that fades into the page.
   Figures and pieces come from mod-seasonsum.js, the matches from mod-seasondeep.js. A figure that is not known is left out. */
(function () {
  'use strict';
  window.YG.mods.seasonplus = function (H) {
    const K = H.sum, { E, sum, num, sn, jo, jong, pts, wdl, clip } = K;
    const go = g => g && g.m && !g.S._rvArchived ? ' data-mcsel="' + E(g.m.id || [g.m.date, g.m.home, g.m.away].join('|')) + '" role="button" tabindex="0" title="경기 기록 보기"' : '';
    // the league matches in order with scorers where Yagobi saw them; [] when only the results are known
    function games(c) { if (c.pg) return c.pg; let L = []; try { L = H.deeper.dig(c).R; } catch (_) { L = c.R.map(g => ({ ...g, ev: [], rd: g.i + 1, pos: c.V ? c.V[g.i] : null, was: c.V && g.i ? c.V[g.i - 1] : null })); } return c.pg = c.G.length ? L.map(g => g.o ? g : { ...g, o: '상대 미상' }) : L.filter(g => g.o); }
    function months(c) {
      if (c.pm) return c.pm; const G = games(c); if (!G.length) return c.pm = [];
      const M = c.months.map((m, i) => { const L = G.slice(m.a, m.z + 1), n = r => L.filter(g => g.r === r).length; return { i, m: m.m, y: +m.k.slice(0, 4), name: m.m + '월', L, p: m.p, pos: m.pos, was: i && c.V ? c.V[m.a - 1] : null, w: n('W'), d: n('D'), l: n('L'), gf: sum(L, g => g.gf), ga: sum(L, g => g.ga), n: L.length, best: m === c.best }; });
      const used = {}; M.forEach((m, i) => { const q = [m.best && '가장 뜨거웠던 달', m.n === 1 && i === M.length - 1 && c.done && '마지막 한 경기', !m.l && m.n > 2 && '한 번도 지지 않은 달', !m.w && m.n > 2 && '승리가 멀었던 달', !i && m.l > m.w && '흔들린 출발', !i && m.w > m.l && '기분 좋은 출발', m.was && m.pos && m.was - m.pos > 2 && '순위를 끌어올린 달', m.was && m.pos && m.pos - m.was > 2 && '미끄러진 달', m.ga <= m.n * .6 && m.n > 2 && '골문을 잠근 달', m.gf >= m.n * 2 && '골이 쏟아진 달', m.ga >= m.n * 2 && '많이 내준 달', m.d > m.w && m.d > m.l && '비기고 또 비긴 달', m.w > m.l && '차곡차곡 쌓은 달', m.l > m.w && '버텨 낸 달', '숨을 고른 달'].filter(Boolean); m.t = q.find(x => !used[x]) || q[0]; used[m.t] = 1; });
      return c.pm = M;
    }
    const men = (g, us) => { const o = {}; g.ev.filter(e => !!e.us === us && e.who && !e.og).forEach(e => { const k = K.cleanName(e.who); (o[k] = o[k] || []).push(e); }); return Object.entries(o).sort((a, b) => b[1].length - a[1].length); };
    const last = s => H.lastName(s) || s;
    // what happened, in one or two short sentences. how: 'yo' (해요) or 'da' (한다)
    function tell(g, how = 'yo') {
      const Y = how === 'yo', M = men(g, true), win = g.r === 'W', o = [], top = M[0], turn = g.full && win ? g.ev.filter(e => e.us).find(e => e.a - e.b === 1 && g.ev.every(x => x.z <= e.z || x.a > x.b)) : null, save = g.full && g.r === 'D' ? g.ev[g.ev.length - 1] : null;
      if (top && top[1].length > 2) o.push(jo(last(top[0]), '이', '가') + ' ' + num(top[1].length) + ' 골' + (Y ? '을 넣었어요.' : '을 넣었다.'));
      else if (turn && turn.t > 79 && turn.who) o.push(turn.t + '분 ' + last(turn.who) + '의 골로 이' + (Y ? '겼어요.' : '겼다.'));
      else if (save && save.us && save.t > 79 && save.who) o.push(save.t + '분 ' + last(save.who) + '의 골로 비' + (Y ? '겼어요.' : '겼다.'));
      else if (top && top[1].length === 2) o.push(jo(last(top[0]), '이', '가') + ' 두 골' + (Y ? '을 넣었어요.' : '을 넣었다.'));
      else if (M.length === 2) o.push(last(M[0][0]) + (jong(last(M[0][0])) ? '과 ' : '와 ') + jo(last(M[1][0]), '이', '가') + (Y ? ' 골을 넣었어요.' : ' 골을 넣었다.'));
      else if (M.length === 1) o.push(jo(last(top[0]), '이', '가') + (Y ? ' 골을 넣었어요.' : ' 골을 넣었다.'));
      else o.push(win ? g.ga ? g.gf - g.ga > 1 ? Y ? '여유 있게 이겼어요.' : '여유 있게 이겼다.' : Y ? '한 골 차로 이겼어요.' : '한 골 차로 이겼다.' : Y ? '골문을 지키고 이겼어요.' : '무실점으로 이겼다.' : g.r === 'D' ? g.gf ? Y ? '골을 주고받고 비겼어요.' : '골을 주고받고 비겼다.' : Y ? '골 없이 비겼어요.' : '골 없이 비겼다.' : g.gf ? Y ? '따라가지 못하고 졌어요.' : '따라가지 못하고 졌다.' : Y ? '골을 넣지 못하고 졌어요.' : '골을 넣지 못하고 졌다.');
      if (g.was && g.pos) { const v = g.was - g.pos; o.push(v ? '순위는 ' + num(Math.abs(v)) + ' 계단 ' + (v > 0 ? '올라 ' : '내려가 ') + g.pos + (Y ? '위가 됐어요.' : '위가 됐다.') : '순위는 ' + g.pos + (Y ? '위 그대로예요.' : '위 그대로였다.')); }
      return o;
    }
    const PAL = ['#b3372f', '#1f7a4d', '#b97b12', '#5b3fa8', '#157a8c', '#a83a77', '#4b5a6b', '#8a5a2b'], hue = t => PAL[[...String(t)].reduce((a, c) => a * 31 + c.charCodeAt(0) >>> 0, 7) % PAL.length];
    const own = S => /^#[0-9a-f]{6}$/i.test(S.color || '') ? S.color : '#24509c';
    const team = (c, n) => c.T.find(t => K.cleanName(t.team) === K.cleanName(n || '')) || { team: n };
    // a player's picture, head and shoulders; a plain figure with the shirt number until it is there or when there is none
    const shape = (p, a = '#5f7db8', b = '#dbe6ff') => '<svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><path d="M8 100c1-25 18-36 42-36s41 11 42 36z" fill="' + a + '"/><circle cx="50" cy="38" r="21" fill="' + a + '"/>' + (p && p.number > 0 ? '<text x="50" y="92" text-anchor="middle" font-size="19" font-weight="800" fill="' + b + '">' + (+p.number) + '</text>' : '') + '</svg>';
    const photo = (p, cls = '', a, b) => '<span class="sp3 ' + cls + '">' + shape(p, a, b) + (/^\d+$/.test(String(p?.id ?? '')) ? '<img src="/img/face/' + p.id + '" alt="" decoding="async" onload="this.previousSibling&&this.previousSibling.remove()" onerror="this.remove()">' : '') + '</span>';
    const line = c => c.fate?.k === 'champ' ? (c.pred > 1 ? [c.pred + '위라던 팀이', '우승까지'] : ['끝까지 지킨', '맨 윗자리']) : !c.n ? ['새 시즌,', '곧 시작해요'] : !c.pred ? c.done ? [c.pos + '위로', '마친 시즌'] : ['지금은', c.pos + '위'] : c.done ? c.pred > c.pos ? [c.pred + '위라던 팀이', c.pos + '위까지'] : c.pred < c.pos ? [c.pred + '위를 꿈꾼 팀,', '끝은 ' + c.pos + '위'] : ['모두의 예상대로', c.pos + '위'] : ['예상은 ' + c.pred + '위,', '지금은 ' + c.pos + '위'];
    // our club in few letters, never one that could be a neighbour's too (맨체스터 시티 = 맨시티, not 맨체스터)
    const nick = c => { const n = cleanN(c.club), s = n.replace(/ (시티|유나이티드|FC)$/, ''); return { '맨체스터 시티': '맨시티', '맨체스터 유나이티드': '맨유' }[n] || (c.T.some(t => t !== c.us && cleanN(t.team).startsWith(s)) ? n : s); }, cleanN = t => String(H.cleanName(t || ''));
    // the competitions: a card each, and from six on one card with a line for each, or the letters get too small
    const comps = (L, T, one) => L.length > 5 ? [T(1, 360, L.length * 68, L.map(x => '<div style="flex:none;height:68u">' + one(x) + '</div>').join(''), 'zq-wd')] : L.map(x => T(1, 360, 84, one(x), 'zq-f3'));
    const gap = c => { const T = c.T, u = c.us; if (!u || !c.n || T.length < 2) return ''; const o = c.pos === 1 ? T.find(t => t.pos === 2) : T.find(t => t.pos === 1); if (!o || !K.ok(o.points) || !K.ok(u.points)) return ''; const d = Math.abs(o.points - u.points), nm = H.cleanName(o.team); return c.pos === 1 ? d ? '2위 ' + nm + '보다 ' + d + '점 앞' + (c.done ? '섰어요' : '서 있어요') : '2위 ' + nm + (jong(nm) ? '과' : '와') + ' 승점이 같' + (c.done ? '았어요' : '아요') : '1위 ' + nm + '까지 승점 ' + d + '점' + (c.done ? '이었어요' : '이에요'); };
    return { go, games, months, tell, men, last, hue, own, team, photo, shape, line, gap, nick, comps, css: '@media(max-width:1100px){#view-review#view-review .ss-nav:is(.ss-wiki,.ss-series,.ss-night) .ch{margin-inline:-20px;justify-content:space-between}#view-review#view-review .ss-nav:is(.ss-wiki,.ss-series,.ss-night) .ch button{padding-inline:2px;letter-spacing:-.05em}}'
      + '.ss .sp3{position:relative;display:block;overflow:hidden}.ss .sp3>:is(img,svg){position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:50% 10%}' };
  };
})();
