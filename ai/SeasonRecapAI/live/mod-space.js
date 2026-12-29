/* 공간 싸움. The existing 2D request is the sole collector. Only an open view
   asks for the map renderer. Reports never walk the match point histories. */
(function (Y) {
  'use strict';
  if (!Y?.mods || Y.mods.space) return;
  const day = v => String(v || '').slice(0, 10);
  const clean = v => Y.cleanName(String(v || ''));
  const key = r => [day(r.date), clean(r.home), clean(r.away)].join('|');
  const career = d => Y.careerKey(d, '');
  const enabled = () => !Y.popOn || Y.popOn('space') && Y.popOn('gclip');
  const current = d => {
    const live = Y.data?.();
    return !live || career(live) === career(d) && (!day(live.gameDate) || day(d.gameDate) <= day(live.gameDate));
  };
  const allowed = d => !Y.isHelper && enabled() && current(d);
  const visible = (d, mk) => !!mk && (!day(d.gameDate) || mk.slice(0, 10) <= day(d.gameDate));
  const roster = list => {
    const names = {};
    for (const p of list || []) {
      const no = +(p?.no || p?.num);
      if (Number.isInteger(no) && no > 0 && no < 1296 && p.name) names[no] = clean(p.name);
    }
    return names;
  };

  // A separate object store keeps raw pictures out of season queries. Each
  // summary has a binary payload of at most 1000 bytes including its run ID.
  let opened;
  function database() {
    if (opened) return opened;
    opened = new Promise((resolve, reject) => {
      const q = indexedDB.open('yagobi-space', 1);
      q.onupgradeneeded = () => {
        if (Y.isHelper) { q.transaction.abort(); return; }
        const raw = q.result.createObjectStore('raw', { keyPath: ['ck', 'mk'] });
        raw.createIndex('seen', ['ck', 'at']);
        q.result.createObjectStore('summary');
      };
      q.onblocked = q.onerror = () => reject(q.error || new Error('space database'));
      q.onsuccess = () => {
        const db = q.result;
        db.onversionchange = () => { db.close(); opened = null; };
        resolve(db);
      };
    });
    opened.catch(() => { opened = null; });
    return opened;
  }
  async function transaction(mode, fn) {
    if (mode === 'readwrite' && Y.isHelper) return;
    const db = await database();
    return new Promise((resolve, reject) => {
      const t = db.transaction(['raw','summary'], mode);
      t.onabort = t.onerror = () => reject(t.error || new Error('space transaction'));
      try {
        const result = fn(t.objectStore('raw'), t.objectStore('summary'));
        t.oncomplete = () => resolve(result?.());
      } catch (e) { t.abort(); reject(e); }
    });
  }
  function prune(raw, ck) {
    const q = raw.index('seen').getAllKeys(IDBKeyRange.bound([ck, 0], [ck, Number.MAX_SAFE_INTEGER]));
    q.onsuccess = () => {
      for (let i = 0; i < q.result.length - 20; ++i) raw.delete(q.result[i]);
    };
  }

  // Little-endian: status, count, run, five uint32 lanes, optionally the
  // five percentages and 294 grid bytes, then shirt, count and sum in dm.
  // A long name can be looked up again on the report. Never truncate UTF-8.
  const encoder = new TextEncoder(), decoder = new TextDecoder();
  function pack(run, info) {
    const bytes = new Uint8Array(1000), v = new DataView(bytes.buffer);
    const token = encoder.encode(run);
    if (!token.length || token.length > 128) throw new RangeError('space run');
    bytes[0] = info.grid ? 1 : 0;
    bytes[1] = info.n; bytes[2] = token.length;
    bytes.set(token, 3);
    let i = 3 + token.length;
    for (const b of info.ball) { v.setUint32(i, b, true); i += 4; }
    if (info.grid) {
      if (info.grid.length !== 294 || info.open.length !== 5) throw new RangeError('space grid');
      for (const n of info.open) bytes[i++] = Math.round(n);
      bytes.set(info.grid, i); i += 294;
    }
    const players = info.players || [];
    bytes[i++] = players.length;
    let left = bytes.length - i - players.length * 6;
    for (const p of players) {
      v.setUint16(i, p.no, true); i += 2;
      bytes[i++] = p.n;
      v.setUint16(i, Math.round(p.sum * 10), true); i += 2;
      const name = encoder.encode(p.name || '');
      if (name.length > 255 || name.length > left) bytes[i++] = 0;
      else { bytes[i++] = name.length; bytes.set(name, i); i += name.length; left -= name.length; }
    }
    return bytes.slice(0, i);
  }
  function unpack(a) {
    if (!a || !(a instanceof Uint8Array) || a.length > 1000 || a.length < 24) return;
    const v = new DataView(a.buffer, a.byteOffset, a.byteLength);
    let i = 3 + a[2];
    const result = { gcRun: decoder.decode(a.subarray(3,i)), n: a[1], ball: [], players: [] };
    for (let j = 0; j < 5; j++, i += 4) result.ball.push(v.getUint32(i, true));
    if (a[0]) {
      result.open = Array.from(a.subarray(i, i+5)); i += 5;
      result.grid = Array.from(a.subarray(i, i+294)); i += 294;
    }
    for (let j = a[i++]; j > 0; j--) {
      const no = v.getUint16(i,true), n = a[i+2], sum = v.getUint16(i+3,true)/10, size = a[i+5];
      i += 6;
      result.players.push({no, n, sum, name:decoder.decode(a.subarray(i,i+size))});
      i += size;
    }
    if (i === a.length) return result;
  }
  const frame = f => typeof f === 'string' && f.length >= 102 && f.length <= 158 &&
    (f.length - 4) % 7 === 0 && /^[0-9a-z]+$/.test(f);
  const valid = s => s && Number.isInteger(s.id) && s.id > 0 && s.id <= 40 &&
    (s.side === 'h' || s.side === 'a') && (s.right === 1 || s.right === 0) &&
    Number.isInteger(s.no) && s.no > 0 && s.no < 1296 &&
    Number.isFinite(s.dist) && s.dist > 0 && s.dist <= 126 && Number.isInteger(s.min) &&
    [s.kit,s.def,s.gk,s.dg].every(k => Number.isInteger(k) && k >= 0 && k < 36) &&
    new Set([s.kit,s.def,s.gk,s.dg]).size === 4 && frame(s.f) && (!s.prev || frame(s.prev)) &&
    Array.isArray(s.lanes) && s.lanes.length === 5 && s.lanes.every(b => Number.isInteger(b) && b >= 0 && b < 100000);
  function pending(x) {
    const ball = [0,0,0,0,0];
    for (const s of x.rows) for (let i = 0; i < 5; i++) ball[i] += s.lanes[i];
    return pack(x.run, {n:x.rows.length, ball});
  }
  const watch = {}, backlog = new Map();
  async function collect(d, m, j, lm) {
    if (!allowed(d) || m.ck !== career(d) || !m.gcRun || m.gcRun !== j.gcRun ||
        m.mk !== key(m) || !visible(d,m.mk) || !Array.isArray(j.sp)) return;
    if (m.spSince > j.spMax) { m.spSince = 0; return; }
    const incoming = j.sp.filter(s => valid(s) && (s.side === 'h') === m.mine);
    const ck = m.ck, mk = m.mk, run = m.gcRun, id = [ck, mk];
    if (m.spRun === run && !incoming.length) { m.spSince = +j.spMax || 0; return; }
    const mine = m.mine ? 'hMen' : 'aMen', opp = m.mine ? 'aMen' : 'hMen';
    const sheet = lm && key(lm) === mk && (!lm.gcRun || lm.gcRun === run) ? lm :
      Y.mcStore?.(d)?.list?.find(r => key(r) === mk && (!r.gcRun || r.gcRun === run));
    const changed = await transaction('readwrite', (raw, summary) => {
      const q = raw.get(id);
      let update = false;
      q.onsuccess = () => {
        if (!allowed(d)) return;
        const old = q.result, same = old?.run === run;
        if (old && !same && old.start > (+m.gcStart || 0)) return;
        // Empty restarts invalidate the abandoned play, too.
        if (!same) { summary.delete(id); raw.delete(id); update = true; }
        if (!incoming.length) return;
        const x = same ? old : {ck,mk,run,start:+m.gcStart || 0,rows:[],names:{},oppNames:{},at:Date.now()};
        const ids = new Set(x.rows.map(s => s.id));
        for (const s of incoming) if (!ids.has(s.id)) {
          ids.add(s.id); x.rows.push(s); update = true;
        }
        if (!update) return;
        x.rows.sort((a,b) => a.id-b.id);
        Object.assign(x.names,roster(sheet?.[mine]));
        Object.assign(x.oppNames,roster(sheet?.[opp]));
        raw.put(x);
        summary.put(pending(x),id);
        if (!same) prune(raw,ck);
      };
      return () => update;
    });
    m.spRun = run;
    m.spSince = Math.max(m.spSince || 0, +j.spMax || 0);
    if (changed) backlog.delete(ck);
    if (changed) for (const k of ['half', 'match']) {
      const w = watch[k];
      if (!w?.el?.isConnected) { delete watch[k]; continue; }
      if (w.ck === ck && w.mk === mk) mount(d, w.r, w.el, k);
    }
  }

  // Follow the 2D player's existing Save As handoff for this play only.
  async function adopt(was, ck, mk, run) {
    if (Y.isHelper || !run || !ck || !was || ck === was || !enabled()) return;
    await transaction('readwrite', (raw, summary) => {
      const a = raw.get([was,mk]), b = raw.get([ck,mk]), c = summary.get([was,mk]);
      c.onsuccess = () => {
        if (a.result?.run !== run || b.result || Y.isHelper) return;
        raw.put({...a.result, ck});
        summary.put(c.result || pending(a.result), [ck,mk]);
        prune(raw,ck);
        backlog.delete(ck);
      };
    });
  }

  function select(d, r) {
    const list = Array.isArray(r) ? r : (Y.mcStore?.(d)?.list || []).filter(g =>
      (g.season || g.sea || Y.seasonOfDate?.(g.date)) === (r?.season || d.season));
    const club = clean(Array.isArray(r) ? d.club : r?.club || d.club);
    const games = new Map();
    for (const g of list) {
      if (!g?.date || !g.home || !g.away || g.live && !g.done || !visible(d, String(g.date))) continue;
      if (club && clean(g.home) !== club && clean(g.away) !== club) continue;
      games.set(key(g), g);
    }
    return games;
  }
  const rangeOf = (ck, games) => {
    const dates = Array.from(games.keys()).sort();
    return IDBKeyRange.bound([ck,dates[0]], [ck,dates[dates.length-1]]);
  };
  function read(ck, games) {
    return transaction('readonly', (raw, summary) => {
      const range = rangeOf(ck,games);
      const keys = summary.getAllKeys(range), data = summary.getAll(range);
      const scenes = raw.getAll(range);
      return () => ({keys:keys.result, data:data.result, scenes:scenes.result});
    });
  }
  function expanded(x, game) {
    const mine = x.rows[0]?.side === 'h';
    const names = {...x.names, ...roster(game?.[mine?'hMen':'aMen'])};
    const oppNames = {...x.oppNames, ...roster(game?.[mine?'aMen':'hMen'])};
    return x.rows.map(s => ({...s, names, oppNames, name:names[s.no] || ''}));
  }
  async function commit(d, x, info) {
    if (!allowed(d)) return;
    const id = [x.ck,x.mk], bytes = pack(x.run,info);
    await transaction('readwrite', (raw, summary) => {
      const q = raw.get(id);
      q.onsuccess = () => {
        if (allowed(d) && q.result?.run === x.run && q.result.rows.length === x.rows.length)
          summary.put(bytes, id);
      };
    });
  }
  // Catch up only while the user has a map open. At most twenty retained
  // matches, one at a time. No periodic worker and no interpolation after eviction.
  async function backfill(d, ck, skip, open, M) {
    if (!allowed(d) || !open() || backlog.has(ck)) return;
    const token = {};
    backlog.set(ck,token);
    let completed = false;
    try {
      const waiting = await transaction('readonly', (raw,summary) => {
        const missing = [], q = raw.getAll(IDBKeyRange.bound([ck,''], [ck,'\uffff']));
        q.onsuccess = () => {
          for (const x of q.result) if (!skip.has(x.mk) && visible(d,x.mk)) {
            const s = summary.get([ck,x.mk]);
            s.onsuccess = () => { if (s.result?.[0] === 0) missing.push(x); };
          }
        };
        return () => missing;
      });
      for (const x of waiting) {
        await new Promise(requestAnimationFrame);
        if (!open() || backlog.get(ck) !== token || !allowed(d)) return;
        const info = M.summary(expanded(x));
        if (info?.grid && info.n) await commit(d,x,info);
      }
      completed = true;
    } finally {
      if (!completed && backlog.get(ck) === token) backlog.delete(ck);
    }
  }
  function module(name) {
    return Y.mods[name] || new Promise(resolve => Y.loadMod(name, () => resolve(Y.mods[name]), () => resolve(null)));
  }
  const mounts = new WeakMap();
  function absent(el, summary) {
    if (!summary?.n) return;
    const n = summary.ball.reduce((a,b) => a+b,0);
    const line = n ? ' 왼쪽부터 공이 간 비율은 ' + summary.ball.map(b=>Math.round(100*b/n)+'%').join(', ') + '예요.' : '';
    el.hidden = false;
    el.style.fontSize = '14px';
    el.textContent = '하이라이트 ' + summary.n + '장면의 기록이에요. 장면 그림은 최근 20경기만 남겨요.' + line;
  }
  async function mount(d, r, el, kind = 'match') {
    if (!el) return;
    const token = {};
    mounts.set(el,token);
    const open = () => mounts.get(el) === token && el.isConnected && enabled() && current(d);
    el.hidden = true;
    try {
      if (!d || !r || !enabled() || !current(d)) return;
      const ck = career(d), season = kind === 'season', mk = season ? '' : key(r);
      const games = season ? select(d,r) : new Map([[mk,r]]);
      if (!games.size || !season && !visible(d,mk)) return;
      if (!season) watch[kind] = {ck,mk,r,el};
      const loaded = await read(ck,games);
      if (!open()) return;
      const sums = new Map(), raw = new Map(loaded.scenes.map(x => [x.mk,x]));
      const runs = Y.loadJson?.('yagobi.gclip.runs',{}) || {};
      loaded.keys.forEach((k,i) => {
        if (!games.has(k[1])) return;
        const s = unpack(loaded.data[i]), game = games.get(k[1]);
        const latest = runs[JSON.stringify(k)];
        const run = game.gcRun || latest?.gcRun;
        const stale = latest?.gcRun && latest.gcRun !== run && +latest.gcStart >= (+game.gcStart || 0);
        if (s?.n && !stale && (!run || run === s.gcRun)) sums.set(k[1],s);
      });
      if (!season) {
        const x = raw.get(mk);
        if (!x || x.run !== sums.get(mk)?.gcRun) {
          if (kind === 'match') absent(el,sums.get(mk));
          return;
        }
        if (kind === 'half' && x.rows.length < 4) return;
      }
      if (!sums.size) return;
      const [G,M] = await Promise.all([module('goalclip'),module('spacemap')]);
      if (!G || !M || !open()) return;
      const reports = [];
      let omitted = 0, rows;
      for (const [k,s] of sums) {
        const game = games.get(k), x = raw.get(k);
        const same = x?.run === s.gcRun;
        if (same && (!season || !s.grid)) rows = expanded(x,game);
        let info = s;
        if (!s.grid && same) {
          if (!open()) return;
          info = M.summary(rows);
          if (info?.grid && info.n) commit(d,x,info).catch(()=>{});
          if (season) await new Promise(requestAnimationFrame);
        }
        if (!season) continue;
        if (!info?.grid) { omitted += s.n; continue; }
        const names = roster(clean(game.home) === clean(d.club) ? game.hMen : game.aMen);
        for (const p of info.players) if (!p.name) p.name = names[p.no] || '';
        reports.push({...info, mk:k, date:day(game.date), gcRun:s.gcRun});
      }
      if (!open()) return;
      el.hidden = false;
      el.replaceChildren();
      if (season) {
        if (reports.length) M.season(reports,el);
        if (omitted) {
          const note = document.createElement('p');
          note.style.fontSize = '14px';
          note.textContent = '지도를 열기 전에 보관 기간이 지난 하이라이트 ' + omitted + '장면은 겹친 지도에서 뺐어요.';
          el.appendChild(note);
        }
      } else if (rows?.length) M[kind](rows,el);
      if (!el.childNodes.length) el.hidden = true;
      else backfill(d,ck,games,open,M).catch(()=>{});
    } catch (_) { if (open()) el.hidden = true; }
  }

  Y.mods.space = {mount, collect, adopt, _: {pack,unpack,expanded,select,key,valid,read}};
})(window.YG);
