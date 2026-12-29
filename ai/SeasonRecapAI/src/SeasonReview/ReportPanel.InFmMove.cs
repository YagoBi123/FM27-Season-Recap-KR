using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Runtime.InteropServices;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview {
    /// <summary>infm-move-v1 (LAB, default OFF; always active on 'pp'): shared header drag, '–'/'+' fold, '×' close-for-match, saved placement, RightBesidePp, and InFmStepAside.</summary>
    internal sealed partial class ReportPanel {
        [StructLayout(LayoutKind.Sequential)] private struct PpPoint { public int X, Y; }
        [DllImport("user32.dll")] private static extern bool GetCursorPos(out PpPoint p);

        private sealed partial class InFmMover {
            public readonly string Id;
            public readonly bool AlwaysPlace;
            public bool OnlyThis;   // move-one-v1 (Fable FIX-2): × on a passing card (GOAL, scorer, notices, caption) closes that card only
            public bool UseRight, HasCustomPos, Folded;
            private readonly List<object> _cb = new();
            private VisualElement _holder, _box, _grip;
            private Button _gearBtn, _minBtn, _xBtn;   // Open the overlay list from any persistent header.
            private VisualElement _bar; private bool _thin;   // thin-head-v1
            private Label _foldLbl;
            // A sibling of the card, never part of the content's layout, pivot or saved bounds.
            private VisualElement _editStrip;
            private Label _editSize;
            private bool _docked, _editHot, _saveAfterFit;
            private int _readW, _readH;
            private Action<bool> _onFold;
            private bool _loaded, _hdrHot, _btnHot, _lmbWas, _dragging, _minAsk, _closeAsk, _gearAsk;
            private int _fitAt;
            private string _closedMatch;
            private float _x = NoPlace, _y = NoPlace, _defX, _defY, _approxW, _dragX, _dragY;
            private PpPoint _dragFrom;

            private ReportPanel _owner;
            private HoverSet _headerHover, _gripHover;
            private VisualElement _scaleHost, _scaleBox, _corner;
            private readonly List<object> _sizeCallbacks = new();
            private bool _rszHot, _rightCorner, _resizeFailed, _hasClick, _savedScale;
            private long _lastClick;
            private int _resizeLines;
            private bool _cornerFolded, _ppFront;

            private void ResizeLog(string message)
            {
                if (_resizeLines >= 10) return;
                ++_resizeLines;
                try { Plugin.L.LogInfo("[resize] " + Id + " " + message); } catch (Exception) { }
            }

            private void SaveResize()
            {
                bool saved = Save();
                ResizeLog(_scale.ToString("0.00", CultureInfo.InvariantCulture) + (saved ? " saved" : " save failed"));
            }
            private float _startScale, _startWidth;
            private bool IsPp4 => Id == "pp" && _owner?._ppBuiltFour == true;
            internal float Pp4Scale => _scale;
            internal bool Placing => _dragging || (_owner != null && ReferenceEquals(_owner._activeResize, this));
            private float LimitPp4Zoom(float scale)
            {
                // Floor 12.5px information text at 10 real px (infm-fit-small-v1; was 11.5).
                if (Id == "info" || IsStrip)
                {
                    float minimum = Mathf.Max(.8f, .8f / (DeskUnit * PpPanelScale()));   // infm-fit-small-v1: 1080p can shrink to 80 % (was 92 %: a corner drag did nothing)
                    float stripWidth = (Id == "board" ? 556f : Id == "cap" ? 470f : 352f) * DeskUnit;
                    return Mathf.Clamp(scale, minimum, Mathf.Max(minimum, Mathf.Min(2f, Screen.width / (PpPanelScale() * stripWidth))));
                }
                if (Id == "goal")
                {
                    // goal-place-v1: down to half, as long as the smallest words keep 12 real pixels, and never wider than the screen.
                    float least = _owner == null ? .5f : _owner.GoalLeastZoom, most = _naturalW > 0f ? Mathf.Min(2f, Screen.width / (PpPanelScale() * _naturalW)) : 2f;
                    return Mathf.Clamp(scale, least, Mathf.Max(least, most));
                }
                if (Id == "scorer") return Mathf.Clamp(scale, BasePanelScale() < 1f ? 1f : .8f, 2f);
                if (!IsPp4) return scale;
                // Keep the smallest R6 text at 11.5 screen pixels, including saved resize transforms.
                float min = Mathf.Max(.8f, .87f / (Pp4Unit() * PpPanelScale()));   // infm-fit-small-v1: 11.5 px text ≥ 10 real px (was 11.5)
                float width = Mathf.Max(1, _owner._pp4?.Width ?? _approxW);
                float max = Mathf.Min(2f, Screen.width / PpPanelScale() * .5f / width);
                // The expanded player and the full 42px detail need to fit together.
                max = Mathf.Max(min, Mathf.Min(max, Pp4Room() / (Pp4MinOpen * Pp4Unit())));
                return Mathf.Clamp(scale, min, max);
            }
            private int _startCursorX;
            private bool _fitResize, _pivotPending;
            private float _nudgeX, _nudgeY;

            // edge-free-v1: the empty part of the box on each side (left, top, right, bottom) as a share of it, and in its own units.
            private const float NoPlace = -1e6f;
            private static bool Placed(float at) => at > NoPlace;
            private Vector4 _blank, _blankIn;
            private bool Edged => Id == "goal";
            private float LeastX(float w) => -(UseRight ? _blank.z : _blank.x) * w;
            private float LeastY(float h) => EventTop > 0f ? EventTop : -_blank.y * h;
            private float LimitX(float x, float w)
            {
                float least = LeastX(w);
                return Mathf.Clamp(x, least, Mathf.Max(least, Screen.width / PpPanelScale() - w + (UseRight ? _blank.x : _blank.z) * w));
            }
            private float LimitY(float y, float h)
            {
                float least = LeastY(h);
                return Mathf.Clamp(y, least, Mathf.Max(least, Screen.height / PpPanelScale() - h + _blank.w * h));
            }
            // The kept place stays as it was given; a scene with other margins is only drawn inside the screen.
            private float SeatX(float w) => Edged ? LimitX(PosX, w) : PosX;
            private float SeatY(float h) => Edged ? LimitY(PosY, h) : PosY;
            internal float SeenLeft(float w) => PosX + _blank.x * w / (1f - _blank.x - _blank.z);
            internal float SeenTop(float h) => PosY + _blank.y * h / (1f - _blank.y - _blank.w);
            private Rect SeenPart(Rect r) => Edged
                ? new Rect(r.x + _blank.x * r.width, r.y + _blank.y * r.height, r.width * (1f - _blank.x - _blank.z), r.height * (1f - _blank.y - _blank.w)) : r;

            /// <summary>Tells how much of a box of this size is empty round what is seen. True when that changed or the piece is new.</summary>
            internal bool SetBlank(float w, float h, float left, float top, float right, float bottom)
            {
                var inside = new Vector4(left, top, right, bottom);
                if (_blankSeated && inside == _blankIn) return false;
                _blankIn = inside; _blank = w > 1f && h > 1f ? new Vector4(left / w, top / h, right / w, bottom / h) : Vector4.zero;
                _blankSeated = true;
                for (int i = 0; i < _handles.Length; ++i) SeatGrip((Grip)i);
                if (!_docked && _xBtn?.parent != null && _xBtn.parent.Pointer == _box?.Pointer) PlaceButtons(_box);
                if (HasCustomPos && !_dragging) ApplyPlace();
                return true;
            }
            private bool _blankSeated;

            private float Snap(float value) =>
                Mathf.Round(Mathf.Clamp(value, Id == "goal" ? .5f : 0.8f, 2f) * 20f) / 20f;   // Fable R-2: 60 % gave ~6 px text (under the 10 px floor) → 80 %

            internal void CancelDrag() => EndResize(true);

            private bool Centred => Id == "goal" && !HasCustomPos;

            /// <summary>goal-room-v1: the GOAL scene in its first place is drawn smaller for now (1 = the user's own size, which stays saved).</summary>
            private float _squeeze = 1f;
            internal void Squeeze(float k)
            {
                if (Mathf.Abs(k - _squeeze) < .01f || _dragging || Placing) return;
                _squeeze = k;
                try { if (_scaleHost != null) ApplyResize(); } catch (Exception ex) { FailResize(ex); }
            }

            /// <summary>Another surface that drags the piece, over all of it.</summary>
            internal void AddHandle(VisualElement area) { area.pickingMode = PickingMode.Position; RegisterHover(area, v => _hdrHot = v); }
            internal void HeaderToFront() { if (!_docked) _gearBtn?.parent?.BringToFront(); KeepGripsOnTop(); }

            /// <summary>A size picked in the settings (1 = as first drawn). Kept like one made with the corner.</summary>
            internal void SetZoom(float zoom)
            {
                if (!_loaded) Load();
                EndResize(false);
                zoom = LimitPp4Zoom(Snap(zoom));
                if (zoom == _scale) return;
                _scale = zoom;
                try { if (_scaleHost != null) { if (_reflow != null) ApplyAxes(); ApplyResize(); } } catch (Exception ex) { FailResize(ex); }
                SaveResize();
            }

            private void EndResize(bool save)
            {
                if (_owner == null || !ReferenceEquals(_owner._activeResize, this)) return;
                _owner._activeResize = null;
                if (!save) { _saveAfterFit = false; return; }
                // The last resize can arrive in the same frame as mouse-up.
                // Wait for Yoga to resolve the actual opposite edge before saving.
                if (_pin && _fitResize && _scaleBox != null) _saveAfterFit = true;
                else SaveResize();
            }

            private void DropCorner()
            {
                EndResize(true);
                if (_saveAfterFit) { _saveAfterFit = false; SaveResize(); }
                if (_sizeHover != null) _owner?._hovSets.Remove(_sizeHover);
                _sizeHover = null;
                for (int i = 0; i < _handles.Length; i++)
                {
                    _handles[i]?.RemoveFromHierarchy();
                    _handles[i] = null;
                }
                _corner = null;
                _rszHot = _hasClick = _ppFront = false;
                _sizeCallbacks.Clear();
            }

            internal void SyncResize(ReportPanel owner, VisualElement host, VisualElement box, bool right)
            {
                if (_fitResize && ReferenceEquals(box, _scaleBox) && box != null) FinishResizeLayout();
                try {
                    bool same = ReferenceEquals(host, _scaleHost) && ReferenceEquals(box, _scaleBox);
                    if (same)
                    {
                        if (box == null || _resizeFailed) return;
                        if ((_corner != null) == _resizeOn && right == _rightCorner)
                        {
                            if (_corner == null) return;
                            bool folded = Id == "month" ? owner._moMin : Folded;
                            if (_cornerFolded != folded)
                            {
                                _cornerFolded = folded;
                                SetGripsVisible(!folded);
                                if (Id == "month" && _measured)
                                {
                                    if (folded) ReleaseFoldHeight(); else ApplyAxes();
                                }
                            }
                            if (Id != "pp") return;
                            // PP can rebuild its children while retaining its host.
                            var parent = _corner.parent;
                            if (parent != null && parent.Pointer == box.Pointer)
                            {
                                if (!_ppFront && owner._ppVisible && !folded)
                                {
                                    for (int i = 0; i < _handles.Length; ++i) _handles[i].BringToFront();
                                    _ppFront = true;
                                }
                                return;
                            }
                        }
                    }
                    DropCorner();
                    if (!same)
                    {
                        ClearMeasured();
                        _nudgeX = _nudgeY = 0;
                        _fitResize = false;
                    }
                    _owner = owner; _scaleHost = host; _scaleBox = box; _rightCorner = right;
                    if (!same) ApplySee();
                    if (host == null || box == null || _resizeFailed) return;
                    if (!_loaded) Load();
                    _scale = LimitPp4Zoom(_scale);
                    if (!same && (Axes.Width != 1 || Axes.Height != 1))
                    {
                        if (_reflow != null || IsPp4) ApplyAxes();
                        else { _lateAxes = true; _fitResize = true; }
                    }
                    if (_scale != 1f || Axes.OffsetX != 0 || Axes.OffsetY != 0) ApplyResize();
                    if (_resizeOn) AttachResizeGrips(owner, box, right);
                } catch (Exception ex) { FailResize(ex); }
            }

            private void ApplyResize()
            {
                if (_scaleHost == null) return;
                if (IsStrip) ApplyStripPlace();
                if (IsPp4) _owner.FitPp4List(_scale);
                else if (Id == "pp") _scaleHost.style.maxHeight = new StyleLength(Length.Percent(100f / _scale));
                _fitResize = true; _pivotPending = false;
                // A centred default holder can span the screen. Pivot at the card's top corner inside it.
                var x = new Length(_rightCorner ? 100f : 0f, LengthUnit.Percent);
                var y = new Length(0f);
                if (Id == "goal")
                {   // goal-place-v1: in its first place it grows from the middle; once moved, the holder is as small as the card and its corner stays
                    if (Centred) x = y = new Length(50f, LengthUnit.Percent);
                }
                else if (!ReferenceEquals(_scaleBox, _scaleHost) && _scaleBox.parent?.Pointer == _scaleHost.Pointer) {
                    var r = _scaleBox.layout;
                    if (float.IsFinite(r.width) && r.width > 0f) {
                        x = new Length(_rightCorner ? r.xMax : r.xMin);
                        y = new Length(r.yMin);
                    } else _pivotPending = true;
                } // Nested cards use the holder's edge. Do not retry an indirect parent every frame.
                _scaleHost.style.transformOrigin = new StyleTransformOrigin(new TransformOrigin(x, y, 0f));
                float seen = Centred ? _scale * _squeeze : _scale;   // goal-room-v1
                _scaleHost.style.scale = new StyleScale(new Scale(new Vector3(seen, seen, 1f)));
            }

            // Only these event cards reserve the top strip, and only at their first place (free-place-v1): skins put FM's scoreboard elsewhere.
            // No scene/scoreboard lookup.
            private bool EventCard => Id is "goal" or "scorer" or "subcard";
            private float EventTop => HasCustomPos || _dragging ? 0f : Id == "scorer" ? ScorerSafeTopStatic() : EventCard ? Mathf.Max(PpPx(106f), 106f / PpPanelScale()) : 0f;
            private void FinishResizeLayout()
            {
                try {
                    if (_pin && _axesFrame == Time.frameCount) return;
                    _fitResize = false;
                    if (_pivotPending && _scaleBox.worldBound.width > 1f) ApplyResize();
                    if (IsPp4) ApplyPlace();
                    var r = _scaleBox.worldBound;
                    if (r.width <= 1f || r.height <= 1f) { _fitResize = true; return; }
                    float k = PpPanelScale(), sw = Screen.width / k, sh = Screen.height / k;
                    if (_lateAxes)
                    {
                        if (Id == "month" ? _owner._moMin : Folded) { _fitResize = true; return; }
                        ApplyAxes();
                        if (_saveAfterFit) { _saveAfterFit = false; SaveResize(); }   // pp-rsz-v1: the late-axes path saves too
                        return;
                    }
                    PinEdge(r);
                    float left = r.xMin - _nudgeX, top = r.yMin - _nudgeY;
                    float desired = left + PpPx(Axes.OffsetX);
                    float wantedTop = top + PpPx(Axes.OffsetY);
                    float x = r.width > sw && _rightCorner ? sw - r.width : Mathf.Clamp(desired, -_blank.x * r.width, Mathf.Max(-_blank.x * r.width, sw - r.width + _blank.z * r.width));
                    Nudge(x - left, LimitY(wantedTop, r.height) - top);
                    if (_saveAfterFit && !_pin) { _saveAfterFit = false; SaveResize(); }
                } catch (Exception ex) { FailResize(ex); }
            }

            private void Nudge(float x, float y)
            {
                if (Mathf.Abs(x - _nudgeX) < .1f && Mathf.Abs(y - _nudgeY) < .1f) return;
                _scaleHost.style.translate = new StyleTranslate(new Translate(new Length(x), new Length(y), 0f));
                _nudgeX = x; _nudgeY = y;
            }

            private void FailResize(Exception ex)
            {
                if (_resizeFailed) return;
                _resizeFailed = true;
                try { EndResize(false); DropCorner(); } catch (Exception) { }
                try { Plugin.L.LogWarning("[resize] " + Id + " disabled: " + ex.Message); } catch (Exception) { }
            }

            public InFmMover(string id, bool defaultRight = false, bool alwaysPlace = false) { Id = id; UseRight = defaultRight; AlwaysPlace = alwaysPlace; }
            internal float AutoMinX;   // pp-clear-v1 (panel units; 0 = none)
            public float PosX => Placed(_x) ? _x : _defX;
            public float PosY => Placed(_y) ? _y : _defY;
            private string PlacePath => Path.Combine(BepInEx.Paths.ConfigPath, InFmSizeState.FileName(Id));
            public bool HasSavedCustomPos() { if (!_loaded) Load(); return HasCustomPos; }
            public bool IsClosed(string matchKey) => !string.IsNullOrEmpty(matchKey) && _closedMatch == matchKey;
            internal void CheckSizeReset()
            {
                if (InFmCfg.TakeSee(Id) is float see) SetSee(see);
                if (!InFmCfg.TakeSizeReset(Id)) return;
                EndResize(false);
                _hasClick = false;
                if (!_loaded) Load();
                try { ResetDimensions(true); } catch (Exception ex) { FailResize(ex); }
                InFmCfg.ResetSavedSize(Id);
            }

            internal void CheckPlaceReset()
            {
                CheckSizeReset();
                // Older settings pages reset most pieces by deleting their place file.
                // Only a previously persisted scale needs this check on the switch cadence.
                if (!InFmCfg.TakePlaceReset(Id) &&
                    (!_savedScale || !_size.Changed || ReferenceEquals(_owner?._activeResize, this) || File.Exists(PlacePath))) return;
                ForgetPlace();
                if (IsStrip) ApplyFold();
                if (Id == "scorer" && _owner?._fjView?.Mode != null)
                {
                    _owner.SetScorerMode(false);
                    ApplyFold();
                }
                ApplyPlace();
            }
            public void ForgetPlace() {
                EndResize(false); _savedScale = false;
                try { ResetDimensions(true); } catch (Exception ex) { FailResize(ex); }
                ClearHot(); _x = _y = NoPlace; _loaded = HasCustomPos = Folded = _restOwn = false;
                _owner?.ReseatMoment(this);
            }
            public void ClearHot() { UndockEdit(); EndResize(true); _hdrHot = _btnHot = _dragging = _lmbWas = false; }   // Fable S-2

            public void AttachHeader(ReportPanel p, VisualElement header, VisualElement holder, VisualElement box,
                InFmLook look, bool useRight, float defX, float defY, float approxW, Action<bool> onFold) {
                try {
                    Detach(); if (!_loaded) Load(); if (!HasCustomPos || Id == "pp") UseRight = useRight;
                    _holder = holder; _box = box ?? holder; float tk0 = InFmTextK(); _defX = defX / tk0; _defY = defY / tk0;   /* fm-text-v2 (Fable R-1): places are given and saved in 1920×1080 units; only sizes shrink */ _approxW = approxW; _onFold = onFold;
                    ForgetAside(); SaveTakenOut();
                    header.pickingMode = PickingMode.Position; _header = header; RegisterHover(header, v => _hdrHot = v);
                    // The settings control precedes minimise and close.
                    _gearBtn = MakeBtn(p, "", look, () => _gearAsk = true, 8f);
                    GearGlyph(_gearBtn, look.Light ? new Color(0.1f, 0.1f, 0.12f, 1f) : Color.white, look.Light ? new Color(1f, 1f, 1f, 0.96f) : new Color(0.05f, 0.06f, 0.08f, 0.92f));   // Draw the icon geometrically to support FM fonts.
                    _minBtn = MakeBtn(p, Folded ? "+" : "–", look, () => _minAsk = true, 4f);
                    _xBtn = MakeBtn(p, "×", look, () => _closeAsk = true, 4f);
                    header.Add(_gearBtn); header.Add(_minBtn); header.Add(_xBtn);
                    _headerHover = p.HoverReveal(_box, _gearBtn, _minBtn, _xBtn);   // hover-btn-v1 (jacob 12-14 15:15 '최소화랑 x 마우스 올려놔야 나오게')
                    SyncResize(p, _holder, _box, UseRight);
                    if (AlwaysPlace || HasCustomPos) ApplyPlace();
                    ApplyFold();
                } catch (Exception e) { if (Id == "subcard") p.FailSub(e); else p.FailInFmMove(Id, e); }
            }

            public VisualElement BuildHandleBar(ReportPanel p, VisualElement holder, VisualElement box,
                InFmLook look, string foldedTitle, bool useRight, float defX, float defY, float approxW, Action<bool> onFold) {
                var bar = new VisualElement();
                bar.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row); bar.style.alignItems = new StyleEnum<Align>(Align.Center);
                bar.style.minHeight = new StyleLength(22f); bar.style.marginBottom = new StyleLength(3f);
                _grip = new VisualElement { pickingMode = PickingMode.Ignore };
                _grip.style.height = new StyleLength(6f); _grip.style.flexGrow = new StyleFloat(1f); _grip.style.marginRight = new StyleLength(6f);
                _grip.style.backgroundColor = new StyleColor(look.Divider); Round(_grip, 3f);
                _foldLbl = p.GoalLabel(foldedTitle, 15f, look.Dim, bold: true); _foldLbl.style.marginRight = new StyleLength(6f);
                _foldLbl.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                bar.Add(_foldLbl); bar.Add(_grip);
                // thin-head-v1 (jacob 12-14 15:16–15:18 '헤더 대신 얇게' + '그만큼 더 크게'): the header row takes no height; a 10 px drag edge lies over
                // the top of the piece and –/× float in its top-right corner (shown on hover), so the content gets the whole frame.
                bool thin = p._uiThin || Id == "pktrack" || Id.StartsWith("push-", StringComparison.Ordinal);   // line-v1: one line has no header row
                if (thin) { _grip.style.height = new StyleLength(3f); _grip.style.marginRight = new StyleLength(0f); }
                var grip = _grip; var foldLbl = _foldLbl;
                AttachHeader(p, bar, holder, box, look, useRight, defX, defY, approxW, onFold);
                _grip = grip; _foldLbl = foldLbl;   // grip-keep-v1 (jacob 12-15 비서 긴급 shot): AttachHeader → Detach() nulled both, so HideGrip/HoverReveal/fold label never reached them
                _bar = bar; _thin = thin;
                if (thin && _box != null)
                {
                    PlaceButtons(_box);
                    _gripHover = p.HoverReveal(_box, _grip);
                    if (_holder != null && !ReferenceEquals(_holder, _box) && _headerHover != null)
                        _headerHover.Editor = this;
                    ApplyFold();
                }
                return bar;
            }

            public void HideGrip() { if (_grip != null) _grip.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None); }

            private void PlaceButtons(VisualElement host)
            {
                host.Add(_gearBtn); host.Add(_minBtn); host.Add(_xBtn);
                float bw = Mathf.Max(24f, 20f / PpPanelScale()), side = 0f, up = 0f;
                if (Edged && host.Pointer == _box?.Pointer) { side = _blankIn.z; up = _blankIn.y; }
                FloatBtn(_xBtn, 3f + side, up);
                FloatBtn(_minBtn, 8f + bw + side, up);
                FloatBtn(_gearBtn, 13f + 2f * bw + side, up);   // win-gear-v1
            }

            private void UndockEdit()
            {
                if (!_docked) return;
                _docked = _editHot = false;
                _editStrip.style.display = DisplayStyle.None;
                PlaceButtons(_box);
            }

            private bool StripClear(Rect body, float y, float h, float screenH)
            {
                if (y < 0f || y + h > screenH) return false;
                foreach (var hovers in _owner._hovSets)
                {
                    if (hovers.Box == null || ReferenceEquals(hovers.Box, _box) || hovers.Edges) continue;
                    Rect r = hovers.Box.worldBound;
                    if (r.width > 1f && r.height > 1f && r.xMax > body.xMin && r.xMin < body.xMax &&
                        r.yMax > y && r.yMin < y + h) return false;
                }
                return true;
            }

            // Shared hover pass only. A pointer can cross the gutter to the
            // buttons without closing the strip. Keep the original grab zone
            // for a folded, clipped, very narrow or boxed-in card.
            internal bool EditHover(bool have, float cx, float cy, VisualElement measured, Rect bounds)
            {
                if (!have || Folded || _holder == null || _box == null)
                { UndockEdit(); return false; }
                Rect r = SeenPart(ReferenceEquals(measured, _box) ? bounds : _box.worldBound);
                float k = PpPanelScale(), u = Mathf.Max(.1f, _scale);
                float band = Mathf.Max(24f, 20f / k) + 5f;
                float h = band * u, gap = 3f * u, screenH = Screen.height / k;
                float edge = Mathf.Max(14f, 12f / k);
                bool border = cx >= r.xMin - gap && cx <= r.xMax + gap && cy >= r.yMin - gap && cy <= r.yMax + gap &&
                    (cx < r.xMin + edge || cx > r.xMax - edge || cy < r.yMin + edge || cy > r.yMax - edge);
                bool near = _docked && cx >= r.xMin && cx <= r.xMax &&
                    (cy >= r.yMin - gap - h && cy <= r.yMin || cy >= r.yMax && cy <= r.yMax + gap + h);
                if (!Placing && !_editHot && !_hdrHot && !_rszHot && !_btnHot && !border && !near)
                { UndockEdit(); return false; }

                // Only enter IL2CPP for parent/style once close enough to edit.
                if (_box.parent?.Pointer != _holder.Pointer || _holder.style.overflow.value == Overflow.Hidden)
                { UndockEdit(); return false; }
                float font = Mathf.Max(14f, 12f / (k * u));
                float inset = 13f + 2f * (band - 5f);
                Rect local = SeenPart(_box.layout);
                float above = r.yMin - gap - h, below = r.yMax + gap;
                bool top = StripClear(r, above, h, screenH);
                if (!float.IsFinite(local.width) || !float.IsFinite(local.height) ||
                    local.width < inset + font * 11f || r.height < 2f || r.xMin < -.5f || r.xMax > Screen.width / k + .5f ||
                    (!top && !StripClear(r, below, h, screenH)))
                { UndockEdit(); return true; }
                if (_editStrip == null)
                {
                    _editStrip = new VisualElement { pickingMode = PickingMode.Position };
                    _editStrip.style.position = Position.Absolute;
                    _editStrip.style.backgroundColor = new StyleColor(new Color(.055f, .12f, .15f, .98f));
                    Round(_editStrip, 4f);
                    _editSize = _owner.GoalLabel("", font, new Color(.63f, 1f, .85f), true);
                    _editSize.style.marginLeft = 9f;
                    _editSize.style.unityTextAlign = TextAnchor.MiddleLeft;
                    _editStrip.Add(_editSize);
                    RegisterHover(_editStrip, v => _editHot = v);
                    _holder.Add(_editStrip);
                }
                if (!_docked)
                {
                    _docked = true;
                    _editStrip.style.display = DisplayStyle.Flex;
                    PlaceButtons(_editStrip);
                    _editStrip.BringToFront();
                }
                var s = _editStrip.style;
                s.left = local.xMin;
                s.top = top ? local.yMin - band - 3f : local.yMax + 3f;
                s.width = local.width; s.height = band;
                _editSize.style.fontSize = font; _editSize.style.height = band;
                int w = Mathf.RoundToInt(r.width * k), height = Mathf.RoundToInt(r.height * k);
                if (w != _readW || height != _readH)
                {
                    _readW = w; _readH = height;
                    _editSize.text = "⋮⋮  " + w + " × " + height + " px";
                }
                return true;
            }

            private static void FloatBtn(Button b, float right, float up = 0f) {
                if (b == null) return;
                b.style.position = new StyleEnum<Position>(Position.Absolute); b.style.top = new StyleLength(2f + up); b.style.right = new StyleLength(right);
                b.style.marginLeft = new StyleLength(0f); b.style.width = b.style.height = new StyleLength(Mathf.Max(24f, 20f / PpPanelScale()));   // btn-see-v1: ≥20 real px; Fable small: ≥16 real px at 720p
            }

            private Button MakeBtn(ReportPanel p, string text, InFmLook look, Action onClick, float ml) {
                var b = new Button { text = text, pickingMode = PickingMode.Position };
                b.style.fontSize = new StyleLength(Mathf.Max(17f, 14f / PpPanelScale())); b.style.color = new StyleColor(look.Light ? new Color(0.1f, 0.1f, 0.12f, 1f) : Color.white); b.style.backgroundColor = new StyleColor(look.Light ? new Color(1f, 1f, 1f, 0.96f) : new Color(0.05f, 0.06f, 0.08f, 0.92f));   // btn-see-v1 (jacob 12-14 16:16 '안보여 · 있긴한거같은데'): white sign on a solid chip, amber edge
                b.style.width = b.style.height = new StyleLength(22f); b.style.marginLeft = new StyleLength(ml);
                b.style.marginRight = b.style.marginTop = b.style.marginBottom = new StyleLength(0f);
                b.style.paddingLeft = b.style.paddingRight = b.style.paddingTop = b.style.paddingBottom = new StyleLength(0f);
                b.style.flexShrink = new StyleFloat(0f);
                b.style.borderTopWidth = b.style.borderBottomWidth = b.style.borderLeftWidth = b.style.borderRightWidth = new StyleFloat(1f);
                b.style.borderTopColor = b.style.borderBottomColor = b.style.borderLeftColor = b.style.borderRightColor = new StyleColor(new Color(look.Accent.r, look.Accent.g, look.Accent.b, 0.85f));
                Try(() => b.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter)); Round(b, 4f); Try(() => b.style.unityFontStyleAndWeight = new StyleEnum<FontStyle>(FontStyle.Bold));
                if (p._haveFont) Try(() => b.style.unityFontDefinition = new StyleFontDefinition(p._font));
                // pp-btn-v2 (PC 12-14): act on pointer down (TrickleDown), which arrives even when FM takes pointer up
                var down = DelegateSupport.ConvertDelegate<EventCallback<PointerDownEvent>>(InFmCost.Bind<PointerDownEvent>(_ => onClick()));
                b.RegisterCallback(down, TrickleDown.TrickleDown); _cb.Add(down);
                RegisterHover(b, v => _btnHot = v); return b;
            }

            private void RegisterHover(VisualElement e, Action<bool> set) {
                var en = DelegateSupport.ConvertDelegate<EventCallback<PointerEnterEvent>>(InFmCost.Bind<PointerEnterEvent>(_ => set(true)));
                var lv = DelegateSupport.ConvertDelegate<EventCallback<PointerLeaveEvent>>(InFmCost.Bind<PointerLeaveEvent>(_ => set(false)));
                e.RegisterCallback(en, TrickleDown.NoTrickleDown); e.RegisterCallback(lv, TrickleDown.NoTrickleDown);
                _cb.Add(en); _cb.Add(lv);
            }

            public void Tick(ReportPanel p, string matchKey, bool visible, Action onClosed) {
                if (p._ifAside || p._ifAsideChanged) return;
                if (visible && _fitResize && _scaleBox != null) FinishResizeLayout();
                if (_holder != null && _scaleHost != null && !_resizeFailed && ((_corner != null) != _resizeOn))
                    SyncResize(p, _holder, _box, UseRight);
                if (_holder == null || !visible) { if (!visible) { if (_dragging && HasCustomPos && !IsStrip) Save(); ClearHot(); } _minAsk = _closeAsk = _gearAsk = false; return; }
                if (_gearBtn != null && (Id == "pp" || Id == "info")) p._gearSeenAt = Environment.TickCount;   // A visible settings control takes the place of the quick chip.
                if (_corner != null && Environment.TickCount - _gripTopAt > 500) { _gripTopAt = Environment.TickCount; KeepGripsOnTop(); }   // grip-top-v1
                if (!_dragging && (AlwaysPlace || HasCustomPos) && Environment.TickCount - _fitAt > 500) { _fitAt = Environment.TickCount; FitOnScreen(); }   // pp-fit-v1
                if (_gearAsk) { _gearAsk = false; ClearHot(); p.OpenOverlayList(); return; }   // win-gear-v1
                if (!_minAsk && !_closeAsk && !_hdrHot && !_editHot && !_dragging && !_lmbWas) return;
                long t0 = Stopwatch.GetTimestamp();
                try {
                    if (_minAsk) { _minAsk = false; Folded = !Folded; p._moveActions++; ApplyFold(); Save(); if (IsStrip) return; }   // Fable R-1: save fold immediately
                    if (_closeAsk) { _closeAsk = false; _closedMatch = OnlyThis ? null : matchKey ?? ""; p._moveActions++; ClearHot(); onClosed?.Invoke(); Plugin.L.LogInfo("In-FM " + Id + " (lab): " + (OnlyThis ? "this card closed (×)." : "closed for this match (×).")); return; }
                    bool lmb = IsDown(VkLButton) && GameHasFocus();
                    if (lmb && !_lmbWas && (_hdrHot || _editHot) && !_btnHot && !_rszHot && !ReferenceEquals(p._activeResize, this)
                        && (Id != "pp" || !p._mvSub.Placing) && GetCursorPos(out var pt)) {
                        if (_nudgeX != 0f || _nudgeY != 0f)
                        {
                            if (HasCustomPos || AlwaysPlace)
                            {
                                _x = Mathf.Max(LeastX(CurrentWidth()), PosX + (UseRight ? -_nudgeX : _nudgeX));
                                _y = Mathf.Max(LeastY(CurrentHeight()), PosY + _nudgeY);
                            }
                            Axes.OffsetX = Axes.OffsetY = 0;
                            Nudge(0f, 0f);
                        }
                        TakeAside();
                        _dragging = true; _stripMoved = false; _dragFrom = pt; p._moveActions++;
                        float k = PpPanelScale(), refW = Screen.width / k;
                        if (!HasCustomPos && !AlwaysPlace && _box != null && _box.worldBound.width > 1f) {
                            var wb = _box.worldBound;
                            _x = Mathf.Max(LeastX(wb.width), UseRight ? refW - wb.xMax : wb.xMin);
                            _y = Mathf.Max(-_blank.y * wb.height, wb.yMin);
                        }
                        _dragX = SeatX(CurrentWidth()); _dragY = SeatY(CurrentHeight());   // from where it is seen
                        if (IsStrip) { _dragX = _seatX; _dragY = _seatY; }   // from where it is seen
                    } else if (lmb && _dragging && GetCursorPos(out var q)) {
                        if (IsStrip && !_stripMoved)
                        {
                            if (Math.Abs(q.X - _dragFrom.X) < 4 && Math.Abs(q.Y - _dragFrom.Y) < 4) return;
                            _stripMoved = true;
                        }
                        float k = PpPanelScale(), refW = Screen.width / k, refH = Screen.height / k, w = CurrentWidth();
                        float dx = (q.X - _dragFrom.X) / k, dy = (q.Y - _dragFrom.Y) / k;
                        _x = LimitX(UseRight ? _dragX - dx : _dragX + dx, w);
                        _y = LimitY(_dragY + dy, CurrentHeight());
                        bool first = Centred;
                        HasCustomPos = true; _restOwn = InBreak; ApplyPlace();
                        if (first) ApplyResize();
                    } else if (!lmb && _dragging) {
                        _dragging = false;
                        if (!IsStrip || _stripMoved) Save();
                        else if (_hdrHot && !_btnHot && !_rszHot && !Folded && GameHasFocus()) _onTap?.Invoke();
                    }
                    _lmbWas = lmb;
                } catch (Exception e) { if (Id == "subcard") p.FailSub(e); else p.FailInFmMove(Id, e); }
                finally { try { p.RecordMoveTicks(t0); } catch (Exception) { } }
            }

            // worldBound already includes holder and card transforms, in panel coordinates.
            private float CurrentWidth() { float w = _box == null ? 0f : _box.worldBound.width; return w > 1f ? w : _approxW * _scale; }
            private float CurrentHeight() { float h = _box == null ? 0f : _box.worldBound.height; return h > 1f ? h : 60f * _scale; }

            public void ApplyPlace() {
                if (_holder == null || (!AlwaysPlace && !HasCustomPos)) return;
                if (IsStrip) { ApplyStripPlace(); return; }
                if (IsPp4) {
                    var view = _owner._pp4;
                    if (view == null) return;
                    float h = (Folded ? P4FoldedH(view) : view.FixedH + view.ListHeight) * _scale;
                    float maxLeft = Mathf.Max(0f, Screen.width / PpPanelScale() - view.Width * _scale);
                    float left = Mathf.Clamp(PosX, 0f, Mathf.Max(0f, Screen.width / PpPanelScale() - view.Width * _scale));   // pp-right-v1 (jacob 12-16 '오른쪽으로 안가'): whole screen, not the left half
                    float least = HasCustomPos ? 0f : Pp4Top();   // free-place-v1: FM's bar is only kept clear at the first place
                    float top = Mathf.Clamp(PosY, least, Mathf.Max(least, Screen.height / PpPanelScale() - PpPx(6f) - h));   // low-drag-v1 (jacob 12-22 "창 자체를 저 밑으로 못내려"): drag down to the screen's bottom edge; the first place still starts at the top.
                    // pp-seat-v1 (PC 12-23): the first place lay over FM's own bench box and its buttons (down to .22 of the height). Below it while the board fits.
                    if (!Placed(_y)) _defY = top = Mathf.Clamp(.222f * Screen.height / PpPanelScale(), Pp4Top(), Mathf.Max(Pp4Top(), Screen.height / PpPanelScale() - Pp4Bottom() - h));
                    if (!Placed(_x) && AutoMinX > left) left = Mathf.Min(AutoMinX, maxLeft);   // pp-clear-v1: default place steps right of FM's own left tiles
                    if (Placed(_x)) _x = left;
                    if (Placed(_y)) _y = top;
                    _holder.style.left = left; _holder.style.top = top;
                    try { _owner.QuickPpMoved(left, top, view.Width * _scale, h); }
                    catch (Exception e) { _owner.QuickFailure(e); }
                    return;
                }
                float k = PpPanelScale(), refW = Screen.width / k, refH = Screen.height / k, w = CurrentWidth();
                if (Placed(_x) && !Edged) _x = LimitX(_x, w);   // Fable S-1: clamp saved place into current screen
                if (Placed(_y) && !Edged) _y = LimitY(_y, CurrentHeight());
                if (EventCard && _nudgeY != 0f && Axes.OffsetY == 0f) Nudge(_nudgeX, 0f);
                if (Edged && _nudgeX != 0f && Axes.OffsetX == 0f) Nudge(0f, _nudgeY);
                if (!AlwaysPlace) {
                    _holder.style.position = new StyleEnum<Position>(Position.Absolute); _holder.style.bottom = new StyleLength(StyleKeyword.Auto);
                    _holder.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
                    _holder.style.alignItems = new StyleEnum<Align>(UseRight ? Align.FlexEnd : Align.FlexStart);
                }
                if (UseRight) { if (!AlwaysPlace || Id == "info") _holder.style.left = new StyleLength(StyleKeyword.Auto); _holder.style.right = new StyleLength(SeatX(w)); }
                else { _holder.style.right = new StyleLength(StyleKeyword.Auto); _holder.style.left = new StyleLength(SeatX(w)); }
                _holder.style.top = new StyleLength(EventCard ? Mathf.Max(LeastY(CurrentHeight()), SeatY(CurrentHeight())) : PosY);
            }

            private void FitOnScreen() {
                if (_box == null || Folded || IsStrip) return;
                if (IsPp4 || Edged) { ApplyPlace(); return; }
                float h = CurrentHeight(); if (float.IsNaN(h) || h <= 0f) return;
                float refH = Screen.height / PpPanelScale(), top = PosY;
                if (Placed(_x) && _x + CurrentWidth() > Screen.width / PpPanelScale()) ApplyPlace();
                if (EventCard && top < EventTop) { ApplyPlace(); return; }
                if (top + h <= refH) return;
                _y = Mathf.Max(0f, refH - h); ApplyPlace();
            }

            internal void StartScorerFold(bool folded)
            {
                // An existing saved place file also stores the user's fold choice.
                if (_savedScale || _onFold == null) return;
                Folded = folded;
                ApplyFold();
            }

            public void ApplyFold() {
                UndockEdit();
                if (_minBtn != null) _minBtn.text = Folded ? "+" : "–";
                if (_foldLbl != null) _foldLbl.style.display = new StyleEnum<DisplayStyle>(Folded ? DisplayStyle.Flex : DisplayStyle.None);
                if (_thin && _bar != null) {
                    var b = _bar.style;
                    if (Folded) { b.position = new StyleEnum<Position>(Position.Relative); b.height = new StyleLength(StyleKeyword.Auto); b.minHeight = new StyleLength(24f); b.marginBottom = new StyleLength(0f); b.paddingRight = new StyleLength(52f); }
                    else { b.position = new StyleEnum<Position>(Position.Absolute); b.left = b.right = b.top = new StyleLength(0f); b.height = b.minHeight = new StyleLength(Mathf.Max(16f, 14f / PpPanelScale()));   /* drag-zone-v1 (jacob 12-14 15:46 "위에 드레그해서 옮길수있게"): an easy 16 px grab zone over the top, see-through */ b.marginBottom = new StyleLength(0f); b.paddingRight = new StyleLength(52f); }
                }
                if (Folded) ReleaseFoldHeight();
                _onFold?.Invoke(Folded);
                if (!Folded && (_measured || _reflow != null)) ApplyAxes();
                if (Id == "pp" || Id == "subcard") _owner?.InvalidateSubPlacement();
            }

            private VisualElement _header;   // made ready for the drag by AttachHeader
            public void Detach() {
                // Header and thin grip have independent hover records. Drop just
                // those owned by this attachment, never another piece on this box.
                if (_headerHover != null) _owner?._hovSets.Remove(_headerHover);
                if (_gripHover != null) _owner?._hovSets.Remove(_gripHover);
                UndockEdit();
                _editStrip?.RemoveFromHierarchy();
                _editStrip = null; _editSize = null; _readW = _readH = 0;
                _headerHover = _gripHover = null;
                // talk-click-v1: only the drag needs the mouse. A card that lived on kept it, and stretched over the dressing room it took every click of FM's.
                if (_header != null) { try { _header.pickingMode = PickingMode.Ignore; } catch (Exception) { } _header = null; }
                _blankSeated = false; DropCorner(); ClearMeasured(); _scaleHost = _scaleBox = null;
                _reflow = null; _naturalW = _naturalH = 0;
                _onTap = null; _stripWidth = _stripHeight = 0;
                _holder = _box = _grip = _bar = null; _gearBtn = _minBtn = _xBtn = null; _thin = false; _foldLbl = null; _onFold = null;
                ClearHot(); _minAsk = _closeAsk = _gearAsk = false; _cb.Clear();
            }

            private void Load(bool preview = false) {
                _loaded = true;
                _size.ResetSizes(); _size.Compact = false; _size.See = 1f;
                try {
                    if (!File.Exists(PlacePath)) return;
                    var w = File.ReadAllText(PlacePath).Trim().Split(' ', StringSplitOptions.RemoveEmptyEntries);
                    _savedScale = !InFmSizeState.OnlySee(w);
                    if (Id == "goal" && InFmSizeState.GoalAsSeen(ref w) && !preview) File.WriteAllText(PlacePath, string.Join(" ", w));
                    if (w.Length >= 2 && float.TryParse(w[0], NumberStyles.Float, CultureInfo.InvariantCulture, out var x)
                        && float.TryParse(w[1], NumberStyles.Float, CultureInfo.InvariantCulture, out var y) && float.IsFinite(x) && float.IsFinite(y) && (x >= 0f && y >= 0f || Array.IndexOf(w, InFmSizeState.OutMark) > 1)) {
                        float tk1 = InFmTextK(); _x = x / tk1; _y = y / tk1; HasCustomPos = true;   // fm-text-v2: file = 1920-base units
                    }
                    _size.Read(w, Id == "scorer");
                    for (int i = 2; i < w.Length; i++) if (w[i] == "min") Folded = true; else if (w[i] == InFmSizeState.RestMark) _restOwn = true;
                } catch (Exception) { }
            }

            // see-v1: how much of the piece is seen. On the holder, outside everything that fades in and out by itself, so the two multiply.
            internal float See { get { if (!_loaded) Load(); return _size.See; } }
            internal void SetSee(float see)
            {
                see = InFmSizeState.SeeStep(see);
                bool same = See == see;
                _size.See = see; ApplySee();
                if (same) return;
                try
                {
                    string was = File.Exists(PlacePath) ? File.ReadAllText(PlacePath) : null, next = InFmSizeState.WithSee(was, see);
                    if (next == null) File.Delete(PlacePath); else if (next != was) File.WriteAllText(PlacePath, next);
                }
                catch (Exception) { }
            }
            internal void ApplySee()
            {
                if (_scaleHost == null || _owner?.Fades(_scaleHost) == true) return;   // a fade under way takes the new value with its next step
                try { _scaleHost.style.opacity = new StyleFloat(See); } catch (Exception) { }
            }

            internal void SaveMonthScale() { if (_size.Changed) Save(); }
            private bool Save() {
                bool saveDefault = AlwaysPlace && !IsStrip && Id != "info";
                float tk2 = InFmTextK(), sx = HasCustomPos ? PosX * tk2 : (saveDefault ? _defX * tk2 : -1f), sy = HasCustomPos ? PosY * tk2 : (saveDefault ? _defY * tk2 : -1f);
                if (Id == "month" && _owner != null) {
                    float width = _owner._moBuiltSeason ? MoSeasonW : MoMonthW;
                    sx = _owner._moRight >= 0 ? _owner._moRight : _owner.DefaultMonthRight(width);
                    sy = _owner._moTop >= 0 ? _owner._moTop : (_owner._moBuiltSeason ? MoSeasonTopY : MoMonthTopY);
                    Folded = _owner._moMin;
                }
                try { File.WriteAllText(PlacePath, sx.ToString("0", CultureInfo.InvariantCulture) + " " + sy.ToString("0", CultureInfo.InvariantCulture) + (Folded ? " min" : "") + (HasCustomPos && _restOwn ? " " + InFmSizeState.RestMark : "") + (HasCustomPos && (sx < 0f || sy < 0f) ? " " + InFmSizeState.OutMark : "") + _size.Format(Id == "scorer") + (Id == "goal" ? " " + InFmSizeState.GoalMark : "")); _savedScale = true; }
                catch (Exception) { return false; }
                _owner?.ShareTogether(this);   // together-v1
                return true;
            }
        }

        private static float FloorPx(float f) => Mathf.Max(f, 10f / PpPanelScale());   // Fable S-2: small text never under ~10 real px (720p)
        /// <summary>fm-text-v1 (jacob 12-14 16:05 '글자가 다 너무 커 · FM 글자 크기에 맞게'): every in-FM piece is drawn at FM's own text size —
        /// 0.8 of the old size at 1080p and up, unchanged at 720p (readability), in between eased. Off with '-fmtext'.</summary>
        internal static bool InFmFmText = true;
        // One lazy screen sample per UI update. Outside this scope (layout callbacks,
        // previews, etc.) always check dimensions. Never retain UI objects here.
        [ThreadStatic] private static int _scaleDepth, _scaleW, _scaleH;
        [ThreadStatic] private static float _baseScale, _textScale;
        [ThreadStatic] private static bool _scaleSampled;
        private readonly struct InFmScaleFrame : IDisposable
        {
            public void Dispose() { if (--_scaleDepth == 0) _scaleSampled = false; }
        }
        private static InFmScaleFrame BeginInFmScaleFrame()
        {
            ++_scaleDepth;
            return default;
        }
        private static float BasePanelScale()
        {
            if (_scaleSampled) return _baseScale;
            int w = Screen.width, h = Screen.height;
            if (_baseScale == 0f || w != _scaleW || h != _scaleH)
            {
                float b = Mathf.Max(0.1f, Mathf.Pow(Mathf.Max(1f, w) / 1920f, 0.5f) * Mathf.Pow(Mathf.Max(1f, h) / 1080f, 0.5f));
                _textScale = b >= 1f ? 0.8f : b <= 0.667f ? 1f : Mathf.Lerp(1f, 0.8f, (b - 0.667f) / 0.333f);
                _baseScale = b; _scaleW = w; _scaleH = h;
            }
            _scaleSampled = _scaleDepth > 0;
            return _baseScale;
        }
        internal static float InFmTextK()
        {
            if (!InFmFmText) return 1f;
            BasePanelScale();
            return _textScale;
        }
        private static float PpPanelScale() => BasePanelScale() * InFmTextK();
        /// <summary>fm-text-v2: a 1920-base left edge that centres a piece of panel width w (the mover divides by the text factor).</summary>
        private static float CentreX(float w) => (Screen.width / BasePanelScale() - w * InFmTextK()) / 2f;   // the panel is 1920 wide on a 16:9 screen only

        /// <summary>pp-side-v1 (PC 12-14): shifts HT and top-right match cards beside the player board when visible.</summary>
        private float RightBesidePp(float wantRight, float w) {
            if (!_ppVisible || _ppBoard == null || _ppBuiltFour) return wantRight;
            float pr = _mvPp.PosX;
            if (wantRight >= pr + PpWidthNow || wantRight + w <= pr) return wantRight;
            float refW = Screen.width / PpPanelScale(), left = pr + PpWidthNow + 12f;
            return left + w <= refW ? left : Mathf.Max(0f, pr - w - 12f);
        }

        // infm-aside-v1 (PC 12-14 kit-023eae98): step aside while FM's in-match tactics screen is open; Fable S-3 keeps scorer faces.
        private bool _ifAside, _ifAsideChanged;
        private bool InFmStepAside() {
            bool tac = TacWatch.On || PanelWatch.On, dlg = !tac && FmDialogOpen, aside = tac || dlg;   // fp-hide-v1: FM 경기 설정 card / 전술 조정 dropdown too   // + infm-fmmodal-v1
            _ifAsideChanged = aside != _ifAside;
            if (!_ifAsideChanged) return aside;
            _ifAside = aside;
            if (!aside) { AsideShowAll(); ShiftGoalClocks(); Plugin.L.LogInfo("In-FM (lab): FM tactics/dialog closed, pieces back."); return false; }
            _dlgAsideAt = dlg ? DateTime.UtcNow : DateTime.MinValue; _goalAsideAt = DateTime.UtcNow;
            _activeResize?.CancelDrag();
            try { ParkQuick(); HidePauseAll(); } catch (Exception e) { QuickFailure(e); }
            EndArrange(tac ? "FM tactics screen" : "FM dialog");
            string why = tac ? "FM tactics screen" : "FM dialog";
            Plugin.L.LogInfo("In-FM (lab): " + why + " open, pieces step aside.");
            // TickInFm is bypassed during the entire dialog. Invalidate the old
            // pick here too: FM may keep that root alive behind a new second-half bar.
            try { ShowFmBottom(why); } catch (Exception) { }
            _fbSquad = _fbCom = null;
            _fbTries = 0;
            _fbNextFind = DateTime.MinValue;
            _fbAfterAside = _hitchLab ? 6 : 0;
            _fbNoWhy = null;
            try {
                if (_igObject != null) {
                    if (!AsideHide(_igObject)) HideInFmGoal(why);
                    else if (!dlg) DropUnseenGoal(why);   // dlg-keep-goal-v1, goal-stay-v3: a plate already up is only hidden and finishes when FM is back (PC 22:09:02: tactics opened 1 s after the goal wiped it)
                }
            } catch (Exception) { }
            try { if (_deskSteps != null || (_infoObject != null && !AsideHide(_infoObject))) HideInFmInfo(why); } catch (Exception) { }
            try {
                if (_scorerObject != null) {
                    if (!AsideHide(_scorerObject)) DestroyScorerDocument(why);
                    // dlg-keep-goal-v1 (jacob 12-21 NOR 1-2 LEY 62′: FM '전술 변경 확인' popup came up with our goal → GOAL band + scorer
                    // card gone for good): an FM dialog only hides the card; it comes back on close and still ends at its own time.
                    // The tactics screen cancels only a sliced bind before its first visible frame.
                    // ov-order-v1 (PC 12-28 Everton 55': gone for good after 6.6 of 15 s): a card that is fully up is only hidden there too. One still being made is dropped as before.
                    else if (!dlg && !ScorerStands) DismissInFmScorer();
                }
            } catch (Exception) { }
            try { if (_subActive != null) CloseSub(); } catch (Exception e) { FailSub(e); }
            try { if (_ppObject != null && !AsideHide(_ppObject)) HideInFmPp(why); } catch (Exception) { }   // aside-keep-v1
            try { if (_ipObject != null && !AsideHide(_ipObject)) HideInFmPush(why); } catch (Exception) { }   // aside-keep-v1
            try { if (_moObject != null) DestroyMonthDocument(why); } catch (Exception) { }
            try { if (_pkObject != null) HideInFmPk(why); } catch (Exception) { }
            try { MomentAside(); } catch (Exception) { }
            try { BarsAside(); } catch (Exception) { }
            return true;
        }

        // dlg-keep-goal-v1b (Fable S-1): FM is paused under its dialog, so the GOAL band / scorer card clocks skip the time it stood open (cap 30 s).
        private DateTime _dlgAsideAt = DateTime.MinValue, _goalAsideAt = DateTime.MinValue;
        private bool ScorerStands => _scorerShowing && _scorerBind == null && !_scorerPendingGoal && !_scorerPreviewMode && _momentUntil == DateTime.MinValue;
        private void ShiftGoalClocks() {
            var tactics = _goalAsideAt == DateTime.MinValue ? TimeSpan.Zero : TimeSpan.FromSeconds(Math.Clamp((DateTime.UtcNow - _goalAsideAt).TotalSeconds, 0, 15));
            // The centre plate skips the time behind any FM screen: 30 s at most for a dialog, 15 s for the tactics screen.
            if (_goalAsideAt != DateTime.MinValue && _igShownAt != DateTime.MinValue)
                _igShownAt = _igShownAt.AddSeconds(Math.Clamp((DateTime.UtcNow - _goalAsideAt).TotalSeconds, 0, _dlgAsideAt == DateTime.MinValue ? 15 : 30));
            _goalAsideAt = DateTime.MinValue;
            if (_dlgAsideAt == DateTime.MinValue && !ScorerStands) return;
            var gap = _dlgAsideAt == DateTime.MinValue ? tactics : DateTime.UtcNow - _dlgAsideAt; _dlgAsideAt = DateTime.MinValue;
            if (gap <= TimeSpan.Zero) return; if (gap > TimeSpan.FromSeconds(30)) gap = TimeSpan.FromSeconds(30);
            static DateTime Sh(DateTime t, TimeSpan g) => t == DateTime.MinValue || t == DateTime.MaxValue ? t : t + g;
            _scorerShownAt = Sh(_scorerShownAt, gap); _scorerGoalAt = Sh(_scorerGoalAt, gap);
            _scorerNameAt = Sh(_scorerNameAt, gap); _momentUntil = Sh(_momentUntil, gap);
        }

        private bool _moveOn, _moveBroken;
        private DateTime _moveLogAt = DateTime.MinValue;
        private long _moveTicks, _moveTicksMax, _moveFrames, _moveActions;
        private readonly InFmMover _mvGoal = new("goal") { OnlyThis = true }, _mvInfo = new("info", true, true);
        private readonly InFmMover _mvSub = new("subcard", true) { OnlyThis = true };
        private readonly InFmMover _mvScorer = new("scorer") { OnlyThis = true }, _mvPp = new("pp", true, true);
        private readonly InFmMover[] _mvPush = { new("push-tc") { OnlyThis = true }, new("push-tr", true) { OnlyThis = true }, new("push-bl") { OnlyThis = true }, new("push-br", true) { OnlyThis = true }, new("push-c") { OnlyThis = true } };
        private readonly InFmMover _mvPk = new("pktrack");

        // hover-btn-v1 (jacob 12-14 15:15): –/× show only while the mouse is over that piece (settings 'ui.hover', txt '-hoverbtn' = always shown).
        // One cursor read per 80 ms for all pieces; buttons use visibility so nothing moves when they appear.
        private sealed class HoverSet { public InFmMover Editor; public VisualElement Box; public VisualElement[] Btns; public bool Shown = true, Edges, OnlyInside; public float RightPad; }
        private readonly List<HoverSet> _hovSets = new();
        private int _hovAt; private bool _uiHover = true, _uiThin = true;
        // win-gear-v2: the settings mark drawn from boxes (three rails + knobs, same idea as the 빠른 설정 icon), sized in % of its button.
        private static void GearGlyph(VisualElement b, Color line, Color fill)
        {
            if (b == null) return;
            float[] rows = { 30f, 50f, 70f }, knobs = { 38f, 62f, 46f };
            for (int i = 0; i < 3; i++)
            {
                var rail = new VisualElement { pickingMode = PickingMode.Ignore };
                rail.style.position = new StyleEnum<Position>(Position.Absolute);
                rail.style.left = new StyleLength(Length.Percent(20f)); rail.style.width = new StyleLength(Length.Percent(60f));
                rail.style.top = new StyleLength(Length.Percent(rows[i] - 4f)); rail.style.height = new StyleLength(Length.Percent(8f));
                rail.style.backgroundColor = new StyleColor(line);
                b.Add(rail);
                var knob = new VisualElement { pickingMode = PickingMode.Ignore };
                knob.style.position = new StyleEnum<Position>(Position.Absolute);
                knob.style.left = new StyleLength(Length.Percent(knobs[i] - 10f)); knob.style.width = new StyleLength(Length.Percent(20f));
                knob.style.top = new StyleLength(Length.Percent(rows[i] - 10f)); knob.style.height = new StyleLength(Length.Percent(20f));
                knob.style.backgroundColor = new StyleColor(fill);
                knob.style.borderTopWidth = knob.style.borderBottomWidth = knob.style.borderLeftWidth = knob.style.borderRightWidth = new StyleFloat(1.5f);
                knob.style.borderTopColor = knob.style.borderBottomColor = knob.style.borderLeftColor = knob.style.borderRightColor = new StyleColor(line);
                Round(knob, 3f);
                b.Add(knob);
            }
        }

        private HoverSet HoverReveal(VisualElement box, params VisualElement[] btns) {
            if (box == null || btns == null) return null;
            if (_hovSets.Count > 64) { int old = _hovSets.FindIndex(x => !x.Edges); if (old >= 0) _hovSets.RemoveAt(old); }
            var h = new HoverSet { Box = box, Btns = btns }; _hovSets.Add(h); _hoverCount = -1; SetHov(h, !_uiHover); return h;
        }
        private static void SetHov(HoverSet h, bool show) {
            if (h.Shown == show) return; h.Shown = show;
            var v = new StyleEnum<Visibility>(show ? Visibility.Visible : Visibility.Hidden);
            foreach (var b in h.Btns) if (b != null) { b.style.visibility = v; if (show) { try { b.BringToFront(); } catch (Exception) { } } }   // btn-front-v1 (jacob 12-14 16:19 '좀 가려지게'): content added later drew over them
        }
        private static bool _resizeOn = true;
        private InFmMover _activeResize;
        private readonly InFmMover _monthSize = new("month", true);
        private bool _monthWasDragging, _monthWasFolded;

        // These builders can draw without attaching a movement header. Discover their cards
        // on the existing shared hover cadence. All other boxes register in AttachHeader.
        private void SyncResizeSwitch(bool lab)
        {
            InFmPerf.SetEnabled(lab && InFmExtraOn("perf"));   // Fable P-1: lab testers only, never for ordinary users (PC 1e5: AnyInFmActive flicker kept resetting the table to "첫 1분")
            _resizeOn = InFmExtraOn("resize");
            _mvSub.CheckSizeReset(); _mvPk.CheckSizeReset();
            _mvTitle.CheckPlaceReset(); _mvWin.CheckPlaceReset(); _mvSave.CheckPlaceReset(); _mvLive.CheckPlaceReset(); _mvRank.CheckPlaceReset();
            _mvInfo.CheckPlaceReset(); _mvGoal.CheckPlaceReset();
            _mvBoard.CheckPlaceReset(); _mvCap.CheckPlaceReset();
            _mvScorer.CheckPlaceReset(); _mvPp.CheckPlaceReset();
            foreach (var mover in _mvPush) mover.CheckPlaceReset();
            _monthSize.CheckPlaceReset();
            JoinTogether();   // together-v1
        }

        private void SyncResizeCards() {
            _mvGoal.SyncResize(this, _igHolder, _igCard, _igPlace == "tr");
            _mvInfo.SyncResize(this, _infoHolder, _infoCard, _infoPlace == "tr");
            if (_boardVisible) _mvBoard.SyncResize(this, _boardHolder, _boardCard, false);
            if (_capVisible) _mvCap.SyncResize(this, _capHolder, _capCard, false);
            _mvScorer.SyncResize(this, _scorerHolder, _scorerCard, _scorerPlace == "tr");
            _mvPp.SyncResize(this, _ppBoard, _ppBoard, !_ppBuiltFour);   // pp-resize-v1 (PC 8e1/1e5: the 선수 기록 판 never had a resize handle, so nothing saved)
            _monthSize.SyncResize(this, _moCard, _moCard, true);
            if (_moCard != null && !_moDragging && (_monthWasDragging || _monthWasFolded != _moMin))
                _monthSize.SaveMonthScale();
            _monthWasDragging = _moDragging; _monthWasFolded = _moMin;
            for (int i = 0; i < _ipSlots.Length; i++) {
                var slot = _ipSlots[i];
                _mvPush[i].SyncResize(this, slot?.Holder, slot?.Card, IpPlaceIds[i] == "tr" || IpPlaceIds[i] == "br");
            }
        }
        private int _hoverSweepAt, _hoverCount = -1;
        private float _hoverX, _hoverY;
        private bool _hoverHadPointer, _hoverMode;
        private void TickHoverReveal() {
            if (_ifAside || _ifAsideChanged) return; // No resize probes, bounds reads or hover restyling on the switch frame.
            _activeResize?.DragResize();
            int t = Environment.TickCount; if (unchecked(t - _hovAt) < 80) return; _hovAt = t;
            using (TimeHitch("move", "resize")) SyncResizeCards();
            if (_hovSets.Count == 0) return;
            long t0 = Stopwatch.GetTimestamp();
            bool have = false; float cx = 0f, cy = 0f;
            using (TimeHitch("move", "pointer"))
            try {
                if (GameHasFocus() && GetCursorPos(out var pt)) {
                    var o = new TbPoint();
                    if (ClientToScreen(GetForegroundWindow(), ref o)) { float k = PpPanelScale(); cx = (pt.X - o.X) / k; cy = (pt.Y - o.Y) / k; have = true; }
                }
            } catch (Exception) { have = false; }
            if (_arOn) have = false;   // arrange-v1: its frames take the mouse; the pieces' own buttons stay away
            // A stationary pointer still notices moving UI within 240 ms. Motion,
            // focus changes, new controls and resizing retain the normal cadence.
            if (_activeResize == null && _hoverCount == _hovSets.Count && _hoverMode == _uiHover &&
                have == _hoverHadPointer && cx == _hoverX && cy == _hoverY &&
                unchecked((uint)(t - _hoverSweepAt)) < 240u) { RecordMoveTicks(t0); return; }
            _hoverCount = _hovSets.Count; _hoverMode = _uiHover; _hoverHadPointer = have;
            _hoverX = cx; _hoverY = cy; _hoverSweepAt = t;
            using var hoverTime = TimeHitch("move", "bounds");
            VisualElement measured = null;
            Rect bounds = default;
            for (int i = _hovSets.Count - 1; i >= 0; i--) {
                var h = _hovSets[i];
                try {
                    if (h.Box == null) { _hovSets.RemoveAt(i); continue; }   // hover-fix-v1 (PC 005b63fc: '.panel' through the game's wrapper dropped every set → buttons never came back)
                    bool show = !h.Edges && !h.OnlyInside && !_uiHover;
                    if (!show && have) {
                        if (!ReferenceEquals(measured, h.Box)) { bounds = h.Box.worldBound; measured = h.Box; }
                        var r = bounds;
                        float pad = h.Edges || h.OnlyInside ? 0f : 24f;
                        show = r.width > 1f && cx >= r.xMin - pad && cx <= r.xMax + pad + h.RightPad && cy >= r.yMin - pad && cy <= r.yMax + pad;
                        if (show && h.Edges)
                        {
                            float edge = Mathf.Max(20f, 16f / PpPanelScale());
                            show = cx - r.xMin <= edge || r.xMax - cx <= edge || r.yMax - cy <= edge;
                        }
                        if (h.Edges && _activeResize != null && _activeResize.OwnsHover(h)) show = true;
                    }
                    if (h.Editor != null)
                    {
                        bool editing = h.Editor.EditHover(have, cx, cy, measured, bounds);
                        if (_uiHover) show = editing || (h.Editor.Folded && show);
                        measured = null;
                    }
                    if (h.Shown != show) measured = null;
                    SetHov(h, show);
                } catch (Exception) { measured = null; _hovSets.RemoveAt(i); }
            }
            RecordMoveTicks(t0);
        }

        private void RecordMoveTicks(long t0) { long s = Stopwatch.GetTimestamp() - t0; _moveTicks += s; if (s > _moveTicksMax) _moveTicksMax = s; }

        private void FailInFmMove(string id, Exception e) {
            if (_moveBroken) return;
            _moveBroken = true; _moveOn = false;
            try { Plugin.L.LogWarning("In-FM move (lab) switched off for this session after an error on '" + id + "': " + e.Message); } catch (Exception) { }
            try { if (id != "pp") ResetInFmMoveViews(); } catch (Exception) { }
        }

        private void ResetInFmMoveViews() {
            if (_igObject != null) HideInFmGoal("move switch");
            if (_infoObject != null || _deskSteps != null) HideInFmInfo("move switch");
            if (_scorerObject != null) DestroyScorerDocument("move switch");   // Fable S-3: preserve loaded faces
            if (_ipObject != null) HideInFmPush("move switch");
            if (_pkObject != null) HideInFmPk("move switch");
        }

        private void TickInFmMove(DateTime now) {
            if (_moveBroken || !_moveOn) return;
            _moveFrames++;
            if (_moveLogAt == DateTime.MinValue) { _moveLogAt = now; return; }
            if ((now - _moveLogAt).TotalSeconds < 60) return;
            try {
                if (_moveFrames > 0) {
                    double f = Stopwatch.Frequency;
                    Plugin.L.LogInfo($"In-FM move (lab) last minute: frames {_moveFrames}, actions {_moveActions}, our work avg {_moveTicks * 1e6 / f / _moveFrames:0.0} µs/frame, worst {_moveTicksMax * 1000.0 / f:0.00} ms.");
                }
            } catch (Exception) { }
            _moveLogAt = now; _moveTicks = _moveTicksMax = _moveFrames = _moveActions = 0;
        }
    }
}
