using System;
using System.Collections.Generic;
using System.IO;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // Select and pull the frame itself. The menu and tray live only as long as this
    // document. The match, pre-match and results screens keep their own samples.
    internal sealed partial class ReportPanel
    {
        private const double ArrangeIdle = 300;      // left alone this long, it puts itself away
        private const float ArTag = 23f;

        private sealed class ArPiece
        {
            public string Id, Name; public InFmMover Mover; public Func<bool> Wanted, Seen, On; public Func<Rect> First;
            public bool Group, IsOn; public int Percent = -1;   // Group: 교체 · 퇴장 · 부상, three movers with one place
            public VisualElement Frame, Corner, Tag, Sample, Outline; public Label Text, Chip; public float SampleW, SampleK, SampleSee, Aside;
            public Rect Rect = new(-1f, -1f, 0f, 0f), Drawn; public float Side; public bool Live, Up, TagLow; public string Said; public int Look = -1;
            public bool Right => Mover.UseRight && Id != "pp";   // measured from the right edge: it grows to the left
        }

        private bool _arOn, _arBack;
        private DateTime _arUntil, _arRealUntil;
        private GameObject _arObject; private PanelSettings _arSettings;
        private VisualElement _arRoot, _arBar, _arLineX, _arLineY;
        private Label _arName, _arLap;
        private ArPiece[] _arPieces; private ArPiece _arSel;
        private float _arU = 1f, _arK, _arPx, _arPy, _arStartZoom, _arAx, _arAy;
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
                new ArPiece { Id = "board", Name = "정보판", Mover = _mvBoard, Wanted = () => _boardOn, Seen = () => _boardVisible, On = () => _boardOn || _boardChat,
                    First = () => { var s = BoardSeat(U()); float w = s.Width * Z(_mvBoard); return new Rect(s.X + (s.Width - w) * .5f, s.Y, w, 86f * U() * Z(_mvBoard)); } },
                new ArPiece { Id = "goal", Name = "GOAL", Mover = _mvGoal, Wanted = () => _igOn && !_igBroken, Seen = () => IsInFmGoalShowing && _igCard != null, On = () => _igOn,
                    First = () => { float w = 640f * U() * Z(_mvGoal), h = 230f * U() * Z(_mvGoal); return new Rect((W() - w) * .5f, (H() - h) * .5f, w, h); } },
                new ArPiece { Id = "scorer", Name = "득점 카드", Mover = _mvScorer, Wanted = () => _scorerOn && !_scorerBroken, Seen = () => _scorerShowing, On = () => _scorerOn || _scorerChat,
                    First = () => new Rect(24f * U(), H() * .12f, 470f * U() * Z(_mvScorer), 150f * U() * Z(_mvScorer)) },
                new ArPiece { Id = "info", Name = "경기 기록", Mover = _mvInfo, Wanted = () => _infoOn, Seen = () => _infoVisible, On = () => _infoOn,
                    First = () => { float w = 352f * U() * Z(_mvInfo); return new Rect(W() - 24f * U() - w, 106f * U(), w, 250f * U() * Z(_mvInfo)); } },
                new ArPiece { Id = "pp", Name = "선수 기록", Mover = _mvPp, Wanted = () => _ppOn && !_ppBroken, Seen = () => _ppVisible, On = () => _ppOn,
                    First = () => new Rect(24f * U(), H() * .222f, 340f * U() * Z(_mvPp), H() * .45f) },
                // together-v1 (jacob 12-27 "교체퇴장부상도 하나로"): the kick-off is drawn by the same scene as the red card
                new ArPiece { Id = "subcard", Name = "교체 · 퇴장 · 부상", Group = true, Mover = _mvSub, Seen = () => _subVisible,
                    Wanted = () => _subcardOn && !_subBroken || (_noticeOn || _pushOn) && !_ipBroken || SceneOn("live", "kick"),
                    On = () => _subcardOn || _noticeOn || _pushOn || SceneOn("live", "kick"),
                    First = () => { float w = 330f * U() * Z(_mvSub); return new Rect(W() - 24f * U() - w, 148f * U(), w, 92f * U() * Z(_mvSub)); } },
                new ArPiece { Id = "pktrack", Name = "승부차기", Mover = _barsOn ? _mvBarPens : _mvPk, Wanted = () => _pktrackOn && !_pkBroken, Seen = () => PkUp, On = () => _pktrackOn,
                    First = () => { if (_barsOn) return BarFirst("pens", 760f, 230f, _mvBarPens); float w = PpPx(PkBaseW1080) * Z(_mvPk); return new Rect((W() - w) * .5f, PpPx(PkTopY1080), w, PpPx(PkBaseH1080) * Z(_mvPk)); } },
            };
            // A joined caption still has its own duration and frequency. Give it a
            // separate sample here without changing where it plays during the match.
            all.Insert(1, new ArPiece { Id = "cap", Name = "비서", Mover = _mvCap, Wanted = () => FmCaptionOn, Seen = () => SoloCaption && _capVisible, On = () => _capOn,
                    First = () => { float w = 470f * U() * Z(_mvCap), h = 72f * U() * Z(_mvCap); return new Rect((W() - w) * .5f, H() * .75f - h - 8f * U(), w, h); } });
            // arrange-more-v1 (jacob 12-26 "사이즈조절 위치조절 x 다 넣어야해"): what is on screen for two or three seconds could not be caught by hand.
            void Scene(string id, string name, string kind, InFmMover mover, Func<bool> seen, MomentForm form)
            {
                if (InFmMomentStore.Wears(kind)) all.Add(new ArPiece { Id = id, Name = name, Mover = mover, Seen = seen, First = () => MomentSeat(form, Z(mover)),
                    Wanted = () => SceneOn(kind, kind), On = () => SceneOn(kind, kind) });
            }
            bool Up(InFmMover mover) => _moment is { Playing: true, Hangs: false } m && ReferenceEquals(MomentMover(m), mover);
            Scene("mosave", "선방 띠", "save", _mvSave, () => _momentSave?.Playing == true || Up(_mvSave), MomentForm.Thin);
            Scene("morank", "순위 변동", "rank", _mvRank, () => Up(_mvRank), MomentForm.Card);
            if (InFmCfg.GetStr("ui", "mosize", "m") != "f") Scene("mocup", "우승 장면", "cup", _mvTitle, () => Up(_mvTitle), MomentForm.Band);
            if (_barsOn)   // bar-moments-v1
            {
                all.Add(new ArPiece { Id = "barlow", Name = "교체 · 퇴장 띠", Mover = _mvBarLow, Wanted = () => LowOn, Seen = () => BarIs("sub") || BarIs("red"), On = () => LowOn, First = () => BarFirst("sub", 600f, 136f, _mvBarLow) });
                all.Add(new ArPiece { Id = "barmid", Name = "경기 시작 · 종료 띠", Mover = _mvBarMid, Wanted = () => BellOn, Seen = () => BarUp && _barNow?.Middle == true, On = () => !InFmCfg.MomentIsOff("bell"), First = () => BarFirst("half", 860f, 170f, _mvBarMid) });
            }
            int card = PlaceIndex(InFmCfg.GetStr("mcard", "place", "tr"));
            if (card != _noticeSlot)   // in the corner of the notices it is part of their piece
                all.Add(new ArPiece { Id = _mvPush[card].Id, Name = "경기 카드", Mover = _mvPush[card], Wanted = () => (_mcardOn || _pushOn) && !_ipBroken && !_moveBroken, On = () => _mcardOn || _pushOn,
                    Seen = () => _ipSlots[card] is { Visible: true, Id: not null }, First = () => PushSeat(card, Z(_mvPush[card])) });
            // Each on the screen of FM where it comes up: a title on the result page, everything else in the match.
            all.RemoveAll(p => _arStage == 1 || _arStage == 2 != (p.Id == "mocup"));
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

        private bool SceneOn(string kind, string part) => InFmMomentStore.Wears(kind) && !InFmCfg.MomentIsOff(part) && !_momentBroken;
        private readonly HashSet<string> _arApart = new();

        // own-screen-v1 (jacob 12-27 "경기화면나오는애들만보이게하자"): 0 = the match; 1 = the teams stand ready, only 맞대결 is there; 2 = the result page, 순위 경쟁 and 우승.
        private int _arStage;
        private int ArrangeStage()
        {
            var m = LiveMatch.MatchNow; if (m == null) return 0;
            if (CastBefore(m)) return _castFeed.Stadium || !_castGrassOn ? 1 : 0;
            return CastOver(m) || IsFullTimePeriod(m.period) ? 2 : 0;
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
            _arStage = ArrangeStage(); _arApart.Clear();
            var list = ArrangePieces();
            _arK = PpPanelScale(); _arW = Screen.width; _arH = Screen.height;
            float sw = _arW / _arK, sh = _arH / _arK;
            _arU = ArrangeLayout.Unit(_arW, _arH) / _arK;
            _arPieces = list;
            foreach (var p in _arPieces) { p.Mover.ReadForArrange(); p.IsOn = p.On(); }
            var (host, root, _) = CreateDocument(OwnName + "InFmArrange", 3.2f, out _arSettings);
            _arObject = host; _arRoot = root; root.pickingMode = PickingMode.Ignore;
            float line = Mathf.Max(1f, 1.5f / _arK);
            _arLineX = QuickBox(root, 1f, 0, 0, line, sh); _arLineY = QuickBox(root, 1f, 0, 0, sw, line);
            _arLineX.style.backgroundColor = _arLineY.style.backgroundColor = new StyleColor(P4Rgb(0x79F0C9));
            P4Show(_arLineX, false); P4Show(_arLineY, false);
            foreach (var p in _arPieces) MakeArrangeFrame(p);
            MakeArrangeBar(sw, sh); BeginMenu(sw, sh);
            _arOn = true; InFmCfg.ArrangeUp = true; InFmPushStore.PollAsked = true;
            _arUntil = DateTime.UtcNow.AddSeconds(ArrangeIdle); _arRealUntil = default; _arPull = 0;
            try { if (_quick?.Open == true) ExpandQuick(_quick, false); } catch (Exception e) { QuickFailure(e); }
            _activeResize?.CancelDrag();
            if (_gtUp) { SetScorerDisplay(_gtBar, false); SetScorerDisplay(_gtFrame, false); }
            foreach (var p in _arPieces) p.Mover.ClearHot();
            Plugin.L.LogInfo("[arrange] open · " + string.Join(" ", Array.ConvertAll(_arPieces, p => p.Id)));
        }

        private void EndArrange(string why)
        {
            if (!_arOn && _arObject == null) return;
            bool back = _arBack; _arBack = false;
            if (_arOn && _arTrack >= 0) FinishTrack();
            if (_arOn && _arPull != 0 && _arSel != null) FinishArrangePull();
            _arOn = false; _arPull = 0; _arEnd = null; InFmCfg.ArrangeUp = false; InFmPushStore.PollAsked = true;
            if (_gtOn) EndGoalTest("arranged");
            try { if (_arObject != null) UnityEngine.Object.Destroy(_arObject); } catch (Exception) { }
            try { if (_arSettings != null) UnityEngine.Object.Destroy(_arSettings); } catch (Exception) { }
            _arObject = null; _arSettings = null; _arRoot = _arBar = _arLineX = _arLineY = null;
            _arName = _arLap = null; _arPieces = null; _arSel = null; _arCast = _arRaise = false; _arStage = 0; _arEvents.Clear();
            DropArrangeBar(); _arTrack = -1; _arUndo = _arBefore = null; _arKind = null; _arWait = null; _arLapRect = default;
            ArrangeRows.Legacy = null;
            try { Plugin.L.LogInfo("[arrange] closed: " + why); } catch (Exception) { }
            if (back && why == "done") AskOvSettingsBack();
        }

        /// <summary>The 골 선수 카드 comes up as a sample. A real goal has the card for itself for a while.</summary>
        private bool ArrangeSample => _arOn && _arStage == 0 && DateTime.UtcNow >= _arRealUntil;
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
            if (_arStage != 0 && ArrangeStage() != _arStage) { EndArrange("FM went on"); return; }
            if (_arStage == 0 && !_gtOn && _igOn && !_igBroken && _igMode == IgMode.None && now >= _arRealUntil) AskGoalTest(true);
            else if (_gtOn) _gtUntil = now.AddSeconds(GoalTestLife);

            bool focus = GameHasFocus(), down = focus && IsDown(VkLButton), have = PanelPointer(out float px, out float py);
            if (down) _arUntil = now.AddSeconds(ArrangeIdle);
            if (_arTrack >= 0)
            {
                if (!down || !have) FinishTrack();
                else DragTrack(px);
            }
            if (_arPull != 0)
            {
                if (!down || !have) FinishArrangePull();
                else if (_arPull == 1) PullArrange(px, py);
                else SizeArrange(px, py);
            }
            foreach (var p in _arPieces) DrawArrangeFrame(p);
            if (_arSort && _arPull == 0) SortArrange();
            WatchArrange(); PlaceMenu(); PlaceLap(); TellPieces();
        }

        // The larger ones underneath: a small piece that lies inside the GOAL scene can always be taken.
        private void SortArrange()
        {
            _arSort = false;
            var order = (ArPiece[])_arPieces.Clone();
            Array.Sort(order, (a, b) => (b.Rect.width * b.Rect.height).CompareTo(a.Rect.width * a.Rect.height));
            foreach (var p in order) { p.Frame.BringToFront(); p.Corner.BringToFront(); }
            if (_arRaise && !_arCast && _arSel != null) { _arSel.Frame.BringToFront(); _arSel.Corner.BringToFront(); }   // picked by its name: over what lies on it
            _arMark.BringToFront(); _arLap.BringToFront(); _arBar.BringToFront(); _arMenu.BringToFront(); _arWarning.BringToFront();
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
            MakeSample(p);
            // Paint the edge on top of the sample. A parent border would offset
            // absolute children and disappear behind their right and bottom edges.
            p.Outline = QuickBox(p.Frame, 1, 0, 0, 0, 0); Round(p.Outline, 6f * u);
            p.Tag = QuickBox(p.Frame, u, 0, -ArTag - 2f, 132, ArTag); Round(p.Tag, 4f * u);
            p.Text = QuickLabel(p.Tag, u, 0, 0, 132, ArTag, p.Name, 12.5f, QuickInk, true);
            p.Side = Mathf.Max(28f * u, 28f / _arK);
            p.Corner = new VisualElement { pickingMode = PickingMode.Position };
            var c = p.Corner.style; c.position = Position.Absolute; c.width = c.height = p.Side;
            p.Corner.style.backgroundColor = new StyleColor(P4Rgb(0xFFCA64)); Round(p.Corner, 4f * u); P4Border(p.Corner, Mathf.Max(1f, 1.5f / _arK), QuickInk);
            QuickLabel(p.Corner, 1, 0, 0, p.Side - 2, p.Side - 2, p.Right ? "↙" : "↘", 17 * u, QuickInk, true);
            ArrangePress(p.Corner, () => BeginArrangePull(p, 2));
            ArrangePress(p.Frame, () => BeginArrangePull(p, 1));
            P4Show(p.Frame, false); P4Show(p.Corner, false);   // as p.Up says: a piece that is switched off is never drawn, not at the corner of the screen either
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
            float x = r.x, y = r.y; bool put = p.Mover.HasSavedCustomPos();
            if (put) { x = p.Right ? sw - p.Mover.PosX - r.width : p.Mover.SeenLeft(r.width); y = p.Mover.SeenTop(r.height); }
            r = new Rect(Mathf.Clamp(x, 0f, Mathf.Max(0f, sw - r.width)), Mathf.Clamp(y, 0f, Mathf.Max(0f, sh - r.height)), r.width, r.height);
            if (put || p.Id is "board" or "goal" or "scorer" or "info" or "pp") return r;
            if (_arPull == 0) p.Aside = SampleAside(p, r);   // while something is pulled the others stay
            r.y = Mathf.Clamp(r.y + p.Aside, 0f, Mathf.Max(0f, sh - r.height)); return r;
        }

        // sample-clear-v1: what only comes for a moment looks for a free place in the match (교체), or has the place of a piece that goes meanwhile (승부차기 the one of
        // the 정보판). As a sample beside all others it stands clear of them until it is put somewhere, with room for both names.
        private float SampleAside(ArPiece p, Rect r)
        {
            Span<InFmTogether.Box> there = stackalloc InFmTogether.Box[16]; int n = 0; bool later = false;
            foreach (var o in _arPieces)
            {
                if (ReferenceEquals(o, p)) { later = true; continue; }
                if (!o.Up || o.Rect.width <= 0f || n >= 15 || later && !o.Live && !o.Mover.HasSavedCustomPos()) continue;   // of two that look for a place the first in the list has it
                there[n++] = new InFmTogether.Box(o.Rect.x, o.Rect.y, o.Rect.width, o.Rect.height);
            }
            if (_castSample && CastSampleRect(out var c)) there[n++] = new InFmTogether.Box(c.x, c.y, c.width, c.height);
            return InFmTogether.Clear(new InFmTogether.Box(r.x, r.y, r.width, r.height), there.Slice(0, n), (2f * ArTag + 8f) * _arU, _arH / _arK);
        }

        private void DrawArrangeFrame(ArPiece p)
        {
            bool wanted = p.Wanted();
            if (wanted != p.Up) { p.Up = wanted; P4Show(p.Frame, wanted); P4Show(p.Corner, wanted); }
            if (!wanted) { if (ReferenceEquals(p, _arSel) && _arPull != 0) { _arPull = 0; P4Show(_arLineX, false); P4Show(_arLineY, false); } return; }
            var r = ArrangeRect(p);
            if (Mathf.Abs(r.x - p.Rect.x) > .4f || Mathf.Abs(r.y - p.Rect.y) > .4f || Mathf.Abs(r.width - p.Rect.width) > .4f || Mathf.Abs(r.height - p.Rect.height) > .4f)
            {
                p.Rect = r; var s = p.Frame.style; s.left = r.x; s.top = r.y; s.width = p.Outline.style.width = r.width; s.height = p.Outline.style.height = r.height;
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
                P4Border(p.Outline, Mathf.Max(1f, (chosen ? 3f : 2f) / _arK), tone); p.Tag.style.backgroundColor = new StyleColor(tone);
                p.Frame.style.backgroundColor = new StyleColor(new Color(0f, 0f, 0f, .01f));   // the thin film only takes the mouse
                P4Show(p.Sample, !p.Live);   // a piece that is on screen keeps its own picture
            }
            if (!p.Live) FitSample(p);
            int percent = Mathf.RoundToInt(p.Mover.R3Zoom * 100f);
            if (percent != p.Percent)
            {
                p.Percent = percent; p.Said = p.Name + "  " + percent + "%"; p.Text.text = p.Said;
                p.Text.style.width = p.Tag.style.width = Mathf.Max(132f, TagWide(p.Said)) * _arU;
                if (chosen) SayArrange();
            }
        }

        // cast-click-v1: "킥오프 · 퇴장 장면  100%" is longer than the first width of a tag.
        private static float TagWide(string text) { float em = 0f; foreach (char c in text) em += c >= 0xAC00 ? 1.09f : c is ' ' or '·' ? .53f : .66f; return em * 12.5f + 14f; }

        private bool _arRaise;   // picked by its name or with 겹침, not on the screen
        private void SelectArrange(ArPiece p, bool raise = false)
        {
            _arSel = p; _arCast = false; _arRaise = raise;
            MenuFocus();
        }

        private bool _arCast;
        private void SelectArrangeCast()
        {
            _arCast = true; _arSel = null; _arRaise = false;
            MenuFocus();
        }
        private float ArrangeZoomNow => _arCast ? CastSampleZoom : _arSel.Mover.R3Zoom;
        private void SayArrange() => _arDirty = true;

        // ---- pulling ---------------------------------------------------------------------------------------------------------------

        private void BeginArrangePull(ArPiece p, int how)
        {
            if (CastTakesPress || _arTrack >= 0) return;   // cast-move-v2: the sample of the broadcast graphics has its own handles
            SelectArrange(p, _arRaise && ReferenceEquals(p, _arSel));
            if (_arPull != 0 || !PanelPointer(out _arPx, out _arPy)) return;
            _arBefore = null; _arPull = how; _arMoved = false; _arFrom = p.Rect; _arStartZoom = p.Mover.R3Zoom;
            bool middle = p.Mover.GrowsFromMiddle;
            _arAx = middle ? p.Rect.x + p.Rect.width * .5f : p.Right ? p.Rect.xMax : p.Rect.xMin;
            _arAy = middle ? p.Rect.y + p.Rect.height * .5f : p.Rect.yMin;
        }

        private void FinishArrangePull()
        {
            if (_arMoved && _arPull == 1) _arSel.Mover.KeepPlace();   // a size is kept by the mover itself
            if (_arMoved && _arSel.Group) ShareTogether(_arSel.Mover);
            if (_arMoved) ArrangeRows.Refresh();
            _arBefore = null; _arPull = 0; _arSort = true; P4Show(_arLineX, false); P4Show(_arLineY, false);
        }

        private void PullArrange(float px, float py)
        {
            float dx = px - _arPx, dy = py - _arPy, near = 4f / _arK;
            if (!_arMoved && Mathf.Abs(dx) < near && Mathf.Abs(dy) < near) return;   // a plain press only picks the piece
            if (!_arMoved) Remember(PlaceUndo(_arSel));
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
            if (!_arMoved && _arBefore == null && Mathf.Abs(px - _arPx) + Mathf.Abs(py - _arPy) > 4f / _arK) _arBefore = PlaceUndo(_arSel);
            if (_arBefore == null && !_arMoved) return;
            ZoomArrange(zoom);
            if (!_arMoved && _arStartZoom != ArrangeZoomNow) { _arMoved = true; Remember(_arBefore); _arBefore = null; }
        }

        private void ZoomArrange(float zoom)
        {
            var p = _arSel; if (p == null && !_arCast) return;
            if (_arCast) ZoomCastSample(zoom); else { p.Mover.SetZoom(zoom); if (p.Group && _arPull == 0) ShareTogether(p.Mover); }
            SayArrange();
        }

        // see-v1: the notices share one value; which corner they use can change. together-v1: with the substitution and the red card.
        private void DimTogether(float see) { foreach (var mover in _mvPush) mover.SetSee(see); _mvSub.SetSee(see); _mvLive.SetSee(see); }
        private float ArrangeSeeNow => _arCast ? _castGrip.See : _arSel.Mover.See;
        private static bool IsNotice(ArPiece p) => p.Id.StartsWith("push-", StringComparison.Ordinal);
        private void DimArrange(float by)
        {
            if (_arSel == null && !_arCast) return;
            float see = ArrangeSeeNow + by;
            if (_arCast) SetCastSee(see);
            else if (IsNotice(_arSel) || _arSel.Group) DimTogether(see);
            else _arSel.Mover.SetSee(see);
            SayArrange();
        }

        private sealed partial class InFmMover
        {
            internal void WakeForArrange() => _closedMatch = null;
            internal void ReadForArrange() { if (!_loaded) Load(true); }
            internal float ArrangeLimit(float v) => LimitPp4Zoom(Snap(v));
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
                _takenOut = false; ForgetPlace();
            }
        }
    }
}
