using System;
using UnityEngine;
using UnityEngine.UIElements;
using SubBounds = SeasonReview.SubCardPlacement.Box;

namespace SeasonReview
{
    // together-v1 (jacob 12-27 "교체퇴장부상도 하나로"): the substitution, the red card (kick-off is drawn by the same scene) and the short notices, an injury among
    // them, are one piece for the user: one place, one size, one opacity. Each keeps its own mover and file; a change to one is copied to the others. The place
    // is copied by its right edge in the right half of the screen and by its left edge in the left half, because the cards are not equally wide.
    // When two are up at once the later one stands right under the first, or over it at the foot of the screen, and stays there until it goes.
    internal sealed partial class ReportPanel
    {
        private readonly InFmMover[] _tgAll = new InFmMover[3];
        private readonly bool[] _tgUp = new bool[3];
        private readonly long[] _tgCame = new long[3];
        private long _tgTurn;
        private int _noticeSlot = 1;   // the corner of the settings, read with the switches
        private bool _tgBusy, _tgStacked;

        private InFmMover NoticeMover => _mvPush[_noticeSlot];
        private InFmMover[] Together() { _tgAll[0] = _mvSub; _tgAll[1] = NoticeMover; _tgAll[2] = _mvLive; return _tgAll; }
        private bool IsTogether(InFmMover m) => ReferenceEquals(m, _mvSub) || ReferenceEquals(m, _mvLive) || ReferenceEquals(m, NoticeMover);

        // As first drawn, times the size the user gave it; what is on the screen may still have the size of the last frame.
        private Vector2 TogetherSize(InFmMover m)
        {
            float z = m.R3Zoom;
            if (ReferenceEquals(m, _mvSub)) return new Vector2(330f * DeskUnit * z, 92f * DeskUnit * z);
            if (!ReferenceEquals(m, _mvLive)) return new Vector2(PushCardW * z, PushCardH * z);
            var (w, h, _) = MomentShape(MomentForm.Small); float q = MomentUnit(w);
            return new Vector2(w * q * z, h * q * z);
        }

        /// <summary>One of the three was moved or sized: the others follow.</summary>
        private void ShareTogether(InFmMover from)
        {
            if (_tgBusy || !IsTogether(from)) return;
            _tgBusy = true;
            try
            {
                float sw = Screen.width / PpPanelScale(), sh = Screen.height / PpPanelScale();
                bool put = from.HasSavedCustomPos(); var size = TogetherSize(from);
                var box = new InFmTogether.Box(from.UseRight ? sw - from.PosX - size.x : from.PosX, from.PosY, size.x, size.y);
                foreach (var m in Together())
                {
                    if (ReferenceEquals(m, from)) continue;
                    bool own = m.HasSavedCustomPos();
                    if (Mathf.Abs(m.R3Zoom - from.R3Zoom) > .001f) m.SetZoom(from.R3Zoom);
                    if (!put) continue;
                    size = TogetherSize(m);
                    var to = InFmTogether.Seat(box, size.x, size.y, sw, sh);
                    float x = m.UseRight ? sw - to.X - to.W : to.X;
                    if (own && Mathf.Abs(m.PosX - x) < .6f && Mathf.Abs(m.PosY - to.Y) < .6f) continue;
                    m.PlaceAt(to.W, to.H, to.X, to.Y, !m.UseRight); m.KeepPlace();
                }
                InvalidateSubPlacement();
            }
            catch (Exception e) { try { Plugin.L.LogWarning("[together] " + e.GetBaseException().Message); } catch (Exception) { } }
            finally { _tgBusy = false; }
        }

        /// <summary>Asked with the switches: one of them was put somewhere (an older version, another corner for the notices) and another still has its first place.</summary>
        private void JoinTogether()
        {
            _noticeSlot = PlaceIndex(InFmCfg.GetStr("notice", "place", "tr"));
            InFmMover first = null; int own = 0;
            foreach (var m in Together()) if (m.HasSavedCustomPos()) { first ??= m; own++; }
            if (own is > 0 and < 3 && !first.Placing && _arPull == 0) ShareTogether(first);
        }

