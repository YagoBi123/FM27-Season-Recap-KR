using System.Linq;
using System.Text;

namespace SeasonReview
{
    // v2.10 in the browser: the MVP pack opening, card pictures to save, the conquest dex, the
    // black museum and the season weather report.
    internal sealed partial class HtmlRenderer
    {
        private static string TabIcon(string id) => id switch
        {
            "summary" => "🏠 ", "now" => "📍 ", "wrapped" => "▶ ", "career" => "🛣️ ", "achievements" => "🏆 ", "fut" => "🃏 ",
            "story" => "📖 ", "fans" => "📣 ", "league" => "⚽ ", "timeline" => "📅 ", "lineup" => "📋 ",
            "players" => "👟 ", "awards" => "🏅 ", "injuries" => "🩹 ", "youth" => "🌱 ", "transfers" => "💸 ", "finances" => "💰 ",
            "board" => "🏛️ ", "outlook" => "🔭 ", _ => "",
        };

        private void WriteSpotlight(StringBuilder h, bool compact = false)
        {
            if (_doc.Spotlight.Count == 0) return;
            h.AppendLine(compact ? "<div class=\"spotlight compact\">" : "<div class=\"spotlight\">");
            foreach (var spot in _doc.Spotlight)
                h.Append("<a class=\"spot spot-").Append(E(spot.Kind)).Append("\" href=\"#").Append(E(spot.Target)).Append("\" data-spot=\"").Append(E(spot.Kind))
                    .Append("\"><span class=\"spot-ico\">").Append(E(spot.Icon)).Append("</span><span class=\"spot-copy\"><b>").Append(E(spot.Title)).Append("</b><small>")
                    .Append(E(spot.Sub)).AppendLine("</small></span><i>→</i></a>");
            h.AppendLine("</div>");
        }

        private void WriteFutPack(StringBuilder h, FutPack pack)
        {
            var c = pack.Card;
            h.Append("<div class=\"pack t").Append(c.Tier).Append(" k-").Append(E(c.Kind)).AppendLine("\" data-pack>");
            h.Append("<div class=\"pack-stage\"><button type=\"button\" class=\"pack-box\"><span class=\"pack-shine\"></span><span class=\"pack-logo\">FUT</span><span class=\"pack-title\">")
                .Append(E(pack.Title)).Append("</span><span class=\"pack-season\">").Append(E(pack.Season)).Append("</span><span class=\"pack-hint\">").Append(E(pack.Hint))
                .Append("</span></button><div class=\"pack-steps\"><span class=\"ps ps2\">").Append(E(c.Position)).Append("</span><span class=\"ps ps3\">");
            Art(h, _art.Crest, "pack-crest");
            h.Append("</span><span class=\"ps ps4\">").Append(c.Overall).AppendLine("</span></div></div>");
            h.AppendLine("<div class=\"pack-card\">");
            WriteFutCard(h, c, pack.Season, "big");
            h.Append("</div><button type=\"button\" class=\"pack-skip\">").Append(E(pack.SkipLabel)).AppendLine("</button></div>");
        }

        private void WriteConquestDex(StringBuilder h, ConquestDex dex)
        {
            int pct = dex.Entries.Count == 0 ? 0 : dex.Conquered * 100 / dex.Entries.Count;
            h.Append("<div class=\"dex\"><div class=\"dex-head\"><strong>").Append(E(dex.Summary)).Append("</strong><span class=\"dex-bar\"><i style=\"width:")
                .Append(pct).Append("%\"></i></span>");
            if (!string.IsNullOrEmpty(dex.NemesisLabel)) h.Append("<p class=\"dex-nemesis\">").Append(E(dex.NemesisLabel)).Append("</p>");
            h.AppendLine("</div><div class=\"dex-grid\">");
            foreach (var e in dex.Entries)
            {
                bool won = e.Won > 0;
                h.Append("<div class=\"dex-mon").Append(won ? " won" : " locked").Append("\"><span class=\"dex-logo\">");
                if (e.Logo?.Bytes != null) Art(h, e.Logo, "dex-art");
                else h.Append("<b>").Append(E(string.IsNullOrEmpty(e.Team) ? "?" : e.Team.Substring(0, 1))).Append("</b>");
                h.Append("</span><span class=\"dex-name\">").Append(E(won ? e.Team : e.Team)).Append("</span><small>").Append(e.Won).Append('-').Append(e.Drawn).Append('-').Append(e.Lost)
                    .AppendLine("</small></div>");
            }
            h.Append("</div><p class=\"note\">").Append(E(dex.Note)).AppendLine("</p></div>");
        }

