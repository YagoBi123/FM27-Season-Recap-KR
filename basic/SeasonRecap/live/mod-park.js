/* park-v1. Whole saves use string keys, active record rows use array keys.
   Keep the local source until every parked value reads back unchanged. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || !Y.store) return;
  var ST = Y.store, R = Y.records, IDX = 'yagobi.park.idx';
  var P = { busy: false };
  var SKIP = /^yagobi\.(bk\.|park\.|mig|coach\.photo|yphoto\.|cofeed$|fcfeed$|fcstate$|fanclub\.|fcstory\.|fcused\.|fcjoin(?:\.|$)|late7(?:\.|$)|linkseen\.|shopall)/;
  var FAM = ['matches', 'cards', 'scpool', 'training', 'aipc', 'press', 'fanvote', 'signings', 'scworld', 'scobs', 'slprof', 'scout', 'slxp', 'desk10', 'slxr', 'slxg', 'xcart', 'xdl', 'pval', 'winsquad'];

  function get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function log(t) { try { ST.sjLog('park: ' + t); } catch (e) { } }
  function idx() { try { var o = JSON.parse(get(IDX) || '{}'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
  function setIdx(o) {
    try {
      if (Object.keys(o).length) localStorage.setItem(IDX, JSON.stringify(o));
      else localStorage.removeItem(IDX);
      ST.pkReset(); return true;
    } catch (_) { log('index unavailable'); return false; }
  }
  function dbGet(id, cb) {
    var q;
    R.saves('readonly', function (st) { q = st.get(id); }).then(function () { cb(q.result || null); }, function () { cb(null, true); });
  }
  function dbDel(id, cb, expected) {
    R.saves('readwrite', function (st, guard) {
      var q = st.get(id);
      q.onsuccess = guard(function () {
        if (expected && JSON.stringify(expected) !== JSON.stringify(q.result)) throw Error('save changed');
        st.delete(id);
      });
    }).then(function () { cb(true); }, function () { cb(false); });
  }
  // the save id only as a whole key part ('.id', '.id|…', '.club.id', '.id#n'), as in mod-backup
  function part(k, id) {
    // Keep the same save boundaries as snapshots, including names with dots.
    var p = /^yagobi\.(scobs|slprof|scout|slxp|desk10|slxr|slxg|oneq|saga|fanlines|memo|tactic|matches|matchlog|gshot|gpath4|winsquad)\./.exec(k);
    if (p) return k === p[0] + id;
    p = /^yagobi\.(clubgoal|donmission|fcwords|fcyearlife|goalart)\./.exec(k);
    if (p) return k.startsWith(p[0]+id+'.');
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
    return ST.sjKeys().filter(function (k) { return k.indexOf('yagobi.') === 0 && !R.owns(k) && !SKIP.test(k) && part(k, id) && !(cur && part(k, cur)) && !(!cur && club && part(k, club)); });
  }

  // Old seasons use career + SEP + season.
  var SEP = '\u0002';
  function seaOf(k) { if (/^yagobi\.(scobs|slxp|slxr|slxg|desk10|slprof|scout|winsquad)\./.test(k)) return ''; var m = /[|.](\d{4}(?:\/\d{2,4})?)$/.exec(k); return m ? m[1] : ''; }
  function oldSeasons(cur, now) {
    if (!cur || !now) return [];
    var by = {};
    ST.sjKeys().forEach(function (k) { if (k.indexOf('yagobi.') !== 0 || R.owns(k) || SKIP.test(k) || !part(k, cur)) return; var s = seaOf(k); if (s && s !== now) (by[s] = by[s] || []).push(k); });
    // keep this season and the one before it on the desk (the season change still writes the old one for a while)
    var keep = Object.keys(by).concat([now]).sort(); keep = keep.slice(keep.indexOf(now) - 1 < 0 ? 0 : keep.indexOf(now) - 1);
    return Object.keys(by).filter(function (s) { return s < now && keep.indexOf(s) < 0; }).sort().map(function (s) { return { s: s, keys: by[s] }; });
  }
  // one save → db, checked, then out of localStorage
  function parkOne(id, cur, club, cb, given) {
    var ks = given || keysOf(id, cur, club); if (!ks.length) return cb(0);
    var items = {}, ch = 0; ks.forEach(function (k) { var v = get(k); if (v != null) { items[k] = v; ch += k.length + v.length; } });
    var part = Object.create(null); part[id] = {items: items};
    importAll(part, function (n) {
      if (n !== 1) return cb(-1);
      dbGet(id, function (back) {
        if (!back || !back.items) return cb(-1);
        var moved = 0;
        Object.keys(items).forEach(function (k) {
          if (back.items[k] !== items[k] || get(k) !== items[k]) return;
          try { localStorage.removeItem(k); moved++; } catch (_) {}
        });
        cb(moved, Math.round(ch * 2 / 1024));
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
    P.busy = false;   // a park pass from before the switch must not hold this up
    parkAll({ career: id, club: d.club }, function () {
      putBack(id, cb);
    }, id);
  }
  function putBack(id, cb) {
    var t0 = Date.now();
      dbGet(id, function (rec, bad) {
        if (bad) { log('restore: db unreadable for ' + id.slice(0, 30)); return cb(false); }
        if (!rec || !rec.items) { log('missing parked save'); return cb(false); }
        var put = 0, kept = 0, fail = 0, shelf = {};
        Object.keys(rec.items).sort(function (a, b) { return rec.items[a].length - rec.items[b].length; }).forEach(function (k) {
          var v = rec.items[k], now = get(k);
          if (R.owns(k)) { shelf[k] = v; return; }
          if (now != null) {
            if (now !== v) shelf['yagobi.recovery.' + Date.now() + '.' + k] = v;
            kept++; return;
          }
          try { localStorage.setItem(k, v); put++; } catch (e) { fail++; }
        });
        if (fail) { log('restore: ' + fail + ' keys did not fit (' + ST.sjSize().kb + 'KB), save stays parked'); return cb(false); }
        R.adopt(shelf).then(function () {
          dbDel(id, function (ok) { if (!ok) return cb(false); var J = idx(); delete J[id]; setIdx(J); log('restored ' + put + ' keys' + (kept ? ' (' + kept + ' newer here)' : '') + ' of ' + id.replace(SEP, ' · ').slice(0, 40) + ' in ' + (Date.now() - t0) + 'ms'); cb(true); }, rec);
        }, function () { log('restore verification failed, kept the parked copy'); cb(false); });
      });
  }
  // the old seasons of one save (for its per-save snapshot): { key: value }
  function seasonsOf(career, cb) { var ids = Object.keys(idx()).filter(function (k) { return k.indexOf(career + SEP) === 0; }), out = {}, i = 0;
    var next = function () { if (i >= ids.length) return cb(out); dbGet(ids[i++], function (r) { if (!r || !r.items) return cb(null); Object.keys(r.items).forEach(function (k) { if (!(k in out)) out[k] = r.items[k]; }); next(); }); }; next(); }
  function restoreAll(cb) {
    var I = idx(), ids = Object.keys(I).sort(function (a, b) { return (I[a].kb || 0) - (I[b].kb || 0); }), i = 0, ok = 0, left = [], t0 = Date.now();
    var next = function () {
      if (i >= ids.length) { log('unpark: ' + ok + ' back, ' + left.length + ' stay' + (left.length ? ' (' + left.map(function (x) { return x.replace(SEP, ' · ').slice(0, 30); }).join(', ') + ')' : '') + ', ' + ST.sjSize().kb + 'KB in ' + (Date.now() - t0) + 'ms'); if (cb) cb(ok, left); return; }
      var id = ids[i++]; putBack(id, function (r) { if (r) ok++; else left.push(id); next(); });
    };
    next();
  }
  // Array keys are the active record shelf, exported through R.visit().
  function exportAll(cb) {
    var out = Object.create(null);
    R.saves('readonly', function (st, guard) {
      var q = st.openCursor(IDBKeyRange.upperBound([], true));
      q.onsuccess = guard(function () {
        var c = q.result;
        if (!c) return;
        if (!c.value || !c.value.items) throw Error('invalid parked save');
        out[c.key] = c.value;
        c.continue();
      });
    }).then(function () { cb(out); }, function () { cb(null); });
  }
  // Read, merge and verify all saves in a single transaction. Never commit a
  // partial import on a cursor/put failure, or replace a save from a stale read.
  function importAll(park, cb) {
    var ids = Object.keys(park || {}), meta = Object.create(null), before = Object.create(null), prior;
    // The file importer also writes desk and active rows. If those fail, roll
    // back just the touched park rows unless another writer has changed them.
    async function undo() {
      await R.saves('readwrite', function (st, guard) {
        ids.forEach(function (id) {
          var q = st.get(id);
          q.onsuccess = guard(function () {
            var row = q.result, expected = Object.assign(Object.create(null), before[id] && before[id].items, park[id].items);
            if (!row || row.at !== meta[id].at || JSON.stringify(row.items) !== JSON.stringify(expected)) throw Error('park changed');
            if (before[id]) st.put(before[id], id); else st.delete(id);
          });
        });
      });
      var index = idx();
      ids.forEach(function (id) {
        if (!index[id] || index[id].at !== meta[id].at) return;
        if (prior[id]) index[id] = prior[id]; else delete index[id];
      });
      if (!setIdx(index)) throw Error('park index rollback failed');
    }
    R.saves('readwrite', function (st, guard) {
      ids.forEach(function (id) {
        var q = st.get(id);
        q.onsuccess = guard(function () {
          var rec = park[id]; before[id] = q.result;
          if (!rec || !rec.items || q.result && !q.result.items) throw Error('invalid parked save');
          var items = Object.assign(Object.create(null), q.result && q.result.items, rec.items);
          var keys = Object.keys(items), kb = 0, at = Date.now();
          keys.forEach(function (k) {
            if (typeof items[k] !== 'string' || !k.startsWith('yagobi.')) throw Error('invalid parked key');
            kb += k.length + items[k].length;
          });
          st.put({ v: 1, id: id, items: items, at: at, n: keys.length }, id);
          var check = st.get(id);
          check.onsuccess = guard(function () {
            var row = check.result;
            if (!row || Object.keys(row.items).length !== keys.length || keys.some(function (k) { return items[k] !== row.items[k]; })) throw Error('park verification failed');
            meta[id] = { at: at, n: keys.length, kb: Math.max(1, Math.round(kb / 512)), name: id.split('|')[0].replace(/^"|"$/g, '').slice(0, 60) };
            if (id.indexOf(SEP) >= 0) meta[id].sea = 1;
          });
        });
      });
    }).then(function () {
      prior = idx();
      if (!setIdx(Object.assign(Object.create(null), prior, meta))) return undo().then(function () { cb(null); }, function () { cb(null); });
      cb(ids.length, undo);
    }, function () { cb(null); });
  }
  // a backup file's items: this save and global keys stay for the desk; other saves' keys go to the db as parked saves
  function split(items, d) {
    var cur = String(d && d.career || ''), club = String(d && d.club || ''), ks = Object.keys(items || {}), ids = others(cur, club, ks), desk = {}, park = {};
    ks.forEach(function (k) {
      var id = null; if (!R.owns(k) && !SKIP.test(k) && !(cur && part(k, cur))) for (var i = 0; i < ids.length; i++) if (part(k, ids[i])) { id = ids[i]; break; }
      if (id) ((park[id] = park[id] || { items: {} }).items[k] = items[k]); else desk[k] = items[k];
    });
    return { desk: desk, park: park };
  }
  // a per-save snapshot of a parked save is being restored: the snapshot replaces it, so the parked copy goes
  function forget(id, cb) { dbDel(id, function (ok) { if (ok) { var I = idx(); delete I[id]; setIdx(I); } if (cb) cb(ok); }); }

  window.YG.mods.park = { park: parkAll, restore: restore, exportAll: exportAll, importAll: importAll, forget: forget, split: split, restoreAll: restoreAll, seasonsOf: seasonsOf, _old: oldSeasons, _others: others, _keysOf: keysOf };
})();
