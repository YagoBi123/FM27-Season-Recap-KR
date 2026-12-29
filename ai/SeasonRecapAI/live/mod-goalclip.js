/* 야고비 6.2 · 🎞 골 2D 다시 보기 (mod-goalclip.js, gclip-v1; 6.2 확장팩 ①, jacob 12-11 "골 2D까지 4개 다")
 * FM 2D 경기 화면이 보여 준 골 직전 약 12초(선수 · 공 자리, 0.25초마다)를 DLL(GoalClip)이 잘라 두면, 이 모듈이 받아서 보관하고 다시 보여 준다.
 *   경기 중: 8초마다 /api/pitch/clips?on=1&since=N (작은 JSON · 새 골이 있을 때만 커짐). 설정이 꺼져 있으면 on=0 한 번 보내고 끝.
 *   보관: IndexedDB 'yagobi-gclip' (경기마다 · 최근 150골 + ⭐ 보관한 골). 이 브라우저(야고비 앱) 안에만.
 *   보기: 매치센터 › 일정 · 리포트의 경기 리포트에 '🎞 골 2D 다시 보기' 줄 → ▶ 버튼 → 2D 화면 (0.5 · 1 · 1.5배, 공 꼬리, ⭐ 보관, 🎬 영상 저장).
 * 2D 화면은 FM이 실제로 2D 경기 장면을 재생할 때만 기록된다(하이라이트로 안 보여 준 골은 없음). 경기 중 그림은 그리지 않는다:
 * 다시 보기 창은 사람이 눌렀을 때만 열린다. 읽기 · 안내만 (FM에 아무것도 보내지 않음, 2D 기록 켜기/끄기만).
 * 저장 값: localStorage yagobi.gclip.idx ({경기 키: 골 수} — 리포트가 DB를 안 열고도 줄을 그릴지 안다), IndexedDB yagobi-gclip.
 */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || !Y.mods || Y.mods.goalclip) return;
  var esc = Y.esc || function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var cn = function (n) { try { return Y.cleanName ? Y.cleanName(n || '') : String(n || '').trim(); } catch (e) { return String(n || ''); } };
  var ln = function (n) { try { return Y.lastName ? Y.lastName(cn(n)) : cn(n).split(' ').pop(); } catch (e) { return cn(n); } };
  var day = function (s) { return String(s || '').slice(0, 10); };
  var KEEP = 150, POLL = 8000, IDX = 'yagobi.gclip.idx';
  function on() { try { return localStorage.getItem('yagobi.pop.gclip') !== 'off'; } catch (e) { return true; } }
  function mkey(home, away, date) { return day(date) + '|' + cn(home) + '|' + cn(away); }
  function idx() { try { return JSON.parse(localStorage.getItem(IDX) || '{}') || {}; } catch (e) { return {}; } }
  function idxSet(o) { try { localStorage.setItem(IDX, JSON.stringify(o)); } catch (e) { } }

  // ── IndexedDB ────────────────────────────────────────────────
  var dbP = null;
  function db() {
    if (dbP) return dbP;
    dbP = new Promise(function (ok, no) {
      if (!window.indexedDB) { no('no idb'); return; }
      var rq = indexedDB.open('yagobi-gclip', 1);
      rq.onupgradeneeded = function () { var s = rq.result.createObjectStore('clips', { keyPath: 'uid' }); s.createIndex('mk', 'mk'); s.createIndex('at', 'at'); };
      rq.onsuccess = function () { ok(rq.result); }; rq.onerror = function () { no(rq.error); };
    });
    dbP.catch(function () { dbP = null; });
    return dbP;
  }
  function tx(mode, fn) { return db().then(function (b) { return new Promise(function (ok, no) { var t = b.transaction('clips', mode), s = t.objectStore('clips'), out = fn(s); t.oncomplete = function () { ok(out && out.result !== undefined ? out.result : out); }; t.onerror = function () { no(t.error); }; }); }); }
  // The recent defensive frames and the older match strip share the report's play selection.
  // Load the report reader on demand, never in the eight-second collector.
  const association = new WeakMap();
  async function byMatch(mk, d, r) {
    d = d || Y.data();
    const reader = Y.mods.clip642 || await new Promise(resolve => {
      Y.loadMod('clip642', () => resolve(Y.mods.clip642), () => resolve(null));
    });
    if (!reader || !d) return [];
    const rows = await tx('readonly', s=>s.index('mk').getAll(mk));
    if (!rows.length) return [];
    const {date,home,away}=rows[0];
    const game = r || Y.mcStore(d).list.find(g=>g && rKey(g)===mk) || {date,home,away};
    const selected=reader.current(d,game,rows), events=Array.isArray(game.ev)?game.ev:[];
    const links=selected.map(x=>reader.eventIndex(x,events));
    return selected.map((x,i)=>{
      const n=links[i], e=n!=null && links.indexOf(n)===links.lastIndexOf(n) ? events[n] : null;
      const row={...x,min:reader.minute(e?.tx) || reader.minute(e?.t) || reader.minute(x.min)};
      association.set(row,e);
      return row;
    });
  }
  function put(c) { return tx('readwrite', function (s) { s.put(c); }); }
  function prune() {
    return tx('readwrite', function (s) {
      var rq = s.index('at').openCursor(null, 'prev'), n = [0, 0];   // mvp-clip-v1: goals we let in no longer push ours of the same season out
      rq.onsuccess = function () { var cur = rq.result; if (!cur) return; var v = cur.value; var us = v.mine === (v.side === 'h') ? 1 : 0; if (!v.pin && !v.gom && ++n[us] > (us ? KEEP : 100)) { cur.delete(); var I = idx(); if (I[v.mk]) { I[v.mk]--; if (I[v.mk] <= 0) delete I[v.mk]; idxSet(I); } } cur.continue(); };
    });
  }

  // ── following our live match ─────────────────────────────────
  var F = { since: 0, at: 0, busy: false, offSent: false, m: null, tail: 0 };
  function notePlay(m) {
    // An empty play supersedes earlier highlights too. Keep the old clips (and pins) intact.
    try {
      const k='yagobi.gclip.runs', runs=JSON.parse(localStorage.getItem(k)||'{}'), id=JSON.stringify([m.ck,m.mk]);
      const {gcSeen,gcRun,gcStart,gcFirst}=m, old=runs[id];
      if (old && (old.gcStart && gcStart ? old.gcStart>gcStart : old.gcSeen>gcSeen)) return;
      delete runs[id];
      runs[id]={gcSeen,gcRun,gcStart,gcFirst};
      const keys=Object.keys(runs);
      for(let i=0;i<keys.length-KEEP;i++) delete runs[keys[i]];
      localStorage.setItem(k,JSON.stringify(runs));
    } catch (_) {}
  }
  function begin(d,lm) {
    const ck=Y.careerKey(d,''), old=F.m, current=Y.state?.mcS?.live;
    const saved=current?.id===[lm.date,lm.home,lm.away].join('|') ? current : null;
    const gcSeen=saved?.gcSeen || 0, gcRun=lm.gcRun || saved?.gcRun || '';
    if (old && old.ck===ck && old.date===lm.date && old.home===lm.home && old.away===lm.away &&
        (!gcRun || old.gcRun===gcRun) && (!gcSeen || old.gcSeen===gcSeen)) return;
    F.since=0; F.at=0;
    F.m={ck,mk:rKey(lm),home:lm.home,away:lm.away,date:lm.date,
      mine:lm.mineHome!=null ? !!lm.mineHome : cn(lm.home)===cn(d.club),
      gcSeen:gcSeen || Date.now(),gcRun,gcStart:lm.gcStart || saved?.gcStart || 0,gcFirst:0};
    notePlay(F.m); if (gcRun) again(d, F.m, gcRun);
  }
  // goal-photo-v2: the save was loaded again and the same match is being played anew: the pictures of the game that was given up leave the list
  function again(d, m, run) {
    try {
      var k = Y.careerKey(d, 'gshot'), L = JSON.parse(localStorage.getItem(k) || '[]'), h = cn(m.home), a = cn(m.away), on = day(m.date); if (!Array.isArray(L)) return;
      var keep = L.filter(function (x) { return x.d !== on || x.h !== h || x.a !== a || x.r === run; }); if (keep.length < L.length) localStorage.setItem(k, JSON.stringify(keep));
    } catch (e) { }
  }
  function tick(d) {
    if (Y.isHelper) return;
    var lm = d && d.liveMatch && d.liveMatch.match, live = !!(lm && lm.live && !lm.done);
    if (!on()) { if (!F.offSent && live) { F.offSent = true; fetch('/api/pitch/clips?on=0').catch(function () { }); } return; }
    F.offSent = false;
    if (live) { begin(d,lm); F.tail = 3; }
    else if (!F.tail) return;   // after the final whistle: three more reads (the last goal can be cut a little later)
    const m=F.m;
    if (!m || m.ck!==Y.careerKey(d,'')) return;
    var now = Date.now(); if (F.busy || now - F.at < POLL) return; F.at = now; F.busy = true;
    if (!live && !--F.tail) films(d, m);
    const sp = !Y.isHelper && (!Y.popOn || Y.popOn('space'));
    const spQuery = sp ? '&sp=1&spsince=' + (m.spSince || 0) : '&sp=0';
    fetch('/api/pitch/clips?on=1&pho=' + (Y.popOn && !Y.popOn('gshot') ? 0 : 1) + '&film=' + (Y.popOn && !(Y.popOn('gshot') && Y.popOn('gfilm')) ? 0 : 1) + '&since=' + F.since + spQuery, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      F.busy = false; if (!j || F.m!==m) return;
      if (j.m && j.m!==[m.home,m.away,m.date].join('|') || m.gcRun && j.gcRun!==m.gcRun) return;
      if (j.gcRun && !m.gcRun) { m.gcRun=j.gcRun; m.gcStart=+j.gcStart || 0; again(d, m, m.gcRun); }
      if (j.gcFirst>0 && m.gcFirst!==j.gcFirst) { m.gcFirst=j.gcFirst; notePlay(m); }
      if (j.max != null && j.max < F.since) { F.since = 0; F.at = 0; return; }   // FM started again: ids count from 1
      if (sp && Array.isArray(j.sp) && (j.sp.length || m.spRun !== m.gcRun || j.spMax < m.spSince)) {
        Y.loadMod('space', () => {
          if (F.m === m && on() && !Y.isHelper) Y.mods.space?.collect(d, m, j, lm).catch(() => {});
        });
      }
      callOff(d, m, j);
      (j.clips || []).forEach(function (c) {
        if (!c || m.gcRun && (c.gcRun!==m.gcRun || !(c.id>=m.gcFirst))) return;
        if (c.id > F.since) F.since = c.id;
        keep(d, c);
      });
    }).catch(function () { F.busy = false; });
  }
  // goal-photo-v2 (PC 12-27): a goal that was called off keeps neither its clip nor its picture
  function callOff(d, m, j) {
    var ids = (j.gone || []).filter(function (i) { return !(m.gone || (m.gone = {}))[i]; }); if (!ids.length || !(m.gcRun || j.gcRun)) return;
    ids.forEach(function (i) {
      m.gone[i] = 1;
      var uid = JSON.stringify([m.ck, m.mk, m.gcRun || j.gcRun, i]);
      tx('readonly', function (s) { return s.get(uid); }).then(function (r) {
        if (!r || r.uid !== uid) return;
        return tx('readwrite', function (s) { s.delete(uid); }).then(function () {
          var I = idx(); if (I[r.mk]) { I[r.mk]--; if (I[r.mk] <= 0) delete I[r.mk]; idxSet(I); }
          var n = r.clip && r.clip.pho, k = Y.careerKey(d, 'gshot'); if (!n) return;
          try { var L = JSON.parse(localStorage.getItem(k) || '[]'); if (Array.isArray(L)) localStorage.setItem(k, JSON.stringify(L.filter(function (x) { return x.n !== n; }))); } catch (e) { }
        });
      }).catch(function () { delete m.gone[i]; });
    });
  }
  function keep(d, c) {
    var p = String(c.m || '').split('|'), M = F.m || {}, home = p[0] || M.home, away = p[1] || M.away, date = p.slice(2).join('|') || M.date;
    const mk=mkey(home,away,date), ck=Y.careerKey(d,'');
    if (M.mk && (mk!==M.mk || ck!==M.ck) || M.gcRun && M.gcRun!==c.gcRun) return;
    const gcRun=c.gcRun || M.gcRun || '', gcStart=+c.gcStart || M.gcStart || 0;
    const gcFirst=+c.gcFirst || M.gcFirst || 0, gcId=+c.id || 0;
    if (gcFirst && gcId<gcFirst) return;
    const uid=gcRun && gcId ? JSON.stringify([ck,mk,gcRun,gcId]) :
      mk + '|' + c.min + '|' + c.hs + '-' + c.as + '|' + c.side;
    var mine = M.mine != null ? M.mine : cn(home) === cn(d.club);
    var rec = { uid, mk, ck, gcRun, gcStart, gcFirst, gcId, gcSeen:M.gcSeen, at: Date.now(), pin: false, home: cn(home), away: cn(away), date: day(date), mine: mine, side: c.side, min: c.min, hs: c.hs, as: c['as'], clip: c };
    // add() is atomic across windows. A repeated response must not replace a pinned clip.
    return tx('readwrite',s=>s.add(rec)).then(function () {
      var I = idx(); I[mk] = (I[mk] || 0) + 1; idxSet(I); if (c.pho) photo(d, rec, c.pho); return prune();
    }).catch(function () { });
  }

  // save-as-v1: the same match, played on under a new save name: its clips are copied to that name
  function adopt(was, ck, q, run) {
    var mk = mkey(q[1], q[2], q[0]);
    if (run && !Y.isHelper && on() && (!Y.popOn || Y.popOn('space')))
      Y.loadMod('space', () => Y.mods.space?.adopt(was, ck, mk, run).catch(() => {}));
    return tx('readonly', function (s) { return s.index('mk').getAll(mk); }).then(function (L) {
      var N = (L || []).filter(function (x) { return x.ck === was && x.gcRun && x.gcId && (!run || run===x.gcRun); }).map(function (x) { return Object.assign({}, x, { ck: ck, uid: JSON.stringify([ck, mk, x.gcRun, x.gcId]) }); }); if (!N.length) return;
      var J = JSON.parse(localStorage.getItem('yagobi.gclip.runs') || '{}'), o = J[JSON.stringify([was, mk])]; if (o && (!run || !o.gcRun || run===o.gcRun)) { J[JSON.stringify([ck, mk])] = o; localStorage.setItem('yagobi.gclip.runs', JSON.stringify(J)); }
      return tx('readwrite', function (s) { N.forEach(function (x) { s.put(x); }); }).then(function () { var I = idx(); I[mk] = (I[mk] || 0) + N.length; idxSet(I); });
    }).catch(function () { });
  }
  // goal-photo-v1: the DLL kept one picture of FM's own screen at this goal; only its name and the score are written here (mod-goalbook shows them)
  function photo(d, r, name) {
    var k = Y.careerKey(d, 'gshot'), L; try { L = JSON.parse(localStorage.getItem(k) || '[]'); } catch (e) { } if (!Array.isArray(L)) L = [];
    if (L.some(function (x) { return x.n === name; })) return;
    L.push({ n: String(name), d: r.date, side: r.side, t: String(r.min || ''), hs: r.hs, as: r.as, h: r.home, a: r.away, r: r.gcRun });
    try { localStorage.setItem(k, JSON.stringify(L.slice(-240))); } catch (e) { }
  }
  // goal-film-v1: the match is over, so its goal films become mp4 now
  function films(d, m) {
    if (Y.popOn && !(Y.popOn('gshot') && Y.popOn('gfilm'))) return;
    try {
      var L = JSON.parse(localStorage.getItem(Y.careerKey(d, 'gshot')) || '[]').filter(function (x) { return x.d === day(m.date) && x.h === cn(m.home) && x.a === cn(m.away); });
      if (L.length) Y.loadMod('goalfilm', function () { Y.mods.goalfilm.sweep(L.map(function (x) { return x.n; })); }, function () { });
    } catch (e) { }
  }
  // goal-month-v1: one still picture of a clip, at the moment the ball goes in
  function still(cv, clip) {
    var C = decode(clip), f = C.fr.find(function (x, i) { return i > 2 && (x.bx <= .012 || x.bx >= .988) && x.by >= .4 && x.by <= .6; }) || C.fr[C.fr.length - 1];
    if (f) draw(cv.getContext('2d'), C, f.t);
  }

  // ── the report's line ───────────────────────────────────────
  function rKey(r) { return mkey(r.home, r.away, r.date); }
  function strip(d, r) {
    var mk = rKey(r), n = idx()[mk]; if (!n) return '';
    addCss(); setTimeout(function () { fill(d, r, mk); }, 0);
    return '<div class="gc-strip" data-gcmk="' + esc(mk) + '"><b>🎞 골 2D 다시 보기</b><span class="gc-list"><small>장면을 불러오는 중…</small></span></div>';
  }
  function minute(s) {
    if (Y.mods.clip642) return Y.mods.clip642.minute(s);
    const m=String(s??'').trim().match(/^(\d{1,3})(?:\s*\+\s*(\d+)|:([0-5]\d))?[′']?$/);
    return m ? String(+m[1]+(m[3]?1:0))+(m[2]?'+'+(+m[2]):'') : '';
  }
  function minN(s) { var m = minute(s); return m ? m.split('+').reduce((a,b)=>a+(+b),0) : null; }
  function label(s) { return s ? s+'′ ' : ''; }
  function who(r, c, event) {
    if (event === undefined && association.has(c)) event=association.get(c);
    if (event === undefined) {
      var mm = minN(c.min), scores = [], times = [];
      (r && r.ev || []).forEach(function (e) {
        if (!e || (e.k !== 'goal' && e.k !== 'og') || e.home !== (c.side === 'h')) return;
        var sc = /^(\d+)\s*[-–:]\s*(\d+)$/.exec(e.sc || ''), at = minN(e.tx || e.t);
        if (sc) { if (+sc[1] === +c.hs && +sc[2] === +c.as) scores.push(e); }
        else if (mm != null && at != null && Math.abs(at-mm) <= 1) times.push(e);
      });
      var hits = scores.length ? scores : times;
      event = hits.length === 1 ? hits[0] : null;
    }
    return event && event.who ? ln(event.who) + (event.og || event.k === 'og' ? ' (자책)' : '') : '';
  }
  function sortClips(L) { return (L || []).slice().sort((a,b)=>
    +a.hs + +a.as - +b.hs - +b.as || a.clip?.id-b.clip?.id || (minN(a.min)??999)-(minN(b.min)??999)); }
  function fill(d, r, mk) {
    byMatch(mk,d,r).then(function (L) {
      var el = document.querySelector('.gc-strip[data-gcmk="' + (window.CSS && CSS.escape ? CSS.escape(mk) : mk) + '"] .gc-list'); if (!el) return;
      L = sortClips(L.filter(x=>Array.isArray(x.clip?.f) && x.clip.f.length>=2));
      if (!L.length) { el.innerHTML = '<small>이 경기 골 장면이 아직 없어요.</small>'; return; }
      el.innerHTML = L.map(function (x) {
        var ours = x.mine === (x.side === 'h'), w = who(r, x);
        return '<button type="button" class="gc-b' + (ours ? ' us' : '') + '" data-gcplay="' + esc(x.uid) + '">▶ ' + label(minute(x.min)) + (w ? esc(w) + ' ' : '') + '<em>' + esc(x.hs + '-' + x.as) + '</em>' + (x.pin ? ' ⭐' : '') + '</button>';
      }).join('');
      S.r = r;
      // gapfreeze-v1: the report has the clips already. Don't decode any frames until a user opens one.
      if (Y.loadMod && L.some(function (x) { return x.mine !== (x.side === 'h'); })) {
        Y.loadMod('gapfreeze', function () { if (el.isConnected && Y.mods.gapfreeze) Y.mods.gapfreeze.report(el, L, d, r); });
      }
    }).catch(function () { });
  }

  // ── the player ───────────────────────────────────────────────
  var S = { r: null, raf: 0, el: null };
  var D36 = '0123456789abcdefghijklmnopqrstuvwxyz';
  function q(s, i) { return ((D36.indexOf(s.charAt(i)) * 36 + D36.indexOf(s.charAt(i + 1))) - 100) / 1000; }
  function decode(c) {
    var F2 = (c.f || []).map(function (f) {
      var s = String(f[1] || ''), o = { t: +f[0] || 0, bx: q(s, 0), by: q(s, 2), p: [] };
      for (var i = 4; i + 7 <= s.length; i += 7) o.p.push({ k: D36.indexOf(s.charAt(i)), n: D36.indexOf(s.charAt(i + 1)) * 36 + D36.indexOf(s.charAt(i + 2)), x: q(s, i + 3), y: q(s, i + 5) });
      return o;
    });
    var pal = (c.pal || []).map(function (h) { h = String(h || ''); return { bg: '#' + (h.slice(0, 6) || '888888'), fg: '#' + (h.slice(6, 12) || 'ffffff') }; });
    return { fr: F2, pal: pal };
  }
  // Which kit scored: the two kits with most players are the teams; the one standing deeper towards the goal the ball ends in defended it.
  function teams(C) {
    var f0 = C.fr[0], fl = C.fr[C.fr.length - 1]; if (!f0) return null;
    var cnt = {}; f0.p.forEach(function (p) { cnt[p.k] = (cnt[p.k] || 0) + 1; });
    var ks = Object.keys(cnt).sort(function (a, b) { return cnt[b] - cnt[a]; }).slice(0, 2).map(Number); if (ks.length < 2) return null;
    var gx = fl.bx < 0.5 ? 0 : 1, dist = function (k) { var L = f0.p.filter(function (p) { return p.k === k; }); return L.reduce(function (a, p) { return a + Math.abs(p.x - gx); }, 0) / (L.length || 1); };
    var def = dist(ks[0]) < dist(ks[1]) ? ks[0] : ks[1];
    return { scorer: def === ks[0] ? ks[1] : ks[0], conceder: def };
  }
  function open(uid) {
    const d=Y.data(), r=S.r;
    if (!d || !r) return;
    byMatch(rKey(r),d,r).then(function (rows) {
      const x=rows.find(c=>c.uid===uid);
      if (x && x.clip?.f?.length>=2 && S.r===r && Y.careerKey(Y.data(),'')===x.ck) show(x);
    }).catch(function () { });
  }
  // EF-7a. Only the finished report can enable this. Never touch the collector or its 8-second poll.
  function afterMatch(r) {
    var d = Y.data && Y.data(), lm = d && d.liveMatch && d.liveMatch.match;
    return !!(d && r && !r.live && r.done !== false && r.hs != null && r.as != null && !(lm && lm.live && !lm.done));
  }
  function passShare() {
    var f = S.fx, el = S.el;
    if (!f || S.rec || !afterMatch(f.report)) return;
    Y.loadMod('share', function () {
      if (S.el !== el || S.fx !== f || S.rec || !afterMatch(f.report) || !Y.mods.share) return;
      var cv = document.createElement('canvas'); cv.width = 1050; cv.height = 680;
      var g = cv.getContext('2d'); draw(g, S.C, f.t, true); f.paint(g, 3400);
      S.play = false; el.querySelector('[data-gcpp]').textContent = '▶ 재생';
      Y.mods.share.open(Y.data(), f.report, { image: cv, minute: f.minute });
    });
  }
  function show(x, event) {
    close(); addCss();
    var C = decode(x.clip), T = teams(C), ours = x.mine === (x.side === 'h'), w = who(S.r && rKey(S.r) === x.mk ? S.r : null, x, event);
    if (!C.fr.length) return;
    var us = x.mine ? x.home : x.away, them = x.mine ? x.away : x.home, kUs = T ? (ours ? T.scorer : T.conceder) : null, kThem = T ? (ours ? T.conceder : T.scorer) : null;
    var dot = function (k) { var p = C.pal[k]; return p ? '<i class="gc-dot" style="background:' + p.bg + ';border-color:' + p.fg + '"></i>' : ''; };
    var el = document.createElement('div'); el.className = 'gc-ov'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '골 2D 다시 보기'); el.setAttribute('aria-modal','true');
    const shown=minute(event?.tx) || minute(event?.t) || minute(x.min);
    el.innerHTML = '<div class="gc-box"><div class="gc-hd"><b>🎞 ' + label(shown) + (w ? esc(w) + ' ' : '') + (ours ? '골' : '실점') + ' · ' + esc(x.home) + ' ' + esc(x.hs) + '-' + esc(x.as) + ' ' + esc(x.away) + '</b>'
      + '<span class="gc-lg">' + (kUs != null ? dot(kUs) + esc(us) + ' ' + dot(kThem) + esc(them) : '') + '</span><button type="button" class="gc-x" data-gcclose aria-label="닫기">✕</button></div>'
      + '<canvas class="gc-cv" width="1050" height="680"></canvas>'
      + '<div class="gc-ctl"><button type="button" data-gcpp>❚❚ 멈춤</button><span class="gc-sp">' + [0.5, 1, 1.5].map(function (v) { return '<button type="button" data-gcsp="' + v + '"' + (v === 1 ? ' class="on"' : '') + '>' + v + '배</button>'; }).join('') + '</span>'
      + '<button type="button" data-gcpin>' + (x.pin ? '⭐ 보관됨' : '☆ 보관') + '</button>' + (window.MediaRecorder && HTMLCanvasElement.prototype.captureStream ? '<button type="button" data-gcrec>🎬 영상 저장</button>' : '')
      + '<button type="button" data-gcpass hidden>패스 순간 공유</button>'
      + '<small>골 직전 약 ' + Math.round(((C.fr[C.fr.length - 1] || {}).t || 0) / 1000) + '초 · FM 2D 화면이 보여 준 자리 그대로 · 점선 = 공이 지나간 길</small></div></div>';
    S.trigger=document.activeElement; document.body.appendChild(el); el.querySelector('[data-gcclose]')?.focus?.({preventScroll:true}); S.el = el; S.x = x; S.C = C; S.spd = 1; S.play = true; S.t = 0; S.last = 0;
    var cv = el.querySelector('canvas'), g = cv.getContext('2d');
    var end = (C.fr[C.fr.length - 1] || { t: 0 }).t + 800;
    var report = S.r && rKey(S.r) === x.mk ? S.r : null, share = el.querySelector('[data-gcpass]');
    S.fx = null;
    if (T && afterMatch(report) && Y.popOn && Y.popOn('gcpass') && Y.loadMod) Y.loadMod('gcpass', function () {
      if (S.el !== el || !afterMatch(report)) return;
      S.fx = Y.mods.gcpass.prepare(C, T, {...x,min:shown}, report);
      if (S.fx) {
        share.hidden = false;
        el.querySelector('.gc-ctl small').textContent = '노란 점선은 뛰어간 길이에요 · 마지막 패스는 공과 선수 위치로 추정해요';
      }
    });
    var frame = function (ts) {
      if (S.el !== el) return;
      var dt = S.last && S.play ? ts - S.last : 0, f = S.fx; S.last = ts;
      if (f && !afterMatch(f.report)) { f = S.fx = null; share.hidden = true; }
      // Hold at the kick once, in real seconds even when the replay speed changes.
      if (f && f.elapsed < 4000 && S.t + dt * S.spd >= f.t) {
        f.elapsed += Math.max(0, dt - Math.max(0, f.t - S.t) / S.spd);
        S.t = f.t;
        if (f.elapsed < 4000) {
          draw(g, C, f.t, true); f.paint(g, f.elapsed);
          S.raf = requestAnimationFrame(frame); return;
        }
        dt = f.elapsed - 4000;
      }
      S.t += dt * S.spd;
      if (S.t > end) { S.t = S.rec ? end : 0; if (S.rec) { stopRec(); } }
      draw(g, C, S.t); S.raf = requestAnimationFrame(frame);
    };
    S.raf = requestAnimationFrame(frame);
  }
  function at(C, t) {
    var F2 = C.fr, i = 0; while (i < F2.length - 1 && F2[i + 1].t <= t) i++;
    var a = F2[i], b = F2[Math.min(F2.length - 1, i + 1)], u = b.t > a.t ? Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))) : 0;
    var L = function (p, q2) { return p + (q2 - p) * u; };
    var bm = {}; b.p.forEach(function (p) { bm[p.k + ':' + p.n] = p; });
    return { i: i, bx: L(a.bx, b.bx), by: L(a.by, b.by), p: a.p.map(function (p) { var q2 = bm[p.k + ':' + p.n] || p; return { k: p.k, n: p.n, x: L(p.x, q2.x), y: L(p.y, q2.y) }; }) };
  }
  function draw(g, C, t, freeze) {
    var W = 1050, H = 680, m = 30, X = function (x) { return m + x * (W - 2 * m); }, Yp = function (y) { return m + y * (H - 2 * m); };
    g.fillStyle = '#2f7a3d'; g.fillRect(0, 0, W, H);
    for (var s = 0; s < 10; s++) if (s % 2) { g.fillStyle = 'rgba(255,255,255,.035)'; g.fillRect(X(s / 10), m, (W - 2 * m) / 10, H - 2 * m); }
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = 2; g.strokeRect(X(0), Yp(0), W - 2 * m, H - 2 * m);
    g.beginPath(); g.moveTo(X(0.5), Yp(0)); g.lineTo(X(0.5), Yp(1)); g.stroke();
    g.beginPath(); g.arc(X(0.5), Yp(0.5), 9.15 / 68 * (H - 2 * m), 0, Math.PI * 2); g.stroke();
    [[0, 1], [1, -1]].forEach(function (z) {   // boxes: 16.5 m × 40.3 m and 5.5 m × 18.3 m on a 105 × 68 pitch
      var x0 = z[0], dir = z[1], bw = 16.5 / 105, bh = 40.3 / 68, sw = 5.5 / 105, sh = 18.3 / 68;
      g.strokeRect(X(dir > 0 ? x0 : x0 - bw), Yp(0.5 - bh / 2), bw * (W - 2 * m), bh * (H - 2 * m));
      g.strokeRect(X(dir > 0 ? x0 : x0 - sw), Yp(0.5 - sh / 2), sw * (W - 2 * m), sh * (H - 2 * m));
      g.fillStyle = 'rgba(255,255,255,.85)'; g.fillRect(X(x0) - (dir > 0 ? 8 : 0), Yp(0.5 - 3.66 / 68), 8, 7.32 / 68 * (H - 2 * m));
    });
    if (freeze) return; // pass scene adds its own bright players and run, without the white trail
    var P = at(C, t);
    // ball trail (last 1.5 s)
    g.setLineDash([5, 5]); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 2; g.beginPath();
    var st = false; C.fr.forEach(function (f) { if (f.t > t || f.t < t - 1500) return; if (!st) { g.moveTo(X(f.bx), Yp(f.by)); st = true; } else g.lineTo(X(f.bx), Yp(f.by)); });
    if (st) { g.lineTo(X(P.bx), Yp(P.by)); g.stroke(); } g.setLineDash([]);
    P.p.forEach(function (p) {
      var c = C.pal[p.k] || { bg: '#999', fg: '#fff' };
      g.beginPath(); g.arc(X(p.x), Yp(p.y), 13, 0, Math.PI * 2); g.fillStyle = c.bg; g.fill(); g.lineWidth = 2; g.strokeStyle = 'rgba(0,0,0,.45)'; g.stroke();
      g.fillStyle = c.fg; g.font = 'bold 13px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(p.n || ''), X(p.x), Yp(p.y) + 0.5);
    });
    g.beginPath(); g.arc(X(P.bx), Yp(P.by), 7, 0, Math.PI * 2); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 2; g.strokeStyle = '#111'; g.stroke();
  }
  // The goal player and the season film record the same silent, canvas-only stream.
  function recorder(cv, formats) {
    const stream = cv.captureStream(30);
    const release = () => stream.getTracks().forEach(track => track.stop());
    for (const mimeType of formats) {
      try {
        if (MediaRecorder.isTypeSupported && !MediaRecorder.isTypeSupported(mimeType)) continue;
        const media = new MediaRecorder(stream, { mimeType });
        media.addEventListener('stop', release, { once:true });
        return { media, release, mimeType };
      } catch (_) {}
    }
    release(); throw Error('no canvas encoder');
  }
  var rec = null;
  function startRec() {
    if (!S.el || rec) return; var cv = S.el.querySelector('canvas'), chunks = [];
    try { rec = recorder(cv, ['video/webm;codecs=vp9', 'video/webm']).media; } catch (e) { rec = null; return; }
    rec.ondataavailable = function (e) { if (e.data && e.data.size) chunks.push(e.data); };
    rec.onstop = function () {
      var x = S.x || {}, a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(chunks, { type: 'video/webm' }));
      a.download = 'Yagobi_골2D_' + (x.date || '') + '_' + String(x.min || '').replace(/[^\d+]/g, '') + '분.webm'; document.body.appendChild(a); a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); rec = null; S.rec = false; var b = S.el && S.el.querySelector('[data-gcrec]'); if (b) { b.disabled = false; b.textContent = '🎬 영상 저장'; }
    };
    if (S.fx) S.fx.elapsed = 0;
    S.t = 0; S.last = 0; S.spd = 1; S.play = true; S.rec = true; rec.start();
    var b = S.el.querySelector('[data-gcrec]'); if (b) { b.disabled = true; b.textContent = '⏺ 녹화 중…'; }
  }
  function stopRec() { if (rec && rec.state !== 'inactive') rec.stop(); S.rec = false; }
  function close() { if (S.raf) cancelAnimationFrame(S.raf); S.raf = 0; stopRec(); if (S.el) S.el.remove(); if(S.trigger && S.trigger.isConnected) S.trigger.focus?.({preventScroll:true}); S.trigger = S.el = S.fx = null; }
  document.addEventListener('click', function (e) {
    var t = e.target, b;
    if (!t || !t.closest) return;
    if ((b = t.closest('[data-gcplay]'))) { e.preventDefault(); open(b.getAttribute('data-gcplay')); return; }
    if (!S.el || !S.el.contains(t)) { if (S.el && t === S.el) close(); return; }
    if (t === S.el || t.closest('[data-gcclose]')) { close(); return; }
    if ((b = t.closest('[data-gcpp]'))) { S.play = !S.play; b.textContent = S.play ? '❚❚ 멈춤' : '▶ 재생'; return; }
    if ((b = t.closest('[data-gcsp]'))) { S.spd = +b.getAttribute('data-gcsp') || 1; [].forEach.call(S.el.querySelectorAll('[data-gcsp]'), function (z) { z.classList.toggle('on', z === b); }); return; }
    if ((b = t.closest('[data-gcpin]'))) { var x = S.x; x.pin = !x.pin; put(x).catch(function () { }); b.textContent = x.pin ? '⭐ 보관됨' : '☆ 보관'; var sb = document.querySelector('[data-gcplay="' + (window.CSS && CSS.escape ? CSS.escape(x.uid) : x.uid) + '"]'); if (sb) sb.innerHTML = sb.innerHTML.replace(/ ⭐$/, '') + (x.pin ? ' ⭐' : ''); return; }
    if (t.closest('[data-gcpass]')) { passShare(); return; }
    if ((b = t.closest('[data-gcrec]'))) { startRec(); return; }
  });
  document.addEventListener('keydown', function (e) { if (S.el && e.key === 'Escape' && !document.querySelector('.ysh-ov')) { e.stopPropagation(); close(); } }, true);
  var css = false;
  function addCss() {
    if (css) return; css = true; var s = document.createElement('style'); s.id = 'gc-css';
    s.textContent = [
      '.gc-strip{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:8px 0;padding:7px 10px;border:1px solid var(--line);border-radius:8px;background:var(--panel2,rgba(var(--uin24r, 127, 127, 127), .06));font-size:13px}',
      '.gc-list{display:flex;gap:6px;flex-wrap:wrap}.gc-list small{color:var(--muted)}',
      '.gc-b{font:inherit;font-size:12.5px;padding:3px 10px;border-radius:999px;border:1px solid var(--line);background:transparent;color:inherit;cursor:pointer}.gc-b.us{border-color:var(--acc,var(--uic9_12_2, #3d7eff))}.gc-b em{font-style:normal;color:var(--muted);margin-left:2px}.gc-b:hover{background:var(--soft,rgba(var(--uin24r, 127, 127, 127), .12))}',
      '.gc-ov{position:fixed;inset:0;z-index:9500;background:rgba(0,0,0,.62);display:flex;align-items:center;justify-content:center}',
      '.gc-box{background:var(--panel,var(--uin9, #1b1d22));border:1px solid var(--line);border-radius:12px;padding:12px 14px;width:min(960px,94vw,calc((100vh - 130px) * 105 / 68));box-shadow:0 12px 40px rgba(0,0,0,.5)}',
      '.gc-hd{display:flex;align-items:center;gap:10px;margin:0 0 8px;font-size:14px}.gc-lg{display:flex;align-items:center;gap:5px;font-size:12.5px;color:var(--muted);margin-left:auto}',
      '.gc-dot{display:inline-block;width:11px;height:11px;border-radius:50%;border:2px solid #fff;margin-left:6px}',
      '.gc-x{font:inherit;border:1px solid var(--line);background:transparent;color:inherit;border-radius:6px;padding:1px 8px;cursor:pointer}',
      '.gc-cv{display:block;width:100%;height:auto;aspect-ratio:105/68;border-radius:8px}',
      '.gc-ctl{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-top:8px}.gc-ctl button{font:inherit;font-size:12.5px;padding:3px 10px;border-radius:6px;border:1px solid var(--line);background:transparent;color:inherit;cursor:pointer}',
      '.gc-ctl button.on{background:var(--acc,var(--uic9_12_2, #3d7eff));border-color:transparent;color:var(--bg,var(--uin7, #111))}.gc-sp{display:flex;gap:4px}.gc-ctl small{color:var(--muted);font-size:11.5px;margin-left:auto}'
      ,'.gc-ov .gc-box{max-height:calc(100dvh - 16px);overflow:auto;overflow-wrap:anywhere;overscroll-behavior:contain}'
      ,'.gc-ov .gc-hd>b,.gc-ov .gc-lg{min-width:0}.gc-ov .gc-ctl{gap:5px}.gc-ov .gc-ctl button.on{background:#defff2;color:#10362f}'
      ,'@media(max-height:660px){.gc-ov .gc-box{padding:7px 10px;width:min(95vw,max(310px,calc((100dvh - 135px)*105/68)))}.gc-ov .gc-hd{margin:0 0 5px;gap:5px;font-size:12px}.gc-ov .gc-ctl{margin-top:5px}.gc-ov .gc-ctl button{padding:3px 6px;font-size:12px}}'
    ].join('');
    document.head.appendChild(s);
  }
  Y.mods.goalclip = { adopt: adopt, tick: tick, strip: strip, open: open, fromReport: function (x, r, event) { S.r = r; show(x, event); }, _: { decode: decode, teams: teams, keep: keep, idx: idx, mkey: mkey, byMatch: byMatch, sortClips: sortClips, show: show, put: put, draw: draw, at: at, still: still, photo: photo } };
  Y.mods.goalclip._.recorder = recorder;
})();
