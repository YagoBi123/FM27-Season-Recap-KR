/* gapfreeze-v1 · 전술 연구실 › 성적표와 경기 리포트에서 같은 골 2D 원본을 연다.
 * 목록은 기존 색인과 클립의 표지만 읽는다. 버튼을 눌렀을 때만 좌표를 풀며 결과를 쓰거나 전송하지 않는다. */
(function () {
  'use strict';
  var Y = window.YG;
  if (!Y || !Y.mods || Y.mods.gapfreeze) return;
  function conceded(x) {
    return x && typeof x.mine === 'boolean' && x.side === (x.mine ? 'a' : 'h');
  }
  function available(x, d) {
    if (!conceded(x) || (x.ck && x.ck !== Y.careerKey(d, ''))) return false;
    if (typeof x.readClip === 'function') return true;
    var f = x.clip && x.clip.f;
    return Array.isArray(f) && f.length >= 2 && f.some(function (v) { return v && v[1] && v[1].length >= 39; });
  }
  function valid(p) { return p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1; }
  function keepers(r, mine) {
    var ids = new Set();
    ((r && (mine ? r.hMen : r.aMen)) || []).forEach(function (p) {
      var no = p && (p.no || p.num);
      if (no > 0 && (p.keeper || /^(GK|G|골키퍼)$/i.test(Y.posName ? Y.posName(p.pos) : p.pos))) ids.add(+no);
    });
    return ids;
  }
  // Kits: a separate keeper is outside the two main colours. For a shared kit, prefer the
  // match sheet. Without it, track a clearly isolated keeper by shirt, not whoever is last on every frame.
  function inferredKeeper(fr, T, depth) {
    var votes = Object.create(null), best = 0, no = null;
    fr.forEach(function (f) {
      var us = [], separate = false;
      f.p.forEach(function (p) {
        if (!valid(p)) return;
        if (p.k === T.conceder) us.push(p);
        else if (p.k !== T.scorer && depth(p) < 0.5) separate = true;
      });
      if (separate || us.length < 5) return;
      us.sort(function (a, b) { return depth(a) - depth(b); });
      var g = us[0];
      if (us.length < 11 && (depth(g) > 0.14 || Math.abs(g.y - 0.5) > 0.18 || (depth(us[1]) - depth(g)) * 105 < 4)) return;
      var count = votes[g.n] = (votes[g.n] || 0) + 1;
      if (count > best) { best = count; no = g.n; }
    });
    return best > fr.length / 2 && no > 0 ? no : null;
  }

  function widest(x, r) {
    if (!conceded(x) || !x.clip || !Array.isArray(x.clip.f)) return null;
    var G = Y.mods.goalclip._, raw = x.clip.f.filter(function (v) {
      return Array.isArray(v) && Number.isFinite(+v[0]) && typeof v[1] === 'string' && v[1].length >= 39 &&
        (v[1].length - 4) % 7 === 0 && /^[0-9a-z]+$/.test(v[1]);
    });
    if (raw.length < 2) return null;
    var C = G.decode({ f: raw });
    C.fr = C.fr.filter(function (f) { return f.bx >= -0.1 && f.bx <= 1.1 && f.by >= -0.1 && f.by <= 1.1; });
    if (C.fr.length < 2) return null;
    var T = G.teams(C);
    if (!T) return null;
    var right = C.fr[C.fr.length - 1].bx >= 0.5;
    var depth = function (p) { return right ? 1 - p.x : p.x; };
    var gk = keepers(r, x.mine);
    if (!gk.size) {
      var inferred = inferredKeeper(C.fr, T, depth);
      if (inferred != null) gk.add(inferred);
    }
    var best = null, count = 0;
    C.fr.forEach(function (f) {
      var us = f.p.filter(function (p) { return p.k === T.conceder && valid(p) && !gk.has(p.n); });
      if (us.length < 4 || us.length > 10) return;  // an unidentifiable keeper in a full XI
      if (new Set(us.map(function (p) { return p.x + ',' + p.y; })).size < 4) return;
      us.sort(function (a, b) { return depth(a) - depth(b); });
      // Include a fifth only when level with the back line, not a midfielder higher up.
      var five = us.length >= 5 && (depth(us[4]) - depth(us[3])) * 105 <= 4 && (depth(us[4]) - depth(us[0])) * 105 <= 12;
      var line = us.slice(0, five ? 5 : 4).sort(function (a, b) { return a.y - b.y; });
      count++;
      for (var i = 1; i < line.length; ++i) {
        var a = line[i - 1], b = line[i], dx = (a.x - b.x) * 105, dy = (a.y - b.y) * 68;
        var d2 = dx * dx + dy * dy;
        if (d2 > 0 && (!best || d2 > best.d2)) best = { frame: f, kit: T.conceder, a: a, b: b, d2: d2 };
      }
    });
    return count >= 2 ? best : null;
  }

  // 10 SVG units = 1 m. Keep the label away from players and inside both touchlines.
  function X(p) { return Math.round(p.x * 1050); }
  function Z(p) { return Math.round(p.y * 680); }
  function labelSpot(a, b, dots) {
    var mx = (X(a) + X(b)) / 2, my = (Z(a) + Z(b)) / 2, best, cost = Infinity;
    [115, -115, 160, -160, 205, -205, 250, -250, 295, -295].forEach(function (dx) {
      [0, 36, -36, 72, -72, 108, -108, 144, -144, 180, -180].forEach(function (dy) {
        var x = Math.max(92, Math.min(958, mx + dx)), y = Math.max(35, Math.min(645, my + dy));
        var v = dx * dx + dy * dy;
        dots.forEach(function (p) { if (Math.abs(X(p) - x) < 106 && Math.abs(Z(p) - y) < 46) v += p === a || p === b ? 1e6 : 1e5; });
        if (v < cost) { cost = v; best = [x, y]; }
      });
    });
    return best;
  }
  function picture(q) {
    if (!q) return '';
    var a = q.a, b = q.b, dots = q.frame.p.filter(valid), spot = labelSpot(a, b, dots);
    var text = '간격 ' + Math.round(Math.sqrt(q.d2)) + ' m';
    function dot(p, radius, fill, stroke) {
      return '<circle cx="' + X(p) + '" cy="' + Z(p) + '" r="' + radius + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="3"/>';
    }
    return '<figure class="gzp-map"><svg xmlns="http://www.w3.org/2000/svg" viewBox="-26 -26 1102 732" role="img" aria-label="수비 ' + text + '">'
      + '<rect x="-26" y="-26" width="1102" height="732" fill="#0d3435"/>'
      + '<path d="M52.5 0v680M262.5 0v680M472.5 0v680M682.5 0v680M892.5 0v680" stroke="#134040" stroke-width="105"/>'
      + '<g fill="none" stroke="#91c2b9" stroke-width="2.5" opacity=".58">'
      + '<path d="M0 0H1050V680H0ZM525 0V680M0 138.5H165V541.5H0M1050 138.5H885V541.5H1050M0 248.5H55V431.5H0M1050 248.5H995V431.5H1050M0 303.4H-16V376.6H0M1050 303.4H1066V376.6H1050M165 267a91.5 91.5 0 0 1 0 146M885 267a91.5 91.5 0 0 0 0 146"/>'
      + '<circle cx="525" cy="340" r="91.5"/><path d="M110 340h.1M525 340h.1M940 340h.1" stroke-linecap="round" stroke-width="8"/></g>'
      + '<line x1="' + X(a) + '" y1="' + Z(a) + '" x2="' + X(b) + '" y2="' + Z(b) + '" stroke="#ffcf62" stroke-width="8"/>'
      + dots.map(function (p) { return p === a || p === b ? '' : dot(p, 11, p.k === q.kit ? '#7beaf0' : '#b7c9cb', '#09272c'); }).join('')
      + [a, b].map(function (p) { return dot(p, 19, '#09272c', '#ffcf62') + dot(p, 12, '#ffcf62', '#ffcf62'); }).join('')
      + '<g transform="translate(' + spot.join(' ') + ')"><rect x="-88" y="-29" width="176" height="58" rx="12" fill="#ffcf62"/>'
      + '<text x="0" y="11" text-anchor="middle" font-size="32" font-weight="800" style="fill:#102429">' + text + '</text></g></svg>'
      + '<figcaption>좌표가 초당 4번이라 실제와 조금 다를 수 있어요</figcaption></figure>';
  }

  function control(box, x, d, r, lab) {
    var b = document.createElement('button'), minute = String(x.min || '').replace(/'$/, '') + '′';
    b.type = 'button'; b.className = 'gzp-btn'; b.setAttribute('aria-expanded', 'false');
    b.setAttribute('aria-label', minute + ' 실점 멈춤 그림');
    if (lab) {
      var opp = x.mine ? x.away : x.home;
      b.innerHTML = '<small>' + Y.esc(Y.md(x.date)) + '</small><b>' + Y.esc(opp) + '</b><em>' + Y.esc(minute) + '</em>';
    } else b.textContent = '⏸ 멈춤 그림';
    b.addEventListener('click', async function toggle() {
      // The map can offer this control before the 2D player has been requested.
      if (!Y.mods.goalclip) {
        b.disabled = true;
        Y.loadMod('goalclip', function () {
          b.disabled = false;
          if (b.isConnected && Y.mods.goalclip) toggle();
        }, function () { b.disabled = false; });
        return;
      }
      var open = b.getAttribute('aria-expanded') === 'true';
      var old = box.querySelector('.gzp-map'), selected = box.querySelector('.gzp-btn[aria-expanded="true"]');
      if (old) old.remove();
      if (selected) selected.setAttribute('aria-expanded', 'false');
      box.classList.remove('gzp-open');
      if (open) return;
      var source = x;
      if (x.readClip) {
        b.disabled = true;
        try { source = await x.readClip(); } catch (e) { source = null; }
        b.disabled = false;
        if (!b.isConnected || box.querySelector('.gzp-map')) return;
      }
      var html = picture(widest(source, r));
      if (!html) {
        if (lab) b.remove(); else { var pair = b.parentNode; pair.replaceWith(pair.firstElementChild); }
        if (lab && !box.querySelector('.gzp-btn')) box.hidden = true;
        return;
      }
      box.insertAdjacentHTML('beforeend', html);
      b.setAttribute('aria-expanded', 'true');
      box.classList.add('gzp-open');
    });
    return b;
  }
  function report(el, clips, d, r) {
    var box = el.closest('.gc-strip');
    if (!box) return;
    var play = el.querySelectorAll('[data-gcplay]');
    clips.forEach(function (x, i) {
      if (!available(x, d) || !play[i] || play[i].getAttribute('data-gcplay') !== x.uid || play[i].closest('.gzp-pair')) return;
      var pair = document.createElement('span');
      pair.className = 'gzp-pair';
      play[i].replaceWith(pair); pair.append(play[i], control(box, x, d, r, false));
    });
  }

  function recent(d) {
    var club = Y.cleanName(d.club), day = String(d.gameDate || '').slice(0, 10);
    var key = Y.careerKey(d, '') + '|' + club + '|' + day;
    // The caller inserts this marker synchronously. On unchanged views setView keeps the DOM and open picture.
    Promise.resolve().then(function () {
      var box = document.getElementById('gzp-recent');
      if (!box || box.dataset.scope !== key || box.dataset.ready) return;
      box.dataset.ready = '1';
      Y.loadMod('goalclip', function () {
        if (!box.isConnected || !Y.mods.goalclip) return;
        var G = Y.mods.goalclip._, index = G.idx(), n = 0, archive = Y.mcStore(d).list || [];
        var keys = Object.keys(index).filter(function (k) {
          var a = k.split('|');
          return index[k] && (a[1] === club || a[2] === club) && (!day || a[0] <= day);
        }).sort().reverse().slice(0, 8);
        function next() {
          if (!keys.length || n >= 3 || !box.isConnected) return;
          var mk = keys.shift();
          G.byMatch(mk).then(function (clips) {
            if (!box.isConnected) return;
            var r = archive.find(function (a) { return a && G.mkey(a.home, a.away, a.date) === mk; });
            G.sortClips(clips).reverse().forEach(function (x) {
              if (n >= 3 || !available(x, d) || (x.mine ? x.home : x.away) !== club) return;
              box.querySelector('.gzp-list').appendChild(control(box, x, d, r, true));
              n++; box.hidden = false;
            });
            next();
          }).catch(function () { });
        }
        next();
      });
    });
    return '<section hidden id="gzp-recent" data-scope="' + Y.esc(key) + '" class="gzp-lab"><strong>최근 실점</strong>'
      + '<span class="gzp-sub">수비 간격 · 멈춤 그림</span><div class="gzp-list"></div></section>';
  }

  var style = document.createElement('style');
  style.textContent = [
    '.gzp-lab[hidden]{display:none}.gzp-lab{display:flex;align-items:center;flex-wrap:wrap;gap:8px 12px;padding:11px 14px;background:var(--panel);border:1px solid var(--line);border-radius:10px;min-width:0}',
    '.gzp-lab strong{font-size:15px;color:var(--ink)}.gzp-sub{font-size:12px;color:var(--muted)}',
    '.gzp-pair,.gzp-list{display:flex;align-items:center;gap:5px;flex-wrap:wrap;min-width:0}.gzp-pair{border:1px solid var(--line);border-radius:8px;padding:2px;max-width:100%}.gzp-pair .gc-b{border-color:transparent;overflow-wrap:anywhere}',
    '.gzp-pair .gzp-btn,.gzp-lab .gzp-btn{display:flex;align-items:center;gap:9px;font:inherit;font-size:13px;font-weight:700;padding:4px 10px;line-height:1.45;border:1px solid var(--line);background:var(--soft);color:var(--ink);border-radius:6px;cursor:pointer;max-width:100%}',
    '.gzp-btn small{font-size:12px;color:var(--muted)}.gzp-btn b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:16em}.gzp-btn em{margin-left:auto;font-style:normal;font-weight:800}',
    '.gzp-btn:hover,.gzp-btn:focus-visible{outline:2px solid var(--acc);outline-offset:1px}.gzp-open .gzp-btn[aria-expanded=true]{background:#ffcf62;color:#102429;border-color:#ffcf62}.gzp-btn[aria-expanded=true] small{color:#364032}',
    '.gzp-open .gzp-map{margin:0;width:min(100%,554px);justify-self:center;min-width:0}.gzp-map svg{width:100%;display:block;border-radius:8px;height:auto}.gzp-map figcaption{margin-top:5px;font-size:12px;text-align:center;color:var(--muted);line-height:1.4}',
    '.gc-strip.gzp-open{grid-column:1/-1;column-span:all;break-inside:avoid}.gc-strip.gzp-open .gc-list{display:flex;flex-wrap:wrap;min-width:0}',
    '.gzp-lab.gzp-open,.gc-strip.gzp-open{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.7fr);grid-template-rows:1fr auto 1fr;align-items:center;column-gap:18px;padding:12px 16px}',
    '.gzp-open>strong,.gzp-open>b{align-self:end}.gzp-open .gzp-list,.gzp-open .gc-list{grid-column:1;align-self:start}.gzp-open .gzp-list{display:grid;gap:8px}.gzp-open .gzp-list button{width:100%;padding:8px 10px}.gzp-open .gzp-map{grid-column:2;grid-row:1/4}.gc-strip.gzp-open>.gc-list{grid-row:2/4;align-self:start}.gc-strip.gzp-open>b{align-self:end}',
    '@media(max-width:900px){.gzp-lab.gzp-open,.gc-strip.gzp-open{display:flex;flex-direction:column;align-items:stretch}.gzp-open>strong,.gzp-open>b,.gzp-open>.gzp-list{align-self:stretch}.gzp-open .gzp-map{margin:auto}}'
  ].join('');
  document.head.appendChild(style);
  Y.mods.gapfreeze = { recent: recent, report: report, _: { widest: widest, picture: picture } };
})();
