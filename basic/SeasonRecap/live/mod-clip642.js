/* Post-match only. Read the stored goal samples, without starting the collector or loading the player. */
(function (Y) {
  'use strict';
  if (!Y || !Y.mods || Y.mods.clip642) return;
  const day = v => String(v || '').slice(0, 10);
  const name = v => Y.cleanName(String(v || ''));
  const key = r => [day(r.date), name(r.home), name(r.away)].join('|');
  const score = v => /^\d{1,3}$/.test(String(v)) ? +v : null;

  function read(mk, uid) {
    // The collector maintains this small index. A missing database must not be initialised by a report.
    if (!Y.loadJson('yagobi.gclip.idx', {})?.[mk]) return Promise.resolve([]);
    return new Promise((resolve, reject) => {
      const request = indexedDB.open('yagobi-gclip');
      request.onupgradeneeded = () => request.transaction.abort();
      request.onerror = request.onblocked = () => resolve([]);
      request.onsuccess = () => {
        const db = request.result;
        try {
          const store = db.transaction('clips', 'readonly').objectStore('clips');
          const q = uid ? store.get(uid) : store.index('mk').getAll(mk);
          q.onerror = () => reject(q.error);
          q.onsuccess = () => resolve(uid ? [q.result] : q.result);
        } catch (e) { reject(e); }
        finally { db.close(); }
      };
    });
  }

  function valid(x, d, r) {
    if (!x || !x.uid || x.mk !== key(r) || key(x) !== x.mk || x.ck !== Y.careerKey(d, '')) return false;
    if (x.side !== 'h' && x.side !== 'a' || typeof x.mine !== 'boolean' ||
        name(x.mine ? x.home : x.away) !== name(d.club)) return false;
    if (score(x.hs) == null || score(x.as) == null || +x.hs > +r.hs || +x.as > +r.as ||
        !(x.side === 'h' ? +x.hs : +x.as)) return false;
    const clip = x.clip;
    if (!clip || (clip.side && clip.side !== x.side) || (clip.hs != null && +clip.hs !== +x.hs) ||
        (clip.as != null && +clip.as !== +x.as) || (clip.pal && !Array.isArray(clip.pal))) return false;
    return Array.isArray(clip.f) && clip.f.length >= 2 && clip.f.every((f, i, all) =>
      Array.isArray(f) && Number.isFinite(f[0]) && (!i || f[0] > all[i - 1][0]) &&
      typeof f[1] === 'string' && f[1].length >= 4 && (f[1].length - 4) % 7 === 0 && /^[0-9a-z]+$/.test(f[1]));
  }

  function minute(v) {
    const m = String(v ?? '').match(/^(\d+)(?:\s*\+\s*(\d+))?/);
    return m ? +m[1] + Number(m[2] || 0) : null;
  }
  function eventIndex(x, ev) {
    const byScore = [], byTime = [], t = minute(x.min);
    ev.forEach((e, i) => {
      if (!e || (e.k !== 'goal' && e.k !== 'og') || e.home !== (x.side === 'h')) return;
      const sc = String(e.sc || '').match(/^(\d+)\s*[-–:]\s*(\d+)$/);
      if (sc) {
        if (+sc[1] === +x.hs && +sc[2] === +x.as) byScore.push(i);
        return;
      }
      const at = minute(e.tx || e.t);
      if (t != null && at != null && Math.abs(t - at) <= 1) byTime.push(i);
    });
    const hits = byScore.length ? byScore : byTime;
    return hits.length === 1 ? hits[0] : null;
  }

  // GoalClip.cs packs ball x/y, then kit, shirt number and x/y for each player in base 36.
  const two = (s, i) => parseInt(s.slice(i, i + 2), 36);
  const coord = (s, i) => (two(s, i) - 100) / 1000;
  // As in the 2D player, the two most frequent kits are the outfield teams.
  // Require separation so a keeper or a defender on the ball is not presented as the scorer.
  function attackingKit(s, right) {
    const kits = new Map();
    for (let i = 4; i < s.length; i += 7) {
      const x = coord(s, i + 3);
      if (x < 0 || x > 1) continue;
      const k = s[i], q = kits.get(k) || { k, count:0, sum:0 };
      q.count++; q.sum += right ? 1 - x : x;
      kits.set(k, q);
    }
    const [a, b] = Array.from(kits.values()).sort((a, b) => b.count - a.count);
    if (!b || b.count < 2) return null;
    const diff = a.sum / a.count - b.sum / b.count;
    return Math.abs(diff) > .02 ? (diff > 0 ? a.k : b.k) : null;
  }
  function point(frames, e, men) {
    if (e?.og || e?.k === 'og') return null;
    const ball = frames.map(([t, s]) => ({ t, x:coord(s, 0), y:coord(s, 2) }));
    // GoalClip cuts up to 1.5 s after the mouth entry. A later frame may already be a restart.
    const mouth = b => (b.x <= .012 || b.x >= .988) && b.y >= .40 && b.y <= .60;
    let g = ball.length - 1;
    while (g > 0 && (!mouth(ball[g]) || mouth(ball[g - 1]))) g--;
    if (!g || ball.at(-1).t - ball[g].t > 1600) return null;
    const target = ball[g], right = target.x > .5;
    const attack = attackingKit(frames[0][1], right);
    const depth = p => right ? 1 - p.x : p.x;
    const width = p => right ? p.y : 1 - p.y;
    const named = e?.who && Array.isArray(men) ? men.filter(p => p?.name && name(p.name) === name(e.who)) : [];
    const shirt = named.length === 1 ? +(named[0].no || named[0].num) : null;
    // A sample is not a kick event. Accept only an isolated touch followed by a continuous flight.
    // Use the recorded ball coordinates on both ends. Never extrapolate to an idealised goal line.
    for (let i = g - 1; i >= 0; i--) {
      const b = ball[i], next = ball[i + 1], dt = next.t - b.t;
      const speed = Math.hypot(105 * (next.x - b.x), 68 * (next.y - b.y)) * 1000 / dt;
      if (dt > 1200 || target.t - b.t > 3000 || depth(b) > .5 || depth(b) <= 0 ||
          b.y < 0 || b.y > 1 || depth(next) > depth(b) + .005 || speed > 90) return null;
      const s = frames[i][1], contacts = [];
      for (let j = 4; j < s.length; j += 7) {
        const px = coord(s, j + 3), py = coord(s, j + 5);
        if (px < 0 || px > 1 || py < 0 || py > 1) continue;
        const dist = Math.hypot((px - b.x) * 105, (py - b.y) * 68);
        if (dist <= 2.2) contacts.push({ dist, kit:s[j], no:two(s, j + 1) });
      }
      if (!contacts.some(p => p.dist <= 1.5)) continue;
      if (contacts.length !== 1 || speed < 2) return null;
      const n = contacts[0].no;
      if (attack ? contacts[0].kit !== attack : !shirt || n !== shirt) return null;
      if (shirt && n && n !== shirt) return null;
      return { x:width(b), y:depth(b), tx:width(target), ty:depth(target), shirtNo:n || null };
    }
    return null;
  }

  const finished = r => !!(r && r.date && r.home && r.away && !r.live && r.done !== false &&
    score(r.hs) != null && score(r.as) != null && (+r.hs || +r.as));

  async function list(d, r) {
    if (!finished(r)) return [];
    try {
      const ev = Array.isArray(r.ev) ? r.ev : [];
      const all = (await read(key(r))).filter(x => valid(x, d, r));
      const clips = [];
      // Two clips can be near a single unscored minute. Preserve both as independent
      // recordings rather than assigning a scorer and losing one replay in the event map.
      const ids = all.map(x=>eventIndex(x,ev));
      for (const [i,x] of all.entries()) {
        const evIndex = ids[i]!=null && ids.indexOf(ids[i])===ids.lastIndexOf(ids[i]) ? ids[i] : null;
        const home = x.side === 'h', event = ev[evIndex];
        const shot = point(x.clip.f, event, home ? r.hMen : r.aMen);
        const item = {
          uid:x.uid, home, minute:String(x.min ?? ''), hs:+x.hs, as:+x.as,
          who:event?.who || '', evIndex, x:null, y:null, tx:null, ty:null, shirtNo:null, ...shot
        };
        item.canFreeze = x.mine !== home && x.clip.f.some(f => f[1].length >= 39);
        clips.push(item);
      }
      return clips.sort((a, b) => (a.hs + a.as) - (b.hs + b.as));
    } catch (_) { return []; }
  }

  async function play(d, r, uid, selected) {
    if (!uid || !finished(r)) return false;
    try {
      const [x] = await read(key(r), uid);
      if (!valid(x, d, r)) return false;
      const player = await new Promise(resolve => {
        Y.loadMod('goalclip', () => resolve(Y.mods.goalclip), () => resolve(null));
      });
      if (!player || !valid(x, Y.data(), r)) return false;
      // Preserve the row's pairing, including an explicitly ambiguous (null) event.
      const ev = Array.isArray(r.ev) ? r.ev : [], i = eventIndex(x, ev);
      player.fromReport(x, r, i != null && (selected === undefined || selected === i) ? ev[i] : null);
      return true;
    } catch (_) { return false; }
  }

  // Preserve the defensive freeze-frame control for conceded goals in the older report.
  function gaps(el, d, r, clips) {
    if (!el) return;
    // The report keeps no frames. Re-read only the chosen clip on a freeze-frame click.
    const byId = new Map(clips.filter(c => c.canFreeze).map(c => [c.uid, {
      uid:c.uid, min:c.minute, side:c.home ? 'h' : 'a', mine:!c.home,
      readClip: async () => {
        const [x] = await read(key(r), c.uid);
        return valid(x, Y.data(), r) ? x : null;
      }
    }]));
    const rows = Array.from(el.querySelectorAll('[data-gcplay]'), b => byId.get(b.dataset.gcplay));
    if (!rows.some(Boolean)) return;
    Y.loadMod('gapfreeze', () => {
      if (el.isConnected && Y.mods.gapfreeze) Y.mods.gapfreeze.report(el, rows, d, r);
    });
  }

  Y.mods.clip642 = { list, play, gaps };
})(window.YG);
