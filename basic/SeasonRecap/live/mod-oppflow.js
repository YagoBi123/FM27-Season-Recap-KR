/* 매치센터 › 상대 분석. 우리 팀이 마친 리그 경기만 사용해요. */
(function (Y) {
  'use strict';
  const valid = (v, limit) => Number.isInteger(v) && v >= 0 && v <= limit;
  const date = t => typeof t === 'string' && /^\d{4}-\d\d-\d\d$/.test(t) &&
    Number.isFinite(Date.parse(t)) && new Date(t).toISOString().slice(0, 10) === t;
  function stats(games) {
    const n = games.length;
    let points = 0, gf = 0, ga = 0;
    for (const g of games) {
      points += g.res === 'W' ? 3 : g.res === 'D' ? 1 : 0;
      gf += g.gf;
      ga += g.ga;
    }
    return {n, points, ppg:n ? points / n : null, gf, ga};
  }
  function opposition(d) {
    const today = d && String(d.gameDate || '').slice(0, 10);
    if (!date(today)) return null;
    const sea = /^(\d{4})([\/-]\d{2,4})?$/.exec(d.season || '');
    const month = sea && (sea[2] ? '-07-01' : '-01-01');
    const start = sea && sea[1] + month, end = sea && (+sea[1]+1) + month;
    const scoped = g => g && date(g.date) && (!sea || (g.date>=start && g.date<end)) &&
      (!g.club || g.club===d.club) && (!g.career || g.career===d.career) &&
      (!g.season || g.season===d.season) && (!g.division || g.division===d.division) &&
      typeof g.opp==='string' && g.opp.trim() && g.opp!==d.club && !g.cancelled && !g.postponed && !g.live && !g.lv;
    const league = g => g.league === true && !g.friendly && !g.penWin && !g.penLoss &&
      (!g.comp || g.comp==='league' || g.comp===d.division);
    const matches = Array.isArray(d.next) ? d.next : [];
    const next = matches.filter(g => scoped(g) && g.date>=today && !g.res && !g.done && g.gf==null && g.ga==null &&
      (g.league!==true || league(g))).sort((a,b) => a.date.localeCompare(b.date))[0];
    // The same result may arrive twice. Conflicting scores are not evidence of a win or loss.
    const seen = new Map();
    for (const g of Array.isArray(d.recent) ? d.recent : []) {
      if (!scoped(g) || !league(g) || g.date>today || g.done===false || (Y && typeof g.home!=='boolean') ||
          !valid(g.gf,50) || !valid(g.ga,50) || g.res !== (g.gf>g.ga ? 'W' : g.gf===g.ga ? 'D' : 'L')) continue;
      const old = seen.get(g.date);
      if (!seen.has(g.date)) seen.set(g.date,g);
      else if (old && (old.opp!==g.opp || old.home!==g.home || old.gf!==g.gf || old.ga!==g.ga ||
        (old.oppId && g.oppId && old.oppId!==g.oppId))) seen.set(g.date,null);
    }
    const recent = [...seen.values()].filter(Boolean);
    recent.sort((a,b) => b.date.localeCompare(a.date));
    recent.splice(20);
    const rows = Array.isArray(d.table) ? d.table.filter(t => t && valid(t.played,100) && t.played>0) : [];
    const me = rows.find(t => t.mine), them = next && next.league === true && rows.find(t => t.team === next.opp);
    const per = (t,k) => t && valid(t[k],1000) && t.played>0 ? t[k] / t.played : null;
    return {next, me, them, recent, per, long:stats(recent), short:stats(recent.slice(0,5)),
      home:stats(recent.filter(g=>g.home===true)), away:stats(recent.filter(g=>g.home===false))};
  }
  function box(d, g) {
    // 모듈을 기다리는 사이 다른 경기, 커리어, 하프타임으로 바뀌면 자료를 읽지 않아요.
    if (!d || !g || g.league !== true || !d.career || !d.club ||
        (Y && (Y.state.data !== d || Y.state.view !== 'game' || Y.matchOn() || document.body.classList.contains('hts-on')))) return '';
    const m = d.liveMatch && d.liveMatch.match;
    if (m && m.done !== true && (m.live !== false || m.period || m.minute) && !/^FullTime$/i.test(String(m.period || ''))) return '';
    const scores = d.liveMatch && d.liveMatch.scores;
    if (Array.isArray(scores) && scores.some(s=>s && s.mine && s.live && !s.done)) return '';
    if (d.jobless || d.unemployed || d.noClub || (Y && Y.state.noClub)) return '';
    const o = opposition(d);
    if (!o || (!Y && !o.long.n) || !o.next || o.next.league !== true || g.opp !== o.next.opp || g.date !== o.next.date ||
        g.home !== o.next.home || g.live || g.done || g.cancelled || g.postponed || g.friendly) return '';
    const entry = (label,s) => s.n ? '<span>' + label + ' ' + s.n + '경기 <b>' + s.ppg.toFixed(2) + '</b></span>' : '';
    const delta = o.short.ppg-o.long.ppg;
    const trend = o.long.n>5 ? entry('최근',o.short) + '<span>최근 ' + o.long.n + '경기 대비 <b>' +
      (delta>0?'+':'') + delta.toFixed(2) + '</b></span>' : '';
    return '<yg-opp-flow data-opp-flow class="oc-top" style="margin-top:.6em;padding:.7em;background:var(--soft);color:var(--ink);font-size:14px;line-height:1.5">' +
      '<b style="width:100%">우리 팀 · 리그 경기당 승점</b>' + (o.long.n ? entry('최근',o.long) : '<span>확인된 리그 경기 기록이 없어요.</span>') + entry('홈',o.home) + entry('원정',o.away) + trend +
      (Y ? Y.modPiece('slteam','slot',[d,'flow']) : '') + '</yg-opp-flow>';
  }
  if (Y) {
    // 일반 배치는 gmd-opp에 그대로 두고, 기본 배치가 부가 자료를 mt-map으로 옮길 때만
    // 같은 요소를 정돈된 상대 분석 카드 안으로 돌려놓아요. 갱신 감시나 타이머는 쓰지 않아요.
    if (window.customElements && !customElements.get('yg-opp-flow')) {
      customElements.define('yg-opp-flow', class extends HTMLElement {
        connectedCallback() {
          const target = this.closest('.mt-map') && this.closest('.mdt')?.querySelector('.mt-opp');
          if (target) target.appendChild(this);
        }
      });
    }
    Y.mods.oppflow = {box};
  }
  else if (typeof module === 'object') module.exports = {opposition,box};
})(typeof window !== 'undefined' ? window.YG : null);
