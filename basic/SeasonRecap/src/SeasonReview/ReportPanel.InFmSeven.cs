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
            "ov-a" => new(id, 0x101115, 0x17181C, 0x1B1C21, 0x494337, 0xFAF6EF, 0xC1C1C8, 0xB0ADB1, 0xFFC253, 0x85DFB6, 0xFF978A, 4f, false),
            "ov-b" => new(id, 0x071A23, 0x0C252E, 0x102A34, 0x305364, 0xF1FBFA, 0xA5C0C9, 0x9AB7C4, 0x6AF2CB, 0xC6F480, 0xFFA989, 4f, false),
            "ov-c" => new(id, 0xFCF7E9, 0xF8F0DF, 0xEEE6D5, 0xCFC3AD, 0x222026, 0x5F5753, 0x675D53, 0x9A2034, 0x116650, 0xAC3925, 4f, true),
            "claude-claret" => new(id, 0x0B0D16, 0x131624, 0x1A1E30, 0x262C44, 0xF2F4FA, 0xB9BFD6, 0xB9BFD6, 0xF5B52E, 0x8EDFD9, 0xFFA5A2, 0f, false),
            "claude-glass" => new(id, 0x0C1226, 0x18213F, 0x1F2A4D, 0x34416B, 0xF5F7FF, 0xC3CBE6, 0xC3CBE6, 0x59B8FF, 0x8EDFD9, 0xFFA5A2, 8f, false),
            "claude-pitch" => new(id, 0x0A130F, 0x12201A, 0x192A22, 0x2D4437, 0xF0F7F2, 0xB6CCBF, 0xB6CCBF, 0xC3EF5C, 0xADD7FF, 0xFFA5A2, 4f, false),
            "claude-trophy" => new(id, 0x24130B, 0x3A1F10, 0x452614, 0x6E3F20, 0xFFF4E2, 0xDCC6A6, 0xDCC6A6, 0xF2B33D, 0x8EDFD9, 0xFFA5A2, 4f, false),
            "gemini-atelier" => new(id, 0x0C0D14, 0x161926, 0x1F2334, 0x2F3550, 0xF3F4FA, 0xBCC3DF, 0xBCC3DF, 0xA7AEFF, 0x8EDFD9, 0xFFA5A2, 8f, false),
            "gemini-broadcast" => new(id, 0x090C12, 0x131924, 0x1B2332, 0x2C374B, 0xF1F5F9, 0xB6C1D2, 0xB6C1D2, 0x42DBA0, 0xADD7FF, 0xFFA5A2, 4f, false),
            "gemini-dugout" => new(id, 0x0C0F0C, 0x171C17, 0x202720, 0x313B31, 0xF2F6F2, 0xBDC8BD, 0xBDC8BD, 0xA3E635, 0xADD7FF, 0xFFA5A2, 4f, false),
            "gemini-hud" => new(id, 0x070E18, 0x101C2E, 0x17263E, 0x273D60, 0xEEF5FF, 0xB7C8E3, 0xB7C8E3, 0x38BDF8, 0x8EDFD9, 0xFFA5A2, 4f, false),
            "gemini-matchbook" => new(id, 0x121210, 0x1F201C, 0x282924, 0x3D3F37, 0xF5F2EA, 0xC7C9BD, 0xC7C9BD, 0xE0B973, 0x8EDFD9, 0xFFA5A2, 0f, false),
            "gpt-floodlight" => new(id, 0x131414, 0x222323, 0x2D2E2E, 0x535555, 0xF9F9F3, 0xCDCFCA, 0xCDCFCA, 0xFF9A57, 0x8EDFD9, 0xFFA5A2, 0f, false),
            // The seven historic wardrobe sets did not carry Id, so Modern used to fall through to stock.
            "night" => new(id, 0x080E1A, 0x0F1D33, 0x122438, 0x345D78, 0xE4F1FB, 0xB1C5D9, 0x9DB4C8, 0x6FD0FF, 0xA3E8F4, 0xFFA4A1, 3f, false),
            "hall" => new(id, 0x14110F, 0x251F18, 0x32271B, 0x886A37, 0xF3EAD6, 0xE2D5B8, 0xCBBE9C, 0xDEB968, 0xA3D9BD, 0xFFB6A2, 2f, false),
            "terrace" => new(id, 0x17101A, 0x2F1826, 0x361D31, 0x773654, 0xFBEFE8, 0xE7CCD9, 0xD8B6C6, 0xF2B632, 0xFF9BC1, 0xFFA298, 7f, false),
            "chalk" => new(id, 0x14221B, 0x203528, 0x243B2D, 0x5C7566, 0xF3F6EF, 0xDCE9DB, 0xC3CFBF, 0xFFD86B, 0x9BE6D4, 0xFFACA2, 0f, false),
            "led" => new(id, 0x060606, 0x1A1206, 0x211908, 0x5C4012, 0xFFE8B0, 0xFFCF73, 0xEABD74, 0xFFB000, 0x97ECF6, 0xFF9187, 0f, false),
            "paper" => new(id, 0xEFE9DC, 0xE7DFD0, 0xE6DBCA, 0xA89079, 0x16130F, 0x4E463C, 0x5C4B3D, 0xA10D25, 0x164C49, 0x8B2022, 0f, true),
            "day" => new(id, 0xF8FAFC, 0xE2ECF7, 0xECF1F8, 0x9CB1C9, 0x0F172A, 0x334155, 0x465C72, 0xA6122F, 0x155381, 0x94212A, 5f, true),
            "default" => new(id, 0x181D26, 0x253145, 0x263346, 0x465976, 0xF8FBFF, 0xCDD8EA, 0xBFCFE4, 0x7DC6FF, 0x97DDCB, 0xFFA4AF, 5f, false),
            "balance-studio" => new(id, 0xFFFFFF, 0xE7EDF4, 0xF3F6FA, 0x8BA0B4, 0x10253D, 0x314B66, 0x435871, 0x8B2331, 0x245785, 0x9A2938, 5f, true),
            "arena-vision" => new(id, 0x101116, 0x1C1E26, 0x252833, 0x626B7B, 0xFFFFFF, 0xE5E8EE, 0xBDC7D5, 0xFFBF36, 0x83D7FF, 0xFF9688, 3f, false),
            "stat-terminal" => new(id, 0x091622, 0x102030, 0x12293B, 0x3E6477, 0xEDF5FF, 0xCCDAEA, 0xACC0D2, 0x66DFC9, 0x8FC6FF, 0xFFA387, 0f, false),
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
        internal bool Overlay => Id is "ov-a" or "ov-b" or "ov-c";
        internal bool LightSeven => Id is "team-rank" or "sport-press" or "balance-studio" or "day" or "paper" or "ov-c";
        // Dark layouts also supply explicit colours for headers, controls and on-accent text.
        internal bool TintedSeven => Modern && !Family && Id is not ("bcast" or "sprint" or "orbit" or "folio");
        internal static Color SevenMark(string id) => Hex(id switch
        {
            "ov-a" => 0x494337, "ov-b" => 0x305364, "ov-c" => 0xEEE6D5,
            "balance-studio" => 0xD3E3F1,
            "arena-vision" => 0x493932,
            "stat-terminal" => 0x1C3B48,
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

        private bool _overlayStack, _overlayWeb;

        // Work in panel coordinates. The mouse enters a twelve-pixel capture zone at any DPI.
        private static float SnapOverlayAxis(float value, float low, float high, float reach)
        {
            if (high <= low || value <= low + reach) return low;
            if (value >= high - reach) return high;
            float mid = (low + high) * .5f;
            return Mathf.Abs(value - mid) <= reach ? mid : value;
        }

        // Automatic mode maps the app's theme families to a shared overlay geometry.
        private static string OverlayTheme() => InFmCfg.GetStr("ui", "ovlook", "a") switch
        {
            "auto" => SevenTheme(InFmCfg.GetStr("ui", "yg5theme", "yagobi-seven")) switch
            {
                "split-time" or "team-rank" or "arena-vision" or "stat-terminal" or "gemini-hud"
                    or "gemini-atelier" or "gemini-broadcast" or "gemini-dugout" or "claude-pitch" or "claude-glass" => "ov-b",
                "sport-press" or "gemini-matchbook" or "season-pass" => "ov-c",
                _ => "ov-a"
            },
            "b" => "ov-b", "c" => "ov-c", _ => "ov-a"
        };

        private static string SevenTheme(string id) => id switch
        {
            "legacy" => null,
            "default" or "balance-studio" or "arena-vision" or "stat-terminal" or
            "ink-seven" or "claude-claret" or "claude-classic" or "claude-glass" or
            "claude-pitch" or "claude-trophy" or "gemini-atelier" or "gemini-broadcast" or
            "gemini-dugout" or "gemini-hud" or "gemini-matchbook" or "gpt-floodlight" or
            "pixel-town" or "season-pass" or "split-time" or "sport-press" or
            "team-rank" => id,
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
            _sevenLayoutFailed = false;
            if (id == null) _sevenQuickHiddenSession = long.MinValue;
            _sevenMask = _sevenPass = 0;
            if (id == null) _sevenReserved = null;
            else { _sevenReserved ??= new Rect[24]; DirtySeven(); }
            return true;
        }

        // Preserve active incidents, expiry and folds. Repaint existing header buttons without rebinding callbacks.
        private void RefreshDeskFrames()
        {
            if (_sevenId == null) return;
            _mvPp.PaintFrame(this); _mvGoal.PaintFrame(this); _mvScorer.PaintFrame(this);
            _mvBar.PaintFrame(this); _mvInfo.PaintFrame(this); _mvSub.PaintFrame(this);
            _mvLineup.PaintFrame(this); _mvCoin.PaintFrame(this); _mvFlow?.PaintFrame(this);
            _mvOther.PaintFrame(this); _mvPk.PaintFrame(this); _mvHt.PaintFrame(this); _mvFt.PaintFrame(this);
            foreach (var m in _mvPush) m.PaintFrame(this);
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
            if (box != null)
            {
                Round(box, look.Radius);
                if (look.Overlay)
                {
                    box.style.borderTopColor = new StyleColor(look.Accent);
                    box.style.borderTopWidth = new StyleFloat(2f);
                }
            }
            var baseCell = new StyleColor(look.Cell);
            var ink = new StyleColor(look.Text);
            close.style.backgroundColor = baseCell;
            fold.style.backgroundColor = new StyleColor(_sevenMark);
            fold.style.color = close.style.color = ink;
            gear.style.backgroundColor = new StyleColor(look.Accent);
            gear.style.color = new StyleColor(look.OnAccent);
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
            internal void PaintFrame(ReportPanel p)
            {
                if (_gearBtn == null || _minBtn == null || _xBtn == null) return;
                _gearBtn.Clear();
                GearGlyph(_gearBtn, p._sevenLook.Bg, p._sevenLook.Accent);
                p.SevenFrame(_box, _gearBtn, _minBtn, _xBtn);
            }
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
                bool stack = p._overlayStack && !HasCustomPos;
                if (!p.FindSeven(stack ? w - b.width - gap : x, stack ? h * .10f : top,
                    b.width, total, w, h, gap, false, out var group)) return false;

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
                // Keep the stable board, user positions and the caption lane. Use the same
                // collision search for stacked cards, including the web chat exclusion.
                bool stack = p._overlayStack && !HasCustomPos && Id != "push-bc";
                if (p.FindSeven(stack ? width - b.width - gap : x, stack ? height * .10f : y,
                    b.width, b.height, width, height, gap, Id == "push-bc", out var target))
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
            bool chatChanged = _sevenChat != chat;
            if (_sevenMask != mask || chatChanged) { _sevenMask = mask; _sevenChat = chat; DirtySeven(); }
            if (_sevenPass == 0) return;
            if (_sevenReserved == null) { _sevenPass = 0; return; }
            --_sevenPass;
            try
            {
                _sevenCount = 0;
                if (chatChanged && _overlayStack && _ppBuiltFour && !_mvPp.Placing && !_mvPp.HasCustomPos)
                    _mvPp.ApplyPlace();
                float k = PpPanelScale(), w = Screen.width / k, h = Screen.height / k, gap = 6f / k;
                if (chatChanged && quick) PlaceQuick(_quick);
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
