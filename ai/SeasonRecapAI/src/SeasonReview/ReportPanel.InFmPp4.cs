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
        // Broadcast table. These heights are shared by layout, the scroll window and
        // the mover so even the largest saved zoom still exposes the whole drawer.
        private const float P4BandH = 40, P4PodH = 55, P4TabsH = 28, P4HeadingsH = 22,
            P4TickerH = 26, P4RowH = 38, P4DrawerH = 42;
        private const float Pp4MinOpen = P4BandH + 4 + P4PodH + P4TabsH + P4HeadingsH + P4TickerH + P4RowH + P4DrawerH;
        private const float P4PosW = 40, P4CountW = 26, P4StatW = 44, P4BodyW = 31,
            P4RingW = 30, P4ChipW = 40;
        private static float P4Fixed(Pp4View v) => v.HeaderH +
            (P4TabsH + (v.Tab == 0 ? P4HeadingsH : 0) + (v.HasPod ? v.PodH : 0) + (v.HasTicker ? P4TickerH : 0)) * v.Unit;

        private Pp4View _pp4;
        private bool _ppBuiltFour;
        private static float Pp4Unit() => Mathf.Max(PpPx(1f), 1f / PpPanelScale());
        private static float Pp4Top() => Mathf.Max(PpPx(110f), 106f / PpPanelScale());
        private static float Pp4Bottom() => Mathf.Max(PpPx(170f), 126f / PpPanelScale());
        private static float Pp4Room() => Mathf.Min(Screen.height * .55f / PpPanelScale(),
            Screen.height / PpPanelScale() - Pp4Top() - Pp4Bottom());

        private static Color P4Rgb(int rgb) => new((rgb >> 16) / 255f, ((rgb >> 8) & 255) / 255f, (rgb & 255) / 255f);
        private static readonly Color P4Paper = P4Rgb(0x14181d), P4Ink = P4Rgb(0xeef1f4), P4Grey = P4Rgb(0xa8b4c8),
            P4Muted = P4Rgb(0xbdc6d7), P4Edge = P4Rgb(0x383e4a), P4Amber = P4Rgb(0xf2b134),
            P4Hover = P4Rgb(0x252b36), P4Selected = P4Rgb(0x6399ff), P4Green = P4Rgb(0x7bedad),
            P4GreenBg = P4Rgb(0x183d30), P4Yellow = P4Rgb(0xffde77), P4YellowBg = P4Rgb(0x443611),
            P4Lead = P4Rgb(0x2fd17a), P4Assist = P4Rgb(0xa2cdff), P4AssistBg = P4Rgb(0x1c3353);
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
                Round(board, 12f * u);
                v.HeaderH = (P4BandH + 2) * u;
                return;
            }
            board.style.backgroundColor = new StyleColor(_ppLook.Bg);
            P4Border(board, u, _ppLook.Border);
            board.style.borderLeftWidth = 4f * u;
            board.style.borderTopWidth = (cast ? 3f : 1f) * u;
            board.style.borderTopColor = new StyleColor(cast ? _ppLook.Accent : _ppLook.Border);
            Round(board, _ppLook.Radius * u);
            v.HeaderH = (P4BandH + (cast ? 4 : 2)) * u;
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
            if (tile.Rank > 0)
            {
                var colour = tile.Rank == 1 ? (_ppLook.Light ? P4Rgb(0x087641) : P4Lead)
                    : P4Stock ? P4Rgb(0xcfd6dd) : _ppLook.Dim;
                tile.Rating.style.color = new StyleColor(colour);
                return;
            }
            if (tile.TableRow)
            {
                // Rows follow the exact colours learned from the FM player bar. The
                // pitch/bench still use their preset tiers and the matching legend.
                ResolvePpRatingChipColours(tile.LastRating, out var bg, out var fg);
                tile.Rating.style.backgroundColor = new StyleColor(bg);
                tile.Rating.style.color = new StyleColor(tile.LastRating > 0 ? fg : P4Stock ? P4Grey : _ppLook.Dim);
                P4Border(tile.Rating, _pp4.Unit, tile.LastRating >= 7f ? P4Lead : Color.clear);
                return;
            }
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
        private void P4CounterSkin(Pp4Counter c)
        {
            if (c == null) return;
            c.Fill = P4Stock ? Color.white : _ppLook.Text;
            c.Old.style.color = new StyleColor(c.Fill);
            P4CounterInk(c, c.Value);
        }

        private void P4CounterInk(Pp4Counter c, int next)
        {
            c.Current.style.color = new StyleColor(next > 0 ? c.Fill : P4Stock ? P4Rgb(0x4b5560) : _ppLook.Muted);
        }

        private void P4RowSkin(Pp4Row r)
        {
            if (r.No != null) Round(r.No, 5 * _pp4.Unit);
            P4CounterSkin(r.Goal);
            P4CounterSkin(r.Assist);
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
            else
            {
                tile.No.style.backgroundColor = new StyleColor(P4Rgb(0x252c35));
                tile.No.style.color = new StyleColor(P4Rgb(0xb8c2cc));
            }
        }

        // Compare the exact rendered inputs, never a hash. Extra role stats and event minutes
        // can change while the player snapshot itself stays identical.
        private readonly record struct Pp4DetailStamp(int Shots, int Target, float Xg, int Passes,
            int Accurate, int Aerial, int Won);
        private readonly record struct Pp4Stamp(string Name, int Shirt, string Display, string Position,
            string Summary, string Body, int Cond, uint Ring, float Rating, uint RateBg, uint RateFg, int Goals, int Assists,
            int When, bool Left, bool Red, bool Yellow, string Minute, bool Injured, bool Dim,
            bool Expanded, Pp4DetailStamp Stats);
        private sealed class Pp4Tile
        {
            public VisualElement Root, Meter;
            public Label Name, No, Rating, Event;
            public string Key, Player, NameCache, NoCache, RatingCache, EventCache;
            public int Shirt = -1, Fitness = -2, Tier = -1, Rank;
            public bool? Keeper;
            public bool TableRow;   // Position text is bound separately, including layouts with no position chip.
            public (int Count, int Rank, int Row, int Rows, bool Stagger, bool Narrow)? Geometry;
            public float LastRating = -2;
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
            public int Value = -2;
            public long Start;
        }

        private sealed class Pp4Row
        {
            public Pp4Stamp? Stamp;
            public bool? Visible;
            public VisualElement Root, GroupBand, Injury, Meter, Face, Ring, Booking;   // pp-pos-face-v1 / pp-ring-v1
            public Image RingArc;
            public string FaceName, ChipCache;
            public byte RingKey = 255;
            public Label Group, Code, Name, No, Sub, Pos, Summary, Body, Card, Cond, Rating;
            public Pp4Counter Goal, Assist;
            public Pp4Tile Tile;
            public string Key => Tile.Key;
            public string GroupCache, CodeCache, SubCache, PosCache, SummaryCache, CardCache, BodyCache, CondCache;
            public bool? Expanded;
            public bool Hot, Even;
            public bool? Dim;
        }

        private struct Pp4Events
        {
            public string Yellow, Red;
            public int Goals;
        }

        private sealed class Pp4View
        {
            public bool Ready, PendingLook, SplitFirstBind;
            public readonly List<(VisualElement Box, Color Stock, P4Tone Tone)> Colours = new(320);
            public readonly VisualElement[] KeyPatch = new VisualElement[4];
            public int Tab, LastTab = -1;
            public bool HasPod, HasOff, HasTicker, ByRating, ShowOff, Reveal, RepeatScroll;
            public float ScrollTarget;
            public string Mean, Expanded, HomeCache, AwayCache, ScoreCache, HGoalsCache, AGoalsCache, TickCache, TagCache, MinCache;
            public Label Home, Away, Score, HGoals, AGoals, Tick, Tag, Min, Side, Columns, PitchNotice, More, Off, SubTime;
            public string ColumnsCache, SideCaptionCache, SubsCache, MoreCache, StartersCache, SubTimeCache;
            public readonly Label[] Tabs = new Label[3], Crests = new Label[2], Stat = new Label[4], StatTitle = new Label[4];
            public readonly VisualElement[] Logos = new VisualElement[2], Cells = new VisualElement[4];
            public readonly Texture2D[] CrestTex = new Texture2D[2];
            public readonly string[] Letters = new string[2], StatsCache = new string[4], TitleCache = new string[4];
            public readonly Pp4Row[] Rows = new Pp4Row[24];
            public VisualElement Headings;
            public Color Rim;
            public Label RatingHeading;
            // Snapshot by player, not by rank. A goal can move its scorer to another row.
            public readonly (string Name, int Shirt, int Goals, int Assists)[] Previous = new (string, int, int, int)[24];
            public int PreviousCount;
            public bool Rolling;
            public readonly Pp4Tile[] Top = new Pp4Tile[3], Pitch = new Pp4Tile[11], Swaps = new Pp4Tile[2];
            public readonly int[] Order = new int[24], Group = new int[24];
            public readonly int[] Lane = new int[24], Lanes = new int[6], LaneRow = new int[6];
            public readonly string[] Position = new string[24];
            public string Shape;
            public int? TagTone;
            public readonly Label[] Bench = new Label[3], BenchSummary = new Label[3];
            public readonly string[] BenchNames = new string[3], BenchCounts = new string[3];
            public VisualElement Detail, Field, Starters, Pod, BenchBody, Ticker, Scorers, SwapStrip, Key;
            public ScrollView List;
            public float Unit, Floor, RowH, PodH, GroupH, FixedH, HeaderH, Width, NaturalWidth, DetailH, DetailTop, ScrollH, FieldH, ListHeight = -1;

            public void ResetMatch()
            {
                Tab = 0; LastTab = -1;
                ShowOff = Reveal = RepeatScroll = false;
                Expanded = null;
                PreviousCount = 0;
                Rolling = false;
                foreach (var row in Rows) if (row != null) row.Stamp = null;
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
            // At 720p the 396px cap fits seven complete rows, even with the
            // thicker broadcast border, all three leaders and a live ticker.
            bool shortScreen = Screen.height <= 800;
            v.RowH = (shortScreen ? 32f : P4RowH) * u;
            v.PodH = shortScreen ? 52f : P4PodH;
            v.GroupH = 16f * u;
            v.FieldH = 366f * u;
            v.DetailH = P4DrawerH * u;
            v.ByRating = InFmCfg.HasJson && InFmCfg.GetStr("pp", "sort", "pos") == "rat";

            var board = _ppBoard = P4Box(root);
            board.style.display = DisplayStyle.None;
            board.style.position = Position.Absolute;
            board.style.left = 18f * u;
            board.style.top = Pp4Top();
            v.Width = v.NaturalWidth = Mathf.Min(Screen.width / PpPanelScale() * .5f, Mathf.Max((_ppColBody ? 364f : 334f) * u, PpWidthNow * InFmCfg.ScaleFactor("pp")));
            board.style.width = v.Width;
            P4Frame(v);
            board.style.overflow = _hidden;
            yield return ("pp", "BuildBoard");

            var head = P4Box(board);
            var band = _ppHeaderBand = P4Box(head, P4BandH * u, false, 12 * u);
            band.style.justifyContent = Justify.Center;
            var line = P4Box(band, 24f * u, true);
            void Crest(int i)
            {
                var cell = P4Box(line, 22 * u);
                cell.style.width = 22 * u;
                cell.style.alignItems = Align.Center;
                cell.style.justifyContent = Justify.Center;
                cell.style.overflow = _hidden;
                cell.style.backgroundColor = new StyleColor(P4Rgb(0xf4c542));
                Round(cell, 11 * u);
                v.Crests[i] = P4Text(cell, "", 12, P4Rgb(0x7a1f2b), true, true);
                v.Logos[i] = P4Box(cell, 18 * u);
                v.Logos[i].style.width = 18 * u;
                P4Show(v.Logos[i], false);
            }
            Crest(0);
            v.Home = P4Text(line, "", 15, Color.white, true);
            v.Home.style.flexShrink = 1;
            v.Home.style.minWidth = 0;
            v.Home.style.marginLeft = 8 * u;
            v.Score = P4Text(line, "", 18, Color.white, true, true);
            v.Score.enableRichText = true;
            v.Score.style.marginLeft = v.Score.style.marginRight = 8 * u;
            v.Away = P4Text(line, "", 13, Color.white, true);
            v.Away.style.marginRight = 7 * u;
            v.Away.style.flexShrink = 1;
            Crest(1);
            P4Grow(P4Box(line));
            // Keep the hover controls off the clock, tabs and player names.
            var live = P4Box(line, 20 * u, true, 8 * u);
            live.style.minWidth = 44 * u;
            live.style.marginLeft = 48 * u;
            live.style.justifyContent = Justify.Center;
            Round(live, 10 * u);
            live.style.backgroundColor = new StyleColor(new Color(0, 0, 0, .55f));
            var dot = P4Box(live, 7 * u);
            dot.style.width = 7 * u;
            dot.style.marginRight = 4 * u;
            dot.style.backgroundColor = new StyleColor(P4Ink);
            Round(dot, 3.5f * u);
            v.Min = P4Text(live, "", 12, P4Ink, true);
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

            v.Pod = P4Box(head, v.PodH * u, true, 10 * u);
            P4Paint(v.Pod, P4Rgb(0x0f1216), P4Tone.Head);
            for (int i = 0; i < 3; i++)
            {
                var tile = v.Top[i] = new Pp4Tile { Rank = i + 1 };
                tile.Root = P4Box(v.Pod, 39 * u, false, 7 * u);
                P4Grow(tile.Root);
                if (i > 0) tile.Root.style.marginLeft = 6 * u;
                tile.Root.style.justifyContent = Justify.Center;
                P4Paint(tile.Root, P4Rgb(0x1c222a), P4Tone.Cell);
                Round(tile.Root, 8 * u);
                P4Text(tile.Root, i == 0 ? "오늘 1위" : i == 1 ? "2위" : "3위", 11.5f, P4Rgb(0x9aa6b2), P4Tone.Dim);
                var data = P4Box(tile.Root, 17 * u, true);
                tile.Name = BuildPp4Name(data, u);
                P4Grow(P4Box(data));
                tile.Rating = P4Text(data, "", 14, Color.white, true);
                tile.Rating.enableRichText = true;
                tile.Rating.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight);
                P4Rate(tile);
                P4Click(tile.Root, () => P4Select(v, tile));
                yield return ("pp", "BuildMvp");
            }

            var tabs = P4Box(head, P4TabsH * u, true, 10 * u);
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
            yield return ("pp", "BuildTabs");

            var body = _ppBodyWrap = P4Box(board);
            var headings = v.Headings = P4Box(body, P4HeadingsH * u, true, 10 * u);
            void Heading(string title, float width, bool centre = true)
            {
                var label = P4Text(headings, title, 11.5f, P4Rgb(0x8995a1), P4Tone.Dim, true, centre);
                if (width > 0) label.style.width = width * u;
                else P4Grow(label);
                if (title == "평점") v.RatingHeading = label;
            }
            // Identical order and fixed widths in BuildPp4Row. Only the name flexes.
            for (int i = 0; i < _ppColCount; i++)
            {
                switch (_ppColLayout[i])
                {
                    case PpColKind.Pos: Heading("자리", P4PosW, false); break;
                    case PpColKind.Name: Heading("선수", 0, false); break;
                    case PpColKind.Body: Heading("상태", P4BodyW); break;
                    case PpColKind.Ga:
                        if (_ppColGoal) Heading("골", P4CountW);
                        if (_ppColAst) Heading("도움", P4CountW);
                        break;
                    case PpColKind.Cond: Heading("체력", P4StatW); break;
                    case PpColKind.Rt: Heading("평점", P4StatW); break;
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
            _ppAppliedBandPal = ResolvePpClubBandPalette(d, d?.mineHome ?? true, true, preferCrest: true);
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
                if (w > 0) headings.style.width = w;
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

            v.Ticker = P4Box(body, P4TickerH * u, true, 10 * u);
            P4Paint(v.Ticker, P4Rgb(0x1b1e26), P4Tone.Head);
            v.Ticker.style.borderTopWidth = u;
            P4Paint(v.Ticker, P4Rgb(0x303441), P4Tone.Top);
            v.Ticker.style.paddingRight = 28 * u;
            v.Tag = P4Badge(v.Ticker, P4GreenBg, P4Green);
            v.Tick = P4Text(v.Ticker, "", 11.5f, P4Ink, P4Tone.Text, true);
            P4Grow(v.Tick);
            // Header + borders, podium, tabs, ticker. Only the middle viewport scrolls.
            v.FixedH = P4Fixed(v);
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
            // Use the current primary (our side for PP4), with a brighter end
            // derived from the same hue. Keep black/white title contrast on both
            // stops, including white kits and clubs with very dark badges.
            Color left = pal.Left;
            Color right = new Color(Mathf.Clamp01(left.r * 1.333f), Mathf.Clamp01(left.g * 1.333f),
                Mathf.Clamp01(left.b * 1.333f), 1f);
            if (RelLum(left) >= .179f)
                right = RelLum(left) > .8f ? Color.Lerp(left, Color.black, .12f) : Color.Lerp(left, Color.white, .2f);
            else if (RelLum(left) < .01f) right = Color.Lerp(left, Color.white, .1f);
            else if (RelLum(right) > .179f) right = Color.Lerp(left, Color.black, .18f);
            var gradient = new PpClubBandPalette(left, Color.Lerp(left, right, .75f), right,
                pal.Kicker, pal.CrestBg, pal.CrestFg);
            CachePpBand(gradient, true);
            _ppHeaderBand.style.backgroundColor = new StyleColor(left);
            var texture = _ppBands[0].Gradient;
            if (texture != null) SetPicture(_ppHeaderBand, texture);
            else _ppHeaderBand.style.backgroundImage = new StyleBackground(StyleKeyword.None);
            v.Rim = right;
            P4Divider(_ppHeaderBand, (_ppLook.Id == "orbit" ? 3f : 1f) * v.Unit,
                P4Stock ? new Color(0, 0, 0, .20f) : _ppLook.Id == "orbit" ? _ppLook.Assist : _ppLook.Divider);
            if (v.Detail != null) v.Detail.style.borderLeftColor = new StyleColor(edge);
            if (v.Ready) P4Tabs(v);
            foreach (var tile in v.Pitch) if (tile != null) P4NumberSkin(tile, true);
            foreach (var row in v.Rows)
            {
                if (row == null) continue;
                P4NumberSkin(row.Tile, false);
                if (row.Face != null) P4Border(row.Face, 2 * v.Unit, v.Rim);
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
            rt.style.width = (compact ? 29 : P4ChipW) * u;
            rt.style.height = (compact ? 17 : 22) * u;
            Round(rt, (compact ? (P4Stock ? 4 : Mathf.Min(10, _ppLook.Radius)) : 6) * u);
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
            if (key.Length > 0 && _ppMvpFaceTexMap.TryGetValue(PpRowFaceMapKey(key, _ppBuiltFour), out var t) && t != null) { SetPicture(r.Face, t); return; }
            try { r.Face.style.backgroundImage = new StyleBackground(StyleKeyword.None); } catch (Exception) { }
            if (key.Length > 0 && _ppRowFaceTried.Add(key)) _ppRowFaceWant.Enqueue(key);
        }

        private void P4RowColour(Pp4Row r)
        {
            r.Root.style.opacity = P4Stock && r.Dim == true ? .65f : 1f;
            bool high = r.Tile.LastRating >= 7f;
            if (P4Stock)
            {
                var fill = high ? P4Rgb(0x1b2a20) : r.Even ? Color.clear : new Color(1, 1, 1, .02f);
                if (r.Hot || r.Expanded == true) fill = high ? P4Rgb(0x21372c) : r.Hot ? P4Hover : P4Rgb(0x1a2438);
                r.Root.style.backgroundColor = new StyleColor(fill);
                r.Root.style.borderLeftColor = new StyleColor(r.Expanded == true ? P4Selected : Color.clear);
                if (r.Name != null) r.Name.style.color = new StyleColor(P4Ink);
                return;
            }
            var bg = r.Hot || r.Expanded == true ? _ppLook.Cell : r.Even ? _ppLook.Bg
                : Color.Lerp(_ppLook.Bg, _ppLook.Text, .025f);
            if (high) bg = Color.Lerp(bg, P4Lead, _ppLook.Light ? .10f : .12f);
            r.Root.style.backgroundColor = new StyleColor(bg);
            r.Root.style.borderLeftColor = new StyleColor(r.Expanded == true ? _ppLook.ResolveClubEdge(_ppAppliedBandPal.Left) : bg);
            if (r.Name != null) r.Name.style.color = new StyleColor(r.Dim == true ? _ppLook.Dim : _ppLook.Text);
        }

        private Pp4Counter BuildPp4Counter(VisualElement row)
        {
            float u = _pp4.Unit;
            var c = new Pp4Counter();
            c.Box = P4Box(row, 22 * u);
            c.Box.style.width = P4CountW * u;
            c.Box.style.overflow = _hidden;
            Round(c.Box, 3 * u);
            var strip = P4Box(c.Box, 44 * u);
            c.Motion = strip.style;
            c.Old = P4Text(strip, "", 13, Color.white, true, true);
            c.Current = P4Text(strip, "", 13, P4Rgb(0x4b5560), true, true);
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
            BindPp4Counter(v, row.Goal, prior == slot, prior < 0 ? -1 : v.Previous[prior].Goals, p.HasGoals ? p.Goals : -1);
            BindPp4Counter(v, row.Assist, prior == slot, prior < 0 ? -1 : v.Previous[prior].Assists, p.HasAssists ? p.Assists : -1);
        }

        private void BindPp4Counter(Pp4View v, Pp4Counter c, bool sameSlot, int previous, int next)
        {
            if (c == null || (sameSlot && c.Value == next)) return;
            if (c.Value != next)
            {
                if (c.Value < 0 || (c.Value > 0) != (next > 0))
                    P4CounterInk(c, next);
                c.Value = next;
                SetPpText(c.Current, ref c.CurrentCache, next < 0 ? "—" : ScoreText(next));
            }
            if (previous >= 0 && next > previous)
            {
                SetPpText(c.Old, ref c.OldCache, ScoreText(previous));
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
            var slot = P4Box(first, 17 * u, true);
            slot.style.flexShrink = 1;
            slot.style.minWidth = 0;
            slot.style.marginRight = 3 * u;
            slot.style.overflow = _hidden;
            var label = P4Text(slot, "", 13, P4Ink, P4Tone.Text, true);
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
            row.style.borderBottomWidth = u; P4Paint(row, new Color(1, 1, 1, .05f), P4Tone.Divider);
            var tile = r.Tile = new Pp4Tile { Root = row, TableRow = true };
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
                    case PpColKind.Pos:
                        r.No = tile.No = P4Text(row, "", 11.5f, P4Rgb(0xb8c2cc), true, true);
                        r.No.style.width = 32 * u;
                        r.No.style.height = 18 * u;
                        r.No.style.marginRight = (P4PosW - 32) * u;
                        break;
                    case PpColKind.Name:
                        // The 24px cell includes the rim, even when no portrait is available.
                        var face = r.Face = P4Box(row, 24 * u);
                        face.style.width = 24 * u;
                        face.style.marginRight = 7 * u;
                        face.style.overflow = _hidden;
                        face.style.backgroundColor = new StyleColor(P4Rgb(0x3a434e));
                        P4Border(face, 2 * u, v.Rim);
                        Round(face, 12 * u);
                        var info = P4Box(row, 31 * u);
                        P4Grow(info);
                        info.style.overflow = _hidden;
                        var first = P4Box(info, 17 * u, true);
                        r.Name = tile.Name = BuildPp4Name(first, u);
                        if (_ppColCard)
                        {
                            r.Booking = P4Box(first, 12 * u);
                            r.Booking.style.width = 9 * u;
                            r.Booking.style.marginRight = 2 * u;
                            Round(r.Booking, 1.5f * u);
                            r.Card = P4Text(first, "", 11.5f, P4Grey, P4Tone.Dim);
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
                        var second = P4Box(info, 14 * u, true);
                        // pp-pos-face-v1: position lives in the left chip now, not on line 2
                        r.Summary = P4Text(second, "", 11.5f, P4Rgb(0x8995a1), P4Tone.Dim);
                        P4Grow(r.Summary);
                        r.Summary.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap);
                        r.Summary.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Ellipsis);
                        r.Summary.style.overflow = _hidden;
                        break;
                    case PpColKind.Ga:
                        if (_ppColGoal) r.Goal = BuildPp4Counter(row);
                        if (_ppColAst) r.Assist = BuildPp4Counter(row);
                        break;
                    case PpColKind.Body:
                        r.Body = P4Text(row, "", 11.5f, PpRedRing, P4Tone.Alert, true, true);
                        r.Body.style.width = P4BodyW * u;
                        break;
                    case PpColKind.Cond:
                        // pp-ring-v1 (jacob 12-15 '체력은 막대말고 원 안에 숫자'): FM-coloured ring, number inside
                        var ring = r.Ring = MakePpRingElement(P4RingW * u, out r.RingArc);
                        ring.style.marginLeft = ring.style.marginRight = (P4StatW - P4RingW) * .5f * u;
                        ring.style.position = new StyleEnum<Position>(Position.Relative);
                        row.Add(ring);
                        r.Cond = P4Text(ring, "", 11.5f, P4Ink, true, true);
                        r.Cond.style.backgroundColor = new StyleColor(Color.clear);
                        r.Cond.style.backgroundImage = new StyleBackground(StyleKeyword.None);
                        r.Cond.style.position = new StyleEnum<Position>(Position.Absolute);
                        r.Cond.style.left = r.Cond.style.right = r.Cond.style.top = r.Cond.style.bottom = 0;
                        r.Cond.style.marginLeft = r.Cond.style.marginRight = r.Cond.style.paddingLeft = r.Cond.style.paddingRight = 0;
                        r.Cond.enableRichText = true;
                        break;
                    case PpColKind.Rt:
                        var slot = P4Box(row);
                        slot.style.width = P4StatW * u;
                        slot.style.alignItems = Align.Center;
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

        private IEnumerable<(string Piece, string Op)> RefreshPp4(PpData d)
        {
            var det = d.Detail;
            int total = d.Total;
            bool viewHome = d.ViewHome, viewOurs = d.ViewOurs;
            string home = d.Home, away = d.Away, hs = d.Hs, awayScore = d.As, min = d.Min;
            var v = _pp4;
            string left = viewHome ? home : away, right = viewHome ? away : home;
            SetPpText(v.Home, ref v.HomeCache, left);
            SetPpText(v.Away, ref v.AwayCache, right);
            UpdatePpMinute(min);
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
            BindPp4Ticker(v, d.Last, d.Ticker);
            yield return ("pp", "Events");

            d.Position.CopyTo(v.Position, 0);
            d.Group.CopyTo(v.Group, 0);
            d.Order.CopyTo(v.Order, 0);
            int best = d.Best;
            int active = total;
            while (active > 0 && v.Group[v.Order[active - 1]] == 5) --active;
            v.HasOff = active < total;
            if (!v.HasOff) v.ShowOff = false;
            if (v.Tab == 1)
                foreach (var step in BindPp4Pitch(v, total)) yield return step;
            string shape = v.Tab == 1 ? v.Shape : "";
            SetPpText(v.HGoals, ref v.HGoalsCache, v.Tab == 1 ? (shape == "" ? "" : "전술 대형 " + shape) : d.LeftGoals);
            SetPpText(v.AGoals, ref v.AGoalsCache, v.Tab == 1 ? v.Mean : d.RightGoals);
            if (_mvPp.Folded || v.Tab != 0)
            {
                // Finish an in-flight roll before clearing the player history. An
                // unchanged row can skip all counter writes when the list returns.
                if (v.Rolling) TickPp4Counters(v, long.MaxValue);
                v.PreviousCount = 0;
            }
            if (_mvPp.Folded) yield break;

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
            P4Show(v.Side, false);   // pp-ours-only-v1
            P4Show(v.Pod, v.HasPod = best >= 0);
            for (int i = 0; i < 3; i++)
            {
                int index = d.TopOrder[i];
                var tile = v.Top[i];
                P4Show(tile.Root, index >= 0);
                if (index >= 0) BindPp4Tile(tile, _ppBuf[index], true, preparedName: d.ShortNames[index], preparedRating: d.Rating[index]);
            }
            SetPpText(v.Tabs[0], ref v.StartersCache, v.Width < 337 * v.Unit ? "선발" : "선발 " + active);
            yield return ("pp", "Top");
            string swaps = BindPp4Bench(v, det, total, viewHome, viewOurs);
            if (v.Tab == 0 && v.RatingHeading != null)
                SetPpText(v.RatingHeading, ref v.ColumnsCache, v.ByRating ? "평점↓" : "평점");
            if (v.Tab != 0) SetPpText(v.Columns, ref v.SideCaptionCache, v.Tab == 1 ? shape : swaps);
            v.FixedH = P4Fixed(v);
            yield return ("pp", "Bench");
            if (v.Tab == 0)
            {
                foreach (var step in BindPp4Rows(v, v.ShowOff ? total : active, d)) yield return step;
            }
            else v.ScrollH = (v.Tab == 1 ? v.FieldH + 20 * v.Unit : 119 * v.Unit) + (v.HasOff ? 30 * v.Unit : 0);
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
            float room = Mathf.Max(0, Pp4Room() / zoom - v.FixedH);
            float natural = Mathf.Min(v.ScrollH, room);
            float h = Mathf.Clamp((v.FixedH + natural) * _mvPp.HeightRatio - v.FixedH,
                Mathf.Min(natural, (P4RowH + P4DrawerH) * v.Unit), room);
            if (h != v.ListHeight)
            {
                v.ListHeight = h; v.List.style.height = h;
                if (_ppVisible) InvalidateSubPlacement();
                _mvPp.ApplyPlace();
            }
        }

        private void BindPp4Ticker(Pp4View v, PpFour.Mark last, string line)
        {
            P4Show(v.Ticker, v.HasTicker = !string.IsNullOrEmpty(last.Time));
            if (!v.HasTicker) return;
            bool red = last.Label == "퇴장", yellow = last.Label == "경고";
            int tone = red ? 2 : yellow ? 1 : 0;
            if (tone != v.TagTone)
            {
                v.TagTone = tone;
                v.Tag.style.color = new StyleColor(red ? PpSubOffFg : yellow ? P4Yellow : P4Green);
                v.Tag.style.backgroundColor = new StyleColor(red ? PpSubOffBg : yellow ? P4YellowBg : P4GreenBg);
            }
            SetPpText(v.Tag, ref v.TagCache, last.Time + " " + last.Label.TrimEnd('!'));
            SetPpText(v.Tick, ref v.TickCache, line);
        }

        private void BindPp4Tile(Pp4Tile tile, LiveMatch.PlayerSnap p, bool compact, bool keeper = false,
            bool numbered = false, string preparedName = null, string preparedRating = null)
        {
            if (tile.Player != p.Name || tile.Shirt != p.No || (preparedName != null && preparedName != tile.NameCache))
            {
                tile.Player = p.Name;
                tile.Shirt = p.No;
                tile.Key = p.Name + "|" + p.No;
                string name = preparedName ?? (compact ? PpShortOutInName(p.Name) : PpName(p.Name));
                if (numbered && p.No > 0) name = "#" + p.No + " " + name;
                SetPpText(tile.Name, ref tile.NameCache, name);
                if (tile.No != null && !tile.TableRow) SetPpText(tile.No, ref tile.NoCache, PpTabDigits(p.No > 0 ? ScoreText(p.No) : "–", "0.54em"));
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
            if (tile.LastRating == p.Rating) return;
            tile.LastRating = p.Rating;
            if (tile.Rating == null) return;
            int tier = p.Rating >= 8 ? 0 : p.Rating >= 7 ? 1 : p.Rating >= 6 ? 2 : p.Rating > 0 ? 3 : 4;
            if (tile.Tier != tier)
            {
                tile.Tier = tier;
                if (!tile.TableRow) P4Rate(tile, false);
            }
            SetPpText(tile.Rating, ref tile.RatingCache, preparedRating ?? PpTabDigits(p.HasRating ? p.Rating.ToString("0.0", CultureInfo.InvariantCulture) : "—", "0.57em"));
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
            void Count(string title, int? n) { if (second == null && n > 0) Add(title + " " + n); }
            void Extra(string title, string key)
            {
                if (second == null && man?.x != null && man.x.TryGetValue(key, out double x) && x > 0 && x < 1000)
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
            if (second != null) return first + " · " + second;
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
                if (v.Stat[n].enableRichText != digits) v.Stat[n].enableRichText = digits;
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
                if (p.HasCond) Add("체력", p.Cond + "%");
                if (p.Rating > 0) Add("평점", p.Rating.ToString("0.0", CultureInfo.InvariantCulture));
                if (used == 0) Add("선수 기록", "집계 중", false);
            }
            for (int i = 0; i < v.Cells.Length; i++) P4Show(v.Cells[i], i < used);
        }

        private IEnumerable<(string Piece, string Op)> BindPp4Rows(Pp4View v, int total, PpData d)
        {
            bool opened = false;
            float y = 0;
            for (int i = 0; i < v.Rows.Length; i++)
            {
                var r = v.Rows[i];
                bool visible = i < total;
                if (r.Visible != visible)
                {
                    if (r.Visible == null) P4Show(r.GroupBand, false);  // pp-flat-v1
                    P4Show(r.Root, visible);
                    r.Visible = visible;
                    if (!visible)
                    {
                        r.Stamp = null;
                        if (r.Expanded == true) { r.Expanded = null; r.Root.style.marginBottom = 0; }
                        yield return ("pp", "HideRow");
                    }
                }
                if (!visible) continue;
                int index = v.Order[i];
                var p = _ppBuf[index];
                string pos = v.Position[index];
                bool left = v.Group[index] == 5;
                y += v.RowH;
                bool expand = !opened && v.Expanded != null && v.Expanded == p.Name + "|" + p.No;
                if (expand)
                {
                    opened = true;
                    if (v.DetailTop != y) { v.DetailTop = y; v.Detail.style.top = y; v.Reveal = true; }
                    y += v.DetailH;
                }
                bool dim = p.SubbedOff || p.Red;
                int when = left ? P4Off(p) : P4On(index, p);
                var marks = d.Marks[index];
                var stats = expand ? new Pp4DetailStamp(p.Shots, p.OnTarget, p.Xg, p.Passes, p.PassesOk, p.Aerial, p.AerialOk) : default;
                Color rateBg = default, rateFg = default;
                if (r.Rating != null) ResolvePpRatingChipColours(p.Rating, out rateBg, out rateFg);
                var key = new Pp4Stamp(p.Name, p.No, d.Display[index], pos, d.Summary[index], d.Word[index],
                    p.Cond, _ppColCond && p.Cond > 0 ? PackPpColor32(PpCondColour(p.Cond)) : 0, p.Rating,
                    PackPpColor32(rateBg), PackPpColor32(rateFg), p.Goals, p.Assists,
                    when, left, p.Red, p.Yellow, p.Red ? marks.Red : marks.Yellow, p.Injured, dim, expand, stats);
                if (r.Stamp == key) { _ppSkips++; continue; }
                _ppWrites++;
                // Make the cold text and counter binders separate queue turns only once
                // per hidden tree. A 1 Hz sample expiry must not keep restarting the split.
                bool first = !_ppVisible && !v.SplitFirstBind && !r.Stamp.HasValue;
                if (first) v.SplitFirstBind = true;
                if (first) yield return ("pp", "PrepareFirstRow");
                BindPp4RowValues(v, r, i, key);
                if (first) yield return ("pp", "FirstRowText");
                BindPp4Badges(v, r, i, key);
                r.Stamp = key;
                yield return ("pp", first ? "FirstRowBadges" : "BindPp4Row");
            }
            v.PreviousCount = total;
            for (int i = 0; i < total; i++)
            {
                var r = v.Rows[i];
                v.Previous[i] = (r.Tile.Player, r.Tile.Shirt, r.Goal?.Value ?? -1, r.Assist?.Value ?? -1);
            }
            P4Show(v.Detail, opened);
            if (!opened) v.Expanded = null;
            v.ScrollH = y;
        }

        private void BindPp4RowValues(Pp4View v, Pp4Row r, int i, in Pp4Stamp key)
        {
            int index = v.Order[i];
            var p = _ppBuf[index];
            var d = _ppPending;
            bool expand = key.Expanded, dim = key.Dim;
            string pos = key.Position;
            var stats = key.Stats;
            var old = r.Stamp;
            if (r.Cond != null && (old == null || r.Tile.Fitness != p.Cond))
                SetPpText(r.Cond, ref r.CondCache, d.Fitness[index]);
            if (r.Ring != null && (old?.Cond != key.Cond || old?.Ring != key.Ring))
            {
                r.Tile.Fitness = p.Cond;
                ApplyPpFitnessRing(r.Ring, ref r.RingKey, p.Cond, r.RingArc);
            }
            SetPpText(r.No, ref r.ChipCache, string.IsNullOrEmpty(pos) ? "–" : pos);
            if (old?.Name != p.Name) P4RowFace(r, p.Name);
            BindPp4Tile(r.Tile, p, false, pos == "GK", preparedName: d.Display[index], preparedRating: d.Rating[index]);
            bool highChanged = old == null || (old.Value.Rating >= 7f) != (p.Rating >= 7f);
            if (r.Rating != null && (highChanged || old?.RateBg != key.RateBg || old?.RateFg != key.RateFg))
                P4Rate(r.Tile, false);
            if (expand && (old?.Expanded != true || old?.Stats != stats || old?.Name != p.Name || old?.Shirt != p.No ||
                old?.Position != pos || old?.Cond != p.Cond || old?.Rating != p.Rating))
                BindPp4Detail(v, p, pos);
            if (expand != r.Expanded || r.Dim != dim || highChanged)
            {
                r.Dim = dim;
                if (expand != r.Expanded) r.Root.style.marginBottom = expand ? v.DetailH : 0;
                r.Expanded = expand;
                P4RowColour(r);
            }
            SetPpText(r.Pos, ref r.PosCache, pos);
            string summary = d.Summary[index];
            SetPpText(r.Summary, ref r.SummaryCache, r.Pos != null && pos != "" && summary != "" ? " · " + summary : summary);
        }

        private void BindPp4Badges(Pp4View v, Pp4Row r, int i, in Pp4Stamp key)
        {
            var p = _ppBuf[v.Order[i]];
            var old = r.Stamp;
            bool left = key.Left;
            int when = key.When;
            // Preserve the card and direction on a busy line. Omit only
            // their minutes if there would be little room for the name.
            bool compact = v.Width < 337 * v.Unit || (_ppColBody && v.Width < 380 * v.Unit) || p.Injured ||
                r.Tile.NameCache?.Length > 12 || ((p.Red || p.Yellow) && (left || when > 0));
            bool hasSub = left || when > 0;
            if (old == null || (old.Value.Left || old.Value.When > 0) != hasSub) P4Show(r.Sub, hasSub);
            if (hasSub && (old == null || old.Value.Left != left || old.Value.When != when || old.Value.Display != key.Display ||
                old.Value.Injured != p.Injured || old.Value.Red != p.Red || old.Value.Yellow != p.Yellow))
            {
                if (old == null || old.Value.Left != left || (!left && old.Value.When <= 0))
                {
                    r.Sub.style.color = new StyleColor(left ? PpSubOffFg : P4Green);
                    r.Sub.style.backgroundColor = new StyleColor(left ? PpSubOffBg : P4GreenBg);
                }
                string arrow = left ? "↓" : "↑";
                SetPpText(r.Sub, ref r.SubCache, !compact && when > 0 ? arrow + when + "′" : arrow);
            }
            if (r.Booking != null)
            {
                bool booked = p.Yellow || p.Red;
                if (old?.Red != p.Red || old?.Yellow != p.Yellow)
                {
                    P4Show(r.Booking, booked);
                    if (booked) r.Booking.style.backgroundColor = new StyleColor(p.Red ? PpCardRed : PpCardYellow);
                }
                SetPpText(r.Card, ref r.CardCache, booked && !compact ? key.Minute : "");
            }
            if (old?.Injured != p.Injured) P4Show(r.Injury, p.Injured);
            if (old?.Name != p.Name || old?.Shirt != p.No || old?.Goals != p.Goals || old?.Assists != p.Assists)
                BindPp4Counts(v, r, i, p);
            // Keep the optional body cell in the grid even for an empty value.
            if (r.Body != null && old?.Body != key.Body) SetPpText(r.Body, ref r.BodyCache, key.Body);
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
                    if (sub == null || string.IsNullOrWhiteSpace(sub.name) || PpIsAlreadyInMen(sub.name)) continue;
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

        private IEnumerable<(string Piece, string Op)> BindPp4Pitch(Pp4View v, int total)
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
                bool stagger = lane == 2 && n == 3 && k == 1 && rows <= 5;
                bool narrow = n >= 5 || n >= 4 && (v.Width < 337 * u || v.FieldH + 50 * u > Pp4Room() / _mvPp.Pp4Scale - v.FixedH);
                var geometry = (n, k, v.LaneRow[lane], rows, stagger, narrow);
                if (tile.Geometry != geometry)
                {
                    tile.Geometry = geometry;
                    tile.Root.style.width = new StyleLength(Length.Percent(width));
                    tile.Root.style.left = new StyleLength(Length.Percent(inset + width * k));
                    tile.Root.style.top = (8 + (v.LaneRow[lane] + .5f) * 350 / rows - 26.5f) * u;
                    tile.Root.style.marginTop = stagger ? 11 * u : 0;
                    tile.Rating.style.marginLeft = (narrow ? 2 : 10) * u;
                    tile.Event.style.marginRight = (narrow ? 10 : 14) * u;
                }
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
                yield return ("pp", "PitchTile");
            }
            P4Show(v.PitchNotice, t == 0);
            for (int i = t; i < v.Pitch.Length; i++) P4Show(v.Pitch[i].Root, false);
            v.Shape = complete ? shape : "";
        }
    }
}
