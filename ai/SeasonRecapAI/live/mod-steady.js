/* Yagobi 6.0.1 — 흔들리지 않는 경기 화면 (steady-v1)
   우리 경기 중에만 불러온다 (app.js load → loadMod('steady')). 시작 무게 0, FM 쪽 일 없음.

   1) 클릭 지킴이: 경기 중엔 골 · 카드 · 비서 말풍선 · 교체 카드가 새로 끼어들어 버튼이 순간 움직인다. 누르려던 버튼이 밀려
      다른 버튼(교체 · 전술)이 눌리던 것 (idle QA U12, 4경기 이상). 브라우저가 알려 주는 '레이아웃 이동'(사람이 누르지 않았는데
      움직인 것)을 0.7초 동안 기억하고, 누른 자리의 버튼이 방금 그 이동으로 마우스 밑에 들어온 것이면 그 클릭 하나만 막고
      "화면이 움직여서 막았어요 · 다시 눌러 주세요" 를 잠깐 보여 준다. 사람이 누른 뒤 생긴 이동(hadRecentInput)은 막지 않는다.
   2) 하프타임 팝업 예비 열기: 실험 기능이 켜져 있고 하프타임 자동 열기가 켜져 있는데 라커룸 창이 안 떴던 경기들
      (idle QA 사우샘프턴 · 브렌트퍼드). FM 이 'HalfTime' 이라고 하면 2초마다 라커룸 모듈을 깨워 (없으면 불러와서) 한 번 열게 한다.
      한 경기에 한 번만 (모듈의 H.auto 를 그대로 씀), 닫으면 다시 안 연다. */
(function () {
  'use strict';
  var Y = window.YG; if (!Y || (Y.mods && Y.mods.steady)) return;
  Y.mods = Y.mods || {};
  const match = () => Y.state?.data?.liveMatch?.match;
  const live = m => m?.live && !m.done;

  // ── 1) 클릭 지킴이 ──
  var SH = [], WIN = 700, MIN = 6, blockUntil = 0, PO = null;
  // A quiet layout can outlast the match. Keep the displacement, never a detached card.
  function trim(now) {
    while (SH.length && SH[0].t < now - WIN) SH.shift();
  }
  function start() {
    if (PO || typeof PerformanceObserver !== 'function') return;
    try {
      PO = new PerformanceObserver(l => {
        if (!live(match())) return;
        const t = Date.now();
        trim(t);
        for (const e of l.getEntries()) if (!e.hadRecentInput) {
          for (const {node, previousRect:p, currentRect:c} of e.sources || []) {
            if (!node) continue;
            const dx = (c.x || c.left || 0) - (p.x || p.left || 0);
            const dy = (c.y || c.top || 0) - (p.y || p.top || 0);
            if (Math.abs(dx) >= MIN || Math.abs(dy) >= MIN)
              SH.push({t, n:new WeakRef(node), dx, dy});
          }
        }
      });
      PO.observe({ type: 'layout-shift', buffered: false });
    } catch (e) { PO = null; }
  }
  function moved(t, x, y) {
    trim(Date.now());
    if (!SH.length) return false;
    const btn = t.closest?.('button,a,[role="button"],[data-v6tab],[data-pid],label,input,select,summary');
    if (!btn) return false;
    const r = btn.getBoundingClientRect();
    for (const {n,dx,dy} of SH) {
      if (!n.deref()?.contains(btn)) continue;
      // where the button was before the shift: the pointer was not on it then → it slid under the pointer
      const px = r.left - dx, py = r.top - dy;
      if (!(x >= px && x <= px + r.width && y >= py && y <= py + r.height)) return true;
    }
    return false;
  }
  function tip(x, y) {
    var el = document.getElementById('sty-tip');
    if (!el) { el = document.createElement('div'); el.id = 'sty-tip'; el.setAttribute('role', 'status'); el.style.cssText = 'position:fixed;z-index:99999;pointer-events:none;padding:6px 10px;border-radius:8px;background:var(--uin8, #111827);color:var(--uin39, #f3f4f6);font-size:13px;font-weight:700;box-shadow:0 6px 18px rgba(0,0,0,.35);transition:opacity .25s'; document.body.appendChild(el); }
    el.textContent = '화면이 움직여서 이 클릭은 막았어요 · 다시 눌러 주세요';
    el.style.left = Math.max(8, Math.min(window.innerWidth - 330, x - 150)) + 'px'; el.style.top = Math.max(8, y - 44) + 'px'; el.style.opacity = '1';
    clearTimeout(el._t); el._t = setTimeout(function () { el.style.opacity = '0'; }, 1600);
  }
  document.addEventListener('pointerdown', function (e) {
    if (!PO || !live(match()) || e.button !== 0 || !e.isTrusted) return;
    if (moved(e.target, e.clientX, e.clientY)) { blockUntil = Date.now() + 600; e.preventDefault(); e.stopImmediatePropagation(); tip(e.clientX, e.clientY); try { Y.diagNote && Y.diagNote('steady: click held after layout shift'); } catch (er) { } }
  }, true);
  ['mousedown', 'mouseup', 'click'].forEach(function (k) { document.addEventListener(k, function (e) { if (Date.now() < blockUntil && e.isTrusted) { e.preventDefault(); e.stopImmediatePropagation(); if (k === 'click') blockUntil = 0; } }, true); });

  // ── 2) 하프타임 팝업 예비 열기 ──
  var HL = 0;
  function report() {
    const HT = Y.mods.halftime;
    if (!HT && !HL && Y.loadMod) {
      HL = 1;
      const load = () => Y.loadMod('halftime');
      if (Y.mods.subs) load();
      else Y.loadMod('subs', load);   // ht-info-v5: mod-subs knows who is on the pitch now (subs, positions); its own buttons are off
    }
    return HT;
  }
  const off = k => localStorage.getItem('yagobi.' + k) === 'off';
  function htKick(m) {
    try {
      if (!/Half.?Time/i.test(m.period) || off('ht.auto') || off('pop.htpop')) return;   // ht-info-v4: no lab gate
      report()?.tick?.();
    } catch (e) { }
  }

  // ft-rep-v1 (jacob 12-14 KST "경기끝나면 … 조합해서"): the 📊 경기 끝 리포트 opens once when a match we saw live ends
  let seen, prior;   // The live date can briefly disappear before FT.
  function ftKick(m) {
    try {
      if (!m) return;
      const id = [m.date || '', m.home || '', m.away || ''].join('|');
      if (live(m) && !/full\s*-?\s*time/i.test(m.period)) { if (seen !== id) { prior = seen; seen = id; } return; }   /* Fable ft #1: back in play after a false end */
      if ((seen !== id && prior !== id) || !(m.done || /^\s*full\s*-?\s*time\s*$/i.test(m.period))) return;
      if (off('pop.ftpop')) { seen = prior = null; return; }
      const HT = report();
      if (!HT) return;
      seen = prior = null;
      HT.ftOpen?.();
    } catch (e) { }
  }
  var T = setInterval(() => {
    const m = match();
    ftKick(m);
    if (!live(m)) { SH.length = 0; return; }
    trim(Date.now());
    start();
    htKick(m);
  }, 2000);
  start();
  Y.mods.steady = { stop: function () { clearInterval(T); SH.length = 0; seen = prior = null; if (PO) { try { PO.disconnect(); } catch (e) { } PO = null; } } };
})();
