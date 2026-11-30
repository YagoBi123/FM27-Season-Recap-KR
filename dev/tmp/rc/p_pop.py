f='/home/claude/src_ai/SeasonRecapAI/live/app.js'; s=open(f,encoding='utf-8').read()
def rep(a,b,n=1):
    global s
    assert s.count(a)==n,(s.count(a),a[:80]); s=s.replace(a,b)
rep("""  function nextCelebration() {
    var x = celebrateQueue.shift();
    if (!x) { celebrating = false; return; }
    celebrating = true;
    if (x.custom) { document.body.appendChild(x.custom); return; }
""","""  // Up to three waiting pop-ups are shown side by side (two on a narrower window, one on a small one), so a
  // match's result, its card pack and its data card can be read together instead of one after another.
  var celebOpen = 0;
  function celebSlots() {
    var boxes = [].filter.call(document.querySelectorAll('.celebrate.pop-slot'), function (b) { return !b.classList.contains('out'); });
    boxes.forEach(function (b, i) { b.style.left = (i * 100 / boxes.length) + '%'; b.style.width = (100 / boxes.length) + '%'; b.classList.toggle('pop-multi', boxes.length > 1); });
  }
  function nextCelebration() {
    if (celebOpen > 1) { celebOpen--; setTimeout(celebSlots, 0); return; } // one of several closed: the rest stay
    celebOpen = 0;
    var room = 1; try { var w = window.innerWidth / (zoomNow() / 100); room = document.body.classList.contains('mini') ? 1 : w >= 1700 ? 3 : w >= 1150 ? 2 : 1; } catch (e) { room = 1; }
    for (var k = 0; k < room; k++) {
      var nx = celebrateQueue[0]; if (!nx) break;
      if (k > 0 && nx.onGo) break; // a notice with its own page keeps the screen to itself
      var before = document.querySelectorAll('.celebrate').length;
      showCelebration(celebrateQueue.shift());
      var all = document.querySelectorAll('.celebrate'); if (all.length > before) all[all.length - 1].classList.add('pop-slot');
      celebOpen++;
      if (nx.onGo) break;
    }
    if (!celebOpen) { celebrating = false; return; }
    celebrating = true; celebSlots();
  }
  function showCelebration(x) {
    if (x.custom) { document.body.appendChild(x.custom); return; }
""")
# data card joins the queue after a match
a=s[s.index("    var c = cards[seedOf(id) % cards.length];\n    setTimeout(function () {"):s.index("  function renderLab(d) {")]
b="""    var c = cards[seedOf(id) % cards.length];
    if (state.mode !== 'live') { try { toast('📊', '오늘의 데이터 카드', String(c.title).replace(/<[^>]+>/g, '') + ' — 눌러서 데이터 랩에서 보기', 'lab'); } catch (e) { } return; }
    var box = document.createElement('div'); box.className = 'celebrate labpop';
    box.innerHTML = '<div class="lab-popc"><button type="button" class="cb-x" aria-label="닫기" title="닫기">✕</button>' + labCardHtml(c, true) + '<button type="button" class="cb-go">📊 데이터 랩에서 더 보기 →</button></div>';
    var close = function () { if (!box.parentNode) return; box.classList.add('out'); setTimeout(function () { box.remove(); nextCelebration(); }, 350); };
    box.onclick = function (e) {
      if (e.target.closest('.cb-go')) { if (state.mode !== 'live') setMode('live', true); state.userChose = true; showView('lab'); window.scrollTo(0, 0); close(); }
      else if (e.target.closest('.cb-x')) close();
    };
    // After the match result and the card pack, which are queued on the same read.
    setTimeout(function () { try { celebrateQueue.push({ custom: box, close: close }); if (!celebrating) nextCelebration(); } catch (e) { } }, 1500);
  }
"""
s=s.replace(a,b)
open(f,'w',encoding='utf-8').write(s)
