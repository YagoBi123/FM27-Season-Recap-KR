/* Yagobi — 📦 세이브 창고 (mod-park.js, park-v1, jacob 2026-12-05 "저장공간을 늘리거나 파일을 여러개로").
   localStorage is ~10 MB per origin (WebView2's fixed limit). Every save used to keep all its records there, so a PC with a
   few test saves filled it (12-05: 9.7 MB) and saves started to fail. Now only the save being played sits in localStorage;
   every other save waits in IndexedDB ('yagobi-park', hundreds of MB), one record per save.
   - park: copy the save's keys to the db → read them back and compare → only then remove them from localStorage.
     A key that changed meanwhile stays where it is. Never during a match (app.js only calls this when no match is on).
   - restore: when FM loads a parked save, app.js holds its data ticks until the keys are back (well under a second).
     Before that every other save is parked first, so the desk has room.
   - The wallet (fanclub), backups, photos and settings never move.
   Loaded only when there is something to park or bring back. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || !Y.store) return;
  var ST = Y.store, IDX = 'yagobi.park.idx';
  var P = { db: null, wait: [], fail: false, busy: false };
  // keys that never move: backups, this module's index, photos, live feeds, the wallet, cross-save links, settings without a save
  var SKIP = /^yagobi\.(bk\.|park\.|mig|coach\.photo|yphoto\.|cofeed$|fcfeed$|fcstate$|fanclub\.|linkseen\.|shopall)/;
  // families written as careerKey(d, x) = 'yagobi.x.' + career: the suffix is a save id
  var FAM = ['matches', 'cards', 'scpool', 'training', 'aipc', 'press', 'fanvote', 'signings', 'scworld', 'scobs', 'slprof', 'scout', 'slxp', 'desk10', 'slxr', 'slxg', 'xcart', 'xdl', 'pval'];

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function log(t) { try { ST.sjLog('park: ' + t); } catch (e) { } }
  function idx() { try { var o = JSON.parse(get(IDX) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function setIdx(o) { try { if (Object.keys(o).length) localStorage.setItem(IDX, JSON.stringify(o)); else localStorage.removeItem(IDX); } catch (e) { } try { ST.pkReset(); } catch (e) { } }

  function db(cb) {
    if (P.db) return cb(P.db); if (P.fail) return cb(null);
    P.wait.push(cb); if (P.wait.length > 1) return;
    var done = function (d) { var w = P.wait; P.wait = []; w.forEach(function (f) { try { f(d); } catch (e) { } }); };
    var to = setTimeout(function () { if (!P.db) { P.fail = true; log('db no answer in 5s'); done(null); } }, 5000);
    try {
      var rq = indexedDB.open('yagobi-park', 1);
      rq.onupgradeneeded = function () { try { if (!rq.result.objectStoreNames.contains('save')) rq.result.createObjectStore('save'); } catch (e) { } };
      rq.onsuccess = function () { clearTimeout(to); if (P.fail) { try { rq.result.close(); } catch (e) { } return; } P.db = rq.result; try { P.db.onversionchange = function () { try { P.db.close(); } catch (e) { } P.db = null; }; } catch (e) { } done(P.db); };
      rq.onerror = rq.onblocked = function () { clearTimeout(to); P.fail = true; log('db open failed ' + String(rq.error && rq.error.name || 'blocked')); done(null); };
    } catch (e) { clearTimeout(to); P.fail = true; log('db unavailable'); done(null); }
  }
  function dbGet(id, cb) { db(function (d) { if (!d) return cb(null, true); try { var rq = d.transaction('save', 'readonly').objectStore('save').get(id); rq.onsuccess = function () { cb(rq.result || null); }; rq.onerror = function () { cb(null, true); }; } catch (e) { cb(null, true); } }); }
  function dbPut(id, rec, cb) { db(function (d) { if (!d) return cb(false); try { var tx = d.transaction('save', 'readwrite'); tx.objectStore('save').put(rec, id); tx.oncomplete = function () { cb(true); }; tx.onerror = tx.onabort = function () { log('put failed ' + String(tx.error && tx.error.name || '')); cb(false); }; } catch (e) { cb(false); } }); }
  function dbDel(id, cb) { db(function (d) { if (!d) return cb && cb(false); try { var tx = d.transaction('save', 'readwrite'); tx.objectStore('save')['delete'](id); tx.oncomplete = function () { if (cb) cb(true); }; tx.onerror = tx.onabort = function () { if (cb) cb(false); }; } catch (e) { if (cb) cb(false); } }); }
  function dbAll(cb) { db(function (d) { if (!d) return cb([]); var out = []; try { var cu = d.transaction('save', 'readonly').objectStore('save').openCursor(); cu.onsuccess = function () { var c = cu.result; if (c) { out.push([String(c.key), c.value]); c['continue'](); } else cb(out); }; cu.onerror = function () { cb(out); }; } catch (e) { cb(out); } }); }

  // the save id only as a whole key part ('.id', '.id|…', '.club.id', '.id#n'), as in mod-backup
  function part(k, id) {
    if (k.indexOf('yagobi.scobs.') === 0) return k === 'yagobi.scobs.' + id;
    if (k.indexOf('yagobi.slprof.') === 0) return k === 'yagobi.slprof.' + id;
    if (k.indexOf('yagobi.scout.') === 0) return k === 'yagobi.scout.' + id;
    if (k.indexOf('yagobi.slxp.') === 0) return k === 'yagobi.slxp.' + id;
    if (k.indexOf('yagobi.desk10.') === 0) return k === 'yagobi.desk10.' + id;
    if (k.indexOf('yagobi.slxr.') === 0) return k === 'yagobi.slxr.' + id;
    if (k.indexOf('yagobi.slxg.') === 0) return k === 'yagobi.slxg.' + id;
    for (var i = k.indexOf(id); i > 0; i = k.indexOf(id, i + 1)) { var a = k.charAt(i - 1), z = k.charAt(i + id.length); if ((a === '.' || a === '|') && (z === '' || z === '|' || z === '.' || z === '#')) return true; }
    return false;
  }
  // save ids found in localStorage: real FM career ids only ('"NAME"|country - date'), never the one being played
  function others(cur, club, keys) {
    var seen = {};
    (keys || ST.sjKeys()).forEach(function (k) { for (var i = 0; i < FAM.length; i++) { var p = 'yagobi.' + FAM[i] + '.'; if (k.indexOf(p) === 0) { var id = k.slice(p.length); if (id.indexOf('|') > 0 && id.length > 6) seen[id] = 1; return; } } });
    return Object.keys(seen).filter(function (id) { return id !== cur && id !== club && !(cur && (id.indexOf(cur) >= 0 || cur.indexOf(id) >= 0)); });
  }
  function keysOf(id, cur, club) {
    return ST.sjKeys().filter(function (k) { return k.indexOf('yagobi.') === 0 && !SKIP.test(k) && part(k, id) && !(cur && part(k, cur)) && !(!cur && club && part(k, club)); });
  }

  // park-v2 (12-05): seasons of the save being played that are 2+ seasons old go to the db too, one record per season
  // (id = career + SEP + season). FM loading an older save of that season brings them back the same way as a parked save.
  var SEP = '\u0002';
  function seaOf(k) { if (/^yagobi\.(scobs|slxp|slxr|slxg|desk10|slprof|scout)\./.test(k)) return ''; var m = /[|.](\d{4}(?:\/\d{2,4})?)$/.exec(k); return m ? m[1] : ''; }
  function oldSeasons(cur, now) {
    if (!cur || !now) return [];
    var by = {};
    ST.sjKeys().forEach(function (k) { if (k.indexOf('yagobi.') !== 0 || SKIP.test(k) || !part(k, cur)) return; var s = seaOf(k); if (s && s !== now) (by[s] = by[s] || []).push(k); });
    // keep this season and the one before it on the desk (the season change still writes the old one for a while)
    var keep = Object.keys(by).concat([now]).sort(); keep = keep.slice(keep.indexOf(now) - 1 < 0 ? 0 : keep.indexOf(now) - 1);
    return Object.keys(by).filter(function (s) { return s < now && keep.indexOf(s) < 0; }).sort().map(function (s) { return { s: s, keys: by[s] }; });
  }
  // one save → db, checked, then out of localStorage
  function parkOne(id, cur, club, cb, given) {
    var ks = given || keysOf(id, cur, club); if (!ks.length) return cb(0);
    var items = {}, ch = 0; ks.forEach(function (k) { var v = get(k); if (v != null) { items[k] = v; ch += k.length + v.length; } });
    dbGet(id, function (old, bad) {
      if (bad) return cb(-1);
      // a save parked before and partly back (a key written later): merge, the newer localStorage value wins
      var all = {}; if (old && old.items) Object.keys(old.items).forEach(function (k) { all[k] = old.items[k]; });
      Object.keys(items).forEach(function (k) { all[k] = items[k]; });
      var rec = { v: 1, id: id, items: all, at: Date.now(), n: Object.keys(all).length };
      dbPut(id, rec, function (ok) {
        if (!ok) return cb(-1);
        dbGet(id, function (back) {
          if (!back || !back.items) { log('verify failed ' + id.slice(0, 30)); return cb(-1); }
          var moved = 0, kb = 0;
          Object.keys(items).forEach(function (k) {
            if (back.items[k] !== items[k]) return;            // not the same in the db: keep it here
            if (get(k) !== items[k]) return;                   // changed meanwhile: keep it here (parked again next time)
            try { localStorage.removeItem(k); moved++; } catch (e) { }
            try { var MD = ST.MD; if (MD && MD.c) delete MD.c[k]; } catch (e) { }
          });
          Object.keys(all).forEach(function (k) { kb += k.length + all[k].length; });
          var I = idx(); I[id] = { at: Date.now(), n: rec.n, kb: Math.max(1, Math.round(kb * 2 / 1024)), name: String(id.split('|')[0] || '').replace(/^"|"$/g, '').slice(0, 60) }; if (given) I[id].sea = 1; setIdx(I);
          cb(moved, Math.round(ch * 2 / 1024));
        });
      });
    });
  }
  function parkAll(d, cb, but) {
    var cur = String(d && d.career || ''), club = String(d && d.club || '');
    if (ST.pkOff && ST.pkOff()) return cb && cb(0);   // mod-unpark.js: nothing is parked
    if (P.busy) return cb && cb(0); P.busy = true;
    var list = others(cur, club).filter(function (id) { return id !== but; }), t0 = Date.now(), z0 = ST.sjSize().kb, n = 0, i = 0;
    var fin = function () { P.busy = false; if (n) log('parked ' + n + ' keys (' + list.length + ' saves, ' + sl.length + ' old seasons), ' + z0 + 'KB -> ' + ST.sjSize().kb + 'KB in ' + (Date.now() - t0) + 'ms'); if (cb) cb(n); };
    var sl = but ? [] : oldSeasons(cur, String(d && d.season || '')), j = 0;
    var nextSea = function () { if (j >= sl.length) return fin(); var x = sl[j++]; parkOne(cur + SEP + x.s, cur, club, function (m) { if (m > 0) n += m; nextSea(); }, x.keys); };
    var next = function () {
      if (i >= list.length) return nextSea();
      var id = list[i++]; parkOne(id, cur || but || '', club, function (m) { if (m > 0) n += m; next(); });
    };
    next();
  }
  // FM loaded a parked save: clear the desk (park the others), then put this save's keys back
  function restore(d, cb) {
    var id = String(d && d.career || ''); if (!id) return cb(true);
    var sid = id + SEP + String(d.season || '');
    if (!idx()[id] && idx()[sid]) return putBack(sid, cb);
    var t0 = Date.now();
    P.busy = false;   // a park pass from before the switch must not hold this up
    parkAll({ career: id, club: d.club }, function () {
      putBack(id, cb);
    }, id);
  }
  function putBack(id, cb) {
    var t0 = Date.now();
      dbGet(id, function (rec, bad) {
        if (bad) { log('restore: db unreadable for ' + id.slice(0, 30)); return cb(false); }
        var I = idx();
        if (!rec || !rec.items) { delete I[id]; setIdx(I); return cb(true); }
        var put = 0, kept = 0, fail = 0;
        Object.keys(rec.items).sort(function (a, b) { return rec.items[a].length - rec.items[b].length; }).forEach(function (k) {
          var v = rec.items[k], now = get(k);
          // something wrote this key while the save was parked (only a window that did not wait): keep it unless it is
          // much smaller than the parked one (a fresh, empty store)
          if (now != null && now.length >= v.length * 0.5) { kept++; return; }
          try { localStorage.setItem(k, v); put++; } catch (e) { fail++; }
        });
        if (fail) { log('restore: ' + fail + ' keys did not fit (' + ST.sjSize().kb + 'KB), save stays parked'); return cb(false); }
        dbDel(id, function () { var J = idx(); delete J[id]; setIdx(J); log('restored ' + put + ' keys' + (kept ? ' (' + kept + ' newer here)' : '') + ' of ' + id.replace(SEP, ' · ').slice(0, 40) + ' in ' + (Date.now() - t0) + 'ms'); cb(true); });
      });
  }
  // the old seasons of one save (for its per-save snapshot): { key: value }
  function seasonsOf(career, cb) { var ids = Object.keys(idx()).filter(function (k) { return k.indexOf(career + SEP) === 0; }), out = {}, i = 0;
    var next = function () { if (i >= ids.length) return cb(out); dbGet(ids[i++], function (r) { if (r && r.items) Object.keys(r.items).forEach(function (k) { if (!(k in out)) out[k] = r.items[k]; }); next(); }); }; next(); }
  // unpark (rollback / PC test kit): every parked save and season back onto the desk, smallest first; what does not fit stays
  function restoreAll(cb) {
    var I = idx(), ids = Object.keys(I).sort(function (a, b) { return (I[a].kb || 0) - (I[b].kb || 0); }), i = 0, ok = 0, left = [], t0 = Date.now();
    var next = function () {
      if (i >= ids.length) { log('unpark: ' + ok + ' back, ' + left.length + ' stay' + (left.length ? ' (' + left.map(function (x) { return x.replace(SEP, ' · ').slice(0, 30); }).join(', ') + ')' : '') + ', ' + ST.sjSize().kb + 'KB in ' + (Date.now() - t0) + 'ms'); if (cb) cb(ok, left); return; }
      var id = ids[i++]; putBack(id, function (r) { if (r) ok++; else left.push(id); next(); });
    };
    next();
  }
  // 💾 백업 file: every parked save goes in too
  function exportAll(cb) { dbAll(function (rows) { var o = {}; rows.forEach(function (r) { if (r[1] && r[1].items) o[r[0]] = r[1]; }); cb(o); }); }
  // 💾 백업 file restore: parked saves of the file go straight to the db (merged, the file wins), never onto the desk
  function importAll(park, cb) {
    var ids = Object.keys(park || {}), i = 0, n = 0;
    var next = function () {
      if (i >= ids.length) return cb(n);
      var id = ids[i++], rec = park[id]; if (!rec || !rec.items) return next();
      dbGet(id, function (old) {
        var all = {}; if (old && old.items) Object.keys(old.items).forEach(function (k) { all[k] = old.items[k]; });
        Object.keys(rec.items).forEach(function (k) { all[k] = rec.items[k]; });
        dbPut(id, { v: 1, id: id, items: all, at: Date.now(), n: Object.keys(all).length }, function (ok) { if (ok) { n++; var I = idx(), kb = 0; Object.keys(all).forEach(function (k) { kb += k.length + all[k].length; }); I[id] = { at: Date.now(), n: Object.keys(all).length, kb: Math.max(1, Math.round(kb * 2 / 1024)), name: String(id.split('|')[0] || '').replace(/^"|"$/g, '').slice(0, 60) }; setIdx(I); } next(); });
      });
    };
    next();
  }
  // a backup file's items: this save and global keys stay for the desk; other saves' keys go to the db as parked saves
  function split(items, d) {
    var cur = String(d && d.career || ''), club = String(d && d.club || ''), ks = Object.keys(items || {}), ids = others(cur, club, ks), desk = {}, park = {};
    ks.forEach(function (k) {
      var id = null; if (!SKIP.test(k) && !(cur && part(k, cur))) for (var i = 0; i < ids.length; i++) if (part(k, ids[i])) { id = ids[i]; break; }
      if (id) ((park[id] = park[id] || { items: {} }).items[k] = items[k]); else desk[k] = items[k];
    });
    return { desk: desk, park: park };
  }
  // a per-save snapshot of a parked save is being restored: the snapshot replaces it, so the parked copy goes
  function forget(id, cb) { dbDel(id, function () { var I = idx(); delete I[id]; setIdx(I); if (cb) cb(); }); }

  window.YG.mods.park = { park: parkAll, restore: restore, exportAll: exportAll, importAll: importAll, forget: forget, split: split, restoreAll: restoreAll, seasonsOf: seasonsOf, _old: oldSeasons, _others: others, _keysOf: keysOf };
})();
