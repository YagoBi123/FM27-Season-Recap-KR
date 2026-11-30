p='/home/claude/src_ai/SeasonRecapAI/live/app.js'; s=open(p,encoding='utf-8').read()
def rep(x,y,n=1):
    global s
    assert s.count(x)==n,(s.count(x),x[:80]); s=s.replace(x,y)
code = r'''  // ══ Menu customising: order (also across groups), names, icons, hidden items. Kept in this browser; shortcuts stay with their item.
  function menuCfg() { var c = {}; try { c = JSON.parse(localStorage.getItem('yagobi.menu') || '{}') || {}; } catch (e) { c = {}; } return { order: Array.isArray(c.order) ? c.order : [], hide: c.hide || {}, name: c.name || {}, icon: c.icon || {} }; }
  function menuSave(c) { try { localStorage.setItem('yagobi.menu', JSON.stringify(c)); } catch (e) { } }
  function menuParts() {
    var nav = $('subs'); if (!nav) return [];
    var els = [].slice.call(nav.children).filter(function (e) { return e.classList.contains('sub') || e.classList.contains('sub-group'); });
    els.forEach(function (e, i) {
      if (e.hasAttribute('data-def')) return; e.setAttribute('data-def', i);
      if (e.classList.contains('sub')) { var sp = e.querySelector('span'), ic = e.querySelector('i'); e.setAttribute('data-mk', e.getAttribute('data-view')); e.setAttribute('data-oname', sp ? sp.textContent : ''); e.setAttribute('data-oicon', ic ? ic.textContent : ''); }
      else { e.setAttribute('data-mk', 'g:' + e.textContent.trim()); e.setAttribute('data-oname', e.textContent.trim()); }
    });
    return els.sort(function (a, b) { return a.getAttribute('data-def') - b.getAttribute('data-def'); });
  }
  function menuOrder(c) {
    var keys = menuParts().map(function (e) { return e.getAttribute('data-mk'); }), res = [];
    c.order.forEach(function (k) { if (keys.indexOf(k) >= 0 && res.indexOf(k) < 0) res.push(k); });
    keys.forEach(function (k, i) { if (res.indexOf(k) < 0) res.splice(i ? res.indexOf(keys[i - 1]) + 1 : 0, 0, k); });
    return res;
  }
  function menuApply() {
    var nav = $('subs'), D = menuParts(); if (!nav || !D.length) return;
    var c = menuCfg(), by = {}; D.forEach(function (e) { by[e.getAttribute('data-mk')] = e; });
    var head = null, shown = 0, done = function () { if (head) head.classList.toggle('mn-hide', !shown); };
    menuOrder(c).forEach(function (k) {
      var e = by[k], nm = String(c.name[k] || '').trim() || e.getAttribute('data-oname'); nav.appendChild(e);
      if (e.classList.contains('sub')) { var sp = e.querySelector('span'), ic = e.querySelector('i'); if (sp) sp.textContent = nm; if (ic) ic.textContent = String(c.icon[k] || '').trim() || e.getAttribute('data-oicon'); e.classList.toggle('mn-hide', !!c.hide[k]); if (!c.hide[k]) shown++; }
      else { done(); head = e; shown = 0; e.textContent = nm; }
    });
    done();
  }
  function openMenuEdit() {
    var old = document.querySelector('.mn-ov'); if (old) old.remove();
    var ov = el('<div class="tw-ov mn-ov"><div class="tw-box mn-box"><button type="button" class="tw-x" aria-label="닫기">✕</button><span class="cb-kicker">🧩 메뉴 꾸미기</span><h2>왼쪽 메뉴를 원하는 대로</h2><p class="mn-tip">▲▼로 순서를 옮기고(다른 묶음으로도 넘어가요), 이름과 아이콘을 바꾸고, 안 쓰는 메뉴는 숨기세요. 바꾸는 즉시 왼쪽 메뉴에 반영돼요. 단축키는 그대로예요.</p><div class="mn-list"></div><div class="sum-acts"><button type="button" class="ghost" data-mnreset="1">↺ 기본값으로 되돌리기</button><button type="button" class="primary" data-mnok="1">완료</button></div></div></div>').firstChild;
    document.body.appendChild(ov);
    var list = ov.querySelector('.mn-list');
    var draw = function (focusKey) {
      var c = menuCfg(), by = {}; menuParts().forEach(function (e) { by[e.getAttribute('data-mk')] = e; });
      var ord = menuOrder(c);
      list.innerHTML = ord.map(function (k, i) {
        var e = by[k], g = k.indexOf('g:') === 0, kb = g ? null : e.querySelector('kbd');
        return '<div class="mn-row' + (g ? ' g' : '') + (c.hide[k] ? ' off' : '') + '" data-k="' + esc(k) + '"><span class="mn-mv"><button type="button" data-mnmv="-1"' + (i === 0 ? ' disabled' : '') + ' aria-label="위로">▲</button><button type="button" data-mnmv="1"' + (i === ord.length - 1 ? ' disabled' : '') + ' aria-label="아래로">▼</button></span>'
          + (g ? '<em class="mn-g">묶음 이름</em>' : '<input type="text" class="mn-ic" maxlength="4" data-mnf="icon" value="' + esc(c.icon[k] || '') + '" placeholder="' + esc(e.getAttribute('data-oicon')) + '" aria-label="아이콘">')
          + '<input type="text" class="mn-nm" maxlength="14" data-mnf="name" value="' + esc(c.name[k] || '') + '" placeholder="' + esc(e.getAttribute('data-oname')) + '" aria-label="이름">'
          + (g ? '' : '<kbd>' + esc(kb ? kb.textContent : '') + '</kbd><button type="button" class="mn-eye" data-mnhide="1">' + (c.hide[k] ? '🙈 숨김' : '👁 보임') + '</button>') + '</div>';
      }).join('');
      if (focusKey) { var r = [].filter.call(list.children, function (x) { return x.getAttribute('data-k') === focusKey; })[0]; if (r) { r.classList.add('moved'); try { r.scrollIntoView({ block: 'nearest' }); } catch (e) { } } }
    };
    draw();
    var close = function () { ov.remove(); document.removeEventListener('keydown', onKey); }, onKey = function (e) { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    ov.addEventListener('input', function (e) { var f = e.target.getAttribute && e.target.getAttribute('data-mnf'), row = f && e.target.closest('.mn-row'); if (!row) return; var c = menuCfg(), k = row.getAttribute('data-k'), v = e.target.value.replace(/[<>]/g, '').trim(); if (v) c[f][k] = v; else delete c[f][k]; c.order = menuOrder(c); menuSave(c); menuApply(); });
    ov.addEventListener('keydown', function (e) { if (/input/i.test(e.target.tagName)) e.stopPropagation(); });
    ov.onclick = function (e) {
      if (e.target === ov || e.target.closest('.tw-x') || e.target.closest('[data-mnok]')) return close();
      if (e.target.closest('[data-mnreset]')) { try { localStorage.removeItem('yagobi.menu'); } catch (er) { } menuApply(); return draw(); }
      var row = e.target.closest('.mn-row'); if (!row) return; var c = menuCfg(), k = row.getAttribute('data-k'), b;
      if ((b = e.target.closest('[data-mnmv]'))) { var ord = menuOrder(c), i = ord.indexOf(k), j = i + (+b.getAttribute('data-mnmv')); if (j < 0 || j >= ord.length) return; ord.splice(i, 1); ord.splice(j, 0, k); c.order = ord; menuSave(c); menuApply(); return draw(k); }
      if (e.target.closest('[data-mnhide]')) { if (c.hide[k]) delete c.hide[k]; else c.hide[k] = 1; c.order = menuOrder(c); menuSave(c); menuApply(); return draw(k); }
    };
  }
'''
rep("  // ══ Season recap images:", code + "  // ══ Season recap images:")
rep("  if ($('notiBtn')) $('notiBtn').onclick = openNotiSettings;","  if ($('notiBtn')) $('notiBtn').onclick = openNotiSettings;\n  try { menuApply(); } catch (e) { }\n  if ($('menuBtn')) $('menuBtn').onclick = openMenuEdit;")
# patch notes
rep("fixes: '왼쪽 메뉴에 🖼️ 시즌 리캡 추가(단축키 R) · 스토리의 리캡 버튼은 새 메뉴로 이동해요'","fixes: '왼쪽 메뉴에 🖼️ 시즌 리캡 추가(단축키 R) · 스토리의 리캡 버튼은 새 메뉴로 이동해요 · 왼쪽 아래 🧩 메뉴 꾸미기에서 메뉴 순서 · 이름 · 아이콘을 바꾸고 안 쓰는 메뉴를 숨길 수 있어요'")
rep("id: '5.8.16', big: true","id: '5.8.17', big: true")
open(p,'w',encoding='utf-8').write(s)
h='/home/claude/src_ai/SeasonRecapAI/live/index.html'; t=open(h,encoding='utf-8').read()
x='''  <button type="button" class="soundbtn" id="notiBtn"'''; assert t.count(x)==1
t=t.replace(x,'''  <button type="button" class="soundbtn" id="menuBtn" title="왼쪽 메뉴의 순서, 이름, 아이콘을 바꾸고 안 쓰는 메뉴를 숨겨요"><i>🧩</i><span>메뉴 꾸미기</span></button>\n'''+x)
open(h,'w',encoding='utf-8').write(t)
c=open('/tmp/post57.css',encoding='utf-8').read()
c+='''/* Menu customising */
.subs .mn-hide { display: none !important; }
.mn-box { width: min(560px, 100%); } .mn-tip { margin: 4px 0 12px; font-size: 13.5px; color: var(--muted); line-height: 1.5; }
.mn-list { display: grid; gap: 5px; max-height: min(56vh, 560px); overflow: auto; padding-right: 4px; }
.mn-row { display: grid; grid-template-columns: auto 52px minmax(0, 1fr) 30px 84px; gap: 8px; align-items: center; padding: 5px 8px; border-radius: 10px; border: 1px solid var(--hair); }
.mn-row.g { grid-template-columns: auto 52px minmax(0, 1fr); margin-top: 6px; border-style: dashed; } .mn-row.g .mn-g { font-style: normal; font-size: 11.5px; font-weight: 800; color: var(--muted); text-align: center; }
.mn-row.off { opacity: .55; } .mn-row.moved { border-color: var(--acc); box-shadow: 0 0 0 1px var(--acc) inset; }
.mn-mv { display: inline-flex; gap: 3px; } .mn-mv button, .mn-eye { font: inherit; font-size: 12.5px; padding: 5px 8px; border-radius: 8px; border: 1px solid var(--hair); background: none; color: var(--ink); cursor: pointer; } .mn-mv button:disabled { opacity: .3; cursor: default; } .mn-mv button:not(:disabled):hover, .mn-eye:hover { border-color: var(--acc); }
.mn-row input { min-width: 0; width: 100%; font: inherit; font-size: 14px; padding: 6px 8px; border-radius: 8px; border: 1px solid var(--hair); background: rgba(127,127,127,.08); color: var(--ink); } .mn-row input.mn-ic { text-align: center; padding: 6px 2px; } .mn-row input:focus { outline: none; border-color: var(--acc); }
.mn-row kbd { font-size: 11px; text-align: center; color: var(--muted); border: 1px solid var(--hair); border-radius: 5px; padding: 1px 0; } .mn-eye { white-space: nowrap; }
'''
open('/tmp/post57.css','w',encoding='utf-8').write(c)
