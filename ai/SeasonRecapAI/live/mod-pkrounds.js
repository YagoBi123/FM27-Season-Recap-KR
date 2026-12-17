/* Only loaded on the live match centre's penalty panel. Read released incidents, never infer outcomes from a total. */
(function () {
  'use strict';
  var Y = window.YG;
  if (!Y || Y.mods.pkrounds) return;

  function rounds(m) {
    var limit = Math.min.apply(null, [m.cs, m.lcs].filter(function (n) { return Number.isFinite(n) && n >= 0; }));
    var hit = String(Y.loadJson('yagobi.psomap', '7')) === '8' ? '8' : '7';
    function team(list) {
      return (list || []).filter(function (i) {
        return i && /^[78]$/.test(String(i.type)) && !(+i.slice > limit);
      }).map(function (i) { return String(i.type) === hit ? 1 : -1; });
    }
    var h = team(m.hInc), a = team(m.aInc), n = Math.max(h.length, a.length);
    var hs = h.filter(function (v) { return v > 0; }).length, as = a.filter(function (v) { return v > 0; }).length;
    var decided = n <= 5 ? hs > as + 5 - a.length || as > hs + 5 - h.length : h.length === a.length && hs !== as;
    var current = !m.done && !decided && h.length === a.length ? n + 1 : Math.max(1, n);
    var end = Math.max(current, 5);
    return { home: h, away: a, current: current, first: Math.max(1, end - 9), end: end };
  }

  function html(m) {
    if (!m || m.replay === 'True' || m.done) return '';
    var p = rounds(m);
    if (!p.home.length && !p.away.length && !/pen|shoot|승부|^pk$/i.test(String(m.period || ''))) return '';
    if (!document.getElementById('pkr-style')) {
      var s = document.createElement('style'); s.id = 'pkr-style';
      s.textContent = '.pkr{font-size:13px;line-height:1.2;box-sizing:border-box;width:min(100%,448px);margin:6px auto;padding:8px 10px;border:1px solid var(--pk-border,#43505c);border-radius:8px;color:var(--pk-fg,#f2f5f9);background:var(--pk-bg,#14212d);font-variant-numeric:tabular-nums;container-type:inline-size}' +
        '.pkr-row{display:grid;align-items:center;grid-template-columns:minmax(65px,1fr) repeat(var(--kicks),minmax(0,28px));text-align:center;min-height:25px;gap:1px}' +
        '.pkr .pkr-row>b{min-width:0;text-align:left;font-size:13px;white-space:normal;overflow-wrap:anywhere;word-break:keep-all}.pkr .pkr-head{color:var(--pk-muted,#c1ccda);font-size:12px}.pkr .pkr-head>.now{color:var(--pk-fg,#fff);font-weight:900}' +
        '.pkr-row:not(.pkr-head)>span{display:grid;place-items:center;justify-self:center;box-sizing:border-box;width:min(100%,20px);aspect-ratio:1;border-radius:50%;font-size:14px;font-weight:800;color:white;background:var(--pk-hit,#057357)}' +
        '.pkr-row:not(.pkr-head)>span.miss{background:var(--pk-miss,#af3e3c)}.pkr-row:not(.pkr-head)>span.wait{background:none;border:2px solid var(--pk-muted,#91a5ba)}' +
        '@container (max-width:332px){.pkr-head span:not(.first):not(.now){visibility:hidden}.pkr-row:not(.pkr-head)>span{font-size:12px}}';
      document.head.appendChild(s);
    }
    function row(name, kicks) {
      var label = Y.esc(name || ''), cells = '';
      for (var i = p.first; i <= p.end; i++) {
        var v = kicks && kicks[i - 1], cls = v === 1 ? 'hit' : v === -1 ? 'miss' : 'wait';
        if (!kicks) cells += '<span class="' + (i === p.current ? 'now' : i === p.first ? 'first' : '') + '">' + i + '</span>';
        else cells += '<span class="' + cls + '" aria-label="' + i + '번 ' + (v === 1 ? '성공' : v === -1 ? '실패' : '대기') + '">' + (v === 1 ? '✓' : v === -1 ? '×' : '') + '</span>';
      }
      return '<div class="pkr-row' + (kicks ? '' : ' pkr-head') + '"><b title="' + label + '">' + label + '</b>' + cells + '</div>';
    }
    return '<div class="pkr" style="--kicks:' + (p.end - p.first + 1) + '">' +
      row('PK · ' + p.current + '번') + row(m.home, p.home) + row(m.away, p.away) + '</div>';
  }
  Y.mods.pkrounds = { html: html };
})();
