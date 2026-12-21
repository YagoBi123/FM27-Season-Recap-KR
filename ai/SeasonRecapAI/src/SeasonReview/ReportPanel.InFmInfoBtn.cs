using System;
using System.Collections.Generic;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        private static readonly float[] DeskGameWidths = { 42, 22, 0, 50, 0, 22 };
        private static readonly float[] DeskTableWidths = { 26, 20, 0, 44, 44, 44 };

        private sealed class DeskLabel
        {
            internal Label Box;
            internal Color Ink;
            private string _value;
            internal void Set(string value)
            {
                if (_value == value) return;
                Box.text = _value = value ?? "";
            }
            internal void Tint(Color colour)
            {
                if (Ink == colour) return;
                Box.style.color = Ink = colour;
            }
        }

        // Release the whole group, including callback roots, when its document is dropped.
        private sealed class InfoView
        {
            internal readonly List<object> Callbacks = new();
            internal float Unit, Width, BodyHeight;
            internal int GridCount;
            internal bool Ready, DataChanged = true;
            internal int State = -1;
            internal InFmLook Look, CapLook;
            internal Color HomeBar, AwayBar;
            internal string HomeHex, AwayHex;
            internal bool ClubsReady, MineHome;
            internal VisualElement Header, MetricPage, GridPage, NotePage, Tabs, Band, Face, Plot;
            internal DeskLabel Clock, Title, Home, Away, Score, Strip, NoteTitle, Lead, Detail, Legend, Badge, Initial, Message;
            internal readonly DeskLabel[] Tab = new DeskLabel[5];
            internal readonly DeskLabel[] StatH = new DeskLabel[4], StatA = new DeskLabel[4], StatK = new DeskLabel[4];
            internal readonly float[] Split = { -2, -2, -2, -2 };
            internal readonly VisualElement[] Rail = new VisualElement[4], Fill = new VisualElement[4];
            internal readonly VisualElement[] Rows = new VisualElement[6];
            internal readonly DeskLabel[,] Cell = new DeskLabel[6, 6];
            internal readonly bool[] GridOn = new bool[6], Marked = new bool[6];
            internal bool? GridGames;
            internal readonly VisualElement[] Sample = new VisualElement[12], A = new VisualElement[12], B = new VisualElement[12];
            internal int StoryRevision = -1, PortraitRetries;
            internal readonly IpSlot Player = new();
            internal Texture2D Portrait;
            internal string FullCaption, Heading, Minute;
            internal bool Pinned;
            internal string[] Lines;
            internal bool? Urgent;
            internal bool CapAlone;
        }

        // PieceLook falls back to the worn set for info. A separate assistant skin
        // can tint its band without changing the rest of the window.
        private void RefreshDeskLook(InfoView d)
        {
            var cap = PieceLook("cap");
            if (cap.Id != d.CapLook.Id || cap.Bg != d.CapLook.Bg)
            {
                d.CapLook = cap;
                d.Band.style.backgroundColor = cap.Cell;
                d.Face.style.backgroundColor = cap.Bg;
                d.Initial.Tint(cap.Accent);
                d.Message.Tint(cap.Text);
                d.Urgent = null;
                d.FullCaption = null;
            }
            var look = _infoOn ? PieceLook("info") : cap;
            if (look.Id == d.Look.Id && look.Bg == d.Look.Bg) return;
            d.Look = look;
            _infoCard.style.backgroundColor = look.Bg;
            d.Tabs.style.backgroundColor = look.Head;
            d.Header.style.backgroundColor = d.CapAlone ? Color.clear : look.Head;
            d.Clock.Box.style.backgroundColor = look.Accent;
            d.Clock.Tint(P4Contrast(look.Accent));
            d.Title.Tint(look.HeadText);
            d.Score.Tint(look.Text);
            d.Strip.Box.style.backgroundColor = look.Cell;
            d.Strip.Tint(look.Accent);
            d.NoteTitle.Tint(look.Accent);
            d.Lead.Tint(look.Text);
            d.Detail.Tint(look.Dim);
            d.Legend.Tint(look.Dim);
            for (int i = 0; i < d.Rows.Length; i++)
            {
                d.Rows[i].style.borderBottomColor = look.Divider;
                if (d.Marked[i]) d.Rows[i].style.backgroundColor = look.Cell;
                d.Cell[0, i].Tint(look.Dim);
            }
            for (int i = 0; i < d.Rail.Length; i++)
            {
                d.StatH[i].Tint(look.Text);
                d.StatA[i].Tint(look.Text);
                d.StatK[i].Tint(look.Dim);
            }
            _mvInfo.TintDeskControls(look.Accent);
            if (d.ClubsReady)
            {
                d.ClubsReady = false;
                RefreshDeskClubs(d, d.HomeHex, d.AwayHex, d.MineHome);
            }
            d.DataChanged = true;
        }

        // club-col-v1 supplies normalized FM PrimaryColour. Use the web clubTheme
        // bar adjustments for dark and neutral colours, then check this set's panel.
        private static Color DeskBar(string hex, bool home, Color bg, bool light)
        {
            Color c = BoardColor(hex, Color.clear);
            float lum = RelLum(c);
            if (home)
            {
                if (c.a == 0 || c == P4Rgb(0x7a1f3d) || c == P4Rgb(0x6d1a26)) c = P4Rgb(0xc2384a);
                else if (lum < .015f) c = P4Rgb(0x7c8596);
                else if (lum > .45f && Math.Max(c.r, Math.Max(c.g, c.b)) - Math.Min(c.r, Math.Min(c.g, c.b)) < 18 / 255f)
                    c = P4Rgb(0x949fb1);
                else if (lum < .09f) c = Color.Lerp(c, Color.white, .28f);
            }
            else if (c.a == 0 || c == P4Rgb(0x4a5568)) c = P4Rgb(0x6a6f78);
            else if (lum < .07f) c = Color.Lerp(c, Color.white, .32f);
            return EnsureContrast(c, bg, 3f, light);
        }

        private static void RefreshDeskClubs(InfoView d, string home, string away, bool mineHome)
        {
            if (d.ClubsReady && home == d.HomeHex && away == d.AwayHex && mineHome == d.MineHome) return;
            d.HomeHex = home;
            d.AwayHex = away;
            d.MineHome = mineHome;
            d.ClubsReady = true;
            var bg = d.Look.Bg;
            bool light = d.Look.Light;
            var h = d.HomeBar = DeskBar(home, true, bg, light);
            var a = DeskBar(away, false, bg, light);
            // Keep home primary and separate near-identical club colours.
            if (Math.Abs(h.r - a.r) + Math.Abs(h.g - a.g) + Math.Abs(h.b - a.b) < .38f)
                a = EnsureContrast(Color.Lerp(a, light ? Color.black : Color.white, .58f), bg, 3f, light);
            if (Math.Abs(h.r - a.r) + Math.Abs(h.g - a.g) + Math.Abs(h.b - a.b) < .38f)
                a = light ? P4Rgb(0x64748b) : P4Rgb(0x8796ab);
            d.AwayBar = a;
            d.Home.Tint(EnsureContrast(h, bg, 4.5f, light));
            d.Away.Tint(EnsureContrast(a, bg, 4.5f, light));
            for (int i = 0; i < d.Fill.Length; i++)
            {
                d.Fill[i].style.backgroundColor = h;
                d.Split[i] = -2; // An unchanged percentage can have a different away colour.
            }
            d.StoryRevision = -1;
            d.DataChanged = true;
        }

        private static void DeskShow(VisualElement e, bool show) => e.style.display = show ? DisplayStyle.Flex : DisplayStyle.None;
        private static VisualElement DeskBox(VisualElement parent, float h = 0, bool row = false)
        {
            var v = new VisualElement { pickingMode = PickingMode.Ignore };
            if (row)
            {
                v.style.flexDirection = FlexDirection.Row;
                v.style.alignItems = Align.Center;
            }
            v.style.flexShrink = 0;
            if (h > 0) v.style.height = h;
            parent.Add(v);
            return v;
        }

        private static void DeskGrow(VisualElement element)
        {
            element.style.flexBasis = 0;
            element.style.flexGrow = 1;
            element.style.minWidth = 0;
        }

        private DeskLabel DeskText(VisualElement parent, float size, Color colour, bool bold = true,
            TextAnchor anchor = TextAnchor.MiddleCenter, bool wrap = false)
        {
            var label = GoalLabel("", Mathf.Max(12.5f / PpPanelScale(), size * _desk.Unit), colour, bold);
            label.enableRichText = false;
            label.style.unityTextAlign = anchor;
            if (wrap) label.style.whiteSpace = WhiteSpace.Normal;
            parent.Add(label);
            return new DeskLabel { Box = label, Ink = colour };
        }

        private void DeskPick(VisualElement element, int page)
        {
            element.pickingMode = PickingMode.Position;
            var down = DelegateSupport.ConvertDelegate<EventCallback<PointerDownEvent>>(
                InFmCost.Bind<PointerDownEvent>(_ => _deskAsk = page < 0 ? _infoPage : page));
            element.RegisterCallback(down, TrickleDown.TrickleDown);
            _desk.Callbacks.Add(down);
        }

        private void BuildInFmInfo()
        {
            if (!_infoOn && !_capOn) return;
            try { WarmInfoDesk(); }
            catch (Exception e)
            {
                OnInFmPieceError("info", e, DateTime.UtcNow, ref _infoBroken, ref _infoErrMatch, ref _infoErrCount, ref _infoRetryAt);
                HideInFmInfo("build");
            }
        }

        // Kick-off and late join use the same hidden iterator and the shared two-ms budget.
        private bool WarmInfoDesk()
        {
            if (_desk?.Ready == true) return true;
            if (_infoObject == null && _deskSteps == null && !PrepareInFmDocument("info")) return false;
            if (_deskSteps == null)
            {
                _infoCreateMs = 0;
                _deskSteps = DeskSteps();
            }
            if (!BuildSlice(ref _deskSteps, "info", "prepare", ref _infoCreateMs)) return false;
            _desk.Ready = true;
            _infoNextData = _deskNextPaint = default;
            return true;
        }

        private IEnumerator<(string Piece, string Op)> DeskSteps()
        {
            VisualElement root;
            using (var draft = new PendingDocument())
            {
                foreach (string phase in CreateDocumentSteps(OwnName + "InFmInfo", 2.02f, draft))
                    yield return ("info", phase);
                (_infoObject, root, _) = draft.Take(out _infoSettings);
            }
            _infoBuiltPlace = null;
            root.pickingMode = PickingMode.Ignore;
            var d = _desk = new InfoView { Unit = DeskUnit, Look = PieceLook(_infoOn ? "info" : "cap"), CapLook = PieceLook("cap") };
            float u = d.Unit;
            yield return ("info", "CreateDocument");
            _infoHolder = DeskBox(root);
            _infoHolder.style.position = Position.Absolute;
            _infoCard = DeskBox(_infoHolder);
            _infoCard.style.width = d.Width = 352 * u;
            _infoCard.style.overflow = _hidden;
            _infoCard.style.backgroundColor = d.Look.Bg;
            Round(_infoCard, 9 * u);
            DeskShow(_infoCard, false);
            var header = d.Header = DeskBox(_infoCard, 32 * u, true);
            header.style.backgroundColor = d.Look.Head;
            Pad(header, 10 * u, 0);
            d.Clock = DeskText(header, 17, P4Contrast(d.Look.Accent));
            var clock = d.Clock.Box;
            clock.style.minWidth = 46 * u;
            clock.style.flexShrink = 0;
            clock.style.height = 24 * u;
            clock.style.marginRight = 9 * u;
            clock.style.backgroundColor = d.Look.Accent;
            Pad(clock, 6 * u, 0);
            Round(clock, 4 * u);
            d.Title = DeskText(header, 15, d.Look.HeadText, true, TextAnchor.MiddleLeft);
            DeskGrow(d.Title.Box);
            yield return ("info", "Header");

            d.MetricPage = DeskBox(_infoCard);
            DeskPick(d.MetricPage, -1);
            Pad(d.MetricPage, 14 * u, 0f);
            var matchup = DeskBox(d.MetricPage, 28 * u, true);
            d.Home = DeskText(matchup, 15, d.Look.Text, true, TextAnchor.MiddleLeft);
            d.Score = DeskText(matchup, 16, d.Look.Text);
            d.Away = DeskText(matchup, 15, d.Look.Text, true, TextAnchor.MiddleRight);
            DeskGrow(d.Home.Box);
            DeskGrow(d.Away.Box);
            d.Score.Box.style.minWidth = 66 * u;
            yield return ("info", "Clubs");
            for (int i = 0; i < 4; i++)
            {
                var block = DeskBox(d.MetricPage, 30 * u);
                var line = DeskBox(block, 24 * u, true);
                d.StatH[i] = DeskText(line, 16, d.Look.Text, true, TextAnchor.MiddleLeft);
                d.StatK[i] = DeskText(line, 14, d.Look.Dim);
                d.StatA[i] = DeskText(line, 16, d.Look.Text, true, TextAnchor.MiddleRight);
                DeskGrow(d.StatH[i].Box);
                DeskGrow(d.StatA[i].Box);
                yield return ("info", "StatValues");
                d.Rail[i] = DeskBox(block, 4 * u);
                d.Rail[i].style.marginTop = u;
                d.Rail[i].style.overflow = _hidden;
                d.Fill[i] = DeskBox(d.Rail[i], 4 * u);
                Round(d.Rail[i], 2 * u);
                yield return ("info", "StatBar");
            }
            d.GridPage = DeskBox(_infoCard, 148 * u);
            DeskPick(d.GridPage, -1);
            for (int i = 0; i < 6; i++)
            {
                var row = d.Rows[i] = DeskBox(d.GridPage, 0, true);
                Pad(row, 8 * u, 0);
                if (i == 0) row.style.height = 23 * u;
                else DeskGrow(row);
                row.style.borderBottomWidth = u;
                row.style.borderBottomColor = d.Look.Divider;
                DeskShow(row, false);
                yield return ("info", "GridRow");
                for (int j = 0; j < 6; j++)
                {
                    var cell = d.Cell[i, j] = DeskText(row, i == 0 ? 14 : 15, i == 0 ? d.Look.Dim : d.Look.Text, j != 4);
                    cell.Box.style.flexShrink = 0;
                    cell.Box.style.minWidth = 0;
                    yield return ("info", "GridCell");
                }
            }
            d.NotePage = DeskBox(_infoCard);
            DeskPick(d.NotePage, -1);
            Pad(d.NotePage, 14 * u, 10 * u);
            d.NotePage.style.minHeight = 118 * u;
            d.NotePage.style.justifyContent = Justify.Center;
            d.NoteTitle = DeskText(d.NotePage, 14, d.Look.Accent, true, TextAnchor.MiddleLeft, true);
            var byline = DeskBox(d.NotePage, 0, true);
            byline.style.marginTop = byline.style.marginBottom = 5 * u;
            d.Player.ImgEl = DeskBox(byline, 44 * u);
            d.Player.ImgEl.style.width = 36 * u;
            d.Player.ImgEl.style.marginRight = 8 * u;
            Round(d.Player.ImgEl, 5 * u);
            DeskShow(d.Player.ImgEl, false);
            d.Lead = DeskText(byline, 18, d.Look.Text, true, TextAnchor.MiddleLeft, true);
            DeskGrow(d.Lead.Box);
            d.Detail = DeskText(d.NotePage, 15, d.Look.Dim, false, TextAnchor.MiddleLeft, true);
            yield return ("info", "Note");
            d.Plot = DeskBox(d.NotePage, 32 * u, true);
            d.Plot.style.marginTop = 5 * u;
            d.Plot.style.alignItems = Align.FlexEnd;
            for (int i = 0; i < 12; i++)
            {
                var pair = d.Sample[i] = DeskBox(d.Plot, 32 * u, true);
                pair.style.alignItems = Align.FlexEnd;
                pair.style.marginRight = 3 * u;
                DeskGrow(pair);
                d.A[i] = DeskBox(pair);
                d.B[i] = DeskBox(pair);
                DeskGrow(d.A[i]); DeskGrow(d.B[i]);
                yield return ("info", "NoteSample");
            }
            d.Legend = DeskText(d.NotePage, 14, d.Look.Dim, true, TextAnchor.MiddleLeft, true);
            d.Tabs = DeskBox(_infoCard, 26 * u, true);
            d.Tabs.style.backgroundColor = d.Look.Head;
            for (int i = 0; i < DeskTabs.Length; i++)
            {
                var tab = d.Tab[i] = DeskText(d.Tabs, 14, d.Look.Dim);
                DeskGrow(tab.Box);
                tab.Box.style.height = 26 * u;
                DeskPick(tab.Box, i);
                yield return ("info", "Tab");
            }
            d.Strip = DeskText(_infoCard, 14, d.Look.Accent);
            d.Strip.Box.style.height = 30 * u;
            d.Strip.Box.style.backgroundColor = d.Look.Cell;
            yield return ("info", "Strip");
            foreach (var step in DeskCaptionSteps(d)) yield return step;
            // Use the shared mover even when the old thin-header preference is set.
            _mvInfo.AttachHeader(this, header, _infoHolder, _infoCard, d.Look,
                _infoPlace == "tr", 24, 106, d.Width, _ => _deskNextPaint = default);
            _mvInfo.SizeDeskControls(u);
            yield return ("info", "AttachHeader");
            _mvInfo.BindReflow(352 * u, 148 * u, (w, h) =>
            {
                d.Width = Mathf.Max(330 * u, w);
                _infoCard.style.width = d.Width;
                float body = Mathf.Max(148 * u, h);
                d.BodyHeight = body;
                d.GridPage.style.height = DeskGridHeight(d);
                d.State = -1;
                d.MetricPage.style.height = body;
                d.MetricPage.style.justifyContent = Justify.SpaceAround;
                d.FullCaption = null;
                _deskNextPaint = default;
            });
            RepositionDesk();
            yield return ("info", "Fit");
        }

        private static float DeskGridHeight(InfoView d) =>
            d.BodyHeight * (d.GridCount switch { 1 => 65, 2 => 95, 3 => 125, _ => 148 }) / 148f;

        private sealed partial class InFmMover
        {
            internal void TintDeskControls(Color edge)
            {
                void Tint(VisualElement button)
                {
                    if (button == null) return;
                    var s = button.style;
                    s.borderTopColor = s.borderBottomColor = s.borderLeftColor = s.borderRightColor = edge;
                }
                edge.a = .85f;
                Tint(_gearBtn); Tint(_minBtn); Tint(_xBtn);
            }

            internal void SizeDeskControls(float unit)
            {
                void Fit(VisualElement button)
                {
                    if (button == null) return;
                    button.style.width = button.style.height = 23 * unit;
                    button.style.fontSize = 17 * unit;
                }
                Fit(_gearBtn); Fit(_minBtn); Fit(_xBtn);
            }

            internal void SeatDesk(float x, float y, bool right, bool changed)
            {
                if (HasCustomPos || _dragging || (!changed && _defX == x && _defY == y)) return;
                UseRight = right;
                _defX = x;
                _defY = y;
                ApplyPlace();
            }
        }

        private void RepositionDesk()
        {
            if (_desk == null || _mvInfo.Placing) return;
            if (_mvInfo.HasCustomPos) { _infoBuiltPlace = _infoPlace; return; }
            float k = PpPanelScale(), sw = Screen.width / k, sh = Screen.height / k;
            float w = _desk.Width * _mvInfo.R3Zoom;
            float x = PpPx(24f), y = PpPx(106f);
            if (_infoPlace == "tc") x = Mathf.Max(0f, (sw - w) / 2f);
            if (_infoPlace == "bl") y = Mathf.Max(y, sh - PpPx(144) - 298 * _desk.Unit * _mvInfo.R3Zoom);
            if (_infoPlace == "tr" && _ppVisible && _ppBoard != null)
            {
                Rect p = _ppBoard.worldBound;
                if (p.height > 0 && p.yMax > y && p.xMax > sw - x - w && p.xMin < sw - x)
                {
                    float beside = sw - p.xMin + 12 * _desk.Unit;
                    if (beside + w <= sw) x = beside;
                }
            }
            _mvInfo.SeatDesk(x, y, _infoPlace == "tr", _infoBuiltPlace != _infoPlace);
            _infoBuiltPlace = _infoPlace;
        }

        private static readonly string[][] InfoClubSuffix = {
            new[] { " 유나이티드", " U" }, new[] { " United", " Utd" }, new[] { " 시티", "" }, new[] { " City", "" },
            new[] { " 타운", "" }, new[] { " Town", "" }, new[] { " 로버스", "" }, new[] { " Rovers", "" },
            new[] { " 애슬레틱", "" }, new[] { " Athletic", "" }, new[] { " 앨비언", "" }, new[] { " Albion", "" },
            new[] { " 카운티", "" }, new[] { " County", "" }, new[] { " 원더러스", "" }, new[] { " Wanderers", "" },
            new[] { " 호트스퍼", "" }, new[] { " Hotspur", "" }, new[] { " FC", "" } };
        private static string DeskName(string team, float room)
        {
            string name = InfoClub(team);
            float width = 0;
            foreach (char c in name) width += c >= 128 ? 1.02f : c == ' ' ? .4f : .72f;
            return width <= room ? name : Short3Club(name);
        }

        private static string InfoClub(string club)
        {
            if (string.IsNullOrWhiteSpace(club)) return "?";
            string c = club.Trim();
            foreach (var suffix in InfoClubSuffix)
                if (c.Length > suffix[0].Length + 1 && c.EndsWith(suffix[0], StringComparison.Ordinal))
                    return c.Substring(0, c.Length - suffix[0].Length) + suffix[1];
            return c;
        }
    }
}
