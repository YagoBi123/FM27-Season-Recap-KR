using System;
using System.Collections.Generic;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        private sealed class StripView
        {
            internal VisualElement Body, Tag, Copy, Figures, Side, Grid, Plot;
            // board-cast-v1: the match-numbers card as a broadcast graphic.
            internal VisualElement Cast, Centre, PossL, PossR;
            internal readonly VisualElement[] End = new VisualElement[2], Crest = new VisualElement[2], CrestImg = new VisualElement[2];
            internal readonly VisualElement[] Fade = new VisualElement[10];
            internal readonly DeskLabel[] Letter = new DeskLabel[2], Club = new DeskLabel[2], Mini = new DeskLabel[2];
            internal VisualElement Badge;
            internal Texture2D BadgeShown;
            internal bool BadgeOn, BadgeTheirs;
            internal readonly Texture2D[] CrestShown = new Texture2D[2], FadeShown = new Texture2D[2];
            internal bool Glass;
            internal VisualElement Tiles;
            internal readonly VisualElement[] Tile3 = new VisualElement[3];
            internal readonly DeskLabel[] TileV = new DeskLabel[3], TileK = new DeskLabel[3];
            internal VisualElement Wash;
            internal Texture2D WashShown;
            internal bool WashOn;
            internal readonly Color[] Tile = new Color[2];
            internal DeskLabel Chip, N1, NDash, N2;
            internal bool CastOn;
            internal string CastMain;
            internal readonly VisualElement[] Mark = new VisualElement[3], Bars = new VisualElement[24];
            internal DeskLabel Time, Heading, Top, Main, Sub, Prefix, First, Dash, Second, Fold;
            internal readonly StripRow[] Row = new StripRow[3];
            internal bool HasPage, Pinned;
            internal string Minute;
            internal float Width, Height, BottomWidth, BottomHeight;
            internal int State = -1;
        }

        private sealed class StripRow
        {
            internal VisualElement Box, Left, Right, L, R;
            internal DeskLabel A, K, B;
        }

        private IEnumerable<(string Piece, string Op)> BoardSteps(VisualElement root, InfoView d)
        {
            float u = d.Unit;
            var s = d.Strip;
            var look = d.BoardLook;
            _boardHolder = DeskBox(root);
            _boardCard = DeskBox(_boardHolder);
            // board-a-v1: the card does not clip, so –/× can float outside its right edge.
            DeskShow(_boardCard, false);
            s.Fold = DeskText(_boardCard, 14, look.Accent);
            s.Fold.Box.style.height = 28 * u;
            s.Body = DeskBox(_boardCard, 58 * u, true);
            s.Body.style.overflow = _hidden;
            s.Body.style.borderTopWidth = 3 * u;
            Round(s.Body, 9 * u);
            // cast-glass-v2: the club colour washes in from the left behind every ordinary card too.
            s.Wash = DeskBox(s.Body);
            s.Wash.style.position = new StyleEnum<Position>(Position.Absolute);
            s.Wash.style.left = 0f;
            s.Wash.style.top = 0f;
            s.Wash.style.bottom = 0f;
            s.Wash.style.width = new StyleLength(Length.Percent(46));
            DeskShow(s.Wash, false);
            MakeArtBoard(_boardCard);
            s.Tag = DeskBox(s.Body, 55 * u);
            s.Tag.style.justifyContent = Justify.Center;
            var timing = DeskBox(s.Tag, 20 * u, true);
            timing.style.justifyContent = Justify.Center;
            for (int i = 0; i < 3; i++)
            {
                var mark = s.Mark[i] = DeskBox(timing, (i == 1 ? 12 : i == 0 ? 7 : 9) * u);
                mark.style.width = 2 * u;
                mark.style.marginRight = (i == 2 ? 5 : 2) * u;
            }
            s.Time = DeskText(timing, 15, look.Text);
            s.Heading = DeskText(s.Tag, 17, look.Text);
            yield return ("board", "Tag");

            d.Player.ImgEl = DeskBox(s.Body, 50 * u);
            d.Player.ImgEl.style.width = 40 * u;
            d.Player.ImgEl.style.marginLeft = 6 * u;
            DeskShow(d.Player.ImgEl, false);
            // Every card has a picture: with no photo of its own it shows the badge of the club it is about.
            s.Badge = DeskBox(s.Body, 42 * u);
            s.Badge.style.width = 38 * u;
            s.Badge.style.marginLeft = 7 * u;
            s.Badge.style.marginTop = 6 * u;
            DeskShow(s.Badge, false);
            s.Copy = DeskBox(s.Body, 55 * u);
            DeskGrow(s.Copy);
            Pad(s.Copy, 10 * u, 0);
            s.Copy.style.overflow = _hidden;
            s.Copy.style.justifyContent = Justify.Center;
            s.Top = DeskText(s.Copy, 14, look.Dim, true, TextAnchor.MiddleLeft);
            s.Top.Box.style.height = 17 * u;
            s.Main = DeskText(s.Copy, 18, look.Text, true, TextAnchor.MiddleLeft);
            s.Sub = DeskText(s.Copy, 13, look.Dim, true, TextAnchor.MiddleLeft);
            s.Sub.Box.style.height = 17 * u;
            yield return ("board", "Summary");

            s.Figures = DeskBox(s.Copy, 33 * u, true);
            s.Prefix = DeskText(s.Figures, 13, look.Text);
            s.Prefix.Box.style.marginRight = 8 * u;
            s.First = DeskText(s.Figures, 29, look.Text);
            s.Dash = DeskText(s.Figures, 17, look.Dim);
            s.Dash.Set("–");
            s.Dash.Box.style.width = 22 * u;
            s.Second = DeskText(s.Figures, 22, look.Accent);
            s.Side = DeskBox(s.Body, 55 * u);
            s.Side.style.borderLeftWidth = u;
            s.Side.style.justifyContent = Justify.Center;
            Pad(s.Side, 6 * u, 0);
            s.Grid = DeskBox(s.Side);
            yield return ("board", "Figures");

            for (int i = 0; i < s.Row.Length; ++i)
            {
                var row = s.Row[i] = new StripRow();
                row.Box = DeskBox(s.Grid, 18 * u, true);
                row.A = DeskText(row.Box, 12.5f, look.Text, true, TextAnchor.MiddleLeft);
                row.Left = DeskBox(row.Box, 5 * u);
                row.Left.style.alignItems = Align.FlexEnd;
                row.L = DeskBox(row.Left, 5 * u);
                DeskGrow(row.Left);
                yield return ("board", "LeftRail");
                row.K = DeskText(row.Box, 12.5f, look.Text);
                row.Right = DeskBox(row.Box, 5 * u);
                row.R = DeskBox(row.Right, 5 * u);
                DeskGrow(row.Right);
                row.B = DeskText(row.Box, 12.5f, look.Text, true, TextAnchor.MiddleRight);
                yield return ("board", "RightRail");
            }
            s.Plot = DeskBox(s.Side, 44 * u, true);
            s.Plot.style.alignItems = Align.FlexEnd;
            for (int i = 0; i < s.Bars.Length; ++i)
            {
                var bar = s.Bars[i] = DeskBox(s.Plot);
                DeskGrow(bar);
                bar.style.marginRight = 1.5f * u;
                if ((i & 3) == 3) yield return ("board", "Trend");
            }

            // board-tiles-v1: up to three figures side by side, number over its name.
            s.Tiles = DeskBox(s.Side, 48 * u, true);
            for (int i = 0; i < 3; i++)
            {
                var cell = s.Tile3[i] = DeskBox(s.Tiles, 48 * u);
                cell.style.justifyContent = Justify.Center;
                s.TileV[i] = DeskText(cell, 19, look.Text);
                s.TileV[i].Box.style.height = 25 * u;
                s.TileK[i] = DeskText(cell, 12.5f, look.Dim, false);
                s.TileK[i].Box.style.height = 17 * u;
            }
            DeskShow(s.Tiles, false);
            yield return ("board", "Tiles");

            foreach (var phase in BoardCastSteps(s, look, u)) yield return phase;

            d.CaptionDock = DeskBox(_boardCard);
            _capHolder = DeskBox(root);
            _capCard = DeskBox(_capHolder);
            DeskShow(_capCard, false);
            d.SoloFold = DeskText(_capCard, 14, d.CapLook.Accent);
            d.SoloFold.Set("비서");
            d.SoloFold.Box.style.height = 28 * u;
            d.SoloFold.Box.style.backgroundColor = d.CapLook.Cell;
            d.SoloDock = DeskBox(_capCard);
            yield return ("board", "Docks");
            foreach (var phase in DeskCaptionSteps(d)) yield return phase;
            _mvBoard.AttachStrip(this, _boardHolder, _boardCard, look, u, _ => _deskNextPaint = default, TapBoard);
            yield return ("board", "BoardHandle");
            _mvCap.AttachStrip(this, _capHolder, _capCard, d.CapLook, u, _ => _deskNextPaint = default, () => TapVoice());
            yield return ("board", "SubtitleHandle");
        }

        private static void StripScale(VisualElement box, float k)
        {
            box.style.flexShrink = 0f;
            box.style.transformOrigin = new StyleTransformOrigin(new TransformOrigin(new Length(0f), new Length(0f), 0f));
            box.style.scale = new StyleScale(new Scale(new Vector3(k, k, 1f)));
        }

        private void PaintBoardAndCaption(InfoView d, DateTime now)
        {
            var s = d.Strip;
            float u = d.Unit;
            // strip-axes-v1: K is the type size (height drag). Rows are laid out in width / K and drawn K times larger.
            float tall = _mvBoard.StripRatio(true), stretch = _mvBoard.StripRatio(false);
            float width = BoardSeat(u).Width * stretch / tall;
            if (d.BoardWidth != width || d.BoardK != tall)
            {
                d.BoardWidth = width; d.StoryRevision = -1; d.FullCaption = null;
                d.BoardK = tall;
                s.Body.style.width = width;
                StripScale(s.Body, tall);
                StripScale(d.CaptionDock, tall);
                s.Body.style.marginBottom = 58 * u * (tall - 1f);
            }
            float capTall = _mvCap.StripRatio(true), capStretch = _mvCap.StripRatio(false) / capTall;
            if (d.CapK != capTall || d.CapStretch != capStretch)
            {
                d.CapK = capTall; d.CapStretch = capStretch; d.FullCaption = null;
                StripScale(d.SoloDock, capTall);
            }
            bool top = BoardVisibleNow;
            if (_goalAhead && !SoloCaption) return;   // goal-beside-v1: board and 비서 stand still until the plate has told it
            var page = top ? StepBoardPage(now) : null;
            // board-one-v1 (jacob 12-24 11:44 KST, A '얼굴 옆 두 줄'; '따로' stays the start, 11:48): the card keeps its size, the piece gets wider by the picture
            // at the left. Without a card, in a break, folded, or where it cannot be drawn, both stand as they do apart.
            var flash = StepFlash(d, page, tall, now); if (flash.W < 0f) return;   // line-v1: on the quiet board a goal or a red card is one thin line
            bool thinLine = flash.W > 0f;
            float whole = thinLine ? 0f : JoinBoard(page, width * tall, u);
            bool one = whole > 0f; var place = BoardArt.One.For(NoFace);
            var art = StepArtBoard(d, thinLine ? null : page, one ? whole / place.W * BoardArt.Width * BoardArt.One.CardK : width * tall, _mvBoard.Folded, now, one);
            if (one && art == ArtTurn.Plain) one = false;
            if (art == ArtTurn.Wait) return;   // the old card is leaving or the new picture is being painted: a quarter second at most
            bool drawn = thinLine || art == ArtTurn.Show;
            float cardHeight = thinLine ? flash.H / tall : drawn ? BoardArt.Height * (width / BoardArt.Width) : 58 * u;
            s.HasPage = page != null;
            bool bottom = SoloCaption;
            TakeWaitingCaption(now); PumpFace(now);
            bool cap = MayDrawCaption && (one || _deskCapUntil > now || CapStands) && (bottom ? SoloVisibleNow : top);
            bool show = page != null || cap && !bottom;
            bool bottomFold = bottom && _mvCap.Folded;
            bool folded = _mvBoard.Folded;
            bool attached = !bottom && page != null;
            bool paintCap = cap && !(bottom ? bottomFold : folded);
            bool voice = paintCap && one && StepVoice(d, now, false, 0f, whole, tall, true);
            if (one != voice) { _joinFail = _voice?.Json ?? ""; one = voice = false; _deskNextPaint = now.AddMilliseconds(40); }
            PlaceJoined(one ? whole : 0f);
            voice = voice || paintCap && StepVoice(d, now, bottom, attached ? cardHeight * tall : 0f, bottom ? BoardSeat(u).Width * _mvCap.StripRatio(false) : width * tall, bottom ? capTall : tall);
            if (!paintCap) HideVoice();
            if (voice) { }
            else if (paintCap) PaintDeskCaption(d, now, attached, bottom, bottom ? 470 * u * Mathf.Max(1f, capStretch) : width, bottom ? capStretch : stretch / tall);
            else if (d.CaptionShown) DeskShow(d.Band, d.CaptionShown = false);
            int state = (show ? 1 : 0) | (folded ? 2 : 0) | (page != null ? 4 : 0) |
                (cap ? 8 : 0) | (bottom ? 16 : 0) | (bottomFold ? 32 : 0) | (drawn ? 64 : 0) | (one ? 128 : 0);
            if (s.State != state)
            {
                s.State = state;
                DeskShow(s.Body, page != null && !folded && !drawn);
                DeskShow(s.Fold.Box, folded);
                DeskShow(d.SoloFold.Box, bottomFold);
                DeskShow(d.CaptionDock, paintCap && !bottom);
                float corner = paintCap && !bottom && page != null ? 0 : 9 * u;
                s.Body.style.borderBottomLeftRadius = s.Body.style.borderBottomRightRadius = corner;
                DeskShow(d.SoloDock, paintCap && bottom);
                if (show && folded) s.Fold.Set(page == null ? "비서" : "정보판");
            }
            if (show)
            {
                if (folded)
                {
                    if (s.Fold.Ink != d.BoardLook.Accent || s.Width != 100 * u)
                    {
                        s.Fold.Tint(d.BoardLook.Accent);
                        s.Fold.Box.style.backgroundColor = d.BoardLook.Cell;
                    }
                }
                else if (page != null && !drawn) PaintBoardCard(d, page);
                float w = folded ? 100 * u : (page != null ? width : d.CaptionWidth) * tall;
                if (thinLine) w = Mathf.Max(flash.W, cap && !bottom ? d.CaptionWidth * tall : 0f);
                if (one) w = whole;
                float h = one ? whole * BoardArt.One.H / place.W : folded ? 28 * u : ((page != null ? cardHeight : 0) + (cap && !bottom ? d.CaptionHeight : 0)) * tall;
                if (w != s.Width || h != s.Height)
                {
                    _boardCard.style.width = s.Width = w;
                    _boardCard.style.height = s.Height = h;
                }
                _mvBoard.PlaceStrip(w, h, u, false);
            }
            if (bottom && cap)
            {
                float w = bottomFold ? 100 * u : d.CaptionWidth * capTall, h = bottomFold ? 28 * u : d.CaptionHeight * capTall;
                if (w != s.BottomWidth || h != s.BottomHeight)
                {
                    _capCard.style.width = s.BottomWidth = w;
                    _capCard.style.height = s.BottomHeight = h;
                }
                _mvCap.PlaceStrip(w, h, u, true);
            }
            bool changed = _boardVisible != show;
            SetBoardVisible(show);
            if (show && !folded && !thinLine && page?.Key == "decide") InFmPushStore.DecisionVisible(_boardLead);
            SetSoloVisible(bottom && cap);
            if ((changed || _infoBuiltPlace == null) && _infoOn) RepositionDesk();
        }

        partial void PumpFace(DateTime now);   // the editions without the Yagobi window look for a picture of the 비서 themselves
        private string _joinFail; private float _joinLaid = -1f;   // the line that could not be painted in the row
        // The width of the joined piece, 0 = the two stand apart.
        private float JoinBoard(BoardModel page, float board, float u)
        {
            if (!_capOne || page == null || SoloCaption || _mvBoard.Folded || !MayDrawCaption || _voiceBroken != null || _artBoard?.Broken != null || _artBoard?.Art == null) return 0f;
            if (_joinFail != null) { if ((_deskCapSay ?? "") == _joinFail || VarOn && VarSaying == _joinFail) return 0f; _joinFail = null; }
            var a = (_voice ??= MakeVoice(false)).Art;
            if (a.Art == null) { if (!a.Loading.IsCompletedSuccessfully) return 0f; a.Art = a.Loading.Result; a.Loading = null; }
            float wide = BoardArt.One.For(NoFace).W, whole = board * wide / BoardArt.Width, gap = BoardGapWidth();
            if (board <= gap) whole = Mathf.Min(whole, gap);   // between FM's score and its buttons, unless the board was made wider than that
            return whole / wide * BoardArt.Width * BoardArt.One.CardK / u < ArtLeast ? 0f : whole;
        }

        private void PlaceJoined(float whole)
        {
            if (_joinLaid == whole || _artBoard?.Root == null) return;
            var place = BoardArt.One.For(NoFace); _joinLaid = whole; _artBoard.Root.Box.style.left = whole / place.W * place.CardX;
        }

        private void PaintBoardCard(InfoView d, BoardModel page)
        {
            var s = d.Strip;
            bool pinned = _deskPinned && page.Kind != "strip";
            if (s.Minute != _deskMinute || s.Pinned != pinned)
            {
                s.Minute = _deskMinute;
                s.Pinned = pinned;
                s.Time.Set(_deskMinute + (pinned ? " · 고정" : ""));
                if (s.CastOn) s.Chip.Set(CastChip(s));
                foreach (var mark in s.Mark) DeskShow(mark, false);
            }
            if (page.Revision == d.StoryRevision)
            {
                if (s.CastOn) PaintCastCrests(d);
                else PaintBoardBadge(d);
                if (d.PortraitRetries > 0 && _ipFaceTask == null)
                {
                    d.PortraitRetries--;
                    d.Player.ImgCache = null;
                    BindPushImage(d.Player, page.Image);
                    if (_ipFaceTask == null) d.PortraitRetries = 0;
                }
                return;
            }
            d.StoryRevision = page.Revision;
            var look = d.BoardLook;
            float u = d.Unit;
            float units = d.BoardWidth / u;
            bool narrow = units < 460;
            bool side = units >= 390 && (page.Rows > 0 || page.Samples > 0);
            bool photo = page.Image != "none" && units >= 335;
            BindPushImage(d.Player, photo ? page.Image : "none");
            d.PortraitRetries = photo && _ipFaceTask != null ? 2 : 0;
            Color us = BoardColor(page.C1, BoardColor(d.MineHome ? d.HomeHex : d.AwayHex, look.Accent));
            Color them = BoardColor(page.C2, BoardColor(d.MineHome ? d.AwayHex : d.HomeHex, look.OpponentEdge));
            Color tagInk = P4Contrast(us);
            Color left = EnsureContrast(us, look.Bg, 4.5f, look.Light);
            Color right = EnsureContrast(them, look.Bg, 4.5f, look.Light);
            if (Math.Abs(left.r - right.r) + Math.Abs(left.g - right.g) + Math.Abs(left.b - right.b) < .38f)
                right = EnsureContrast(P4Rgb(look.Light ? 0x185289 : 0x93c6ff), look.Bg, 4.5f, look.Light);

            bool cast = page.Kind == "stat" && units >= 430 && page.Rows > 0 &&
                !string.IsNullOrEmpty(page.A) && !string.IsNullOrEmpty(page.B) &&
                (page.Top ?? "").Contains(" / ", StringComparison.Ordinal);
            if (s.CastOn != cast)
            {
                s.CastOn = cast;
                s.CrestShown[0] = s.CrestShown[1] = null;
                DeskShow(s.Cast, cast);
                DeskShow(s.Tag, !cast);
                DeskShow(s.Copy, !cast);
                if (cast) DeskShow(s.Side, false);
                if (cast && s.WashOn) DeskShow(s.Wash, s.WashOn = false);
            }
            s.BadgeOn = !cast && !photo && units >= 335;
            s.BadgeTheirs = System.Text.RegularExpressions.Regex.IsMatch(page.Tag ?? "", "상대|실점|위협");
            PaintBoardBadge(d);
            if (cast)
            {
                PaintBoardCast(d, page, us, them, left, right);
                return;
            }

            // board-a-v1 (jacob 12-22 picked A 중계 띠): no big colour block. The team colour is a
            // 3px top line; the left cell holds the minute and the card name once.
            // cast-glass-v2 (jacob 12-22 '상단 정보는 하나하나 다 다듬어'): on dark looks the ordinary
            // cards join the glass set: club wash from the left instead of the top line and the
            // divider, and the card name as the same gold chip the 기대 득점 card has.
            // Two slots of its own: cards about the other side bring their colour, and swapping
            // between the two must not remake a picture each time.
            bool lab = !look.Light && PieceStock("board");   // the data-lab set: purple wash and pink chip in the stock look, a worn look keeps its own
            var band = lab ? Pc(106, 31, 168) : CastBand(us);
            int slot = _castFadeCol[4] == band ? 4 : _castFadeTex[3] == null || _castFadeCol[3] == band ? 3 : 4;
            var wash = look.Light ? null : CastFade(slot, band, false);
            bool glass = wash != null;
            if (!ReferenceEquals(s.WashShown, wash))
            {
                s.WashShown = wash;
                SetPicture(s.Wash, wash);
            }
            if (s.WashOn != glass) DeskShow(s.Wash, s.WashOn = glass);
            Color soft = glass ? Color.Lerp(look.Text, look.Dim, .35f) : look.Dim;
            s.Body.style.backgroundColor = look.Bg;
            s.Body.style.borderTopColor = glass ? look.Bg : EnsureContrast(us, look.Bg, 1.6f, look.Light);
            s.Tag.style.backgroundColor = glass ? Color.clear : look.Bg;
            s.Tag.style.borderRightWidth = glass ? 0 : u;
            s.Tag.style.borderRightColor = look.Divider;
            float tag = units < 280 ? 58 : narrow ? 64 : 72;
            s.Tag.style.width = tag * u;
            foreach (var mark in s.Mark) DeskShow(mark, false);
            s.Time.Tint(look.Text);
            s.Time.Box.style.fontSize = (narrow ? 16 : 19) * u;
            Color chipInk = EnsureContrast(lab ? Pc(255, 94, 148) : look.Accent, look.Bg, 4.5f, look.Light);
            s.Heading.Tint(glass ? P4Contrast(chipInk) : chipInk);
            s.Heading.Box.style.backgroundColor = glass ? chipInk : Color.clear;
            s.Heading.Box.style.alignSelf = glass ? Align.Center : Align.Stretch;
            s.Heading.Box.style.height = glass ? new StyleLength(16 * u) : new StyleLength(StyleKeyword.Auto);
            Pad(s.Heading.Box, glass ? 6 * u : 0, 0);
            Round(s.Heading.Box, glass ? 8 * u : 0);
            s.Heading.Set(page.Tag);
            s.Heading.Box.style.fontSize = Math.Max(11f / PpPanelScale(), (page.Tag.Length > 4 || narrow ? 11 : 12) * u);

            float railWidth = narrow ? 150 : 182;
            float room = units - tag - (side ? railWidth : 0) - (photo || s.BadgeOn ? 46 : 0) - 20;
            bool paired = !string.IsNullOrEmpty(page.A) && !string.IsNullOrEmpty(page.B);
            bool compact = paired && (room < 208 || !string.IsNullOrEmpty(page.Sub) ||
                30 + 13 * CaptionEm(page.Main) + 29 * CaptionEm(page.A) + 22 * CaptionEm(page.B) > room);
            string topLine = BoardOnce(page.Top, page.Tag, page.Main), subLine = page.Sub;
            if (!string.IsNullOrEmpty(subLine) && (page.Top ?? "").Contains(subLine, StringComparison.Ordinal))
            {
                if (string.IsNullOrEmpty(topLine)) topLine = subLine;
                subLine = "";
            }
            s.Top.Set(topLine);
            s.Top.Tint(soft);
            s.Sub.Set(subLine);
            s.Sub.Tint(soft);
            DeskShow(s.Top.Box, !string.IsNullOrEmpty(topLine));
            DeskShow(s.Sub.Box, !string.IsNullOrEmpty(subLine));
            DeskShow(s.Main.Box, !paired || compact);
            DeskShow(s.Figures, paired && !compact);
            if (paired && !compact)
            {
                s.Prefix.Set(page.Main);
                s.Prefix.Tint(look.Text);
                s.First.Set(page.A);
                s.First.Tint(look.Text);
                s.Dash.Tint(look.Dim);
                s.Second.Set(page.B);
                s.Second.Tint(right);
            }
            else
            {
                var main = compact ? page.Main + "   " + page.A + " – " + page.B : page.Main;
                s.Main.Tint(look.Text);
                s.Main.Set(main);
                float size = string.IsNullOrEmpty(subLine) ? 19 : 16;
                s.Main.Box.style.fontSize = Math.Max(12.5f, Math.Min(size, room / Math.Max(1, CaptionEm(main)))) * u;
                s.Main.Box.style.height = (string.IsNullOrEmpty(subLine) ? 28 : 22) * u;
            }
            DeskShow(s.Side, side);
            if (!side) return;
            s.Side.style.width = railWidth * u;
            s.Side.style.borderLeftColor = look.Divider;
            bool graph = page.Samples > 0;
            bool tiles = page.Tiles && !graph;
            DeskShow(s.Grid, !graph && !tiles);
            DeskShow(s.Plot, graph);
            DeskShow(s.Tiles, tiles);
            if (graph) PaintBoardPlot(s, page, left, right, u);
            else if (tiles) PaintBoardTiles(s, page, chipInk, look.Text, soft, railWidth, u);
            else PaintBoardRows(s, page, look, left, right, railWidth, u);
        }

        // board-cast-v1 (jacob 12-22 picked 방송 그래픽): club badge + team colour fading in from each
        // end, the minute and the stat name in a chip over two big numbers, possession as one
        // full-width bar on the bottom edge. Shots show under the club names once there are any.
        private IEnumerable<(string Piece, string Op)> BoardCastSteps(StripView s, InFmLook look, float u)
        {
            s.Cast = DeskBox(s.Body, 55 * u);
            DeskGrow(s.Cast);
            DeskShow(s.Cast, false);
            var line = DeskBox(s.Cast, 50 * u, true);
            for (int i = 0; i < 2; i++)
            {
                var end = s.End[i] = DeskBox(line, 50 * u, true);
                DeskGrow(end);
                end.style.overflow = _hidden;
                if (i == 1) end.style.flexDirection = FlexDirection.RowReverse;
                for (int k = 0; k < 5; k++)
                {
                    var fade = s.Fade[i * 5 + k] = DeskBox(end);
                    fade.style.position = new StyleEnum<Position>(Position.Absolute);
                    fade.style.top = 0f;
                    fade.style.bottom = 0f;
                    fade.style.width = 17 * u;
                    if (i == 0) fade.style.left = k * 17 * u; else fade.style.right = k * 17 * u;
                }
                // cast-glass-v1: the badge sits on a round disc, like the web board.
                var crest = s.Crest[i] = DeskBox(end, 38 * u);
                crest.style.width = 38 * u;
                crest.style.marginLeft = crest.style.marginRight = 10 * u;
                crest.style.justifyContent = Justify.Center;
                Round(crest, 19 * u);
                s.Letter[i] = DeskText(crest, 12.5f, look.Text);
                var img = s.CrestImg[i] = DeskBox(crest);
                img.style.position = new StyleEnum<Position>(Position.Absolute);
                img.style.left = 4 * u;
                img.style.top = 4 * u;
                img.style.right = 4 * u;
                img.style.bottom = 4 * u;
                DeskShow(img, false);
                var names = DeskBox(end);
                DeskGrow(names);
                names.style.justifyContent = Justify.Center;
                var side = i == 0 ? TextAnchor.MiddleLeft : TextAnchor.MiddleRight;
                s.Club[i] = DeskText(names, 17, look.Text, true, side);
                s.Club[i].Box.style.height = 22 * u;
                s.Mini[i] = DeskText(names, 12.5f, look.Dim, false, side);
                s.Mini[i].Box.style.height = 16 * u;
                yield return ("board", i == 0 ? "CastHome" : "CastAway");
                if (i == 1) break;
                s.Centre = DeskBox(line, 50 * u);
                s.Centre.style.alignItems = Align.Center;
                s.Centre.style.justifyContent = Justify.Center;
                s.Chip = DeskText(s.Centre, 12.5f, look.Text);
                s.Chip.Box.style.height = 16 * u;
                Pad(s.Chip.Box, 8 * u, 0);
                Round(s.Chip.Box, 8 * u);
                var figures = DeskBox(s.Centre, 31 * u, true);
                figures.style.justifyContent = Justify.Center;
                s.N1 = DeskText(figures, 27, look.Text);
                s.NDash = DeskText(figures, 16, look.Dim);
                s.NDash.Set("–");
                s.NDash.Box.style.width = 24 * u;
                s.N2 = DeskText(figures, 27, look.Text);
                yield return ("board", "CastCentre");
            }
            var poss = DeskBox(s.Cast, 5 * u, true);
            s.PossL = DeskBox(poss, 5 * u);
            s.PossR = DeskBox(poss, 5 * u);
            DeskGrow(s.PossR);
            yield return ("board", "CastBar");
        }

        private string CastChip(StripView s) =>
            _deskMinute + " · " + s.CastMain + (s.Pinned ? " · 고정" : "");

        private void PaintBoardCast(InfoView d, BoardModel page, Color us, Color them, Color left, Color right)
        {
            var s = d.Strip;
            var look = d.BoardLook;
            float u = d.Unit;
            bool wide = d.BoardWidth / u >= 500;
            s.Body.style.backgroundColor = look.Bg;
            s.Body.style.borderTopColor = look.Bg;
            s.CastMain = page.Main;
            s.Chip.Set(CastChip(s));
            Color chip = EnsureContrast(look.Accent, look.Bg, 4.5f, look.Light);
            s.Chip.Box.style.backgroundColor = chip;
            s.Chip.Tint(P4Contrast(chip));
            s.Centre.style.width = (wide ? 190 : 164) * u;
            s.N1.Set(page.A);
            s.N2.Set(page.B);
            s.N1.Tint(look.Text);
            s.N2.Tint(look.Text);
            s.NDash.Tint(look.Dim);
            s.N1.Box.style.fontSize = s.N2.Box.style.fontSize = (wide ? 29 : 24) * u;

            int cut = page.Top.IndexOf(" / ", StringComparison.Ordinal);
            // name-fit-v1 (jacob's first real match: '레이턴 오리…'): the room is what the strip really leaves.
            float room = (d.BoardWidth / u - (wide ? 190 : 164)) * .5f - 60f;
            FitCastClub(s.Club[0], page.Top.Substring(0, cut), room, u);
            FitCastClub(s.Club[1], page.Top.Substring(cut + 3), room, u);
            float share = -1;
            string possA = "", possB = "", shotA = "", shotB = "", onA = "", onB = "", lineA = "", lineB = "";
            bool ownLine = false;
            for (int i = 0; i < page.Rows; i++)
            {
                var row = page.Row[i];
                if (row.K == "점유율") { possA = row.A; possB = row.B; share = row.Share; }
                else if (row.K == "슈팅") { shotA = row.A; shotB = row.B; }
                else if (row.K == "유효 슛") { onA = row.A; onB = row.B; }
                // board-fm-v1: cards built from other figures (오늘 경기, 패스 성공률, 결정력) bring
                // their own line under each club name and, when they have one, the bar split.
                else if (row.K == "줄") { lineA = row.A; lineB = row.B; ownLine = true; }
                else if (row.K == "비율" && row.Share >= 0) share = row.Share;
            }
            // An early 0 : 0 is not worth a line; shots appear once either side has one.
            bool shots = CastCount(shotA) + CastCount(shotB) > 0;
            bool target = room >= 129f && shots && CastCount(onA) + CastCount(onB) > 0;
            s.Mini[0].Set(ownLine ? lineA : CastMini(possA, shotA, onA, shots, target));
            s.Mini[1].Set(ownLine ? lineB : CastMini(possB, shotB, onB, shots, target));
            for (int i = 0; i < 2; i++)
            {
                Color club = i == 0 ? us : them;
                club.a = 1f;
                // cast-glass-v1 (jacob 12-22 picked A 방송 유리판): on dark looks the club colour runs
                // in from the end as one smooth baked fade. Light looks, or a failed bake, keep the
                // five faint steps.
                var grad = look.Light ? null : CastFade(i, CastBand(club), i == 1);
                var first = s.Fade[i * 5];
                if (!ReferenceEquals(s.FadeShown[i], grad))
                {
                    s.FadeShown[i] = grad;
                    SetPicture(first, grad);
                    first.style.width = grad != null ? new StyleLength(Length.Percent(100)) : new StyleLength(17 * u);
                }
                s.Club[i].Tint(look.Text);
                s.Mini[i].Tint(grad != null ? Color.Lerp(look.Text, look.Dim, .35f) : look.Dim);
                s.Tile[i] = club;
                s.Letter[i].Tint(P4Contrast(club));
                s.Letter[i].Set(Short3Club(i == 0 ? page.Top.Substring(0, cut) : page.Top.Substring(cut + 3)));
                for (int k = 0; k < 5; k++)
                {
                    // Kept faint so the club name stays readable on any kit colour.
                    club.a = (look.Light ? .20f : .34f) * (5 - k) / 5f;
                    s.Fade[i * 5 + k].style.backgroundColor = grad != null ? Color.clear : club;
                }
            }
            s.Glass = !look.Light;
            bool known = share >= 0;
            s.PossL.style.width = new StyleLength(Length.Percent(known ? share : 50));
            s.PossL.style.backgroundColor = known ? left : look.Track;
            s.PossR.style.backgroundColor = known ? right : look.Track;
            PaintCastCrests(d, true);
        }

        // cast-glass-v1: one 64×1 picture per end (and one for the scorer card header) that fades the
        // club colour out. Remade only when the colour changes; never more than five alive.
        private readonly Texture2D[] _castFadeTex = new Texture2D[5];
        private readonly Color[] _castFadeCol = new Color[5];
        private bool _castFadeBroken;

        // White ink has to stay readable on the colour, and a near-black kit must still show.
        private static Color CastBand(Color club)
        {
            club.a = 1f;
            float lum = RelLum(club);
            return lum >= .179f ? Color.Lerp(club, Color.black, .45f) : lum < .02f ? Color.Lerp(club, Color.white, .18f) : club;
        }

        private Texture2D CastFade(int slot, Color colour, bool flip)
        {
            if (_castFadeBroken) return null;
            var old = _castFadeTex[slot];
            if (old != null && _castFadeCol[slot] == colour) return old;
            Texture2D made = null;
            try
            {
                const int W = 64;
                var rgba = new byte[W * 4];
                byte r = (byte)Mathf.RoundToInt(Mathf.Clamp01(colour.r) * 255f);
                byte g = (byte)Mathf.RoundToInt(Mathf.Clamp01(colour.g) * 255f);
                byte b = (byte)Mathf.RoundToInt(Mathf.Clamp01(colour.b) * 255f);
                for (int x = 0; x < W; x++)
                {
                    float t = (flip ? W - 1 - x : x) / (float)(W - 1);
                    int o = x * 4;
                    rgba[o] = r; rgba[o + 1] = g; rgba[o + 2] = b;
                    rgba[o + 3] = (byte)Mathf.RoundToInt(.82f * Mathf.Pow(1f - t, 1.35f) * 255f);
                }
                made = UploadPicture(null, new ArtworkPixels(W, 1, rgba), new System.IO.InvalidDataException("cast-fade"));
            }
            catch (Exception) { made = null; }
            if (made == null) { _castFadeBroken = true; return null; }
            made.hideFlags = HideFlags.HideAndDontSave;
            if (old != null) { try { UnityEngine.Object.Destroy(old); } catch (Exception) { } }
            _castFadeTex[slot] = made;
            _castFadeCol[slot] = colour;
            return made;
        }

        private static int CastCount(string value)
        {
            int n = 0;
            foreach (char c in value ?? "")
            {
                if (c < '0' || c > '9') break;
                n = Math.Min(999, n * 10 + (c - '0'));
            }
            return n;
        }

        // The whole name first, a little smaller if it must be; then its first word; three letters last.
        private static void FitCastClub(DeskLabel label, string team, float room, float u)
        {
            string name = InfoClub(team);
            float least = Mathf.Max(13.5f, 11f / PpPanelScale() / u), size = room / (DeskEm(name) * 1.06f);
            if (size < least)
            {
                int space = name.IndexOf(' ');
                string word = space > 1 && name[0] >= 128 ? name.Substring(0, space) : Short3Club(name);
                name = DeskEm(word) * 1.06f * least <= room ? word : Short3Club(name);
                size = room / (DeskEm(name) * 1.06f);
            }
            label.Set(name);
            label.Box.style.fontSize = Mathf.Clamp(size, least, 17f) * u;
        }

        private static string CastMini(string poss, string shots, string onTarget, bool showShots, bool showTarget)
        {
            // "점유 57%" alone, "57% · 슈팅 10 · 유효 4" once there are shots (fits the 129u name column).
            string text = CastCount(poss) > 0 ? (showShots ? poss : "점유 " + poss) : "";
            if (showShots) text += (text.Length > 0 ? " · " : "") + "슈팅 " + shots;
            if (showTarget) text += " (유효 " + onTarget + ")";
            return text;
        }

        // The player-record board already decodes both badges for this match. Borrow them while it
        // is open; otherwise the club-colour tile with the short name stands in.
        // The badges are read once per match and may come a little after the card: this runs on every tick and writes only on a change.
        private void PaintBoardBadge(InfoView d)
        {
            var s = d.Strip;
            bool live = s.BadgeOn && _ppBuiltFour && _ppHomeRaw != null && _ppHomeRaw == _infoHomeRaw && _ppAwayRaw == _infoAwayRaw;
            Texture2D badge = live ? _ppCrestTex[d.MineHome != s.BadgeTheirs ? 0 : 1] : null;
            if (badge == null) badge = null;   // a destroyed texture counts as none
            if (ReferenceEquals(badge, s.BadgeShown)) return;
            s.BadgeShown = badge;
            if (badge != null) SetPicture(s.Badge, badge);
            DeskShow(s.Badge, badge != null);
        }

        private void PaintCastCrests(InfoView d, bool repaint = false)
        {
            var s = d.Strip;
            bool live = _ppBuiltFour && _ppHomeRaw != null && _ppHomeRaw == _infoHomeRaw && _ppAwayRaw == _infoAwayRaw;
            for (int i = 0; i < 2; i++)
            {
                Texture2D badge = live ? _ppCrestTex[(i == 0) == d.MineHome ? 0 : 1] : null;
                if (badge == null) badge = null; // a destroyed texture counts as none
                bool same = ReferenceEquals(badge, s.CrestShown[i]);
                if (same && !repaint) continue;
                s.CrestShown[i] = badge;
                if (badge != null && !same) SetPicture(s.CrestImg[i], badge);
                DeskShow(s.CrestImg[i], badge != null);
                DeskShow(s.Letter[i].Box, badge == null);
                s.Crest[i].style.backgroundColor = badge != null ? (s.Glass ? Color.white : Color.clear) : s.Tile[i];
            }
        }

        // "경기 숫자 · 뛴 거리 · 팀 합계" over "뛴 거리 11.0km" under the tag 경기 숫자 → "팀 합계".
        private static string BoardOnce(string top, string tag, string main)
        {
            if (string.IsNullOrEmpty(top)) return "";
            var keep = new List<string>(3);
            foreach (var raw in top.Split('·'))
            {
                string part = raw.Trim();
                if (part.Length == 0 || part == tag || (main ?? "").StartsWith(part, StringComparison.Ordinal)) continue;
                keep.Add(part);
            }
            return string.Join(" · ", keep);
        }

        private static void PaintBoardTiles(StripView s, BoardModel page, Color lit, Color ink, Color dim, float width, float u)
        {
            float total = 0, room = width - 13;
            for (int i = 0; i < page.Rows; i++) total += TileNeed(page.Row[i]);
            for (int i = 0; i < 3; i++)
            {
                DeskShow(s.Tile3[i], i < page.Rows);
                if (i >= page.Rows) continue;
                var v = page.Row[i];
                float w = room * TileNeed(v) / Math.Max(1, total);
                s.Tile3[i].style.width = w * u;
                s.TileV[i].Set(v.B);
                s.TileK[i].Set(v.K);
                s.TileV[i].Tint(v.Mark ? lit : ink);
                s.TileK[i].Tint(dim);
                s.TileV[i].Box.style.fontSize = Math.Max(12.5f, Math.Min(19, (w - 2) / Math.Max(1, CaptionEm(v.B)) * 1.25f)) * u;
            }
        }

        private static float TileNeed(BoardRow v) => Math.Max(38, Math.Max(CaptionEm(v.B) * 15, CaptionEm(v.K) * 12.5f) + 6);

        private static void PaintBoardRows(StripView s, BoardModel page, InFmLook look, Color left, Color right, float width, float u)
        {
            for (int i = 0; i < s.Row.Length; i++)
            {
                var row = s.Row[i];
                DeskShow(row.Box, i < page.Rows);
                if (i >= page.Rows) continue;
                var v = page.Row[i];
                bool games = page.Kind == "other";
                // board-tiles-v1: 'stake' rows (condition of a man) carry one bar like the story rows.
                bool record = v.Share >= 0 && page.Kind is "note" or "stake";
                bool rail = v.Share >= 0 && !record;
                float mid = games ? 44 : 48;
                float side = games ? (width - 13 - mid) / 2 : page.Kind == "stake" ? (record ? 40 : 54) : 31;
                row.A.Box.style.width = (v.A == "" ? 0 : side) * u;
                row.B.Box.style.width = side * u;
                row.K.Box.style.width = (rail || games ? mid : width - 13 - side - (v.A == "" ? 0 : side)) * u;
                row.A.Set(v.A);
                row.K.Set(v.K);
                row.B.Set(v.B);
                var ink = v.Mark ? left : look.Text;
                row.K.Tint(ink);
                row.A.Tint(rail ? left : games ? EnsureContrast(BoardColor(v.C1, look.Text), look.Bg, 4.5f, look.Light) : ink);
                row.B.Tint(rail ? right : games ? EnsureContrast(BoardColor(v.C2, look.Text), look.Bg, 4.5f, look.Light) : ink);
                row.Box.style.backgroundColor = v.Mark ? look.Cell : Color.clear;
                DeskShow(row.Left, rail);
                DeskShow(row.Right, rail || record);
                if (rail)
                {
                    row.Left.style.backgroundColor = look.Track;
                    row.L.style.backgroundColor = left;
                    row.L.style.width = new StyleLength(Length.Percent(v.Share));
                }
                if (record) row.K.Box.style.width = (width - 13 - side - (page.Kind == "stake" ? 50 : 36)) * u;
                if (rail || record)
                {
                    row.Right.style.backgroundColor = look.Track;
                    row.R.style.backgroundColor = record ? BoardColor(v.C1, ink) : right;
                    row.R.style.width = new StyleLength(Length.Percent(record ? v.Share : 100 - v.Share));
                }
            }
        }

        private static void PaintBoardPlot(StripView s, BoardModel page, Color left, Color right, float u)
        {
            bool signed = page.Kind is "race" or "flow" or "half";
            float peak = signed ? 100 : .01f;
            for (int i = 0; i < page.Samples; i++) peak = Math.Max(peak, Math.Abs(page.Values[i]));
            for (int i = 0; i < s.Bars.Length; i++)
            {
                var bar = s.Bars[i];
                DeskShow(bar, i < page.Samples);
                if (i >= page.Samples) continue;
                float value = page.Values[i];
                float h = Math.Abs(value) / peak * (signed ? 22 : 44);
                bar.style.height = h * u;
                bar.style.marginBottom = signed ? (value < 0 ? 22 - h : 22) * u : 0;
                bar.style.backgroundColor = value < 0 || (page.Pair && (i & 1) == 1) ? right : left;
            }
        }
    }
}
