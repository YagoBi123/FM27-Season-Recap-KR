using System;
using System.Collections.Generic;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        private Action _arUndo, _arBefore;
        private bool _arDirty, _arTrayDirty, _arReady, _arHasMenu, _arMarkUp;
        private long _arChange, _arFocus;
        private int _arRevision, _arTrack = -1;
        private string _arKind, _arWait;
        private DateTime _arWaitUntil;
        private Rect _arMenuRect, _arTrayRect, _arMarkRect;
        private float _arLastZoom, _arLastSee;

        private static long ArNow => DateTimeOffset.UtcNow.ToUnixTimeMilliseconds();
        private string MenuId => _arCast ? (_arStage == 0 ? "cast" : _arKind) : _arSel?.Id;
        private bool OnThisScreen(string kind) => _arStage == 0 ? kind is not ("duel" or "race") : kind == (_arStage == 1 ? "duel" : "race");

        private void BeginMenu(float sw, float sh)
        {
            ArrangeRows.Match = _arStage == 0;
            if (!InFmCfg.HasJson)
            {
                var seed = new List<string>();
                foreach (var (id, _) in QuickItems) if (QuickResolved(id)) seed.Add(id);
                ArrangeRows.Legacy = seed.ToArray();
            }
            _arFocus = _arChange = ArNow;
            _arRevision = ArrangeRows.Revision; _arReady = false;
            _arHasMenu = _arMarkUp = _arDirty = _arTrayDirty = false;
            _arMenuRect = _arTrayRect = _arMarkRect = default;
            _arKind = _arStage == 0 ? "dir" : _arStage == 1 ? "duel" : "race";
            _arSort = true;
            var wheel = DelegateSupport.ConvertDelegate<EventCallback<WheelEvent>>(new Action<WheelEvent>(e =>
            {
                if (!_arOn || _arOff.Count <= _arSlots) return;
                e.StopPropagation();
                ScrollTray(e.delta.y != 0 ? Math.Sign(e.delta.y) : Math.Sign(e.delta.x));
            }));
            _arTrayItems.RegisterCallback(wheel, TrickleDown.TrickleDown); _arEvents.Add(wheel);
            RefillTray(sw, sh);
        }

        // Recompute the list only after a switch, an edit or a web reply that
        // changed a value. Do not scan the cast catalogue in the frame loop.
        private void RefillTray(float sw, float sh)
        {
            _arTrayDirty = false; _arOff.Clear();
            // What stands on top of the fan chat is not switched off; its menu there has the switch.
            foreach (var p in _arPieces) if (!p.IsOn && !ArrangeRows.InChat(p.Id)) _arOff.Add((p.Id, p.Name));
            if (_arStage == 0 && ArrangeRows.ChatOff) _arOff.Add(("chat", "팬 채팅"));
            int afterPieces = _arOff.Count; string first = null;
            foreach (var kind in ArrangeRows.Kinds)
            {
                if (!OnThisScreen(kind)) continue;
                if (ArrangeRows.How(kind) == 2) _arOff.Add(("cast:" + kind, ArrangeRows.CastName(kind)));
                else first ??= kind;
            }
            if (first == null && _arStage == 0) _arOff.Insert(afterPieces, ("cast", "장면 그래픽"));
            if (_arKind == null || ArrangeRows.How(_arKind) == 2) _arKind = first;
            if (_arCast && _arKind == null) ClearMenu();
            RenderTray(sw, sh);
            string error = ArrangeRows.Error;
            _arWarning.text = error; P4Show(_arWarning, !string.IsNullOrEmpty(error));
        }

        private void ScrollTray(int by)
        {
            _arOffset = Math.Clamp(_arOffset + by, 0, Math.Max(0, _arOff.Count - _arSlots));
            RenderTray(_arW / _arK, _arH / _arK);
            _arUntil = DateTime.UtcNow.AddSeconds(ArrangeIdle);
        }

        private void RestoreTile(int index)
        {
            if (index + _arOffset >= _arOff.Count || _arPull != 0) return;
            string id = _arOff[index + _arOffset].Id;
            if (id == "chat") { ClearMenu(); Remember(ArrangeRows.ShowChat()); return; }
            if (id == "cast" || id.StartsWith("cast:", StringComparison.Ordinal))
            {
                _arKind = id == "cast" ? null : id.Substring(5);
                Remember(_arKind == null ? ArrangeRows.SetCastAll(true) : ArrangeRows.SetHow(_arKind, 0));
                if (_arKind == null) RefillTray(_arW / _arK, _arH / _arK);
                _castNextSet = default;
                if (_arKind != null) SelectArrangeCast();
                return;
            }
            foreach (var p in _arPieces)
            {
                if (p.Id != id) continue;
                TogglePiece(p, true);
                _arWait = p.Id; _arWaitUntil = DateTime.UtcNow.AddSeconds(5);
                SelectArrange(p, true);
                return;
            }
        }

        private void TogglePiece(ArPiece p, bool on)
        {
            string id = p.Id;
            var undo = ArrangeRows.Toggle(id, on);
            if (id is "info" or "pp" && (on ? _arApart.Add(id) : _arApart.Remove(id)))
            {
                InFmPushStore.AskRec(id, on);
                Remember(() => {
                    undo?.Invoke();
                    if (on) _arApart.Remove(id); else _arApart.Add(id);
                    InFmPushStore.AskRec(id, !on);
                });
            }
            else Remember(undo);
        }

        private void HideOne()
        {
            if (_arCast)
            {
                Remember(_arStage == 0 ? ArrangeRows.SetCastAll(false) : ArrangeRows.SetHow(_arKind, 2));
                _castNextSet = default;
            }
            else if (_arSel != null) TogglePiece(_arSel, false);
            ClearMenu();
        }

        private void ToggleJoined() => Remember(ArrangeRows.SetJoined(!ArrangeRows.Joined));

        private void PickOption(int row, int n)
        {
            switch (MenuId)
            {
                case "cap": Remember(ArrangeRows.SetFrequency(n)); break;
                case "goal": Remember(ArrangeRows.SetEnglish(n == 1)); break;
                case "cast":
                    Remember(row == 0 ? ArrangeRows.SetAmount(n) : ArrangeRows.SetHow(_arKind, n));
                    _castNextSet = default;
                    if (row == 1 && n == 2) ClearMenu();
                    break;
            }
        }

        private void StepKind(int by)
        {
            var all = ArrangeRows.Kinds;
            int start = Array.IndexOf(all, _arKind);
            for (int i = 1; i < all.Length; i++)
            {
                string kind = all[(start + by * i + all.Length) % all.Length];
                if (OnThisScreen(kind) && ArrangeRows.How(kind) != 2)
                {
                    _arKind = kind; SayArrange(); break;
                }
            }
        }

        private void MenuFocus()
        {
            _arFocus = ArNow;
            _arHasMenu = false; _arMenuRect = default; P4Show(_arMenu, false);
            _arSort = _arDirty = true;
            ArrangeRows.BlurChat();
        }

        private void ClearMenu()
        {
            _arWait = null; _arSel = null; _arCast = _arRaise = _arHasMenu = false;
            _arMenuRect = default; _arSort = true;
            P4Show(_arMenu, false);
        }

        private void Remember(Action undo)
        {
            if (undo == null) return;
            _arChange = ArNow; _arUndo = undo; _arDirty = true;
        }

        private void UndoArrange()
        {
            var undo = _arUndo;
            if (undo == null) return;
            _arUndo = null; _arChange = ArNow;
            undo(); _arDirty = _arTrayDirty = true; _castNextSet = default;
        }

        // Capture only the affected files, once per gesture. A plain selection
        // never rewrites a saved position, a mixed group or its opacity.
        private Action PlaceUndo(ArPiece p, bool opacity = false, bool reset = false)
        {
            if (p == null)
            {
                string was = _castGrip.Write();
                return () => RestoreCast(was);
            }
            var movers = new List<InFmMover> { p.Mover };
            if (p.Group || (opacity || reset) && IsNotice(p))
            {
                foreach (var m in Together()) if (!movers.Contains(m)) movers.Add(m);
                if (opacity || reset)
                    foreach (var m in _mvPush) if (!movers.Contains(m)) movers.Add(m);
            }
            var places = movers.ConvertAll(m => m.ReadPlace());
            if (reset)
            {
                foreach (var m in movers)
                    if (ReferenceEquals(m, p.Mover) || p.Group && IsTogether(m)) m.WritePlace(null);
                    else m.SetSee(1);
                RefreshMovers(movers);
            }
            return () =>
            {
                for (int i = 0; i < movers.Count; i++)
                    if (movers[i].ReadPlace() != places[i]) movers[i].WritePlace(places[i]);
                RefreshMovers(movers);
            };
        }

        private void RefreshMovers(List<InFmMover> movers)
        {
            ResetInFmMoveViews(); DropSubView();
            if (movers.Contains(_mvPp)) HideInFmPp("arrange");
            foreach (var m in movers) { m.ReadForArrange(); m.ApplySee(); }
            SayArrange(); ArrangeRows.Refresh();
        }

        private void RestoreCast(string was)
        {
            _castGrip.Read(was); DimCast(); _castStill = false; KeepCastPlace();
            SayArrange(); ArrangeRows.Refresh();
        }

        private void ResetOne()
        {
            if (_arCast && _cast != null)
            {
                Remember(PlaceUndo(null));
                _castGrip.ResetSample(_cast.Place);
                RestoreCast(_castGrip.Write());
            }
            else if (_arSel != null) Remember(PlaceUndo(_arSel, reset: true));
        }

        private void StartTrack(int row)
        {
            if (!_arHasMenu || _arPull != 0 || !PanelPointer(out float x, out _)) return;
            _arTrack = row;
            _arBefore = row == 2 ? null : PlaceUndo(_arSel, row == 1);
            DragTrack(x);
        }

        private void DragTrack(float px)
        {
            var t = _arTracks[_arTrack];
            int value = ArrangeLayout.OnTrack((px - _arMenuRect.x) / _arU, t.Min, t.Max, _arTrack == 2 ? 1 : 5);
            if (value == t.At) return;
            if (_arTrack == 0) { ZoomArrange(value / 100f); value = Mathf.RoundToInt(ArrangeZoomNow * 100); }
            else if (_arTrack == 1) DimArrange(value / 100f - ArrangeSeeNow);
            ShowTrack(_arTrack, value, t.Min, t.Max);
            if (_arBefore != null) { Remember(_arBefore); _arBefore = null; }
        }

        private void FinishTrack()
        {
            if (_arTrack == 2) Remember(ArrangeRows.SetTime(MenuId, _arTracks[2].At));
            else if (_arBefore == null) { if (_arCast) KeepCastPlace(); ArrangeRows.Refresh(); }
            _arTrack = -1; _arBefore = null; _arDirty = true;
        }

        private void WatchArrange()
        {
            int revision = ArrangeRows.Revision; bool ready = ArrangeRows.WebReady;
            if (_arRevision != revision || ready != _arReady)
            {
                _arRevision = revision; _arReady = ready; _arTrayDirty = _arDirty = true;
                long change = ArrangeRows.ChatChange;
                if (change > _arChange) { _arChange = change; _arUndo = ArrangeRows.UndoChat; _arUntil = DateTime.UtcNow.AddSeconds(ArrangeIdle); }
                long focus = ArrangeRows.ChatFocus;
                if (focus > _arFocus && _arPull == 0 && _arTrack < 0)
                {
                    _arFocus = focus; ClearMenu(); _arUntil = DateTime.UtcNow.AddSeconds(ArrangeIdle);
                }
            }
            foreach (var p in _arPieces)
            {
                bool on = p.On();
                if (on != p.IsOn) { p.IsOn = on; _arTrayDirty = _arSort = true; }
            }
            if (_arTrack >= 0) return;
            if (_arSel != null && !_arSel.Up && _arPull == 0)
            {
                if (_arSel.IsOn && (_arSel.Id == "board" && _boardChat || _arSel.Id == "scorer" && _scorerChat || _arSel.Id == "cap" && _capWhere == "chat"))
                {
                    if (_arWait == _arSel.Id) ArrangeRows.FocusWeb(_arSel.Id);
                    ClearMenu();
                }
                else if (_arWait != _arSel.Id || DateTime.UtcNow >= _arWaitUntil) ClearMenu();
                else if (!_arSel.Up && _arHasMenu) { _arHasMenu = false; P4Show(_arMenu, false); }
            }
            if (_arTrayDirty) RefillTray(_arW / _arK, _arH / _arK);
            if (!_arCast && _arSel is not { Up: true }) return;
            if (_arCast && (!_castSample || _cast == null || _cast.Kind != _arKind))
            {
                if (_arHasMenu) { _arHasMenu = false; _arMenuRect = default; P4Show(_arMenu, false); }
                return;
            }
            _arWait = null;
            float zoom = ArrangeZoomNow, see = ArrangeSeeNow;
            if (!_arDirty && _arLastZoom == zoom && _arLastSee == see && _arHasMenu) return;
            _arDirty = false; _arLastZoom = zoom; _arLastSee = see;
            string id = MenuId;
            float lo = _arCast ? CastGrip.Smallest : _arSel.Mover.ArrangeLimit(0);
            float hi = _arCast ? CastGrip.Largest : _arSel.Mover.ArrangeLimit(2);
            if (id == "goal") lo = Mathf.Max(lo, GoalLeastZoom);
            int choice = id switch
            {
                "board" => ArrangeRows.Joined ? 1 : 0, "cap" => ArrangeRows.Frequency,
                "goal" => ArrangeRows.English ? 1 : 0, "cast" => ArrangeRows.How(_arKind), _ => -1
            };
            RenderMenu(id, _arCast ? ArrangeRows.CastName(_arKind) : _arSel.Name, Mathf.RoundToInt(zoom * 100),
                Mathf.RoundToInt(lo * 100), Mathf.RoundToInt(hi * 100), Mathf.RoundToInt(see * 100), ArrangeRows.Time(id), choice,
                id == "cast" ? ArrangeRows.Amount : -1, _arReady);
            _arHasMenu = true;
        }

        private void PlaceMenu()
        {
            float sw = _arW / _arK, sh = _arH / _arK, u = _arU;
            var r = _arSel?.Rect ?? default;
            bool mark = _arCast && _castSample && CastSampleRect(out r);
            if (_arMarkUp != mark) { _arMarkUp = mark; P4Show(_arMark, mark); }
            if (mark && _arMarkRect != r)
            {
                _arMarkRect = r; var s = _arMark.style;
                s.left = r.x; s.top = r.y; s.width = r.width; s.height = r.height;
            }
            if (_arTrack >= 0) return; // keep the rail still while the piece changes size
            float tx = (sw - _arTrayWidth) * .5f, ty = sh - _arTrayHeight - 12 * u;
            var tray = new Rect(tx, ty, _arTrayWidth, _arTrayHeight);
            if (_arHasMenu && (!_arCast || mark))
            {
                if (mark) r = WithCastHandles(r);
                var (x, y) = ArrangeLayout.Beside(sw / u, sh / u, r.x / u, r.y / u, r.width / u, r.height / u, _arMenuHeight, ty / u);
                var web = ArrangeRows.Web;
                (x, y) = ArrangeLayout.Clear((x, y), sw / u, sh / u, r.x / u, r.y / u, r.width / u, r.height / u, _arMenuHeight, ty / u, web);
                var menu = new Rect(x * u, y * u, ArrangeLayout.Width * u, _arMenuHeight * u);
                if (_arMenuRect != menu)
                {
                    _arMenuRect = menu; _arMenu.style.left = menu.x; _arMenu.style.top = menu.y;
                }
                // Keep edge pieces reachable. The tray yields to the selection,
                // including a menu that fits below but not beside a wide piece.
                if (tray.Overlaps(r) || tray.Overlaps(menu))
                {
                    var other = new Rect(tx, 12 * u, _arTrayWidth, _arTrayHeight);
                    if (!other.Overlaps(r) && !other.Overlaps(menu) && !UnderWeb(other, web, sw, sh)) tray = other;
                    else
                    {
                        other.y = Mathf.Min(r.y, menu.y) - _arTrayHeight - 12 * u;
                        if (other.y >= 0 && !UnderWeb(other, web, sw, sh)) tray = other;
                    }
                }
            }
            if (_arTrayRect != tray)
            {
                _arTrayRect = tray; _arBar.style.left = tray.x; _arBar.style.top = tray.y;
            }
        }

        private static bool UnderWeb(Rect r, float[] web, float sw, float sh)
        {
            for (int i = 0; web != null && i + 3 < web.Length; i += 4)
                if (r.Overlaps(new Rect(web[i] * sw, web[i + 1] * sh, web[i + 2] * sw, web[i + 3] * sh))) return true;
            return false;
        }

        // For the menu of the fan chat: what it had better not cover. A few times a second, and never during a pull.
        private void TellPieces()
        {
            if (_arStage != 0 || _arPull != 0 || _arTrack >= 0 || Environment.TickCount - _arToldAt < 400) return;
            _arToldAt = Environment.TickCount;
            float sw = _arW / _arK, sh = _arH / _arK; var all = new List<string>();
            void Add(Rect r)
            {
                static int Part(float n, float of) => Math.Clamp(Mathf.RoundToInt(1000 * n / of), 0, 1000);
                if (r.width > 0) all.Add(Part(r.x, sw) + "-" + Part(r.y, sh) + "-" + Part(r.width, sw) + "-" + Part(r.height, sh));
            }
            foreach (var p in _arPieces) if (p.Up) Add(p.Rect);
            if (_castSample && CastSampleRect(out var c)) Add(c);
            ArrangeRows.TellPieces(string.Join(".", all));
        }
        private int _arToldAt;

        private bool CastUnderMenu(float x, float y)
        {
            if (!_arOn) return false;
            return _arTrack >= 0 || _arPull != 0 || _arTrayRect.Contains(new Vector2(x, y)) || _arLapRect.Contains(new Vector2(x, y)) ||
                _arHasMenu && _arMenuRect.Contains(new Vector2(x, y));
        }
    }
}
