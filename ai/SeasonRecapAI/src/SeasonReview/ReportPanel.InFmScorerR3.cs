using System;
using System.IO;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // Resolve skin tokens when building the view.
        private static int R3CardInk(string style, int token)
        {
            // Default 먹빛. The seven named stock palettes retain their original tokens.
            if (string.IsNullOrEmpty(style))
                return token switch
                {
                    FjPlate => 0x161616, FjSub => 0x101010, FjCell or 0x263a52 => 0x2e2e2e,
                    FjLine => 0x393939, FjText => 0xf7f7f7, FjDim or FjMuted => 0xc8c8c8,
                    FjGold => 0xf2b84b, _ => token
                };
            if (style == "g")
                return token switch
                {
                    FjPlate => 0x091c20, FjSub or 0x081323 => 0x103836, FjCell => 0x112d31,
                    FjText => 0xf4faf8, FjDim or FjMuted => 0xbccfcd, FjLine => 0x42615f,
                    FjGold or 0x69e7c5 => 0xd0fb72, 0x84def8 => 0x9cdcff,
                    0x263a52 or 0x1d3653 or 0x21334b => 0x183448,
                    0x3f3022 or 0x113c39 => 0x233d30,
                    _ => token
                };
            bool d = style == "d", e = style == "e";
            if (d || e || style == "f")
            {
                return token switch
                {
                    FjPlate => d ? 0x063831 : e ? 0xf3ddbc : 0x1e2424,
                    FjSub => d ? 0x0e463f : e ? 0xf3ddbc : 0x101514,
                    FjCell => d ? 0x063831 : e ? 0xf3ddbc : 0x101514,
                    FjText => d ? 0xf6fffc : e ? 0x271e18 : 0xfff8e8,
                    FjLine => d ? 0x316259 : e ? 0xbea17c : 0x47504d,
                    FjDim or FjMuted => d ? 0xc0ddd6 : e ? 0x614630 : 0xcbd3cc,
                    FjGold => d ? 0x83f4cf : e ? 0xa22a1b : 0xffbb48,
                    0x84def8 => d ? 0xa3ddff : e ? 0x7c251b : 0xb6e2d6,
                    0x69e7c5 => d ? 0x83f4cf : e ? 0xa22a1b : 0xffbb48,
                    0x081323 => d ? 0x052e29 : e ? 0xf3ddbc : 0x101514,
                    0x263a52 => d ? 0x11554a : e ? 0xf3ddbc : 0x39413c,
                    0x1d3653 or 0x21334b or 0x3f3022 or 0x113c39 => d ? 0x0e463f : e ? 0xf3ddbc : 0x101514,
                    _ => token
                };
            }
            bool b = style == "b", c = style == "c";
            return token switch
            {
                FjPlate => b ? 0xf9fbfc : c ? 0x1b1839 : 0x101e33,
                FjSub => b ? 0xf2f7f7 : c ? 0x241f49 : 0x0d1a2e,
                FjText => b ? 0x0c2944 : c ? 0xfcfaff : 0xf6f9ff,
                FjLine => b ? 0xbdd1d4 : c ? 0x514879 : 0x3d526d,
                FjDim or FjMuted => b ? 0x405b70 : c ? 0xd0cbef : 0xbdcee3,
                FjGold => b ? 0x065d5b : c ? 0xcefa69 : 0xffce59,
                FjCell => b ? 0xe3f0ee : c ? 0x2d2755 : 0x172c46,
                0x1d3653 => b ? 0xceebe5 : c ? 0x393269 : 0x1c324e,
                0x081323 => b ? 0x092641 : c ? 0x100f26 : 0x081423,
                0x84def8 => b ? 0x144c95 : c ? 0xc7bcff : 0x85dbfa,
                0x69e7c5 => b ? 0x007668 : c ? 0x83f1de : 0x7ceacf,
                0x263a52 or 0x21334b => b ? 0xe1ebef : c ? 0x322d58 : 0x243b57,
                0x3f3022 => b ? 0xd3efe6 : c ? 0x414532 : 0x49351d,
                0x113c39 => b ? 0xc8f2e5 : c ? 0x193d48 : 0x133e3b,
                _ => token
            };
        }

        // Unit advances are used only to reserve space before the UI is attached.
        private static float R3Em(string value)
        {
            if (string.IsNullOrEmpty(value)) return 0;
            float em = 0;
            foreach (char c in value)
                em += c switch {
                    ' ' or '.' or '·' or 'i' or 'j' or 'I' or 'l' or '\'' or '′' => .36f,
                    'M' or 'W' or 'm' or 'w' => .95f,
                    >= 'A' and <= 'Z' => .73f,
                    < (char)128 => .62f,
                    _ => 1.04f
                };
            return em;
        }

        private static void R3CardRect(VisualElement box, float left, float top, float width, float height)
        {
            var s = box.style;
            s.left = left; s.top = top;
            s.width = Mathf.Max(0, width); s.height = Mathf.Max(0, height);
        }

        private static void R3FitText(Label label, float preferred, float minimum, float available, float em)
        {
            label.style.fontSize = Mathf.Max(minimum, Mathf.Min(preferred, available / Mathf.Max(1f, em)));
        }

        // The score row can lose a column's worth of space to a long added
        // minute or a wide score. Always refit from the original club name.
        private static void R3FitClub(Label label, string full, ref string shown, float em, float width, float target, float floor)
        {
            float min = Mathf.Max(.70f * target, floor);
            float room = Mathf.Max(1f, width - 3f) / min;
            string text = full ?? "";
            if (em > room)
            {
                text = BandNameText(text, false, room, false);
                em = R3Em(text);
                if (em > room && text.Length != 0)
                {
                    var alias = FjRank.ClubCode(full);
                    text = alias.Length > 0 && R3Em(alias) <= room ? alias :
                        System.Globalization.StringInfo.GetNextTextElement(text) + ".";
                    em = R3Em(text);
                }
            }
            if (shown != text) label.text = shown = text;
            R3FitText(label, target, min, width - 3f, em);
        }

        // The mover owns only the always-visible body. The details are positioned
        // absolutely and never change its drag/resize rectangle or persisted origin.
        private static float R3Header(ScorerFjView v) => 35 * v.Height / v.BaseH;
        private static float ScorerMoreH(ScorerFjView v) => 30 * v.Height / v.BaseH;

        private void UpdateR3Size(ScorerFjView v, bool force = false)
        {
            if (v.Mode == null) return;
            float w = v.Compact ? v.MiniW : v.LargeW;
            if (GoalArtOn && !v.Compact) { w = BoardArt.Scorer.W; if (GoalArtHeight is var tall && (force || v.BaseW != w || v.BaseH != tall)) { v.BaseW = w; v.BaseH = tall; _mvScorer.BindReflow(w * v.K, tall * v.K, v.Reflow); } else ReflowScorer(v.Width, v.Height); return; }
            float h = v.Compact ? ScorerCompactH : (v.SeasonVisible || v.Model == null ? 248 : 159) + (v.HasRibbon ? 26 : 0);
            if (force || v.BaseW != w || v.BaseH != h)
            {
                v.BaseW = w; v.BaseH = h;
                _mvScorer.BindReflow(w * v.K, h * v.K, v.Reflow);
            }
            else ReflowScorer(v.Width, v.Height);
        }

        private void ReflowScorer(float width, float height)
        {
            var v = _fjView;
            if (v?.Mode == null || _scorerCard == null || v.BaseW <= 0 || v.BaseH <= 0) return;
            v.Width = width; v.Height = height;
            float x = width / v.BaseW, y = height / v.BaseH;
            float k = v.LayoutK = Mathf.Min(x, y);
            float floor = v.LayoutFloor = 13f / (PpPanelScale() * Mathf.Max(.01f, _mvScorer.R3Zoom));
            float head = v.Compact ? height : R3Header(v);
            float pad = 10 * x;
            var mode = v.Mode.style;
            mode.right = 7 * x;
            mode.top = (head - 24 * y) / 2;
            mode.width = 50 * x; mode.height = 24 * y;
            mode.fontSize = Mathf.Max(floor, 13 * k);
            void TextRect(Label label, float left, float top, float w, float h, float size, float em = -1)
            {
                R3CardRect(label, left, top, w, h);
                R3FitText(label, size * k, floor, w - 4 * k, em >= 0 ? em : R3Em(label.text));
            }
            if (v.Compact)
            {
                R3CardRect(v.Small, 0, 0, width, height);
                R3CardRect(v.SmallCoin, pad, (height - 52 * k) / 2, 52 * k, 52 * k);
                v.SmallShirt.style.fontSize = Mathf.Max(floor, 18 * k);
                TextRect(v.SmallName, 70 * x, 7 * y, width - 198 * x, 28 * y, 19);
                TextRect(v.SmallAssist, 70 * x, 35 * y, width - 198 * x, 25 * y, 15);
                TextRect(v.SmallScore, width - 126 * x, 0, 60 * x, height, 21);
                SetScorerFold(ScorerFolded);
                return;
            }

            if (GoalArtOn) { LayGoalArt(width, height); SetScorerFold(ScorerFolded); return; }
            R3CardRect(v.Main, 0, 0, width, height);
            R3CardRect(v.Header, 0, 0, width, head);
            float comp = Mathf.Min(96 * x, R3Em(v.Comp.text) * Mathf.Max(floor, 14 * k) + 5 * x);
            float min = Mathf.Min(68 * x, R3Em(v.Minute.text) * Mathf.Max(floor, 16 * k) + 5 * x);
            TextRect(v.Comp, pad, 0, comp, head, 14);
            TextRect(v.Minute, pad + comp, 0, min, head, 16);
            float start = pad + comp + min + 2 * x;
            float score = Mathf.Max(46 * x, R3Em(v.Score.text) * 18 * k + 10 * x);
            float logo = 20 * k;
            // sce-head-v1 (PC 36bfab88): the hover ☰ – × float left of 작게; keep the away name clear of them.
            float ctl = _uiThin && ScorerHasMover ? 84 * x : 0;
            float names = width - start - 64 * x - ctl - 2 * logo - score - 16 * x;
            float homeW = Mathf.Clamp(v.HomeEm / Mathf.Max(1, v.HomeEm + v.AwayEm), .35f, .65f) * names;
            float centre = start + homeW + 8 * x + logo;
            R3CardRect(v.Home, start, 0, homeW, head);
            R3CardRect(v.HomeLogo, centre - logo - 4 * x, (head - logo) / 2, logo, logo);
            TextRect(v.Score, centre, 5 * y, score, head - 10 * y, 18);
            R3CardRect(v.AwayLogo, centre + score + 4 * x, (head - logo) / 2, logo, logo);
            R3CardRect(v.Away, centre + score + logo + 8 * x, 0, names - homeW, head);
            R3FitClub(v.Home, v.HomeClub, ref v.HomeShown, v.HomeEm, homeW, 14 * k, floor);
            R3FitClub(v.Away, v.AwayClub, ref v.AwayShown, v.AwayEm, names - homeW, 14 * k, floor);

            float ribbon = v.HasRibbon ? 26 * y : 0;
            if (v.HasRibbon) TextRect(v.Ribbon, 0, head, width, ribbon, 15);
            float hero = head + ribbon, copy = 98 * x;
            float ringTop = hero + 47 * y - 37 * k;
            R3CardRect(v.Ring, 12 * x, ringTop, 74 * k, 74 * k);
            var ring = v.Ring.style;
            ring.borderTopWidth = ring.borderBottomWidth = ring.borderLeftWidth =
                ring.borderRightWidth = (v.RingPct < 0 ? 1 : 3) * k;
            R3CardRect(v.PhotoBox, 12 * x + 6 * k, ringTop + 6 * k, 62 * k, 62 * k);
            v.Shirt.style.fontSize = Mathf.Max(floor, (v.MomentNo?.Length > 2 ? 23 : 28) * k);

            float room = width - copy - pad;
            float inset = v.RingPct < 0 ? 11 * y : 0;
            TextRect(v.FullName, copy, hero + 7 * y + inset, room, 29 * y, 23, v.NameEm);
            // Reserve both outlined tags before fitting the assist on the same baseline.
            float TagWidth(Label tag) => string.IsNullOrEmpty(tag.text) ? 0 :
                Mathf.Min(room * .32f, R3Em(tag.text) * Mathf.Max(floor, 13 * k) + 16 * x);
            float first = TagWidth(v.Tags[0]), second = TagWidth(v.Tags[1]), gap = 6 * x;
            float howEm = R3Em(v.How.text);
            float how = Mathf.Min(room - first - second - 2 * gap,
                howEm > 0 ? howEm * Mathf.Max(floor, 15 * k) + 5 * x : 0);
            float baseline = hero + 38 * y + inset;
            TextRect(v.How, copy, baseline, how, 23 * y, 15, howEm);
            float left = copy + (how > 0 ? how + gap : 0);
            if (first > 0) TextRect(v.Tags[0], left, baseline, first, 23 * y, 13);
            if (second > 0) TextRect(v.Tags[1], left + first + gap, baseline, second, 23 * y, 13);
            TextRect(v.Caption, copy, hero + 63 * y, room, 20 * y, 13);
            TextRect(v.Record, 12 * x, hero + 94 * y, width - 24 * x, 25 * y, 15, v.RecordEm);

            // Leave two full lines for the longest shot, xG and rating values.
            R3CardRect(v.Stats, 12 * x, hero + 125 * y, width - 24 * x, 50 * y);
            v.Stats.style.paddingLeft = v.Stats.style.paddingRight = 10 * x;
            v.Stats.style.fontSize = Mathf.Max(floor, 15 * k);
            if (v.Facts > 0)
            {
                float cell = (width - 24 * x) / v.Facts;
                for (int i = 0; i < v.Facts; ++i)
                {
                    TextRect(v.FactV[i], 12 * x + i * cell, hero + 127 * y, cell, 27 * y, 19);
                    TextRect(v.FactK[i], 12 * x + i * cell, hero + 153 * y, cell, 20 * y, 13);
                }
            }
            float footer = ScorerMoreH(v);
            TextRect(v.Hint, pad, 0, width - 110 * x, footer, 13);
            TextRect(v.Toggle, width - 94 * x, 0, 84 * x, footer, 14);
            SetScorerFold(ScorerFolded);
        }

        // Store a deliberate click independently of the mover’s compact/fold flags.
        // The hover timer never writes anything. Keep the session preference if
        // this profile doesn't have a writable local application data directory.
        private bool? _scorerDetailPreference;
        private static string ScorerDetailPath()
        {
            var dir = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            return string.IsNullOrEmpty(dir) ? null : System.IO.Path.Combine(dir, "Yagobi", "yagobi.fj.open");   // open-first-v1: a new name, because "0" in the old file was only the closed card everybody started with
        }

        private bool ScorerDetailPreference
        {
            get
            {
                if (!_scorerDetailPreference.HasValue)
                {
                    _scorerDetailPreference = true;   // open-first-v1 (jacob 12-26 "펼쳐있는걸 디폴트로해줘"): open until the user folds it
                    try
                    {
                        string path = ScorerDetailPath();
                        if (path != null && File.Exists(path)) _scorerDetailPreference = File.ReadAllText(path) != "0";
                    }
                    catch (Exception) { }
                }
                return _scorerDetailPreference.Value;
            }
            set
            {
                if (_scorerDetailPreference == value) return;
                _scorerDetailPreference = value;
                try
                {
                    string path = ScorerDetailPath();
                    if (path != null) { System.IO.Directory.CreateDirectory(System.IO.Path.GetDirectoryName(path)); File.WriteAllText(path, value ? "1" : "0"); }
                }
                catch (Exception) { }
            }
        }

        private void BindScorerDetailControls(ScorerFjView v)
        {
            var enter = DelegateSupport.ConvertDelegate<EventCallback<PointerEnterEvent>>(InFmCost.Bind<PointerEnterEvent>(_ =>
            {
                if (_fjView != v || !_scorerShowing) return;
                v.Inside = true;
                v.DetailDue = v.Expanded || v.Compact || ScorerFolded ? DateTime.MinValue : DateTime.UtcNow.AddMilliseconds(600);
            }));
            var leave = DelegateSupport.ConvertDelegate<EventCallback<PointerLeaveEvent>>(InFmCost.Bind<PointerLeaveEvent>(_ =>
            {
                if (_fjView != v) return;
                v.Inside = false;
                v.DetailDue = v.Expanded && !ScorerDetailPreference ? DateTime.UtcNow.AddSeconds(3) : DateTime.MinValue;   // opened by a press: it stays
            }));
            var click = DelegateSupport.ConvertDelegate<EventCallback<PointerDownEvent>>(InFmCost.Bind<PointerDownEvent>(evt =>
            {
                if (_fjView != v || !_scorerShowing || v.Compact || ScorerFolded || evt.button != 0) return;
                v.DetailDue = DateTime.MinValue;
                v.Expanded = !v.Expanded;
                ScorerDetailPreference = v.Expanded;
                ReflowScorerDetails(v, false);
            }));
            _scorerCard.RegisterCallback(enter, TrickleDown.NoTrickleDown);
            _scorerCard.RegisterCallback(leave, TrickleDown.NoTrickleDown);
            v.More.RegisterCallback(click, TrickleDown.TrickleDown);
            _scorerHover.Add(enter); _scorerHover.Add(leave); _scorerHover.Add(click);
        }

        private void TickScorerDetails(DateTime now)
        {
            var v = _fjView;
            if (v?.Model == null || v.Compact || ScorerFolded) return;
            if (v.DetailDue != DateTime.MinValue && now >= v.DetailDue && !OurOwnGoal)
            {
                v.DetailDue = DateTime.MinValue;
                v.Expanded = v.Inside;
                ReflowScorerDetails(v, false);
            }
            if (v.Expanded && v.Details != null) PlaceScorerDetails(v);
            TickPane(v, now);
        }

        private ScorerDetails CreateScorerDetails(ScorerFjView v)
        {
            var d = new ScorerDetails();
            d.Pane = ScorerBox(_scorerCard, v.Palette, FjPlate);
            d.Pane.pickingMode = PickingMode.Position;
            SetScorerDisplay(d.Pane, false);
            for (int row = 0; row < 5; ++row)
            {
                for (int col = 0; col < 6; ++col)
                {
                    // The right-hand column always represents today, even for
                    // the first game of the season. Spare columns stay hidden.
                    var label = d.Cells[row, col] = ScorerText(d.Pane,
                        col == 5 ? FjGold : col == 0 || row == 0 ? FjMuted : FjText,
                        col == 0 ? TextAnchor.MiddleLeft : TextAnchor.MiddleCenter);
                    if (col == 5) label.style.backgroundColor = new StyleColor(v.Palette.Ink(FjCell));
                    if (row > 0)
                    {
                        label.style.borderTopWidth = 1;
                        label.style.borderTopColor = new StyleColor(v.Palette.Ink(FjLine));
                    }
                }
            }
            d.Cells[0, 0].text = "최근 경기";
            d.Cells[1, 0].text = "골";
            d.Cells[2, 0].text = "슈팅";
            d.Cells[3, 0].text = "xG";
            d.Cells[4, 0].text = "평점";
            d.Left = ScorerText(d.Pane);
            d.Right = ScorerText(d.Pane, FjText, TextAnchor.MiddleRight);
            d.Track = ScorerBox(d.Pane, v.Palette, FjCell);
            d.Fill = ScorerBox(d.Track, v.Palette, FjGold);
            d.Fill.style.left = d.Fill.style.top = d.Fill.style.bottom = 0;
            Round(d.Track, 4 * v.K); Round(d.Fill, 4 * v.K);
            return d;
        }

        private static void BindScorerDetails(ScorerFjView v)
        {
            var d = v.Details;
            if (ReferenceEquals(v.Model, d.Bound)) return;
            var matches = v.Model.Matches;
            for (int col = 1; col <= 5; ++col)
            {
                int age = 5 - col, index = matches.Length - 1 - age;
                for (int row = 0; row < 5; ++row) SetScorerDisplay(d.Cells[row, col], index >= 0);
                if (index < 0) continue;
                var m = matches[index];
                d.Cells[0, col].text = age == 0 ? "오늘" : age == 1 ? "직전" : FjNum(age) + "전";
                d.Cells[1, col].text = FjCount(m.G, "");
                d.Cells[2, col].text = FjCount(m.Sh, "");
                d.Cells[3, col].text = m.Xg.HasValue ? FjDecimal(m.Xg.Value) : "—";
                d.Cells[4, col].text = m.R.HasValue ? FjDecimal(m.R.Value, "0.0") : "—";
            }
            // scorer-whole-v1: a row in which no match has a figure is not shown at all
            d.Rows = 0;
            for (int row = 0; row < 5; ++row)
            {
                bool some = row < 2 || Array.Exists(matches, m => row == 2 ? m.Sh.HasValue : row == 3 ? m.Xg.HasValue : m.R.HasValue);
                d.At[row] = some ? d.Rows++ : -1; SetScorerDisplay(d.Cells[row, 0], some);
                if (!some) for (int col = 1; col <= 5; ++col) SetScorerDisplay(d.Cells[row, col], false);
            }
            var race = v.ShowRace ? v.Model.Race : null;
            SetScorerDisplay(d.Left, race != null);
            SetScorerDisplay(d.Right, race != null);
            SetScorerDisplay(d.Track, race != null);
            if (race != null)
            {
                d.Left.text = FjPlain(race.Left);
                d.Right.text = FjPlain(race.Right);
                FjPct(d.Fill, race.Pct);
            }
            d.Bound = v.Model;
        }

        private void ReflowScorerDetails(ScorerFjView v, bool folded)
        {
            bool full = !folded && !v.Compact && v.Model != null;
            bool pane = full && PaneHere(v), drawn = GoalArtOn || OurOwnGoal;   // the drawn card needs no strip of its own under it; an own goal has no recent games to open
            SetScorerDisplay(v.More, full && !drawn);
            if (full) WantPane(pane && v.Expanded); else HidePane();
            if (!full || !v.Expanded || pane || drawn)
            {
                if (v.Details != null) SetScorerDisplay(v.Details.Pane, false);
                if (!full) { v.DetailDue = DateTime.MinValue; return; }
                if (drawn) return;
            }
            v.Hint.text = v.Expanded ? ScorerDetailPreference ? "누르면 접어요" : "마우스를 떼면 3초 뒤 접힘" :
                v.ShowRace && v.Model.Race != null ? "최근 경기 · 득점왕 경쟁" : "최근 경기";
            v.Toggle.text = v.Expanded ? "접기 ▲" : "자세히 ▼"; // ▴▾ are not in FM's font (showed as □)
            float footer = ScorerMoreH(v);
            R3CardRect(v.More, 0, v.Height - footer, v.Width, footer);
            if (!v.Expanded || pane) return;
            v.Details ??= CreateScorerDetails(v);
            BindScorerDetails(v);
            v.Details.Positioned = false;
            PlaceScorerDetails(v);
        }

        // Only world bounds change while dragging. No match access, text work or
        // style writes on a steady frame. Use the available side of the anchor.
        private void PlaceScorerDetails(ScorerFjView v)
        {
            var d = v.Details;
            if (d == null || v.Height <= 0 || GoalArtOn || PaneHere(v)) return;
            var card = _scorerCard.worldBound;
            var screen = v.Root.worldBound;
            if (!(card.height > 0 && screen.height > 0)) return;
            float local = v.Height / card.height;
            float above = Mathf.Max(0, card.yMin - screen.yMin) * local;
            float below = Mathf.Max(0, screen.yMax - card.yMax) * local;
            float wanted = (d.Rows * 28 + 10) * v.LayoutK;
            bool up = below < wanted && above > below;
            float span = Mathf.Min(wanted, up ? above : below);
            if (d.Positioned && d.Above == up && Mathf.Abs(d.Span - span) < .25f) return;
            d.Above = up; d.Span = span; d.Positioned = true;
            float footer = ScorerMoreH(v);
            R3CardRect(d.Pane, 0, up ? -span : v.Height - footer, v.Width, span);
            v.More.style.top = v.Height - footer + (up ? 0 : span);
            float k = v.LayoutK, f = Mathf.Max(v.LayoutFloor, 13 * k);
            float pad = 10 * k, usable = v.Width - 2 * pad;
            float key = .22f * usable, col = (usable - key) / Mathf.Max(1, v.Model.Matches.Length);
            bool race = v.ShowRace && v.Model.Race != null;
            float rowH = span / (d.Rows + (race ? 1.35f : .3f));
            for (int row = 0; row < 5; ++row)
            {
                if (d.At[row] < 0) continue;
                float top = rowH * (d.At[row] + .12f);
                R3CardRect(d.Cells[row, 0], pad, top, key, rowH);
                d.Cells[row, 0].style.fontSize = f;
                for (int i = 6 - v.Model.Matches.Length; i <= 5; ++i)
                {
                    var label = d.Cells[row, i];
                    R3CardRect(label, pad + usable - col * (6 - i), top, col, rowH);
                    label.style.fontSize = f;
                }
            }
            if (race)
            {
                float left = Mathf.Min(.25f * usable, R3Em(d.Left.text) * f + pad);
                float right = Mathf.Min(.54f * usable, R3Em(d.Right.text) * f + pad);
                float y = rowH * (d.Rows + .2f);
                R3CardRect(d.Left, pad, y, left, rowH);
                R3CardRect(d.Right, pad + usable - right, y, right, rowH);
                d.Left.style.fontSize = d.Right.style.fontSize = f;
                R3CardRect(d.Track, pad + left, y + (rowH - 7 * k) / 2, usable - left - right, 7 * k);
            }
            SetScorerDisplay(d.Pane, true);
        }
    }
}
