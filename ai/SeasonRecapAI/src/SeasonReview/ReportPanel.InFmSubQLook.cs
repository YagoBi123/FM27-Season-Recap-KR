using System;
using System.Collections.Generic;
using System.Globalization;
using System.IO;
using Il2CppInterop.Runtime;
using UnityEngine;
using UnityEngine.UIElements;

namespace SeasonReview
{
    /// <summary>
    /// infm-subqlook-v3 (GEMINI-56): broadcast tactical board A (660x520 @ 1080p) matching ref/subq3_tpl.html —
    /// slanted crest claret header + chips + minute pill, dark striped 300x396 pitch with pp-ring-num-v1 fitness rings,
    /// surname + coloured rating chips, gold/green starter &amp; bench list rows with full names, queue pills with
    /// non-glyph triangles/arrows, and gold 보내기 button with count badge. All body children use PickingMode.Ignore.
    /// </summary>
    internal sealed partial class ReportPanel
    {
        private const float SubQLookW = 660f, SubQLookH = 520f; // 1080p real px (after InFmTextK 0.8)
        private const int SqMaxPitch = 16, SqMaxRows = 40, SqMaxQueue = 5;

        // Broadcast palette (ref/subq3_tpl.html)
        private static readonly Color SqCardBg = new Color(0.071f, 0.075f, 0.090f, 0.97f);        // rgba(18,19,23,.97)
        private static readonly Color SqCardBorder = new Color(1f, 1f, 1f, 0.07f);
        private static readonly Color SqHdrLeft = new Color(0.427f, 0.102f, 0.149f, 1f);          // #6d1a26
        private static readonly Color SqHdrMid = new Color(0.290f, 0.067f, 0.106f, 1f);           // #4a111b
        private static readonly Color SqHdrRight = new Color(0.165f, 0.055f, 0.078f, 1f);         // #2a0e14
        private static readonly Color SqHdrKicker = new Color(0.906f, 0.769f, 0.788f, 1f);        // #e7c4c9
        private static readonly Color SqHdrChipBg = new Color(0f, 0f, 0f, 0.28f);
        private static readonly Color SqHdrBtnBg = new Color(0f, 0f, 0f, 0.35f);
        private static readonly Color SqHdrBtnFg = new Color(0.867f, 0.867f, 0.867f, 1f);         // #dddddd

        private static readonly Color SqGold = new Color(0.949f, 0.694f, 0.204f, 1f);             // #f2b134
        private static readonly Color SqGoldBright = new Color(0.965f, 0.757f, 0.353f, 1f);       // #f6c15a
        private static readonly Color SqGoldDeep = new Color(0.914f, 0.643f, 0.122f, 1f);         // #e9a41f
        private static readonly Color SqGoldInk = new Color(0.078f, 0.063f, 0.039f, 1f);          // #14100a
        private static readonly Color SqSendInk = new Color(0.102f, 0.071f, 0.024f, 1f);          // #1a1206
        private static readonly Color SqCrestInk = new Color(0.290f, 0.067f, 0.106f, 1f);         // #4a111b

        private static readonly Color SqTextMain = new Color(0.929f, 0.929f, 0.929f, 1f);         // #ededed
        private static readonly Color SqTextBench = new Color(0.812f, 0.824f, 0.847f, 1f);        // #cfd2d8
        private static readonly Color SqRingNumCol = new Color(0.910f, 0.910f, 0.910f, 1f);       // #e8e8e8
        private static readonly Color SqPosCol = new Color(0.490f, 0.514f, 0.557f, 1f);           // #7d838e
        private static readonly Color SqMutedCol = new Color(0.431f, 0.451f, 0.490f, 1f);         // #6e737d
        private static readonly Color SqDimDashCol = new Color(0.333f, 0.353f, 0.384f, 1f);       // #555a62
        private static readonly Color SqRuleCol = new Color(0.165f, 0.176f, 0.204f, 1f);          // #2a2d34

        private static readonly Color SqTurfA = new Color(0.071f, 0.196f, 0.133f, 1f);            // #123222
        private static readonly Color SqTurfB = new Color(0.059f, 0.169f, 0.114f, 1f);            // #0f2b1d
        private static readonly Color SqPitchBorder = new Color(1f, 1f, 1f, 0.08f);
        private static readonly Color SqPitchLine = new Color(1f, 1f, 1f, 0.12f);
        private static readonly Color SqPitchInnerDisc = new Color(0.055f, 0.090f, 0.071f, 1f);   // #0e1712
        private static readonly Color SqListInnerDisc = new Color(0.078f, 0.082f, 0.102f, 1f);    // #14151a

        // Rating chip / text tiers (ref/subq3.html)
        private static readonly Color SqRtTop = new Color(0.122f, 0.616f, 0.333f, 1f);            // #1f9d55 (>= 7.5)
        private static readonly Color SqRtGood = new Color(0.227f, 0.490f, 0.298f, 1f);           // #3a7d4c (>= 7.0)
        private static readonly Color SqRtMid = new Color(0.357f, 0.376f, 0.408f, 1f);            // #5b6068 (>= 6.5)
        private static readonly Color SqRtLow = new Color(0.627f, 0.267f, 0.184f, 1f);            // #a0442f (< 6.5)

        // Selection & queue accents
        private static readonly Color SqSelOutBg = new Color(0.949f, 0.694f, 0.204f, 0.12f);      // rgba(242,177,52,.12)
        private static readonly Color SqSelInBg = new Color(0.247f, 0.749f, 0.416f, 0.12f);       // rgba(63,191,106,.12)
        private static readonly Color SqGreen = new Color(0.247f, 0.749f, 0.416f, 1f);            // #3fbf6a
        private static readonly Color SqGreenInk = new Color(0.031f, 0.094f, 0.055f, 1f);         // #08180e

        private static readonly Color SqFooterBg = new Color(0.063f, 0.067f, 0.082f, 1f);         // #101115
        private static readonly Color SqFooterRule = new Color(0.137f, 0.145f, 0.169f, 1f);       // #23252b
        private static readonly Color SqPillBg = new Color(0.102f, 0.110f, 0.133f, 1f);           // #1a1c22
        private static readonly Color SqQueueOutCol = new Color(1.000f, 0.608f, 0.451f, 1f);      // #ff9b73
        private static readonly Color SqQueueInCol = new Color(0.435f, 0.863f, 0.576f, 1f);       // #6fdc93
        private static readonly Color SqBlockCol = new Color(1.000f, 0.541f, 0.478f, 1f);         // #ff8a7a
        private static readonly Color SqSendIdleBg = new Color(0.169f, 0.180f, 0.208f, 1f);       // #2b2e35
        private static readonly Color SqGhostBg = new Color(0.082f, 0.086f, 0.106f, 0.94f);
        private static readonly Color SqBookYellow = new Color(0.949f, 0.788f, 0.298f, 1f);       // #f2c94c
        private static readonly Color SqSentRed = new Color(0.898f, 0.282f, 0.302f, 1f);          // #e5484d

        private const string SqDefaultHint = "선수 눌러 고르기 · 끌어서 바꾸기 · 다음 멈춤 때 FM에 들어가요";

        private static readonly string[] SqCondPlain = BuildSqCondTable();

        private static string[] BuildSqCondTable()
        {
            var arr = new string[101];
            for (int i = 0; i <= 100; i++)
                arr[i] = i.ToString(CultureInfo.InvariantCulture);
            return arr;
        }

        private static float SqU(float px1080) => px1080 / InFmTextK();
        private static float SqFs(float px1080, bool is720, float minFs) =>
            is720 ? Mathf.Max(px1080 / InFmTextK(), minFs) : (px1080 / InFmTextK());

        private static string SqResolveFull(string raw)
        {
            if (string.IsNullOrWhiteSpace(raw)) return "";
            return (LiveHub.FullName(raw) ?? raw).Trim();
        }

        private static bool SqIsHangulWord(string s)
        {
            for (int i = 0; i < s.Length; i++)
                if (s[i] >= 0xAC00 && s[i] <= 0xD7A3) return true;
            return false;
        }

        /// <summary>Full list display name ('B. Hutchinson', 'C. Oduor', '김민수'), never truncated like 'F...'.</summary>
        private static string SqFormatListName(string raw)
        {
            string n = SqResolveFull(raw);
            if (n.Length == 0) return "";
            if (SqIsHangulWord(n)) return n.Length <= 6 ? n.Replace(" ", "") : n;
            int sp = n.IndexOf(' ');
            if (sp <= 0 || sp >= n.Length - 1) return n.TrimEnd('.', '…');
            string rest = n.Substring(sp + 1).Trim();
            if (rest.EndsWith("...", StringComparison.Ordinal) || rest.EndsWith("…", StringComparison.Ordinal))
            {
                string clean = rest.TrimEnd('.', '…').Trim();
                return clean.Length > 0 ? (n.Substring(0, sp) + " " + clean + ".") : n.Substring(0, sp);
            }
            if (n[0] != '.' && sp == 2 && n[1] == '.') return n[0] + ". " + rest;
            return n.Substring(0, 1) + ". " + rest;
        }

        /// <summary>Surname for compact pitch nodes &amp; queue pills ('Hutchinson', 'Kavanagh', '김민수'), never 'F...'.</summary>
        private static string SqFormatSurname(string raw)
        {
            string n = SqResolveFull(raw);
            if (n.Length == 0) return "";
            if (SqIsHangulWord(n)) return n.Length <= 6 ? n.Replace(" ", "") : n;
            int lastSp = n.LastIndexOf(' ');
            if (lastSp <= 0 || lastSp >= n.Length - 1) return n.TrimEnd('.', '…');
            string sur = n.Substring(lastSp + 1).Trim();
            if (sur.EndsWith("...", StringComparison.Ordinal) || sur.EndsWith("…", StringComparison.Ordinal) ||
                (sur.Length <= 2 && sur.EndsWith(".", StringComparison.Ordinal)))
            {
                int firstSp = n.IndexOf(' ');
                return firstSp > 0 ? n.Substring(0, firstSp) : n.TrimEnd('.', '…');
            }
            return sur;
        }

        private sealed class SubQLookState
        {
            internal VisualElement Card, Header, Body, PitchBox, ListBox, StarterHdr, FooterRow, QueueWrap, HintRow, SendBtn, SendBadge, GhostPill, DropBanner;
            internal VisualElement HdrCrestBox, HdrCrestImg, HdrLine, HdrChip1, HdrChip2;
            internal Label HdrCrestIni, HdrKickerLbl, HdrTitleLbl, HdrChip1Pre, HdrChip1Val, HdrChip2Pre, HdrChip2Val, HdrMinPill;
            internal Label StarterRightLbl, BlockLbl, HintLbl, SendLbl, SendCntLbl, GhostPosLbl, GhostNameLbl, DropOutLbl, DropInLbl;
            internal VisualElement[] HeaderInjected;
            internal EventCallback<GeometryChangedEvent> BodyGeoCb;
            internal Texture2D HdrGradTex, CrestPlateTex, SendGradTex;
            internal PpClubBandPalette AppliedBandPal;

            internal bool Thin, Is720;
            internal float Tk, MinFs, PitchRingD, ListRingD, BaseRowH, AppliedRowH;
            internal int Version = -1, PitchCount, RowCount, QueueCount, AppliedCrestSlot = -2;

            internal bool DragActive, SendCan;
            internal byte SendVisualState;
            internal string LastDragName, LastDropOn, LastDragShort, LastDragPos;
            internal string HdrTagCache, HdrMinCache, HdrCrestIniCache, CrestMatchKey;
            internal string BlockCache, HintCache, SendCntCache, GhostPosCache, GhostNameCache, DropOutCache, DropInCache;

