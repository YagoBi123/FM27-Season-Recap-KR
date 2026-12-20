/* GX7 · read-only views. Requested through loadMod only on demand. */
(function (Y) {
  'use strict';
  if (!Y || !Y.mods || Y.mods.gx7) return;
  var api = {};
  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[c];
    });
  }
  function valid(n) {
    return (typeof n === 'number' || (typeof n === 'string' && n.trim() !== '')) && Number.isFinite(+n);
  }
  function fmt(n, digits) {
    return valid(n) ? (+n).toFixed(digits || 0).replace(/\B(?=(\d{3})+(?!\d))/g, ',') : '–';
  }
  function blank(message) { return '<div class="gx7 gx7-empty">' + esc(message) + '</div>'; }
  function cap(kicker, title, right) {
    return '<div class="gx7-cap"><div><small>' + esc(kicker) + '</small><b>' + esc(title) +
      '</b></div>' + (right ? '<div class="gx7-side">' + right + '</div>' : '') + '</div>';
  }
  function foot(a, b) {
    return '<div class="gx7-foot"><span>' + esc(a) + '</span>' + (b ? '<span>' + esc(b) + '</span>' : '') + '</div>';
  }
  var css = `
.gx7 {
  --gx-bg:var(--bg,#121212);--gx-panel:var(--panel,#1c1c1c);--gx-soft:var(--soft,#242424);
  --gx-ink:var(--ink,#ededed);--gx-muted:var(--muted,#b4b4b4);--gx-line:var(--hair,var(--line,rgba(255,255,255,.08)));
  --gx-acc:var(--acc,#f2b134);--gx-up:var(--ok,#66b88e);--gx-down:var(--bad,#d17261);
  container-type:inline-size;display:block;width:100%;min-width:0;max-width:100%;
  font-family:Pretendard,"Noto Sans KR","Malgun Gothic",system-ui,sans-serif;font-size:14px;line-height:1.4;
  font-variant-numeric:tabular-nums lining-nums;color:var(--gx-ink);text-align:left;letter-spacing:-.2px;
  word-break:keep-all;overflow-wrap:anywhere;
}
html[data-uiskin="claude-classic"]:not([data-theme="light"]) .gx7{--gx-line:rgba(255,255,255,.08);--gx-up:color-mix(in srgb,var(--ok,#66b88e) 75%,var(--ink));--gx-down:color-mix(in srgb,var(--bad,#d17261) 75%,var(--ink))}
.gx7,.gx7 *{box-sizing:border-box}
.gx7 .gx7-box{min-width:0;background:var(--gx-panel);border:1px solid var(--gx-line);border-radius:2px}
.gx7 .gx7-cap,.gx7 .gx7-foot{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 12px}
.gx7 .gx7-cap{position:relative;padding:10px 16px;min-height:62px;background:linear-gradient(105deg,var(--gx-soft),var(--gx-panel));border-bottom:1px solid var(--gx-line)}
.gx7 .gx7-cap:before{content:"";position:absolute;left:0;top:14px;width:2px;height:34px;background:var(--gx-acc)}
.gx7 .gx7-cap>div:first-child>small{display:block;font-size:12px;font-weight:800;line-height:16px;letter-spacing:1.35px;text-transform:uppercase;color:var(--gx-acc)}
.gx7 .gx7-cap>div:first-child>b{display:block;font-size:20px;line-height:1.25;font-weight:800;letter-spacing:-.8px;color:var(--gx-ink)}
.gx7 .gx7-side,.gx7 .gx7-foot,.gx7.gx7-empty{font-size:12px;color:var(--gx-muted);font-weight:400}
.gx7 .gx7-side{min-width:0;max-width:100%}
.gx7 .gx7-foot{padding:8px 16px;border-top:1px solid var(--gx-line);background:color-mix(in srgb,var(--gx-bg) 32%,var(--gx-panel))}
.gx7.gx7-empty{padding:10px 14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gx7 .gx7-kpis{display:flex;flex-wrap:wrap;border-bottom:1px solid var(--gx-line);background:color-mix(in srgb,var(--gx-soft) 55%,var(--gx-panel))}
.gx7 .gx7-kpis>div{flex:1 1 78px;padding:10px 12px;border-right:1px solid var(--gx-line)}
.gx7 .gx7-kpis>div:last-child{border:0}
.gx7 .gx7-kpis>div>small{display:block;font-size:12px;font-weight:400;color:var(--gx-muted)}
.gx7 .gx7-kpis>div>b{display:block;font-size:20px;margin-top:4px;font-weight:800;line-height:1.2;letter-spacing:-.5px}
.gx7 .gx7-acc{color:var(--gx-acc)}.gx7 .gx7-up{color:var(--gx-up)}.gx7 .gx7-down{color:var(--gx-down)}.gx7 .gx7-mute{color:var(--gx-muted)}
.gx7 :focus-visible{outline:2px solid var(--gx-acc);outline-offset:2px}
.gx7 svg{max-width:100%;font-family:inherit;font-variant-numeric:tabular-nums}
@container (max-width:480px){.gx7 .gx7-cap,.gx7 .gx7-foot{padding-inline:10px}.gx7 .gx7-kpis>div{padding:8px}}
`;
  // GX 01 · Today
  (function () {
    css += `
.gx7-today{margin-block:0 12px}
.gx7-today .gx7-head{display:grid;grid-template-columns:1.16fr 1.03fr 1fr;border-top:2px solid var(--gx-acc)}
.gx7-today .gx7-head>div:not(.gx7-foot){min-width:0;padding:16px 20px;display:flex;flex-direction:column;gap:12px;justify-content:space-between}
.gx7-today .gx7-head>div+div{border-inline-start:1px solid var(--gx-line)}
.gx7-today .gx7-head>.gx7-foot{grid-column:1/-1;border-inline-start:0}
.gx7-today .gx7-club{position:relative;isolation:isolate;overflow:hidden;background:linear-gradient(112deg,var(--gx-panel) 14%,color-mix(in srgb,var(--gx-acc) 7%,var(--gx-panel)))}
.gx7-today .gx7-pitch{position:absolute;width:54%;right:-7%;bottom:-10%;color:var(--gx-acc);opacity:.18;transform:skewY(-14deg);z-index:-1}
.gx7-today .gx7-clubtitle,.gx7-today .gx7-pair,.gx7-today .gx7-flags{display:flex;align-items:center;gap:8px;min-width:0}
.gx7-today .gx7-pair{justify-content:space-between;flex-wrap:wrap}
.gx7-today .gx7-clubtitle{font-size:25px;font-weight:800;letter-spacing:-1px;line-height:1.25}
.gx7-today .gx7-crest{width:32px;height:32px;object-fit:contain}
.gx7-today .gx7-head small,.gx7-today .gx7-who small,.gx7-today .gx7-sub{font-size:12px;font-weight:400;color:var(--gx-muted)}
.gx7-today .gx7-club>small{font-weight:800;letter-spacing:1.5px;color:var(--gx-acc)}
.gx7-today .gx7-stats{display:flex;align-items:center;gap:20px}
.gx7-today .gx7-stats>div+div{border-left:1px solid var(--gx-line);padding-left:20px}
.gx7-today .gx7-stats small{display:block;margin-bottom:4px}
.gx7-today .gx7-head strong{font-size:25px;font-weight:800;letter-spacing:-.65px;line-height:1.12}
.gx7-today .gx7-head em{font-size:14px;font-weight:600;font-style:normal;margin-left:3px}
.gx7-today .gx7-flags{gap:3px}
.gx7-points{flex:1 1 0}
.gx7-points b{flex:1 1 0;white-space:nowrap;font-size:12px;text-align:center}
.gx7-points b:before{content:"";display:block;height:18px;margin-bottom:2px;background:linear-gradient(to top,currentColor var(--p),var(--gx-line) var(--p))}
.gx7-ppg>*{white-space:nowrap}
.gx7-today .gx7-flags i{font-family:inherit;font-style:normal;font-size:12px;font-weight:800;line-height:22px;width:22px;text-align:center;background:color-mix(in srgb,currentColor 13%,var(--gx-panel));border-bottom:2px solid currentColor}
.gx7-today .gx7-spark{width:100px;height:36px;color:var(--gx-acc)}
.gx7-today .gx7-sbar,.gx7-today .gx7-ga{display:flex;gap:2px;height:8px;background:var(--gx-soft)}
.gx7-today .gx7-sbar>i{background:currentColor}
.gx7-today .gx7-boards{margin-top:12px;display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
.gx7-today .gx7-boards>.gx7-box{display:flex;flex-direction:column}
.gx7-today .gx7-boards .gx7-foot{margin-top:auto}
.gx7-today .gx7-line,.gx7-today .gx7-sub{display:grid;align-items:center;gap:8px;min-width:0;padding:9px 14px;border-bottom:1px solid var(--gx-line);grid-template-columns:36px minmax(100px,1.3fr) minmax(64px,1fr) 30px 30px 36px;text-align:right;min-height:40px;font-weight:600}
.gx7-today .gx7-line:last-of-type{border:0}
.gx7-today .gx7-line.gx7-review{grid-template-columns:40px minmax(80px,1fr) auto minmax(86px,auto);min-height:43px}
.gx7-today .gx7-line>span:first-child,.gx7-today .gx7-who{text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}
.gx7-today .gx7-line>span:first-child{color:var(--gx-muted);font-size:12px}
.gx7-today .gx7-sub{display:flex;justify-content:space-between;background:var(--gx-soft);min-height:32px;padding:7px 14px}
.gx7-today .gx7-line.gx7-hd{font-size:12px;color:var(--gx-muted);min-height:32px;padding-block:7px;font-weight:400}
.gx7-today .gx7-ga{position:relative;gap:1px}
.gx7-today .gx7-ga i:first-child{background:var(--gx-acc)}
.gx7-today .gx7-ga i+i{background:var(--gx-muted)}
.gx7-today .gx7-ga u{position:absolute;top:-3px;bottom:-3px;width:1px;background:var(--gx-ink)}
.gx7-today .gx7-who[data-pid]{cursor:pointer}
.gx7-today .gx7-who[data-pid]:hover{color:var(--gx-acc);text-decoration:underline}
.gx7-today .gx7-head .gx7-pair>.gx7-up{color:var(--gx-up)}
.gx7-today .gx7-head .gx7-pair>.gx7-down{color:var(--gx-down)}
.gx7-today .gx7-aux>summary{font-weight:600;font-size:12px;color:var(--gx-muted);cursor:pointer;padding:9px 12px;background:var(--gx-panel);border:1px solid var(--gx-line)}
.gx7-today .gx7-aux{margin-top:12px}
@container(max-width:980px){.gx7-today .gx7-boards{grid-template-columns:1fr}.gx7-today .gx7-head>div:not(.gx7-foot){padding:12px}.gx7-today .gx7-spark{width:72px}}
@container(max-width:800px){.gx7-today .gx7-head{grid-template-columns:1fr 1fr}.gx7-today .gx7-club{grid-column:1/-1}.gx7-today .gx7-head>div+div{border-top:1px solid var(--gx-line)}}
@container(max-width:560px){.gx7-today .gx7-head{grid-template-columns:1fr}.gx7-today .gx7-line{grid-template-columns:24px minmax(52px,1fr) 28px 28px 36px;gap:4px;padding-inline:8px}.gx7-today .gx7-line:not(.gx7-review)>span:nth-child(3){display:none}.gx7-today .gx7-line.gx7-review{grid-template-columns:30px minmax(52px,1fr) auto}.gx7-today .gx7-review>span:nth-child(3){display:none}.gx7-today .gx7-who{white-space:normal}}
`;
    function streak(d,s,ppg,review) {
      const form = String(s.form || '').slice(-Math.min(6,+s.played));
      if (!/^[WDL]+$/.test(form)) return blank('최근 리그 경기 기록이 없습니다.');
      const verified = g => valid(g.gf) && valid(g.ga) &&
        (g.season ? g.season === d.season : review);
      const n = form.length, games = (Array.isArray(d.recent) ? d.recent : [])
        .filter(g => g && g.league === true && (!review || verified(g)))
        .slice(0,n).reverse();
      const tips = n === games.length && games.every((g,i) =>
        (review || verified(g)) &&
        form[i] === (+g.gf === +g.ga ? 'D' : +g.gf > +g.ga ? 'W' : 'L'));
      let earned = 0;
      const pts = review && [0], flags = [...form].map((v,i) => {
        const [p,label,tone] = {W:[3,'승','up'],D:[1,'무','mute'],L:[0,'패','down']}[v], g = games[i];
        earned += p;
        if (review) pts.push(earned);
        const title = esc(label + (review?'':' '+p+'점') + (tips ? ' · '+(g.opp?g.opp+' · ':'')+g.gf+'–'+g.ga : ''));
        const attr = `class="gx7-${tone}" title="${title}" aria-label="${title}"`;
        return review ? `<i ${attr}>${v}</i>` : `<b ${attr} style="--p:${p*100/3}%">${label} ${p}</b>`;
      }).join('');
      const av = earned/n, diff = +(av-ppg).toFixed(2), tone = diff>0?'up':diff<0?'down':'mute';
      const run = s.unbeatenRun>=2 ? fmt(s.unbeatenRun)+'경기 무패' : '', points = earned+' / '+3*n+'점';
      const pair = '<div class="gx7-pair">';
      if (!review) return `<div>${pair}<b>리그 최근 ${n}경기</b><small>${run||'오른쪽이 최신'} · ${points}</small></div>
        ${pair}<div class="gx7-flags gx7-points" title="오른쪽이 최신">${flags}</div><small>승점<br>0–3</small></div>
        <div class="gx7-pair gx7-ppg"><span><small>최근</small> <strong class="gx7-acc">${fmt(av,2)}</strong></span><span><small>시즌</small> <b>${fmt(ppg,2)}</b></span><b class="gx7-${tone}">${diff>0?'+':diff<0?'−':''}${fmt(Math.abs(diff),2)}</b></div></div>`;
      const coords = pts.map((p,j) => (4+92*j/n).toFixed(1)+','+(31-p*26/Math.max(earned,1)).toFixed(1));
      return `<div>${pair}<b>최근 ${n}경기</b><small class="gx7-up">${run||'최근 경기 →'}</small></div>` +
        `${pair}<div class="gx7-flags">${flags}</div><b>${points}</b></div>` +
        `${pair}<div class="gx7-stats"><div><small>경기당 승점</small><strong class="gx7-acc">${fmt(av,2)}</strong></div></div>` +
        `<svg class="gx7-spark" viewBox="0 0 100 36" role="img" aria-label="승점 누계 ${pts.join(', ')}"><path d="M4 32H96" stroke="var(--gx-line)"/><polyline points="${coords.join(' ')}" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="96" cy="${earned?5:31}" r="3" fill="currentColor"/></svg>` +
        `<small class="gx7-${tone}">${diff>0?'▲ +':diff<0?'▼ ':''}${fmt(diff,2)}</small></div></div>`;
    }
    function record(s) {
      var values = [s.won,s.drawn,s.lost], tones = ['up','mute','down'];
      if (!values.every(valid)) return blank('리그 전적이 없습니다.');
      return '<div><div class="gx7-pair"><b>리그 전적</b><small>n = ' + fmt(s.played) + '경기</small></div><div class="gx7-pair">' +
        values.map(function (v,j) { return '<strong class="gx7-' + tones[j] + '">' + fmt(v) + '<em>' + ['승','무','패'][j] + '</em></strong>'; }).join('') +
        '</div><div class="gx7-sbar">' + values.map(function (v,j) { return +v > 0 ? '<i class="gx7-' + tones[j] + '" style="flex:' + (+v) + '"></i>' : ''; }).join('') +
        '</div><div class="gx7-pair"><small>득점</small><b>' + fmt(s.goalsFor) + '</b><small>실점</small><b>' + fmt(s.goalsAgainst) + '</b><small>득실차</small><b>' +
        (valid(s.goalsFor) && valid(s.goalsAgainst) ? fmt(s.goalsFor-s.goalsAgainst) : '–') + '</b></div></div>';
    }
    // 1105 · The three boards share a roster and the existing home records toggle.
    function lrBoards(sq, d) {
      const roster = sq.filter(p => p && typeof p.name === 'string' && p.name.trim());
      if (!roster.length) return '<div class="gx7-boards lr-boards">' + blank('선수단 기록이 없습니다.') + '</div>';
      const count = n => valid(n) && Number.isSafeInteger(+n) && +n >= 0;
      const mins = p => count(p.minutes) ? +p.minutes : -1;
      const rate = (key, n) => valid(n) && +n >= 0 && +n <= 100 ? key + ' ' + fmt(n) + '%' : '';
      const name = p => {
        const pid = esc(Y.cleanName ? Y.cleanName(p.name) : p.name);
        const uid = +p.id > 0 ? ' data-puid="' + esc(p.id) + '"' : '';
        return '<button type="button" class="gx7-who" data-pid="' + pid + '"' + uid +
          ' title="' + esc(p.name) + '">' + esc(p.name) + '</button>';
      };
      const band = (label, value, tone) => '<div class="lr-band ' + (tone || '') + '"><span>' +
        esc(label) + '</span><b>' + esc(value) + '</b></div>';
      const note = text => '<div class="lr-bnote">' + esc(text) + '</div>';
      const empty = text => '<div class="lr-bempty">' + esc(text) + '</div>';
      const card = (id, title, scope, content, footer) => '<div class="gx7-box lr-bcard">' +
        lrCap(id, title, scope) + content + note(footer) + '</div>';

      const hurt = roster.filter(p => p.injured);
      const dated = roster.filter(p => !p.loanedIn && p.contract);
      const expiring = dated.filter(p => Y.activeContract(d, p)).sort((a,b) => a.contract.localeCompare(b.contract));
      const checkCount = dated.length - expiring.length;
      const due = expiring.filter(p => p.contract === expiring[0].contract);
      function check(p, injury) {
        const metric = injury ? rate('컨디션', p.cond) : (mins(p) >= 0 ? '출전 ' + fmt(p.minutes) + '분' : '');
        const extra = injury ? rate('감각', p.sharp) : (p.wageShown === true && p.wageText ? '주급 ' + p.wageText : '');
        return '<div class="lr-check"><span>' + esc(p.pos) + '</span>' + name(p) +
          '<span>' + esc(metric) + '</span><span>' + esc(extra) + '</span></div>';
      }
      const checks = card('TEAM SHEET', '오늘의 점검', '선수단 ' + roster.length + '명',
        band('부상 표시', hurt.length + '명', 'lr-injury') +
        (hurt.slice(0, 2).map(p => check(p, true)).join('') || empty('부상 표시가 없습니다.')) +
        band('가장 먼저 끝나는 계약', due.length ? due[0].contract.replace(/-/g, '.') + ' · ' + due.length + '명' : '–', 'lr-expiry') +
        (due.slice(0, 2).map(p => check(p, false)).join('') || empty('확인된 계약 만료일이 없습니다.')),
        (checkCount ? '계약 상태 확인 ' + checkCount + '명 · ' : '') + '항목별 최대 2명 표시');

      // Include known 0+0 records in the baseline, but only positive totals in the top five.
      const scoring = roster.filter(p => count(p.goals) && count(p.assists));
      const ga = p => +p.goals + (+p.assists);
      const avg = scoring.length ? scoring.reduce((sum,p) => sum + ga(p), 0) / scoring.length : 0;
      const top = scoring.filter(p => ga(p) > 0).sort((a,b) =>
        ga(b) - ga(a) || b.goals - a.goals || mins(b) - mins(a)).slice(0, 5);
      const best = top.length ? ga(top[0]) : 0;
      const header = '<div class="lr-points lr-phead"><span>순위</span><span>선수</span>' +
        '<span>골 + 도움</span><span>골</span><span>도움</span><span>합계</span></div>';
      const scores = top.map((p,i) => {
        const bar = '<span aria-hidden="true" class="lr-split"><i style="width:' + p.goals * 100 / best +
          '%"></i><i style="width:' + p.assists * 100 / best + '%"></i><u style="left:' + avg * 100 / best + '%"></u></span>';
        return '<div class="lr-points"><span>' + (i + 1) + '</span>' + name(p) + bar +
          '<span>' + fmt(p.goals) + '</span><span>' + fmt(p.assists) + '</span><b>' + fmt(ga(p)) + '</b></div>';
      }).join('');
      const leaders = card('PLAYER INDEX', '공격 포인트', '전체 대회',
        best ? header + scores : empty(scoring.length ? '아직 골과 도움이 없습니다.' : '골과 도움 기록을 기다리고 있습니다.'),
        scoring.length ? '선수단 평균 ' + fmt(avg,2) + '개 · 동률 시 득점순' : '골과 도움이 모두 확인된 선수 기준');

      // Unknown minutes are a separate count, especially at the start of a season.
      const bins = [0,0,0,0], labels = ['900분 이상','450~899분','1~449분','0분'];
      let unknown = 0;
      roster.forEach(p => {
        const n = mins(p);
        if (n < 0) unknown++;
        else bins[n >= 900 ? 0 : n >= 450 ? 1 : n > 0 ? 2 : 3]++;
      });
      const known = roster.length - unknown, active = known - bins[3];
      const dots = active > 0 && Math.max(...bins) <= 22;
      const summary = bins.filter(Boolean).length === 1 ? '출전 ' + active + '명 · 아직 미출전 ' + bins[3] + '명' :
        known + '명 중 ' + active + '명 출전';
      const distribution = bins.map((n,i) => '<div class="lr-min lr-min-' + i + '"><span>' + labels[i] +
        '</span><span class="lr-dots" aria-hidden="true">' + (dots ? '<i></i>'.repeat(n) : '') +
        '</span><b>' + n + '명</b></div>').join('');
      const minutes = card('SQUAD MINUTES', '출전 시간 분포', '전체 대회',
        known ? band(unknown ? '기록 확인' : '시즌 누적', summary) + distribution : empty('출전 시간 기록을 기다리고 있습니다.'),
        [dots ? '점 1개당 1명' : '', known ? '450분 미만 ' + (bins[2] + bins[3]) + '명' : '',
          unknown ? '미상 ' + unknown + '명' : ''].filter(Boolean).join(' · '));
      return '<div class="gx7-boards lr-boards">' + checks + leaders + minutes + '</div>';
    }
    css += `
/* LR5 · dimensions resolve against the available home column, not the window. */
.gx7-today.lr-desk{--lr-pad:clamp(14px,calc(2px + .97cqi),20px);--lr-font:clamp(13px,calc(8px + .405cqi),15.5px);--lr-gap:clamp(10px,.78cqi,12px);
  --lr-blue:var(--blue,var(--info,#87b9ff));--lr-purple:var(--purple,color-mix(in srgb,#aa90ea 79%,var(--gx-ink)));
  --lr-neutral:color-mix(in srgb,var(--gx-muted) 30%,var(--gx-panel));max-width:1860px;margin-inline:auto}
.gx7-today .lr-grid,.gx7-today .lr-mast{font-size:var(--lr-font);gap:var(--lr-gap);line-height:1.3}
.gx7-today .lr-grid{display:grid;grid-template-columns:minmax(0,1fr);margin-top:var(--lr-gap)}
.gx7-today .lr-grid.lr-n4{grid-template-columns:minmax(0,30.5fr) minmax(0,26.5fr) repeat(2,minmax(0,21.5fr))}
.gx7-today .lr-grid.lr-n3{grid-template-columns:minmax(0,1.24fr) minmax(0,1.12fr) minmax(0,1fr)}
.gx7-today .lr-grid.lr-n2{grid-template-columns:repeat(2,minmax(0,1fr))}
.gx7-today :is(.lr-mast,.lr-card){border:1px solid var(--gx-line);border-top:2px solid var(--gx-acc);background:var(--gx-panel);border-radius:4px;min-width:0}
.gx7-today .lr-mast{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;padding:9px var(--lr-pad);min-height:clamp(52px,3.2cqi,59px);background:color-mix(in srgb,var(--gx-soft) 56%,var(--gx-panel))}
.gx7-today .lr-mast>div{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:5px clamp(13px,1.5cqi,32px);min-width:0}
.gx7-today .lr-mast>div+div{border-inline-start:1px solid var(--gx-line);padding-inline-start:clamp(12px,2.15cqi,44px)}
.gx7-today .lr-mast .lr-form{gap:5px}
.gx7-today .lr-mast .lr-form b{display:inline-block;text-align:center;line-height:1.6;width:1.7em;background:color-mix(in srgb,currentColor 13%,var(--gx-panel));border-bottom:2px solid currentColor}
.gx7-today .lr-mast .lr-form span{margin-right:6px}
.gx7-today .lr-mast span{white-space:nowrap;font-weight:550;color:var(--gx-muted)}
.gx7-today .lr-mast span b{font-weight:800;font-size:1.18em}
.gx7-today .lr-mast span b{margin-left:5px}
.gx7-today .lr-mast .gx7-ink{color:var(--gx-ink)}
.gx7-today .lr-mast .lr-id small{border-left:4px solid var(--gx-acc);padding-left:11px;font-size:1.04em}
.gx7-today .lr-card{display:flex;flex-direction:column;gap:10px;justify-content:space-between;padding:var(--lr-pad);min-height:clamp(254px,calc(190px + 5.15cqi),286px)}
.gx7-today .lr-card[data-go]{cursor:pointer}
.gx7-today .lr-card[data-go]:hover{border-color:var(--gx-acc)}
.gx7-today .lr-card[data-go]:focus-visible{outline:2px solid var(--gx-acc);outline-offset:-3px}
.gx7-today .lr-cap{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:4px 6px;line-height:1.24}
.gx7-today .lr-cap small,.gx7-today .lr-mast small{font-size:max(12px,.78em);color:var(--gx-acc);font-weight:800;letter-spacing:.105em}
.gx7-today .lr-cap small{display:block;margin-bottom:4px}
.gx7-today .lr-cap b{display:block;font-size:1.29em;color:var(--gx-ink);font-weight:800;letter-spacing:-.045em}
.gx7-today .lr-cap>span{font-size:max(12px,.9em);color:var(--gx-muted)}
.gx7-today .lr-club{container:lrclub / inline-size;background:linear-gradient(110deg,var(--gx-panel),color-mix(in srgb,var(--gx-soft) 60%,var(--gx-panel))) top/100% 44% no-repeat,var(--gx-panel)}
.gx7-today .lr-core{display:flex;align-items:stretch;justify-content:space-between;gap:10px}
.gx7-today .lr-core>div{min-width:0;flex:1}
.gx7-today .lr-core .lr-cap b{font-size:1.68em}
.gx7-today .lr-core .lr-aim{display:flex;flex-direction:column;justify-content:space-evenly;gap:6px;flex:.78;border-left:1px solid var(--gx-line);padding-left:5%;font-size:max(12px,.95em)}
.gx7-today .lr-aim span:first-child{color:var(--gx-muted)}
.gx7-today .lr-aim strong{font-size:1.78em;line-height:1.12}
.gx7-today .lr-pair{display:flex;gap:.38em;margin-top:10px;flex-wrap:wrap;align-items:center;font-size:clamp(31px,11.6cqi,50px);font-weight:800;letter-spacing:-.035em;line-height:1}
.gx7-today .lr-pair strong{display:flex;align-items:baseline;gap:4px;white-space:nowrap}
.gx7-today .lr-pair strong+strong{border-left:1px solid var(--gx-line);padding-left:.38em}
.gx7-today .lr-pair em{font-weight:700;font-style:normal;font-size:max(15px,.39em)}
.gx7-today .lr-scale{display:flex;flex-direction:column;justify-content:space-evenly;gap:7px;flex:auto}
.gx7-today .lr-track{position:relative;display:flex;height:14px;margin:19px 0 20px}
.gx7-today .lr-slot{flex:1;min-width:0;position:relative;display:grid;place-items:center}
.gx7-today .lr-slot i{position:absolute;inset:0 6%;background:var(--zone);border-radius:2px}
.gx7-today .lr-slot small{position:absolute;top:calc(100% + 5px);font-size:max(11px,.83em);color:var(--gx-muted)}
.gx7-today .lr-slot.lr-mine b{position:absolute;z-index:1;display:grid;place-items:center;line-height:1;min-width:1.32em;width:max-content;white-space:nowrap;height:2em;padding-inline:2px;color:var(--on-acc,#1a1521);background:var(--gx-acc);border-radius:2px;border-bottom:4px solid var(--zone);font-size:1em;box-shadow:0 0 0 1px var(--gx-panel)}
.gx7-today .lr-goal{position:absolute;top:-15px;bottom:-4px;width:0;border-left:2px dashed var(--gx-ink);z-index:2;pointer-events:none}
.gx7-today .lr-scale:has(.lr-goal){padding-top:15px}
.gx7-today .lr-goal em{position:absolute;bottom:100%;left:0;transform:translateX(-50%);font-style:normal;font-weight:700;font-size:max(11px,.8em);white-space:nowrap;color:var(--gx-ink);background:var(--gx-panel);padding:0 4px;line-height:1.3}
.gx7-today .lr-goal.lr-gl em{transform:translateX(-6px)}
.gx7-today .lr-goal.lr-gr em{transform:translateX(calc(6px - 100%))}
.gx7-today .lr-slot.lr-guess i,.gx7-today .lr-gk{outline:2px solid var(--gx-acc);outline-offset:1px}
.gx7-today .lr-gk{display:inline-block;width:7px;height:7px;border-radius:1px;margin-right:6px;vertical-align:middle}
.gx7-today .lr-gaps{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px}
.gx7-today .lr-gaps span{display:flex;justify-content:space-between;align-items:center;gap:8px;background:var(--gx-soft);border-radius:4px;padding:6px 10px;color:var(--gx-muted);font-size:max(12px,.88em)}
.gx7-today .lr-gaps b{font-size:1.15em;white-space:nowrap}
.gx7-today .lr-early{color:var(--gx-muted);font-size:max(11px,.8em);text-align:center;margin-top:-4px}
.gx7-today .lr-legend,.gx7-today .lr-odds{display:flex;align-items:center;flex-wrap:wrap;justify-content:space-between;gap:4px 10px;color:var(--gx-muted);font-size:max(12px,.89em)}
.gx7-today .lr-legend i{display:inline-block;width:7px;height:7px;border-radius:1px;margin-right:5px;vertical-align:middle}
.gx7-today .lr-legend strong,.gx7-today .lr-odds b{color:var(--gx-ink)}
.gx7-today .lr-odds{border-top:1px solid var(--gx-line);padding-top:10px;justify-content:space-evenly}
.gx7-today .lr-odds span{flex:auto;display:flex;align-items:center;justify-content:space-evenly;gap:5px}
.gx7-today .lr-odds span+span{border-left:1px solid var(--gx-line)}
.gx7-today .lr-odds b{font-size:1.15em;white-space:nowrap}
.gx7-today .lr-odds span:first-child b{color:var(--gx-acc)}
.gx7-today .lr-n1 .lr-club{min-height:0}
.gx7-today .lr-club .lr-wait{border-top:1px dashed var(--gx-line);padding-top:10px;color:var(--gx-muted);font-size:max(12px,.88em);text-align:center}
.gx7-today .lr-club:not(:has(.lr-scale)){justify-content:center;background:var(--gx-panel)}
.gx7-today .lr-club:not(:has(.lr-aim)) .lr-core>div{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.gx7-today .lr-wide .lr-slot:first-of-type small{left:0}
.gx7-today .lr-wide .lr-slot:last-child small{right:0}
.gx7-today .lr-wide .lr-slot.lr-mine:first-of-type b{left:0}
.gx7-today .lr-wide .lr-slot.lr-mine:last-child b{right:0}
.gx7-today .lr-wide .lr-slot.lr-mine b{font-size:12px}
.gx7-today .lr-n1 .lr-odds{justify-content:center}
.gx7-today .lr-n1 .lr-odds span{max-width:230px}
@container lrclub (min-width:780px){
  .gx7-today .lr-core{justify-content:flex-start;gap:5%}
  .gx7-today .lr-core>div{flex:0 1 46%;display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap}
  .gx7-today .lr-core .lr-aim{flex-direction:row;align-items:center;flex-wrap:wrap;flex:1}
  .gx7-today .lr-pair{font-size:38px;margin:0}
}
@container lrclub (width < 315px){
  .gx7-today .lr-core{flex-direction:column}
  .gx7-today .lr-core .lr-aim{padding:0;border:0;flex-direction:row;flex-wrap:wrap;align-items:center;justify-content:space-between}
  .gx7-today .lr-aim strong{font-size:1.25em}
  .gx7-today .lr-slot:nth-child(even):not(:last-child) small{display:none}
}
@container (width < 1240px){
  .gx7-today .lr-grid:is(.lr-n2,.lr-n3,.lr-n4){grid-template-columns:repeat(2,minmax(0,1fr))}
  .gx7-today .lr-n3 .lr-card:last-child{grid-column:1/-1}
  .gx7-today .lr-mast{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}
  .gx7-today .lr-mast>div+div{border:0;padding:0}
  .gx7-today .lr-mast .lr-form{justify-content:flex-end}
}
@container (width < 800px){
  .gx7-today .lr-grid:is(.lr-n2,.lr-n3,.lr-n4){grid-template-columns:minmax(0,1fr)}
  .gx7-today .lr-mast{grid-template-columns:minmax(0,1fr)}
  .gx7-today .lr-mast .lr-form{justify-content:flex-start}
}
.gx7-today .lr-sides .lrs-body{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));flex:1;line-height:1.3}
.gx7-today .lr-sides .lrs-col{--venue:var(--gx-acc);padding-right:var(--lr-pad);display:flex;min-width:0;flex-direction:column;justify-content:space-between;gap:5px}
.gx7-today .lr-sides .lrs-col+.lrs-col{--venue:var(--lr-blue);border-left:1px solid var(--gx-line);padding:0 0 0 var(--lr-pad)}
.gx7-today .lr-sides .lrs-title{display:flex;align-items:center;gap:8px;font-weight:750;font-size:1.07em}
.gx7-today .lr-sides .lrs-title svg{width:2em;height:1.9em;color:var(--venue);flex:none}
.gx7-today .lr-sides .lrs-row{display:flex;flex-wrap:wrap;gap:2px 5px;justify-content:space-between;align-items:center;color:var(--gx-muted);font-size:.95em}
.gx7-today .lr-sides .lrs-row b{font-size:1.2em;color:var(--gx-ink);white-space:nowrap}
.gx7-today .lr-sides .lrs-rate{align-items:baseline}
.gx7-today .lr-sides .lrs-rate strong{font-size:2.65em;line-height:1.1;color:var(--venue);letter-spacing:-.04em;white-space:nowrap}
.gx7-today .lr-sides .lrs-rate strong span{font-size:.52em;margin-left:2px}
.gx7-today .lr-sides .lrs-wait{font-weight:650;color:var(--gx-muted)}
.gx7-today .lr-sides .lrs-results{display:flex;gap:3px;flex-wrap:wrap}
.gx7-today .lr-sides .lrs-results span{font-size:max(12px,.86em);font-weight:700;text-align:center;white-space:nowrap;min-width:min(2.9em,calc(20% - 2.5px));padding:3px 1px;background:color-mix(in srgb,currentColor 13%,var(--gx-panel));border-radius:3px}
.gx7-today .lr-sides .lrs-W{color:var(--gx-up)}
.gx7-today .lr-sides .lrs-D{color:var(--lr-purple)}
.gx7-today .lr-sides .lrs-L{color:var(--gx-down)}
.gx7-today .lr-sides .lrs-meter{display:flex;gap:3px;margin:3px 0 6px}
.gx7-today .lr-sides .lrs-meter i{flex:1;height:4px;border-radius:1px;background:var(--gx-line)}
.gx7-today .lr-sides .lrs-meter .is-on{background:var(--venue)}
.gx7-today .lr-sides .lrs-grade{color:var(--gx-muted);font-size:max(12px,.88em)}
.gx7-today .lr-sides .lrs-grade .lrs-row{font-size:1em;margin-bottom:2px}
.gx7-today .lr-sides .lrs-grade b{color:var(--venue);font-size:1em}
@container (max-width:380px){
  .gx7-today .lr-sides .lrs-body{grid-template-columns:minmax(0,1fr);gap:12px}
  .gx7-today .lr-sides .lrs-col{padding-right:0}
  .gx7-today .lr-sides .lrs-col+.lrs-col{padding:12px 0 0;border:0;border-top:1px solid var(--gx-line)}
}
.gx7-today .lr-weather{container:lrwx / inline-size;cursor:pointer}
.gx7-today .lr-weather .lr-months{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);flex:1}
.gx7-today .lr-weather .lr-month{appearance:none;display:flex;flex-direction:column;align-items:center;justify-content:space-evenly;gap:4px;padding:2px;border:none;border-radius:0;background:transparent;box-shadow:none;cursor:pointer;font:inherit;line-height:1.25;min-width:0;letter-spacing:-.3px;white-space:normal;color:var(--gx-ink)}
.gx7-today .lr-weather .lr-month+.lr-month{border-inline-start:1px solid var(--gx-line)}
.gx7-today .lr-weather .lr-month:is(:hover,:focus-visible){background:var(--gx-soft)}
.gx7-today .lr-weather .lr-month:focus-visible{outline:2px solid var(--gx-acc);outline-offset:-2px}
.gx7-today .lr-weather .lr-month svg{width:clamp(43px,18cqi,60px);height:auto;display:block;color:color-mix(in srgb,var(--lr-blue) 55%,var(--gx-ink))}
.gx7-today .lr-weather :is(.lr-wind,.lr-storm) svg{color:var(--gx-down)}
.gx7-today .lr-weather .lr-month strong{font-size:1.06em;font-weight:750}
.gx7-today .lr-weather :is(.lr-month span,.lr-month b:first-child:not(:last-child)){color:var(--gx-muted)}
.gx7-today .lr-weather .lr-month :is(b:last-child,span){font-size:max(12px,.92em)}
.gx7-today .lr-weather :is(.lr-sun strong,.lr-weather-foot b){color:var(--gx-acc)}
.gx7-today .lr-weather .lr-weather-foot{border-top:1px solid var(--gx-line);padding-top:8px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px;font-size:max(12px,.92em);color:var(--gx-muted)}
@container lrwx (max-width:285px){
  .gx7-today .lr-weather .lr-months:has(>:nth-child(3)) .lr-month{font-size:12px;letter-spacing:-.5px}
}
.gx7-today .lr-cluster{--lr-dot:clamp(10px,.97cqi,17px)}
.gx7-today .lr-total{display:flex;align-items:center;gap:5%;font-size:max(12px,.94em);color:var(--gx-muted)}
.gx7-today .lr-total strong{font-size:3em;color:var(--gx-acc);line-height:1.06;white-space:nowrap}
.gx7-today .lr-total strong em{font-size:.43em;font-style:normal;margin-left:4px}
.gx7-today .lr-total b{display:block;margin-top:5px;color:var(--gx-ink);white-space:nowrap}
.gx7-today .lr-total>span{margin-left:auto;white-space:nowrap}
.gx7-today .lr-cluster i{display:inline-block;background:currentColor;border-radius:50%;vertical-align:middle;width:var(--lr-dot);height:var(--lr-dot)}
.gx7-today .lr-total i{color:var(--gx-up);width:.83em;height:.83em;margin-left:3px}
.gx7-today .lr-bins{display:flex;flex:1;gap:4px}
.gx7-today .lr-bins>div{display:flex;flex-direction:column;min-width:0;flex:1;gap:4px;color:var(--lr-blue);text-align:center;padding:4px 0}
.gx7-today .lr-bins .lr-below{color:var(--lr-purple)}
.gx7-today .lr-bins .lr-equal{background:color-mix(in srgb,var(--gx-up) 10%,var(--gx-panel));border-radius:3px;color:var(--gx-up)}
.gx7-today .lr-bins span{flex:1;display:flex;flex-direction:column;justify-content:end;align-items:center;gap:3px;border-bottom:2px solid;padding-bottom:5px}
.gx7-today .lr-bins>div>b{font-size:max(12px,.93em)}
.gx7-today .lr-key{border-top:1px solid var(--gx-line);text-align:center;padding-top:8px;color:var(--gx-muted);font-size:max(12px,.9em)}
/* 1105 · The existing .gx7-boards parent remains the single fold target. */
.gx7-today .gx7-boards.lr-boards{container:lrboards / inline-size;grid-template-columns:minmax(0,347fr) minmax(0,352fr) minmax(0,301fr);gap:12px;font-size:var(--lr-font)}
.gx7-today .lr-boards>.gx7-empty{grid-column:1/-1}
.gx7-today .lr-boards .lr-bcard{container:lrboard / inline-size;min-width:0;min-height:clamp(254px,16cqi,295px);padding:0;border-radius:4px}
.gx7-today .lr-boards .lr-cap{padding:9px var(--lr-pad) 7px}
.gx7-today .lr-boards .lr-bnote{padding:7px var(--lr-pad);font-weight:500;font-size:max(.86em,12px);color:var(--gx-muted);border-top:1px solid var(--gx-line)}
.gx7-today .lr-boards .lr-bempty{display:flex;align-items:center;flex:auto;color:var(--gx-muted);padding:6px var(--lr-pad)}
.gx7-today .lr-boards .lr-band{display:flex;align-items:center;justify-content:space-between;gap:3px 8px;flex-wrap:wrap;padding:4px var(--lr-pad);background:var(--gx-soft);font-size:max(.93em,12px);font-weight:650}
.gx7-today .lr-boards .lr-injury{--marker:var(--gx-down)}
.gx7-today .lr-boards .lr-expiry{--marker:var(--gx-acc)}
.gx7-today .lr-boards :is(.lr-injury,.lr-expiry)>span{border-left:3px solid var(--marker);padding-left:8px}
.gx7-today .lr-boards :is(.lr-injury,.lr-expiry)>b{color:var(--marker)}
.gx7-today .lr-boards :is(.lr-check,.lr-points,.lr-min){display:grid;flex:1 0 auto;align-items:center;gap:3px 8px;padding:5px 0;margin:0 var(--lr-pad);font-weight:600}
.gx7-today .lr-boards :is(.lr-check,.lr-points,.lr-min)+:is(.lr-check,.lr-points,.lr-min){border-top:1px solid var(--gx-line)}
.gx7-today .lr-boards button.gx7-who{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;white-space:normal;text-align:left;overflow-wrap:anywhere;margin:0;min-height:0;border:0;padding:0;background:none;color:var(--gx-ink);font:inherit;font-weight:700;cursor:pointer}
.gx7-today .lr-boards button.gx7-who:focus-visible{-webkit-line-clamp:unset;outline:2px solid var(--gx-acc);outline-offset:2px}
.gx7-today .lr-boards button.gx7-who:hover{color:var(--gx-acc)}
.gx7-today .lr-boards .lr-check{grid-template-columns:2.7em minmax(0,1fr) minmax(0,.65fr) minmax(0,1.05fr);text-align:right}
.gx7-today .lr-boards .lr-check>span:first-child{padding:2px 0;border-radius:2px;text-align:center;font-size:max(.8em,12px);background:var(--gx-soft)}
.gx7-today .lr-boards .lr-check>span:not(:last-child){color:var(--gx-muted)}
.gx7-today .lr-boards .lr-check>span:last-child{font-size:max(.91em,12px)}
.gx7-today .lr-boards .lr-points{grid-template-columns:2.5em minmax(0,1fr) minmax(0,min(26%,130px)) repeat(3,minmax(2.25em,9%));text-align:center;column-gap:6px}
.gx7-today .lr-boards .lr-phead{flex:none;padding:4px var(--lr-pad);margin:0;background:var(--gx-soft);color:var(--gx-muted);font-weight:500}
.gx7-today .lr-boards .lr-phead>span{font-size:max(.85em,12px)}
.gx7-today .lr-boards .lr-phead>span:nth-child(2){text-align:left}
.gx7-today .lr-boards .lr-points b,.gx7-today .lr-boards .lr-phead>span:nth-child(4){color:var(--gx-acc)}
.gx7-today .lr-boards .lr-phead>span:nth-child(5){color:var(--lr-purple)}
.gx7-today .lr-boards .lr-points .lr-split{height:7px;display:flex;position:relative;background:var(--gx-line)}
.gx7-today .lr-boards .lr-split i{background:var(--gx-acc)}
.gx7-today .lr-boards .lr-split i+i{background:var(--lr-purple)}
.gx7-today .lr-boards .lr-split u{position:absolute;top:-3px;bottom:-3px;width:1px;background:var(--gx-ink);box-shadow:0 0 0 1px var(--gx-panel)}
.gx7-today .lr-boards .lr-min{grid-template-columns:minmax(6em,28%) minmax(0,1fr) 3.8em}
.gx7-today .lr-boards .lr-min b{text-align:right}
.gx7-today .lr-boards .lr-dots{display:grid;grid-template-columns:repeat(11,minmax(0,1fr));row-gap:3px;color:var(--gx-acc)}
.gx7-today .lr-boards .lr-dots i{width:min(12px,73%);border-radius:50%;aspect-ratio:1;background:currentColor;justify-self:center}
.gx7-today .lr-boards .lr-min-1 .lr-dots{color:var(--gx-up)}
.gx7-today .lr-boards .lr-min-2 .lr-dots{color:var(--lr-blue)}
.gx7-today .lr-boards .lr-min-3 .lr-dots{color:var(--lr-purple)}
@container (width < 1500px){.gx7-today .gx7-boards.lr-boards{margin-top:10px;gap:10px}}
@container lrboards (width < 1240px){
  .gx7-today .lr-boards .lr-points{grid-template-columns:2.5em minmax(0,1fr) repeat(3,2.7em)}
  .gx7-today .lr-boards .lr-points>:nth-child(3){display:none}
  .gx7-today .lr-boards .lr-check{grid-template-columns:2.7em minmax(0,1fr) minmax(0,6.5em)}
  .gx7-today .lr-boards .lr-check>span:last-child:not(:empty){grid-column:2/-1;text-align:left;color:var(--gx-muted)}
  .gx7-today .lr-boards .lr-check>span:last-child:empty{display:none}
}
@container (width < 1100px){
  .gx7-today .gx7-boards.lr-boards{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@container lrboards (width < 1100px){.gx7-today .lr-boards .lr-bcard:last-child{grid-column:1/-1}}
/* lr5-lone-v1 (Fable 6 S-1, 1280: '승점 3점 이내' and '출전 시간 분포' each took a full, mostly empty row): a card that spans the
   whole row lays its content out sideways, so the band is ~half as tall. Top: heading + count left, the points plot right.
   Bottom: the four minute bands in two columns. */
@container (width >= 800px) and (width < 1240px){
  .gx7-today .lr-n3 .lr-cluster:last-child{display:grid;grid-template-columns:minmax(210px,30%) minmax(0,1fr);grid-template-rows:auto auto 1fr auto;column-gap:calc(var(--lr-gap) * 2);row-gap:8px;min-height:0}
  .gx7-today .lr-n3 .lr-cluster:last-child>.lr-total{flex-wrap:wrap;gap:6px 14px}
  .gx7-today .lr-n3 .lr-cluster:last-child>:first-child{grid-column:1;grid-row:1}
  .gx7-today .lr-n3 .lr-cluster:last-child>.lr-total{grid-column:1;grid-row:2/4;align-self:start}
  .gx7-today .lr-n3 .lr-cluster:last-child>.lr-bins{grid-column:2;grid-row:1/4;min-height:96px}
  .gx7-today .lr-n3 .lr-cluster:last-child>.lr-key{grid-column:1/-1;grid-row:4}
}
@container lrboards (width >= 800px) and (width < 1100px){
  .gx7-today .lr-boards .lr-bcard:last-child{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:40px;min-height:0;align-content:start}
  .gx7-today .lr-boards .lr-bcard:last-child>:not(.lr-min){grid-column:1/-1}
  .gx7-today .lr-boards .lr-bcard:last-child>.lr-min{margin-inline:var(--lr-pad) 0}
  .gx7-today .lr-boards .lr-bcard:last-child>.lr-min:nth-of-type(odd){margin-inline:var(--lr-pad) 0}
  .gx7-today .lr-boards .lr-bcard:last-child>.lr-min+.lr-min{border-top:0}
  .gx7-today .lr-boards .lr-bcard:last-child>.lr-min-1,.gx7-today .lr-boards .lr-bcard:last-child>.lr-min-3{margin-inline:0 var(--lr-pad)}
  .gx7-today .lr-boards .lr-bcard:last-child>.lr-min-2,.gx7-today .lr-boards .lr-bcard:last-child>.lr-min-3{border-top:1px solid var(--gx-line)}
}
@container (width < 800px){.gx7-today .gx7-boards.lr-boards{grid-template-columns:minmax(0,1fr)}}
@container lrboard (width < 350px){
  .gx7-today .lr-boards .lr-points{grid-template-columns:2em minmax(0,1fr) repeat(3,2.25em);column-gap:3px}
  .gx7-today .lr-boards .lr-min{grid-template-columns:5.7em minmax(0,1fr) 3em}
}
.gx7-today .gx7-aux .today.lr-detail{display:grid!important;grid-template-columns:minmax(0,1.5fr) minmax(0,1fr)!important;gap:var(--lr-gap);padding:var(--lr-pad);grid-auto-flow:row!important}
.gx7-today .gx7-aux .lr-detail>div{min-width:0;max-width:100%;border:0!important;padding:0!important}
.gx7-today .lr-detail>:only-child,.gx7-today .lr-detail>:last-child:nth-child(odd),.gx7-today .lr-detail .lr-footnote{grid-column:1/-1}
.gx7-today .lr-detail .lr-footnote{align-items:center;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;color:var(--gx-muted);font-size:13px;cursor:pointer}
.gx7-today .lr-footnote p{margin:0;flex:1 1 250px}
.gx7-today .lr-detail>.lr-footnote~:last-child:nth-child(odd){grid-column:auto}
.gx7-today .lr-detail>.lr-footnote~:last-child:nth-child(even){grid-column:1/-1}
.gx7-today .lr-footnote>.xp b{margin-left:5px}
.gx7-today .lr-detail .td-top3 :is(.t3-h,.t3-rk,.t3-sb,.t3-ft,.sf-sw button){font-size:12px!important}
.gx7-today .lr-detail .td-wxr{max-width:100%;overflow-x:auto}
.gx7-today .lr-detail>.td-wx .td-wxr.sf-wx>span{flex:1 0 54px!important;max-width:150px!important}
@container (width < 1100px){.gx7-today .gx7-aux .today.lr-detail{grid-template-columns:minmax(0,1fr)!important}}
`;
    // LR5 · the live home only. Read the markup todayCard has already computed.
    function lrCap(kicker, name, scope) {
      return '<div class="lr-cap"><div><small>' + esc(kicker) + '</small><b>' + esc(name) + '</b></div>' +
        (scope ? '<span>' + esc(scope) + '</span>' : '') + '</div>';
    }
    function lrInt(n) { return valid(n) && Number.isSafeInteger(+n); }
    function lrRows(d) {
      const s = d.status, list = d.table;
      if (!Array.isArray(list) || !lrInt(s.size) || list.length !== +s.size || list.length < 2) return null;
      const names = new Set(), rows = new Array(list.length);
      let mine;
      for (const row of list) {
        if (!row || typeof row.team !== 'string' || !lrInt(row.pos) || row.pos < 1 || row.pos > list.length ||
            rows[row.pos - 1] || !lrInt(row.points) || !lrInt(row.played) || +row.played < 0) return null;
        const key = row.team.trim().toLowerCase();
        if (!key || names.has(key)) return null;
        names.add(key);
        rows[row.pos - 1] = row;
        if (row.mine) {
          if (mine || +row.pos !== +s.position || +row.points !== +s.points || +row.played !== +s.played) return null;
          mine = row;
        }
      }
      return mine ? rows : null;
    }
    // A first-season small league needs no archive. lrRows already checks the
    // declared size, all places and our record. Count both sides of each result.
    function lrSmallLeague(rows, s) {
      if (!rows) return false;
      let wins = 0, draws = 0, losses = 0;
      for (const row of rows) {
        if (![row.won, row.drawn, row.lost].every(v => lrInt(v) && +v >= 0) ||
            +row.played !== +row.won + +row.drawn + +row.lost ||
            +row.points !== 3 * row.won + +row.drawn) return false;
        if (row.mine && ['won','drawn','lost'].some(k =>
          s[k] != null && (!lrInt(s[k]) || +s[k] !== +row[k]))) return false;
        wins += +row.won;
        draws += +row.drawn;
        losses += +row.lost;
      }
      return wins > 0 && wins === losses && draws % 2 === 0 || wins === 0 && draws > 0 && draws % 2 === 0;
    }
    function lrMast(d, s, ppg, rows) {
      const complete = r => r && [r.won,r.drawn,r.lost].every(x=>lrInt(x)&&+x>=0) &&
        +r.won + +r.drawn + +r.lost === +s.played;
      if (!complete(s)) {
        const row = rows && rows.find(r => r.mine);
        if (complete(row)) {
          s = {...s, won:row.won, drawn:row.drawn, lost:row.lost, goalsFor:row.gf, goalsAgainst:row.ga, form:row.form};
          if (+s.played > 0) ppg = +row.points / +s.played;
        }   // Fable: a one-tick lag between FM status and table keeps the numbers
      }
      const part = (k, v, cls) => '<span>' + esc(k) + '<b class="gx7-' + cls + '">' + esc(v) + '</b></span>';
      const form = String(s.form || '').slice(-Math.min(5, +s.played));
      const recent = (Array.isArray(d.recent) ? d.recent : []).filter(g => g && g.league === true).slice(0, form.length);
      const tips = new Map();
      for (const [i,g] of recent.entries()) {
        const at = form.length - i - 1;
        if (!g.opp || !g.date || (g.season && g.season !== d.season) ||
            (g.comp && d.division && g.comp !== d.division) || !lrInt(g.gf) || !lrInt(g.ga) || g.gf < 0 || g.ga < 0 ||
            form[at] !== (+g.gf === +g.ga ? 'D' : +g.gf > +g.ga ? 'W' : 'L')) break;
        tips.set(at,g);
      }
      const flags = /^[WDL]+$/.test(form) ? '<div class="lr-form"><span>최근 ' + form.length + '</span>' +
        Array.from(form, (c,i) => {
          const g = tips.get(i), word = {W:'승', D:'무', L:'패'}[c];
          const tip = g ? [word, String(g.date).slice(0,10),g.opp,g.gf + '–' + g.ga].join(' · ') : word + ' · 경기 상세 미확인';
          return '<b class="gx7-' + {W:'up', D:'mute', L:'down'}[c] + '" tabindex="0" aria-label="' + esc(tip) + '" title="' + esc(tip) + '">' + word + '</b>';
        }).join('') + '</div>' : '';
      const wdl = complete(s) ?
        part('', fmt(s.won)+'승','up') + part('', fmt(s.drawn)+'무','ink') + part('', fmt(s.lost)+'패','mute') : '<span>승무패 집계 확인 중</span>';
      const gd = s.goalsFor - s.goalsAgainst;
      const goals = lrInt(s.goalsFor) && lrInt(s.goalsAgainst) ?
        part('득점',fmt(s.goalsFor),'ink') + part('실점',fmt(s.goalsAgainst),'ink') +
        part('득실차',(gd > 0 ? '+' : '') + fmt(gd),gd > 0 ? 'up' : gd < 0 ? 'down' : 'ink') : '';
      return '<div class="lr-mast"><div class="lr-id"><small>LEAGUE REPORT</small><strong>' +
        esc([d.division, d.season].filter(Boolean).join('　/　')) + '</strong></div><div><span>' + fmt(s.played) +
        '경기</span>' + wdl + '</div><div>' + goals + part('경기당 승점',fmt(ppg,2),'acc') + '</div>' + flags + '</div>';
    }
    // lr-band-a (jacob 12-19 pick A): the goal line comes from the read table's own zones, so "강등 피하기" is the last safe place
    // (24 teams, 3 down -> 21위; 4 down -> 20위). Without zones it falls back to objTarget's mapping (n-3 for 강등).
    function lrZoneEnd(rows, re) {
      let last = 0;
      if (rows) rows.forEach((r, i) => { if (re.test(r.zone || '')) last = i + 1; });
      return last;
    }
    function lrTarget(goal, n, rows) {
      const down = rows ? rows.findIndex(r => r.zone === 'down') : -1;
      if (/강등/.test(goal)) return down > 0 ? down : n > 3 ? n - 3 : 0;
      const k = /하위/.test(goal) ? Math.round(n*.75) :
        /중위|중하위|잔류/.test(goal) ? Math.round(n*.55) :
        /플레이오프/.test(goal) ? lrZoneEnd(rows, /^playoff$/) || 6 :
        /승격/.test(goal) ? lrZoneEnd(rows, /^(champion|up)$/) || 2 :
        /상위|유럽/.test(goal) ? lrZoneEnd(rows, /^europe/) || 6 :
        /우승|선두/.test(goal) ? 1 : 0;
      return k > 0 && k <= n ? k : 0;
    }
    function lrRail(rows, pos, target, guess) {
      const n = rows.length, zones = new Map(), legend = [];
      const names = {champion:'우승', europe:'대륙 대회', europe2:'대륙 대회 2', europe3:'대륙 대회 3',
        up:'승격', playoff:'플레이오프', down:'강등'};
      const colors = {champion:'--gx-acc', europe:'--lr-blue', europe2:'--gx-up', europe3:'--lr-purple',
        up:'--gx-up', playoff:'--lr-purple', down:'--gx-down'};
      let zoneLabel;
      try { if (typeof window.YG_IN === 'function') zoneLabel = window.YG_IN().zoneLabel; } catch (_) { /* neutral labels */ }
      const zoneOf = row => Object.prototype.hasOwnProperty.call(colors,row.zone) ? row.zone : '';
      // Numbers only where a zone starts or ends (1·2·6·21·24), not at fixed places.
      const ticks = new Set([1, n]);
      rows.forEach((row, i) => { if (i && zoneOf(row) !== zoneOf(rows[i-1])) ticks.add(zoneOf(rows[i-1]) ? i : i+1); });
      if (target) { [target-1, target+1].forEach(t => { if (t > 1 && t < n) ticks.delete(t); }); ticks.add(target); }
      const cells = rows.map((row, i) => {
        const p = i+1, z = zoneOf(row);
        if (z && !zones.has(z)) {
          const label = (zoneLabel && zoneLabel(z)) || names[z];
          zones.set(z, label);
          legend.push('<span><i style="background:var(' + colors[z] + ')"></i>' + esc(label) + '</span>');
        }
        const tip = [p+'위', row.team, row.points+'점', zones.get(z), p === target ? '이사회 목표선' : '',
          p === guess ? '예상 최종 순위' : ''].filter(Boolean).join(' · ');
        // Hide a number that would sit right under our marker's neighbour edge.
        const tick = ticks.has(p) && (n <= 24 || p === 1 || p === n || p % 5 === 0 || p === target);
        return '<span class="lr-slot' + (row.mine ? ' lr-mine' : '') + (p === guess && !row.mine ? ' lr-guess' : '') +
          '" style="--zone:' + (z ? 'var(' + colors[z] + ')' : 'var(--lr-neutral)') + '" title="' + esc(tip) +
          '" aria-label="' + esc(tip) + '" role="img"><i></i>' +
          (row.mine ? '<b>' + p + '</b>' : tick ? '<small>' + p + '</small>' : '') + '</span>';
      }).join('');
      const line = target && target < n ? '<i class="lr-goal' + (target/n < .15 ? ' lr-gl' : target/n > .85 ? ' lr-gr' : '') + '" style="left:' + (target*100/n) + '%"><em>목표선 ' + target + '위</em></i>' : '';
      const guessKey = guess && guess !== pos ? '<span><i class="lr-gk"></i>예상 최종 ' + guess + '위</span>' : '';
      return '<div class="lr-scale' + (n>24 ? ' lr-wide' : '') + '"><div class="lr-track">' + line + cells + '</div>' +
        (legend.length || guessKey ? '<div class="lr-legend">' + legend.join('') + guessKey + '</div>' : '') + '</div>';
    }
    // Two point gaps: the nearest zone line above us and the drop line (or the safe line when we are in it).
    function lrGaps(rows, pos, pts) {
      const n = rows.length, z = r => r.zone || '', me = rows[pos-1], out = [];
      const pt = v => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v) + '점';
      let zoneLabel;
      try { if (typeof window.YG_IN === 'function') zoneLabel = window.YG_IN().zoneLabel; } catch (_) { /* fixed names */ }
      for (let i = z(me) === 'down' ? 0 : pos - 1; i >= 1; i--) {
        if (z(rows[i-1]) && z(rows[i-1]) !== z(me)) {
          const v = pts - rows[i-1].points;
          const zn = z(rows[i-1]);
          out.push('<span>' + esc((zoneLabel && zoneLabel(zn)) || ({champion:'우승', up:'승격', playoff:'플레이오프', europe:'대륙 대회', europe2:'대륙 대회', europe3:'대륙 대회'})[zn] || '위 구간') +
            '선 ' + i + '위<b class="gx7-' + (v >= 0 ? 'up' : 'down') + '">' + pt(v) + '</b></span>');
          break;
        }
      }
      const d = rows.findIndex(r => r.zone === 'down') + 1;
      if (d > 1 && pos < d) out.push('<span>강등선 ' + d + '위<b class="gx7-up">' + pt(pts - rows[d-1].points) + '</b></span>');
      else if (d > 1) { const v = pts - rows[d-2].points; out.push('<span>잔류선 ' + (d-1) + '위<b class="gx7-' + (v >= 0 ? 'up' : 'down') + '">' + pt(v) + '</b></span>'); }
      return out.length ? '<div class="lr-gaps">' + out.join('') + '</div>' : '';
    }
    // Sure when every team below the goal line already cannot reach our points.
    function lrClinched(rows, pos, target, left) {
      if (!lrInt(left) || +left < 0 || pos > target) return false;
      const me = rows[pos-1];
      let can = 0;
      rows.forEach((r, i) => { if (i+1 > pos && +r.points + 3 * left >= +me.points) can++; });
      return pos + can <= target;
    }
    function lrClub(d, rows, old) {
      // lr5-club-v1 (jacob 12-17 Leyton League One after 3 games: 'CLUB / 4 TEAMS' and an empty box while the table was not read yet):
      // the team count comes from the read table only; status.size alone can be a partial or cup-group count. Without the table the
      // box says so instead of standing empty.
      const s = d.status, pos = lrInt(s.position) ? +s.position : 0,
        n = rows ? rows.length : lrInt(s.size) && +s.size >= 10 ? +s.size : 0;
      const goal = String(d.leagueObjective || '').trim();
      const target = goal && pos > 0 && pos <= n ? lrTarget(goal,n,rows) : 0;
      const diff = target - pos, sure = rows && target && lrClinched(rows,pos,target,s.remaining);
      const aim = !goal ? '' : '<div class="lr-aim"><span>이사회 목표　' + esc(d.division && goal.startsWith(d.division) ? goal.slice(d.division.length).replace(/^\s*에서\s*/, '') || goal : goal) + '</span>' +
        (target ? '<strong class="gx7-' + (diff >= 0 ? 'up' : 'down') + '">' +
          (sure ? '목표 확정 ✓' : diff === 0 ? '딱 목표선' : Math.abs(diff) + '계단 ' + (diff > 0 ? '위' : '아래')) +
          '</strong><span>' + (sure ? '남은 ' + +s.remaining + '경기로 ' + target + '위 밖 불가' : '목표선 ' + target + '위' + (diff > 0 ? '보다' : diff < 0 ? '까지' : '')) + '</span>' : '') + '</div>';
      const stats = [];
      let guess = 0;
      // seasonGoalHtml already applied the active league names, cut-offs and clinches.
      if (rows && old) old.querySelectorAll('.td-goal .tg-odds > span').forEach(cell => {
        const k = cell.querySelector('em'), v = cell.querySelector('b');
        if (!k || !v || cell.classList.contains('xp') || !v.textContent.trim()) return;
        stats.push('<span>' + esc(k.textContent) + ' <b>' + esc(v.textContent) + '</b></span>');
        const g = /예상/.test(k.textContent) && v.textContent.match(/^\s*(\d+)\s*위/);
        if (g && +g[1] >= 1 && +g[1] <= n) guess = +g[1];
      });
      return '<div class="lr-card lr-club" data-go="predict" role="button" tabindex="0" title="순위 예측 보기">' +
        '<div class="lr-core"><div>' + lrCap('CLUB' + (rows ? '  /  ' + rows.length + ' TEAMS' : ''),d.club) +
        '<div class="lr-pair">' + (lrInt(pos) && pos > 0 && (!n || pos <= n) ? '<strong>' + pos + '<em>위</em></strong>' : '') +
        '<strong class="gx7-acc">' + fmt(s.points) + '<em>점</em></strong></div></div>' + aim + '</div>' +
        (rows ? lrRail(rows,pos,target,guess) + lrGaps(rows,pos,+s.points) : '<div class="lr-wait">순위표를 읽으면 리그 전체 순위 탑과 목표선이 여기에 나와요</div>') +
        (stats.length ? '<div class="lr-odds">' + stats.join('') + '</div>' : '') +
        (stats.length && lrInt(s.played) && +s.played < 10 ? '<div class="lr-early">' + +s.played + '경기째 · 예상은 10경기쯤부터 믿을 만해요</div>' : '') + '</div>';
    }
    // 1102. All-competition results; only league games count towards a venue grade.
    function lrSides(d, games) {
      const sides = Array.isArray(d.sides) ? d.sides : [], records = d.records || {};
      const official = (Array.isArray(games) ? games : []).filter(m => m && /^[WDL]$/.test(m.res) &&
        m.home != null && !/친선|friendly/i.test(m.comp || ''));
      if (!official.length && !records.home && !records.away &&
          !sides.some(x => x && (x.kind === 'home' || x.kind === 'away'))) return '';
      const count = n => valid(n) && Number.isInteger(+n) && +n >= 0;
      function score(m) {
        const word = {W:'승', D:'무', L:'패'}[m.res];
        const value = count(m.gf) && count(m.ga) ? (+m.gf + '–' + +m.ga) : word;
        const tip = esc([m.date, m.opp, value === word ? word : value + ' ' + word, m.comp].filter(Boolean).join(' · '));
        return '<span class="lrs-' + m.res + '" role="img" aria-label="' + tip + '" title="' + tip + '">' + value + '</span>';
      }
      function grade(home, core, venue) {
        const fallback = home ? ['모래성','나무 울타리','돌담','성채','강철 요새'] :
          ['방구석 원정대','단체 관광객','깃발 원정대','약탈 군단','정복 군단'];
        const names = Array.isArray(core.levels) ? core.levels : [];
        const name = i => names[i] || fallback[i];
        const cuts = home ? [1,1.5,1.9,2.3] : [0.8,1.2,1.6,2];
        // Mirror sideFill only where the core has not supplied the grade.
        const league = venue.filter(m => m.lg || !m.comp || m.comp === String(d.division || ''));
        const n = league.length, supplied = count(core.level) && +core.level < 5;
        const locked = core.locked != null ? !!core.locked : !supplied && n < 5;
        const detail = String(core.detail || '');
        let label, sub, lit;
        if (locked) {
          const ratio = detail.match(/(\d+)\s*\/\s*5/), need = detail.match(/(\d+)\s*경기 더/);
          const progress = ratio ? +ratio[1] : need ? 5 - need[1] : n;
          lit = progress >= 0 && progress < 5 ? progress : null;
          label = '리그 등급 준비';
          sub = '최종 단계 ' + name(4);
        } else if (supplied || n >= 5) {
          const ppg = n ? league.reduce((a,m) => a + (m.res === 'W' ? 3 : m.res === 'D' ? 1 : 0), 0) / n : 0;
          const level = supplied ? +core.level : cuts.filter(v => ppg >= v).length;
          lit = level + 1;
          label = name(level);
          sub = level === 4 ? '최고 등급 달성' : core.next ?
            (/까지 (?:원정 )?경기당 승점 ([\d.]+) 더/.test(String(core.next)) ? '다음 ' + String(core.next).replace(/까지 (?:원정 )?경기당 승점 ([\d.]+) 더/, ' · +$1') : String(core.next)) :
            '다음 ' + name(level + 1) + ' · ' + fmt(cuts[level], 2) + '점';
        } else {
          return '<div class="lrs-grade">리그 등급 확인 중</div>';
        }
        const tip = esc([core.title, core.detail, core.next || sub].filter(Boolean).join(' · '));
        return '<div class="lrs-grade" title="' + tip + '">' +
          (lit == null ? '' : '<div class="lrs-meter" aria-hidden="true">' +
            [0,1,2,3,4].map(i => '<i' + (i < lit ? ' class="is-on"' : '') + '></i>').join('') + '</div>') +
          '<div class="lrs-row"><span>' + esc(label) + '</span><b>' +
          (lit == null ? '잠김' : lit + ' / 5') + '</b></div><div>' + esc(sub) + '</div></div>';
      }
      function column(kind) {
        const home = kind === 'home', where = home ? '홈' : '원정';
        const venue = official.filter(m => !!m.home === home);
        const core = sides.find(x => x && x.kind === kind) || {};
        const rec = records[kind] || {};
        const complete = [rec.played,rec.won,rec.drawn,rec.lost].every(count) &&
          +rec.played === +rec.won + +rec.drawn + +rec.lost;
        const icon = home ? 'M2 22V5h3v3h3V5h3v6h6V5h3v3h3V5h3v17ZM11 22v-4a3 3 0 0 1 6 0v4M6 13v3m16-3v3' :
          'M2 24h12M6 24V2m0 2 8-2 8 4 4-1v12l-4 1-8-4-8 2M14 2v12';
        const totals = complete && +rec.played > 0 ?
          '<div class="lrs-row lrs-rate" title="' + fmt(rec.won) + '승 ' + fmt(rec.drawn) + '무 ' + fmt(rec.lost) + '패">' +
          '<strong>' + Math.round(100 * rec.won / rec.played) + '<span>%</span></strong>' + fmt(rec.played) + '경기</div>' +
          '<div class="lrs-row">경기당 승점<b>' + fmt((3 * rec.won + +rec.drawn) / rec.played, 2) + '</b></div>' :
          '<div class="lrs-wait">' + (count(rec.played) && +rec.played === 0 && !venue.length ?
            '첫 ' + where + ' 경기 전' : '기록 대기') + '</div>';
        // seasonGames supplies chronological records. Keep the club's score on the left.
        return '<div class="lrs-col"><div class="lrs-title"><svg viewBox="0 0 28 26" aria-hidden="true">' +
          '<path d="' + icon + '" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>' +
          where + ' 승률</div>' + totals + (venue.length ? '<div class="lrs-results">' +
          venue.slice(-5).map(score).join('') + '</div>' : '') + grade(home, core, venue) + '</div>';
      }
      return '<div class="lr-card lr-sides" data-go="records" role="button" tabindex="0" title="기록실에서 보기">' +
        lrCap('HOME / AWAY', '홈 요새 · 원정 군단', '전체 대회') +
        '<div class="lrs-body">' + column('home') + column('away') + '</div></div>';
    }
    // 1103 · Season weather. Keep todayCard's thresholds and openWx's month keys.
    function lrWeather(d, games) {
      const s = d.status || {}, current = String(d.gameDate || '').slice(0, 7);
      const months = new Map(), league = [];
      for (const g of games) {
        if (!g || !/^[WDL]$/.test(g.res) || !/^\d{4}-(0[1-9]|1[0-2])(?:-|$)/.test(g.date)) continue;
        const key = String(g.date).slice(0, 7);
        if (current && key > current) continue;
        if (!months.has(key)) months.set(key, { key, W: 0, D: 0, L: 0 });
        const q = months.get(key);
        q[g.res]++;
        if (g.lg || (d.division && g.comp === d.division) ||
            (g.lg !== false && !/컵|cup|trophy|트로피|친선|friendly|플레이오프|play-?off|챔피언스|유로파|컨퍼런스|champions|europa|conference|shield|실드/i.test(g.comp || ''))) {
          league.push({ q, res: g.res });
        }
      }
      if (!months.size) return '';
      // seasonGames is oldest first. Never slide an incomplete chart onto newer games.
      const rank = v => valid(v) && Number.isInteger(+v) && +v > 0 && (!(+s.size > 0) || +v <= +s.size);
      const rounds = d.chart && Array.isArray(d.chart.rounds) ? d.chart.rounds : [];
      const played = +s.played, offset = played - league.length;
      if (league.length && Number.isInteger(offset) && offset >= 0 && rounds.length === played &&
          league.every((g, i) => {
            const r = rounds[offset + i];
            return r && rank(r.pos) && (!r.res || r.res === g.res) &&
              (!valid(r.round) || +r.round === offset + i + 1);
          })) {
        league.forEach((g, i) => { g.q.pos = +rounds[offset + i].pos; });
      }
      if (months.has(current) && rank(s.position)) months.get(current).pos = +s.position;
      const all = [...months.values()].sort((a, b) => a.key.localeCompare(b.key));
      const visible = all.slice(months.has(current) ? -3 : -2);
      const month = q => +q.key.slice(5) + '월';
      let best;
      for (const q of all) {
        q.n = q.W + q.D + q.L;
        q.ppg = (3 * q.W + q.D) / q.n;
        if (q.n >= 2 && (!best || q.ppg > best.ppg)) best = q;
      }
      function wxKind({ W, L, n, ppg }) {
        if (n >= 2 && W === n) return ['전승', 'sun'];
        if (n >= 2 && L === n) return ['전패', 'wind'];
        if (n >= 2 && W === 0) return ['무승', 'fog'];
        if (n >= 3 && L === 0) return ['무패', ppg >= 2 ? 'sun' : 'fair'];
        return ppg >= 2.2 ? ['맑음', 'sun'] : ppg >= 1.7 ? ['대체로 맑음', 'fair'] :
          ppg >= 1.3 ? ['구름 조금', 'part'] : ppg >= 1 ? ['흐림', 'cloud'] :
          ppg >= 0.6 ? ['비', 'rain'] : ['폭풍우', 'storm'];
      }
      function icon(k) {
        const sun = '<g stroke="var(--gx-acc)" stroke-width="2"><circle cx="30" cy="28" r="13" fill="var(--gx-acc)"/><path d="M30 2v6m0 40v6M4 28h6m40 0h6M12 10l4 4m28 28 4 4M12 46l4-4m28-28 4-4M20 4l2 5m16 38 2 5M6 18l5 2m38 16 5 2M6 38l5-2m38-16 5-2M20 52l2-5M38 9l2-5"/></g>';
        const cloud = '<path fill="currentColor" stroke="var(--gx-panel)" stroke-width="1.4" d="M20 47a10 10 0 0 1 0-20 15 15 0 0 1 28 1 10 10 0 0 1 0 19Z"/>';
        const shape = {
          sun, fair: '<g transform="scale(.82)">' + sun + '</g>' + cloud,
          part: '<g transform="translate(8 9) scale(.65)">' + sun + '</g>' + cloud,
          cloud: '<g transform="translate(-4 -4)">' + cloud + '</g>',
          fog: '<path stroke="currentColor" stroke-width="4" d="M12 17h30M6 25h42M17 33h38M11 41h30"/>',
          wind: '<path stroke="currentColor" stroke-width="4" d="M7 10h46M10 18h39M18 26h26M23 34h16M22 42h8M15 49h5"/>',
          rain: '<g transform="translate(-4 -9)">' + cloud + '</g><path stroke="currentColor" stroke-width="3" d="M20 42l-4 8m15-8-4 8m15-8-4 8"/>',
          storm: '<g transform="translate(-4 -9)">' + cloud + '</g><path fill="var(--gx-acc)" d="M30 28h10l-9 12h8L22 55l5-11h-7Z"/>'
        };
        return '<svg aria-hidden="true" viewBox="0 0 60 56" fill="none" stroke-linecap="round">' + shape[k] + '</svg>';
      }
      const tiles = visible.map(q => {
        const [label, kind] = wxKind(q), now = q.key === current;
        const pos = q.pos ? (now ? '현재 ' : '월말 ') + q.pos + '위' : '';
        const wdl = q.W + '승 ' + q.D + '무 ' + q.L + '패';
        const tip = [q.key, label, wdl, pos, '경기당 ' + fmt(q.ppg, 2) + '점', '월 상세 보기'].filter(Boolean).join(' · ');
        return '<button type="button" data-spk="' + q.key + '" class="lr-month lr-' + kind + '" title="' + esc(tip) + '" aria-label="' + esc(tip) + '">' +
          '<b>' + month(q) + (now ? ' · 현재' : '') + '</b>' + icon(kind) + '<strong>' + label + '</strong>' +
          '<span>' + wdl + '</span>' + (pos ? '<b>' + pos + '</b>' : '') + '</button>';
      }).join('');
      const a = visible[visible.length - 2], b = visible[visible.length - 1];
      const delta = a && a.pos && b.pos ? a.pos - b.pos : null;
      const move = delta == null ? '' : !delta ? '리그 순위 유지' : '리그 ' + Math.abs(delta) + '계단 ' + (delta > 0 ? '상승' : '하락');
      return '<div class="lr-card lr-weather" data-sppop="wx">' + lrCap('SEASON / WEATHER', '시즌 흐름', '전체 대회') +
        '<div class="lr-months">' + tiles + '</div>' +
        '<div class="lr-weather-foot">' + (best ? '<b>최고의 달 ' + month(best) + '</b>' : '') +
        '<span>' + (move || '월별 상세 보기 ›') + '</span></div></div>';
    }
    // 1104 · Count other teams, not matches. Do not infer anything from a partial table.
    function lrCluster(rows, s) {
      if (!rows) return '';
      const pts = +s.points, other = rows.filter(r => !r.mine && Math.abs(r.points - pts) <= 3);
      const unequal = other.some(r => +r.played !== +s.played);
      const lo = Math.max(pts-3, Math.min(0, ...rows.map(r => +r.points)));
      const hi = Math.min(pts+3, Math.max(pts, ...rows.map(r => Math.max(3*r.played,+r.points))));
      const bins = Array.from({length:hi-lo+1}, (_, i) => ({p:i+lo, teams:[]}));
      for (const row of other) bins[row.points-lo].teams.push(row.pos + '위 ' + row.team + ' (' + row.played + '경기)');
      const peak = Math.max(...bins.map(b => b.teams.length));
      const plot = bins.map(({p, teams}) => {
        const n = teams.length, tip = p + '점 · ' + n + '팀' + (n ? ' · ' + teams.join(', ') : '');
        return '<div class="' + (p === pts ? 'lr-equal' : p < pts ? 'lr-below' : 'lr-above') +
          '" role="img"' + (n ? ' tabindex="0"' : '') + ' aria-label="' + esc(tip) + '" title="' + esc(tip) + '"><span>' +
          (peak > 4 ? (n ? '<b>' + n + '</b>' : '') : '<i></i>'.repeat(n)) + '</span><b>' + p + '</b></div>';
      }).join('');
      return '<div class="lr-card lr-cluster">' + lrCap('POINTS CLUSTER','승점 3점 이내') +
        '<div class="lr-total"><strong>' + other.length + '<em>팀</em></strong>' +
        '<div>우리 팀 제외<b>' + pts + '점 동률 ' + bins[pts-lo].teams.length + '팀</b></div>' +
        '<span>동률 <i></i></span></div><div class="lr-bins">' + plot + '</div>' +
        '<div class="lr-key">' + (unequal ? '경기 수 다름' : '승점 ' + lo + '~' + hi + '점 구간') +
        '　·　' + (peak > 4 ? '숫자는 팀 수' : '점 1개당 1팀') + '</div></div>';
    }
    // 1106 · Only prune direct summary children rendered above. Preserve sibling content,
    // including pre-season/capsule links, the rival widget and all season view controls.
    function lrDetail(template, original, complete, venues, weather) {
      const old = template.content;
      const band = old && old.querySelector('.card.today.slim');
      if (!band) return original;
      const child = sel => band.querySelector(':scope > ' + sel);
      const goal = child('.td-goal'), sides = child('.td-sides'), wx = child('.td-wxf');
      if (goal && !goal.querySelector('.hm-saved')) {
        const rival = goal.querySelector('.tg-riv');
        const bits = complete && goal.querySelector('.tg-main > p');
        const extra = complete && goal.querySelector('.tg-odds > span.xp');
        if ((bits && bits.textContent.trim()) || extra || rival) {
          const note = document.createElement('div');
          note.className = 'lr-footnote';
          if (bits && bits.textContent.trim()) note.appendChild(bits);
          if (extra) note.appendChild(extra);
          if (rival) note.appendChild(rival);
          note.setAttribute('data-go','predict');
          band.prepend(note);
        }
        goal.remove();
      }
      if (venues && sides) sides.remove();
      if (weather && wx) {
        const full = wx.querySelector('.td-wx.sfx');
        if (full) {
          const now = full.querySelector('.wx-now');
          if (now) now.remove();
          const title = full.querySelector(':scope > small');
          if (title && title.firstChild && title.firstChild.nodeType === 3) title.firstChild.nodeValue = '월별 상세 ';
        }
        // Keep .td-wx, .sf-sw, .sf-v, .wx-ins, .td-tl and .td-flow intact.
        wx.replaceWith(...Array.from(wx.children).filter(x => !x.classList.contains('skel')));
      }
      band.className = 'card today lr-detail';
      if (!band.childElementCount && !band.textContent.trim()) band.remove();
      return template.innerHTML.trim();
    }
    function lrReport(d, original, ppg) {
      // Inert template: never load icons or execute content while reading the previous card.
      const template = document.createElement('template');
      template.innerHTML = original || '';
      const old = template.content;
      const rows = old && old.querySelector('.td-goal .hm-saved') ? null : lrRows(d);
      const count = Array.isArray(d.table) ? d.table.length : 0;
      if (((lrInt(d.status.size) && +d.status.size < 10) || (count > 0 && count < 10)) &&
          !lrSmallLeague(rows, d.status)) return original || '';
      let games = [];
      try {
        const season = Y.seasonGames && Y.seasonGames(d);
        if (Array.isArray(season)) games = season;
      } catch (_) { /* Retain supplied venue records if match history is unavailable. */ }
      const sides = lrSides(d, games);
      const weather = lrWeather(d, games);
      const cards = [lrClub(d, rows, old), sides, weather, lrCluster(rows, d.status)];
      const top = '<div class="lr-grid lr-n' + cards.filter(Boolean).length + '">' + cards.join('') + '</div>';
      const squad = (Array.isArray(d.squad) ? d.squad : []).filter(p => p && p.name);
      const detail = lrDetail(template, original, rows, sides, weather);
      return '<section class="gx7 gx7-today lr-desk">' + lrMast(d, d.status, ppg, rows) + top + lrBoards(squad, d) +
        (detail ? '<details class="gx7-aux"><summary>시즌 상세 펼쳐보기</summary>' + detail + '</details>' : '') + '</section>';
    }
    // A single delegated handler, installed once with the module. Clicks still use data-go.
    document.addEventListener('keydown', function (e) {
      if (e.defaultPrevented || e.repeat || (e.key !== 'Enter' && e.key !== ' ')) return;
      if (e.target && e.target.matches && e.target.matches('.lr-desk .lr-card[role="button"][data-go]')) {
        e.preventDefault();
        e.target.click();
      }
    });
    api.today = function (d, review, original) {
      var s=d && d.status;
      if (!s || !valid(s.played) || +s.played <= 0 || !valid(s.points) || !d.club) return original || blank('리그 기록이 없습니다.');
      var ppg = valid(s.ppg) ? +s.ppg : s.points/s.played;
      if (!review) {
        if ((Y.state && Y.state.noClub) || (d.liveMatch && d.liveMatch.match && d.liveMatch.match.live) ||
            (Y.matchOn && Y.matchOn())) return original || '';
        return lrReport(d, original, ppg);
      }
      var crest = !review && Y.teamLogo ? Y.teamLogo(d,d.club,'gx7-crest') : '';
      var code = /^[a-zA-Z]{3}$/.test(d.clubCode || '') ? '<small>'+esc(d.clubCode.toUpperCase())+'</small>' : '';
      var pitch = '<svg aria-hidden="true" class="gx7-pitch" viewBox="0 0 150 108" fill="none" stroke="currentColor" stroke-width="1.2"><path d="M4 4H146V104H4ZM75 4V104M4 25H26V83H4M146 25H124V83H146M4 40H12V68H4M146 40H138V68H146"/><circle cx="75" cy="54" r="13"/><circle cx="75" cy="54" r="1"/></svg>';
      var lead = '<div class="gx7-club">' + pitch + '<small>LEAGUE REPORT　/　' + esc(d.season) + '</small><div class="gx7-clubtitle">' + crest + esc(d.club) + code +
        '</div><div class="gx7-stats"><div><small>리그 순위</small><strong>' + fmt(s.position) + '<em>위</em></strong></div><div><small>승점</small><strong class="gx7-acc">' + fmt(s.points) + '<em>점</em></strong></div></div></div>';
      var strip = '<div class="gx7-box gx7-head">' + lead + streak(d,s,ppg,review) + record(s) + foot('FM 리그 기록 · ' + fmt(s.played) + '경기','경기당 승점 증감은 시즌 평균 ' + fmt(ppg,2) + ' 대비') + '</div>';
      var detail = '';
      return '<section class="gx7 gx7-today">' + strip + detail +
        (original ? '<details class="gx7-aux"><summary>시즌 상세 펼쳐보기</summary>' + original + '</details>' : '') + '</section>';
    };
  })();

  // 0202 · Squad table. Counts beside rates always refer to the unscaled sample.
  (function () {
    css += `
.gx7-stat-host{min-width:0}
.gx7-stats .gx7-side{display:flex;align-items:center;flex-wrap:wrap;gap:8px 16px}
.gx7-stats .gx7-side b{color:var(--gx-ink);font-weight:600}
.gx7-stats .gx7-side span{border-inline-start:1px solid var(--gx-line);padding-inline-start:16px}
.gx7-stats .squad-wrap{border:0;border-radius:0;max-height:clamp(248px,calc(100vh - 228px),800px);overflow:auto;background:var(--gx-panel)}
.gx7-stats table.stats{border-collapse:separate;border-spacing:0;width:100%;color:var(--gx-ink);font-variant-numeric:tabular-nums}
.gx7-stats table.stats :is(th,td){border:0;border-bottom:1px solid var(--gx-line);padding:6px 12px;white-space:nowrap;line-height:1.35}
.gx7-stats table.stats th{position:sticky;top:0;z-index:2;background:var(--gx-soft);color:var(--gx-muted);font-size:12px;font-weight:600}
.gx7-stats table.stats th button{display:inline-block;background:transparent;color:inherit;border:0;border-radius:0;padding:4px 0;font:inherit;box-shadow:none;cursor:pointer}
.gx7-stats table.stats th:is([aria-sort],:hover) button{color:var(--gx-acc)}
.gx7-stats table.stats th[aria-sort]{box-shadow:inset 0 -2px var(--gx-acc)}
.gx7-stats table.stats td{font-size:14px;font-weight:400}
.gx7-stats table.stats td:first-child{background:var(--gx-panel);z-index:1}
.gx7-stats table.stats :is(th,td):first-child{position:sticky;left:0;text-align:left}
.gx7-stats table.stats th:first-child{z-index:3;cursor:default}
.gx7-stats .player{display:flex;align-items:center;gap:8px}
.gx7-stats .player .gx-name{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;max-width:14em;font-weight:600}
.gx7-stats .player .pmeta{margin:0 0 0 auto;font-size:12px;color:var(--gx-muted);font-style:normal}
.gx7-stats .player :is(.face,.initials){width:24px;height:24px}
.gx7-stats .gx-idx{width:2ch;text-align:right;color:var(--gx-muted);font-size:12px}
.gx7-stats table.stats .gx-split{border-inline-start:1px solid var(--gx-line)}
.gx7-stats table.stats td.gx-key{background:color-mix(in srgb,var(--gx-acc) 5%,var(--gx-panel));font-weight:600}
.gx7-stats table.stats td.topv{color:var(--gx-up);font-weight:800}
.gx7-stats table.stats tr:hover td{background:var(--gx-soft)}
.gx7-stats table.stats td.gx-thin,.gx7-stats table.stats td small{color:var(--gx-muted);font-weight:400}
.gx7-stats table.stats td small{display:inline-block;min-width:5ch;margin-left:6px;font-size:12px;text-align:right}
@container (max-width:1280px){.gx7-stats table.stats :is(th,td){padding-inline:8px}.gx7-stats .player .gx-name{max-width:10em}}
@container (max-width:980px){.gx7-stats table.stats :is(th,td){padding-inline:6px}.gx7-stats .player .gx-name{max-width:8em}.gx7-stats .gx-idx{display:none}}
@container (max-width:500px){.gx7-stats .player .pmeta{display:none}.gx7-stats .player .gx-name{max-width:6em}.gx7-stats .gx7-side span{padding:0;border:0}}
`;
    var groups = {
      att: ['goals','shots','conv'], cre: ['assists','kp','pa','prog'],
      def: ['tka','int','hdp','err'], gk: ['cs','xgp','err'], act: ['dist','plost','yc']
    };
    var unranked = ['mins','yc','rc','fls','plost','err','off'];
    function attempts(row, col) {
      var n = col.minN && row.s[col.minN[0]];
      return Number.isInteger(n) && n >= 0 ? n : null;
    }
    api.playerStats = function (rows, cat, q, value, text, face) {
      if (!rows || !rows.length) return blank('이 분류에 해당하는 선수가 없어요.');
      var split = groups[cat.k] || [], cols = cat.cols;
      var hasSample = cols.some(function (c) { return c.minN; });
      function divider(c) { return c.k === 'mins' || split.indexOf(c.k) !== -1 ? ' gx-split' : ''; }
      var header = '<tr><th scope="col">선수 · ' + fmt(rows.length) + '명</th>' + cols.map(function (c) {
        var selected = q.sort === c.k, label = c.k === 'mins' ? '출전(분)' : c.t;
        return '<th scope="col" data-sk="' + esc(c.k) + '" class="r' + divider(c) + '"' +
          (selected ? ' aria-sort="' + (q.asc ? 'ascending' : 'descending') + '"' : '') + '><button type="button">' +
          esc(label) + (selected ? (q.asc ? ' ▲' : ' ▼') : '') + '</button></th>';
      }).join('') + '</tr>';
      var cells = rows.map(function (r) {
        return cols.map(function (c) {
          var x = value(r, c, q.per90), n = attempts(r, c);
          var short = c.minN && (n == null || n < c.minN[1]);
          var mute = !valid(x) || short || (c.pct && n == null) || (q.per90 && r.mins < 270 && !c.raw && !c.pct && !c.noPer);
          return {x:valid(x) ? +x : null, n:n, mute:mute, rank:!mute && (!q.per90 || r.mins >= 270)};
        });
      });
      var best = cols.map(function (c, j) {
        if (unranked.indexOf(c.k) !== -1) return Infinity;
        var sample = cells.map(function (row) { return row[j]; }).filter(function (p) { return p.rank; })
          .map(function (p) { return p.x; }).sort(function (a, b) { return b - a; });
        return sample.length >= 4 ? sample[2] : Infinity;
      });
      // 고정 비율 축 또는 현재 열의 유효한 최댓값. 음수와 작은 표본은 원문으로 남겨요.
      var ceilings = cols.map(function (c,j) {
        return c.pct ? 100 : Math.max(0,...cells.map(row => row[j].mute ? 0 : row[j].x));
      });
      var body = rows.map(function (r, i) {
        return '<tr class="click" data-pid="' + esc(r.name) + '"><td><span class="player"><span class="gx-idx">' + (i + 1) +
          '</span>' + face(r.id, r.name) + '<span class="gx-name" title="' + esc(r.name) + '">' + esc(r.name) +
          '</span><em class="pmeta">' + esc(r.pos) + '</em></span></td>' + cols.map(function (c, j) {
          var p = cells[i][j], sample = c.pct || c.minN;
          var hi = p.rank && p.x > 0 && p.x >= best[j];
          var tip = c.minN ? c.minN[2] + ' ' + c.minN[1] + '회 이상' : '상대 유효슈팅 수 미제공';
          return '<td class="r num' + divider(c) + (q.sort === c.k ? ' gx-key' : '') + (p.mute ? ' gx-thin' : hi ? ' topv' : '') + '">' +
            (Y.charts && ceilings[j] && !p.mute && p.x >= 0 && !c.sign && (c.k === q.sort || (cat.lead || []).includes(c.k))
              ? Y.charts.cell(p.x, ceilings[j], {label:c.t + (q.per90 && !c.raw && !c.pct && !c.noPer ? ' · 90분당' : ''), text:text(p.x,c,q.per90)})
              : esc(text(p.x, c, q.per90))) + (sample ? '<small title="' + esc(tip) + '">n=' + fmt(p.n) + '</small>' : '') + '</td>';
        }).join('') + '</tr>';
      }).join('');
      var mode = q.per90 ? '90분당' : '합계';
      var basis = q.per90 ? '90분부터 환산 · 270분부터 순위 강조' : '시즌 누적 · 출전 시간은 분 단위';
      var note = hasSample ? 'n=누적 시도 · 10회 미만 회색' : cat.keepers ? '선방률 n=– · 상대 유효슈팅 수 미제공' : '';
      return '<section class="gx7 gx7-stats"><div class="gx7-box">' +
        cap('PLAYER STATS', cat.t + ' · ' + mode, '<b>' + basis + '</b>' + (note ? '<span>' + note + '</span>' : '')) +
        '<div class="squad-wrap" role="region" aria-label="' + esc(cat.t) + ' 선수 기록" tabindex="0">' +
        '<table class="squad stats" aria-label="' + esc(cat.t) + ' · ' + mode + '"><thead>' + header + '</thead><tbody>' + body +
        '</tbody></table></div>' + foot('FM 선수 기록 · 전체 대회', '초록은 표본을 충족한 상위 3위까지 · 동률 포함 · 경고, 실수 등 제외') + '</div></section>';
    };
  })();

  // GX 02 · Finishing
  // Compare official field-player records only.
  // 02 · 공격 / 패스·창의성. Rejoin only public, per-season player records in the supplied snapshot.
  (function () {
    css += `
.gx7-finishing .gx2-grid{display:grid;grid-template-columns:minmax(0,1.62fr) minmax(0,1fr);gap:12px;margin-block:0 12px}
.gx7-finishing .gx7-box{display:flex;flex-direction:column;min-width:0}
.gx7-finishing .gx7-foot{margin-top:auto}
.gx7-finishing .gx2-key,.gx7-finishing .gx2-title{display:flex;align-items:center;flex-wrap:wrap;gap:8px;font-size:12px;color:var(--gx-muted)}
.gx7-finishing .gx2-title{padding:12px 16px;justify-content:space-between}
.gx7-finishing .gx2-title>b{font-size:14px;color:var(--gx-ink)}
.gx7-finishing .gx2-key i{height:9px;width:9px;border:2px solid var(--gx-ink);border-radius:50%}
.gx7-finishing .gx2-key i.gx2-g{background:var(--gx-acc);border-color:var(--gx-acc)}
.gx7-finishing .gx2-key i.gx2-eq{height:0;width:16px;border:0;border-top:1px dashed currentColor;border-radius:0}
.gx7-finishing .gx2-r{display:grid;align-items:center;grid-template-columns:minmax(130px,1fr) minmax(120px,1.25fr) 50px 34px 76px;border-top:1px solid var(--gx-line);column-gap:8px;text-align:right;padding:0 16px;line-height:1.4;min-height:72px;font-size:14px;font-weight:600}
.gx7-finishing .gx2-grid button.gx2-r{cursor:pointer;appearance:none;text-transform:none;width:100%;background:transparent;box-shadow:none;color:var(--gx-ink);border-radius:0;border-width:1px 0 0;font-family:inherit;white-space:normal}
.gx7-finishing .gx2-grid button.gx2-r:hover,.gx7-finishing .gx2-grid button.gx2-r:focus-visible{background:var(--gx-soft);color:var(--gx-ink)}
.gx7-finishing .gx2-r.gx2-head{background:var(--gx-soft);font-size:12px;font-weight:400;color:var(--gx-muted);min-height:32px}
.gx7-finishing .gx2-head span:first-child{text-align:left}
.gx7-finishing .gx2-player{display:grid;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:2px 8px;text-align:left}
.gx7-finishing .gx2-player em{grid-row:span 2;font:inherit;color:var(--gx-muted);font-size:12px}
.gx7-finishing .gx2-player b,.gx7-finishing .gx2-player small{min-width:0;overflow-wrap:anywhere;white-space:normal}
.gx7-finishing .gx2-player small,.gx7-finishing .gx2-help{font-size:12px;color:var(--gx-muted);font-weight:400}
.gx7-finishing .gx2-goal{color:var(--gx-acc);font-size:20px;font-weight:800}
.gx7-finishing .gx2-r svg{display:block;width:100%;height:72px;overflow:visible}
.gx7-finishing .gx2-axis{position:relative;height:24px}
.gx7-finishing .gx2-axis span{position:absolute;top:50%;transform:translate(-50%,-50%)}
.gx7-finishing .gx2-note{padding:12px 16px;display:flex;align-items:start;justify-content:space-between;gap:8px;flex-wrap:wrap;font-size:12px;color:var(--gx-muted);border-top:1px solid var(--gx-line)}
.gx7-finishing .gx2-help{margin:0;cursor:pointer}
.gx7-finishing .gx2-help p{cursor:default;color:var(--gx-muted);margin:8px 0 0}
.gx7-finishing .gx2-scat{display:block;margin:auto;width:100%;max-width:430px;height:auto}
.gx7-finishing .gx2-scat text{font:600 12px Pretendard,system-ui,sans-serif;paint-order:stroke;stroke:var(--gx-panel);stroke-width:3px;stroke-linejoin:round}
.gx7-finishing .gx2-scat g[data-pid]{cursor:pointer}
.gx7-finishing .gx2-scat g[data-pid]:hover circle{stroke-width:2px;stroke:var(--gx-ink)}
.gx7-finishing .gx2-scat .gx2-names{pointer-events:none}
.gx7-finishing .gx2-summary{border-top:1px solid var(--gx-line)}
@container (max-width:930px){.gx7-finishing .gx2-grid{grid-template-columns:minmax(0,1fr)}.gx7-finishing .gx2-scat{max-width:390px}}
@container (max-width:580px){.gx7-finishing .gx2-r{grid-template-columns:minmax(0,1fr) 45px 32px 72px;padding:0 10px;gap:4px;min-height:56px}.gx7-finishing .gx2-r svg,.gx7-finishing .gx2-axis{display:none}.gx7-finishing .gx7-kpis{flex-wrap:wrap}.gx7-finishing .gx7-kpis>div{min-width:80px}.gx7-finishing .gx2-title{padding:10px}}
@container (max-width:380px){.gx7-finishing .gx2-r{grid-template-columns:minmax(0,1fr) 38px 26px 60px;font-size:12px;padding:0 6px}.gx7-finishing .gx2-player em{display:none}.gx7-finishing .gx2-player{grid-template-columns:minmax(0,1fr)}}
`;
    function ok(v) { return valid(v) && +v >= 0 && String(v).trim() !== ''; }
    function mid(values) {
      var sorted = values.slice().sort(function (a, b) { return a - b; }), i = sorted.length >> 1;
      return sorted.length % 2 ? sorted[i] : (sorted[i-1] + sorted[i]) / 2;
    }
    function signed(v) {
      if (Math.abs(v) < .005) return fmt(0, 2);
      return (v > 0 ? '+' : '−') + fmt(Math.abs(v), 2);
    }
    function tone(v) { return Math.abs(v) < .005 ? '' : v > 0 ? 'gx7-up' : 'gx7-down'; }
    function stat(label, value, cl) { return '<div><small>' + label + '</small><b class="' + (cl || '') + '">' + value + '</b></div>'; }
    function scale(max, room) {
      var raw = Math.max(1, max) / room, mag = Math.pow(10, Math.floor(Math.log10(raw)));
      var step = [1, 2, 2.5, 5, 10].find(function (k) { return k * mag >= raw; }) * mag;
      var n = Math.max(1, Math.ceil(max / step)), ticks = [];
      for (var i = 0; i <= n; i++) ticks.push(+((i * step).toFixed(2)));
      return { end:n * step, ticks:ticks };
    }
    // The third argument to finishing is reserved for web recap. Only 'cre' switches axes.
    var shot = { x:'xg', y:'goals', count:'shots', extra:'슈팅', code:'xG', expected:'기대 득점', unit:'골',
      kicker:'SHOT ANALYSIS', help:'슈팅 위치와 상황에 따른 득점 확률의 합입니다. 페널티킥을 포함합니다.' };
    var pass = { x:'xa', y:'assists', count:'kp', extra:'키패스', code:'xA', expected:'기대 도움', unit:'도움',
      kicker:'PASS ANALYSIS', help:'패스가 골로 이어질 가능성을 바탕으로 계산한 기대 도움의 합입니다.' };
    function extra(z, metric) {
      return z.count == null ? '' : ' · ' + metric.extra + ' ' + fmt(z.count);
    }
    function tip(z, metric) {
      return esc(z.name + ' · ' + fmt(z.y) + metric.unit + ' · ' + metric.expected + ' ' + fmt(z.x, 2) + ' · ' + fmt(z.m) + '분' + extra(z, metric));
    }
    function pairs(rows, median, metric) {
      var max = Math.max.apply(null, rows.map(function (z) { return Math.max(z.x, z.y); }));
      var axis = scale(max, 4);
      function x(v) { return (5 + v * 90 / axis.end).toFixed(3) + '%'; }
      function rule(v, attr) { return '<line x1="' + x(v) + '" x2="' + x(v) + '" y1="0" y2="100%" ' + attr + '/>'; }
      var lines = axis.ticks.map(function (v) { return rule(v, 'stroke="var(--gx-line)"'); }).join('');
      if (median <= max) lines += rule(median, 'stroke="var(--gx-muted)" stroke-dasharray="3 4"');
      var labels = axis.ticks.map(function (v) { return '<span style="left:' + x(v) + '">' + v + '</span>'; }).join('');
      return '<div class="gx2-r gx2-head"><span>선수 / 출전 시간</span><span class="gx2-axis">' + labels + '</span><span>' + metric.code + '</span><span>' + metric.unit + '</span><span>차이</span></div>' +
        rows.map(function (z, i) {
          return '<button type="button" class="gx2-r" title="' + tip(z, metric) + '" data-puid="' + esc(z.id) + '" data-pid="' + esc(z.name) + '"><span class="gx2-player"><em>0' + (i+1) + '</em><b>' + esc(z.name) +
            '</b><small>' + (z.pos ? esc(z.pos) + ' · ' : '') + fmt(z.m) + '분' + extra(z, metric) + '</small></span>' +
            '<svg aria-hidden="true">' + lines + '<line x1="5%" x2="95%" y1="36" y2="36" stroke="var(--gx-line)"/><line x1="' + x(z.x) + '" x2="' + x(z.y) + '" y1="36" y2="36" stroke="var(--gx-acc)" stroke-width="2.5"/>' +
            '<circle cx="' + x(z.x) + '" cy="36" r="5" fill="var(--gx-panel)" stroke="var(--gx-ink)" stroke-width="2"/><circle cx="' + x(z.y) + '" cy="36" r="6" fill="var(--gx-acc)" stroke="var(--gx-panel)"/></svg>' +
            '<span>' + fmt(z.x, 2) + '</span><b class="gx2-goal">' + fmt(z.y) + '</b><span class="' + tone(z.d) + '">' + (z.d > 0 ? '▲ ' : '▼ ') + signed(z.d) + '</span></button>';
        }).join('');
    }
    function plot(all, metric) {
      var max = Math.max.apply(null, all.map(function (z) { return Math.max(z.x, z.y); }));
      var axis = scale(max * 1.04, 5), mx = axis.end;
      function X(v) { return +(40 + 324 * v / mx).toFixed(1); }
      function Yg(v) { return +(294 - 264 * v / mx).toFixed(1); }
      function text(x, y, v, align, color) { return '<text x="' + x + '" y="' + y + '" text-anchor="' + (align || 'start') + '" fill="var(--gx-' + (color || 'muted') + ')">' + esc(String(v)) + '</text>'; }
      var grid = axis.ticks.map(function (v) {
        return '<path d="M' + X(v) + ' 30V294 M40 ' + Yg(v) + 'H364" stroke="var(--gx-line)"/>' +
          text(X(v), 314, v, 'middle') + text(30, Yg(v)+4, v, 'end');
      }).join('');
      var placed = [[40,30,113,56], [282,266,364,293]], maxMin = Math.max.apply(null, all.map(function (z) { return z.m; }));
      var dots = all.slice().sort(function (a,b) { return Math.abs(a.d) - Math.abs(b.d); }).map(function (z) {
        var cx = X(z.x), cy = Yg(z.y), radius = +(3.5 + 2.5 * z.m / maxMin).toFixed(1);
        placed.push([cx-7, cy-7, cx+7, cy+7]);
        return '<g data-puid="' + esc(z.id) + '" data-pid="' + esc(z.name) + '"><title>' + tip(z, metric) + '</title><circle cx="' + cx + '" cy="' + cy + '" r="' + radius +
          '" stroke="var(--gx-panel)" stroke-width="1.5" fill="var(--gx-' + (Math.abs(z.d) >= 1 ? 'acc' : 'muted') + ')"/></g>';
      }).join('');
      var labels = '', count = 0;
      var last = function (z) { return z.name.split(/\s+/).pop(); };
      all.slice().sort(function (a,b) { return (Math.abs(b.d) >= 1) - (Math.abs(a.d) >= 1) || b.y-a.y || Math.abs(b.d)-Math.abs(a.d); }).forEach(function (z) {
        if (count >= 6 || !(z.y || Math.abs(z.d) >= 1)) return;
        var cx = X(z.x), cy = Yg(z.y), name = last(z);
        if (name !== z.name && all.some(function (t) { return t !== z && last(t) === name; })) name = Array.from(z.name)[0] + '. ' + name;
        if (Array.from(name).length > 13) name = Array.from(name).slice(0,12).join('') + '…';
        var w = Array.from(name).reduce(function (n, c) { return n + (/[\u0000-\u00ff]/.test(c) ? 8.5 : 13); }, 4);
        [[14,-22],[-14,-22],[14,25],[-14,25],[24,-35],[-24,-35],[24,36],[-24,36]].some(function (a) {
          var x = cx + a[0], y = cy + a[1], start = a[0] > 0, left = start ? x : x-w;
          var rect = [left, y-14, left+w, y+5];
          if (left < 40 || left+w > 370 || y < 34 || y > 290 ||
            placed.some(function (b) { return !(rect[0] > b[2] || rect[2] < b[0] || rect[1] > b[3] || rect[3] < b[1]); })) return false;
          placed.push(rect); count++;
          labels += '<path d="M' + cx + ' ' + cy + 'L' + x + ' ' + (y-4) + '" stroke="var(--gx-muted)" stroke-width=".8"/>' +
            text(x, y, name, start ? 'start' : 'end', Math.abs(z.d) >= 1 ? 'acc' : 'ink');
          return true;
        });
      });
      return '<svg class="gx2-scat" viewBox="0 0 390 344" role="img" aria-label="선수별 ' + metric.expected + '과 실제 ' + metric.unit + ' 분포">' +
        '<path d="M40 30H364L40 294Z" fill="var(--gx-acc)" opacity=".05"/>' + grid +
        '<path d="M40 294L364 30" stroke="var(--gx-muted)" stroke-dasharray="5 4"/>' +
        text(40,15,metric.unit) + text(364,336,metric.expected + ' (' + metric.code + ')','end') + text(48,48,'기대 이상','start','acc') + text(356,282,'기대 미만','end') +
        '<g class="gx2-names">' + labels + '</g>' + dots + '</svg>';
    }
    api.finishing = function (d, officialCount, recap, cat) {
      var metric = cat === 'cre' ? pass : shot;
      var open = '<section class="gx7 gx7-finishing">', close = '</section>';
      function empty() { return open + blank('공식전 5경기부터 180분 이상 뛴 필드 선수 4명의 기록이 필요해요.') + close; }
      if (officialCount === undefined) officialCount = d && d.status && d.status.played;
      var squad = d && d.squad, players = d && d.stats && d.stats.players;
      if (!ok(officialCount) || +officialCount < 5 || !Array.isArray(squad) || !Array.isArray(players)) return empty();
      var ids = new Map(), teamGoals = 0, all = [];
      squad.forEach(function (p) {
        if (!p) return;
        if (ok(p.goals)) teamGoals += +p.goals;
        if (p.id == null || !String(p.id).trim()) return;
        var k = String(p.id); ids.set(k, ids.has(k) ? null : p);
      });
      // A duplicated statistics row cannot safely be attributed to a single season total.
      var seen = new Set();
      players.forEach(function (r) {
        if (!r || r.id == null) return;
        var k = String(r.id);
        if (seen.has(k)) ids.delete(k);
        seen.add(k);
      });
      players.forEach(function (r) {
        if (!r || r.id == null || !r.s) return;
        var k = String(r.id), p = ids.get(k);
        if (!p || !p.name || p.keeper || /GK/i.test(p.pos || '') || !ok(p.minutes) || p.minutes < 180 || !ok(p[metric.y]) || !ok(r.s[metric.x])) return;
        var expected = +r.s[metric.x], actual = +p[metric.y], count = r.s[metric.count];
        all.push({id:k, name:String(p.name).trim(), pos:p.pos, x:expected, y:actual,
          d:+(actual - expected).toFixed(8), m:+p.minutes, count:ok(count) ? +count : null});
      });
      if (all.length < 4) return empty();
      var x = 0, y = 0, count = 0, above = 0, below = 0;
      all.forEach(function (z) { x += z.x; y += z.y; if (z.count == null) count = null; else if (count != null) count += z.count; if (z.d > 0) above++; if (z.d < 0) below++; });
      var order = function (a,b) { return Math.abs(b.d) - Math.abs(a.d) || b.m-a.m; };
      var rows = [1,-1].reduce(function (a, sign) { return a.concat(all.filter(function (z) { return z.d * sign >= 1; }).sort(order).slice(0,3)); }, []).sort(order);
      var center = mid(all.map(function (z) { return z.x; })), balance = mid(all.map(function (z) { return z.d; }));
      var key = '<span class="gx2-key"><i></i>' + metric.expected + '<i class="gx2-g"></i>실제 ' + metric.unit + '</span>';
      var left = cap(metric.kicker, metric.expected + ' vs ' + metric.unit, key) + '<div class="gx7-kpis">' + stat('대상 선수', fmt(all.length)+'명') +
        stat(metric.extra, count == null ? '–' : fmt(count)+'회') + stat(metric.expected, fmt(x,2)) + stat('실제 ' + metric.unit, fmt(y)+metric.unit,'gx7-acc') +
        stat(metric.unit + ' − ' + metric.code, signed(y-x),tone(y-x)) + '</div>';
      if (teamGoals < 10) left += blank('팀이 10골을 넣으면 개인별 차이를 표시해요.');
      else if (!rows.length) left += blank(metric.expected + '과 1' + metric.unit + ' 이상 차이 나는 선수가 없어요.');
      else left += '<div class="gx2-title"><b>기대와 1' + metric.unit + ' 이상 차이 난 선수</b>차이의 절댓값순 · 양쪽 각 3명까지</div>' + pairs(rows, center, metric);
      var medianLine = teamGoals >= 10 && rows.some(function (z) { return Math.max(z.x,z.y) >= center; }) ? '세로 점선 · ' : '';
      left += '<div class="gx2-note"><span>' + medianLine + metric.code + ' 중앙값 ' + fmt(center,2) + '</span>' +
        '<details class="gx2-help"><summary>' + metric.expected + ' 뜻 보기</summary><p>' + metric.help + '</p></details></div>' +
        foot('FM 선수 기록 · 시즌 합계 · 필드 선수 180분 이상', '공식전 전체');
      var right = cap('SQUAD MAP','선수별 분포','n = ' + fmt(all.length)) +
        '<div class="gx2-title"><span class="gx2-key"><i class="gx2-g"></i>차이 1' + metric.unit + ' 이상</span><span class="gx2-key"><i class="gx2-eq"></i>' +
        metric.unit + ' = ' + metric.code + '</span></div>' + plot(all, metric) +
        '<div class="gx7-kpis gx2-summary">' + stat('기대 초과',fmt(above)+'명','gx7-acc') + stat('기대 미만',fmt(below)+'명') + stat('차이 중앙값',signed(balance)) + '</div>' +
        foot('FM 기록 · 점 크기는 출전 시간', (above + below < all.length ? '기대 일치 ' + fmt(all.length-above-below) + '명' : '같은 위치는 겹침'));
      return open + '<div class="gx2-grid"><div class="gx7-box">' + left + '</div><div class="gx7-box">' + right + '</div></div>' + close;
    };
  })();

  // Inbox controls are mounted only by the open panel. Use its existing filter action.
  api.inboxCounters = function (now, next) {
    function cell(name, count, group) {
      return '<button type="button" data-yqfil="all" data-yqgroup="' + group + '"' +
        (count ? ' title="' + name + ' 항목으로 이동"' : ' disabled') + '><span>' +
        name + '</span><b>' + fmt(count) + '</b></button>';
    }
    return '<div class="gx-in-counts">' + cell('지금 처리', now, 'now') + cell('다음 경기 전', next, 'pre') + '</div>';
  };
  css += `
#yqAl.yq-pop,.cc-ov .cc-box,.pc-ov .pc-box{
  --gx-pop-hi:var(--acc-t,var(--acc));--gx-pop-rule:var(--hair,var(--line));
  font-variant-numeric:tabular-nums;border-radius:4px
}
#yqAl.yq-pop{padding:16px}
#yqAl .yq-hd>b,.pc-ov .pc-box>.cb-kicker,.cc-ov .cc-head .cc-kick{
  border-left:2px solid var(--acc);padding-left:8px;color:var(--gx-pop-hi);
  letter-spacing:.09em;font-size:11px;font-weight:800
}
#yqAl .yq-hd>b{color:var(--ink);font-size:16px;letter-spacing:0}
#yqAl .gx-in-counts,.cc-ov .cc-head .cc-rel{
  display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:0;
  border:1px solid var(--gx-pop-rule);background:var(--soft);margin:4px 0 8px
}
#yqAl .gx-in-counts>button,.cc-ov .cc-rel>button.cc-memb{
  display:flex;align-items:center;justify-content:space-between;gap:4px;
  border:0;border-radius:0;padding:8px 12px;background:transparent;min-width:0;
  color:var(--muted);font-size:12px;font-weight:600;cursor:pointer
}
#yqAl .gx-in-counts>button+button,.cc-ov .cc-rel>button.cc-memb+button{border-left:1px solid var(--gx-pop-rule)}
#yqAl .gx-in-counts b{font-size:22px;font-weight:800;color:var(--ink);line-height:1.2}
#yqAl .gx-in-counts>button:first-child b{color:var(--gx-pop-hi)}
#yqAl .gx-in-counts button:disabled{cursor:default;opacity:1}
#yqAl .gx-in-counts button:disabled b{color:var(--muted)}
#yqAl .gx-in-counts button:enabled:hover,.cc-ov .cc-rel>button.cc-memb:hover{background:rgba(var(--acc-rgb),.1);color:var(--ink)}
#yqAl .yq-chips{gap:4px}
#yqAl .yq-chips button,#yqAl .yq-sm{border-radius:2px}
#yqAl .yq-body .yq-sec{display:flex;align-items:baseline;justify-content:space-between;margin:4px 0 0;
  padding:6px 8px;font-size:12px;background:var(--soft);color:var(--muted);border-bottom:1px solid var(--gx-pop-rule)}
#yqAl .yq-body .yq-sec:is(.yq-gn,.yq-gp){color:var(--gx-pop-hi);background:none}
#yqAl .yq-it{gap:8px;padding:8px 4px}
#yqAl .yq-it>i.yq-dot{width:5px;height:5px;flex-basis:5px;margin:0 4px;border-radius:0}
#yqAl .yq-it em{max-width:42%;overflow:hidden;text-overflow:ellipsis;color:var(--muted)}
#yqAl .yq-it u{border-radius:0;color:var(--gx-pop-hi);background:none}
#yqAl .yq-it small{line-height:1.45}
.cc-ov .cc-box>.cc-head{padding:16px;align-items:flex-start;background:var(--panel)}
.cc-ov .cc-head h2{font-size:18px;overflow-wrap:anywhere}
.cc-ov .cc-head .cc-trust{background:none;border:0;padding:0;margin:4px 0 0;font-weight:600}
.cc-ov .cc-head .cc-trust i{width:56px;height:3px}
.cc-ov .cc-head .cc-trust i u{background:var(--acc)}
.cc-ov .cc-head .cc-rel{grid-template-columns:repeat(4,minmax(0,1fr));margin:8px 0 0}
.cc-ov .cc-rel>button.cc-memb{flex-direction:column;align-items:stretch;text-align:left;padding:8px;gap:0}
.cc-ov .cc-rel>button.cc-memb b{font-size:16px;font-weight:800;text-align:right;overflow-wrap:anywhere;white-space:normal;color:var(--ink)}
.cc-ov .cc-box>.cc-body{gap:12px;padding:16px}
.pc-ov .pc-box{padding:20px;height:auto;min-height:0}
.pc-ov .pc-box:has(>.pc-body>.pc-empty:only-child){width:min(480px,100%);padding:16px 20px}
.pc-ov .pc-box>.cb-kicker{display:block;margin:0 48px 4px 0;border-radius:0;background:none;padding-block:2px}
.pc-ov .pc-box>h2{font-size:18px;margin:0 48px 12px 0}
.pc-ov .pc-box .pc-empty{font-size:13px;line-height:1.5;text-align:left;
  margin:0;padding:12px 0;border-top:1px solid var(--gx-pop-rule);color:var(--muted);overflow-wrap:anywhere}
.pc-ov .pc-box .sum-acts{margin-top:8px}
@media(max-width:620px){
  .cc-ov .cc-head .cc-rel{grid-template-columns:repeat(2,minmax(0,1fr))}
  .cc-ov .cc-rel>button.cc-memb:nth-child(n+3){border-top:1px solid var(--gx-pop-rule)}
  .cc-ov .cc-head{flex-wrap:wrap}
  .cc-ov .cc-head>div{min-width:160px}
}
`;

  // GX 04 · Readiness
  // Scoped to the existing precheck card.
