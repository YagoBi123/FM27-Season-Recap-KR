/* 야고비 6 — world-v1 🌍 전체 선수 훑기 (영입 AI, jacob 12-09 "스카우팅은 전체선수들 검색하는건가" → "오늘 밤까지 넣어").
   One strip on the scouting room (추천 순위 · 후보 풀). On the manager's press, the DLL walks the leagues FM has loaded
   (our league, our country's leagues, then - if asked - the top leagues of our continent), a few teams at a time, and keeps
   at most 1,000 candidates (/api/scout/world). Only values every FM screen shows anybody (age, position, club, season numbers,
   contract end, FM's value range, and the attributes FM itself shows - masking off; world-attr-v1); never hidden values;
   never during a match; read only towards FM.
   The DLL's freeze guard makes the chunks smaller when FM stutters and stops the walk when it keeps stuttering.
   The kept candidates join the scouting pool as the 🌍 source (app.js scModel), so 오늘의 답 · 추천 순위 · 비서 추천 ·
   다음 시즌 준비판 '추천 보기' all use them. They are kept per career (careerKey 'scworld', compact rows) so a restart of
   FM or 야고비 does not lose them. This module is loaded only when the scouting room is open. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var esc = Y.esc, S = Y.state;
  var W = { j: null, poll: null, got: 0, getAt: 0, plAt: 0, plKept: -1, err: 0, askAt: 0 };

  // world-cid-v1 (Fable #3): every call names our career; the DLL drops a walk of another save, and an answer for another
  // career is never saved or shown here.
  let generation=0;
  function leaveScout() {
    ++generation; W.pending=null;
    stopPoll();
    Object.assign(W,{j:null,got:0,getAt:0,plAt:0,plKept:-1,err:0,askAt:0});
  }
  // Ignore late replies, including older servers without a career field.
  function request(q,post,done) {
    const owner=generation;
    return api(q,post).then(j=>{if(owner===generation)return done(j);});
  }
  function api(q, post) {
    var c = ''; try { c = S.data ? key(S.data) : ''; } catch (e) { }
    if (c && !/(^|&)c=/.test(q || '')) q = (q ? q + '&' : '') + 'c=' + encodeURIComponent(c);
    return fetch('/api/scout/world' + (q ? '?' + q : ''), post ? { method: 'POST', body: '{}', headers: { 'Content-Type': 'application/json' } } : { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { return mine(j); }).catch(function () { return null; });
  }
  function mine(j) { try { if (j && j.c && S.data && j.c !== key(S.data)) return null; } catch (e) { } return j; }
  function running(j) { return !!j && (j.state === 'list' || j.state === 'scan' || j.state === 'pause'); }
  function key(d) { return Y.careerKey(d, 'scworld'); }
  function scope() { try { return localStorage.getItem('yagobi.world.scope') === 'cont' ? 'cont' : 'nation'; } catch (e) { return 'nation'; } }
  function live(d) { return !!(d && d.liveMatch && d.liveMatch.match && d.liveMatch.match.live && !d.liveMatch.match.done); }

  // X4 · v2 preserves missing apps/minutes as null, unlike legacy zeros. Optional r[23] holds club league games.
  // compact rows for the career store: [id, name, age, pos, club, clubId, nation, apps, starts, goals, assists, rating, minutes,
  // contract, valueMin, valueMax, inj, lvl, lg, wage]
  function pack(p) { return [p.id || null, p.name, p.age || 0, p.pos || '', p.club || '', p.clubId || null, p.nation || '', p.apps == null ? null : p.apps, p.starts == null ? null : p.starts, p.goals || 0, p.assists || 0, p.rating || 0, p.minutes == null ? null : p.minutes, p.contract || null, p.valueMin || null, p.valueMax || null, p.inj ? 1 : 0, p.lvl == null ? null : p.lvl, p.lg || '', p.wage == null ? null : p.wage]; }
  // world-attr-v1: a man whose attributes FM shows (masking off) keeps them, one letter each (1–20 → A–T) in the order of 'ak'
  var SK = ['sv', 'svp', 'xgp', 'hda', 'hdc', 'tka', 'tkc', 'int', 'prog', 'kp', 'pwon'];
  function packA(p, ak) { if (!p.attrs) return null; var s = '', n = 0; ak.forEach(function (k) { var v = p.attrs[k]; if (v >= 1 && v <= 20) { s += String.fromCharCode(64 + Math.round(v)); n++; } else s += '_'; }); if (n < 8) return null;
    // attr-range-v1: ranges FM shows (masking on) ride after '|', two letters per attribute (low, high), '__' when exact
    if (p.arng && Object.keys(p.arng).length) s += '|' + ak.map(function (k) { var r = p.arng[k]; return r && r[0] >= 1 && r[1] <= 20 && r[0] < r[1] ? String.fromCharCode(64 + r[0]) + String.fromCharCode(64 + r[1]) : '__'; }).join('');
    return s; }
  // bosman-v1: which country each league is in (a man at a club abroad may talk to us months earlier). The listing leads with our own league, which has no country of its own there.
  function lgNat(j) { var o = {}, n = 0; (j.list || []).forEach(function (c) { if (c && c[0] && c[1]) { o[c[0]] = c[1]; n++; } }); return n ? o : undefined; }
  function finished(j,d) {
    if(j.state!=='done'||!Array.isArray(j.list))return;
    const rows=j.list.filter(Array.isArray).map(l=>l.slice(0,7));
    if(rows[0]&&!rows[0][1])rows[0][1]=Y.leagueNation(d);
    return rows;
  }
  // A full shortlist can stay at the cap for the last several leagues.
  function keepMap(d,j) {
    if(Y.isHelper||!finished(j,d)?.length||j.kept&&W.plKept!==j.kept)return;
    const pending=W.pending;W.pending=null;
    if(pending&&pending.st===j.started&&pending.key===key(d)&&pending.rows.length===j.kept){
      save(d,{...j,provisional:true},pending.rows);return;
    }
    const data=Y.loadJson(key(d),null);
    if(!j.kept){if(j.kept===0&&!data?.p?.length)save(d,j,[]);return;}
    if(data&&data.mix){fetchPlayers(d);return;}
    if(!data||data.st!==j.started||data.p?.length!==j.kept)return;
    Y.saveJson(key(d),{...data,done:1,at:j.at,date:d.gameDate,seen:j.seen,n:j.leagues,list:finished(j,d),provisional:true,ln:lgNat(j)});
    S.scWorld=null;
  }
  function save(d, j, players) {
    if(Y.isHelper)return;
    // keep-full-v1 (PC 01-02: 1,136명 → 954명): a walk stopped on the way adds to the fuller list from before; only a finished one replaces it
    var was = j.state === 'done' ? null : Y.loadJson(key(d), null), mix = !!(was && was.v === 2 && was.p && was.p.length && (was.mix || was.st !== (j.started || 0)));
    var list = (players || []).filter(function (p) { return p && p.name; }).slice(0, 1000), ak = mix && was.ak ? was.ak.slice() : [], seen = {};
    ak.forEach(function (k) { seen[k] = 1; });
    list.forEach(function (p) { if (p.attrs) Object.keys(p.attrs).forEach(function (k) { if (!seen[k]) { seen[k] = 1; ak.push(k); } }); });
    // sl-all-v1 · stats-probe-v1: r[21] = on one of our 영입 명단, r[22] = visible season numbers in SK order (only when there are any)
    // capa-scout-v1: CA/PA (only sent while 🔍 CA/PA 보기 is on) stay in memory, never in the career store
    var cp = {}; list.forEach(function (p) { if (p && p.id != null && p.ca != null) cp[p.id] = [p.ca, p.pa == null ? null : p.pa]; }); S.capaW = cp;
    var rows = list.map(function (p) { var r = pack(p); r.push(ak.length ? packA(p, ak) : null); var st = p.st ? SK.map(function (k) { return p.st[k] == null ? null : p.st[k]; }) : null; if (p.sl || st) { r.push(p.sl ? 1 : 0); if (st) r.push(st); } if (p.clubPlayed != null || p.leaguePlayed != null) r[23] = p.clubPlayed != null ? p.clubPlayed : p.leaguePlayed; return r; });
    if (mix) { var have = {}; rows.forEach(function (r) { have[r[0] || r[1] + '|' + r[4]] = 1; }); was.p.forEach(function (r) { if (rows.length < 1000 && r && !have[r[0] || r[1] + '|' + r[4]]) { if (r[20] && was.ak && ak.length > was.ak.length) { r = r.slice(); r[20] = r[20].slice(0, was.ak.length) + '_'.repeat(ak.length - was.ak.length) + r[20].slice(was.ak.length); } rows.push(r); } }); }
    try { Y.saveJson(key(d), { v: 2, mix: mix ? 1 : undefined, at: j.at || Date.now(), st: j.started || 0, date: (j.state === 'done' && d.gameDate) || j.date || d.gameDate || null,   /* wd-date-v1 (PC: a resumed walk kept its first day) */ n: j.leagues || 0, seen: j.seen || 0, scope: j.scope || 'nation', ln: lgNat(j), list: finished(j,d) || (mix ? was.list : undefined), provisional:j.provisional||undefined, done: j.state === 'done' ? 1 : 0, ak: ak.length ? ak : undefined, p: rows }); } catch (e) { }
    S.scWorld = null; S.scM = null;   // app.js scWorldRows reads the store again
  }
  function fetchPlayers(d) {
    W.plAt = Date.now();
    return request('players=1',false,function (j) {
      if (!j || !j.players) return;
      const {players,...summary}=j;
      W.j=summary; W.plKept=j.kept;
      if (!j.players.length && (Y.scWorldRows(d) || []).length) return;   // a restarted 야고비 has nothing in memory yet: keep the stored list
      var meta = Y.scWorldMeta ? Y.scWorldMeta(d) : null;
      if (running(j) && meta && meta.kept && meta.st !== j.started) {
        W.pending={st:j.started,key:key(d),rows:players.slice(0,1000)};redraw(false);return;
      }
      W.pending=null;   // a new walk: the old list stays until it ends
      save(d, j, players);
      redraw(true);
    });
  }
  function redraw(full) {
    try {
      if (S.view !== 'scout' || !S.data) return;
      if (full) { Y.renderScout(S.data); return; }
      var m = document.querySelector('.wd-mini'); if (m) { var mt = document.createElement('div'); mt.innerHTML = mini(S.data); if (mt.firstChild) m.replaceWith(mt.firstChild); }
      mapDraw();
      var el = document.querySelector('.wd-strip'); if (!el) return;
      var t = document.createElement('div'); t.innerHTML = strip(S.data); if (t.firstChild) el.replaceWith(t.firstChild);
    } catch (e) { }
  }
  // Ask the DLL how far it is: every 3 s while the walk runs and the scouting room is open; the players once a minute while
  // new ones come in (the ranking fills as it goes) and once at the end.
  function tick() {
    var d = S.data; if (!d || S.view !== 'scout') { if (!d || !running(W.j)) stopPoll(); return; }   // poll-stay-v1 (PC 01-02: back from 이적 장부 the number stood still for a minute): no asking on other pages, but it goes on at once here
    W.getAt = Date.now();
    request('',false,function (j) {
      if (!j) { if (++W.err > 5) stopPoll(); return; }
      W.err = 0; var was = W.j; W.j = j;
      var stored = Y.scWorldMeta ? Y.scWorldMeta(d) : null;
      if ((j.state === 'done' || j.state === 'stop') && j.kept > 0 && (!stored || stored.at !== j.at || stored.kept !== j.kept) && W.plKept !== j.kept) {
        fetchPlayers(d);
        if (was && running(was) && j.state === 'done') Y.toast('🌍', '전체 선수를 다 훑었어요', '리그 ' + j.leagues + '개 · ' + j.seen + '명 중 후보 ' + j.kept + '명이 추천에 들어갔어요', 'info');
      } else if (running(j) && j.kept > 0 && j.kept !== W.plKept && Date.now() - W.plAt > 60000) fetchPlayers(d);
      if (!running(j)) stopPoll();
      if(j.state==='done')keepMap(d,j);
      redraw(false);
    });
  }
  function startPoll() { if (W.poll) return; W.poll = setInterval(tick, 3000); }
  function stopPoll() { if (W.poll) { clearInterval(W.poll); W.poll = null; } }

  function go(d) {
    if (live(d)) return;
    W.pending=null;W.askAt = Date.now();
    var maxAge = 34;
    request('go=1&scope=' + scope() + '&age=' + maxAge + '&c=' + encodeURIComponent(key(d)), true,function (j) { if (j) W.j = j; redraw(false); startPoll(); });
  }
  function stop() { request('stop=1', true,function (j) { if (j) W.j = j; redraw(false); tick(); }); }

  function pct(j) { return Math.max(0, Math.min(100, Math.round(j.pct || 0))); }
  function why(w) { return w === 'slow' ? 'FM이 느려져서 스스로 멈췄어요 (멈춤 지킴이)' : w === 'user' ? '멈췄어요' : w === 'noleague' ? 'FM에서 리그 목록을 못 읽었어요' : w === 'match' ? '경기 중이라 쉬는 중이에요' : w === 'busy' ? 'FM이 날짜를 진행 중이라 쉬는 중이에요' : w === 'away' ? '야고비 창이 열려 있을 때만 읽어요' : w === 'nowatch' ? '경기 감지가 꺼져 있어서 쉬는 중이에요 (경기 중엔 읽지 않으려고)' : '읽다가 문제가 생겼어요'; }
  function scopeSel(j) {
    var sc = scope();
    return '<span class="seg small wd-scope" role="group" aria-label="훑을 범위"><button type="button" data-wdscope="nation" class="' + (sc === 'nation' ? 'on' : '') + '">우리 나라 리그</button><button type="button" data-wdscope="cont" class="' + (sc === 'cont' ? 'on' : '') + '">+ 대륙 주요 리그</button></span>';
  }
  var TIP = '<b>🌍 전체 선수 훑기</b><br>FM에 있는 리그를 팀 몇 개씩 나눠 읽어서, 영입 명단·스카우트 보고에 없는 선수도 추천에 넣어요.<br>· 우리 리그 → 우리 나라 리그 → (고르면) 같은 대륙 주요 리그 순서<br>· 나이·포지션·소속·이번 시즌 기록·계약·FM 몸값 범위를 봐요. 능력치는 FM이 보여 주는 만큼만 써요 (능력치 가림을 끈 세이브는 전원, 켠 세이브는 스카우트한 선수만)<br>· 경기 중·날짜 진행 중엔 쉬고, FM이 느려지면 더 천천히 읽다가 계속 느리면 스스로 멈춰요<br>· 후보는 점수 순으로 최대 1,000명만 남겨요';

  // wd-filter-v1: narrow the 🌍 men in the ranking by age, nationality or league (영입 명단 men always stay)
  function filt(d) {
    var rows = Y.scWorldAll ? Y.scWorldAll(d) : null; if (!rows || !rows.length) return '';
    var f = (Y.scWorldF && Y.scWorldF(d)) || {}, cnt = function (k) { var o = {}; rows.forEach(function (r) { if (r[k]) o[r[k]] = (o[r[k]] || 0) + 1; }); return Object.keys(o).sort(function (a, b) { return o[b] - o[a] || (a < b ? -1 : 1); }).slice(0, 40).map(function (x) { return [x, o[x]]; }); };
    var sel = function (k, label, opts) { return '<select data-wdf="' + k + '" aria-label="' + label + '"><option value="">' + label + ': 전체</option>' + opts.map(function (o) { return '<option value="' + esc(o[0]) + '"' + (String(f[k] || '') === String(o[0]) ? ' selected' : '') + '>' + esc(o[1]) + '</option>'; }).join('') + '</select>'; };
    var on = f.age || f.nat || f.lg;
    return '<div class="wd-f"><span class="wd-fl">🌍 후보 좁히기</span>' + sel('age', '나이', [[21, '21세 이하'], [24, '24세 이하'], [28, '28세 이하']])
      + sel('nat', '국적', cnt('nation').map(function (x) { return [x[0], x[0] + ' (' + x[1] + ')']; })) + sel('lg', '리그', cnt('lg').map(function (x) { return [x[0], x[0] + ' (' + x[1] + ')']; }))
      + (on ? '<button type="button" class="ghost sm" data-wdf-clear>모두 보기</button>' : '') + '</div>';
  }
  document.addEventListener('change', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-wdf]') : null; if (!t || !S.data) return;
    var f = (Y.scWorldF && Y.scWorldF(S.data)) || {}, k = t.getAttribute('data-wdf'), v = t.value; if (v) f[k] = k === 'age' ? +v : v; else delete f[k];
    if (Y.scWorldFSet) Y.scWorldFSet(S.data, f); Y.renderScout ? Y.renderScout(S.data) : Y.render && Y.render();
  });
  document.addEventListener('click', function (e) {
    if (!e.target || !e.target.closest || !e.target.closest('[data-wdf-clear]') || !S.data) return;
    if (Y.scWorldFSet) Y.scWorldFSet(S.data, null); Y.renderScout ? Y.renderScout(S.data) : Y.render && Y.render();
  });
  // sl-all-v1: FM's own 영입 명단 dropdown, as a count (PC probe7: '27명 (모든 명단)' read as if all lists held 27)
  function slSum(d) { var L = d && d.shortlists; if (!L || L.length < 2) return ''; var n = 0; L.forEach(function (x) { var m = /(\d[\d,]*)/.exec(String(x[1] || '')); if (m) n += +m[1].replace(/,/g, ''); }); return ' · 영입 명단 ' + L.length + '개' + (n ? ' (' + n + '명)' : ''); }
  function strip(d) {
    var j = W.j, meta = Y.scWorldMeta ? Y.scWorldMeta(d) : null, isLive = live(d), h;
    // Fable 3차 (띠 글이 김: 27명 vs 111명): the strip keeps 후보 + 내 영입 명단; the attribute count and FM's list sizes go in the ⓘ
    var ls = slSum(d).replace(/^ · /, ''), mx = meta ? [meta.att ? '능력치 보이는 선수 ' + meta.att + '명 (가림 켠 세이브면 FM 범위 포함)' : '', ls ? 'FM ' + ls + ' 중 이 후보에 든 선수 ' + (meta.sl || 0) + '명' : ''].filter(Boolean).map(esc).join('<br>') : '';
    var info = '<span class="wd-i" tabindex="0" data-mctip="' + esc('<div class="mct"><div class="mct-b"><p class="a">' + (mx ? '<b>' + mx + '</b><br>' : '') + TIP + '</p></div></div>') + '">ⓘ</span>';
    if (j && running(j)) {
      var p = pct(j), paused = j.state === 'pause' || isLive;
      h = '<div class="wd-top"><b>🌍 전체 선수 훑는 중</b> <span class="wd-p">' + p + '%</span>' + info
        + '<button type="button" class="ghost wd-btn" data-wdstop>멈추기</button></div>'
        + '<div class="wd-bar" role="progressbar" aria-valuenow="' + p + '" aria-valuemin="0" aria-valuemax="100"><i style="width:' + p + '%"></i></div>'
        + '<p class="wd-sub">' + (isLive ? '⏸ 경기 중이에요 · 경기 끝나면 이어서 읽어요' : paused ? '⏸ ' + esc(why(j.why)) + ' · FM이 한가해지면 이어서 읽어요' : j.state === 'list' || !j.leagues ? '리그 목록을 읽는 중…' : (j.cur ? '지금: <b>' + esc(j.cur) + '</b> · ' : '') + '리그 ' + (j.leaguesDone || 0) + '/' + (j.leagues || 0) + ' · 본 선수 ' + (j.seen || 0) + '명 · 후보 ' + (j.kept || 0) + '명') + '</p>';
    } else if (j && (j.state === 'stop' || j.state === 'fail') && j.why !== 'user') {
      h = '<div class="wd-top"><b>🌍 ' + esc(why(j.why)) + '</b>' + info + '<button type="button" class="wd-btn" data-wdgo' + (isLive ? ' disabled' : '') + '>' + (j.why === 'slow' ? '천천히 이어서' : '다시 시도') + '</button></div>'
        + '<p class="wd-sub">' + (j.kept ? '여기까지 찾은 후보 ' + j.kept + '명은 추천에 들어가 있어요 · ' : '') + (j.why === 'slow' ? '경기 화면이 아닐 때, FM을 잠시 멈춰 둔 채로 이어서 하면 좋아요' : '잠시 뒤 다시 눌러 주세요') + '</p>';
    } else if (meta && meta.kept) {
      var old = meta.age != null && meta.age > 30, cont = !meta.done && j && j.started && j.started === meta.st && j.state === 'stop';
      h = '<div class="wd-top"><b>🌍 전체 선수 ' + (meta.done ? '' : '일부 ') + '반영 중</b> <span class="wd-m">' + esc(meta.date ? Y.ymd(meta.date) : '') + ' 기준 · 리그 ' + meta.n + '개 · 후보 ' + meta.kept + '명' + (meta.sl ? ' (📋 내 영입 명단 ' + meta.sl + '명 포함)' : '') + '</span>' + info
        + '<span class="wd-r">' + scopeSel(j) + '<button type="button" class="' + (old ? '' : 'ghost ') + 'wd-btn" data-wdgo' + (isLive ? ' disabled' : '') + '>' + (isLive ? '경기 끝나고' : cont ? '이어서 훑기' : '다시 훑기') + '</button></span></div>'
        + (old ? '<p class="wd-sub warn">훑은 지 ' + meta.age + '일 지났어요 · 이적·기록이 바뀌었을 수 있어요</p>' : '') + filt(d);
    } else {
      h = '<div class="wd-top"><b>🌍 전체 선수에서도 찾기</b>' + info + '<span class="wd-r">' + scopeSel(j) + '<button type="button" class="wd-btn" data-wdgo' + (isLive ? ' disabled' : '') + '>' + (isLive ? '경기 끝나고' : '훑기 시작') + '</button></span></div>'
        + '<p class="wd-sub">지금 추천은 FM에서 본 선수(영입 명단·검색·스카우트 보고) 안에서만 골라요. 누르면 FM의 리그를 나눠 읽어 다른 선수도 넣어요 · 몇 분 걸려요</p>';
    }
    return '<div class="wd-strip' + (j && running(j) ? ' run' : '') + '">' + h + '</div>';
  }

  // sc-scanbar-v1: the same walk in one line, under the scouting tabs on every scouting page (range, filter and ⓘ stay in 찾기 › 전체 선수 훑기)
  function mini(d) {
    var j = mine(W.j), meta = Y.scWorldMeta ? Y.scWorldMeta(d) : null, isLive = live(d), run = running(j), fail = j && !run && (j.state === 'stop' || j.state === 'fail') && j.why !== 'user';
    var t = '전체 선수 훑기', s, b, hot = true;
    if (run) {
      var p = pct(j); t = '전체 선수 훑는 중 ' + p + '%'; b = '멈추기'; hot = false;
      s = isLive ? '⏸ 경기가 끝나면 이어서 읽어요' : j.state === 'pause' ? '⏸ ' + esc(why(j.why)) : j.state === 'list' || !j.leagues ? '리그 목록을 읽는 중…' : '리그 ' + (j.leaguesDone || 0) + '/' + j.leagues + ' · 본 선수 ' + (j.seen || 0) + '명 · 후보 ' + (j.kept || 0) + '명';
    } else if (fail) { s = esc(why(j.why)) + (j.kept ? ' · 후보 ' + j.kept + '명은 추천에 들어갔어요' : ''); b = j.why === 'slow' ? '천천히 이어서' : '다시 시도'; }
    else if (meta && meta.kept) {
      var a = meta.age, cont = !meta.done && j && j.started && j.started === meta.st && j.state === 'stop'; hot = a > 30 || !!cont; b = cont ? '이어서 훑기' : '다시 훑기';
      s = '마지막 ' + esc(meta.date ? Y.ymd(meta.date) : '') + (a > 0 ? ' (' + a + '일 전)' : a === 0 ? ' (오늘)' : '') + ' · ' + (a > 120 ? '오래돼서 추천에서 뺐어요' : (meta.done ? '' : '일부만 · ') + '후보 ' + meta.kept + '명 반영 중');
    } else { s = '아직 안 했어요 · 지금은 FM에서 본 선수 안에서만 추천해요'; b = '훑기 시작'; }
    if (isLive && !run) b = '경기 끝나고';
    return '<div class="wd-mini' + (run ? ' run' : '') + '"><div class="ez-scan-c"><b>🌍 ' + t + '</b><span class="ez-scan-s">' + s + '</span></div>'
      + '<button type="button" class="wd-mrange" data-sctab="world" title="훑을 범위 · 나이·국적·리그 좁히기">범위: ' + (scope() === 'cont' ? '대륙까지' : '우리 나라') + ' ›</button>'
      + '<button type="button" class="wd-mbtn' + (hot ? ' ez-primary' : '') + '" ' + (run ? 'data-wdstop' : 'data-wdgo' + (isLive ? ' disabled' : '')) + '>' + b + '</button>'
      + (run ? '<i class="wd-mbar" role="progressbar" aria-label="전체 선수 훑기" aria-valuenow="' + p + '" aria-valuemin="0" aria-valuemax="100"><i style="width:' + p + '%"></i></i>' : '') + '</div>';
  }
  function miniBar(d) { look(d, running(W.j) && !W.poll ? 0 : 60000); return mini(d); }

  function mapDraw() {
    if(S.view!=='scout'||S.scTab!=='world'||!S.data||live(S.data))return;
    const el=document.querySelector('.wm-host');
    if(el)Y.mods.worldmap?.update(el,S.data,mine(W.j),scope());
  }
  function bar(d) {
    try {
      look(d,running(W.j)&&!W.poll?0:5000);
      if(live(d))return strip(d);
      if(!Y.mods.worldmap)Y.loadMod('worldmap',mapDraw);else queueMicrotask(mapDraw);
      return '<div class="wm-host"></div>'+strip(d);
    }catch(e){return strip(d);}
  }
  function look(d, gap) {
      // one look at the DLL when the room opens (at most every 5 s on 전체 선수 훑기, once a minute elsewhere); polling only while a walk runs
      if (Date.now() - W.getAt > gap) { W.getAt = Date.now(); request('',false,function (j) { if (!j) return; var had = W.j; W.j = j; if (running(j)) startPoll(); var meta = Y.scWorldMeta(d); if ((j.state === 'done' || j.state === 'stop') && j.kept > 0 && (!meta || meta.at !== j.at)) fetchPlayers(d); else if (!had || had.state !== j.state || running(j)) redraw(false); }); }   // walk-back-v1: coming back to the room shows today's count at once
  }

  document.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('[data-wdgo],[data-wdstop],[data-wdscope]') : null; if (!t || !S.data) return;
    if (t.hasAttribute('data-wdgo')) { if (!t.disabled) go(S.data); }
    else if (t.hasAttribute('data-wdstop')) stop();
    else { try { localStorage.setItem('yagobi.world.scope', t.getAttribute('data-wdscope')); } catch (e2) { } redraw(false); }
  });

  // dev tools (ranking dump, replay pack) live in dev/checks/scout-dev/mod-worlddev.js, never in the release; a test PC loads them with
  // localStorage 'yagobi.dev.worlddev' = '1' (Fable 3차 #6)
  try { if (localStorage.getItem('yagobi.dev.worlddev') === '1' && Y.loadMod) Y.loadMod('worlddev'); } catch (e) { }
  Y.mods.world = { leaveScout, busy: function () { return running(W.j); }, bar: bar, mini: miniBar, _t: { mini: mini, strip: strip, pack: pack, W: W } };
})();
