using System;
using System.Collections.Generic;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal sealed partial class ReportPanel
    {
        // soft-v1 (jacob 12-26 '스무스하게만들수있는부분들', '다른것들도'): the boards that stay (player board, figures, 비서, notices, shoot-out) were switched on and
        // off within one frame. Now they fade. Whether a piece counts as up is decided at once, as before; only its picture follows, for a fifth of a second.
        // The clock takes small steps: a frame that was held up slows the fade down instead of swallowing it. Nothing fading = one comparison a frame.
        private const float SoftIn = .2f, SoftOut = .16f, SoftStep = .034f;
        // The information board keeps its original clock and its original easing.
        private sealed class SoftFade { internal VisualElement Box; internal bool IsBoard; internal bool On; internal float At; }   // At: 0 = gone, 1 = whole
        private readonly List<SoftFade> _softs = new();
        private DateTime _softAt;

        private void SoftShow(VisualElement box, bool on)
        {
            if (box == null) return;
            var one = _softs.Find(s => ReferenceEquals(s.Box, box));
            if (one == null)
            {
                if ((box.style.display != DisplayStyle.None) == on) return;
                _softs.Add(one = new SoftFade { Box = box, IsBoard = ReferenceEquals(box, _boardCard), At = on ? 0f : 1f });
            }
            one.On = on;
            if (!on) return;
            box.style.opacity = new StyleFloat(SoftSeen(one) * SeeOf(box));
            box.style.display = DisplayStyle.Flex;
        }

        private bool Fades(VisualElement box) => _softs.Exists(s => ReferenceEquals(s.Box, box));

        // see-v1: the player board and a notice fade on the very box their mover holds; every other piece fades inside it.
        private float SeeOf(VisualElement box)
        {
            if (ReferenceEquals(box, _ppBoard)) return _mvPp.See;
            for (int i = 0; i < _ipSlots.Length; i++) if (ReferenceEquals(box, _ipSlots[i]?.Holder)) return _mvPush[i].See;
            return 1f;
        }

        private static float SoftSeen(float at) => 1f - (1f - at) * (1f - at) * (1f - at);

        private static float SoftSeen(SoftFade one)
        {
            float at = one.At;
            return one.IsBoard ? at * at * (3f - 2f * at) : SoftSeen(at);
        }

        /// <summary>Every frame, also while our pieces step aside for a screen of FM: a piece on its way out is always taken away in the end.</summary>
        private void TickSoft()
        {
            if (_softs.Count == 0) { _softAt = default; return; }
            var now = DateTime.UtcNow;
            float step = _softAt == default ? 0f : Math.Clamp((float)(now - _softAt).TotalSeconds, 0f, SoftStep);
            _softAt = now;
            for (int i = _softs.Count - 1; i >= 0; i--)
            {
                var one = _softs[i];
                one.At = Math.Clamp(one.At + (one.On ? step / (one.IsBoard ? SoftIn : .42f) : -step / (one.IsBoard ? SoftOut : .27f)), 0f, 1f);
                bool done = one.On ? one.At >= 1f : one.At <= 0f;
                try
                {
                    if (done && !one.On) one.Box.style.display = DisplayStyle.None;
                    one.Box.style.opacity = new StyleFloat((done ? 1f : SoftSeen(one)) * SeeOf(one.Box));
                }
                catch (Exception) { done = true; }   // its document is gone
                if (done) _softs.RemoveAt(i);
            }
        }
    }
}
