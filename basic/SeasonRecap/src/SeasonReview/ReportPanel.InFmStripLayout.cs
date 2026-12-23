using System;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        private bool _boardOn, _boardChat, _scorerChat;
        private string _capWhere = "board";
        private bool FmCaptionOn => _capOn && _capWhere != "chat";
        private bool MayDrawCaption => FmCaptionOn && !InFmPushStore.ChatLeaseActive;
        private bool SoloCaption => FmCaptionOn && _capWhere == "solo";
        private bool DeskEnabled => _boardOn || _infoOn || FmCaptionOn;
        private bool StatsVisibleNow => _infoOn && !_ifAside && !_mvInfo.IsClosed(OverlayMatchKey) &&
            (_mvInfo.HasCustomPos || !((IsInFmGoalShowing && _igPlace == _infoPlace) ||
                (IsInFmScorerShowing && _scorerPlace == _infoPlace) || (_pkVisible && _infoPlace == "tc" && !_mvPk.HasCustomPos)));
        private bool BoardVisibleNow => (_boardOn || (FmCaptionOn && !SoloCaption)) && !_ifAside &&
            !IsInFmGoalShowing && !_pkVisible && !_mvBoard.IsClosed(OverlayMatchKey) &&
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
            float width = Mathf.Min(556f * unit, BoardGapWidth());
            return (width, _scaleW * .464f / PpPanelScale() - width * .5f, 6f * unit);
        }

        private sealed partial class InFmMover
        {
            private bool IsStrip => Id is "board" or "cap";
            private bool _stripMoved, _stripBottom;
            private Action _onTap;
            private float _stripWidth, _stripHeight, _stripUnit, _stripZoom;
            private int _stripScreenW, _stripScreenH;
            private float _stripRight;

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

            internal Rect StripBounds => new Rect(PosX, PosY, _stripWidth * _scale, _stripHeight * _scale);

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
                _headerHover.RightPad = 26 * unit;
            }

            internal void PlaceStrip(float width, float height, float unit, bool bottom)
            {
                if (_holder == null || width <= 0 || height <= 0) return;
                if (_stripWidth == width && _stripHeight == height && _stripUnit == unit && _stripZoom == _scale &&
                    _stripBottom == bottom && _stripScreenW == _scaleW && _stripScreenH == _scaleH) return;
                _stripWidth = _approxW = width;
                _stripHeight = height;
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
                bool pullLeft = HasCustomPos && _edge == Grip.Left && ReferenceEquals(_owner?._activeResize, this);
                float x = Mathf.Clamp(pullLeft ? _stripRight - w : PosX, 0f, Mathf.Max(0f, sw - w));
                float y = Mathf.Clamp(PosY, 0f, Mathf.Max(0f, sh - h));
                // The free subtitle may sit right under FM's toolbar (jacob 12-22 "더 위로안올라가져").
                float belowHeader = Id == "cap" ? Mathf.Max(50f / k, 54f * _stripUnit) : Mathf.Max(72f / k, 92f * _stripUnit);
                if (y < belowHeader)
                {
                    float left = sw * .259f + 8f / k, gap = BoardGapWidth();
                    if (w > gap + .001f) y = Mathf.Min(belowHeader, Mathf.Max(0f, sh - h));
                    else x = Mathf.Clamp(x, left, Mathf.Max(left, left + gap - w));
                }
                if (HasCustomPos) { _x = x; _y = y; }
                else { _defX = x; _defY = y; }
                _holder.style.left = x;
                _holder.style.top = y;
                if (Id == "board" && _owner != null) _owner._infoBuiltPlace = null;
                _owner?.InvalidateSubPlacement();
            }
        }
    }
}
