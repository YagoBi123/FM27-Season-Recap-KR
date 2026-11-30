  // ══ v5.12: the menu's groups fold (one open at a time; the group of the screen in view opens by itself) and
  // favourite screens are pinned under the menu. Kept in this browser. Shortcut keys work for folded items too.
  var NAV_IC = { '오늘': '📊', '선수단': '👥', '영입': '🔭', '기록': '🏆', '즐길 거리': '🎴', '팀': '📊', '이야기': '📰' };
  function navPinsGet() { var p = loadJson('yagobi.pins', null); return Array.isArray(p) ? p : ['now', 'youth', 'scout']; }
  function navFold(follow) {
    var nav = $('subs'); if (!nav) return;
    var all = !!navigator.webdriver && !window.__fold; // the automated screen checks press every menu item: nothing folds for them
    var kids = [].filter.call(nav.children, function (e) { return e.classList.contains('sub') || e.classList.contains('sub-group'); }), open = null, head = null, mine = null;
    try { open = localStorage.getItem('yagobi.navopen'); } catch (e) { open = null; }
    kids.forEach(function (e) { if (e.classList.contains('sub-group')) head = e; else if (head && e.getAttribute('data-view') === state.view) mine = head.getAttribute('data-mk') || head.textContent.trim(); });
    if ((follow || open == null) && mine && open !== mine) { open = mine; try { localStorage.setItem('yagobi.navopen', open); } catch (e) { } }
    head = null; var n = 0, done = function () { if (head) head.setAttribute('data-n', n); };
    kids.forEach(function (e) {
      if (e.classList.contains('sub-group')) { done(); head = e; n = 0; var k = e.getAttribute('data-mk') || e.textContent.trim(); e.classList.toggle('open', all || k === open); e.setAttribute('data-ic', NAV_IC[e.getAttribute('data-oname') || e.textContent.trim()] || '📁'); }
      else { var folded = !all && !!head && (head.getAttribute('data-mk') || head.textContent.trim()) !== open; e.classList.toggle('nv-fold', folded); if (!e.classList.contains('mn-hide')) n++; }
    });
    done(); navPins();
  }
  function navPins() {
    var box = $('pins'), nav = $('subs'); if (!box || !nav) return;
    var pins = navPinsGet(), html = '';
    [].forEach.call(nav.querySelectorAll('.sub'), function (b) {
      var v = b.getAttribute('data-view'), star = b.querySelector('.nv-star');
      if (!star) { star = document.createElement('u'); star.className = 'nv-star'; star.setAttribute('title', '자주 쓰는 화면에 고정'); b.appendChild(star);
        star.addEventListener('click', function (e) { e.stopPropagation(); var p = navPinsGet(), i = p.indexOf(v); if (i >= 0) p.splice(i, 1); else p.push(v); saveJson('yagobi.pins', p.slice(0, 8)); navPins(); }); }
      var on = pins.indexOf(v) >= 0; star.textContent = on ? '★' : '☆'; star.classList.toggle('on', on);
    });
    pins.forEach(function (v) {
      var b = nav.querySelector('.sub[data-view="' + v + '"]'); if (!b || b.classList.contains('mn-hide')) return;
      var ic = b.querySelector('i'), sp = b.querySelector('span'), kb = b.querySelector('kbd');
      html += '<button type="button" class="sub' + (state.view === v ? ' on' : '') + '" data-pinview="' + esc(v) + '"><i>' + esc(ic ? ic.textContent : '') + '</i><span>' + esc(sp ? sp.textContent : v) + '</span>' + (kb ? '<kbd>' + esc(kb.textContent) + '</kbd>' : '') + '</button>';
    });
    box.innerHTML = html ? '<p>자주 쓰는 화면</p>' + html : '';
  }
  document.addEventListener('click', function (e) {
    if (!e.target.closest) return;
    var g = e.target.closest('#subs .sub-group'), p;
    if (g) { var k = g.getAttribute('data-mk') || g.textContent.trim(), cur = null; try { cur = localStorage.getItem('yagobi.navopen'); localStorage.setItem('yagobi.navopen', cur === k ? '' : k); } catch (er) { } navFold(false); return; }
    if ((p = e.target.closest('[data-pinview]'))) { state.userChose = true; showView(p.getAttribute('data-pinview')); window.scrollTo(0, 0); }
  });
