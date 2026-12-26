/* zoom-btn-v1 (jacob 12-26 '이런식으로 야고비도 바꿀수있게도하자'): the small 80% − + 초기화 bar, like Chrome's. Read at the first use (app.js zoom-btn-v1).
   It keeps its own size and place while the page changes under it, so + and − can be pressed again and again. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y) return;
  var ST = [50, 60, 70, 75, 80, 90, 100, 110, 120, 130, 150], H = null, pop = null, t = 0, hold = false;
  var css = document.createElement('style'); css.textContent = `#zmPop{position:fixed;z-index:2147483000;display:flex;align-items:center;gap:4px;padding:8px 10px 8px 16px;border:1px solid var(--line);border-radius:10px;background:var(--panel);color:var(--ink);box-shadow:0 8px 26px rgba(0,0,0,.4);font-size:14px;line-height:1}
#zmPop b{min-width:58px;font-weight:700;font-variant-numeric:tabular-nums}
#zmPop button{display:grid;place-items:center;min-width:34px;height:34px;padding:0;border:0;border-radius:17px;background:none;color:inherit;font:inherit;font-size:20px;cursor:pointer}
#zmPop button:is(:hover,:focus-visible){background:color-mix(in srgb,var(--ink) 13%,transparent)}
#zmPop button:disabled{opacity:.35;cursor:default;background:none}
#zmPop button.rs{margin-left:8px;padding:0 16px;border:1px solid color-mix(in srgb,var(--ink) 38%,transparent);font-size:14px;font-weight:700}`; document.head.appendChild(css);
  function next(d) {
    var z = H.now(), m = H.range(), real = window.innerWidth * H.cur() / 100;   // above 130% only while the page still gets 900px
    var l = ST.filter(function (x) { return x >= m[0] && x <= m[1] && (d < 0 ? x < z : x > z && (x <= 130 || real * 100 / x >= 900)); });
    return d < 0 ? l[l.length - 1] : l[0];
  }
  function close(back) { clearTimeout(t); hold = false; if (!pop) return; pop.remove(); pop = null; H.b.setAttribute('aria-expanded', 'false'); if (back === true) H.b.focus(); }
  function later() { clearTimeout(t); if (!hold) t = setTimeout(close, 1800); }
  function paint() {
    var z = H.now(); pop.style.zoom = 100 / H.cur(); pop.querySelector('b').textContent = z + '%';
    pop.querySelector('[data-zm="-"]').disabled = !next(-1); pop.querySelector('[data-zm="+"]').disabled = !next(1);
  }
  function open() {
    if (!pop) {
      pop = document.createElement('div'); pop.id = 'zmPop'; pop.setAttribute('role', 'group'); pop.setAttribute('aria-label', '화면 크기');
      pop.innerHTML = '<b aria-live="polite"></b><button type="button" data-zm="-" title="작게 (Ctrl −)" aria-label="작게">−</button><button type="button" data-zm="+" title="크게 (Ctrl +)" aria-label="크게">+</button><button type="button" class="rs" data-zm="0" title="100%로 (Ctrl 0)">초기화</button>';
      var r = H.b.getBoundingClientRect(), k = H.cur() / 100;   // real pixels
      pop.style.top = Math.round((r.width ? r.bottom + 6 : 60) * k) + 'px'; pop.style.right = Math.round(Math.max(8, r.width ? (window.innerWidth - r.right) * k : 12)) + 'px';
      pop.onclick = function (e) { var b = e.target.closest('[data-zm]'); if (b) { hold = true; step(b.getAttribute('data-zm')); } };
      document.body.appendChild(pop); H.b.setAttribute('aria-expanded', 'true');
    }
    paint(); later();
  }
  function step(d) {
    var z = d === '0' ? 100 : next(d === '-' ? -1 : 1);
    if (z) {
      try { localStorage.setItem('yagobi.zoom', String(z)); } catch (e) { }
      H.look(); [].forEach.call(document.querySelectorAll('[data-nszoom]'), function (b) { b.classList.toggle('on', b.getAttribute('data-nszoom') === String(z)); });
    }
    open();
  }
  document.addEventListener('click', function (e) { if (pop && !pop.contains(e.target) && !H.b.contains(e.target)) close(); }, true);
  window.addEventListener('keydown', function (e) { if (e.key === 'Escape' && pop) { e.stopPropagation(); close(true); } }, true);
  Y.mods = Y.mods || {};
  Y.mods.zoom = function (host, d) { H = host; if (d) step(d); else if (pop) close(); else { hold = true; open(); } };
})();
