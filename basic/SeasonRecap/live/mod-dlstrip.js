/* dlstrip-v1 · The game's calendar, never the computer's clock.
 * Loaded only for the last two days or an inbox notice about those days.
 * No polling, no FM commands. The strip lives in normal flow above the sticky header. */
(function (Y) {
  'use strict';
  if (!Y || Y.mods.dlstrip) return;
  var el, market, close, title, reg, cart, current = '', activeDay = '';
  function key(d) { return Y.careerKey(d, 'dlstrip'); }
  function read(k) {
    var s = Y.loadJson(k, null);
    return s && typeof s === 'object' && !Array.isArray(s) ? s : {};
  }
  function time(text) {
    var m = /(?:^|[^\d])([01]?\d|2[0-3]):([0-5]\d)(?!\d)/.exec(String(text || ''));
    return m ? ('0' + m[1]).slice(-2) + ':' + m[2] : '';
  }
  function learn(d, to, subject, body) {
    // xferLearn already resolved 오늘/내일 against the date of the message.
    // Never store the text, only an explicit closing time for this deadline.
    var text = String(body || '').slice(0, 200);
    var exact = /(?:^|[^\d])([01]?\d|2[0-3]):([0-5]\d)\s*(?:까지|에?\s*마감|에?\s*닫)/.exec(text);
    var at = time(subject) || time(exact ? exact[1] + ':' + exact[2] : text);
    if (!at) return false;
    var k = key(d), s = read(k);
    if (s.to === to && s.at === at) return false;
    s.to = to; s.at = at;
    Y.saveJson(k, s);
    return true;
  }
  function mount() {
    var header = document.querySelector('header.top');
    if (!header) return;
    var style = document.createElement('style');
    style.textContent = [
      '#dlStrip{box-sizing:border-box;display:flex;align-items:center;justify-content:center;gap:14px;height:28px;max-height:30px;padding:0 12px;white-space:nowrap;background:#102139;color:#f5f8ff;border-bottom:1px solid #355070;font-size:13px;line-height:1.2;font-weight:600;font-variant-numeric:tabular-nums}',
      '#dlStrip strong{font-size:13px;font-weight:800;color:#ffe287}',
      '#dlStrip[data-left="0"] strong{color:#ffb5a5}',
      '#dlStrip span:not([hidden])::before{content:"·";margin-right:14px;color:#94b4cf}',
      '#dlStrip button{flex:none;display:inline-flex;align-items:center;justify-content:center;height:22px;min-height:0;margin:0;padding:0 10px;border:0;border-radius:4px;background:#ffe287;color:#102139;font:inherit;font-size:12px;font-weight:800;cursor:pointer}',
      '#dlStrip button:last-child{width:24px;padding:0;background:transparent;color:#dce9fc;font-size:14px}',
      '#dlStrip button:hover,#dlStrip button:focus-visible{color:#102139;background:white}',
      // Higher-priority notices win. A hidden/dismissed deadline restores the old home bands.
      'body:is(.reportmode,.fm-off) #dlStrip,body:has(>#compatBar,>.layout>.content>#banner:not([hidden])) #dlStrip{display:none!important}',
      'body:not(.reportmode,.fm-off):not(:has(>#compatBar,>.layout>.content>#banner:not([hidden]))) #dlStrip~.layout :is(.prs-strip,.dlcard){display:none!important}',
      '@media(max-width:600px){#dlStrip{gap:6px;padding:0 4px}#dlStrip span{display:none!important}#dlStrip button{padding:0 5px}}',
      '@media(max-width:340px){#dlStrip strong{font-size:11px}#dlStrip{gap:2px}}'
    ].join('\n');
    document.head.appendChild(style);
    el = document.createElement('div');
    el.id = 'dlStrip'; el.setAttribute('role', 'region'); el.setAttribute('aria-label', '이적 마감 안내');
    function part(tag) { return el.appendChild(document.createElement(tag)); }
    title = part('strong'); reg = part('span'); cart = part('span');
    cart.title = '영입 보드에서 완료·제외한 선수를 뺀 수';
    market = part('button'); market.type = 'button'; market.textContent = '이적시장 열기';
    market.onclick = function () { Y.navGo('market'); };
    close = part('button'); close.type = 'button'; close.textContent = '✕';
    close.title = '게임에서 오늘 하루 닫기'; close.setAttribute('aria-label', close.title);
    close.onclick = function () {
      if (!current) return;
      var s = read(current); s.closed = activeDay; Y.saveJson(current, s); hide();
    };
  }
  function hide() {
    current = activeDay = '';
    if (el && el.parentNode) el.remove();
  }
  function board(d, S, count) {
    if (!current || key(d) !== current) return;
    var n = S && S.board ? count(S) : 0;
    cart.hidden = !(n > 0);
    cart.textContent = n > 0 ? '장바구니 ' + n + '명' : '';
  }
  function draw(d, day, dl, count) {
    if (!dl || (dl.left !== 0 && dl.left !== 1)) return hide();
    var k = key(d), s = read(k), at = s.to === dl.w.to && time(s.at) || '23:00';
    // The normal live snapshot has only an ISO date. Use an FM time if included.
    var now = time(d.gameTime) || time(d.fmTime) || time(String(d.gameDate || '').slice(10));
    if (s.closed === day || (!dl.left && now && now >= at)) return hide();
    if (!el) mount();
    if (!el) return;
    current = k; activeDay = day;
    el.dataset.left = String(dl.left);
    title.textContent = '⏰ 이적 마감 ' + (dl.left ? '내일 ' : '오늘 ') + at;
    // Only a registration figure actually supplied by FM, never squad size or an estimate.
    var r = /(?:^|등록(?:\s*인원)?\s*[:：]?\s*|registered\s*[:：]?\s*)(\d{1,2})\s*\/\s*(\d{2})(?![\d/])/i.exec(String((d.training || {}).registration || '').trim());
    reg.hidden = !(r && +r[2] > 0 && +r[1] <= +r[2]);
    reg.textContent = reg.hidden ? '' : '등록 ' + r[1] + '/' + r[2] + ' · 남은 자리 ' + (+r[2] - +r[1]) + '명';
    var S; try { S = Y.scStore(d); } catch (e) { S = null; }
    board(d, S, count);
    if (!el.parentNode) document.querySelector('header.top').before(el);
  }
  Y.mods.dlstrip = { draw: draw, board: board, learn: learn };
})(window.YG);
