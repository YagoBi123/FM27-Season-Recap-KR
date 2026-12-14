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
        private static readonly Color P4Blue = new(0.184f, 0.435f, 0.929f, 1f);
        private static readonly Color P4Grey = new(0.59f, 0.59f, 0.61f, 1f);
        private static readonly Color P4Lime = new(0.12f, 0.78f, 0.33f, 1f);

        private sealed class Pp4Tile
        {
            public VisualElement Root, Face;
            public Label Name, Initial, Rating, Star;
            public string Player, NameCache, RatingCache;
            public Texture2D Texture;
            public uint Bg = uint.MaxValue, Fg;
        }

        private readonly record struct Pp4Line(string Name, int No, string Role, int In, int Out, bool Gone,
            int Goals, int Assists, bool Yellow, bool Red, bool Hurt, string Body,
            int Shots, float Xg, int Passes, int Complete, int Aerial, int Won);

        private sealed class Pp4Row
        {
            public VisualElement Root, GroupBand, Card, Injury, Ring, Spark;
            public Label Group, Name, Meta, Pos, Goal, Assist, Body, Cond, Rating;
            public Pp4Tile Tile;
            public string Key, GroupCache, MetaCache, PosCache, GoalCache, AssistCache, BodyCache, CondCache;
            public byte RingKey = 255;
            public bool? Expanded;
            public Pp4Line? Stamp;
        }

        private sealed class Pp4View
        {
            public int Tab, LastTab = -1;
            public string Expanded, HomeCache, AwayCache, ScoreCache, HGoalsCache, AGoalsCache, TickCache, MinCache, SubsCache, BenchCache;
            public Label Home, Away, Score, HGoals, AGoals, Tick, Min, BenchTitle, PitchNotice, Side;
            public string SideCache;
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
            public VisualElement Momentum, Detail, Field, Starters, Pod, BenchBody, Ticker, Scorers;
            public ScrollView List;
            public float Unit, Floor, RowH, GroupH, FixedH, HeaderH, Width, DetailH, DetailTop, ScrollH, ListHeight = -1;
            public bool Small, FusePos;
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
            v.Floor = small ? 11.5f / PpPanelScale() : 0;
            v.RowH = (small ? 33f : 40f) * u;
            v.GroupH = (small ? 17f : 20f) * u;
            v.DetailH = 39f * u;
            v.Tab = InFmCfg.HasJson && InFmCfg.GetStr("pp", "sort", "pos") == "rat" ? 1 : 0;
            v.FusePos = _ppColPos && _ppColLayout[0] == PpColKind.Pos && _ppColLayout[1] == PpColKind.Name;

            var board = _ppBoard = P4Box(root);
            board.style.display = DisplayStyle.None;
            board.style.position = Position.Absolute;
            board.style.left = 18f * u;
            board.style.top = Pp4Top();
            v.Width = Mathf.Min(Screen.width / PpPanelScale() * .5f, Mathf.Max(300f * u, PpWidthNow * InFmCfg.ScaleFactor("pp")));
            board.style.width = v.Width;
            board.style.backgroundColor = new StyleColor(CfgBg(P4Paper, "pp"));
            board.style.overflow = _hidden;
            Round(board, 16f * u);
            yield return ("pp", "BuildBoard");

            float headerH = v.HeaderH = (small ? 70f : 86f) * u;
            var header = _ppHeaderBand = P4Box(board, headerH, false, 12f * u);
            var line = P4Box(header, (small ? 31f : 40f) * u, true);
            void Crest(int i)
            {
                var cell = P4Box(line, 24f * u);
                cell.style.width = 24f * u;
                cell.style.justifyContent = Justify.Center;
                cell.style.backgroundColor = new StyleColor(i == 0 ? PpAmber : PpDefaultOpp);
                Round(cell, 12f * u);
                v.Crests[i] = P4Text(cell, "", 12, i == 0 ? PpCrestInk : Color.white, true, true);
                v.Logos[i] = P4Box(cell, 24f * u);
                Round(v.Logos[i], 12f * u);
                P4Show(v.Logos[i], false);
            }
            Crest(0);
            v.Home = P4Text(line, "", 12.5f, Color.white, true, true);
            P4Grow(v.Home);
            v.Score = P4Text(line, "", small ? 17 : 20, Color.white, true, true);
            v.Away = P4Text(line, "", 12.5f, PpSubtleText, true, true);
            P4Grow(v.Away);
            Crest(1);
            var live = P4Box(line, 19f * u, true, 7f * u);
            live.style.marginLeft = 8f * u;
            Round(live, 10f * u);
            live.style.backgroundColor = new StyleColor(new Color(.12f, .78f, .33f, .14f));
            var dot = P4Box(live, 6f * u);
            dot.style.width = 6f * u;
            dot.style.marginRight = 5f * u;
            dot.style.backgroundColor = new StyleColor(PpCardRed);
            Round(dot, 3f * u);
            v.Min = P4Text(live, "", 11, P4Lime, true);
            // Reserve the right edge for the hover controls, including long added-time pills.
            P4Box(line).style.width = 44f * u;
            v.Scorers = P4Box(header, 16f * u, true);
            v.HGoals = P4Text(v.Scorers, "", 10.5f, PpSubtleText);
            v.AGoals = P4Text(v.Scorers, "", 10.5f, PpSubtleText);
            v.AGoals.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight);
            P4Grow(v.HGoals); P4Grow(v.AGoals);
            v.Momentum = P4Box(header, (small ? 20f : 26f) * u);
            yield return ("pp", "BuildHeader");

            var body = _ppBodyWrap = P4Box(board);
            int before = header.childCount;
            _mvPp.AttachHeader(this, header, board, board, _igLook, false, 18f, Pp4Top() * InFmTextK(), PpWidthNow,
                folded => { P4Show(body, !folded); _ppNextData = default; });
            if (header.childCount >= before + 2)
                for (int i = 0; i < 2; i++)
                    StylePpHeaderFloatBtn(header.ElementAt(before + i), 19 * u, Mathf.Max(12f * u, v.Floor), (small ? 6 : 10) * u, (34 - i * 22) * u);

            var d = LiveMatch.MatchNow;
            _ppAppliedBandPal = ResolvePpClubBandPalette(d, d?.mineHome ?? true, true);
            ApplyPpHeaderBandPalette(_ppAppliedBandPal, true);
            yield return ("pp", "BuildBand");

            float podH = (small ? 38f : 54f) * u;
            v.Pod = P4Box(body, podH, true, 9f * u);
            for (int i = 0; i < 3; i++)
            {
                var tile = v.Top[i] = new Pp4Tile();
                tile.Root = P4Box(v.Pod, (small ? 34f : 38f) * u, true, 4f * u);
                tile.Root.style.marginLeft = tile.Root.style.marginRight = 3f * u;
                tile.Root.style.backgroundColor = new StyleColor(P4Raised);
                Round(tile.Root, 10f * u); P4Grow(tile.Root);
                P4Face(tile, tile.Root, (small ? 21f : 24f) * u);
                var names = P4Box(tile.Root);
                P4Grow(names);
                tile.Name = P4Text(names, "", 11.5f, Color.white, true);
                tile.Name.style.flexShrink = 1f;
                P4Text(names, (i + 1) + "위", 10.5f, P4Grey);
                P4Chip(tile, tile.Root, 27f, false);
                yield return ("pp", "BuildMvp");
            }

            float tabsH = (small ? 27f : 34f) * u;
            var tabs = P4Box(body, tabsH, true, 12f * u);
            string[] names4 = { "선발", "평점순", "포메이션", "후보" };
            for (int i = 0; i < 4; i++)
            {
                int tab = i;
                var label = v.Tabs[i] = P4Text(tabs, names4[i], 11, Color.white, true, true);
                Round(label, 11f * u);
                Pad(label, (small ? 6f : 9f) * u, 3f * u);
                label.style.marginRight = 6f * u;
                P4Click(label, () => { v.Tab = tab; v.Expanded = null; });
            }
            P4Grow(P4Box(tabs));
            v.Side = P4Text(tabs, "", 11f, PpAmber, true, true);
            Pad(v.Side, 5f * u, 3f * u);
            P4Click(v.Side, () => { _ppOppToggleAsk = true; v.Expanded = null; });
            yield return ("pp", "BuildColumns");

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
                P4Text(cell, fields[i], 9.5f, P4Grey, false, true);
            }
            P4Show(v.Detail, false);
            yield return ("pp", "BuildMore");

            // A vertical pitch. Lanes and width shares are resolved from match positions on refresh.
            v.Field = P4Box(list.contentContainer, 386f * u);
            v.PitchNotice = P4Text(v.Field, "포지션 정보가 없습니다", 12f, PpSubtleText, true, true);
            v.PitchNotice.style.position = Position.Absolute;
            v.PitchNotice.style.left = v.PitchNotice.style.right = 0f;
            v.PitchNotice.style.top = 180 * u;
            v.Field.style.backgroundColor = new StyleColor(new Color(.055f, .21f, .16f, 1));
            for (int stripe = 0; stripe < 4; stripe++)
            {
                var band = P4Box(v.Field, 48.25f * u);
                band.style.marginBottom = 48.25f * u;
                band.style.backgroundColor = new StyleColor(PpZebraBg);
            }
            var centre = P4Box(v.Field, u);
            centre.style.position = Position.Absolute;
            centre.style.left = centre.style.right = 0f;
            centre.style.top = 193f * u;
            centre.style.backgroundColor = new StyleColor(new Color(1, 1, 1, .35f));
            for (int i = 0; i < v.Pitch.Length; i++)
            {
                var tile = v.Pitch[i] = new Pp4Tile();
                tile.Root = P4Box(v.Field, 61f * u);
                tile.Root.style.position = Position.Absolute;
                tile.Root.style.alignItems = Align.Center;
                P4Face(tile, tile.Root, 25f * u);
                tile.Name = P4Text(tile.Root, "", 11, Color.white, true, true);
                tile.Name.style.maxWidth = new StyleLength(Length.Percent(100f));
                var slot = P4Box(tile.Root, 18f * u);
                P4Chip(tile, slot, 32, true);
                yield return ("pp", "BuildPitch");
            }

            v.BenchBody = P4Box(list.contentContainer);
            for (int i = 0; i < v.Bench.Length; i++)
            {
                var player = v.Bench[i] = P4Text(v.BenchBody, "", 12.5f, PpTextCol, true);
                player.style.height = 30f * u;
                player.style.paddingLeft = 14f * u;
                if ((i & 1) == 0) player.style.backgroundColor = new StyleColor(P4Raised);
                if (i % 4 == 3) yield return ("bench", "BuildChip");
            }

            float footerH = (small ? 23f : 27f) * u;
            var footer = P4Box(body, footerH, true, 12f * u);
            v.BenchTitle = P4Text(footer, "후보", 11, PpSubtleText, true);
            P4Grow(v.BenchTitle);
            P4Click(v.BenchTitle, () => { v.Tab = v.Tab == 3 ? 0 : 3; v.Expanded = null; });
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

        private void P4Face(Pp4Tile tile, VisualElement parent, float size)
        {
            tile.Face = P4Box(parent, size);
            tile.Face.style.width = size;
            tile.Face.style.justifyContent = Justify.Center;
            tile.Face.style.backgroundColor = new StyleColor(_ppAppliedBandPal.Left);
            tile.Face.style.marginRight = 4f * _pp4.Unit;
            Round(tile.Face, size * .5f);
            tile.Initial = P4Text(tile.Face, "", 10, PpAmber, true, true);
        }

        private void P4Chip(Pp4Tile tile, VisualElement parent, float width, bool star)
        {
            float u = _pp4.Unit;
            var rt = tile.Rating = P4Text(parent, "", width == 34 ? 12 : 11, Color.white, true, true);
            rt.style.width = width * u;
            rt.style.height = (width == 34 ? 21 : 18) * u;
            Round(rt, 7 * u);
            if (!star) return;
            // Keep the star outside the rating label's text clip.
            tile.Star = P4Text(parent, "★", 9.5f, Color.white, true, true);
            tile.Star.style.position = Position.Absolute;
            tile.Star.style.top = -6f * u;
            tile.Star.style.right = -6f * u;
            tile.Star.style.width = tile.Star.style.height = 14f * u;
            tile.Star.style.backgroundColor = new StyleColor(P4Blue);
            Round(tile.Star, 7 * u);
            P4Show(tile.Star, false);
        }

        private void BuildPp4Row(Pp4View v, int index)
        {
            float u = v.Unit;
            var r = v.Rows[index] = new Pp4Row();
            r.GroupBand = P4Box(v.Starters, v.GroupH, true, 12f * u);
            r.GroupBand.style.backgroundColor = new StyleColor(new Color(.11f, .11f, .118f, 1f));
            r.Group = P4Text(r.GroupBand, "", 9.5f, P4Grey, true);
            P4Grow(r.Group);
            if (index == 0)
            {
                string hdr = _ppColCond ? "체력" : "";
                if (_ppColRt) hdr += (hdr.Length > 0 ? " · " : "") + "흐름 · 평점";
                P4Text(r.GroupBand, hdr, 9.5f, P4Grey, true);
            }
            var row = r.Root = P4Box(v.Starters, v.RowH, true, 10f * u);
            row.style.borderTopColor = new StyleColor(PpMvpRuleCol);
            row.style.borderTopWidth = u;
            r.Tile = new Pp4Tile { Root = row };
            P4Click(row, () => { if (r.Key != null) v.Expanded = PpFour.Toggle(v.Expanded, r.Key); });

            for (int c = 0; c < _ppColCount; c++)
            {
                switch (_ppColLayout[c])
                {
                    case PpColKind.Pos:
                        if (!v.FusePos)
                        {
                            r.Pos = P4Text(row, "", 10.5f, P4Grey, true);
                            r.Pos.style.width = 32 * u;
                        }
                        break;
                    case PpColKind.Name:
                        P4Face(r.Tile, row, (v.Small ? 24f : 28f) * u);
                        var text = P4Box(row);
                        P4Grow(text);
                        var nameLine = P4Box(text, 0, true);
                        r.Name = r.Tile.Name = P4Text(nameLine, "", 12.5f, PpTextCol, true);
                        r.Name.style.minWidth = 0f;
                        r.Name.style.flexShrink = 1f;
                        r.Card = P4Box(nameLine, 11 * u);
                        r.Card.style.width = 8 * u;
                        r.Card.style.marginLeft = 4 * u;
                        Round(r.Card, u);
                        r.Injury = MakePpPlusChip(11 * u);
                        r.Injury.style.marginLeft = 4 * u;
                        nameLine.Add(r.Injury);
                        r.Meta = P4Text(text, "", 10f, P4Grey);
                        break;
                    case PpColKind.Ga:
                        if (_ppColGoal) r.Goal = P4Badge(row, new Color(.09f, .24f, .14f, 1f), PpSubInFg);
                        if (_ppColAst) r.Assist = P4Badge(row, new Color(.11f, .17f, .27f, 1f), new Color(.54f, .71f, 1f, 1f));
                        break;
                    case PpColKind.Body:
                        r.Body = P4Text(row, "", 10f, PpRedRing, true);
                        r.Body.style.maxWidth = 31f * u;
                        break;
                    case PpColKind.Cond:
                        r.Ring = MakePpRingElement((v.Small ? 25f : 23f) * u);
                        r.Ring.style.marginLeft = r.Ring.style.marginRight = 4 * u;
                        r.Ring.style.justifyContent = Justify.Center;
                        r.Cond = P4Text(r.Ring, "", 9f, PpFitNumCol, true, true);
                        row.Add(r.Ring);
                        break;
                    case PpColKind.Rt:
                        r.Spark = P4Box(row, 16 * u);
                        r.Spark.style.width = 34 * u;
                        r.Spark.style.marginLeft = 3 * u;
                        var slot = P4Box(row, 21 * u);
                        slot.style.marginLeft = 6 * u;
                        slot.style.marginRight = 3 * u;
                        P4Chip(r.Tile, slot, 34, true);
                        r.Rating = r.Tile.Rating;
                        break;
                }
            }
        }

        private Label P4Badge(VisualElement row, Color bg, Color fg)
        {
            var label = P4Text(row, "", 10f, fg, true);
            label.style.backgroundColor = new StyleColor(bg);
            label.style.marginRight = 3f * _pp4.Unit;
            Pad(label, 4f * _pp4.Unit, _pp4.Unit);
            Round(label, 7 * _pp4.Unit);
            return label;
        }

        // Keep out of the reserved match HUD bands even while the user drags or resizes.
        private static float Pp4Top() => Mathf.Max(PpPx(110f), 106f / PpPanelScale());
        private static float Pp4Bottom() => Mathf.Max(PpPx(170f), 126f / PpPanelScale());

        private void RefreshPp4(DateTime now, LiveMatch.Detail det, int total, bool viewHome, bool viewOurs,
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
            SetPpText(v.Min, ref v.MinCache, FormatMinute(minuteText));
            string score = int.TryParse(hs, out _) && int.TryParse(awayScore, out _)
                ? (viewHome ? hs + " – " + awayScore : awayScore + " – " + hs) : "";
            SetPpText(v.Score, ref v.ScoreCache, score);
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
            int minute = FirstMinuteNumber(min);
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
            UpdatePp4Momentum(v.Momentum, det, viewHome, minute, now);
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
            P4Show(v.Pod, best >= 0);
            int subs = BindPp4Bench(v, det, total, viewHome);
            UpdatePpSubsRemainingLabels(viewOurs, total);
            float extent;
            if (v.Tab < 2) extent = BindPp4Rows(v, total, best, now);
            else if (v.Tab == 2) { BindPp4Pitch(v, total, best); extent = 386f * v.Unit; }
            else extent = 30f * v.Unit * subs;
            v.ScrollH = extent;
            FitPp4List(_mvPp.Pp4Scale);
        }

        private void FitPp4List(float zoom)
        {
            var v = _pp4;
            if (v?.List == null || v.FixedH <= 0) return;
            float room = Screen.height / PpPanelScale() - Pp4Top() - Pp4Bottom();
            float h = Mathf.Min(v.ScrollH, Mathf.Max(0f, room / zoom - v.FixedH - 2f));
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

        private Color BindPp4Tile(Pp4Tile tile, LiveMatch.PlayerSnap p, bool best, bool compact)
        {
            string name = (p.Name ?? "").Trim();
            _ppMvpFaceTexMap.TryGetValue(name, out var tex);
            if (tile.Player != name || !ReferenceEquals(tex, tile.Texture))
            {
                tile.Player = name; tile.Texture = tex;
                SetPpText(tile.Name, ref tile.NameCache, compact ? PpShortOutInName(name) : PpName(name));
                if (tex != null) SetPicture(tile.Face, tex);
                else
                {
                    tile.Face.style.backgroundImage = new StyleBackground(StyleKeyword.None);
                    tile.Initial.text = p.No > 0 ? ScoreText(p.No) : name.Length > 0 ? NoEmoji(name.Substring(0, 1)) : "";
                    if (name.Length > 0 && _ppRowFaceTried.Add(name)) _ppRowFaceWant.Enqueue(name);
                }
                P4Show(tile.Initial, tex == null);
            }
            if (tile.Rating == null) return P4Grey;
            ResolvePpRatingChipColours(p.Rating, out Color bg, out Color fg);
            if (best) { bg = P4Blue; fg = Color.white; }
            uint b = PackPpColor32(bg), f = PackPpColor32(fg);
            if (tile.Bg != b) { tile.Bg = b; tile.Rating.style.backgroundColor = new StyleColor(bg); }
            if (tile.Fg != f) { tile.Fg = f; tile.Rating.style.color = new StyleColor(fg); }
            SetPpText(tile.Rating, ref tile.RatingCache, p.Rating > 0 ? p.Rating.ToString("0.0", CultureInfo.InvariantCulture) : "–");
            P4Show(tile.Star, best);
            return bg;
        }

        private float BindPp4Rows(Pp4View v, int total, int best, DateTime now)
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
                var bg = BindPp4Tile(r.Tile, p, index == best, false);
                if (r.Spark != null) UpdatePp4Spark(i, r.Spark, p, bg, now);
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
                        SetPpText(v.Stat[cell], ref v.StatsCache[cell], stat);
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
                    r.Root.style.backgroundColor = new StyleColor(expand ? P4Raised : Color.clear);
                }
                if (r.Ring != null)
                {
                    ApplyPpFitnessRing(r.Ring, ref r.RingKey, p.Cond);
                    SetPpText(r.Cond, ref r.CondCache, p.Cond > 0 ? ScoreText(Math.Min(100, p.Cond)) : "–");
                }
                string pos = v.Position[index];
                int on = p.On > 0 ? p.On : index >= 11 ? p.Mt : 0;
                var stamp = new Pp4Line(p.Name, p.No, pos, on, p.Off, p.SubbedOff, p.Goals, p.Assists,
                    p.Yellow, p.Red, p.Injured, p.Body, p.Shots, p.Xg, p.Passes, p.PassesOk, p.Aerial, p.AerialOk);
                if (r.Stamp == stamp) continue;
                r.Stamp = stamp;
                if (r.Pos != null) SetPpText(r.Pos, ref r.PosCache, pos);
                string meta = v.FusePos ? pos : "";
                string fact = p.Red ? "퇴장" : p.SubbedOff ? (p.Off > 0 ? "↓ " + p.Off + "′" : "교체 아웃") :
                    on > 0 ? "↑ " + on + "′ 교체 투입" :
                    p.Shots > 0 ? "슛 " + p.Shots + (p.Xg >= 0 ? " · xG " + p.Xg.ToString("0.00", CultureInfo.InvariantCulture) : "") :
                    p.Passes > 0 && p.PassesOk >= 0 && p.PassesOk <= p.Passes ? "패스 " + Math.Round(p.PassesOk * 100.0 / p.Passes) + "%" :
                    p.Aerial > 0 && p.AerialOk >= 0 ? "공중볼 " + p.AerialOk + "/" + p.Aerial : "";
                if (fact.Length > 0) meta += (meta.Length > 0 ? " · " : "") + fact;
                SetPpText(r.Meta, ref r.MetaCache, meta);
                P4Show(r.Meta, meta.Length > 0);
                bool card = _ppColCard && (p.Yellow || p.Red);
                P4Show(r.Card, card);
                if (card) r.Card.style.backgroundColor = new StyleColor(p.Red ? PpCardRed : PpCardYellow);
                P4Show(r.Injury, _ppColInj && p.Injured);
                if (r.Goal != null)
                {
                    P4Show(r.Goal, p.Goals > 0);
                    if (p.Goals > 0) SetPpText(r.Goal, ref r.GoalCache, "골 " + p.Goals);
                }
                if (r.Assist != null)
                {
                    P4Show(r.Assist, p.Assists > 0);
                    if (p.Assists > 0) SetPpText(r.Assist, ref r.AssistCache, "A " + p.Assists);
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
                tile.Root.style.top = (3 + lane * 64) * v.Unit;
                BindPp4Tile(tile, p, i == best, true);
            }
            P4Show(v.PitchNotice, t == 0);
            for (int i = t; i < v.Pitch.Length; i++) P4Show(v.Pitch[i].Root, false);
        }
    }
}
