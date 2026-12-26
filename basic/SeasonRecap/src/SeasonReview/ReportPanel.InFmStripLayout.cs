using System;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        private bool _boardOn, _boardChat, _scorerChat;
        private string _capWhere = "board";
        private bool _capOne;   // board-one-v1: cap.where "one" = "board", and both on one plate
        private bool FmCaptionOn => _capOn && _capWhere != "chat";
        private bool MayDrawCaption => FmCaptionOn && !InFmPushStore.ChatLeaseActive;
        // ht-seat-v2 (PC 12-24, half-time with nothing moved): joined to the board it hung over the badges of FM's score. In a break it leaves the board
        // for the empty right part of FM's head; a board that was closed or folded keeps it.
        private bool SoloCaption => FmCaptionOn && (_capWhere == "solo" || _deskBreak && !_mvBoard.Folded && !_mvBoard.IsClosed(OverlayMatchKey));
        private bool DeskEnabled => _boardOn || _infoOn || FmCaptionOn;
        private bool StatsVisibleNow => _infoOn && !_deskBreak && !_ifAside && !_mvInfo.IsClosed(OverlayMatchKey) &&
            (_mvInfo.HasCustomPos || !((IsInFmGoalShowing && _igPlace == _infoPlace) ||
                (IsInFmScorerShowing && _scorerPlace == _infoPlace) || (_pkVisible && _infoPlace == "tc" && !_mvPk.HasCustomPos)));
        private bool BoardVisibleNow => (_boardOn || (FmCaptionOn && !SoloCaption)) && !_ifAside &&
            (!GoalOverBoard() && !CastRests() || _arOn) && !_pkVisible && !_mvBoard.IsClosed(OverlayMatchKey) &&
            BoardGapWidth() >= 180f * DeskUnit;
        private bool SoloVisibleNow => SoloCaption && MayDrawCaption && !_ifAside && !_mvCap.IsClosed(OverlayMatchKey);
        private readonly InFmMover _mvBoard = new("board", false, true), _mvCap = new("cap", false, true);

        // The reference FM header ends its score at 650/2538 and begins the
        // tactics controls at 1700/2538. Inset both ends and keep 8 physical px clear.
        // Geometry uses panel coordinates, without reading FM or its visual tree.
        private static float BoardGapWidth()
        {
            float scale = PpPanelScale(); // also samples _scaleW for this frame
            return Mathf.Max(0f, _scaleW * .41f - 16f) / scale;
        }
        private static (float Width, float X, float Y) BoardSeat(float unit)
        {
            // As large as the web board (600 px): on a 1440p screen it was 741 px and lay over the head of FM's data screen (PC 12-23). Never under 450 units.
            float width = Mathf.Min(Mathf.Clamp(600f / PpPanelScale(), 450f * unit, 556f * unit), BoardGapWidth());
            return (width, _scaleW * .464f / PpPanelScale() - width * .5f, 6f * unit);
        }

        private sealed partial class InFmMover
        {
            private bool IsStrip => Id is "board" or "cap";
            private bool _stripMoved, _stripBottom;
            private Action _onTap;
            private float _stripWidth, _stripHeight, _stripUnit, _stripZoom;
            private int _stripScreenW, _stripScreenH;
            private bool _stripRest;   // half-time: FM's own bar with its score and buttons is at the top
            private bool _restOwn;   // break-aside-v1: this place was given during a break
            private bool _stripReport, _reportOwn;   // report-seat-v1: FM's own page of figures is open; pulled while it is
            private bool InBreak => IsStrip && _owner?._deskBreak == true;
            private float _seatX, _seatY;   // free-place-v1: where the strip is drawn; the user's own place (_x, _y) changes by a pull only
            private float _stripRight, _stripUnder;   // _stripUnder: lower edge of the board the last time this was placed

            // strip-axes-v1: height is the size of the type, width is the room the row gets. The row is laid
            // out in width / height units, so a narrow or tall strip drops to its short form instead of
            // cutting text. The smallest rows that still read whole are 334 units (정보판) and 230 (비서).
            internal float StripRatio(bool height)
            {
                if (!_loaded) Load();
                return BoundStrip(height ? Axes.Height : Axes.Width, height);
            }

            private float BoundStrip(float value, bool height)
            {
                if (_stripUnit <= 0) return Mathf.Clamp(value, height ? .8f : .6f, 2f);
                bool board = Id == "board";
                float full = board ? BoardSeat(_stripUnit).Width : 470 * _stripUnit;
                float least = Mathf.Min(1f, (board ? 334 : 230) * _stripUnit / Mathf.Max(1f, full));
                if (height) return Mathf.Clamp(value, .8f, Mathf.Clamp(Mathf.Clamp(Axes.Width, .6f, 2f) / least, .8f, 2f));
                float min = Mathf.Max(.6f, least * Mathf.Clamp(Axes.Height, .8f, 2f));
                float max = Mathf.Min(2f, _scaleW / (PpPanelScale() * _scale * Mathf.Max(1f, full)));
                return Mathf.Clamp(value, min, Mathf.Max(min, max));
            }

            internal Rect StripBounds => new Rect(_seatX, _seatY, _stripWidth * _scale, _stripHeight * _scale);

            // The whole band is the handle. Keep its controls out of flex layout
            // and reveal them only inside the band, even if normal headers stay open.
            internal void AttachStrip(ReportPanel p, VisualElement holder, VisualElement box,
                InFmLook look, float unit, Action<bool> onFold, Action onPin = null)
            {
                holder.style.position = Position.Absolute;
                holder.style.alignItems = Align.FlexStart;
                AttachHeader(p, box, holder, box, look, false, 0, 0, 556 * unit, onFold);
                _onTap = onPin;
                if (_headerHover == null) return;
                _headerHover.OnlyInside = true;
                SetHov(_headerHover, false);
                // board-a-v1: the buttons stand in a column just outside the right edge, so they
                // never cover the numbers; the hover area reaches that column.
                float step = 19.5f * unit, outside = -23 * unit;
                FloatBtn(_xBtn, outside);
                FloatBtn(_minBtn, outside);
                FloatBtn(_gearBtn, outside);
                SizeDeskControls(unit);
                _xBtn.style.top = 0;
                _minBtn.style.top = step;
                _gearBtn.style.top = 2 * step;
                foreach (var b in new[] { _xBtn, _minBtn, _gearBtn })
                {
                    b.style.width = b.style.height = 19 * unit;
                    b.style.fontSize = 14 * unit;
                }
                _headerHover.RightPad = 26 * unit; _btnsInside = null;
            }

            // free-place-v1: at the right edge of the screen the column of buttons would lie outside it; it comes in over the strip's end.
            private bool? _btnsInside;
            private void SeatStripButtons(bool inside)
            {
                if (_btnsInside == inside || _xBtn == null || _minBtn == null || _gearBtn == null) return;
                _btnsInside = inside;
                _xBtn.style.right = _minBtn.style.right = _gearBtn.style.right = (inside ? 3 : -23) * _stripUnit;
            }

            internal void PlaceStrip(float width, float height, float unit, bool bottom)
            {
                if (_holder == null || width <= 0 || height <= 0) return;
                float under = Id == "cap" && _owner?._boardVisible == true ? _owner._mvBoard.StripBounds.yMax : 0f;
                bool rest = _owner?._deskBreak == true, report = PanelWatch.TeamReport;
                if (!report) _reportOwn = false;
                if (_stripRest == rest && _stripReport == report && _stripUnder == under && _stripWidth == width && _stripHeight == height && _stripUnit == unit && _stripZoom == _scale &&
                    _stripBottom == bottom && _stripScreenW == _scaleW && _stripScreenH == _scaleH) return;
                _stripWidth = _approxW = width; _stripUnder = under;
                _stripHeight = height; _stripRest = rest; _stripReport = report;
                _stripUnit = unit;
                _stripBottom = bottom;
                _stripScreenW = _scaleW;
                _stripScreenH = _scaleH;
                ApplyStripPlace();
            }

            private void ApplyStripPlace()
            {
                if (_stripWidth <= 0 || _holder == null) return;
                _stripZoom = _scale;
                float k = PpPanelScale(), sw = _scaleW / k, sh = _scaleH / k;
                float w = _stripWidth * _scale, h = _stripHeight * _scale;
                var seat = BoardSeat(_stripUnit);
                _defX = _stripBottom ? (sw - w) * .5f : seat.X + (seat.Width - w) * .5f;
                _defY = _stripBottom ? sh * .75f - h - 8f * _stripUnit : seat.Y;
                // free-place-v1 (a player on FM코리아 12-24: the board put into a corner came back to the middle; jacob 14:09 KST "그냥 어디든 놓을수있게바꿀까",
                // "사람마다 스킨도달라서 위치도다르고하니까"): a place given by hand is kept anywhere on the screen, over FM's own bar and in a break too. What
                // follows about FM's bar fits its usual skin and only serves the first place.
                bool free = HasCustomPos, held = _dragging || ReferenceEquals(_owner?._activeResize, this);
                bool pullLeft = free && _edge == Grip.Left && ReferenceEquals(_owner?._activeResize, this);
                float x = Mathf.Clamp(pullLeft ? _stripRight - w : PosX, 0f, Mathf.Max(0f, sw - w));
                float y = Mathf.Clamp(PosY, 0f, Mathf.Max(0f, sh - h));
                // The free subtitle may sit right under FM's toolbar (jacob 12-22 "더 위로안올라가져").
                float belowHeader = Id == "cap" ? Mathf.Max(50f / k, 54f * _stripUnit) : Mathf.Max(72f / k, 92f * _stripUnit);
                if (!free && y < belowHeader)
                {
                    float left = sw * .259f + 8f / k, gap = BoardGapWidth();
                    if (w > gap + .001f) y = Mathf.Min(belowHeader, Mathf.Max(0f, sh - h));
                    else x = Mathf.Clamp(x, left, Mathf.Max(left, left + gap - w));
                }
                if (!free) { _defX = x; _defY = y; }
                else if (held) { _x = x; _y = y; }   // a wider card or a smaller window moves only the drawing, so the corner is not lost for good
                // cap-under-v1 (PC 12-23: the taller board lay under the 비서): a place saved below the old, lower board moves down with the new one.
                if (!free && _stripUnder > 0f)
                {
                    var board = _owner._mvBoard.StripBounds;
                    if (x < board.xMax && x + w > board.xMin && y < board.yMax && y + h > board.yMin && board.yMax + 4f * _stripUnit + h <= sh) y = board.yMax + 4f * _stripUnit;
                }
                if (_stripRest && !free) y = Mathf.Min(Mathf.Max(y, .058f * sh), Mathf.Max(0f, sh - h));   // drawn lower for the break (st-ht-v1 of the web stage)
                // break-aside-v1 (PC 12-26): at half-time and full time FM's scoreboard moves to the middle of the top edge, under a board the user had put there
                // for the match. Only then is it drawn just below; its own place is kept and comes back. A place given during a break is left alone.
                if (_stripRest && free && !held && !_restOwn && y < .055f * sh && x < .64f * sw && x + w > .36f * sw) y = Mathf.Min(.058f * sh, Mathf.Max(0f, sh - h));
                // ht-seat-v1 (PC 12-23, half-time): it lay over the momentum graph and a player's name. FM's half-time and full-time screens leave the
                // right part of their head (.60 to .98 of the width, .12 to .28 of the height) empty.
                // report-seat-v1 (jacob 12-26, the result page after 0-3): the 비서 he had put on the pitch lay over FM's momentum graph there. His place is for the
                // pitch: on FM's page of figures it takes this empty part too, unless he pulls it on that page.
                if (held && _stripReport) _reportOwn = true;
                if (_stripRest && Id == "cap" && (!free || _stripReport && !_reportOwn) && !held && w <= .36f * sw && h <= .14f * sh) { x = .98f * sw - w; y = .2f * sh - h * .5f; }
                _seatX = x; _seatY = y;
                SeatStripButtons(x + w + 26 * _stripUnit * _scale > sw);
                _holder.style.left = x;
                _holder.style.top = y;
                if (Id == "board" && _owner != null) _owner._infoBuiltPlace = null;
                _owner?.InvalidateSubPlacement();
            }
        }
    }
}
