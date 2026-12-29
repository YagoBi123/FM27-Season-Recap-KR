using System;
using System.IO;
using System.Threading.Tasks;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // cast-move-v1 (jacob 12-26 "이것도 움직이거나", "끌수있게해줘"): a card of the broadcast graphics is pulled with the mouse, closed (×) or switched off for good.
    // Its corner makes it larger or smaller (jacob 12-26 "사이즈조절 위치조절 x 다 넣어야해"). It stays while the mouse is over it, and a few seconds more after a pull. What lies on the grass and the goal on the scoreboard have no such card, and the film picture has only its ×.
    internal sealed partial class ReportPanel
    {
        private const double CastRestMouse = 45;   // a mouse that was left lying on a card holds it no longer than this

        private readonly CastGrip _castGrip = new();
        private VisualElement _castGrab; private EventCallback<PointerDownEvent> _castTap; private bool _castTapped; private DateTime _castPressAt;
        private bool _castPlacesRead, _castHot, _castPulling, _castPulled, _castDown, _castMoved, _castSizing, _castSample;
        private CastGrip.Spot _castSpot;
        private DateTime _castHeld, _castMouseAt; private string _castOffSaid; private bool _castOffGone;
        private float _castMx, _castMy, _castGx, _castGy, _castFromZ;
        private int _castSaves;
        private System.Collections.Generic.Dictionary<string, double> _castNames;

        private static string CastPlaceFile => Path.Combine(BepInEx.Paths.ConfigPath, InFmSizeState.FileName("cast"));

        // Asked once a second: the places from the file, and '처음 자리 · 크기' of the settings.
        private void ReadCastPlaces()
        {
            if (InFmCfg.TakePlaceReset("cast")) { float kept = _castGrip.See; _castGrip.Read(""); _castGrip.See = kept; _castPlacesRead = true; _castStill = false; if (_castSample) SayArrange(); }
            if (!_castPlacesRead)
            {
                _castPlacesRead = true;
                try { if (File.Exists(CastPlaceFile)) _castGrip.Read(File.ReadAllText(CastPlaceFile)); } catch (Exception) { }
            }
            if (InFmCfg.TakeSee("cast") is float see) SetCastSee(see);
        }

        // see-v1: on the root of the graphics; what fades in and out by itself lies inside it.
        private void SetCastSee(float see)
        {
            see = InFmSizeState.SeeStep(see);
            bool same = _castGrip.See == see;
            _castGrip.See = see; DimCast();
            if (!same && _arTrack < 0) KeepCastPlace();
        }
        private void DimCast() { if (_castView != null) _castView.Root.style.opacity = new StyleFloat(_castGrip.See); }

        private static class CastWriter { internal static readonly object Gate = new(); }
        private void KeepCastPlace()
        {
            string text = _castGrip.Write(), file = CastPlaceFile; int turn = ++_castSaves;
            _ = Task.Run(() => { try { lock (CastWriter.Gate) if (turn == System.Threading.Volatile.Read(ref _castSaves)) File.WriteAllText(file, text); } catch (Exception) { } });
            Plugin.L.LogInfo("[cast] places: " + text);
        }

        // A new card, or none: nothing of the last one is held any more.
        private void LetCastGo()
        {
            if (_castPulled) KeepCastPlace();
            _castHot = _castPulling = _castPulled = _castMoved = _castSizing = false; _castSpot = CastGrip.Spot.None; _castHeld = default; _castOffSaid = null; _castOffGone = false; _castTapped = false; _castGrip.Less = 0;
            _castDown = true;   // a button that is down now was not pressed on this card
            _castMx = _castMy = float.NaN; _castGrip.Card = _castGrip.Strip = _castGrip.Knob = default;
            CastGrabs(false);
        }

        // cast-click-v1 (PC 12-26: two short clicks on the × did nothing): the button is looked at once a frame, so a click that begins and ends between two frames was missed. The plate hears every press.
        private VisualElement CastPlate(VisualElement parent)
        {
            var plate = BandBox(parent);
            _castTap = DelegateSupport.ConvertDelegate<EventCallback<PointerDownEvent>>(new Action<PointerDownEvent>(e =>
            {
                if (e.button != 0) return;
                e.StopPropagation();
                if ((DateTime.UtcNow - _castPressAt).TotalSeconds > .3) _castTapped = true;   // else it is the press that was seen already
            }));
            plate.RegisterCallback(_castTap, TrickleDown.TrickleDown);
            return plate;
        }

        // The unseen plate that keeps a press from FM. Without a card it takes no mouse at all: nothing of a card that is gone may block a button of FM.
        private void CastGrabs(bool on)
        {
            if (_castGrab == null) return;
            var mode = on ? PickingMode.Position : PickingMode.Ignore;
            if (_castGrab.pickingMode != mode) _castGrab.pickingMode = mode;
            SetScorerDisplay(_castGrab, on);
        }

        /// <summary>'배치 바꾸기' is open and the mouse is on the sample of the broadcast graphics: no frame under it takes the press.</summary>
        private bool CastTakesPress => _castSample && _castView is { } v && CastPointer(v, out float x, out float y) && _castGrip.At(x, y) != CastGrip.Spot.None;

        /// <summary>While '배치 바꾸기' is open one card stands in for all of them, with its strip and its size knob, and is pulled like in the match. False = it is not open.</summary>
        private bool StepCastSample(DateTime now)
        {
            if (!_arOn) { _castSampleOff = false; if (_castSample) { DropCast(); _castSample = _castGrip.Plain = false; RaiseCast(false); } return false; }
            if (_arKind == null)
            {
                if (_cast != null) DropCast();
                _castSample = _castGrip.Plain = false;
                RaiseCast(false); return true;
            }
            if (_castSampleOff) return true;   // it could not be shown: the frames of the others go on without it
            if (_open || IsInFmMomentShowing) { if (_cast != null) DropCast(); return true; }
            if (!_castSample || _cast == null || _cast.Kind != _arKind)
            {
                DropCast(); _castSample = _castGrip.Plain = true;
                StartCast(CastSampleNow(), now);
                _castAt = now.AddSeconds(-3); RaiseCast(true);
            }
            _castHeld = now.AddSeconds(1); StepCast(now);
            return true;
        }
        private bool _castSampleOff;

        // One card stands in for all of them. 맞대결 and 순위 경쟁 have places of their own, on the screens of FM where they come up (ArrangeStage).
        private CastScene CastSampleNow()
        {
            CastStore.Show Show(string title, string sub, string tag, string note, double mark, int at, params (string A, string B, string C, double V, int On)[] rows)
            {
                var s = new CastStore.Show { Title = title, Sub = sub, Tag = tag, Note = note, Mark = mark, At = at };
                foreach (var r in rows) s.Rows.Add(new CastStore.Row { A = r.A, B = r.B, C = r.C, V = r.V, On = r.On });
                return s;
            }
            return _arStage switch
            {
                1 => new CastDuel { S = Show("우리 선수", "상대 선수", "예시", "예시", 9, 4, ("7.2", "평점", "6.9", 0, 1), ("12", "골", "3", 0, 1), ("2.4", "슈팅", "0.6", 0, 1), ("81%", "패스", "88%", 0, 2)) },
                2 => new CastRace { S = Show("작년보다 9점 많아요", "예시", "리그", "", double.NaN, -1, ("", "올해 우리", "", 61, 1), ("", "작년 우리", "", 52, 0), ("", "우리 최고 시즌", "", 64, 0)) },
                0 when _arKind == "dir" => new CastDir { Shares = new[] { 43, 17, 40 }, When = "예시" },
                _ => new ArrangeCastCard { Kind = _arKind }
            };
        }

        // The other kinds use one labelled placement sample. Never start a real
        // highlight or replay just to edit its frequency.
        private sealed class ArrangeCastCard : CastScene
        {
            internal override void Draw(CastInk k, CastTone c, ICastEye eye, float t)
            {
                var (x, y) = Card(k, c, ArrangeRows.CastName(Kind), "예시", 372, 134, t);
                k.Say("장면 그래픽", x + 18, y + 83, 160, 22, 0xffffff, 1);
                for (int i = 0; i < 12; i++)
                {
                    float h = 8 + 4 * i;
                    k.Box(x + 197 + i * 13, y + 106 - h, 8, h, 3, i < 9 ? 0xffffff : 0xffbd45, 1);
                }
            }
        }

        private float CastSampleZoom => _cast == null ? 1f : _castGrip.Zoom(_cast.Place);
        private void ZoomCastSample(float zoom)
        {
            if (!_castSample || _cast == null || !_castGrip.Size(_cast, zoom)) return;
            _castStill = false; if (_arTrack < 0) KeepCastPlace();
        }

        // Pieces inside FM share one panel and are stacked by their document (one-panel-v1); only with 'ownpanels' has each its own settings. PC 12-26: they were null here, and all graphics went off.
        private void RaiseCast(bool up)
        {
            const float Frames = .85f;   // above live overlays but under the menu and tray (3.2)
            if (_castView is not { } v || v.Raised == up) return;
            float by = up ? Frames : -Frames;
            if (v.Own != null) v.Own.sortingOrder += by;
            else if (v.Host != null && v.Host.GetComponent(Il2CppType.Of<UIDocument>())?.TryCast<UIDocument>() is { } document) document.sortingOrder += by * 100f;
            v.Raised = up;
        }
        private void KeepArrangeCast()
        {
            if (!_castSample || !_arOn || _arBefore == null) return;
            Remember(_arBefore); _arBefore = null;
            ArrangeRows.Refresh();
        }

        /// <summary>The mouse on the card, once a frame while one is up. False = it was closed.</summary>
        private bool MindCastMouse(CastView v, CastScene scene, DateTime now)
        {
            if (scene is CastFilm film) { MindCastFilm(v, film, now); return true; }
            if (_castGrip.Card.W <= 0) return true;
            bool have = CastPointer(v, out float x, out float y) && (_castSample || !_arOn); if (!have) x = y = float.NaN;
            bool down = have && IsDown(VkLButton), press = have && (_castTapped || down && !_castDown); _castDown = down || !have; _castTapped = false;
            if (press) _castPressAt = now;
            if (_castOffSaid != null) return MindCastSaid(scene, have ? _castGrip.At(x, y, true) : CastGrip.Spot.None, press, now);
            if (have && (x != _castMx || y != _castMy)) { _castMoved |= !float.IsNaN(_castMx); _castMx = x; _castMy = y; _castMouseAt = now; }
            var spot = have ? _castGrip.At(x, y) : CastGrip.Spot.None;
            if (!_castHot && !_castSample && !_castGrip.Card.Has(x, y)) spot = CastGrip.Spot.None;   // the strip is there only once the mouse is on the card
            bool near = _castHot && have && (_castGrip.Card.Has(x, y, 6) || _castGrip.Strip.Has(x, y, 6) || _castGrip.Knob.Has(x, y, 6));
            bool hot = _castPulling || _castSizing || _castSample || _castMoved && (spot != CastGrip.Spot.None || near) && (now - _castMouseAt).TotalSeconds < CastRestMouse;
            if (_castSizing) spot = CastGrip.Spot.Size;
            if (hot != _castHot || spot != _castSpot) { _castHot = hot; _castSpot = spot; _castStill = false; }
            if (hot && _castHeld < now.AddSeconds(.6)) _castHeld = now.AddSeconds(.6);
            if (_castSizing)
            {
                if (!down) { _castSizing = false; _castHeld = now.AddSeconds(3); if (_castPulled) { _castPulled = false; KeepCastPlace(); KeepArrangeCast(); } return true; }
                if (_castGrip.Size(scene, _castGrip.Pulled(scene, _castGrip.Card, _castFromZ, _castGx, _castGy, x, y))) { _castPulled = true; _castStill = false; SeatCastPath(); if (_castSample) SayArrange(); }
                return true;
            }
            if (_castPulling)
            {
                if (!down)
                {
                    _castPulling = false; _castHeld = now.AddSeconds(3);
                    if (_castPulled) { _castPulled = false; KeepCastPlace(); KeepArrangeCast(); }
                    return true;
                }
                float w = Screen.width / v.K / v.U, h = Screen.height / v.K / v.U; var card = _castGrip.Card;
                float to = Mathf.Clamp(x - _castGx, 0f, Mathf.Max(0f, w - card.W)), top = Mathf.Clamp(y - _castGy, 0f, Mathf.Max(0f, h - card.H));
                if (!_castPulled && Mathf.Abs(to - card.X) < 3f && Mathf.Abs(top - card.Y) < 3f) return true;
                if (to != card.X || top != card.Y) { _castGrip.Put(scene, to, top, card.H); _castPulled = true; _castStill = false; }
                return true;
            }
            if (!press || !hot) return true;
            if (_castSample && spot != CastGrip.Spot.None) { SelectArrangeCast(); _arBefore = PlaceUndo(null); }
            switch (spot)
            {
                case CastGrip.Spot.Size: _castSizing = true; _castGx = x; _castGy = y; _castFromZ = scene.Z; return true;
                case CastGrip.Spot.Pull: _castPulling = true; _castGx = x - _castGrip.Card.X; _castGy = y - _castGrip.Card.Y; return true;
                case CastGrip.Spot.Close: Plugin.L.LogInfo("[cast] " + scene.Kind + " closed (×)"); DropCast(); return false;
                case CastGrip.Spot.Settings: _castHeld = default; OpenOverlayList(); return true;
                case CastGrip.Spot.Off:
                    Plugin.L.LogInfo("[cast] " + scene.Kind + " switched off by the user");
                    InFmCfg.QueueCastOff(scene.Kind); _castOffSaid = "껐어요. 다음부터 안 나와요."; _castOffGone = true; _castHeld = now.AddSeconds(6); _castStill = false; return true;
                case CastGrip.Spot.Less:
                    bool less = _castGrip.Less != 2; Plugin.L.LogInfo("[cast] " + scene.Kind + (less ? " once a match from now on" : " as often as before"));
                    InFmCfg.QueueCastLess(scene.Kind, less); _castGrip.Less = less ? 2 : 1;
                    if (less) { _castOffSaid = "이제 한 경기에 한 번만 나와요."; _castHeld = now.AddSeconds(6); }
                    _castStill = false; return true;
            }
            return true;
        }

        // cast-amount-v1: what the strip says after 그만 보기 (the card is gone at once) or 덜 보기, with 되돌리기 for six seconds.
        private bool MindCastSaid(CastScene scene, CastGrip.Spot spot, bool press, DateTime now)
        {
            if (spot != _castSpot) { _castSpot = spot; _castStill = false; }
            if (press && spot == CastGrip.Spot.Undo)
            {
                bool gone = _castOffGone; Plugin.L.LogInfo("[cast] " + scene.Kind + " taken back");
                if (gone) { InFmCfg.QueueCastOn(scene.Kind); DropCast(); return false; }
                InFmCfg.QueueCastLess(scene.Kind, false); _castGrip.Less = 1; _castOffSaid = null; _castHeld = now.AddSeconds(3); _castStill = false; return true;
            }
            if (now < _castHeld) return true;
            DropCast(); return false;
        }

        // film-stay-v1 (jacob 12-26 "오른쪽위 X놓고 끌수있게하고"): the × closes the picture for this goal. Nothing else of it takes the mouse.
        private void MindCastFilm(CastView v, CastFilm film, DateTime now)
        {
            bool have = CastPointer(v, out float x, out float y), down = have && IsDown(VkLButton), press = have && (_castTapped || down && !_castDown); _castDown = down || !have; _castTapped = false;
            float w = Screen.width / v.K / v.U, h = Screen.height / v.K / v.U, half = CastFilm.CloseBox / 2, left = w - CastFilm.CloseIn - half, top = CastFilm.CloseY - half;
            bool on = have && !_castLeaving && (now - _castAt).TotalSeconds > .9 && x >= left && x <= left + half * 2 && y >= top && y <= top + half * 2;
            if (on != film.Hot) { film.Hot = on; _castStill = false; }
            if (on && press && !ChatOver(left / w, top / h, half * 2 / w, half * 2 / h)) LeaveCastFilm(now, "closed (×)");
        }

        private bool CastPointer(CastView v, out float x, out float y)
        {
            x = y = 0f; var zero = new TbPoint();
            if (!GameHasFocus() || !GetCursorPos(out var at) || !ClientToScreen(GetForegroundWindow(), ref zero)) return false;
            x = (at.X - zero.X) / v.K / v.U; y = (at.Y - zero.Y) / v.K / v.U;
            return !_castSample || _castPulling || _castSizing || !CastUnderMenu(x * v.U, y * v.U);
        }

        // Draws the scene where it was put.
        private void DrawCast(CastInk ink, CastScene scene, float w, float h, float t)
        {
            ink.Begin(w, h); if (_castOffGone) return;
            scene.Frame(ink, _castTone, _castEye, t);
            if (ink.Body.W > 0 && _castGrip.Shift(scene, ink.Body, w, h)) { ink.Begin(w, h); scene.Frame(ink, _castTone, _castEye, t); }
        }

        // The strip over the card, and an unseen plate under the mouse, so that a press does not go through to FM.
        private void HoldCast(CastView v, CastScene scene, float w, float h)
        {
            if (scene is CastFilm)
            {
                _castGrab ??= CastPlate(v.Root); float side = CastFilm.CloseBox * v.U;
                BandRect(_castGrab, (w - CastFilm.CloseIn) * v.U - side / 2, CastFilm.CloseY * v.U - side / 2, side, side);
                CastGrabs(!_castLeaving);
                return;
            }
            if (_castOffGone)
            {
                var only = _castGrip.Strip; _castGrip.Draw(_castInk, _castTone, scene, _castSpot, _castOffSaid);
                if (_castGrab != null) { BandRect(_castGrab, only.X * v.U, only.Y * v.U, only.W * v.U, only.H * v.U); CastGrabs(true); }
                return;
            }
            var body = _castInk.Body;
            if (body.W <= 0) { _castGrip.Card = default; _castGrip.Strip = _castGrip.Knob = default; CastGrabs(false); return; }
            body.X = body.X * scene.Z + scene.Dx; body.Y = body.Y * scene.Z + scene.Dy; body.W *= scene.Z; body.H *= scene.Z;
            if (_castGrip.Less == 0 && !_castSample && CastAmount.Often(scene.Kind)) _castGrip.Less = CastAmount.IsLess(_castLess, scene.Kind) ? 2 : 1;
            _castGrip.Seat(scene, body, CastScorerArea(v), w, h);
            if (_castHot || _castOffSaid != null) _castGrip.Draw(_castInk, _castTone, scene, _castSpot, _castOffSaid);
            if (_castGrab == null) { _castGrab = CastPlate(v.Root); }
            var s = _castGrip.Strip; var g = _castGrip.Knob; bool strip = _castHot || _castOffSaid != null;
            float left = strip ? Mathf.Min(body.X, s.X) : body.X, top = strip ? Mathf.Min(body.Y, s.Y) : body.Y;
            float right = strip ? Mathf.Max(body.X + body.W, Mathf.Max(s.X + s.W, g.X + g.W)) : body.X + body.W, foot = strip ? Mathf.Max(body.Y + body.H, s.Y + s.H) : body.Y + body.H;
            BandRect(_castGrab, left * v.U, top * v.U, (right - left) * v.U, (foot - top) * v.U);
            CastGrabs(true);
        }
    }
}
