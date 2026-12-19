/* Yagobi — 💾 세이브별 자동 백업 (mod-backup.js), loaded by app.js when a save starts a new season or the 💾 백업 window opens.
   - Each FM save (career) gets a snapshot of all its Yagobi records the first time it is seen and at every new season.
     The snapshot lives in IndexedDB ('yagobi-bk'), so it does not use the ~10 MB localStorage space. A list of the
     snapshots (no data) sits in localStorage 'yagobi.bk.idx' so the 💾 window can draw it at once.
   - Inside Yagobi.exe each snapshot is also written as a .json.gz file next to the FM saves
     (문서\Sports Interactive\Football Manager 27\야고비 백업\<세이브>\). That copy survives a wiped Yagobi folder and can be
     opened with "📂 백업 파일 열기" on any PC.
   - Restoring is all or nothing: the space is checked first, the report charts go to IndexedDB first, and when a write
     still fails every key goes back to what it was. Before any restore the save's current records are kept as
     "되살리기 직전", so a restore can be undone.
   Cost: nothing while playing. One snapshot per save per season (a few hundred ms, never during a match). */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || !Y.store) return;
  var ST = Y.store, esc = Y.esc;
  var IDX = 'yagobi.bk.idx', SEA = 'yagobi.bk.sea';
  // localStorage counts characters; Chromium allows 5 Mi of them (10 MB of UTF-16) per origin. Keep a little air.
  var QUOTA = 5242880 - 24000;
  var KEEP = { season: 3, first: 1, manual: 3, undo: 2 };
  var TOTAL_KB = 120 * 1024;   // all snapshots together (IndexedDB); the oldest of other saves go first
  var B = { db: null, wait: [], fail: false, busy: false };

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function jget(k, f) { try { var v = JSON.parse(get(k) || 'null'); return v == null ? f : v; } catch (e) { return f; } }
  function jput(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  function log(t) { try { ST.sjLog('backup: ' + t); } catch (e) { } }

  // ── IndexedDB ──
  function db(cb) {
    if (B.db) return cb(B.db); if (B.fail) return cb(null);
    B.wait.push(cb); if (B.wait.length > 1) return;
    var done = function (d) { var w = B.wait; B.wait = []; w.forEach(function (f) { try { f(d); } catch (e) { } }); };
    try {
      var rq = indexedDB.open('yagobi-bk', 1);
      rq.onupgradeneeded = function () { try { if (!rq.result.objectStoreNames.contains('snap')) rq.result.createObjectStore('snap'); } catch (e) { } };
      rq.onsuccess = function () { B.db = rq.result; try { B.db.onversionchange = function () { try { B.db.close(); } catch (e) { } B.db = null; }; } catch (e) { } done(B.db); };
      rq.onerror = rq.onblocked = function () { B.fail = true; log('idb open failed ' + String(rq.error && rq.error.name || 'blocked')); done(null); };
    } catch (e) { B.fail = true; log('idb unavailable'); done(null); }
  }
  function idbPut(id, rec, cb) { db(function (d) { if (!d) return cb(false); try { var tx = d.transaction('snap', 'readwrite'); tx.objectStore('snap').put(rec, id); tx.oncomplete = function () { cb(true); }; tx.onerror = tx.onabort = function () { log('put failed ' + String(tx.error && tx.error.name || '')); cb(false); }; } catch (e) { cb(false); } }); }
  function idbGet(id, cb) { db(function (d) { if (!d) return cb(null); try { var rq = d.transaction('snap', 'readonly').objectStore('snap').get(id); rq.onsuccess = function () { cb(rq.result || null); }; rq.onerror = function () { cb(null); }; } catch (e) { cb(null); } }); }
  function idbDel(ids) { if (!ids.length) return; db(function (d) { if (!d) return; try { var st = d.transaction('snap', 'readwrite').objectStore('snap'); ids.forEach(function (id) { st['delete'](id); }); } catch (e) { } }); }

  // ── which keys belong to a save ──
  function canon(c) { var p = String(c || '').split('|'); p[0] = p[0].replace(/^"|"$/g, '').replace(/\s*(\(v?\d+\)|-\s*(copy|복사본))\s*$/i, '').replace(/\s+/g, ' ').trim(); return p.join('|'); }
  function who(d) { return { c: String(d && d.career || ''), club: String(d && d.club || ''), id: String(d && (d.career || d.club) || '') }; }
  var SKIP = /^yagobi\.(bk\.|coach\.photo|yphoto\.|cofeed$|fcfeed$|mig)/;
  // the id only as a whole key part ('.id', '.id|…', '.club.id', '.id#n'), so 'Test|…' never takes 'MyTest|…'
  function part(k, id) {
    for (var i = k.indexOf(id); i > 0; i = k.indexOf(id, i + 1)) { var a = k.charAt(i - 1), z = k.charAt(i + id.length); if ((a === '.' || a === '|') && (z === '' || z === '|' || z === '.' || z === '#')) return true; }
    return false;
  }
  // The current save's small index travels with its immutable, content-addressed bodies.
  // This path never needs the reader, artwork, an AI account or a network connection.
  var T4 = 'yagobi.outlets.toon4.';
  function toonFilter(items,career) {
    Object.keys(items || {}).forEach(function (k) {
      if (k.indexOf(T4) === 0 && (!career || k !== T4 + career)) delete items[k];
    });
  }
  function toonIO(career,rows,bodies) {
    return new Promise(function (resolve,reject) {
      var req = indexedDB.open('yagobi-toon4',1);
      req.onupgradeneeded = function () { req.result.createObjectStore('episodes'); };
      req.onerror = req.onblocked = function () { reject(new Error('toon4 db')); };
      req.onsuccess = function () {
        var conn = req.result;
        try {
          var tx = conn.transaction('episodes',bodies ? 'readwrite' : 'readonly'), store = tx.objectStore('episodes');
          var requests = rows.map(function (row,i) {
            var key = [career,row.id];
            return bodies ? store.put(bodies[i],key) : store.get(key);
          });
          tx.oncomplete = function () { resolve(requests.map(function (rq) { return rq.result; })); };
          tx.onabort = function () { reject(new Error('toon4 transaction')); };
        } catch (err) { reject(err); }
        finally { conn.close(); }
      };
    });
  }
  async function toonDigest(raw) {
    var digest = new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw)));
    return Array.from(digest,function (v) { return v.toString(16).padStart(2,'0'); }).join('');
  }
  async function toonTransfer(rec,career,restore) {
    var raw = rec.items[T4 + career];
    if (raw == null) return;
    var indexDigest = await toonDigest(raw);
    if (restore && indexDigest !== rec.toon4Digest) throw new Error('toon4 index digest');
    var ix = JSON.parse(raw), rows = ix && ix.rows;
    if (!career || ix.v !== 1 || !Array.isArray(rows) || rows.some(function (r) {
      var f = r && r.follow;
      return !r || !/^[a-f0-9]{64}$/.test(r.id) || !Number.isSafeInteger(r.serial) || r.serial < 1 ||
        (f && (['A','B'].indexOf(f.choice) < 0 || typeof f.headline !== 'string' || f.headline.length > 160 ||
          typeof f.text !== 'string' || f.text.length > 320 || typeof f.published !== 'string' || typeof f.after !== 'string'));
    })) throw new Error('toon4 index');
    var docs = restore ? rec.toon4 : await toonIO(career,rows);
    if (!Array.isArray(docs) || docs.length !== rows.length) throw new Error('toon4 missing');
    await Promise.all(docs.map(async function (b,i) {
      var r = rows[i];
      if (!b || b.v !== 1 || b.artVersion !== 1 || b.career !== career || b.serial !== r.serial ||
          !b.receipt || !b.signatures || !Array.isArray(b.panels) || b.panels.length !== 4 ||
          ['club','issue','season','outlet','article','revision','target'].some(function (k) {
            return typeof b[k] !== 'string' || !b[k] || b[k] !== r[k];
          })) throw new Error('toon4 scope');
      if (await toonDigest(JSON.stringify(b)) !== r.id) throw new Error('toon4 digest');
    }));
    // Validate all content before staging. A failed localStorage commit leaves the old
    // pointers intact, and a staged body can never overwrite an unrelated version.
    if (restore) await toonIO(career,rows,docs);
    else {
      rec.toon4 = docs;
      rec.toon4Digest = indexDigest;
      if (rec.kb) rec.kb += Math.ceil(JSON.stringify(docs).length * 2 / 1024);
    }
  }
  async function toonFile(data,d) {
    var career = who(d).id;
    toonFilter(data.items,career);
    Object.keys(data.park || {}).forEach(function (id) { if (data.park[id]) toonFilter(data.park[id].items,''); });
    await toonTransfer(data,career,false);
  }

  // Add-on keys end in an entire career id. Prefix matches can mix two copies of one save.
  var ADDON = 'yagobi.addon.';
  function addonMine(k,id) {
    return !!id && (k === ADDON+'layout.'+id || k === ADDON+'alerts.'+id);
  }
  // addon-scrub-v1 (Fable FIX-1): a value this build does not understand is dropped on its own; the rest of the
  // backup still comes back. Only known fields are copied, so a newer backup with extra fields still restores here.
  // [min, max, step]. Keep the legacy xg import range (step 0).
  var ADDON_RULES = {
    cond:[1,100,1], yellow:[1,11,1], xg:[0.01,10,0], inj:[1,1,1], card:[1,1,1],
    foul:[1,3,1], loss:[2,8,1], air:[10,50,5], dry:[5,25,5], chance:[2,6,1], blank:[0.5,3,0.1],
    keypass:[2,6,1], multi:[2,5,1], impact:[5,20,5], lead:[2,6,1], adv:[5,20,5], level:[70,85,5]
  };
  function addonClean(name, raw) {
    if (typeof raw !== 'string' || raw.length > 131072) return null;
    var data, out = {}, n = 0;
    try { data = JSON.parse(raw); } catch (e) { return null; }
    function record(x) { return x && typeof x === 'object' && !Array.isArray(x); }
    function within(v,a,b) { return Number.isFinite(v) && v >= a && v <= b; }
    if (!record(data)) return null;
    if (name === 'alerts') Object.keys(data).forEach(function (k) {
      var r = data[k], lim = ADDON_RULES.hasOwnProperty(k) && ADDON_RULES[k];
      if (!lim || !record(r) || typeof r.on !== 'boolean' || (r.where !== 'caption' && r.where !== 'toast') ||
          !within(r.n,lim[0],lim[1])) return;
      // Compare whole tenths without taking a floating-point remainder.
      if (lim[2] === 0.1 ? !Number.isInteger(r.n * 10) : lim[2] && (r.n - lim[0]) % lim[2] !== 0) return;
      out[k] = { on:r.on, n:r.n, where:r.where }; n++;
    });
    else if (name === 'layout') Object.keys(data).slice(0,64).forEach(function (key) {
      var row = data[key], keep = {}, m = 0;
      if (!/^[1-9]\d{0,5}x[1-9]\d{0,5}@[1-9]\d{0,3}$/.test(key) || !record(row)) return;
      Object.keys(row).forEach(function (id) {
        var r = row[id];
        if (!/^(chat|cap|goal|note|pp|ck|fj|rep)$/.test(id) || !record(r) || !within(r.x,0,1) || !within(r.y,0,1) || !within(r.zoom,0.6,2)) return;
        keep[id] = { x:r.x, y:r.y, zoom:r.zoom }; m++;
      });
      if (m) { out[key] = keep; n++; }
    });
    return n || !Object.keys(data).length ? JSON.stringify(out) : null;
  }
  // Drops what does not fit (wrong save, unknown or out-of-range values), cleans the rest in place; returns how many were dropped.
  function scrubAddons(items,owner) {
    var gone = 0;
    Object.keys(items || {}).forEach(function (k) {
      if (k.indexOf(ADDON) !== 0) return;
      var m = /^yagobi\.addon\.(layout|alerts)\.([^\x00-\x1f]+)$/.exec(k), clean = m && (owner === null || addonMine(k,owner)) ? addonClean(m[1],items[k]) : null;
      if (clean == null) { delete items[k]; gone++; } else items[k] = clean;
    });
    if (gone) log('restore: skipped ' + gone + ' add-on value(s) that do not fit');
    return gone;
  }
  function skipText(n) { return n ? ' · 맞지 않는 애드온 설정 ' + n + '개는 건너뛰었어요' : ''; }

  function mine(k, w) {
    if (k.indexOf(ADDON) === 0) return addonMine(k, w.id || w.c || w.club);
    if (k.indexOf(T4) === 0) return !!(w.id || w.c) && k === T4 + (w.id || w.c);
    if (k.indexOf('yagobi.') !== 0 || SKIP.test(k)) return false;
    if (k.indexOf('yagobi.outlets.full.') === 0) return !!w.id && k === 'yagobi.outlets.full.' + w.id;
    if (k.indexOf('yagobi.stand2.') === 0) return !!w.id && k === 'yagobi.stand2.' + w.id;
    if (w.c) return part(k, w.c) || k === 'yagobi.fanclub.' + canon(w.c);
    return !!w.club && part(k, w.club);   // no career id: the club name
  }
  function mineKeys(w) { return ST.sjKeys().filter(function (k) { return mine(k, w); }); }

  // ── snapshot ──
  function collect(w, strict, old) {
    var items = {}, n = 0, ch = 0;
    var keys = ST.sjKeys(); if (strict && keys.length !== localStorage.length) throw new Error('storage');
    keys.forEach(function (k) { if (!mine(k, w)) return; var v = strict ? localStorage.getItem(k) : get(k); if (v == null) return; items[k] = v; n++; ch += k.length + v.length; });
    if (old) Object.keys(old).forEach(function (k) { if (!(k in items) && (strict ? mine(k, w) : k.indexOf(ADDON) !== 0)) { items[k] = old[k]; n++; ch += k.length + old[k].length; } });
    var mdet = {}, MD = ST.MD; try { if (MD && MD.ready) Object.keys(items).forEach(function (k) { var C = MD.c[k]; if (!C) return; var o = {}, m = 0; Object.keys(C).forEach(function (id) { if (MD.ok[k] && MD.ok[k][id] === ST.mdSig(C[id])) { o[id] = C[id]; m++; } }); if (m) { mdet[k] = o; ch += JSON.stringify(o).length; } }); } catch (e) { }
    return { items: items, mdet: mdet, n: n, kb: Math.max(1, Math.round(ch * 2 / 1024)) };
  }
  function idx() { var a = jget(IDX, []); return Array.isArray(a) ? a : []; }
  function fileName(m) { var t = new Date(m.at); return (m.season ? String(m.season).replace(/[\/\\]/g, '-') + '_' : '') + ({ season: '시즌시작', first: '처음', manual: '직접', undo: '되살리기직전' }[m.kind] || m.kind) + '_' + t.getFullYear() + ('0' + (t.getMonth() + 1)).slice(-2) + ('0' + t.getDate()).slice(-2) + '-' + ('0' + t.getHours()).slice(-2) + ('0' + t.getMinutes()).slice(-2); }
  function fileData(m, rec) { return { app: 'Yagobi', version: 1, kind: 'save', career: m.career, club: m.club, season: m.season, label: m.label, saved: new Date(m.at).toISOString(), items: rec.items, mdet: rec.mdet, toon4: rec.toon4, toon4Digest: rec.toon4Digest }; }
  function hostOk() { return !!(window.chrome && window.chrome.webview && window.__yagobiShell); }
  function toDisk(m, rec) {
    // Yagobi.exe gzips it next to the FM saves; the page itself cannot write there.
    if (!hostOk()) return;
    try { var folder = (m.club || canon(m.career).split('|')[0] || 'save') + (m.career ? ' ' + (canon(m.career).split('|')[1] || '').replace(/[^0-9]/g, '').slice(0, 8) : ''); window.chrome.webview.postMessage('bk:file:' + folder + '\n' + fileName(m) + '\n' + JSON.stringify(fileData(m, rec))); } catch (e) { log('disk copy not sent'); }
  }
  function prune(list) {
    var drop = [], byC = {};
    list.slice().sort(function (a, b) { return b.at - a.at; }).forEach(function (m) { var g = m.career + '\u0001' + m.kind; byC[g] = (byC[g] || 0) + 1; if (byC[g] > (KEEP[m.kind] || 2)) drop.push(m.id); });
    var keep = list.filter(function (m) { return drop.indexOf(m.id) < 0; }), tot = 0;
    keep.slice().sort(function (a, b) { return b.at - a.at; }).forEach(function (m) { tot += m.kb; if (tot > TOTAL_KB && m.kind !== 'undo') drop.push(m.id); });
    return drop;
  }
  // kind: first | season | manual | undo
  function snap(d, kind, label, cb, old) {
    cb = cb || function () { };
    var w = who(d); if (!w.id) return cb(null);
    // park-v2: this save's old seasons wait in the save warehouse; the snapshot takes them too
    if (!old && w.c && ST.pkIdx && Object.keys(ST.pkIdx()).some(function (k) { return k.indexOf(w.c + '\u0002') === 0; }) && Y.loadMod) return Y.loadMod('park', function () { var pm = window.YG.mods.park; if (!pm) return snap(d, kind, label, cb, {}); pm.seasonsOf(w.c, function (o) { snap(d, kind, label, cb, o || {}); }); });
    if (ST.mdAll && ST.MD && ST.MD.ready && !ST.MD.all) return ST.mdAll(function () { snap(d, kind, label, cb, old); });   // idb-lazy-v1: every chart into the snapshot
    var t0 = Date.now(), rec;
    try { rec = collect(w, kind === 'undo', old); } catch (e) { return cb(null); }
    if (!rec.n) return cb(null, 'empty');
    if (rec.items[T4 + w.id] != null) return toonTransfer(rec,w.id,false).then(saved, function () { log('snapshot: missing or damaged toon4 data'); cb(null); });
    return saved();
    function saved() {
      var m = { id: 'bk' + t0.toString(36) + Math.random().toString(36).slice(2, 5), career: w.c || w.club, club: w.club, season: String(d.season || ''), kind: kind, label: label || '', at: t0, n: rec.n, kb: rec.kb };
      idbPut(m.id, rec, function (ok) {
        var r0 = rec; rec = null;   // the copy of the store is let go as soon as it is written
        if (!ok) { log('snapshot not saved (' + kind + ')'); return cb(null); }
        var list, drop;
        try {
          list = JSON.parse(localStorage.getItem(IDX) || '[]'); list.push(m); drop = prune(list);
          list = list.filter(function (x) { return drop.indexOf(x.id) < 0; });
          if (drop.indexOf(m.id) >= 0 || !jput(IDX, list)) throw new Error('index');
        } catch (e) { idbDel([m.id]); log('snapshot index failed'); return cb(null); }
        if (!idx().some(function (x) { return x.id === m.id; })) return cb(null);
        idbDel(drop);
        log(kind + ' ' + (w.club || '').slice(0, 20) + ' ' + m.season + ': ' + m.n + ' keys ' + m.kb + 'KB in ' + (Date.now() - t0) + 'ms' + (drop.length ? ', dropped ' + drop.length : ''));
        if (kind !== 'undo') toDisk(m, r0);
        r0 = null; cb(m);
      });
    }
  }

  // ── automatic: first sight of a save, then every new season ──
  function tick(d) {
    var w = who(d), sea = String(d && d.season || ''); if (!w.id || !sea || B.busy) return;
    var seen = jget(SEA, {}); if (seen[w.id] === sea) return;
    if (Y.matchOn && Y.matchOn()) return;   // never during a match; the next tick after it tries again
    if (!mineKeys(w).length) return;        // nothing recorded yet for this save
    var prev = seen[w.id], kind = prev ? 'season' : 'first', back = prev && String(prev) > sea;   // an older save of the same career was loaded
    B.busy = true;
    snap(d, kind, !prev ? sea + ' 처음 백업' : back ? '세이브 바뀜 (' + prev + ' → ' + sea + ')' : sea + ' 시즌 시작 (' + prev + ' 끝)', function (m) {
      B.busy = false; if (!m) return;
      seen = jget(SEA, {}); seen[w.id] = sea; jput(SEA, seen);
      if (kind === 'season' && !back) try { Y.toast && Y.toast('💾', '새 시즌 자동 백업', (w.club || '이 세이브') + ' · ' + prev + ' 시즌 기록을 저장했어요. 💾 백업에서 언제든 되살릴 수 있어요.', false); } catch (e) { }
    });
  }

  // ── restore (all or nothing) ──
  // items: {key: string}. mdet: {matchesKey: {id: pts}}. opt.replace: a save whose other keys are removed (a snapshot restore).
  function apply(items, mdet, opt, cb) {
    opt = opt || {};
    var career = (opt.replace || who(Y.data && Y.data())).id;
    var skip = scrubAddons(items,opt.allSaves ? null : career), cb0 = cb; cb = function (r) { if (r && r.ok) r.addonSkip = skip; cb0(r); };
    var copy = Object.assign({},items);
    toonFilter(copy,career);
    if (copy[T4 + career] != null) return toonTransfer({items:copy,toon4:opt.toon4,toon4Digest:opt.toon4Digest},career,true)
      .then(function () { applyReady(copy,mdet,opt,cb); },function () { cb({ok:false,why:'toon4'}); });
    applyReady(copy,mdet,opt,cb);
  }
  function applyReady(items, mdet, opt, cb) {
    mdet = mdet || {};
    var W = {}, keys = Object.keys(items || {}).filter(function (k) { return typeof items[k] === 'string' && k.indexOf('yagobi.') === 0 && (!SKIP.test(k) || k === 'yagobi.coach.photo' || k.indexOf('yagobi.yphoto.') === 0); });
    if (!keys.length) return cb({ ok: false, why: 'empty' });
    keys.forEach(function (k) { W[k] = items[k]; });
    // report charts: into IndexedDB first, so the localStorage copy is the slim one
    var MD = ST.MD, mk = keys.filter(ST.mdIsKey), parsed = {};
    mk.forEach(function (k) { try { var S = JSON.parse(W[k]), P = mdet[k] || {}; ST.mdRecs(S).forEach(function (r) { if (r && r.id != null && r.pts === undefined && Array.isArray(P[r.id])) r.pts = P[r.id]; }); parsed[k] = S; } catch (e) { } });
    var next = function () {
      Object.keys(parsed).forEach(function (k) { try { W[k] = MD && MD.ready ? ST.mdSplit(k, parsed[k]) : JSON.stringify(parsed[k]); } catch (e) { } });
      cb(write(W, opt));
    };
    var todo = []; Object.keys(parsed).forEach(function (k) { ST.mdRecs(parsed[k]).forEach(function (r) { if (r && r.id != null && Array.isArray(r.pts) && r.pts.length) todo.push([k, r]); }); });
    if (!(MD && MD.ready && MD.db) || !todo.length) return next();
    try {
      var tx = MD.db.transaction('mdet', 'readwrite'), st = tx.objectStore('mdet');
      todo.forEach(function (x) { st.put({ pts: x[1].pts, sig: ST.mdSig(x[1].pts), at: Date.now() }, x[0] + '\u0001' + x[1].id); });
      tx.oncomplete = function () { todo.forEach(function (x) { (MD.c[x[0]] = MD.c[x[0]] || {})[x[1].id] = x[1].pts; (MD.ok[x[0]] = MD.ok[x[0]] || {})[x[1].id] = ST.mdSig(x[1].pts); }); next(); };
      tx.onerror = tx.onabort = function () { log('restore: charts not moved, kept in localStorage'); next(); };
    } catch (e) { next(); }
  }
  // other Yagobi windows (game-screen panels) reload too, so none writes its old copy (a fan club wallet) back over the restore
  // then this window stops writing Yagobi keys until it reloads: nothing kept in memory (a wallet) can undo the restore
  function bcast() { try { localStorage.setItem('yagobi.bk.reload', String(Date.now())); } catch (e) { } try { var o = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (this === window.localStorage && String(k).indexOf('yagobi.') === 0) return; return o.call(this, k, v); }; } catch (e) { } }
  function used() { var t = 0; ST.sjKeys().forEach(function (k) { t += k.length + (get(k) || '').length; }); return t; }
  function write(W, opt) {
    var rm = opt.replace ? mineKeys(opt.replace).filter(function (k) { return !(k in W) && k.indexOf(T4) !== 0; }) : [];
    var touched = Object.keys(W).concat(rm), old = {};
    touched.forEach(function (k) { old[k] = get(k); });
    var need = function () { var t = used(); touched.forEach(function (k) { if (old[k] != null) t -= k.length + old[k].length; }); Object.keys(W).forEach(function (k) { t += k.length + W[k].length; }); return t; };
    var after = need();
    if (after > QUOTA) {
      // only what can be made again (face snapshots and the live feeds), and only when that is enough
      var cache = ST.sjKeys().filter(function (k) { return !(k in W) && (k.indexOf('yagobi.yphoto.') === 0 || k === 'yagobi.fcfeed' || k === 'yagobi.cofeed'); }), cn = 0;
      cache.forEach(function (k) { cn += k.length + (get(k) || '').length; });
      if (after - cn <= QUOTA) { cache.forEach(function (k) { try { localStorage.removeItem(k); } catch (e) { } }); after = need(); }
      if (after > QUOTA) { log('restore refused: ' + Math.round(after * 2 / 1024) + 'KB > ' + Math.round(QUOTA * 2 / 1024) + 'KB'); return { ok: false, why: 'full', shortKb: Math.ceil((after - QUOTA) * 2 / 1024) }; }
    }
    var done = [];
    try {
      rm.forEach(function (k) { localStorage.removeItem(k); done.push(k); });
      // smaller values first: a failure (if any) comes as late as possible, after the space was freed
      Object.keys(W).sort(function (a, b) { return (W[a].length - (old[a] || '').length) - (W[b].length - (old[b] || '').length); })
        .forEach(function (k) { localStorage.setItem(k, W[k]); done.push(k); });
    } catch (e) {
      // put everything back: first remove what is new, then the old values
      done.forEach(function (k) { if (old[k] == null) try { localStorage.removeItem(k); } catch (x) { } });
      done.forEach(function (k) { if (old[k] != null) try { localStorage.setItem(k, old[k]); } catch (x) { } });
      log('restore failed at write, rolled back ' + done.length + ' keys: ' + String(e && e.name || e).slice(0, 40));
      return { ok: false, why: 'full', shortKb: 0 };
    }
    log('restored ' + Object.keys(W).length + ' keys' + (rm.length ? ', removed ' + rm.length : '') + ' (' + Math.round(after * 2 / 1024) + 'KB)');
    return { ok: true, n: Object.keys(W).length, rm: rm.length };
  }
  function failText(r) { return r.why === 'addon' ? '애드온 설정 값 또는 세이브가 맞지 않아 되살리지 않았어요.' : r.why === 'toon4' ? '네 컷 보관본이 없거나 손상되어 되살리지 않았어요.' : r.why === 'full' ? '저장 공간이 모자라 되살리지 않았어요' + (r.shortKb ? ' (' + r.shortKb + ' KB 부족)' : '') + '. 지금 기록은 하나도 바뀌지 않았어요. 💾 백업 창의 "다른 세이브 정리"로 공간을 만든 뒤 다시 해 보세요.' : r.why === 'empty' ? '파일에 되살릴 야고비 기록이 없어요.' : '되살리지 못했어요.'; }

  // a backup file (.json, or .json.gz from the 야고비 백업 folder) → restore, after keeping the current save as "되살리기 직전"
  function readFile(f, cb) {
    var gz = /\.gz$/i.test(f.name || '');
    if (gz && typeof DecompressionStream === 'function') {
      try { new Response(f.stream().pipeThrough(new DecompressionStream('gzip'))).text().then(function (t) { cb(null, t); }, function () { cb('bad'); }); } catch (e) { cb('bad'); }
      return;
    }
    if (gz) return cb('bad');
    var rd = new FileReader(); rd.onload = function () { cb(null, rd.result); }; rd.onerror = function () { cb('bad'); }; rd.readAsText(f, 'utf-8');
  }
  // Do not overwrite a save until its local and parked records have an indexed undo copy.
  function beforeRestore(d, label, say, go) {
    var id = who(d).id, ids;
    function stop() { say('bad', '직전 기록을 백업하지 못해 되살리기를 멈췄어요. 저장 공간을 확인하고 다시 시도해 주세요.'); }
    function keep(old, pm) {
      if (!old) return stop();
      snap(d, 'undo', label, function (m, why) {
        if (!m && (why !== 'empty' || ids.length)) return stop();
        go(ids.indexOf(id) >= 0 ? pm : null);
      }, old);
    }
    if (!id) return go();
    try {
      var index = JSON.parse(localStorage.getItem('yagobi.park.idx') || '{}'); if (!index || typeof index !== 'object' || Array.isArray(index)) return stop();
      ids = Object.keys(index).filter(function (k) { return k === id || k.indexOf(id + '\u0002') === 0; }).sort();
    } catch (e) { return stop(); }
    if (!ids.length) return keep({});
    if (!Y.loadMod) return stop();
    Y.loadMod('park', function () {
      var pm = Y.mods.park; if (!pm) return stop();
      pm.seasonsOf(id, function (old) { keep(old, pm); }, ids);
    }, stop);
  }
  function fromFile(f, out) {
    var say = function (cls, t) { if (out) { out.className = 'diag-out ' + cls; out.textContent = t; } };
    say('', '⏳ 읽는 중…');
    readFile(f, function (err, text) {
      var data = null; if (!err) try { data = JSON.parse(text); } catch (e) { err = 'bad'; }
      if (err) return say('bad', '파일을 읽지 못했어요. 끝까지 받지 못했거나 손상된 파일이에요.');
      if (!data || data.app !== 'Yagobi' || !data.items) return say('bad', '야고비 백업 파일이 아니에요.');
      var d = Y.data && Y.data();
      delete data.items['yagobi.park.idx'];   // the local index must describe this PC's actual parked records
      var owner = data.kind === 'save' ? String(data.career || data.club || '') : null;
      var skip0 = scrubAddons(data.items,owner);
      Object.keys(data.park || {}).forEach(function (id) { var rec = data.park[id]; if (rec && rec.items) skip0 += scrubAddons(rec.items,owner === null ? id : ''); });
      toonFilter(data.items,who(d).id);
      Object.keys(data.park || {}).forEach(function (id) { if (data.park[id]) toonFilter(data.park[id].items,''); });
      // park-v1: other saves in the file (and the file's parked saves) go straight to the save warehouse, never onto the 10 MB desk
      var items = data.items, go0 = function () { apply(items, data.mdet, { allSaves:true, toon4:data.toon4, toon4Digest:data.toon4Digest }, function (r) { if (!r.ok) return say('bad', failText(r)); bcast(); say('ok', '✅ 기록 ' + r.n + '개를 되살렸어요' + (go0.pk ? ' (다른 세이브 ' + go0.pk + '개는 창고로)' : '') + skipText(skip0 + (r.addonSkip || 0)) + '. 잠시 뒤 화면을 새로 불러와요.'); setTimeout(function () { location.reload(); }, 1500); }); };
      var go = function () { if (!Y.loadMod) return go0(); Y.loadMod('park', function () { var m = window.YG.mods.park; if (!m) return go0(); var sp = m.split(data.items, d), pk = sp.park; Object.keys(data.park || {}).forEach(function (id) { var r = data.park[id]; if (!r || !r.items) return; var t = pk[id] = pk[id] || { items: {} }; Object.keys(r.items).forEach(function (k) { if (!(k in t.items)) t.items[k] = r.items[k]; }); });
        var pending = Object.keys(pk), protectedId = who(d).id || who(data).id;
        if (!pending.length) return go0();
        var others = pending.map(function (key) { return key.split('\u0002')[0]; }).filter(function (id, i, a) { return id && id !== protectedId && a.indexOf(id) === i; });
        function next() {
          if (others.length) return beforeRestore({ career: others.shift() }, '파일 되살리기 직전', say, next);
          items = sp.desk; m.importAll(pk, function (n) { go0.pk = n; go0(); });
        }
        next();
      }, function () { say('bad', '창고 기록을 확인하지 못해 되살리기를 멈췄어요.'); }); };
      beforeRestore(who(d).id ? d : data, '파일 되살리기 직전', say, go);
    });
  }
  function fromSnap(id, out, cb) {
    var m = idx().filter(function (x) { return x.id === id; })[0];
    var say = function (cls, t) { if (cls === 'bad' && cb) cb(); if (out) { out.className = 'diag-out ' + cls; out.textContent = t; } };
    if (!m) return say('bad', '이 백업을 찾지 못했어요.');
    say('', '⏳ 되살리는 중…');
    idbGet(id, function got(rec) {
      if (!rec || !rec.items) return say('bad', '백업 내용이 이 PC에 없어요 (브라우저 저장소가 비워졌어요). 야고비 백업 폴더의 파일로 되살려 주세요.');
      var w = { c: m.career === m.club ? '' : m.career, club: m.club, id: m.career };
      beforeRestore({ career: w.c, club: w.club, season: (Y.data && Y.data() || {}).season || m.season }, m.label + ' 되살리기 직전', say, function (pm) {
        apply(rec.items, rec.mdet, { replace: w, toon4:rec.toon4, toon4Digest:rec.toon4Digest }, function (r) {
          if (!r.ok) return say('bad', failText(r));
          function finish() {
            var seen = jget(SEA, {}), dn = Y.data && Y.data(); seen[m.career] = String(dn && (dn.career || dn.club) === m.career && dn.season || m.season); jput(SEA, seen);   // FM's season, so the restored records are not backed up again as a "new season"
            bcast();
            say('ok', '✅ ' + m.label + ' 상태로 되살렸어요 (기록 ' + r.n + '개' + skipText(r.addonSkip) + '). 잠시 뒤 화면을 새로 불러와요.');
            setTimeout(function () { location.reload(); }, 1500);
          }
          if (pm) pm.forget(w.id, finish); else finish();
        });
      });
    });
  }
  function saveFile(id, out) {
    var m = idx().filter(function (x) { return x.id === id; })[0]; if (!m) return;
    idbGet(id, function (rec) {
      if (!rec) { if (out) { out.className = 'diag-out bad'; out.textContent = '백업 내용이 이 PC에 없어요.'; } return; }
      var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(fileData(m, rec))], { type: 'application/json' }));
      a.download = 'Yagobi_백업_' + (m.club || 'save').replace(/[\\\/:*?"<>|]/g, ' ') + '_' + fileName(m) + '.json';
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      if (out) { out.className = 'diag-out ok'; out.textContent = '✅ 다운로드 폴더에 ' + a.download + ' 파일을 저장했어요.'; }
    });
  }
  // another save's records out of localStorage (its snapshot stays in IndexedDB and on disk)
  function forget(career, out) {
    var m = idx().filter(function (x) { return x.career === career; }).sort(function (a, b) { return b.at - a.at; })[0];
    var w = { c: m && m.club !== career ? career : '', club: m ? m.club : career, id: career };
    var d = Y.data && Y.data(); if (d && (d.career || d.club) === career) return;
    snap({ career: w.c, club: w.club, season: m ? m.season : '' }, 'manual', '정리 직전 전체', function (s) {
      if (!s) { if (out) { out.className = 'diag-out bad'; out.textContent = '먼저 백업하지 못해서 정리하지 않았어요.'; } return; }
      var ks = mineKeys(w), kb = 0; ks.forEach(function (k) { kb += k.length + (get(k) || '').length; try { localStorage.removeItem(k); } catch (e) { } });
      log('forgot ' + ks.length + ' keys of ' + String(career).slice(0, 30));
      if (out) { out.className = 'diag-out ok'; out.textContent = '✅ ' + (w.club || '세이브') + ' 기록 ' + ks.length + '개 (' + Math.round(kb * 2 / 1024) + ' KB)를 백업해 두고 비웠어요. 위 목록에서 언제든 되살릴 수 있어요.'; }
    });
  }

  // ── the 💾 window's section ──
  var KIND = { season: ['🗓️', '새 시즌'], first: ['🌱', '처음'], manual: ['✋', '직접'], undo: ['↩️', '되살리기 직전'] };
  function when(at) { var t = new Date(at); return t.getFullYear() + '.' + ('0' + (t.getMonth() + 1)).slice(-2) + '.' + ('0' + t.getDate()).slice(-2) + ' ' + ('0' + t.getHours()).slice(-2) + ':' + ('0' + t.getMinutes()).slice(-2); }
  function kbText(kb) { return kb >= 1024 ? (kb / 1024).toFixed(1) + ' MB' : kb + ' KB'; }
  function row(m) {
    var k = KIND[m.kind] || ['💾', m.kind];
    return '<li class="bka-row" data-id="' + esc(m.id) + '"><span class="bka-k k-' + esc(m.kind) + '" title="' + esc(k[1]) + '">' + k[0] + '</span>'
      + '<span class="bka-t"><b>' + esc(m.label || k[1]) + '</b><em>' + when(m.at) + ' · 이 세이브 기록 ' + m.n + '개 · ' + kbText(m.kb) + '</em></span>'
      + '<button type="button" class="bka-b" data-bk="file" title="이 백업을 .json 파일로 내려받아요">⬇︎</button>'
      + '<button type="button" class="bka-b go" data-bk="restore">되살리기</button></li>';
  }
  function section(box) {
    if (!box) return;
    var d = Y.data && Y.data(), cur = d ? String(d.career || d.club || '') : '', list = idx().sort(function (a, b) { return b.at - a.at; });
    var groups = {}, order = []; list.forEach(function (m) { if (!groups[m.career]) { groups[m.career] = []; order.push(m.career); } groups[m.career].push(m); });
    order.sort(function (a, b) { return (b === cur) - (a === cur); });
    var seen = jget(SEA, {}), size = {}; ST.sjKeys().forEach(function (k) { order.forEach(function (c) { var g = groups[c][0]; if (mine(k, { c: g.club !== c ? c : '', club: g.club })) size[c] = (size[c] || 0) + k.length + (get(k) || '').length; }); });
    var h = '<div class="bka-head"><b>⏱ 세이브별 자동 백업</b><span>새 시즌이 시작될 때마다 저절로 저장돼요' + (hostOk() ? ' · FM 세이브 폴더 옆 <code>야고비 백업</code>에도 파일로 남아요' : '') + '.</span>'
      + '<div class="bka-acts"><button type="button" class="diag-go" data-bk="now"' + (cur ? '' : ' disabled') + '>💾 지금 백업</button>' + (hostOk() ? '<button type="button" class="diag-go ghost" data-bk="folder">📂 백업 폴더</button>' : '') + '</div></div>';
    if (!order.length) h += '<p class="bka-empty">' + (B.fail ? '이 PC에서는 자동 백업을 쓸 수 없어요 (브라우저 저장소가 막혀 있어요). 아래 백업 파일 저장을 써 주세요.' : '아직 자동 백업이 없어요. 세이브를 불러오면 첫 백업이 만들어져요.') + '</p>';
    order.forEach(function (c) {
      var g = groups[c], isCur = c === cur, nm = g[0].club || canon(c).split('|')[0], kb = Math.round((size[c] || 0) * 2 / 1024);
      h += '<details class="bka-save' + (isCur ? ' cur' : '') + '"' + (isCur || order.length === 1 ? ' open' : '') + '><summary><b>' + esc(nm) + '</b>' + (isCur ? '<i class="bka-now">지금 세이브</i>' : '') + '<em>' + esc(seen[c] || g[0].season || '') + ' · 백업 ' + g.length + '개' + (kb ? ' · 저장 공간 ' + kbText(kb) : '') + '</em></summary>'
        + '<ol class="bka-list">' + g.map(row).join('') + '</ol>'
        + (!isCur && kb > 200 ? '<p class="bka-forget"><button type="button" class="diag-go ghost" data-bk="forget" data-c="' + esc(c) + '">🧹 다른 세이브 정리</button><span>이 세이브 기록(' + kbText(kb) + ')을 백업해 두고 저장 공간에서 비워요.</span></p>' : '') + '</details>';
    });
    h += '<em class="diag-out" id="bkaOut"></em>';
    box.innerHTML = h;
    var out = box.querySelector('#bkaOut'), arm = null;
    box.onclick = function (e) {
      var b = e.target.closest('[data-bk]'); if (!b || b.disabled) return;
      var act = b.getAttribute('data-bk'), r = b.closest('.bka-row'), id = r && r.getAttribute('data-id');
      if (act === 'file') return saveFile(id, out);
      if (act === 'folder') { try { window.chrome.webview.postMessage('bk:open'); } catch (x) { } return; }
      if (act === 'now') { b.disabled = true; snap(Y.data(), 'manual', '직접 백업 · ' + (Y.data().season || ''), function (m) { b.disabled = false; out.className = 'diag-out ' + (m ? 'ok' : 'bad'); out.textContent = m ? '✅ 이 세이브 기록 ' + m.n + '개를 백업했어요.' : '백업하지 못했어요.'; section(box); var o2 = box.querySelector('#bkaOut'); if (o2) { o2.className = out.className; o2.textContent = out.textContent; } }); return; }
      if (act === 'forget') { if (arm !== b) { arm = b; b.textContent = '한 번 더 누르면 정리'; setTimeout(function () { if (arm === b) { arm = null; b.textContent = '🧹 다른 세이브 정리'; } }, 4000); return; } arm = null; b.disabled = true; forget(b.getAttribute('data-c'), out); setTimeout(function () { section(box); }, 400); return; }
      if (act === 'restore') {
        if (arm !== b) { arm = b; b.textContent = '한 번 더 누르기'; b.classList.add('arm'); out.className = 'diag-out'; out.textContent = '↩️ 지금 기록은 "되살리기 직전"으로 따로 남아요. 한 번 더 누르면 되살려요.'; setTimeout(function () { if (arm === b) { arm = null; b.textContent = '되살리기'; b.classList.remove('arm'); } }, 4000); return; }
        arm = null; b.textContent = '되살리기'; b.classList.remove('arm');
        var buttons = box.querySelectorAll('[data-bk]:not(:disabled)');
        [].forEach.call(buttons, function (x) { x.disabled = true; });
        fromSnap(id, out, function () { [].forEach.call(buttons, function (x) { x.disabled = false; }); });
      }
    };
  }

  window.YG.mods.backup = { tick: tick, snap: snap, apply: apply, toonFile: toonFile, fromFile: fromFile, section: section, _write: write, _mine: mine };
})();
