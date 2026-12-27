using System;
using System.Collections.Generic;
using System.IO;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // arrange-v1 (jacob 12-26 "오버레이 사이즈조절이랑 위치조절도 더 편하게만들어바"): '배치 바꾸기'. One press puts a frame round every overlay that is drawn
    // inside FM. A frame is pulled from anywhere, its yellow corner makes the piece bigger or smaller, and one bar has −, +, back to the first
    // place, undo and done. Nothing runs out of time meanwhile: GOAL and the 골 선수 카드 come up as samples, and a piece that is not on screen now
    // shows its place as a plate. Places go through the same movers and files as a pull in the match. Nothing here reaches FM.
    internal sealed partial class ReportPanel
    {
        private const double ArrangeIdle = 300;      // left alone this long, it puts itself away
        private const float ArBarW = 760f, ArBarH = 86f, ArTag = 20f;

        private sealed class ArPiece
        {
            public string Id, Name, Was; public InFmMover Mover; public Func<bool> Wanted, Seen; public Func<Rect> First;
            public VisualElement Frame, Corner, Tag; public Label Text, Note;
            public Rect Rect = new(-1f, -1f, 0f, 0f), Drawn; public float Side; public bool Live, Up, TagLow; public string Said; public int Look = -1;
            public bool Right => Mover.UseRight && Id != "pp";   // measured from the right edge: it grows to the left
        }

        private bool _arOn, _arBack;
        private DateTime _arUntil, _arRealUntil;
        private GameObject _arObject; private PanelSettings _arSettings;
        private VisualElement _arRoot, _arBar, _arLineX, _arLineY;
        private Label _arName, _arZoom, _arSee, _arHint;
        private ArPiece[] _arPieces; private ArPiece _arSel;
        private float _arU = 1f, _arK, _arPx, _arPy, _arStartZoom, _arBarTop = -1f, _arAx, _arAy;
        private int _arW, _arH, _arPull;             // _arPull: 0 none, 1 moving, 2 sizing
        private bool _arMoved, _arSort;
        private Rect _arFrom;
        private string _arEnd;                       // asked from inside a press: closed on the next frame, never in the middle of the event
        private readonly List<object> _arEvents = new();

        private ArPiece[] ArrangePieces()
        {
            float U() => DeskUnit;
            float W() => Screen.width / PpPanelScale();
            float H() => Screen.height / PpPanelScale();
            float Z(InFmMover m) => m.R3Zoom;
            var all = new List<ArPiece>
            {
                new ArPiece { Id = "board", Name = "정보판", Mover = _mvBoard, Wanted = () => _boardOn || FmCaptionOn && !SoloCaption, Seen = () => _boardVisible,
                    First = () => { var s = BoardSeat(U()); float w = s.Width * Z(_mvBoard); return new Rect(s.X + (s.Width - w) * .5f, s.Y, w, 86f * U() * Z(_mvBoard)); } },
                new ArPiece { Id = "cap", Name = "비서", Mover = _mvCap, Wanted = () => SoloCaption, Seen = () => _capVisible,
                    First = () => { float w = 470f * U() * Z(_mvCap), h = 72f * U() * Z(_mvCap); return new Rect((W() - w) * .5f, H() * .75f - h - 8f * U(), w, h); } },
                new ArPiece { Id = "goal", Name = "GOAL", Mover = _mvGoal, Wanted = () => _igOn && !_igBroken, Seen = () => IsInFmGoalShowing && _igCard != null,
                    First = () => { float w = 640f * U() * Z(_mvGoal), h = 230f * U() * Z(_mvGoal); return new Rect((W() - w) * .5f, (H() - h) * .5f, w, h); } },
                new ArPiece { Id = "scorer", Name = "골 선수 카드", Mover = _mvScorer, Wanted = () => _scorerOn && !_scorerBroken, Seen = () => _scorerShowing,
                    First = () => new Rect(24f * U(), H() * .12f, 470f * U() * Z(_mvScorer), 150f * U() * Z(_mvScorer)) },
                new ArPiece { Id = "subcard", Name = "교체 카드", Mover = _mvSub, Wanted = () => _subcardOn && !_subBroken, Seen = () => _subVisible,
                    First = () => { float w = 330f * U() * Z(_mvSub); return new Rect(W() - 24f * U() - w, 148f * U(), w, 92f * U() * Z(_mvSub)); } },
                new ArPiece { Id = "pktrack", Name = "승부차기", Mover = _mvPk, Wanted = () => _pktrackOn && !_pkBroken, Seen = () => _pkVisible,
                    First = () => { float w = PpPx(PkBaseW1080) * Z(_mvPk); return new Rect((W() - w) * .5f, PpPx(PkTopY1080), w, PpPx(PkBaseH1080) * Z(_mvPk)); } },
                new ArPiece { Id = "info", Name = "경기 기록", Mover = _mvInfo, Wanted = () => _infoOn, Seen = () => _infoVisible,
                    First = () => { float w = 352f * U() * Z(_mvInfo); return new Rect(W() - 24f * U() - w, 106f * U(), w, 250f * U() * Z(_mvInfo)); } },
                new ArPiece { Id = "pp", Name = "선수 기록", Mover = _mvPp, Wanted = () => _ppOn && !_ppBroken, Seen = () => _ppVisible,
                    First = () => new Rect(24f * U(), H() * .222f, 340f * U() * Z(_mvPp), H() * .45f) },
            };
            // arrange-more-v1 (jacob 12-26 "사이즈조절 위치조절 x 다 넣어야해"): what is on screen for two or three seconds could not be caught by hand.
            void Scene(string id, string name, string kind, InFmMover mover, Func<bool> seen, MomentForm form) => all.Add(new ArPiece { Id = id, Name = name, Mover = mover,
                Wanted = () => InFmMomentStore.Wears(kind) && !InFmCfg.MomentIsOff(kind == "rank" ? "live" : kind) && !_momentBroken, Seen = seen, First = () => MomentSeat(form, Z(mover)) });
            bool Up(InFmMover mover) => _moment is { Playing: true, Hangs: false } m && ReferenceEquals(MomentMover(m), mover);
            Scene("mosave", "선방 띠", "save", _mvSave, () => _momentSave?.Playing == true || Up(_mvSave), MomentForm.Thin);
            Scene("morank", "순위 변동 장면", "rank", _mvRank, () => Up(_mvRank), MomentForm.Card);
            Scene("molive", "킥오프 · 퇴장 장면", "live", _mvLive, () => Up(_mvLive), MomentForm.Small);
            if (InFmCfg.GetStr("ui", "mosize", "m") != "f") Scene("mocup", "우승 장면", "cup", _mvTitle, () => Up(_mvTitle), MomentForm.Band);
            int note = _noticeOn || _pushOn ? PlaceIndex(InFmCfg.GetStr("notice", "place", "tr")) : -1, card = _mcardOn || _pushOn ? PlaceIndex(InFmCfg.GetStr("mcard", "place", "tr")) : -1;
            for (int i = 0; i < IpSlotCount; i++)
            {
                if (i != note && i != card) continue;
                int at = i; var mover = _mvPush[i];
                all.Add(new ArPiece { Id = mover.Id, Name = note == card ? "알림 · 경기 카드" : i == note ? "짧은 알림" : "경기 카드", Mover = mover, Wanted = () => !_ipBroken && !_moveBroken,
                    Seen = () => _ipSlots[at] is { Visible: true, Id: not null }, First = () => PushSeat(at, Z(mover)) });
            }
            return all.ToArray();
        }

        // Where a notice stands at first; the same numbers as BuildInFmPushSteps.
        private static Rect PushSeat(int slot, float zoom)
        {
            float w = PushCardW * zoom, h = PushCardH * zoom, sw = Screen.width / PpPanelScale(), sh = Screen.height / PpPanelScale();
            string place = IpPlaceIds[slot];
            float x = place is "tr" or "br" ? sw - 24f - w : place == "bl" ? 24f : (sw - w) * .5f, y = place == "tr" ? 148f : place == "c" ? 230f : place == "tc" ? 112f : sh - 110f - h;
            return new Rect(x, y, w, h);
        }

        /// <summary>The settings, the 빠른 설정 or the web page asked. False = nothing of ours is drawn inside FM.</summary>
        private void AskArrange(bool on)
        {
            if (!on) { EndArrange("done"); return; }
            if (_arOn) { _arUntil = DateTime.UtcNow.AddSeconds(ArrangeIdle); return; }
            if (_open || _ifAside || _moveBroken) return;
            try { StartArrange(); }
            catch (Exception e) { EndArrange("error: " + e.GetBaseException().Message); }
            if (!_arOn && _arBack) { _arBack = false; AskOvSettingsBack(); }   // nothing to arrange: the settings window comes back
        }

        private void StartArrange()
        {
            var all = ArrangePieces();
            var list = new List<ArPiece>();
            foreach (var p in all) if (p.Wanted()) list.Add(p);
            if (list.Count == 0) { Plugin.L.LogInfo("[arrange] nothing is drawn inside FM"); return; }
            _arK = PpPanelScale(); _arW = Screen.width; _arH = Screen.height;
            float sw = _arW / _arK, sh = _arH / _arK;
            _arU = Mathf.Min(Mathf.Clamp(_arH / 819f, .8f, 1.45f) / _arK, (sw - 12f) / ArBarW);
            _arPieces = list.ToArray();
            foreach (var p in _arPieces) { p.Mover.HasSavedCustomPos(); p.Was = p.Mover.ReadPlace(); }
            var (host, root, _) = CreateDocument(OwnName + "InFmArrange", 3.2f, out _arSettings);
            _arObject = host; _arRoot = root; root.pickingMode = PickingMode.Ignore;
            float line = Mathf.Max(1f, 1.5f / _arK);
            _arLineX = QuickBox(root, 1f, 0, 0, line, sh); _arLineY = QuickBox(root, 1f, 0, 0, sw, line);
            _arLineX.style.backgroundColor = _arLineY.style.backgroundColor = new StyleColor(P4Rgb(0x79F0C9));
            P4Show(_arLineX, false); P4Show(_arLineY, false);
            foreach (var p in _arPieces) MakeArrangeFrame(p);
            MakeArrangeBar(sw, sh);
            _arOn = true; InFmCfg.ArrangeUp = true; InFmPushStore.PollAsked = true;
            _arUntil = DateTime.UtcNow.AddSeconds(ArrangeIdle); _arRealUntil = default; _arPull = 0;
            try { if (_quick?.Open == true) ExpandQuick(_quick, false); } catch (Exception e) { QuickFailure(e); }
            _activeResize?.CancelDrag();
            if (_gtUp) { SetScorerDisplay(_gtBar, false); SetScorerDisplay(_gtFrame, false); }
            foreach (var p in _arPieces) p.Mover.ClearHot();
            SelectArrange(_arPieces[0]);
            Plugin.L.LogInfo("[arrange] open · " + string.Join(" ", Array.ConvertAll(_arPieces, p => p.Id)));
        }

        private void EndArrange(string why)
        {
            if (!_arOn && _arObject == null) return;
            bool back = _arBack; _arBack = false;
            if (_arOn && _arPull != 0 && _arMoved && _arSel != null) _arSel.Mover.KeepPlace();
            _arOn = false; _arPull = 0; _arEnd = null; InFmCfg.ArrangeUp = false; InFmPushStore.PollAsked = true;
            if (_gtOn) EndGoalTest("arranged");
            try { if (_arObject != null) UnityEngine.Object.Destroy(_arObject); } catch (Exception) { }
            try { if (_arSettings != null) UnityEngine.Object.Destroy(_arSettings); } catch (Exception) { }
            _arObject = null; _arSettings = null; _arRoot = _arBar = _arLineX = _arLineY = null;
            _arName = _arZoom = _arSee = _arHint = null; _arPieces = null; _arSel = null; _arEvents.Clear(); _arBarTop = -1f;
            try { Plugin.L.LogInfo("[arrange] closed: " + why); } catch (Exception) { }
            if (back && why == "done") AskOvSettingsBack();
        }

        /// <summary>The 골 선수 카드 comes up as a sample. A real goal has the card for itself for a while.</summary>
        private bool ArrangeSample => _arOn && DateTime.UtcNow >= _arRealUntil;
        private void ArrangeSeesGoal() { if (_arOn) _arRealUntil = DateTime.UtcNow.AddSeconds(45); }

        // Every frame while it is open; one field read otherwise.
        private void TickArrange(DateTime now)
        {
            if (!_arOn) return;
            try { RunArrange(now); }
            catch (Exception e) { EndArrange("error: " + e.GetBaseException().Message); }
        }

        private void RunArrange(DateTime now)
        {
            if (_arEnd != null) { EndArrange(_arEnd); return; }
            if (_open) { EndArrange("recap opened"); return; }
            if (_arW != Screen.width || _arH != Screen.height || !Mathf.Approximately(_arK, PpPanelScale())) { EndArrange("screen changed"); return; }
            if (now >= _arUntil) { EndArrange("left alone"); return; }
            if (!_gtOn && _igOn && !_igBroken && _igMode == IgMode.None && now >= _arRealUntil) AskGoalTest(true);
            else if (_gtOn) _gtUntil = now.AddSeconds(GoalTestLife);

            bool focus = GameHasFocus(), down = focus && IsDown(VkLButton), have = PanelPointer(out float px, out float py);
            if (down) _arUntil = now.AddSeconds(ArrangeIdle);
            if (_arPull != 0)
            {
                if (!down || !have) FinishArrangePull();
                else if (_arPull == 1) PullArrange(px, py);
                else SizeArrange(px, py);
            }
            foreach (var p in _arPieces) DrawArrangeFrame(p);
            if (_arSort && _arPull == 0) SortArrange();
            PlaceArrangeBar();
        }

        // The larger ones underneath: a small piece that lies inside the GOAL scene can always be taken.
        private void SortArrange()
        {
            _arSort = false;
            var order = (ArPiece[])_arPieces.Clone();
            Array.Sort(order, (a, b) => (b.Rect.width * b.Rect.height).CompareTo(a.Rect.width * a.Rect.height));
            foreach (var p in order) { p.Frame.BringToFront(); p.Corner.BringToFront(); }
            _arBar.BringToFront();
        }

        private bool PanelPointer(out float x, out float y)
        {
            x = y = 0f;
            var o = new TbPoint();
            if (!GameHasFocus() || !GetCursorPos(out var pt) || !ClientToScreen(GetForegroundWindow(), ref o)) return false;
            x = (pt.X - o.X) / _arK; y = (pt.Y - o.Y) / _arK;
            return true;
        }

        // ---- frames ----------------------------------------------------------------------------------------------------------------

        private void MakeArrangeFrame(ArPiece p)
        {
            float u = _arU;
            p.Frame = new VisualElement { pickingMode = PickingMode.Position };
            p.Frame.style.position = Position.Absolute; Round(p.Frame, 6f * u);
            p.Note = QuickLabel(p.Frame, u, 0, 0, 10, 10, p.Name + " 자리", 13.5f, QuickText, true);
            p.Note.style.left = p.Note.style.top = p.Note.style.right = p.Note.style.bottom = new StyleLength(0f);
            p.Note.style.width = p.Note.style.height = new StyleLength(StyleKeyword.Auto);
            p.Tag = QuickBox(p.Frame, u, 0, -ArTag - 2f, 132, ArTag); Round(p.Tag, 4f * u);
            p.Text = QuickLabel(p.Tag, u, 0, 0, 132, ArTag, p.Name, 11.6f, QuickInk, true);
            p.Side = Mathf.Max(18f * u, 16f / _arK);
            p.Corner = new VisualElement { pickingMode = PickingMode.Position };
            var c = p.Corner.style; c.position = Position.Absolute; c.width = c.height = p.Side;
            p.Corner.style.backgroundColor = new StyleColor(P4Rgb(0xFFCA64)); Round(p.Corner, 4f * u); P4Border(p.Corner, Mathf.Max(1f, 1.5f / _arK), QuickInk);
            ArrangePress(p.Corner, () => BeginArrangePull(p, 2));
            ArrangePress(p.Frame, () => BeginArrangePull(p, 1));
            _arRoot.Add(p.Frame); _arRoot.Add(p.Corner);   // beside the frame, not in it: a press on the corner never reaches the frame
        }

        private void ArrangePress(VisualElement area, Action act)
        {
            var cb = DelegateSupport.ConvertDelegate<EventCallback<PointerDownEvent>>(new Action<PointerDownEvent>(e =>
            {
                if (e.button != 0 || !_arOn || !GameHasFocus()) return;
                e.StopPropagation();
                _arUntil = DateTime.UtcNow.AddSeconds(ArrangeIdle);
                try { act(); } catch (Exception x) { _arEnd = "error: " + x.GetBaseException().Message; }
            }));
            area.RegisterCallback(cb, TrickleDown.TrickleDown);
            _arEvents.Add(cb);
        }

        private Rect ArrangeRect(ArPiece p)
        {
            p.Live = p.Seen() && p.Mover.SeenRect(out p.Drawn) && p.Drawn.width > 8f && p.Drawn.height > 8f;
            // The names under the plate are part of the scene: inside the frame, and a handle like the rest of it.
            if (p.Live) return p.Id == "goal" ? GoalWithNames(p.Drawn) : p.Drawn;
            var r = p.First(); float sw = _arW / _arK, sh = _arH / _arK;
            float x = r.x, y = r.y;
            if (p.Mover.HasSavedCustomPos()) { x = p.Right ? sw - p.Mover.PosX - r.width : p.Mover.SeenLeft(r.width); y = p.Mover.SeenTop(r.height); }
            return new Rect(Mathf.Clamp(x, 0f, Mathf.Max(0f, sw - r.width)), Mathf.Clamp(y, 0f, Mathf.Max(0f, sh - r.height)), r.width, r.height);
        }

        private void DrawArrangeFrame(ArPiece p)
        {
            bool wanted = p.Wanted();
            if (wanted != p.Up) { p.Up = wanted; P4Show(p.Frame, wanted); P4Show(p.Corner, wanted); }
            if (!wanted) { if (ReferenceEquals(p, _arSel)) { _arPull = 0; SelectArrange(Array.Find(_arPieces, x => x.Wanted()) ?? p); } return; }
            var r = ArrangeRect(p);
            if (Mathf.Abs(r.x - p.Rect.x) > .4f || Mathf.Abs(r.y - p.Rect.y) > .4f || Mathf.Abs(r.width - p.Rect.width) > .4f || Mathf.Abs(r.height - p.Rect.height) > .4f)
            {
                p.Rect = r; var s = p.Frame.style; s.left = r.x; s.top = r.y; s.width = r.width; s.height = r.height;
                // the corner stays whole at the edge of the screen
                p.Corner.style.left = Mathf.Clamp((p.Right ? r.xMin : r.xMax) - p.Side * (p.Right ? .35f : .65f), 0f, _arW / _arK - p.Side);
                p.Corner.style.top = Mathf.Min(r.yMax - p.Side * .65f, _arH / _arK - p.Side);
                bool low = r.y < (ArTag + 4f) * _arU;
                if (low != p.TagLow) { p.TagLow = low; var t = p.Tag.style; t.top = low ? new StyleLength(StyleKeyword.Auto) : new StyleLength((-ArTag - 2f) * _arU); t.bottom = low ? new StyleLength((-ArTag - 2f) * _arU) : new StyleLength(StyleKeyword.Auto); }
            }
            bool chosen = !_arCast && ReferenceEquals(p, _arSel);
            int look = (chosen ? 1 : 0) | (p.Live ? 2 : 0);
            if (look != p.Look)
            {
                p.Look = look; var tone = P4Rgb(chosen ? 0xFFCA64 : 0x79F0C9);
                P4Border(p.Frame, Mathf.Max(1f, (chosen ? 3f : 2f) / _arK), tone); p.Tag.style.backgroundColor = new StyleColor(tone);
                // A plate stands for a piece that is not on screen. A live one keeps its picture; the thin film only takes the mouse.
                p.Frame.style.backgroundColor = new StyleColor(p.Live ? new Color(0f, 0f, 0f, .01f) : new Color(.07f, .11f, .16f, .82f));
                P4Show(p.Note, !p.Live);
            }
            string say = p.Name + "  " + Mathf.RoundToInt(p.Mover.R3Zoom * 100f) + "%";
            if (say != p.Said) { p.Said = say; p.Text.text = say; p.Text.style.width = p.Tag.style.width = Mathf.Max(132f, TagWide(say)) * _arU; if (chosen) SayArrange(); }
        }

        // cast-click-v1: "킥오프 · 퇴장 장면  100%" is longer than the first width of a tag.
        private static float TagWide(string text) { float em = 0f; foreach (char c in text) em += c >= 0xAC00 ? 1.09f : c is ' ' or '·' ? .53f : .66f; return em * 11.6f + 14f; }

        private void SelectArrange(ArPiece p)
        {
            _arSel = p; _arCast = false;
            _arSort = true;
            SayArrange();
        }

        // The sample of the broadcast graphics is no piece of this list, but the bar works on it as well while it is the one in hand.
        private bool _arCast;
        private void SelectArrangeCast() { if (!_arCast) { _arCast = true; SayArrange(); } }
        private float ArrangeZoomNow => _arCast ? CastSampleZoom : _arSel.Mover.R3Zoom;

        private void SayArrange()
        {
            if (_arName == null || _arSel == null) return;
            _arName.text = _arCast ? "중계 그래픽" : _arSel.Name; _arZoom.text = Mathf.RoundToInt(ArrangeZoomNow * 100f) + "%"; _arSee.text = Mathf.RoundToInt(ArrangeSeeNow * 100f) + "%";
        }

        // ---- pulling ---------------------------------------------------------------------------------------------------------------

        private void BeginArrangePull(ArPiece p, int how)
        {
            if (CastTakesPress) return;   // cast-move-v2: the sample of the broadcast graphics has its own handles
            SelectArrange(p);
            if (_arPull != 0 || !PanelPointer(out _arPx, out _arPy)) return;
            _arPull = how; _arMoved = false; _arFrom = p.Rect; _arStartZoom = p.Mover.R3Zoom;
            bool middle = p.Mover.GrowsFromMiddle;
            _arAx = middle ? p.Rect.x + p.Rect.width * .5f : p.Right ? p.Rect.xMax : p.Rect.xMin;
            _arAy = middle ? p.Rect.y + p.Rect.height * .5f : p.Rect.yMin;
        }

        private void FinishArrangePull()
        {
            if (_arMoved && _arPull == 1) _arSel.Mover.KeepPlace();   // a size is kept by the mover itself
            _arPull = 0; _arSort = true; P4Show(_arLineX, false); P4Show(_arLineY, false);
        }

        private void PullArrange(float px, float py)
        {
            float dx = px - _arPx, dy = py - _arPy, near = 4f / _arK;
            if (!_arMoved && Mathf.Abs(dx) < near && Mathf.Abs(dy) < near) return;   // a plain press only picks the piece
            _arMoved = true;
            var p = _arSel; float sw = _arW / _arK, sh = _arH / _arK, w = p.Rect.width, h = p.Rect.height;
            float x = Mathf.Clamp(_arFrom.x + dx, 0f, Mathf.Max(0f, sw - w)), y = Mathf.Clamp(_arFrom.y + dy, 0f, Mathf.Max(0f, sh - h));
            float reach = 7f / _arK, edge = 8f / _arK, lineX = -1f, lineY = -1f, bestX = reach, bestY = reach, toX = x, toY = y;
            void X(float to, float own) { float d = Mathf.Abs(x + own - to); if (d < bestX) { bestX = d; toX = to - own; lineX = to; } }
            void Y(float to, float own) { float d = Mathf.Abs(y + own - to); if (d < bestY) { bestY = d; toY = to - own; lineY = to; } }
            X(edge, 0f); X(sw - edge, w); X(sw * .5f, w * .5f);
            Y(edge, 0f); Y(sh - edge, h); Y(sh * .5f, h * .5f);
            foreach (var o in _arPieces)
            {
                if (ReferenceEquals(o, p) || !o.Up) continue;
                var r = o.Rect;
                X(r.xMin, 0f); X(r.xMax, w); X(r.xMin, w); X(r.xMax, 0f); X(r.x + r.width * .5f, w * .5f);
                Y(r.yMin, 0f); Y(r.yMax, h); Y(r.yMin, h); Y(r.yMax, 0f);
            }
            x = Mathf.Clamp(toX, 0f, Mathf.Max(0f, sw - w)); y = Mathf.Clamp(toY, 0f, Mathf.Max(0f, sh - h));
            P4Show(_arLineX, lineX >= 0f); if (lineX >= 0f) _arLineX.style.left = lineX;
            P4Show(_arLineY, lineY >= 0f); if (lineY >= 0f) _arLineY.style.top = lineY;
            bool within = p.Live && p.Id == "goal";   // the mover places the plate, not the frame round plate and names
            if (within) p.Mover.PlaceAt(p.Drawn.width, p.Drawn.height, x + p.Drawn.x - p.Rect.x, y + p.Drawn.y - p.Rect.y, true);
            else p.Mover.PlaceAt(p.Rect.width, p.Rect.height, x, y, !p.Right);
            if (p.Id == "subcard") InvalidateSubPlacement();
        }

        private void SizeArrange(float px, float py)
        {
            // How far the mouse stands from the corner that stays, along the line it started on: the piece keeps its shape.
            float ax = _arPx - _arAx, ay = _arPy - _arAy, far = ax * ax + ay * ay;
            if (far < 1f) return;
            float zoom = _arStartZoom * ((px - _arAx) * ax + (py - _arAy) * ay) / far;
            if (Mathf.Abs(px - _arPx) + Mathf.Abs(py - _arPy) > 4f / _arK) _arMoved = true;
            if (_arMoved) ZoomArrange(zoom);
        }

        private void ZoomArrange(float zoom)
        {
            var p = _arSel; if (p == null) return;
            if (_arCast) ZoomCastSample(zoom); else p.Mover.SetZoom(zoom);
            SayArrange();
        }

        // see-v1: the notices share one value; which corner they use can change.
        private float ArrangeSeeNow => _arCast ? _castGrip.See : _arSel.Mover.See;
        private static bool IsNotice(ArPiece p) => p.Id.StartsWith("push-", StringComparison.Ordinal);
        private void DimArrange(float by)
        {
            if (_arSel == null) return;
            float see = ArrangeSeeNow + by;
            if (_arCast) SetCastSee(see);
            else if (IsNotice(_arSel)) foreach (var mover in _mvPush) mover.SetSee(see);
            else _arSel.Mover.SetSee(see);
            SayArrange();
        }

        // ---- the bar ---------------------------------------------------------------------------------------------------------------

        private void MakeArrangeBar(float sw, float sh)
        {
            float u = _arU;
            _arBar = QuickBox(_arRoot, u, 0, 0, ArBarW, ArBarH); _arBar.pickingMode = PickingMode.Position;
            _arBar.style.left = (sw - ArBarW * u) * .5f;
            _arBar.style.backgroundColor = new StyleColor(P4Rgb(0x121C28)); Round(_arBar, 8 * u); P4Border(_arBar, Mathf.Max(1f, u), P4Rgb(0x3A4A5A));
            _arName = QuickLabel(_arBar, u, 16, 8, 130, 34, "", 14.5f, QuickText);
            ArrangeButton(150, 34, "-", 18, () => ZoomArrange(ArrangeZoomNow - .1f));
            _arZoom = QuickLabel(_arBar, u, 186, 8, 58, 34, "", 13.5f, QuickMint, true);
            ArrangeButton(246, 34, "+", 18, () => ZoomArrange(ArrangeZoomNow + .1f));
            ArrangeButton(296, 116, "이것만 처음대로", 12.4f, () => FirstPlaces(_arSel, _arCast));
            ArrangeButton(420, 110, "모두 처음대로", 12.4f, () => FirstPlaces(null));
            ArrangeButton(538, 92, "되돌리기", 12.4f, UndoArrange);
            ArrangeButton(638, 106, "다 됐어요", 13.4f, () => _arEnd = "done", true);
            QuickLabel(_arBar, u, 16, 46, 130, 32, "진하기", 12.4f, QuickMute);
            ArrangeButton(150, 34, "-", 18, () => DimArrange(-.1f), y: 46);
            _arSee = QuickLabel(_arBar, u, 186, 46, 58, 32, "", 13.5f, QuickMint, true);
            ArrangeButton(246, 34, "+", 18, () => DimArrange(.1f), y: 46);
            _arHint = QuickLabel(_arBar, u, 296, 45, ArBarW - 312, 17, "상자를 끌어 옮기고, 노란 모서리로 크기를 바꿔요.", 11.6f, QuickMute);
            QuickLabel(_arBar, u, 296, 62, ArBarW - 312, 17, "진하기를 낮추면 FM 화면이 비쳐요. 진한 상자는 지금 안 떠 있는 창의 자리예요.", 11.6f, QuickMute);
        }

        private void ArrangeButton(float x, float w, string text, float font, Action act, bool main = false, float y = 9)
        {
            var b = QuickLabel(_arBar, _arU, x, y, w, 32, text, font, main ? QuickInk : QuickText, true);
            b.style.backgroundColor = new StyleColor(P4Rgb(main ? 0xFFCA64 : 0x273644)); Round(b, 5 * _arU);
            b.pickingMode = PickingMode.Position;
            ArrangePress(b, act);
        }

        // At the bottom of the screen while nothing stands there; otherwise where it covers the least, and never over the piece in hand if that can be helped.
        private void PlaceArrangeBar()
        {
            if (_arPull != 0 || _arSel == null) return;
            float sw = _arW / _arK, sh = _arH / _arK, w = ArBarW * _arU, h = ArBarH * _arU, gap = 8f * _arU, left = (sw - w) * .5f;
            float top = 0f, best = float.MaxValue;
            for (int i = 0; i < 5; i++)
            {
                float y = i == 0 ? sh * .97f - h : i == 1 ? 60f * _arU : i == 2 ? sh * .16f : i == 3 ? sh * .7f : sh * .55f, cost = i * gap;
                foreach (var p in _arPieces)
                {
                    if (!p.Up) continue;
                    var r = p.Rect;
                    float wide = Mathf.Min(r.xMax, left + w) - Mathf.Max(r.xMin, left), high = Mathf.Min(r.yMax, y + h + gap) - Mathf.Max(r.yMin, y - gap);
                    if (wide > 0f && high > 0f) cost += wide * high * (ReferenceEquals(p, _arSel) ? 20f : 1f);
                }
                if (cost < best) { best = cost; top = y; }
            }
            if (Mathf.Abs(top - _arBarTop) > .5f) { _arBarTop = top; _arBar.style.top = top; }
        }

        private void FirstPlaces(ArPiece one, bool cast = false)
        {
            var ids = new List<string>();
            foreach (var p in _arPieces) if (!cast && (one == null || ReferenceEquals(p, one))) ids.Add("\"" + p.Id + "\"");
            string list = "[" + string.Join(",", ids) + "]"; if (cast || one == null) ids.Add("\"cast\"");
            string places = "[" + string.Join(",", ids) + "]";
            if (ids.Exists(x => x.StartsWith("\"push-", StringComparison.Ordinal))) foreach (var mover in _mvPush) if (!ids.Contains("\"" + mover.Id + "\"")) ids.Add("\"" + mover.Id + "\"");
            string whole = "{" + string.Join(",", ids.ConvertAll(x => x + ":100")) + "}";
            _ = System.Threading.Tasks.Task.Run(() => InFmCfg.SaveHttpJson("{\"resetSize\":" + list + ",\"resetPlace\":" + places + ",\"setAlpha\":" + whole + "}"));
        }

        /// <summary>Everything as it stood when this was opened.</summary>
        private void UndoArrange()
        {
            UndoCast();
            bool any = false, pp = false;
            foreach (var p in _arPieces)
            {
                if (p.Mover.ReadPlace() == p.Was) continue;
                p.Mover.WritePlace(p.Was); any = true; pp |= p.Id == "pp";
                if (IsNotice(p)) foreach (var mover in _mvPush) mover.SetSee(p.Mover.See);
            }
            if (!any) return;
            // Drawn again from their files: one short rebuild, only on this press.
            ResetInFmMoveViews(); DropSubView();
            if (pp) HideInFmPp("arrange undo");
            foreach (var p in _arPieces) { p.Mover.HasSavedCustomPos(); p.Mover.ApplySee(); }
            SayArrange();
        }

        private sealed partial class InFmMover
        {
            internal bool GrowsFromMiddle => Centred && _holder != null;

            internal bool SeenRect(out Rect r)
            {
                r = default;
                if (IsStrip) { r = StripBounds; return _holder != null && r.width > 0f; }
                var box = SeenBox; if (box == null) return false;
                r = SeenPart(box.worldBound);
                return float.IsFinite(r.x) && float.IsFinite(r.y) && float.IsFinite(r.width) && float.IsFinite(r.height);
            }

            /// <summary>Puts the piece's upper left corner there, as a pull does. Kept in the file by KeepPlace.</summary>
            internal void PlaceAt(float seenWidth, float seenHeight, float left, float top, bool fromLeft)
            {
                if (!_loaded) Load();
                bool first = Centred;
                if (_holder != null)
                {
                    TakeAside();
                    if (_scaleHost != null && (_nudgeX != 0f || _nudgeY != 0f)) Nudge(0f, 0f);
                    Axes.OffsetX = Axes.OffsetY = 0;
                }
                _x = Edged ? left - _blank.x * seenWidth / (1f - _blank.x - _blank.z) : Mathf.Max(0f, fromLeft ? left : Screen.width / PpPanelScale() - left - seenWidth);
                _y = Edged ? top - _blank.y * seenHeight / (1f - _blank.y - _blank.w) : Mathf.Max(0f, top);
                HasCustomPos = true; _restOwn = InBreak; _reportOwn = PanelWatch.TeamReport;
                if (_holder == null) return;
                ApplyPlace();
                if (first) ApplyResize();
            }

            internal void KeepPlace() { if (_owner != null) _owner._moveActions++; SaveResize(); }

            internal string ReadPlace()
            {
                try { return File.Exists(PlacePath) ? File.ReadAllText(PlacePath) : null; } catch (Exception) { return null; }
            }

            internal void WritePlace(string text)
            {
                try { if (text == null) File.Delete(PlacePath); else File.WriteAllText(PlacePath, text); } catch (Exception) { }
                ForgetPlace();
            }
        }
    }
}