        private void WriteMuseum(StringBuilder h, BlackMuseum museum)
        {
            h.Append("<div class=\"museum\"><p class=\"museum-intro\">").Append(E(museum.Intro)).AppendLine("</p><div class=\"museum-hall\">");
            int number = 1;
            foreach (var x in museum.Exhibits)
            {
                h.Append("<figure class=\"exhibit\"><div class=\"frame\"><span class=\"ex-icon\">").Append(E(x.Icon)).Append("</span><strong>").Append(E(x.Value))
                    .Append("</strong></div><figcaption><small>No. ").Append(number++.ToString("00")).Append("</small><b>").Append(E(x.Title)).Append("</b><span>")
                    .Append(E(x.Caption)).AppendLine("</span></figcaption></figure>");
            }
            h.Append("</div><p class=\"note\">").Append(E(museum.Note)).AppendLine("</p></div>");
        }

        private void WriteWeather(StringBuilder h, SeasonWeather weather)
        {
            h.Append("<div class=\"weather\"><p class=\"weather-head\">📡 ").Append(E(weather.Headline)).AppendLine("</p><div class=\"weather-strip\">");
            foreach (var m in weather.Months)
                h.Append("<div class=\"wx l").Append(m.Level).Append("\"><span class=\"wx-m\">").Append(E(m.Month)).Append("</span><span class=\"wx-i\">").Append(E(m.Icon))
                    .Append("</span><b>").Append(E(m.Temperature)).Append("</b><span class=\"wx-l\">").Append(E(m.Label)).Append("</span><small>").Append(E(m.Record)).AppendLine("</small></div>");
            h.Append("</div><p class=\"note\">").Append(E(weather.Note)).AppendLine("</p></div>");
        }
    }

