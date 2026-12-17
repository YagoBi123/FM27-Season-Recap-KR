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
        private static readonly Color P4Paper = Set51.Panel, P4Ink = Set51.Text, P4Grey = Set51.Dim,
            P4Muted = Set51.Muted, P4Edge = Set51.Line, P4Amber = Set51.Gold,
            P4Hover = Set51.Cell, P4Selected = Set51.Gold, P4Green = Set51.Mint,
            P4GreenBg = P4Rgb(0x123c40), P4Yellow = Set51.Gold, P4YellowBg = P4Rgb(0x443611),
            P4Lead = Set51.Mint, P4Assist = Set51.Sky, P4AssistBg = P4Rgb(0x1c3353);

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
                P4Event(tile.Event, tile.EventCache == "도움");
                if (tile.EventCache == "") tile.Event.style.backgroundColor = new StyleColor(PpCardYellow);
            }
            for (int i = 0; i < v.KeyPatch.Length; i++)
                v.KeyPatch[i].style.backgroundColor = new StyleColor(P4Legend(i));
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
                Set51.Frame(board, P4Amber, u);
                v.HeaderH = (P4BandH + 4) * u;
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
                    label.style.backgroundColor = new StyleColor(t == v.Tab ? Set51.Gold : Color.clear);
                    label.style.color = new StyleColor(t == v.Tab ? Set51.Ink : P4Muted);
                    Round(label, 5 * v.Unit);
                    continue;
                }
                var selected = club ? _ppAppliedBandPal.Left : _ppLook.Accent;
                label.style.backgroundColor = new StyleColor(t == v.Tab ? selected : _ppLook.Bg);
                label.style.color = new StyleColor(t == v.Tab ? P4Contrast(selected) : _ppLook.Dim);
                Round(label, Mathf.Min(10, _ppLook.Radius) * v.Unit);
            }
        }

        // Every rating uses the same FM bridge, including the leaders, pitch and bench.
        // Resolve a value per legend interval as our fallback palette may also be sampled.
        private Color P4Legend(int index)
        {
            ResolvePpRatingChipColours(8f - index, out var bg, out _);
            return bg;
        }

        private void P4Rate(Pp4Tile tile, bool restyle = true)
        {
            if (tile.Rating == null) return;
            ResolvePpRatingChipColours(tile.LastRating, out var bg, out var fg);
            if (tile.LastRating <= 0)
            {
                bg = P4Stock ? P4Edge : _ppLook.Cell;
                fg = P4Stock ? P4Muted : _ppLook.Dim;
            }
            uint fill = PackPpColor32(bg), ink = PackPpColor32(fg);
            if (!restyle && tile.RateBg == fill && tile.RateFg == ink) return;
            tile.RateBg = fill; tile.RateFg = ink;
            var rt = tile.Rating;
            rt.style.backgroundColor = new StyleColor(bg);
            rt.style.color = new StyleColor(fg);
            if (restyle) Round(rt, (tile.TableRow ? 5 : 4) * _pp4.Unit);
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
            c.Fill = P4Stock ? (c.Assist ? Set51.Sky : Set51.Gold) : _ppLook.Text;
            c.Old.style.color = new StyleColor(c.Fill);
            P4CounterInk(c, c.Value);
        }

        private void P4CounterInk(Pp4Counter c, int next)
        {
            c.Current.style.color = new StyleColor(next > 0 ? c.Fill : P4Stock ? Set51.Dim : _ppLook.Muted);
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
                if (tile.Ring == null) P4Border(tile.No, 2 * _pp4.Unit, keeper ? P4Rgb(0x46dec3) : P4Stock ? P4Amber : _ppLook.Accent);
            }
            else
            {
                tile.No.style.backgroundColor = new StyleColor(P4Stock ? Set51.Cell : _ppLook.Cell);
                tile.No.style.color = new StyleColor(P4Stock ? (keeper ? Set51.Gold : Set51.Sky) : _ppLook.Text);
            }
        }

        // Compare the exact rendered inputs, never a hash. Extra role stats and event minutes
        // can change while the player snapshot itself stays identical.
        private readonly record struct Pp4DetailStamp(int Shots, int Target, float Xg, int Passes,
            int Accurate, int Aerial, int Won);
        private readonly record struct Pp4Stamp(string Name, int Shirt, string Display, string Position,
            string Summary, string Body, int Cond, uint Ring, float Rating, uint RateBg, uint RateFg, int Goals, int Assists,
            int When, bool Left, bool Red, bool Yellow, string Minute, bool Injured, bool Dim,
            bool Expanded, bool Narrow, Pp4DetailStamp Stats);
        private sealed class Pp4Tile
        {
            public VisualElement Root, Ring;
            public Image Arc;
            public byte RingKey = 255;
            public Label Name, No, Rating, Event;
            public string Key, Player, NameCache, NoCache, RatingCache, EventCache;
            public int Shirt = -1;
            public bool? Keeper;
            public bool TableRow;   // Position text is bound separately, including layouts with no position chip.
            public (int Count, int Rank, int Row, int Rows, bool Narrow)? Geometry;
            public float LastRating = -2;
            public uint RateBg, RateFg;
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
            public bool Assist;
            public int Value = -2;
            public long Start;
        }

        private sealed class Pp4Row
        {
            public Pp4Stamp? Stamp;
            public bool? Visible;
            public VisualElement Root, Injury, Face, Ring, Booking;   // pp-pos-face-v1 / pp-ring-v1
            public Image RingArc;
            public string FaceName, ChipCache;
            public byte RingKey = 255;
            public Label Name, No, Sub, Summary, Body, Card, Cond, Rating, Initials;
            public Pp4Counter Goal, Assist;
            public Pp4Tile Tile;
            public string Key => Tile.Key;
            public string SubCache, SummaryCache, CardCache, BodyCache, CondCache;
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
            public string Expanded, HomeCache, TickCache, TagCache, MinCache;
            public Label Home, Tick, Tag, Min, Columns, PitchNotice, More, Off, SubTime;
            public string ColumnsCache, SideCaptionCache, SubsCache, MoreCache, StartersCache, SubTimeCache;
            public Label Crest;
            public VisualElement Logo;
            public Texture2D CrestTex;
            public string Letter;
            public readonly Label[] Tabs = new Label[3], Stat = new Label[4], StatTitle = new Label[4];
            public readonly VisualElement[] Cells = new VisualElement[4];
            public readonly string[] StatsCache = new string[4], TitleCache = new string[4];
            public readonly Pp4Row[] Rows = new Pp4Row[24];
            public VisualElement Headings;
            public Label RatingHeading;
            // Snapshot by player, not by rank. A goal can move its scorer to another row.
            public readonly (string Name, int Shirt, int Goals, int Assists)[] Previous = new (string, int, int, int)[24];
            public int PreviousCount;
            public bool Rolling;
            public readonly Pp4Tile[] Top = new Pp4Tile[3], Pitch = new Pp4Tile[11], Swaps = new Pp4Tile[2];
            public readonly int[] Order = new int[24], Group = new int[24];
            public readonly int[] Lane = new int[24], Lanes = new int[6], LaneRow = new int[6];
            public readonly string[] Position = new string[24];
            public int? TagTone;
            public readonly Label[] Bench = new Label[3], BenchSummary = new Label[3];
            public readonly string[] BenchNames = new string[3], BenchCounts = new string[3];
            public VisualElement Detail, Field, Starters, Pod, BenchBody, Ticker, SwapStrip, Key;
            public ScrollView List;
            public int TableRows, OpenRow = -1;
            public float Unit, Floor, RowH, BaseRowH, PodH, FixedH, HeaderH, Width, NaturalWidth, DetailH, DetailTop, ScrollH, FieldH, ListHeight = -1;

            public void ResetMatch()
            {
                Tab = 0; LastTab = -1;
                ShowOff = Reveal = RepeatScroll = false;
                Expanded = null;
                PreviousCount = TableRows = 0;
                OpenRow = -1;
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
            var down = DelegateSupport.ConvertDelegate<EventCallback<PointerDownEvent>>(InFmCost.Bind<PointerDownEvent>(e =>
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
            v.RowH = v.BaseRowH = (shortScreen ? 32f : P4RowH) * u;
            v.PodH = shortScreen ? 52f : P4PodH;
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
            var crest = P4Box(line, 22 * u);
            crest.style.width = 22 * u;
            crest.style.alignItems = Align.Center;
            crest.style.justifyContent = Justify.Center;
            crest.style.overflow = _hidden;
            crest.style.backgroundColor = new StyleColor(Set51.Gold);
            Round(crest, 11 * u);
            v.Crest = P4Text(crest, "", 12, Set51.Ink, true, true);
            v.Logo = P4Box(crest, 18 * u);
            v.Logo.style.width = 18 * u;
            P4Show(v.Logo, false);
            v.Home = P4Text(line, "", 15, Color.white, true);
            v.Home.style.flexShrink = 1;
            v.Home.style.minWidth = 0;
            v.Home.style.marginLeft = 8 * u;
            v.Home.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap);
            v.Home.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Ellipsis);
            v.Home.style.overflow = _hidden;
            P4Grow(P4Box(line));
            // Keep the hover controls off the clock, tabs and player names.
            var live = P4Box(line, 20 * u, true, 8 * u);
            live.style.minWidth = 44 * u;
            live.style.marginLeft = 48 * u;
            live.style.justifyContent = Justify.Center;
            Round(live, 5 * u);
            live.style.backgroundColor = new StyleColor(P4GreenBg);
            var dot = P4Box(live, 7 * u);
            dot.style.width = 7 * u;
            dot.style.marginRight = 4 * u;
            dot.style.backgroundColor = new StyleColor(P4Green);
            Round(dot, 3.5f * u);
            v.Min = P4Text(live, "", 12, P4Green, true);
            v.Min.enableRichText = true;
            yield return ("pp", "BuildHeader");

            v.Pod = P4Box(head, v.PodH * u, true, 10 * u);
            P4Paint(v.Pod, Set51.Sub, P4Tone.Head);
            for (int i = 0; i < 3; i++)
            {
                var tile = v.Top[i] = new Pp4Tile();
                tile.Root = P4Box(v.Pod, 39 * u, false, 7 * u);
                P4Grow(tile.Root);
                if (i > 0) tile.Root.style.marginLeft = 6 * u;
                tile.Root.style.justifyContent = Justify.Center;
                P4Paint(tile.Root, Set51.Cell, P4Tone.Cell);
                Round(tile.Root, 5 * u);
                P4Text(tile.Root, i == 0 ? "오늘 1위" : i == 1 ? "2위" : "3위", 11.5f, i == 0 ? P4Amber : P4Muted, i == 0 ? P4Tone.Accent : P4Tone.Dim, true);
                var data = P4Box(tile.Root, 17 * u, true);
                tile.Name = BuildPp4Name(data, u);
                P4Grow(P4Box(data));
                tile.Rating = P4Text(data, "", 12, Color.white, true, true);
                tile.Rating.enableRichText = true;
                tile.Rating.style.width = 32 * u;
                tile.Rating.style.height = 17 * u;
                P4Rate(tile);
                P4Click(tile.Root, () => P4Select(v, tile));
                yield return ("pp", "BuildMvp");
            }

            var tabs = P4Box(head, P4TabsH * u, true, 10 * u);
            string[] names = { "선발", "포메이션", "후보" };
            for (int i = 0; i < 3; i++)
            {
                int tab = i;
                var label = v.Tabs[i] = P4Text(tabs, names[i], 12f, P4Ink, true, true);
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
            v.Columns = P4Text(tabs, "", 11.5f, P4Muted, P4Tone.Dim, true, true);
            v.Columns.style.flexShrink = 1;
            v.Columns.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap);
            v.Columns.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Ellipsis);
            v.Columns.style.overflow = _hidden;
            yield return ("pp", "BuildTabs");

            var body = _ppBodyWrap = P4Box(board);
            var headings = v.Headings = P4Box(body, P4HeadingsH * u, true, 10 * u);
            P4Paint(headings, Set51.Head, P4Tone.Head);
            void Heading(string title, float width, bool centre = true)
            {
                var label = P4Text(headings, title, 11.5f, P4Muted, P4Tone.Dim, true, centre);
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
            var resize = DelegateSupport.ConvertDelegate<EventCallback<GeometryChangedEvent>>(InFmCost.Bind<GeometryChangedEvent>(e =>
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
            P4Paint(v.Detail, Set51.Cell, P4Tone.Cell);
            for (int i = 0; i < 4; i++)
            {
                var cell = v.Cells[i] = P4Cell(v.Detail, 30 * u, i);
                v.Stat[i] = P4Text(cell, "", 13, Color.white, P4Tone.Accent, true, true);
                v.Stat[i].enableRichText = true;
                v.StatTitle[i] = P4Text(cell, "", 11.5f, P4Muted, P4Tone.Dim, false, true);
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
            P4Paint(v.Ticker, Set51.Head, P4Tone.Head);
            v.Ticker.style.borderTopWidth = u;
            P4Paint(v.Ticker, Set51.Line, P4Tone.Top);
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
            // Keep the full club colour on the top edge. The clock and long club
            // name retain fixed contrast on the same navy plate as the goal card.
            if (P4Stock) _ppBoard.style.borderTopColor = new StyleColor(pal.Left);
            _ppHeaderBand.style.backgroundColor = new StyleColor(P4Stock ? Set51.Head : pal.Left);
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
            v.Home.style.color = new StyleColor(P4Stock ? P4Ink : pal.Kicker);
        }

        private VisualElement P4Cell(VisualElement parent, float height, int index)
        {
            var cell = P4Box(parent, height);
            cell.style.justifyContent = Justify.Center;
            P4Grow(cell);
            if (index > 0)
            {
                cell.style.borderLeftWidth = _pp4.Unit;
                P4Paint(cell, P4Edge, P4Tone.Left);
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

        // pp-pos-face-v1: shares the pp photo map + one-at-a-time decode queue (PumpPpRowFaces)
        private void P4RowFace(Pp4Row r, string rawName)
        {
            if (r.Face == null) return;
            string key = (rawName ?? "").Trim();
            if (r.FaceName == key) return;
            r.FaceName = key;
            if (key.Length > 0 && _ppMvpFaceTexMap.TryGetValue(PpRowFaceMapKey(key, _ppBuiltFour), out var t) && t != null) { SetPicture(r.Face, t); P4Show(r.Initials, false); return; }
            r.Initials.text = P4Initials(key);
            P4Show(r.Initials, true);
            try { r.Face.style.backgroundImage = new StyleBackground(StyleKeyword.None); } catch (Exception) { }
            if (key.Length > 0 && _ppRowFaceTried.Add(key)) _ppRowFaceWant.Enqueue(key);
        }

        private void P4RowColour(Pp4Row r)
        {
            r.Root.style.opacity = P4Stock && r.Dim == true ? .65f : 1f;
            bool high = r.Tile.LastRating >= 7f;
            if (P4Stock)
            {
                var fill = r.Even ? Color.clear : Set51.Sub;
                if (r.Hot || r.Expanded == true) fill = P4Hover;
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

        private Pp4Counter BuildPp4Counter(VisualElement row, bool assist = false)
        {
            float u = _pp4.Unit;
            var c = new Pp4Counter { Assist = assist };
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

        // Width-only resize changes available text space, never glyph aspect ratio.
        private Label BuildPp4Name(VisualElement first, float u)
        {
            var label = P4Text(first, "", 13, P4Ink, P4Tone.Text, true);
            label.style.marginRight = 3 * u;
            label.style.flexShrink = 1;
            label.style.minWidth = 0;
            label.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap);
            label.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Ellipsis);
            label.style.overflow = _hidden;
            return label;
        }

        private void BuildPp4Row(Pp4View v, int index)
        {
            float u = v.Unit;
            var r = v.Rows[index] = new Pp4Row { Even = (index & 1) != 0 };
            var row = r.Root = P4Box(v.Starters, v.RowH, true, 10 * u);
            row.style.paddingLeft = 7 * u;
            row.style.borderLeftWidth = 3 * u;
            row.style.borderBottomWidth = u; P4Paint(row, new Color(1, 1, 1, .05f), P4Tone.Divider);
            var tile = r.Tile = new Pp4Tile { Root = row, TableRow = true };
            P4Click(row, () => P4Select(v, tile));
            var enter = DelegateSupport.ConvertDelegate<EventCallback<PointerEnterEvent>>(InFmCost.Bind<PointerEnterEvent>(_ =>
                { r.Hot = true; P4RowColour(r); }));
            var leave = DelegateSupport.ConvertDelegate<EventCallback<PointerLeaveEvent>>(InFmCost.Bind<PointerLeaveEvent>(_ =>
                { r.Hot = false; P4RowColour(r); }));
            row.RegisterCallback(enter, TrickleDown.NoTrickleDown);
            row.RegisterCallback(leave, TrickleDown.NoTrickleDown);
            _ppBenchCbs.Add(enter); _ppBenchCbs.Add(leave);

            for (int c = 0; c < _ppColCount; c++)
            {
                switch (_ppColLayout[c])
                {
                    case PpColKind.Pos:
                        r.No = tile.No = P4Text(row, "", 11.5f, P4Assist, true, true);
                        r.No.style.width = 32 * u;
                        r.No.style.height = 18 * u;
                        r.No.style.marginRight = (P4PosW - 32) * u;
                        break;
                    case PpColKind.Name:
                        // The photo and its fallback sit inside one ring. The separate
                        // numeric column stays reorderable, without a second indicator.
                        var holder = _ppColCond ? (r.Ring = MakePpRingElement(P4RingW * u, out r.RingArc))
                            : P4Box(row, P4RingW * u);
                        if (_ppColCond) row.Add(holder);
                        holder.style.width = P4RingW * u;
                        holder.style.marginRight = 6 * u;
                        holder.style.alignItems = Align.Center;
                        holder.style.justifyContent = Justify.Center;
                        var face = r.Face = P4Box(holder, 23 * u);
                        face.style.width = 23 * u;
                        face.style.overflow = _hidden;
                        face.style.justifyContent = Justify.Center;
                        face.style.backgroundColor = new StyleColor(P4Edge);
                        Round(face, 11.5f * u);
                        r.Initials = P4Text(face, "", 11.5f, P4Muted, true, true);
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
                        r.Summary = P4Text(second, "", 11.5f, P4Grey, P4Tone.Dim);
                        P4Grow(r.Summary);
                        r.Summary.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.NoWrap);
                        r.Summary.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Ellipsis);
                        r.Summary.style.overflow = _hidden;
                        break;
                    case PpColKind.Ga:
                        if (_ppColGoal) r.Goal = BuildPp4Counter(row);
                        if (_ppColAst) r.Assist = BuildPp4Counter(row, true);
                        break;
                    case PpColKind.Body:
                        r.Body = P4Text(row, "", 11.5f, PpRedRing, P4Tone.Alert, true, true);
                        r.Body.style.width = P4BodyW * u;
                        break;
                    case PpColKind.Cond:
                        r.Cond = P4Text(row, "", 12, P4Muted, P4Tone.Dim, true, true);
                        r.Cond.style.width = P4StatW * u;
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
            field.style.backgroundColor = new StyleColor(P4Rgb(0x0e2a34));
            for (int stripe = 0; stripe < 5; stripe += 2)
            {
                var strip = P4Box(field, v.FieldH / 5);
                strip.style.position = Position.Absolute;
                strip.style.left = strip.style.right = 0;
                strip.style.top = stripe * v.FieldH / 5;
                strip.style.backgroundColor = new StyleColor(P4Rgb(0x123541));
            }
            var chalk = P4Rgb(0x42707a);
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
            v.PitchNotice = P4Text(field, "공 소유 시 선수 위치를 확인할 수 없습니다", 12, P4Muted, true, true);
            v.PitchNotice.style.backgroundColor = new StyleColor(Set51.Sub);
            v.PitchNotice.style.height = 32 * u;
            v.PitchNotice.style.position = Position.Absolute;
            v.PitchNotice.style.left = v.PitchNotice.style.right = 0;
            v.PitchNotice.style.top = v.FieldH * .5f - 16 * u;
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
            if (_ppColCond)
            {
                tile.Ring = MakePpRingElement(30 * u, out tile.Arc);
                tile.Ring.style.alignItems = Align.Center;
                tile.Ring.style.justifyContent = Justify.Center;
                dock.Add(tile.Ring);
            }
            tile.No = P4Text(tile.Ring ?? dock, "", 13, Color.white, true, true);
            tile.No.enableRichText = true;
            float diameter = (tile.Ring == null ? 30 : 24) * u;
            tile.No.style.width = tile.No.style.height = diameter;
            Round(tile.No, .5f * diameter);
            P4Chip(tile, dock, true);
            tile.Rating.style.position = Position.Absolute;
            tile.Rating.style.top = 0;
            tile.Rating.style.left = new StyleLength(Length.Percent(50));
            tile.Rating.style.marginLeft = 10 * u;
            tile.Name = P4Text(tile.Root, "", 11.5f, P4Ink, P4Tone.Text, true, true);
            tile.Name.style.maxWidth = new StyleLength(Length.Percent(98));
            P4Paint(tile.Name, Set51.Sub, P4Tone.Surface);
            tile.Name.style.height = 16 * u;
            tile.Name.style.marginTop = tile.Name.style.marginBottom = 2 * u;
            Pad(tile.Name, 4 * u, 0);
            Round(tile.Name, 3 * u);
            P4Click(tile.Root, () => P4Select(v, tile));
        }

        private void BuildPp4Bench(Pp4View v, VisualElement parent)
        {
            float u = v.Unit;
            v.BenchBody = P4Box(parent, 119 * u, false, 10 * u);
            var summary = P4Box(v.BenchBody, 65 * u, true);
            P4Paint(summary, Set51.Head, P4Tone.Cell);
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
                P4Paint(initial, Set51.Cell, P4Tone.Cell);
                Round(initial, 4 * u);
            }
            v.More = P4Text(names, "", 11.5f, P4Grey, P4Tone.Muted);

            // The pitch and bench share the same, live substitution strip.
            var strip = v.SwapStrip = P4Box(parent, 30 * u, true, 10 * u);
            P4Paint(strip, Set51.Cell, P4Tone.Cell);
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
                patch.style.backgroundColor = new StyleColor(P4Legend(i));
                Round(patch, 2 * u);
                P4Text(item, tiers[i], 11.5f, P4Muted, P4Tone.Dim);
            }
        }

        private IEnumerable<(string Piece, string Op)> RefreshPp4(PpData d)
        {
            var det = d.Detail;
            int total = d.Total;
            bool viewHome = d.ViewHome, viewOurs = d.ViewOurs;
            var v = _pp4;
            string left = viewHome ? d.Home : d.Away;
            SetPpText(v.Home, ref v.HomeCache, left);
            UpdatePpMinute(d.Min);
            var crest = _ppCrestTex[viewHome ? 0 : 1];
            if (!ReferenceEquals(crest, v.CrestTex))
            {
                v.CrestTex = crest;
                if (crest != null) SetPicture(v.Logo, crest);
                P4Show(v.Logo, crest != null);
                P4Show(v.Crest, crest == null);
            }
            if (crest == null) SetPpText(v.Crest, ref v.Letter, PpCrestLetter(left));
            BindPp4Ticker(v, d.Last.Home == viewHome ? d.Last : default, d.Ticker);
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
                foreach (var step in BindPp4Pitch(v, d)) yield return step;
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
            if (v.Tab != 0) SetPpText(v.Columns, ref v.SideCaptionCache, v.Tab == 1 ? (d.PitchCaption ?? "공 소유 시") : swaps);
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
            bool table = v.Tab == 0 && v.TableRows > 0;
            float detail = v.OpenRow >= 0 ? v.DetailH : 0f;
            float natural = Mathf.Min(table ? v.BaseRowH * v.TableRows + detail : v.ScrollH, room);
            float h = Mathf.Clamp((v.FixedH + natural) * _mvPp.HeightRatio - v.FixedH,
                Mathf.Min(natural, (P4RowH + P4DrawerH) * v.Unit), room);
            if (table)
            {
                // Give spare height to the actual rows. Keep the 30px photo ring,
                // the two baselines and the open drawer intact, then scroll the rest.
                float rowH = Mathf.Clamp(v.BaseRowH + (h - natural) / v.TableRows, 32f * v.Unit, 48f * v.Unit);
                if (rowH != v.RowH)
                {
                    v.RowH = rowH;
                    foreach (var row in v.Rows)
                        if (row != null) row.Root.style.height = rowH;
                }
                v.ScrollH = rowH * v.TableRows + detail;
                h = Mathf.Min(h, v.ScrollH);
                float top = (v.OpenRow + 1) * rowH;
                if (v.OpenRow >= 0 && v.DetailTop != top)
                {
                    v.DetailTop = top;
                    v.Detail.style.top = top;
                    v.Reveal = true;
                }
            }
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
            if (tile.Ring != null) ApplyPpFitnessRing(tile.Ring, ref tile.RingKey, p.Cond, tile.Arc);
            bool changed = tile.LastRating != p.Rating;
            tile.LastRating = p.Rating;
            if (tile.Rating == null) return;
            // FM may deliver an updated palette while the numerical score stays put.
            if (!tile.TableRow) P4Rate(tile, false);
            if (!changed) return;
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
            int openRow = -1;
            bool narrow = v.Width < (_ppColBody ? 380f : 337f) * v.Unit;
            for (int i = 0; i < v.Rows.Length; i++)
            {
                var r = v.Rows[i];
                bool visible = i < total;
                if (r.Visible != visible)
                {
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
                bool expand = openRow < 0 && v.Expanded != null && v.Expanded == p.Name + "|" + p.No;
                if (expand) openRow = i;
                bool dim = p.SubbedOff || p.Red;
                int when = left ? P4Off(p) : P4On(index, p);
                var marks = d.Marks[index];
                var stats = expand ? new Pp4DetailStamp(p.Shots, p.OnTarget, p.Xg, p.Passes, p.PassesOk, p.Aerial, p.AerialOk) : default;
                Color rateBg = default, rateFg = default;
                if (r.Rating != null) ResolvePpRatingChipColours(p.Rating, out rateBg, out rateFg);
                var key = new Pp4Stamp(p.Name, p.No, d.Display[index], pos, d.Summary[index], d.Word[index],
                    p.Cond, _ppColCond && p.Cond > 0 ? PackPpColor32(PpCondColour(p.Cond)) : 0, p.Rating,
                    PackPpColor32(rateBg), PackPpColor32(rateFg), p.Goals, p.Assists,
                    when, left, p.Red, p.Yellow, p.Red ? marks.Red : marks.Yellow, p.Injured, dim, expand, narrow, stats);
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
            P4Show(v.Detail, openRow >= 0);
            if (openRow < 0) v.Expanded = null;
            v.TableRows = total; v.OpenRow = openRow;
            v.ScrollH = total * v.RowH + (openRow >= 0 ? v.DetailH : 0);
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
            if (r.Cond != null && old?.Cond != key.Cond)
                SetPpText(r.Cond, ref r.CondCache, d.Fitness[index]);
            if (r.Ring != null && (old?.Cond != key.Cond || old?.Ring != key.Ring))
                ApplyPpFitnessRing(r.Ring, ref r.RingKey, p.Cond, r.RingArc);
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
            SetPpText(r.Summary, ref r.SummaryCache, d.Summary[index]);
        }

        private void BindPp4Badges(Pp4View v, Pp4Row r, int i, in Pp4Stamp key)
        {
            var p = _ppBuf[v.Order[i]];
            var old = r.Stamp;
            bool left = key.Left;
            int when = key.When;
            // Preserve the card and direction on a busy line. Omit only
            // their minutes if there would be little room for the name.
            bool compact = key.Narrow || p.Injured ||
                r.Tile.NameCache?.Length > 12 || ((p.Red || p.Yellow) && (left || when > 0));
            bool hasSub = left || when > 0;
            if (old == null || (old.Value.Left || old.Value.When > 0) != hasSub) P4Show(r.Sub, hasSub);
            if (hasSub && (old == null || old.Value.Narrow != key.Narrow || old.Value.Left != left || old.Value.When != when || old.Value.Display != key.Display ||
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
            SetPpText(v.SubTime, ref v.SubTimeCache, (latest > 0 ? latest + "′ " : "") + (pair ? "교체" : "교체된 선수 보기"));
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

        private IEnumerable<(string Piece, string Op)> BindPp4Pitch(Pp4View v, PpData d)
        {
            // Spatial order comes from FM's IP slots, never the table's grouping,
            // current sort order, nominal player position or the OOP formation.
            static int Side(string p) => p is "DL" or "WBL" or "ML" or "AML" ? -1 :
                p is "DR" or "WBR" or "MR" or "AMR" ? 1 : 0;
            int total = d.PitchReady ? d.Total : 0;
            Array.Clear(v.Lanes);
            Array.Fill(v.Lane, -1);
            for (int i = 0; i < total; i++)
            {
                int lane = d.PitchSlot[i] switch
                {
                    "GK" => 5, "DL" or "DR" or "DC" or "SW" => 4,
                    "WBL" or "WBR" or "DM" => 3, "ML" or "MR" or "MC" => 2,
                    "AML" or "AMR" or "AMC" => 1, "ST" => 0, _ => -1
                };
                if (lane < 0) continue;
                v.Lane[i] = lane;
                v.Lanes[lane]++;
            }
            int rows = 0;
            for (int i = 0; i < v.Lanes.Length; i++)
                if (v.Lanes[i] > 0) v.LaneRow[i] = rows++;
            float u = v.Unit;
            int t = 0;
            for (int i = 0; i < total; i++)
            {
                int lane = v.Lane[i];
                if (lane < 0) continue;
                int n = v.Lanes[lane], k = 0, side = Side(d.PitchSlot[i]);
                bool hasLeft = false, hasRight = false;
                for (int j = 0; j < total; j++)
                {
                    if (v.Lane[j] != lane) continue;
                    int other = Side(d.PitchSlot[j]);
                    hasLeft |= other < 0; hasRight |= other > 0;
                    if (other < side || (other == side && j < i)) k++;
                }
                // Preserve side lanes in asymmetric shapes (e.g. a lone RWB).
                if (hasLeft || hasRight)
                {
                    if (!hasLeft) { ++n; ++k; }
                    if (!hasRight) ++n;
                    if (n == 2) { ++n; if (side > 0) ++k; }
                }
                var tile = v.Pitch[t++];
                P4Show(tile.Root, true);
                float inset = n == 2 ? 15 : 1;
                float width = (100 - 2 * inset) / n;
                bool narrow = n >= 5 || n >= 4 && (v.Width < 337 * u || v.FieldH + 50 * u > Pp4Room() / _mvPp.Pp4Scale - v.FixedH);
                var geometry = (n, k, v.LaneRow[lane], rows, narrow);
                if (tile.Geometry != geometry)
                {
                    tile.Geometry = geometry;
                    tile.Root.style.width = new StyleLength(Length.Percent(width));
                    tile.Root.style.left = new StyleLength(Length.Percent(inset + width * k));
                    tile.Root.style.top = (8 + (v.LaneRow[lane] + .5f) * 350 / rows - 26.5f) * u;
                    tile.Rating.style.marginLeft = (narrow ? 2 : 10) * u;
                    tile.Event.style.marginRight = (narrow ? 10 : 14) * u;
                }
                var p = _ppBuf[i];
                BindPp4Tile(tile, p, true, lane == 5);
                bool caution = _ppColCard && p.Yellow;
                bool goal = _ppColGoal && p.Goals > 0;
                bool assist = _ppColAst && p.Assists > 0;
                string mark = caution ? "" : goal ? p.Goals + "골" : assist ? "도움" : P4On(i, p) > 0 ? "↑" : null;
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
        }
    }
}