// 04. Keep the match-centre host, lab comparison, reasons and knockout eligibility intact.
  (function () {
    css += `
.gx7-ready{container-name:gx7-ready}
.gx7-ready .gr-wrap{display:grid;grid-template-columns:minmax(0,39fr) minmax(0,61fr);gap:12px;align-items:start}
.gx7-ready .gr-meta,.gx7-ready .gr-title,.gx7-ready .gr-filter{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
.gx7-ready .gr-meta{font-size:12px;color:var(--gx-muted);margin-bottom:8px}
.gx7-ready .gr-title{padding:10px 12px;font-size:14px;font-weight:800;border-block:1px solid var(--gx-line)}
.gx7-ready .gr-title small,.gx7-ready .gr-filter{font-size:12px;font-weight:600;color:var(--gx-muted)}
.gx7-ready .gr-filter{cursor:pointer;flex-wrap:nowrap;white-space:nowrap}
.gx7-ready .gr-filter input{width:14px;height:14px;margin:0;accent-color:var(--gx-acc);cursor:pointer}
.gx7-ready:not(:has(.gr-filter input:checked)) .gr-pick,.gx7-ready:has(.gr-filter input:checked) .gr-all{display:none}
.gx7-ready .gr-row{display:grid;align-items:center;gap:6px;padding:8px 12px;border-bottom:1px solid var(--gx-line);text-align:right;font-size:14px;line-height:1.4;font-weight:600}
.gx7-ready .gr-row>span{min-width:0;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}
.gx7-ready .gr-row .gr-name{text-align:left}
.gx7-ready .gr-row .gr-pos,.gx7-ready .gr-row .gr-rank,.gx7-ready .gr-diff,.gx7-ready .gr-why{font-size:12px}
.gx7-ready .gr-pos,.gx7-ready .gr-rank{color:var(--gx-muted)}
.gx7-ready .gr-issue{grid-template-columns:minmax(0,1fr) 40px 48px 44px}
.gx7-ready .gr-why{display:block;overflow:hidden;text-overflow:ellipsis;font-weight:600}
.gx7-ready .gr-low{grid-template-columns:24px minmax(108px,1fr) 38px minmax(80px,1fr) 44px 82px 48px}
.gx7-ready .gr-head{font-size:12px;padding-block:6px;color:var(--gx-muted);background:var(--gx-soft);font-weight:400}
.gx7-ready .gr-track{display:flex;justify-content:space-between;margin-inline:4px}
.gx7-ready .gr-track i{font-style:normal}
.gx7-ready .gr-row>span.gr-meter{position:relative;height:6px;background:var(--gx-line);margin-inline:4px;overflow:visible}
.gx7-ready .gr-meter i{background:var(--gx-acc);display:block}
.gx7-ready .gr-meter u{position:absolute;top:-4px;bottom:-4px;width:1px;background:var(--gx-ink)}
.gx7-ready .gr-cells{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:3px;padding:10px 12px}
.gx7-ready .gr-cell{display:flex;justify-content:space-between;align-items:center;padding:6px 5px;gap:2px;font-size:14px;font-weight:800;background:color-mix(in srgb,var(--acc,var(--gx-acc)) var(--gr-tone),var(--gx-panel));color:var(--gx-ink)}
.gx7-ready .gr-cell small{font-size:12px;font-weight:400;color:inherit;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gx7-ready .gr-cell.gr-strong{color:var(--on-acc,var(--gx-bg))}
.gx7-ready .gr-key{display:block;text-align:center;color:var(--gx-muted);font-size:12px;white-space:nowrap;border-bottom:4px solid color-mix(in srgb,var(--acc,var(--gx-acc)) var(--gr-tone),var(--gx-panel));padding:4px 0}
.gx7-ready .gr-note{font-size:12px;line-height:1.5;color:var(--gx-muted);padding:8px 12px;overflow-wrap:anywhere}
.gx7-ready .gx7-kpis{display:grid;grid-template-columns:repeat(4,minmax(0,1fr))}
.gx7-ready .gx7-kpis>div{padding:10px;min-width:0}
.gx7-ready .gx7-kpis>div>small{white-space:normal;font-size:12px}
.gx7-ready .pc-sec{margin:10px 0 0;padding:8px 0 0;border-top:1px solid var(--gx-line)}
.gx7-ready .pc-sec .pc-k{white-space:normal;flex-wrap:wrap;font-size:14px}
.gx7-ready .pc-sec .pc-k em{flex-basis:120px}
.gx7-ready .pc-sec .pc-k .pc-n,.gx7-ready .pc-sec .pc-btn,.gx7-ready .pc-sec .pc-xi .s{border-radius:2px;padding:3px 6px;font-size:12px;font-weight:600}
.gx7-ready .pc-sec .pc-xi{font-size:14px;max-width:760px}
.gx7-ready .pc-sec .pc-xi .y,.gx7-ready .pc-sec .pc-xi .f{white-space:normal;overflow-wrap:anywhere;font-weight:600}
.gx7-ready .pc-sec .pc-note,.gx7-ready .pc-sec .pc-same{font-size:12px;color:var(--gx-muted)}
@container gx7-ready (max-width:880px){
  .gx7-ready .gr-wrap{grid-template-columns:minmax(0,1fr)}
  .gx7-ready .gr-cells:not(.gr-legend){grid-template-columns:repeat(auto-fit,minmax(58px,1fr))}
}
@container gx7-ready (max-width:540px){
  .gx7-ready .gr-low{grid-template-columns:minmax(0,1fr) 44px 78px 48px}
  .gx7-ready .gr-low .gr-rank,.gx7-ready .gr-low .gr-pos,.gx7-ready .gr-track,.gx7-ready .gr-meter{display:none}
  .gx7-ready .gx7-kpis{grid-template-columns:repeat(2,minmax(0,1fr))}
}
@container gx7-ready (max-width:360px){
  .gx7-ready .gr-low{grid-template-columns:minmax(0,1fr) 44px 48px}
  .gx7-ready .gr-diff,.gx7-ready .gr-issue .gr-pos{display:none}
  .gx7-ready .gr-issue{grid-template-columns:minmax(0,1fr) 48px 44px}
  .gx7-ready .gr-row,.gx7-ready .gr-cells{padding-inline:4px}
}
`;
    function clean(n) { return Y.cleanName ? Y.cleanName(n || '') : String(n || '').trim(); }
    function value(v) { return valid(v) && +v >= 0 && +v <= 100 ? +v : null; }
    function decimal(v) { return fmt(v, v % 1 ? 1 : 0); }
    function pct(v) { return v == null ? '–' : decimal(v) + '%'; }
    function median(rows, key) {
      var data = rows.map(function (p) { return p[key]; }).filter(function (n) { return n != null; }).sort(function (a,b) { return a - b; });
      var n = data.length;
      return n ? (data[(n-1)>>1] + data[n>>1]) / 2 : null;
    }
    function cell(text, cls) { return '<span class="' + (cls || '') + '">' + esc(text) + '</span>'; }
    function issueList(issues, players) {
      if (!issues.length) return blank('현재 자료에 결장 표시가 없습니다. 출전 여부는 FM에서 확인하세요.');
      return '<div class="gr-row gr-issue gr-head">' + cell('선수 · 사유','gr-name') + cell('위치','gr-pos') + cell('컨디션') + cell('감각') + '</div>' +
        issues.map(function (x) {
          var p = players.get(x.n) || {};
          return '<div class="gr-row gr-issue" title="' + esc([x.n,x.why,x.tip].filter(Boolean).join(' · ')) + '"><span class="gr-name">' +
            esc(x.n) + '<span class="gr-why ' + (x.lv === 'r' ? 'gx7-down">결장' : 'gx7-acc">확인') + ' · ' + esc(x.why) + '</span></span>' +
            cell(p.pos || '–','gr-pos') + cell(pct(p.cond)) + cell(pct(p.sharp)) + '</div>';
        }).join('');
    }
    function distribution(known) {
      if (!known.length) return '';
      var tones = [9,23,42,76,100];
      function tone(i) { return ' style="--gr-tone:' + tones[i] + '%"'; }
      return '<div class="gr-title">경기 감각 분포<small>등번호 · 감각 (%)　n = ' + known.length + '</small></div><div class="gr-cells">' +
        known.map(function (p) {
          var band = p.sharp < 60 ? 0 : p.sharp < 70 ? 1 : p.sharp < 80 ? 2 : p.sharp < 90 ? 3 : 4;
          return '<span class="gr-cell' + (band >= 3 ? ' gr-strong' : '') + '" title="' + esc(p.n + ' · ' + pct(p.sharp)) + '"' + tone(band) + '><small>' +
            esc(p.no ? '#' + p.no : p.n) + '</small>' + decimal(p.sharp) + '</span>';
        }).join('') + '</div><div class="gr-cells gr-legend">' + ['60 미만','60–69','70–79','80–89','90 이상'].map(function (t,i) {
          return '<span class="gr-key"' + tone(i) + '>' + t + '</span>';
        }).join('') + '</div>';
    }
    function kpi(label, n, accent) {
      return '<div><small>' + label + '</small><b' + (accent ? ' class="gx7-acc"' : '') + '>' + n + '</b></div>';
    }
    function sharpness(rows, scope) {
      var known = rows.filter(function (p) { return p.sharp != null; });
      if (!known.length) return blank('경기 감각 자료가 없습니다.');
      var low = known.filter(function (p) { return p.sharp < 70; }), med = median(known, 'sharp');
      var html = '<div class="gx7-kpis">' + kpi('감각 확인',known.length + '명') + kpi('감각 70% 미만',low.length + '명',true) +
        kpi('감각 중앙값',pct(med)) + kpi('컨디션 중앙값',pct(median(rows,'cond'))) + '</div>';
      if (!low.length) html += blank('경기 감각이 70% 미만인 선수가 없습니다.');
      else html += '<div class="gr-row gr-low gr-head">' + cell('순번','gr-rank') + cell('감각 70% 미만','gr-name') + cell('위치','gr-pos') +
        '<span class="gr-track"><i>0</i><i>50</i><i>100%</i></span>' + cell('감각') + cell('중앙값 대비','gr-diff') + cell('컨디션') + '</div>' +
        low.map(function (p,i) {
          var diff = p.sharp - med;
          return '<div class="gr-row gr-low">' + cell(String(i+1).padStart(2,'0'),'gr-rank') +
            '<span class="gr-name" title="' + esc(p.n) + '">' + esc(p.n) + '</span>' + cell(p.pos || '–','gr-pos') +
            '<span class="gr-meter"><i style="height:6px;width:' + p.sharp + '%"></i><u style="left:' + med + '%"></u></span>' + cell(pct(p.sharp),'gx7-acc') +
            cell((diff < 0 ? '▼ −' : diff > 0 ? '▲ +' : '') + decimal(Math.abs(diff)) + '%p','gr-diff ' + (diff < 0 ? 'gx7-down' : diff > 0 ? 'gx7-up' : 'gx7-mute')) +
            cell(pct(p.cond)) + '</div>';
        }).join('');
      return html + foot(scope + ' · ' + known.length + '/' + rows.length + '명', low.length ? '세로선　감각 중앙값 ' + pct(med) : '');
    }

    api.ready = function (d, meta) {
      d = d || {}; meta = meta || {};
      var training = new Map(), players = new Map(), names = new Map(), rows = [];
      var issues = (meta.issues || []).slice(), listed = new Set(issues.map(function (x) { return x.n; }));
      var starters = new Set((meta.base && meta.base.men) || []);
      var basis = meta.base && meta.base.src === 'last' ? '지난 경기 선발' : 'FM 선발';
      ((d.training || {}).players || []).forEach(function (t) {
        if (t && t.name && value(t.sharp) != null) training.set(clean(t.name), +t.sharp);
      });
      (d.squad || []).forEach(function (p) {
        if (!p || p.loanedOut || !p.name) return;
        var n = clean(p.name);
        names.set(n,(names.get(n) || 0) + 1);
      });
      (d.squad || []).forEach(function (p) {
        if (!p || p.loanedOut || !p.name) return;
        var n = clean(p.name), unique = names.get(n) === 1;
        var row = { n:n, no:p.number, pos:p.pos, cond:value(p.cond), sharp:unique && training.has(n) ? training.get(n) : value(p.sharp) };
        if (unique) players.set(n,row);
        // A squad injury flag without a dated medical record is a prompt, not a new OUT decision.
        if (p.injured && !listed.has(n)) {
          issues.push({ n:n, lv:'y', why:'부상 표시', tip:'선수단 표시 · 경기일 출전 여부는 FM에서 확인' });
          listed.add(n);
        }
        if (!p.injured && !issues.some(function (x) { return x.lv === 'r' && x.n === n; })) rows.push(row);
      });
      if (!names.size && !issues.length && !meta.shootout && !meta.base) return blank('선수단 자료를 기다리고 있습니다.');
      rows.sort(function (a,b) { return a.sharp - b.sharp || (+a.no || 0) - (+b.no || 0); });
      var known = rows.filter(function (p) { return p.sharp != null; });
      var xiRows = rows.filter(function (p) { return starters.has(p.n) && players.has(p.n); });
      var toggle = xiRows.length ? '<label class="gr-filter"><input type="checkbox"> ' + basis + '만</label>' : '';
      var count = issues.filter(function (x) { return x.lv === 'r'; }).length;
      var timing = [meta.when, meta.opponent ? meta.opponent + '전' : ''].filter(Boolean).join(' · ');
      var notice = meta.low && meta.low.length ? '<div class="gr-note"><b class="gx7-acc">' + basis + ' 중 경기 감각 70% 미만 ' +
        meta.low.length + '명</b>　' + meta.low.map(function (p) { return esc(p.n) + ' ' + pct(value(p.v)); }).join(' · ') + '</div>' : '';
      var label = (count ? '결장 표시 ' + count + '명　' : '') + (issues.length > count ? '확인 ' + (issues.length-count) + '명' : '');
      var report = '<div class="gx7-box">' + cap('AVAILABILITY','출전 점검','<b class="' + (count ? 'gx7-down' : 'gx7-acc') + '">' + label + '</b>') +
        issueList(issues,players) + distribution(known) + (known.length ? foot('FM 선수단 · 부상 표시 및 결장자 제외','전체 감각 분포') : '') + '</div>';
      var table = '<div class="gx7-box">' + cap('PRE-MATCH CHECK','경기 전 확인',toggle) + notice +
        '<div class="gr-all">' + sharpness(rows,'선수단 전체') + '</div>' +
        (toggle ? '<div class="gr-pick">' + sharpness(xiRows,basis) + '</div>' : '') + '</div>';
      // Only previously escaped, trusted markup from precheck.card. Keep lab control and PK details.
      var residual = ((meta.xi || '') + (meta.shootout || '')).replace(/(?:🧠|📋|⚪|🩹|🤒|🟥|🌍|✈️?)\s*/g,'').replace(/⚠/g,'!');
      return '<section class="gx7 gx7-ready"><div class="gr-meta">' + cell(timing) + '<span>출전 여부는 FM에서 확인하세요.</span></div>' +
        '<div class="gr-wrap">' + report + table + '</div>' + residual + '</section>';
    };
  })();

  // GX 05 · Contracts
  // Use the displayed wages of the selected squad only.
  // 05 · 계약 만료 연도. No listeners or inline handlers. Only the selected squad is read.
  (function () {
    css += `
.gx7-contracts{margin-block:12px}
.gx7-contracts .gx5-pair{display:grid;grid-template-columns:1fr 1fr;gap:12px}
.gx7-contracts .gx7-box{display:flex;flex-direction:column;min-width:0}
.gx7-contracts .gx7-foot{margin-top:auto}
.gx7-contracts .gx7-kpis>div{min-width:0;padding:12px}
.gx7-contracts .gx7-kpis b{white-space:nowrap}
.gx7-contracts .gx5-plot{overflow-x:auto;padding:16px 12px 0 4px}
.gx7-contracts .gx5-axis,.gx7-contracts .gx5-heatrow{display:grid;grid-template-columns:52px repeat(var(--gx5-count),minmax(56px,1fr));align-items:center}
.gx7-contracts .gx5-axis{position:relative;align-items:end;height:200px;margin-top:8px}
.gx7-contracts .gx5-rule{position:absolute;left:52px;right:0;line-height:16px;height:0;border-top:1px solid var(--gx-line);pointer-events:none}
.gx7-contracts .gx5-rule>span{position:absolute;white-space:nowrap;top:-9px;right:calc(100% + 8px);color:var(--gx-muted);font-size:12px}
.gx7-contracts .gx5-average{border-top:1px dashed var(--gx-ink);z-index:1;opacity:.75}
.gx7-contracts .gx5-col{position:relative;display:flex;align-items:center;justify-content:flex-end;flex-direction:column;height:100%}
.gx7-contracts .gx5-col>i{display:block;box-sizing:border-box;background:color-mix(in srgb,var(--gx-muted) 38%,var(--gx-panel));border-top:2px solid var(--gx-muted);width:min(60%,64px)}
.gx7-contracts .gx5-col.gx5-max>i{background:linear-gradient(var(--gx-acc),color-mix(in srgb,var(--gx-acc) 54%,var(--gx-panel)));border-color:var(--gx-acc)}
.gx7-contracts .gx5-col>b{position:relative;z-index:2;background:var(--gx-panel);padding:2px 6px;line-height:18px;font-size:14px}
.gx7-contracts .gx5-heatrow{padding-top:3px}
.gx7-contracts .gx5-heatrow>span{display:block;text-align:right;font-size:12px;color:var(--gx-muted);padding-right:6px}
.gx7-contracts .gx5-heatrow>b{text-align:right;padding:6px 8px;margin:0 1px;background:color-mix(in srgb,var(--gx-acc) var(--gx5-shade),var(--gx-panel));font-size:13px;line-height:18px}
.gx7-contracts .gx5-heatrow>strong{text-align:center;font-size:14px;line-height:30px}
.gx7-contracts .gx5-key{display:flex;justify-content:space-between;gap:6px;align-items:center;flex-wrap:wrap;padding:12px 16px;color:var(--gx-muted);font-size:12px}
.gx7-contracts .gx5-key span{display:flex;gap:3px;align-items:center}
.gx7-contracts .gx5-key i{width:16px;height:10px;background:color-mix(in srgb,var(--gx-acc) var(--gx5-shade),var(--gx-panel))}
.gx7-contracts .gx5-dash{display:inline-block;width:16px;vertical-align:middle;border-top:1px dashed currentColor;margin-right:6px}
.gx7-contracts .gx5-list{max-height:436px;overflow-y:auto;scrollbar-width:thin;overscroll-behavior:contain}
.gx7-contracts .gx5-row{display:grid;grid-template-columns:36px minmax(0,1fr) 48px 76px 112px;gap:8px;align-items:center;box-sizing:border-box;width:100%;padding:10px 14px;border:0;border-bottom:1px solid var(--gx-line);background:transparent;border-radius:0;box-shadow:none;text-align:left;font:inherit;font-size:14px;color:var(--gx-ink);line-height:20px}
.gx7-contracts .gx5-row>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.gx7-contracts .gx5-row>span:nth-child(n+4){text-align:right}
.gx7-contracts .gx5-row>span:first-child,.gx7-contracts .gx5-row>span:nth-child(3){font-size:12px;color:var(--gx-muted)}
.gx7-contracts .gx5-row.gx5-th{background:var(--gx-soft);font-size:12px;color:var(--gx-muted);padding-block:6px}
.gx7-contracts button.gx5-row:is(:hover,:focus-visible){background:var(--gx-soft);cursor:pointer}
.gx7-contracts .gx5-list summary{cursor:pointer;padding:8px 14px;background:color-mix(in srgb,var(--gx-acc) 7%,var(--gx-panel));font-size:14px;line-height:20px;border-bottom:1px solid var(--gx-line)}
.gx7-contracts .gx5-list summary span{float:right;color:var(--gx-muted);font-size:12px}
.gx7-contracts .gx5-actions{padding:8px 14px;display:flex;gap:8px;align-items:center;justify-content:space-between;color:var(--gx-muted);border-top:1px solid var(--gx-line);font-size:12px;flex-wrap:wrap}
.gx7-contracts .gx5-actions button{margin-left:auto;color:var(--gx-ink);font-size:12px}
@container (max-width:950px){.gx7-contracts .gx5-pair{grid-template-columns:1fr}}
@container (max-width:470px){.gx7-contracts .gx5-row{grid-template-columns:minmax(0,1fr) 34px 52px 90px;gap:4px;padding-inline:8px;font-size:12px}.gx7-contracts .gx5-row>span:first-child{display:none}.gx7-contracts .gx5-list summary span{display:none}.gx7-contracts .gx7-kpis{display:grid;grid-template-columns:1fr 1fr}}
`;
    function iso(raw) {
      var key = String(raw || '').trim(), date;
      if (!/^[1-9]\d{3}-\d\d-\d\d$/.test(key)) return '';
      date = new Date(key + 'T00:00:00Z');
      return isFinite(date.getTime()) && date.toISOString().slice(0, 10) === key ? key : '';
    }
    function share(value, total) {
      return total > 0 ? fmt(value / total * 100, 1) + '%' : '–';
    }
    // Display the existing wage text only. Never use a private/missing amount in totals.
    function member(p) {
      var wage = typeof p.wageText === 'string' ? p.wageText.trim() : '';
      if (p.wageShown === false || !/\d/.test(wage) || !valid(p.wage) || +p.wage <= 0) wage = '';
      return { p: p, date: iso(p.contract), minute: valid(p.minutes) && +p.minutes >= 0 ? +p.minutes : null,
        pay: wage, raw: wage ? +p.wage : null };
    }
    function total(s, field) {
      return s.every(function (x) { return x[field] != null; })
        ? s.reduce(function (n, x) { return n + x[field]; }, 0) : null;
    }
    function shownWageSum(s) {
      var amount = 0;
      for (var i = 0; i < s.length; i++) {
        var m = /^([\d,]+)만\s*원$/.exec(s[i].pay);
        if (!m) return '';
        amount += Number(m[1].replace(/,/g, ''));
      }
      return Number.isSafeInteger(amount) ? '표시 주급 합계 ' + fmt(amount) + '만 원' : '';
    }
    function rows(group, index, review) {
      var title = group.date ? group.date.replace(/-/g, '.') : '만료일 미확인';
      return '<details' + (index < 2 ? ' open' : '') + '><summary><span>' + shownWageSum(group.rows) + '</span><b class="gx7-acc">' + title + '</b>　' + group.rows.length + '명</summary>'
        + group.rows.map(function (x) {
          var p = x.p, name = Y.cleanName ? Y.cleanName(p.name) : p.name;
          var line = [valid(p.number) && +p.number > 0 ? '#' + fmt(+p.number) : '–', name, p.pos || '–', x.minute == null ? '–' : fmt(x.minute), x.pay || '–']
            .map(function (str) { return '<span title="' + esc(String(str)) + '">' + esc(String(str)) + '</span>'; }).join('');
          return review ? '<div class="gx5-row">' + line + '</div>'
            : '<button type="button" class="gx5-row" data-pid="' + esc(p.name) + '"' + (+p.id > 0 ? ' data-puid="' + esc(p.id) + '"' : '') + '>' + line + '</button>';
        }).join('') + '</details>';
    }
    var shades = [6, 14, 23, 31, 40];
    function heat(label, series, all) {
      return '<div class="gx5-heatrow"><span>' + label + '</span>' + series.map(function (v) {
        var level = Math.min(4, Math.floor(10 * v / all));
        return '<b style="--gx5-shade:' + shades[level] + '%">' + share(v, all) + '</b>';
      }).join('') + '</div>';
    }
    api.contracts = function (d, review, expiring, soon) {
      var list = (d && Array.isArray(d.squad) ? d.squad : []).filter(function (p) {
        return p && p.name && !p.loanedIn;
      }).map(member);
    if (!review) list.forEach(function (x) { if (!Y.activeContract(d, x.p)) x.date = ''; });
      var validRows = list.filter(function (x) { return !!x.date; });
      if (!validRows.length) return review ? '' : blank('확인할 수 있는 계약 만료일이 없습니다.');
      var years = new Map(), dates = new Map();
      validRows.sort(function (a, b) {
        return a.date.localeCompare(b.date) || (b.minute == null ? -1 : b.minute) - (a.minute == null ? -1 : a.minute);
      }).forEach(function (x) {
        var y = x.date.slice(0, 4);
        if (!years.has(y)) years.set(y, []);
        if (!dates.has(x.date)) dates.set(x.date, []);
        years.get(y).push(x);
        dates.get(x.date).push(x);
      });
      var byDate = Array.from(dates, function (pair) { return {date:pair[0], rows:pair[1]}; });
      if (list.length > validRows.length) byDate.push({ date:'', rows:list.filter(function (x) { return !x.date; }) });
      var ys = Array.from(years.keys()), counts = ys.map(function (y) { return years.get(y).length; });
      var peak = Math.max.apply(null, counts), selected = counts.indexOf(peak);
      var tied = counts.filter(function (n) { return n === peak; }).length;
      var mean = validRows.length / ys.length, step = Math.ceil(peak / 4), scale = step * 4;
      var kpis = [[tied > 1 ? '공동 최다 중 첫해' : '최다 만료 연도', ys[selected] + '년'], ['인원 비중', share(peak, list.length)]];
      var heatmap = heat('인원', counts, list.length);
      [['minute', '출전 분', '출전 시간 비중'], ['raw', '주급', '주급 비중']].forEach(function (def) {
        var sum = total(list, def[0]);
        if (!(sum > 0)) return;
        var values = ys.map(function (y) { return total(years.get(y), def[0]); });
        kpis.push([def[2], share(values[selected], sum)]);
        heatmap += heat(def[1], values, sum);
      });
      var chart = '<div class="gx5-plot"><div style="--gx5-count:' + ys.length + ';min-width:' + (52 + ys.length * 62) + 'px"><div class="gx5-axis" role="img" aria-label="계약 만료 인원 '
        + ys.map(function (y, i) { return y + '년 ' + counts[i] + '명'; }).join(', ') + '"><div></div>';
      for (var i = 0; i <= 4; i++) chart += '<div class="gx5-rule" style="bottom:' + (22 * i) + '%"><span>' + (step * i) + (i === 4 ? '명' : '') + '</span></div>';
      chart += '<div class="gx5-rule gx5-average" style="bottom:' + (88 * mean / scale) + '%"></div>';
      chart += counts.map(function (n) {
        return '<div class="gx5-col' + (n === peak ? ' gx5-max gx7-acc' : '') + '"><b>' + n + '</b><i style="height:' + (88 * n / scale) + '%"></i></div>';
      }).join('') + '</div><div class="gx5-heatrow"><span></span>' + ys.map(function (y, j) {
        return '<strong' + (counts[j] === peak ? ' class="gx7-acc"' : '') + '>' + y + '</strong>';
      }).join('') + '</div>' + heatmap + '</div></div>';
      var key = '<div class="gx5-key"><span>전체 대비 비중 · 임대 영입 제외</span><span>낮음 '
        + shades.map(function (level) { return '<i style="--gx5-shade:' + level + '%"></i>'; }).join('') + ' 높음</span></div>';
      var summary = '<div class="gx7-box">' + cap('Contract cycle', '계약 만료 연도', '<i class="gx5-dash"></i>만료 연도 평균 ' + fmt(mean, 1) + '명')
        + '<div class="gx7-kpis">' + kpis.map(function (p, j) {
          return '<div><small>' + p[0] + '</small><b' + (j ? '' : ' class="gx7-acc"') + '>' + p[1] + '</b></div>';
        }).join('') + '</div>' + chart + key + foot('FM 선수단 · 만료일 확인 ' + validRows.length + ' / ' + list.length + '명', ys.length + '개 연도') + '</div>';
      var due = iso(d.gameDate) && valid(expiring) && valid(soon) ? '1년 이내 ' + fmt(expiring) + '명 · 6개월 이내 ' + fmt(soon) + '명' : '';
      var actions = review ? '' : '<div class="gx5-actions">' + due + '<button type="button" class="linkbtn" data-goto="desk" data-dktab="alert">계약 센터에서 결정하기 →</button></div>';
      var detail = '<div class="gx7-box">' + cap('Next expiries', '먼저 만료되는 계약', '만료일별 펼치기')
        + '<div class="gx5-row gx5-th"><span>번호</span><span>선수</span><span>위치</span><span>출전 (분)</span><span>주급</span></div>'
        + '<div class="gx5-list">' + byDate.map(function (g, i) { return rows(g, i, review); }).join('') + '</div>' + actions
        + foot('FM 계약 기록 · ' + (d.season || '선택 시즌'), '같은 날은 출전 시간순') + '</div>';
      return '<section class="gx7 gx7-contracts"><div class="gx5-pair">' + summary + detail + '</div></section>';
    };
  }());

  // 0204 · Current squad only. Stats arrive separately, sometimes several game days later.
  function gxCount(v) {
    return valid(v) && Number.isSafeInteger(+v) && +v >= 0;
  }
  function gxPlayerKey(p) {
    if (!p || p.id == null) return '';
    var id = String(p.id);
    return /^[1-9]\d*$/.test(id) && (typeof p.id === 'string' || Number.isSafeInteger(p.id)) ? id : '';
  }
  function gxUnique(rows) {
    var map = new Map();
    rows.forEach(function (p) {
      var id = gxPlayerKey(p);
      if (id) map.set(id, map.has(id) ? null : p);
    });
    return map;
  }
  function gxPassRows(d) {
    var s = d && d.stats, pairs = [];
    if (!s || !Array.isArray(s.players) || !Array.isArray(d.squad) ||
        (s.club && s.club !== d.club) || (s.season && s.season !== d.season) ||
        (s.date && d.gameDate && s.date > d.gameDate)) return pairs;
    var index = gxUnique(s.players);
    gxUnique(d.squad).forEach(function (p, id) {
      var r = index.get(id);
      if (p && p.name && r && r.s) pairs.push({ p:p, s:r.s, id:id });
    });
    return pairs;
  }
  (function () {
    css += `
.gx7-half{margin:12px 0}
.gx7-half .gh-row{display:grid;grid-template-columns:138px minmax(0,1.5fr) 124px 80px 76px minmax(130px,1fr);align-items:center;gap:16px;min-height:52px;padding:0 16px;text-align:right;font-size:14px;font-weight:600}
.gx7-half .gh-row>:first-child{text-align:left}
.gx7-half .gh-row>:last-child{text-align:left;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gx7-half .gh-ticks{position:relative;height:20px;line-height:20px}
.gx7-half .gh-ticks i{position:absolute;top:0;font-style:normal}
.gx7-half .gh-head{min-height:32px;background:var(--gx-soft);font-size:12px;color:var(--gx-muted);font-weight:400}
.gx7-half .gh-head i:nth-child(2){left:50%;transform:translateX(-50%);color:var(--gx-ink)}
.gx7-half .gh-head i:first-child{left:0}.gx7-half .gh-head i:last-child{right:0}
.gx7-half details{border-top:1px solid var(--gx-line);padding:0;margin:0}
.gx7-half summary{cursor:pointer;list-style:none}
.gx7-half summary::-webkit-details-marker{display:none}
.gx7-half summary:hover,.gx7-half details[open] summary{background:color-mix(in srgb,var(--gx-acc) 6%,var(--gx-panel))}
.gx7-half summary>:first-child:before{content:"▸";display:inline-block;width:18px;font-size:12px;color:var(--gx-acc)}
.gx7-half details[open] summary>:first-child:before{content:"▾"}
.gx7-half .gh-track{position:relative;display:flex;height:12px;background:color-mix(in srgb,var(--gx-muted) 20%,transparent)}
.gx7-half .gh-track:after{content:"";position:absolute;left:50%;top:-5px;bottom:-5px;width:1px;background:var(--gx-ink)}
.gx7-half .gh-track i{background:var(--gx-acc);box-shadow:inset -1px 0 var(--gx-panel)}
.gx7-half .gh-track i:nth-child(even){opacity:.73}
.gx7-half .gh-row strong{color:var(--gx-acc);font-size:20px;font-weight:800}
.gx7-half .gh-detail{padding:8px 16px 12px 34px;display:flex;flex-wrap:wrap;gap:8px 20px;align-items:baseline;color:var(--gx-muted);font-size:12px}
.gx7-half .gh-detail span{max-width:100%}.gx7-half .gh-detail b{color:var(--gx-ink);margin-left:8px;font-size:14px}
.gx7-half .gh-detail .gh-tie{width:100%}
@container (max-width:850px){.gx7-half .gh-row{grid-template-columns:110px minmax(0,1fr) 108px 72px 60px;gap:10px}.gx7-half .gh-row>:last-child{display:none}}
@container (max-width:580px){.gx7-half .gh-row{grid-template-columns:minmax(0,1fr) auto auto auto;gap:4px 12px;padding:8px 12px}.gx7-half .gh-row>:nth-child(2){grid-area:2/1/3/-1;margin:4px 0}.gx7-half .gh-head{padding-bottom:0}.gx7-half .gh-row strong{font-size:14px}}
`;
    api.halfShare = function (d) {
      var rows = gxPassRows(d), parts = [];
      [['crc','크로스 성공'],['kp','키패스'],['prog','전진 패스']].forEach(function (spec) {
        var k = spec[0], rank = rows.filter(function (r) { return gxCount(r.s[k]); });
        rank.sort(function (a, b) { return b.s[k] - a.s[k] || a.id.localeCompare(b.id); });
        var total = rank.reduce(function (n, r) { return n + (+r.s[k]); }, 0);
        if (!total) return;
        var n = 0, sum = 0;
        while (n < rank.length && sum * 2 < total) sum += +rank[n++].s[k];
        var top = rank.slice(0, n), tied = rank.slice(n).filter(function (r) { return +r.s[k] === +top[n-1].s[k]; });
        function label(r) { return String(r.p.name) + ' ' + fmt(r.s[k]) + '회'; }
        var bar = top.map(function (r) {
          return '<i title="' + esc(label(r)) + '" style="width:' + (100 * r.s[k] / total) + '%"></i>';
        }).join('');
        var lead = top[0].p.name + (n > 1 ? ' 외 ' + (n-1) + '명' : '');
        var detail = top.map(function (r) { return '<span>' + esc(r.p.name) + '<b>' + fmt(r.s[k]) + '회</b></span>'; }).join('');
        if (tied.length) detail += '<span class="gh-tie">마지막 자리 동률 · 합계에서 제외한 선수　' + esc(tied.map(label).join(' · ')) + '</span>';
        parts.push('<details><summary class="gh-row"><span>' + spec[1] + '</span><span class="gh-track">' + bar + '</span><b>' +
          fmt(sum) + ' / ' + fmt(total) + '</b><span>' + fmt(100 * sum / total, 1) + '%</span><strong>' + n +
          '명</strong><span title="' + esc(lead) + '">' + esc(lead) + '</span></summary><div class="gh-detail">' +
          detail + '<span>집계 n=' + rank.length + '</span></div></details>');
      });
      if (!parts.length) return blank('선수별 패스 기록이 쌓이면 기여도를 표시합니다.');
      return '<section class="gx7 gx7-half"><div class="gx7-box">' +
        cap('Half share', '기록의 절반을 몇 명이 만들었나', '한 조각에 한 명　·　세로선은 집계 합계의 50%') +
        '<div class="gh-row gh-head" aria-hidden="true"><span>기록</span><span class="gh-ticks"><i>0</i><i>50%</i><i>100%</i></span>' +
        '<span>누적 / 합계</span><span>비중</span><span>최소 인원</span><span>기여 선수</span></div>' + parts.join('') +
        foot('FM 선수 기록 · 현 명단 · 전체 대회' + (d.stats.date ? ' · ' + d.stats.date : ''), '기록이 있는 선수 기준 · 행을 열어 개인별 횟수 확인') + '</div></section>';
    };
  })();

  // GX 07 · Press
  // Keep the original asynchronous article hosts.
  // GX07 · Keep the live article, column, report and alternate take as existing siblings.
  (function () {
    // Only the issue's first leaf gets the new palette. Other leaves keep the newspaper theme.
    var front = '.gx7-press .rvx-col>.card.paper:not(:has(>.book>.bk-pages>.bk-page.on:not(:first-child)))';
    css += `
.gx7-press .gx7-issue{position:relative;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;padding:12px 16px;border:1px solid var(--gx-line);border-top:2px solid var(--gx-acc);margin-bottom:12px;background:var(--gx-panel);isolation:isolate;overflow:hidden}
.gx7-press .gx7-issue>b{display:grid;gap:4px;max-width:100%;font-size:20px;line-height:1.3;font-weight:800;overflow-wrap:anywhere}
.gx7-press .gx7-issue small,.gx7-press .gx7-lens{font-size:12px;line-height:1.45;color:var(--gx-muted);font-weight:600}
.gx7-press .gx7-issue small{color:var(--gx-acc);letter-spacing:1.45px}
.gx7-press .gx7-stand{position:absolute;z-index:-1;inset:auto auto 0 24%;width:36%;height:100%;color:var(--gx-acc);opacity:.24;mask-image:linear-gradient(90deg,transparent,currentColor 43%,currentColor 72%,transparent)}
.gx7-press .gx7-lens{display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin-left:auto;text-align:right}
.gx7-press .gx7-lens b{display:block;font-size:14px;color:var(--gx-ink);font-weight:800}
.gx7-press .gx7-lens svg{width:112px;height:44px;color:var(--gx-acc)}
.gx7-press .gx7-lens strong{font-size:20px;color:var(--gx-acc);font-weight:800}
.gx7-press .rvx-grid.g2{display:grid;grid-template-columns:minmax(0,1.16fr) minmax(0,1fr);gap:12px}
.gx7-press .rvx-grid.g2:has(>.rvx-col:empty){grid-template-columns:minmax(0,1fr)}
.gx7-press .rvx-grid.g2>.rvx-col:empty{display:none}
.gx7-press .rvx-grid.g2>.rvx-col{min-width:0;grid-template-columns:minmax(0,1fr);gap:12px;overflow-wrap:anywhere}
.gx7-press .rvx-col>.rvx-note{margin:0;color:var(--gx-muted);font-size:14px}
.gx7-press .rvx-col>.rvx-card,${front}{border-radius:2px;box-shadow:none;background:var(--gx-panel);color:var(--gx-ink);padding:16px;border:1px solid var(--gx-line);margin:0;min-width:0}
.gx7-press .rvx-col>.rvx-card>h3{display:flex;align-items:center;flex-wrap:wrap;padding:6px 8px 10px;margin:0 0 12px!important;gap:8px;border-bottom:1px solid var(--gx-line);color:var(--gx-ink);font-size:14px;font-weight:800;letter-spacing:0}
.gx7-press .rvx-col>.rvx-card>h3:before{content:'';display:block;width:2px;height:16px;background:var(--gx-acc)}
.gx7-press .rvx-col>.rvx-card>h3 small{font-size:12px;font-weight:400;color:var(--gx-muted);margin-left:auto}
.gx7-press .rvx-col .rvx-rc .rc-card{color:var(--gx-ink);font:inherit;background:none;border:0;padding:0}
.gx7-press .rvx-rc .rc-cola h2{color:var(--gx-ink);font-size:20px;line-height:1.3;letter-spacing:-.5px;margin:0 0 4px}
.gx7-press .rvx-rc .rc-cola .rc-by{display:block;font-size:12px;line-height:1.5;color:var(--gx-muted);margin-bottom:12px;white-space:normal}
.gx7-press .rvx-rc .rc-card p,${front} p{font-family:inherit;font-weight:400;font-size:14px;line-height:1.7;color:var(--gx-ink);margin:0 0 12px;word-break:keep-all;overflow-wrap:anywhere}
.gx7-press .rvx-rc .rc-cola blockquote,${front} blockquote{padding:4px 0 4px 12px;border-left:2px solid var(--gx-acc);font-size:14px;line-height:1.6;color:var(--gx-ink);font-weight:600;margin:0 0 12px}
.gx7-press .rvx-rc .rc-grt,.gx7-press .rvx-rc .rc-grr{display:grid;grid-template-columns:minmax(64px,1fr) 48px minmax(0,2fr);gap:12px;align-items:center;font-size:14px;padding:8px 0;border-bottom:1px solid var(--gx-line);margin:0}
.gx7-press .rvx-rc .rc-grt{grid-template-columns:48px 1fr;padding:0 0 12px}
.gx7-press .rvx-rc .rc-grr:last-child{border:0;padding-bottom:0}
.gx7-press .rvx-rc .rc-gr .rc-sg{font-size:14px;color:var(--gx-ink);background:var(--gx-soft);padding:4px;margin:0;min-width:0;text-align:center;border-radius:0}
.gx7-press .rvx-rc .rc-grt b.rc-sg{font-size:20px;color:var(--gx-acc)}
.gx7-press .rvx-rc .rc-grt strong{font-size:14px;color:var(--gx-ink)}
.gx7-press .rvx-rc .rc-grr small,.gx7-press .rvx-rc .rc-grt span{display:block;white-space:normal;font-size:12px;line-height:1.5;color:var(--gx-muted)}
.gx7-press .rvx-rc .rc-grr small{text-align:right}
${front} .book{background:none!important;box-shadow:none}
${front} .book .bk-tabs{display:flex;flex-wrap:wrap;margin:0 0 12px;gap:0;border-color:var(--gx-line);padding:0}
${front}>.pp-zoom{position:static;float:none;display:block;width:max-content;margin-left:auto !important;z-index:auto;background:var(--gx-soft);border:1px solid var(--gx-line);padding:4px 8px;margin:0 0 8px 8px;font-size:12px;color:var(--gx-ink);border-radius:2px}
${front} .book .bk-tabs button,${front} .book .bk-nav button{font-size:12px;font-weight:600;color:var(--gx-muted);padding:6px 8px;background:none;border-radius:0;border-color:var(--gx-line)}
${front} .book .bk-tabs button.on{border-bottom:2px solid var(--gx-acc);color:var(--gx-acc)}
${front} .pp-mast{clear:both;gap:8px;flex-wrap:wrap;margin:0 0 12px;padding:0 0 8px;border-bottom:1px solid var(--gx-line)}
${front} .pp-mast b{font-family:inherit;font-size:14px;letter-spacing:.4px;font-weight:800}
${front} :is(.pp-mast span,.pp-by,.pp-box span,.pp-nums span,.pp-nums small,.pp-news span,cite,.pp-h small){font-size:12px;color:var(--gx-muted)}
${front} :is(.pp-kick,.pp-h){font-weight:800;letter-spacing:1px;background:none;color:var(--gx-acc);font-size:12px;border-color:var(--gx-line);padding:0}
${front} h2{font-size:24px;font-weight:800;line-height:1.32;color:var(--gx-ink);letter-spacing:-.6px;overflow-wrap:anywhere}
${front} .pp-sub{color:var(--gx-muted);font-weight:600}
${front} .pp-cols{grid-template-columns:minmax(0,1fr);gap:12px}
${front} .pp-body{max-width:72ch}
${front} .pp-lead{font-weight:600}
${front} :is(.pp-box,.pp-nums){display:grid;grid-template-columns:repeat(auto-fit,minmax(min(132px,100%),1fr));gap:0 12px;border-color:var(--gx-line);background:none}
${front} .pp-box h4{grid-column:1/-1;color:var(--gx-ink);font-size:14px}
${front} :is(.pp-box,.pp-nums)>div{background:none;border:0;border-bottom:1px solid var(--gx-line);padding:8px 0;min-width:0}
${front} :is(.pp-box,.pp-nums) b{font-weight:800;font-size:14px;color:var(--gx-ink);white-space:normal}
@container (max-width:850px){.gx7-press .rvx-grid.g2{grid-template-columns:minmax(0,1fr)}.gx7-press .gx7-stand{display:none}}
@container (max-width:620px){.gx7-press .gx7-lens{margin:0;justify-content:space-between;width:100%}.gx7-press .gx7-lens svg{width:80px}}
`;
    // The line counts points earned in the visible run. It does not reconstruct league
    // totals backwards, so points deductions cannot create a fictitious starting value.
    function run(st) {
      var form = String(st.form || '').slice(-6);
      if (!/^[WDL]+$/.test(form) || !(+st.played >= form.length)) return '';
      var scores = [0], total = 0;
      form.split('').forEach(function (c) {
        total += c === 'W' ? 3 : c === 'D' ? 1 : 0;
        scores.push(total);
      });
      var xy = scores.map(function (v, i) { return (4 + i * 104 / form.length).toFixed(1) + ',' + (39 - v * 34 / Math.max(1, total)).toFixed(1); });
      return '<div class="gx7-lens"><span>FM 리그 기록<b>최근 ' + form.length + '경기</b></span>'
        + '<svg viewBox="0 0 112 44" role="img" aria-label="최근 경기 획득 승점 누계 ' + scores.join(', ') + '">'
        + '<path d="M4 39H108M4 22H108M4 5H108" stroke="var(--gx-line)"/>'
        + '<polyline fill="none" stroke="currentColor" stroke-width="2" points="' + xy.join(' ') + '"/>'
        + '<circle cx="108" cy="' + xy[xy.length - 1].split(',')[1] + '" r="3.5" fill="currentColor"/></svg>'
        + '<strong>+' + total + '점</strong></div>';
    }
    function stand() {
      // Abstract stand and touchlines. No club art, asset lookup or real stadium claim.
      return '<svg class="gx7-stand" aria-hidden="true" focusable="false" viewBox="0 0 320 80" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor">'
        + '<path d="M0 26L77 18L245 28L320 8M0 31L77 23L245 33L320 13M0 48L77 36L245 43L320 31M0 64L77 48L245 54L320 62M77 18V48M245 28V54M0 77L84 53L236 58L320 74M163 56L158 80"/>'
        + '<path d="M38 58V10M32 9H44M32 12H44M274 57V8M268 7H280M268 10H280M210 52V18M204 17H216M204 20H216" stroke-width="2"/>'
        + '<ellipse cx="161" cy="69" rx="30" ry="5"/><path d="M0 37L77 27L245 36L320 20M0 42L77 31L245 40L320 26M0 53L77 40L245 47L320 42M0 59L77 44L245 50L320 52" stroke-dasharray="2 2"/></svg>';
    }
    api.press = function (d) {
      var st = d && d.status;
      if (!st || !(+st.played > 0)) return '';
      var issue = [d.club, d.season].filter(Boolean).map(function (v) { return esc(String(v)); }).join(' · ');
      return '<div class="gx7-issue">' + stand() + '<b><small>SEASON REVIEW　/　신문 · 칼럼</small>'
        + (issue || '시즌 결산') + '</b>' + run(st) + '</div>';
    };
  }());

  // 0205 · A matched pair from the current squad only. No league lookup or percentile controls.
  (function () {
    css += `
.gx7-paths{margin:12px 0;--gp-dim:color-mix(in srgb,var(--gx-muted) 38%,var(--gx-panel));--gp-lit:color-mix(in srgb,var(--gx-ink) 76%,var(--gx-panel))}
.gx7-paths .gp-key{display:inline-flex;align-items:center;gap:6px;margin:3px 0 3px 14px}
.gx7-paths .gp-key i{display:inline-block;width:10px;height:10px;border:1px solid var(--gx-line)}
.gx7-paths .gp-a{background:var(--gp-dim)}
.gx7-paths .gp-b{background:var(--gp-lit);color:var(--gx-panel)}
.gx7-paths .gp-c{background:var(--gx-acc);color:var(--on-acc,var(--gx-bg))}
.gx7-paths .gp-grid{display:grid;grid-template-columns:minmax(160px,1fr) minmax(0,3fr) 64px 80px 54px 96px;align-items:center;text-align:right;gap:16px;padding:12px 20px;border-top:1px solid var(--gx-line)}
.gx7-paths .gp-grid>:first-child{min-width:0;text-align:left}
.gx7-paths .gp-grid b{font-size:14px;font-weight:600}
.gx7-paths .gp-grid strong{font-size:20px;color:var(--gx-acc);font-weight:800}
.gx7-paths .gp-grid small{display:block;color:var(--gx-muted);font-size:12px}
.gx7-paths .gp-head{color:var(--gx-muted);background:var(--gx-soft);font-size:12px;padding-block:8px;border:0}
.gx7-paths .gp-axis,.gx7-paths .gp-bar{position:relative}
.gx7-paths .gp-axis{height:18px;line-height:18px}
.gx7-paths .gp-axis span{position:absolute;transform:translateX(-50%);white-space:nowrap}
.gx7-paths .gp-axis span:first-child{transform:none}
.gx7-paths .gp-axis span:last-child{transform:translateX(-100%)}
.gx7-paths .gp-bar{height:28px;display:flex;background:repeating-linear-gradient(90deg,var(--gx-line) 0 1px,transparent 1px var(--gp-step));box-shadow:inset -1px 0 var(--gx-line)}
.gx7-paths .gp-bar i{display:block;white-space:nowrap;overflow:hidden;line-height:28px;font-size:12px;text-align:center;font-weight:800;font-style:normal;box-shadow:inset -1px 0 var(--gx-panel)}
@container (max-width:780px){.gx7-paths .gp-grid{grid-template-columns:minmax(96px,1fr) 48px 64px 42px 78px;gap:8px;padding-inline:12px}.gx7-paths .gp-grid>:nth-child(2){grid-area:2/1/3/-1;margin:0 6px}.gx7-paths .gp-key{margin-left:0;margin-right:10px}}
@container (max-width:410px){.gx7-paths .gp-grid{grid-template-columns:minmax(56px,1fr) 34px 58px 28px 66px;gap:6px;padding-inline:8px}.gx7-paths .gp-grid strong{font-size:14px}}
`;
    function whole(n) { return valid(n) && Number.isSafeInteger(+n) && +n >= 0; }
    function byId(list) {
      var index = new Map();
      list.forEach(function (row) {
        if (!row || !(typeof row.id === 'string' || Number.isSafeInteger(row.id))) return;
        var id = String(row.id);
        if (/^[1-9]\d*$/.test(id)) index.set(id, index.has(id) ? null : row);
      });
      return index;
    }
    api.shotPaths = function (d) {
      var data = d && d.stats, candidates = [];
      // Goals and attempts arrive through different snapshots. Wait for a matching round.
      if (!data || !Array.isArray(d.squad) || !Array.isArray(data.players) ||
          (data.club && data.club !== d.club) || (data.season && data.season !== d.season) ||
          (data.date && ((d.gameDate && data.date > d.gameDate) ||
            (Array.isArray(d.recent) && d.recent.some(function (g) { return g && g.date > data.date; })))))
        return blank('같은 경기까지 집계된 선수별 슈팅 기록을 기다립니다.');
      var shotsById = byId(data.players);
      byId(d.squad).forEach(function (p, id) {
        if (!p || !p.name || !whole(p.minutes) || +p.minutes < 450 || !whole(p.goals)) return;
        var row = shotsById.get(id), s = row && row.s;
        if (s && whole(s.sot) && +s.sot >= 5 && whole(s.shots) && +p.goals <= +s.sot && +s.sot <= +s.shots)
          candidates.push({ p:p, s:s, id:id });
      });
      // Best spread per on-target count is its two extremes. Stable ties use the player ID.
      candidates.sort(function (a, b) {
        return b.s.sot - a.s.sot || a.p.goals - b.p.goals || b.s.shots - a.s.shots || a.id.localeCompare(b.id);
      });
      var first = null, pair = null, best = -1;
      candidates.forEach(function (r) {
        if (!first || +first.s.sot !== +r.s.sot) { first = r; return; }
        var gap = r.p.goals - first.p.goals;
        if (gap > best) { pair = [first, r]; best = gap; }
      });
      if (!pair) return blank('450분 이상 뛴 선수 중 유효슈팅이 5회 이상으로 같은 두 선수가 필요합니다.');
      var peak = Math.max(pair[0].s.shots, pair[1].s.shots);
      var mag = Math.pow(10, Math.floor(Math.log10(peak / 7)));
      var step = Math.max(1, [1,2,5,10].find(function (x) { return x * mag >= peak / 7; }) * mag);
      var count = Math.ceil(peak / step), limit = count * step, ticks = '';
      for (var i = 0; i <= count; i++) ticks += '<span style="left:' + (i * 100 / count) + '%">' + fmt(i * step) + '</span>';
      var types = ['유효슈팅 외','유효슈팅 중 미득점','골'];
      function key(i) { return 'gp-' + 'abc'[i]; }
      var legend = types.map(function (t, j) { return '<span class="gp-key"><i class="' + key(j) + '"></i>' + t + '</span>'; }).join('');
      var chart = pair.map(function (r) {
        var goals = +r.p.goals, shots = +r.s.shots, target = +r.s.sot, nums = [shots-target, target-goals, goals];
        var segments = nums.map(function (v, j) {
          if (!v) return '';
          return '<i class="' + key(j) + '" title="' + types[j] + ' ' + fmt(v) + '" style="width:' + (100 * v / limit) + '%">' +
            (v / limit >= .055 ? fmt(v) : '') + '</i>';
        }).join('');
        var alt = nums.map(function (v, j) { return types[j] + ' ' + fmt(v); }).join(' · ');
        return '<div class="gp-grid"><span><b>' + esc(r.p.name) + '</b><small>' + fmt(r.p.minutes) +
          '분</small></span><span class="gp-bar" style="--gp-step:' + (100 / count) + '%" role="img" aria-label="' + alt + '">' +
          segments + '</span><b>' + fmt(shots) + '</b><b>' + fmt(target) + '</b><strong>' + fmt(goals) + '</strong><b>' +
          fmt(100 * goals / target, 1) + '%</b></div>';
      }).join('');
      return '<section class="gx7 gx7-paths"><div class="gx7-box">' +
        cap('Same target', '유효슈팅 ' + fmt(pair[0].s.sot) + '회, 두 선수의 득점 경로', legend) +
        '<div class="gp-grid gp-head"><span>선수 · 출전 시간</span><span class="gp-axis">' + ticks + '</span>' +
        '<span>슈팅</span><span>유효슈팅</span><span>골</span><span>골 / 유효슈팅</span></div>' + chart +
        foot('FM 선수 기록 · 현 명단 · 전체 대회 · 450분 이상 · 유효슈팅 5회 이상 · n=' + candidates.length,
          '유효슈팅이 같은 두 선수 중 득점 차가 가장 큰 조합 · ' + fmt(best) + '골 차이') + '</div></section>';
    };
  })();

  // GX 09 · Pace
  // Preserve the original forecast distribution.
  // 09 · Points from results and arithmetic bounds, independent of the what-if simulator.
  (function () {
    css += `
.gx7-pace{margin-bottom:12px}
.gx7-pace .gxp-grid{display:grid;grid-template-columns:minmax(0,1fr);gap:12px}
.gx7-pace .gxp-main{min-width:0;display:flex;flex-direction:column}
.gx7-pace .gxp-main>.gx7-foot{margin-top:auto}
.gx7-pace .gxp-key{display:flex;align-items:center;gap:5px 12px;flex-wrap:wrap;font-size:12px;color:var(--gx-muted)}
.gx7-pace .gxp-key span{display:flex;align-items:center;gap:5px;white-space:nowrap}
.gx7-pace .gxp-key span:before{content:"";width:16px;border-top:2px solid var(--gx-acc)}
.gx7-pace .gxp-key span.gxp-dash:before{border-top-style:dashed}
.gx7-pace .gxp-key span.gxp-max:before{border-color:var(--gx-ink);border-top-width:1px}
.gx7-pace .gxp-stage{padding:40px 95px 38px 44px;flex:1;display:flex;flex-direction:column;min-width:0;color:var(--gx-muted);font-size:12px;line-height:1.25;font-variant-numeric:tabular-nums}
.gx7-pace .gxp-plot{position:relative;min-height:184px;flex:1}
.gx7-pace .gxp-plot>svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;display:block}
.gx7-pace .gxp-plot>span{position:absolute;white-space:nowrap}
.gx7-pace .gxp-y{right:calc(100% + 10px);transform:translateY(-50%)}
.gx7-pace .gxp-x{top:calc(100% + 9px);transform:translateX(-50%)}
.gx7-pace .gxp-stamp{top:-26px;right:0}
.gx7-pace .gxp-label{top:-26px;right:calc(100% + 8px)}
.gx7-pace .gxp-pt{width:7px;height:7px;transform:translate(-50%,-50%);border-radius:50%;border:1px solid var(--gx-panel);background:var(--gx-acc)}
.gx7-pace .gxp-pt.gxp-now,.gx7-pace .gxp-pt.gxp-result{width:10px;height:10px}
.gx7-pace .gxp-pt.gxp-limit{background:var(--gx-ink)}
.gx7-pace .gxp-end{text-align:right;right:-80px;transform:translateY(-50%);font-weight:600}
.gx7-pace .gxp-end b{display:block;color:inherit;font-size:20px;font-weight:800}
.gx7-pace .gxp-ref{transform:translate(-100%,-100%);margin:-10px 0 0 -5px;color:var(--gx-ink);font-weight:800;background:var(--gx-panel);padding:1px 3px}
.gx7-pace .gxp-goals{min-width:0;display:flex;flex-direction:column}
.gx7-pace .gxp-goals>.gx7-foot{margin-top:auto}
.gx7-pace .gxp-line{display:grid;grid-template-columns:minmax(80px,1fr) 40px 48px 48px 65px;gap:4px;align-items:center;min-height:40px;padding:6px 12px;border-bottom:1px solid var(--gx-line);color:var(--gx-ink);font-size:14px;font-weight:600;text-align:right}
.gx7-pace .gxp-line>span:first-child{text-align:left;overflow-wrap:anywhere}
.gx7-pace .gxp-line>span:last-child{font-size:12px;white-space:nowrap}
.gx7-pace .gxp-line.gxp-head{font-size:12px;min-height:32px;background:var(--gx-soft);color:var(--gx-muted);font-weight:400}
.gx7-pace .gxp-line.gxp-same{box-shadow:inset 2px 0 var(--gx-acc);background:var(--gx-soft)}
.gx7-pace .gxp-note{font-size:12px;padding:12px;color:var(--gx-muted);line-height:1.55}
.gx7-pace .gxp-note strong{font-size:14px;margin-bottom:4px;display:block;color:var(--gx-ink)}
.gx7-pace .gxp-finished{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 16px;flex-wrap:wrap}
.gx7-pace .gxp-finished b{font-size:16px}
@container (min-width:850px){.gx7-pace .gxp-grid.gxp-pair{grid-template-columns:minmax(0,1.5fr) minmax(350px,1fr)}}
@container (max-width:560px){.gx7-pace .gx7-cap{flex-wrap:wrap;gap:8px}.gx7-pace .gxp-key{gap:4px 8px}.gx7-pace .gxp-stage{padding-left:36px;padding-right:84px}.gx7-pace .gxp-end{right:-73px}.gx7-pace .gxp-plot{min-height:158px}}
@container (max-width:420px){.gx7-pace .gx7-kpis{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.gx7-pace .gxp-line{padding-inline:8px;grid-template-columns:minmax(60px,1fr) 36px 42px 42px 62px;font-size:12px}.gx7-pace .gxp-minor,.gx7-pace .gxp-ref{display:none}}
@container (max-width:310px){.gx7-pace .gxp-line{grid-template-columns:minmax(50px,1fr) 33px 42px 42px}.gx7-pace .gxp-line>span:last-child{display:none}.gx7-pace .gxp-stamp{font-size:11px}}
`;

    function whole(x) { return valid(x) && Number.isSafeInteger(+x); }
    function pointsChart(now, projection, limit, played, left, series) {
      // Plot with a uniform horizontal match scale. Labels remain CSS pixels in narrow columns.
      var past = series.length - 1, first = played - past, total = played + left;
      var lo = Math.min(0, series[0]), step = Math.max(1, Math.ceil((limit - lo) / 5));
      if (step > 5) step = Math.ceil(step / 5) * 5;
      var hi = lo + step * Math.max(1, Math.ceil((limit - lo) / step));
      function x(g) { return (g - first) / (total - first) * 100; }
      function y(p) { return (hi - p) / (hi - lo) * 100; }
      function line(a, b, c, e, clr, sw, dash) {
        return '<path d="M' + a + ' ' + b + 'L' + c + ' ' + e + '" vector-effect="non-scaling-stroke" fill="none" stroke="var(--gx-' + clr + ')" stroke-width="' + sw + '"' + (dash ? ' stroke-dasharray="'+dash+'"' : '') + '/>';
      }
      function pt(a, b, cls, txt) {
        return '<span class="gxp-pt '+cls+'" title="'+esc(txt)+'" style="left:'+a+'%;top:'+b+'%"></span>';
      }
      var at = x(played), floor = y(now), roof = y(limit), forecast = y(projection), lines = '', labels = '';
      for (var v = lo; v <= hi; v += step) {
        lines += line(0,y(v),100,y(v),'line',1);
        labels += '<span class="gxp-y" style="top:'+y(v)+'%">'+v+'</span>';
      }
      var ticks = [played, total];
      if (past && at >= 15) ticks.push(first);
      var stride = Math.max(1, Math.ceil((total-first)/6));
      for (var g = first + stride; g < total; g += stride) {
        if (ticks.every(function (t) { return Math.abs(x(t)-x(g)) >= 14; })) ticks.push(g);
      }
      ticks.forEach(function (t) {
        var main = t === played || t === total;
        lines += line(x(t),0,x(t),100,t===played?'muted':'line',1,t===played?'3 4':'');
        labels += '<span class="gxp-x '+(main ? (t===played?'gx7-acc':'') : 'gxp-minor')+'" style="left:'+x(t)+'%">'+t+'</span>';
      });
      lines += '<path d="M'+at+' '+floor+'L100 '+roof+'V'+floor+'Z" fill="var(--gx-muted)" opacity=".08"/>' +
        '<path d="M'+at+' '+floor+'L100 '+forecast+'V'+floor+'Z" fill="var(--gx-acc)" opacity=".09"/>' +
        line(at,floor,100,floor,'muted',1,'4 4') + line(at,floor,100,roof,'ink',1.3) + line(at,floor,100,forecast,'acc',2.4,'6 4');
      series.forEach(function (p,j) {
        var round = first+j;
        if (j) lines += line(x(round-1),y(series[j-1]),x(round),y(p),'acc',2.5);
        labels += pt(x(round),y(p),round===played?'gxp-now':'',round+'경기 · '+p+'점');
      });
      if (at > 18 && floor > 18) labels += '<span class="gxp-ref" style="left:'+at+'%;top:'+floor+'%">현재 '+now+'</span>';
      labels += pt(100,roof,'gxp-limit','전승 상한 '+limit+'점') + pt(100,forecast,'gxp-result','현재 페이스 '+projection+'점');
      // End labels occupy three distinct slots even on the final matchday.
      var a = Math.min(roof,44), b = Math.min(72,Math.max(a+28,forecast)), c = Math.max(b+28,floor);
      function end(top,title,p,accent) {
        return '<span class="gxp-end '+(accent?'gx7-acc':'')+'" style="top:'+top+'%">'+title+'<b>'+p+'점</b></span>';
      }
      labels += end(a,'전승 상한',limit) + end(b,'현재 페이스',projection,true) + end(c,'추가 승점 0',now);
      return '<div class="gxp-stage" role="img" aria-label="'+played+'경기 '+now+'점, 페이스 유지 '+projection+'점, 전승 상한 '+limit+'점">' +
        '<div class="gxp-plot"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">'+lines+'</svg>' +
        '<span class="gxp-label">승점</span><span class="gxp-stamp">'+(past ? '최근 '+past+'경기　/　':'')+'남은 '+left+'경기</span>'+labels+'</div></div>';
    }

    function targetList(me, targets, maxO, now, left, ppg) {
      if (!me || !me.cutoffs || !Array.isArray(targets) || !targets.length) return '';
      var rows = '', headline = '';
      function row(cols, cls) {
        return '<div class="gxp-line '+cls+'">'+cols.map(function (s) { return '<span>'+s+'</span>'; }).join('')+'</div>';
      }
      targets.forEach(function (t) {
        var label = esc(String(t[0]).replace(/^(🏆|🛟)\s*/,'')), i = t[1];
        if (maxO && maxO.length > i && now > maxO[i]) {
          rows += row([label, now, '확정', '–', '확보'], 'gxp-same');
          return;
        }
        if (!valid(me.cutoffs[i])) return;
        var target = Math.ceil(+me.cutoffs[i]), need = Math.max(0,target-now), per = need/left, diff = per - ppg;
        var delta = Math.abs(diff) < .005 ? '동일' : (diff > 0 ? '▲ +' : '▼ −') + fmt(Math.abs(diff),2);
        var status = need > left*3 ? '상한 초과' : !need ? '기준 충족' : delta;
        rows += row([label, target, need?'+'+need:'0', fmt(per,2), status], status==='동일'?'gxp-same':'');
        if (need && need <= left*3 && !headline) {
          headline = '<div class="gxp-note"><strong>'+label+' 기준선까지 '+need+'점</strong>'+
            '남은 '+left+'경기에서 경기당 '+fmt(per,2)+'점이 필요합니다.</div>';
        }
      });
      if (!rows) return '';
      return '<div class="gx7-box gxp-goals">'+cap('RUN-IN','목표별 필요 승점','잔여 '+left+'경기')+
        row(['목표','기준','추가','경기당','현재 대비'],'gxp-head')+rows+headline+
        foot('기준은 모의 시즌 평균 승점 올림','대비는 경기당 승점 차')+'</div>';
    }

    api.pace = function (d, me, targets, maxO, compact) {
      var s = (d && d.status) || {}, mine = (d && Array.isArray(d.table) && d.table.find(function (r) { return r && r.mine; })) || {};
      var played = whole(mine.played) ? +mine.played : (whole(s.played) ? +s.played : 0);
      var left = me && whole(me.left) ? +me.left : (whole(s.remaining) ? +s.remaining : -1);
      var now = me && whole(me.points) ? +me.points : whole(mine.points) ? +mine.points : whole(s.points) ? +s.points : null;
      if (!played || played < 0 || left < 0 || now == null) return me && targets && targets.length ? null : blank('리그 경기 수와 승점이 집계되면 페이스를 표시합니다.');
      var fromStatus = whole(s.points) && now === +s.points && played === +s.played;
      var ppg = now / played, limit = now + 3*left;
      var published = fromStatus && left === +s.remaining && whole(s.pace) && +s.pace >= now && +s.pace <= limit;
      var projection = published ? +s.pace : Math.max(now, Math.min(limit, Math.round(ppg * (played + left))));
      var start = '<section class="gx7 gx7-pace">', stop = '</section>';
      if (!left) return start+'<div class="gx7-box gxp-finished"><b>리그 최종 승점　'+now+'점</b><span>FM 리그 기록 · '+played+'경기 · 경기당 '+fmt(ppg,2)+'점</span></div>'+stop;
      var series = [now], form = fromStatus && typeof s.form === 'string' ? s.form.slice(-Math.min(6,played)) : '';
      if (/^[WDL]+$/.test(form)) {
        for (var i=form.length-1;i>=0;i--) series.unshift(series[0] - (form[i]==='W'?3:form[i]==='D'?1:0));
        if (series[0]<0 || (series.length===played+1 && series[0]!==0)) series=[now];
      }
      function item(k, value, active) {
        return '<div><small>'+k+'</small><b'+(active?' class="gx7-acc"':'')+'>'+value+'점</b></div>';
      }
      var metrics = '<div class="gx7-kpis">'+item('현재 승점',now)+item('경기당 승점',fmt(ppg,2))+item('페이스 유지',projection,true)+item('남은 경기 전승',limit)+'</div>';
      var legend = '<div class="gxp-key">'+(series.length>1?'<span>실제 승점</span>':'')+'<span class="gxp-dash">현재 페이스</span><span class="gxp-max">전승 상한</span></div>';
      var goals = compact ? '' : targetList(me, targets, maxO, now, left, ppg);
      return start+'<div class="gxp-grid'+(goals?' gxp-pair':'')+'"><div class="gx7-box gxp-main">'+
        cap('POINTS PROJECTION','시즌 승점 전망',compact?'남은 '+left+'경기':legend)+metrics+
        (compact?'':pointsChart(now, projection, limit, played, left, series))+
        foot('FM 리그 기록 · '+played+' / '+(played+left)+'경기', compact?'현재 페이스 기준 · 순위 보장 없음':'음영은 가능한 승점 범위 · 순위 보장 없음')+
        '</div>'+goals+'</div>'+stop;
    };
  })();

  // GX 10 · Goalkeepers
  // Match career, season and player identity before reading statistics.

  // Card backs use the season and player ID stamped on the actual card.
  (function () {
    css += `
.yc-box .yc-back:has(.gx7-keeper){min-width:0;zoom:1}
.yc-box .yc-cb:has(.gx7-keeper){padding:0;border-radius:0;background:transparent}
.gx7-keeper .gx7-box{padding:0;overflow:hidden}
.gx7-keeper small{margin:0}
.gx7-keeper .gx7-cap{padding:8px 12px;min-height:0}
.gx7-keeper .gx7-kpis>div{min-width:0;padding:8px}
.gx7-keeper .gx7-kpis b{font-size:19px;white-space:nowrap}
.gx7-keeper .gx7-kpis b span{font-size:12px;font-weight:600;margin-left:2px}
.gx7-keeper .gk-h{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:4px;padding:8px 12px;font-weight:800}
.gx7-keeper .gk-h span{font-size:12px;font-weight:400;color:var(--gx-muted);border-left:1px solid var(--gx-ink);padding-left:6px}
.gx7-keeper .gk-row{display:grid;grid-template-columns:76px 70px minmax(48px,1fr) 50px 54px;align-items:center;gap:6px;text-align:right;padding:6px 10px;font-size:13px;line-height:1.4;font-weight:600;border-top:1px solid var(--gx-line)}
.gx7-keeper .gk-row>span:first-child,.gx7-keeper .gk-row>b:first-child{text-align:left}
.gx7-keeper .gk-row>*{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gx7-keeper .gk-row.gk-table{grid-template-columns:minmax(76px,1fr) 32px 52px 36px 54px 40px}
.gx7-keeper .gk-row.gk-self{background:color-mix(in srgb,var(--gx-acc) 8%,transparent);box-shadow:inset 2px 0 var(--gx-acc)}
.gx7-keeper .gk-row.gk-label{font-weight:400;padding-block:4px;background:var(--gx-soft)}
.gx7-keeper .gk-label,.gx7-keeper .gk-dim{font-size:12px;color:var(--gx-muted)}
.gx7-keeper .gk-track,.gx7-keeper .gk-bar{margin-left:8px}
.gx7-keeper .gk-track{display:flex;justify-content:space-between}
.gx7-keeper .gk-row .gk-bar{position:relative;overflow:visible;height:6px;background:color-mix(in srgb,var(--gx-muted) 23%,transparent)}
.gx7-keeper .gk-bar i{display:block;height:100%;background:var(--gx-acc)}
.gx7-keeper .gk-bar u{position:absolute;top:-4px;bottom:-4px;width:1px;background:var(--gx-ink)}
.gx7-keeper .gx7-foot{padding:7px 10px}
@container (max-width:385px){
 .gx7-keeper .gk-row{grid-template-columns:72px minmax(48px,1fr) 45px 50px;padding-inline:6px;gap:4px}
 .gx7-keeper .gk-sub{display:none}
 .gx7-keeper .gk-row.gk-table{grid-template-columns:minmax(50px,1fr) 28px 44px 30px 44px 36px}
 .gx7-keeper .gx7-kpis b{font-size:16px}
 .gx7-keeper .gx7-kpis>div{padding:6px 3px}
}
`;
    function qty(n, max) {
      return valid(n) && typeof n !== 'boolean' && +n >= 0 && (max == null || +n <= max) ? +n : null;
    }
    function pretty(n, precision, unit) {
      if (n == null) return '–';
      return fmt(n, precision || 0).replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '') + (unit || '');
    }
    function pc(n) { return pretty(n, 2, '%'); }
    function goalie(p) { return p && (p.keeper || /\bGK\b/.test(String(p.pos || ''))); }
    function key(p) { return p && +p.id > 0 ? String(p.id) : ''; }
    function oneById(rows) {
      var m = Object.create(null);
      rows.forEach(function (p) { var k = key(p); if (k) m[k] = k in m ? null : p; });
      return m;
    }
    function line(items, cls) {
      return '<div class="gk-row ' + (cls || '') + '">' + items.map(function (v) { return '<span>' + v + '</span>'; }).join('') + '</div>';
    }
    function kpi(name, value, unit, plain) {
      return '<div><small>' + name + '</small><b' + (plain ? '' : ' class="gx7-acc"') + '>' + value +
        (unit && value !== '–' ? '<span>' + unit + '</span>' : '') + '</b></div>';
    }
    api.keeper = function (d, c) {
      if (!d || !c || !c.sea || !c.club || c.sea !== d.season || c.club !== d.club || c.t === 'bye' || !key(c)) return '';
      var team = Array.isArray(d.squad) ? d.squad : [], ids = oneById(team);
      var me = ids[key(c)];
      if (!goalie(me) || !(me.apps > 0)) return '';
      var stats = oneById(d.stats && Array.isArray(d.stats.players) ? d.stats.players : []);
      var rows = [];
      team.forEach(function (p) {
        if (!goalie(p) || !(p.apps > 0) || ids[key(p)] !== p) return;
        var rec = stats[key(p)], s = rec && rec.s;
        if (!s) return;
        var sv = qty(s.sv), svp = qty(s.svp, 100), cs = qty(s.cs, p.apps);
        if (sv == null && svp == null && cs == null) return;
        var pa = qty(s.pa), ok = qty(s.pcmp, pa);
        rows.push({ p: p, sv: sv, svp: svp, cs: cs, min: qty(p.minutes),
          clean: cs == null ? null : 100 * cs / p.apps,
          pass: pa === 0 ? null : qty(s.pcp, 100),
          passes: pa > 0 && ok != null ? fmt(ok) + ' / ' + fmt(pa) : '–' });
      });
      var own = rows.filter(function (r) { return r.p === me; })[0];
      if (!own) return blank('이 시즌의 골키퍼 기록이 없습니다.');
      rows.sort(function (a, b) { return a === b ? 0 : a === own ? -1 : b === own ? 1 : b.p.apps - a.p.apps; });
      function comparison(label, key, sub) {
        var x = own[key], nums = rows.filter(function (r) { return r[key] != null; });
        var mean = nums.length < 2 ? null : nums.reduce(function (n, r) { return n + r[key]; }, 0) / nums.length;
        var bar = '<span class="gk-bar" aria-hidden="true">' + (x != null ? '<i style="width:' + x + '%"></i>' : '') +
          (mean != null ? '<u style="left:' + mean + '%"></u>' : '') + '</span>';
        return '<div class="gk-row"><span>' + label + '</span><span class="gk-dim gk-sub">' + sub + '</span>' + bar +
          '<b>' + pc(x) + '</b><span class="gk-dim" title="유효 표본 ' + nums.length + '명">' + pc(mean) + '</span></div>';
      }
      var avg = rows.length > 1 ? '지표별 단순 평균 · 2명 이상' : '비교 선수 없음';
      var rating = qty(me.rating, 10);
      var body = cap('GOALKEEPER', '골키퍼 기록', esc(c.sea) + ' · ' + fmt(+me.apps) + '경기') +
        '<div class="gx7-kpis">' + kpi('선방', pretty(own.sv), '회') + kpi('선방률', pc(own.svp)) +
        kpi('무실점', pretty(own.cs), '경기') + kpi('평균 평점', rating > 0 ? fmt(rating, 2) : '–', '', true) + '</div>' +
        '<div class="gk-h">선방과 배급<span>' + avg + '</span></div>' +
        '<div class="gk-row gk-label"><span>지표</span><span class="gk-sub">세부 기록</span><span class="gk-track"><span>0</span><span>50</span><span>100%</span></span><span>본인</span><span>평균</span></div>' +
        comparison('선방률', 'svp', 'FM 기록') + comparison('패스 성공률', 'pass', own.passes) +
        comparison('무실점 비율', 'clean', own.cs == null ? '–' : fmt(own.cs) + ' / ' + fmt(+me.apps)) +
        line(['비교 대상', '출전', '분', '선방', '선방률', '무실점'], 'gk-label gk-table') +
        rows.map(function (r) { return line(['<span title="' + esc(r.p.name || '') + '">' + esc(r.p.name || '–') + '</span>',
          fmt(+r.p.apps), pretty(r.min), pretty(r.sv), pc(r.svp), pretty(r.cs)], 'gk-table' + (r === own ? ' gk-self' : '')); }).join('') +
        foot('FM 선수 기록 · 전체 대회 · GK ' + rows.length + '명', own.min > 0 && own.sv != null ? '90분당 선방 ' + fmt(90 * own.sv / own.min, 2) + '회' : '');
      return '<section class="gx7 gx7-keeper"><div class="gx7-box">' + body + '</div></section>';
    };
  })();

  // 0206 · Arrival year of the current squad. Never infer a date from a player's career length.
  (function () {
    css += `
.gx7-era{margin:12px 0}
.gx7-era .ge-row{display:grid;grid-template-columns:100px 52px minmax(0,1.3fr) 96px 72px 52px 52px minmax(0,1fr);gap:16px;align-items:center;text-align:right;min-height:44px;padding:4px 16px;font-size:14px}
.gx7-era .ge-row>:first-child,.gx7-era .ge-row>:last-child{text-align:left}
.gx7-era .ge-row>:last-child{font-size:12px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--gx-muted)}
.gx7-era .ge-head{min-height:32px;background:var(--gx-soft);font-size:12px;color:var(--gx-muted)}
.gx7-era .ge-scale{display:flex;justify-content:space-between}
.gx7-era .ge-track{height:10px;position:relative;background:color-mix(in srgb,var(--gx-muted) 18%,transparent)}
.gx7-era .ge-track i{display:block;height:100%;background:var(--gx-muted)}
.gx7-era .ge-track:after{content:"";position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 calc(25% - 1px),var(--gx-panel) calc(25% - 1px) 25%)}
.gx7-era .ge-top .ge-track i{background:var(--gx-acc)}
.gx7-era .ge-top .ge-time,.gx7-era .ge-top .ge-total{color:var(--gx-acc)}
.gx7-era .ge-row b{font-weight:600}
.gx7-era .ge-row .ge-time{font-weight:800}
.gx7-era details{padding:0;margin:0;border-top:1px solid var(--gx-line)}
.gx7-era summary{cursor:pointer;list-style:none}
.gx7-era summary::-webkit-details-marker{display:none}
.gx7-era summary:hover,.gx7-era details[open] summary{background:color-mix(in srgb,var(--gx-acc) 6%,var(--gx-panel))}
.gx7-era summary>:first-child:before{content:"▸";display:inline-block;width:20px;color:var(--gx-acc);font-size:12px}
.gx7-era details[open] summary>:first-child:before{content:"▾"}
.gx7-era .ge-list{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,270px),1fr));gap:8px 28px;padding:8px 16px 12px 36px;color:var(--gx-muted)}
.gx7-era .ge-list span{display:flex;align-items:baseline;justify-content:space-between;gap:12px;border-bottom:1px solid var(--gx-line);padding:6px 0;font-size:12px}
.gx7-era .ge-list b{color:var(--gx-ink);font-size:14px;font-weight:600}
.gx7-era .ge-list em{white-space:nowrap;font-style:normal}
@container(max-width:900px){.gx7-era .ge-row{grid-template-columns:94px 44px minmax(0,1fr) 90px 68px 44px 44px;gap:10px}.gx7-era .ge-row>:last-child{display:none}}
@container(max-width:640px){.gx7-era .ge-row{grid-template-columns:76px 1fr 1.8fr 1.2fr .7fr .8fr;gap:6px;padding:8px 10px;font-size:12px}.gx7-era .ge-row>:nth-child(3){grid-area:2/1/3/-1;margin:2px 0}.gx7-era summary>:first-child:before{width:14px}.gx7-era .ge-list{padding:8px 12px 12px}}
`;
    function yearOf(p, day) {
      var raw = p.joined;
      if (typeof raw !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(raw) || (day && raw > day)) return '';
      var date = new Date(raw + 'T00:00:00Z');
      return !isNaN(date.getTime()) && date.toISOString().slice(0, 10) === raw ? raw.slice(0, 4) : '';
    }
    function number(n) { return valid(n) && Number.isSafeInteger(+n) && +n >= 0; }
    function quantity(n, unit) { return number(n) ? fmt(n) + unit : '–'; }
    function total(group, k) {
      return group.every(function (p) { return number(p[k]); }) ?
        group.reduce(function (sum, p) { return sum + (+p[k]); }, 0) : null;
    }
    api.arrivals = function (d) {
      var missing = '선수단에 입단일과 출전 시간 기록이 쌓이면 표시합니다.';
      if (!d || !Array.isArray(d.squad)) return blank(missing);
      var buckets = new Map(), seen = new Set(), players = [], partial = 0;
      d.squad.forEach(function (p) {
        if (!p || !p.name) return;
        var id = p.id == null ? '' : String(p.id);
        if (id && id !== '0') {
          if (seen.has(id)) return;
          seen.add(id);
        }
        if (!number(p.minutes)) { partial++; return; }
        var y = yearOf(p, d.gameDate);
        if (!buckets.has(y)) buckets.set(y, []);
        buckets.get(y).push(p);
        players.push(p);
      });
      var minutes = total(players, 'minutes'), years = Array.from(buckets.keys()).sort().reverse();
      if (!minutes || !years[0]) return blank(missing);
      var rows = years.map(function (y) {
        var group = buckets.get(y).sort(function (a, b) { return b.minutes - a.minutes || a.name.localeCompare(b.name); });
        return { y:y, group:group, time:total(group, 'minutes') };
      });
      var max = Math.max.apply(null, rows.filter(function (r) { return r.y; }).map(function (r) { return r.time; }));
      var body = rows.map(function (r) {
        var group = r.group, ratio = r.time * 100 / minutes, top = r.y && r.time && r.time === max;
        var lead = group.slice(0, 2).map(function (p) { return p.name; }).join(' · ') + (group.length > 2 ? ' 외 ' + (group.length-2) + '명' : '');
        return '<details' + (top ? ' class="ge-top"' : '') + '><summary class="ge-row"><b>' + (r.y ? r.y + '년' : '미상') +
          '</b><span>' + group.length + '명</span><span class="ge-track" aria-hidden="true"><i style="width:' + ratio +
          '%"></i></span><b class="ge-time">' + fmt(r.time) + '분</b><b class="ge-total">' + fmt(ratio, 1) +
          '%</b><span>' + quantity(total(group, 'goals'), '') + '</span><span>' + quantity(total(group, 'assists'), '') +
          '</span><span title="' + esc(lead) + '">' + esc(lead) + '</span></summary><div class="ge-list">' +
          group.map(function (p) {
            return '<span><b>' + esc(p.name) + '</b><em>' + quantity(p.minutes, '분') + '　' + quantity(p.goals, '골') +
              '　' + quantity(p.assists, '도움') + '</em></span>';
          }).join('') + '</div></details>';
      }).join('');
      return '<section class="gx7 gx7-era"><div class="gx7-box">' +
        cap('Arrival year', '입단 연도별 시즌 기록', esc(d.season || '') + '　·　' + players.length + '명　·　' + fmt(minutes) + '분') +
        '<div class="ge-row ge-head"><span>입단 연도</span><span>인원</span><span class="ge-scale"><span>0</span><span>50%</span><span>100%</span></span>' +
        '<span>출전 시간</span><span>비중</span><span>골</span><span>도움</span><span>출전 시간순</span></div>' + body +
        foot('FM 선수단 · 현 명단 · 전체 대회' + (partial ? ' · 시간 미상 ' + partial + '명 제외' : ''), '연도를 열어 선수별 기록 확인 · 입단일의 달력 연도 기준') +
        '</div></section>';
    };
  })();

  var sheet = document.createElement('style');
  sheet.id = 'gx7-view-style';
  sheet.textContent = css;
  document.head.appendChild(sheet);
  Y.mods.gx7 = api;
})(window.YG);