            // Pitch nodes (up to SqMaxPitch)
            internal readonly VisualElement[] PitchAnchors = new VisualElement[SqMaxPitch];
            internal readonly VisualElement[] PitchBoxes = new VisualElement[SqMaxPitch];
            internal readonly VisualElement[] PitchHalos = new VisualElement[SqMaxPitch];
            internal readonly VisualElement[] PitchCircles = new VisualElement[SqMaxPitch];
            internal readonly VisualElement[] PitchGreenSlots = new VisualElement[SqMaxPitch];
            internal readonly VisualElement[] PitchDropSlots = new VisualElement[SqMaxPitch];
            internal readonly VisualElement[] PitchCards = new VisualElement[SqMaxPitch];
            internal readonly VisualElement[] PitchInj = new VisualElement[SqMaxPitch];
            internal readonly VisualElement[] PitchRateChips = new VisualElement[SqMaxPitch];
            internal readonly Label[] PitchGreenLbls = new Label[SqMaxPitch];
            internal readonly Label[] PitchDropLbls = new Label[SqMaxPitch];
            internal readonly Label[] PitchCondLbls = new Label[SqMaxPitch];
            internal readonly Label[] PitchNameLbls = new Label[SqMaxPitch];
            internal readonly Label[] PitchRateLbls = new Label[SqMaxPitch];
            internal readonly string[] PitchNames = new string[SqMaxPitch];
            internal readonly string[] PitchSurnames = new string[SqMaxPitch];
            internal readonly string[] PitchPairWith = new string[SqMaxPitch];
            internal readonly string[] PitchCondCache = new string[SqMaxPitch];
            internal readonly string[] PitchNameCache = new string[SqMaxPitch];
            internal readonly string[] PitchRateCache = new string[SqMaxPitch];
            internal readonly string[] PitchGreenCache = new string[SqMaxPitch];
            internal readonly string[] PitchDropCache = new string[SqMaxPitch];
            internal readonly int[] PitchRowIndex = new int[SqMaxPitch];
            internal readonly float[] PitchX = new float[SqMaxPitch], PitchY = new float[SqMaxPitch];
            internal readonly bool[] PitchPicked = new bool[SqMaxPitch];
            internal readonly bool[] PitchLockedDim = new bool[SqMaxPitch];
            internal readonly byte[] PitchRingKeys = new byte[SqMaxPitch];
            internal readonly byte[] PitchRateTiers = new byte[SqMaxPitch];
            internal readonly byte[] PitchMode = new byte[SqMaxPitch];

            // List rows (up to SqMaxRows)
            internal readonly VisualElement[] RowBenchHdrs = new VisualElement[SqMaxRows];
            internal readonly Label[] RowBenchCntLbls = new Label[SqMaxRows];
            internal readonly string[] RowBenchCntCache = new string[SqMaxRows];
            internal readonly VisualElement[] ListRows = new VisualElement[SqMaxRows];
            internal readonly VisualElement[] RowLeftBars = new VisualElement[SqMaxRows];
            internal readonly VisualElement[] RowDnTris = new VisualElement[SqMaxRows];
            internal readonly VisualElement[] RowWaitChips = new VisualElement[SqMaxRows];
            internal readonly VisualElement[] RowInjChips = new VisualElement[SqMaxRows];
            internal readonly VisualElement[] RowCards = new VisualElement[SqMaxRows];
            internal readonly VisualElement[] RowRings = new VisualElement[SqMaxRows];
            internal readonly Label[] RowPosLbls = new Label[SqMaxRows];
            internal readonly Label[] RowNameLbls = new Label[SqMaxRows];
            internal readonly Label[] RowCondLbls = new Label[SqMaxRows];
            internal readonly Label[] RowRateLbls = new Label[SqMaxRows];
            internal readonly string[] RowNames = new string[SqMaxRows];
            internal readonly string[] RowShorts = new string[SqMaxRows];
            internal readonly string[] RowSurnames = new string[SqMaxRows];
            internal readonly string[] RowPosRaw = new string[SqMaxRows];
            internal readonly string[] RowPosCache = new string[SqMaxRows];
            internal readonly string[] RowNameCache = new string[SqMaxRows];
            internal readonly string[] RowCondCache = new string[SqMaxRows];
            internal readonly string[] RowRateCache = new string[SqMaxRows];
            internal readonly int[] RowCondRaw = new int[SqMaxRows];
            internal readonly bool[] RowStarter = new bool[SqMaxRows];
            internal readonly bool[] RowPicked = new bool[SqMaxRows];
            internal readonly bool[] RowHasPair = new bool[SqMaxRows];
            internal readonly bool[] RowQueuedIn = new bool[SqMaxRows];
            internal readonly bool[] RowLockedDim = new bool[SqMaxRows];
            internal readonly byte[] RowRingKeys = new byte[SqMaxRows];
            internal readonly byte[] RowVisualMode = new byte[SqMaxRows];

            // Queue pills (up to SqMaxQueue)
            internal readonly VisualElement[] QueuePills = new VisualElement[SqMaxQueue];
            internal readonly VisualElement[] QueueRemoveBoxes = new VisualElement[SqMaxQueue];
            internal readonly Label[] QueueOutLbls = new Label[SqMaxQueue];
            internal readonly Label[] QueueOutMetaLbls = new Label[SqMaxQueue];
            internal readonly Label[] QueueInLbls = new Label[SqMaxQueue];
            internal readonly Label[] QueueInMetaLbls = new Label[SqMaxQueue];
            internal readonly string[] QueueOutCache = new string[SqMaxQueue];
            internal readonly string[] QueueOutMetaCache = new string[SqMaxQueue];
            internal readonly string[] QueueInCache = new string[SqMaxQueue];
            internal readonly string[] QueueInMetaCache = new string[SqMaxQueue];
        }

        private SubQLookState _sqLook;

        private void SubQLookDispose()
        {
            var s = _sqLook;
            _sqLook = null;
            if (s == null) return;
            if (s.Body != null && s.BodyGeoCb != null)
                try { s.Body.UnregisterCallback(s.BodyGeoCb, TrickleDown.NoTrickleDown); } catch (Exception) { }
            if (s.HeaderInjected != null)
            {
                for (int i = 0; i < s.HeaderInjected.Length; i++)
                    try { s.HeaderInjected[i]?.RemoveFromHierarchy(); } catch (Exception) { }
            }
            if (s.HdrGradTex != null) try { UnityEngine.Object.Destroy(s.HdrGradTex); } catch (Exception) { }
            if (s.CrestPlateTex != null) try { UnityEngine.Object.Destroy(s.CrestPlateTex); } catch (Exception) { }
            if (s.SendGradTex != null) try { UnityEngine.Object.Destroy(s.SendGradTex); } catch (Exception) { }
        }

