using System;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    // hold-v1 (jacob 12-26 "그 화면에서 사이즈조절이랑 위치조절하고싶은데 시간지나면 없어져"): a piece that leaves by its own clock waits while it is being
    // moved or sized, and while the mouse is over it, and a few seconds longer. The clock stops shortly before the way out, so the way
    // in always plays to its end and nothing freezes half drawn. × and a newer goal still take it away at once.
    // A mouse that simply rests in the middle of the screen does not keep a GOAL up: it has to have moved in the last seconds.
    internal sealed partial class ReportPanel
    {
        private const double HoldTail = 1.0, HoldGrace = 3.0, HoldRest = 6.0;
        /// <summary>Everything waits (the match is paused). ReportPanel.InFmPause.cs decides it; it is read right after.</summary>
        private bool _pauseHold;
        private DateTime _hdNext, _hdMoved;
        private float _hdX, _hdY;
        private bool _hdPointer;
        private HoldClock _hdGoal, _hdScorer, _hdSub, _hdMoment;
        private readonly HoldClock[] _hdPush = new HoldClock[IpSlotCount];

        private struct HoldClock { public DateTime Until; public bool Was; }

        private void TickInFmHold(DateTime now)
        {
            bool goal = !_gtUp && _igShownAt != DateTime.MinValue && _igMode is IgMode.Band or IgMode.Moment,
                scorer = _scorerShowing && !_scorerPreviewMode && _momentUntil == DateTime.MinValue,
                sub = _subVisible && _subEnd != default, moment = IsInFmMomentShowing, push = false;
            foreach (var slot in _ipSlots) if (slot?.Id != null && !slot.Keep) { push = true; break; }
            if (!goal && !scorer && !sub && !moment && !push) return;

            bool look = now >= _hdNext;
            if (look)
            {
                _hdNext = now.AddMilliseconds(80);
                _hdPointer = _hovSets.Count > 0 && _hoverHadPointer;   // read by TickHoverReveal, not asked for again
                if (_hdPointer && (Mathf.Abs(_hoverX - _hdX) > 1f || Mathf.Abs(_hoverY - _hdY) > 1f)) { _hdX = _hoverX; _hdY = _hoverY; _hdMoved = now; }
                if ((now - _hdMoved).TotalSeconds > HoldRest) _hdPointer = false;
            }

            if (goal && Held(ref _hdGoal, _mvGoal, now, look))
            {
                double total = GoalTotalNow(), age = (now - _igShownAt).TotalSeconds;
                if (_hdGoal.Was || age < total - .5) { if (age > total - HoldTail) _igShownAt = now.AddSeconds(HoldTail - total); _hdGoal.Was = true; }
            }
            else _hdGoal.Was = false;

            if (scorer && Held(ref _hdScorer, _mvScorer, now, look) && (now - _scorerShownAt).TotalSeconds > _scorerHold - HoldTail)
                _scorerShownAt = now.AddSeconds(HoldTail - _scorerHold);

            if (sub && Held(ref _hdSub, _mvSub, now, look) && _subEnd < now.AddSeconds(HoldTail)) _subEnd = now.AddSeconds(HoldTail);

            if (push)
                for (int i = 0; i < _ipSlots.Length; i++)
                {
                    var slot = _ipSlots[i];
                    if (slot?.Id == null || slot.Keep) { _hdPush[i] = default; continue; }
                    if (Held(ref _hdPush[i], _mvPush[i], now, look) && slot.ExpiresAt < now.AddSeconds(HoldTail)) slot.ExpiresAt = now.AddSeconds(HoldTail);
                }

            if (moment) { HoldMoment(_moment, now, look); HoldMoment(_momentSave, now, look); }
        }

        // The win and title scenes lie over FM's whole result window. A mouse on its way to a button there must not keep them up,
        // so those wait only while they are pulled; the thin strips and the small frame of the match wait for the mouse too.
        private void HoldMoment(MomentView v, DateTime now, bool look)
        {
            if (v?.Playing != true) return;
            var mover = MomentMover(v);
            if (Held(ref _hdMoment, mover, now, look && (v.Save || v.Kind == "live" || mover.Placing)) && (now - v.Began).TotalSeconds > v.Length - HoldTail)
                v.Began = now.AddSeconds(HoldTail - v.Length);
        }

        private bool Held(ref HoldClock clock, InFmMover mover, DateTime now, bool look)
        {
            if (look && (mover.Placing || _hdPointer && mover.Under(_hoverX, _hoverY))) clock.Until = now.AddSeconds(HoldGrace);
            if (_pauseHold) clock.Until = now.AddSeconds(HoldGrace);   // and a few seconds after the match goes on
            return _pauseHold || _arOn || now < clock.Until;
        }

        /// <summary>A notice the user is looking at is not taken away because the page stopped naming it.</summary>
        private bool PushHeld(int slot) => (_pauseHold || _arOn || DateTime.UtcNow < _hdPush[slot].Until) && _ipSlots[slot]?.Id != null;
        private bool AnyPushHeld() { for (int i = 0; i < _hdPush.Length; i++) if (PushHeld(i)) return true; return false; }

        private sealed partial class InFmMover
        {
            private VisualElement SeenBox => _box ?? _scaleBox;
            internal bool Under(float x, float y)
            {
                var box = SeenBox; if (box == null) return false;
                var r = box.worldBound;
                return r.width > 1f && x >= r.xMin && x <= r.xMax && y >= r.yMin && y <= r.yMax;
            }
        }
    }
}
