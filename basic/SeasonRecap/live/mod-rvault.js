/* Yagobi — 🗄 시즌 보관함 (mod-rvault.js, season-vault-v1, jacob 12-23 "빈 곳만 채우기")
   The full recap of a finished season lived only in 'rvsnaps', a localStorage list cut to the last 8 seasons: from the 9th
   season on the oldest recap was gone for good. Here every finished season gets a row of its own in the record store
   (IndexedDB), gzipped, without a limit; 'rvsnaps' stays as it is (the last 8), so an older version still reads the same.
     yagobi.rvault.<career>          the list: id, season, club, place, points (small, read when 시즌 결산 opens)
     yagobi.rvault.<career>#<id>     one season: 'gz1:' + base64(gzip(JSON)), or 'raw:' + JSON where the browser cannot gzip
   Both keys carry the career id as a whole key part, so 💾 세이브별 백업 takes them along without a change there.
   Rules: copy, never move. A row counts only after it was read back unchanged. Nothing happens during a match.
   Runs at a season's end and when 시즌 결산 opens. An old-style page ('reviews') is kept only where no full recap exists. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || !Y.records || !Y.records.read || Y.mods.rvault) return;
  var R = Y.records, KEEP = 8, LISTS = {}, DOC = { k: '', v: null }, chain = Promise.resolve();

  function base(d) { return 'yagobi.rvault.' + ((d && (d.career || d.club)) || ''); }
  function rowKey(b, id) { return b + '#' + id; }
  function busyMatch() { var m = Y.state && Y.state.data && Y.state.data.liveMatch; m = m && m.match; return !!(m && m.live && !m.done); }
  function log(t) { try { Y.store.sjLog('vault: ' + t); } catch (e) { } }
  function sigOf(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return s.length + '/' + (h >>> 0); }

  async function pack(s) {
    if (typeof CompressionStream !== 'function') return 'raw:' + s;
    var b = new Uint8Array(await new Response(new Blob([s]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()), t = '';
    for (var i = 0; i < b.length; i += 32768) t += String.fromCharCode.apply(null, b.subarray(i, i + 32768));
    return 'gz1:' + btoa(t);
  }
  async function unpack(t) {
    if (typeof t !== 'string') return null;
    if (t.slice(0, 4) === 'raw:') return t.slice(4);
    if (t.slice(0, 4) !== 'gz1:') return null;
    var b = atob(t.slice(4)), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i);
    return new Response(new Blob([a]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
  }
  async function put(k, s) {
    var old = await R.read(k, true); if (old === s) return;
    if (!R.write(k, s, typeof old === 'string' ? old : undefined)) throw Error('store refused');
    await R.flush();
  }
  function tidy(a) { return Array.isArray(a) ? a.filter(function (x) { return x && x.id && x.season && x.sig; }) : []; }
  async function readList(b) {
    var raw = await R.read(b, true), a = [];
    // a damaged list is not written over as if it were empty
    if (typeof raw === 'string') a = tidy(JSON.parse(raw));
    return LISTS[b] = a;
  }

  // the numbers a season is known by; two copies that agree on them are the same season, the later one may only be fuller
  function facts(p) { var st = (p.d && p.d.status) || {}; return [st.position != null ? st.position : p.pos, st.points, st.played]; }
  function agree(a, b) { return a.every(function (v, i) { return v == null || b[i] == null || String(v) === String(b[i]); }); }
  function line(p, id, sig) {
    var d = p.d || {}, f = facts(p), o = { id: id, season: p.season, club: p.club || d.club || '', kind: p.d ? 'snap' : 'page', at: p.at || d.gameDate || '', sig: sig };
    if (f[0] != null) o.pos = f[0]; if (f[1] != null) o.points = f[1]; if (f[2] != null) o.played = f[2];
    if (d.division) o.division = d.division; if (p.title) o.title = p.title;
    return o;
  }
  async function store(b, list, p) {
    var text = JSON.stringify(p), sig = sigOf(text), id = p.id, had = null, n = 1;
    while ((had = list.filter(function (x) { return x.id === id; })[0])) {
      if (had.sig === sig) return false;
      if (had.kind === 'snap' && !p.d) return false;                                          // never a page over a full recap
      if (agree([had.pos, had.points, had.played], facts(p))) break;                          // same season, filled in later
      id = p.id + '~' + (++n);                                                                // other numbers: keep both
    }
    var k = rowKey(b, id); await put(k, await pack(text));
    if (await unpack(await R.read(k, true)) !== text) throw Error('readback differs');
    var row = line(p, id, sig), at = had ? list.indexOf(had) : -1;
    if (at < 0) list.push(row); else list[at] = row;
    if (DOC.k === k) DOC.k = '';
    return true;
  }

  // fresh: the list as it was just before the caller cut it (season end with a full localStorage)
  function sync(d, fresh) {
    var b = base(d), who = { career: d && d.career, club: d && d.club };
    if (b === 'yagobi.rvault.') return Promise.resolve([]);
    var run = async function () {
      if (busyMatch()) return LISTS[b] || [];
      var list = await readList(b), next = list.slice(), added = 0, bad = 0;
      var snaps = (fresh || []).concat(Y.loadJson(Y.careerKey(who, 'rvsnaps'), []) || []).filter(function (x) { return x && x.id && x.season && x.d; });
      var full = {}; snaps.forEach(function (x) { full[x.id] = 1; }); next.forEach(function (x) { if (x.kind === 'snap') full[x.id] = 1; });
      var pages = (Y.loadJson(Y.careerKey(who, 'reviews'), []) || []).filter(function (x) { return x && x.id && x.season && x.html && !full[x.id]; });
      for (var p of snaps.concat(pages)) {
        if (busyMatch()) break;   // the rest comes with the next opening
        try { if (await store(b, next, p)) added++; } catch (e) { bad++; log('season not kept: ' + String(e && e.message || e).slice(0, 60)); }
      }
      if (added) { await put(b, JSON.stringify(next)); log('kept ' + added + ' season(s), ' + next.length + ' in all'); }
      LISTS[b] = next;
      if (!bad) trim(who, next);
      return next;
    };
    chain = chain.then(run, run).catch(function (e) { log('stopped: ' + String(e && e.message || e).slice(0, 60)); return LISTS[b] || []; });
    return chain;
  }
  // back to the last 8 in localStorage, only for seasons whose row was read back
  function trim(who, list) {
    var k = Y.careerKey(who, 'rvsnaps'), a = Y.loadJson(k, []); if (!Array.isArray(a) || a.length <= KEEP) return;
    var safe = {}; list.forEach(function (x) { if (x.kind === 'snap') safe[x.sig] = 1; });
    var cut = a.length - KEEP, out = a.filter(function (x, i) { return i >= cut || !safe[sigOf(JSON.stringify(x))]; });
    if (out.length < a.length) Y.saveJson(k, out);
  }

  // the list, at once when it is in memory; else null, and ready() is called when it is
  function rows(d, ready) {
    var b = base(d); if (LISTS[b]) return LISTS[b];
    if (!rows.wait) rows.wait = {};
    if (rows.wait[b]) { if (ready) rows.wait[b].push(ready); return null; }
    var w = rows.wait[b] = ready ? [ready] : [];
    sync(d).then(function () { delete rows.wait[b]; if (!LISTS[b]) LISTS[b] = []; w.forEach(function (f) { try { f(); } catch (e) { } }); });
    return null;
  }
  // one season, opened: only the last one stays in memory. undefined = being read, null = cannot be read
  function open(d, id, ready) {
    var k = rowKey(base(d), id); if (DOC.k === k) return DOC.v;
    DOC = { k: k, v: undefined }; var mine = DOC;
    R.read(k, true).then(unpack).then(function (s) {
      var row = (LISTS[base(d)] || []).filter(function (x) { return x.id === id; })[0];
      if (!s || (row && row.sig !== sigOf(s))) throw Error('damaged row');
      mine.v = JSON.parse(s);
    }).catch(function (e) { mine.v = null; log('season not opened: ' + String(e && e.message || e).slice(0, 60)); }).then(function () { if (DOC === mine && ready) ready(); });
    return undefined;
  }
  Y.mods.rvault = { sync: sync, rows: rows, open: open };
})();