        // Every frame; with fewer than two of them up it is three reads.
        private void TickTogether()
        {
            bool sub = _subVisible, note = _ipSlots[_noticeSlot] is { Visible: true, Id: not null }, live = LiveSceneUp is not null;
            if ((sub ? 1 : 0) + (note ? 1 : 0) + (live ? 1 : 0) < 2 && !_tgStacked) { Came(0, sub); Came(1, note); Came(2, live); return; }
            Came(0, sub); Came(1, note); Came(2, live);
            var all = Together(); float gap = 8f * DeskUnit, sh = Screen.height / PpPanelScale();
            Span<InFmTogether.Box> up = stackalloc InFmTogether.Box[3]; int n = 0; bool stacked = false;
            for (int turn = 0; turn < 3; turn++)
            {
                int next = -1;   // the one that came first of those left
                for (int i = 0; i < 3; i++) if (_tgUp[i] && _tgCame[i] >= 0 && (next < 0 || _tgCame[i] < _tgCame[next])) next = i;
                if (next < 0) break;
                long came = _tgCame[next]; _tgCame[next] = -1 - came;
                // The substitution finds a free place by itself while it stands at its first one (PlaceSub).
                bool finds = next == 0 && !_mvSub.HasCustomPos;
                if (all[next].SeenHolder(out var r))
                {
                    var mover = all[next]; float down = mover.Aside;
                    var box = new InFmTogether.Box(r.x, r.y - down, r.width, r.height);
                    var now = box; now.Y += down; bool clear = true;
                    for (int i = 0; i < n; i++) clear &= !now.Meets(up[i]);
                    if (!clear && !finds && !mover.Placing) mover.StandAside(down = InFmTogether.Aside(box, up.Slice(0, n), gap, sh));
                    box.Y += down; stacked |= down != 0f; up[n++] = box;
                }
            }
            for (int i = 0; i < 3; i++) if (_tgCame[i] < 0) _tgCame[i] = -1 - _tgCame[i];
            _tgStacked = stacked;

            void Came(int i, bool on)
            {
                if (on == _tgUp[i]) return;
                _tgUp[i] = on;
                if (on) { _tgCame[i] = ++_tgTurn; return; }
                if (Together()[i].Aside != 0f) Together()[i].StandAside(0f);
            }
        }

        // The first place of the kick-off and red card scene: top right like the other two, off what stands there already.
        private (float X, float Y) LiveSeat(float w, float h, float sw, float sh)
        {
            float u = DeskUnit, x = sw - 24f * u - w, y = 148f * u;
            Span<SubBounds> there = stackalloc SubBounds[8]; int n = 0;
            if (_ppVisible && _ppBoard != null) there[n++] = SubRect(_ppBoard.worldBound);
            if (_infoVisible && _infoCard != null) there[n++] = SubRect(_infoCard.worldBound);
            if (_boardVisible && _boardCard != null) there[n++] = SubRect(_boardCard.worldBound);
            if (_capVisible && _capCard != null) there[n++] = SubRect(_capCard.worldBound);
            if (IsInFmScorerShowing && _scorerCard != null) there[n++] = SubRect(_scorerCard.worldBound);
            if (_subVisible && _subBox != null) there[n++] = SubRect(_subBox.worldBound);
            if (_ipSlots[_noticeSlot] is { Visible: true, Card: not null } slot) there[n++] = SubRect(slot.Card.worldBound);
            var room = new SubBounds(24f * u, y, sw - 48f * u, sh * .76f - y);
            return SubCardPlacement.Find(room, w, h, 8f * u, there.Slice(0, n), out var at) ? (at.X, at.Y) : (x, y);
        }

        /// <summary>The kick-off or red card scene that is on the screen now.</summary>
        private MomentView LiveSceneUp => _moment is { Playing: true, Hangs: false } v && ReferenceEquals(MomentMover(v), _mvLive) ? v : null;

        private sealed partial class InFmMover
        {
            // The holder, not the card in it: a card slides and grows while it comes and goes.
            internal bool SeenHolder(out Rect r)
            {
                r = default; var box = _holder ?? _scaleHost; if (box == null) return false;
                r = box.worldBound;
                return r.width > 2f && r.height > 2f && float.IsFinite(r.x + r.y + r.width + r.height);
            }
            internal float Aside => _aside;
        }
    }
}