        private void SubQLookBuild(VisualElement body, InFmLook look, bool thin)
        {
            SubQLookDispose();
            if (body == null) return;
            body.Clear();

            BakePpUiTextures();

            float tk = InFmTextK();
            float minFs = 12f / PpPanelScale();
            bool is720 = PpPanelScale() < 0.74f;

            float hdH = is720 ? Mathf.Max(SqU(44f), minFs * 2.75f) : SqU(44f);
            float pitchRingD = is720 ? Mathf.Max(SqU(26f), minFs * 2.15f) : SqU(26f);
            float listRingD = is720 ? Mathf.Max(SqU(22f), minFs * 1.95f) : SqU(22f);
            float baseRowH = is720 ? Mathf.Max(SqU(24f), listRingD + 2.5f) : SqU(24f);

            var card = body.parent;
            var header = card != null && card.childCount > 0 && !ReferenceEquals(card.ElementAt(0), body)
                ? card.ElementAt(0) : null;

            var s = _sqLook = new SubQLookState
            {
                Card = card,
                Header = header,
                Body = body,
                Thin = thin,
                Is720 = is720,
                Tk = tk,
                MinFs = minFs,
                PitchRingD = pitchRingD,
                ListRingD = listRingD,
                BaseRowH = baseRowH,
                AppliedRowH = baseRowH,
                SendGradTex = BakeSqSendGradTex()
            };

            for (int i = 0; i < SqMaxPitch; i++) { s.PitchRingKeys[i] = 255; s.PitchRateTiers[i] = 255; }
            for (int r = 0; r < SqMaxRows; r++) s.RowRingKeys[r] = 255;

            // ── 0. Restyle Card & Header (.W.A + .hd) without touching ReportPanel.InFmSubQ.cs ──
            if (card != null)
            {
                card.style.backgroundColor = new StyleColor(SqCardBg);
                SqBorder(card, 1f, SqCardBorder);
                Round(card, SqU(7f));
                card.style.minHeight = new StyleLength(hdH);
                if (is720) card.style.width = new StyleLength(Mathf.Max(SubQLookW / tk, 852f));
                Try(() => card.style.overflow = new StyleEnum<Overflow>(Overflow.Hidden));

                s.BodyGeoCb = DelegateSupport.ConvertDelegate<EventCallback<GeometryChangedEvent>>(
                    new Action<GeometryChangedEvent>(_ =>
                    {
                        var st = _sqLook;
                        if (st?.Card == null || st.Body == null) return;
                        if (st.Body.style.display != DisplayStyle.None && st.Card.style.height.keyword != StyleKeyword.Auto)
                            st.Card.style.height = new StyleLength(StyleKeyword.Auto);
                    }));
                body.RegisterCallback(s.BodyGeoCb, TrickleDown.NoTrickleDown);
                if (body.style.display != DisplayStyle.None)
                    card.style.height = new StyleLength(StyleKeyword.Auto);
            }

            if (header != null)
            {
                BuildSqBroadcastHeader(s, header, hdH, is720, minFs);
            }

            // ── 1. Body Container (flex-column: main split + footer + hint + drag ghost) ──
            body.pickingMode = PickingMode.Ignore;
            body.style.position = new StyleEnum<Position>(Position.Relative);
            body.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            body.style.flexGrow = new StyleFloat(1f);
            body.style.flexShrink = new StyleFloat(0f);
            Try(() => body.style.overflow = new StyleEnum<Overflow>(Overflow.Visible));

            var mainRow = SqRow();
            mainRow.style.alignItems = new StyleEnum<Align>(Align.FlexStart);
            mainRow.style.flexShrink = new StyleFloat(0f);

            // ── 2. Left Pitch (.pitch: 300x396 @ 1080p, margin 10 0 10 10, radius 6) ──
            float pitchW = is720 ? Mathf.Max(SqU(300f), 378f) : SqU(300f);
            float pitchH = is720 ? Mathf.Max(SqU(396f), baseRowH * 15.2f) : SqU(396f);

            var pitch = s.PitchBox = new VisualElement { pickingMode = PickingMode.Ignore };
            pitch.style.position = new StyleEnum<Position>(Position.Relative);
            pitch.style.width = new StyleLength(pitchW);
            pitch.style.height = new StyleLength(pitchH);
            pitch.style.marginLeft = new StyleLength(SqU(10f));
            pitch.style.marginTop = new StyleLength(SqU(10f));
            pitch.style.marginBottom = new StyleLength(SqU(10f));
            pitch.style.marginRight = new StyleLength(0f);
            pitch.style.flexShrink = new StyleFloat(0f);
            pitch.style.backgroundColor = new StyleColor(SqTurfA);
            SqBorder(pitch, 1f, SqPitchBorder);
            Round(pitch, SqU(6f));
            Try(() => pitch.style.overflow = new StyleEnum<Overflow>(Overflow.Hidden));

            // Repeating 33 px dark turf stripes (12 * 33 = 396 px)
            var stripesLayer = SqAbsFill();
            stripesLayer.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            for (int i = 0; i < 12; i++)
            {
                var band = new VisualElement { pickingMode = PickingMode.Ignore };
                band.style.flexGrow = new StyleFloat(1f);
                band.style.backgroundColor = new StyleColor((i & 1) == 0 ? SqTurfA : SqTurfB);
                stripesLayer.Add(band);
            }
            pitch.Add(stripesLayer);

            // Faint inner pitch lines (.pitch .ln: inset 10px, halfway line, 54x54 center circle)
            var ln = new VisualElement { pickingMode = PickingMode.Ignore };
            ln.style.position = new StyleEnum<Position>(Position.Absolute);
            ln.style.left = ln.style.right = ln.style.top = ln.style.bottom = new StyleLength(SqU(10f));
            SqBorder(ln, 1f, SqPitchLine);
            Round(ln, SqU(3f));

            var halfLine = new VisualElement { pickingMode = PickingMode.Ignore };
            halfLine.style.position = new StyleEnum<Position>(Position.Absolute);
            halfLine.style.left = halfLine.style.right = new StyleLength(0f);
            halfLine.style.top = new StyleLength(Length.Percent(50f));
            halfLine.style.height = new StyleLength(1f);
            halfLine.style.backgroundColor = new StyleColor(SqPitchLine);
            ln.Add(halfLine);

            float ccSz = SqU(54f);
            var centerCircle = new VisualElement { pickingMode = PickingMode.Ignore };
            centerCircle.style.position = new StyleEnum<Position>(Position.Absolute);
            centerCircle.style.left = new StyleLength(Length.Percent(50f));
            centerCircle.style.top = new StyleLength(Length.Percent(50f));
            centerCircle.style.width = centerCircle.style.height = new StyleLength(ccSz);
            centerCircle.style.marginLeft = centerCircle.style.marginTop = new StyleLength(-ccSz * 0.5f);
            SqBorder(centerCircle, 1f, SqPitchLine);
            Round(centerCircle, ccSz * 0.5f);
            ln.Add(centerCircle);
            pitch.Add(ln);

            // Pitch player nodes (.pl: 26x26 fitness ring with number inside + surname + rating chip)
            var nodesLayer = SqAbsFill();
            float nodeBoxW = SqU(116f);
            float haloPad = SqU(2f);
            float haloD = pitchRingD + haloPad * 2f;
            float innerInset = SqU(2.6f);
            float pitchCondFs = SqFs(9.5f, is720, minFs);
            float pitchNameFs = SqFs(10.5f, is720, minFs);
            float pitchRateFs = SqFs(9.0f, is720, minFs);
            float floatTagTop = -(Mathf.Ceil(pitchRateFs * 1.35f) + SqU(3f));

            for (int i = 0; i < SqMaxPitch; i++)
            {
                var anchor = s.PitchAnchors[i] = new VisualElement { pickingMode = PickingMode.Ignore };
                anchor.style.position = new StyleEnum<Position>(Position.Absolute);
                anchor.style.width = anchor.style.height = new StyleLength(0f);
                anchor.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                Try(() => anchor.style.overflow = new StyleEnum<Overflow>(Overflow.Visible));

                var box = s.PitchBoxes[i] = SqCol();
                box.style.position = new StyleEnum<Position>(Position.Absolute);
                box.style.width = new StyleLength(nodeBoxW);
                box.style.left = new StyleLength(-nodeBoxW * 0.5f);
                box.style.top = new StyleLength(-haloD * 0.54f);
                box.style.alignItems = new StyleEnum<Align>(Align.Center);
                Try(() => box.style.overflow = new StyleEnum<Overflow>(Overflow.Visible));

                // Floating incoming partner / drop preview pills above node when queued or hovered
                var gSlot = s.PitchGreenSlots[i] = SqRow();
                gSlot.style.position = new StyleEnum<Position>(Position.Absolute);
                gSlot.style.left = gSlot.style.right = new StyleLength(0f);
                gSlot.style.top = new StyleLength(floatTagTop);
                Try(() => gSlot.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
                gSlot.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                var gPill = SqRow();
                gPill.style.backgroundColor = new StyleColor(SqGreen);
                Round(gPill, SqU(7f));
                Pad(gPill, SqU(5f), SqU(1f));
                var gTri = MakePpTriV(up: true, SqGreenInk, tk);
                gTri.style.marginLeft = new StyleLength(0f);
                gTri.style.marginRight = new StyleLength(SqU(3f));
                gPill.Add(gTri);
                var gLbl = s.PitchGreenLbls[i] = SqLabel("", pitchRateFs, SqGreenInk, bold: true);
                gPill.Add(gLbl);
                gSlot.Add(gPill);
                box.Add(gSlot);

                var dSlot = s.PitchDropSlots[i] = SqRow();
                dSlot.style.position = new StyleEnum<Position>(Position.Absolute);
                dSlot.style.left = dSlot.style.right = new StyleLength(0f);
                dSlot.style.top = new StyleLength(floatTagTop - SqU(2f));
                Try(() => dSlot.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
                dSlot.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                var dPill = SqRow();
                dPill.style.backgroundColor = new StyleColor(SqGold);
                Round(dPill, SqU(8f));
                Pad(dPill, SqU(6f), SqU(1.5f));
                var dTri = MakePpTriV(up: true, SqGoldInk, tk);
                dTri.style.marginLeft = new StyleLength(0f);
                dTri.style.marginRight = new StyleLength(SqU(3f));
                dPill.Add(dTri);
                var dLbl = s.PitchDropLbls[i] = SqLabel("", pitchNameFs, SqGoldInk, bold: true);
                dPill.Add(dLbl);
                dSlot.Add(dPill);
                box.Add(dSlot);

                // Outer gold selection halo (.pl.out .ring { box-shadow: 0 0 0 2px #f2b134 })
                var halo = s.PitchHalos[i] = new VisualElement { pickingMode = PickingMode.Ignore };
                halo.style.position = new StyleEnum<Position>(Position.Relative);
                halo.style.width = halo.style.height = new StyleLength(haloD);
                halo.style.alignItems = new StyleEnum<Align>(Align.Center);
                Try(() => halo.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
                Try(() => halo.style.overflow = new StyleEnum<Overflow>(Overflow.Visible));
                Round(halo, haloD * 0.5f);
                SqBorder(halo, haloPad, Color.clear);

                var ring = s.PitchCircles[i] = MakePpRingElement(pitchRingD);
                ring.style.position = new StyleEnum<Position>(Position.Relative);
                ring.style.alignItems = new StyleEnum<Align>(Align.Center);
                Try(() => ring.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
                Try(() => ring.style.overflow = new StyleEnum<Overflow>(Overflow.Visible));

                float innerD = Mathf.Max(4f, pitchRingD - innerInset * 2f);
                var innerDisc = new VisualElement { pickingMode = PickingMode.Ignore };
                innerDisc.style.position = new StyleEnum<Position>(Position.Absolute);
                innerDisc.style.left = innerDisc.style.top = new StyleLength(innerInset);
                innerDisc.style.width = innerDisc.style.height = new StyleLength(innerD);
                innerDisc.style.backgroundColor = new StyleColor(SqPitchInnerDisc);
                Round(innerDisc, innerD * 0.5f);
                ring.Add(innerDisc);

                var cLbl = s.PitchCondLbls[i] = SqLabel("", pitchCondFs, SqRingNumCol, bold: true);
                cLbl.style.position = new StyleEnum<Position>(Position.Absolute);
                cLbl.style.left = cLbl.style.right = cLbl.style.top = cLbl.style.bottom = new StyleLength(0f);
                Try(() => cLbl.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
                Try(() => cLbl.style.overflow = new StyleEnum<Overflow>(Overflow.Visible));
                Try(() => cLbl.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Clip));
                ring.Add(cLbl);

                var pCard = s.PitchCards[i] = new VisualElement { pickingMode = PickingMode.Ignore };
                pCard.style.position = new StyleEnum<Position>(Position.Absolute);
                pCard.style.left = new StyleLength(-SqU(3.5f));
                pCard.style.top = new StyleLength(-SqU(1.5f));
                pCard.style.width = new StyleLength(SqU(6f));
                pCard.style.height = new StyleLength(SqU(9f));
                Round(pCard, SqU(1f));
                pCard.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                ring.Add(pCard);

                var pInj = s.PitchInj[i] = MakePpPlusChip(SqU(11f));
                pInj.style.position = new StyleEnum<Position>(Position.Absolute);
                pInj.style.right = new StyleLength(-SqU(4f));
                pInj.style.top = new StyleLength(-SqU(2f));
                pInj.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                ring.Add(pInj);

                halo.Add(ring);
                box.Add(halo);

                // Surname (.pn)
                var nmLbl = s.PitchNameLbls[i] = SqLabel("", pitchNameFs, SqTextMain, bold: true);
                nmLbl.style.marginTop = new StyleLength(SqU(0.5f));
                Try(() => nmLbl.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
                Try(() => nmLbl.style.overflow = new StyleEnum<Overflow>(Overflow.Visible));
                Try(() => nmLbl.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Clip));
                box.Add(nmLbl);

                // Rating colour chip (.pr)
                var rChip = s.PitchRateChips[i] = SqRow();
                rChip.style.marginTop = new StyleLength(SqU(1f));
                rChip.style.backgroundColor = new StyleColor(SqRtMid);
                Round(rChip, SqU(3f));
                Pad(rChip, SqU(4f), SqU(0.5f));
                Try(() => rChip.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
                var rLbl = s.PitchRateLbls[i] = SqLabel("", pitchRateFs, Color.white, bold: true);
                Try(() => rLbl.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
                rChip.Add(rLbl);
                box.Add(rChip);

                anchor.Add(box);
                nodesLayer.Add(anchor);
            }
            pitch.Add(nodesLayer);

            // Drop target hover banner at bottom-left of pitch
            var dropBanner = s.DropBanner = SqRow();
            dropBanner.style.position = new StyleEnum<Position>(Position.Absolute);
            dropBanner.style.left = new StyleLength(SqU(6f));
            dropBanner.style.bottom = new StyleLength(SqU(6f));
            dropBanner.style.backgroundColor = new StyleColor(SqGold);
            Round(dropBanner, SqU(4f));
            Pad(dropBanner, SqU(7f), SqU(2f));
            dropBanner.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            s.DropOutLbl = SqLabel("", pitchRateFs, SqGoldInk, bold: true);
            s.DropInLbl = SqLabel("", pitchRateFs, SqGoldInk, bold: true);
            dropBanner.Add(s.DropOutLbl);
            dropBanner.Add(MakePpRightArrowIcon(SqGoldInk, tk));
            dropBanner.Add(s.DropInLbl);
            pitch.Add(dropBanner);

            mainRow.Add(pitch);

            // ── 3. Right Player List (.list: flex 1, padding 6px 10px 6px 12px) ──
            float ghFs = SqFs(9.5f, is720, minFs);
            float posFs = SqFs(9.5f, is720, minFs);
            float rowFs = SqFs(12.5f, is720, minFs);
            float listCondFs = SqFs(9.0f, is720, minFs);
            float wtFs = SqFs(9.5f, is720, minFs);

            float posW = is720 ? Mathf.Max(SqU(26f), minFs * 2.1f) : SqU(26f);
            float rateW = is720 ? Mathf.Max(SqU(28f), minFs * 2.15f) : SqU(28f);
            float colGap = SqU(8f);
            float listInnerInset = SqU(2.5f);
            float listInnerD = Mathf.Max(4f, listRingD - listInnerInset * 2f);

            var list = s.ListBox = SqCol();
            list.style.flexGrow = new StyleFloat(1f);
            list.style.flexShrink = new StyleFloat(1f);
            list.style.minWidth = new StyleLength(0f);
            list.style.paddingTop = list.style.paddingBottom = new StyleLength(SqU(6f));
            list.style.paddingLeft = new StyleLength(SqU(12f));
            list.style.paddingRight = new StyleLength(SqU(10f));
            Try(() => list.style.overflow = new StyleEnum<Overflow>(Overflow.Hidden));

            // Group header: '선발' | '체력 · 평점'
            s.StarterHdr = BuildSqGroupHeader("선발", "체력 · 평점", ghFs, out s.StarterRightLbl);
            list.Add(s.StarterHdr);

            for (int r = 0; r < SqMaxRows; r++)
            {
                var bHdr = s.RowBenchHdrs[r] = BuildSqGroupHeader("후보", "", ghFs, out s.RowBenchCntLbls[r]);
                bHdr.style.marginTop = new StyleLength(SqU(2f));
                bHdr.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                list.Add(bHdr);

                var row = s.ListRows[r] = SqRow();
                row.style.position = new StyleEnum<Position>(Position.Relative);
                row.style.height = new StyleLength(baseRowH);
                row.style.minHeight = new StyleLength(0f);
                row.style.flexShrink = new StyleFloat(0f);
                row.style.paddingLeft = row.style.paddingRight = new StyleLength(SqU(4f));
                Round(row, SqU(3f));
                row.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

                // Inset 3 px left accent bar (.sel gold #f2b134 / .sel2 green #3fbf6a)
                var lBar = s.RowLeftBars[r] = new VisualElement { pickingMode = PickingMode.Ignore };
                lBar.style.position = new StyleEnum<Position>(Position.Absolute);
                lBar.style.left = lBar.style.top = lBar.style.bottom = new StyleLength(0f);
                lBar.style.width = new StyleLength(SqU(3f));
                lBar.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                row.Add(lBar);

                var rPos = s.RowPosLbls[r] = SqLabel("", posFs, SqPosCol, bold: true);
                rPos.style.width = new StyleLength(posW);
                rPos.style.marginRight = new StyleLength(colGap);
                rPos.style.flexShrink = new StyleFloat(0f);

                var nameCell = SqRow();
                nameCell.style.flexGrow = new StyleFloat(1f);
                nameCell.style.flexShrink = new StyleFloat(1f);
                nameCell.style.minWidth = new StyleLength(0f);
                Try(() => nameCell.style.overflow = new StyleEnum<Overflow>(Overflow.Visible));

                var rName = s.RowNameLbls[r] = SqLabel("", rowFs, SqTextMain, bold: true);
                rName.style.flexShrink = new StyleFloat(1f);
                Try(() => rName.style.overflow = new StyleEnum<Overflow>(Overflow.Visible));

                // Gold downward triangle (.dn) on chosen/queued out starter
                var dnTri = s.RowDnTris[r] = MakePpTriV(up: false, SqGold, tk);
                dnTri.style.marginLeft = new StyleLength(SqU(5f));
                dnTri.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

                // Green '대기' pill (.wt) on chosen/queued incoming bench player
                var wtChip = s.RowWaitChips[r] = SqRow();
                wtChip.style.marginLeft = new StyleLength(SqU(5f));
                wtChip.style.backgroundColor = new StyleColor(SqGreen);
                Round(wtChip, SqU(3f));
                Pad(wtChip, SqU(5f), SqU(0.5f));
                wtChip.style.flexShrink = new StyleFloat(0f);
                wtChip.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                wtChip.Add(SqLabel("대기", wtFs, SqGreenInk, bold: true));

                var rInj = s.RowInjChips[r] = MakePpPlusChip(SqU(12f));
                rInj.style.marginLeft = new StyleLength(SqU(5f));
                rInj.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

                var rCard = s.RowCards[r] = new VisualElement { pickingMode = PickingMode.Ignore };
                rCard.style.width = new StyleLength(SqU(6.5f));
                rCard.style.height = new StyleLength(SqU(9.5f));
                rCard.style.marginLeft = new StyleLength(SqU(5f));
                rCard.style.flexShrink = new StyleFloat(0f);
                Round(rCard, SqU(1f));
                rCard.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

                nameCell.Add(rName);
                nameCell.Add(dnTri);
                nameCell.Add(wtChip);
                nameCell.Add(rInj);
                nameCell.Add(rCard);

                // 22x22 fitness ring reusing ApplyPpFitnessRing + inner disc + centered number
                var rRing = s.RowRings[r] = MakePpRingElement(listRingD);
                rRing.style.position = new StyleEnum<Position>(Position.Relative);
                rRing.style.marginLeft = new StyleLength(colGap);
                rRing.style.alignItems = new StyleEnum<Align>(Align.Center);
                Try(() => rRing.style.justifyContent = new StyleEnum<Justify>(Justify.Center));

                var rInner = new VisualElement { pickingMode = PickingMode.Ignore };
                rInner.style.position = new StyleEnum<Position>(Position.Absolute);
                rInner.style.left = rInner.style.top = new StyleLength(listInnerInset);
                rInner.style.width = rInner.style.height = new StyleLength(listInnerD);
                rInner.style.backgroundColor = new StyleColor(SqListInnerDisc);
                Round(rInner, listInnerD * 0.5f);
                rRing.Add(rInner);

                var rCond = s.RowCondLbls[r] = SqLabel("", listCondFs, SqRingNumCol, bold: true);
                rCond.style.position = new StyleEnum<Position>(Position.Absolute);
                rCond.style.left = rCond.style.right = rCond.style.top = rCond.style.bottom = new StyleLength(0f);
                Try(() => rCond.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
                Try(() => rCond.style.overflow = new StyleEnum<Overflow>(Overflow.Visible));
                Try(() => rCond.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Clip));
                rRing.Add(rCond);

                var rRate = s.RowRateLbls[r] = SqLabel("–", rowFs, SqDimDashCol, bold: true);
                rRate.style.width = new StyleLength(rateW);
                rRate.style.marginLeft = new StyleLength(colGap);
                rRate.style.flexShrink = new StyleFloat(0f);
                Try(() => rRate.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleRight));

                row.Add(rPos);
                row.Add(nameCell);
                row.Add(rRing);
                row.Add(rRate);
                list.Add(row);
            }

            mainRow.Add(list);
            body.Add(mainRow);

            // ── 4. Footer (.ft: queue pills + gold 보내기 button with count badge) ──
            float qFs = SqFs(12f, is720, minFs);
            float qMetaFs = SqFs(10f, is720, minFs);
            float sendFs = SqFs(13f, is720, minFs);
            float sendCntFs = SqFs(11f, is720, minFs);
            float hintFs = SqFs(10.5f, is720, minFs);

            var ft = s.FooterRow = SqRow();
            ft.style.flexShrink = new StyleFloat(0f);
            ft.style.backgroundColor = new StyleColor(SqFooterBg);
            ft.style.borderTopWidth = new StyleFloat(1f);
            ft.style.borderTopColor = new StyleColor(SqFooterRule);
            Pad(ft, SqU(10f), SqU(8f));
            Try(() => ft.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap));

            var qWrap = s.QueueWrap = SqRow();
            qWrap.style.flexGrow = new StyleFloat(1f);
            qWrap.style.flexShrink = new StyleFloat(1f);
            qWrap.style.minWidth = new StyleLength(0f);
            Try(() => qWrap.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap));

            for (int q = 0; q < SqMaxQueue; q++)
            {
                var pill = s.QueuePills[q] = SqRow();
                pill.style.marginRight = new StyleLength(SqU(8f));
                pill.style.marginTop = pill.style.marginBottom = new StyleLength(SqU(1.5f));
                pill.style.backgroundColor = new StyleColor(SqPillBg);
                Round(pill, SqU(14f));
                Pad(pill, SqU(10f), SqU(4f));
                pill.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

                var outTri = MakePpTriV(up: false, SqQueueOutCol, tk);
                outTri.style.marginLeft = new StyleLength(0f);
                outTri.style.marginRight = new StyleLength(SqU(4f));

                var qOut = s.QueueOutLbls[q] = SqLabel("", qFs, SqQueueOutCol, bold: true);
                var qOutMeta = s.QueueOutMetaLbls[q] = SqLabel("", qMetaFs, SqPosCol, bold: true);
                qOutMeta.style.marginLeft = new StyleLength(SqU(4f));

                var midArr = MakePpRightArrowIcon(SqMutedCol, tk);
                midArr.style.marginLeft = midArr.style.marginRight = new StyleLength(SqU(6f));

                var inTri = MakePpTriV(up: true, SqQueueInCol, tk);
                inTri.style.marginLeft = new StyleLength(0f);
                inTri.style.marginRight = new StyleLength(SqU(4f));

                var qIn = s.QueueInLbls[q] = SqLabel("", qFs, SqQueueInCol, bold: true);
                var qInMeta = s.QueueInMetaLbls[q] = SqLabel("", qMetaFs, SqPosCol, bold: true);
                qInMeta.style.marginLeft = new StyleLength(SqU(4f));

                var rmBox = s.QueueRemoveBoxes[q] = SqRow();
                rmBox.style.marginLeft = new StyleLength(SqU(5f));
                rmBox.style.paddingLeft = rmBox.style.paddingRight = new StyleLength(SqU(3f));
                rmBox.Add(SqLabel("×", qFs, SqMutedCol, bold: true));

                pill.Add(outTri);
                pill.Add(qOut);
                pill.Add(qOutMeta);
                pill.Add(midArr);
                pill.Add(inTri);
                pill.Add(qIn);
                pill.Add(qInMeta);
                pill.Add(rmBox);
                qWrap.Add(pill);
            }
            ft.Add(qWrap);

            var sendBtn = s.SendBtn = SqRow();
            sendBtn.style.marginLeft = new StyleLength(SqU(6f));
            sendBtn.style.flexShrink = new StyleFloat(0f);
            Round(sendBtn, SqU(5f));
            Pad(sendBtn, SqU(14f), SqU(6f));
            sendBtn.style.backgroundColor = new StyleColor(SqSendIdleBg);
            s.SendLbl = SqLabel("보내기", sendFs, SqPosCol, bold: true);

            var sendBadge = s.SendBadge = SqRow();
            sendBadge.style.marginLeft = new StyleLength(SqU(5f));
            sendBadge.style.backgroundColor = new StyleColor(SqPillBg);
            Round(sendBadge, SqU(9f));
            Pad(sendBadge, SqU(6f), SqU(0.5f));
            Try(() => sendBadge.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
            s.SendCntLbl = SqLabel("0", sendCntFs, SqPosCol, bold: true);
            sendBadge.Add(s.SendCntLbl);

            sendBtn.Add(s.SendLbl);
            sendBtn.Add(sendBadge);
            ft.Add(sendBtn);
            body.Add(ft);

            // ── 5. Hint Line (.hint: padding 0 12px 8px, background #101115) ──
            var hintRow = s.HintRow = SqRow();
            hintRow.style.flexShrink = new StyleFloat(0f);
            hintRow.style.backgroundColor = new StyleColor(SqFooterBg);
            hintRow.style.paddingLeft = hintRow.style.paddingRight = new StyleLength(SqU(12f));
            hintRow.style.paddingTop = new StyleLength(0f);
            hintRow.style.paddingBottom = new StyleLength(SqU(8f));
            Try(() => hintRow.style.flexWrap = new StyleEnum<Wrap>(Wrap.Wrap));

            s.BlockLbl = SqLabel("", hintFs, SqBlockCol, bold: true);
            s.BlockLbl.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            s.HintLbl = SqLabel(SqDefaultHint, hintFs, SqMutedCol, bold: false);
            s.HintCache = SqDefaultHint;
            AllowSqWrap(s.HintLbl);
            hintRow.Add(s.BlockLbl);
            hintRow.Add(s.HintLbl);
            body.Add(hintRow);

            // ── 6. Floating Ghost Pill while dragging ──
            var ghost = s.GhostPill = SqRow();
            ghost.style.position = new StyleEnum<Position>(Position.Absolute);
            ghost.style.left = ghost.style.top = new StyleLength(0f);
            ghost.style.opacity = new StyleFloat(0.92f);
            ghost.style.backgroundColor = new StyleColor(SqGhostBg);
            SqBorder(ghost, 1.5f, SqGold);
            Round(ghost, SqU(12f));
            Pad(ghost, SqU(9f), SqU(3f));
            ghost.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            s.GhostPosLbl = SqLabel("", posFs, SqGold, bold: true);
            s.GhostPosLbl.style.marginRight = new StyleLength(SqU(5f));
            s.GhostNameLbl = SqLabel("", rowFs, Color.white, bold: true);
            ghost.Add(s.GhostPosLbl);
            ghost.Add(s.GhostNameLbl);
            body.Add(ghost);

            SeedSqHeaderFromLiveMatch(s);
            EnforceSqIgnore(body);
        }

        private void BuildSqBroadcastHeader(SubQLookState s, VisualElement header, float hdH, bool is720, float minFs)
        {
            header.style.position = new StyleEnum<Position>(Position.Relative);
            header.style.height = new StyleLength(hdH);
            header.style.paddingLeft = header.style.paddingTop = header.style.paddingBottom = new StyleLength(0f);
            header.style.paddingRight = new StyleLength(SqU(8f));
            header.style.backgroundColor = new StyleColor(SqHdrLeft);

            VisualElement spacer = null;
            float btSz = is720 ? Mathf.Max(SqU(20f), minFs + 4f) : SqU(20f);
            float btFs = SqFs(12f, is720, minFs);

            for (int i = 0; i < header.childCount; i++)
            {
                var ch = header.ElementAt(i);
                if (ch is Label lbl)
                {
                    lbl.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
                }
                else if (ch is Button btn)
                {
                    btn.style.width = btn.style.height = new StyleLength(btSz);
                    btn.style.marginLeft = new StyleLength(SqU(6f));
                    btn.style.marginRight = btn.style.marginTop = btn.style.marginBottom = new StyleLength(0f);
                    btn.style.paddingLeft = btn.style.paddingRight = btn.style.paddingTop = btn.style.paddingBottom = new StyleLength(0f);
                    btn.style.backgroundColor = new StyleColor(SqHdrBtnBg);
                    SqBorder(btn, 0f, Color.clear);
                    Round(btn, SqU(4f));
                    btn.style.color = new StyleColor(SqHdrBtnFg);
                    btn.style.fontSize = new StyleLength(btFs);
                }
                else if (spacer == null)
                {
                    spacer = ch;
                }
            }

            // Slanted 46x44 crest plate
            float crestW = Mathf.Round(hdH * (46f / 44f));
            var crestBox = s.HdrCrestBox = new VisualElement { pickingMode = PickingMode.Ignore };
            crestBox.style.position = new StyleEnum<Position>(Position.Relative);
            crestBox.style.width = new StyleLength(crestW);
            crestBox.style.height = new StyleLength(hdH);
            crestBox.style.marginRight = new StyleLength(SqU(10f));
            crestBox.style.flexShrink = new StyleFloat(0f);
            crestBox.style.alignItems = new StyleEnum<Align>(Align.Center);
            Try(() => crestBox.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
            if (_ppCrestPlateTex != null) SetPicture(crestBox, _ppCrestPlateTex);
            else crestBox.style.backgroundColor = new StyleColor(SqGold);

            var crestImg = s.HdrCrestImg = new VisualElement { pickingMode = PickingMode.Ignore };
            crestImg.style.position = new StyleEnum<Position>(Position.Absolute);
            crestImg.style.left = crestImg.style.top = crestImg.style.right = crestImg.style.bottom = new StyleLength(0f);
            crestImg.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);

            s.HdrCrestIni = SqLabel("Y", SqFs(15f, is720, minFs), SqCrestInk, bold: true);
            s.HdrCrestIni.style.paddingRight = new StyleLength(SqU(3f));
            Try(() => s.HdrCrestIni.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));
            crestBox.Add(crestImg);
            crestBox.Add(s.HdrCrestIni);

            // Title stack ('SUBSTITUTIONS' / '선수 교체')
            var ttCol = SqCol();
            ttCol.style.flexShrink = new StyleFloat(1f);
            Try(() => ttCol.style.justifyContent = new StyleEnum<Justify>(Justify.Center));
            s.HdrKickerLbl = SqLabel("SUBSTITUTIONS", SqFs(9f, is720, minFs), SqHdrKicker, bold: true);
            Try(() => s.HdrKickerLbl.style.letterSpacing = new StyleLength(new Length(SqU(1.98f), LengthUnit.Pixel)));
            s.HdrTitleLbl = SqLabel("선수 교체", SqFs(16f, is720, minFs), SqTextMain, bold: true);
            ttCol.Add(s.HdrKickerLbl);
            ttCol.Add(s.HdrTitleLbl);

            // Right chips ('교체 3/5', '기회 2/3', gold minute pill '63′')
            float chipFs = SqFs(11f, is720, minFs);
            var chipsRow = SqRow();
            chipsRow.style.flexShrink = new StyleFloat(0f);

            s.HdrChip1 = BuildSqHeaderChip(chipFs, out s.HdrChip1Pre, out s.HdrChip1Val);
            s.HdrChip2 = BuildSqHeaderChip(chipFs, out s.HdrChip2Pre, out s.HdrChip2Val);
            s.HdrChip2.style.marginLeft = new StyleLength(SqU(6f));

            s.HdrMinPill = SqLabel("", SqFs(12f, is720, minFs), SqGoldInk, bold: true);
            s.HdrMinPill.style.marginLeft = new StyleLength(SqU(6f));
            s.HdrMinPill.style.backgroundColor = new StyleColor(SqGold);
            Round(s.HdrMinPill, SqU(3f));
            Pad(s.HdrMinPill, SqU(6f), SqU(2f));
            s.HdrMinPill.style.flexShrink = new StyleFloat(0f);
            s.HdrMinPill.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            Try(() => s.HdrMinPill.style.unityTextAlign = new StyleEnum<TextAnchor>(TextAnchor.MiddleCenter));

            chipsRow.Add(s.HdrChip1);
            chipsRow.Add(s.HdrChip2);
            chipsRow.Add(s.HdrMinPill);

            // Bottom 2 px fading gold line (.hd:after)
            var hdLine = s.HdrLine = new VisualElement { pickingMode = PickingMode.Ignore };
            hdLine.style.position = new StyleEnum<Position>(Position.Absolute);
            hdLine.style.left = hdLine.style.right = hdLine.style.bottom = new StyleLength(0f);
            hdLine.style.height = new StyleLength(SqU(2f));
            if (_ppAmberLineTex != null) SetPicture(hdLine, _ppAmberLineTex);
            else hdLine.style.backgroundColor = new StyleColor(SqGold);

            header.Insert(0, crestBox);
            header.Insert(1, ttCol);
            int spIdx = spacer != null ? header.IndexOf(spacer) : -1;
            if (spIdx >= 0 && spIdx + 1 <= header.childCount)
                header.Insert(spIdx + 1, chipsRow);
            else
                header.Add(chipsRow);
            header.Add(hdLine);

            EnforceSqIgnore(crestBox);
            EnforceSqIgnore(ttCol);
            EnforceSqIgnore(chipsRow);
            EnforceSqIgnore(hdLine);

            s.HeaderInjected = new[] { crestBox, ttCol, chipsRow, hdLine };
        }

        private VisualElement BuildSqHeaderChip(float fs, out Label preLbl, out Label valLbl)
        {
            var chip = SqRow();
            chip.style.backgroundColor = new StyleColor(SqHdrChipBg);
            Round(chip, SqU(10f));
            Pad(chip, SqU(9f), SqU(2f));
            chip.style.flexShrink = new StyleFloat(0f);
            chip.style.display = new StyleEnum<DisplayStyle>(DisplayStyle.None);
            preLbl = SqLabel("", fs, SqHdrKicker, bold: true);
            valLbl = SqLabel("", fs, Color.white, bold: true);
            chip.Add(preLbl);
            chip.Add(valLbl);
            return chip;
        }

        private VisualElement BuildSqGroupHeader(string leftTitle, string rightText, float fs, out Label rightLbl)
        {
            var gh = SqRow();
            gh.style.flexShrink = new StyleFloat(0f);
            gh.style.paddingTop = new StyleLength(SqU(6f));
            gh.style.paddingBottom = new StyleLength(SqU(3f));
            gh.style.paddingLeft = gh.style.paddingRight = new StyleLength(SqU(4f));
            gh.style.marginBottom = new StyleLength(SqU(2f));
            gh.style.borderBottomWidth = new StyleFloat(1f);
            gh.style.borderBottomColor = new StyleColor(SqRuleCol);

            var lLbl = SqLabel(leftTitle, fs, SqGold, bold: true);
            Try(() => lLbl.style.letterSpacing = new StyleLength(new Length(SqU(1.52f), LengthUnit.Pixel)));

            var sp = new VisualElement { pickingMode = PickingMode.Ignore };
            sp.style.flexGrow = new StyleFloat(1f);

            var rl = SqLabel(rightText, fs, SqMutedCol, bold: true); rightLbl = rl;
            Try(() => rl.style.letterSpacing = new StyleLength(new Length(SqU(0.45f), LengthUnit.Pixel)));

            gh.Add(lLbl);
            gh.Add(sp);
            gh.Add(rl);
            return gh;
        }

        private void ApplySqClubBand(SubQLookState s, LiveMatch.Detail det)
        {
            if (s?.Header == null) return;
            var pal = ResolvePpClubBandPalette(det, det?.mineHome ?? true, viewOurs: true);
            if (!pal.Valid || pal == s.AppliedBandPal) return;
            bool plateChanged = !s.AppliedBandPal.Valid || s.AppliedBandPal.CrestPacked != pal.CrestPacked;
            s.AppliedBandPal = pal;

            var gTex = BakePpClubBandGradTex(pal.Left, pal.Mid, pal.Right, "sq-hdr-grad");
            if (gTex != null)
            {
                if (s.HdrGradTex != null) try { UnityEngine.Object.Destroy(s.HdrGradTex); } catch (Exception) { }
                s.HdrGradTex = gTex;
                SetPicture(s.Header, gTex);
            }
            else
            {
                s.Header.style.backgroundColor = new StyleColor(pal.Left);
            }

            if (s.HdrCrestBox != null && (plateChanged || (s.CrestPlateTex == null && !(pal.CrestR == 242 && pal.CrestG == 177 && pal.CrestB == 52))))
            {
                bool isDefaultAmber = pal.CrestR == 242 && pal.CrestG == 177 && pal.CrestB == 52;
                if (isDefaultAmber && _ppCrestPlateTex != null)
                {
                    if (s.CrestPlateTex != null) { try { UnityEngine.Object.Destroy(s.CrestPlateTex); } catch (Exception) { } s.CrestPlateTex = null; }
                    SetPicture(s.HdrCrestBox, _ppCrestPlateTex);
                }
                else
                {
                    var pTex = BakePpSlantedPlateTex(pal.CrestBg, "sq-crest-plate");
                    if (pTex != null)
                    {
                        if (s.CrestPlateTex != null) try { UnityEngine.Object.Destroy(s.CrestPlateTex); } catch (Exception) { }
                        s.CrestPlateTex = pTex;
                        SetPicture(s.HdrCrestBox, pTex);
                    }
                    else
                    {
                        s.HdrCrestBox.style.backgroundColor = new StyleColor(pal.CrestBg);
                    }
                }
                s.AppliedCrestSlot = -2;
            }

            if (s.HdrCrestIni != null) s.HdrCrestIni.style.color = new StyleColor(pal.CrestFg);
            if (s.HdrKickerLbl != null) s.HdrKickerLbl.style.color = new StyleColor(pal.Kicker);
            if (s.HdrChip1Pre != null) s.HdrChip1Pre.style.color = new StyleColor(pal.Kicker);
            if (s.HdrChip2Pre != null) s.HdrChip2Pre.style.color = new StyleColor(pal.Kicker);
        }

        private void SeedSqHeaderFromLiveMatch(SubQLookState s)
        {
            var det = LiveMatch.MatchNow;
            ApplySqClubBand(s, det);
            if (det == null) return;
            SyncSqHeaderCrest(s, det);
            LiveMatch.OurSubsSeen(out int left, out int stops);
            if (left >= 0)
            {
                string tag = "교체 " + ScoreText(left) + "/5" + (stops < 0 ? "" : " · 기회 " + ScoreText(stops) + "/3");
                ApplySqHeaderTag(s, tag);
            }
            string min = CardMinute(det.time, det.period);
            ApplySqHeaderMinute(s, min);
        }

        private void SyncSqHeaderCrest(SubQLookState s, LiveMatch.Detail det)
        {
            if (s.HdrCrestIni == null || det == null) return;
            string home = det.home ?? "", away = det.away ?? "";
            bool mineHome = det.mineHome;
            string ourClub = mineHome ? home : away;

            string code = Short3Club(ourClub);
            SetSqText(s.HdrCrestIni, ref s.HdrCrestIniCache, code);
            if (SqIsHangulWord(code) && code.Length >= 3)
                s.HdrCrestIni.style.fontSize = new StyleLength(SqFs(12.5f, s.Is720, s.MinFs));

            string mk = home + "|" + away + "|" + (det.date ?? "");
            if (_ppCrestMatchKey != null && _ppCrestMatchKey != mk) ClearPpMatchTextures();
            _ppCrestMatchKey = mk;
            PumpPpCrestDecode(mk, det, home, away, mineHome);

            int slot = mineHome ? 0 : 1;
            var tex = _ppCrestTex[slot];
            int key = tex != null ? (slot + 10) : slot;
            if (key == s.AppliedCrestSlot && s.CrestMatchKey == mk) return;
            s.AppliedCrestSlot = key;
            s.CrestMatchKey = mk;

            if (tex != null)
            {
                SetPicture(s.HdrCrestImg, tex);
                SetSqDisplay(s.HdrCrestImg, true);
                SetSqDisplay(s.HdrCrestIni, false);
            }
            else
            {
                SetSqDisplay(s.HdrCrestImg, false);
                SetSqDisplay(s.HdrCrestIni, true);
            }
        }

        private static void ApplySqHeaderTag(SubQLookState s, string tag)
        {
            if (s.HdrChip1 == null) return;
            tag ??= "";
            if (tag == s.HdrTagCache) return;
            s.HdrTagCache = tag;

            string trimmed = tag.Trim();
            if (trimmed.Length == 0)
            {
                SetSqDisplay(s.HdrChip1, false);
                SetSqDisplay(s.HdrChip2, false);
                return;
            }

            int sep = trimmed.IndexOf(" · ", StringComparison.Ordinal);
            string p1 = sep >= 0 ? trimmed.Substring(0, sep).Trim() : trimmed;
            string p2 = sep >= 0 ? trimmed.Substring(sep + 3).Trim() : "";

            BindSqHeaderChipParts(s.HdrChip1, s.HdrChip1Pre, s.HdrChip1Val, p1);
            BindSqHeaderChipParts(s.HdrChip2, s.HdrChip2Pre, s.HdrChip2Val, p2);
        }

        private static void BindSqHeaderChipParts(VisualElement chip, Label preLbl, Label valLbl, string part)
        {
            if (string.IsNullOrEmpty(part))
            {
                SetSqDisplay(chip, false);
                return;
            }
            SetSqDisplay(chip, true);
            int sp = part.IndexOf(' ');
            if (sp > 0 && sp < part.Length - 1)
            {
                preLbl.text = NoEmoji(part.Substring(0, sp + 1));
                valLbl.text = NoEmoji(part.Substring(sp + 1));
            }
            else
            {
                preLbl.text = "";
                valLbl.text = NoEmoji(part);
            }
        }

        private static void ApplySqHeaderMinute(SubQLookState s, string minute)
        {
            if (s.HdrMinPill == null) return;
            minute ??= "";
            if (minute == s.HdrMinCache) return;
            s.HdrMinCache = minute;
            bool show = minute.Length > 0;
            SetSqDisplay(s.HdrMinPill, show);
            if (show) s.HdrMinPill.text = NoEmoji(minute);
        }

        private void SubQLookDraw(SubQModel m)
        {
            var s = _sqLook;
            if (s == null || m == null) return;

            // Defensive re-bake if HideInFmPp cleared shared procedural textures while SubQ stayed alive
            var detNow = LiveMatch.MatchNow;
            if (_ppRingEmptyTex == null || _ppAmberLineTex == null || _ppCrestPlateTex == null)
            {
                BakePpUiTextures();
                if (s.HdrLine != null && _ppAmberLineTex != null) SetPicture(s.HdrLine, _ppAmberLineTex);
                s.AppliedBandPal = default;
                for (int i = 0; i < SqMaxPitch; i++) s.PitchRingKeys[i] = 255;
                for (int r = 0; r < SqMaxRows; r++) s.RowRingKeys[r] = 255;
            }

            if (s.Card != null && s.Body != null && s.Body.style.display != DisplayStyle.None &&
                s.Card.style.height.keyword != StyleKeyword.Auto)
            {
                s.Card.style.height = new StyleLength(StyleKeyword.Auto);
            }

            ApplySqClubBand(s, detNow);
            SyncSqHeaderCrest(s, detNow);
            ApplySqHeaderTag(s, m.Tag);
            ApplySqHeaderMinute(s, m.Minute);

            if (m.Version == s.Version)
            {
                SubQLookSyncDrag(m, moveGhost: false);
                return;
            }
            s.Version = m.Version;

            var rows = m.Rows;
            int totalRows = rows != null ? Math.Min(rows.Count, SqMaxRows) : 0;
            s.RowCount = totalRows;

            // Count bench rows for '후보 {n}명' header & gently compress row height only when totalRows > 17
            int benchCount = 0;
            for (int r = 0; r < totalRows; r++)
                if (rows[r] != null && !rows[r].Starter) benchCount++;

            float wantRowH = totalRows <= 17
                ? s.BaseRowH
                : Mathf.Max(s.Is720 ? (s.ListRingD + 1.5f) : SqU(19.5f), (s.BaseRowH * 17f) / totalRows);
            if (Mathf.Abs(wantRowH - s.AppliedRowH) > 0.1f)
            {
                s.AppliedRowH = wantRowH;
                for (int r = 0; r < SqMaxRows; r++)
                    s.ListRows[r].style.height = new StyleLength(wantRowH);
            }

            bool anyStarter = totalRows > 0 && rows[0] != null && rows[0].Starter;
            SetSqDisplay(s.StarterHdr, anyStarter);

            int pIdx = 0;
            bool benchHdrPlaced = false;
            string benchCntTxt = ScoreText(benchCount) + "명";

            for (int r = 0; r < SqMaxRows; r++)
            {
                if (r >= totalRows || rows[r] == null)
                {
                    SetSqDisplay(s.RowBenchHdrs[r], false);
                    SetSqDisplay(s.ListRows[r], false);
                    s.RowNames[r] = s.RowShorts[r] = s.RowSurnames[r] = s.RowPosRaw[r] = null;
                    continue;
                }

                SubQRow row = rows[r];
                bool showBenchHdr = !row.Starter && !benchHdrPlaced;
                if (showBenchHdr)
                {
                    benchHdrPlaced = true;
                    SetSqText(s.RowBenchCntLbls[r], ref s.RowBenchCntCache[r], benchCntTxt);
                }
                SetSqDisplay(s.RowBenchHdrs[r], showBenchHdr);
                SetSqDisplay(s.ListRows[r], true);

                string rawName = row.Name ?? "";
                string listName = SqFormatListName(rawName);
                string surname = SqFormatSurname(rawName);
                string shortKey = !string.IsNullOrEmpty(row.Short) ? row.Short : PpName(rawName);
                string pos = row.Pos ?? "";

                bool hasPair = !string.IsNullOrEmpty(row.PairWith);
                bool queuedIn = !row.Starter && (hasPair || IsSqQueuedIncoming(m.Queue, shortKey));
                bool lockedDim = row.Dim && !hasPair && !queuedIn && !row.Picked;

                s.RowNames[r] = rawName;
                s.RowShorts[r] = shortKey;
                s.RowSurnames[r] = surname;
                s.RowPosRaw[r] = pos;
                s.RowCondRaw[r] = row.Cond;
                s.RowStarter[r] = row.Starter;
                s.RowPicked[r] = row.Picked;
                s.RowHasPair[r] = hasPair;
                s.RowQueuedIn[r] = queuedIn;
                s.RowLockedDim[r] = lockedDim;

                SetSqText(s.RowPosLbls[r], ref s.RowPosCache[r], pos);
                SetSqText(s.RowNameLbls[r], ref s.RowNameCache[r], listName);
                s.RowNameLbls[r].style.color = new StyleColor(row.Starter ? SqTextMain : SqTextBench);

                SetSqDisplay(s.RowInjChips[r], row.Injured);
                bool showCard = row.Sent || row.Booked;
                SetSqDisplay(s.RowCards[r], showCard);
                if (showCard)
                    s.RowCards[r].style.backgroundColor = new StyleColor(row.Sent ? SqSentRed : SqBookYellow);

                // Fitness ring + inner number
                int ringCond = row.Cond > 0 ? Math.Min(100, row.Cond) : 0;
                ApplyPpFitnessRing(s.RowRings[r], ref s.RowRingKeys[r], ringCond);
                string condTxt = row.Cond >= 0 && row.Cond <= 100 ? SqCondPlain[row.Cond]
                    : row.Cond > 100 ? row.Cond.ToString(CultureInfo.InvariantCulture) : "—";
                SetSqText(s.RowCondLbls[r], ref s.RowCondCache[r], condTxt);

                // Coloured list rating (starters: >=7.5 bright green, >=7.0 deep green, else #cfd2d8; bench: dim '–')
                bool hasRate = row.Starter && row.Rating > 0f;
                string rateTxt = hasRate ? row.Rating.ToString("0.0", CultureInfo.InvariantCulture) : "—";
                SetSqText(s.RowRateLbls[r], ref s.RowRateCache[r], rateTxt);
                Color rateCol = !hasRate ? SqDimDashCol
                    : row.Rating >= 7.5f ? SqRtTop
                    : row.Rating >= 7.0f ? SqRtGood
                    : SqTextBench;
                s.RowRateLbls[r].style.color = new StyleColor(rateCol);

                bool isDraggingRow = !string.IsNullOrEmpty(m.DragName) && rawName == m.DragName;
                s.RowVisualMode[r] = 0;
                ApplySqRowVisual(s, r, isDraggingRow);

                // Pitch node placement for starters with valid pitch coordinates
                if (row.X >= 0f && row.Y >= 0f && pIdx < SqMaxPitch)
                {
                    int pi = pIdx++;
                    s.PitchNames[pi] = rawName;
                    s.PitchSurnames[pi] = surname;
                    s.PitchPairWith[pi] = row.PairWith;
                    s.PitchRowIndex[pi] = r;
                    s.PitchPicked[pi] = row.Picked;
                    s.PitchLockedDim[pi] = lockedDim;

                    SetSqDisplay(s.PitchAnchors[pi], true);
                    float cxPct = Mathf.Clamp(row.X, 0.115f, 0.885f) * 100f;
                    float cyPct = Mathf.Clamp(row.Y, 0.090f, 0.875f) * 100f;
                    if (Mathf.Abs(cxPct - s.PitchX[pi]) > 0.01f)
                    {
                        s.PitchX[pi] = cxPct;
                        s.PitchAnchors[pi].style.left = new StyleLength(Length.Percent(cxPct));
                    }
                    if (Mathf.Abs(cyPct - s.PitchY[pi]) > 0.01f)
                    {
                        s.PitchY[pi] = cyPct;
                        s.PitchAnchors[pi].style.top = new StyleLength(Length.Percent(cyPct));
                    }

                    ApplyPpFitnessRing(s.PitchCircles[pi], ref s.PitchRingKeys[pi], ringCond);
                    SetSqText(s.PitchCondLbls[pi], ref s.PitchCondCache[pi], condTxt);
                    SetSqText(s.PitchNameLbls[pi], ref s.PitchNameCache[pi], surname);

                    SetSqDisplay(s.PitchInj[pi], row.Injured);
                    SetSqDisplay(s.PitchCards[pi], showCard);
                    if (showCard)
                        s.PitchCards[pi].style.backgroundColor = new StyleColor(row.Sent ? SqSentRed : SqBookYellow);

                    string pRate = row.Rating > 0f ? row.Rating.ToString("0.0", CultureInfo.InvariantCulture) : "—";
                    SetSqText(s.PitchRateLbls[pi], ref s.PitchRateCache[pi], pRate);
                    byte pTier = row.Rating <= 0f ? (byte)0
                        : row.Rating >= 7.5f ? (byte)4
                        : row.Rating >= 7.0f ? (byte)3
                        : row.Rating >= 6.5f ? (byte)2 : (byte)1;
                    if (pTier != s.PitchRateTiers[pi])
                    {
                        s.PitchRateTiers[pi] = pTier;
                        Color chipBg = pTier == 4 ? SqRtTop : pTier == 3 ? SqRtGood : pTier == 2 ? SqRtMid : pTier == 1 ? SqRtLow : SqRuleCol;
                        s.PitchRateChips[pi].style.backgroundColor = new StyleColor(chipBg);
                    }

                    bool isDrop = !string.IsNullOrEmpty(m.DropOn) && rawName == m.DropOn;
                    s.PitchMode[pi] = 0;
                    ApplySqPitchNodeVisual(s, pi, isDrop);
                }
            }

            s.PitchCount = pIdx;
            for (int pi = pIdx; pi < SqMaxPitch; pi++)
            {
                SetSqDisplay(s.PitchAnchors[pi], false);
                s.PitchNames[pi] = s.PitchSurnames[pi] = s.PitchPairWith[pi] = null;
                s.PitchRowIndex[pi] = -1;
                s.PitchMode[pi] = 0;
            }

            // ── Footer Queue Pills ('v Out POS Cond -> ^ In POS Cond ×') & Send Button ──
            int qCnt = m.Queue != null ? Math.Min(m.Queue.Count, SqMaxQueue) : 0;
            s.QueueCount = qCnt;
            bool hasBlock = !string.IsNullOrEmpty(m.Block);

            for (int q = 0; q < SqMaxQueue; q++)
            {
                bool show = q < qCnt;
                SetSqDisplay(s.QueuePills[q], show);
                if (!show) continue;

                var pair = m.Queue[q];
                ResolveSqQueueEndpoint(s, pair.OutShort, pair.InShort, starter: true, out string outSur, out string outMeta);
                ResolveSqQueueEndpoint(s, pair.InShort, pair.OutShort, starter: false, out string inSur, out string inMeta);

                SetSqText(s.QueueOutLbls[q], ref s.QueueOutCache[q], outSur);
                SetSqText(s.QueueOutMetaLbls[q], ref s.QueueOutMetaCache[q], outMeta);
                SetSqDisplay(s.QueueOutMetaLbls[q], outMeta.Length > 0);

                SetSqText(s.QueueInLbls[q], ref s.QueueInCache[q], inSur);
                SetSqText(s.QueueInMetaLbls[q], ref s.QueueInMetaCache[q], inMeta);
                SetSqDisplay(s.QueueInMetaLbls[q], inMeta.Length > 0);

                SetSqDisplay(s.QueueRemoveBoxes[q], !m.Sending);
            }

            // Send button + count pill
            bool canSend = !m.Sending && !hasBlock && qCnt > 0;
            s.SendCan = canSend;
            SetSqText(s.SendCntLbl, ref s.SendCntCache, ScoreText(qCnt));
            byte sendState = canSend ? (byte)2 : (byte)1;
            if (sendState != s.SendVisualState)
            {
                s.SendVisualState = sendState;
                if (canSend)
                {
                    if (s.SendGradTex != null) SetPicture(s.SendBtn, s.SendGradTex);
                    else s.SendBtn.style.backgroundColor = new StyleColor(SqGold);
                    s.SendLbl.style.color = new StyleColor(SqSendInk);
                    s.SendBadge.style.backgroundColor = new StyleColor(SqSendInk);
                    s.SendCntLbl.style.color = new StyleColor(SqGoldBright);
                }
                else
                {
                    Try(() => s.SendBtn.style.backgroundImage = new StyleBackground(StyleKeyword.None));
                    s.SendBtn.style.backgroundColor = new StyleColor(SqSendIdleBg);
                    s.SendLbl.style.color = new StyleColor(SqPosCol);
                    s.SendBadge.style.backgroundColor = new StyleColor(SqPillBg);
                    s.SendCntLbl.style.color = new StyleColor(SqPosCol);
                }
            }

            // Hint line (.hint)
            if (hasBlock)
            {
                SetSqDisplay(s.BlockLbl, true);
                SetSqText(s.BlockLbl, ref s.BlockCache, m.Block);
                string tail = qCnt > 0
                    ? " · 대기 " + ScoreText(qCnt) + "명 유지됨"
                    : " · " + SqDefaultHint;
                SetSqDisplay(s.HintLbl, true);
                s.HintLbl.style.color = new StyleColor(SqMutedCol);
                SetSqText(s.HintLbl, ref s.HintCache, tail);
            }
            else
            {
                SetSqDisplay(s.BlockLbl, false);
                SetSqDisplay(s.HintLbl, true);
                bool customMsg = m.Sending || HasSqCustomHint(m.Hint);
                string hint = customMsg ? m.Hint : SqDefaultHint;
                s.HintLbl.style.color = new StyleColor(m.Sending ? SqGold : SqMutedCol);
                SetSqText(s.HintLbl, ref s.HintCache, hint);
            }

            s.LastDragName = null;
            s.LastDropOn = null;
            SubQLookSyncDrag(m, moveGhost: !string.IsNullOrEmpty(m.DragName));
        }

        private static bool HasSqCustomHint(string hint)
        {
            if (string.IsNullOrWhiteSpace(hint)) return false;
            return hint != "후보를 끌어 경기장 선수에 놓으세요" &&
                   hint != "한 번에 보낼 교체 명단을 확인해 주세요";
        }

        private static void ResolveSqQueueEndpoint(
            SubQLookState s, string selfShort, string partnerShort, bool starter,
            out string surname, out string meta)
        {
            int hit = -1;
            for (int r = 0; r < s.RowCount; r++)
            {
                if (s.RowStarter[r] != starter) continue;
                if (s.RowShorts[r] == selfShort)
                {
                    hit = r;
                    if (s.RowHasPair[r]) break;
                }
            }
            if (hit >= 0)
            {
                surname = s.RowSurnames[hit] ?? SqFormatSurname(selfShort);
                string pos = s.RowPosRaw[hit];
                int cond = s.RowCondRaw[hit];
                bool hasPos = !string.IsNullOrEmpty(pos) && pos != "–" && pos != "-";
                bool hasCond = cond >= 0;
                meta = hasPos && hasCond
                    ? (pos + " " + (cond <= 100 ? SqCondPlain[cond] : ScoreText(cond)))
                    : hasPos ? pos : hasCond ? ScoreText(cond) : "";
                return;
            }
            surname = SqFormatSurname(selfShort);
            meta = "";
        }

        private void SubQLookDrag(SubQModel m)
        {
            if (_sqLook == null || m == null) return;
            SubQLookSyncDrag(m, moveGhost: true);
        }

        private void SubQLookSyncDrag(SubQModel m, bool moveGhost)
        {
            var s = _sqLook;
            string dragName = string.IsNullOrEmpty(m.DragName) ? null : m.DragName;
            string dropOn = dragName == null || string.IsNullOrEmpty(m.DropOn) ? null : m.DropOn;

            if (dragName != s.LastDragName || dropOn != s.LastDropOn || (dragName != null) != s.DragActive)
            {
                s.LastDragName = dragName;
                s.LastDropOn = dropOn;
                s.DragActive = dragName != null;

                string dragShort = null, dragPos = null;
                if (dragName != null)
                {
                    for (int r = 0; r < s.RowCount; r++)
                    {
                        if (s.RowNames[r] == dragName)
                        {
                            dragShort = s.RowSurnames[r];
                            dragPos = s.RowPosRaw[r];
                            break;
                        }
                    }
                    dragShort ??= SqFormatSurname(dragName);
                    dragPos ??= "";
                }
                s.LastDragShort = dragShort;
                s.LastDragPos = dragPos;

                for (int r = 0; r < s.RowCount; r++)
                    ApplySqRowVisual(s, r, dragName != null && s.RowNames[r] == dragName);

                SetSqDisplay(s.GhostPill, dragName != null);
                if (dragName != null)
                {
                    SetSqDisplay(s.GhostPosLbl, !string.IsNullOrEmpty(dragPos));
                    SetSqText(s.GhostPosLbl, ref s.GhostPosCache, dragPos ?? "");
                    SetSqText(s.GhostNameLbl, ref s.GhostNameCache, dragShort);
                }

                string dropShort = null;
                for (int pi = 0; pi < s.PitchCount; pi++)
                {
                    bool isDrop = dropOn != null && s.PitchNames[pi] == dropOn;
                    if (isDrop) dropShort = s.PitchSurnames[pi];
                    ApplySqPitchNodeVisual(s, pi, isDrop);
                }

                bool showBanner = dragName != null && dropShort != null;
                SetSqDisplay(s.DropBanner, showBanner);
                if (showBanner)
                {
                    SetSqText(s.DropOutLbl, ref s.DropOutCache, "놓으면 " + dropShort);
                    SetSqText(s.DropInLbl, ref s.DropInCache, dragShort + " 대기");
                }
            }

            if (moveGhost && s.DragActive && s.Body != null)
            {
                Rect wb = s.Body.worldBound;
                float lw = s.Body.layout.width;
                float scale = lw > 1f && wb.width > 1f ? wb.width / lw : 1f;
                float lx = (m.DragAt.x - wb.xMin) / scale + 10f;
                float ly = (m.DragAt.y - wb.yMin) / scale + 10f;
                s.GhostPill.style.left = new StyleLength(lx);
                s.GhostPill.style.top = new StyleLength(ly);
            }
        }

        private SubQHit SubQLookHit(Vector2 panelPos)
        {
            var s = _sqLook;
            if (s == null || s.Body == null)
                return new SubQHit { Kind = SubQHitKind.None, Name = null, Index = -1 };

            // 1. Queue '×' remove chips
            if (s.QueueCount > 0)
            {
                for (int q = 0; q < s.QueueCount; q++)
                {
                    var rm = s.QueueRemoveBoxes[q];
                    if (rm == null || rm.style.display == DisplayStyle.None) continue;
                    Rect wb = rm.worldBound;
                    if (wb.width > 1f && panelPos.x >= wb.xMin - 4f && panelPos.x <= wb.xMax + 4f &&
                        panelPos.y >= wb.yMin - 4f && panelPos.y <= wb.yMax + 4f)
                        return new SubQHit { Kind = SubQHitKind.QueueRemove, Name = s.QueueOutCache[q], Index = q };
                }
            }

            // 2. Send button
            if (s.SendBtn != null)
            {
                Rect sb = s.SendBtn.worldBound;
                if (sb.width > 1f && sb.Contains(panelPos))
                    return new SubQHit { Kind = SubQHitKind.Send, Name = null, Index = -1 };
            }

            // 3. Pitch player nodes (ring center + generous 10 px pad, closest wins)
            int bestPitchRow = -1;
            string bestPitchName = null;
            float bestD2 = float.MaxValue;
            for (int pi = 0; pi < s.PitchCount; pi++)
            {
                var c = s.PitchCircles[pi];
                if (c == null) continue;
                Rect wb = c.worldBound;
                if (wb.width <= 1f) continue;
                float r = wb.width * 0.5f + 10f;
                float dx = panelPos.x - wb.center.x, dy = panelPos.y - (wb.center.y + wb.height * 0.22f);
                float d2 = dx * dx + dy * dy;
                if (d2 <= r * r && d2 < bestD2)
                {
                    bestD2 = d2;
                    bestPitchName = s.PitchNames[pi];
                    bestPitchRow = s.PitchRowIndex[pi];
                }
            }
            if (bestPitchName != null)
                return new SubQHit { Kind = SubQHitKind.PitchMan, Name = bestPitchName, Index = bestPitchRow };

            // 4. Right player list rows
            if (s.ListBox != null)
            {
                Rect lb = s.ListBox.worldBound;
                if (lb.width > 1f && lb.Contains(panelPos))
                {
                    for (int r = 0; r < s.RowCount; r++)
                    {
                        var rowEl = s.ListRows[r];
                        if (rowEl == null || rowEl.style.display == DisplayStyle.None) continue;
                        Rect wb = rowEl.worldBound;
                        if (wb.width > 1f && wb.Contains(panelPos))
                            return new SubQHit { Kind = SubQHitKind.ListRow, Name = s.RowNames[r], Index = r };
                    }
                }
            }

            return new SubQHit { Kind = SubQHitKind.None, Name = null, Index = -1 };
        }

        // ── Internal visual state & procedural texture helpers ─────────────

        private static void ApplySqRowVisual(SubQLookState s, int r, bool dragging)
        {
            bool starter = s.RowStarter[r];
            bool activeOut = starter && (dragging || s.RowPicked[r] || s.RowHasPair[r]);
            bool activeIn = !starter && (dragging || s.RowPicked[r] || s.RowQueuedIn[r]);

            // mode: 1 normal, 2 lockedDim, 3 bench sel2 (green), 4 starter sel (gold)
            byte mode = activeOut ? (byte)4
                : activeIn ? (byte)3
                : s.RowLockedDim[r] ? (byte)2 : (byte)1;

            SetSqDisplay(s.RowDnTris[r], activeOut);
            SetSqDisplay(s.RowWaitChips[r], !starter && (s.RowQueuedIn[r] || s.RowPicked[r]));

            if (s.RowVisualMode[r] == mode) return;
            s.RowVisualMode[r] = mode;

            var rowEl = s.ListRows[r];
            var barEl = s.RowLeftBars[r];

            if (mode == 4) // Starter chosen / queued out (.sel)
            {
                rowEl.style.backgroundColor = new StyleColor(SqSelOutBg);
                rowEl.style.opacity = new StyleFloat(1f);
                barEl.style.backgroundColor = new StyleColor(SqGold);
                SetSqDisplay(barEl, true);
            }
            else if (mode == 3) // Bench chosen / queued in (.sel2)
            {
                rowEl.style.backgroundColor = new StyleColor(SqSelInBg);
                rowEl.style.opacity = new StyleFloat(1f);
                barEl.style.backgroundColor = new StyleColor(SqGreen);
                SetSqDisplay(barEl, true);
            }
            else if (mode == 2) // Already subbed / sent off / unavailable
            {
                rowEl.style.backgroundColor = new StyleColor(Color.clear);
                rowEl.style.opacity = new StyleFloat(0.42f);
                SetSqDisplay(barEl, false);
            }
            else // Normal
            {
                rowEl.style.backgroundColor = new StyleColor(Color.clear);
                rowEl.style.opacity = new StyleFloat(1f);
                SetSqDisplay(barEl, false);
            }
        }

        private static void ApplySqPitchNodeVisual(SubQLookState s, int pi, bool isDropOn)
        {
            string pairWith = s.PitchPairWith[pi];
            bool hasPair = !string.IsNullOrEmpty(pairWith);
            bool isOut = isDropOn || s.PitchPicked[pi] || hasPair;

            if (isDropOn)
            {
                string dragTag = string.IsNullOrEmpty(s.LastDragPos)
                    ? (s.LastDragShort ?? "")
                    : (s.LastDragShort ?? "") + " " + s.LastDragPos;
                SetSqText(s.PitchDropLbls[pi], ref s.PitchDropCache[pi], dragTag);
            }
            else if (hasPair)
            {
                SetSqText(s.PitchGreenLbls[pi], ref s.PitchGreenCache[pi], SqFormatSurname(pairWith));
            }

            SetSqDisplay(s.PitchDropSlots[pi], isDropOn);
            SetSqDisplay(s.PitchGreenSlots[pi], !isDropOn && hasPair);

            // mode: 1 normal, 2 lockedDim, 3 chosen/queued out (.pl.out), 4 dropOn
            byte mode = isDropOn ? (byte)4 : isOut ? (byte)3 : s.PitchLockedDim[pi] ? (byte)2 : (byte)1;
            if (s.PitchMode[pi] == mode) return;
            s.PitchMode[pi] = mode;

            var halo = s.PitchHalos[pi];
            var box = s.PitchBoxes[pi];
            float haloPad = SqU(2f);

            if (mode == 4 || mode == 3)
            {
                SqBorder(halo, haloPad, SqGold);
                s.PitchNameLbls[pi].style.color = new StyleColor(SqGold);
                box.style.opacity = new StyleFloat(1f);
            }
            else if (mode == 2)
            {
                SqBorder(halo, haloPad, Color.clear);
                s.PitchNameLbls[pi].style.color = new StyleColor(SqTextBench);
                box.style.opacity = new StyleFloat(0.45f);
            }
            else
            {
                SqBorder(halo, haloPad, Color.clear);
                s.PitchNameLbls[pi].style.color = new StyleColor(SqTextMain);
                box.style.opacity = new StyleFloat(1f);
            }
        }

        private Texture2D BakeSqSendGradTex()
        {
            const int H = 16;
            var rgba = new byte[H * 4];
            for (int y = 0; y < H; y++)
            {
                // y = 0 bottom (#e9a41f), y = H-1 top (#f6c15a)
                float t = y / (float)(H - 1);
                Color c = Color.Lerp(SqGoldDeep, SqGoldBright, t);
                int o = y * 4;
                rgba[o] = (byte)Mathf.RoundToInt(c.r * 255f);
                rgba[o + 1] = (byte)Mathf.RoundToInt(c.g * 255f);
                rgba[o + 2] = (byte)Mathf.RoundToInt(c.b * 255f);
                rgba[o + 3] = 255;
            }
            return UploadPicture(null, new ArtworkPixels(1, H, rgba), new InvalidDataException("sq-send-grad"));
        }

        private static bool IsSqQueuedIncoming(List<(string OutShort, string InShort)> queue, string shortName)
        {
            if (queue == null || string.IsNullOrEmpty(shortName)) return false;
            for (int i = 0; i < queue.Count; i++)
                if (queue[i].InShort == shortName) return true;
            return false;
        }

        private Label SqLabel(string text, float size, Color color, bool bold)
        {
            var l = GoalLabel(SanitizeSqGlyphs(text), size, color, bold);
            l.pickingMode = PickingMode.Ignore;
            return l;
        }

        private static void AllowSqWrap(Label l)
        {
            Try(() => l.style.whiteSpace = new StyleEnum<WhiteSpace>(WhiteSpace.Normal));
            Try(() => l.style.overflow = new StyleEnum<Overflow>(Overflow.Visible));
            Try(() => l.style.textOverflow = new StyleEnum<TextOverflow>(TextOverflow.Clip));
        }

        private static string SanitizeSqGlyphs(string s)
        {
            if (string.IsNullOrEmpty(s)) return "";
            if (s.IndexOf('\u2194') >= 0) s = s.Replace('\u2194', '\u00B7');
            if (s.IndexOf('\u2192') >= 0) s = s.Replace('\u2192', '\u00B7');
            return s;
        }

        private static void SetSqText(Label l, ref string cache, string val)
        {
            if (l == null) return;
            val = SanitizeSqGlyphs(val);
            if (cache == val) return;
            cache = val;
            l.text = NoEmoji(val);
        }

        private static void SetSqDisplay(VisualElement el, bool on)
        {
            if (el == null) return;
            var want = on ? DisplayStyle.Flex : DisplayStyle.None;
            if (el.style.display != want) el.style.display = new StyleEnum<DisplayStyle>(want);
        }

        private static VisualElement SqRow()
        {
            var e = new VisualElement { pickingMode = PickingMode.Ignore };
            e.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Row);
            e.style.alignItems = new StyleEnum<Align>(Align.Center);
            return e;
        }

        private static VisualElement SqCol()
        {
            var e = new VisualElement { pickingMode = PickingMode.Ignore };
            e.style.flexDirection = new StyleEnum<FlexDirection>(FlexDirection.Column);
            return e;
        }

        private static VisualElement SqAbsFill()
        {
            var e = new VisualElement { pickingMode = PickingMode.Ignore };
            e.style.position = new StyleEnum<Position>(Position.Absolute);
            e.style.left = e.style.right = e.style.top = e.style.bottom = new StyleLength(0f);
            return e;
        }

        private static void SqBorder(VisualElement e, float w, Color c)
        {
            e.style.borderTopWidth = e.style.borderBottomWidth = e.style.borderLeftWidth = e.style.borderRightWidth = new StyleFloat(w);
            e.style.borderTopColor = e.style.borderBottomColor = e.style.borderLeftColor = e.style.borderRightColor = new StyleColor(c);
        }

        private static void EnforceSqIgnore(VisualElement root)
        {
            if (root == null) return;
            root.pickingMode = PickingMode.Ignore;
            int n = root.childCount;
            for (int i = 0; i < n; i++)
                EnforceSqIgnore(root.ElementAt(i));
        }
    }
}

#if !INFM_SUBQMODEL
namespace SeasonReview
{
    internal sealed class SubQRow
    {
        public string Name;
        public string Short;
        public string Pos;
        public string Dot;
        public int Cond;
        public float Rating;
        public bool Injured, Booked, Sent;
        public bool Starter;
        public float X, Y;
        public bool Picked;
        public string PairWith;
        public bool Dim;
    }

    internal sealed class SubQModel
    {
        public readonly List<SubQRow> Rows = new(40);
        public readonly List<(string OutShort, string InShort)> Queue = new(5);
        public string Tag;
        public string Minute;
        public string Block;
        public string Hint;
        public bool Sending;
        public string DragName;
        public Vector2 DragAt;
        public string DropOn;
        public int Version;
    }

    internal enum SubQHitKind { None, PitchMan, ListRow, QueueRemove, Send }

    internal struct SubQHit { public SubQHitKind Kind; public string Name; public int Index; }
}
#endif
