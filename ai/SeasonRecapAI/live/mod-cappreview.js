// Loaded when the caption settings preview is opened.
window.YG.mods.cappreview = function (box, hooks) {
  'use strict';
  const { capRules, capSolidRule, ovCfg, loadMod, coachAv, capSkin, capLookGet, wait,
    bsvOn, coachVoice, capLookChat, coachLine, coNums, coCatChip, capPinSk, esc, coachName, capSize } = hooks;
  function capPvCss() {
    if (document.getElementById('capPvCss')) return; var css = [];
    try { capRules(function (r) { var sel = r.selectorText.split(/,(?![^(]*\))/).filter(function (x) { return x.indexOf('html.overlay #ovRoot.cap') >= 0; }).map(function (x) { return x.replace(/html\.overlay #ovRoot\.cap/g, '.co-cappv .cappv.cap'); }); if (sel.length) css.push(sel.join(', ') + ' { ' + r.style.cssText + ' }'); }); } catch (e) { }
    var el = document.createElement('style'); el.id = 'capPvCss'; el.textContent = css.join('\n'); document.head.appendChild(el);
    try { [].forEach.call(el.sheet.cssRules, capSolidRule); } catch (e) { }
  }
  function capPvDraw(box) {
    if (!box) return; capPvCss(); var c = ovCfg();
    if (c.capStyle === 'info') {
      loadMod('infocap', function () { if (ovCfg().capStyle === 'info') YG.mods.infocap.preview(box, coachAv); });
      return;
    }
    var skin = capSkin(), chat = c.capStyle === 'pin' || c.capStyle === 'line', ui = capLookGet();
    if (!ui) wait(box);
    if (ui && !skin && bsvOn()) {
      var e = { k: 'press', cat: 'flow', tone: 'o', when: "55'", text: coachVoice('상대 Henry 평점이 8.5예요. 밀착 마크를 고려해 보세요.'), chips: ['슈팅 6', '유효 슈팅 4'] };
      var sample = chat ? capLookChat(ui, e, c, true) : ui.card(e, c, false, true);
      var rows = '<div class="pv-r"><b>원정석7</b>두 번째 공 잘 따내자</div><div class="pv-r"><b>북쪽스탠드</b>한 골만 더</div>';
      box.innerHTML = '<div class="cappv cl-preview st-' + (chat ? 'pin' : c.capStyle) + '">' +
        (chat ? '<div class="pv-h">● 팬 채팅</div>' + (c.capStyle === 'line' ? rows + sample : sample + rows) : sample) + '</div>';
      return;
    }
    var n = coachLine('halfD', {}) || '전반 수고했어요. 후반에 하나만 넣죠.', o1 = coachLine('ontop', { a: '1.24', b: '0.41' }, 0) || 'xG 1.24 대 0.41.', o2 = coachLine('tired', { p: '9번', v: 68 }, 0) || '9번 체력 68%.';
    var olds = c.capStack ? '<div class="cap-olds"><p class="cap-o"><i>31\'</i>' + coNums(o2) + '</p><p class="cap-o"><i>38\'</i>' + coNums(o1) + '</p></div>' : '';
    var pvChip = bsvOn() ? coCatChip('📈 최근 흐름', 'o') : '', pvNx = bsvOn() ? '<div class="co-nx">▶ 후반 첫 15분 라인 간격 유지</div>' : '';
    if (chat) { box.innerHTML = '<div class="cappv st-pin"><div class="pv-h">● 팬 채팅</div><div class="ovf-pin' + capPinSk() + '">' + coachAv() + '<div><div class="op-h">📌 ' + esc(coachName()) + (pvChip ? ' ' + coCatChip('📈 최근 흐름', 'o', 'span', 'op-cat') : '') + '<em>하프타임</em></div><p>' + coNums(n) + '</p>' + pvNx + '</div></div><div class="pv-r"><b>wolf98_</b>후반 가자</div><div class="pv-r"><b>찰턴바라기12</b>한 골만 더</div></div>'; return; }
    box.innerHTML = '<div class="cappv cap' + (bsvOn() ? ' bsv' : '') + ' st-' + c.capStyle + (skin ? ' sk-' + skin + ' skn' : '') + '">' + olds + '<div class="cap-row"><span class="cap-ph">' + coachAv() + '</span><div class="cap-bd"><div class="cap-nm"><b>' + esc(coachName()) + '</b>' + pvChip + '<i>하프타임</i></div><p>' + coNums(n) + '</p>' + pvNx + '</div></div></div>';
    capSize(box.firstChild);
  }
  capPvDraw(box);
};
