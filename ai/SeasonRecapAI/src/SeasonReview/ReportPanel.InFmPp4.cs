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
        // R6 uses one prebuilt UI Toolkit tree. Sizes here are logical pixels, converted
        // once to panel units, with the saved user transform applied by the mover.
        private Pp4View _pp4;
        private bool _ppBuiltFour;
        private static float Pp4Unit() => Mathf.Max(PpPx(1f), 1f / PpPanelScale());
        private static float Pp4Top() => Mathf.Max(PpPx(110f), 106f / PpPanelScale());
        private static float Pp4Bottom() => Mathf.Max(PpPx(170f), 126f / PpPanelScale());
        private static float Pp4Room() => Mathf.Min(Screen.height * .55f / PpPanelScale(),
            Screen.height / PpPanelScale() - Pp4Top() - Pp4Bottom());

        private static Color P4Rgb(int rgb) => new((rgb >> 16) / 255f, ((rgb >> 8) & 255) / 255f, (rgb & 255) / 255f);
        private static readonly Color P4Paper = P4Rgb(0x13151a), P4Ink = P4Rgb(0xf1f4fa), P4Grey = P4Rgb(0xa8b4c8),
            P4Muted = P4Rgb(0xbdc6d7), P4Edge = P4Rgb(0x383e4a), P4Amber = P4Rgb(0xf2b134),
            P4Hover = P4Rgb(0x252b36), P4Selected = P4Rgb(0x6399ff), P4Green = P4Rgb(0x7bedad),
            P4GreenBg = P4Rgb(0x183d30), P4Yellow = P4Rgb(0xffde77), P4YellowBg = P4Rgb(0x443611),
            P4Assist = P4Rgb(0xa2cdff), P4AssistBg = P4Rgb(0x1c3353);
        private static readonly (Color Fill, Color Ink)[] P4Tiers =
        {
            (P4Rgb(0x2563eb), Color.white), (P4Rgb(0x16a34a), P4Rgb(0x071b0e)),
            (P4Rgb(0xd97706), P4Rgb(0x201103)), (P4Rgb(0xdc2626), Color.white), (P4Edge, P4Ink)
        };

        private InFmLook _ppLook;
        private bool P4Stock => _ppLook.Id == "muk";

        // Keep references owned by the existing board. Theme changes don't drop portraits,
        // rebuild the ring atlas, reset scrolling or expose a held match update.
        private enum P4Tone : byte { Text, Dim, Accent, Muted, Alert, Cell, Head, Surface, Rule, Crest, Control, Divider, Left, Top }
        private Color P4Colour(P4Tone role) => role switch
        {
            P4Tone.Text => _ppLook.Text,
            P4Tone.Dim => _ppLook.Dim,
            P4Tone.Accent => _ppLook.Accent,
            P4Tone.Muted => _ppLook.Muted,
            P4Tone.Alert => _ppLook.CancelEdge,
            P4Tone.Cell => _ppLook.Cell,
            P4Tone.Head => _ppLook.Head,
            P4Tone.Surface => _ppLook.Bg,
            _ => _ppLook.Divider
        };

        private void P4Paint(VisualElement box, Color stock, P4Tone role, bool register = true)
        {
            if (register) _pp4.Colours.Add((box, stock, role));
            var value = new StyleColor(P4Stock ? stock : P4Colour(role));
            switch (role)
            {
                case P4Tone.Surface: case P4Tone.Cell: case P4Tone.Head: box.style.backgroundColor = value; break;
                case P4Tone.Rule: case P4Tone.Crest:
                    P4Border(box, P4Stock && role == P4Tone.Crest ? 2 * _pp4.Unit : _pp4.Unit, P4Stock ? stock : _ppLook.Border);
                    break;
                case P4Tone.Control:
                    box.style.backgroundColor = new StyleColor(P4Stock ? stock : new Color(.08f, .08f, .08f, 1f));
                    P4Border(box, 1f, new Color(.95f, .70f, .20f, P4Stock ? .65f : 1f));
                    break;
                case P4Tone.Divider: box.style.borderBottomColor = value; break;
                case P4Tone.Left: box.style.borderLeftColor = value; break;
                case P4Tone.Top: box.style.borderTopColor = value; break;
                default: box.style.color = value; break;
            }
        }

        private Label P4Text(VisualElement parent, string text, float px, Color stock, P4Tone role, bool bold = false, bool centre = false)
        {
            var label = P4Text(parent, text, px, P4Stock ? stock : P4Colour(role), bold, centre);
            _pp4.Colours.Add((label, stock, role));
            return label;
        }

        private static Color P4Contrast(Color bg) => RelLum(bg) >= .179f ? Color.black : Color.white;

        private void RefreshPpLook()
        {
            if (_ppObject == null) return;
            // The optional old -fotmob4 layout has separate baked controls.
            if (!_ppBuiltFour) { HideInFmPp("pp look"); return; }
            var v = _pp4;
            if (v == null) return; // build has not sampled the preset yet
            if (!v.Ready) { v.PendingLook = true; return; }
            _ppLook = PieceLook("pp");
            foreach (var (box, stock, role) in v.Colours) P4Paint(box, stock, role, false);
            float oldHeader = v.HeaderH;
            P4Frame(v);
            v.FixedH += v.HeaderH - oldHeader;
            if (v.ScrollH > 0) FitPp4List(_mvPp.Pp4Scale);
            ApplyPp4Band(_ppAppliedBandPal);
            foreach (var r in v.Rows)
            {
                P4RowSkin(r);
                P4RowColour(r);
                P4Rate(r.Tile);
            }
            foreach (var tile in v.Top) P4Rate(tile);
            foreach (var tile in v.Swaps) P4Rate(tile);
            foreach (var tile in v.Pitch)
            {
                P4Rate(tile);
                P4Event(tile.Event, tile.EventCache == "A");
                if (tile.EventCache == "") tile.Event.style.backgroundColor = new StyleColor(PpCardYellow);
            }
            for (int i = 0; i < v.KeyPatch.Length; i++)
                v.KeyPatch[i].style.backgroundColor = new StyleColor(P4Tier(i).Fill);
            _ppNextData = DateTime.MinValue;
        }

        private void P4Frame(Pp4View v)
        {
            bool cast = _ppLook.Id == "bcast";
            var board = _ppBoard;
            float u = v.Unit;
            if (P4Stock)
            {
                board.style.backgroundColor = new StyleColor(CfgBg(P4Paper, "pp"));
                P4Border(board, u, P4Edge);
                Round(board, 10f * u);
                v.HeaderH = 38f * u + 2f * u;
                return;
            }
            board.style.backgroundColor = new StyleColor(_ppLook.Bg);
            P4Border(board, u, _ppLook.Border);
            board.style.borderLeftWidth = 4f * u;
            board.style.borderTopWidth = (cast ? 3f : 1f) * u;
            board.style.borderTopColor = new StyleColor(cast ? _ppLook.Accent : _ppLook.Border);
            Round(board, _ppLook.Radius * u);
            v.HeaderH = (38 + (cast ? 4 : 2)) * u;
        }

        private void P4Tabs(Pp4View v)
        {
            bool club = _ppLook.Id == "folio";
            for (int t = 0; t < v.Tabs.Length; t++)
            {
                var label = v.Tabs[t];
                if (P4Stock)
                {
                    label.style.backgroundColor = new StyleColor(t == v.Tab ? P4Rgb(0xf0f3fa) : Color.clear);
                    label.style.color = new StyleColor(t == v.Tab ? P4Rgb(0x191e28) : P4Rgb(0xc0cadb));
                    Round(label, 5 * v.Unit);
                    continue;
                }
                var selected = club ? _ppAppliedBandPal.Left : _ppLook.Accent;
                label.style.backgroundColor = new StyleColor(t == v.Tab ? selected : _ppLook.Bg);
                label.style.color = new StyleColor(t == v.Tab ? P4Contrast(selected) : _ppLook.Dim);
                Round(label, Mathf.Min(10, _ppLook.Radius) * v.Unit);
            }
        }

        private (Color Fill, Color Ink) P4Tier(int tier) => P4Stock ? P4Tiers[tier < 0 ? 4 : tier] : tier switch
        {
            0 => (_ppLook.Accent, P4Contrast(_ppLook.Accent)),
            1 => (P4Rgb(0x126141), Color.white),
            2 => (_ppLook.Cell, _ppLook.Text),
            3 => (P4Rgb(0xa62a3a), Color.white),
            _ => (_ppLook.Cell, _ppLook.Dim)
        };

        private void P4Rate(Pp4Tile tile, bool restyle = true)
        {
            if (tile.Rating == null) return;
            var (fill, ink) = P4Tier(tile.Tier);
            tile.Rating.style.backgroundColor = new StyleColor(fill);
            tile.Rating.style.color = new StyleColor(ink);
            if (restyle) Round(tile.Rating, (P4Stock ? 4 : Mathf.Min(10, _ppLook.Radius)) * _pp4.Unit);
        }

        private void P4Event(Label badge, bool assist)
        {
            if (badge == null) return;
            if (P4Stock)
            {
                badge.style.backgroundColor = new StyleColor(assist ? P4AssistBg : P4GreenBg);
                badge.style.color = new StyleColor(assist ? P4Assist : P4Green);
                Round(badge, 3 * _pp4.Unit);
                return;
            }
            var fill = assist ? _ppLook.Assist : _ppLook.Accent;
            badge.style.backgroundColor = new StyleColor(fill);
            badge.style.color = new StyleColor(P4Contrast(fill));
            Round(badge, Mathf.Min(8, _ppLook.Radius) * _pp4.Unit);
        }

        // Change both labels in place, including during a count-up. Keep the
        // previous-player snapshot, strip position and animation clock intact.
        private void P4CounterSkin(Pp4Counter c, bool assist)
        {
            if (c == null) return;
            c.Fill = P4Stock ? (assist ? P4Rgb(0x68b8ff) : P4Amber) : (assist ? _ppLook.Assist : _ppLook.Accent);
            c.Old.style.color = new StyleColor(P4Stock ? P4Rgb(0x171102) : P4Contrast(c.Fill));
            Round(c.Box, (P4Stock ? 3 : Mathf.Min(8, _ppLook.Radius)) * _pp4.Unit);
            P4CounterInk(c, c.Value);
        }

        private void P4CounterInk(Pp4Counter c, int next)
        {
            c.Box.style.backgroundColor = new StyleColor(next <= 0 ? Color.clear : c.Fill);
            c.Current.style.color = new StyleColor(P4Stock ? P4Rgb(next <= 0 ? 0x465368 : 0x171102)
                : next <= 0 ? _ppLook.Muted : P4Contrast(c.Fill));
        }

        private void P4RowSkin(Pp4Row r)
        {
            if (r.No != null)
            {
                r.Portrait.style.flexDirection = _ppLook.Id == "folio" ? FlexDirection.RowReverse : FlexDirection.Row;
                Round(r.No, (P4Stock ? 4 : Mathf.Min(10, _ppLook.Radius)) * _pp4.Unit);
            }
            P4CounterSkin(r.Goal, false);
            P4CounterSkin(r.Assist, true);
        }

        private void P4NumberSkin(Pp4Tile tile, bool compact)
        {
            if (tile.No == null || !tile.Keeper.HasValue) return;
            bool keeper = tile.Keeper.Value;
            if (compact)
            {
                tile.No.style.backgroundColor = new StyleColor(keeper ? P4Rgb(0x105447) : _ppAppliedBandPal.Left);
                tile.No.style.color = new StyleColor(keeper ? Color.white : _ppAppliedBandPal.Kicker);
                P4Border(tile.No, 2 * _pp4.Unit, keeper ? P4Rgb(0x46dec3) : P4Stock ? P4Amber : _ppLook.Accent);
            }
            else if (P4Stock)
            {
                var kit = Color.Lerp(P4Paper, _ppAppliedBandPal.Left, .36f);
                tile.No.style.backgroundColor = new StyleColor(keeper ? P4Rgb(0x153e36) : kit);
                tile.No.style.color = new StyleColor(keeper ? P4Rgb(0xbfffee) : P4Rgb(0xffe7ae));
                tile.No.style.borderLeftColor = new StyleColor(keeper ? P4Rgb(0x44dfba) : P4Amber);
            }
            else
            {
                tile.No.style.backgroundColor = new StyleColor(_ppLook.Cell);
                tile.No.style.color = new StyleColor(_ppLook.Text);
                tile.No.style.borderLeftColor = new StyleColor(_ppLook.Assist);
            }
        }

        private sealed class Pp4Tile
        {
            public VisualElement Root, Meter;
            public Label Name, No, Rating, Event;
            public string Key, Player, NameCache, NoCache, RatingCache, EventCache;
            public int Shirt = -1, Fitness = -1, Tier = -1;
            public bool? Keeper;
            public bool PosChip;   // pp-pos-face-v1: row chip shows the position, not the shirt number
            public float LastRating = -1;
        }

        // Two labels per enabled counter, built once with the row. The lower one
        // is the resting value. A rise reveals the previous value, then slides up.
        private sealed class Pp4Counter
        {
            public VisualElement Box;
            public IStyle Motion;   // cache the IL2CPP style wrapper, including during active ticks
            public Label Old, Current;
            public string OldCache, CurrentCache;
            public Color Fill;
            public int Value = -1;
            public long Start;
        }

        private sealed class Pp4Row
        {
            public VisualElement Root, GroupBand, Injury, Meter, Face, Ring, Portrait;   // pp-pos-face-v1 / pp-ring-v1
            public string FaceName, ChipCache;
            public byte RingKey = 255;
            public Label Group, Code, Name, No, Sub, Pos, Summary, Body, Card, Cond, Rating;
            public Pp4Counter Goal, Assist;
            public Pp4Tile Tile;
            public string Key => Tile.Key;
            public string GroupCache, CodeCache, SubCache, PosCache, SummaryCache, CardCache, BodyCache, CondCache;
            public bool? Expanded;
            public bool Hot, Best, Even, Scored, Made;
            public bool? Dim;
        }

        private struct Pp4Events
        {
            public string Yellow, Red;
            public int Goals;
        }

        private sealed class Pp4View
        {
            public bool Ready, PendingLook;
            public readonly List<(VisualElement Box, Color Stock, P4Tone Tone)> Colours = new(320);
            public readonly VisualElement[] KeyPatch = new VisualElement[4];
            public int Tab, LastTab = -1;
            public bool HasPod, HasOff, HasTicker, ByRating, ShowOff, Reveal, RepeatScroll;
            public float ScrollTarget;
            public string Mean, Expanded, HomeCache, AwayCache, ScoreCache, HGoalsCache, AGoalsCache, TickCache, TagCache, MinCache;
            public Label Home, Away, Score, HGoals, AGoals, Tick, Tag, Min, Side, Columns, PitchNotice, More, Off, SubTime;
            public string SideCache, ColumnsCache, SideCaptionCache, SubsCache, MoreCache, StartersCache, SubTimeCache;
            public readonly Label[] Tabs = new Label[3], Crests = new Label[2], Stat = new Label[4], StatTitle = new Label[4];
            public readonly VisualElement[] Logos = new VisualElement[2], Cells = new VisualElement[4];
            public readonly Texture2D[] CrestTex = new Texture2D[2];
            public readonly string[] Letters = new string[2], StatsCache = new string[4], TitleCache = new string[4];
            public readonly Pp4Row[] Rows = new Pp4Row[24];
            public VisualElement Headings;
            public Label RatingHeading;
            // Snapshot by player, not by rank. A goal can move its scorer to another row.
            public readonly (string Name, int Shirt, int Goals, int Assists)[] Previous = new (string, int, int, int)[24];
            public int PreviousCount;
            public bool Rolling;
            public readonly Pp4Tile[] Top = new Pp4Tile[3], Pitch = new Pp4Tile[11], Swaps = new Pp4Tile[2];
            public readonly int[] Order = new int[24], Group = new int[24], TopOrder = new int[3];
            public readonly int[] Lane = new int[24], Lanes = new int[6], LaneRow = new int[6];
            public readonly string[] Position = new string[24];
            public readonly LiveMatch.Man[] Men = new LiveMatch.Man[24];
            public readonly Pp4Events[] Marks = new Pp4Events[24];
            public readonly Label[] Bench = new Label[3], BenchSummary = new Label[3];
            public readonly string[] BenchNames = new string[3], BenchCounts = new string[3];
            public VisualElement Detail, Field, Starters, Pod, BenchBody, Ticker, Scorers, SwapStrip, Key;
            public ScrollView List;
            public float Unit, Floor, RowH, GroupH, FixedH, HeaderH, Width, DetailH, DetailTop, ScrollH, FieldH, ListHeight = -1;
            public string EventHs, EventAs, LeftGoals, RightGoals;
            public LiveMatch.Detail EventsFor;
            public int EventHash;

            public void ResetMatch()
            {
                Tab = 0; LastTab = -1;
                ShowOff = Reveal = RepeatScroll = false;
                Expanded = EventHs = EventAs = null;
                EventsFor = null;
                PreviousCount = 0;
                Rolling = false;
                Array.Clear(Men);
                Array.Clear(Marks);
            }
        }

        private static void P4Border(VisualElement e, float width, Color colour)
        {
            e.style.borderTopWidth = e.style.borderBottomWidth = e.style.borderLeftWidth = e.style.borderRightWidth = width;
            e.style.borderTopColor = e.style.borderBottomColor = e.style.borderLeftColor = e.style.borderRightColor = new StyleColor(colour);
        }

        private static void P4Divider(VisualElement e, float width, Color colour)
        {
            e.style.borderBottomWidth = width;
            e.style.borderBottomColor = new StyleColor(colour);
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

        private static void P4Select(Pp4View v, Pp4Tile tile)
        {
            if (tile.Key == null) return;
            v.Expanded = v.Tab == 0 ? PpFour.Toggle(v.Expanded, tile.Key) : tile.Key;
            v.Tab = 0;
            v.Reveal = v.Expanded != null;
        }

        private IEnumerable<(string Piece, string Op)> BuildPp4Steps(VisualElement root)
        {
            foreach (var step in BakePpUiTextureSteps()) yield return step;   // pp-ring-v1: baked fitness rings (sliced, once)
            var v = _pp4 = new Pp4View();
            _ppLook = PieceLook("pp");
            float u = v.Unit = Pp4Unit();
            v.Floor = 11.5f * u;
            v.RowH = 30f * u;
            v.GroupH = 16f * u;
            v.FieldH = 366f * u;
            v.DetailH = 42f * u;
            v.ByRating = InFmCfg.HasJson && InFmCfg.GetStr("pp", "sort", "pos") == "rat";

            var board = _ppBoard = P4Box(root);
            board.style.display = DisplayStyle.None;
            board.style.position = Position.Absolute;
            board.style.left = 18f * u;
            board.style.top = Pp4Top();
            v.Width = Mathf.Min(Screen.width / PpPanelScale() * .5f, Mathf.Max(310f * u, PpWidthNow * InFmCfg.ScaleFactor("pp")));
            board.style.width = v.Width;
            P4Frame(v);
            board.style.overflow = _hidden;
            yield return ("pp", "BuildBoard");

            float headerH = 38f * u;   // pp-ours-only-v1: one line (no score, no scorers row)
            var head = P4Box(board);
            var band = _ppHeaderBand = P4Box(head, headerH, false, 10f * u);
            band.style.paddingTop = 6 * u;
            P4Divider(band, u, P4Stock ? new Color(0, 0, 0, .20f) : _ppLook.Divider);
            var line = P4Box(band, 25f * u, true);
            void Crest(int i)
            {
                var cell = P4Box(line, 22 * u);
                cell.style.width = 21 * u;
                cell.style.justifyContent = Justify.Center;
                P4Paint(cell, i == 0 ? P4Rgb(0x8a1f30) : P4Rgb(0x2453b8), P4Tone.Cell);
                P4Paint(cell, i == 0 ? P4Amber : P4Rgb(0xc8d9ff), P4Tone.Crest);
                Round(cell, 6 * u);
                v.Crests[i] = P4Text(cell, "", 11.5f, Color.white, P4Tone.Text, true, true);
                v.Logos[i] = P4Box(cell, 18 * u);
                P4Show(v.Logos[i], false);
            }
            Crest(0);
            v.Home = P4Text(line, "", 13, Color.white, true);
            v.Home.style.flexShrink = 1;
            v.Home.style.marginLeft = 7 * u;
            v.Score = P4Text(line, "", 18, Color.white, true, true);
            v.Score.enableRichText = true;
            v.Score.style.marginLeft = v.Score.style.marginRight = 8 * u;
            v.Away = P4Text(line, "", 13, Color.white, true);
            v.Away.style.marginRight = 7 * u;
            v.Away.style.flexShrink = 1;
            Crest(1);
            P4Grow(P4Box(line));
            // Keep the hover controls off the clock, tabs and player names.
            var live = P4Box(line, 21 * u, true, 6 * u);
            live.style.minWidth = 44 * u;
            live.style.marginLeft = 48 * u;
            live.style.justifyContent = Justify.Center;
            Round(live, 5 * u);
            P4Paint(live, P4Rgb(0x275640), P4Tone.Rule);
            P4Paint(live, P4Rgb(0x113328), P4Tone.Cell);
            var dot = P4Box(live, 6 * u);
            dot.style.width = 6 * u;
            dot.style.marginRight = 5 * u;
            dot.style.backgroundColor = new StyleColor(P4Rgb(0x43e38e));
            Round(dot, 3 * u);
            v.Min = P4Text(live, "", 12, P4Rgb(0x62f8a5), P4Tone.Accent, true);
            v.Min.enableRichText = true;
            v.Scorers = P4Box(band, 18f * u, true);
            v.HGoals = P4Text(v.Scorers, "", 11.5f, Color.white, true);
            v.AGoals = P4Text(v.Scorers, "", 11.5f, Color.white, true);
            v.AGoals.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight);
            P4Grow(v.HGoals); P4Grow(v.AGoals);
            // pp-ours-only-v1 (jacob 12-15 '스코어는 필요없고 · 그냥 버밍엄만'): header = our crest + club + clock only
            P4Show(v.Score, false); P4Show(v.Away, false); P4Show(v.Scorers, false);
            if (v.Crests[1]?.parent != null) P4Show(v.Crests[1].parent, false);
            yield return ("pp", "BuildHeader");

            v.Pod = P4Box(head, 34 * u, true, 6 * u);
            P4Paint(v.Pod, P4Rgb(0x1c1f27), P4Tone.Cell);
            v.Pod.style.borderBottomWidth = u; P4Paint(v.Pod, P4Rgb(0x303541), P4Tone.Divider);
            for (int i = 0; i < 3; i++)
            {
                var tile = v.Top[i] = new Pp4Tile();
                tile.Root = P4Box(v.Pod, 20 * u, true, 6 * u);
                P4Grow(tile.Root);
                if (i > 0)
                {
                    tile.Root.style.borderLeftWidth = u;
                    P4Paint(tile.Root, P4Rgb(0x3c424e), P4Tone.Left);
                }
                var rank = P4Text(tile.Root, ScoreText(i + 1), 11.5f, i == 0 ? P4Rgb(0xffd268) : P4Grey, i == 0 ? P4Tone.Accent : P4Tone.Dim, true);
                rank.style.width = 10 * u;
                tile.Name = P4Text(tile.Root, "", 11.5f, P4Ink, P4Tone.Text, true, true);
                P4Grow(tile.Name);
                P4Chip(tile, tile.Root, true);
                P4Click(tile.Root, () => P4Select(v, tile));
                yield return ("pp", "BuildMvp");
            }

            var tabs = P4Box(head, 34 * u, true, 10 * u);
            string[] names = { "선발", "포메이션", "후보" };
            for (int i = 0; i < 3; i++)
            {
                int tab = i;
                var label = v.Tabs[i] = P4Text(tabs, names[i], 11.5f, P4Ink, true, true);
                label.style.height = 23 * u;
                Round(label, 5 * u);
                Pad(label, (v.Width < 337 * u ? 2 : 5) * u, 0);
                label.style.marginRight = 3 * u;
                P4Click(label, () =>
                {
                    v.Tab = tab == 2 && v.Tab == 2 ? 0 : tab;
                    v.Expanded = null; v.ShowOff = v.Reveal = false;
                    v.List.scrollOffset = Vector2.zero;
                });
            }
            P4Grow(P4Box(tabs));
            v.Side = P4Text(tabs, "", 11.5f, P4Amber, P4Tone.Accent, true, true);
            Pad(v.Side, 5 * u, 0);
            P4Click(v.Side, () => { _ppOppToggleAsk = true; v.Expanded = null; v.ShowOff = v.Reveal = false; });
            v.Columns = P4Text(tabs, "", 11.5f, P4Muted, P4Tone.Dim, true, true);
            v.Columns.style.flexShrink = 1;
            var headings = v.Headings = P4Box(tabs, 24 * u, true);
            void Heading(string title, float width, float gap, bool rating = false)
            {
                var label = P4Text(headings, title, 11.5f, P4Muted, P4Tone.Dim, true, true);
                label.style.width = width * u;
                label.style.marginLeft = gap * u;
                if (rating) v.RatingHeading = label;
            }
            for (int i = 0; i < _ppColCount; i++)
            {
                switch (_ppColLayout[i])
                {
                    case PpColKind.Ga:
                        if (_ppColGoal) Heading("골", 25, 4);
                        if (_ppColAst) Heading("도움", 25, 4);
                        break;
                    case PpColKind.Cond: Heading("체력", 26, 6); break;
                    case PpColKind.Rt:
                        Heading("평점", 38, 8, true);
                        if (i < _ppColCount - 1) v.RatingHeading.style.marginRight = 6 * u;
                        break;
                }
            }
            P4Click(headings, () =>
            {
                if (v.Tab != 0) return;
                v.ByRating = !v.ByRating;
                v.Expanded = null;
                v.List.scrollOffset = Vector2.zero;
            });
            yield return ("pp", "BuildColumns");

            var body = _ppBodyWrap = P4Box(board);
            int before = band.childCount;
            void Fold(bool folded)
            {
                P4Show(body, !folded); P4Show(tabs, !folded); P4Show(v.Pod, !folded && v.HasPod);
                _ppNextData = default;
            }
            _mvPp.AttachHeader(this, band, board, board, _ppLook, false, 18f, Pp4Top() * InFmTextK(), v.Width, Fold);
            if (band.childCount >= before + 2)
            {
                // Attach to the first line's live indicator. This keeps both controls
                // to its left even with a long stoppage-time value.
                var fold = band.ElementAt(before);
                var close = band.ElementAt(before + 1);
                live.Add(fold); live.Add(close);
                StylePpHeaderFloatBtn(fold, 19 * u, 13 * u, 0, 0);
                StylePpHeaderFloatBtn(close, 19 * u, 13 * u, 0, 0);
                fold.style.right = close.style.right = new StyleLength(StyleKeyword.Auto);
                fold.style.left = -45 * u;
                close.style.left = -23 * u;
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
            // When the vertical scrollbar appears (e.g. 720p), the row viewport
            // loses width. Keep the headings over the same fixed-width cells.
            var resize = DelegateSupport.ConvertDelegate<EventCallback<GeometryChangedEvent>>(new Action<GeometryChangedEvent>(e =>
            {
                float w = e.newRect.width;
                if (w > 0) headings.style.marginRight = Mathf.Max(0, v.Width - (P4Stock ? 2 : 5) * u - w);
            }));
            v.Starters.RegisterCallback(resize, TrickleDown.NoTrickleDown);
            _ppBenchCbs.Add(resize);
            for (int i = 0; i < v.Rows.Length; i++)
            {
                BuildPp4Row(v, i);
                yield return ("pp", "BuildRow");
            }
            // One permanent drawer fits inside the selected row's bottom margin.
            v.Detail = P4Box(v.Starters, v.DetailH, true);
            v.Detail.style.position = Position.Absolute;
            v.Detail.style.left = v.Detail.style.right = 0f;
            v.Detail.style.borderLeftWidth = 3 * u;
            v.Detail.style.borderLeftColor = new StyleColor(P4Stock ? P4Selected : _ppLook.ResolveClubEdge(_ppAppliedBandPal.Left));
            P4Paint(v.Detail, P4Rgb(0x182134), P4Tone.Cell);
            for (int i = 0; i < 4; i++)
            {
                var cell = v.Cells[i] = P4Cell(v.Detail, 30 * u, i);
                v.Stat[i] = P4Text(cell, "", 13, Color.white, P4Tone.Accent, true, true);
                v.Stat[i].enableRichText = true;
                v.StatTitle[i] = P4Text(cell, "", 11.5f, P4Rgb(0xadbed9), P4Tone.Dim, false, true);
            }
            P4Show(v.Detail, false);
            yield return ("pp", "BuildMore");

            BuildPp4Pitch(v, list.contentContainer);
            for (int i = 0; i < v.Pitch.Length; i++)
            {
                BuildPp4Node(v, i);
                yield return ("pp", "BuildPitch");
            }

            BuildPp4Bench(v, list.contentContainer);
            yield return ("bench", "BuildChip");

            v.Ticker = P4Box(body, 26 * u, true, 10 * u);
            P4Paint(v.Ticker, P4Rgb(0x1b1e26), P4Tone.Head);
            v.Ticker.style.borderTopWidth = u;
            P4Paint(v.Ticker, P4Rgb(0x303441), P4Tone.Top);
            v.Ticker.style.paddingRight = 28 * u;
            v.Tag = P4Badge(v.Ticker, P4GreenBg, P4Green);
            v.Tick = P4Text(v.Ticker, "", 11.5f, P4Ink, P4Tone.Text, true);
            P4Grow(v.Tick);
            // Header + borders, podium, tabs, ticker. Only the middle viewport scrolls.
            v.FixedH = v.HeaderH + (34 + 34 + 26) * u;
            if (_mvPp.Folded) P4Show(body, false);
            _ppVisible = false;
            _ppNextData = default;
            v.Ready = true;
            if (v.PendingLook) { v.PendingLook = false; RefreshPpLook(); }
            yield return ("bench", "BuildBody");
        }

        private void ApplyPp4Band(PpClubBandPalette pal)
        {
            var v = _pp4;
            if (v == null) return;
            var edge = P4Stock ? P4Selected : _ppLook.ResolveClubEdge(pal.Left);
            _ppBoard.style.borderLeftColor = new StyleColor(P4Stock ? P4Edge : edge);
            _ppHeaderBand.style.backgroundColor = new StyleColor(pal.Left);
            P4Divider(_ppHeaderBand, (_ppLook.Id == "orbit" ? 3f : 1f) * v.Unit,
                P4Stock ? new Color(0, 0, 0, .20f) : _ppLook.Id == "orbit" ? _ppLook.Assist : _ppLook.Divider);
            if (v.Detail != null) v.Detail.style.borderLeftColor = new StyleColor(edge);
            if (v.Ready) P4Tabs(v);
            foreach (var tile in v.Pitch) if (tile != null) P4NumberSkin(tile, true);
            foreach (var row in v.Rows)
            {
                if (row == null) continue;
                P4NumberSkin(row.Tile, false);
                if (row.Expanded == true) row.Root.style.borderLeftColor = new StyleColor(edge);
            }
            var headerInk = new StyleColor(pal.Kicker);
            v.Home.style.color = v.Away.style.color = v.Score.style.color = headerInk;
            v.HGoals.style.color = v.AGoals.style.color = headerInk;
        }

        private VisualElement P4Cell(VisualElement parent, float height, int index)
        {
            var cell = P4Box(parent, height);
            cell.style.justifyContent = Justify.Center;
            P4Grow(cell);
            if (index > 0)
            {
                cell.style.borderLeftWidth = _pp4.Unit;
                P4Paint(cell, P4Rgb(0x32405b), P4Tone.Left);
            }
            return cell;
        }

        private void P4Chip(Pp4Tile tile, VisualElement parent, bool compact)
        {
            float u = _pp4.Unit;
            var rt = tile.Rating = P4Text(parent, "", compact ? 11.5f : 13, Color.white, true, true);
            rt.enableRichText = true;
            rt.style.width = (compact ? 29 : 38) * u;
            rt.style.height = (compact ? 17 : 21) * u;
            Round(rt, (P4Stock ? 4 : Mathf.Min(10, _ppLook.Radius)) * u);
        }

        private Label P4Badge(VisualElement row, Color bg, Color fg)
        {
            var label = P4Text(row, "", 11.5f, fg, true, true);
            label.style.backgroundColor = new StyleColor(bg);
            label.style.marginRight = 4 * _pp4.Unit;
            label.style.height = 15 * _pp4.Unit;
            Pad(label, 4 * _pp4.Unit, 0);
            Round(label, 3 * _pp4.Unit);
            return label;
        }

        private VisualElement P4Meter(VisualElement parent, float w, float h)
        {
            float u = _pp4.Unit;
            var track = P4Box(parent, h * u);
            track.style.width = w * u;
            track.style.overflow = _hidden;
            P4Paint(track, P4Edge, P4Tone.Cell);
            Round(track, 2 * u);
            return P4Box(track, h * u);
        }

        // pp-pos-face-v1: shares the pp photo map + one-at-a-time decode queue (PumpPpRowFaces)
        private void P4RowFace(Pp4Row r, string rawName)
        {
            if (r.Face == null) return;
            string key = (rawName ?? "").Trim();
            if (r.FaceName == key) return;
            r.FaceName = key;
            if (key.Length > 0 && _ppMvpFaceTexMap.TryGetValue(key, out var t) && t != null) { SetPicture(r.Face, t); return; }
            try { r.Face.style.backgroundImage = new StyleBackground(StyleKeyword.None); } catch (Exception) { }
            if (key.Length > 0 && _ppRowFaceTried.Add(key)) _ppRowFaceWant.Enqueue(key);
        }

        private void P4RowColour(Pp4Row r)
        {
            r.Root.style.opacity = P4Stock && r.Dim == true ? .65f : 1f;
            if (P4Stock)
            {
                r.Root.style.backgroundColor = new StyleColor(r.Hot ? P4Hover : r.Expanded == true ? P4Rgb(0x1a2438)
                    : r.Best ? P4Rgb(0x201b1c) : Color.clear);
                r.Root.style.borderLeftColor = new StyleColor(r.Expanded == true ? P4Selected : r.Best ? P4Amber : Color.clear);
                if (r.Name != null) r.Name.style.color = new StyleColor(P4Ink);
                return;
            }
            var bg = r.Even && _ppLook.Id == "folio" ? _ppLook.Head : _ppLook.Bg;
            if (r.Hot || r.Expanded == true) bg = _ppLook.Cell;
            else if (r.Scored || r.Made || r.Best)
                bg = Color.Lerp(_ppLook.Bg, r.Made && !r.Scored ? _ppLook.Assist : _ppLook.Accent, _ppLook.Light ? .06f : .08f);
            r.Root.style.backgroundColor = new StyleColor(bg);
            r.Root.style.borderLeftColor = new StyleColor(r.Expanded == true ? _ppLook.ResolveClubEdge(_ppAppliedBandPal.Left) :
                r.Scored || r.Best ? _ppLook.Accent : r.Made ? _ppLook.Assist : bg);
            if (r.Name != null) r.Name.style.color = new StyleColor(r.Dim == true ? _ppLook.Dim : _ppLook.Text);
        }

        private Pp4Counter BuildPp4Counter(VisualElement row, Color fill)
        {
            float u = _pp4.Unit;
            var c = new Pp4Counter { Fill = fill };
            c.Box = P4Box(row, 22 * u);
            c.Box.style.width = 25 * u;
            c.Box.style.marginLeft = 4 * u;
            c.Box.style.overflow = _hidden;
            Round(c.Box, 3 * u);
            var strip = P4Box(c.Box, 44 * u);
            c.Motion = strip.style;
            c.Old = P4Text(strip, "", 12.5f, P4Rgb(0x171102), true, true);
            c.Current = P4Text(strip, "", 12.5f, P4Rgb(0x465368), true, true);
            c.Old.style.height = c.Current.style.height = 22 * u;
            c.Old.style.marginTop = c.Old.style.marginBottom = 0;
            c.Current.style.marginTop = c.Current.style.marginBottom = 0;
            Pad(c.Old, 0, 0);
            Pad(c.Current, 0, 0);
            MovePp4Counter(c, -22 * u);
            return c;
        }

        private static void MovePp4Counter(Pp4Counter c, float y) =>
            c.Motion.translate = new StyleTranslate(new Translate(0f, y, 0f));

        private void BindPp4Counts(Pp4View v, Pp4Row row, int slot, LiveMatch.PlayerSnap p)
        {
            if (row.Goal == null && row.Assist == null) return;
            int prior = slot;
            if (prior >= v.PreviousCount || v.Previous[prior].Shirt != p.No || v.Previous[prior].Name != p.Name)
            {
                prior = -1;
                for (int i = 0; i < v.PreviousCount; i++)
                    if (v.Previous[i].Shirt == p.No && v.Previous[i].Name == p.Name) { prior = i; break; }
            }
            BindPp4Counter(v, row.Goal, prior == slot, prior < 0 ? -1 : v.Previous[prior].Goals, Math.Max(0, p.Goals));
            BindPp4Counter(v, row.Assist, prior == slot, prior < 0 ? -1 : v.Previous[prior].Assists, Math.Max(0, p.Assists));
        }

        private void BindPp4Counter(Pp4View v, Pp4Counter c, bool sameSlot, int previous, int next)
        {
            if (c == null || (sameSlot && c.Value == next)) return;
            if (c.Value != next)
            {
                if (c.Value < 0 || (c.Value == 0) != (next == 0))
                    P4CounterInk(c, next);
                c.Value = next;
                SetPpText(c.Current, ref c.CurrentCache, next == 0 ? "·" : ScoreText(next));
            }
            if (previous >= 0 && next > previous)
            {
                SetPpText(c.Old, ref c.OldCache, previous == 0 ? "·" : ScoreText(previous));
                MovePp4Counter(c, 0f);
                c.Start = System.Diagnostics.Stopwatch.GetTimestamp();
                v.Rolling = true;
            }
            else if (c.Start != 0)
            {
                c.Start = 0;
                MovePp4Counter(c, -22 * v.Unit);
            }
        }

        private static bool StepPp4Counter(Pp4Counter c, long now, float height)
        {
            if (c == null || c.Start == 0) return false;
            float t = Mathf.Clamp((now - c.Start) / (.4f * System.Diagnostics.Stopwatch.Frequency), 0f, 1f);
            float eased = t * t * (3 - 2 * t);
            MovePp4Counter(c, -height * eased);
            if (t < 1) return true;
            c.Start = 0;
            return false;
        }

        private static void TickPp4Counters(Pp4View v, long now)
        {
            v.Rolling = false;
            for (int i = 0; i < v.PreviousCount; i++)
            {
                var r = v.Rows[i];
                v.Rolling |= StepPp4Counter(r.Goal, now, 22 * v.Unit);
                v.Rolling |= StepPp4Counter(r.Assist, now, 22 * v.Unit);
            }
        }

        // Measure the natural name and its flexible slot only on layout changes.
        // Scaling X leaves the text height intact and never shortens the string.
        private Label BuildPp4Name(VisualElement first, float u)
        {
            var slot = P4Box(first, 15 * u, true);
            slot.style.flexShrink = 1;
            slot.style.minWidth = 0;
            slot.style.marginRight = 3 * u;
            slot.style.overflow = _hidden;
            var label = P4Text(slot, "", 12.5f, P4Ink, true);
            label.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap);
            label.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Clip);
            label.style.transformOrigin = new StyleTransformOrigin(new TransformOrigin(0f, 0f, 0f));
            float last = 1f;
            var fit = DelegateSupport.ConvertDelegate<EventCallback<GeometryChangedEvent>>(new Action<GeometryChangedEvent>(_ =>
            {
                float w = slot.layout.width, natural = label.layout.width;
                if (!(w > 0 && natural > 0)) return;
                float scale = Mathf.Min(1f, w / natural);
                if (last == scale) return;
                last = scale;
                label.style.scale = new StyleScale(new Scale(new Vector3(scale, 1f, 1f)));
            }));
            slot.RegisterCallback(fit, TrickleDown.NoTrickleDown);
            label.RegisterCallback(fit, TrickleDown.NoTrickleDown);
            _ppBenchCbs.Add(fit);
            return label;
        }

        private void BuildPp4Row(Pp4View v, int index)
        {
            float u = v.Unit;
            var r = v.Rows[index] = new Pp4Row { Even = (index & 1) != 0 };
            r.GroupBand = P4Box(v.Starters, v.GroupH, true, 11 * u);
            P4Paint(r.GroupBand, P4Rgb(0x20242d), P4Tone.Cell);
            r.Group = P4Text(r.GroupBand, "", 11.5f, P4Grey, P4Tone.Muted, true);
            P4Grow(r.Group);
            r.Code = P4Text(r.GroupBand, "", 11.5f, P4Grey, P4Tone.Muted, true);
            var row = r.Root = P4Box(v.Starters, v.RowH, true, 10 * u);
            row.style.paddingLeft = 7 * u;
            row.style.borderLeftWidth = 3 * u;
            row.style.borderBottomWidth = u; P4Paint(row, P4Rgb(0x252933), P4Tone.Divider);
            var tile = r.Tile = new Pp4Tile { Root = row };
            P4Click(row, () => P4Select(v, tile));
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
                    // The position, card, injury and substitution stay with the name.
                    case PpColKind.Name:
                        var portrait = r.Portrait = P4Box(row, 24 * u, true);
                        r.No = tile.No = P4Text(portrait, "", 12, P4Ink, true, true);
                        r.No.enableRichText = true;
                        r.No.style.width = 31 * u;   // pp-pos-face-v1 (jacob 12-15 '숫자말고 포지션'): fits AMC/DMC
                        r.No.style.height = 20 * u;
                        r.No.style.fontSize = 11.5f * u;
                        r.No.style.borderLeftWidth = 3 * u;
                        r.No.style.marginRight = 6 * u;
                        tile.PosChip = true;
                        var face = r.Face = new VisualElement { pickingMode = PickingMode.Ignore };   // pp-pos-face-v1: face next to the name
                        face.style.width = face.style.height = 24 * u;
                        face.style.flexShrink = 0;
                        face.style.marginRight = 7 * u;
                        P4Paint(face, P4Rgb(0x2a303c), P4Tone.Cell);
                        Round(face, 12 * u);
                        portrait.Add(face);
                        var info = P4Box(row, 28 * u);
                        P4Grow(info);
                        info.style.overflow = _hidden;
                        var first = P4Box(info, 15 * u, true);
                        r.Name = tile.Name = BuildPp4Name(first, u);
                        if (_ppColCard)
                        {
                            r.Card = P4Badge(first, P4YellowBg, P4Yellow);
                            Pad(r.Card, 2 * u, 0);
                            r.Card.style.marginRight = 2 * u;
                        }
                        if (_ppColInj)
                        {
                            r.Injury = MakePpPlusChip(11 * u);
                            r.Injury.style.marginRight = 3 * u;
                            first.Add(r.Injury);
                        }
                        r.Sub = P4Badge(first, P4GreenBg, P4Green);
                        Pad(r.Sub, 2 * u, 0);
                        r.Sub.style.marginRight = 0;
                        var second = P4Box(info, 13 * u, true);
                        // pp-pos-face-v1: position lives in the left chip now, not on line 2
                        r.Summary = P4Text(second, "", 11.5f, P4Rgb(0xa6b2c8), P4Tone.Dim);
                        P4Grow(r.Summary);
                        r.Summary.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap);
                        r.Summary.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Ellipsis);
                        r.Summary.style.overflow = _hidden;
                        break;
                    case PpColKind.Ga:
                        if (_ppColGoal) r.Goal = BuildPp4Counter(row, P4Amber);
                        if (_ppColAst) r.Assist = BuildPp4Counter(row, P4Rgb(0x68b8ff));
                        break;
                    case PpColKind.Body:
                        r.Body = P4Text(row, "", 11.5f, PpRedRing, P4Tone.Alert, true);
                        r.Body.style.maxWidth = 31 * u;
                        break;
                    case PpColKind.Cond:
                        // pp-ring-v1 (jacob 12-15 '체력은 막대말고 원 안에 숫자'): FM-coloured ring, number inside
                        var ring = r.Ring = MakePpRingElement(26 * u);
                        ring.style.marginLeft = 6 * u;
                        ring.style.position = new StyleEnum<Position>(Position.Relative);
                        row.Add(ring);
                        r.Cond = P4Text(ring, "", 11.5f, P4Rgb(0xe1e6f1), P4Tone.Text, true, true);
                        r.Cond.style.position = new StyleEnum<Position>(Position.Absolute);
                        r.Cond.style.left = r.Cond.style.right = r.Cond.style.top = r.Cond.style.bottom = 0;
                        r.Cond.style.marginLeft = r.Cond.style.marginRight = r.Cond.style.paddingLeft = r.Cond.style.paddingRight = 0;
                        r.Cond.enableRichText = true;
                        break;
                    case PpColKind.Rt:
                        var slot = P4Box(row);
                        slot.style.marginLeft = 8 * u;
                        if (c < _ppColCount - 1) slot.style.marginRight = 6 * u;
                        P4Chip(tile, slot, false);
                        r.Rating = tile.Rating;
                        break;
                }
            }
            P4RowSkin(r);
        }

        private void BuildPp4Pitch(Pp4View v, VisualElement parent)
        {
            float u = v.Unit;
            var field = v.Field = P4Box(parent, v.FieldH);
            field.style.backgroundColor = new StyleColor(P4Rgb(0x142820));
            for (int stripe = 0; stripe < 5; stripe += 2)
            {
                var strip = P4Box(field, v.FieldH / 5);
                strip.style.position = Position.Absolute;
                strip.style.left = strip.style.right = 0;
                strip.style.top = stripe * v.FieldH / 5;
                strip.style.backgroundColor = new StyleColor(P4Rgb(0x183127));
            }
            var chalk = P4Rgb(0x385949);
            VisualElement Mark(float w, float h, float top)
            {
                var mark = P4Box(field, h * u);
                mark.style.position = Position.Absolute;
                mark.style.width = new StyleLength(Length.Percent(w * 100 / 350));
                mark.style.left = new StyleLength(Length.Percent((350 - w) * 50 / 350));
                mark.style.top = top * u;
                P4Border(mark, u, chalk);
                return mark;
            }
            Mark(326, 346, 10);
            Mark(326, 1, 183).style.borderBottomWidth = 0;
            Mark(164, 58, 10); Mark(164, 58, 298);
            Mark(78, 21, 10); Mark(78, 21, 335);
            Round(Mark(72, 72, 147), 36 * u);
            Round(Mark(4, 4, 181), 2 * u);
            v.PitchNotice = P4Text(field, "포지션 정보가 없습니다", 12, PpSubtleText, true, true);
            v.PitchNotice.style.position = Position.Absolute;
            v.PitchNotice.style.left = v.PitchNotice.style.right = 0;
            v.PitchNotice.style.top = v.FieldH * .5f - 8 * u;
        }

        private void BuildPp4Node(Pp4View v, int i)
        {
            float u = v.Unit;
            var tile = v.Pitch[i] = new Pp4Tile();
            tile.Root = P4Box(v.Field, 53 * u);
            tile.Root.style.position = Position.Absolute;
            tile.Root.style.alignItems = Align.Center;
            var dock = P4Box(tile.Root, 30 * u);
            dock.style.width = new StyleLength(Length.Percent(100));
            dock.style.alignItems = Align.Center;
            tile.Event = P4Badge(dock, P4GreenBg, P4Green);
            tile.Event.style.position = Position.Absolute;
            tile.Event.style.right = new StyleLength(Length.Percent(50));
            tile.Event.style.marginRight = 14 * u;
            tile.Event.style.top = u;
            Pad(tile.Event, 2 * u, 0);
            tile.No = P4Text(dock, "", 13, Color.white, true, true);
            tile.No.enableRichText = true;
            tile.No.style.width = tile.No.style.height = 30 * u;
            P4Border(tile.No, 2 * u, P4Stock ? P4Amber : _ppLook.Accent);
            Round(tile.No, 15 * u);
            P4Chip(tile, dock, true);
            tile.Rating.style.position = Position.Absolute;
            tile.Rating.style.top = 0;
            tile.Rating.style.left = new StyleLength(Length.Percent(50));
            tile.Rating.style.marginLeft = 10 * u;
            tile.Name = P4Text(tile.Root, "", 11.5f, P4Ink, P4Tone.Text, true, true);
            tile.Name.style.maxWidth = new StyleLength(Length.Percent(98));
            P4Paint(tile.Name, P4Rgb(0x101b17), P4Tone.Surface);
            tile.Name.style.height = 16 * u;
            tile.Name.style.marginTop = tile.Name.style.marginBottom = 2 * u;
            Pad(tile.Name, 4 * u, 0);
            Round(tile.Name, 3 * u);
            if (_ppColCond) tile.Meter = P4Meter(tile.Root, 36, 3);
            P4Click(tile.Root, () => P4Select(v, tile));
        }

        private void BuildPp4Bench(Pp4View v, VisualElement parent)
        {
            float u = v.Unit;
            v.BenchBody = P4Box(parent, 119 * u, false, 10 * u);
            var summary = P4Box(v.BenchBody, 65 * u, true);
            P4Paint(summary, P4Rgb(0x202530), P4Tone.Cell);
            Round(summary, 5 * u);
            var names = P4Box(v.BenchBody, 54 * u, true);
            P4Grow(P4Text(names, "대기 명단", 11.5f, P4Ink, P4Tone.Text, true));
            string[] titles = { "대기 선수", "교체 가능", "남은 기회" };
            for (int i = 0; i < 3; i++)
            {
                var cell = P4Cell(summary, 42 * u, i);
                P4Text(cell, titles[i], 11.5f, P4Rgb(0xadbed9), P4Tone.Dim, false, true);
                v.BenchSummary[i] = P4Text(cell, "", 18, Color.white, P4Tone.Accent, true, true);
                var initial = v.Bench[i] = P4Text(names, "", 11.5f, P4Ink, P4Tone.Text, true, true);
                initial.style.width = 31 * u;
                initial.style.height = 28 * u;
                initial.style.marginRight = 8 * u;
                P4Paint(initial, P4Rgb(0x2c3342), P4Tone.Cell);
                Round(initial, 4 * u);
            }
            v.More = P4Text(names, "", 11.5f, P4Grey, P4Tone.Muted);

            // The pitch and bench share the same, live substitution strip.
            var strip = v.SwapStrip = P4Box(parent, 30 * u, true, 10 * u);
            P4Paint(strip, P4Rgb(0x20242f), P4Tone.Cell);
            v.Off = v.SubTime = P4Text(strip, "", 11.5f, P4Ink, P4Tone.Text, true);
            P4Click(v.Off, () =>
            {
                if (!v.ShowOff && v.HasOff)
                {
                    v.Tab = 0; v.ShowOff = v.Reveal = true; v.Expanded = null;
                }
            });
            for (int i = 0; i < 2; i++)
            {
                var tile = v.Swaps[i] = new Pp4Tile();
                var item = tile.Root = P4Box(strip, 24 * u, true);
                P4Grow(item);
                P4Text(item, i == 0 ? "↑" : "↓", 14, i == 0 ? P4Green : PpSubOffFg, i == 0 ? P4Tone.Accent : P4Tone.Alert, true, true).style.width = 21 * u;
                tile.Name = P4Text(item, "", 11.5f, P4Ink, P4Tone.Text, true);
                P4Grow(tile.Name);
                P4Chip(tile, item, true);
                P4Click(item, () =>
                {
                    if (tile == v.Swaps[1]) v.ShowOff = true;
                    P4Select(v, tile);
                });
            }
            v.Key = P4Box(parent, 20 * u, true, 10 * u);
            v.Key.style.justifyContent = Justify.SpaceBetween;
            string[] tiers = { "8.0 이상", "7.0–7.9", "6.0–6.9", "6.0 미만" };
            for (int i = 0; i < tiers.Length; i++)
            {
                var item = P4Box(v.Key, 18 * u, true);
                var patch = v.KeyPatch[i] = P4Box(item, 8 * u);
                patch.style.width = 8 * u;
                patch.style.marginRight = 4 * u;
                patch.style.backgroundColor = new StyleColor(P4Tier(i).Fill);
                Round(patch, 2 * u);
                P4Text(item, tiers[i], 11.5f, P4Muted, P4Tone.Dim);
            }
        }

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
            // CopySideMen skips null and blank entries. Mirror those skips when
            // reading optional role-specific statistics from the same match DTO.
            int dataCount = 0;
            var men = viewHome ? det?.hMen : det?.aMen;
            if (men != null)
                foreach (var man in men)
                {
                    if (dataCount == total) break;
                    if (man != null && !string.IsNullOrWhiteSpace(man.name)) v.Men[dataCount++] = man;
                }
            if (dataCount < v.Men.Length) Array.Clear(v.Men, dataCount, v.Men.Length - dataCount);
            int roster = total;
            for (int i = 0; i < total; i++)
            {
                var p = _ppBuf[i];
                roster = HashCode.Combine(roster, p.Name, p.No, p.On, p.Off, p.SubbedOff, p.Mt);
            }
            int hash = HashCode.Combine(minuteText, viewHome, det?.hInc?.Count, det?.aInc?.Count, det?.cs, det?.lcs, det?.scorers, roster);
            if (!ReferenceEquals(det, v.EventsFor) || hs != v.EventHs || awayScore != v.EventAs || hash != v.EventHash)
            {
                v.EventsFor = det; v.EventHs = hs; v.EventAs = awayScore; v.EventHash = hash;
                Array.Clear(v.Marks);
                PpFour.Mark last = default;
                var ev = PpFour.Events(det, hs, awayScore, mark =>
                {
                    last = mark;
                    if (mark.Home == viewHome && mark.Source != null) P4Mark(v, total, mark);
                });
                v.LeftGoals = viewHome ? ev.Home : ev.Away;
                v.RightGoals = viewHome ? ev.Away : ev.Home;
                BindPp4Ticker(v, last, total, viewHome);
            }

            int best = SortPp4(v, total);
            int active = total;
            while (active > 0 && v.Group[v.Order[active - 1]] == 5) --active;
            v.HasOff = active < total;
            if (!v.HasOff) v.ShowOff = false;
            string shape = v.Tab == 1 ? BindPp4Pitch(v, total) : "";
            SetPpText(v.HGoals, ref v.HGoalsCache, v.Tab == 1 ? (shape == "" ? "" : "전술 대형 " + shape) : v.LeftGoals);
            SetPpText(v.AGoals, ref v.AGoalsCache, v.Tab == 1 ? v.Mean : v.RightGoals);
            if (_mvPp.Folded || v.Tab != 0) v.PreviousCount = 0;
            if (_mvPp.Folded) return;

            if (v.Tab != v.LastTab)
            {
                v.LastTab = v.Tab;
                v.List.scrollOffset = Vector2.zero;
                P4Show(v.Starters, v.Tab == 0);
                P4Show(v.Headings, v.Tab == 0);
                P4Show(v.Columns, v.Tab != 0);
                P4Show(v.Field, v.Tab == 1);
                P4Show(v.BenchBody, v.Tab == 2);
                P4Show(v.Key, v.Tab == 1);
                P4Tabs(v);
            }
            bool canSwitch = !viewOurs || (viewHome ? det?.aMen?.Count : det?.hMen?.Count) > 0;
            canSwitch = false;   // pp-ours-only-v1 (jacob 12-15 '그냥 버밍엄만나오게'): our team only, no 상대 switch
            P4Show(v.Side, canSwitch);
            if (canSwitch) SetPpText(v.Side, ref v.SideCache, viewOurs ? "상대" : "우리");
            P4Show(v.Pod, v.HasPod = best >= 0);
            for (int i = 0; i < 3; i++)
            {
                int index = v.TopOrder[i];
                var tile = v.Top[i];
                P4Show(tile.Root, index >= 0);
                if (index >= 0) BindPp4Tile(tile, _ppBuf[index], true);
            }
            SetPpText(v.Tabs[0], ref v.StartersCache, v.Width < 337 * v.Unit ? "선발" : "선발 " + active);
            string swaps = BindPp4Bench(v, det, total, viewHome, viewOurs);
            if (v.Tab == 0 && v.RatingHeading != null)
                SetPpText(v.RatingHeading, ref v.ColumnsCache, v.ByRating ? "평점↓" : "평점");
            if (v.Tab != 0) SetPpText(v.Columns, ref v.SideCaptionCache, v.Tab == 1 ? shape : swaps);
            v.FixedH = v.HeaderH + (34 + (v.HasPod ? 34 : 0) + (v.HasTicker ? 26 : 0)) * v.Unit;
            v.ScrollH = v.Tab == 0 ? BindPp4Rows(v, v.ShowOff ? total : active, best) :
                (v.Tab == 1 ? v.FieldH + 20 * v.Unit : 119 * v.Unit) + (v.HasOff ? 30 * v.Unit : 0);
            FitPp4List(_mvPp.Pp4Scale);
            if (v.Reveal)
            {
                v.Reveal = false;
                float bottom = v.Expanded == null ? v.ScrollH : v.DetailTop + v.DetailH;
                float first = v.Expanded == null ? bottom - v.RowH : v.DetailTop - v.RowH;
                v.ScrollTarget = Mathf.Clamp(v.List.scrollOffset.y, Mathf.Max(0, bottom - v.ListHeight), Mathf.Max(0, first));
                ApplyPp4Scroll(v, true);
            }
        }

        private static void ApplyPp4Scroll(Pp4View v, bool repeat)
        {
            // A tab switch invalidates the scroller's previous maximum. Apply now
            // and once after layout to accommodate UI Toolkit's range clamping.
            v.List.scrollOffset = new Vector2(0, Mathf.Clamp(v.ScrollTarget, 0, Mathf.Max(0, v.ScrollH - v.ListHeight)));
            v.RepeatScroll = repeat;
        }

        private void FitPp4List(float zoom)
        {
            var v = _pp4;
            if (v?.List == null || v.FixedH <= 0) return;
            float h = Mathf.Min(v.ScrollH, Mathf.Max(0, Pp4Room() / zoom - v.FixedH));
            if (h != v.ListHeight) { v.ListHeight = h; v.List.style.height = h; _mvPp.ApplyPlace(); }
        }

        private int P4Index(string raw, int total)
        {
            if (string.IsNullOrWhiteSpace(raw)) return -1;
            string name = LiveHub.FullName(raw) ?? raw;
            int exact = -1, match = -1;
            for (int i = 0; i < total; i++)
            {
                var player = _ppBuf[i].Name;
                if (string.Equals(name, player, StringComparison.OrdinalIgnoreCase))
                    exact = exact == -1 ? i : -2;
                else if (exact == -1 && (string.Equals(PpName(player), raw, StringComparison.OrdinalIgnoreCase) ||
                    string.Equals(PpShortOutInName(player), raw, StringComparison.OrdinalIgnoreCase)))
                    match = match == -1 ? i : -2;
            }
            return exact == -1 ? match : exact;
        }

        private void P4Mark(Pp4View v, int total, PpFour.Mark mark)
        {
            int player = P4Index(mark.Source.p, total);
            if (player >= 0 && mark.Label == "골!") v.Marks[player].Goals++;   // hat-trick ticker
            else if (player >= 0 && mark.Label == "경고") v.Marks[player].Yellow = " " + mark.Time;
            else if (player >= 0 && mark.Label == "퇴장") v.Marks[player].Red = " " + mark.Time;
        }

        private void BindPp4Ticker(Pp4View v, PpFour.Mark last, int total, bool viewHome)
        {
            P4Show(v.Ticker, v.HasTicker = !string.IsNullOrEmpty(last.Time));
            if (!v.HasTicker) return;
            string line = last.Body;
            if (last.Home == viewHome && last.Label == "골!")
            {
                int i = P4Index(last.Source.p, total);
                if (i >= 0 && v.Marks[i].Goals == 3) line = line.Insert(last.Name.Length, " 해트트릭 완성");
            }
            bool red = last.Label == "퇴장", yellow = last.Label == "경고";
            v.Tag.style.color = new StyleColor(red ? PpSubOffFg : yellow ? P4Yellow : P4Green);
            v.Tag.style.backgroundColor = new StyleColor(red ? PpSubOffBg : yellow ? P4YellowBg : P4GreenBg);
            SetPpText(v.Tag, ref v.TagCache, last.Time + " " + last.Label.TrimEnd('!'));
            SetPpText(v.Tick, ref v.TickCache, line);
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
                if (ga != gb && (!v.ByRating || ga == 5 || gb == 5)) return ga < gb;
                return v.ByRating && Ahead(a, b);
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
                if (p.Rating <= 0 || v.Group[i] == 5 || p.Red) continue;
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

        private void BindPp4Tile(Pp4Tile tile, LiveMatch.PlayerSnap p, bool compact, bool keeper = false, bool numbered = false)
        {
            if (tile.Player != p.Name || tile.Shirt != p.No)
            {
                tile.Player = p.Name;
                tile.Shirt = p.No;
                tile.Key = p.Name + "|" + p.No;
                string name = compact ? PpShortOutInName(p.Name) : PpName(p.Name);
                if (numbered && p.No > 0) name = "#" + p.No + " " + name;
                SetPpText(tile.Name, ref tile.NameCache, name);
                if (!tile.PosChip) SetPpText(tile.No, ref tile.NoCache, PpTabDigits(p.No > 0 ? ScoreText(p.No) : "–", "0.54em"));
            }
            if (tile.No != null && tile.Keeper != keeper)
            {
                tile.Keeper = keeper;
                P4NumberSkin(tile, compact);
            }
            if (tile.Meter != null && tile.Fitness != p.Cond)
            {
                tile.Fitness = p.Cond;
                tile.Meter.style.width = new StyleLength(Length.Percent(Mathf.Clamp(p.Cond, 0, 100)));
                tile.Meter.style.backgroundColor = new StyleColor(P4Rgb(p.Cond >= 80 ? 0x40d396 : p.Cond >= 60 ? 0xb3d962 : 0xffac49));
            }
            if (tile.Rating == null || tile.LastRating == p.Rating) return;
            tile.LastRating = p.Rating;
            int tier = p.Rating >= 8 ? 0 : p.Rating >= 7 ? 1 : p.Rating >= 6 ? 2 : p.Rating > 0 ? 3 : 4;
            if (tile.Tier != tier)
            {
                tile.Tier = tier;
                P4Rate(tile, false);
            }
            SetPpText(tile.Rating, ref tile.RatingCache, PpTabDigits(p.Rating > 0 ? p.Rating.ToString("0.0", CultureInfo.InvariantCulture) : "–", "0.57em"));
        }

        private static int P4On(int index, LiveMatch.PlayerSnap p) =>
            p.On > 0 ? p.On : index >= 11 && !p.Red && !p.Yellow && !p.SubbedOff ? p.Mt : 0;
        private static int P4Off(LiveMatch.PlayerSnap p) =>
            p.Off > 0 ? p.Off : p.SubbedOff && !p.Yellow && !p.Red && p.On <= 0 ? p.Mt : 0;

        private static string P4Pass(LiveMatch.PlayerSnap p) =>
            p.Passes > 0 && p.PassesOk >= 0 && p.PassesOk <= p.Passes ?
                "패스 " + (int)Math.Round(100.0 * p.PassesOk / p.Passes, MidpointRounding.AwayFromZero) + "%" : null;

        private static string P4Summary(LiveMatch.PlayerSnap p, LiveMatch.Man man, string pos, int group, bool came)
        {
            string first = null, second = null;
            void Add(string s)
            {
                if (string.IsNullOrEmpty(s)) return;
                if (first == null) first = s;
                else if (first != s && second == null) second = s;
            }
            void Count(string title, int? n) { if (n > 0) Add(title + " " + n); }
            void Extra(string title, string key)
            {
                if (man?.x != null && man.x.TryGetValue(key, out double x) && x > 0 && x < 1000)
                    Count(title, (int)x);
            }
            string aerial = p.Aerial > 0 && p.AerialOk >= 0 && p.AerialOk <= p.Aerial ? "공중볼 " + p.AerialOk + "/" + p.Aerial : null;
            if (came) Add("교체 투입");
            switch (group)
            {
                case 0:
                    if (man?.saves >= 0) Add("선방 " + man.saves);
                    break;
                case 1:
                    Extra("클리어", "Clearances");
                    Extra("차단", "ShotsBlockedDefending");
                    Count("태클", man?.tackles);
                    Add(aerial);
                    Count("가로채기", man?.interceptions);
                    break;
                case 2:
                    if (pos == "DM")
                    {
                        Count("가로채기", man?.interceptions);
                        Extra("회수", "PossessionWon");
                        Count("태클", man?.tackles);
                    }
                    Extra("크로스", "CrossesCompleted");
                    Count("드리블", man?.dribbles);
                    Count("키패스", man?.keyPasses);
                    Extra("기회", "ChancesCreated");
                    Add(aerial);
                    break;
                case 3:
                    if (p.Shots >= 0) Add("슛 " + p.Shots);
                    if (p.Xg >= 0 && float.IsFinite(p.Xg)) Add("xG " + p.Xg.ToString("0.00", CultureInfo.InvariantCulture));
                    break;
            }
            string passes = P4Pass(p);
            Add(passes);
            if (p.Passes >= 0 && passes == null) Add("패스 " + p.Passes);
            Count("슛", p.Shots);
            Add(aerial);
            if (p.OnTarget > 0) Count("유효 슛", p.OnTarget);
            return first == null ? "" : first + (second == null ? "" : " · " + second);
        }

        private void BindPp4Detail(Pp4View v, LiveMatch.PlayerSnap p, string pos)
        {
            int used = 0;
            void Add(string title, string stat, bool digits = true)
            {
                if (string.IsNullOrWhiteSpace(stat)) return;
                int n = used++;
                v.Stat[n].enableRichText = digits;
                SetPpText(v.Stat[n], ref v.StatsCache[n], digits ? PpTabDigits(stat.Replace("/", " / "), "0.57em") : stat);
                SetPpText(v.StatTitle[n], ref v.TitleCache[n], title);
            }
            Add("슛 / 유효", PpFour.Stat(p, 0));
            Add("개인 xG", PpFour.Stat(p, 1));
            Add(P4Pass(p) ?? "패스", PpFour.Stat(p, 2));
            Add("공중 경합", PpFour.Stat(p, 3));
            if (used == 0)
            {
                Add("포지션", pos, false);
                if (p.No > 0) Add("등번호", ScoreText(p.No));
                if (p.Cond is > 0 and <= 100) Add("체력", p.Cond + "%");
                if (p.Rating > 0) Add("평점", p.Rating.ToString("0.0", CultureInfo.InvariantCulture));
                if (used == 0) Add("선수 기록", "집계 중", false);
            }
            for (int i = 0; i < v.Cells.Length; i++) P4Show(v.Cells[i], i < used);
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
                if (!visible)
                {
                    P4Show(r.GroupBand, false);
                    if (r.Expanded == true) { r.Expanded = null; r.Root.style.marginBottom = 0; }
                    continue;
                }
                int index = v.Order[i];
                var p = _ppBuf[index];
                string pos = v.Position[index];
                bool left = v.Group[index] == 5;
                int group = v.ByRating && !left ? 6 : v.Group[index];
                P4Show(r.GroupBand, false);   // pp-flat-v1 (jacob 12-15 '골키퍼 수비 미드필더 공격 나누지말고 그냥 놓자'): one plain list, still in position order
                previous = group;
                y += v.RowH;
                if (r.Cond != null && r.Tile.Fitness != p.Cond)
                    SetPpText(r.Cond, ref r.CondCache, p.Cond > 0 ? ScoreText(Math.Min(100, p.Cond)) : "–");
                if (r.Ring != null) { r.Tile.Fitness = p.Cond; ApplyPpFitnessRing(r.Ring, ref r.RingKey, p.Cond); }
                SetPpText(r.No, ref r.ChipCache, string.IsNullOrEmpty(pos) ? "–" : pos);   // pp-pos-face-v1
                P4RowFace(r, p.Name);
                BindPp4Tile(r.Tile, p, false, pos == "GK");
                bool expand = !opened && v.Expanded == r.Key;
                if (expand)
                {
                    opened = true;
                    BindPp4Detail(v, p, pos);
                    if (v.DetailTop != y) { v.DetailTop = y; v.Detail.style.top = y; v.Reveal = true; }
                    y += v.DetailH;
                }
                bool dim = p.SubbedOff || p.Red;
                bool scored = r.Goal != null && p.Goals > 0, made = r.Assist != null && p.Assists > 0;
                if (expand != r.Expanded || r.Best != (index == best) || r.Dim != dim || r.Scored != scored || r.Made != made)
                {
                    r.Dim = dim; r.Scored = scored; r.Made = made;
                    r.Best = index == best;
                    r.Expanded = expand;
                    r.Root.style.marginBottom = expand ? v.DetailH : 0;
                    P4RowColour(r);
                }
                int on = P4On(index, p), when = left ? P4Off(p) : on;
                SetPpText(r.Pos, ref r.PosCache, pos);
                string summary = P4Summary(p, v.Men[index], pos, PpFour.Group(pos, false), on > 0);
                SetPpText(r.Summary, ref r.SummaryCache, r.Pos != null && pos != "" && summary != "" ? " · " + summary : summary);
                // Preserve the card and direction on a busy line. Omit only
                // their minutes if there would be little room for the name.
                bool compact = v.Width < 337 * v.Unit || _ppColBody || p.Injured ||
                    r.Tile.NameCache?.Length > 9 || ((p.Red || p.Yellow) && (left || when > 0));
                P4Show(r.Sub, left || when > 0);
                if (left || when > 0)
                {
                    r.Sub.style.color = new StyleColor(left ? PpSubOffFg : P4Green);
                    r.Sub.style.backgroundColor = new StyleColor(left ? PpSubOffBg : P4GreenBg);
                    string arrow = left ? "↓" : "↑";
                    SetPpText(r.Sub, ref r.SubCache, !compact && when > 0 ? arrow + " " + when + "′" : arrow);
                }
                var marks = v.Marks[index];
                P4Show(r.Card, p.Yellow || p.Red);
                if (r.Card != null && (p.Yellow || p.Red))
                {
                    r.Card.style.backgroundColor = new StyleColor(p.Red ? PpSubOffBg : P4YellowBg);
                    r.Card.style.color = new StyleColor(p.Red ? PpSubOffFg : P4Yellow);
                    string card = p.Red ? "퇴장" : "경고";
                    SetPpText(r.Card, ref r.CardCache, compact ? card : card + (p.Red ? marks.Red : marks.Yellow));
                }
                P4Show(r.Injury, p.Injured);
                BindPp4Counts(v, r, i, p);
                if (r.Body != null)
                {
                    string body = PpBodyShort(p.Body, PpBodyTone(p.Body));
                    SetPpText(r.Body, ref r.BodyCache, body);
                    P4Show(r.Body, body.Length > 0);
                }
            }
            v.PreviousCount = total;
            for (int i = 0; i < total; i++)
            {
                var r = v.Rows[i];
                v.Previous[i] = (r.Tile.Player, r.Tile.Shirt, r.Goal?.Value ?? -1, r.Assist?.Value ?? -1);
            }
            P4Show(v.Detail, opened);
            if (!opened) v.Expanded = null;
            return y;
        }

        private static string P4Initials(string raw)
        {
            string name = (raw ?? "").Trim();
            if (name.Length < 2) return name;
            int split = name.LastIndexOf(' ');
            return (name.Substring(0, 1) + name.Substring(split > 0 ? split + 1 : 1, 1)).ToUpperInvariant();
        }

        private string BindPp4Bench(Pp4View v, LiveMatch.Detail det, int total, bool viewHome, bool viewOurs)
        {
            int n = 0;
            var subs = viewHome ? det?.hBench : det?.aBench;
            if (subs != null)
                foreach (var sub in subs)
                {
                    if (sub == null || string.IsNullOrWhiteSpace(sub.name) || PpIsAlreadyInMen(sub.name, total)) continue;
                    if (v.Tab == 2 && n < v.Bench.Length)
                        SetPpText(v.Bench[n], ref v.BenchNames[n], P4Initials(sub.name));
                    n++;
                }
            string count = subs == null ? "–" : ScoreText(n);
            SetPpText(v.Tabs[2], ref v.SubsCache, (v.Width < 337 * v.Unit ? "후보" : "후보 " + count) + (v.Tab == 2 ? " ▴" : " ▾"));
            P4Show(v.SwapStrip, v.Tab != 0 && v.HasOff);
            if (v.Tab == 0) return "";
            int used = 0, latest = 0, incoming = -1, outgoing = -1;
            for (int i = 0; i < total; i++)
            {
                var p = _ppBuf[i];
                int on = P4On(i, p);
                if (on > 0) used++;
                latest = Math.Max(latest, Math.Max(on, p.Red ? 0 : P4Off(p)));
            }
            // A simultaneous double change has no reliable pairing by minute.
            // Keep the count and the expandable OUT list, never invent a pairing.
            if (latest > 0)
                for (int i = 0; i < total; i++)
                {
                    var p = _ppBuf[i];
                    if (P4On(i, p) == latest) incoming = incoming == -1 ? i : -2;
                    if (!p.Red && P4Off(p) == latest) outgoing = outgoing == -1 ? i : -2;
                }
            bool pair = v.HasOff && incoming >= 0 && outgoing >= 0 && incoming != outgoing;
            SetPpText(v.SubTime, ref v.SubTimeCache, (latest > 0 ? latest + "′ " : "") + (pair ? "교체" : "교체 OUT 보기"));
            for (int i = 0; i < 2; i++)
            {
                var tile = v.Swaps[i];
                P4Show(tile.Root, pair);
                if (pair) BindPp4Tile(tile, _ppBuf[i == 0 ? incoming : outgoing], true, false, true);
            }
            if (v.Tab != 2) return "";
            for (int i = 0; i < v.Bench.Length; i++) P4Show(v.Bench[i], i < n);
            P4Show(v.More, n > v.Bench.Length);
            if (n > v.Bench.Length) SetPpText(v.More, ref v.MoreCache, "외 " + (n - v.Bench.Length) + "명");
            int left = viewOurs ? det?.qsSubs ?? -1 : -1;
            int stops = viewOurs ? det?.qsStops ?? -1 : -1;
            SetPpText(v.BenchSummary[0], ref v.BenchCounts[0], subs == null ? "–" : count + "명");
            SetPpText(v.BenchSummary[1], ref v.BenchCounts[1], left >= 0 ? left + "명" : "–");
            SetPpText(v.BenchSummary[2], ref v.BenchCounts[2], stops >= 0 ? stops + "회" : "–");
            return "교체 " + used + (left >= 0 ? " / " + (used + left) : "");
        }

        private string BindPp4Pitch(Pp4View v, int total)
        {
            static int Side(string p) => p is "DL" or "WBL" or "ML" or "AML" or "LB" or "LW" or "LWB" or "LM" ? -1 :
                p is "DR" or "WBR" or "MR" or "AMR" or "RB" or "RW" or "RWB" or "RM" ? 1 : 0;
            int active = 0, rated = 0;
            double sum = 0;
            bool central = false, high = false;
            Array.Clear(v.Lanes);
            Array.Fill(v.Lane, -1);
            for (int i = 0; i < total; i++)
            {
                var p = _ppBuf[i];
                if (p.SubbedOff || p.Red) continue;
                if (p.Rating > 0) { sum += p.Rating; rated++; }
                if (v.Position[i] is "MC" or "CM" or "ML" or "MR") central = true;
                if (v.Position[i] is "AMC" or "CAM") high = true;
            }
            v.Mean = rated == 0 ? "" : "팀 평균 평점 " + (sum / rated).ToString("0.00", CultureInfo.InvariantCulture);
            bool complete = true;
            for (int i = 0; i < total && active < v.Pitch.Length; i++)
            {
                var p = _ppBuf[i];
                if (p.SubbedOff || p.Red) continue;
                string role = v.Position[i];
                if (v.Group[i] == 4) { complete = false; continue; }
                int lane = v.Group[i] switch
                {
                    0 => 5, 1 => 4, 3 => 0,
                    2 when role is "DM" or "CDM" => 3,
                    2 when role is "AMC" or "CAM" => 1,
                    2 when role is "AML" or "AMR" or "LW" or "RW" => central && !high ? 2 : 1,
                    _ => 2
                };
                v.Lane[i] = lane;
                v.Lanes[lane]++;
                active++;
            }
            int rows = 0;
            string shape = "";
            for (int i = 0; i < v.Lanes.Length; i++)
            {
                if (v.Lanes[i] == 0) continue;
                v.LaneRow[i] = rows++;
                if (i != 5) shape = v.Lanes[i] + (shape.Length > 0 ? "-" + shape : "");
            }
            float u = v.Unit;
            int t = 0;
            for (int i = 0; i < total; i++)
            {
                int lane = v.Lane[i];
                if (lane < 0) continue;
                int n = v.Lanes[lane], k = 0, side = Side(v.Position[i]);
                for (int j = 0; j < total; j++)
                {
                    if (v.Lane[j] != lane) continue;
                    int other = Side(v.Position[j]);
                    if (other < side || (other == side && j < i)) k++;
                }
                var tile = v.Pitch[t++];
                P4Show(tile.Root, true);
                float inset = n == 2 ? 15 : 1;
                float width = (100 - 2 * inset) / n;
                tile.Root.style.width = new StyleLength(Length.Percent(width));
                tile.Root.style.left = new StyleLength(Length.Percent(inset + width * k));
                tile.Root.style.top = (8 + (v.LaneRow[lane] + .5f) * 350 / rows - 26.5f) * u;
                tile.Root.style.marginTop = lane == 2 && n == 3 && k == 1 && rows <= 5 ? 11 * u : 0;
                // The badge may overlap the jersey edge, never the adjacent player.
                bool narrow = n >= 5 || n >= 4 && (v.Width < 337 * u || v.FieldH + 50 * u > Pp4Room() / _mvPp.Pp4Scale - v.FixedH);
                tile.Rating.style.marginLeft = (narrow ? 2 : 10) * u;
                tile.Event.style.marginRight = (narrow ? 10 : 14) * u;
                var p = _ppBuf[i];
                BindPp4Tile(tile, p, true, lane == 5);
                bool caution = _ppColCard && p.Yellow;
                bool goal = _ppColGoal && p.Goals > 0;
                bool assist = _ppColAst && p.Assists > 0;
                string mark = caution ? "" : goal ? p.Goals + "골" : assist ? "A" : P4On(i, p) > 0 ? "↑" : null;
                P4Show(tile.Event, mark != null);
                if (mark != null && mark != tile.EventCache)
                {
                    SetPpText(tile.Event, ref tile.EventCache, mark);
                    P4Event(tile.Event, assist && !goal);
                    if (caution) tile.Event.style.backgroundColor = new StyleColor(PpCardYellow);
                    tile.Event.style.minWidth = (caution ? 9 : 13) * u;
                }
            }
            P4Show(v.PitchNotice, t == 0);
            for (int i = t; i < v.Pitch.Length; i++) P4Show(v.Pitch[i].Root, false);
            return complete ? shape : "";
        }
    }
}
