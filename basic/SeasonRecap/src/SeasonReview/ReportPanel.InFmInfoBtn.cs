using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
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

        private sealed class InfoView
        {
            internal float Unit, Width, BoardWidth, BoardK, CapK, CapStretch;
            internal bool Ready, DataChanged = true, ClubsReady, MineHome, NoFace;
            internal bool? StatsFold; internal bool SheetOn; internal float SheetH;   // stats-sheet-v1
            internal InFmLook Look, CapLook, BoardLook;
            internal Color HomeBar, AwayBar;
            internal string HomeHex, AwayHex, Minute;
            internal VisualElement Header, MetricPage;
            internal DeskLabel Clock, Title, Home, Away, Score;
            internal readonly DeskLabel[] StatH = new DeskLabel[4], StatA = new DeskLabel[4], StatK = new DeskLabel[4];
            internal readonly float[] Split = { -2, -2, -2, -2 };
            internal readonly VisualElement[] Rail = new VisualElement[4], Fill = new VisualElement[4];
            internal readonly StripView Strip = new();
            internal readonly IpSlot Player = new();
            internal int StoryRevision = -1, PortraitRetries;
            internal VisualElement Band, Face, CaptionDock, SoloDock;
            internal DeskLabel Initial, Speaker, Message, SoloFold;
            internal Texture2D Portrait, ConceptHead, ConceptBody; internal string ConceptKey; internal VisualElement ConceptFrame;
            internal bool CaptionShown, AtBottom, Attached, Urgent;
            internal float CaptionWidth, CaptionHeight, CaptionMin, CaptionLine;
            internal string FullCaption, CaptionMinute;
            internal string[] Lines;
            internal int CaptionPage = -1;
        }

        // info-ground-v1 (PC 12-23): the light of the pitch and the stands came through the plate and the grey names were hard to read.
        private static Color InfoGround(in InFmLook look) { var c = look.Bg; c.a = Mathf.Max(c.a, .985f); return c; }

        private void RefreshDeskLook(InfoView d)
        {
            var cap = PieceLook("cap");
            var board = FamilyLook("board");
            if (cap.Id != d.CapLook.Id || cap.Bg != d.CapLook.Bg || board.Id != d.BoardLook.Id || board.Bg != d.BoardLook.Bg)
            {
                d.CapLook = cap;
                d.BoardLook = board;
                d.FullCaption = null;
                d.StoryRevision = -1;
                d.SoloFold.Tint(cap.Accent);
                d.SoloFold.Box.style.backgroundColor = cap.Cell;
                _mvBoard.TintDeskControls(board.Accent);
                _mvCap.TintDeskControls(cap.Accent);
            }
            var look = PushLook(PieceLook("info"));   // set-purple-v1
            if (look.Id == d.Look.Id && look.Bg == d.Look.Bg) return;
            d.Look = look; DressInfo(d);
            if (!d.SheetOn) { _infoCard.style.backgroundColor = InfoGround(look); d.Header.style.backgroundColor = look.Head; }
            d.Clock.Box.style.backgroundColor = look.Accent;
            d.Clock.Tint(P4Contrast(look.Accent));
            d.Title.Tint(look.HeadText);
            d.Score.Tint(look.Text);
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

        // info-dress-v1 (jacob 12-23 '경기 기록이랑 선수 기록도 테마마다 맞춰서'): the small records box wears what the 선수 기록 판 wears: the theme's
        // title band, sheet, border and inner line (ConceptArt). Places and letter sizes are the same in every theme.
        private void DressInfo(InfoView d)
        {
            if (d.SheetOn) { BareStats(d); return; }
            var look = d.Look; string key = look.Concept ? look.Id + InFmLook.Rgb(look.Head) : null;
            if (d.ConceptKey == key || _infoCard == null) return;
            d.ConceptKey = key; float u = d.Unit;
            Texture2D head = null, body = null;
            if (key != null)
                try
                {
                    head = InfoPicture(ConceptArt.HeadW, ConceptArt.HeadH, ConceptArt.Header(look.Id, InFmLook.Rgb(look.Head)));
                    if (ConceptArt.Body(look.Id) is { } sheet) body = InfoPicture(ConceptArt.BodyW, ConceptArt.BodyH, sheet);
                }
                catch (Exception e) { Plugin.L.LogInfo("[info-concept] flat colours: " + e.GetBaseException().Message); }
            ConceptPicture(d.Header, head); ConceptPicture(_infoCard, body);
            DropBandTexture(ref d.ConceptHead); DropBandTexture(ref d.ConceptBody);
            d.ConceptHead = head; d.ConceptBody = body;
            d.ConceptFrame?.RemoveFromHierarchy(); d.ConceptFrame = null;
            Round(_infoCard, (key != null ? look.Radius : 9f) * u);
            P4Border(_infoCard, key != null ? 2 * u : 0f, key != null ? look.Rim : Color.clear);
            if (look.Id is "arcade" or "najeon" or "jersey" or "alley") _infoCard.Add(d.ConceptFrame = ConceptFrame(look, u));
        }
        private Texture2D InfoPicture(int w, int h, byte[] rgba)
        {
            var tex = UploadPicture(null, new ArtworkPixels(w, h, rgba), new System.IO.InvalidDataException("info-ui"));
            if (tex != null) tex.hideFlags = HideFlags.HideAndDontSave;
            return tex;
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
            var label = GoalLabel("", Mathf.Max(11f / PpPanelScale(), size * _desk.Unit), colour, bold);
            label.enableRichText = false;
            label.style.unityTextAlign = anchor;
            if (wrap) label.style.whiteSpace = WhiteSpace.Normal;
            parent.Add(label);
            return new DeskLabel { Box = label, Ink = colour };
        }

        private void BuildInFmInfo()
        {
            if (!DeskEnabled) return;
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
            var d = _desk = new InfoView { Unit = DeskUnit, Look = PushLook(PieceLook("info")), CapLook = PieceLook("cap"), BoardLook = FamilyLook("board") };
            float u = d.Unit;
            yield return ("info", "CreateDocument");
            _infoHolder = DeskBox(root);
            _infoHolder.style.position = Position.Absolute;
            _infoCard = DeskBox(_infoHolder);
            _infoCard.style.width = d.Width = 352 * u;
            _infoCard.style.overflow = _hidden;
            _infoCard.style.backgroundColor = InfoGround(d.Look);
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
            d.Title.Set("경기 기록");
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
                d.StatK[i].Set(DeskFields[i]);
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
            // Use the shared mover even when the old thin-header preference is set.
            _mvInfo.AttachHeader(this, header, _infoHolder, _infoCard, d.Look,
                _infoPlace == "tr", 24, 106, d.Width, _ => _deskNextPaint = default);
            _mvInfo.SizeDeskControls(u);
            yield return ("info", "AttachHeader");
            _mvInfo.BindReflow(352 * u, 148 * u, _infoReflow = (w, h) =>
            {
                if (d.SheetOn) { LayStatsSheet(d, w); return; }
                d.Width = Mathf.Max(330 * u, w);
                _infoCard.style.width = d.Width;
                float body = Mathf.Max(148 * u, h);
                d.MetricPage.style.height = body;
                d.MetricPage.style.justifyContent = Justify.SpaceAround;
                _deskNextPaint = default;
            });
            yield return ("info", "Fit");
            DressInfo(d);
            RepositionDesk();
            yield return ("info", "Dress");
            foreach (var step in BoardSteps(root, d)) yield return step;
        }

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

            // stats-clear-v1: how far the box stands below its own place while another one lies there. Never saved; a drag starts from where it is seen.
            private float _aside;
            internal void StandAside(float down)
            {
                if (_dragging || _holder == null || Mathf.Abs(down - _aside) < .5f) return;
                _aside = down;
                _holder.style.marginTop = new StyleLength(down);
            }
            private bool _takenOut;
            /// <summary>take-out-v1 (PC check 12-23: 선수 기록 was 따로 for 2 minutes and nobody saw it: a small bar saved days ago lay
            /// behind the chat window). Being switched on ends × for this match, and a folded board opens at its default place.
            /// One left open stays where the user put it.</summary>
            internal void TakeOut()
            {
                _closedMatch = null;
                if (!_loaded) Load();
                if (!Folded) return;
                Folded = HasCustomPos = false; _x = _y = NoPlace;
                if (_holder == null) { _takenOut = true; return; }   // saved once the default place is known
                ApplyPlace(); ApplyFold(); Save();
            }
            /// <summary>under-chat-v1: to the usual place for now; the saved one stays in the file.</summary>
            internal void StepOut() { if (_holder == null || _dragging) return; HasCustomPos = false; _x = _y = NoPlace; ApplyPlace(); }
            private void SaveTakenOut() { if (_takenOut) { _takenOut = false; Save(); } }
            private void ForgetAside() => _aside = 0f;   // a new holder
            private void TakeAside()
            {
                if (_aside == 0f || _holder == null) return;
                _y = PosY + _aside; _aside = 0f;
                _holder.style.marginTop = new StyleLength(0f);
                ApplyPlace();
            }
        }

        private bool _recSeen, _infoPicked, _ppPicked;

        // stats-clear-v1 (PC 12-23: taken out of the chat, 경기 기록 came up at its old place, where the 비서 box had been put since, and lost its
        // head under it): while the 비서 or the board lies over it, it stands right under them. Both keep the places the user gave them.
        private void KeepStatsClear()
        {
            if (_mvInfo.Placing || _mvCap.Placing || _mvBoard.Placing || _infoCard == null) return;
            if (_mvInfo.HasCustomPos) { _mvInfo.StandAside(0f); return; }   // free-place-v1: put there by hand, it stays there
            var box = _infoCard.worldBound;
            if (box.width < 2f || box.height < 2f) return;
            float sh = Screen.height / PpPanelScale(), gap = 6f * DeskUnit, own = _mvInfo.PosY, top = own + WebAside(box, sh, OverlayMatchKey);
            // Their places, not whether they show this second: the box must not hop when a goal scene or a silent 비서 clears the screen.
            var cap = SoloCaption && !_mvCap.IsClosed(OverlayMatchKey) ? _mvCap.StripBounds : default;
            var board = _boardOn && !_mvBoard.IsClosed(OverlayMatchKey) ? _mvBoard.StripBounds : default;
            for (int turn = 0; turn < 4; turn++)
            {
                var other = (turn & 1) == 0 ? board : cap;
                if (other.height > 0f && other.xMin < box.xMax && other.xMax > box.xMin && other.yMin < top + box.height && other.yMax > top) top = other.yMax + gap;
            }
            _mvInfo.StandAside(top + box.height <= sh ? top - own : 0f);
        }

        private void RepositionDesk()
        {
            if (_desk == null || _mvInfo.Placing) return;
            if (_mvInfo.HasCustomPos) { _infoBuiltPlace = _infoPlace; return; }
            float k = PpPanelScale(), sw = Screen.width / k, sh = Screen.height / k;
            float w = _desk.Width * _mvInfo.R3Zoom;
            float x = PpPx(24f), y = PpPx(106f);
            if (_infoPlace == "tc") x = Mathf.Max(0f, (sw - w) / 2f);
            if (_infoPlace == "bl") y = Mathf.Max(y, sh - PpPx(144) - StatsHigh(_desk) * _mvInfo.R3Zoom);
            if (_infoPlace == "tr" && _ppVisible && _ppBoard != null)
            {
                Rect p = _ppBoard.worldBound;
                if (p.height > 0 && p.yMax > y && p.xMax > sw - x - w && p.xMin < sw - x)
                {
                    float beside = sw - p.xMin + 12 * _desk.Unit;
                    if (beside + w <= sw) x = beside;
                }
            }
            if (_boardVisible && _boardCard != null && _infoPlace != "bl")
            {
                var board = _mvBoard.StripBounds;
                float left = _infoPlace == "tr" ? sw - x - w : x;
                float h = StatsHigh(_desk) * _mvInfo.R3Zoom;
                if (board.height > 0 && board.xMin < left + w && board.xMax > left && board.yMin < y + h && board.yMax > y)
                {
                    float below = board.yMax + 6 * _desk.Unit;
                    y = below + h <= sh ? below : Mathf.Max(0, board.yMin - h - 6 * _desk.Unit);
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
            return DeskEm(name) <= room ? name : Short3Club(name);
        }

        private static float DeskEm(string name)
        {
            float width = 0;
            foreach (char c in name) width += c >= 128 ? 1.02f : c == ' ' ? .4f : .72f;
            return Mathf.Max(.1f, width);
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