    internal static class Fun3Theme
    {
        public const string Styles = @"
/* v2.10 pack opening */
.pack { position:relative; display:flex; flex-direction:column; align-items:center; gap:10px; padding:22px 10px 16px; margin-bottom:14px; border-radius:18px; overflow:hidden; background:radial-gradient(600px 260px at 50% 40%,rgba(255,255,255,.06),transparent 70%),#0b1220; --glow:var(--gold); }
.pack.t4 { --glow:#ffd24a; } .pack.k-mvp { --glow:#b56cff; } .pack.k-tots { --glow:#5c8dff; } .pack.k-boot { --glow:#ff5ea2; } .pack.k-future { --glow:#36e0d0; }
.pack-stage { position:relative; width:220px; height:310px; display:grid; place-items:center; }
.pack-box { position:relative; width:200px; height:290px; border:0; cursor:pointer; border-radius:14px; overflow:hidden; color:#1a1205; font:inherit; background:linear-gradient(160deg,#fff4c2,var(--gold) 45%,#8a5a07); box-shadow:0 0 0 3px rgba(255,255,255,.25),0 20px 40px -10px var(--glow); display:flex; flex-direction:column; align-items:center; justify-content:center; gap:8px; transition:transform .3s; }
.pack-box:hover { transform:translateY(-4px) rotate(-1deg); }
.pack-logo { font-size:44px; font-weight:900; letter-spacing:.08em; } .pack-title { font-weight:900; font-size:16px; } .pack-season { font-size:12px; opacity:.7; } .pack-hint { font-size:12px; margin-top:16px; padding:4px 12px; border-radius:999px; background:rgba(0,0,0,.15); }
.pack-shine { position:absolute; inset:-60%; background:linear-gradient(115deg,transparent 42%,rgba(255,255,255,.7) 50%,transparent 58%); animation:futShine 3s ease-in-out infinite; }
.pack-steps { position:absolute; inset:0; display:grid; place-items:center; pointer-events:none; }
.ps { position:absolute; opacity:0; transform:scale(.6); transition:all .45s cubic-bezier(.2,.9,.2,1.3); color:#fff; font-weight:900; text-shadow:0 0 24px var(--glow),0 0 6px var(--glow); }
.ps2 { font-size:64px; } .ps4 { font-size:110px; } .pack-crest { width:120px; height:120px; background-size:contain !important; filter:drop-shadow(0 0 18px var(--glow)); }
.pack-card { display:none; } .pack-skip { display:none; border:1px solid var(--line); background:transparent; color:var(--muted); border-radius:999px; padding:4px 14px; cursor:pointer; font:inherit; font-size:12px; }
.pack:not(.js) .pack-stage { display:none; } .pack:not(.js) .pack-card { display:block; }
.pack.js[data-step] .pack-skip { display:inline-block; } .pack.js[data-step='5'] .pack-skip { display:none; }
.pack[data-step='1'] .pack-box { animation:packShake .9s ease-in-out both; }
@keyframes packShake { 0%,100% { transform:none; } 20% { transform:rotate(-4deg) scale(1.03); } 40% { transform:rotate(4deg) scale(1.06); } 60% { transform:rotate(-6deg) scale(1.08); } 80% { transform:rotate(6deg) scale(1.1); box-shadow:0 0 80px 20px var(--glow); } }
.pack[data-step='2'] .pack-box,.pack[data-step='3'] .pack-box,.pack[data-step='4'] .pack-box,.pack[data-step='5'] .pack-stage { display:none; }
.pack[data-step='2'],.pack[data-step='3'],.pack[data-step='4'] { background:radial-gradient(400px 300px at 50% 45%,var(--glow),transparent 70%),#05080f; }
.pack[data-step='2'] .ps2,.pack[data-step='3'] .ps3,.pack[data-step='4'] .ps4 { opacity:1; transform:none; }
.pack[data-step='5'] .pack-card { display:block; animation:cardIn .7s cubic-bezier(.2,.9,.2,1.2) both; }
@keyframes cardIn { from { opacity:0; transform:scale(.4) rotateY(180deg); } to { opacity:1; transform:none; } }
.fut-save { display:none; gap:8px; justify-content:center; margin:6px 0 2px; } .fut-save.js { display:flex; }
.fut-save button { cursor:pointer; border:1px solid var(--line); background:var(--soft); color:var(--ink); border-radius:999px; padding:6px 14px; font:inherit; font-size:13px; font-weight:700; }
.fut-save button:hover { border-color:var(--gold); }
/* v2.10 conquest dex */
.dex-head strong { font-size:18px; } .dex-bar { display:block; height:10px; border-radius:6px; background:var(--soft); overflow:hidden; margin:8px 0; } .dex-bar i { display:block; height:100%; background:linear-gradient(90deg,var(--gold),#ff6b6b); }
.dex-nemesis { color:var(--cost); margin:4px 0 10px; font-weight:700; }
.dex-grid { display:grid; grid-template-columns:repeat(auto-fill,minmax(104px,1fr)); gap:8px; }
.dex-mon { display:flex; flex-direction:column; align-items:center; gap:3px; padding:10px 6px; border-radius:12px; background:var(--soft); text-align:center; }
.dex-mon.won { background:linear-gradient(160deg,rgba(var(--acc-rgb),.18),var(--soft)); box-shadow:inset 0 0 0 1px rgba(var(--acc-rgb),.35); }
.dex-logo { width:44px; height:44px; display:grid; place-items:center; border-radius:50%; background:rgba(255,255,255,.06); font-size:20px; }
.dex-art { width:40px; height:40px; background-size:contain !important; }
.dex-mon.locked .dex-logo { filter:grayscale(1) brightness(.2) contrast(1.6); } .dex-mon.locked .dex-name { color:var(--faint); }
.dex-name { font-size:12px; font-weight:700; line-height:1.2; } .dex-mon small { color:var(--muted); font-size:11px; }
/* v2.10 black museum */
.museum-intro { color:var(--muted); font-style:italic; }
.museum-hall { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr)); gap:18px; padding:16px; border-radius:14px; background:linear-gradient(180deg,#1b1410,#0e0b09); }
.exhibit { margin:0; text-align:center; }
.frame { padding:18px 12px; border:8px solid #8a6a2f; border-image:linear-gradient(135deg,#d9b46a,#6e4f1d,#e8c98a,#5a3f15) 1; background:radial-gradient(circle at 50% 30%,#3a2e25,#16110d); box-shadow:inset 0 0 30px rgba(0,0,0,.8),0 10px 20px -8px #000; }
.ex-icon { display:block; font-size:42px; filter:grayscale(.35) sepia(.4); } .frame strong { display:block; margin-top:6px; font-size:22px; color:#f3e2bf; font-family:Georgia,serif; }
.exhibit figcaption { margin:10px auto 0; max-width:240px; padding:8px 10px; background:#e9dfc9; color:#2a2015; border-radius:2px; box-shadow:0 2px 0 #b9a57a; font-size:12.5px; }
.exhibit figcaption small { display:block; font-family:Georgia,serif; color:#7a6646; } .exhibit figcaption b { display:block; font-size:14px; margin:2px 0; }
/* v2.10 weather */
.weather-head { font-size:16px; font-weight:800; margin:0 0 10px; }
.weather-strip { display:flex; gap:8px; overflow-x:auto; padding-bottom:6px; }
.wx { flex:0 0 92px; display:flex; flex-direction:column; align-items:center; gap:2px; padding:10px 6px; border-radius:14px; background:var(--soft); }
.wx.l4 { background:linear-gradient(180deg,#f6b73c33,var(--soft)); } .wx.l3 { background:linear-gradient(180deg,#f6d77a22,var(--soft)); } .wx.l1 { background:linear-gradient(180deg,#3e6fd633,var(--soft)); } .wx.l0 { background:linear-gradient(180deg,#5b3cc455,var(--soft)); }
.wx-m { font-size:12px; color:var(--muted); font-weight:700; } .wx-i { font-size:34px; line-height:1.1; } .wx b { font-size:16px; } .wx-l { font-size:12px; } .wx small { color:var(--muted); font-size:11px; }
@media (prefers-reduced-motion:reduce) { .pack-shine { animation:none; } }
";

        public const string Script = @"(function () {
  [].forEach.call(document.querySelectorAll('[data-pack]'), function (p) {
    p.classList.add('js');
    var box = p.querySelector('.pack-box'), skip = p.querySelector('.pack-skip'), timers = [];
    function step(n) { p.setAttribute('data-step', String(n)); }
    box.addEventListener('click', function () {
      if (p.getAttribute('data-step')) return;
      step(1);
      [[950, 2], [1850, 3], [2750, 4], [3650, 5]].forEach(function (t) { timers.push(setTimeout(function () { step(t[1]); }, t[0])); });
    });
    skip.addEventListener('click', function () { timers.forEach(clearTimeout); step(5); });
  });

  var PAL = { t0: ['#e3b38a', '#9a5c33', '#5b3016', '#2a1608'], t1: ['#f4f6f8', '#aab3bd', '#5f6873', '#1d232b'], t2: ['#fff2b0', '#e6b93b', '#8f6512', '#2b1d02'],
    t3: ['#fff6c9', '#f0c23d', '#5c3c00', '#241800'], t4: ['#4a3a12', '#151007', '#000000', '#f6d77a'], mvp: ['#ffd76b', '#9b3cf0', '#2a0e4a', '#ffffff'],
    tots: ['#6fa0ff', '#1438a8', '#06123d', '#ffe27a'], boot: ['#ff9ac4', '#d6215f', '#4a0620', '#ffffff'], future: ['#8ff5e9', '#0b9e95', '#032f35', '#eafffd'] };
  var FONT = ""'Pretendard','Malgun Gothic','Apple SD Gothic Neo','Noto Sans KR',sans-serif"";
  function pictureOf(el) {
    if (!el) return null;
    var m = /url\([""']?(data:[^""')]+)[""']?\)/.exec(getComputedStyle(el).backgroundImage || '');
    return m ? m[1] : null;
  }
  function load(src) {
    return new Promise(function (ok) { if (!src) { ok(null); return; } var i = new Image(); i.onload = function () { ok(i); }; i.onerror = function () { ok(null); }; i.src = src; });
  }
  function shield(c, x, y, w, h) {
    c.beginPath(); c.moveTo(x + w * .1, y); c.lineTo(x + w * .9, y); c.lineTo(x + w, y + h * .07); c.lineTo(x + w, y + h * .88);
    c.lineTo(x + w / 2, y + h); c.lineTo(x, y + h * .88); c.lineTo(x, y + h * .07); c.closePath();
  }
  function draw(c, el, face, crest, x, y, w, full) {
    var h = w * 252 / 172, s = w / 172, kind = el.getAttribute('data-kind'), p = PAL[kind !== 'normal' && PAL[kind] ? kind : 't' + el.getAttribute('data-tier')];
    c.save(); shield(c, x, y, w, h);
    var g = c.createLinearGradient(x, y, x + w * .6, y + h); g.addColorStop(0, p[0]); g.addColorStop(.55, p[1]); g.addColorStop(1, p[2]);
    c.shadowColor = 'rgba(0,0,0,.55)'; c.shadowBlur = 24 * s; c.shadowOffsetY = 10 * s; c.fillStyle = g; c.fill(); c.shadowColor = 'transparent'; c.clip();
    var r = c.createRadialGradient(x + w * .3, y + h * .18, 0, x + w * .3, y + h * .18, w * .5); r.addColorStop(0, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    c.fillStyle = r; c.fillRect(x, y, w, h);
    if (face) c.drawImage(face, x + w - 114 * s, y + 16 * s, 104 * s, 104 * s);
    c.fillStyle = p[3]; c.textAlign = 'center'; c.textBaseline = 'alphabetic';
    c.font = '900 ' + 34 * s + 'px ' + FONT; c.fillText(el.getAttribute('data-ovr'), x + 34 * s, y + 52 * s);
    c.font = '800 ' + 13 * s + 'px ' + FONT; c.fillText(el.getAttribute('data-pos'), x + 34 * s, y + 70 * s);
    if (crest) c.drawImage(crest, x + 23 * s, y + 78 * s, 22 * s, 22 * s);
    c.font = '900 ' + 9.5 * s + 'px ' + FONT; c.fillText(el.getAttribute('data-label').toUpperCase(), x + w / 2, y + 128 * s);
    c.font = '900 ' + 15 * s + 'px ' + FONT; c.fillText(el.getAttribute('data-name'), x + w / 2, y + 146 * s, w - 20 * s);
    c.fillRect(x + 10 * s, y + 151 * s, w - 20 * s, Math.max(1, s));
    if (full) {
      var stats = (el.getAttribute('data-stats') || '').split('|');
      c.textAlign = 'left';
      stats.forEach(function (st, i) {
        var kv = st.split(':'), col = i < 3 ? 0 : 1, row = i % 3;
        c.font = '900 ' + 14 * s + 'px ' + FONT; c.fillText(kv[1] || '', x + (20 + col * 72) * s, y + (172 + row * 17) * s);
        c.font = '600 ' + 11 * s + 'px ' + FONT; c.fillText(kv[0] || '', x + (44 + col * 72) * s, y + (172 + row * 17) * s);
      });
      c.textAlign = 'center'; c.font = '600 ' + 9.5 * s + 'px ' + FONT; c.globalAlpha = .85;
      c.fillText(el.getAttribute('data-l1') || '', x + w / 2, y + 222 * s); c.fillText((el.getAttribute('data-l2') || '').split(' · ').slice(0, 2).join(' · '), x + w / 2, y + 234 * s);
    }
    c.restore();
  }
  function save(canvas, name) {
    var a = document.createElement('a'); a.download = name; a.href = canvas.toDataURL('image/png'); document.body.appendChild(a); a.click(); a.remove();
  }
  function background(c, W, H, top, bottom) {
    var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, top); g.addColorStop(1, bottom); c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
  [].forEach.call(document.querySelectorAll('.fut-save'), function (bar) {
    bar.classList.add('js');
    var squad = bar.closest('.fut-squad-wrap') || document;
    var title = bar.getAttribute('data-title') || '', season = bar.getAttribute('data-season') || '';
    bar.querySelector('[data-save=mvp]').addEventListener('click', function () {
      var el = squad.querySelector('.fut-hero .fut'); if (!el) return;
      Promise.all([load(pictureOf(el.querySelector('.fut-face'))), load(pictureOf(el.querySelector('.fut-crest')))]).then(function (im) {
        var cv = document.createElement('canvas'); cv.width = 720; cv.height = 1040; var c = cv.getContext('2d');
        background(c, 720, 1040, '#1b1030', '#05070d');
        c.fillStyle = '#f2ad3d'; c.textAlign = 'center'; c.font = '900 34px ' + FONT; c.fillText('SEASON MVP', 360, 70);
        c.fillStyle = '#cbd5e1'; c.font = '600 20px ' + FONT; c.fillText(title + ' · ' + season, 360, 104);
        draw(c, el, im[0], im[1], 135, 190, 450, true);
        c.fillStyle = '#6f7a86'; c.font = '600 16px ' + FONT; c.fillText('FM27 Season Recap', 360, 1010);
        save(cv, 'MVP_' + (el.getAttribute('data-name') || 'card') + '.png');
      });
    });
    var totsButton = bar.querySelector('[data-save=tots]');
    if (totsButton) totsButton.addEventListener('click', function () {
      var lines = [].slice.call(squad.querySelectorAll('.fut-pitch:not([hidden]) .fut-line')); if (!lines.length) return;
      var cards = [].slice.call(squad.querySelectorAll('.fut-pitch:not([hidden]) .fut'));
      Promise.all(cards.map(function (el) { return load(pictureOf(el.querySelector('.fut-face'))); })).then(function (faces) {
        var W = 1200, H = 1500, cv = document.createElement('canvas'); cv.width = W; cv.height = H; var c = cv.getContext('2d');
        for (var i = 0; i < 20; i++) { c.fillStyle = i % 2 ? '#1b5030' : '#1f5a33'; c.fillRect(0, i * H / 20, W, H / 20); }
        c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = 4; c.strokeRect(40, 150, W - 80, H - 190);
        c.beginPath(); c.arc(W / 2, 150 + (H - 190) / 2, 110, 0, Math.PI * 2); c.stroke();
        c.fillStyle = '#ffe27a'; c.textAlign = 'center'; c.font = '900 46px ' + FONT; c.fillText('TEAM OF THE SEASON', W / 2, 70);
        c.fillStyle = '#e2e8f0'; c.font = '600 22px ' + FONT; c.fillText(title + ' · ' + season, W / 2, 110);
        var k = 0, rowH = (H - 210) / lines.length;
        lines.forEach(function (line, r) {
          var row = [].slice.call(line.querySelectorAll('.fut')), w = 190, gap = 26, total = row.length * w + (row.length - 1) * gap, x0 = (W - total) / 2;
          row.forEach(function (el, j) { var idx = cards.indexOf(el); draw(c, el, faces[idx], null, x0 + j * (w + gap), 175 + r * rowH, w, false); k++; });
        });
        save(cv, 'TOTS_' + season.replace(/[^0-9A-Za-z]/g, '') + '.png');
      });
    });
  });
})();";
    }

    /// <summary>Page helpers for the browser: "jump to" chips for long pages, a back-to-top button and a reading bar.</summary>
    internal static class UiTheme
    {
        public const string Styles = @"
/* v2.11 page helpers */
.tabs a { white-space:nowrap; }
.jump { display:flex; flex-wrap:wrap; align-items:center; gap:6px; margin:-6px 0 20px; }
.jump span { color:var(--muted); font-size:12px; font-weight:700; margin-right:2px; }
.jump button { cursor:pointer; border:1px solid var(--line); background:var(--soft); color:var(--ink); border-radius:999px; padding:4px 12px; font:inherit; font-size:12.5px; transition:border-color .15s,transform .15s; }
.jump button:hover { border-color:var(--gold); transform:translateY(-1px); }
.to-top { position:fixed; right:22px; bottom:22px; z-index:50; width:46px; height:46px; border-radius:50%; border:1px solid var(--line); background:var(--panel); color:var(--gold); font-size:20px; font-weight:900; cursor:pointer; box-shadow:0 10px 24px -10px #000; opacity:0; transform:translateY(10px); pointer-events:none; transition:opacity .2s,transform .2s; }
.to-top.show { opacity:1; transform:none; pointer-events:auto; }
.read-progress { position:fixed; left:0; top:0; z-index:60; height:3px; width:100%; transform-origin:0 50%; transform:scaleX(0); background:linear-gradient(90deg,var(--gold),#ff6b6b); pointer-events:none; }
.page h3 { scroll-margin-top:110px; }
/* v2.12 cover spotlight */
.spotlight { display:grid; grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr)); gap:14px; margin:16px 0 4px; }
.spot { position:relative; overflow:hidden; display:flex; align-items:center; gap:16px; padding:18px 22px; border-radius:16px; text-decoration:none; color:#1a1205; background:linear-gradient(135deg,#ffd76b,var(--gold) 55%,#c98a24); box-shadow:0 16px 30px -18px rgba(var(--acc-rgb),.9); transition:transform .2s,box-shadow .2s; }
.spot.spot-pack { color:#fff; background:linear-gradient(135deg,#c58cff,#7a2fd6 55%,#3a0f6a); box-shadow:0 16px 30px -18px rgba(155,60,240,.9); }
.spot:hover { transform:translateY(-3px); } .spot:after { content:''; position:absolute; inset:-60%; background:linear-gradient(115deg,transparent 42%,rgba(255,255,255,.45) 50%,transparent 58%); animation:futShine 4s ease-in-out infinite; pointer-events:none; }
.spot-ico { font-size:34px; line-height:1; } .spot-copy { display:flex; flex-direction:column; flex:1; } .spot-copy b { font-size:19px; } .spot-copy small { opacity:.85; font-size:13px; } .spot i { font-style:normal; font-size:22px; font-weight:900; }
/* v2.12 light mode */
.theme-toggle { margin-left:10px; cursor:pointer; border:1px solid var(--line); background:transparent; color:var(--muted); border-radius:999px; padding:3px 11px; font:inherit; font-size:12.5px; font-weight:700; }
.theme-toggle:hover { color:var(--ink); border-color:var(--gold); }
html.light { color-scheme:light; --ink:#1b2230; --muted:#566173; --faint:#8a94a3; --line:#d7dde7; --hair:rgba(0,0,0,.06); --base:#eef1f6; --panel:#ffffff; --soft:#f1f4f9; --stripe:rgba(0,0,0,.025); --accent:#2b2414; --gold:#c98a24; --gold-deep:#a8700f; --gold-soft:rgba(201,138,36,.12); --nav:rgba(255,255,255,.88); --gain:#1f9d63; --cost:#d64534; --shadow:0 1px 0 rgba(255,255,255,.6) inset,0 14px 30px -24px rgba(20,30,50,.35); }
html.light body { background:radial-gradient(1100px 520px at 50% -260px,rgba(var(--acc-rgb),.14),transparent 72%) no-repeat,var(--base); }
html.light .hero { background:radial-gradient(520px 340px at 14% 50%,rgba(var(--acc-rgb),.22),transparent 70%),linear-gradient(135deg,#ffffff 0%,#f6f3ec 55%,#efe9dc 100%); }
html.light .tile { background:linear-gradient(180deg,#ffffff,#f4f6fa); }
html.light .hero { color:var(--ink); } html.light .pane > p:first-child { color:#2d3646; }
html.light .tile .value { background:linear-gradient(180deg,#1b2230,#46526a); -webkit-background-clip:text; background-clip:text; color:transparent; }
html.light .chal-list .chal-going .chal-state { color:#a8700f; } html.light .fan-persona.p-onepick,html.light .fan-persona.p-optimist { color:#a8700f; }
html.light .pack,html.light .museum-hall { background:#1a1f2b; }
@media print { .spotlight,.theme-toggle { display:none !important; } }
@media print { .jump,.to-top,.read-progress { display:none !important; } }
";

        public const string Script = @"(function () {
  var jumpLabel = document.documentElement.lang === 'ko' ? '바로 가기' : 'Jump to';
  [].forEach.call(document.querySelectorAll('.page'), function (page) {
    if (page.classList.contains('page-summary')) return;
    var heads = [].slice.call(page.querySelectorAll('h3')).filter(function (h) {
      return h.textContent.trim().length > 0 && !h.closest('.wrap-deck,.mtype,.pack,.fut-squad');
    });
    if (heads.length < 3) return;
    var nav = document.createElement('nav'); nav.className = 'jump';
    var label = document.createElement('span'); label.textContent = jumpLabel; nav.appendChild(label);
    var seen = {};
    heads.filter(function (h) {
      var key = h.textContent.trim();
      if (seen[key]) return false;
      seen[key] = true; return true;
    }).slice(0, 14).forEach(function (h) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = h.textContent.trim().slice(0, 22);
      b.addEventListener('click', function () { window.scrollTo({ top: h.getBoundingClientRect().top + window.pageYOffset - 100, behavior: 'smooth' }); });
      nav.appendChild(b);
    });
    var head = page.querySelector('.chapter-head');
    if (head) head.parentNode.insertBefore(nav, head.nextSibling);
  });
  // Achievement codex: search by name and show all, earned or locked entries.
  [].forEach.call(document.querySelectorAll('.codex-tools'), function (tools) {
    var box = tools.parentNode, input = tools.querySelector('.codex-search'), first = tools.querySelector('[data-show].on'), mode = first ? first.getAttribute('data-show') : 'none';
    var none = box.querySelector('.codex-nomatch');
    function apply() {
      var q = (input.value || '').trim().toLowerCase(), any = false;
      if (mode === 'none' && !q) {
        [].forEach.call(box.querySelectorAll('.codex-row'), function (row) { row.style.display = 'none'; });
        if (none) none.hidden = true;
        return;
      }
      [].forEach.call(box.querySelectorAll('.codex-row'), function (row) {
        var shown = 0;
        [].forEach.call(row.querySelectorAll('li[data-name]'), function (li) {
          var locked = li.classList.contains('locked');
          var ok = (mode === 'all' || mode === 'none' || (mode === 'earned') !== locked) && (!q || li.getAttribute('data-name').toLowerCase().indexOf(q) >= 0);
          li.style.display = ok ? '' : 'none'; if (ok) shown++;
        });
        row.style.display = shown ? '' : 'none'; if (shown) any = true;
      });
      if (none) none.hidden = any;
    }
    input.addEventListener('input', apply);
    [].forEach.call(tools.querySelectorAll('[data-show]'), function (b) {
      b.addEventListener('click', function () {
        mode = b.getAttribute('data-show');
        [].forEach.call(tools.querySelectorAll('[data-show]'), function (o) { o.classList.toggle('on', o === b); });
        apply();
      });
    });
    if (mode !== 'all') apply();
  });
  var top = document.createElement('button'); top.type = 'button'; top.className = 'to-top'; top.textContent = '↑'; top.setAttribute('aria-label', 'top');
  top.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: 'smooth' }); });
  document.body.appendChild(top);
  var bar = document.createElement('div'); bar.className = 'read-progress'; document.body.appendChild(bar);
  var queued = false;
  function update() {
    queued = false;
    var max = document.documentElement.scrollHeight - window.innerHeight, y = window.pageYOffset;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0) + ')';
    if (y > 600) top.classList.add('show'); else top.classList.remove('show');
  }
  window.addEventListener('scroll', function () { if (!queued) { queued = true; window.requestAnimationFrame(update); } }, { passive: true });
  window.addEventListener('hashchange', function () { setTimeout(update, 50); });
  update();

  var ko = document.documentElement.lang === 'ko';
  // Three looks: the club's colours (default), classic navy and gold, and a light newspaper.
  var themes = ['muk', 'muk-light', 'club', 'classic', 'paper'];
  var names = ko ? { muk: '🎨 먹빛', 'muk-light': '🎨 먹빛 밝게', club: '🎨 클럽 컬러', classic: '🎨 클래식', paper: '🎨 신문' } : { muk: '🎨 Ink', 'muk-light': '🎨 Ink light', club: '🎨 Club colours', classic: '🎨 Classic', paper: '🎨 Paper' };
  function setTheme(name) {
    if (themes.indexOf(name) < 0) name = document.documentElement.getAttribute('data-default-theme') || 'muk';
    document.documentElement.setAttribute('data-theme', name);
    document.documentElement.classList.toggle('light', name === 'paper' || name === 'muk-light');
    toggle.textContent = names[name];
    try { localStorage.setItem('seasonrecap.look6', name); } catch (e) { }
  }
  var toggle = document.createElement('button'); toggle.type = 'button'; toggle.className = 'theme-toggle';
  var brand = document.querySelector('.brand') || document.querySelector('.masthead');
  if (brand) {
    brand.appendChild(toggle);
    // recap-tidy2-v1: the share buttons sit in the top bar instead of floating over the cards
    var shares = document.querySelector('.share-buttons') || document.querySelector('.share-open');
    if (shares) { shares.classList.add('in-brand'); brand.insertBefore(shares, toggle); }
    var saved = null;
    try { saved = localStorage.getItem('seasonrecap.look6'); } catch (e) { }
    setTheme(saved);
    toggle.addEventListener('click', function () {
      var at = themes.indexOf(document.documentElement.getAttribute('data-theme'));
      setTheme(themes[(at + 1) % themes.length]);
    });
  }

  [].forEach.call(document.querySelectorAll('[data-spot=pack]'), function (a) {
    a.addEventListener('click', function () {
      setTimeout(function () {
        var page = document.getElementById('fut');
        var box = document.querySelector('.page-fut .pack-box');
        if (!box) return;
        box.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(function () { box.click(); }, 500);
      }, 120);
    });
  });
})();";
    }
}
