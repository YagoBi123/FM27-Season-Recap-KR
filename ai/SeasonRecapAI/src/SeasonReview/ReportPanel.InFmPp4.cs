using System;
using System.Collections.Generic;
using System.Globalization;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // A single UI Toolkit tree, owned and updated on the match UI thread. All values below
        // are panel units. The only scale applied after layout is the user's resize transform.
        private Pp4View _pp4;
        private bool _ppBuiltFour;
        private static readonly Color P4Paper = new(0.086f, 0.086f, 0.094f, 0.97f);
        private static readonly Color P4Raised = new(0.125f, 0.125f, 0.133f, 1f);
        private static readonly Color P4Blue = new(0.125f, 0.365f, 0.84f, 1f);
        private static readonly Color P4Grey = new(0.59f, 0.59f, 0.61f, 1f);
        private static readonly Color P4Lime = new(0.12f, 0.78f, 0.33f, 1f);

        private static readonly Color P4Hover = new(.15f, .16f, .18f, 1);
        private static readonly (Color Fill, Color Ink)[] P4Positions =
        {
            (new(.224f,.176f,.118f), new(1,.824f,.498f)),       // GK
            (new(.114f,.188f,.278f), new(.592f,.776f,1)),       // DEF
            (new(.090f,.216f,.161f), new(.576f,.871f,.698f)),   // MID
            (new(.267f,.137f,.157f), new(1,.667f,.667f)),       // FWD
            (P4Raised, P4Grey)
        };

        private sealed class Pp4Tile
        {
            public VisualElement Root, Face;
            public Label Name, Initial, Rating, Star;
            public string Player, InitialFor, NameCache, RatingCache;
            public Texture2D Texture;
            public uint Bg = uint.MaxValue, Fg;
        }

        private readonly record struct Pp4Line(string Name, int No, string Role, int In, int SubMinute, bool Gone,
            int Goals, int Assists, bool Yellow, bool Red, bool Hurt, string Body);

        private sealed class Pp4Row
        {
            public VisualElement Root, GroupBand, Card, Injury, Ring, Icons;
            public Label Group, Name, No, Sub, Pos, Goal, Assist, Body, Cond, Rating;
            public Pp4Tile Tile;
            public string Key, GroupCache, NoCache, SubCache, PosCache, GoalCache, AssistCache, BodyCache, CondCache;
            public byte RingKey = 255;
            public bool? Expanded;
            public bool Hot;
            public Pp4Line? Stamp;
        }

        private sealed class Pp4View
        {
            public int Tab, LastTab = -1;
            public string Expanded, HomeCache, AwayCache, ScoreCache, HGoalsCache, AGoalsCache, TickCache, MinCache, SubsCache, BenchCache;
            public Label Home, Away, Score, HGoals, AGoals, Tick, Min, BenchTitle, PitchNotice, Side;
            public string SideCache, OffCache;
            public Label Off;
            public bool ShowOff, HasPod;
            public readonly Label[] Tabs = new Label[4], Crests = new Label[2], Stat = new Label[4];
            public readonly VisualElement[] Logos = new VisualElement[2], Cells = new VisualElement[4];
            public readonly Texture2D[] CrestTex = new Texture2D[2];
            public readonly string[] Letters = new string[2], StatsCache = new string[4];
            public readonly Pp4Row[] Rows = new Pp4Row[24];
            public readonly Pp4Tile[] Top = new Pp4Tile[3], Pitch = new Pp4Tile[11];
            public readonly int[] Order = new int[24], Group = new int[24], TopOrder = new int[3];
            public readonly string[] Position = new string[24];
            public readonly Label[] Bench = new Label[24];
            public readonly string[] BenchNames = new string[24];
            public VisualElement Detail, Field, Starters, Pod, BenchBody, Ticker, Scorers;
            public ScrollView List;
            public float Unit, Floor, RowH, GroupH, FixedH, HeaderH, Width, DetailH, DetailTop, ScrollH, ListHeight = -1;
            public bool Small;
            public float FieldH;
            public string EventHs, EventAs;
            public LiveMatch.Detail EventsFor;
            public int EventHash;
        }

        private static void P4Show(VisualElement e, bool show)
        {
            if (e == null) return;
            var d = show ? DisplayStyle.Flex : DisplayStyle.None;
            if (e.style.display != d) e.style.display = new StyleEnum<DisplayStyle>(d);
        }

        private static VisualElement P4Box(VisualElement parent, float h = 0, bool row = false, float pad = 0)
        {
            var box = new VisualElement { pickingMode = PickingMode.Ignore };
            if (h > 0) box.style.height = h;
            box.style.flexShrink = 0f;
            if (row)
            {
                box.style.flexDirection = FlexDirection.Row;
                box.style.alignItems = Align.Center;
            }
            if (pad > 0) box.style.paddingLeft = box.style.paddingRight = pad;
            parent.Add(box);
            return box;
        }

        private static void P4Grow(VisualElement e)
        {
            e.style.flexGrow = 1f;
            e.style.flexShrink = 1f;
            e.style.minWidth = e.style.width = 0f;
        }

        private Label P4Text(VisualElement parent, string text, float px, Color colour, bool bold = false, bool centre = false)
        {
            var label = GoalLabel(text, Mathf.Max(px * _pp4.Unit, _pp4.Floor), colour, bold);
            if (centre) label.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter);
            label.style.flexShrink = 0f;
            parent.Add(label);
            return label;
        }

        private void P4Click(VisualElement button, Action action)
        {
            button.pickingMode = PickingMode.Position;
            var down = DelegateSupport.ConvertDelegate<EventCallback<PointerDownEvent>>(new Action<PointerDownEvent>(e =>
            {
                if (e.button != 0) return;
                e.StopPropagation();
                action();
                _ppNextData = DateTime.MinValue;
            }));
            button.RegisterCallback(down, TrickleDown.TrickleDown);
            _ppBenchCbs.Add(down);
        }

        private IEnumerable<(string Piece, string Op)> BuildPp4Steps(VisualElement root, bool is720)
        {
            var v = _pp4 = new Pp4View();
            bool small = v.Small = is720 || Screen.height <= 720;
            float u = v.Unit = PpMixUnit(1f, small);
            v.Floor = 11.5f * u;
            v.RowH = (small ? 20f : 26f) * u;
            v.GroupH = 14f * u;
            v.FieldH = (small ? 270f : 324f) * u;
            v.DetailH = 39f * u;
            v.Tab = InFmCfg.HasJson && InFmCfg.GetStr("pp", "sort", "pos") == "rat" ? 1 : 0;

            var board = _ppBoard = P4Box(root);
            board.style.display = DisplayStyle.None;
            board.style.position = Position.Absolute;
            board.style.left = 18f * u;
            board.style.top = Pp4Top();
            v.Width = Mathf.Min(Screen.width / PpPanelScale() * .5f, Mathf.Max(300f * u, PpWidthNow * InFmCfg.ScaleFactor("pp")));
            board.style.width = v.Width;
            board.style.backgroundColor = new StyleColor(CfgBg(P4Paper, "pp"));
            board.style.overflow = _hidden;
            Round(board, 12f * u);
            yield return ("pp", "BuildBoard");

            float headerH = v.HeaderH = (small ? 40f : 52f) * u;
            float lineH = (small ? 24f : 32f) * u;
            float crestH = (small ? 19f : 24f) * u;
            var head = P4Box(board);
            var band = _ppHeaderBand = P4Box(head, headerH, false, 10f * u);
            var line = P4Box(band, lineH, true);
            void Crest(int i)
            {
                var cell = P4Box(line, crestH);
                cell.style.width = crestH;
                cell.style.justifyContent = Justify.Center;
                cell.style.backgroundColor = new StyleColor(i == 0 ? PpAmber : PpDefaultOpp);
                Round(cell, crestH * .5f);
                v.Crests[i] = P4Text(cell, "", 12, i == 0 ? PpCrestInk : Color.white, true, true);
                v.Logos[i] = P4Box(cell, crestH);
                Round(v.Logos[i], crestH * .5f);
                P4Show(v.Logos[i], false);
            }
            Crest(0);
            v.Home = P4Text(line, "", 12.5f, Color.white, true, true);
            P4Grow(v.Home);
            v.Score = P4Text(line, "", small ? 16 : 19, Color.white, true, true);
            v.Score.enableRichText = true;
            v.Away = P4Text(line, "", 12.5f, Color.white, true, true);
            P4Grow(v.Away);
            Crest(1);
            var live = P4Box(line, (small ? 17 : 19) * u, true, 6f * u);
            live.style.marginLeft = 7f * u;
            Round(live, 10f * u);
            live.style.backgroundColor = new StyleColor(P4Paper);
            var dot = P4Box(live, 5f * u);
            dot.style.width = 5f * u;
            dot.style.marginRight = 4f * u;
            dot.style.backgroundColor = new StyleColor(PpCardRed);
            Round(dot, 3f * u);
            v.Min = P4Text(live, "", 11, P4Lime, true);
            v.Min.enableRichText = true;
            v.Scorers = P4Box(band, 16f * u, true);
            v.HGoals = P4Text(v.Scorers, "", 11, Color.white);
            v.AGoals = P4Text(v.Scorers, "", 11, Color.white);
            v.AGoals.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight);
            P4Grow(v.HGoals); P4Grow(v.AGoals);
            yield return ("pp", "BuildHeader");

            float podH = (small ? 22f : 30f) * u;
            v.Pod = P4Box(head, podH, true, 6f * u);
            for (int i = 0; i < 3; i++)
            {
                var tile = v.Top[i] = new Pp4Tile();
                tile.Root = P4Box(v.Pod, (small ? 19f : 24f) * u, true, 3f * u);
                tile.Root.style.marginLeft = tile.Root.style.marginRight = 2f * u;
                tile.Root.style.backgroundColor = new StyleColor(P4Raised);
                Round(tile.Root, 6f * u); P4Grow(tile.Root);
                var rank = P4Text(tile.Root, ScoreText(i + 1), 11, i == 0 ? PpAmber : P4Grey, true, true);
                rank.style.width = 13 * u;
                tile.Name = P4Text(tile.Root, "", 11.5f, Color.white, true);
                P4Grow(tile.Name);
                P4Chip(tile, tile.Root, 28f, false);
                yield return ("pp", "BuildMvp");
            }

            float tabsH = (small ? 22f : 26f) * u;
            var tabs = P4Box(head, tabsH, true, 8f * u);
            string[] names4 = { "선발", "평점순", "포메이션", "후보" };
            for (int i = 0; i < 4; i++)
            {
                int tab = i;
                var label = v.Tabs[i] = P4Text(tabs, names4[i], 11, Color.white, true, true);
                label.style.height = (small ? 18f : 20f) * u;
                Round(label, 10f * u);
                Pad(label, (small ? 5f : 8f) * u, 0);
                label.style.marginRight = 4f * u;
                P4Click(label, () => { v.Tab = tab; v.Expanded = null; v.ShowOff = false; });
            }
            P4Grow(P4Box(tabs));
            v.Side = P4Text(tabs, "", 11f, PpAmber, true, true);
            Pad(v.Side, 4f * u, 0);
            P4Click(v.Side, () => { _ppOppToggleAsk = true; v.Expanded = null; v.ShowOff = false; });
            P4Box(tabs).style.width = 48f * u;
            yield return ("pp", "BuildColumns");

            var body = _ppBodyWrap = P4Box(board);
            int before = band.childCount;
            // Only the club band starts a drag. The two hover controls sit on the tab
            // rail when open and return to the first line when the panel is folded.
            VisualElement fold = null, close = null;
            float btn = (small ? 18 : 19) * u;
            void Fold(bool folded)
            {
                P4Show(body, !folded); P4Show(tabs, !folded); P4Show(v.Pod, !folded && v.HasPod);
                line.style.paddingRight = folded ? 48f * u : 0f;
                float bottom = folded ? headerH - (lineH + btn) / 2 : (tabsH - btn) / 2;
                if (fold != null) fold.style.bottom = close.style.bottom = bottom;
                _ppNextData = default;
            }
            _mvPp.AttachHeader(this, band, board, board, _igLook, false, 18f, Pp4Top() * InFmTextK(), PpWidthNow, Fold);
            if (band.childCount >= before + 2)
            {
                fold = band.ElementAt(before);
                close = band.ElementAt(before + 1);
                head.Add(fold); head.Add(close);
                StylePpHeaderFloatBtn(fold, btn, 13 * u, 0, 30 * u);
                StylePpHeaderFloatBtn(close, btn, 13 * u, 0, 8 * u);
                fold.style.top = close.style.top = new StyleLength(StyleKeyword.Auto);
                Fold(_mvPp.Folded);
            }

            var d = LiveMatch.MatchNow;
            _ppAppliedBandPal = ResolvePpClubBandPalette(d, d?.mineHome ?? true, true);
            ApplyPpHeaderBandPalette(_ppAppliedBandPal, true);
            yield return ("pp", "BuildBand");

            var list = v.List = new ScrollView(ScrollViewMode.Vertical);
            list.horizontalScrollerVisibility = ScrollerVisibility.Hidden;
            list.style.flexShrink = 0f;
            list.contentContainer.style.width = new StyleLength(Length.Percent(100f));
            body.Add(list);
            v.Starters = P4Box(list.contentContainer);
            for (int i = 0; i < v.Rows.Length; i++)
            {
                BuildPp4Row(v, i);
                yield return ("pp", "BuildRow");
            }
            // The expanded panel is a single permanent child of the scrolling content.
            // A row's bottom margin opens space; the detail panel moves into this gap.
            v.Detail = P4Box(v.Starters, v.DetailH, true, 12f * u);
            v.Detail.style.position = Position.Absolute;
            v.Detail.style.left = v.Detail.style.right = 0f;
            v.Detail.style.paddingLeft = 45f * u;
            v.Detail.style.backgroundColor = new StyleColor(P4Raised);
            string[] fields = { "슛/유효", "xG", "패스", "공중볼" };
            for (int i = 0; i < 4; i++)
            {
                var cell = v.Cells[i] = P4Box(v.Detail, 33f * u);
                cell.style.backgroundColor = new StyleColor(new Color(.157f, .157f, .169f, 1f));
                cell.style.marginRight = 4f * u;
                cell.style.justifyContent = Justify.Center;
                Round(cell, 6f * u); P4Grow(cell);
                v.Stat[i] = P4Text(cell, "", 11.5f, Color.white, true, true);
                v.Stat[i].enableRichText = true;
                P4Text(cell, fields[i], 9.5f, P4Grey, false, true);
            }
            P4Show(v.Detail, false);
            yield return ("pp", "BuildMore");

            // A vertical pitch. Lanes and width shares are resolved from match positions on refresh.
            v.Field = P4Box(list.contentContainer, v.FieldH);
            v.PitchNotice = P4Text(v.Field, "포지션 정보가 없습니다", 12f, PpSubtleText, true, true);
            v.PitchNotice.style.position = Position.Absolute;
            v.PitchNotice.style.left = v.PitchNotice.style.right = 0f;
            v.PitchNotice.style.top = v.FieldH * .5f - 8f * u;
            v.Field.style.backgroundColor = new StyleColor(new Color(.055f, .21f, .16f, 1));
            for (int stripe = 0; stripe < 4; stripe++)
            {
                var strip = P4Box(v.Field, v.FieldH / 8);
                strip.style.marginBottom = v.FieldH / 8;
                strip.style.backgroundColor = new StyleColor(PpZebraBg);
            }
            var centre = P4Box(v.Field, u);
            centre.style.position = Position.Absolute;
            centre.style.left = centre.style.right = 0f;
            centre.style.top = v.FieldH * .5f;
            var chalk = new StyleColor(new Color(1, 1, 1, .27f));
            centre.style.backgroundColor = chalk;
            VisualElement PitchMark(float w, float h, float y)
            {
                var mark = P4Box(v.Field, h);
                mark.style.position = Position.Absolute;
                mark.style.width = w;
                mark.style.left = new StyleLength(Length.Percent(50f));
                mark.style.marginLeft = -.5f * w;
                mark.style.top = y;
                mark.style.borderTopWidth = mark.style.borderBottomWidth = u;
                mark.style.borderLeftWidth = mark.style.borderRightWidth = u;
                mark.style.borderTopColor = mark.style.borderBottomColor = chalk;
                mark.style.borderLeftColor = mark.style.borderRightColor = chalk;
                return mark;
            }
            float circle = v.FieldH * .2f;
            Round(PitchMark(circle, circle, (v.FieldH - circle) * .5f), circle * .5f);
            float boxH = v.FieldH * .14f, boxW = v.Width * .42f;
            PitchMark(boxW, boxH, 0);
            PitchMark(boxW, boxH, v.FieldH - boxH);
            for (int i = 0; i < v.Pitch.Length; i++)
            {
                var tile = v.Pitch[i] = new Pp4Tile();
                tile.Root = P4Box(v.Field, v.FieldH / 6);
                tile.Root.style.position = Position.Absolute;
                tile.Root.style.alignItems = Align.Center;
                // Confine both controls to a dedicated portrait lane above the name.
                var dock = P4Box(tile.Root, (small ? 27f : 32f) * u);
                dock.style.width = (small ? 46f : 49f) * u;
                P4Face(tile, dock, (small ? 22f : 25f) * u);
                tile.Face.style.marginTop = 5f * u;
                var slot = P4Box(dock);
                slot.style.position = Position.Absolute;
                slot.style.top = 0;
                slot.style.left = (small ? 18f : 21f) * u;
                P4Chip(tile, slot, 28, true);
                tile.Name = P4Text(tile.Root, "", 11, Color.white, true, true);
                tile.Name.style.maxWidth = new StyleLength(Length.Percent(100f));
                yield return ("pp", "BuildPitch");
            }

            v.BenchBody = P4Box(list.contentContainer);
            for (int i = 0; i < v.Bench.Length; i++)
            {
                var player = v.Bench[i] = P4Text(v.BenchBody, "", 12.5f, PpTextCol, true);
                player.style.height = v.RowH;
                player.style.paddingLeft = 14f * u;
                if ((i & 1) == 0) player.style.backgroundColor = new StyleColor(P4Raised);
                if (i % 4 == 3) yield return ("bench", "BuildChip");
            }

            float footerH = (small ? 18f : 22f) * u;
            var footer = P4Box(body, footerH, true, 12f * u);
            v.BenchTitle = P4Text(footer, "후보", 11, PpSubtleText, true);
            v.BenchTitle.style.flexShrink = 1f;
            P4Click(v.BenchTitle, () => { v.Tab = v.Tab == 3 ? 0 : 3; v.Expanded = null; v.ShowOff = false; });
            v.Off = P4Text(footer, "", 11, PpSubtleText, true);
            v.Off.style.marginLeft = 10f * u;
            P4Click(v.Off, () => { v.ShowOff = !v.ShowOff; v.Expanded = null; });
            P4Grow(P4Box(footer));
            _ppBenchSlWrap = P4Box(footer, 0, true);
            _ppBenchSubWordLbl = P4Text(_ppBenchSlWrap, "남은 교체", 11, P4Grey);
            _ppBenchSubNumLbl = P4Text(_ppBenchSlWrap, "", 12, PpAmber, true);
            _ppBenchSubNumLbl.style.marginLeft = 4f * u;
            _ppBenchSubMaxLbl = P4Text(_ppBenchSlWrap, "/5", 11, P4Grey);
            _ppBenchStopWrap = P4Box(_ppBenchSlWrap, 0, true);
            _ppBenchStopWordLbl = P4Text(_ppBenchStopWrap, "  ·  기회", 11, P4Grey);
            _ppBenchStopNumLbl = P4Text(_ppBenchStopWrap, "", 12, PpAmber, true);
            _ppBenchStopNumLbl.style.marginLeft = 4f * u;
            _ppBenchStopMaxLbl = P4Text(_ppBenchStopWrap, "/3", 11, P4Grey);
            v.Ticker = P4Box(body, footerH, true, 12f * u);
            v.Ticker.style.backgroundColor = new StyleColor(new Color(.102f, .102f, .11f, 1));
            v.Ticker.style.paddingRight = 28 * u;
            v.Tick = P4Text(v.Ticker, "", 11, PpSubtleText, true);
            P4Grow(v.Tick);
            v.FixedH = headerH + podH + tabsH + footerH * 2;
            if (_mvPp.Folded) P4Show(body, false);
            _ppVisible = false;
            _ppNextData = default;
            yield return ("bench", "BuildBody");
        }

        private void ApplyPp4Band(PpClubBandPalette pal)
        {
            var v = _pp4;
            if (v == null) return;
            _ppHeaderBand.style.backgroundColor = new StyleColor(pal.Left);
            var ink = new StyleColor(pal.Kicker);
            v.Home.style.color = v.Away.style.color = v.Score.style.color = ink;
            v.HGoals.style.color = v.AGoals.style.color = ink;
        }

        private void P4Face(Pp4Tile tile, VisualElement parent, float size)
        {
            tile.Face = P4Box(parent, size);
            tile.Face.style.width = size;
            tile.Face.style.justifyContent = Justify.Center;
            tile.Face.style.backgroundColor = new StyleColor(new Color(.18f, .18f, .20f, 1));
            tile.Face.style.marginRight = 4f * _pp4.Unit;
            Round(tile.Face, size * .5f);
            tile.Initial = P4Text(tile.Face, "", 10, PpAmber, true, true);
        }

        private void P4Chip(Pp4Tile tile, VisualElement parent, float width, bool star)
        {
            float u = _pp4.Unit;
            var rt = tile.Rating = P4Text(parent, "", width == 34 ? 12 : 11, Color.white, true, true);
            rt.enableRichText = true;
            rt.style.width = width * u;
            rt.style.height = (_pp4.Small ? 16f : width == 34 ? 20f : 18f) * u;
            Round(rt, 7 * u);
            if (!star) return;
            // Keep the star outside the rating label's text clip.
            tile.Star = P4Text(parent, "★", 9.5f, Color.white, true, true);
            tile.Star.style.position = Position.Absolute;
            tile.Star.style.top = -2f * u;
            tile.Star.style.right = (width == 34 ? -11f : 27f) * u;
            tile.Star.style.width = tile.Star.style.height = 13f * u;
            tile.Star.style.backgroundColor = new StyleColor(P4Blue);
            Round(tile.Star, 7 * u);
            P4Show(tile.Star, false);
        }

        private static void P4RowColour(Pp4Row r)
        {
            r.Root.style.backgroundColor = new StyleColor(r.Hot ? P4Hover : r.Expanded == true ? P4Raised : Color.clear);
        }

        private void BuildPp4Row(Pp4View v, int index)
        {
            float u = v.Unit;
            var r = v.Rows[index] = new Pp4Row();
            r.GroupBand = P4Box(v.Starters, v.GroupH, true, 10f * u);
            r.Group = P4Text(r.GroupBand, "", 10.5f, P4Grey, true);
            var rule = P4Box(r.GroupBand, u);
            rule.style.backgroundColor = new StyleColor(new Color(1, 1, 1, .14f));
            rule.style.marginLeft = rule.style.marginRight = 6 * u;
            P4Grow(rule);
            if (index == 0)
            {
                string hdr = _ppColCond ? "체력" : "";
                if (_ppColRt) hdr += (hdr.Length > 0 ? "    " : "") + "평점";
                P4Text(r.GroupBand, hdr, 10.5f, P4Grey, true);
            }
            var row = r.Root = P4Box(v.Starters, v.RowH, true, 9f * u);
            r.Tile = new Pp4Tile { Root = row };
            P4Click(row, () => { if (r.Key != null) v.Expanded = PpFour.Toggle(v.Expanded, r.Key); });
            var enter = DelegateSupport.ConvertDelegate<EventCallback<PointerEnterEvent>>(new Action<PointerEnterEvent>(_ =>
                { r.Hot = true; P4RowColour(r); }));
            var leave = DelegateSupport.ConvertDelegate<EventCallback<PointerLeaveEvent>>(new Action<PointerLeaveEvent>(_ =>
                { r.Hot = false; P4RowColour(r); }));
            row.RegisterCallback(enter, TrickleDown.NoTrickleDown);
            row.RegisterCallback(leave, TrickleDown.NoTrickleDown);
            _ppBenchCbs.Add(enter); _ppBenchCbs.Add(leave);

            for (int c = 0; c < _ppColCount; c++)
            {
                switch (_ppColLayout[c])
                {
                    case PpColKind.Pos:
                        r.Pos = P4Text(row, "", 10.5f, P4Grey, true, true);
                        r.Pos.style.width = 32 * u;
                        r.Pos.style.height = (v.Small ? 16 : 17) * u;
                        r.Pos.style.marginRight = 5 * u;
                        Round(r.Pos, 5 * u);
                        break;
                    case PpColKind.Name:
                        P4Face(r.Tile, row, (v.Small ? 18f : 22f) * u);
                        r.No = P4Text(row, "", 11, P4Grey, false, true);
                        r.No.enableRichText = true;
                        r.No.style.width = 19 * u;
                        r.No.style.marginRight = 4 * u;
                        r.Name = r.Tile.Name = P4Text(row, "", v.Small ? 12 : 12.5f, PpTextCol, true);
                        P4Grow(r.Name);
                        // One right-aligned run, even when individual event types are disabled.
                        var icons = r.Icons = P4Box(row, v.RowH, true);
                        icons.style.justifyContent = Justify.FlexEnd;
                        icons.style.minWidth = (v.Small ? 48 : 64) * u;
                        if (_ppColGoal) r.Goal = P4Badge(icons, PpSubInBg, PpSubInFg);
                        if (_ppColAst) r.Assist = P4Badge(icons, new Color(.11f, .17f, .27f, 1f), new Color(.54f, .71f, 1f, 1f));
                        r.Card = P4Box(icons, 11 * u);
                        r.Card.style.width = 8 * u;
                        r.Card.style.marginRight = 3 * u;
                        Round(r.Card, u);
                        r.Injury = MakePpPlusChip(11 * u);
                        r.Injury.style.marginRight = 3 * u;
                        icons.Add(r.Injury);
                        r.Sub = P4Badge(icons, PpSubInBg, PpSubInFg);
                        break;
                    case PpColKind.Ga:
                        // Goal and assist visibility still follows the column preferences.
                        break;
                    case PpColKind.Body:
                        r.Body = P4Text(row, "", 10f, PpRedRing, true);
                        r.Body.style.maxWidth = 31f * u;
                        break;
                    case PpColKind.Cond:
                        r.Ring = MakePpRingElement((v.Small ? 20f : 23f) * u);
                        r.Ring.style.marginLeft = r.Ring.style.marginRight = 4 * u;
                        r.Ring.style.justifyContent = Justify.Center;
                        r.Cond = P4Text(r.Ring, "", 10f, PpFitNumCol, true, true);
                        r.Cond.enableRichText = true;
                        row.Add(r.Ring);
                        break;
                    case PpColKind.Rt:
                        var slot = P4Box(row);
                        slot.style.marginLeft = 4 * u;
                        slot.style.marginRight = 5 * u;
                        P4Chip(r.Tile, slot, 34, true);
                        r.Rating = r.Tile.Rating;
                        break;
                }
            }
        }

        private Label P4Badge(VisualElement row, Color bg, Color fg)
        {
            var label = P4Text(row, "", 10.5f, fg, true, true);
            label.enableRichText = true;
            label.style.backgroundColor = new StyleColor(bg);
            label.style.marginRight = 3f * _pp4.Unit;
            label.style.height = 16f * _pp4.Unit;
            Pad(label, 3f * _pp4.Unit, 0);
            Round(label, 6 * _pp4.Unit);
            return label;
        }

        // Keep out of the reserved match HUD bands even while the user drags or resizes.
        private static float Pp4Top() => Mathf.Max(PpPx(110f), 106f / PpPanelScale());
        private static float Pp4Bottom() => Mathf.Max(PpPx(170f), 126f / PpPanelScale());

        private void RefreshPp4(LiveMatch.Detail det, int total, bool viewHome, bool viewOurs,
            string home, string away, string hs, string awayScore, string min, bool spoilerHeld)
        {
            // Keep the last released frame during a spoiler hold, including ratings and events.
            if (spoilerHeld) return;
            var v = _pp4;
            string left = viewHome ? home : away, right = viewHome ? away : home;
            SetPpText(v.Home, ref v.HomeCache, left);
            SetPpText(v.Away, ref v.AwayCache, right);
            int colon = min?.IndexOf(':') ?? -1;
            string minuteText = colon > 0 ? min.Substring(0, colon) : min;
            SetPpText(v.Min, ref v.MinCache, PpTabDigits(FormatMinute(minuteText)?.Replace("<", "").Replace(">", "")));
            string score = int.TryParse(hs, out _) && int.TryParse(awayScore, out _)
                ? (viewHome ? hs + " – " + awayScore : awayScore + " – " + hs) : "";
            SetPpText(v.Score, ref v.ScoreCache, PpTabDigits(score, "0.58em"));
            for (int i = 0; i < 2; i++)
            {
                var crest = _ppCrestTex[(i == 0) == viewHome ? 0 : 1];
                if (!ReferenceEquals(crest, v.CrestTex[i]))
                {
                    v.CrestTex[i] = crest;
                    if (crest != null) SetPicture(v.Logos[i], crest);
                    P4Show(v.Logos[i], crest != null);
                    P4Show(v.Crests[i], crest == null);
                }
                if (crest == null) SetPpText(v.Crests[i], ref v.Letters[i], PpCrestLetter(i == 0 ? left : right));
            }
            int hash = HashCode.Combine(minuteText, viewHome, det?.hInc?.Count, det?.aInc?.Count, det?.cs, det?.lcs, det?.scorers);
            if (!ReferenceEquals(det, v.EventsFor) || hs != v.EventHs || awayScore != v.EventAs || hash != v.EventHash)
            {
                v.EventsFor = det; v.EventHs = hs; v.EventAs = awayScore; v.EventHash = hash;
                var ev = PpFour.Events(det, hs, awayScore);
                SetPpText(v.HGoals, ref v.HGoalsCache, viewHome ? ev.Home : ev.Away);
                SetPpText(v.AGoals, ref v.AGoalsCache, viewHome ? ev.Away : ev.Home);
                SetPpText(v.Tick, ref v.TickCache, ev.Ticker);
                P4Show(v.Ticker, ev.Ticker.Length > 0);
            }
            if (_mvPp.Folded) return;

            if (v.Tab != v.LastTab)
            {
                v.LastTab = v.Tab;
                v.List.scrollOffset = Vector2.zero;
                P4Show(v.Starters, v.Tab < 2);
                P4Show(v.Field, v.Tab == 2);
                P4Show(v.BenchBody, v.Tab == 3);
                for (int t = 0; t < 4; t++)
                {
                    v.Tabs[t].style.backgroundColor = new StyleColor(t == v.Tab ? Color.white : new Color(.165f, .165f, .173f, 1f));
                    v.Tabs[t].style.color = new StyleColor(t == v.Tab ? P4Paper : PpSubtleText);
                }
            }
            bool canSwitch = !viewOurs || (viewHome ? det?.aMen?.Count : det?.hMen?.Count) > 0;
            P4Show(v.Side, canSwitch);
            if (canSwitch) SetPpText(v.Side, ref v.SideCache, viewOurs ? "상대" : "우리");
            int best = SortPp4(v, total);
            for (int i = 0; i < 3; i++)
            {
                int index = v.TopOrder[i];
                var tile = v.Top[i];
                P4Show(tile.Root, index >= 0);
                if (index >= 0) BindPp4Tile(tile, _ppBuf[index], i == 0, true);
            }
            v.HasPod = best >= 0;
            P4Show(v.Pod, v.HasPod);
            int subs = BindPp4Bench(v, det, total, viewHome);
            UpdatePpSubsRemainingLabels(viewOurs, total);
            float extent;
            // The stable sort always puts players who have left the pitch last.
            int active = total;
            while (active > 0 && v.Group[v.Order[active - 1]] == 5) --active;
            int off = total - active;
            if (off == 0) v.ShowOff = false;
            P4Show(v.Off, off > 0 && v.Tab < 2);
            if (off > 0) SetPpText(v.Off, ref v.OffCache, (v.ShowOff ? "▼ " : "▶ ") + "교체 OUT " + off);
            if (v.Tab < 2) extent = BindPp4Rows(v, v.ShowOff ? total : active, best);
            else if (v.Tab == 2) { BindPp4Pitch(v, total, best); extent = v.FieldH; }
            else extent = v.RowH * subs;
            v.ScrollH = extent;
            FitPp4List(_mvPp.Pp4Scale);
        }

        private void FitPp4List(float zoom)
        {
            var v = _pp4;
            if (v?.List == null || v.FixedH <= 0) return;
            float room = Screen.height / PpPanelScale() - Pp4Top() - Pp4Bottom();
            // At the default size reserve at most 55% even for a fifth, unknown
            // position group. Explicit zoom can use the full safe area.
            if (zoom <= 1f) room = Mathf.Min(room, Screen.height * .55f / PpPanelScale());
            float h = Mathf.Min(v.ScrollH, Mathf.Max(0f, room / zoom - v.FixedH));
            if (h != v.ListHeight) { v.ListHeight = h; v.List.style.height = h; _mvPp.ApplyPlace(); }
        }

        private int SortPp4(Pp4View v, int total)
        {
            Array.Fill(v.TopOrder, -1);
            bool Ahead(int a, int b)
            {
                if (b < 0) return true;
                var x = _ppBuf[a]; var y = _ppBuf[b];
                if (x.Rating != y.Rating) return x.Rating > y.Rating;
                if (x.Goals != y.Goals) return x.Goals > y.Goals;
                return x.Assists > y.Assists;
            }
            bool Before(int a, int b)
            {
                int ga = v.Group[a], gb = v.Group[b];
                if (ga != gb && (v.Tab != 1 || ga == 5 || gb == 5)) return ga < gb;
                return v.Tab == 1 && Ahead(a, b);
            }
            for (int i = 0; i < total; i++)
            {
                var p = _ppBuf[i];
                string pos = PpMatchPos(p.PosMask);
                // If FM omitted an incoming player's position, inherit only an unambiguous slot.
                if (pos == null && i >= 11 && (p.On > 0 || p.Mt > 0))
                {
                    int slot = -1, minute = p.On > 0 ? p.On : p.Mt;
                    for (int j = 0; j < total; j++)
                    {
                        var gone = _ppBuf[j];
                        if (i == j || !gone.SubbedOff || gone.Red || (gone.Off > 0 ? gone.Off : gone.Mt) != minute) continue;
                        if (slot >= 0) { slot = -1; break; }
                        slot = j;
                    }
                    if (slot >= 0) pos = PpMatchPos(_ppBuf[slot].PosMask);
                }
                pos ??= LiveHub.PosByName(p.Name);
                v.Position[i] = pos ?? "";
                v.Group[i] = PpFour.Group(pos, p.SubbedOff && (!p.Red || p.Off > 0));
                int k = i;
                while (k > 0 && Before(i, v.Order[k - 1])) { v.Order[k] = v.Order[k - 1]; --k; }
                v.Order[k] = i;
                if (p.Rating <= 0) continue;
                for (int rank = 0; rank < 3; rank++)
                {
                    if (!Ahead(i, v.TopOrder[rank])) continue;
                    for (int j = 2; j > rank; j--) v.TopOrder[j] = v.TopOrder[j - 1];
                    v.TopOrder[rank] = i;
                    break;
                }
            }
            return v.TopOrder[0];
        }

        private void BindPp4Tile(Pp4Tile tile, LiveMatch.PlayerSnap p, bool best, bool compact)
        {
            string name = (p.Name ?? "").Trim();
            if (tile.Player != name)
            {
                tile.Player = name;
                SetPpText(tile.Name, ref tile.NameCache, compact ? PpShortOutInName(name) : PpName(name));
            }
            if (tile.Face != null)
            {
                _ppMvpFaceTexMap.TryGetValue(name, out var tex);
                if (!ReferenceEquals(tex, tile.Texture))
                {
                    tile.Texture = tex;
                    if (tex != null) SetPicture(tile.Face, tex);
                    else tile.Face.style.backgroundImage = new StyleBackground(StyleKeyword.None);
                    P4Show(tile.Initial, tex == null);
                }
                if (tex == null && tile.InitialFor != name)
                {
                    tile.InitialFor = name;
                    int split = name.LastIndexOf(' ');
                    string initials = name.Length == 0 ? "" : name.Substring(0, 1);
                    if (split > 0 && !PpIsHangul(name)) initials += name.Substring(split + 1, 1);
                    tile.Initial.text = NoEmoji(initials.ToUpperInvariant());
                }
                if (tex == null && name.Length > 0 && _ppRowFaceTried.Add(name)) _ppRowFaceWant.Enqueue(name);
            }
            if (tile.Rating == null) return;
            ResolvePpRatingChipColours(p.Rating, out Color bg, out Color fg);
            uint b = PackPpColor32(bg), f = PackPpColor32(fg);
            if (tile.Bg != b) { tile.Bg = b; tile.Rating.style.backgroundColor = new StyleColor(bg); }
            if (tile.Fg != f) { tile.Fg = f; tile.Rating.style.color = new StyleColor(fg); }
            SetPpText(tile.Rating, ref tile.RatingCache, PpTabDigits(p.Rating > 0 ? p.Rating.ToString("0.0", CultureInfo.InvariantCulture) : "–", "0.57em"));
            P4Show(tile.Star, best);
        }

        private float BindPp4Rows(Pp4View v, int total, int best)
        {
            int previous = -1;
            bool opened = false;
            float y = 0;
            for (int i = 0; i < v.Rows.Length; i++)
            {
                var r = v.Rows[i];
                bool visible = i < total;
                P4Show(r.Root, visible);
                if (!visible) { P4Show(r.GroupBand, false); r.Key = null; continue; }
                int index = v.Order[i];
                var p = _ppBuf[index];
                int group = v.Group[index];
                if (v.Tab == 1 && group != 5) group = 6;
                P4Show(r.GroupBand, group != previous);
                if (group != previous)
                {
                    previous = group;
                    SetPpText(r.Group, ref r.GroupCache, group == 6 ? "평점순" : PpFour.GroupName(group));
                    y += v.GroupH;
                }
                y += v.RowH;
                BindPp4Tile(r.Tile, p, index == best, false);
                if (r.Key == null || r.Stamp?.Name != p.Name || r.Stamp?.No != p.No) r.Key = p.Name + "|" + p.No;
                bool expand = !opened && v.Expanded == r.Key;
                if (expand)
                {
                    int cells = 0;
                    for (int cell = 0; cell < 4; cell++)
                    {
                        string stat = PpFour.Stat(p, cell);
                        P4Show(v.Cells[cell], stat != null);
                        if (stat == null) continue;
                        SetPpText(v.Stat[cell], ref v.StatsCache[cell], PpTabDigits(stat, "0.57em"));
                        cells++;
                    }
                    expand = opened = cells > 0;
                    if (opened)
                    {
                        if (v.DetailTop != y) { v.DetailTop = y; v.Detail.style.top = y; }
                        y += v.DetailH;
                    }
                }
                if (expand != r.Expanded)
                {
                    r.Expanded = expand;
                    r.Root.style.marginBottom = expand ? v.DetailH : 0f;
                    P4RowColour(r);
                }
                if (r.Ring != null)
                {
                    ApplyPpFitnessRing(r.Ring, ref r.RingKey, p.Cond);
                    SetPpText(r.Cond, ref r.CondCache, PpTabDigits(p.Cond > 0 ? ScoreText(Math.Min(100, p.Cond)) : "–", "0.54em"));
                }
                string pos = v.Position[index];
                int fallback = p.Red || p.Yellow ? 0 : p.Mt;
                int on = p.On > 0 ? p.On : index >= 11 ? fallback : 0;
                bool left = v.Group[index] == 5;
                int when = left ? (p.Off > 0 ? p.Off : fallback) : on;
                var stamp = new Pp4Line(p.Name, p.No, pos, on, when, p.SubbedOff, p.Goals, p.Assists,
                    p.Yellow, p.Red, p.Injured, p.Body);
                if (r.Stamp == stamp) continue;
                r.Stamp = stamp;
                SetPpText(r.No, ref r.NoCache, p.No > 0 ? PpTabDigits(ScoreText(p.No), "0.54em") : "");
                if (r.Pos != null)
                {
                    SetPpText(r.Pos, ref r.PosCache, pos.Length > 0 ? pos : "–");
                    var tone = P4Positions[PpFour.Group(pos, false)];
                    r.Pos.style.color = new StyleColor(tone.Ink);
                    r.Pos.style.backgroundColor = new StyleColor(tone.Fill);
                }
                P4Show(r.Sub, left || when > 0);
                if (left || when > 0)
                {
                    r.Sub.style.color = new StyleColor(left ? PpSubOffFg : PpSubInFg);
                    r.Sub.style.backgroundColor = new StyleColor(left ? PpSubOffBg : PpSubInBg);
                    SetPpText(r.Sub, ref r.SubCache, (left ? "↓" : "↑") +
                        (when > 0 ? PpTabDigits(ScoreText(when)) + "′" : ""));
                }
                bool card = _ppColCard && (p.Yellow || p.Red);
                P4Show(r.Card, card);
                if (card) r.Card.style.backgroundColor = new StyleColor(p.Red ? PpCardRed : PpCardYellow);
                P4Show(r.Injury, _ppColInj && p.Injured);
                if (r.Goal != null)
                {
                    P4Show(r.Goal, p.Goals > 0);
                    if (p.Goals > 0) SetPpText(r.Goal, ref r.GoalCache, "골" + PpTabDigits(ScoreText(p.Goals)));
                }
                if (r.Assist != null)
                {
                    P4Show(r.Assist, p.Assists > 0);
                    if (p.Assists > 0) SetPpText(r.Assist, ref r.AssistCache, "A" + PpTabDigits(ScoreText(p.Assists)));
                }
                if (r.Body != null)
                {
                    string body = PpBodyShort(p.Body, PpBodyTone(p.Body));
                    SetPpText(r.Body, ref r.BodyCache, body);
                    P4Show(r.Body, body.Length > 0);
                }
                r.Root.style.opacity = p.SubbedOff || p.Red ? .53f : 1f;
            }
            P4Show(v.Detail, opened);
            if (!opened) v.Expanded = null;
            return y;
        }

        private int BindPp4Bench(Pp4View v, LiveMatch.Detail det, int total, bool viewHome)
        {
            int n = 0;
            var subs = viewHome ? det?.hBench : det?.aBench;
            if (subs != null)
                foreach (var sub in subs)
                {
                    if (n == v.Bench.Length) break;
                    if (sub == null || string.IsNullOrWhiteSpace(sub.name) || PpIsAlreadyInMen(sub.name, total)) continue;
                    if (v.Tab == 3)
                    {
                        string pos = LiveHub.PosByName(sub.name);
                        string num = sub.no > 0 ? "#" + sub.no + "    " : "";
                        string cond = sub.cond is > 0 and <= 100 ? "    ·    체력 " + sub.cond + "%" : "";
                        SetPpText(v.Bench[n], ref v.BenchNames[n], num + PpName(sub.name) +
                            (string.IsNullOrEmpty(pos) ? "" : "    ·    " + pos) + cond);
                    }
                    n++;
                }
            if (v.Tab == 3)
                for (int i = 0; i < v.Bench.Length; i++) P4Show(v.Bench[i], i < n);
            string title = "후보 " + n;
            SetPpText(v.Tabs[3], ref v.SubsCache, title);
            SetPpText(v.BenchTitle, ref v.BenchCache, v.Tab == 3 ? (n == 0 ? "표시할 후보가 없습니다" : "후보 접기") : title);
            return n;
        }

        private void BindPp4Pitch(Pp4View v, int total, int best)
        {
            // Split defensive and attacking midfielders into separate rows, then place
            // the left/right roles on the corresponding flank, in attacking orientation.
            static int Lane(string p, int g) => g switch
            {
                0 => 5, 1 => 4, 2 when p.StartsWith("DM", StringComparison.OrdinalIgnoreCase) => 3,
                2 when p.StartsWith("AM", StringComparison.OrdinalIgnoreCase) => 1, 3 => 0, _ => 2
            };
            static int Side(string p) => p is "DL" or "WBL" or "ML" or "AML" or "LB" or "LW" ? -1 :
                p is "DR" or "WBR" or "MR" or "AMR" or "RB" or "RW" ? 1 : 0;
            int t = 0;
            for (int i = 0; i < total && t < v.Pitch.Length; i++)
            {
                var p = _ppBuf[i];
                if (p.SubbedOff || p.Red || v.Group[i] == 4) continue;
                int lane = Lane(v.Position[i], v.Group[i]);
                int side = Side(v.Position[i]);
                int n = 0, k = 0;
                for (int j = 0; j < total; j++)
                {
                    if (_ppBuf[j].SubbedOff || _ppBuf[j].Red || v.Group[j] == 4 ||
                        Lane(v.Position[j], v.Group[j]) != lane) continue;
                    int other = Side(v.Position[j]);
                    if (other < side || (other == side && j < i)) k++;
                    n++;
                }
                var tile = v.Pitch[t++];
                P4Show(tile.Root, true);
                tile.Root.style.width = new StyleLength(Length.Percent(100f / n));
                tile.Root.style.left = new StyleLength(Length.Percent(k * 100f / n));
                tile.Root.style.top = lane * (v.FieldH / 6) + 2 * v.Unit;
                BindPp4Tile(tile, p, i == best, true);
            }
            P4Show(v.PitchNotice, t == 0);
            for (int i = t; i < v.Pitch.Length; i++) P4Show(v.Pitch[i].Root, false);
        }
    }
}
