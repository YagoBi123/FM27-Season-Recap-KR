using System;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    internal readonly partial struct InFmLook
    {
        // Resolved on the settings poll. No file reads, parsing or textures on this path.
        internal static InFmLook Seven(string id) => id switch
        {
            "team-rank" => new(id, 0xFFFEF9, 0xE8EFF5, 0xEFF6FC, 0x9AB5CA, 0x102946, 0x28445E, 0x3A5266, 0x1D5988, 0x006058, 0xA02C31, 5f, true),
            "sport-press" => new(id, 0xFFF9E9, 0xEDE1CA, 0xF8F0DC, 0xAA886F, 0x241C1A, 0x432E25, 0x584234, 0x842337, 0x244C42, 0x98241A, 0f, true),
            "ink-seven" => new(id, 0x131414, 0x20211F, 0x2B2C29, 0x49483F, 0xFCF7E9, 0xDED9CB, 0xC5BFAE, 0xEFC477, 0xA8DCC4, 0xFF9B89, 3f, false),
            "pixel-town" => new(id, 0x1C1530, 0x281B3A, 0x362953, 0x655884, 0xFFF9EE, 0xE8DFF7, 0xCABAE0, 0xFFE177, 0x91E7DB, 0xFF9FAD, 0f, false),
            "split-time" => new(id, 0x14215E, 0x192766, 0x1A2871, 0x5869B8, 0xF6FBFF, 0xD1E1ED, 0xA8BAE1, 0xFF997B, 0xA3F2E2, 0xFF8D9C, 2f, false),
            "season-pass" => new(id, 0x123936, 0x134C46, 0x16332F, 0x4A7366, 0xFFF8E8, 0xD1E1D8, 0xB3CBC2, 0xFFCC72, 0x9DE4C0, 0xFF9283, 12f, false),
            "claude-classic" => new(id, 0x171717, 0x292620, 0x232323, 0x4F4E49, 0xEDEDED, 0xCCCCCC, 0xB4B4B4, 0xF5B849, 0x8CD6B0, 0xF09587, 6f, false),
            _ => new(id, 0x161B25, 0x23354F, 0x202735, 0x39465C, 0xF6F8FC, 0xD5DFEB, 0xB6C3D6, 0xFFBD26, 0x7AB6FF, 0xFFAFB5, 2f, false)
        };
        internal bool Broadcast7 => Id == "yagobi-seven";
        internal bool LightSeven => Id is "team-rank" or "sport-press";
        internal static Color SevenMark(string id) => Hex(id switch
        {
            "team-rank" => 0xCDE2F7,
            "sport-press" => 0xE6CFB0,
            "ink-seven" => 0x684F29,
            "pixel-town" => 0x644393,
            "split-time" => 0x465DED,
            "season-pass" => 0x19695F,
            "claude-classic" => 0x705322,
            _ => 0x1F519F
        });
    }

    internal sealed partial class ReportPanel
    {
        private string _sevenId;
        private InFmLook _sevenLook;
        private Color _sevenMark;
        private bool _sevenQuickAsked, _sevenLayoutFailed, _sevenReadOnly;
        private long _sevenQuickHiddenSession = long.MinValue;
        private int _sevenPass, _sevenMask, _sevenCount, _sevenWidth, _sevenHeight;
        private Rect[] _sevenReserved;
        private LiveServer.ChatBox _sevenChat;
        private int _sevenChatIndex = -1;

        private static string SevenTheme(string id) => id switch
        {
            "legacy" => null,
            "split-time" or "season-pass" or "claude-classic" or "ink-seven" or "pixel-town" or "team-rank" or "sport-press" => id,
            _ => "yagobi-seven"
        };

        private bool SetSevenTheme(string id)
        {
            if (id != null) LiveServer.ExpireChatBounds(); // Existing settings poll, not the frame loop.
            if (id != null && (_sevenWidth != Screen.width || _sevenHeight != Screen.height))
            {
                _sevenWidth = Screen.width; _sevenHeight = Screen.height;
                DirtySeven();
            }
            if (_sevenId == id) return false;
            if (id == null && _sevenToastCard != null) HideToast();
            _sevenId = id;
            _sevenLook = id == null ? default : InFmLook.Seven(id);
            _sevenMark = id == null ? default : InFmLook.SevenMark(id);
            _sevenQuickAsked = _sevenLayoutFailed = false;
            _sevenQuickHiddenSession = long.MinValue;
            _sevenMask = _sevenPass = 0;
            if (id == null) _sevenReserved = null;
            else _sevenReserved ??= new Rect[24];
            return true;
        }

        // Pointer handlers enqueue an intent. Only the existing main panel tick may open a view.
        private void AskSevenSettings()
        {
            _sevenQuickHiddenSession = long.MinValue;
            _sevenQuickAsked = true;
        }
        private void OpenSevenSettings()
        {
            _sevenQuickAsked = false;
            if (_sevenId == null || _ifAside || _ifAsideChanged || _open || _activeResize != null) return;
            try
            {
                if (!GameHasFocus() || LiveServer.TryOpenChecklist()) return;
                var q = _quick;
                if (q == null || q.Parked || !_quickOn || _quickBroken) return;
                if (q.GearHidden) { q.GearHidden = false; P4Show(q.Box, true); }
                if (!q.Open) ExpandQuick(q, true);
                else if (q.Status != null) q.Status.text = "여기서 표시할 항목을 고르세요";
                q.MouseDown = true;
            }
            catch (Exception ex) { QuickFailure(ex); }
        }

        // Accent geometry is applied to existing, non-interactive surfaces during layout only.
        private static void BroadcastKey(VisualElement node, Color colour, float width)
        {
            node.style.borderLeftColor = new StyleColor(colour);
            node.style.borderLeftWidth = new StyleFloat(width);
        }

        private void SevenFrame(VisualElement box, Button gear, Button fold, Button close)
        {
            // Preserve team colours, paid body skins and the header's original hit area.
            var look = _sevenLook;
            if (box != null) Round(box, look.Radius);
            var baseCell = new StyleColor(look.Cell);
            var ink = new StyleColor(look.Text);
            close.style.backgroundColor = baseCell;
            fold.style.backgroundColor = new StyleColor(_sevenMark);
            fold.style.color = close.style.color = ink;
            gear.style.backgroundColor = new StyleColor(look.Accent);
            gear.style.color = new StyleColor(look.Bg);
            var r = Mathf.Min(look.Radius, 5f);
            Round(fold, r); Round(close, r); Round(gear, r);
            try { gear.tooltip = "빠른 설정"; fold.tooltip = "최소화 / 펼치기"; close.tooltip = "닫기"; }
            catch (Exception) { } // Older UI Toolkit wrappers can lack the tooltip setter.
            DirtySeven();
        }

        private void DirtySeven()
        {
            // A newly shown VisualElement may have no bounds until the next layout pass.
            if (_sevenId != null) _sevenPass = 2;
        }

        private sealed partial class InFmMover
        {
            private float _sevenX, _sevenY;
            internal bool SevenShelved { get; private set; }
            private bool _sevenAbsent;
            internal bool SevenHidden => _sevenAbsent || SevenShelved;

            // The existing resize transform is also used for screen fit. Never put our
            // temporary collision offset in the 1920-unit place file, axes or zoom.
            private void TranslateSeven(float x, float y)
            {
                if (_scaleHost == null) return;
                _scaleHost.style.translate = new StyleTranslate(new Translate(
                    new Length(x + _sevenX), new Length(y + _sevenY), 0f));
            }

            private void OffsetSeven(float x, float y, bool hold)
            {
                if (SevenShelved == hold && Mathf.Abs(x - _sevenX) < .2f && Mathf.Abs(y - _sevenY) < .2f) return;
                if (hold != SevenShelved && _scaleHost != null)
                    _scaleHost.style.visibility = new StyleEnum<Visibility>(hold ? Visibility.Hidden : Visibility.Visible);
                SevenShelved = hold;
                _sevenX = x; _sevenY = y;
                TranslateSeven(_nudgeX, _nudgeY);
            }

            internal void ReleaseSevenOffset()
            {
                if (_sevenX == 0f && _sevenY == 0f && !SevenShelved) return;
                OffsetSeven(0f, 0f, false);
            }

            // A real drag starts from what the user sees. The original mover consumes
            // this nudge and owns all writes to the existing placement store.
            private void AdoptSevenOffset()
            {
                if (SevenShelved || (_sevenX == 0f && _sevenY == 0f)) return;
                _nudgeX += _sevenX; _nudgeY += _sevenY;
                _sevenX = _sevenY = 0f;
            }

            // The race is absolute, outside the card's bounds. Try the whole stack
            // first, but never trade away the goal band for the optional tables.
            internal bool ReserveSevenRace(ReportPanel p, ScorerSideRace race, float w, float h, float gap)
            {
                if (Placing || _box == null || _scaleHost == null) return false;
                var b = _box.worldBound;
                if (b.width < 2f || b.height < 2f || !float.IsFinite(b.width + b.height + b.x + b.y)) return false;
                float x = b.x - _sevenX, y = b.y - _sevenY;
                float strip = race.Height * b.height / race.CardHeight; // CardHeight includes the moment ribbon.
                float total = b.height + strip;
                bool up = y - strip >= h * .075f && (y + total > h * .89f || !p.ClearSeven(x, y, b.width, total, gap));
                float top = up ? y - strip : y;
                if (!p.FindSeven(x, top, b.width, total, w, h, gap, false, out var group)) return false;

                int before = p._sevenCount;
                p.ReserveSeven(group);
                var goal = p._mvGoal;
                if (p.IsInFmGoalShowing && goal._box != null)
                {
                    var g = goal._box.worldBound;
                    if (goal.Placing || !p.FindSeven(g.x - goal._sevenX, g.y - goal._sevenY,
                        g.width, g.height, w, h, gap, false, out _))
                    {
                        p._sevenCount = before;
                        return false;
                    }
                }
                _sevenAbsent = false;
                race.SevenAbove = up;
                OffsetSeven(group.x - x, group.y - top, false);
                return true;
            }

            internal void ReserveSeven(ReportPanel p, bool shown, bool anchor, float width, float height, float gap)
            {
                _sevenAbsent = !shown;
                if (!shown || _box == null || _scaleHost == null)
                {
                    ReleaseSevenOffset();
                    return;
                }
                var b = _box.worldBound;
                if (b.width < 2f || b.height < 2f || !float.IsFinite(b.width + b.height + b.x + b.y)) return;
                if (anchor || Placing)
                {
                    p.ReserveSeven(b);
                    return;
                }
                float x = b.x - _sevenX, y = b.y - _sevenY;
                if (p.FindSeven(x, y, b.width, b.height, width, height, gap, Id == "push-bc", out var target))
                {
                    OffsetSeven(target.x - x, target.y - y, false);
                    p.ReserveSeven(target);
                }
                else
                {
                    // No available slot: suppress the transient in place. Children of a
                    // hidden UI Toolkit parent may explicitly opt back into visibility,
                    // so keep the whole subtree clear of both drawing and hit testing.
                    OffsetSeven(-width - b.width - x - gap, 0f, true);
                }
            }
        }

        private void ReserveSeven(Rect b)
        {
            if (_sevenCount < _sevenReserved.Length) _sevenReserved[_sevenCount++] = b;
        }

        private bool ClearSeven(float x, float y, float w, float h, float gap)
        {
            for (int i = 0; i < _sevenCount; ++i)
            {
                var r = _sevenReserved[i];
                if (x + w > r.xMin - gap && x < r.xMax + gap && y + h > r.yMin - gap && y < r.yMax + gap)
                    return false;
            }
            return true;
        }

        private bool FindSeven(float x, float y, float w, float h, float sw, float sh, float gap,
            bool caption, out Rect target)
        {
            target = default;
            float top = sh * .075f, bottom = caption ? Mathf.Min(PpPx(822f), sh * .89f) : sh * .89f;
            float maxY = bottom - h, maxX = sw - gap - w;
            if (maxX < gap || maxY < top) return false;
            float left = Mathf.Clamp(x, gap, maxX), start = Mathf.Clamp(y, top, maxY);
            if (ClearSeven(left, start, w, h, gap))
            {
                target = new Rect(left, start, w, h);
                return true;
            }
            // Bounded scans at the preferred column, both edges and mid-field. Try
            // each occupied lower edge, never chase moving elements every frame.
            float best = float.MaxValue;
            for (int i = 0; i < (_sevenChatIndex < 0 ? 4 : 6); ++i)
            {
                float nx = i == 0 ? left : i == 1 ? gap : i == 2 ? maxX : (sw - w) * .5f;
                if (i >= 4)
                {
                    var chat = _sevenReserved[_sevenChatIndex];
                    nx = i == 4 ? chat.xMin - gap - w : chat.xMax + gap;
                    if (nx < gap || nx > maxX) continue;
                }
                for (int j = -3; j < _sevenCount; ++j)
                {
                    float ny = j == -3 ? start : j == -2 ? top : j == -1 ? maxY : _sevenReserved[j].yMax + gap;
                    if (ny < top || ny > maxY) continue;
                    float cost = Mathf.Abs(x - nx) + Mathf.Abs(y - ny);
                    if (cost >= best || !ClearSeven(nx, ny, w, h, gap)) continue;
                    target = new Rect(nx, ny, w, h);
                    best = cost;
                }
            }
            return best < float.MaxValue;
        }

        private void LayoutSeven()
        {
            if (_sevenLayoutFailed || _activeResize != null || _mvQuick.QuickHeld) return;
            // Read existing flags only on the steady-state path. No bounds, IO, LINQ or
            // screen APIs unless the set of visible pieces or placement has changed.
            bool other = _ogShown != 0 && _ogReady && !_ogDirty && _ogPaused == default;
            bool quick = _quick != null && !_quick.Parked && !_quick.GearHidden;
            bool toast = _sevenToastCard is not null && !_sevenToastParked;
            int mask = (_barVisible ? 1 : 0) | (_ppVisible ? 2 : 0) | (_infoVisible ? 4 : 0)
                | (_pkVisible ? 8 : 0) | (IsInFmGoalShowing ? 16 : 0) | (_scorerShowing ? 32 : 0)
                | (_htObject is not null ? 64 : 0) | (_ftActive ? 128 : 0) | (_luVisible ? 256 : 0)
                | (_subVisible && !_subWaitingForDrag ? 512 : 0) | (_coinStackVisible ? 1024 : 0) | (other ? 2048 : 0)
                | (_flowBox is not null ? 4096 : 0) | (quick ? 8192 : 0)
                | (_moVisible ? 1 << 20 : 0) | (toast ? 1 << 21 : 0);
            for (int i = 0; i < _ipSlots.Length; ++i)
                if (_ipSlots[i] is { Visible: true, PpDocked: false }) mask |= 1 << (14 + i);
            var chat = mask != 0 ? LiveServer.ChatBounds : null;
            if (_sevenMask != mask || _sevenChat != chat) { _sevenMask = mask; _sevenChat = chat; DirtySeven(); }
            if (_sevenPass == 0) return;
            if (_sevenReserved == null) { _sevenPass = 0; return; }
            --_sevenPass;
            try
            {
                _sevenCount = 0;
                float k = PpPanelScale(), w = Screen.width / k, h = Screen.height / k, gap = 6f / k;
                if (quick) ReserveSeven(new Rect(_quick.X, _quick.Y, _quick.Width, _quick.Height));
                if (_moVisible && _moCard != null) ReserveSeven(_moCard.worldBound);
                // The native score replacement and PP layout already have their own
                // fit controllers. Full-time sheets are fixed, smaller popups yield.
                _mvBar.ReserveSeven(this, _barVisible, true, w, h, gap);
                _mvPp.ReserveSeven(this, _ppVisible, true, w, h, gap);
                _mvFt.ReserveSeven(this, _ftActive, true, w, h, gap);
                _mvHt.ReserveSeven(this, _htObject != null, true, w, h, gap);
                _mvPk.ReserveSeven(this, _pkVisible, true, w, h, gap);
                // The subcard owns its bounded obstruction scan. Do not fight it with a second transform.
                _mvSub.ReserveSeven(this, _subVisible && !_subWaitingForDrag, true, w, h, gap);
                // Keep the current chat lease for all movable pieces, including captions and info.
                _sevenChatIndex = -1;
                if (chat is { Fresh: true })
                {
                    _sevenChatIndex = _sevenCount;
                    ReserveSeven(new Rect(chat.X * w, chat.Y * h, chat.W * w, chat.H * h));
                }
                bool grouped = false;
                if (_scorerShowing && _scorerSideRace is { Enabled: true } race)
                {
                    grouped = _mvScorer.ReserveSevenRace(this, race, w, h, gap);
                    if (!grouped) { race.SevenAbove = null; HideRaceWindow(race); }
                }
                _mvGoal.ReserveSeven(this, IsInFmGoalShowing, false, w, h, gap);
                if (!grouped) _mvScorer.ReserveSeven(this, _scorerShowing, false, w, h, gap);

                if (_sevenChatIndex >= 0)
                {
                    if (_scorerShowing && _mvScorer.SevenShelved && _fjView is { Compact: false }
                        && !ScorerFolded && !_mvScorer.Placing)
                    {
                        SetScorerMode(true, remember: false);
                        DirtySeven();
                    }
                }
                else if (_scorerShowing && _fjView is { Compact: true } && !_mvScorer.Compact && !_mvScorer.Placing)
                {
                    SetScorerMode(false, remember: false);
                    DirtySeven();
                }
                _mvLineup.ReserveSeven(this, _luVisible, false, w, h, gap);
                _mvInfo.ReserveSeven(this, _infoVisible, false, w, h, gap);
                for (int i = 0; i < _mvPush.Length; ++i)
                    _mvPush[i].ReserveSeven(this, (mask & (1 << (14 + i))) != 0, false, w, h, gap);
                _mvOther.ReserveSeven(this, other, false, w, h, gap);
                _mvCoin.ReserveSeven(this, _coinStackVisible, false, w, h, gap);
                _mvFlow?.ReserveSeven(this, _flowBox != null, false, w, h, gap);
                _sevenToastMove?.ReserveSeven(this, toast, false, w, h, gap);
            }
            catch (Exception ex)
            {
                // A missing wrapper must never take down the original mover or panel.
                _sevenLayoutFailed = true;
                try
                {
                    _mvGoal.ReleaseSevenOffset(); _mvScorer.ReleaseSevenOffset();
                    _mvLineup.ReleaseSevenOffset(); _mvSub.ReleaseSevenOffset();
                    _mvInfo.ReleaseSevenOffset(); _mvOther.ReleaseSevenOffset();
                    _mvCoin.ReleaseSevenOffset(); _mvFlow?.ReleaseSevenOffset();
                    _sevenToastMove?.ReleaseSevenOffset();
                    foreach (var move in _mvPush) move.ReleaseSevenOffset();
                    Plugin.L.LogWarning("[seven] collision layout disabled: " + ex.GetType().Name);
                }
                catch (Exception) { }
            }
        }
    }
}
