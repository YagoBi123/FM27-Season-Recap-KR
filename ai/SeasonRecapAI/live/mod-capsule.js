/* capsule-v1 · 시즌 예언 타임캡슐. Only the existing season data, no games sent to FM. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || Y.mods.capsule) return;
  var esc = Y.esc, isFr = Y.isFriendlyComp, names = Y.cleanName;
  var fields = ['rank', 'scorer', 'goals', 'cup', 'note'];
  var labels = ['최종 순위', '리그 득점왕', '리그 팀 득점', '컵 최고 성적', '자유 한 줄'];
  var ranges = ['39골 이하', '40–49골', '50–59골', '60–69골', '70–79골', '80–89골', '90–99골', '100골 이상'];
  var cups = ['16강 이전', '16강', '8강', '4강', '준우승', '우승'];
  var marks = { hit: '적중', near: '근접', miss: '빗나감', wait: '기록 대기', manual: '직접 판정' };
  var draft = null, published = '';

  function key(d) { return Y.careerKey(d, 'capsule'); }
  function tag(d) { return JSON.stringify([key(d), d.club, d.season]); }
  function count(p) { return fields.filter(function (k) { return p[k] != null && p[k] !== ''; }).length; }
  function read(d) {
    var s = Y.capsuleKept(d);
    return s && count(s.picks) >= 3 ? s : null;
  }
  function day(date) { return String(date || '').slice(0, 10); }
  function stamp(date) {
    var m = /^(\d{4})-(\d\d)-(\d\d)/.exec(date);
    return '🔒 ' + (m ? (+m[2]) + '/' + (+m[3]) + ' ' : '') + '잠금';
  }
  function firstOfficial(d) {
    // Includes cups before MD1.
    var first = '', now = day(d.gameDate), seen = false;
    (Y.seasonGames(d) || []).forEach(function (g) {
      if (!g || !/^[WDL]$/.test(g.res || '') || isFr(g.comp) || g.friendly) return;
      var t = day(g.date); if (t && now && t > now) return;
      seen = true;
      if (t && (!first || t < first)) first = t;
    });
    var rounds = (d.chart && d.chart.rounds || []);
    rounds.some(function (r) {
      if (!r || !/^[WDL]$/.test(r.res || '')) return false;
      var t = day(r.date || r.d); seen = true;
      if (t && (!first || t < first)) first = t;
      return true;
    });
    return first || (seen || d.status && d.status.played > 0 || d.seasonComplete ? now || 'locked' : '');
  }

  function grade(delta) { return delta === 0 ? 'hit' : Math.abs(delta) === 1 ? 'near' : 'miss'; }
  function cupBest(d) {
    var best = -1;
    (d.cups || []).concat(d.cupRuns || []).forEach(function (c) {
      if (!c || c.league || isFr(c.name) || /play-?off|플레이오프/i.test(c.name || '')) return;
      var t = String(c.outStage || c.outcome || '').trim();
      var stage = c.winner || c.status === 'winner' || /^(우승|winner|champion)s?$/i.test(t) ? 5
        : /준우승|runner.?up/i.test(t) ? 4 : /준준결승|8강|quarter.?final/i.test(t) ? 2
        : /준결승|4강|semi.?final/i.test(t) ? 3 : /결승|\bfinal\b/i.test(t) ? 4
        : /16강|round of 16|last 16/i.test(t) ? 1
        : /(?:32|64|128)강|조별|예선|라운드|회전|group|qualif|round/i.test(t) ? 0 : -1;
      best = Math.max(best, stage);
    });
    return best;
  }
  function boot(d, choice) {
    // League leaderboard, never the squad's all-competitions goal count. Include tied leaders.
    var b = (d.stats && d.stats.league || []).filter(function (x) {
      return x && (x.type === 'goals' || /득점|골|goal/i.test(x.title || '') && !/평균|기대|90|당|xG|%|도움|실점|자책|방어|키퍼|경기당|against|conceded|keeper|팀|team/i.test(x.title));   // rank-team-v1
    })[0], rows = b && b.rows, top = rows && rows[0];
    if (!top || !top.name) return null;
    var leaders = rows.filter(function (r) { return r === top || r && r.name && r.value != null && +r.value === +top.value; });
    var winner = leaders.filter(function (r) { return r.id != null && choice.id != null ? String(r.id) === String(choice.id) : names(r.name) === names(choice.name); })[0];
    return { mark: winner ? 'hit' : 'miss', actual: (winner || top).name + (leaders.length > 1 ? ' 외 ' + (leaders.length - 1) + '명' : '') };
  }
  function assess(d, k, value) {
    var st = d.status || {};
    if (k === 'rank' && st.position > 0) return { mark: grade(st.position - value), actual: st.position + '위' };
    if (k === 'goals' && st.goalsFor != null && st.goalsFor >= 0) {
      var i = Math.max(0, Math.min(7, Math.floor(st.goalsFor / 10) - 3));
      return { mark: grade(i - value), actual: st.goalsFor + '골' };
    }
    if (k === 'scorer') return boot(d, value);
    if (k === 'cup') {
      var best = cupBest(d);
      if (best >= 0) return { mark: +value === best ? 'hit' : 'miss', actual: cups[best] };
    }
    if (k === 'note') return { mark: 'manual' };
    return null;
  }
  function finish(d, s, manual) {
    var r = s.result || { rows: {}, total: count(s.picks), hit: 0 }, changed = !s.result;
    fields.forEach(function (k) {
      if (s.picks[k] == null || s.picks[k] === '') return;
      var old = r.rows[k];
      if (old && old.mark === 'manual' && /^(hit|near|miss)$/.test(manual)) {
        r.rows[k] = { mark: manual, actual: '직접 판정' }; changed = true;
      } else if (!old || old.mark === 'wait') {
        var x = assess(d, k, s.picks[k]);
        if (x) { r.rows[k] = x; changed = true; }
        else if (!old) r.rows[k] = { mark: 'wait' };
      }
    });
    if (changed) {
      r.hit = Object.keys(r.rows).filter(function (k) { return r.rows[k].mark === 'hit'; }).length;
      r.pending = Object.keys(r.rows).filter(function (k) { return /^(manual|wait)$/.test(r.rows[k].mark); }).length;
      s.result = r;
    }
    return changed;
  }
  function summary(r) {
    return '시즌 전 내 예상: ' + r.total + '개 중 ' + r.hit + '개 적중' + (r.pending ? ' · ' + r.pending + '개 판정 대기' : '');
  }
  function line(d) {
    var s = d && d.seasonComplete && read(d);
    return s && s.result ? summary(s.result) : '';
  }
  // Patch late results into an existing recap.
  function fillRecap(d, text) {
    var id = d.club + '|' + d.season;
    ['reviews', 'rvsnaps'].forEach(function (name) {
      var k = Y.careerKey(d, name), all = Y.loadJson(k, []);
      if (!Array.isArray(all)) return;
      var a = all.filter(function (x) { return x && x.id === id; })[0];
      if (!a) return;
      if (name === 'rvsnaps') {
        if (!a.d || a.d._capsuleLine === text) return;
        a.d._capsuleLine = text;
      } else {
        var start = '<div class="srv">', row = '<p class="sr-foot cap-archive">' + esc(text) + '</p>';
        if (typeof a.html !== 'string' || a.html.indexOf(start) !== 0 || a.html.indexOf(row) >= 0) return;
        a.html = start + row + a.html.slice(start.length).replace(/^<p class="sr-foot cap-archive">[^<]*<\/p>/, '');
      }
      Y.saveJson(k, all);
    });
  }
  function sync(d, manual) {
    if (!d || d.archive || !d.season || !d.club || Y.capsuleHeld()) return null;
    var s = read(d); if (!s) return null;
    var changed = false;
    if (!s.lockedAt) {
      var first = firstOfficial(d);
      if (first) { s.lockedAt = first; draft = null; changed = true; }
    }
    if (s.lockedAt && d.seasonComplete && (!s.result || s.result.pending)) changed = finish(d, s, manual) || changed;
    if (changed && !Y.saveJson(key(d), s)) return null;
    if (s.result && d.seasonComplete && (changed || published !== tag(d))) {
      published = tag(d);
      fillRecap(d, summary(s.result));

      Y.loadMod('prs', function () {
        var fresh = Y.state.data;
        if (Y.mods.prs && fresh && tag(fresh) === tag(d) && fresh.seasonComplete) Y.mods.prs.book(fresh);
      });
      if (s.result.hit >= 3) Y.capsuleBadge(d, s.result.hit);
    }
    if (changed) redraw(d);
    return s;
  }
  function title(d, badge, detail) {
    return '<div class="cap-head"><strong>내 예상</strong><small>' + esc(d.season) + ' · 시즌 타임캡슐</small>'
      + (badge ? '<b>' + esc(badge) + '</b>' : '') + '<span>' + esc(detail || '') + '</span></div>';
  }
  function select(label, id, values, selected) {
    return '<label>' + label + '<select data-cpick="' + id + '"><option value="">선택 안 함</option>'
      + values.map(function (v, i) { return '<option value="' + i + '"' + (String(i) === String(selected) ? ' selected' : '') + '>' + esc(v) + '</option>'; }).join('') + '</select></label>';
  }
  function squad(d) { return (d.squad || []).filter(function (x) { return x && x.name; }); }
  function playerKey(p) { return p && (p.id != null ? 'i' + p.id : 'n' + p.name); }
  function form(d, s, mode) {
    var p = draft && draft.key === tag(d) ? draft.p : s ? s.picks : {};
    var players = squad(d), ranks = [], size = Math.min(100, Math.max(1, +(d.status || {}).size || (d.table || []).length || 24));
    for (var i = 1; i <= size; i++) ranks.push(i + '위');
    if (p.scorer && !players.some(function (x) { return playerKey(x) === playerKey(p.scorer); })) players.push(p.scorer);
    var keys = players.map(playerKey);
    var head = title(d, s && !draft ? '저장됨' : '', '3~5개 선택 · 첫 공식 경기 결과가 나오면 잠겨요');
    var sel = [select(labels[0], 'rank', ranks, p.rank - 1), select(labels[1], 'scorer', players.map(function (x) { return x.name; }), keys.indexOf(playerKey(p.scorer))),
      select(labels[2], 'goals', ranges, p.goals), select(labels[3], 'cup', cups, p.cup)];
    var draw = mode === 'preview' && Y.mods.prsshow;   // prs-show-v1: same fields, picked on pictures
    if (draw) return draw.tiles(d, head, sel, { rank: p.rank ? p.rank - 1 : '', scorer: keys.indexOf(playerKey(p.scorer)), goals: p.goals, cup: p.cup, note: p.note || '', n: count(p) }, { ranks: ranks, players: players, goals: ranges, cups: cups });
    return head + '<div class="cap-grid">' + sel.join('')
      + '<label>자유 한 줄<input type="text" data-cpick="note" maxlength="30" placeholder="결산 때 직접 판정 · 30자" value="' + esc(p.note || '') + '"></label>'
      + '<button type="button" data-csave>예상 저장</button></div><span class="cap-msg" role="status"></span>';
  }
  function predicted(k, v) {
    return k === 'rank' ? v + '위' : k === 'goals' ? ranges[v] : k === 'cup' ? cups[v] : k === 'scorer' ? v.name : v;
  }
  function sealed(d, s) {
    var r = d.seasonComplete ? s.result : null;
    var h = title(d, stamp(s.lockedAt), r ? summary(r) : '시즌이 끝나면 결과를 공개해요');
    h += '<div class="cap-grid cap-show">' + fields.map(function (k, i) {
      var v = s.picks[k], row = r && r.rows[k]; if (v == null || v === '') return '';
      var what = predicted(k, v), html = '<small>' + labels[i] + '</small><strong title="' + esc(what) + '">' + esc(what) + '</strong>';
      if (row) {
        if (row.mark === 'manual') html += '<div class="cap-judge" aria-label="자유 한 줄 직접 판정">' + ['hit', 'near', 'miss'].map(function (m) {
          return '<button type="button" data-cjudge="' + m + '" title="한 번만 판정할 수 있어요">' + marks[m] + '</button>';
        }).join('') + '</div>';
        else html += '<div class="cap-verdict"><b data-grade="' + esc(row.mark) + '">' + esc(marks[row.mark]) + '</b><span title="' + esc(row.actual || '') + '">' + esc(row.actual || '') + '</span></div>';
      }
      return '<div>' + html + '</div>';
    }).join('') + '</div>';
    if (r && r.hit >= 3) h += '<div class="cap-win">시즌 예언가 · 세 가지 이상 적중으로 업적 달성</div>';
    return h;
  }
  function render(d, mode) {
    if (!d || !d.season || !d.club || d.archive) return '';
    var s = read(d), sealedNow = s && s.lockedAt;
    if (!sealedNow && (mode === 'recap' || mode === 'summary' || Y.capsuleHeld() || firstOfficial(d))) return '';
    if (mode === 'summary') return s && s.result && d.seasonComplete ? '<p class="cap-line" data-line-tag="' + esc(tag(d)) + '">' + esc(summary(s.result)) + '</p>' : '';
    const attrs=' data-cap-tag="'+esc(tag(d))+'" data-cap-mode="'+esc(mode)+'">';
    if (mode==='home') return '<button type="button" class="linkbtn" data-go="predict"'+attrs+
      (s?'내 예상 '+(sealedNow?'잠금':'저장됨')+' → 시즌 전망':'예상 아직 안 함 → 하러 가기')+'</button>';
    return '<section class="cap-box"'+attrs
      + (sealedNow ? sealed(d, s) : form(d, s, mode)) + '</section>';
  }
  function redraw(d) {
    [].forEach.call(document.querySelectorAll('[data-cap-tag]'), function (el) {
      if (el.dataset.capTag === tag(d)) el.outerHTML = render(d, el.dataset.capMode);
    });
    [].forEach.call(document.querySelectorAll('#view-review .cap-line'), function (el) {
      if (el.dataset.lineTag === tag(d)) el.outerHTML = render(d, 'summary');
    });
  }
  function values(el, d) {
    var p = { club: d.club }, players = squad(d), saved = read(d);
    [].forEach.call(el.querySelectorAll('[data-cpick]'), function (a) {
      var k = a.dataset.cpick, v = a.value.trim(); if (!v) return;
      if (k === 'note') p.note = Array.from(v).slice(0, 30).join('');
      else if (k === 'scorer') {
        var x = players[+v] || saved && saved.picks.scorer;
        if (x && x.name === a.selectedOptions[0].textContent) p.scorer = { id: x.id, name: x.name };
      } else p[k] = +v + (k === 'rank' ? 1 : 0);
    });
    return p;
  }
  document.addEventListener('input', function (e) {
    if (!e.target.matches('[data-cpick]')) return;
    var el = e.target.closest('.cap-box'), d = Y.state.data; if (!el || !d || el.dataset.capTag !== tag(d)) return;
    draft = { key: tag(d), p: values(el, d) };
    el.querySelector('.cap-msg').textContent = '';
    var b = el.querySelector('.cap-head b'); if (b) b.textContent = '수정 중';
  });
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-csave],[data-cjudge]'); if (!btn) return;
    var el = btn.closest('.cap-box'), d = Y.state.data;
    if (!el || !d || el.dataset.capTag !== tag(d) || Y.capsuleHeld() || d.archive) return;
    if (btn.hasAttribute('data-cjudge')) {
      if (d.seasonComplete) sync(d, btn.dataset.cjudge);
      return;
    }
    var s = read(d);
    if (s && s.lockedAt || firstOfficial(d)) { sync(d); redraw(d); return; }
    var p = values(el, d), status = el.querySelector('.cap-msg');
    if (count(p) < 3) { status.textContent = '예상을 3개 이상 골라 주세요.'; return; }
    if (!Y.saveJson(key(d), { y: d.season, picks: p, lockedAt: null, result: null })) { status.textContent = '저장 공간을 확인해 주세요.'; return; }
    draft = null; redraw(d);
  });
  var style = document.createElement('style');
  style.textContent = [
    '.cap-box,.cap-line{box-sizing:border-box;min-width:0;max-width:100%;padding:13px 16px;margin:10px 0 14px;border:1px solid #314566;border-left:4px solid #7ee7ed;border-radius:10px;background:linear-gradient(108deg,#112944,#101b32 67%);color:#f5f9ff;font-size:14px;line-height:1.4;font-variant-numeric:tabular-nums}',
    '.cap-box .cap-head{display:flex;align-items:center;flex-wrap:wrap;gap:5px 12px;margin-bottom:11px}',
    '.cap-head strong{font-size:18px;color:#fff}.cap-head b,.cap-win{font-size:13px;color:#93ecdf}.cap-head span{margin-left:auto;font-size:13px;color:#dbeaff}',
    '.cap-box small,.cap-box label{display:block;min-width:0;font-size:12.5px;font-weight:600;color:#bdcdea}',
    '.cap-box .cap-grid{display:grid;grid-template-columns:minmax(92px,.72fr) minmax(128px,1.24fr) minmax(105px,.92fr) minmax(110px,.95fr) minmax(170px,1.55fr) auto;align-items:end;gap:10px}',
    '.cap-box input,.cap-box select,.cap-box button{box-sizing:border-box;width:100%;min-width:0;height:34px;line-height:1.3;margin:4px 0 0;padding:5px 8px;font-family:inherit;font-size:13px;font-weight:600;background:#0a1930;border:1px solid #496388;border-radius:6px;color:#fff;text-overflow:ellipsis;color-scheme:dark}',
    '.cap-box input::placeholder{color:#adc4e1}.cap-box button{cursor:pointer;border:0;background:#84e9eb;color:#06203a;font-weight:800;padding:5px 13px;white-space:nowrap}.cap-box button:hover{background:#b1f6fa}',
    '.cap-box :is(button,select,input):focus-visible{outline:2px solid #ffce6a;outline-offset:1px}.cap-msg:not(:empty),.cap-win{display:block;padding-top:9px}.cap-msg{color:#ffce6a;font-size:13px}',
    '.cap-box .cap-show{grid-template-columns:repeat(auto-fit,minmax(145px,1fr));align-items:start;gap:12px}.cap-show>div{min-width:0;padding-left:12px;border-left:1px solid #36506f}.cap-show>div:first-child{padding-left:0;border:none}',
    '.cap-show strong{display:block;font-size:16px;font-weight:800;overflow-wrap:anywhere;color:#fff;margin-top:4px}.cap-verdict,.cap-judge{display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin-top:6px}',
    '.cap-verdict b{border-radius:4px;white-space:nowrap;padding:3px 7px;background:#304665;color:#ecf3ff;font-size:12px}.cap-verdict span{color:#d5e3fc;font-size:13px;overflow-wrap:anywhere}',
    '.cap-verdict b[data-grade=hit]{color:#89f5d9;background:#103f40}.cap-verdict b[data-grade=near]{color:#ffdc93;background:#503b20}.cap-verdict b[data-grade=miss]{color:#ffc4c8;background:#502a3c}',
    '.cap-judge button{padding:3px 6px;height:25px;width:auto;margin:0;font-size:12px}.cap-judge button:not(:hover){background:#284463;color:#f6fcff}',
    '@media(max-width:1160px){.cap-box .cap-grid:not(.cap-show){grid-template-columns:repeat(3,minmax(0,1fr))}}',
    '@media(max-width:760px){.cap-box .cap-grid:not(.cap-show){grid-template-columns:repeat(2,minmax(0,1fr))}.cap-box .cap-head span{margin-left:0}}'
  ].join('');
  document.head.appendChild(style);
  Y.mods.capsule = { tick: sync, render: render, line: line };
})();
