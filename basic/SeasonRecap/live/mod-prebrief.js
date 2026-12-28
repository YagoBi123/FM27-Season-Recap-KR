/* 경기 전 회의 한 장 (jacob 12-24 "4"): opponent, eleven, training and market from ONE request, so the four never disagree.
   A strip over 매치센터 › 다음 경기. Only with an AI connected; the cards below stay as they are. */
(function () {
  'use strict';
  const Y = window.YG; if (!Y || Y.mods.prebrief) return;
  const esc = Y.esc, str = x => typeof x === 'string' ? x.trim() : '';
  const ROWS = [['opp', '상대', '전술 보기', 'tactic'], ['xi', '선발', '선수단 보기', 'squad'], ['train', '훈련', '훈련 보기', 'training'], ['market', '이적시장', '이적시장 보기', 'market']];
  function css() {
    if (document.getElementById('pbfCss')) return;
    const e = document.createElement('style'); e.id = 'pbfCss';
    e.textContent = `.pbf.aip-blk{margin:0 0 14px}.pbf .aip-out{margin-top:8px;padding:14px 18px;background:var(--panel);border:1px solid var(--line);border-radius:8px}.pbf h3{margin:0 0 10px;font-size:20px;line-height:1.4;text-wrap:pretty}
.pbf-g{display:grid;grid-template-columns:1fr 1fr;gap:0 32px}.pbf-r{display:grid;grid-template-columns:72px minmax(0,1fr);gap:2px 12px;border-top:1px solid var(--line);padding:11px 0}.pbf-r b{color:var(--acc-t,var(--acc));font-size:14px;line-height:1.6}.pbf .pbf-r p{margin:0;font-size:15px;line-height:1.6;text-wrap:pretty}
.pbf-r button,.pbf-f button{all:unset;cursor:pointer;font-size:13px;color:var(--muted);text-decoration:underline;text-underline-offset:3px}.pbf-r button{grid-column:2;width:fit-content}.pbf :is(.pbf-r,.pbf-f) button:hover{color:var(--ink)}.pbf button:focus-visible{outline:2px solid var(--acc);outline-offset:2px}.pbf-f{border-top:1px solid var(--line);padding-top:10px}
@media(max-width:900px){.pbf-g{grid-template-columns:1fr}}`;
    document.head.appendChild(e);
  }
  // Who has played the most lately: minutes in our last three matches, from the match records.
  function legs(d, R) {
    const last = R.rows(d).filter(x => x.men.length).slice(-3); if (!last.length) return [];
    const m = {}; last.forEach(x => x.men.forEach(w => { if (w.min != null) m[w.n] = (m[w.n] || 0) + w.min; }));
    return ['[최근 ' + last.length + '경기에서 뛴 시간(분) · ' + last.map(x => x.date.slice(5) + ' ' + x.opp).join(', ') + ']', Object.keys(m).sort((a, b) => m[b] - m[a]).slice(0, 16).map(n => n + ' ' + m[n]).join(', ')];
  }
  function build(d, g) {
    const A = Y.mods.ai, R = Y.mods.recq, day = x => Date.parse(String(x || '').slice(0, 10)), left = Math.round((day(g.date) - day(d.gameDate)) / 864e5);
    const o = (d.table || []).find(r => r.team === g.opp), T = ['[우리 팀]'].concat(A.teamLines(d, { table: false }));
    T.push('[다음 경기] ' + g.date + ' (' + (left > 0 ? left + '일 뒤' : '오늘') + ') ' + (g.home ? '홈' : '원정') + ' vs ' + g.opp + ' · ' + (g.comp || ''));
    if (o) T.push('- 상대 ' + o.pos + '위 ' + o.played + '경기 ' + o.won + '승 ' + o.drawn + '무 ' + o.lost + '패 ' + o.gf + '득점 ' + o.ga + '실점, 최근(오래된→최근) ' + (o.form || '-'));
    try { const p = Y.matchOdds(Y.strengths(d), Y.myTeamName(d), g.opp, g.home); if (p) T.push('- 야고비 계산: 승 ' + Math.round(p.win * 100) + '% 무 ' + Math.round(p.draw * 100) + '% 패 ' + Math.round(p.loss * 100) + '%'); } catch (e) { }
    const met = R.run(d, { season: 'all', opp: g.opp, last: 4, title: '지난 맞대결' }); if (met.games.length) T.push('[지난 맞대결]', ...R.lines(met)); else (g.meetings || []).forEach(m => T.push('- 이번 시즌 맞대결 ' + m.date + ' ' + m.gf + '-' + m.ga));
    T.push('[우리 최근 흐름]', ...R.lines(R.run(d, { season: 'this', last: 5, title: '최근 5경기' })).slice(0, 3));
    T.push('[선수] 이름 | 자리 | 경기 | 골 | 평점 | 체력·상태');
    (d.squad || []).filter(p => p && p.name).forEach(p => T.push('- ' + p.name + ' | ' + (Y.posName(p.pos) || p.pos || '') + ' | ' + (p.apps || 0) + ' | ' + (p.goals || 0) + ' | ' + (p.rating ? (+p.rating).toFixed(2) : '-') + ' | ' + (p.injured ? '부상' : p.condition != null ? p.condition + '%' : '-')));
    T.push('[자주 쓴 선발] ' + (d.lineup || []).map(x => x && x.name).filter(Boolean).join(', '), ...legs(d, R));
    T.push('[부상]', ...(d.injuries || []).map(i => '- ' + i.player + ' ' + (i.what || '') + ' ' + (i.duration || '')));
    T.push('[그 뒤 일정]', ...(d.next || []).slice(1, 4).map(x => '- ' + x.date + ' ' + (x.home ? '홈' : '원정') + ' ' + x.opp));
    const m = d.market || {}, sc = Array.isArray(d.scouting) ? d.scouting : [], B = Y.scStore(d).board || {}, bd = Object.keys(B).map(k => B[k] && B[k].name).filter(Boolean);
    T.push('[이적시장] 예산 ' + (m.transferBudget || '-') + ', 남은 주급 ' + (m.wageLeft || '-') + (bd.length ? ' · 영입 보드: ' + bd.slice(0, 8).join(', ') : ' · 영입 보드 비어 있음'));
    sc.slice(0, 6).forEach(p => T.push('- 후보 ' + p.name + ' (' + (p.group || p.pos || '') + ', ' + (p.age || '') + '세) 몸값 ' + (p.valueMin || '?') + '~' + (p.valueMax || '?')));
    return { label: '경기 전 회의', text: T.join('\n'), task: '감독의 비서로서 다음 경기 전에 감독과 하는 짧은 회의를 정리해. 상대·선발·훈련·이적시장 네 가지를 한 번에 보고, 서로 어긋나지 않게 해(쉬게 하자는 선수에게 강한 훈련을 권하지 마. 경기가 하루 이틀 앞이면 훈련은 가볍게). 각 항목은 근거가 되는 숫자 하나와 할 일 하나를 넣어 1~2문장, 존댓말(~해요). 자료의 이름과 숫자만 쓰고, 자료에 없는 상대 선수·전술은 지어내지 마. 할 말이 없는 항목은 빈 문자열. 이모지 쓰지 마.\n출력은 아래 모양의 JSON 하나만. 키 이름은 그대로, 값은 한국어로.\n{ "top": "이 경기를 한 문장으로 (40자 안팎)", "opp": "상대 읽기", "xi": "선발에서 바꿀 곳이나 쉬게 할 선수", "train": "경기까지 남은 날의 훈련", "market": "지금 모자란 자리와 볼 후보" }' };
  }
  function render(o) {
    const r = ROWS.filter(x => str(o[x[0]])); if (!r.length) return '';
    return (str(o.top) ? '<h3>' + esc(str(o.top)) + '</h3>' : '') + '<div class="pbf-g">' + r.map(x => '<div class="pbf-r"><b>' + x[1] + '</b><p>' + esc(str(o[x[0]])) + '</p><button type="button" data-pbf="' + x[3] + '">' + x[2] + '</button></div>').join('') + '</div><div class="pbf-f"><button type="button" data-pbf="chat">이 내용으로 비서와 대화</button></div>';
  }
  function strip(d, g) {
    const A = Y.mods.ai; if (!A || !A.can || !A.can(d) || !g) return '';
    css(); if (!Y.mods.recq) Y.loadMod('recq');
    return A.block(d, A.weekId(g), { cls: 'pbf', what: '경기 전 회의', go: '회의 시작', empty: esc(g.opp) + '전을 앞두고 상대, 선발, 훈련, 이적시장을 한 번에 정리해요.', tip: '네 가지를 한 번에 물어요. 토큰은 약 4천이에요.', build: () => Y.mods.recq ? build(d, g) : null, render });
  }
  document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-pbf]'); if (!b) return; const k = b.getAttribute('data-pbf'); if (k === 'chat') window.__coachChat(); else Y.navGo(k); });
  Y.mods.prebrief = { strip };
})();
