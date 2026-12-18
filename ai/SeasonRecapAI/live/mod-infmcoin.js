/* FM coin cards. All amounts here are already display coins. The producers settle the game. */
(function () {
  'use strict';
  var Y = window.YG;
  if (!Y || Y.mods.infmcoin) return;
  var leaseKey = 'yagobi.infm.coin.scope', eventKey = 'yagobi.infm.coin.event';
  var scope = '', mid = '', lastLive = 0, leaseAt = 0, queue = [], batch, recent = new Map();
  var serial = 0, baseline = null, pendingWallet = [], wasLive = false, clearId = '', rcv = 0, gate = '';
  var now = Date.now;
  // Keep in sync with InFmCoinStore. JS only forwards display events.
  const BIG_DONATION_COINS = 1000, LONG_SUB_MONTHS = 12;
  var joins = null, smallAfter = 0, replay = false, modeSince = 0;
  // First-month greetings bypass renewal grouping, but do not trigger the big pop.
  function immediate(e) { return e.big || (e.k === 'join' && e.months === 1); }
  function positive(n) { return Number.isSafeInteger(n) && n > 0 && n <= 2147483647; }
  function memberEvent(x, at) {
    if (x.k === 'join') {
      var who = typeof x.who === 'string' && clean(x.who, 24);
      if (!who || !positive(x.months)) return null;
      return { k:'join', who:who, months:x.months, at:at, big:x.months >= LONG_SUB_MONTHS,
        q:clean(x.q,96) || clean(x.line,96), mn:Number.isFinite(x.mn) ? Math.max(-1, Math.min(180, Math.trunc(x.mn))) : -1 };
    }
    if (!positive(x.delta) || !positive(x.total) || x.total < x.delta) return null;
    return { k:'subs', delta:x.delta, total:x.total, big:x.delta >= 1000 };
  }
  try { serial = Number(localStorage.getItem('yagobi.infm.coin.serial')) || 0; } catch (_) {}
  function clean(s, n) {
    s = String(s || '').replace(/<[^>]*>/g, '').replace(/[\x00-\x1f\x7f]/g, ' ').trim();
    return /[₩$%]|(?:[\d,]+\s*원)|확률|승률|&#|https?:/i.test(s) ? '' : s.slice(0, n);
  }
  function stop() {
    if (scope) { clearId = mid; try { localStorage.removeItem(leaseKey); } catch (_) {} }
    scope = mid = ''; leaseAt = lastLive = 0; wasLive = false;
    replay = false; modeSince = 0; clearPending();
  }
  function clearPending() {
    joins = null; smallAfter = 0;
    queue.length = pendingWallet.length = 0; recent.clear(); batch = null; baseline = null;
  }
  function spoil() {
    var v = localStorage.getItem('yagobi.spoil');
    return v === 'ft' ? Infinity : Math.max(0, Math.min(30, Number(v) || 0)) * 1000;
  }
  function add(e, at, ready) {
    queue.push({ ev: e, at: at, ready: ready, id: 0, sent: 0 });
    if (queue.length > 8) {
      // A badge burst must not evict a pending donation, even during anti-spoiler delay.
      var i = queue.findIndex(function (q) { return q.sent; });
      if (i < 0) i = queue.findIndex(function (q) { return q.ev.k === 'join' || q.ev.k === 'subs'; });
      queue.splice(i < 0 ? 0 : i, 1);
    }
  }
  function flush(t) {
    if (joins && t >= joins.end) {
      if (joins.count > 1) joins.e.count = joins.count;
      add(joins.e, joins.end, Math.max(joins.end, joins.ready)); joins = null;
    }
    if (!batch || t < batch.end) return;
    if (batch.count > 1) { batch.e.who = '후원 ' + batch.count + '건'; batch.e.q = ''; }
    add(batch.e, batch.end, Math.max(batch.end, batch.ready)); batch = null;
  }
  function receive(p) {
    var t = now();
    if (!scope || !p || p.scope !== scope || p.mid !== mid || t - p.at > 30000 || p.at > t + 2000 ||
        !p.key || recent.has(p.key) || !p.ev) return;
    if (!Number.isSafeInteger(p.at) || p.at < modeSince) return;
    var x = p.ev, n = Math.round(x.n), membership = x.k === 'join' || x.k === 'subs';
    var item = membership ? memberEvent(x, p.at) : null;
    if (membership ? !item : (!/^(don|hit|miss|ybet|ach|bigach)$/.test(x.k) || !Number.isSafeInteger(n) || n < 0 || n > 2147483647)) return;
    recent.set(p.key, t); rcv++;
    if (recent.size > 512) recent.delete(recent.keys().next().value);
    var e = item || { k: x.k === 'don' && n >= BIG_DONATION_COINS ? 'bigdon' : x.k, who: clean(x.who,24), line: clean(x.line,96),
      q: clean(x.q,96), n: n, mn: Math.max(-1, Math.min(180, Math.trunc(x.mn) || 0)), next: clean(x.next,96),
      hits: Math.max(0, x.hits | 0), of: Math.max(0, x.of | 0) };
    e.replay = replay;
    flush(t);
    var ready = p.at + spoil();
    // Keep members separate from money. Group renewals alone, preserving the first badge and its true months.
    if (e.k === 'join' && !immediate(e)) {
      if (!joins) joins = { e:e, count:1, end:t + 10000, ready:ready };
      else { joins.count++; joins.ready = Math.max(joins.ready, ready); }
    } else if (e.k === 'don' && n < 20) {
      if (!batch) batch = { e: e, count: 1, end: t + 10000, ready: ready };
      else { batch.count++; batch.e.n += n; batch.ready = Math.max(batch.ready, ready); }
    } else add(e, t, ready);
  }
  window.addEventListener('yagobi:infmcoin', function (e) { receive(e.detail); });
  window.addEventListener('storage', function (e) {
    if (e.key === eventKey && e.newValue) try { receive(JSON.parse(e.newValue)); } catch (_) {}
  });
  function data(d, t, words) {
    words = words || [];
    var m = d && d.liveMatch && d.liveMatch.match;
    if (!m && d && d.lastMatch && d.lastMatch.done) m = d.lastMatch;
    var cn = Y.cleanName || function (s) { return String(s || '').trim(); };
    var id = m && [m.date,m.home,m.away].join('|');
    var owner = d && (Y.careerKey ? Y.careerKey(d, 'infmcoin') : String(d.career || d.careerId || d.saveId || d.club));
    var nextScope = owner + '@' + id;
    var ft = m && (m.done || /^(ft|fulltime|afterextratime|afterpenalties)$/i.test(m.period || ''));
    var live = m && m.live && !ft;
    var rep = /^true$/i.test(String(m && m.replay));   // coin-replay-pop-v2: a replay feeds the pop (display only; the fan chat sends only show-only donations then), never the wallet
    if (!m || !m.date || !m.home || !m.away || !d.club || d.archive ||
        (cn(d.club) !== cn(m.home) && cn(d.club) !== cn(m.away)) ||
        (!live && !(ft && wasLive && nextScope === scope && t - lastLive <= 45000))) {
      gate = !m ? 'nomatch' : !d.club || (cn(d.club) !== cn(m.home) && cn(d.club) !== cn(m.away)) ? 'club' : d.archive ? 'archive' : /^true$/i.test(String(m.replay)) ? 'replay' : 'notlive';
      stop(); return clearId ? { clear: true, mid: clearId, replay:rep, dbg: dbg() } : { replay:rep, dbg: dbg() };
    }
    if (nextScope !== scope) { stop(); clearId = ''; scope = nextScope; mid = id; replay = rep; }
    else if (replay !== rep) {
      // Keep accepted display events, their original mode, IDs and anti-spoiler deadlines.
      // Seal groups so a replay message cannot be coalesced into a live one.
      if (joins) joins.end = t;
      if (batch) batch.end = t;
      flush(t);
      pendingWallet.length = 0; baseline = null; replay = rep; modeSince = t;
    }
    if (live) { lastLive = t; wasLive = true; }
    if (!leaseAt || t - leaseAt >= 2000) {
      localStorage.setItem(leaseKey, JSON.stringify({scope:scope, mid:mid, until:t+5500})); leaseAt = t;
    }
    var delay = spoil(), waiting = !ft && (delay === Infinity || (Y.spoilSc && Y.spoilSc(m,true).wait));
    gate = rep ? 'ok-rep' : 'ok';
    var out = { dbg:dbg(), mid:mid, scope:scope, replay:rep, opt:{chip:+!words.includes('-coinchip'),cards:+!words.includes('-coincards'),flash:+!words.includes('-coinflash')}, ev:[] };
    if (Y.shop && Y.shop.eq) {
      var skin = Y.shop.eq('alert'), stored = Y.ybx_ && Y.ybx_.shop && Y.ybx_.shop();
      if (stored && stored.eq && stored.eq.alert !== skin) skin = '';
      out.skin = skin && skin !== 'base' && (!Y.shop.owns || Y.shop.owns('alert:' + skin)) ? clean(skin,40) : '';
    }
    if (!rep && Y.shop && Y.shop.wallet) {
      var w = Y.shop.wallet(), last = pendingWallet.length ? pendingWallet[pendingWallet.length-1].w : baseline;
      if (Number.isSafeInteger(w) && w >= 0 && w !== last) {
        pendingWallet.push({w:w, ready:t+delay});
        if (pendingWallet.length > 64) pendingWallet.splice(1,1);
      }
      for (var snap of pendingWallet) {
        if (waiting || !(snap.ready <= t || (ft && snap.ready === Infinity))) break;
        out.w = snap.w; out.dw = baseline == null ? 0 : snap.w-baseline;
      }
    }
    if (ft && joins) joins.end = t;
    flush(t);
    recent.forEach(function (at,key) { if (t-at >= 30000) recent.delete(key); });
    queue = queue.filter(function (q) {
      if (q.sent) return t-q.sent < 30000;
      if (ft && q.ready === Infinity) q.ready = t;
      if (t < q.ready || waiting) return true;
      if (t-q.ready >= 30000) return false;
      if (!q.id) {
        // Throttle first delivery only. A retry must retain the same id even inside the cooldown.
        if ((q.ev.k === 'join' || q.ev.k === 'subs') && !immediate(q.ev)) {
          if (t < smallAfter) return true;
          smallAfter = t + 20000;
        }
        serial = q.id = Math.max(serial+1,t*1024);
        try { localStorage.setItem('yagobi.infm.coin.serial',String(serial)); } catch (_) {}
      }
      out.ev.push(Object.assign({id:q.id},q.ev)); return true;
    });
    out.ev.sort(function (a,b) { return a.id-b.id; });
    return out;
  }
  // coin-diag-v1: one short line for the DLL's '[coin] feed' log (gate here, events heard, the fan chat's last reason).
  function dbg() { var w = ''; try { w = String(localStorage.getItem('yagobi.infm.coin.why') || '').split('@')[0]; } catch (_) {} return 'gate ' + gate + ' rcv ' + rcv + ' q ' + queue.length + ' chat ' + (w || '-'); }
  function ack(p, t) {
    if (!p) return;
    if (p.clear) { if (clearId === p.mid) clearId=''; return; }
    if (p.scope !== scope) return;
    if (!replay && !p.replay && 'w' in p) {
      var i = -1;
      for (var j=0;j<pendingWallet.length;j++) if (pendingWallet[j].w === p.w && (pendingWallet[j].ready <= t || pendingWallet[j].ready === Infinity)) i=j;
      if (i >= 0) pendingWallet.splice(0,i+1);
      baseline = p.w;
    }
    queue.forEach(function (q) { if (q.id && p.ev.some(function (e) { return e.id===q.id; })) q.sent=t; });
  }
  Y.mods.infmcoin = { data:data, ack:ack, stop:stop };
})();
