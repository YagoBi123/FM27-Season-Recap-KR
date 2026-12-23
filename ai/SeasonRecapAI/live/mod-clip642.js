/* Post-match only. Read the stored goal samples, without starting the collector or loading the player. */
(function (Y) {
  'use strict';
  if (!Y || !Y.mods || Y.mods.clip642) return;
  const day = v => String(v || '').slice(0, 10);
  const name = v => Y.cleanName(String(v || ''));
  const key = r => [day(r.date), name(r.home), name(r.away)].join('|');
  const score = v => /^\d{1,3}$/.test(String(v)) ? +v : null;

  function read(mk) {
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
          const q = store.index('mk').getAll(mk);
          q.onerror = () => reject(q.error);
          q.onsuccess = () => resolve(q.result);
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

  // A running clock is in the next numbered minute. Incident labels already use match minutes.
  function minute(v) {
    const m = String(v ?? '').trim().match(/^(\d{1,3})(?:\s*\+\s*(\d{1,2}))?(?::[0-5]\d)?[′']?$/);
    if (!m || +m[1] > 150) return '';
    const clock = m[0].includes(':') ? 1 : 0;
    return m[2] ? +m[1] + '+' + (+m[2] + clock) : String(+m[1] + clock);
  }
  const atMinute = v => v ? v.split('+').reduce((s,n)=>s+Number(n),0) : null;
  const goal = e => e && (e.k === 'goal' || e.k === 'og');
  const tally = e => String(e.sc || '').match(/^(\d+)\s*[-–:]\s*(\d+)$/);
  const token = x => x?.gcRun || x?.clip?.gcRun || '';
  const start = x => +(x?.gcStart || x?.clip?.gcStart) || 0;
  const clipId = x => +(x.clip?.id ?? x.gcId) || 0;
  const seen = x => +x?.gcSeen || 0;
  const stamp = x => start(x) || seen(x) || +x.at || 0;
  // An empty latest play is significant: a previous 2D clip must never fill it.
  function run(d,r) {
    const mk = key(r), ck = Y.careerKey(d,'');
    const lm = d.liveMatch?.match, live = lm && key(lm) === mk && lm.live && !lm.done &&
      !Y.mcConfirmedFT?.(d,lm);
    let memo;
    try { memo = Y.loadJson('yagobi.gclip.runs',{})?.[JSON.stringify([ck,mk])]; } catch (_) {}
    if (live) return {...lm,active:true};
    const other = lm && key(lm)===mk && token(lm) && start(lm)>start(memo) ? lm : memo;
    if (!other) return r;
    if (token(r) && token(other) && token(r) !== token(other)) {
      if (start(r) && start(other) ? start(r)>start(other) : seen(r)>seen(other)) return r;
      return {...other,conflict:true};
    }
    if (seen(r) && seen(other) && seen(r)!==seen(other) && (!token(r) || token(r)!==token(other))) {
      return seen(r)>seen(other) ? r : {...other,conflict:true};
    }
    if (token(r) && token(r)===token(other) && !r.gcFirst && other.gcFirst) return {...r,gcFirst:other.gcFirst};
    return token(r) || start(r)>stamp(other) ? r : other;
  }
  function current(d,r,raw) {
    const mk=key(r), ck=Y.careerKey(d,''), play=run(d,r);
    if (play.active || play.conflict) return [];
    let rows=raw.filter(x=>x?.mk===mk && x.ck===ck && key(x)===mk &&
      !(x.gcRun && x.clip?.gcRun && x.gcRun!==x.clip.gcRun));
    // Partition first, before filtering by the final score. A discarded 1–6
    // result is often the only evidence that the following 1–0 was a restart.
    if (token(play)) {
      if (start(play) && rows.some(x=>token(x) && token(x)!==token(play) && start(x)>start(play))) return [];
      rows=rows.filter(x=>token(x)===token(play) && !(start(x) && start(play) && start(x)!==start(play)));
    }
    else {
      if (seen(play) || start(play)) rows=rows.filter(x=>
        seen(play) && seen(x) ? seen(x)===seen(play) :
        start(play) && start(x) ? start(x)===start(play) : +x.at >= stamp(play));
      const latest=rows.reduce((a,x)=>!a || stamp(x)>stamp(a) ? x : a,null);
      if (latest && token(latest)) rows=rows.filter(x=>token(x)===token(latest));
      else if (latest && start(latest)) rows=rows.filter(x=>start(x)===start(latest));
      else if (latest && seen(latest)) rows=rows.filter(x=>seen(x)===seen(latest));
      else rows=rows.filter(x=>!token(x) && !start(x) && !seen(x));
    }
    rows=rows.filter(x=>!(clipId(x)>0 && clipId(x)<+(play.gcFirst || x.gcFirst || x.clip?.gcFirst)));
    const byId=rows.every(x=>clipId(x)>0), byTime=rows.every(x=>+x.at>0);
    const marked=rows.some(x=>token(x) || start(x) || seen(x));
    const sequence=x=>+x.hs + +x.as;
    const order=(a,b)=>sequence(a)-sequence(b);
    if (byId && marked) rows.sort((a,b)=>clipId(a)-clipId(b));
    else if (byTime || byId) {
      rows.sort((a,b)=>(byTime && a.at-b.at) || (byId && clipId(a)-clipId(b)) || order(a,b));
      let from=0;
      for(let i=1;i<rows.length;i++){
        const a=rows[i-1], b=rows[i];
        if ((clipId(a)>0 && clipId(b)>0 && clipId(b)<clipId(a)) || +b.hs<+a.hs || +b.as<+a.as) from=i;
      }
      rows=rows.slice(from);
    }
    const goals=(Array.isArray(r.ev)?r.ev:[]).filter(goal), known=new Map();
    for (const e of goals) {
      const sc=tally(e);
      if (sc && typeof e.home==='boolean') known.set(Number(sc[1])+Number(sc[2]),{hs:+sc[1],as:+sc[2],home:e.home});
    }
    const complete=score(r.hs)!=null && score(r.as)!=null && known.size===sequence(r) && known.size===goals.length;
    const latest=new Map();
    for(const x of rows) {
      if (score(r.hs)!=null && +x.hs>+r.hs || score(r.as)!=null && +x.as>+r.as) continue;
      const target=sequence(x), e=known.get(target);
      if (e ? e.home!==(x.side==='h') || e.hs!==+x.hs || e.as!==+x.as : complete) continue;
      if (!marked && !byTime && !byId && latest.has(target)) {
        // No reliable capture order. Distinguish repeated scores only when a recorded minute resolves the tie.
        const event=goals.find(v=>{const s=tally(v);return s && +s[1]===+x.hs && +s[2]===+x.as;});
        const expected=minute(event?.tx) || minute(event?.t), other=latest.get(target);
        const prev=expected && expected===minute(other?.min), next=expected && expected===minute(x.min);
        latest.set(target,next===prev ? null : next ? x : other);
      } else latest.set(target,x);
    }
    return Array.from(latest.values()).filter(Boolean).sort(order);
  }
  function eventIndex(x, ev) {
    const byScore = [], exact = [], byTime = [], txt=minute(x.min), t=atMinute(txt);
    ev.forEach((e, i) => {
      if (!goal(e) || e.home !== (x.side === 'h')) return;
      const sc = tally(e);
      if (sc) {
        if (+sc[1] === +x.hs && +sc[2] === +x.as) byScore.push(i);
        return;
      }
      const shown=minute(e.tx) || minute(e.t), at=atMinute(shown);
      if (txt && txt===shown) exact.push(i);
      if (t != null && at != null && Math.abs(t - at) <= 1) byTime.push(i);
    });
    const hits = byScore.length ? byScore : exact.length ? exact : byTime;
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
  // A clip can be playable even when the exact kicker or last touch is ambiguous.
  // Trace only a measured final segment. Never assign it to a shirt or a shot zone.
  function flight(frames, e, goalFrame) {
    if(!e || e.og || e.k!=='goal') return null;
    const sample=i=>({x:coord(frames[i][1],0),y:coord(frames[i][1],2),t:frames[i][0]});
    const g=goalIndex(frames.map((_,i)=>sample(i)),goalFrame);
    if(g<0) return null;
    const net=sample(g), right=net.x>.5;
    const width=b=>right?b.y:1-b.y, depth=b=>right?1-b.x:b.x;
    let start=net;
    for(let i=g-1;i>=0 && net.t-frames[i][0]<=1100;i--){
      const p=sample(i),dt=start.t-p.t;
      const dist=Math.hypot((p.x-start.x)*105,(p.y-start.y)*68);
      if(dt<=0 || dt>650 || dist>dt*.065 || depth(p)<depth(start)-.003 ||
          depth(p)>.5 || depth(p)<0 || p.y<0 || p.y>1)break;
      start=p;
    }
    const tx=width(net),ty=depth(net);
    if(depth(start)-ty>=.025) return {x:width(start),y:depth(start),tx,ty,trace:'flight'};
    return {x:tx,y:Math.max(0,ty),tx:null,ty:null,trace:'net'};
  }
  function goalIndex(ball,explicit) {
    const mouth=b=>(b.x<=.012 || b.x>=.988) && b.y>=.40 && b.y<=.60;
    if(explicit!=null) return Number.isInteger(explicit) && ball[explicit] && mouth(ball[explicit]) ? explicit : -1;
    // Older clips end up to 1.5 seconds after entry. Reject multiple ambiguous crossings.
    let g=-1;
    for(let i=ball.length-1;i>0 && ball.at(-1).t-ball[i].t<=1600;i--){
      if(mouth(ball[i])&&!mouth(ball[i-1])) { if(g!==-1) return -1; g=i; }
    }
    return g;
  }
  function point(frames, e, men, goalFrame) {
    if (e?.og || e?.k === 'og') return null;
    const ball = frames.map(([t, s]) => ({ t, x:coord(s, 0), y:coord(s, 2) }));
    const g=goalIndex(ball,goalFrame);
    if(g<=0) return null;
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
      const all = current(d,r,await read(key(r))).filter(x => valid(x, d, r));
      const clips = [];
      // Two clips can be near a single unscored minute. Preserve both as independent
      // recordings rather than assigning a scorer and losing one replay in the event map.
      const ids = all.map(x=>eventIndex(x,ev));
      for (const [i,x] of all.entries()) {
        const evIndex = ids[i]!=null && ids.indexOf(ids[i])===ids.lastIndexOf(ids[i]) ? ids[i] : null;
        const home = x.side === 'h', event = ev[evIndex];
        const shot = point(x.clip.f, event, home ? r.hMen : r.aMen, x.clip.goalFrame);
        const item = {
          uid:x.uid, home, minute:minute(event?.tx)||minute(event?.t)||minute(x.min), hs:+x.hs, as:+x.as,
          who:event?.who || '', evIndex, x:null, y:null, tx:null, ty:null, shirtNo:null, ...shot
        };
        if(!shot) item.measured=flight(x.clip.f,event,x.clip.goalFrame);
        item.canFreeze = x.mine !== home && x.clip.f.some(f => f[1].length >= 39);
        clips.push(item);
      }
      return clips.sort((a, b) => (a.hs + a.as) - (b.hs + b.as));
    } catch (_) { return []; }
  }

  async function play(d, r, uid, selected) {
    if (!uid || !finished(r)) return false;
    try {
      const raw = await read(key(r)), x=current(d,r,raw).find(c=>c.uid===uid);
      if (!valid(x, d, r)) return false;
      const player = await new Promise(resolve => {
        Y.loadMod('goalclip', () => resolve(Y.mods.goalclip), () => resolve(null));
      });
      if (!player || !valid(x, Y.data(), r) || !current(Y.data(),r,raw).includes(x)) return false;
      // Preserve the row's pairing, including an explicitly ambiguous (null) event.
      const ev = Array.isArray(r.ev) ? r.ev : [], i = eventIndex(x, ev);
      player.fromReport(x, r, i != null && (selected === undefined || selected === i) ? ev[i] : null);
      return true;
    } catch (_) { return false; }
  }

  // Preserve the defensive freeze-frame control for conceded goals in the older report.
  function gaps(el, d, r, clips) {
    if (!el) return;
    // The report keeps no frames. Recheck the active play on a freeze-frame click.
    const byId = new Map(clips.filter(c => c.canFreeze).map(c => [c.uid, {
      uid:c.uid, min:c.minute, side:c.home ? 'h' : 'a', mine:!c.home,
      readClip: async () => {
        const x=current(Y.data(),r,await read(key(r))).find(x=>x.uid===c.uid);
        return valid(x, Y.data(), r) ? x : null;
      }
    }]));
    const rows = Array.from(el.querySelectorAll('[data-gcplay]'), b => byId.get(b.dataset.gcplay));
    if (!rows.some(Boolean)) return;
    Y.loadMod('gapfreeze', () => {
      if (el.isConnected && Y.mods.gapfreeze) Y.mods.gapfreeze.report(el, rows, d, r);
    });
  }

  Y.mods.clip642 = { list, play, gaps, current, run, minute, eventIndex };
})(window.YG);
