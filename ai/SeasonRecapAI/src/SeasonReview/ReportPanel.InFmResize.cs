using System;
using System.Diagnostics;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        private sealed partial class InFmMover
        {
            private enum Grip { Left, Right, Bottom, Corner }
            private readonly InFmSizeState _size = new();
            private readonly VisualElement[] _handles = new VisualElement[4];
            private InFmSizeState.Size Axes => _size.Active;
            private float _scale
            {
                get => Axes.Zoom;
                set => Axes.Zoom = value;
            }
            internal float HeightRatio => Axes.Height;
            internal float R3Zoom => _scale;
            internal bool Compact { get { if (!_loaded) Load(); return _size.Compact; } }
            private Action<float, float> _reflow;
            private float _naturalW, _naturalH, _startHeight, _startRatio, _fixedX, _fixedY;
            private int _startCursorY, _axesFrame;
            private Grip _edge;
            private bool _pin, _lateAxes;
            private HoverSet _sizeHover;
            internal bool OwnsHover(HoverSet set) => ReferenceEquals(_sizeHover, set);

            internal string PlaceTail()
            {
                if (!_loaded) Load();
                return _size.Format(Id == "scorer");
            }

            internal void SetCompact(bool compact)
            {
                if (Id != "scorer" || Compact == compact) return;
                EndResize(true);
                _size.Compact = compact;
                _hasClick = _pin = false;
                Save();
            }

            // Register only after building the controls, or when switching big/small mode.
            // Dimensions are UI Toolkit panel units, independent of the uniform corner zoom.
            internal void BindReflow(float baseW, float baseH, Action<float, float> layout)
            {
                if (!_loaded) Load();
                _naturalW = baseW;
                _naturalH = baseH;
                _reflow = layout;
                _lateAxes = false;
                _scale = LimitPp4Zoom(_scale);
                ApplyAxes();
                if (_scaleHost != null) ApplyResize();
            }

            private float BoundRatio(float value, bool height)
            {
                if (IsPp4 && !height && _owner._pp4 is { } v && v.NaturalWidth > 0)
                {
                    float cap = Screen.width / (PpPanelScale() * _scale) * .5f;
                    float floor = P4Least(_owner._ppColBody) * v.Unit;
                    return Mathf.Clamp(value, Mathf.Min(cap, floor) / v.NaturalWidth, cap / v.NaturalWidth);
                }
                if (IsStrip) return BoundStrip(value, height);
                if (_reflow == null) return Mathf.Clamp(value, .8f, 2f);
                float room = height ? Screen.height / PpPanelScale() - EventTop : Screen.width / PpPanelScale();
                float max = Mathf.Min(1.6f, room / (_scale * (height ? _naturalH : _naturalW)));
                float min = Id == "scorer" ? Mathf.Clamp(12f / (16f * R3Unit() * PpPanelScale() * _scale), .8f, 1f)
                    : height ? .8f : .9f;
                return Mathf.Clamp(value, min, Mathf.Max(min, max));
            }

            private void ApplyAxes()
            {
                if (IsStrip)
                {
                    // The painter reads StripRatio and lays the row out again.
                    if (_owner != null) _owner._deskNextPaint = default;
                    _lateAxes = false;
                    _fitResize = true;
                    return;
                }
                if (_reflow != null)
                {
                    float w = _naturalW * BoundRatio(Axes.Width, false);
                    float h = _naturalH * BoundRatio(Axes.Height, true);
                    _reflow(w, h);
                    _approxW = w;
                }
                else if (IsPp4)
                {
                    var v = _owner._pp4;
                    if (v == null || v.NaturalWidth <= 0) return;
                    v.Width = v.NaturalWidth * BoundRatio(Axes.Width, false);
                    _scaleBox.style.width = v.Width;
                    _owner.FitPp4List(_scale);
                }
                else if (_scaleBox != null)
                {
                    // Legacy cards can be attached before their body has been populated.
                    // Wait for a measurable card. Never cache a folded or zero-sized frame.
                    _lateAxes = !ApplyFlexSize();
                }
                _fitResize = true;
            }

            // Several older builders lock width to a pixel min/max pair. A new width
            // alone would leave Yoga pinned to that original size (e.g. PK and notices).
            // Keep percentage caps and content-sized limits controlled by the builder.
            private struct PixelLimits
            {
                private StyleLength _minW, _maxW, _minH, _maxH;

                internal void Read(VisualElement box)
                {
                    var s = box.style;
                    _minW = s.minWidth; _maxW = s.maxWidth;
                    _minH = s.minHeight; _maxH = s.maxHeight;
                }

                internal void Apply(VisualElement box, float w, float h)
                {
                    var s = box.style;
                    if (FixedPixels(_minW)) s.minWidth = _minW.value.value * w;
                    if (FixedPixels(_maxW)) s.maxWidth = _maxW.value.value * w;
                    if (FixedPixels(_minH)) s.minHeight = _minH.value.value * h;
                    if (FixedPixels(_maxH)) s.maxHeight = _maxH.value.value * h;
                }
            }

            private PixelLimits _limits;
            private StyleLength _oldW, _oldH, _hostW, _hostH;
            private bool _measured, _matchW, _matchH;
            private static bool FixedPixels(StyleLength length) => length.keyword == StyleKeyword.Undefined &&
                length.value.unit == LengthUnit.Pixel && length.value.value > 0;
            private static bool SamePixels(StyleLength length, float target) =>
                FixedPixels(length) && Mathf.Abs(length.value.value - target) < 2f;

            private bool ApplyFlexSize()
            {
                if (Id == "month" ? _owner._moMin : Folded) return false;
                if (!_measured)
                {
                    var bounds = _scaleBox.layout;
                    if (!float.IsFinite(bounds.width) || !float.IsFinite(bounds.height) ||
                        bounds.width < 2 || bounds.height < 2) return false;
                    _naturalW = bounds.width;
                    _naturalH = bounds.height;
                    _limits.Read(_scaleBox);
                    _oldW = _scaleBox.style.width;
                    _oldH = _scaleBox.style.height;
                    _hostW = _scaleHost.style.width;
                    _hostH = _scaleHost.style.height;
                    _matchW = !ReferenceEquals(_scaleHost, _scaleBox) && SamePixels(_hostW, _naturalW);
                    _matchH = !ReferenceEquals(_scaleHost, _scaleBox) && SamePixels(_hostH, _naturalH);
                    _measured = true;
                    RememberRows(_scaleBox, 0);
                }

                // Only resize layout boxes. Text, rings, photos and icon shapes retain their aspect.
                float w = Mathf.Max(48, _naturalW * Axes.Width);
                float h = Mathf.Max(30, _naturalH * Axes.Height);
                StyleLength width = Axes.Width == 1 ? _oldW : new StyleLength(w);
                StyleLength height = Axes.Height == 1 ? _oldH : new StyleLength(h);
                _limits.Apply(_scaleBox, Axes.Width, Axes.Height);
                _scaleBox.style.width = width;
                _scaleBox.style.height = height;
                if (_matchW) _scaleHost.style.width = Axes.Width == 1 ? _hostW : width;
                if (_matchH) _scaleHost.style.height = Axes.Height == 1 ? _hostH : height;
                for (int i = 0; i < _rowCount; i++)
                {
                    ref var row = ref _rows[i];
                    row.Limits.Apply(row.Box, row.Width > 0 ? Axes.Width : 1f, row.Height > 0 ? Axes.Height : 1f);
                    if (row.Width > 0) row.Box.style.width = row.Width * Axes.Width;
                    if (row.Height > 0) row.Box.style.height = Mathf.Max(16, row.Height * Axes.Height);
                }
                return true;
            }

            private void ReleaseFoldHeight()
            {
                if (!_measured || _scaleBox == null || Axes.Height == 1) return;
                _scaleBox.style.height = _oldH;
                if (_matchH) _scaleHost.style.height = _hostH;
            }

            private struct FlexRow { public VisualElement Box; public float Width, Height; public PixelLimits Limits; }
            private FlexRow[] _rows;
            private int _rowCount;

            // Snapshot fixed body rows once, on the first axis change. Auto/percent/flex
            // children already participate in Yoga layout. Never traverse another panel.
            private void RememberRows(VisualElement root, int depth)
            {
                if (depth >= 3) return;
                int count = Math.Min(root.childCount, 48);
                for (int i = 0; i < count && _rowCount < 64; i++)
                {
                    var child = root.ElementAt(i);
                    if (child == null || child.childCount == 0 || child.style.position.value == Position.Absolute) continue;
                    var r = child.layout;
                    if (r.width < .55f * _naturalW || r.height < 16 || !float.IsFinite(r.width)) continue;
                    var w = child.style.width;
                    var h = child.style.height;
                    bool fixedW = SamePixels(w, r.width), fixedH = SamePixels(h, r.height);
                    if (fixedW || fixedH)
                    {
                        _rows ??= new FlexRow[64];
                        ref var row = ref _rows[_rowCount++];
                        row = new FlexRow { Box = child, Width = fixedW ? w.value.value : 0, Height = fixedH ? h.value.value : 0 };
                        row.Limits.Read(child);
                    }
                    if (r.height > 44f) RememberRows(child, depth + 1);
                }
            }

            private void ClearMeasured()
            {
                if (_rowCount != 0) Array.Clear(_rows, 0, _rowCount);
                _rowCount = 0;
                _measured = _matchW = _matchH = _lateAxes = _pin = false;
            }

            private void AttachResizeGrips(ReportPanel owner, VisualElement box, bool right)
            {
                // strip-axes-v1 (jacob 12-22 '다들 사이즈 조절 가능하게 · 가로 세로'): the edges work here too.
                if (IsStrip)
                {
                    for (int i = 0; i < _handles.Length; ++i) AddGrip(box, (Grip)i, right);
                    _corner = _handles[(int)Grip.Corner];
                    _cornerFolded = Folded;
                    _sizeHover = new HoverSet { Box = box, Btns = _handles, Edges = true };
                    owner._hovSets.Add(_sizeHover);
                    owner._hoverCount = -1;
                    SetHov(_sizeHover, false);
                    SetGripsVisible(!Folded);
                    return;
                }
                for (int i = 0; i < _handles.Length; ++i) AddGrip(box, (Grip)i, right);
                _corner = _handles[(int)Grip.Corner];
                // edge-why-v1 (PC kit2/kit3: pp right-edge drag opened a row, no resize): a press within 24 px of the box's
                // left/right edge that did not land on a grip logs what took it and where the grip was (≤ 10 lines per card).
                // edge-catch-v1 (jacob 6.0.34 by hand: corner resizes, width-only/height-only do not): rows/scroller under the
                //   10 px strips took the press. The box sees every press first (trickle-down), so a press inside a grip band
                //   now starts that edge's resize here and never reaches the row.
                var miss = DelegateSupport.ConvertDelegate<EventCallback<PointerDownEvent>>(InFmCost.Bind<PointerDownEvent>(e =>
                {
                    try
                    {
                        if (e.button != 0) return;
                        var bb = SeenPart(box.worldBound); float px = e.position.x, py = e.position.y;
                        if (!(px >= bb.xMax - 24f || px <= bb.xMin + 24f || py >= bb.yMax - 24f)) return;
                        VisualElement t = null; try { t = (e.target as Il2CppInterop.Runtime.InteropTypes.Il2CppObjectBase)?.TryCast<VisualElement>(); } catch (Exception) { }
                        for (var q = t; q != null; q = q.parent) foreach (var hnd in _handles) if (hnd != null && q.Pointer == hnd.Pointer) return;   // Fable c73 S-1: wrappers differ, compare native pointers
                        if (_resizeOn && !(Id == "month" ? _owner._moMin : Folded) && GameHasFocus() && _handles[(int)Grip.Corner] != null)
                        {
                            float band = 12f * _scale, cb = 18f * _scale;
                            bool l = px <= bb.xMin + band, r = px >= bb.xMax - band, b = py >= bb.yMax - band;
                            bool below = py >= bb.yMin + 32f * _scale && py <= bb.yMax - 13f * _scale;
                            Grip? pick = null;
                            // catch-in-v1 (jacob 12-22, 7 d354ae72: 득점 카드 "접기 ▲" did nothing): children drawn outside the box
                            //   (the scorer card's 펼친 표 + its 접기 row hang below it) are not the box's edge. A press there
                            //   was taken as a bottom-edge resize and never reached the row. Only presses inside the box count.
                            bool inBox = px >= bb.xMin - 1f && px <= bb.xMax + 1f && py >= bb.yMin - 1f && py <= bb.yMax + 1f;
                            if (!inBox) { }
                            else if (py >= bb.yMax - cb && (_rightCorner ? px <= bb.xMin + cb : px >= bb.xMax - cb)) pick = Grip.Corner;
                            else if (b) pick = Grip.Bottom;
                            else if ((l || r) && below) pick = l ? Grip.Left : Grip.Right;
                            if (pick is Grip edge)
                            {
                                e.StopPropagation();
                                if (_resizeLines < 10) ResizeLog(FormattableString.Invariant($"edge catch {edge} x={px:0} y={py:0} box={bb.xMin:0}-{bb.xMax:0}/{bb.yMin:0}-{bb.yMax:0} target={t?.name}/{t?.GetType().Name}"));
                                try { BeginResize(edge, true); } catch (Exception ex) { FailResize(ex); }
                                return;
                            }
                        }
                        if (_resizeLines >= 10 || !(px >= bb.xMax - 24f || px <= bb.xMin + 24f)) return;
                        var g = _handles[(int)Grip.Right]; var gb = g?.worldBound ?? default;
                        ResizeLog(FormattableString.Invariant($"edge miss x={px:0} box={bb.xMin:0}-{bb.xMax:0} grip={gb.xMin:0}-{gb.xMax:0} y{gb.yMin:0}-{gb.yMax:0} vis={g?.resolvedStyle.visibility} disp={g?.resolvedStyle.display} hot={_rszHot} on={_resizeOn} target={t?.name}/{t?.GetType().Name} idx={(g?.parent == null ? -1 : g.parent.IndexOf(g))}/{g?.parent?.childCount}"));
                    }
                    catch (Exception) { }
                }));
                box.RegisterCallback(miss, TrickleDown.TrickleDown);
                _sizeCallbacks.Add(miss);
                _cornerFolded = Id == "month" ? owner._moMin : Folded;
                _sizeHover = new HoverSet { Box = box, Btns = _handles, Edges = true };
                owner._hovSets.Add(_sizeHover);
                owner._hoverCount = -1; // A replacement grip can keep the same list size.
                SetHov(_sizeHover, false);
                SetGripsVisible(!_cornerFolded);
            }

            // grip-top-v1 (PC kit2 6.0.33: pp right-edge drag clicked a row instead): rows built after the grips are later
            // siblings, so they sit on top and take the pointer. Corners sat over the footer and still worked. Keep the four
            // grips the box's last children (checked twice a second; only moves them when something was added after).
            private int _gripTopAt;
            private void KeepGripsOnTop()
            {
                var box = _corner?.parent;
                if (box == null) return;
                int n = box.childCount;
                if (n > 0 && ReferenceEquals(box.ElementAt(n - 1), _corner)) return;
                for (int i = 0; i < _handles.Length; ++i) _handles[i]?.BringToFront();
            }

            private void SetGripsVisible(bool on)
            {
                for (int i = 0; i < _handles.Length; ++i)
                    if (_handles[i] != null) _handles[i].style.display = on ? DisplayStyle.Flex : DisplayStyle.None;
                if (!on) { _rszHot = false; EndResize(true); }
            }

            private void AddGrip(VisualElement box, Grip edge, bool right)
            {
                var hit = _handles[(int)edge] = new VisualElement { pickingMode = PickingMode.Position };
                var s = hit.style;
                s.position = Position.Absolute;
                bool side = edge == Grip.Left || edge == Grip.Right;
                bool left = edge == Grip.Left || (edge == Grip.Corner && right);
                if (side)
                {
                    s.width = 10f;
                    s.top = IsStrip ? 0f : 32f;   // grip-top-v1b (Fable c71): side strips start below the header so ×/fold stay clickable now grips sit on top
                    s.bottom = 13f;
                    if (left) s.left = 0f; else s.right = 0f;
                }
                else
                {
                    s.bottom = 0f;
                    if (edge == Grip.Bottom) { s.height = 10f; s.left = s.right = 18f; }
                    else { s.width = s.height = 18f; if (left) s.left = 0f; else s.right = 0f; }
                }
                s.alignItems = Align.Center;
                s.justifyContent = Justify.Center;
                var mark = new VisualElement { pickingMode = PickingMode.Ignore };
                var stroke = new StyleColor(new Color(.96f, .98f, 1f, .94f));
                if (edge == Grip.Corner)
                {
                    mark.style.width = mark.style.height = 12f;
                    mark.style.borderBottomWidth = 2f;
                    mark.style.borderBottomColor = stroke;
                    if (left) { mark.style.borderLeftWidth = 2f; mark.style.borderLeftColor = stroke; }
                    else { mark.style.borderRightWidth = 2f; mark.style.borderRightColor = stroke; }
                }
                else
                {
                    mark.style.backgroundColor = stroke;
                    if (side)
                    {
                        mark.style.height = new StyleLength(Length.Percent(44f));
                        mark.style.maxHeight = 46f;
                        mark.style.width = 2f;
                    }
                    else { mark.style.width = 50f; mark.style.height = 2f; }
                }
                hit.Add(mark);
                var enter = DelegateSupport.ConvertDelegate<EventCallback<PointerEnterEvent>>(InFmCost.Bind<PointerEnterEvent>(_ => _rszHot = true));
                var leave = DelegateSupport.ConvertDelegate<EventCallback<PointerLeaveEvent>>(InFmCost.Bind<PointerLeaveEvent>(_ => _rszHot = false));
                var down = DelegateSupport.ConvertDelegate<EventCallback<PointerDownEvent>>(InFmCost.Bind<PointerDownEvent>(e =>
                {
                    if (e.button != 0 || !_resizeOn || !ReferenceEquals(_handles[(int)edge], hit) ||
                        (Id == "month" ? _owner._moMin : Folded) || !GameHasFocus()) return;
                    e.StopPropagation();
                    try { BeginResize(edge); } catch (Exception ex) { FailResize(ex); }
                }));
                hit.RegisterCallback(enter, TrickleDown.NoTrickleDown);
                hit.RegisterCallback(leave, TrickleDown.NoTrickleDown);
                hit.RegisterCallback(down, TrickleDown.TrickleDown);
                _sizeCallbacks.Add(enter); _sizeCallbacks.Add(leave); _sizeCallbacks.Add(down);
                box.Add(hit);
                SeatGrip(edge);
            }

            // The grips stand on what is seen, not on the empty edge of the box.
            private void SeatGrip(Grip edge)
            {
                var hit = _handles[(int)edge];
                if (hit == null || IsStrip || !_blankSeated) return;
                var s = hit.style;
                bool side = edge == Grip.Left || edge == Grip.Right, left = edge == Grip.Left || edge == Grip.Corner && _rightCorner;
                s.bottom = (side ? 13f : 0f) + _blankIn.w;
                if (side) s.top = 32f + _blankIn.y;
                if (edge == Grip.Bottom) { s.left = 18f + _blankIn.x; s.right = 18f + _blankIn.z; }
                else if (left) s.left = _blankIn.x; else s.right = _blankIn.z;
            }

            private void BeginResize(Grip edge, bool caught = false)   // Fable c73 S-2: caught presses (row ends) never count as the double-press size reset
            {
                if (!GetCursorPos(out var cursor)) return;
                long now = Stopwatch.GetTimestamp();
                if (!caught && _hasClick && _edge == edge && now - _lastClick <= Stopwatch.Frequency * .4)
                {
                    _hasClick = false;
                    EndResize(false);
                    ResetDimensions(false);
                    SaveResize();
                    return;
                }
                // Never replace a pending opposite edge with a new one mid-layout.
                // pp-rsz-v1 (jacob 12-18 01:58 KST '어떤방향도 사이즈 조절이안대'): FinishResizeLayout can return without clearing
                //   the pending save (late axes / unmeasured box), which blocked every later press. Settle it and go on.
                if (_saveAfterFit)
                {
                    FinishResizeLayout();
                    if (_saveAfterFit) { _saveAfterFit = false; SaveResize(); }
                }
                _lastClick = now; _hasClick = !caught;
                _owner._activeResize?.EndResize(true);
                var r = _scaleBox.worldBound;
                float unit = PpPanelScale();
                _startWidth = r.width * unit;
                _startHeight = r.height * unit;
                if (!float.IsFinite(_startWidth) || !float.IsFinite(_startHeight) || _startWidth < 1 || _startHeight < 1) return;
                _edge = edge;
                _fixedX = edge == Grip.Left ? r.xMax : r.xMin;
                _fixedY = r.yMin;
                _stripRight = PosX + _stripWidth * _scale;
                _startRatio = BoundRatio(edge == Grip.Bottom ? Axes.Height : Axes.Width, edge == Grip.Bottom);
                _startScale = _scale; _startCursorX = cursor.X; _startCursorY = cursor.Y;
                _owner._activeResize = this; _dragging = false;
                _edgeLogged = false;
                if (edge != Grip.Corner) ResizeLog(FormattableString.Invariant($"edge begin {edge} w={_startWidth:0} h={_startHeight:0} ratio={_startRatio:0.###} axes={Axes.Width:0.###}x{Axes.Height:0.###} scale={_scale:0.###} pp4={IsPp4} reflow={_reflow != null}"));   // edge-why-v1b
            }
            private bool _edgeLogged;

            internal void DragResize()
            {
                try
                {
                    // UI Toolkit resolves Yoga after this tick. Read the preceding drag
                    // before processing another delta or committing a mouse-up.
                    if (_pin && _scaleBox != null && _axesFrame != Time.frameCount) FinishResizeLayout();
                    if (!_resizeOn || _scaleHost == null || !GameHasFocus() || !IsDown(VkLButton)) { EndResize(true); return; }
                    if (!GetCursorPos(out var cursor)) return;
                    float dx = cursor.X - _startCursorX;
                    float dy = cursor.Y - _startCursorY;
                    if (_edge == Grip.Corner)
                    {
                        float delta = (_rightCorner ? -dx : dx) * (Centred ? 2f / (1f - _blank.x - _blank.z) : 1f / (1f - (_rightCorner ? _blank.x : _blank.z)));
                        float zoom = LimitPp4Zoom(Snap(_startScale * (_startWidth + delta) / _startWidth));
                        if (zoom == _scale) return;
                        _scale = zoom;
                        if (_reflow != null || IsPp4) ApplyAxes();
                        ApplyResize();
                    }
                    else
                    {
                        bool height = _edge == Grip.Bottom;
                        float delta = height ? dy : _edge == Grip.Left ? -dx : dx;
                        // A strip on its own place grows from the middle, so its edge moves by half.
                        if (IsStrip && !height && !HasCustomPos) delta *= 2f;
                        float next = BoundRatio(InFmSizeState.Drag(_startRatio, delta, height ? _startHeight : _startWidth), height);
                        if (next == (height ? Axes.Height : Axes.Width))
                        {
                            if (!_edgeLogged && Math.Abs(delta) > 12f) { _edgeLogged = true; ResizeLog(FormattableString.Invariant($"edge blocked {_edge} delta={delta:0} want={InFmSizeState.Drag(_startRatio, delta, height ? _startHeight : _startWidth):0.###} bound={next:0.###} nat={(_owner._pp4?.NaturalWidth ?? _naturalW):0} sw={Screen.width} ps={PpPanelScale():0.###}")); }   // edge-why-v1b
                            return;
                        }
                        if (!_edgeLogged) { _edgeLogged = true; ResizeLog(FormattableString.Invariant($"edge moves {_edge} {(height ? Axes.Height : Axes.Width):0.###}→{next:0.###}")); }
                        if (height) Axes.Height = next; else Axes.Width = next;
                        _axesFrame = Time.frameCount;
                        _pin = !IsStrip;   // strips keep their edge in ApplyStripPlace
                        ApplyAxes();
                    }
                    _hasClick = false;
                }
                catch (Exception ex) { FailResize(ex); }
            }

            // Resolve the anchor against the actual post-flex bounds, including centred
            // and right-aligned holders. Translation is applied separately from uniform zoom.
            private void PinEdge(Rect r)
            {
                if (!_pin) return;
                float k = InFmTextK();
                if (_edge == Grip.Bottom) Axes.OffsetY = (_nudgeY + _fixedY - r.yMin) * k;
                else Axes.OffsetX = (_nudgeX + _fixedX - (_edge == Grip.Left ? r.xMax : r.xMin)) * k;
                _pin = false;
            }

            private void ResetDimensions(bool both)
            {
                _pin = _lateAxes = _saveAfterFit = false;
                if (both) _size.ResetSizes(); else Axes.Reset();
                if (_scaleHost == null) return;
                if (_reflow != null || _measured || IsPp4 || IsStrip) ApplyAxes();
                Nudge(0, 0);
                ApplyResize();
                FitOnScreen();
            }
        }
    }
}
